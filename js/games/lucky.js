/* Lucky Seven for 2 to 8: a push-your-luck card game. On your turn flip a card or
   stay and bank your points. Flip a number you already have and you bust for the
   round. Seven different numbers ends the round at once, with 15 extra points.
   Cards are strings: numbers '0' to '12' (one 0, one 1, two 2s ... twelve 12s),
   bonuses '+2' to '+10' and 'x2', and three each of 'F' (Freeze), 'T' (Take Three)
   and 'L' (Lifeline). 94 cards in all.
   `todo` is a stack of unfinished business: {k:'ask', c, by} waits for `by` to pick
   who gets card c, and {k:'three', p, left, held} makes p flip `left` more cards,
   keeping any Freeze or Take Three they turn up until the end. */
(function (root) {
  'use strict';
  const GAMES = root.BLGames || (root.BLGames = {});
  const BONUS = 15, GOAL = 200, MAX = 8;
  const CARD_NAMES = { F: 'Freeze', T: 'Take Three', L: 'Lifeline', x2: 'double' };

  function rng(seed) {
    let a = 0;
    for (let i = 0; i < seed.length; i++) a = (Math.imul(a ^ seed.charCodeAt(i), 2654435761) + i) | 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffle(arr, r) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  function fullDeck() {
    const d = ['0', '+2', '+4', '+6', '+8', '+10', 'x2'];
    for (let n = 1; n <= 12; n++) for (let k = 0; k < n; k++) d.push(String(n));
    for (let k = 0; k < 3; k++) d.push('F', 'T', 'L');
    return d;
  }
  const isNum = c => c >= '0' && c <= '9' || c === '10' || c === '11' || c === '12';
  const clone = s => JSON.parse(JSON.stringify(s));
  const freshHand = () => ({ n: [], m: [], life: false, st: 'in', dup: null });
  const active = s => s.hands.map((h, i) => i).filter(i => s.hands[i].st === 'in');
  const top = s => s.todo[s.todo.length - 1] || null;
  const hasCards = h => h.n.length > 0 || h.m.length > 0;

  // What a hand is worth if it's banked now. The double only counts numbers.
  function points(h) {
    if (h.st === 'bust') return 0;
    let t = h.n.reduce((a, n) => a + n, 0);
    if (h.m.includes('x2')) t *= 2;
    for (const m of h.m) if (m !== 'x2') t += +m.slice(1);
    return t + (h.n.length >= 7 ? BONUS : 0);
  }

  function logIt(s, e) { e.t = s.mv; s.log.push(e); s.ev++; if (s.log.length > 40) s.log = s.log.slice(-40); }
  function draw(s) {
    if (!s.deck.length) { s.deck = shuffle(s.out, rng(`${s.seed}:${s.shuffles++}`)); s.out = []; }
    return s.deck.pop();
  }
  // Who a waiting card can go to.
  function targets(s) {
    const a = top(s);
    if (!a || a.k !== 'ask') return [];
    return active(s).filter(i => a.c !== 'L' || (i !== a.by && !s.hands[i].life));
  }

  // Turn one card over for player p.
  function flip(s, p, dealt) {
    const c = draw(s), h = s.hands[p], e = { p, k: 'flip', c, r: 'ok' };
    if (dealt) e.d = 1;
    if (isNum(c)) {
      const n = +c;
      if (!h.n.includes(n)) { h.n.push(n); if (h.n.length >= 7) e.r = 'lucky'; }
      else if (h.life) { h.life = false; s.out.push(c, 'L'); e.r = 'saved'; }
      else { h.st = 'bust'; h.dup = n; s.out.push(c); e.r = 'bust'; }
    } else if (c === 'L') {
      if (!h.life) h.life = true;
      else { e.r = 'spare'; s.todo.push({ k: 'ask', c, by: p }); }
    } else if (c === 'F' || c === 'T') {
      const t = top(s);
      if (t && t.k === 'three' && t.p === p && t.left > 0) { t.held.push(c); e.r = 'held'; }
      else { e.r = 'action'; s.todo.push({ k: 'ask', c, by: p }); }
    } else h.m.push(c);
    logIt(s, e);
  }
  function give(s, to) {
    const a = s.todo.pop();
    if (a.c === 'F') { s.hands[to].st = 'frozen'; s.out.push('F'); }
    else if (a.c === 'T') { s.out.push('T'); s.todo.push({ k: 'three', p: to, left: 3, held: [] }); }
    else s.hands[to].life = true;
    logIt(s, { p: a.by, k: 'give', c: a.c, to });
  }

  function finishRound(s) {
    for (const t of s.todo) { if (t.k === 'ask') s.out.push(t.c); else s.out.push(...t.held); }
    s.todo = [];
    s.gain = s.hands.map(points);
    s.gain.forEach((g, i) => { s.total[i] += g; });
    s.hist.push(s.gain.slice());
    s.phase = 'tally';
    s.turn = (s.first + 1) % s.hands.length;
    const best = Math.max(...s.total);
    const lead = s.total.map((t, i) => i).filter(i => s.total[i] === best);
    // A tie at the top plays on until someone is ahead.
    if (best >= s.goal && lead.length === 1) { s.winner = lead[0]; s.turn = lead[0]; }
  }
  // Carry on until somebody has a choice to make or a card to flip.
  function advance(s) {
    for (;;) {
      const n = s.hands.length;
      if (s.hands.some(h => h.n.length >= 7) || !active(s).length) { finishRound(s); return; }
      const t = top(s);
      if (t && t.k === 'ask') {
        const to = s.hands[t.by].st === 'in' ? targets(s) : [];
        if (!to.length) { s.todo.pop(); s.out.push(t.c); continue; }
        if (to.length === 1) { give(s, to[0]); continue; }
        s.turn = t.by;
        return;
      }
      if (t) {
        const ok = s.hands[t.p].st === 'in';
        if (ok && t.left > 0) { s.turn = t.p; return; }
        s.todo.pop();
        // Anything they set aside is played now, first one first (or lost if they're out).
        for (const c of t.held.reverse()) { if (ok) s.todo.push({ k: 'ask', c, by: t.p }); else s.out.push(c); }
        continue;
      }
      if (s.dealt < n) {
        const p = (s.first + s.dealt++) % n;
        if (s.hands[p].st === 'in') flip(s, p, true);
        continue;
      }
      let p = s.at;
      do p = (p + 1) % n; while (s.hands[p].st !== 'in');
      s.turn = p;
      return;
    }
  }
  function startRound(s) {
    for (const h of s.hands) { s.out.push(...h.n.map(String), ...h.m); if (h.life) s.out.push('L'); }
    s.hands = s.hands.map(freshHand);
    s.round++;
    s.phase = 'play';
    s.gain = null;
    s.dealt = 0;
    s.at = (s.first + s.hands.length - 1) % s.hands.length;
    advance(s);
  }

  const logic = {
    id: 'lucky', name: 'Lucky Seven', category: 'cards', kind: 'turns', shared: true,
    blurb: 'Flip or stay. Match a number and you bust. Seven different ones is the jackpot.',
    BONUS, GOAL, MAX, CARD_NAMES, fullDeck, isNum, points, active, targets,
    // opts: players [{name, bot?}] or a count, seed, first, goal
    create(opts = {}) {
      const seed = String(opts.seed || Math.random());
      const list = Array.isArray(opts.players) ? opts.players : Array.from({ length: +opts.players || 2 }, (_, i) => ({ name: `Player ${i + 1}` }));
      const players = list.slice(0, MAX).map(p => ({ name: String(p.name || 'Player').slice(0, 20), bot: p.bot || 0 }));
      while (players.length < 2) players.push({ name: `Player ${players.length + 1}`, bot: 0 });
      const n = players.length;
      const s = {
        seed, shuffles: 0, deck: shuffle(fullDeck(), rng(seed)), out: [], players, goal: +opts.goal || GOAL,
        total: players.map(() => 0), hands: players.map(freshHand), hist: [], gain: null,
        round: 0, first: Math.max(0, +opts.first || 0) % n, at: 0, dealt: 0, todo: [], phase: 'play', turn: 0,
        mv: 0, log: [], ev: 0, winner: null,
      };
      startRound(s);
      return s;
    },
    turn: s => s.turn,
    over: s => s.winner != null,
    winner: s => s.winner,
    note: s => (s.phase === 'tally' && s.winner == null ? `Round ${s.round} over` : ''),
    // Between rounds anyone can deal the next one.
    canAct: (s, p) => s.winner == null && (s.phase === 'tally' || s.turn === p),
    asking: s => { const t = top(s); return t && t.k === 'ask' ? t : null; },
    forced: s => { const t = top(s); return t && t.k === 'three' ? t : null; },
    // Moves: {hit: true}, {stay: true}, {to: seat} for a waiting card, {next: true, round}
    legal(s, m, p) {
      if (s.winner != null || !m || !(p >= 0 && p < s.hands.length)) return false;
      if (m.ev != null && m.ev !== s.ev) return false;        // tapped before the last move arrived
      if (s.phase === 'tally') return !!m.next && m.round === s.round;
      if (p !== s.turn) return false;
      const t = top(s);
      if (t && t.k === 'ask') return targets(s).includes(m.to);
      if (m.hit) return true;
      return !!m.stay && !t && hasCards(s.hands[p]);
    },
    apply(s0, m, p) {
      const s = clone(s0);
      s.mv++;
      if (m.next) { s.first = (s.first + 1) % s.hands.length; startRound(s); return s; }
      const t = top(s);
      if (t && t.k === 'ask') give(s, m.to);
      else if (m.hit) {
        if (t) t.left--; else s.at = p;
        // The third card of a Take Three still counts as part of it.
        if (t && !t.left) { t.left = 1; flip(s, p); t.left = 0; } else flip(s, p);
      } else { s.at = p; s.hands[p].st = 'stay'; logIt(s, { p, k: 'stay', n: points(s.hands[p]) }); }
      advance(s);
      return s;
    },
    legalMoves(s) {
      if (s.winner != null) return [];
      if (s.phase === 'tally') return [{ next: true, round: s.round }];
      if (logic.asking(s)) return targets(s).map(to => ({ to }));
      return [{ hit: true }, { stay: true }].filter(m => logic.legal(s, m, s.turn));
    },

    // The chance that the next card busts this hand, counting the cards still unseen.
    risk(s, p) {
      const h = s.hands[p], left = s.deck.length ? s.deck : s.out;
      return left.length ? left.filter(c => isNum(c) && h.n.includes(+c)).length / left.length : 0;
    },
    // A move for a bot. Easy goes by feel. Normal knows roughly when to stop. Hard
    // counts which cards are left (never their order) and watches the scores.
    botMove(s, p, level, rand = Math.random) {
      if (s.phase === 'tally') return { next: true, round: s.round };
      const h = s.hands[p], pick = a => a[Math.floor(rand() * a.length)];
      const ask = logic.asking(s);
      if (ask) {
        const to = targets(s), foes = to.filter(i => i !== p);
        if (level <= 1 || !foes.length) return { to: pick(foes.length && rand() < 0.8 ? foes : to) };
        const best = (list, score) => list.slice().sort((a, b) => score(b) - score(a))[0];
        if (ask.c === 'L') return { to: best(foes, i => -s.total[i] - points(s.hands[i])) };
        if (ask.c === 'F') return { to: best(foes, i => (s.total[i] * 40) / s.goal - points(s.hands[i])) };
        // Three more cards suit a nearly empty hand, and hurt a nearly full one.
        if (h.n.length <= (h.life ? 3 : 1)) return { to: p };
        const hurt = i => (s.hands[i].life ? 0.3 : 1) * s.hands[i].n.reduce((a, n) => a + n, 0) + s.total[i] * 0.05;
        return { to: best(foes, hurt) };
      }
      if (!logic.legal(s, { stay: true }, p)) return { hit: true };
      const now = points(h);
      if (level <= 1) return rand() < (now < 12 ? 0.95 : now < 22 ? 0.65 : now < 32 ? 0.35 : 0.12) ? { hit: true } : { stay: true };
      if (h.life) return { hit: true };
      if (level === 2) return now < 22 + rand() * 8 && h.n.length < 6 ? { hit: true } : { stay: true };
      const foes = s.hands.map((x, i) => i).filter(i => i !== p);
      const mine = s.total[p] + now, theirs = Math.max(...foes.map(i => s.total[i] + points(s.hands[i])));
      // Someone else has the game won if I stop here, so keep going.
      if (theirs >= s.goal && mine <= theirs) return { hit: true };
      const left = s.deck.length ? s.deck : s.out, dbl = h.m.includes('x2') ? 2 : 1, sum = h.n.reduce((a, n) => a + n, 0);
      let ev = 0;
      for (const c of left) {
        if (isNum(c)) ev += h.n.includes(+c) ? -now : +c * dbl + (h.n.length === 6 ? BONUS : 0);
        else if (c === 'x2') ev += sum;
        else if (c[0] === '+') ev += +c.slice(1);
        else if (c === 'L') ev += 5;
      }
      ev /= left.length || 1;
      // Safely past the goal and in front: take it.
      if (mine >= s.goal && mine > theirs) ev -= 4;
      return ev > 0 ? { hit: true } : { stay: true };
    },

    summary(s, names) {
      if (s.winner == null) return `Round ${s.round}`;
      const order = s.total.map((t, i) => i).filter(i => i !== s.winner).sort((a, b) => s.total[b] - s.total[a]);
      const who = i => names[i] || s.players[i].name;
      return `${s.total[s.winner]} points after ${s.round} round${s.round === 1 ? '' : 's'}. Next was ${who(order[0])} with ${s.total[order[0]]}.`;
    },
  };

  GAMES.lucky = Object.assign(GAMES.lucky || {}, logic);
  if (typeof module === 'object' && module.exports) module.exports = logic;
})(typeof self !== 'undefined' ? self : globalThis);
