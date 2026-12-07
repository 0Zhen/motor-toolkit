/* Live Spectrum — signal processing helpers. No DOM; loadable in node.

   The FFT here precomputes its bit-reversal and twiddle tables once per size,
   because it runs several times a second on a phone (the FFT Analyser's
   one-shot FFT recomputes sin/cos inside the butterfly, which is fine for a
   single run but too slow for a live view). */
var MTDsp = (function () {
  'use strict';

  function makeFFT(N) {
    var bits = Math.round(Math.log2(N));
    if (1 << bits !== N) throw new Error('FFT size must be a power of 2');
    var rev = new Uint32Array(N);
    for (var i = 0; i < N; i++) {
      var r = 0, x = i;
      for (var b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; }
      rev[i] = r;
    }
    var half = N >> 1;
    var cosT = new Float64Array(half), sinT = new Float64Array(half);
    for (var k = 0; k < half; k++) {
      cosT[k] = Math.cos(-2 * Math.PI * k / N);
      sinT[k] = Math.sin(-2 * Math.PI * k / N);
    }
    /* in-place forward FFT of (re, im), both Float64Array(N) */
    return function fft(re, im) {
      for (var i = 0; i < N; i++) {
        var j = rev[i];
        if (j > i) {
          var t = re[i]; re[i] = re[j]; re[j] = t;
          t = im[i]; im[i] = im[j]; im[j] = t;
        }
      }
      for (var size = 2; size <= N; size <<= 1) {
        var h = size >> 1, step = N / size;
        for (var s = 0; s < N; s += size) {
          for (var k = 0, tw = 0; k < h; k++, tw += step) {
            var a = s + k, b = a + h;
            var c = cosT[tw], sn = sinT[tw];
            var tr = re[b] * c - im[b] * sn;
            var ti = re[b] * sn + im[b] * c;
            re[b] = re[a] - tr; im[b] = im[a] - ti;
            re[a] += tr;        im[a] += ti;
          }
        }
      }
    };
  }

  /* Window coefficients (same definitions as the FFT Analyser). */
  function makeWindow(name, N) {
    var w = new Float64Array(N);
    for (var i = 0; i < N; i++) {
      var p = 2 * Math.PI * i / (N - 1);
      if (name === 'Flat-top')
        w[i] = 0.21557895 - 0.41663158 * Math.cos(p) + 0.277263158 * Math.cos(2 * p)
             - 0.083578947 * Math.cos(3 * p) + 0.006947368 * Math.cos(4 * p);
      else if (name === 'Hamming') w[i] = 0.54 - 0.46 * Math.cos(p);
      else w[i] = 0.5 * (1 - Math.cos(p));   /* Hann (default) */
    }
    return w;
  }

  /* A-weighting in dB (IEC 61672), 0 dB at 1 kHz. */
  function aWeightDb(f) {
    if (f <= 0) return -200;
    var f2 = f * f;
    var ra = (148693636 * f2 * f2) /
      ((f2 + 424.36) * Math.sqrt((f2 + 11599.29) * (f2 + 544496.41)) * (f2 + 148693636));
    return 20 * Math.log10(ra) + 2.0;
  }

  /* Local maxima of db[kMin..kMax], strongest first, at least minSep bins
     apart. Frequency refined by parabolic interpolation on the dB values. */
  function findPeaks(db, binHz, kMin, kMax, count, minSep) {
    var cand = [];
    kMin = Math.max(1, kMin); kMax = Math.min(db.length - 2, kMax);
    for (var k = kMin; k <= kMax; k++) {
      if (db[k] > db[k - 1] && db[k] >= db[k + 1]) cand.push(k);
    }
    cand.sort(function (a, b) { return db[b] - db[a]; });
    var out = [];
    for (var i = 0; i < cand.length && out.length < count; i++) {
      var k = cand[i], ok = true;
      for (var j = 0; j < out.length; j++) if (Math.abs(out[j].bin - k) < minSep) { ok = false; break; }
      if (!ok) continue;
      var a = db[k - 1], b = db[k], c = db[k + 1];
      var den = a - 2 * b + c, d = den ? 0.5 * (a - c) / den : 0;
      if (!(Math.abs(d) <= 0.5)) d = 0;
      out.push({ bin: k, freq: (k + d) * binHz, db: b - 0.25 * (a - c) * d });
    }
    return out;
  }

  /* 16-bit PCM mono WAV from float samples in [-1, 1]. */
  function encodeWav(samples, sampleRate) {
    var n = samples.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    function str(o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE');
    str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, n * 2, true);
    for (var i = 0; i < n; i++) {
      var s = Math.max(-1, Math.min(1, samples[i]));
      v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return buf;
  }

  return { makeFFT: makeFFT, makeWindow: makeWindow, aWeightDb: aWeightDb,
           findPeaks: findPeaks, encodeWav: encodeWav };
})();

if (typeof module !== 'undefined') module.exports = MTDsp;
