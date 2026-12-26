/* Sudoku races in a room: everyone solves the same puzzle at once, each on their own
   phone. The puzzle is built before dealing, a shared countdown starts everyone
   together, and each phone reports how far along it is (rooms/{code}/prog/{seat}).
   On the phone it's the normal Sudoku board with everyone's piece racing along the line
   at the top; the board's side of it is BL.roomRace in app.js. */
(() => {
  'use strict';
  const BL = window.BL, O = window.Online, E = window.SudokuEngine, R = window.BLRooms;
  const parse = v => { try { return typeof v === 'string' ? JSON.parse(v) : v; } catch (e) { return null; } };
  const options = st => ({ variant: st.variant || 'classic', size: st.variant === 'killer' ? 9 : +st.size || 9, difficulty: st.difficulty || 'medium' });
  const describe = st => { const o = options(st); return `${BL.LEVEL_NAMES[o.difficulty] || 'Medium'} · ${BL.VARIANTS[o.variant]} ${BL.SIZES[o.size]}`; };

  // Everyone's progress, seat by seat. Anyone who left the room stopped where they were.
  const progress = r => (r.seats || []).map((u, i) => {
    const p = Object.assign({ status: 'racing', filled: 0, mistakes: 0 }, parse((r.prog || {})[i]));
    if (p.status === 'racing' && !(r.players || {})[u]) p.status = 'left';
    return p;
  });
  // The fastest finisher wins. It's over once somebody finishes, or nobody still can.
  function standing(progs) {
    let best = Infinity, who = null;
    progs.forEach((p, i) => { if (p.status === 'done' && p.time < best) { best = p.time; who = i; } });
    return { leader: who, over: who != null || progs.every(p => p.status !== 'racing'), winner: who != null ? who : 'draw' };
  }

  R.register('sudoku', {
    title: 'Sudoku', maxPlayers: 8,
    minPlayers: r => (r.screen ? 1 : 2),
    defaults: () => BL.pick(),
    rows(st) {
      const o = options(st);
      return [
        { key: 'variant', label: 'Style', value: o.variant, options: Object.entries(BL.VARIANTS) },
        { key: 'size', label: 'Grid', value: o.size, options: o.variant === 'killer' ? [[9, BL.SIZES[9]]] : Object.entries(BL.SIZES) },
        { key: 'difficulty', label: 'Level', value: o.difficulty, options: Object.entries(BL.LEVEL_NAMES) },
      ];
    },
    set: (st, key, v) => options(Object.assign({}, options(st), { [key]: v })),
    describe,
    note: () => 'Everyone solves the same puzzle. The first to finish wins, and three mistakes puts you out.',
    prepare: r => BL.generate(Object.assign({ seed: E.randomSeed() }, options(r.settings || {}))),
    start(r, entries, puzzle) {
      r.seats = entries.map(([uid]) => uid);
      r.state = JSON.stringify({ puzzle, total: puzzle.givens.filter(v => !v).length });
      r.startAt = O.now() + 6000;
    },
  });

  // Whoever sees the race end marks it, after a moment in case it was close.
  function settle(code, r, get) {
    if (r.status !== 'playing' || !standing(progress(r)).over) return 0;
    return setTimeout(() => { const now = get(); if (now && now.status === 'playing') R.finish(code, standing(progress(now)).winner); }, 1500);
  }

  // --------------------------------------------------------- on the phone
  let cur = null;
  function update(code, r, seat) {
    const st = parse(r.state);
    if (!st || !st.puzzle) return;
    if (!cur || cur.code !== code || cur.played !== r.played) {
      stop();
      const me = cur = { code, seat, r, played: r.played, prog: parse((r.prog || {})[seat]), ending: 0 };
      const ok = BL.roomRace.begin(st.puzzle, {
        id: `${code}:${r.played}`,
        delay: Math.max(0, (r.startAt || 0) - O.now() - 2550),
        alone: r.seats.length === 1,
        send: msg => report(me, msg, st.total),
        racers: mine => racers(me, mine, st.total),
        settled: () => me.r.status === 'over',
        canStart: () => R.canStart(),
        host: () => R.hostName(me.r),
        again: () => R.start(code),
        lobby: () => R.toLobby(code),
        leave: () => R.leave(),
      });
      if (!ok) { BL.toast('That puzzle arrived damaged. Start another one.'); cur = null; return; }
    }
    cur.r = r;
    cur.seat = seat;
    rival();
    if (!cur.ending) { const me = cur; me.ending = settle(code, r, () => (cur === me ? me.r : null)); }
  }
  // Everyone on the line. Mine comes from the board, so it's never behind.
  function racers(me, mine, total) {
    return progress(me.r).map((p, i) => {
      const it = i === me.seat;
      return { piece: R.pieceOf(me.r, me.r.seats[i]), name: R.nameOf(me.r, me.r.seats[i]), me: it, status: it ? mine.status : p.status, time: it ? mine.time : p.time || 0, pct: it ? mine.pct : p.status === 'done' ? 100 : Math.round((100 * (p.filled || 0)) / Math.max(1, total)) };
    });
  }
  // The rival the board reacts to is whoever is doing best out of everyone else.
  function rival() {
    const others = progress(cur.r).map((p, i) => ({ p, i })).filter(x => x.i !== cur.seat);
    if (!others.length) { BL.roomRace.refresh(); return; }
    const done = others.filter(x => x.p.status === 'done').sort((a, b) => a.p.time - b.p.time);
    const racing = others.filter(x => x.p.status === 'racing').sort((a, b) => b.p.filled - a.p.filled);
    const top = done[0] || racing[0] || others[0];
    const status = done.length ? 'done' : racing.length ? 'racing' : others.every(x => x.p.status === 'left') ? 'left' : 'out';
    BL.roomRace.rival({ status, filled: top.p.filled || 0, mistakes: top.p.mistakes || 0, time: top.p.time || 0 }, R.nameOf(cur.r, cur.r.seats[top.i]));
  }
  // Turn the board's messages into my progress in the room.
  function report(me, msg, total) {
    if (cur !== me) return;
    const p = Object.assign({ status: 'racing', filled: 0, mistakes: 0 }, me.prog || {});
    if (p.status !== 'racing') return;
    if (msg.t === 'progress') { p.filled = msg.filled; p.mistakes = msg.mistakes; }
    else if (msg.t === 'done') { p.status = 'done'; p.time = msg.time; p.filled = total; }
    else if (msg.t === 'out') p.status = 'out';
    p.cells = BL.roomRace.cells();
    p.mistakes = Math.max(p.mistakes || 0, BL.roomRace.mistakes());
    me.prog = p;
    O.roomProg(me.code, me.seat, JSON.stringify(p)).catch(() => {});
  }
  function stop() {
    if (!cur) return;
    clearTimeout(cur.ending);
    cur = null;
    if (BL.roomRace.active()) BL.roomRace.end();
  }

  window.BLSudokuRoom = { update, stop, standing, progress, settle, describe, options };
})();
