/* Live Spectrum — application logic.
   Depends on: shell.js (mtT, theme/lang events), orders.js (MTOrders),
   dsp.js (MTDsp), capture.js (MTCapture), shared/clip-store.js (MTClipStore). */

var MT_I18N = {
  secMotor:     { en: 'Motor', zh: '馬達參數' },
  lblPoles:     { en: 'Poles P', zh: '極數 P' },
  lblSlots:     { en: 'Slots Q', zh: '槽數 Q' },
  lblBlades:    { en: 'Fan blades Z', zh: '葉片數 Z' },
  lblRpm:       { en: 'Speed n [rpm]', zh: '轉速 n [rpm]' },
  lblKmax:      { en: 'Mechanical up to kX', zh: '機械倍頻到 kX' },
  lblFsw:       { en: 'PWM f_sw [kHz] (optional)', zh: 'PWM 頻率 f_sw [kHz]（選填）' },
  hintZero:     { en: 'Leave a field at 0 or empty to hide its lines.', zh: '欄位填 0 或留空，就不畫對應的參考線。' },
  secLines:     { en: 'Reference lines', zh: '參考線' },
  grpMech:      { en: 'Mechanical 1X…kX', zh: '機械轉頻 1X…kX' },
  grpElec:      { en: 'Electrical fe, 2fe, 6fe', zh: '電頻 fe、2fe、6fe' },
  grpSlot:      { en: 'Slot passing / cogging', zh: '槽通過／頓轉' },
  grpBlade:     { en: 'Blade passing (BPF)', zh: '葉片通過頻率 BPF' },
  grpPwm:       { en: 'PWM sidebands', zh: 'PWM 邊帶' },
  secAnalysis:  { en: 'Analysis', zh: '分析設定' },
  lblFftN:      { en: 'FFT size', zh: 'FFT 點數' },
  lblWin:       { en: 'Window', zh: '窗函數' },
  lblOverlap:   { en: 'Overlap', zh: '重疊' },
  lblAvg:       { en: 'Averaging', zh: '平均' },
  avgNone:      { en: 'None', zh: '無' },
  avgLight:     { en: 'Light', zh: '輕' },
  avgMed:       { en: 'Medium', zh: '中' },
  avgHeavy:     { en: 'Heavy', zh: '重' },
  avgPeak:      { en: 'Peak hold', zh: '峰值保持' },
  axLog:        { en: 'Log axis', zh: '對數軸' },
  axLin:        { en: 'Linear axis', zh: '線性軸' },
  lblFmin:      { en: 'f min [Hz]', zh: '最低頻率 [Hz]' },
  lblFmax:      { en: 'f max [Hz]', zh: '最高頻率 [Hz]' },
  lblDbTop:     { en: 'dB top', zh: 'dB 上限' },
  lblDbBot:     { en: 'dB bottom', zh: 'dB 下限' },
  lblAw:        { en: 'A-weighting', zh: 'A 加權' },
  btnAutoRange: { en: 'Auto dB range', zh: '自動 dB 範圍' },
  btnReset:     { en: 'Reset average', zh: '重設平均' },
  secRec:       { en: 'Recording', zh: '錄製' },
  lblDur:       { en: 'Length', zh: '長度' },
  btnRec:       { en: '● Record', zh: '● 錄製' },
  btnRecStop:   { en: '■ Stop ({t} s)', zh: '■ 停止（{t} 秒）' },
  recIdle:      { en: 'Start the microphone first.', zh: '請先開啟麥克風。' },
  recReady:     { en: 'Ready to record.', zh: '可以開始錄製。' },
  recDone:      { en: 'Recorded {t} s at {sr} Hz ({n} samples).', zh: '已錄製 {t} 秒，取樣率 {sr} Hz（{n} 點）。' },
  btnOpenFft:   { en: 'Open in FFT Analyser', zh: '在 FFT 頻譜分析開啟' },
  btnCsv:       { en: 'Export CSV', zh: '匯出 CSV' },
  btnWav:       { en: 'Export WAV', zh: '匯出 WAV' },
  btnStart:     { en: '▶ Start microphone', zh: '▶ 開啟麥克風' },
  btnStop:      { en: '■ Stop', zh: '■ 停止' },
  btnFreeze:    { en: 'Freeze', zh: '凍結' },
  btnUnfreeze:  { en: 'Resume', zh: '繼續' },
  stIdle:       { en: 'Microphone off', zh: '麥克風未開啟' },
  stStarting:   { en: 'Waiting for microphone permission…', zh: '等待麥克風權限…' },
  stLive:       { en: '● Live · {sr} Hz', zh: '● 量測中 · {sr} Hz' },
  stFrozen:     { en: 'Frozen · {sr} Hz', zh: '已凍結 · {sr} Hz' },
  stStopped:    { en: 'Stopped (last spectrum kept)', zh: '已停止（保留最後的頻譜）' },
  cardSpectrum: { en: 'Spectrum', zh: '頻譜' },
  cardWaterfall:{ en: 'Waterfall (newest at the bottom)', zh: '瀑布圖（最新在最下面）' },
  cardPeaks:    { en: 'Strongest peaks', zh: '最強的峰' },
  thFreq:       { en: 'Freq [Hz]', zh: '頻率 [Hz]' },
  thDb:         { en: 'dBFS', zh: 'dBFS' },
  thNearest:    { en: 'Nearest line', zh: '最近的參考線' },
  thDev:        { en: 'Dev.', zh: '偏差' },
  noPeaks:      { en: 'No data yet.', zh: '還沒有資料。' },
  specInfo:     { en: 'fs {sr} Hz · Δf {df} Hz · frame {fr} ms · update every {up} ms · dBFS{aw}, uncalibrated',
                  zh: 'fs {sr} Hz · Δf {df} Hz · 每幀 {fr} ms · 每 {up} ms 更新 · dBFS{aw}，未校正' },
  emptyMsg:     { en: 'Press “Start microphone” to begin', zh: '按「開啟麥克風」開始量測' },
  pickAs:       { en: 'This peak is', zh: '這根峰是' },
  pickApply:    { en: 'Set speed', zh: '設定轉速' },
  pickText:     { en: '{f} Hz · {db} dBFS · nearest: {near}', zh: '{f} Hz · {db} dBFS · 最近：{near}' },
  pickSet:      { en: 'Speed set to {n} rpm.', zh: '轉速已設為 {n} rpm。' },
  pickNone:     { en: 'none', zh: '無' },
  hintTap:      { en: 'Tap a peak to identify it, or to back-calculate the speed from it.',
                  zh: '點頻譜上的峰可以辨識它是哪條參考線，或用它反推轉速。' },
  cardAbout:    { en: 'About the measurement', zh: '量測須知' },
  about1:       { en: 'Phone microphones are not calibrated: dBFS values are only good for before/after comparisons with the same phone, distance and angle.',
                  zh: '手機麥克風沒有校正：dBFS 只適合同一支手機、同樣距離與角度下的前後比較。' },
  about2:       { en: 'Below about 50 Hz the microphone response falls off quickly.', zh: '約 50 Hz 以下，麥克風的響應會快速衰減。' },
  about3:       { en: 'Frequency resolution Δf = sample rate / FFT size. A larger FFT separates close peaks but reacts more slowly.',
                  zh: '頻率解析度 Δf = 取樣率 ÷ FFT 點數。點數越大越能分開相近的峰，但反應越慢。' },
  about4:       { en: 'Lines that move with speed during a run-up are orders (electromagnetic, mechanical, aerodynamic); lines that stay put are structural resonances.',
                  zh: '升速時跟著轉速移動的線是階次（電磁、機械、氣動）；位置不動的是結構共振。' },
  about5:       { en: 'Nothing is uploaded: audio is processed in your browser only.', zh: '不會上傳任何資料：聲音只在你的瀏覽器裡處理。' },
  errInsecure:  { en: 'The microphone only works over HTTPS (or localhost). Open this tool from the website, not as a local file.',
                  zh: '麥克風只能在 HTTPS（或 localhost）下使用。請從網站開啟這個工具，不要直接開本機檔案。' },
  errUnsupported:{ en: 'This browser cannot capture audio.', zh: '這個瀏覽器不支援錄音。' },
  errPerm:      { en: 'Microphone permission was denied. Allow it in the browser’s site settings (iPhone: Settings › Safari › Microphone), then try again.',
                  zh: '麥克風權限被拒絕。請到瀏覽器的網站設定允許麥克風（iPhone：設定 › Safari › 麥克風），再試一次。' },
  errNoMic:     { en: 'No microphone was found.', zh: '找不到麥克風。' },
  errGeneric:   { en: 'Could not start the microphone: {m}', zh: '無法開啟麥克風：{m}' },
  errSave:      { en: 'Could not hand the recording to the FFT Analyser: {m}', zh: '無法把錄音交給 FFT 頻譜分析：{m}' },
  wfNow:        { en: 'now', zh: '現在' },
  lblAutoMin:   { en: 'Auto search: min rpm', zh: '自動判斷：最低 rpm' },
  lblAutoMax:   { en: 'Auto search: max rpm', zh: '自動判斷：最高 rpm' },
  btnAuto:      { en: 'Find speed automatically', zh: '自動判斷轉速' },
  autoHint:     { en: 'Uses poles / slots / blades; freeze first for a steady result.',
                  zh: '依極數、槽數、葉片數比對；先按「凍結」結果比較穩定。' },
  autoNoData:   { en: 'Start the microphone first.', zh: '請先開啟麥克風量測。' },
  autoNoParams: { en: 'Enter at least poles, slots or blades.', zh: '請至少填入極數、槽數或葉片數其中一項。' },
  autoNone:     { en: 'No speed in the search range explains the peaks. Check poles / slots / blades, or widen the rpm range.',
                  zh: '搜尋範圍內找不到能解釋這些峰的轉速。請確認極數、槽數、葉片數，或放寬 rpm 範圍。' },
  autoBest:     { en: 'Most likely', zh: '最可能' },
  autoAlt:      { en: 'Alternative', zh: '其他可能' },
  autoText:     { en: 'explains {pct} of peak amplitude · {n} peaks match: {list}',
                  zh: '解釋了 {pct} 的峰值強度 · 對上 {n} 根峰：{list}' },
  autoApply:    { en: 'Apply', zh: '套用' },
  autoApplied:  { en: 'Speed set to {n} rpm.', zh: '轉速已設為 {n} rpm。' },
};

(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var T = function (key, vars) {
    var s = window.mtT(key);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  };

  /* fixed engineering palette for line groups (readable on light and dark) */
  var GROUPS = [
    { id: 'mech',  key: 'grpMech',  color: '#8b5cf6' },
    { id: 'elec',  key: 'grpElec',  color: '#e11d48' },
    { id: 'slot',  key: 'grpSlot',  color: '#d97706' },
    { id: 'blade', key: 'grpBlade', color: '#0891b2' },
    { id: 'pwm',   key: 'grpPwm',   color: '#16a34a' },
  ];
  var GROUP_COLOR = {};
  GROUPS.forEach(function (g) { GROUP_COLOR[g.id] = g.color; });

  var STORE_KEY = 'mt-live-spectrum-params';
  var INPUT_IDS = ['p-poles', 'p-slots', 'p-blades', 'p-rpm', 'p-kmax', 'p-fsw', 'p-amin', 'p-amax',
                   'a-n', 'a-win', 'a-ovl', 'a-avg', 'a-fmin', 'a-fmax', 'a-dbtop', 'a-dbbot', 'r-dur'];
  var RING_SECONDS = 30;
  var M = { L: 44, R: 10, T: 34, B: 22 };   /* plot margins, CSS px */

  var S = {
    cap: null, starting: false, sr: 48000, frozen: false,
    ring: null, total: 0, nextEnd: 0,
    N: 0, win: null, winSum: 1, fft: null, re: null, im: null,
    avgP: null, avgFresh: true, inst: null, hasData: false,
    aw: null, awOn: false, logX: true, groups: {},
    lines: [], peaks: [], tapPeaks: [], sel: null,
    rec: null, clip: null, wakeLock: null,
    lastTable: 0, colors: null,
  };

  /* ── parameters ─────────────────────────────────────────────── */
  function num(id, def) { var v = parseFloat($(id).value); return isFinite(v) ? v : def; }

  function readMotor() {
    return { poles: num('p-poles', 0), slots: num('p-slots', 0), blades: num('p-blades', 0),
             rpm: num('p-rpm', 0), kMax: num('p-kmax', 1), fswHz: num('p-fsw', 0) * 1000 };
  }

  function view() {
    var nyq = S.sr / 2;
    var fmin = Math.max(1, num('a-fmin', 20));
    var fmax = Math.min(nyq, Math.max(fmin * 1.5, num('a-fmax', 10000)));
    var top = num('a-dbtop', -20), bot = num('a-dbbot', -120);
    if (bot >= top - 10) bot = top - 10;
    return { fmin: fmin, fmax: fmax, top: top, bot: bot };
  }

  function save() {
    var o = { logX: S.logX, aw: S.awOn, groups: S.groups };
    INPUT_IDS.forEach(function (id) { o[id] = $(id).value; });
    try { localStorage.setItem(STORE_KEY, JSON.stringify(o)); } catch (e) {}
  }

  function restore() {
    var o = null;
    try { o = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) {}
    if (!o) return;
    INPUT_IDS.forEach(function (id) {
      if (o[id] === undefined) return;
      var el = $(id);
      if (el.tagName === 'SELECT' && !Array.prototype.some.call(el.options, function (op) { return op.value === o[id]; })) return;
      el.value = o[id];
    });
    if (typeof o.logX === 'boolean') S.logX = o.logX;
    if (typeof o.aw === 'boolean') S.awOn = o.aw;
    if (o.groups && typeof o.groups === 'object') S.groups = o.groups;
  }

  function updateLines() { S.lines = MTOrders.buildLines(readMotor(), S.groups); }

  /* ── analysis setup ─────────────────────────────────────────── */
  function setupAnalysis() {
    S.N = parseInt($('a-n').value, 10) || 16384;
    S.win = MTDsp.makeWindow($('a-win').value, S.N);
    S.winSum = 0;
    for (var i = 0; i < S.N; i++) S.winSum += S.win[i];
    S.fft = MTDsp.makeFFT(S.N);
    S.re = new Float64Array(S.N);
    S.im = new Float64Array(S.N);
    S.avgP = new Float64Array(S.N / 2 + 1);
    S.inst = new Float64Array(S.N / 2 + 1);
    S.avgFresh = true;
    S.hasData = false;
    S.peaks = []; S.tapPeaks = []; S.sel = null;
    $('pick').hidden = true;
    S.nextEnd = S.total + S.N;
    if (S.ring && S.total >= S.N) S.nextEnd = S.total;   /* enough history: start right away */
    buildAw();
    wfClear();
    requestDraw();
  }

  function buildAw() {
    var n = S.N / 2 + 1;
    S.aw = new Float64Array(n);
    if (!S.awOn) return;
    var df = S.sr / S.N;
    for (var k = 0; k < n; k++) S.aw[k] = MTDsp.aWeightDb(k * df);
  }

  function binHz() { return S.sr / S.N; }

  /* ── capture ────────────────────────────────────────────────── */
  function onChunk(chunk) {
    var ring = S.ring, len = ring.length, pos = S.total % len;
    var n = chunk.length;
    if (pos + n <= len) ring.set(chunk, pos);
    else { ring.set(chunk.subarray(0, len - pos), pos); ring.set(chunk.subarray(len - pos), 0); }
    S.total += n;
    if (S.rec) {
      var r = S.rec, take = Math.min(n, r.buf.length - r.pos);
      r.buf.set(chunk.subarray(0, take), r.pos);
      r.pos += take;
      if (r.pos >= r.buf.length) finishRec();
    }
  }

  function processFrame(end) {
    var N = S.N, ring = S.ring, len = ring.length, start = end - N;
    var re = S.re, im = S.im, w = S.win, mean = 0, i;
    for (i = 0; i < N; i++) { var v = ring[(start + i) % len]; re[i] = v; mean += v; }
    mean /= N;
    for (i = 0; i < N; i++) { re[i] = (re[i] - mean) * w[i]; im[i] = 0; }
    S.fft(re, im);
    var scale = (2 / S.winSum) * (2 / S.winSum);
    var mode = $('a-avg').value, a = parseFloat(mode), fresh = S.avgFresh;
    var avg = S.avgP, inst = S.inst, half = N / 2;
    for (var k = 0; k <= half; k++) {
      var p = (re[k] * re[k] + im[k] * im[k]) * scale;
      inst[k] = p;
      if (fresh || mode === 'none') avg[k] = p;
      else if (mode === 'peak') { if (p > avg[k]) avg[k] = p; }
      else avg[k] = a * avg[k] + (1 - a) * p;
    }
    S.avgFresh = false;
    S.hasData = true;
    wfAddRow();
  }

  function loop() {
    if (!S.cap) return;
    var hop = Math.max(256, Math.round(S.N * (1 - parseFloat($('a-ovl').value))));
    if (S.frozen) {
      S.nextEnd = Math.max(S.nextEnd, S.total);
    } else {
      if (S.total - S.nextEnd > S.N * 4) S.nextEnd = S.total;   /* fell behind: skip ahead */
      var did = 0;
      while (S.total >= S.nextEnd && did < 4) { processFrame(S.nextEnd); S.nextEnd += hop; did++; }
      if (did) { analysePeaks(); drawSpectrum(); }
    }
    if (S.rec) $('btn-rec').textContent = T('btnRecStop', { t: (S.rec.pos / S.sr).toFixed(1) });
    requestAnimationFrame(loop);
  }

  function start() {
    $('err').hidden = true;
    if (!window.isSecureContext) return showErr(T('errInsecure'));
    if (!MTCapture.supported()) return showErr(T('errUnsupported'));
    S.starting = true;
    setStatus();
    MTCapture.start(onChunk).then(function (cap) {
      S.cap = cap;
      S.starting = false;
      S.frozen = false;
      S.sr = cap.sampleRate;
      S.ring = new Float32Array(Math.round(S.sr * RING_SECONDS));
      S.total = 0;
      clampFmax();
      setupAnalysis();
      S.nextEnd = S.N;
      wake(true);
      updateButtons();
      setStatus();
      requestAnimationFrame(loop);
    }, function (err) {
      S.starting = false;
      var name = err && err.name;
      if (name === 'NotAllowedError' || name === 'SecurityError') showErr(T('errPerm'));
      else if (name === 'NotFoundError' || name === 'OverconstrainedError') showErr(T('errNoMic'));
      else showErr(T('errGeneric', { m: (err && err.message) || String(err) }));
      updateButtons();
      setStatus();
    });
  }

  function stop() {
    if (S.rec) finishRec();
    if (S.cap) S.cap.stop();
    S.cap = null;
    S.frozen = false;
    wake(false);
    updateButtons();
    setStatus();
  }

  /* if the stored f max is above Nyquist, pull the input down to it */
  function clampFmax() {
    if (num('a-fmax', 0) > S.sr / 2) $('a-fmax').value = Math.floor(S.sr / 2);
  }

  function wake(on) {
    try {
      if (on && navigator.wakeLock && !S.wakeLock) {
        navigator.wakeLock.request('screen').then(function (l) { S.wakeLock = l; }, function () {});
      } else if (!on && S.wakeLock) { S.wakeLock.release(); S.wakeLock = null; }
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && S.cap) { S.wakeLock = null; wake(true); }
  });

  function showErr(msg) { var e = $('err'); e.textContent = msg; e.hidden = false; }

  /* ── recording ─────────────────────────────────────────────── */
  function startRec() {
    var dur = parseFloat($('r-dur').value) || 10;
    S.rec = { buf: new Float32Array(Math.round(S.sr * dur)), pos: 0 };
    updateButtons();
  }

  function finishRec() {
    var r = S.rec;
    S.rec = null;
    if (r && r.pos > 0) S.clip = { sampleRate: S.sr, samples: r.buf.slice(0, r.pos) };
    updateButtons();
    recStatus();
  }

  function recStatus() {
    var el = $('rec-status');
    if (S.clip) el.textContent = T('recDone', { t: (S.clip.samples.length / S.clip.sampleRate).toFixed(1),
      sr: S.clip.sampleRate, n: S.clip.samples.length.toLocaleString() });
    else el.textContent = T(S.cap ? 'recReady' : 'recIdle');
  }

  function stamp() {
    var d = new Date(), p = function (x) { return String(x).padStart(2, '0'); };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }

  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  function exportCsv() {
    var c = S.clip; if (!c) return;
    var parts = ['time_s,amplitude\n'], sr = c.sampleRate, x = c.samples, chunk = [];
    for (var i = 0; i < x.length; i++) {
      /* 10 decimals: readers (the FFT Analyser too) derive the sample rate
         from the first time step, so rounding here would shift every frequency */
      chunk.push((i / sr).toFixed(10) + ',' + x[i].toFixed(6));
      if (chunk.length === 50000) { parts.push(chunk.join('\n') + '\n'); chunk = []; }
    }
    if (chunk.length) parts.push(chunk.join('\n') + '\n');
    download(new Blob(parts, { type: 'text/csv' }), 'live-spectrum-' + stamp() + '.csv');
    if (window.gaTrack) gaTrack('live_export', 'csv');
  }

  function exportWav() {
    var c = S.clip; if (!c) return;
    download(new Blob([MTDsp.encodeWav(c.samples, c.sampleRate)], { type: 'audio/wav' }), 'live-spectrum-' + stamp() + '.wav');
    if (window.gaTrack) gaTrack('live_export', 'wav');
  }

  function openInFft() {
    var c = S.clip; if (!c) return;
    MTClipStore.save({ sampleRate: c.sampleRate, samples: c.samples, source: 'live-spectrum' }).then(function () {
      if (window.gaTrack) gaTrack('live_export', 'fft');
      if (S.cap) stop();
      location.href = '../fft-analyser/?src=live';
    }, function (err) { showErr(T('errSave', { m: (err && err.message) || String(err) })); });
  }

  /* ── spectrum values ───────────────────────────────────────── */
  function dbAt(k) { return 10 * Math.log10(S.avgP[k] + 1e-20) + S.aw[k]; }

  function dbArray() {
    var n = S.N / 2 + 1, out = new Float64Array(n);
    for (var k = 0; k < n; k++) out[k] = dbAt(k);
    return out;
  }

  function analysePeaks() {
    var v = view(), df = binHz(), db = dbArray();
    var kMin = Math.ceil(v.fmin / df), kMax = Math.floor(v.fmax / df);
    var sep = Math.max(3, Math.round(8 / df));
    S.tapPeaks = MTDsp.findPeaks(db, df, kMin, kMax, 40, sep);
    S.peaks = S.tapPeaks.slice(0, 5);
    var now = performance.now();
    if (now - S.lastTable > 300) { S.lastTable = now; renderTable(); }
  }

  /* ── drawing helpers ───────────────────────────────────────── */
  function readColors() {
    var s = getComputedStyle(document.documentElement);
    var g = function (n) { return s.getPropertyValue(n).trim(); };
    S.colors = { text2: g('--text2'), text3: g('--text3'), grid: g('--grid-c'), border: g('--border-s'),
                 accent: g('--accent'), surface: g('--surface'), red: g('--red'),
                 mono: g('--mono') || 'monospace', sans: g('--sans') || 'sans-serif' };
  }

  function fit(cv) {
    var dpr = window.devicePixelRatio || 1;
    var w = cv.clientWidth, h = cv.clientHeight;
    var W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h, dpr: dpr };
  }

  function xMap(v, w) {
    var pw = w - M.L - M.R;
    if (S.logX) {
      var lr = Math.log(v.fmax / v.fmin);
      return { x: function (f) { return M.L + Math.log(f / v.fmin) / lr * pw; },
               f: function (x) { return v.fmin * Math.exp((x - M.L) / pw * lr); }, pw: pw };
    }
    return { x: function (f) { return M.L + (f - v.fmin) / (v.fmax - v.fmin) * pw; },
             f: function (x) { return v.fmin + (x - M.L) / pw * (v.fmax - v.fmin); }, pw: pw };
  }

  /* value shown at one pixel column [f0, f1): max of the bins inside it,
     or linear interpolation between neighbours when the column is narrower
     than one bin */
  function colValue(get, f0, f1, df, kLast) {
    var k0 = Math.ceil(f0 / df), k1 = Math.min(kLast, Math.floor(f1 / df));
    if (k1 >= k0) {
      var m = -Infinity;
      for (var k = k0; k <= k1; k++) { var d = get(k); if (d > m) m = d; }
      return m;
    }
    var fc = (f0 + f1) / 2 / df, ka = Math.min(kLast, Math.floor(fc)), kb = Math.min(kLast, ka + 1), t = fc - ka;
    return get(ka) * (1 - t) + get(kb) * t;
  }

  function fmtHz(f) {
    if (f >= 1000) return (f / 1000).toFixed(f % 1000 ? 1 : 0).replace(/\.0$/, '') + 'k';
    return String(Math.round(f));
  }

  function xTicks(v) {
    var out = [];
    if (S.logX) {
      for (var dec = 1; dec <= 100000; dec *= 10)
        [1, 2, 5].forEach(function (m) { var f = m * dec; if (f >= v.fmin && f <= v.fmax) out.push(f); });
      return out;
    }
    var raw = (v.fmax - v.fmin) / 6, p = Math.pow(10, Math.floor(Math.log10(raw)));
    var step = [1, 2, 5, 10].map(function (m) { return m * p; }).find(function (s) { return s >= raw; });
    for (var f = Math.ceil(v.fmin / step) * step; f <= v.fmax; f += step) out.push(f);
    return out;
  }

  /* ── spectrum plot ─────────────────────────────────────────── */
  var drawPending = false;
  function requestDraw() {
    if (drawPending) return;
    drawPending = true;
    requestAnimationFrame(function () { drawPending = false; drawSpectrum(); drawWaterfall(); });
  }

  function drawSpectrum() {
    if (!S.colors) readColors();
    var C = S.colors, g = fit($('cv-spec')), ctx = g.ctx, w = g.w, h = g.h;
    var v = view(), X = xMap(v, w), ph = h - M.T - M.B;
    var yOf = function (db) { return M.T + Math.max(0, Math.min(1, (v.top - db) / (v.top - v.bot))) * ph; };
    ctx.clearRect(0, 0, w, h);

    /* grid */
    ctx.lineWidth = 1;
    ctx.font = '10px ' + C.mono;
    ctx.fillStyle = C.text2;
    ctx.strokeStyle = C.grid;
    var stepDb = (v.top - v.bot) > 80 ? 20 : 10;
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (var d = Math.ceil(v.bot / stepDb) * stepDb; d <= v.top; d += stepDb) {
      var y = Math.round(yOf(d)) + 0.5;
      ctx.beginPath(); ctx.moveTo(M.L, y); ctx.lineTo(w - M.R, y); ctx.stroke();
      ctx.fillText(String(d), M.L - 6, y);
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    xTicks(v).forEach(function (f) {
      var x = Math.round(X.x(f)) + 0.5;
      ctx.beginPath(); ctx.moveTo(x, M.T); ctx.lineTo(x, h - M.B); ctx.stroke();
      ctx.fillText(fmtHz(f), x, h - M.B + 5);
    });
    ctx.strokeStyle = C.border;
    ctx.strokeRect(M.L + 0.5, M.T + 0.5, X.pw - 1, ph - 1);

    /* reference lines + labels */
    var rows = [-1e9, -1e9];
    ctx.font = '600 10px ' + C.mono;
    ctx.textBaseline = 'alphabetic';
    S.lines.filter(function (l) { return l.freq >= v.fmin && l.freq <= v.fmax; })
      .sort(function (a, b) { return a.freq - b.freq; })
      .forEach(function (l) {
        var x = Math.round(X.x(l.freq)) + 0.5, col = GROUP_COLOR[l.group];
        ctx.strokeStyle = col; ctx.globalAlpha = 0.75; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(x, M.T); ctx.lineTo(x, h - M.B); ctx.stroke();
        ctx.setLineDash([]); ctx.globalAlpha = 1;
        var tw = ctx.measureText(l.label).width, x0 = Math.max(2, Math.min(w - tw - 2, x - tw / 2));
        for (var r = 0; r < rows.length; r++) {
          if (x0 > rows[r] + 4) {
            ctx.fillStyle = col;
            ctx.fillText(l.label, x0, 13 + r * 13);
            rows[r] = x0 + tw;
            break;
          }
        }
      });

    if (!S.hasData) {
      ctx.fillStyle = C.text3;
      ctx.font = '13px ' + C.sans;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(S.cap ? '…' : T('emptyMsg'), M.L + X.pw / 2, M.T + ph / 2);
      ctx.textAlign = 'start';
      updateInfo();
      return;
    }

    /* curve */
    var df = binHz(), kLast = S.N / 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(M.L, M.T, X.pw, ph); ctx.clip();
    ctx.beginPath();
    for (var px = 0; px < X.pw; px++) {
      var val = colValue(dbAt, X.f(M.L + px), X.f(M.L + px + 1), df, kLast);
      var yy = yOf(val);
      if (px === 0) ctx.moveTo(M.L + px, yy); else ctx.lineTo(M.L + px, yy);
    }
    ctx.lineTo(M.L + X.pw, h - M.B); ctx.lineTo(M.L, h - M.B); ctx.closePath();
    ctx.fillStyle = C.accent; ctx.globalAlpha = 0.12; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = C.accent; ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
    /* stroke only the top edge: redraw the open path */
    ctx.beginPath();
    for (px = 0; px < X.pw; px++) {
      var vv = colValue(dbAt, X.f(M.L + px), X.f(M.L + px + 1), df, kLast);
      if (px === 0) ctx.moveTo(M.L + px, yOf(vv)); else ctx.lineTo(M.L + px, yOf(vv));
    }
    ctx.stroke();

    /* selected peak */
    if (S.sel && S.sel.freq >= v.fmin && S.sel.freq <= v.fmax) {
      var sx = X.x(S.sel.freq);
      ctx.strokeStyle = C.text2; ctx.lineWidth = 1; ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.moveTo(sx, M.T); ctx.lineTo(sx, h - M.B); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(sx, yOf(S.sel.db), 6, 0, 2 * Math.PI); ctx.stroke();
    }

    /* numbered markers on the strongest peaks */
    ctx.font = '600 10px ' + C.mono; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    S.peaks.forEach(function (p, i) {
      var x = X.x(p.freq), y = yOf(p.db);
      ctx.fillStyle = C.text2;
      ctx.beginPath(); ctx.moveTo(x, y - 3); ctx.lineTo(x - 4, y - 9); ctx.lineTo(x + 4, y - 9); ctx.closePath(); ctx.fill();
      ctx.fillText(String(i + 1), x, Math.max(M.T + 11, y - 10));
    });
    ctx.restore();
    ctx.textAlign = 'start';
    updateInfo();
  }

  function updateInfo() {
    var df = binHz(), hop = Math.max(256, Math.round(S.N * (1 - parseFloat($('a-ovl').value))));
    $('spec-info').textContent = T('specInfo', {
      sr: S.sr, df: df.toFixed(2), fr: Math.round(S.N / S.sr * 1000), up: Math.round(hop / S.sr * 1000),
      aw: S.awOn ? '(A)' : '' });
  }

  /* ── waterfall ─────────────────────────────────────────────── */
  var LUT = (function () {
    var stops = [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]];
    var out = new Uint8ClampedArray(256 * 3);
    for (var i = 0; i < 256; i++) {
      var t = i / 255 * (stops.length - 1), a = Math.min(stops.length - 2, Math.floor(t)), u = t - a;
      for (var c = 0; c < 3; c++) out[i * 3 + c] = stops[a][c] * (1 - u) + stops[a + 1][c] * u;
    }
    return out;
  })();

  var WF = { buf: null, W: 0, H: 0, rows: 0 };

  function wfClear() { WF.buf = null; WF.rows = 0; requestDraw(); }

  function wfEnsure() {
    var cv = $('cv-wf'), dpr = window.devicePixelRatio || 1;
    var W = Math.max(1, Math.round((cv.clientWidth - M.L - M.R) * dpr));
    var H = Math.max(1, Math.round((cv.clientHeight - 16) * dpr));
    if (!WF.buf || WF.W !== W || WF.H !== H) {
      WF.buf = document.createElement('canvas');
      WF.buf.width = W; WF.buf.height = H; WF.W = W; WF.H = H; WF.rows = 0;
      var c = WF.buf.getContext('2d');
      c.fillStyle = 'rgb(' + LUT[0] + ',' + LUT[1] + ',' + LUT[2] + ')';
      c.fillRect(0, 0, W, H);
    }
    return dpr;
  }

  function wfAddRow() {
    var dpr = wfEnsure(), W = WF.W, H = WF.H, c = WF.buf.getContext('2d');
    var rowPx = Math.max(1, Math.round(2 * dpr));
    var v = view(), cssW = W / dpr, df = binHz(), kLast = S.N / 2;
    var X = xMap(v, cssW + M.L + M.R);
    var inst = S.inst, aw = S.aw;
    var get = function (k) { return 10 * Math.log10(inst[k] + 1e-20) + aw[k]; };
    var img = c.createImageData(W, rowPx), data = img.data, span = v.top - v.bot;
    for (var col = 0; col < W; col++) {
      var x0 = M.L + col / dpr, x1 = M.L + (col + 1) / dpr;
      var db = colValue(get, X.f(x0), X.f(x1), df, kLast);
      var idx = Math.max(0, Math.min(255, Math.round((db - v.bot) / span * 255))) * 3;
      for (var r = 0; r < rowPx; r++) {
        var o = (r * W + col) * 4;
        data[o] = LUT[idx]; data[o + 1] = LUT[idx + 1]; data[o + 2] = LUT[idx + 2]; data[o + 3] = 255;
      }
    }
    c.drawImage(WF.buf, 0, -rowPx);
    c.putImageData(img, 0, H - rowPx);
    WF.rows++;
    drawWaterfall();
  }

  function drawWaterfall() {
    if (!S.colors) readColors();
    var C = S.colors, g = fit($('cv-wf')), ctx = g.ctx, w = g.w, h = g.h;
    ctx.clearRect(0, 0, w, h);
    wfEnsure();
    var pw = w - M.L - M.R, ph = h - 16;
    ctx.drawImage(WF.buf, M.L, 0, pw, ph);
    ctx.strokeStyle = C.border; ctx.lineWidth = 1;
    ctx.strokeRect(M.L + 0.5, 0.5, pw - 1, ph - 1);
    ctx.font = '10px ' + C.mono; ctx.fillStyle = C.text2;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(T('wfNow'), M.L - 6, ph);
    if (WF.rows && S.N) {
      var hop = Math.max(256, Math.round(S.N * (1 - parseFloat($('a-ovl').value))));
      var rowPx = Math.max(1, Math.round(2 * g.dpr));
      var secs = Math.min(WF.rows, WF.H / rowPx) * hop / S.sr;
      ctx.textBaseline = 'top';
      ctx.fillText('−' + secs.toFixed(0) + 's', M.L - 6, 2);
    }
    /* frequency ticks under the waterfall, same x mapping as the spectrum */
    var v = view(), X = xMap(v, w);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    xTicks(v).forEach(function (f) { ctx.fillText(fmtHz(f), X.x(f), ph + 3); });
    ctx.textAlign = 'start';
  }

  /* ── peaks table / tap-to-identify ─────────────────────────── */
  function nearestText(f) {
    var n = MTOrders.nearest(f, S.lines);
    /* more than 10 % away is not a useful "nearest" line */
    if (!n || Math.abs(n.dev) > 0.1) return { text: '—', dev: '', match: false };
    return { text: n.line.label + ' (' + n.line.freq.toFixed(1) + ')',
             dev: (n.dev >= 0 ? '+' : '') + (n.dev * 100).toFixed(1) + '%',
             match: Math.abs(n.dev) <= MTOrders.MATCH_TOL };
  }

  function renderTable() {
    var body = $('peak-body');
    if (!S.peaks.length) { body.innerHTML = '<tr class="na"><td colspan="5">' + T('noPeaks') + '</td></tr>'; return; }
    body.innerHTML = '';
    S.peaks.forEach(function (p, i) {
      var n = nearestText(p.freq), tr = document.createElement('tr');
      if (n.match) tr.className = 'match';
      [String(i + 1), p.freq.toFixed(1), p.db.toFixed(1), (n.match ? '✓ ' : '') + n.text, n.dev].forEach(function (t) {
        var td = document.createElement('td'); td.textContent = t; tr.appendChild(td);
      });
      tr.style.cursor = 'pointer';
      tr.addEventListener('click', function () { select({ freq: p.freq, db: p.db }); });
      body.appendChild(tr);
    });
  }

  function select(p) {
    S.sel = p;
    var near = MTOrders.nearest(p.freq, S.lines);
    var n = nearestText(p.freq);
    $('pick-text').textContent = T('pickText', { f: p.freq.toFixed(1), db: p.db.toFixed(1),
      near: n.text + (n.dev ? ' ' + n.dev : '') });
    var sel = $('pick-line'), sl = MTOrders.speedLines(S.lines.length ? S.lines :
      MTOrders.buildLines(readMotor(), {}));
    sel.innerHTML = '';
    sl.forEach(function (l, i) {
      var o = document.createElement('option');
      o.value = String(i); o.textContent = l.label + ' (×' + (+l.mult.toFixed(2)) + ')';
      sel.appendChild(o);
    });
    sel._lines = sl;
    if (near) {
      var idx = sl.findIndex(function (l) { return l.key === near.line.key; });
      if (idx >= 0) sel.value = String(idx);
    }
    $('pick').hidden = false;
    requestDraw();
  }

  function applyPick() {
    var sel = $('pick-line'), l = sel._lines && sel._lines[parseInt(sel.value, 10)];
    if (!l || !S.sel) return;
    var rpm = MTOrders.rpmFromPeak(S.sel.freq, l);
    if (!isFinite(rpm)) return;
    $('p-rpm').value = String(Math.round(rpm * 10) / 10);
    onMotorChange();
    select(S.sel);
    $('pick-text').textContent += ' — ' + T('pickSet', { n: (Math.round(rpm * 10) / 10).toLocaleString() });
    if (window.gaTrack) gaTrack('live_set_speed', l.key);
  }

  function onSpecTap(e) {
    if (!S.hasData) return;
    var cv = $('cv-spec'), r = cv.getBoundingClientRect(), x = e.clientX - r.left;
    var v = view(), X = xMap(v, cv.clientWidth);
    if (x < M.L || x > M.L + X.pw) return;
    var best = null;
    S.tapPeaks.forEach(function (p) {
      var d = Math.abs(X.x(p.freq) - x);
      if (d <= 24 && (!best || d < best.d || (d < best.d + 8 && p.db > best.p.db))) best = { p: p, d: d };
    });
    if (best) return select({ freq: best.p.freq, db: best.p.db });
    /* no detected peak nearby: take the strongest bin under the finger (±10 px) */
    var df = binHz(), k0 = Math.max(1, Math.floor(X.f(x - 10) / df)), k1 = Math.min(S.N / 2 - 1, Math.ceil(X.f(x + 10) / df));
    var kb = k0;
    for (var k = k0; k <= k1; k++) if (dbAt(k) > dbAt(kb)) kb = k;
    select({ freq: kb * df, db: dbAt(kb) });
  }

  /* ── automatic speed ───────────────────────────────────────── */
  var lastAuto = null;

  function runAuto() {
    var box = $('auto-out');
    box.hidden = false;
    box.innerHTML = '';
    var msg = function (key) {
      var d = document.createElement('div'); d.className = 'auto-msg'; d.textContent = T(key); box.appendChild(d);
    };
    lastAuto = null;
    if (!S.hasData) return msg('autoNoData');
    var m = readMotor();
    if (!(m.poles >= 2) && !(m.slots > 0) && !(m.blades > 0)) return msg('autoNoParams');
    var v = view(), df = binHz(), db = dbArray();
    var peaks = MTDsp.findPeaks(db, df, Math.ceil(v.fmin / df), Math.floor(v.fmax / df), 15, Math.max(3, Math.round(8 / df)));
    var cands = MTOrders.autoSpeed(peaks, m, S.groups, {
      rpmMin: num('p-amin', 300), rpmMax: num('p-amax', 30000), fmin: v.fmin, fmax: v.fmax,
      tolRel: 0.01, tolHz: 1.5 * df });
    if (!cands.length) return msg('autoNone');
    lastAuto = cands;
    renderAuto();
    if (window.gaTrack) gaTrack('live_auto_speed', String(cands.length));
  }

  function renderAuto() {
    var box = $('auto-out');
    if (!lastAuto) return;
    box.innerHTML = '';
    lastAuto.forEach(function (c, i) {
      var row = document.createElement('div');
      row.className = 'auto-cand' + (i === 0 ? ' best' : '');
      var rpm = Math.round(c.rpm * 10) / 10;
      var tag = document.createElement('span'); tag.className = 'sub-note'; tag.textContent = T(i === 0 ? 'autoBest' : 'autoAlt');
      var big = document.createElement('span'); big.className = 'auto-rpm'; big.textContent = rpm.toLocaleString() + ' rpm';
      var txt = document.createElement('span'); txt.className = 'auto-text';
      txt.textContent = T('autoText', {
        pct: Math.round(c.explained * 100) + '%', n: c.matched.length,
        list: c.matched.slice(0, 5).map(function (x) { return x.freq.toFixed(0) + ' Hz = ' + x.label; }).join('、') });
      var btn = document.createElement('button'); btn.className = i === 0 ? 'mt-btn' : 'mt-btn-ghost'; btn.type = 'button';
      btn.textContent = T('autoApply');
      btn.addEventListener('click', function () {
        $('p-rpm').value = String(rpm);
        onMotorChange();
        txt.textContent = T('autoApplied', { n: rpm.toLocaleString() });
      });
      row.appendChild(tag); row.appendChild(big); row.appendChild(txt); row.appendChild(btn);
      box.appendChild(row);
    });
  }

  /* ── UI state ──────────────────────────────────────────────── */
  function updateButtons() {
    var st = $('btn-start');
    st.textContent = T(S.cap ? 'btnStop' : 'btnStart');
    st.classList.toggle('running', !!S.cap);
    st.disabled = S.starting;
    var fr = $('btn-freeze');
    fr.disabled = !S.cap;
    fr.textContent = T(S.frozen ? 'btnUnfreeze' : 'btnFreeze');
    fr.classList.toggle('on', S.frozen);
    var rec = $('btn-rec');
    rec.disabled = !S.cap && !S.rec;
    if (!S.rec) rec.textContent = T('btnRec');
    ['btn-fft', 'btn-csv', 'btn-wav'].forEach(function (id) { $(id).disabled = !S.clip || !!S.rec; });
    recStatus();
  }

  function setStatus() {
    var s;
    if (S.starting) s = T('stStarting');
    else if (S.cap) s = T(S.frozen ? 'stFrozen' : 'stLive', { sr: S.sr });
    else s = T(S.hasData ? 'stStopped' : 'stIdle');
    $('status').textContent = s;
  }

  function buildGroupChecks() {
    var box = $('group-checks');
    box.innerHTML = '';
    GROUPS.forEach(function (g) {
      var lab = document.createElement('label'); lab.className = 'check-row';
      var cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = S.groups[g.id] !== false;
      cb.addEventListener('change', function () { S.groups[g.id] = cb.checked; onMotorChange(); });
      var sw = document.createElement('span'); sw.className = 'swatch'; sw.style.background = g.color;
      var tx = document.createElement('span'); tx.textContent = T(g.key);
      lab.appendChild(cb); lab.appendChild(sw); lab.appendChild(tx);
      box.appendChild(lab);
    });
  }

  function setAxis(log) {
    S.logX = log;
    $('ax-log').classList.toggle('active', log);
    $('ax-lin').classList.toggle('active', !log);
    save(); wfClear(); requestDraw();
  }

  function onMotorChange() {
    updateLines(); save();
    if (S.hasData) renderTable();
    requestDraw();
  }

  function autoRange() {
    if (!S.hasData) return;
    var v = view(), df = binHz(), m = -Infinity;
    for (var k = Math.ceil(v.fmin / df); k <= Math.floor(v.fmax / df); k++) m = Math.max(m, dbAt(k));
    var top = Math.ceil((m + 5) / 10) * 10;
    $('a-dbtop').value = top; $('a-dbbot').value = top - 90;
    save(); wfClear(); requestDraw();
  }

  /* ── wiring ────────────────────────────────────────────────── */
  restore();
  $('a-aw').checked = S.awOn;
  setAxis(S.logX);
  buildGroupChecks();
  updateLines();
  setupAnalysis();

  ['p-poles', 'p-slots', 'p-blades', 'p-rpm', 'p-kmax', 'p-fsw'].forEach(function (id) {
    $(id).addEventListener('input', onMotorChange);
  });
  $('a-n').addEventListener('change', function () { save(); setupAnalysis(); });
  $('a-win').addEventListener('change', function () { save(); setupAnalysis(); });
  $('a-ovl').addEventListener('change', function () { save(); updateInfo(); });
  $('a-avg').addEventListener('change', function () { save(); S.avgFresh = true; });
  ['a-fmin', 'a-fmax', 'a-dbtop', 'a-dbbot'].forEach(function (id) {
    $(id).addEventListener('change', function () { save(); wfClear(); if (S.hasData) analysePeaks(); requestDraw(); });
  });
  $('a-aw').addEventListener('change', function () { S.awOn = this.checked; buildAw(); save(); if (S.hasData) analysePeaks(); requestDraw(); });
  $('r-dur').addEventListener('change', save);
  $('ax-log').addEventListener('click', function () { setAxis(true); });
  $('ax-lin').addEventListener('click', function () { setAxis(false); });
  $('btn-autorange').addEventListener('click', autoRange);
  $('btn-reset').addEventListener('click', function () { S.avgFresh = true; });
  $('btn-start').addEventListener('click', function () { if (S.cap) stop(); else start(); });
  $('btn-freeze').addEventListener('click', function () { S.frozen = !S.frozen; updateButtons(); setStatus(); });
  $('btn-rec').addEventListener('click', function () { if (S.rec) finishRec(); else startRec(); });
  $('btn-csv').addEventListener('click', exportCsv);
  $('btn-wav').addEventListener('click', exportWav);
  $('btn-fft').addEventListener('click', openInFft);
  $('cv-spec').addEventListener('click', onSpecTap);
  $('pick-apply').addEventListener('click', applyPick);
  $('btn-auto').addEventListener('click', runAuto);
  ['p-amin', 'p-amax'].forEach(function (id) { $(id).addEventListener('change', save); });

  document.addEventListener('mt-theme-change', function () { readColors(); requestDraw(); });
  document.addEventListener('mt-lang-change', function () {
    buildGroupChecks(); updateButtons(); setStatus(); renderTable();
    if (S.sel) select(S.sel);
    renderAuto();
    requestDraw();
  });
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () { requestDraw(); });
    ro.observe($('cv-spec')); ro.observe($('cv-wf'));
  } else window.addEventListener('resize', requestDraw);

  updateButtons();
  setStatus();
  renderTable();

  /* test hook: lets automated checks feed a synthetic signal without a microphone */
  window.__mtLiveSpectrum = { S: S, onChunk: onChunk, processFrame: processFrame, analysePeaks: analysePeaks,
    drawSpectrum: drawSpectrum, setupAnalysis: setupAnalysis, select: select, applyPick: applyPick };
})();
