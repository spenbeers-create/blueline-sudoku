/* TV mode: a big screen (a TV's web browser, or a laptop plugged into the TV) shows
   the game while everyone plays on their own phone. The screen makes the room, shows
   the code, the website and a QR code, lets people pick settings, then runs the show.
   Most games use the same table as the phones (BLViews, with ctx.mode 'tv' and nobody
   at the front). A game that looks different here adds its own to window.BLTVGames:
     { mount(el, ctx) -> { render(snap), destroy(), holdMs?, outcome?() } }, where
     ctx.room() is the room's whole record. holdMs (or holdMs()): how long the table
     needs to show how it ended before the result goes up. */
(() => {
  'use strict';
  const BL = window.BL, O = window.Online, R = window.BLRooms, UI = window.BLUI, ART = window.BLArt, GAMES = window.BLGames, VIEWS = window.BLViews;
  const OWN = window.BLTVGames || (window.BLTVGames = {});
  const esc = BL.esc;
  const $ = (s, el = document) => el.querySelector(s);
  const parse = s => { try { return typeof s === 'string' ? JSON.parse(s) : s; } catch (e) { return null; } };
  const DUEL = ['chess', 'four', 'checkers', 'drop', 'ships'];
  let tv = null;

  const screen = () => $('#tv'), main = () => $('#tv-main');
  const soundOn = () => BL.store.get('tvSound', true) !== false;
  // Only touch the page when something changed, so the remote's focus stays put.
  const put = (el, html) => { if (!el || el.dataset.html === html) return false; el.innerHTML = html; el.dataset.html = html; return true; };

  const ICONS = {
    sound: '<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"/>',
    mute: '<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M17 9.500l5 5M22 9.500l-5 5"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    exit: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

  function shell() {
    const root = screen();
    root.className = `screen tv w-${tv.type}`;
    root.innerHTML = `
      <header class="tv-top">
        <span class="tv-brand">Blueline</span>
        <span class="tv-title"></span>
        <span class="tv-info" id="tv-info" role="status"></span>
        <span class="tv-tag" id="tv-tag" hidden>Room <b></b></span>
        <button type="button" class="icon-btn" data-a="sound" aria-label="Sound">${icon(soundOn() ? 'sound' : 'mute')}</button>
        <button type="button" class="icon-btn" data-a="full" aria-label="Full screen">${icon('full')}</button>
        <button type="button" class="icon-btn" data-a="exit" aria-label="Exit TV mode">${icon('exit')}</button>
      </header>
      <main class="tv-main" id="tv-main"></main>
      <div class="tv-hurry" id="tv-hurry" hidden></div>
      <div class="tv-over" id="tv-over" hidden></div>`;
    $('[data-a=sound]', root).onclick = e => { BL.store.set('tvSound', !soundOn()); e.currentTarget.innerHTML = icon(soundOn() ? 'sound' : 'mute'); UI.sfx('good'); };
    $('[data-a=full]', root).onclick = () => {
      try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) { /* not supported */ }
    };
    $('[data-a=exit]', root).onclick = askExit;
  }
  const info = text => { const el = $('#tv-info'); if (el && el.textContent !== text) el.textContent = text; };

  // The TV remembers its room, so reloading the page goes straight back to it.
  const BACK_MS = 20 * 60000;
  const keep = () => { tv.kept = Date.now(); BL.store.set('tvRoom', { type: tv.type, code: tv.code, at: tv.kept }); };
  async function resume() {
    const last = BL.store.get('tvRoom', null);
    if (!last || !last.code || !(Date.now() - last.at < BACK_MS)) return;
    try {
      const r = await O.getRoom(last.code);
      if (!r || r.screen !== O.me() || r.game !== last.type || R.versionTrouble(r)) { BL.store.set('tvRoom', null); return; }
      if (!tv && BL.screen() === 'hub' && !BL.sheetOpen()) open(last.type);
    } catch (e) { /* offline */ }
  }
  async function open(type) {
    if (!O.configured()) { BL.toast('Online play isn’t set up yet.'); return; }
    close();
    const me = tv = { type, code: null, room: undefined, stop: null, inst: null, played: null, qr: '', wake: null, tags: [], names: [], pieces: [], tick: 0, overT: 0, overKey: '' };
    BL.show('tv');
    shell();
    main().innerHTML = '<div class="tv-wait"><span class="spinner"></span><span>Setting up the room</span></div>';
    try {
      await O.ready();
      let code = null;
      // Reloading the page on the TV picks its room back up.
      const prev = BL.store.get('tvRoom', null);
      if (prev && prev.type === type) { const r = await O.getRoom(prev.code); if (r && r.screen === O.me() && !R.versionTrouble(r)) code = prev.code; }
      if (!code) code = await O.createRoom(null, R.settingsFor(type), true, type, R.def(type).maxPlayers || 8, { late: true, v: R.FORMAT });
      if (tv !== me) { shut(code); return; }
      me.code = code;
      keep();
      const tag = $('#tv-tag');
      tag.hidden = false;
      $('b', tag).textContent = code;
      O.roomHere(code).catch(() => {});
      me.stop = O.watchRoom(code, r => { if (tv === me) onRoom(r); });
      me.tick = setInterval(() => { if (tv !== me) return; hurry(); if (Date.now() - me.kept > 5000) keep(); }, 250);
      awake();
      UI.qr(R.joinUrl(code), 'QR code that opens this room').then(svg => { if (tv === me) { me.qr = svg; if (me.room) paint(); } }).catch(() => {});
    } catch (e) {
      if (tv !== me) return;
      main().innerHTML = `<div class="tv-wait"><b>Couldn’t make a room</b><span>${esc(R.err(e))}</span><button type="button" class="btn primary big" data-a="retry">Try again</button></div>`;
      $('[data-a=retry]', main()).onclick = () => open(type);
    }
  }

  function onRoom(r) {
    tv.room = r;
    if (!r) {
      unmount();
      BL.store.set('tvRoom', null);
      const type = tv.type;
      main().innerHTML = '<div class="tv-wait"><b>The room closed</b><button type="button" class="btn primary big" data-a="new">Make a new room</button></div>';
      $('[data-a=new]', main()).onclick = () => open(type);
      return;
    }
    R.advertise(tv.code, r);
    if (r.game !== tv.type) {
      unmount();
      tv.type = r.game;
      screen().className = `screen tv w-${r.game}`;
      keep();
    }
    paint();
  }

  function paint() {
    const r = tv.room, s = parse(r.state);
    const title = $('.tv-title', screen()), name = R.def(r.game).title;
    if (title.textContent !== name) title.textContent = name;
    if (r.status === 'lobby' || !s) { unmount(); lobby(r); return; }
    if (!tv.inst || tv.played !== r.played) { unmount(); mount(r); }
    tv.names = r.seats.map(u => R.nameOf(r, u));
    tv.pieces = r.seats.map(u => R.pieceOf(r, u));
    tv.state = s;
    draw();
    over();
  }

  // ------------------------------------------------------------- the lobby
  function lobby(r) {
    const d = R.def(r.game), st = r.settings || {}, list = R.byJoin(r), n = list.length, max = r.max || 8;
    if (!$('.tv-lobby', main())) {
      main().innerHTML = `
        <div class="tv-lobby">
          <section class="tv-join">
            <div class="tv-art" aria-hidden="true"></div>
            <div class="tv-how">
              <div class="qr" id="tv-qr" hidden></div>
              <div><p>Point your phone’s camera at the square, or open</p><p class="site">${window.BLHub.siteHtml()}</p><p>and type this code</p><div class="big-code">${esc(tv.code)}</div></div>
            </div>
          </section>
          <section class="tv-side">
            <div class="tv-scroll">
              <div id="tv-seats"></div>
              <div class="card" id="tv-set"></div>
              <p class="room-note" id="tv-note"></p>
            </div>
            <div class="tv-go"><button type="button" class="btn go big" data-a="go"></button><button type="button" class="btn big" data-a="game">Change game</button></div>
          </section>
        </div>`;
      UI.onRows($('#tv-set'), (key, v) => { UI.sfx('tap'); R.change(tv.code, tv.room, key, v); });
      $('[data-a=go]', main()).onclick = () => { UI.sfx('go'); R.start(tv.code); };
      $('[data-a=game]', main()).onclick = () => { UI.sfx('tap'); R.pickGame(tv.code, tv.room); };
      tv.count = 0;
    }
    const art = $('.tv-art', main());
    if (art.dataset.g !== r.game) { art.innerHTML = ART.cover(r.game); art.dataset.g = r.game; }
    const q = $('#tv-qr');
    if (tv.qr && q.hidden) { q.innerHTML = tv.qr; q.hidden = false; }
    const score = r.score || {};
    UI.seats($('#tv-seats'), { max, list: list.map(([u, p], i) => ({ piece: R.pieceOf(r, u), name: p.name, away: !(r.here || {})[u], tag: score[u] ? `${score[u]} win${score[u] === 1 ? '' : 's'}` : d.queue && i > 1 ? 'In line' : '' })) });
    if (tv.count && n > tv.count) UI.sfx('join');
    tv.count = n;
    const rows = d.rows ? d.rows(st) : [];
    $('#tv-set').hidden = !rows.length;
    put($('#tv-set'), UI.rows(rows));
    $('#tv-note').textContent = [d.note ? d.note(st, true) : '', d.queue ? 'Two play at a time. The winner stays on and the loser goes to the back of the line.' : ''].filter(Boolean).join(' ');
    const go = $('[data-a=go]', main()), ok = R.enough(r);
    go.disabled = !ok;
    go.textContent = ok ? `Start with ${n} player${n === 1 ? '' : 's'}` : n ? `Waiting for ${R.needText(r)}` : 'Waiting for players';
    info('');
  }

  // -------------------------------------------------------------- the game
  function mount(r) {
    const type = r.game, g = GAMES[type], me = tv;
    main().innerHTML = `${DUEL.includes(type) ? '<div id="tv-vs"></div>' : ''}<div class="tv-stage" id="tv-stage"></div>`;
    tv.tags = [];
    tv.played = r.played;
    tv.key = '';
    tv.heading = '';
    const live = fn => (...a) => (tv === me && me.inst ? fn(...a) : undefined);
    const step = (cur, move) => { const s = parse(cur); return s && g.legal(s, move, 0) ? JSON.stringify(g.apply(s, move, 0)) : undefined; };
    const ctx = {
      mode: 'tv', local: false, solo: false, toast: BL.toast, confirm() {}, setDraft() {}, quiet: () => false,
      now: () => O.now(), room: () => me.room, code: me.code,
      redraw: live(draw), tags: live(list => { me.tags = list; versus(); }), title: live(text => { me.heading = text; info(text); }),
      // The TV keeps time: it ends rounds that nobody's phone has ended yet.
      send: async move => {
        try {
          const n = parse(await O.roomMove(me.code, cur => step(cur, move)));
          if (n && g.over(n)) R.finish(me.code, g.winner(n));
        } catch (e) { /* a phone will do it */ }
        return '';
      },
      get names() { return me.names; }, get pieces() { return me.pieces; },
    };
    tv.names = r.seats.map(u => R.nameOf(r, u));
    tv.pieces = r.seats.map(u => R.pieceOf(r, u));
    const view = OWN[type] || VIEWS[type];
    tv.unfit = UI.fit($('#tv-stage'));
    tv.inst = view.mount($('#tv-stage'), ctx);
  }
  const turnKey = s => `${s.turn}:${s.moves ? s.moves.length : ''}:${s.ev != null ? s.ev : s.log ? s.log.length : ''}`;
  function draw() {
    const r = tv.room, g = GAMES[tv.type], s = tv.state;
    if (!tv.inst || !s) return;
    const key = turnKey(s), fresh = key !== tv.key;
    tv.key = key;
    tv.inst.render({ state: s, viewer: -1, canAct: false, draft: r.draft || null, fresh, over: r.status === 'over', startAt: r.startAt });
    if (!tv || !tv.inst) return;
    if (!tv.heading && g) {
      const between = g.note && g.note(s);
      info(r.status === 'over' || (g.over && g.over(s)) ? '' : between || (g.quiz ? `Round ${s.round}${s.rounds ? ` of ${s.rounds}` : ''}` : g.kind === 'turns' && !g.secret ? `${tv.names[g.turn(s)] || ''}’s turn` : ''));
    }
    versus();
  }
  function versus() {
    const box = $('#tv-vs'), r = tv.room, g = GAMES[tv.type], s = tv.state;
    if (!box || !s) return;
    const done = r.status === 'over' || g.over(s), both = g.secret && [0, 1].every(i => g.canAct(s, i));
    UI.versus(box, { turn: done || both ? -1 : g.turn(s), seats: [0, 1].map(i => Object.assign({ piece: tv.pieces[i], name: tv.names[i] }, tv.tags[i])) });
  }

  // Show a "hurry up" countdown on the big screen too.
  function hurry() {
    const box = $('#tv-hurry'), r = tv.room, h = r && r.hurry, s = tv.state;
    if (!box) return;
    const on = !!(tv.inst && s && h && r.status === 'playing' && h.key === turnKey(s) && h.seat === s.turn);
    if (box.hidden === on) box.hidden = !on;
    if (!on) return;
    const left = Math.max(0, Math.ceil((h.at - O.now()) / 1000));
    box.classList.toggle('low', left <= 10);
    put(box, `<b>Hurry up, ${esc(tv.names[h.seat] || 'you')}!</b><span>${left}</span>`);
  }

  // ------------------------------------------------------------- the result
  // Shown a moment after the last move, so everyone sees how it ended.
  function over() {
    const r = tv.room, box = $('#tv-over'), key = `${r.played}`;
    if (r.status !== 'over') { clearTimeout(tv.overT); tv.overKey = ''; box.hidden = true; return; }
    if (tv.overKey === key) { if (!box.hidden) result(); return; }
    tv.overKey = key;
    clearTimeout(tv.overT);
    const hold = tv.inst.holdMs;
    tv.overT = setTimeout(() => { if (tv && tv.overKey === key) { result(); UI.sfx('win'); if (tv.room.winner != null && tv.room.winner !== 'draw') UI.cheer(screen()); } }, (typeof hold === 'function' ? hold() : hold) || 1700);
  }
  function result() {
    const r = tv.room, g = GAMES[tv.type] || {}, s = tv.state, box = $('#tv-over'), own = tv.inst.outcome ? tv.inst.outcome() : {};
    const w = r.winner == null ? 'draw' : r.winner, won = typeof w === 'number', score = r.score || {}, people = R.byJoin(r);
    const text = r.quit != null ? `${tv.names[r.quit]} left the game.` : own.text != null ? own.text : g.summary ? g.summary(s, tv.names) : '';
    let list = own.list || (g.ranking && tv.names.length > 2 ? g.ranking(s).map(x => ({ piece: tv.pieces[x.seat], name: tv.names[x.seat], note: x.note })) : null);
    if (!list) list = people.map(([u, p]) => ({ piece: R.pieceOf(r, u), name: p.name, n: score[u] || 0 })).sort((a, b) => b.n - a.n).map(x => Object.assign(x, { note: `${x.n} win${x.n === 1 ? '' : 's'}` }));
    const next = R.nextUp(r, w), ok = R.enough(r);
    if (put(box, `
      <div class="tv-over-in">
        <div class="res-top">${won ? UI.piece(tv.pieces[w], tv.names[w], 'res-tok') : own.piece != null ? UI.piece(own.piece, own.name, 'res-tok') : ''}<div><h1>${won ? `${esc(tv.names[w])} wins!` : esc(own.title || 'It’s a draw')}</h1>${text ? `<p>${esc(text)}</p>` : ''}</div></div>
        <ol class="places">${list.map(p => `<li>${UI.piece(p.piece, p.name)}<b>${esc(p.name)}</b><span>${esc(p.note)}</span></li>`).join('')}</ol>
        ${next ? `<p class="res-next">${esc(next)}</p>` : ''}
        <div class="res-btns"><button type="button" class="btn go big" data-a="again" ${ok ? '' : 'disabled'}>${ok ? (next ? 'Start the next game' : g.again || 'Play again') : 'Waiting for players'}</button><button type="button" class="btn big" data-a="lobby">Settings and games</button></div>
      </div>`)) {
      $('[data-a=again]', box).onclick = () => { UI.sfx('go'); R.start(tv.code); };
      $('[data-a=lobby]', box).onclick = () => { UI.sfx('tap'); R.toLobby(tv.code); };
    }
    if (box.hidden) { box.hidden = false; try { $('[data-a=again]', box).focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }

  // ---------------------------------------------------------------- closing
  function unmount() {
    clearTimeout(tv.overT);
    tv.overKey = '';
    const o = $('#tv-over');
    if (o) { o.hidden = true; o.dataset.html = ''; o.innerHTML = ''; }
    if (!tv.inst) return;
    const inst = tv.inst;
    tv.inst = null;
    tv.state = null;
    try { inst.destroy(); } catch (e) { /* already gone */ }
    tv.unfit();
    main().innerHTML = '';
  }
  function askExit() {
    if (!tv) return;
    if (!tv.room || !R.byJoin(tv.room).length) { exit(); return; }
    BL.openSheet(`<h2 id="sheet-title">End TV mode?</h2><p class="lede">This closes room ${esc(tv.code)} for everyone in it.</p>
      <div class="actions"><button type="button" class="btn danger big" data-a="yes">End the room</button><button type="button" class="btn" data-a="no">Keep playing</button></div>`, {
      onMount: b => { $('[data-a=yes]', b).onclick = () => { BL.closeSheet(); exit(); }; $('[data-a=no]', b).onclick = () => BL.closeSheet(); },
    });
  }
  function shut(code) {
    O.roomHere(code, false).catch(() => {});
    O.updateRoom(code, () => null).catch(() => {});
    O.listRoom(code, null).catch(() => {});
  }
  function exit() {
    const code = tv && tv.code, type = tv && tv.type;
    close();
    if (code) { shut(code); BL.store.set('tvRoom', null); }
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* ignore */ }
    window.BLHub.openMenu(type || 'fuse');
  }
  function close() {
    if (!tv) return;
    if (tv.stop) tv.stop();
    clearInterval(tv.tick);
    if (tv.code) R.quiet(tv.code);
    unmount();
    if (tv.wake) tv.wake.release().catch(() => {});
    tv = null;
    screen().innerHTML = '';
  }

  // Keep the screen from dimming while it's on.
  async function awake() {
    const me = tv;
    if (!me || me.wake || !navigator.wakeLock) return;
    try { me.wake = await navigator.wakeLock.request('screen'); me.wake.addEventListener('release', () => { me.wake = null; }); } catch (e) { /* not allowed */ }
  }
  document.addEventListener('visibilitychange', () => { if (tv && !document.hidden) awake(); });
  BL.onBack('tv', askExit);

  window.BLTV = { open, resume };
})();
