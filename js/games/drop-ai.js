/* Last Drop bots. They never look at a pour you've locked in but not shown yet.
   Easy pours on a whim around your last pour. Hard thinks of the water as 25 ml sips and
   works out, for every mix of water left and points, how often to pour each amount so
   you can't read it. Medium plays Hard's way half the time and only roughly remembers
   how much you have left. */
(function (root) {
  'use strict';
  const D = (root.BLGames && root.BLGames.drop) || (typeof require === 'function' ? require('./drop.js') : null);
  const SIP = 25, MAX = 8, TRIES = 220;   // D.MIN, and D.GLASS in sips
  const LEVELS = [
    { id: 1, name: 'Easy', blurb: 'Pours on a whim' },
    { id: 2, name: 'Medium', blurb: 'Has a plan, mostly' },
    { id: 3, name: 'Hard', blurb: 'Counts every sip' },
  ];

  const memo = new Map();
  // Chance-weighted result for me (1 win, -1 loss) with a and b sips left, d points ahead.
  function solve(a, b, d) {
    const most = Math.min(a, b) + 1;                      // points still up for grabs
    if (d > most) return { v: 1 };
    if (d < -most) return { v: -1 };
    const key = a * 10000 + b * 100 + d + 50;
    const hit = memo.get(key);
    if (hit) return hit;
    const n = Math.min(a, MAX), m = Math.min(b, MAX), M = [];
    const after = (x, y, e) => {
      const l = a - x, k = b - y;
      if (l && k) return solve(l, k, e).v;
      return Math.sign(e + (l ? 1 : k ? -1 : 0));
    };
    for (let x = 1; x <= n; x++) {
      M.push([]);
      for (let y = 1; y <= m; y++) {
        // The same number of sips is a coin flip, because real pours differ by a little.
        M[x - 1].push(x === y ? (after(x, y, d + 1) + after(x, y, d - 1)) / 2 : after(x, y, d + (x > y ? 1 : -1)));
      }
    }
    // Both sides keep shifting toward what would have worked better; the average settles.
    const ra = new Float64Array(n), rb = new Float64Array(m), sum = new Float64Array(n), sumB = new Float64Array(m);
    const mix = r => { let t = 0; for (const q of r) t += q; return Array.from(r, q => (t > 0 ? q / t : 1 / r.length)); };
    for (let i = 1; i <= TRIES; i++) {
      const p = mix(ra), q = mix(rb);
      const ua = M.map(row => row.reduce((t, c, y) => t + c * q[y], 0));
      const ub = q.map((_, y) => -p.reduce((t, w, x) => t + w * M[x][y], 0));
      const va = p.reduce((t, w, x) => t + w * ua[x], 0);
      for (let x = 0; x < n; x++) { ra[x] = Math.max(0, ra[x] + ua[x] - va); sum[x] += i * p[x]; }
      for (let y = 0; y < m; y++) { rb[y] = Math.max(0, rb[y] + ub[y] + va); sumB[y] += i * q[y]; }
    }
    const p = mix(sum), q = mix(sumB);
    const out = { v: p.reduce((t, w, x) => t + w * M[x].reduce((u, c, y) => u + c * q[y], 0), 0), p };
    memo.set(key, out);
    return out;
  }
  const sips = ml => Math.max(1, Math.min(D.FULL / SIP, Math.floor(ml / SIP)));

  function planned(left, theirs, lead, rand) {
    const a = sips(left), plan = solve(a, sips(theirs), lead).p;
    let x = 1;
    if (plan) { let r = rand(); while (x < plan.length && (r -= plan[x - 1]) > 0) x++; }
    else x = Math.min(a, 1 + Math.floor(rand() * 3));     // already decided
    if (x === a) return left;
    return x * SIP + Math.round(rand() * 20 - 8);
  }
  function whim(left, last, rand) {
    const x = rand();
    let v = x < 0.3 ? D.MIN + rand() * 14 : x < 0.6 ? last * (0.75 + rand() * 0.6) : x < 0.88 ? 45 + rand() * 45 : 95 + rand() * 60;
    if (v > left * 0.6 && left > D.MIN * 2 && rand() < 0.8) v = left * 0.35;
    return v;
  }

  function think(s, level, opts = {}) {
    const rand = opts.rand || Math.random, me = s.turn, r = D.round(s);
    const shown = { pours: s.pours.map(p => p.slice(0, r)) };
    const left = D.leftOf(shown, me), theirs = D.leftOf(shown, 1 - me), t = D.tally(shown, r);
    const last = r ? shown.pours[1 - me][r - 1] : 60;
    let v;
    if (level >= 3) v = planned(left, theirs, t.points[me] - t.points[1 - me], rand);
    else if (level === 2 && rand() < 0.5) v = planned(left, theirs + (rand() - 0.5) * 120, t.points[me] - t.points[1 - me], rand);
    else v = whim(left, last, rand);
    return { pour: D.amount(left, Math.max(D.least(left), v)), round: r };
  }

  const api = { LEVELS, think, solve };
  root.DropAI = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
