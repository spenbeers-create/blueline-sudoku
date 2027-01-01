/* Stop the Press for 2 to 8: a true headline has a word missing, and everybody makes one
   up. The real one goes in with the fakes and everyone picks the one they believe. You
   get readers for spotting the truth, and for everyone who falls for yours. The last
   headline counts double.

   phase: 'write' everyone fills the gap · 'pick' everyone chooses · 'show' the answers are
          stamped one at a time · 'over'
   On one phone it goes around for the writing and again for the picking (`at`: whose go).
   Moves carry `at` (the shared clock) so every phone and the TV agree:
     {fake, round, at} · {pick: option, round, at} · {ready, round, at}: done looking at
     the answers · {close, at} once time is up · {gone, at}: they left the room. */
(function (root) {
  'use strict';
  const GAMES = root.BLGames || (root.BLGames = {});
  const FACTS = root.PRESS_FACTS || (typeof require === 'function' ? require('./press-data.js') : []);
  const MIN = 2, MAX = 8, LEN = 32, FEWEST = 5;                 // at least this many answers to pick from
  const TRUTH = 1000, FOOL = 500;                               // readers
  const INTRO_MS = 5000, WRITE_MS = 90000, PICK_MS = 50000, LATE_MS = 30000;
  const LEAD_MS = 1200, BEAT_MS = 3800, STAMP_MS = 1700, TAIL_MS = 14000;

  const clone = s => JSON.parse(JSON.stringify(s));
  function rng(seed) {
    let a = 0;
    for (let i = 0; i < seed.length; i++) a = (Math.imul(a ^ seed.charCodeAt(i), 2654435761) + i) | 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffle(arr, r) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  const list = names => (names.length < 2 ? names[0] || '' : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

  // ------------------------------------------------------------ comparing answers
  const tidy = t => String(t || '').replace(/["“”<>]/g, '').replace(/\s+/g, ' ').replace(/[\s.!,]+$/, '').trim();
  // "The Guinea-Pigs!" and "guinea pig" are the same answer.
  const words = t => tidy(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter((w, i, all) => w && (all.length < 2 || !/^(a|an|the|some|his|her|its|their)$/.test(w)));
  const stem = w => (w.length > 3 ? w.replace(/(sses|xes|ches|shes)$/, m => m.slice(0, -2)).replace(/ies$/, 'y').replace(/([^s])s$/, '$1') : w);
  const key = t => words(t).map(stem).join('');
  const same = (a, b) => key(a) === key(b);
  function near(a, b) {                                         // one letter out
    if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;
    let i = 0, x = a.length, y = b.length;
    while (i < x && i < y && a[i] === b[i]) i++;
    while (x > i && y > i && a[x - 1] === b[y - 1]) { x--; y--; }
    return Math.max(x, y) - i <= 1;
  }
  function isTrue(f, t) {
    const k = key(t), a = words(f.a).map(stem), w = words(t).map(stem);
    if ([f.a].concat(f.alt).some(x => same(x, t)) || near(k, key(f.a))) return true;
    return a.join('').length > 3 && w.some((_, i) => a.every((x, j) => w[i + j] === x));
  }

  const active = s => s.players.map((x, i) => i).filter(i => !s.players[i].gone);
  const fact = s => s.facts[s.round];
  const last = s => s.round === s.facts.length - 1;
  const did = (s, p) => (s.phase === 'write' ? s.fakes[p] != null : s.phase === 'pick' ? s.picks[p] != null : s.phase === 'show' ? !!s.ready[p] : true);
  const waiting = s => active(s).filter(p => !did(s, p));

  // Why an answer can't be used, or ''. It says the same thing for the real answer as for
  // someone else's, so it never gives the truth away.
  function why(s, p, text) {
    const t = tidy(text);
    if (!key(t)) return 'Type something first.';
    if (t.length > LEN) return 'That’s too long to print.';
    if (isTrue(fact(s), t) || Object.keys(s.fakes).some(k => +k !== p && same(s.fakes[k], t))) return 'That one’s taken. Try something else.';
    return '';
  }

  // Everything to choose from: the truth, everyone's fakes, and enough of ours to fill up.
  function layOut(s, at) {
    const f = fact(s), r = rng(`${s.seed}:${s.round}`), opts = [{ t: f.a, real: 1 }];
    Object.keys(s.fakes).forEach(k => opts.push({ t: s.fakes[k], by: +k }));
    for (const t of shuffle(f.fakes.slice(), r)) { if (opts.length >= FEWEST) break; if (!opts.some(o => same(o.t, t))) opts.push({ t }); }
    s.opts = shuffle(opts, r);
    s.phase = 'pick';
    s.at = 0;
    s.by = s.one ? 0 : at + PICK_MS;
  }
  const pickers = (s, i) => Object.keys(s.picks).map(Number).filter(p => s.picks[p] === i);
  // The order answers are stamped in: fakes somebody fell for, fewest first, then the truth.
  function order(s) {
    const n = s.opts.map((_, i) => pickers(s, i).length);
    return s.opts.map((_, i) => i).filter(i => n[i] && !s.opts[i].real).sort((a, b) => n[a] - n[b] || a - b).concat(s.opts.findIndex(o => o.real));
  }
  const showMs = s => LEAD_MS + order(s).length * BEAT_MS;
  function score(s, at) {
    const x = last(s) ? 2 : 1;
    s.gain = s.players.map((_, p) => {
      let g = s.picks[p] != null && s.opts[s.picks[p]].real ? TRUTH : 0;
      s.opts.forEach((o, i) => { if (o.by === p) g += FOOL * pickers(s, i).length; });
      return g * x;
    });
    s.gain.forEach((g, p) => { s.score[p] += g; });
    s.phase = 'show';
    s.shown = at;
    s.ready = {};
    s.by = s.one ? 0 : at + showMs(s) + TAIL_MS;
  }
  function open(s, at) {
    s.phase = 'write';
    s.fakes = {}; s.picks = {}; s.ready = {}; s.opts = []; s.gain = s.players.map(() => 0);
    s.at = 0;
    s.by = s.one ? 0 : at + INTRO_MS + WRITE_MS;
  }
  function next(s, at) {
    if (s.phase === 'write') layOut(s, at);
    else if (s.phase === 'pick') score(s, at);
    else if (last(s)) { s.phase = 'over'; s.by = 0; }
    else { s.round++; open(s, at); }
  }
  // Move on once everybody's in. Once most people are, the rest don't get long.
  function check(s, at) {
    const left = waiting(s).length;
    if (!left) next(s, at);
    else if (s.phase !== 'show' && left * 2 < active(s).length) s.by = Math.min(s.by, at + LATE_MS);
  }

  const best = s => Math.max(...active(s).map(i => s.score[i]));
  const num = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

  const logic = {
    id: 'press', name: 'Stop the Press', category: 'party', kind: 'turns', shared: true, again: 'New edition',
    blurb: 'Fill in the headline and fool everyone.',
    MIN, MAX, LEN, TRUTH, FOOL, LEAD_MS, BEAT_MS, STAMP_MS, FACTS, active, waiting, did, why, list, fact, last, order, pickers, showMs, isTrue, same, tidy, num,
    // opts: players [{name}], seed, one (one phone), rounds, skip (ids of stories had lately), at (now)
    create(opts = {}) {
      const seed = String(opts.seed || Math.random()), r = rng(seed), names = Array.isArray(opts.players) ? opts.players : [];
      const players = names.slice(0, MAX).map(p => ({ name: String(p.name || 'Player').slice(0, 20) }));
      while (players.length < MIN) players.push({ name: `Player ${players.length + 1}` });
      const rounds = [3, 5, 8].includes(+opts.rounds) ? +opts.rounds : 5, skip = opts.skip || [];
      // Stories nobody's seen first. If they run out, the ones from longest ago.
      const pool = shuffle(FACTS.slice(), r), old = f => skip.indexOf(f.id);
      const facts = pool.filter(f => old(f) < 0).concat(pool.filter(f => old(f) >= 0).sort((a, b) => old(b) - old(a))).slice(0, rounds).map(({ id, q, a, alt, fakes, note, topic }) => ({ id, q, a, alt, fakes, note, topic }));
      const s = { seed, facts, players, one: !!opts.one, round: 0, score: players.map(() => 0), shown: 0, ev: 0 };
      open(s, +opts.at || 0);
      return s;
    },
    turn: s => (s.one ? Math.min(s.at, s.players.length - 1) : waiting(s)[0] || 0),
    over: s => s.phase === 'over',
    canAct: (s, p) => s.phase !== 'over' && !!s.players[p] && !s.players[p].gone && (s.one ? s.phase === 'show' || p === s.at : !did(s, p)),
    // Everyone with the most readers, by seat.
    winner: s => active(s).filter(i => s.score[i] === best(s)),
    ranking: s => active(s).sort((a, b) => s.score[b] - s.score[a] || a - b).map(seat => ({ seat, note: num(s.score[seat]) })),

    legal(s, m, p) {
      if (!m || s.phase === 'over' || !s.players[p] || typeof m.at !== 'number') return false;
      if (m.gone) return !s.one && !s.players[p].gone;
      if (m.close) return !!s.by && m.at >= s.by;
      if (m.round !== s.round || !logic.canAct(s, p)) return false;
      if (m.fake != null) return s.phase === 'write' && !why(s, p, m.fake);
      if (m.pick != null) return s.phase === 'pick' && !!s.opts[m.pick] && s.opts[m.pick].by !== p;
      return !!m.ready && s.phase === 'show';
    },
    apply(s0, m, p) {
      const s = clone(s0);
      s.ev++;
      if (m.close) { next(s, m.at); return s; }
      if (m.gone) {
        s.players[p].gone = 1;
        if (active(s).length < MIN) { s.phase = 'over'; s.by = 0; } else check(s, m.at);
        return s;
      }
      if (m.fake != null) s.fakes[p] = tidy(m.fake);
      else if (m.pick != null) s.picks[p] = m.pick;
      else if (s.one) { next(s, m.at); return s; }
      else s.ready[p] = 1;
      if (s.one) { if (++s.at >= s.players.length) next(s, m.at); } else check(s, m.at);
      return s;
    },

    // How it ended, as seen from a seat (or from nobody's: the TV, or one phone).
    verdict(s, names, me = null) {
      const w = logic.winner(s), nm = i => names[i] || s.players[i].name, n = num(best(s));
      if (active(s).length < MIN) return { win: me == null ? null : w.includes(me), title: 'Everyone else left', text: `${list(w.map(nm))} finished with ${n} readers.`, piece: w[0] };
      const mine = me != null && w.includes(me), many = w.length > 1;
      return {
        win: me == null ? null : mine,
        title: many ? (mine ? 'You tied for first!' : 'It’s a tie!') : mine ? 'You win!' : `${nm(w[0])} wins!`,
        text: many ? `${list(w.map(nm))} each got ${n} readers.` : `${mine ? 'You sold it best, with' : 'The best-selling liar, with'} ${n} readers.`,
        piece: mine ? me : w[0],
      };
    },
    summary: (s, names) => logic.verdict(s, names).text,
  };
  GAMES.press = logic;
  if (typeof module === 'object' && module.exports) module.exports = logic;
})(typeof self !== 'undefined' ? self : globalThis);
