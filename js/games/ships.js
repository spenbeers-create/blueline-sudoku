/* Broadside: you each hide a fleet on a grid of sea, then take turns firing at squares on
   theirs. Hit every square of a ship and it sinks. Sink all of theirs first and you win.
   again: a hit gets you another shot. Both players place their ships at the same time
   (`secret` tells the hub that it can be both players' move at once).
   Squares are numbered row by row. A ship is { at, len, v }: its first square, how long
   it is, and whether it points down instead of across. */
(function (root) {
  'use strict';
  const GAMES = root.BLGames || (root.BLGames = {});
  const SEAS = { classic: { n: 10, name: 'Classic', fleet: [5, 4, 3, 3, 2] }, quick: { n: 8, name: 'Quick', fleet: [4, 3, 3, 2] } };
  const NAMES = { 5: 'Carrier', 4: 'Battleship', 3: 'Cruiser', 2: 'Patrol boat' };

  const sea = s => SEAS[s.size] || SEAS.classic;
  // The squares a ship covers, or null if it sticks out of the sea.
  function cells(x, n) {
    const r = Math.floor(x.at / n), c = x.at % n;
    if (!Number.isInteger(x.at) || x.at < 0 || r + (x.v ? x.len : 1) > n || c + (x.v ? 1 : x.len) > n) return null;
    return Array.from({ length: x.len }, (_, i) => x.at + i * (x.v ? n : 1));
  }
  function fair(fleet, size) {
    const z = SEAS[size] || SEAS.classic;
    if (!Array.isArray(fleet) || fleet.length !== z.fleet.length) return false;
    const used = new Set();
    return fleet.every((x, i) => {
      const at = x && x.len === z.fleet[i] && cells(x, z.n);
      return !!at && at.every(k => !used.has(k) && used.add(k));
    });
  }
  function random(size, rand = Math.random) {
    const z = SEAS[size] || SEAS.classic;
    for (;;) {
      const fleet = z.fleet.map(len => ({ at: Math.floor(rand() * z.n * z.n), len, v: rand() < 0.5 }));
      if (fair(fleet, size)) return fleet;
    }
  }
  const ready = s => !!(s.fleets[0] && s.fleets[1]);
  // How player p's fleet is doing: which ships have been sunk.
  const sunk = (s, p) => { const hit = new Set(s.shots[1 - p]); return (s.fleets[p] || []).map(x => cells(x, sea(s).n).every(k => hit.has(k))); };
  const isHit = (s, p, k) => s.fleets[1 - p].some(x => cells(x, sea(s).n).includes(k));

  const logic = {
    id: 'ships', name: 'Broadside', category: 'board', kind: 'turns', local: true, secret: true,
    blurb: 'Hide your fleet. Hunt theirs.',
    create(opts = {}) {
      const first = +opts.first === 1 ? 1 : 0;
      return { id: String(opts.seed || Math.random()), size: SEAS[opts.size] ? opts.size : 'classic', again: opts.again !== false, first, fleets: [null, null], shots: [[], []], turn: 0, ev: 0, last: null, winner: null };
    },
    turn: s => s.turn,
    canAct: (s, p) => s.winner == null && (ready(s) ? s.turn === p : (p === 0 || p === 1) && !s.fleets[p]),
    over: s => s.winner != null,
    winner: s => s.winner,
    // Moves: {place: fleet}, then {fire: square}
    legal(s, m, p) {
      if (!m || !logic.canAct(s, p)) return false;
      if (!ready(s)) return fair(m.place, s.size);
      return Number.isInteger(m.fire) && m.fire >= 0 && m.fire < sea(s).n ** 2 && !s.shots[p].includes(m.fire);
    },
    apply(s0, m, p) {
      const s = JSON.parse(JSON.stringify(s0));
      s.ev++;
      if (m.place) {
        s.fleets[p] = m.place.map(x => ({ at: x.at, len: x.len, v: !!x.v }));
        s.turn = ready(s) ? s.first : 1 - p;
        return s;
      }
      const was = sunk(s, 1 - p);
      s.shots[p].push(m.fire);
      const hit = isHit(s, p, m.fire), now = sunk(s, 1 - p), ship = now.findIndex((x, i) => x && !was[i]);
      s.last = { p, at: m.fire, hit, ship };
      if (now.every(Boolean)) s.winner = p;
      else if (!hit || !s.again) s.turn = 1 - p;
      return s;
    },
    legalMoves(s, seat) {
      const p = seat == null ? s.turn : seat;
      if (!logic.canAct(s, p)) return [];
      if (!ready(s)) return [{ place: random(s.size) }];
      return Array.from({ length: sea(s).n ** 2 }, (_, k) => ({ fire: k })).filter(m => !s.shots[p].includes(m.fire));
    },
    summary(s, names) {
      if (s.winner == null) return ready(s) ? `${names[s.turn]} to fire` : 'Hiding the ships';
      const w = s.winner, left = sunk(s, w).filter(x => !x).length;
      return `${names[w]} sank the whole fleet in ${s.shots[w].length} shots, with ${left} ship${left === 1 ? '' : 's'} still afloat.`;
    },
    SEAS, NAMES, sea, cells, fair, random, ready, sunk, isHit,
  };

  GAMES.ships = Object.assign(GAMES.ships || {}, logic);
  if (typeof module === 'object' && module.exports) module.exports = logic;
})(typeof self !== 'undefined' ? self : globalThis);
