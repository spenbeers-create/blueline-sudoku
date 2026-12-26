/* The app shell (storage, sheets, toasts, screens, settings, install) and Sudoku: the
   board, input, hints, stats, the daily puzzle, and the board's side of a race. */
(() => {
  'use strict';
  const E = window.SudokuEngine;
  const SYM = E.SYMBOLS;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const LEVELS = E.LEVELS, LEVEL_NAMES = E.LEVEL_NAMES;
  const VARIANTS = { classic: 'Classic', diagonal: 'Diagonal', killer: 'Killer' };
  const SIZES = { 9: '9×9', 12: '12×12', 16: '16×16' };
  const LEVEL_TAGS = { easy: 'Warm-up', medium: 'Steady', hard: 'Pairs, pointing', expert: 'Wings, fish', extreme: 'Past the basics', insane: 'No mercy' };
  const VARIANT_NOTES = {
    classic: '',
    diagonal: 'Both long diagonals also need every number once.',
    killer: 'Dashed cages show their sum, and numbers can’t repeat inside a cage. Killer is 9×9 only.',
  };
  const STRIKES = 3;
  const DAILY_LEVEL = ['extreme', 'easy', 'medium', 'hard', 'hard', 'expert', 'expert']; // Sunday first
  const VERSION = '3.0.0';

  // ------------------------------------------------------------- storage
  const store = {
    get(k, d) { try { const v = localStorage.getItem('bl:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('bl:' + k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } },
    del(k) { try { localStorage.removeItem('bl:' + k); } catch (e) { /* blocked */ } },
  };

  const DEFAULTS = { v: 2, theme: 'system', inputMode: 'cell', lanes: false, laneBoxes: false, sameNumbers: true, peers: true, autoClear: true, strikes: true, timer: true, haptics: true, sound: true, name: '', piece: null };
  const storedSettings = store.get('settings', {});
  const settings = Object.assign({}, DEFAULTS, storedSettings);
  // v2 switched to classic selection highlighting; the blue lines became an opt-in extra.
  if ((storedSettings.v || 1) < 2) { settings.lanes = false; settings.v = 2; store.set('settings', settings); }
  // Everyone starts with a random piece, so a room full of new people isn't all one color.
  if (settings.piece == null) { settings.piece = Math.floor(Math.random() * 8); store.set('settings', settings); }
  const pick = Object.assign({ variant: 'classic', size: 9, difficulty: 'medium' }, store.get('pick', {}));
  const stats = store.get('stats', {});
  const daily = Object.assign({ done: {}, streak: 0, best: 0, last: '' }, store.get('daily', {}));
  const raceRecord = Object.assign({ wins: 0, losses: 0, draws: 0 }, store.get('raceRecord', {}));
  const saveSettings = () => store.set('settings', settings);

  // --------------------------------------------------------------- utils
  const pad2 = n => String(n).padStart(2, '0');
  function fmt(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = s % 60;
    return (h ? h + ':' + pad2(m) : m) + ':' + pad2(sec);
  }
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  function addDays(key, n) { const d = new Date(key + 'T12:00:00'); d.setDate(d.getDate() + n); return dayKey(d); }
  const label = o => `${LEVEL_NAMES[o.difficulty]} ${VARIANTS[o.variant]} ${SIZES[o.size]}`;
  const appUrl = () => location.origin + location.pathname;
  const buzz = pattern => {
    if (!settings.haptics || !navigator.vibrate) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try { navigator.vibrate(pattern); } catch (e) { /* unsupported */ }
  };

  function applyTheme() {
    const root = document.documentElement;
    if (settings.theme === 'system') delete root.dataset.theme; else root.dataset.theme = settings.theme;
    paintTop();
  }
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) { /* old browser */ }

  // A phone's keyboard slides over the page. While it's up, the game (and any open sheet)
  // squeezes into the part you can still see.
  const vv = window.visualViewport;
  function keyboard() {
    const root = document.documentElement, up = vv.scale < 1.05 && root.clientHeight - vv.height > 110;
    root.style.setProperty('--vvh', `${Math.round(vv.height)}px`);
    root.style.setProperty('--vvt', `${Math.round(vv.offsetTop)}px`);
    root.classList.toggle('kb', up);
  }
  if (vv) { vv.addEventListener('resize', keyboard); vv.addEventListener('scroll', keyboard); }

  let toastTimer = 0;
  function toast(msg, action) {
    const t = $('#toast');
    t.innerHTML = esc(msg) + (action ? ` <button type="button">${esc(action.label)}</button>` : '');
    t.hidden = false;
    if (action) t.querySelector('button').onclick = () => { t.hidden = true; action.run(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, action ? 9000 : 2600);
  }

  async function shareText(text) {
    if (navigator.share) {
      try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    copyText(text);
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); toast('Copied. Paste it in a message.'); }
    catch (e) {
      openSheet(`<h2 id="sheet-title">Copy this</h2><p class="lede">Select the text and copy it.</p><textarea class="input" id="copy-box" rows="4" readonly style="padding:12px;min-height:110px">${esc(text)}</textarea><div class="actions"><button type="button" class="btn" data-a="close">Done</button></div>`,
        { onMount: b => { const ta = b.querySelector('#copy-box'); ta.focus(); ta.select(); b.querySelector('[data-a=close]').onclick = () => closeSheet(); } });
    }
  }

  // -------------------------------------------------------------- sheets
  // One sheet at a time slides up from the bottom. locked: only its own buttons close it.
  let sheetOnClose = null, sheetLocked = false;
  function openSheet(html, { locked = false, onClose = null, onMount = null, cls = '' } = {}) {
    $('#sheet').className = `sheet ${cls}`;
    $('#sheet-body').innerHTML = html;
    $('#sheet').hidden = false;
    $('#scrim').hidden = false;
    sheetLocked = locked;
    sheetOnClose = onClose;
    $('#sheet-body').scrollTop = 0;
    if (onMount) onMount($('#sheet-body'));
  }
  function closeSheet(reason) {
    if ($('#sheet').hidden) return;
    $('#sheet').hidden = true;
    $('#scrim').hidden = true;
    const cb = sheetOnClose;
    sheetOnClose = null; sheetLocked = false;
    if (cb) cb(reason);
  }
  const sheetOpen = () => !$('#sheet').hidden;
  $('#scrim').addEventListener('click', () => { if (!sheetLocked) closeSheet('dismiss'); });
  const on = (root, sel, fn) => { const el = root.querySelector(sel); if (el) el.onclick = fn; };

  // ------------------------------------------------------------ generator
  let worker = null, jobId = 0;
  const jobs = new Map();
  function getWorker() {
    if (worker) return worker;
    try {
      worker = new Worker('js/worker.js');
      worker.onmessage = e => {
        const j = jobs.get(e.data.id);
        if (!j) return;
        jobs.delete(e.data.id);
        if (e.data.ok) j.resolve(e.data.puzzle); else j.reject(new Error(e.data.error));
      };
      worker.onerror = () => { for (const j of jobs.values()) j.reject(new Error('worker')); jobs.clear(); worker = null; };
    } catch (e) { worker = null; }
    return worker;
  }
  function generate(opts) {
    const w = getWorker();
    if (!w) return new Promise((res, rej) => setTimeout(() => { try { res(E.generate(opts)); } catch (e) { rej(e); } }, 30));
    return new Promise((resolve, reject) => { const id = ++jobId; jobs.set(id, { resolve, reject }); w.postMessage({ id, opts }); });
  }
  function cancelGeneration() {
    if (worker) { worker.terminate(); worker = null; }
    for (const j of jobs.values()) j.reject(new Error('cancelled'));
    jobs.clear();
  }

  // ----------------------------------------------------------- game state
  let G = null;              // the current game (saved to storage)
  let model = null, geo = null;
  let cells = [], keys = [];
  let sel = -1, active = 0, laneDigit = 0, notesMode = false, hintView = null, paused = false;
  let clockStart = 0, clockTimer = 0, saveTimer = 0;

  const playable = () => !!G && (G.status === 'playing' || G.status === 'practice') && !paused;
  const isLocked = c => !!G.puzzle.givens[c] || (G.vals[c] !== 0 && G.vals[c] === G.puzzle.solution[c]);
  const snap = () => ({ vals: G.vals.slice(), notes: G.notes.slice() });
  function pushUndo(before) { G.undo.push(before); if (G.undo.length > 120) G.undo.shift(); G.redo = []; }
  const myFilled = () => G.vals.reduce((n, v, c) => n + (v && !G.puzzle.givens[c] && v === G.puzzle.solution[c] ? 1 : 0), 0);
  const emptyCount = () => G.puzzle.givens.reduce((n, v) => n + (v ? 0 : 1), 0);
  function digitDone(d) { let n = 0; G.vals.forEach((v, c) => { if (v === d && v === G.puzzle.solution[c]) n++; }); return n >= G.puzzle.size; }

  function save() {
    clearTimeout(saveTimer);
    if (!G) return;
    // A race is kept apart from the puzzle you were solving, so it carries on if the app
    // reloads in the middle: same grid, same mistakes, same clock.
    if (G.race) {
      const r = G.race;
      if (r.startAt) store.set('raceGame', { id: r.room.id, vals: G.vals, notes: G.notes, mistakes: G.mistakes, status: G.status, finalTime: G.finalTime || 0, startAt: r.startAt, endAt: r.endAt, me: r.me, myTime: r.myTime, result: r.result });
      return;
    }
    const copy = Object.assign({}, G, { elapsed: elapsed(), undo: G.undo.slice(G.puzzle.size > 9 ? -30 : -80), redo: [] });
    store.set('game', copy);
  }
  const saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); };

  function loadGame() {
    const g = store.get('game', null);
    if (!g || !g.puzzle || !Array.isArray(g.vals) || !Array.isArray(g.puzzle.solution)) return null;
    if (!['playing', 'practice'].includes(g.status)) return null;
    g.race = null; g.undo = Array.isArray(g.undo) ? g.undo : []; g.redo = [];
    g.notes = Array.isArray(g.notes) ? g.notes : new Array(g.vals.length).fill(0);
    return g;
  }

  // ---------------------------------------------------------------- clock
  function elapsed() {
    if (!G) return 0;
    if (G.race && G.race.startAt) return (G.race.endAt || Date.now()) - G.race.startAt;
    return (G.elapsed || 0) + (clockStart ? Date.now() - clockStart : 0);
  }
  function startClock() {
    if (clockStart || !G || !['playing', 'practice'].includes(G.status) || paused) return;
    clockStart = Date.now();
    clearInterval(clockTimer);
    clockTimer = setInterval(renderClock, 500);
    renderClock();
  }
  function stopClock() {
    if (!clockStart) return;
    if (G && !(G.race && G.race.startAt)) G.elapsed = (G.elapsed || 0) + Date.now() - clockStart;
    clockStart = 0;
    clearInterval(clockTimer);
    renderClock();
  }
  function renderClock() {
    if (!G) return;
    $('#g-clock').textContent = settings.timer || G.race ? fmt(elapsed()) : '';
  }

  // ------------------------------------------------------------- screens
  // hub: every game. menu: one game's page. room: waiting for a game to start.
  // play: a game. game: the Sudoku board. tv: the big screen.
  const SCREENS = ['hub', 'menu', 'room', 'play', 'game', 'tv'];
  const backs = {};              // what the back button does on each screen
  let screen = 'hub', ignorePop = false;
  const deep = () => !!(history.state && history.state.s === 'in');
  const stay = () => { try { history.pushState({ s: 'in' }, ''); } catch (e) { /* ignore */ } };
  // Everything above the main screen shares one history entry, so the phone's back
  // button always runs our own back action instead of closing the app.
  function show(which) {
    screen = which;
    for (const id of SCREENS) { const el = $('#' + id); if (el) el.hidden = id !== which; }
    if (which === 'game') layoutBoard();
    if (which !== 'hub' && !deep()) stay();
    if (which === 'hub' && deep()) { ignorePop = true; history.back(); }
    paintTop();
    document.dispatchEvent(new CustomEvent('bl:show', { detail: which }));
  }
  const onBack = (which, fn) => { backs[which] = fn; };
  window.addEventListener('popstate', () => {
    if (ignorePop) ignorePop = false;
    else if (sheetOpen()) { if (!sheetLocked) closeSheet('dismiss'); }
    else if (screen !== 'hub' && backs[screen]) backs[screen]();
    if (screen !== 'hub' && !deep()) stay();
  });
  // The phone's status bar takes the color of whatever is at the top of the screen.
  function paintTop() {
    requestAnimationFrame(() => {
      const el = $('#' + screen);
      const c = el && getComputedStyle(el).getPropertyValue('--top').trim();
      if (c) $('#meta-theme').setAttribute('content', c);
    });
  }

  const openPage = () => window.BLHub.openMenu('sudoku');
  function goHome() {
    if (window.BLRooms.current()) { window.BLRooms.askLeave(); return; }
    closeHint();
    stopClock();
    save();
    openPage();
  }
  onBack('game', goHome);

  // ---------------------------------------------------------------- board
  function startGame(puzzle, extra = {}) {
    stopClock();
    closeHint();
    G = {
      v: 1, puzzle, vals: puzzle.givens.slice(), notes: new Array(puzzle.size * puzzle.size).fill(0),
      mistakes: 0, hints: 0, elapsed: 0, status: 'playing', undo: [], redo: [],
      daily: extra.daily || null, race: extra.race || null, created: Date.now(),
    };
    sel = -1; active = 0; laneDigit = 0; notesMode = false; paused = false;
    enterGame();
    if (!G.race) startClock();
    save();
  }

  function enterGame() {
    model = E.makeModel(G.puzzle);
    geo = model.geo;
    $('#cover').hidden = true;
    $('#countdown').hidden = true;
    $('#board').classList.remove('won');
    buildBoard();
    show('game');
    updateHead();
    paint();
    if (G.race) updateRaceBar();
  }

  function buildBoard() {
    const p = G.puzzle, N = p.size, C = N * N;
    const board = $('#board');
    board.className = `board n${N}` + (p.variant === 'killer' ? ' killer' : '');
    board.style.setProperty('--n', N);
    board.style.setProperty('--nc', N === 9 ? 3 : 4);
    const noteHtml = Array.from({ length: N }, (_, i) => `<i>${SYM[i]}</i>`).join('');
    let html = '';
    for (let c = 0; c < C; c++) html += `<div class="cell" data-c="${c}" role="gridcell"><span class="v"></span><span class="nt">${noteHtml}</span></div>`;
    board.innerHTML = html;
    cells = $$('.cell', board).map(el => ({ el, v: el.children[0], notes: Array.from(el.children[1].children), cls: '', txt: null, nkey: '' }));
    if (p.cages) {
      for (const cg of p.cages) {
        const s = document.createElement('span');
        s.className = 'sum';
        s.textContent = cg.sum;
        cells[Math.min(...cg.cells)].el.appendChild(s);
      }
    }
    drawOverlay();
    buildPad();
  }

  function drawOverlay() {
    const p = G.puzzle, N = p.size, svg = $('#overlay');
    svg.setAttribute('viewBox', `0 0 ${N} ${N}`);
    let s = '';
    if (p.variant === 'diagonal') s += `<line class="diag" x1="0" y1="0" x2="${N}" y2="${N}"/><line class="diag" x1="${N}" y1="0" x2="0" y2="${N}"/>`;
    for (let i = 1; i < N; i++) {
      if (i % geo.bc) s += `<line class="thin" x1="${i}" y1="0" x2="${i}" y2="${N}"/>`;
      if (i % geo.br) s += `<line class="thin" x1="0" y1="${i}" x2="${N}" y2="${i}"/>`;
    }
    if (p.cages) s += `<path class="cage" d="${cagePath(p)}"/>`;
    for (let i = geo.bc; i < N; i += geo.bc) s += `<line class="thick" x1="${i}" y1="0" x2="${i}" y2="${N}"/>`;
    for (let i = geo.br; i < N; i += geo.br) s += `<line class="thick" x1="0" y1="${i}" x2="${N}" y2="${i}"/>`;
    svg.innerHTML = s;
  }

  // Dashed cage outlines drawn just inside each cage's edge.
  function cagePath(p) {
    const N = p.size, e = 0.09, owner = new Int16Array(N * N).fill(-1);
    p.cages.forEach((cg, i) => cg.cells.forEach(c => { owner[c] = i; }));
    const f = n => +n.toFixed(3);
    let d = '';
    for (let c = 0; c < N * N; c++) {
      const r = Math.floor(c / N), k = c % N, id = owner[c];
      const same = (dr, dk) => { const rr = r + dr, kk = k + dk; return rr >= 0 && rr < N && kk >= 0 && kk < N && owner[rr * N + kk] === id; };
      const seg = (x1, y1, x2, y2) => { d += `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`; };
      if (!same(-1, 0)) seg(!same(0, -1) ? k + e : same(-1, -1) ? k - e : k, r + e, !same(0, 1) ? k + 1 - e : same(-1, 1) ? k + 1 + e : k + 1, r + e);
      if (!same(1, 0)) seg(!same(0, -1) ? k + e : same(1, -1) ? k - e : k, r + 1 - e, !same(0, 1) ? k + 1 - e : same(1, 1) ? k + 1 + e : k + 1, r + 1 - e);
      if (!same(0, -1)) seg(k + e, !same(-1, 0) ? r + e : same(-1, -1) ? r - e : r, k + e, !same(1, 0) ? r + 1 - e : same(1, -1) ? r + 1 + e : r + 1);
      if (!same(0, 1)) seg(k + 1 - e, !same(-1, 0) ? r + e : same(-1, 1) ? r - e : r, k + 1 - e, !same(1, 0) ? r + 1 - e : same(1, 1) ? r + 1 + e : r + 1);
    }
    return d;
  }

  function buildPad() {
    const N = G.puzzle.size, pad = $('#pad');
    pad.style.setProperty('--cols', N === 9 ? 9 : N / 2);
    pad.classList.toggle('rows2', N > 9);
    pad.innerHTML = Array.from({ length: N }, (_, i) =>
      `<button type="button" class="key" data-d="${i + 1}" aria-label="Number ${SYM[i]}"><span class="kd">${SYM[i]}</span><span class="kc"></span></button>`).join('');
    keys = $$('.key', pad).map(el => ({ el, kc: el.children[1] }));
  }

  function layoutBoard() {
    if (!G || $('#game').hidden) return;
    const st = $('#stage'), cs = getComputedStyle(st);
    const w = st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const h = st.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const N = G.puzzle.size;
    const size = Math.max(N * 16, Math.floor(Math.min(w, h, 640) / N) * N);
    const wrap = $('#board-wrap');
    wrap.style.width = size + 'px';
    wrap.style.height = size + 'px';
    $('#board').style.setProperty('--cs', size / N + 'px');
  }
  try { new ResizeObserver(() => layoutBoard()).observe($('#stage')); } catch (e) { window.addEventListener('resize', layoutBoard); }

  function paint() {
    if (!G || !cells.length) return;
    const p = G.puzzle, N = p.size, C = N * N, sol = p.solution;
    const peerMask = new Uint8Array(C), lane = new Uint8Array(C);
    // Blue lines: only for a number picked on the pad, and only on empty cells it can't use.
    const lanesOn = !!(laneDigit && settings.lanes);
    if (settings.peers && sel >= 0 && !lanesOn) for (const x of geo.peers[sel]) peerMask[x] = 1;
    if (lanesOn) {
      for (let c = 0; c < C; c++) {
        if (G.vals[c] !== laneDigit || G.vals[c] !== sol[c]) continue;
        for (const u of geo.unitsOf[c]) {
          if (geo.kinds[u] === 'box' && !settings.laneBoxes) continue;
          for (const x of geo.units[u]) if (!G.vals[x]) lane[x] = 1;
        }
      }
    }
    const hv = hintView, hArea = new Uint8Array(C), hKey = new Uint8Array(C);
    if (hv) {
      hv.area.forEach(x => { hArea[x] = 1; });
      (hv.steps || []).forEach(s => s.cells.forEach(x => { hArea[x] = 1; }));
      hv.cells.forEach(x => { hKey[x] = 1; });
    }
    const counts = new Array(N + 1).fill(0);
    const showSame = settings.sameNumbers && active;
    for (let c = 0; c < C; c++) {
      const v = G.vals[c], cell = cells[c];
      const wrong = v && v !== sol[c];
      if (v && !wrong) counts[v]++;
      let cls = 'cell';
      if (!v) cls += ' empty';
      else if (p.givens[c]) cls += ' given';
      else cls += wrong ? ' wrong' : ' user';
      if (hv) {
        if (hArea[c]) cls += ' h-area';
        if (hKey[c]) cls += ' h-key';
        if (hv.cell === c) cls += ' h-target';
      } else {
        if (peerMask[c]) cls += ' peer';
        if (lane[c]) cls += ' lane';
        if (showSame && v === active && !wrong) cls += ' same';
        if (c === sel) cls += ' sel';
      }
      if (cell.cls !== cls) { cell.el.className = cls; cell.cls = cls; }
      const txt = v ? SYM[v - 1] : '';
      if (cell.txt !== txt) { cell.v.textContent = txt; cell.txt = txt; }
      const nm = v ? 0 : G.notes[c];
      const nkey = nm + ':' + (showSame ? active : 0);
      if (cell.nkey !== nkey) {
        cell.nkey = nkey;
        for (let d = 1; d <= N; d++) {
          const onBit = nm & (1 << (d - 1));
          cell.notes[d - 1].className = onBit ? (showSame && d === active ? 'on hl' : 'on') : '';
        }
      }
    }
    for (let d = 1; d <= N; d++) {
      const k = keys[d - 1];
      if (!k) continue;
      const left = N - counts[d];
      k.kc.textContent = left > 0 ? left : '';
      k.el.classList.toggle('done', left <= 0);
      k.el.classList.toggle('active', active === d && (settings.inputMode === 'number' || sel < 0));
    }
    const ok = playable();
    $('#t-undo').disabled = !ok || !G.undo.length;
    $('#t-fill').disabled = !ok;
    $('#t-erase').disabled = !ok;
    $('#t-hint').disabled = !ok || !!G.race;
  }

  function updateHead() {
    if (!G) return;
    const p = G.puzzle;
    $('#g-level').textContent = (G.daily ? 'Daily · ' : G.race ? 'Race · ' : '') + LEVEL_NAMES[p.difficulty];
    $('#g-kind').textContent = `${VARIANTS[p.variant]} ${SIZES[p.size]}` + (G.status === 'practice' ? ' · practice' : '');
    const s = $('#g-strikes');
    const limited = (settings.strikes || G.race) && G.status !== 'practice';
    s.classList.toggle('off', !limited);
    s.innerHTML = Array.from({ length: STRIKES }, (_, i) => `<i class="${i < G.mistakes ? 'on' : ''}"></i>`).join('');
    s.setAttribute('aria-label', `Mistakes: ${G.mistakes} of ${STRIKES}`);
    $('#g-pause').hidden = !!G.race;
    $('#race-bar').hidden = !G.race;
    $('#t-notes').setAttribute('aria-pressed', String(notesMode));
    $('#notes-pill').textContent = notesMode ? 'On' : 'Off';
    renderClock();
  }

  // One-off cell animations live in data-fx so repaints (className) never cut them short.
  function fx(c, name) {
    const el = cells[c] && cells[c].el;
    if (!el) return;
    delete el.dataset.fx;
    void el.offsetWidth;
    el.dataset.fx = name;
    clearTimeout(el._fxT);
    el._fxT = setTimeout(() => { delete el.dataset.fx; }, 1500);
  }

  // ---------------------------------------------------------------- input
  function tapCell(c) {
    if (!playable()) return;
    if (hintView) closeHint();
    const v = G.vals[c];
    if (settings.inputMode === 'number' && active && !isLocked(c)) {
      sel = c;
      if (notesMode) toggleNote(c, active);
      else if (v === active) eraseCell(c);
      else if (!digitDone(active)) enter(c, active);
      else paint();
      return;
    }
    // Like most Sudoku apps: the tapped cell's row, column and box light up, plus every
    // copy of its number. An empty cell clears the number highlight.
    sel = c;
    active = v && v === G.puzzle.solution[c] ? v : 0;
    if (settings.inputMode === 'number' || laneDigit !== active) laneDigit = active;
    paint();
  }

  function tapKey(d) {
    if (!playable()) return;
    if (hintView) closeHint();
    if (settings.inputMode === 'number') { active = active === d ? 0 : d; laneDigit = active; paint(); return; }
    const editable = sel >= 0 && !isLocked(sel);
    if (editable) {
      if (notesMode) { toggleNote(sel, d); return; }
      laneDigit = digitDone(d) ? 0 : d;
      if (G.vals[sel] !== d && !digitDone(d)) { enter(sel, d); return; }
      active = d;
      paint();
      return;
    }
    // Nothing to fill in: drop the old selection and show every copy of this number.
    // Tapping the same number again clears it.
    active = sel < 0 && active === d ? 0 : d;
    sel = -1;
    laneDigit = active && !digitDone(active) ? active : 0;
    paint();
  }

  function enter(c, d) {
    if (!playable() || isLocked(c)) return;
    const before = snap();
    const p = G.puzzle;
    G.vals[c] = d;
    G.notes[c] = 0;
    const correct = d === p.solution[c];
    if (correct && settings.autoClear) {
      const b = ~(1 << (d - 1));
      for (const x of model.peers[c]) G.notes[x] &= b;
    }
    pushUndo(before);
    active = d;
    if (correct && laneDigit === d && digitDone(d)) laneDigit = 0; // all placed: nothing left to guide
    if (correct) { fx(c, 'pop'); if (!celebrate(c)) window.BLUI.sfx('place'); buzz(8); } else addMistake(c);
    afterChange();
  }

  function eraseCell(c) {
    if (!playable() || isLocked(c)) return;
    if (!G.vals[c] && !G.notes[c]) return;
    const before = snap();
    if (G.vals[c]) G.vals[c] = 0; else G.notes[c] = 0;
    pushUndo(before);
    afterChange();
  }

  function toggleNote(c, d) {
    if (!playable() || G.vals[c]) return;
    const before = snap();
    G.notes[c] ^= 1 << (d - 1);
    pushUndo(before);
    paint();
    saveSoon();
  }

  function fillNotes() {
    if (!playable()) return;
    const p = G.puzzle, before = snap();
    const clean = G.vals.map((v, c) => (v === p.solution[c] ? v : 0));
    const cand = E.basicCandidates(p, clean);
    let n = 0;
    G.vals.forEach((v, c) => { if (!v) { G.notes[c] = cand[c]; n++; } });
    if (!n) return;
    pushUndo(before);
    paint();
    saveSoon();
    toast('Notes filled in for every empty cell');
  }

  function undo() {
    if (!playable() || !G.undo.length) return;
    G.redo.push(snap());
    const s = G.undo.pop();
    G.vals = s.vals; G.notes = s.notes;
    afterChange(true);
  }
  function redo() {
    if (!playable() || !G.redo.length) return;
    G.undo.push(snap());
    const s = G.redo.pop();
    G.vals = s.vals; G.notes = s.notes;
    afterChange(true);
  }

  function afterChange(quiet) {
    paint();
    saveSoon();
    if (G.race) { sendProgress(); updateRaceBar(); }
    if (!quiet || G.vals.every((v, c) => v === G.puzzle.solution[c])) checkWin();
  }

  function addMistake(c) {
    G.mistakes++;
    buzz([40, 50, 40]);
    window.BLUI.sfx('bad');
    fx(c, 'shake');
    updateHead();
    const limited = G.status === 'playing' && (settings.strikes || G.race);
    if (limited && G.mistakes >= STRIKES) lose();
  }

  // Ripples through any row, column or box this cell finished. Says whether it did.
  function celebrate(c) {
    const sol = G.puzzle.solution;
    let any = false;
    for (const u of geo.unitsOf[c]) {
      const us = geo.units[u];
      if (!us.every(x => G.vals[x] === sol[x])) continue;
      us.forEach((x, i) => { cells[x].el.style.setProperty('--i', i); fx(x, 'flash'); });
      any = true;
    }
    if (any) window.BLUI.sfx('good');
    return any;
  }

  const board = $('#board');
  board.addEventListener('pointerdown', e => {
    const el = e.target.closest('.cell');
    if (!el || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    tapCell(+el.dataset.c);
  });
  $('#pad').addEventListener('click', e => { const k = e.target.closest('.key'); if (k) tapKey(+k.dataset.d); });
  $('#t-undo').onclick = undo;
  $('#t-erase').onclick = () => { if (sel >= 0) eraseCell(sel); else toast('Tap a cell first, then Erase'); };
  $('#t-notes').onclick = () => { notesMode = !notesMode; updateHead(); };
  $('#t-fill').onclick = fillNotes;
  $('#t-hint').onclick = showHint;
  $('#g-home').onclick = () => goHome();
  $('#g-pause').onclick = openPause;
  $('#cover').onclick = resumeGame;

  document.addEventListener('keydown', e => {
    if (sheetOpen()) { if (e.key === 'Escape' && !sheetLocked) closeSheet('dismiss'); return; }
    if ($('#game').hidden || !G) return;
    if (e.target.closest && e.target.closest('input, select, textarea')) return;
    const k = e.key, N = G.puzzle.size;
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (paused && (k === ' ' || k === 'Enter')) { e.preventDefault(); resumeGame(); return; }
    if (k.startsWith('Arrow')) {
      e.preventDefault();
      if (!playable()) return;
      if (sel < 0) sel = 0;
      else {
        let r = Math.floor(sel / N), c = sel % N;
        if (k === 'ArrowUp') r = (r + N - 1) % N;
        if (k === 'ArrowDown') r = (r + 1) % N;
        if (k === 'ArrowLeft') c = (c + N - 1) % N;
        if (k === 'ArrowRight') c = (c + 1) % N;
        sel = r * N + c;
      }
      active = G.vals[sel] && G.vals[sel] === G.puzzle.solution[sel] ? G.vals[sel] : 0;
      if (laneDigit !== active) laneDigit = 0;
      paint();
      return;
    }
    if (k === 'Backspace' || k === 'Delete' || (k === '0' && N <= 9)) { e.preventDefault(); if (sel >= 0) eraseCell(sel); return; }
    if (k === 'Escape') { if (hintView) closeHint(); else { sel = -1; active = 0; laneDigit = 0; paint(); } return; }
    const lower = k.toLowerCase();
    if (lower === 'n' || k === ' ') { e.preventDefault(); notesMode = !notesMode; updateHead(); return; }
    if (lower === 'u') { undo(); return; }
    if (lower === 'h' && N <= 9) { showHint(); return; }
    const idx = SYM.indexOf(k.toUpperCase());
    if (idx >= 0 && idx < N && k.length === 1) {
      e.preventDefault();
      if (!playable()) return;
      const d = idx + 1;
      if (sel >= 0 && !isLocked(sel)) {
        active = d;
        laneDigit = digitDone(d) ? 0 : d;
        if (notesMode) toggleNote(sel, d);
        else if (G.vals[sel] !== d && !digitDone(d)) enter(sel, d);
        else paint();
      } else tapKey(d);
    }
  });

  // ------------------------------------------------------------- hints
  function showHint() {
    if (!playable() || G.race) return;
    const p = G.puzzle;
    let hv;
    const wrong = G.vals.findIndex((v, c) => v && v !== p.solution[c]);
    if (wrong >= 0) {
      hv = { kind: 'wrong', name: 'Fix this first', text: `This ${SYM[G.vals[wrong] - 1]} doesn't belong here. Erase it, then look again.`, cell: wrong, digit: 0, area: [], cells: [], steps: [] };
    } else {
      const h = E.hint(p, G.vals);
      if (!h) return;
      hv = Object.assign({}, h.step, { steps: h.chain });
    }
    hintView = hv;
    G.hints++;
    sel = hv.cell;
    const steps = hv.steps || [];
    $('#hint-name').textContent = hv.name;
    $('#hint-steps').innerHTML = (steps.length > 3 ? `<li>${steps.length - 3} earlier steps narrow things down.</li>` : '') +
      steps.slice(-3).map(s => `<li><b>${esc(s.name)}.</b> ${esc(s.text)}</li>`).join('');
    $('#hint-text').textContent = (steps.length ? 'So: ' : '') + hv.text;
    $('#hint-apply').textContent = hv.kind === 'wrong' ? 'Erase it' : `Place ${SYM[hv.digit - 1]} here`;
    $('#hint').hidden = false;
    paint();
    saveSoon();
  }
  function closeHint() {
    if (!hintView) return;
    hintView = null;
    $('#hint').hidden = true;
    paint();
  }
  $('#hint-close').onclick = closeHint;
  $('#hint-apply').onclick = () => {
    const hv = hintView;
    closeHint();
    if (!hv || !playable()) return;
    if (hv.kind === 'wrong') eraseCell(hv.cell);
    else { sel = hv.cell; enter(hv.cell, hv.digit); }
  };

  // ---------------------------------------------------------- pause, end
  function pauseGame() {
    if (!G || paused || G.race || !['playing', 'practice'].includes(G.status)) return;
    paused = true;
    stopClock();
    closeHint();
    $('#cover').hidden = false;
    paint();
    save();
  }
  function resumeGame() {
    if (!paused) return;
    paused = false;
    $('#cover').hidden = true;
    startClock();
    paint();
  }

  function openPause() {
    if (!G || G.race) return;
    const wasPlaying = ['playing', 'practice'].includes(G.status);
    if (wasPlaying) pauseGame();
    const p = G.puzzle;
    openSheet(`
      <h2 id="sheet-title">Paused</h2>
      <div class="facts">
        <div class="fact"><span>Time</span><b>${fmt(elapsed())}</b></div>
        <div class="fact"><span>Mistakes</span><b>${G.mistakes}</b></div>
        <div class="fact"><span>Hints</span><b>${G.hints}</b></div>
      </div>
      <p class="small">${esc(label(p))}${p.code ? ` · code <b>${esc(p.code)}</b>` : ''}</p>
      <div class="actions">
        <button type="button" class="btn primary big" data-a="resume">Keep going</button>
        ${p.code ? '<button type="button" class="btn" data-a="share">Share this puzzle</button>' : ''}
        <button type="button" class="btn" data-a="opts">Board options</button>
        <button type="button" class="btn" data-a="restart">Restart this puzzle</button>
        <button type="button" class="btn" data-a="new">New puzzle, same settings</button>
        <button type="button" class="btn ghost" data-a="menu">Leave it for later</button>
      </div>`, {
      onClose: () => { if (wasPlaying && !$('#game').hidden) resumeGame(); },
      onMount: b => {
        on(b, '[data-a=resume]', () => closeSheet());
        on(b, '[data-a=opts]', () => { sheetOnClose = null; openBoardOptions(() => { if (wasPlaying && !$('#game').hidden) resumeGame(); }); });
        on(b, '[data-a=share]', () => shareText(`Try this Sudoku in Blueline: ${p.code}\n${appUrl()}#play-${p.code}`));
        on(b, '[data-a=restart]', () => { sheetOnClose = null; closeSheet(); restartPuzzle(); });
        on(b, '[data-a=new]', () => { sheetOnClose = null; closeSheet(); newGame({ variant: p.variant, size: p.size, difficulty: p.difficulty }); });
        on(b, '[data-a=menu]', () => { sheetOnClose = null; closeSheet(); goHome(); });
      },
    });
  }

  function restartPuzzle() {
    if (!G) return;
    const extra = { daily: G.daily };
    startGame(G.puzzle, extra);
  }

  function checkWin() {
    const sol = G.puzzle.solution;
    for (let c = 0; c < sol.length; c++) if (G.vals[c] !== sol[c]) return;
    win();
  }

  function waveFrom(c0) {
    const N = G.puzzle.size, r0 = Math.floor(c0 / N), k0 = c0 % N;
    cells.forEach((cell, c) => cell.el.style.setProperty('--d', Math.abs(Math.floor(c / N) - r0) + Math.abs(c % N - k0)));
    const b = $('#board');
    b.classList.remove('won');
    void b.offsetWidth;
    b.classList.add('won');
  }

  function win() {
    if (!['playing', 'practice'].includes(G.status)) return;
    const counted = G.status === 'playing';
    stopClock();
    if (G.race) G.race.endAt = G.race.endAt || Date.now();
    const time = elapsed();
    G.status = 'won';
    G.finalTime = time;
    const last = sel >= 0 ? sel : 0;
    sel = -1; active = 0; laneDigit = 0;
    closeHint();
    paint();
    waveFrom(last);
    buzz([20, 60, 20, 60, 40]);
    let rec = null;
    if (counted && !G.race) rec = recordResult(G.puzzle, true, time);
    if (counted && G.daily) recordDaily(G.daily, time);
    save();
    if (G.race) { raceSolved(time); return; }
    window.BLUI.sfx('win');
    window.BLUI.cheer();
    setTimeout(() => showWinSheet(time, rec, counted), 850);
  }

  function lose() {
    if (G.status !== 'playing') return;
    G.status = 'lost';
    stopClock();
    if (G.race) G.race.endAt = Date.now();
    sel = -1;
    closeHint();
    if (!G.race) recordResult(G.puzzle, false, 0);
    save();
    paint();
    updateHead();
    if (G.race) { raceOut(); return; }
    window.BLUI.sfx('lose');
    setTimeout(showLoseSheet, 500);
  }

  function showWinSheet(time, rec, counted) {
    const p = G.puzzle, s = rec && rec.stat;
    let badge = '';
    if (!counted) badge = '<span class="badge">Practice round, not counted</span>';
    else if (rec && rec.newBest) badge = '<span class="badge good">New best time</span>';
    else if (rec && rec.first) badge = `<span class="badge good">First ${esc(LEVEL_NAMES[p.difficulty])} win</span>`;
    else if (s && s.best) badge = `<span class="badge">Best ${fmt(s.best)}</span>`;
    const dailyLine = G.daily && counted ? `<p class="small">Daily streak: <b>${dailyStreakNow()} day${dailyStreakNow() === 1 ? '' : 's'}</b></p>` : '';
    openSheet(`
      <h2 id="sheet-title">Solved</h2>
      <div>${badge}</div>
      <div class="facts">
        <div class="fact"><span>Time</span><b>${fmt(time)}</b></div>
        <div class="fact"><span>Mistakes</span><b>${G.mistakes}</b></div>
        <div class="fact"><span>Hints</span><b>${G.hints}</b></div>
      </div>
      ${dailyLine}
      <p class="small">${esc(label(p))}${s ? ` · ${s.won} win${s.won === 1 ? '' : 's'}, streak ${s.streak}` : ''}</p>
      <div class="actions">
        <button type="button" class="btn primary big" data-a="new">New ${esc(LEVEL_NAMES[p.difficulty])} puzzle</button>
        ${p.code ? '<button type="button" class="btn" data-a="share">Challenge someone to beat your time</button>' : ''}
        <button type="button" class="btn ghost" data-a="menu">Done</button>
      </div>`, {
      onMount: b => {
        on(b, '[data-a=new]', () => newGame({ variant: p.variant, size: p.size, difficulty: p.difficulty }));
        on(b, '[data-a=share]', () => shareText(`I solved this ${label(p)} Sudoku in ${fmt(time)}. Can you beat it? Code: ${p.code}\n${appUrl()}#play-${p.code}`));
        on(b, '[data-a=menu]', () => { closeSheet(); goHome(); });
      },
    });
  }

  function showLoseSheet() {
    const p = G.puzzle;
    openSheet(`
      <h2 id="sheet-title">Three strikes</h2>
      <p class="lede">That's three mistakes, so this one counts as a loss. You can still finish it for practice.</p>
      <div class="actions">
        <button type="button" class="btn primary big" data-a="practice">Keep playing for practice</button>
        <button type="button" class="btn" data-a="retry">Try this puzzle again</button>
        <button type="button" class="btn" data-a="new">New ${esc(LEVEL_NAMES[p.difficulty])} puzzle</button>
        <button type="button" class="btn ghost" data-a="menu">Done</button>
      </div>`, {
      locked: true,
      onMount: b => {
        on(b, '[data-a=practice]', () => { closeSheet(); G.status = 'practice'; updateHead(); startClock(); paint(); save(); });
        on(b, '[data-a=retry]', () => { closeSheet(); restartPuzzle(); });
        on(b, '[data-a=new]', () => newGame({ variant: p.variant, size: p.size, difficulty: p.difficulty }));
        on(b, '[data-a=menu]', () => { closeSheet(); G = null; store.set('game', null); openPage(); });
      },
    });
  }

  // ---------------------------------------------------------------- stats
  function recordResult(p, won, ms) {
    const k = `${p.variant}:${p.size}:${p.difficulty}`;
    const s = stats[k] || (stats[k] = { played: 0, won: 0, best: 0, total: 0, streak: 0, bestStreak: 0 });
    s.played++;
    let newBest = false;
    if (won) {
      s.won++;
      s.total += ms;
      if (!s.best || ms < s.best) { newBest = s.won > 1; s.best = ms; }
      s.streak++;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
    } else s.streak = 0;
    store.set('stats', stats);
    return { newBest, first: won && s.won === 1, stat: s };
  }
  const statFor = (v, size, lvl) => stats[`${v}:${size}:${lvl}`];

  function dailyOpts(key) {
    const d = new Date(key + 'T12:00:00');
    return { variant: 'classic', size: 9, difficulty: DAILY_LEVEL[d.getDay()], seed: key.replace(/-/g, '') };
  }
  function recordDaily(key, ms) {
    if (daily.done[key]) return;
    daily.done[key] = { t: ms, m: G.mistakes };
    if (key === dayKey()) {
      daily.streak = daily.last === addDays(key, -1) ? daily.streak + 1 : 1;
      daily.last = key;
      daily.best = Math.max(daily.best, daily.streak);
    }
    const cutoff = addDays(dayKey(), -90);
    for (const k of Object.keys(daily.done)) if (k < cutoff) delete daily.done[k];
    store.set('daily', daily);
  }
  function dailyStreakNow() {
    const t = dayKey();
    return daily.last === t || daily.last === addDays(t, -1) ? daily.streak : 0;
  }

  // ---------------------------------------------------------- new games
  function inProgress() { return G && G.status === 'playing' && !G.race && G.vals.some((v, c) => v && !G.puzzle.givens[c]); }
  function confirmReplace(go) {
    if (!inProgress()) { go(); return; }
    openSheet(`
      <h2 id="sheet-title">Start a new game?</h2>
      <p class="lede">Your ${esc(label(G.puzzle))} game in progress will be replaced. It won't count as a loss.</p>
      <div class="actions">
        <button type="button" class="btn primary big" data-a="go">Start new game</button>
        <button type="button" class="btn" data-a="keep">Keep my game</button>
      </div>`, {
      onMount: b => {
        on(b, '[data-a=go]', () => { closeSheet(); go(); });
        on(b, '[data-a=keep]', () => closeSheet());
      },
    });
  }

  let genToken = 0;
  async function newGame(opts, extra = {}) {
    const o = { variant: opts.variant, size: opts.variant === 'killer' ? 9 : opts.size, difficulty: opts.difficulty, seed: opts.seed || E.randomSeed() };
    const token = ++genToken;
    const slow = o.difficulty === 'insane' || o.difficulty === 'extreme' || o.size > 9 || o.variant === 'killer';
    const t = setTimeout(() => {
      openSheet(`
        <div class="spinner big" aria-hidden="true"></div>
        <h2 id="sheet-title" style="text-align:center">Building your puzzle</h2>
        <p class="lede" style="text-align:center">${esc(label(o))}${slow ? '. The tough ones can take a few seconds.' : ''}</p>
        <div class="actions"><button type="button" class="btn" data-a="cancel">Cancel</button></div>`, {
        locked: true,
        onMount: b => on(b, '[data-a=cancel]', () => { genToken++; cancelGeneration(); closeSheet(); }),
      });
    }, 160);
    try {
      const p = await generate(o);
      clearTimeout(t);
      if (token !== genToken) return null;
      closeSheet();
      startGame(p, extra);
      return p;
    } catch (err) {
      clearTimeout(t);
      if (token === genToken) { closeSheet(); toast('That puzzle didn’t build. Try again.'); }
      return null;
    }
  }

  function playDaily() {
    const key = dayKey();
    if (G && G.daily === key && ['playing', 'practice'].includes(G.status)) { enterGame(); startClock(); return; }
    const done = daily.done[key];
    const opts = dailyOpts(key);
    if (done) {
      openSheet(`
        <h2 id="sheet-title">Today's puzzle is done</h2>
        <div class="facts">
          <div class="fact"><span>Time</span><b>${fmt(done.t)}</b></div>
          <div class="fact"><span>Mistakes</span><b>${done.m}</b></div>
          <div class="fact"><span>Streak</span><b>${dailyStreakNow()}</b></div>
        </div>
        <p class="lede">A new ${esc(LEVEL_NAMES[dailyOpts(addDays(key, 1)).difficulty])} puzzle arrives tomorrow.</p>
        <div class="actions">
          <button type="button" class="btn primary" data-a="share">Challenge someone to today's puzzle</button>
          <button type="button" class="btn" data-a="again">Play it again for practice</button>
          <button type="button" class="btn ghost" data-a="close">Close</button>
        </div>`, {
        onMount: b => {
          const code = E.makeCode(opts);
          on(b, '[data-a=share]', () => shareText(`I did today's Blueline Sudoku in ${fmt(done.t)}. Your turn: ${code}\n${appUrl()}#play-${code}`));
          on(b, '[data-a=again]', () => { closeSheet(); confirmReplace(async () => { const p = await newGame(opts); if (p && G) { G.status = 'practice'; updateHead(); save(); } }); });
          on(b, '[data-a=close]', () => closeSheet());
        },
      });
      return;
    }
    confirmReplace(() => newGame(opts, { daily: key }));
  }

  // ------------------------------------------------------- the Sudoku page
  const inPlay = () => !!G && ['playing', 'practice'].includes(G.status) && !G.race;
  function solo(el) {
    const UI = window.BLUI, key = dayKey(), done = daily.done[key], streak = dailyStreakNow();
    if (pick.variant === 'killer') pick.size = 9;
    const pct = inPlay() ? Math.round(100 * myFilled() / Math.max(1, emptyCount())) : 0;
    const levels = LEVELS.map(l => {
      const s = statFor(pick.variant, pick.size, l);
      return `<button type="button" role="radio" class="level" data-v="${l}" aria-checked="${pick.difficulty === l}"><b>${LEVEL_NAMES[l]}</b><small>${s && s.best ? `Best ${fmt(s.best)}` : LEVEL_TAGS[l]}</small></button>`;
    }).join('');
    el.innerHTML = `
      ${inPlay() ? UI.goCard('id="sd-go"', 'Keep going', `${G.daily ? 'Daily · ' : ''}${label(G.puzzle)} · ${pct}% filled · ${fmt(elapsed())}`, 'hot') : ''}
      ${UI.goCard('id="sd-daily"', `Daily puzzle · ${LEVEL_NAMES[dailyOpts(key).difficulty]}`, done ? `Done in ${fmt(done.t)} · ${streak}-day streak` : streak ? `${streak}-day streak, keep it going` : 'A new puzzle every day', done ? 'done' : '')}
      <section class="card">
        <h2>On your own</h2>
        <div id="sd-rows">${UI.rows([
    { key: 'variant', label: 'Style', value: pick.variant, options: Object.entries(VARIANTS), hint: VARIANT_NOTES[pick.variant] },
    { key: 'size', label: 'Grid', value: pick.size, options: pick.variant === 'killer' ? [[9, SIZES[9]]] : Object.entries(SIZES) },
  ])}</div>
        <div class="levels" role="radiogroup" aria-label="Level" id="sd-level">${levels}</div>
        <button type="button" class="btn go big" id="sd-start">Start ${LEVEL_NAMES[pick.difficulty]} ${SIZES[pick.size]}</button>
      </section>
      <div class="links"><button type="button" id="sd-stats">Stats</button><button type="button" id="sd-code">Puzzle code</button><button type="button" id="sd-opts">Board options</button></div>`;
    const set = (k, v) => { pick[k] = k === 'size' ? +v : v; store.set('pick', pick); window.BLUI.sfx('tap'); solo(el); };
    UI.onRows($('#sd-rows', el), set);
    $('#sd-level', el).onclick = e => { const b = e.target.closest('button'); if (b) set('difficulty', b.dataset.v); };
    on(el, '#sd-go', () => { if (!G) return; paused = false; enterGame(); startClock(); });
    on(el, '#sd-daily', playDaily);
    on(el, '#sd-start', () => confirmReplace(() => newGame({ variant: pick.variant, size: pick.size, difficulty: pick.difficulty })));
    on(el, '#sd-stats', () => openStats(pick.variant, pick.size));
    on(el, '#sd-code', () => openCode());
    on(el, '#sd-opts', () => openBoardOptions());
  }
  (window.BLMenus = window.BLMenus || {}).sudoku = {
    title: 'Sudoku',
    line: 'Six levels, big grids, Diagonal and Killer. Race the same puzzle, or take your time.',
    solo,
    how: `<p>Fill the grid so every row, every column and every box has each number once.</p>
      <p>In a room, everyone gets the same puzzle at the same moment. The first to finish wins, and three mistakes puts you out.</p>
      <p><b>Diagonal</b> adds both long diagonals. <b>Killer</b> gives you cages that add up to the number in their corner, with no repeats inside.</p>`,
  };

  // ------------------------------------------------------------ settings
  const onOff = v => (v ? '1' : '0');
  const ON_OFF = [['1', 'On'], ['0', 'Off']];
  function openSettings() {
    const UI = window.BLUI;
    openSheet(`
      <h2 id="sheet-title">Settings</h2>
      <button type="button" class="me-row" data-a="me">${UI.piece(settings.piece, settings.name || '?')}<span><b>${esc(settings.name || 'Add your name')}</b><small>Change your name or your piece</small></span></button>
      <div id="st-rows">${UI.rows([
    { key: 'theme', label: 'Theme', value: settings.theme, options: [['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']] },
    { key: 'sound', label: 'Sounds', value: onOff(settings.sound !== false), options: ON_OFF },
    { key: 'haptics', label: 'Vibrate', value: onOff(settings.haptics), options: ON_OFF },
  ])}</div>
      <div class="actions">
        ${canInstall() ? '<button type="button" class="btn" data-a="install">Add Blueline to your home screen</button>' : ''}
        <button type="button" class="btn danger" data-a="reset">Reset all my stats</button>
        <button type="button" class="btn ghost" data-a="x">Done</button>
      </div>
      <p class="small muted">Blueline ${VERSION}. No ads and no tracking. Your stats stay on this phone.</p>`, {
      onMount: b => {
        UI.onRows($('#st-rows', b), (k, v) => {
          settings[k] = k === 'theme' ? v : v === '1';
          saveSettings();
          if (k === 'theme') applyTheme();
          if (k === 'sound') UI.sfx('good');
          if (k === 'haptics') buzz(20);
        });
        on(b, '[data-a=me]', () => window.BLHub.profile(openSettings));
        on(b, '[data-a=install]', install);
        on(b, '[data-a=x]', () => closeSheet());
        on(b, '[data-a=reset]', () => {
          openSheet(`<h2 id="sheet-title">Reset all your stats?</h2><p class="lede">This clears your best times, streaks, guess charts and records in every game. It can’t be undone.</p>
            <div class="actions"><button type="button" class="btn danger big" data-a="yes">Reset my stats</button><button type="button" class="btn" data-a="no">Keep them</button></div>`, {
            onMount: bb => {
              on(bb, '[data-a=yes]', () => {
                for (const k of Object.keys(stats)) delete stats[k];
                Object.assign(daily, { done: {}, streak: 0, best: 0, last: '' });
                Object.assign(raceRecord, { wins: 0, losses: 0, draws: 0 });
                store.set('stats', stats); store.set('daily', daily); store.set('raceRecord', raceRecord);
                ['wordsStats', 'quizStats', 'fuseStats'].forEach(store.del);
                closeSheet(); toast('Your stats are reset');
              });
              on(bb, '[data-a=no]', () => openSettings());
            },
          });
        });
      },
    });
  }

  // How the Sudoku board helps you.
  function openBoardOptions(onClose) {
    const UI = window.BLUI;
    const sw = (key, title, hint) => ({ key, label: title, hint, value: onOff(settings[key]), options: ON_OFF });
    openSheet(`
      <h2 id="sheet-title">Board options</h2>
      <div id="bo-rows">${UI.rows([
    { key: 'inputMode', label: 'Fill in by', value: settings.inputMode, options: [['cell', 'Cell first'], ['number', 'Number first']] },
    sw('peers', 'Light up the row, column and box', 'Around the cell you picked.'),
    sw('sameNumbers', 'Light up matching numbers', 'Every copy of the number you picked, notes included.'),
    sw('lanes', 'Blue lines', 'Pick a number on the pad and every cell it can’t go in turns blue. The white ones are where it could go.'),
    sw('laneBoxes', 'Blue lines cover boxes too', 'Also shades the boxes that already have it.'),
    sw('autoClear', 'Tidy my notes', 'Placing a number takes it out of the notes around it.'),
    sw('strikes', 'Three strikes', 'Three mistakes ends the game. Races always do this.'),
    sw('timer', 'Show the timer', 'Your time still counts when it’s hidden.'),
  ])}</div>
      <div class="actions"><button type="button" class="btn primary big" data-a="x">Done</button></div>`, {
      onClose,
      onMount: b => {
        UI.onRows($('#bo-rows', b), (k, v) => {
          settings[k] = k === 'inputMode' ? v : v === '1';
          saveSettings();
          if (G) { updateHead(); paint(); }
        });
        on(b, '[data-a=x]', () => closeSheet());
      },
    });
  }

  // --------------------------------------------------------------- stats
  function openStats(variant, size) {
    if (variant === 'killer') size = 9;
    let wins = 0, played = 0;
    for (const s of Object.values(stats)) { wins += s.won; played += s.played; }
    const rows = LEVELS.map(l => {
      const s = statFor(variant, size, l);
      if (!s || !s.played) return `<tr><td>${LEVEL_NAMES[l]}</td><td>0</td><td>–</td><td>–</td><td>–</td></tr>`;
      const pct = Math.round(100 * s.won / s.played);
      return `<tr><td>${LEVEL_NAMES[l]}</td><td>${s.played}</td><td>${pct}%</td><td>${s.best ? fmt(s.best) : '–'}</td><td>${s.won ? fmt(s.total / s.won) : '–'}</td></tr>`;
    }).join('');
    const rr = raceRecord;
    openSheet(`
      <h2 id="sheet-title">Stats</h2>
      <div class="facts">
        <div class="fact"><span>Wins</span><b>${wins}<small class="muted" style="font-size:13px"> / ${played}</small></b></div>
        <div class="fact"><span>Daily streak</span><b>${dailyStreakNow()}<small class="muted" style="font-size:13px"> best ${daily.best}</small></b></div>
        <div class="fact"><span>Races</span><b>${rr.wins}–${rr.losses}${rr.draws ? '–' + rr.draws : ''}</b></div>
      </div>
      <div class="seg" role="radiogroup" id="st-variant">${Object.entries(VARIANTS).map(([v, t]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${v === variant}">${t}</button>`).join('')}</div>
      <div class="seg" role="radiogroup" id="st-size">${Object.entries(SIZES).map(([v, t]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${+v === size}" ${variant === 'killer' && v !== '9' ? 'disabled' : ''}>${t}</button>`).join('')}</div>
      <div class="table-wrap"><table class="stats-table">
        <thead><tr><th>Level</th><th>Played</th><th>Won</th><th>Best</th><th>Average</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      <div class="actions"><button type="button" class="btn" data-a="close">Close</button></div>`, {
      onMount: b => {
        $('#st-variant', b).onclick = e => { const x = e.target.closest('button'); if (x) openStats(x.dataset.v, size); };
        $('#st-size', b).onclick = e => { const x = e.target.closest('button'); if (x && !x.disabled) openStats(variant, +x.dataset.v); };
        on(b, '[data-a=close]', () => closeSheet());
      },
    });
  }

  // --------------------------------------------------------- puzzle codes
  function openCode(prefill = '') {
    const current = G && G.puzzle && G.puzzle.code && ['playing', 'practice'].includes(G.status) ? G.puzzle.code : '';
    openSheet(`
      <h2 id="sheet-title">Puzzle code</h2>
      <p class="lede">Every puzzle has a code. Enter someone's code to play the exact same puzzle, then compare times.</p>
      <input class="input code" id="code-in" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="C9H-K7P2Q" value="${esc(prefill)}" aria-label="Puzzle code">
      <p class="status-line err" id="code-err" hidden></p>
      <div class="actions">
        <button type="button" class="btn primary big" data-a="go">Play this puzzle</button>
        ${current ? `<button type="button" class="btn" data-a="share">Share my current puzzle (${esc(current)})</button>` : ''}
        <button type="button" class="btn ghost" data-a="close">Close</button>
      </div>`, {
      onMount: b => {
        const inp = $('#code-in', b), err = $('#code-err', b);
        const go = () => {
          const o = E.parseCode(inp.value);
          if (!o) { err.hidden = false; err.textContent = 'That code doesn’t look right. Codes look like C9H-K7P2Q.'; return; }
          closeSheet();
          confirmReplace(() => newGame(o));
        };
        on(b, '[data-a=go]', go);
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
        on(b, '[data-a=share]', () => shareText(`Try this Sudoku in Blueline: ${current}\n${appUrl()}#play-${current}`));
        on(b, '[data-a=close]', () => closeSheet());
      },
    });
  }

  // ---------------------------------------------------------------- races
  // Races happen in rooms (sudoku-room.js). This is the board's side of one: the shared
  // countdown, everyone's place on the line, and the result.
  function sanitizePuzzle(p) {
    try {
      if (!p || typeof p !== 'object') return null;
      const size = p.size;
      if (![9, 12, 16].includes(size)) return null;
      if (!['classic', 'diagonal', 'killer'].includes(p.variant)) return null;
      if (p.variant === 'killer' && size !== 9) return null;
      const difficulty = LEVELS.includes(p.difficulty) ? p.difficulty : 'medium';
      const C = size * size;
      const ok = a => Array.isArray(a) && a.length === C && a.every(v => Number.isInteger(v) && v >= 0 && v <= size);
      if (!ok(p.givens) || !ok(p.solution) || p.solution.some(v => v === 0)) return null;
      if (p.givens.some((v, c) => v && v !== p.solution[c])) return null;
      const g = E.geometry(size, p.variant === 'diagonal');
      for (const u of g.units) if (new Set(u.map(c => p.solution[c])).size !== size) return null;
      let cages = null;
      if (p.variant === 'killer') {
        if (!Array.isArray(p.cages) || p.cages.length > 81) return null;
        const seen = new Set();
        cages = p.cages.map(cg => {
          const cs = Array.isArray(cg.cells) ? cg.cells.filter(c => Number.isInteger(c) && c >= 0 && c < 81) : [];
          cs.forEach(c => seen.add(c));
          return { cells: cs.sort((a, b) => a - b), sum: cs.reduce((s, c) => s + p.solution[c], 0) };
        }).filter(cg => cg.cells.length);
        if (seen.size !== 81) return null;
      }
      const seed = typeof p.seed === 'string' ? p.seed.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) : '';
      const out = { size, variant: p.variant, difficulty, seed, givens: p.givens.slice(), solution: p.solution.slice(), cages, clues: p.givens.filter(Boolean).length, rating: null };
      out.code = seed.length >= 4 ? E.makeCode(out) : '';
      return out;
    } catch (e) { return null; }
  }

  const raceSend = msg => { if (G && G.race) G.race.room.send(msg); };
  const myPct = () => Math.round(100 * myFilled() / Math.max(1, G.race.total));
  const racers = () => G.race.room.racers({ pct: G.race.me === 'done' ? 100 : myPct(), status: G.race.me, time: G.race.myTime });
  // room: { send(msg), racers(mine), again(), lobby(), leave(), askLeave(), canStart(), host(), alone, delay }
  function beginRace(puzzle, room) {
    closeSheet();
    const race = {
      room, oppName: 'Everyone else', startAt: 0, endAt: 0, total: puzzle.givens.filter(v => !v).length,
      opp: { filled: 0, mistakes: 0, status: 'racing', time: 0 }, me: 'racing', myTime: 0, result: null, shown: '',
    };
    startGame(puzzle, { race });
    const was = store.get('raceGame', null);
    if (was && was.id === room.id && was.startAt && Array.isArray(was.vals) && was.vals.length === G.vals.length) {
      Object.assign(G, { vals: was.vals, notes: Array.isArray(was.notes) ? was.notes : G.notes, mistakes: was.mistakes || 0, status: was.status, finalTime: was.finalTime });
      Object.assign(race, { startAt: was.startAt, endAt: was.endAt || 0, me: was.me, myTime: was.myTime, result: was.result || null });
      if (G.status === 'playing') startClock();
      updateHead();
      paint();
      updateRaceBar();
      if (race.result) setTimeout(showRaceResult, 400);
      return;
    }
    G.status = 'countdown';
    paint();
    updateRaceBar();
    const el = $('#countdown');
    el.hidden = false;
    let n = 3;
    const tick = () => {
      if (!G || !G.race || G.race !== race) { el.hidden = true; return; }
      if (n === 0) {
        el.hidden = true;
        G.status = 'playing';
        race.startAt = Date.now();
        window.BLUI.sfx('go');
        startClock();
        paint();
        return;
      }
      el.textContent = n;
      el.classList.remove('tick');
      void el.offsetWidth;
      el.classList.add('tick');
      window.BLUI.sfx('count');
      buzz(15);
      n--;
      setTimeout(tick, 850);
    };
    el.textContent = '';
    if (room.delay > 0) setTimeout(tick, room.delay); else tick();
  }

  function sendProgress() { if (G && G.race) raceSend({ t: 'progress', filled: myFilled(), mistakes: G.mistakes }); }

  function updateRaceBar() {
    if (!G || !G.race) return;
    const r = G.race;
    window.BLUI.track($('#race-track'), racers());
    let note = '';
    if (r.me === 'racing' && r.opp.status === 'out' && !r.room.alone) note = 'Everyone else is out. Finish it to win.';
    else if (r.me === 'racing' && r.opp.status === 'left' && !r.room.alone) note = 'Everyone else has gone. Finish it to win.';
    const nEl = $('#rb-note');
    nEl.textContent = note;
    nEl.hidden = !note;
  }

  function raceSolved(time) {
    const r = G.race;
    r.me = 'done'; r.myTime = time;
    raceSend({ t: 'done', time });
    resolveRace();
  }
  function raceOut() {
    G.race.me = 'out';
    raceSend({ t: 'out' });
    resolveRace();
  }

  function resolveRace() {
    const r = G.race;
    updateRaceBar();
    if (r.result) return;
    const me = r.me, op = r.room.alone ? 'out' : r.opp.status;
    let result = null;
    if (me === 'done') {
      if (op === 'done') result = r.myTime < r.opp.time ? 'win' : r.myTime > r.opp.time ? 'loss' : 'draw';
      else result = 'win';
    } else if (me === 'out') result = op === 'out' || op === 'left' ? 'draw' : 'loss';
    else if (op === 'done') result = 'loss';
    if (!result) return;
    r.result = result;
    save();
    if (!r.room.alone) {
      raceRecord[result === 'win' ? 'wins' : result === 'loss' ? 'losses' : 'draws']++;
      store.set('raceRecord', raceRecord);
    }
    window.BLUI.sfx(result === 'win' ? 'win' : 'lose');
    if (result === 'win') window.BLUI.cheer();
    setTimeout(showRaceResult, me === 'done' ? 850 : 300);
  }

  function showRaceResult() {
    if (!G || !G.race || !G.race.result) return;
    const r = G.race, opp = esc(r.oppName), room = r.room;
    let title, lede;
    if (room.alone) {
      title = r.me === 'done' ? 'Solved' : 'Three mistakes';
      lede = r.me === 'done' ? `You finished in ${fmt(r.myTime)}.` : 'You’re out of this one.';
    } else if (r.result === 'win') {
      title = 'You win!';
      lede = r.opp.status === 'done' ? `You beat ${opp} by ${fmt(r.opp.time - r.myTime)}.` : 'You finished first.';
    } else if (r.result === 'loss') {
      title = r.opp.status === 'done' ? `${opp} wins` : 'You’re out';
      lede = r.opp.status === 'done' ? `${opp} finished in ${fmt(r.opp.time)}.` : 'That was three mistakes.';
    } else { title = 'Nobody finished'; lede = 'Everyone ran out of mistakes.'; }
    const rank = x => (x.status === 'done' ? x.time : 1e12 + (x.status === 'racing' ? 0 : 1e6) - x.pct);
    const list = racers().sort((a, b) => rank(a) - rank(b));
    const canKeep = G.status === 'playing' || G.status === 'lost';
    const can = room.canStart(), settled = room.settled();
    const key = JSON.stringify([title, lede, list, can, settled, room.host()]);
    if (r.shown === key && sheetOpen()) return;
    r.shown = key;
    openSheet(`
      <h2 id="sheet-title">${title}</h2>
      <p class="lede">${lede}</p>
      <ol class="places">${list.map(x => `<li class="${x.me ? 'me' : ''}">${window.BLUI.piece(x.piece, x.name)}<b>${esc(x.name)}</b><span>${x.status === 'done' ? fmt(x.time) : x.status === 'out' ? 'Out' : x.status === 'left' ? 'Left' : x.pct + '%'}</span></li>`).join('')}</ol>
      ${!settled ? '' : can ? '' : `<p class="wait-line"><span class="spinner"></span>Waiting for ${esc(room.host())} to start the next one</p>`}
      <div class="actions">
        ${settled && can ? '<button type="button" class="btn primary big" data-a="again">Next puzzle</button><button type="button" class="btn" data-a="lobby">Change settings</button>' : ''}
        ${canKeep ? '<button type="button" class="btn" data-a="keep">Keep solving for practice</button>' : ''}
        <button type="button" class="btn ghost" data-a="leave">Leave the room</button>
      </div>`, {
      locked: true,
      onMount: b => {
        on(b, '[data-a=again]', () => room.again());
        on(b, '[data-a=lobby]', () => room.lobby());
        on(b, '[data-a=keep]', () => {
          closeSheet();
          endRace(true);
          updateHead();
          startClock();
          paint();
          save();
        });
        on(b, '[data-a=leave]', () => room.leave());
      },
    });
  }

  // The race is over for this phone. keep: carry on with the puzzle as practice. If not,
  // whatever you were solving before the race comes back.
  function endRace(keep) {
    if (!G || !G.race) return;
    if (!G.race.endAt) G.race.endAt = Date.now();
    G.elapsed = elapsed();
    G.race = null;
    store.del('raceGame');
    stopClock();
    if (keep) G.status = 'practice'; else G = loadGame();
  }

  // ---------------------------------------------------- install, offline
  let installEvent = null;
  const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const canInstall = () => !isStandalone() && (!!installEvent || isIOS());
  const repaintHub = () => { if (window.BLHub && screen === 'hub') window.BLHub.render(); };
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; repaintHub(); });
  window.addEventListener('appinstalled', () => { installEvent = null; toast('Blueline is on your home screen'); repaintHub(); });
  async function install() {
    if (installEvent) {
      installEvent.prompt();
      try { await installEvent.userChoice; } catch (e) { /* dismissed */ }
      installEvent = null;
      repaintHub();
      return;
    }
    openSheet(`
      <h2 id="sheet-title">Add Blueline to your home screen</h2>
      <ol class="steps-list">
        <li>Open this page in <b>Safari</b>.</li>
        <li>Tap the <b>Share</b> button (the square with an arrow pointing up).</li>
        <li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li>
      </ol>
      <p class="small muted">Blueline then opens full screen like any other app.</p>
      <div class="actions"><button type="button" class="btn primary big" data-a="close">Got it</button></div>`, { onMount: b => on(b, '[data-a=close]', () => closeSheet()) });
  }

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /[?&]sw\b/.test(location.search))) {
    // Reload only when an update replaces a running version, never on the first install.
    const hadController = !!navigator.serviceWorker.controller;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return;
      reloading = true;
      save();
      location.reload();
    });
    // An update goes in by itself once you're on the main screen with nothing open. In the
    // middle of something you're asked, and otherwise it waits until you're back there.
    let fresh = null, idle = 0;
    const update = () => { if (fresh) { fresh.postMessage('skip-waiting'); fresh = null; } };
    const free = () => screen === 'hub' && !sheetOpen() && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '');
    const offer = w => {
      if (!w || !navigator.serviceWorker.controller) return;
      fresh = w;
      if (free()) toast('Updating Blueline…');
      else toast('A new version of Blueline is ready.', { label: 'Update', run: update });
    };
    setInterval(() => { idle = fresh && free() ? idle + 1 : 0; if (idle >= 3) update(); }, 1000);
    navigator.serviceWorker.register('sw.js').then(reg => {
      if (reg.waiting) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
      });
      // An app that stays open for days still has to hear about new versions.
      let checked = Date.now();
      document.addEventListener('visibilitychange', () => {
        if (document.hidden || Date.now() - checked < 20 * 60000) return;
        checked = Date.now();
        reg.update().catch(() => {});
      });
    }).catch(() => { /* offline support unavailable */ });
  }

  // ------------------------------------------------------------ lifecycle
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (G && !$('#game').hidden && !G.race) pauseGame();
      save();
    }
  });
  window.addEventListener('pagehide', save);

  // Debug and test hook (no game data leaves the device).
  window.__blueline = { get game() { return G; }, engine: E, newGame, paint };
  // The board side of a Sudoku race in a room, for sudoku-room.js.
  const roomRace = {
    begin(puzzle, room) { const p = sanitizePuzzle(puzzle); if (!p) return false; beginRace(p, room); return true; },
    // opp: whoever is doing best out of everyone else. { status: racing|done|out|left, filled, mistakes, time }
    rival(opp, name) {
      if (!G || !G.race) return;
      const r = G.race;
      r.oppName = name || r.oppName;
      Object.assign(r.opp, opp);
      updateRaceBar();
      if (r.opp.status !== 'racing') resolveRace();
      if (r.shown && r.result) showRaceResult();
    },
    refresh() { if (G && G.race) { updateRaceBar(); if (G.race.shown && G.race.result) showRaceResult(); } },
    active: () => !!(G && G.race),
    end: () => { closeSheet(); endRace(); },
    filled: () => (G ? myFilled() : 0),
    mistakes: () => (G ? G.mistakes || 0 : 0),
    cells: () => (G ? G.vals.map((v, c) => (G.puzzle.givens[c] ? 2 : v && v === G.puzzle.solution[c] ? 1 : 0)).join('') : ''),
  };

  function boot() {
    applyTheme();
    if (history.state && history.state.s) { try { history.replaceState(null, ''); } catch (e) { /* ignore */ } }
    G = loadGame();
    show('hub');
    const m = location.hash.match(/^#play-([A-Za-z0-9-]{6,16})$/);
    if (m) {
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* ignore */ }
      openPage();
      openCode(m[1].toUpperCase());
    }
  }

  // Shared helpers for the rest of the app. hub.js calls BL.boot() once everything has loaded.
  window.BL = {
    openSheet, closeSheet, sheetOpen, toast, shareText, copyText, esc, fmt, settings, saveSettings, store,
    show, onBack, openSettings, buzz, boot, generate, roomRace, pick: () => Object.assign({}, pick), LEVEL_NAMES, VARIANTS, SIZES,
    canInstall, install, appUrl, paintTop, screen: () => screen,
  };
})();