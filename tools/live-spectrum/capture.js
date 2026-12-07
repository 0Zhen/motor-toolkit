/* Live Spectrum — microphone capture.

   MTCapture.start(onChunk) asks for the microphone and calls
   onChunk(Float32Array) with consecutive, gap-free blocks of raw samples.
   Resolves to { sampleRate, stop() }.

   - Browser voice processing (echo cancellation, noise suppression,
     automatic gain) is switched off: it would reshape the spectrum.
   - Samples come from an AudioWorklet loaded from a Blob URL (no extra file,
     same idea as the FFT Analyser's inline worker). Browsers without
     AudioWorklet fall back to the older ScriptProcessorNode. */
var MTCapture = (function () {
  'use strict';

  var WORKLET_SRC =
    'class MTTap extends AudioWorkletProcessor {' +
    '  constructor(){ super(); this.buf = new Float32Array(2048); this.n = 0; }' +
    '  process(inputs){' +
    '    var ch = inputs[0] && inputs[0][0];' +
    '    if (ch) for (var i = 0; i < ch.length; i++) {' +
    '      this.buf[this.n++] = ch[i];' +
    '      if (this.n === this.buf.length) { this.port.postMessage(this.buf); this.buf = new Float32Array(2048); this.n = 0; }' +
    '    }' +
    '    return true;' +
    '  }' +
    '}' +
    'registerProcessor("mt-tap", MTTap);';

  function supported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia &&
              (window.AudioContext || window.webkitAudioContext));
  }

  /* Must be called from a user gesture (iOS only unlocks audio there). */
  function start(onChunk) {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    var ctx = new Ctx();
    var stream = null, nodes = [];

    function stop() {
      nodes.forEach(function (n) { try { n.disconnect(); } catch (e) {} });
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      if (ctx.state !== 'closed') ctx.close();
    }

    return ctx.resume().then(function () {
      return navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
        video: false,
      });
    }).then(function (s) {
      stream = s;
      var src = ctx.createMediaStreamSource(stream);
      /* a muted sink keeps the graph pulling samples without playing them back */
      var mute = ctx.createGain();
      mute.gain.value = 0;
      mute.connect(ctx.destination);
      nodes.push(src, mute);

      function useScriptProcessor() {
        var sp = ctx.createScriptProcessor(2048, 1, 1);
        sp.onaudioprocess = function (e) { onChunk(new Float32Array(e.inputBuffer.getChannelData(0))); };
        src.connect(sp); sp.connect(mute); nodes.push(sp);
      }

      if (ctx.audioWorklet && window.AudioWorkletNode) {
        var url = URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'application/javascript' }));
        return ctx.audioWorklet.addModule(url).then(function () {
          URL.revokeObjectURL(url);
          var tap = new AudioWorkletNode(ctx, 'mt-tap', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1 });
          tap.port.onmessage = function (e) { onChunk(e.data); };
          src.connect(tap); tap.connect(mute); nodes.push(tap);
        }, function () { URL.revokeObjectURL(url); useScriptProcessor(); });
      }
      useScriptProcessor();
    }).then(function () {
      return { sampleRate: ctx.sampleRate, stop: stop };
    }, function (err) { stop(); throw err; });
  }

  return { supported: supported, start: start };
})();
