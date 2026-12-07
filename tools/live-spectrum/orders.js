/* Live Spectrum — reference ("order") lines.
   Pure calculation, no DOM: can be loaded in node for testing.

   Every line has   freq = offset + mult · f_mech,   f_mech = n / 60.
   Lines with offset 0 are proportional to speed, so a measured peak can be
   used to back-calculate the speed:  n = f / mult · 60. */
var MTOrders = (function () {
  'use strict';

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function lcm(a, b) { return a && b ? Math.abs(a * b) / gcd(a, b) : 0; }

  /* p: { poles, slots, blades, rpm, kMax, fswHz }
     groups: { mech, elec, slot, blade, pwm } booleans (missing = on)
     returns [{ key, group, label, mult, offset, freq }] */
  function buildLines(p, groups) {
    groups = groups || {};
    var on = function (g) { return groups[g] !== false; };
    var fm = (p.rpm > 0 ? p.rpm : 0) / 60;
    var P = p.poles > 0 ? Math.round(p.poles) : 0;
    var Q = p.slots > 0 ? Math.round(p.slots) : 0;
    var Z = p.blades > 0 ? Math.round(p.blades) : 0;
    var kMax = Math.max(1, Math.min(10, Math.round(p.kMax || 1)));
    var out = [];
    function add(key, group, label, mult, offset) {
      offset = offset || 0;
      out.push({ key: key, group: group, label: label, mult: mult, offset: offset, freq: offset + mult * fm });
    }

    if (on('mech')) for (var k = 1; k <= kMax; k++) add('x' + k, 'mech', k + 'X', k);
    if (P >= 2 && on('elec')) {
      add('fe', 'elec', 'fe', P / 2);
      add('2fe', 'elec', '2fe', P);
      add('6fe', 'elec', '6fe', 3 * P);
    }
    if (Q > 0 && on('slot')) {
      var cog = P >= 2 ? lcm(Q, P) : 0;
      /* when LCM(Q,P) = Q the cogging line sits on the slot line: one label */
      add('slot', 'slot', cog === Q ? 'Slot/Cog' : 'Slot', Q);
      if (cog && cog !== Q) add('cog', 'slot', 'Cog', cog);
    }
    if (Z > 0 && on('blade')) {
      add('bpf', 'blade', 'BPF', Z);
      add('2bpf', 'blade', '2BPF', 2 * Z);
    }
    if (P >= 2 && p.fswHz > 0 && on('pwm')) {
      add('sw-2fe', 'pwm', 'fsw−2fe', -P, p.fswHz);
      add('sw+2fe', 'pwm', 'fsw+2fe', P, p.fswHz);
      add('2sw-fe', 'pwm', '2fsw−fe', -P / 2, 2 * p.fswHz);
      add('2sw+fe', 'pwm', '2fsw+fe', P / 2, 2 * p.fswHz);
    }
    return out;
  }

  /* Lines that can be used to back-calculate speed (pure multiples). */
  function speedLines(lines) { return lines.filter(function (l) { return l.offset === 0 && l.mult > 0; }); }

  function rpmFromPeak(freqHz, line) {
    if (!line || line.offset !== 0 || !(line.mult > 0)) return NaN;
    return freqHz / line.mult * 60;
  }

  /* Nearest line to a frequency; dev = relative deviation (f - line) / line. */
  function nearest(freqHz, lines) {
    var best = null;
    lines.forEach(function (l) {
      if (!(l.freq > 0)) return;
      var dev = (freqHz - l.freq) / l.freq;
      if (!best || Math.abs(dev) < Math.abs(best.dev)) best = { line: l, dev: dev };
    });
    return best;
  }

  /* Guess the speed from a list of peaks (strongest first, {freq, db}).
     Every strong peak is tried as every speed-proportional line (fe, 2fe,
     6fe, slot, cogging, BPF …; mechanical kX is left out: it is dense at low
     frequency, where phone microphones are weakest). Each resulting speed is
     scored by how much of the peak amplitude it explains, minus a small
     penalty for every predicted line in view that has no peak (this keeps a
     speed of 1/2 or 1/3 — which predicts many more lines — from winning).
     opt: { rpmMin, rpmMax, fmin, fmax, tolRel, tolHz }
     returns up to 3 candidates, best first:
       { rpm, explained (0..1), score, matched: [{ freq, db, label }] } */
  function autoSpeed(peaks, p, groups, opt) {
    opt = opt || {};
    groups = groups || {};
    var rpmMin = opt.rpmMin > 0 ? opt.rpmMin : 300, rpmMax = opt.rpmMax > 0 ? opt.rpmMax : 30000;
    var fmin = opt.fmin || 0, fmax = opt.fmax || Infinity;
    var tolRel = opt.tolRel || 0.01, tolHz = opt.tolHz || 0;
    var on = function (g) { return groups[g] !== false; };
    /* rpm 60 → f_mech 1 Hz, so freq = mult */
    var anchors = speedLines(buildLines({ poles: p.poles, slots: p.slots, blades: p.blades, rpm: 60, kMax: 1 },
      { mech: false, pwm: false, elec: on('elec'), slot: on('slot'), blade: on('blade') }));
    if (!anchors.length || !peaks.length) return [];
    /* lines that share a multiple (e.g. 6fe and Cog on 9 slots / 6 poles) count once */
    var byMult = {};
    anchors.forEach(function (a) { (byMult[a.mult] = byMult[a.mult] || []).push(a.label); });
    var mults = Object.keys(byMult).map(Number);

    var top = peaks.slice(0, 12), dbMax = top[0].db, wSum = 0;
    var w = top.map(function (pk) { var x = Math.pow(10, (pk.db - dbMax) / 20); wSum += x; return x; });

    function evaluate(fm) {
      var score = 0, expl = 0, matched = [], num = 0, den = 0, hit = {};
      top.forEach(function (pk, i) {
        var best = null;
        mults.forEach(function (m) {
          var d = Math.abs(pk.freq - m * fm), tol = Math.max(tolHz, tolRel * m * fm);
          if (d <= tol && (!best || d / tol < best.r)) best = { m: m, r: d / tol };
        });
        if (!best) return;
        score += w[i] * (1 - 0.5 * best.r);
        expl += w[i];
        hit[best.m] = true;
        num += w[i] * pk.freq / best.m; den += w[i];
        matched.push({ freq: pk.freq, db: pk.db, label: byMult[best.m].join('/') });
      });
      mults.forEach(function (m) {
        var f = m * fm;
        if (f >= fmin && f <= fmax && !hit[m]) score -= 0.05;
      });
      return { fm: fm, score: score, explained: expl / wSum, matched: matched, refined: den ? num / den : fm };
    }

    var cands = [];
    top.slice(0, 6).forEach(function (pk) {
      mults.forEach(function (m) {
        var fm = pk.freq / m, rpm = fm * 60;
        if (rpm < rpmMin || rpm > rpmMax) return;
        var e = evaluate(fm);
        if (!e.matched.length) return;
        var r = evaluate(e.refined);          /* least-squares-ish refinement */
        cands.push(r.score >= e.score ? r : e);
      });
    });
    cands.sort(function (a, b) { return b.score - a.score; });
    var out = [];
    cands.forEach(function (c) {
      if (out.length >= 3 || c.score <= 0) return;
      if (out.some(function (o) { return Math.abs(o.rpm - c.fm * 60) / o.rpm < 0.005; })) return;
      out.push({ rpm: c.fm * 60, score: c.score, explained: c.explained, matched: c.matched });
    });
    return out;
  }

  return { gcd: gcd, lcm: lcm, buildLines: buildLines, speedLines: speedLines,
           rpmFromPeak: rpmFromPeak, nearest: nearest, autoSpeed: autoSpeed, MATCH_TOL: 0.02 };
})();

if (typeof module !== 'undefined') module.exports = MTOrders;
