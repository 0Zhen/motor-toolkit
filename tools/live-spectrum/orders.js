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

  return { gcd: gcd, lcm: lcm, buildLines: buildLines, speedLines: speedLines,
           rpmFromPeak: rpmFromPeak, nearest: nearest, MATCH_TOL: 0.02 };
})();

if (typeof module !== 'undefined') module.exports = MTOrders;
