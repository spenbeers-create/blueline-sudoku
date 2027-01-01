/* The main screen: who you are, the open rooms anyone can join, and every game. Also
   each game's own page, the Share sheet, and the links that open a room or a puzzle. */
(() => {
  'use strict';
  const BL = window.BL, O = window.Online, R = window.BLRooms, UI = window.BLUI, ART = window.BLArt, M = window.BLMatch;
  const esc = BL.esc;
  const $ = (s, el = document) => el.querySelector(s);
  const on = (root, sel, fn) => { const el = root.querySelector(sel); if (el) el.onclick = fn; };
  const menu = id => window.BLMenus[id];

  // Every game, in the order the main screen shows them.
  const GAMES = [
    { id: 'press', wide: true, tag: 'Fool everyone with a fake' },
    { id: 'fuse', wide: true, tag: 'Type a word before it blows' },
    { id: 'lucky', tag: 'Flip or stay' },
    { id: 'measure', tag: 'How tall is it?' },
    { id: 'imposter', wide: true, tag: 'One of you doesn’t know the word' },
    { id: 'loot', tag: 'Pair up, then steal' },
    { id: 'ships', tag: 'Hide, aim, sink' },
    { id: 'eights', tag: 'Match, dump, win' },
    { id: 'moreless', tag: 'Higher or lower' },
    { id: 'words', tag: 'Same word, first wins' },
    { id: 'drop', tag: 'Pour in secret' },
    { id: 'four', tag: 'Line up four' },
    { id: 'checkers', tag: 'Jump everything' },
    { id: 'chess', tag: 'The classic' },
    { id: 'sudoku', tag: 'Race it, or take your time' },
  ];
  const known = id => GAMES.some(g => g.id === id);
  const FRESH = 6 * 60000;                        // rooms nobody has kept fresh this long were left behind

  let net = O.configured() ? 'connecting' : 'no-config';
  let openRooms, stopOpen = null;                 // the public Open rooms list (null: can't be read)
  let menuId = null;

  // -------------------------------------------------------------- open rooms
  function roomList(game) {
    const now = O.now();
    return Object.entries(openRooms || {})
      .filter(([, x]) => x && x.v === R.FORMAT && known(x.game) && (!game || x.game === game) && now - (x.at || 0) < FRESH && (x.n || 0) < (x.max || 8))
      .sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 10);
  }
  const roomRow = ([code, x]) => `
    <button type="button" class="open-room w-${esc(x.game)}" data-room="${esc(code)}">
      <span class="or-art" aria-hidden="true">${ART.cover(x.game)}</span>
      <span class="or-t"><b>${esc(menu(x.game).title)}</b><small>${esc(x.tv ? 'On a TV' : `${x.name || 'Someone'}’s room`)}${x.live ? ', playing now' : ''}</small>${UI.dots(x.n || 1, x.max || 8)}</span>
      <span class="or-go">Join</span>
    </button>`;
  function paintRooms() {
    if (BL.screen() === 'hub') {
      const box = $('#hub-rooms'), list = roomList();
      const html = net === 'no-config' ? '' : net === 'offline' || navigator.onLine === false ? '<p class="quiet">You’re offline. Rooms come back when your connection does.</p>'
        : openRooms === null ? '' : openRooms === undefined ? '<p class="wait-line"><span class="spinner"></span>Looking for rooms</p>'
        : list.length ? list.map(roomRow).join('') : '<p class="quiet">Nobody has a room open right now. Pick a game and make one, and it shows up here for everyone.</p>';
      box.hidden = !html;
      const body = $('#hub-rooms-list');
      if (body.dataset.html !== html) { body.innerHTML = html; body.dataset.html = html; }
    }
    if (BL.screen() === 'menu' && menuId) {
      const box = $('#pg-rooms'), html = net === 'ready' ? roomList(menuId).map(roomRow).join('') : '';
      if (box && box.dataset.html !== html) { box.innerHTML = html ? `<h2>Open now</h2>${html}` : ''; box.dataset.html = html; }
    }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-room]');
    if (b) { UI.sfx('tap'); R.join(b.dataset.room, true); }
  });
  setInterval(paintRooms, 20000);
  addEventListener('online', paintRooms);
  addEventListener('offline', paintRooms);

  async function connect() {
    if (!O.configured()) { net = 'no-config'; paintRooms(); return; }
    try {
      await O.ready();
      net = 'ready';
      if (!stopOpen) stopOpen = O.watchLobby(v => { openRooms = v; paintRooms(); });
    } catch (e) {
      net = e && e.code === 'no-config' ? 'no-config' : 'offline';
      if (net === 'offline') setTimeout(connect, 6000);
    }
    paintRooms();
  }

  // -------------------------------------------------------------- main screen
  // The blue line runs across the top with a few pieces waiting along it. It's as long as
  // the screen is wide: one hill or dip every STEP, on a strip 88 tall.
  const STEP = 124, HUES = [1, 3, 2, 5, 6, 4, 7, 0];
  let lineW = 0;
  function drawLine() {
    const box = $('#hub-line'), px = box.clientWidth, w = Math.round(px * 88 / (box.clientHeight || 88));
    if (!px || Math.abs(w - lineW) < 3) return;
    lineW = w;
    const y = n => (n % 2 ? 21 : 66) + [0, 4, -5, 7][((n % 4) + 4) % 4], x = n => 4 + n * STEP;
    let d = `M${x(-1)} ${y(-1)}`, last = 0;
    for (let n = 0; x(n - 1) < w; n++) { d += `C${x(n) - STEP / 2} ${y(n - 1)} ${x(n) - STEP / 2} ${y(n)} ${x(n)} ${y(n)}`; last = n; }
    const every = w > STEP * 5.4 ? 1 : 0.5, at = [];
    for (let n = 1; x(n) < w - 12 && n < last && at.length < HUES.length; n += every) at.push(n % 1 ? [x(n), (y(n - 0.5) + y(n + 0.5)) / 2] : [x(n), y(n)]);
    box.innerHTML = `<svg viewBox="0 0 ${w} 88"><path class="ln" d="${d}" pathLength="1"/>${at.map(([a, b], i) => `<svg x="${(a - 15).toFixed(1)}" y="${(b - 15).toFixed(1)}" width="30" height="30"><g class="bob" style="--i:${i}">${UI.piece(HUES[i])}</g></svg>`).join('')}</svg>`;
  }
  function build() {
    UI.fit($('#hub-line'), drawLine);
    $('#hub-games').innerHTML = GAMES.map(g => `
      <button type="button" class="tile w-${g.id}${g.wide ? ' wide' : ''}" data-game="${g.id}">
        <span class="tile-art" aria-hidden="true">${ART.cover(g.id)}</span>
        <span class="tile-t"><b>${esc(menu(g.id).title)}</b><small>${esc(g.tag)}</small></span>
      </button>`).join('');
    $('#hub-games').onclick = e => { const b = e.target.closest('[data-game]'); if (b) { UI.sfx('tap'); openMenu(b.dataset.game); } };
    $('#hub-settings').onclick = () => { UI.sfx('tap'); BL.openSettings(); };
    $('#hub-share').onclick = () => { UI.sfx('tap'); share(); };
    $('#hub-me').onclick = () => { UI.sfx('tap'); profile(); };
    $('#hub-install').onclick = () => BL.install();
    const inp = $('#hub-code-in'), msg = $('#hub-code-err');
    const say = t => { msg.textContent = t; msg.hidden = !t; };
    $('#hub-code').onsubmit = e => {
      e.preventDefault();
      const code = R.cleanCode(inp.value);
      if (code.length !== 5) { say(inp.value.trim() ? 'Room codes have 5 letters and numbers.' : 'Type the code from their phone or the TV.'); inp.focus(); return; }
      say('');
      inp.blur();
      needName(() => R.enter(code).then(() => { inp.value = ''; }).catch(er => say(er.message)));
    };
    inp.oninput = () => say('');
  }
  function paint() {
    if (BL.screen() !== 'hub') return;
    const name = (BL.settings.name || '').trim();
    $('#hub-me').innerHTML = `${UI.piece(BL.settings.piece, name || '?')}<span>${name ? `Playing as <b>${esc(name)}</b>` : '<b>Add your name</b>'}</span>`;
    $('#hub-install').hidden = !BL.canInstall();
    paintRooms();
  }

  // ------------------------------------------------------------- your profile
  // The name and piece everyone else sees. first: they're on their way into a room.
  function profile(done, first) {
    let pick = BL.settings.piece;
    BL.openSheet(`
      <h2 id="sheet-title">${first ? 'What should we call you?' : 'You'}</h2>
      <p class="lede">Everyone in your room sees this.</p>
      <div class="me-big" id="me-big"></div>
      <input class="input" id="me-name" maxlength="16" autocomplete="nickname" enterkeyhint="done" placeholder="Your name" aria-label="Your name" value="${esc(BL.settings.name || '')}">
      <div class="pick-piece" id="me-pick" role="radiogroup" aria-label="Your piece">${UI.PIECES.map((p, i) => `<button type="button" role="radio" data-p="${i}" aria-label="${esc(p.name)}" aria-checked="${i === pick}">${UI.piece(i)}</button>`).join('')}</div>
      <div class="actions"><button type="button" class="btn primary big" data-a="ok">${first ? 'Continue' : 'Save'}</button></div>`, {
      onMount: b => {
        const inp = $('#me-name', b);
        const show = () => { $('#me-big', b).innerHTML = UI.piece(pick, inp.value.trim() || '?'); };
        const go = () => {
          const v = inp.value.trim().slice(0, 16);
          if (!v) { inp.focus(); return; }
          BL.settings.name = v;
          BL.settings.piece = pick;
          BL.saveSettings();
          BL.closeSheet();
          UI.sfx('good');
          paint();
          if (done) done();
        };
        $('#me-pick', b).onclick = e => {
          const x = e.target.closest('[data-p]');
          if (!x) return;
          pick = +x.dataset.p;
          UI.sfx('tap');
          b.querySelectorAll('[data-p]').forEach(y => y.setAttribute('aria-checked', String(+y.dataset.p === pick)));
          show();
        };
        inp.oninput = show;
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
        on(b, '[data-a=ok]', go);
        show();
        if (!inp.value) inp.focus();
      },
    });
  }
  function needName(next) {
    if ((BL.settings.name || '').trim()) next(); else profile(next, true);
  }

  // ------------------------------------------------------------------- share
  const site = () => BL.appUrl().replace(/index\.html$/, '');
  // The address without the https, and with places it's allowed to break onto a second line.
  const siteHtml = () => esc(site().replace(/^https?:\/\//, '').replace(/\/$/, '')).replace(/\//g, '<wbr>/');
  function share() {
    BL.openSheet(`
      <h2 id="sheet-title">Share Blueline</h2>
      <p class="lede">Anyone can play. They just open this website, with nothing to download and no account.</p>
      <div class="site-card"><div class="qr" id="sh-qr" hidden></div><p class="site">${siteHtml()}</p></div>
      <div class="actions"><button type="button" class="btn primary big" data-a="send">Send it to someone</button><button type="button" class="btn" data-a="copy">Copy the address</button><button type="button" class="btn ghost" data-a="x">Done</button></div>`, {
      onMount: b => {
        UI.qr(site(), 'QR code that opens Blueline').then(svg => { const q = $('#sh-qr', b); if (q) { q.innerHTML = svg; q.hidden = false; } }).catch(() => {});
        on(b, '[data-a=send]', () => BL.shareText(`Play games with me on Blueline: ${site()}`));
        on(b, '[data-a=copy]', () => BL.copyText(site()));
        on(b, '[data-a=x]', () => BL.closeSheet());
      },
    });
  }

  // ------------------------------------------------------------ a game's page
  const ICON = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    look: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2-1 1.600-2.200-.4-1.300.3-2.300 1.700-2.300h2.200c1.800 0 3-1.300 3-3.200 0-5-3.800-9.300-8.500-9.300z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.500" r="1"/><circle cx="16" cy="10" r="1"/></svg>',
    tv: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/></svg>',
    code: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="2.500"/><path d="M7 13h.01M10.300 13h.01M13.700 13h.01M17 13h.01"/></svg>',
  };
  function openMenu(id) {
    menuId = known(id) ? id : 'fuse';
    const x = menu(menuId), d = R.def(menuId), root = $('#menu');
    root.className = `screen page w-${menuId}`;
    root.innerHTML = `
      <header class="bar over">
        <button type="button" class="icon-btn" data-a="back" aria-label="All games">${ICON.back}</button>
        <span></span>
        ${x.look ? `<button type="button" class="icon-btn" data-a="look" aria-label="${esc(x.lookLabel || 'Board and pieces')}">${ICON.look}</button>` : ''}
      </header>
      <div class="page-scroll">
        <div class="page-hero"><div class="page-art" aria-hidden="true">${ART.cover(menuId)}</div></div>
        <div class="page-in">
          <h1>${esc(x.title)}</h1>
          <p class="page-line">${esc(x.line)}</p>
          <div class="page-play">
            <button type="button" class="btn go big" data-a="make">Make a room</button>
            <div class="two">
              <button type="button" class="btn" data-a="join">${ICON.code}Enter a code</button>
              <button type="button" class="btn" data-a="tv">${ICON.tv}Play on a TV</button>
            </div>
            <p class="page-note">${esc(d.queue ? `Up to ${d.maxPlayers} people in a room. Two play at a time and the winner stays on.` : `${d.minPlayers({})} to ${d.maxPlayers} players, each on their own phone, from anywhere.`)}</p>
          </div>
          <div id="pg-rooms"></div>
          <div id="pg-solo"></div>
          ${x.how ? `<details class="how"><summary>How to play</summary><div class="how-text">${x.how}</div></details>` : ''}
        </div>
      </div>`;
    on(root, '[data-a=back]', toHub);
    on(root, '[data-a=look]', () => x.look(solo));
    on(root, '[data-a=make]', () => { UI.sfx('tap'); R.make(menuId); });
    on(root, '[data-a=join]', () => { UI.sfx('tap'); R.joinPrompt(); });
    on(root, '[data-a=tv]', () => { UI.sfx('tap'); window.BLTV.open(menuId); });
    BL.show('menu');
  }
  // The part of the page for playing alone or passing one phone around.
  function solo() {
    const box = $('#pg-solo');
    if (!box || !menuId || BL.screen() !== 'menu') return;
    if (menu(menuId).solo) menu(menuId).solo(box, api); else box.innerHTML = '';
    paintRooms();
  }
  const api = Object.assign({ redraw: solo, openMenu: id => openMenu(id), needName }, M);
  function toHub() { menuId = null; BL.show('hub'); }
  BL.onBack('menu', toHub);
  document.addEventListener('bl:show', e => {
    if (e.detail === 'hub') paint();
    if (e.detail === 'menu') solo();
  });

  // ------------------------------------------------------------------- rooms
  R.connect({
    needName,
    home: () => { if (menuId) openMenu(menuId); else BL.show('hub'); },
    play(code, r, seat) { if (r.game === 'sudoku') { M.close(); window.BLSudokuRoom.update(code, r, seat); } else M.playRoom(code, r, seat); },
    stop() { M.close(); window.BLSudokuRoom.stop(); },
  });

  // Links: #room-CODE opens a room, #w-… is a word someone made.
  function openLink() {
    const room = location.hash.match(/^#room-([A-Za-z0-9]{5})$/), word = location.hash.match(/^#w-([A-Za-z0-9_-]{6,200})$/);
    if (!room && !word) return false;
    try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* ignore */ }
    if (room) { R.join(room[1].toUpperCase()); return true; }
    openMenu('words');
    menu('words').openLink(word[1], api);
    return true;
  }

  window.BLHub = { render: paint, openMenu, profile, needName, share, site, siteHtml, api };
  build();
  BL.boot();
  connect();
  if (!openLink()) { R.resume(); window.BLTV.resume(); }
  window.addEventListener('hashchange', openLink);
})();
