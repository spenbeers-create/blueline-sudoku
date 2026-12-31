/* When someone runs out of time after "Hurry up", or leaves in the middle of a game,
   the game makes one plain, sensible move for them so everybody else can carry on.
   BLAuto.pick(type, state, seat, rand) -> a legal move, or null. */
(function (root) {
  'use strict';
  const G = () => root.BLGames;
  const any = (list, rand) => (list.length ? list[Math.floor(rand() * list.length)] : null);
  // The moves that score highest, one of them picked at random.
  function best(list, score, rand) {
    let top = -Infinity, keep = [];
    for (const m of list) {
      const v = score(m);
      if (v > top + 1e-9) { top = v; keep = [m]; } else if (Math.abs(v - top) <= 1e-9) keep.push(m);
    }
    return any(keep, rand);
  }

  const PICK = {
    // Win if you can, block if you must, otherwise stay near the middle.
    four(g, s, p, rand) {
      const { cols } = g.dims(s), mine = g.threats(s, p).map(i => i % cols), theirs = g.threats(s, (p + 1) % (s.n || 2)).map(i => i % cols);
      return best(g.legalMoves(s), m => {
        if (mine.includes(m.col)) return 100;
        if (theirs.includes(m.col)) return 50;
        const next = g.apply(s, m, p);
        const gives = g.threats(next, (p + 1) % (s.n || 2)).length ? -20 : 0;      // don't hand them the win
        return gives - Math.abs(m.col - (cols - 1) / 2);
      }, rand);
    },
    // Take the most pieces, and don't step into a jump.
    checkers(g, s, p, rand) {
      return best(g.legalMoves(s), m => {
        const next = g.apply(s, m, p);
        const back = next.winner == null ? Math.max(0, ...g.legalMoves(next).map(x => g.apply(next, x, 1 - p).taken[1 - p] - next.taken[1 - p])) : 0;
        return (next.taken[p] - s.taken[p]) * 3 - back * 3 + (next.last.crowned ? 2 : 0) + (next.winner === p ? 100 : 0);
      }, rand);
    },
    // Mate if it's there, otherwise the trade that comes out best.
    chess(g, s, p, rand) {
      const worth = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
      const at = (st, i) => { const c = st.board[i]; return c && c !== '.' ? worth[c.toLowerCase()] || 0 : 0; };
      return best(g.legalMoves(s), m => {
        const next = g.apply(s, m, p);
        if (next.winner === p) return 1000;
        if (next.winner === 'draw') return -50;
        const back = Math.max(0, ...g.legalMoves(next).map(x => at(next, x.to)));
        return at(s, m.to) - back * 0.95 + (m.promo === 'q' ? 8 : 0);
      }, rand);
    },
    // An even share of what's left, give or take.
    drop(g, s, p, rand) {
      const left = g.leftOf(s, p), share = left / Math.max(2, 5 - g.round(s));
      return best(g.legalMoves(s, p), m => -Math.abs(m.pour - share * (0.8 + rand() * 0.4)), rand);
    },
    // Get rid of a matching card, keeping eights for last.
    eights(g, s, p, rand) {
      const hand = s.hands[p], suits = {};
      hand.forEach(c => { if (g.rank(c) !== '8') suits[g.suit(c)] = (suits[g.suit(c)] || 0) + 1; });
      return best(g.legalMoves(s), m => {
        if (m.play) return g.rank(m.play) === '8' ? 10 + (suits[m.suit] || 0) : 50 + (suits[g.suit(m.play)] || 0);
        return m.draw ? 5 : 1;
      }, rand);
    },
    // Pair up if you can, block a thief, and throw away the cheapest card otherwise.
    loot(g, s, p, rand) {
      const cost = c => g.worth(c) + (g.wild(c) ? 40 : 0);
      return best(g.legalMoves(s, p), m => {
        if (m.deal) return 1;
        if (m.give) return -500;
        if (m.pair) return 500 - m.pair.reduce((t, c) => t + (g.wild(c) ? 60 : 0), 0) + m.pair.reduce((t, c) => t + g.worth(c), 0);
        if (m.pick) return 480 - (g.wild(m.pick) ? 60 : 0);
        if (m.toss) return 100 - cost(m.toss);
        if (m.steal != null) return 90;                          // nobody wants to come back to a grudge
        return 400 - cost(m.card);
      }, rand);
    },
    // Finish off a ship that's been hit, otherwise try a fresh patch of sea.
    ships(g, s, p, rand) {
      if (!g.ready(s)) return { place: g.random(s.size, rand) };
      const n = g.sea(s).n, them = 1 - p, sunk = g.sunk(s, them), gone = new Set();
      s.fleets[them].forEach((x, i) => { if (sunk[i]) g.cells(x, n).forEach(k => gone.add(k)); });
      const open = new Set(s.shots[p].filter(k => g.isHit(s, p, k) && !gone.has(k)));
      const near = (k, d) => { const r = Math.floor(k / n), c = k % n, [a, b] = [r + d[0], c + d[1]]; return a < 0 || b < 0 || a >= n || b >= n ? -1 : a * n + b; };
      const WAYS = [[0, 1], [0, -1], [1, 0], [-1, 0]];
      return best(g.legalMoves(s, p), m => {
        let v = (Math.floor(m.fire / n) + (m.fire % n)) % 2 ? 1 : 0;
        for (const d of WAYS) { const k = near(m.fire, d); if (open.has(k)) v += open.has(near(k, d)) ? 50 : 10; }
        return v;
      }, rand);
    },
    // Bank what you have as soon as you can.
    lucky(g, s, p, rand) {
      const moves = g.legalMoves(s), others = moves.filter(m => m.to != null && m.to !== p);
      return moves.find(m => m.stay) || any(others, rand) || moves[0] || null;
    },
  };

  function pick(type, s, p, rand = Math.random) {
    const g = G()[type];
    if (!g || g.over(s)) return null;
    let m = null;
    try { m = PICK[type] ? PICK[type](g, s, p, rand) : null; } catch (e) { m = null; }
    if (!m || !g.legal(s, m, p)) m = g.legalMoves ? any(g.legalMoves(s, p).filter(x => g.legal(s, x, p)), rand) : null;
    return m;
  }

  const api = { pick };
  root.BLAuto = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
