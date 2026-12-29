/* Hands Off for 2 to 6: pair up treasures and stack the pairs in front of you. Only the
   top set of a stack can be stolen, and never somebody's last one. To steal you play a
   card that matches it; the owner can block with a match of their own, you can answer
   that, and so on. Whoever plays the last card gets the set and every card thrown in.
   When the deck and all the hands are empty, everyone counts up. Most money past the
   goal wins. Cards are one letter for what they show; gold and silver go with anything.
   turn is whoever has to act right now, lead is whose turn it really is (while a steal
   goes back and forth they aren't always the same). */
(function (root) {
  'use strict';
  const GAMES = root.BLGames || (root.BLGames = {});
  // name, worth in thousands, how many in a full deck
  const CARDS = {
    G: ['Gold', 50, 4], S: ['Silver', 25, 8], H: ['Mansion', 20, 8], C: ['Sports car', 15, 10], R: ['Diamond ring', 15, 10],
    P: ['Painting', 10, 10], V: ['Safe', 10, 10], U: ['Guitar', 10, 10], B: ['Piggy bank', 5, 10], M: ['Comic book', 5, 10], K: ['Sneakers', 5, 10], N: ['Game console', 5, 10],
  };
  const HAND = 4, GOAL = 1000, ORDER = Object.keys(CARDS);

  function rng(seed) {
    let a = 0;
    for (let i = 0; i < seed.length; i++) a = (Math.imul(a ^ seed.charCodeAt(i), 2654435761) + i) | 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffle(arr, r) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

  const wild = c => c === 'G' || c === 'S';
  const worth = c => CARDS[c][1];
  const setWorth = x => x.c.reduce((t, c) => t + worth(c), 0);
  const pileWorth = pile => pile.reduce((t, x) => t + setWorth(x), 0);
  // What two cards make together, or '' if they don't go together. Two wilds make nothing.
  const kindOf = (a, b) => (wild(a) ? (wild(b) ? '' : b) : wild(b) || a === b ? a : '');
  const fits = (c, k) => wild(c) || c === k;
  const top = pile => pile[pile.length - 1];
  const topDiscard = s => s.discard[s.discard.length - 1];
  const canSteal = (s, p, from) => from !== p && !!s.piles[from] && s.piles[from].length > 1;
  const money = k => (k >= 1000 ? `$${(k / 1000).toFixed(2).replace(/\.?0+$/, '')}M` : k ? `$${k}K` : '$0');
  const clone = s => JSON.parse(JSON.stringify(s));
  function logIt(s, e) { s.log.push(e); s.ev++; if (s.log.length > 30) s.log = s.log.slice(-30); }
  const drop = (hand, c) => hand.splice(hand.indexOf(c), 1)[0];
  const has = (hand, cards) => { const h = hand.slice(); return cards.every(c => { const i = h.indexOf(c); if (i < 0) return false; h.splice(i, 1); return true; }); };

  function deal(s) {
    const n = s.players.length, half = s.deck === 'short' ? 2 : 1;
    s.round++;
    s.stock = shuffle(ORDER.flatMap(c => Array(CARDS[c][2] / half).fill(c)), rng(`${s.seed}:${s.round}`));
    s.hands = Array.from({ length: n }, () => s.stock.splice(0, HAND));
    s.piles = Array.from({ length: n }, () => []);
    s.discard = [];
    s.duel = null;
    s.gain = null;
    s.phase = 'play';
    s.lead = s.turn = (s.first + s.round - 1) % n;
  }
  function refill(s, p) {
    const got = [];
    while (s.hands[p].length < HAND && s.stock.length) { const c = s.stock.shift(); s.hands[p].push(c); got.push(c); }
    if (got.length) logIt(s, { p, draw: got });
  }
  // The turn moves to the next player who still has cards. Nobody does: count up.
  function pass(s) {
    const n = s.players.length;
    refill(s, s.lead);
    for (let k = 1; k <= n; k++) {
      const p = (s.lead + k) % n;
      if (s.hands[p].length) { s.lead = s.turn = p; return; }
    }
    s.phase = 'tally';
    s.gain = s.piles.map(pileWorth);
    s.total = s.total.map((t, i) => t + s.gain[i]);
    const best = Math.max(...s.total), who = s.total.map((t, i) => i).filter(i => s.total[i] === best);
    if (best >= s.goal && who.length === 1) s.winner = who[0];
    logIt(s, { p: s.lead, tally: true });
  }
  // The steal is over and w gets the set, with everything that was played for it.
  function settle(s, w) {
    const d = s.duel, set = s.piles[d.from].pop();
    set.c = set.c.concat(d.c);
    s.piles[w].push(set);
    s.duel = null;
    s.phase = 'play';
    logIt(s, { p: w, won: set.k, by: d.by, from: d.from, v: setWorth(set) });
    // Whoever was stealing draws first, then the one who defended.
    refill(s, d.by);
    refill(s, d.from);
    s.turn = s.lead = d.by;
    pass(s);
  }

  const logic = {
    id: 'loot', name: 'Hands Off', category: 'cards', kind: 'turns', shared: true,
    blurb: 'Pair up treasures. Steal everyone else’s.',
    // opts: players [{name}] or a count, seed, first, goal (thousands), deck ('full' | 'short')
    create(opts = {}) {
      const list = Array.isArray(opts.players) ? opts.players : Array.from({ length: Math.max(2, +opts.players || 2) }, (_, i) => ({ name: `Player ${i + 1}` }));
      const n = Math.min(6, Math.max(2, list.length));
      const s = {
        seed: String(opts.seed || Math.random()), round: 0, first: Math.max(0, +opts.first || 0) % n, goal: +opts.goal || GOAL, deck: opts.deck === 'short' ? 'short' : 'full',
        players: list.slice(0, n).map(p => ({ name: String(p.name || 'Player').slice(0, 20) })), total: Array(n).fill(0), log: [], ev: 0, winner: null,
      };
      deal(s);
      return s;
    },
    turn: s => s.turn,
    over: s => s.winner != null,
    winner: s => s.winner,
    note: s => (s.phase === 'tally' && s.winner == null ? `Round ${s.round} over` : ''),
    // Between rounds anyone can deal the next one.
    canAct: (s, p) => s.winner == null && (s.phase === 'tally' || s.turn === p),
    // Moves: {pair: [a, b]}, {pick: a} (with the top of the discards), {steal: seat, card: a}, {toss: a},
    // during a steal {card: a} or {give: true}, and between rounds {deal: true}.
    legal(s, m, p) {
      if (!m || s.winner != null || !s.hands[p]) return false;
      if (s.phase === 'tally') return m.deal === true;
      if (p !== s.turn || m.deal) return false;
      const hand = s.hands[p];
      if (s.phase === 'steal') return m.give === true || (hand.includes(m.card) && m.steal == null && fits(m.card, s.duel.k));
      if (Array.isArray(m.pair)) return m.pair.length === 2 && has(hand, m.pair) && !!kindOf(m.pair[0], m.pair[1]);
      if (m.pick) return hand.includes(m.pick) && s.discard.length > 0 && !!kindOf(m.pick, topDiscard(s));
      if (m.steal != null) return canSteal(s, p, m.steal) && hand.includes(m.card) && fits(m.card, top(s.piles[m.steal]).k);
      return !!m.toss && hand.includes(m.toss);
    },
    apply(s0, m, p) {
      const s = clone(s0), hand = s.hands[p];
      if (m.deal) { deal(s); logIt(s, { deal: true }); return s; }
      if (m.pair) {
        const c = m.pair.map(x => drop(hand, x)), k = kindOf(c[0], c[1]);
        s.piles[p].push({ k, c });
        logIt(s, { p, set: k, c });
        pass(s);
      } else if (m.pick) {
        const c = [s.discard.pop(), drop(hand, m.pick)], k = kindOf(c[0], c[1]);
        s.piles[p].push({ k, c });
        logIt(s, { p, set: k, c, pick: true });
        pass(s);
      } else if (m.toss) {
        s.discard.push(drop(hand, m.toss));
        logIt(s, { p, toss: m.toss });
        pass(s);
      } else if (s.phase === 'play') {
        const set = top(s.piles[m.steal]);
        s.duel = { by: p, from: m.steal, k: set.k, c: [drop(hand, m.card)] };
        s.phase = 'steal';
        s.turn = m.steal;
        logIt(s, { p, steal: m.steal, k: set.k, card: m.card });
        if (!s.hands[m.steal].length) settle(s, p);
      } else {
        const d = s.duel, them = p === d.by ? d.from : d.by;
        if (m.give) { settle(s, them); return s; }
        d.c.push(drop(hand, m.card));
        s.turn = them;
        logIt(s, { p, counter: m.card, k: d.k, to: them });
        if (!s.hands[them].length) settle(s, p);
      }
      return s;
    },
    legalMoves(s, seat) {
      const p = seat == null ? s.turn : seat, out = [], add = m => { if (logic.legal(s, m, p)) out.push(m); };
      if (s.phase === 'tally') { add({ deal: true }); return out; }
      const hand = s.hands[p], kinds = [...new Set(hand)];
      if (s.phase === 'steal') { kinds.forEach(card => add({ card })); add({ give: true }); return out; }
      kinds.forEach((a, i) => kinds.slice(i).forEach(b => add({ pair: [a, b] })));
      kinds.forEach(c => { add({ pick: c }); add({ toss: c }); s.piles.forEach((_, steal) => add({ steal, card: c })); });
      return out;
    },
    ranking: s => s.total.map((t, seat) => ({ seat, t, note: money(t) })).sort((a, b) => b.t - a.t).map(({ seat, note }) => ({ seat, note })),
    summary(s, names) {
      if (s.winner != null) return `${names[s.winner]} ended up with ${money(s.total[s.winner])}.`;
      return `${names[s.turn]} to play`;
    },
    CARDS, ORDER, HAND, GOAL, wild, worth, setWorth, pileWorth, kindOf, fits, top, topDiscard, canSteal, money,
  };

  GAMES.loot = Object.assign(GAMES.loot || {}, logic);
  if (typeof module === 'object' && module.exports) module.exports = logic;
})(typeof self !== 'undefined' ? self : globalThis);
