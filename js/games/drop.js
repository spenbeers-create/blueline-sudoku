/* Last Drop: you each get one full bottle. Every round you both secretly pour some into
   a glass, then both glasses are shown and the bigger pour gets a point (an exact tie
   gets nothing). When a bottle runs dry the game ends, and if the other player still
   has water they get one last point. Most points wins.
   Both players pour at the same time, so a move is {pour: ml, round} from whoever
   hasn't locked in yet; a round counts once both pours are in. `secret` tells the hub
   that it can be both players' move at once. */
(function (root) {
  'use strict';
  const GAMES = root.BLGames || (root.BLGames = {});
  // Bottle, biggest pour, smallest pour, and a leftover too small to bother keeping (ml).
  const FULL = 500, GLASS = 200, MIN = 25, SNAP = 3;

  const round = s => Math.min(s.pours[0].length, s.pours[1].length);
  const leftOf = (s, p) => FULL - s.pours[p].reduce((a, b) => a + b, 0);
  const least = left => Math.min(MIN, left);
  // What a pour really comes to: no more than the glass, and never leaving a last dribble.
  function amount(left, v) {
    const x = Math.min(left, GLASS, Math.round(v));
    return left - x < SNAP ? left : x;
  }
  // Points and water after the first k rounds.
  function tally(s, k) {
    const points = [0, 0], left = [FULL, FULL];
    for (let r = 0; r < k; r++) {
      const a = s.pours[0][r], b = s.pours[1][r];
      left[0] -= a; left[1] -= b;
      if (a > b) points[0]++; else if (b > a) points[1]++;
    }
    const over = left[0] <= 0 || left[1] <= 0;
    const bonus = over && (left[0] > 0 || left[1] > 0) ? (left[0] > 0 ? 0 : 1) : -1;
    return { points, left, over, bonus };
  }
  // The final score, with the last point for having water left.
  function score(s) {
    const t = tally(s, round(s)), pts = t.points.slice();
    if (t.bonus >= 0) pts[t.bonus]++;
    return pts;
  }

  const logic = {
    id: 'drop', name: 'Last Drop', category: 'bluff', kind: 'turns', local: true, secret: true,
    blurb: 'Pour more than them. Run dry after them.',
    create: (opts = {}) => ({ id: String(opts.seed || Math.random()), turn: 0, ev: 0, pours: [[], []], winner: null }),
    // Whoever the game is waiting on (seat 0 when it's waiting on both).
    turn: s => (s.pours[0].length <= s.pours[1].length ? 0 : 1),
    canAct: (s, p) => s.winner == null && !!s.pours[p] && s.pours[p].length === round(s),
    over: s => s.winner != null,
    winner: s => s.winner,
    legal(s, m, p) {
      if (!m || !Number.isInteger(m.pour) || !logic.canAct(s, p)) return false;
      if (m.round != null && m.round !== round(s)) return false;
      const left = leftOf(s, p);
      return m.pour >= least(left) && m.pour === amount(left, m.pour);
    },
    // Both pour at once, so say whose moves you want (otherwise it's whoever the game waits on).
    legalMoves(s, seat) {
      const p = seat == null ? logic.turn(s) : seat, left = leftOf(s, p), out = [];
      if (!logic.canAct(s, p)) return out;
      for (let v = least(left); v <= Math.min(GLASS, left); v += 5) {
        const pour = amount(left, v);
        if (!out.some(m => m.pour === pour)) out.push({ pour });
      }
      return out;
    },
    apply(s, m, p) {
      const n = Object.assign({}, s, { pours: s.pours.map((a, i) => (i === p ? a.concat(m.pour) : a.slice())), ev: (s.ev || 0) + 1 });
      if (n.pours[0].length === n.pours[1].length && tally(n, n.pours[0].length).over) {
        const [a, b] = score(n);
        n.winner = a === b ? 'draw' : a > b ? 0 : 1;
      }
      n.turn = logic.turn(n);
      return n;
    },
    summary(s, names) {
      if (s.winner == null) return `Round ${round(s) + 1}`;
      const [a, b] = score(s), t = tally(s, round(s));
      const how = t.bonus >= 0 ? `${names[t.bonus]} had ${t.left[t.bonus]} ml left, for 1 extra point.` : 'Both bottles ran dry together.';
      return `${Math.max(a, b)}–${Math.min(a, b)}. ${how}`;
    },
    FULL, GLASS, MIN, SNAP, round, leftOf, least, amount, tally, score,
  };

  GAMES.drop = Object.assign(GAMES.drop || {}, logic);
  if (typeof module === 'object' && module.exports) module.exports = logic;
})(typeof self !== 'undefined' ? self : globalThis);
