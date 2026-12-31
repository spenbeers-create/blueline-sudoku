/* The match screen: runs one game at a time, in a room, on one phone, or on your own.
   The game's rules (BLGames) say what's allowed and its view (BLViews) draws the table.
   This file carries moves between them, shows whose turn it is, hurries slow players,
   plays on for anyone who left, and shows the result.

   A view is { mount(el, ctx) -> { render(snap), destroy(), refresh?(), holdResult?(), shrinks? } }.
     snap, turn games: { state, viewer, canAct, draft, fresh }
     snap, races:      { state, viewer, mine, all, over, startAt }, all: everyone's progress by seat
     ctx: mode ('online' | 'local' | 'solo' | 'practice'), send(move) -> '' or why not,
       names, pieces, tags([{ tag, score }, …]) for the bar between two players, title(text),
       now(), quiet() (a TV is making the noise), setDraft(text), confirm, toast, redraw
   A game where several people can win together has verdict(state, names, seat) ->
   { win, title, text, piece } and returns a list of seats from winner(state). */
(() => {
  'use strict';
  const BL = window.BL, O = window.Online, UI = window.BLUI, GAMES = window.BLGames, VIEWS = window.BLViews;
  const esc = BL.esc;
  const $ = (s, el = document) => el.querySelector(s);
  const on = (root, sel, fn) => { const el = root.querySelector(sel); if (el) el.onclick = fn; };
  const parse = s => { try { return typeof s === 'string' ? JSON.parse(s) : s; } catch (e) { return null; } };
  const seed = () => Math.random().toString(36).slice(2);
  const myName = () => (BL.settings.name || '').trim() || 'You';
  const rooms = () => window.BLRooms;
  const menuOf = type => (window.BLMenus && window.BLMenus[type]) || {};

  const DUEL = ['chess', 'four', 'checkers', 'drop', 'ships'];                     // two players, facing each other
  const TURNS = ['chess', 'four', 'checkers', 'eights', 'drop', 'lucky', 'loot', 'ships'];  // one player at a time, no clock
  const HURRY_MS = 30000;                                                  // how long a hurried player gets
  const PATIENCE = 6000;                                                   // before "Hurry up" is offered

  let match = null;

  // In a secret game (Last Drop), or between rounds in a shared one (Lucky Seven), it can
  // be more than one player's move at once.
  const onMove = (g, s, seat) => (g.secret || g.shared ? g.canAct(s, seat) : g.turn(s) === seat);
  const between = (g, s) => (g.note && g.note(s)) || '';
  const turnKey = s => `${s.turn}:${s.moves ? s.moves.length : ''}:${s.ev != null ? s.ev : s.log ? s.log.length : ''}`;
  const gameOver = m => (m.rec && m.rec.status === 'over') || (m.game.kind === 'race' ? !m.room && m.game.done(m.mine) : m.game.over(m.state));

  // --------------------------------------------------------- set up, tear down
  function build(type, extra) {
    close();
    const g = GAMES[type];
    const m = match = Object.assign({ type, game: g, mode: 'local', seat: 0, state: null, mine: null, rec: null, draft: null, names: [], pieces: [], tags: [], heading: '', key: '', turnAt: Date.now(), shown: '' }, extra);
    const root = $('#play');
    root.className = `screen play w-${type}`;
    for (const id of ['#p-vs', '#p-body']) $(id).innerHTML = '';
    $('#p-vs').hidden = !DUEL.includes(type);
    $('#play').classList.toggle('duel', DUEL.includes(type));
    $('#p-result').hidden = true;
    $('#p-hurry').hidden = true;
    $('#p-clock').hidden = true;
    const live = fn => (...a) => (match === m ? fn(...a) : undefined);
    m.ctx = {
      mode: m.mode, local: m.mode === 'local', solo: m.mode === 'solo',
      toast: BL.toast, confirm: ask, redraw: live(render),
      send: async move => (match === m ? send(move) : 'No game open.'),
      now: () => (m.room ? O.now() : Date.now()),
      quiet: () => !!(m.rec && m.rec.screen),
      setDraft: text => { if (m.room && match === m) O.roomDraft(m.room, { seat: m.seat, text, n: m.state ? m.state.n : 0 }).catch(() => {}); },
      tags: live(list => { m.tags = list; versus(); }),
      title: live(text => { m.heading = text; head(); }),
      get names() { return m.names; }, get pieces() { return m.pieces; },
    };
    if (g.load && !(g.ready && g.ready())) g.load().catch(() => {});    // word lists: have them here before they're needed
    m.unfit = UI.fit($('#p-body'));
    m.inst = VIEWS[type].mount($('#p-body'), m.ctx);
    return m;
  }
  function open(m, state) {
    m.state = state;
    BL.show('play');
    render();
  }
  function close() {
    const m = match;
    if (!m) return;
    match = null;
    try { m.inst.destroy(); } catch (e) { /* already gone */ }
    m.unfit();
    $('#p-body').innerHTML = '';
    $('#p-body').style.marginBottom = '';
    $('#p-result').hidden = true;
  }
  // Back to the game's page from a game on this phone.
  function leave() {
    const type = match && match.type;
    close();
    window.BLHub.openMenu(type || 'fuse');
  }
  function back() {
    if (match && match.room) rooms().askLeave();
    else leave();
  }
  $('#p-back').onclick = back;
  BL.onBack('play', back);

  function ask(title, text, label, fn, danger) {
    BL.openSheet(`<h2 id="sheet-title">${esc(title)}</h2><p class="lede">${esc(text)}</p>
      <div class="actions"><button type="button" class="btn ${danger || label === 'Resign' ? 'danger' : 'primary'} big" data-a="yes">${esc(label)}</button><button type="button" class="btn" data-a="no">Cancel</button></div>`, {
      onMount: b => { on(b, '[data-a=yes]', () => { BL.closeSheet(); fn(); }); on(b, '[data-a=no]', () => BL.closeSheet()); },
    });
  }

  // ------------------------------------------------------- games on this phone
  const saved = type => { const x = BL.store.get(type + 'Local', null); return x && x.state && !GAMES[type].over(x.state) ? x : null; };
  const localNames = (type, s) => (s.players ? s.players.map(p => p.name) : type === 'chess' ? ['White', 'Black'] : ['Player 1', 'Player 2']);
  function pass(type, state, opts) {
    const names = localNames(type, state);
    open(build(type, { mode: 'local', opts, names, pieces: type === 'chess' ? [7, 4] : names.map((_, i) => i) }), state);
  }
  function startLocal(type, opts = {}) {
    const state = (menuOf(type).create || GAMES[type].create)(Object.assign({ seed: seed(), first: 0 }, opts));
    BL.store.set(type + 'Local', { state, opts, at: Date.now() });
    pass(type, state, opts);
  }
  function resumeLocal(type) {
    const x = saved(type);
    if (x) pass(type, x.state, x.opts || {}); else startLocal(type);
  }
  // The same settings again, with whoever didn't go first last time going first.
  function again(m) {
    if (m.mode === 'practice') { m.replay(); return; }
    const s = m.state, n = m.names.length, o = Object.assign({}, m.opts);
    if (m.type === 'lucky') o.first = typeof s.winner === 'number' ? s.winner : 0;
    else if (m.type !== 'chess' && m.type !== 'drop') o.first = ((m.opts && m.opts.first) || 0) + 1 < n ? ((m.opts && m.opts.first) || 0) + 1 : 0;
    startLocal(m.type, o);
  }

  // The part of a game's page for passing one phone around: carry on with the game you
  // left, or pick the settings and start another. note(state) says how far along it is.
  // min, max: how many can play. named: ask what everyone's called, for games where you
  // have to talk about each other. opts(settings) -> what the game is created with.
  function onePhone(el, type, { min = 2, max = 2, settings = true, named = false, note = () => '', opts = st => st } = {}) {
    const x = saved(type), d = rooms().def(type), key = type + 'Pass';
    const pick = () => Object.assign({}, d.defaults ? d.defaults() : {}, BL.store.get(key, null) || { people: Math.min(min + 1, max) });
    const nameOf = (st, i) => (named && String((st.names || [])[i] || '').trim()) || `Player ${i + 1}`;
    const box = document.createElement('div');
    box.className = 'one-phone';
    box.innerHTML = (x ? UI.goCard('data-a="resume"', 'Keep going', `On this phone · ${note(x.state)}`, 'hot') : '')
      + UI.goCard('data-a="pass"', 'Pass one phone around', max > 2 ? `${min} to ${max} players, no internet needed` : 'Two players, no internet needed');
    el.appendChild(box);
    on(box, '[data-a=resume]', () => { UI.sfx('tap'); resumeLocal(type); });
    const go = () => {
      const st = pick(), o = Object.assign({}, opts(st));
      if (max > 2) o.players = Array.from({ length: Math.min(max, Math.max(min, st.people)) }, (_, i) => ({ name: nameOf(st, i) }));
      startLocal(type, o);
    };
    const setUp = () => {
      const rows = () => {
        const st = pick();
        return UI.rows((max > 2 ? [{ key: 'people', label: 'Players', value: st.people, options: Array.from({ length: max - min + 1 }, (_, i) => [i + min, String(i + min)]) }] : []).concat(settings && d.rows ? d.rows(st, true) : []));
      };
      const names = () => { const st = pick(); return !named ? '' : Array.from({ length: st.people }, (_, i) => `<label class="op-name">${UI.piece(i, nameOf(st, i))}<input class="input" maxlength="14" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="next" data-n="${i}" placeholder="Player ${i + 1}" aria-label="Player ${i + 1}’s name" value="${esc((st.names || [])[i] || '')}"></label>`).join(''); };
      BL.openSheet(`<h2 id="sheet-title">Pass one phone around</h2>${x ? '<p class="lede">This replaces the game you left on this phone.</p>' : ''}<div id="op-rows">${rows()}</div>${named ? `<div class="op-names" id="op-names">${names()}</div>` : ''}
        <div class="actions"><button type="button" class="btn primary big" data-a="go">Start</button></div>`, {
        onMount: b => {
          UI.onRows($('#op-rows', b), (k, v) => {
            const st = pick(), people = st.people;
            UI.sfx('tap');
            BL.store.set(key, k === 'people' ? Object.assign(st, { people: +v }) : Object.assign({}, d.set(st, k, v), { people }));
            $('#op-rows', b).innerHTML = rows();
            if (named && k === 'people') $('#op-names', b).innerHTML = names();
          });
          if (named) {
            const box = $('#op-names', b);
            box.addEventListener('input', e => {
              const st = pick(), i = +e.target.dataset.n, all = Array.from({ length: max }, (_, k) => (st.names || [])[k] || '');
              all[i] = e.target.value.slice(0, 14);
              BL.store.set(key, Object.assign(st, { names: all }));
              e.target.previousElementSibling.outerHTML = UI.piece(i, nameOf(st, i));
            });
            box.addEventListener('keydown', e => { if (e.key === 'Enter') { const nx = $(`[data-n="${+e.target.dataset.n + 1}"]`, box); if (nx) nx.focus(); else e.target.blur(); } });
          }
          on(b, '[data-a=go]', () => { BL.closeSheet(); UI.sfx('go'); go(); });
        },
      });
    };
    on(box, '[data-a=pass]', () => {
      UI.sfx('tap');
      if (max > 2 || (settings && d.rows) || x) setUp(); else go();
    });
  }

  // A word on your own. cfg: { state, prog, title, save(progress), done(m), result(m) }
  function openSolo(type, cfg) {
    const g = GAMES[type], m = build(type, { mode: 'solo', soloCfg: cfg, names: [myName()], pieces: [BL.settings.piece] });
    m.mine = Object.assign(g.progress(), cfg.prog || {});
    if (!m.mine.started) m.mine.started = Date.now();
    open(m, cfg.state);
  }
  // A timed game on your own: a quiz, or how long you can keep a fuse alive.
  function startPractice(type, cfg) {
    const g = GAMES[type];
    const m = build(type, { mode: 'practice', cfg, names: [myName()], pieces: [BL.settings.piece], replay: () => startPractice(type, cfg) });
    open(m, g.apply(g.create(Object.assign({ seed: seed(), players: [{ name: myName() }] }, cfg)), { start: true, at: Date.now() }, 0));
  }

  // ------------------------------------------------------------------ rooms
  // The room (rooms.js) hands over its record every time anything in it changes.
  function playRoom(code, r, seat) {
    const s = parse(r.state);
    if (!s) return;
    const fresh = !match || match.room !== code || match.type !== r.game || match.played !== r.played;
    if (fresh) {
      if (BL.sheetOpen()) BL.closeSheet();
      build(r.game, { mode: 'online', room: code, played: r.played });
    }
    const m = match;
    m.seat = seat; m.rec = r; m.state = s; m.draft = r.draft || null;
    m.names = r.seats.map(u => rooms().nameOf(r, u));
    m.pieces = r.seats.map(u => rooms().pieceOf(r, u));
    if (m.game.kind === 'race') race(m, r, seat);
    else if (r.status === 'playing' && m.game.over(s)) settle(m, s, 1500);
    if (fresh || $('#play').hidden) BL.show('play');
    render();
  }
  // Mark the room's game finished. Whoever made the last move does it right away; the
  // others back them up in case that phone has gone.
  function settle(m, s, wait) {
    const w = m.game.winner(s);
    if (!wait) { rooms().finish(m.room, w); return; }
    if (m.settling) return;
    m.settling = setTimeout(() => { m.settling = 0; if (match === m && m.rec.status === 'playing') rooms().finish(m.room, w); }, wait);
  }

  // A race: everyone works on the same word. Your progress is kept here while a guess
  // is on its way.
  function race(m, r, seat) {
    const g = m.game, prog = r.prog || {};
    const mine = parse(prog[seat]) || g.progress();
    if (!m.mine || (mine.guesses || []).length >= (m.mine.guesses || []).length) m.mine = mine;
    // First to solve it wins, by the shared clock. Anyone who left counts as done.
    let best = Infinity, who = null, tie = false, open = false;
    r.seats.forEach((u, i) => {
      const p = i === seat ? m.mine : parse(prog[i]);
      if (p && p.solved) { if (p.time < best) { best = p.time; who = i; tie = false; } else if (p.time === best) tie = true; }
      else if (!(p && p.done) && (r.players || {})[u]) open = true;
    });
    m.progress = r.seats.map((u, i) => (i === seat ? m.mine : parse(prog[i])));
    if (r.status === 'playing' && (who != null || !open)) rooms().finish(m.room, who == null || tie ? 'draw' : who);
  }

  // ------------------------------------------------------------------ moves
  function send(move) {
    const m = match, g = m.game;
    if (m.rec && m.rec.status === 'over') return 'This game is over.';
    if (g.kind === 'race') return guess(m, move);
    if (g.over(m.state)) return 'This game is over.';
    const seat = m.mode === 'local' ? g.turn(m.state) : m.seat;
    if (!g.legal(m.state, move, seat)) return 'That move isn’t allowed.';
    if (m.room) return sendRoom(m, move, seat);
    m.state = g.apply(m.state, move, seat);
    if (m.mode === 'local') BL.store.set(m.type + 'Local', { state: m.state, opts: m.opts, at: Date.now() });
    render();
    return '';
  }
  const step = (g, cur, move, seat) => { const s = parse(cur); return s && g.legal(s, move, seat) ? JSON.stringify(g.apply(s, move, seat)) : undefined; };
  async function sendRoom(m, move, seat) {
    try {
      const res = await O.roomMove(m.room, cur => step(m.game, cur, move, seat));
      if (!res) return move.word != null ? 'late' : '';
      const s = parse(res);
      if (s && m.game.over(s)) settle(m, s, 0);
    } catch (e) { BL.toast('Couldn’t reach the room. Check your connection.'); }
    return '';
  }
  async function guess(m, move) {
    const g = m.game;
    if (g.ready && !g.ready()) {
      try { await g.load(); } catch (e) { return 'The words didn’t load. Check your connection.'; }
      if (match !== m) return '';
    }
    const why = g.check(m.state, m.mine, move);
    if (why) return why;
    const started = m.mine.started || Date.now();
    m.mine = Object.assign(g.advance(m.state, m.mine, Object.assign({}, move, { time: move.time != null ? move.time : Date.now() - started })), { started });
    if (m.room) O.roomProg(m.room, m.seat, JSON.stringify(m.mine)).catch(() => BL.toast('Couldn’t save that guess. Check your connection.'));
    if (m.soloCfg) {
      if (m.soloCfg.save) m.soloCfg.save(m.mine);
      if (g.done(m.mine) && m.soloCfg.done) m.soloCfg.done(m);
    }
    render();
    return '';
  }

  // -------------------------------------------------------- slow and missing players
  // When it's someone else's turn you can hurry them: they get 30 seconds, then one
  // sensible move is made for them and the game goes on.
  function hurryInfo(m) {
    if (!m || !m.room || !m.rec || !TURNS.includes(m.type) || gameOver(m) || between(m.game, m.state)) return null;
    const s = m.state, slow = m.game.turn(s), h = m.rec.hurry;
    return { slow, mine: onMove(m.game, s, m.seat), active: h && h.seat === slow && h.key === turnKey(s) ? h : null };
  }
  const present = (m, i) => !!(m.rec.players || {})[m.rec.seats[i]];
  async function hurryUp() {
    const m = match, h = hurryInfo(m);
    if (!h || h.mine || h.active) return;
    UI.sfx('tap');
    try { await O.roomHurry(m.room, { seat: h.slow, key: turnKey(m.state), at: O.now() + HURRY_MS, by: O.me() }); } catch (e) { BL.toast('Couldn’t send that. Check your connection.'); }
  }
  $('#p-hurry').onclick = hurryUp;
  function hurry() {
    const m = match, pill = $('#p-hurry'), box = $('#p-clock'), h = hurryInfo(m);
    const offer = !!h && !h.mine && !h.active && present(m, h.slow) && Date.now() - m.turnAt > PATIENCE;
    if (pill.hidden === offer) { pill.hidden = !offer; $('#play').classList.toggle('hurrying', offer); }
    if (offer) { const t = `Hurry<i> ${esc(m.names[h.slow] || 'them')}</i>`; if (pill.dataset.t !== t) { pill.dataset.t = t; pill.lastElementChild.innerHTML = t; } }
    if (!h || !h.active) {
      // My hurried turn ended: say so if it was the clock, not me, that ended it.
      if (m && m.hurried && h && h.slow !== m.seat && O.now() >= m.hurried.at) BL.toast('Time ran out, so a move was made for you.');
      if (m) m.hurried = null;
      box.hidden = true;
      return;
    }
    const left = Math.max(0, h.active.at - O.now()), sec = Math.ceil(left / 1000);
    box.hidden = false;
    box.className = `p-clock${h.mine ? ' mine' : ''}${sec <= 10 ? ' low' : ''}`;
    $('p', box).innerHTML = h.mine ? `<b>Hurry up!</b> A move is made for you in ${sec}` : `<b>${esc(m.names[h.slow] || 'They')}</b> has ${sec} second${sec === 1 ? '' : 's'}`;
    $('i', box).style.transform = `scaleX(${Math.min(1, left / HURRY_MS)})`;
    if (h.mine && !m.hurried) { UI.sfx('bad'); BL.buzz([90, 60, 90]); }
    if (h.mine) m.hurried = h.active;
  }
  // Makes one move for someone else: they ran out of time, or they've left.
  async function moveFor(m, seat, note) {
    if (m.busy) return;
    m.busy = true;
    const g = m.game, s = m.state, key = turnKey(s);
    const move = TURNS.includes(m.type) ? window.BLAuto.pick(m.type, s, seat) : { gone: true };
    if (move) {
      if (m.type === 'chess' || move.gone) move.at = O.now();
      try {
        const res = await O.roomMove(m.room, cur => { const c = parse(cur); return c && (move.gone || turnKey(c) === key) ? step(g, c, move, seat) : undefined; });
        const n = parse(res);
        if (n && g.over(n)) settle(m, n, 0);
        if (res && note) BL.toast(note);
      } catch (e) { /* someone else got there first */ }
    }
    m.busy = false;
  }
  // The first person still here plays on for anyone who left. The rest back them up.
  function coverLeavers(m) {
    const g = m.game, s = m.state;
    if (!m.rec || m.rec.status !== 'playing' || g.kind === 'race' || g.over(s) || between(g, s)) return;
    const gone = m.rec.seats.map((u, i) => i).filter(i => !present(m, i));
    const seat = !gone.length ? null : TURNS.includes(m.type) ? gone.find(i => onMove(g, s, i)) : gone.find(i => g.legal(s, { gone: true, at: O.now() }, i));
    if (seat == null) { m.goneKey = ''; return; }
    const key = `${seat}:${turnKey(s)}`;
    if (m.goneKey !== key) { m.goneKey = key; m.goneAt = Date.now(); }
    const first = m.rec.seats.findIndex((u, i) => present(m, i)) === m.seat;
    if (Date.now() - m.goneAt < (first ? 1300 : 4000)) return;
    m.goneAt = Date.now();
    moveFor(m, seat);
  }
  setInterval(() => {
    const m = match;
    if (!m || !m.room || !m.state || $('#play').hidden) return;
    hurry();
    const h = hurryInfo(m), now = O.now();
    if (h && h.active) {
      const late = now - h.active.at;
      // Whoever hurried them makes the move; anyone else steps in if they've gone.
      if (late >= 8000 || (!h.mine && late >= (h.active.by === O.me() ? 0 : 4000))) moveFor(m, h.slow, `Time’s up. A move was made for ${m.names[h.slow] || 'them'}.`);
    }
    coverLeavers(m);
  }, 500);

  // --------------------------------------------------------------- the screen
  // A view can keep the result back until its last reveal has been seen.
  const held = m => !!(m.inst.holdResult && m.inst.holdResult());

  function head() {
    const m = match;
    if (!m || !m.state) return;
    const g = m.game, s = m.state, name = menuOf(m.type).title || g.name;
    let title = m.heading;
    if (!title) {
      if (m.soloCfg) title = m.soloCfg.title || name;
      else if (gameOver(m)) title = held(m) && (g.quiz || g.secret) ? 'Last round' : 'Game over';
      else if (g.quiz) title = s.rounds ? `Round ${s.round} of ${s.rounds}` : `Round ${s.round}`;
      else if (g.kind === 'race') title = name;
      else if (between(g, s)) title = between(g, s);
      else if (m.mode !== 'local' && onMove(g, s, m.seat)) title = 'Your turn';
      else title = `${m.names[g.turn(s)] || 'Someone'}’s turn`;
    }
    const where = m.room ? `Room ${m.room}${m.rec && m.rec.screen ? ', on the TV' : ''}` : m.mode === 'local' ? 'On this phone' : 'On your own';
    const h1 = $('#p-title');
    if (h1.textContent !== title) h1.textContent = title;
    $('#p-sub').textContent = title === name ? where : `${name} · ${where}`;
    $('#play').classList.toggle('my-turn', m.mode === 'online' && !gameOver(m) && !between(g, s) && g.kind === 'turns' && onMove(g, s, m.seat));
  }
  // The line between two players. You're always on the left.
  function versus() {
    const m = match;
    if (!m || !m.state || !DUEL.includes(m.type)) return;
    const g = m.game, s = m.state;
    if (s.n > 2) {      // free for all: whose turn it is, and who's next
      const t = g.turn(s), order = [t, (t + 1) % s.n];
      UI.versus($('#p-vs'), { turn: gameOver(m) ? -1 : 0, seats: order.map((i, k) => Object.assign({ piece: m.pieces[i], name: m.names[i] || '', me: m.mode === 'online' && i === m.seat }, m.tags[i], k ? { tag: 'Next' } : {})) });
      return;
    }
    const order = m.mode === 'online' && m.seat === 1 ? [1, 0] : [0, 1];
    const both = g.secret && !gameOver(m) && [0, 1].every(i => g.canAct(s, i));
    const turn = gameOver(m) || both ? -1 : order.indexOf(g.turn(s));
    UI.versus($('#p-vs'), { turn, seats: order.map(i => Object.assign({ piece: m.pieces[i], name: m.names[i] || '', me: m.mode === 'online' && i === m.seat }, m.tags[i])) });
  }

  function render() {
    const m = match;
    if (!m || !m.state) return;
    const g = m.game, s = m.state, over = gameOver(m);
    const key = g.kind === 'race' ? '' : turnKey(s);
    const moved = key !== m.key;
    if (moved) { m.key = key; m.turnAt = Date.now(); }
    let snap;
    if (g.kind === 'race') snap = { state: s, viewer: m.seat, mine: m.mine, all: m.progress, over, startAt: m.rec && m.rec.startAt };
    else {
      const viewer = m.mode === 'local' && !['chess', 'four', 'checkers'].includes(m.type) ? g.turn(s) : m.seat;
      snap = { state: s, viewer, canAct: !over && (m.mode === 'local' || (g.canAct ? g.canAct(s, m.seat) : g.turn(s) === m.seat)), draft: m.draft, fresh: moved };
    }
    m.inst.render(snap);
    if (match !== m) return;
    head();
    versus();
    result();
    if (m.room) hurry();
  }

  // -------------------------------------------------------------- the result
  // What a finished game says: { win, piece, name, title, text, list, extra, next, wait, buttons }
  function outcome(m) {
    const g = m.game, menu = menuOf(m.type);
    if (m.soloCfg) return g.done(m.mine) ? m.soloCfg.result(m) : null;
    if (m.mode === 'practice') return g.over(m.state) ? menu.result(m) : null;
    if (m.room) return roomOutcome(m);
    if (!g.over(m.state)) return null;
    const buttons = [{ label: g.again || 'Play again', cls: 'primary', run: () => again(m) }, { label: 'Done', run: leave }];
    if (g.verdict) return Object.assign(told(m, null), { win: true, buttons });
    const w = g.winner(m.state), draw = typeof w !== 'number';
    return {
      win: draw ? null : true, piece: draw ? null : m.pieces[w], name: m.names[w], title: draw ? 'It’s a draw' : `${m.names[w]} wins`, text: g.summary(m.state, m.names),
      list: standings(m), buttons,
    };
  }
  // Games where several people win together (Imposter) say how it ended in their own words.
  function told(m, seat) {
    const v = m.game.verdict(m.state, m.names, seat);
    return { win: v.win, title: v.title, text: v.text, piece: v.piece == null ? null : m.pieces[v.piece], name: v.piece == null ? '' : m.names[v.piece] };
  }
  // Everyone's place at the end, for games with more than two players.
  function standings(m) {
    const g = m.game;
    if (!g.ranking || m.names.length < 3) return null;
    return g.ranking(m.state).map(x => ({ piece: m.pieces[x.seat], name: m.names[x.seat], note: x.note, me: m.mode === 'online' && x.seat === m.seat }));
  }
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  function roomOutcome(m) {
    const g = m.game, r = m.rec, R = rooms(), isRace = g.kind === 'race';
    if (!gameOver(m)) {
      if (!isRace || !g.done(m.mine)) return null;
      return { win: null, title: m.mine.solved ? `You got it in ${m.mine.guesses.length}` : 'You’re out of guesses', wait: 'Waiting for the others to finish', buttons: [] };
    }
    const w = r.status === 'over' && r.winner != null ? r.winner : isRace ? 'draw' : g.winner(m.state);
    const won = typeof w === 'number', me = w === m.seat;
    let text = r.quit != null ? `${m.names[r.quit]} left the game.` : isRace ? '' : g.summary(m.state, m.names);
    if (isRace && m.state.word) text = `The word was ${m.state.word.toUpperCase()}. ${m.mine.solved ? `You solved it in ${plural(m.mine.guesses.length, 'guess', 'guesses')}.` : m.mine.done ? 'You ran out of guesses.' : me ? '' : 'They beat you to it.'}`.trim();
    // How the room stands: wins for two-player games, final places for the rest.
    let list = isRace ? raceList(m) : standings(m);
    const people = R.byJoin(r), score = r.score || {};
    if (!list && people.length > 1) list = people.map(([u, p]) => ({ piece: R.pieceOf(r, u), name: p.name, n: score[u] || 0, me: u === O.me() })).sort((a, b) => b.n - a.n).map(x => Object.assign(x, { note: plural(x.n, 'win') }));
    const can = R.canStart(), next = R.nextUp(r, w, O.me()), over = r.status === 'over';
    return Object.assign({
      win: won ? me : null, piece: won ? m.pieces[w] : null, name: won ? m.names[w] : '',
      title: won ? (me ? 'You win!' : `${m.names[w]} wins`) : isRace ? 'Nobody got it' : 'It’s a draw', text, list, next,
      wait: over && !can ? `Waiting for ${R.hostName(r)} to start the next game` : '',
      buttons: (over && can ? [{ label: next ? 'Next game' : g.again || 'Play again', cls: 'primary', run: () => R.start(m.room) }, { label: 'Settings', run: () => R.toLobby(m.room) }] : []).concat({ label: 'Leave', run: () => R.askLeave() }),
    }, g.verdict && g.over(m.state) ? told(m, m.seat) : null);
  }
  function raceList(m) {
    const rows = m.names.map((name, i) => {
      const p = m.progress && m.progress[i], solved = p && p.solved;
      return { piece: m.pieces[i], name, me: i === m.seat, v: solved ? p.time : 1e12, note: solved ? plural(p.guesses.length, 'guess', 'guesses') : p && p.done ? 'Missed it' : 'Not solved' };
    });
    return rows.sort((a, b) => a.v - b.v);
  }

  function result() {
    const m = match, box = $('#p-result');
    const x = held(m) ? null : outcome(m);
    if (!x) { box.hidden = true; m.shown = ''; } else panel(box, x, m);
    makeRoom(m, box);
  }
  // Tells the table how tall the result is (--res). A board (shrinks) moves up out of
  // its way, so you can still see how the game ended.
  function makeRoom(m, box) {
    const body = $('#p-body'), h = box.hidden ? 0 : box.offsetHeight, gap = h && m.inst.shrinks ? `${Math.max(0, body.parentNode.clientHeight - box.offsetTop - 22)}px` : '';
    if (body.style.getPropertyValue('--res') !== `${h}px`) body.style.setProperty('--res', `${h}px`);
    if (body.style.marginBottom !== gap) body.style.marginBottom = gap;
  }
  function panel(box, x, m) {
    const key = JSON.stringify(x);
    if (m.shown === key && !box.hidden) return;
    const first = !m.shown || box.hidden, big = !!(x.buttons.length || x.wait) && gameOver(m);
    m.shown = key;
    box.className = `p-result${first ? ' in' : ''}${x.win === true ? ' won' : ''}`;
    box.innerHTML = `
      <div class="res-top">${x.piece == null ? '' : UI.piece(x.piece, x.name, 'res-tok')}<div><h2>${esc(x.title)}</h2>${x.text ? `<p>${esc(x.text)}</p>` : ''}</div></div>
      ${x.extra || ''}
      ${x.list && x.list.length ? `<ol class="places${x.list.length > 4 ? ` many" style="--rows:${Math.ceil(x.list.length / 2)}` : ''}">${x.list.map(p => `<li class="${p.me ? 'me' : ''}">${UI.piece(p.piece, p.name)}<b>${esc(p.name)}</b><span>${esc(p.note)}</span></li>`).join('')}</ol>` : ''}
      ${x.next ? `<p class="res-next">${esc(x.next)}</p>` : ''}
      ${x.wait ? `<p class="wait-line"><span class="spinner"></span>${esc(x.wait)}</p>` : ''}
      ${x.buttons.length ? `<div class="res-btns">${x.buttons.map((b, i) => `<button type="button" class="btn ${b.cls || ''}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div>` : ''}`;
    box.hidden = false;
    box.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => { UI.sfx('tap'); x.buttons[+b.dataset.i].run(); }; });
    if (first && big && !m.cheered) {
      m.cheered = true;
      if (!m.ctx.quiet()) UI.sfx(x.win === false ? 'lose' : x.win ? 'win' : 'nice');
      if (x.win) UI.cheer();
    }
  }

  // ---------------------------------------------------------------- the menu
  $('#p-menu').onclick = () => {
    const m = match;
    if (!m) return;
    const menu = menuOf(m.type), name = menu.title || m.game.name, live = !gameOver(m);
    BL.openSheet(`
      <h2 id="sheet-title">${esc(name)}</h2>
      <div class="actions">
        ${menu.look ? `<button type="button" class="btn" data-a="look">${esc(menu.lookLabel || 'Board and pieces')}</button>` : ''}
        ${menu.how ? '<button type="button" class="btn" data-a="how">How to play</button>' : ''}
        ${live && ['local', 'practice'].includes(m.mode) ? '<button type="button" class="btn" data-a="restart">Start over</button>' : ''}
        <button type="button" class="btn ${m.room ? 'danger' : ''}" data-a="leave">${m.room ? 'Leave the room' : m.mode === 'local' ? 'Save it for later' : 'Leave'}</button>
        <button type="button" class="btn ghost" data-a="x">Keep playing</button>
      </div>`, {
      onMount: b => {
        on(b, '[data-a=look]', () => menu.look(() => { if (match && match.inst.refresh) match.inst.refresh(); render(); }));
        on(b, '[data-a=how]', () => BL.openSheet(`<h2 id="sheet-title">How to play</h2><div class="how-text">${menu.how}</div><div class="actions"><button type="button" class="btn primary big" data-a="x">Got it</button></div>`, { onMount: bb => on(bb, '[data-a=x]', () => BL.closeSheet()) }));
        on(b, '[data-a=restart]', () => { BL.closeSheet(); if (m.replay) m.replay(); else startLocal(m.type, m.opts); });
        on(b, '[data-a=leave]', () => { BL.closeSheet(); back(); });
        on(b, '[data-a=x]', () => BL.closeSheet());
      },
    });
  };

  window.BLMatch = { startLocal, resumeLocal, saved, onePhone, openSolo, startPractice, playRoom, close, leave, again, current: () => match };
})();
