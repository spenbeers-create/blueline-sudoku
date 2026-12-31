/* Rooms: how people play together. Someone makes a room; others join from the Open
   rooms list, a link, or the 5-letter code; and the person who made it starts every
   game. It works the same on phones and with a TV showing the game.

   A game registers what its rooms need:
     BLRooms.register(type, {
       title, maxPlayers, minPlayers(room), queue?,
       defaults() -> settings, rows(settings, onePhone?) -> the choices shown in the room,
       set(settings, key, value) -> new settings, describe(settings), note(settings),
       prepare?(room) -> Promise (slow work before dealing, like building a puzzle),
       start(room, entries, prepared) -> sets room.seats and room.state })

   rooms/{code}: { game, host, screen?, max, status: lobby|playing|over, settings,
     players/{uid}: {name, piece, at}, left/{uid} (who left mid-game, for their name),
     here/{uid}, seats[], state, draft, prog/{seat}, score/{uid}, played, winner, quit?,
     late (you can join mid-game and play the next one), order[] (the line), champ, private? }
   Two-player games register queue: true. Up to 8 can be in the room; two play at a time,
   the winner stays on and the loser goes to the back of the line.
   lobby/{code}: the public list of rooms anyone on the app can join from the main screen. */
(() => {
  'use strict';
  const BL = window.BL, O = window.Online, esc = BL.esc;
  const UI = () => window.BLUI;
  const $ = (s, el = document) => el.querySelector(s);
  const on = (root, sel, fn) => { const el = root.querySelector(sel); if (el) el.onclick = fn; };
  const appUrl = () => location.origin + location.pathname;
  const joinUrl = code => `${appUrl()}#room-${code}`;
  const myName = () => (BL.settings.name || '').trim() || 'Player';
  const AWAY_MS = 45000;          // how long the host's phone can be gone before someone else may start
  // Rooms carry this number. It goes up when phones on different versions of Blueline
  // couldn't play together, so nobody lands in a game that only half works.
  const FORMAT = 4;
  const DEFS = {};

  const WHY = {
    'no-room': 'No room with that code. Check it and try again.',
    gone: 'That room isn’t open any more.',
    started: 'That game already started. Ask them to make a new room.',
    full: 'That room is full.',
    old: 'That room is on a newer version of Blueline. Close the app and open it again to update.',
    behind: 'That room is on an older version of Blueline. Ask them to close the app and open it again.',
    'no-config': 'Online play isn’t set up yet.',
  };
  function err(e) {
    if (e && WHY[e.code]) return WHY[e.code];
    if (e && /permission/i.test(e.message || '')) return 'Rooms need one more database rule. Add the “rooms” rule in Firebase, then try again.';
    return 'Couldn’t reach the server. Check your connection.';
  }
  const def = type => DEFS[type] || null;
  // '' when this phone can play in the room, otherwise which side has to update.
  const versionTrouble = r => ((r.v || 0) < FORMAT ? 'behind' : r.v > FORMAT || !DEFS[r.game] ? 'old' : '');
  const ordinal = n => (n === 1 ? 'next' : n === 2 ? '2nd in line' : n === 3 ? '3rd in line' : `${n}th in line`);

  // ---------------------------------------------------------------- people
  const byJoin = r => Object.entries(r.players || {}).sort((a, b) => (a[1].at || 0) - (b[1].at || 0) || (a[0] < b[0] ? -1 : 1));
  const person = (r, u) => (r.players || {})[u] || (r.left || {})[u] || {};
  const nameOf = (r, u) => person(r, u).name || 'Player';
  function pieceOf(r, u) {
    const p = person(r, u).piece;
    return p == null ? Math.max(0, byJoin(r).findIndex(([x]) => x === u)) % 8 : p;
  }
  // The piece you like if nobody has it, otherwise the first one going spare.
  function freePiece(r, want) {
    const used = Object.values(r.players || {}).map(p => p.piece);
    if (want != null && !used.includes(want)) return want;
    for (let i = 0; i < 8; i++) if (!used.includes(i)) return i;
    return 0;
  }

  // Puts someone in a room. Returns '' or the reason they can't come in.
  function joinRecord(r, uid, me, now) {
    r.players = r.players || {};
    if (!r.players[uid]) {
      if (Object.keys(r.players).length >= (r.max || 8)) return 'full';
      if (!(r.status === 'lobby' || r.late)) return 'started';
      r.players[uid] = { name: me.name, piece: freePiece(r, me.piece), at: now };
    } else r.players[uid].name = me.name;
    if (r.left) delete r.left[uid];
    // Whoever made the room gets it back if they return.
    if (r.maker === uid) { r.host = uid; delete r.maker; }
    return '';
  }

  // Takes someone out of a room. Returns the record, or null once nobody is left.
  function leaveRecord(r, uid) {
    const p = (r.players || {})[uid], seats = r.seats || [];
    if (p) {
      delete r.players[uid];
      if (r.status !== 'lobby' && seats.includes(uid)) (r.left = r.left || {})[uid] = { name: p.name || 'Player', piece: p.piece == null ? 0 : p.piece };
    }
    if (r.here) delete r.here[uid];
    if (r.order) r.order = r.order.filter(u => u !== uid);
    const rest = byJoin(r);
    if (!rest.length && !r.screen) return null;
    // The room passes to whoever joined next.
    if (r.host === uid && rest.length) {
      r.maker = r.maker || uid;
      r.host = (rest.find(([u]) => (r.here || {})[u]) || rest[0])[0];
    }
    // With one player left there's no game, so they win it.
    const still = seats.filter(u => (r.players || {})[u]);
    if (p && r.status === 'playing' && seats.includes(uid) && still.length <= (seats.length > 1 ? 1 : 0)) {
      r.status = 'over';
      r.quit = seats.indexOf(uid);
      r.winner = still.length ? seats.indexOf(still[0]) : null;
      if (still.length) { r.score = r.score || {}; r.score[still[0]] = (r.score[still[0]] || 0) + 1; }
    }
    return r;
  }

  // Who can start the next game: whoever made the room. If their phone has been gone a
  // while, the first person still here can, until they're back.
  function starter(r, goneFor) {
    const here = r.here || {};
    if (here[r.host] || !(goneFor >= AWAY_MS)) return r.host;
    const next = byJoin(r).find(([u]) => u !== r.host && here[u]);
    return next ? next[0] : r.host;
  }
  const hostName = r => (r.screen && r.host === r.screen ? 'the TV' : nameOf(r, r.host));

  // ------------------------------------------------------- the open rooms list
  // Whoever has a room open keeps its entry fresh; the main screen hides entries
  // nobody has refreshed for a while, so rooms left behind drop off on their own.
  const listed = {};
  function listInfo(r) {
    if (!r || !DEFS[r.game] || r.private) return null;
    const people = byJoin(r), n = people.length, max = r.max || DEFS[r.game].maxPlayers || 8;
    if (n >= max || !(r.status === 'lobby' || r.late)) return null;
    const host = (r.players || {})[r.host];
    return { game: r.game, name: (host && host.name) || (people[0] && people[0][1].name) || 'Someone', n, max, live: r.status !== 'lobby', tv: !!r.screen, v: FORMAT };
  }
  function advertise(code, r, force) {
    if (!code) return;
    const info = listInfo(r), key = JSON.stringify(info), was = listed[code];
    listed[code] = { r, key, t: was && was.key === key && !force ? was.t : Date.now(), on: true };
    if (was && was.key === key && !force) return;
    O.listRoom(code, info).catch(() => {});
  }
  function quiet(code) { delete listed[code]; }
  setInterval(() => {
    for (const [code, x] of Object.entries(listed)) if (x.on && listInfo(x.r) && Date.now() - x.t > 150000) advertise(code, x.r, true);
  }, 30000);

  // ------------------------------------------------------- winner stays on
  // Picks the two who play next. The loser of the last game goes to the back of the
  // line; after a draw the challenger does. swap: alternate who moves first.
  function pair(r, entries, swap) {
    const ids = entries.map(([uid]) => uid);
    if (((r.settings || {}).format) === 'cup') return cup(r, ids, swap);
    r.cup = null;
    let order = (r.order || []).filter(u => ids.includes(u));
    ids.forEach(u => { if (!order.includes(u)) order.push(u); });
    const prev = Array.isArray(r.seats) && r.seats.length === 2 ? r.seats : null;
    if (prev && r.played && r.lastWinner !== undefined) {
      const w = r.lastWinner;
      if (w === 0 || w === 1) r.champ = prev[w];
      const out = w === 0 || w === 1 ? prev[1 - w] : prev.includes(r.champ) ? prev.find(u => u !== r.champ) : prev[1];
      if (order.includes(out)) order = order.filter(u => u !== out).concat(out);
    }
    if (r.champ && !ids.includes(r.champ)) r.champ = null;
    r.order = order;
    const two = order.slice(0, 2);
    return swap && (r.played || 0) % 2 ? two.reverse() : two;
  }
  // Tournament: everyone still in is in r.cup.alive. Two play, the winner goes to the back
  // of the list and the loser is out (after a draw the same two play again). Last one
  // standing is the champion, and the next game starts a new tournament with everyone.
  function cup(r, ids, swap) {
    const prev = Array.isArray(r.seats) && r.seats.length === 2 ? r.seats : null;
    let c = r.cup && Array.isArray(r.cup.alive) ? r.cup : null;
    if (c && prev && r.played && r.lastWinner !== undefined) {
      const w = r.lastWinner;
      if (w === 0 || w === 1) c.alive = c.alive.filter(u => u !== prev[1 - w] && u !== prev[w]).concat(prev[w]);
    }
    if (c) c.alive = c.alive.filter(u => ids.includes(u));
    if (!c || c.alive.length < 2) {
      if (c && c.alive.length === 1) r.champ = c.alive[0];
      c = { alive: ids.slice().sort(() => Math.random() - 0.5), n: ((r.cup && r.cup.n) || 0) + 1 };
    }
    r.cup = c;
    r.order = c.alive.concat(ids.filter(u => !c.alive.includes(u)));
    const two = c.alive.slice(0, 2);
    return swap && (r.played || 0) % 2 ? two.reverse() : two;
  }
  const formatNote = st => ({ cup: 'Tournament: two play at a time, the loser is out, and the last one standing wins.', all: 'Free for all: everyone plays in the same game.' })[(st || {}).format] || 'Two play at a time. The winner stays on and the loser goes to the back of the line.';
  // Who's waiting, in order (everyone in the room who isn't playing).
  function line(r) {
    const ids = byJoin(r).map(([u]) => u), seats = r.seats || [];
    const order = (r.order || []).filter(u => ids.includes(u));
    ids.forEach(u => { if (!order.includes(u)) order.push(u); });
    return order.filter(u => !seats.includes(u));
  }
  // "Next: Ann against Cat. Then Ben." for the end of a game, or '' with nobody waiting.
  function nextUp(r, w, me) {
    const wait = r && (DEFS[r.game] || {}).queue ? line(r) : [];
    if (!wait.length || !Array.isArray(r.seats)) return '';
    const nm = u => (u === me ? 'you' : nameOf(r, u));
    const inRoom = r.seats.filter(u => (r.players || {})[u]);
    const stay = w === 0 || w === 1 ? r.seats[w] : inRoom.includes(r.champ) ? r.champ : inRoom[0];
    if (!stay) return '';
    return `Next: ${nm(stay)} against ${nm(wait[0])}.${wait.length > 1 ? ` Then ${wait.slice(1).map(nm).join(', ')}.` : ''}`;
  }

  // --------------------------------------------------------------- dealing
  // How many more people the game needs before it can start.
  const short = r => Math.max(0, ((DEFS[r.game] || {}).minPlayers ? DEFS[r.game].minPlayers(r) : 2) - byJoin(r).length);
  const enough = r => !short(r);
  const needText = r => (short(r) === 1 ? 'one more player' : `${short(r)} more players`);
  function deal(r, prepared) {
    const d = DEFS[r.game];
    r.prog = null;
    r.left = null;
    r.quit = null;
    r.lastWinner = r.winner == null ? null : r.winner;
    r.winner = null;
    d.start(r, byJoin(r), prepared);
    delete r.lastWinner;
    r.status = 'playing';
    r.draft = null;
    r.hurry = null;
    r.played = (r.played || 0) + 1;
    return r;
  }
  // Checked again on the server's copy: the person who made the room, or a stand-in
  // while their phone is gone.
  const mayStart = r => r.host === O.me() || !(r.here || {})[r.host];
  let starting = false;
  async function start(code) {
    if (starting) return;
    starting = true;
    try {
      const now = await O.getRoom(code);
      if (!now || now.status === 'playing' || !DEFS[now.game]) return;
      if (!enough(now)) { BL.toast(`You need ${needText(now)} to start.`); return; }
      let prepared;
      if (DEFS[now.game].prepare) {
        BL.toast('Getting the game ready…');
        try { prepared = await DEFS[now.game].prepare(now); } catch (e) { BL.toast('That didn’t load. Check your connection and try again.'); return; }
      }
      await O.updateRoom(code, r => (r.status === 'playing' || !mayStart(r) || !enough(r) ? undefined : deal(r, prepared)));
    } catch (e) { BL.toast(err(e)); }
    finally { starting = false; }
  }
  // Mark the game finished once, and add a point to the winner's tally. winner: a seat, a
  // list of seats when several people win together, or 'draw'.
  function finish(code, winner) {
    return O.updateRoom(code, r => {
      if (r.status !== 'playing') return undefined;
      r.status = 'over';
      const won = (Array.isArray(winner) ? winner : [winner]).filter(w => typeof w === 'number' && r.seats && r.seats[w]);
      r.winner = winner == null || (Array.isArray(winner) && !won.length) ? null : winner;
      won.forEach(w => { r.score = r.score || {}; r.score[r.seats[w]] = (r.score[r.seats[w]] || 0) + 1; });
      return r;
    }).catch(() => null);
  }
  // Back to the room to change the settings or wait for people.
  const toLobby = code => O.updateRoom(code, r => {
    if (r.status === 'lobby' || !mayStart(r)) return undefined;
    Object.assign(r, { status: 'lobby', state: null, draft: null, prog: null, hurry: null, left: null });
    return r;
  }).catch(() => BL.toast('Couldn’t reach the room.'));

  // The same people, a different game. Everyone's wins carry over.
  function switchGame(code, type) {
    const d = DEFS[type], max = d.maxPlayers || 8;
    return O.updateRoom(code, r => {
      if (r.status === 'playing' || !mayStart(r) || byJoin(r).length > max) return undefined;
      return Object.assign(r, { game: type, max, settings: settingsFor(type), status: 'lobby', state: null, draft: null, prog: null, hurry: null, left: null, seats: null, order: null, champ: null, winner: null, quit: null, startAt: null });
    }).catch(() => BL.toast('Couldn’t reach the room.'));
  }
  function pickGame(code, r) {
    const n = byJoin(r).length;
    BL.openSheet(`
      <h2 id="sheet-title">Pick another game</h2>
      <p class="lede">Everyone stays in the room.</p>
      <div class="mini-tiles">${Object.entries(DEFS).filter(([id]) => id !== r.game).map(([id, d]) => {
        const over = n > (d.maxPlayers || 8);
        return `<button type="button" class="mini-tile w-${id}" data-g="${id}" ${over ? 'disabled' : ''}><span aria-hidden="true">${window.BLArt.cover(id)}</span><b>${esc(d.title)}</b>${over ? `<small>Up to ${d.maxPlayers}</small>` : ''}</button>`;
      }).join('')}</div>
      <div class="actions"><button type="button" class="btn ghost" data-a="x">Keep ${esc(DEFS[r.game].title)}</button></div>`, {
      onMount: b => {
        b.querySelector('.mini-tiles').onclick = e => { const x = e.target.closest('[data-g]'); if (x) { UI().sfx('tap'); BL.closeSheet(); switchGame(code, x.dataset.g); } };
        on(b, '[data-a=x]', () => BL.closeSheet());
      },
    });
  }

  // Each game remembers the settings you last picked for its rooms.
  function settingsFor(type) {
    const d = DEFS[type], base = d.defaults ? d.defaults() : {};
    const mine = BL.store.get(type + 'Room', null);
    return mine && typeof mine === 'object' ? Object.assign({}, base, mine) : base;
  }
  function change(code, r, key, value) {
    const next = DEFS[r.game].set(r.settings || {}, key, value);
    BL.store.set(r.game + 'Room', next);
    return O.patchRoom(code, { settings: next }).catch(() => BL.toast('Couldn’t reach the room.'));
  }

  // ----------------------------------------------------- the room you're in
  // One listener follows the room from joining to leaving, and shows whatever fits:
  // the lobby, or the game when you have a seat in it.
  let host = { play() {}, stop() {}, home() {}, needName: next => next() };   // the hub fills this in
  let cur = null;
  const current = () => (cur ? { code: cur.code, room: cur.r } : null);

  // The page can reload in the middle of a game: phones clear apps out of memory, and
  // updates restart it. So the phone remembers its room and goes straight back in.
  const BACK_MS = 20 * 60000;
  const remember = () => { if (cur) BL.store.set('room', { code: cur.code, at: Date.now() }); };
  async function resume() {
    const last = BL.store.get('room', null);
    if (!last || !last.code) return;
    if (!(Date.now() - last.at < BACK_MS)) { leaveOld(''); return; }
    try {
      const r = await O.getRoom(last.code);
      if (cur) return;
      if (!r || versionTrouble(r) || !(r.players || {})[O.me()]) { BL.store.del('room'); return; }
      // They've already started doing something else.
      if (BL.screen() !== 'hub' || BL.sheetOpen()) return;
      follow(last.code);
    } catch (e) { /* offline: the room is still on the list when they're back */ }
  }
  // You're only ever in one room: getting into another one leaves the last.
  function leaveOld(code) {
    const old = cur ? cur.code : (BL.store.get('room', null) || {}).code;
    if (!old || old === code) return;
    unfollow();
    BL.store.del('room');
    O.roomHere(old, false).catch(() => {});
    let gone = false;
    O.updateRoom(old, r => { const next = leaveRecord(r, O.me()); gone = !next; return next; })
      .then(() => { if (gone) O.listRoom(old, null).catch(() => {}); }).catch(() => {});
  }

  function follow(code) {
    unfollow();
    const me = cur = { code, r: undefined, off: null, tick: 0, awayAt: 0, view: '', game: '' };
    remember();
    stayAwake();
    O.roomHere(code).catch(() => {});
    O.ready().then(() => {
      const off = O.watchRoom(code, r => { if (cur === me) { me.r = r; route(me); } });
      if (cur === me) me.off = off; else off();
    }).catch(e => { if (cur === me) { unfollow(); BL.toast(err(e)); host.home(); } });
    // The start button can move to someone else while nothing in the room changes.
    me.tick = setInterval(() => { if (cur !== me) return; remember(); if (me.r && me.r.status !== 'playing' && goneFor(me) > 0) route(me); }, 3000);
  }
  function unfollow() {
    if (!cur) return;
    if (cur.off) cur.off();
    clearInterval(cur.tick);
    quiet(cur.code);
    cur = null;
    BL.store.del('room');
    stayAwake();
  }
  // Phones shouldn't fall asleep while you're waiting for your turn.
  let wake = null;
  async function stayAwake() {
    if (!cur) { if (wake) wake.release().catch(() => {}); wake = null; return; }
    if (wake || document.hidden || !navigator.wakeLock) return;
    try {
      const w = await navigator.wakeLock.request('screen');
      if (!cur) { w.release().catch(() => {}); return; }
      wake = w;
      w.addEventListener('release', () => { if (wake === w) wake = null; });
    } catch (e) { /* not allowed right now */ }
  }
  // How long the host's phone has been gone, as seen from here.
  function goneFor(me) {
    const r = me.r;
    if (!r || (r.here || {})[r.host]) { me.awayAt = 0; return 0; }
    if (!me.awayAt) me.awayAt = Date.now();
    return Date.now() - me.awayAt;
  }
  const canStart = () => !!(cur && cur.r && starter(cur.r, goneFor(cur)) === O.me());

  function route(me) {
    const r = me.r;
    if (!r) { unfollow(); host.stop(); host.home(); BL.toast('The room closed.'); return; }
    if (versionTrouble(r)) { const why = WHY[versionTrouble(r)]; unfollow(); host.stop(); host.home(); BL.toast(why); return; }
    if (!(r.players || {})[O.me()]) { unfollow(); host.stop(); host.home(); return; }
    advertise(me.code, r);
    // Coming back to a game that already finished shows the lobby, not its old table.
    const on = r.state && (r.status === 'playing' || (r.status === 'over' && me.view === 'play' && me.game === r.game));
    const seat = on && Array.isArray(r.seats) ? r.seats.indexOf(O.me()) : -1;
    if (seat >= 0) { me.view = 'play'; me.game = r.game; host.play(me.code, r, seat); return; }
    if (me.view !== 'lobby' || me.game !== r.game) { host.stop(); me.view = 'lobby'; me.game = r.game; openLobby(me); }
    paintLobby(me);
  }

  // Leave the room you're in and go back to where you came from.
  function leave() {
    if (!cur) { host.home(); return; }
    leaveOld('');
    host.stop();
    host.home();
  }
  // Ask first when leaving would cost somebody something.
  function askLeave() {
    const r = cur && cur.r;
    if (!r) { leave(); return; }
    const me = O.me(), others = byJoin(r).filter(([u]) => u !== me);
    const playing = r.status === 'playing' && (r.seats || []).includes(me) && others.length > 0;
    if (!playing && !(r.host === me && others.length)) { leave(); return; }
    const next = others[0] ? others[0][1].name : '';
    const text = [playing ? ((r.seats || []).length === 2 ? 'The other player wins this game.' : 'The others keep playing without you.') : '',
      r.host === me ? `${next} will run the room instead.` : ''].filter(Boolean).join(' ');
    BL.openSheet(`<h2 id="sheet-title">Leave the room?</h2><p class="lede">${esc(text)}</p>
      <div class="actions"><button type="button" class="btn danger big" data-a="yes">Leave</button><button type="button" class="btn" data-a="no">Stay</button></div>`, {
      onMount: b => { on(b, '[data-a=yes]', () => { BL.closeSheet(); leave(); }); on(b, '[data-a=no]', () => BL.closeSheet()); },
    });
  }

  // ------------------------------------------------------ making and joining
  async function create(type, settings) {
    BL.openSheet('<div class="wait-line"><span class="spinner"></span><b id="sheet-title">Making a room…</b></div>', { locked: true });
    try {
      await O.ready();
      const code = await O.createRoom({ name: myName(), piece: BL.settings.piece }, settings || settingsFor(type), false, type, DEFS[type].maxPlayers || 8, { late: true, v: FORMAT });
      BL.closeSheet();
      leaveOld(code);
      follow(code);
    } catch (e) {
      BL.openSheet(`<h2 id="sheet-title">Couldn’t make a room</h2><p class="lede">${esc(err(e))}</p><div class="actions"><button type="button" class="btn" data-a="x">Close</button></div>`, { onMount: b => on(b, '[data-a=x]', () => BL.closeSheet()) });
    }
  }
  const make = (type, settings) => host.needName(() => create(type, settings));

  // Resolves once you're in the room. Rejects with an Error whose message can be shown.
  async function enter(code) {
    let why = 'no-room', r = null;
    try {
      await O.ready();
      leaveOld(code);
      r = await O.updateRoom(code, x => {
        why = versionTrouble(x) || joinRecord(x, O.me(), { name: myName(), piece: BL.settings.piece }, O.now());
        return why ? undefined : x;
      });
    } catch (e) { throw Object.assign(new Error(err(e)), { code: 'net' }); }
    if (!r) throw Object.assign(new Error(WHY[why] || WHY['no-room']), { code: why });
    UI().sfx('join');
    follow(code);
  }
  // From the Open rooms list or a link: asks for a name the first time.
  function join(code, fromList) {
    host.needName(() => enter(code).catch(e => {
      if (fromList && e.code === 'no-room') { O.listRoom(code, null).catch(() => {}); BL.toast(WHY.gone); return; }
      BL.toast(e.message);
    }));
  }
  const cleanCode = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  function joinPrompt() {
    BL.openSheet(`
      <h2 id="sheet-title">Join with a code</h2>
      <p class="lede">Type the 5-letter code from their phone or the TV.</p>
      <input class="input code" id="rm-code" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="K7P2Q" aria-label="Room code">
      <p class="field-err" id="rm-err" hidden></p>
      <div class="actions"><button type="button" class="btn primary big" data-a="go">Join</button><button type="button" class="btn ghost" data-a="x">Cancel</button></div>`, {
      onMount: b => {
        const inp = $('#rm-code', b), msg = $('#rm-err', b), btn = $('[data-a=go]', b);
        const say = t => { msg.textContent = t; msg.hidden = !t; };
        const go = () => {
          const c = cleanCode(inp.value);
          if (c.length !== 5) { say('Room codes have 5 letters and numbers.'); inp.focus(); return; }
          if (!(BL.settings.name || '').trim()) { host.needName(() => enter(c).catch(e => BL.toast(e.message))); return; }
          btn.disabled = true;
          enter(c).then(() => BL.closeSheet()).catch(e => { btn.disabled = false; say(e.message); });
        };
        on(b, '[data-a=go]', go);
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
        inp.addEventListener('input', () => say(''));
        on(b, '[data-a=x]', () => BL.closeSheet());
        inp.focus();
      },
    });
  }

  // -------------------------------------------------------------- the lobby
  const put = (el, html) => { if (el && el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; return true; } return false; };
  function invite(code, r) {
    const d = DEFS[r.game];
    BL.openSheet(`
      <h2 id="sheet-title">Invite people</h2>
      <p class="lede">Anyone with this link or code can join, from anywhere.</p>
      <div class="qr" id="iv-qr" hidden></div>
      <div class="big-code">${esc(code)}</div>
      <div class="actions"><button type="button" class="btn primary big" data-a="share">Send the link</button><button type="button" class="btn" data-a="copy">Copy the link</button><button type="button" class="btn ghost" data-a="x">Done</button></div>`, {
      onMount: b => {
        UI().qr(joinUrl(code), 'QR code that opens this room').then(svg => { const q = $('#iv-qr', b); if (q) { q.innerHTML = svg; q.hidden = false; } }).catch(() => {});
        on(b, '[data-a=share]', () => BL.shareText(`Play ${d.title} with me on Blueline. Room ${code}: ${joinUrl(code)}`));
        on(b, '[data-a=copy]', () => BL.copyText(joinUrl(code)));
        on(b, '[data-a=x]', () => BL.closeSheet());
      },
    });
  }

  function openLobby(me) {
    const d = DEFS[me.r.game], root = $('#room');
    root.className = `screen room w-${me.r.game}`;
    root.innerHTML = `
      <header class="bar">
        <button type="button" class="icon-btn" data-a="back" aria-label="Leave the room"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
        <h1>${esc(d.title)}</h1>
        <button type="button" class="btn small" data-a="game" hidden>Change game</button>
      </header>
      <div class="room-scroll">
        <div class="room-hero">
          <div class="room-art" aria-hidden="true">${window.BLArt ? window.BLArt.cover(me.r.game) : ''}</div>
          <div class="room-pass">
            <span>Room code</span>
            <button type="button" class="room-code" data-a="copy" aria-label="Copy the room code ${esc(me.code)}">${esc(me.code)}</button>
            <button type="button" class="btn invite" data-a="invite"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.500L12 3.500l4 4M5 12v6.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V12"/></svg>Invite</button>
          </div>
        </div>
        <div class="room-in">
          <p class="room-now" id="rm-now" hidden></p>
          <div id="rm-seats"></div>
          <section class="card" id="rm-set-card"><h2 id="rm-set-h">Settings</h2><div id="rm-set"></div></section>
          <p class="room-note" id="rm-note"></p>
          <div class="card" id="rm-open"></div>
        </div>
      </div>
      <footer class="room-foot" id="rm-foot"></footer>`;
    on(root, '[data-a=back]', askLeave);
    on(root, '[data-a=copy]', () => { UI().sfx('tap'); BL.copyText(me.code); });
    on(root, '[data-a=invite]', () => { if (cur === me) invite(me.code, me.r); });
    on(root, '[data-a=game]', () => { if (cur === me) { UI().sfx('tap'); pickGame(me.code, me.r); } });
    UI().onRows($('#rm-set', root), (key, value) => { if (cur === me && me.r.host === O.me()) { UI().sfx('tap'); change(me.code, me.r, key, value); } });
    $('#rm-open', root).addEventListener('change', e => {
      if (cur === me && e.target.matches('[data-a=public]')) O.patchRoom(me.code, { private: e.target.checked ? null : true }).catch(() => BL.toast(err()));
    });
    $('#rm-foot', root).addEventListener('click', e => { if (cur === me && e.target.closest('[data-a=start]')) { UI().sfx('go'); start(me.code); } });
    if (BL.sheetOpen()) BL.closeSheet();
    BL.show('room');
  }

  // Everyone in the room, in the order the line shows them.
  function seatList(r) {
    const me = O.me(), d = DEFS[r.game], score = r.score || {}, live = r.status !== 'lobby';
    const seated = live ? (r.seats || []).filter(u => (r.players || {})[u]) : [];
    const rest = d.queue ? line(live ? r : Object.assign({}, r, { seats: [] })) : byJoin(r).map(([u]) => u).filter(u => !seated.includes(u));
    return seated.concat(rest).map(u => {
      const k = rest.indexOf(u);
      const tag = live ? (seated.includes(u) ? (r.status === 'playing' ? 'Playing' : 'Just played') : d.queue ? (k === 0 ? 'Next' : `${k + 1} in line`) : 'Next game')
        : u === r.host ? 'Host' : u === me ? 'You' : score[u] ? `${score[u]} win${score[u] === 1 ? '' : 's'}` : '';
      // Phones on a version from before 3.0 join without picking a piece.
      const late = person(r, u).piece == null;
      return { piece: pieceOf(r, u), name: nameOf(r, u), tag: late ? 'Needs to update' : live && score[u] ? `${tag} · ${score[u]}` : tag, me: u === me, host: u === r.host, away: !(r.here || {})[u] };
    });
  }

  function paintLobby(me) {
    const r = me.r, root = $('#room'), d = DEFS[r.game], uid = O.me(), st = r.settings || {};
    const mine = r.host === uid, list = seatList(r), n = list.length, max = r.max || d.maxPlayers || 8;
    const live = r.status !== 'lobby';
    $('[data-a=game]', root).hidden = !(mine && r.status !== 'playing');
    const before = me.count || 0;
    UI().seats($('#rm-seats', root), { list, max });
    if (before && n > before) UI().sfx('join');
    me.count = n;

    // What's going on while you wait for a game to finish.
    const now = $('#rm-now', root);
    now.hidden = !live;
    if (live) {
      const pos = line(r).indexOf(uid) + 1, names = (r.seats || []).map(u => nameOf(r, u));
      const what = d.queue ? `<b>${esc(names[0] || '')}</b> against <b>${esc(names[1] || '')}</b>${r.status === 'playing' ? ' right now.' : ' just finished.'}` : r.status === 'playing' ? 'A game is on right now.' : 'That game just finished.';
      put(now, `${what} ${d.queue && pos ? `You’re <b>${ordinal(pos)}</b>.` : 'You’re in the next one.'}${r.screen ? ' Watch the TV until then.' : ''}`);
    }

    const rows = d.rows ? d.rows(st) : [];
    $('#rm-set-card', root).hidden = !rows.length;
    put($('#rm-set', root), UI().rows(rows, !mine));
    $('#rm-set-h', root).textContent = mine || r.screen ? 'Settings' : `Settings · ${hostName(r)} picks`;
    put($('#rm-note', root), esc([d.note ? d.note(st) : '', d.queue && max > 2 ? formatNote(st) : ''].filter(Boolean).join(' ')));
    put($('#rm-open', root), mine
      ? `<label class="row"><span>Show in Open rooms<small>Anyone on Blueline can join from the main screen</small></span><span class="switch"><input type="checkbox" data-a="public" ${r.private ? '' : 'checked'}><span></span></span></label>`
      : `<div class="row"><span>${r.private ? 'Private room' : 'Open room'}<small>${r.private ? 'Only people with the code can join' : 'Anyone on Blueline can join from the main screen'}</small></span></div>`);

    const foot = $('#rm-foot', root), can = canStart(), ok = enough(r);
    let html;
    if (r.status === 'playing') html = `<p>${d.queue ? 'Keep this open. The game comes up here when it’s your turn.' : 'Keep this open. You’re in when the next game starts.'}</p>`;
    else if (can) {
      html = `<button type="button" class="btn primary big" data-a="start" ${ok ? '' : 'disabled'}>${!ok ? `Waiting for ${needText(r)}` : live ? 'Start the next game' : `Start with ${n} player${n === 1 ? '' : 's'}`}</button>
        ${r.host === uid ? (ok ? '' : `<p>${short(r) > 1 ? `This game needs at least ${n + short(r)} people.` : 'You can start once someone else is here.'}</p>`) : `<p>${esc(hostName(r))} dropped off, so you can start.</p>`}`;
    } else html = `<p class="wait-line"><span class="spinner"></span>${ok ? `Waiting for ${esc(hostName(r))} to start${live ? ' the next game' : ''}` : 'Waiting for more players'}</p>`;
    put(foot, html);
  }

  if (BL.onBack) {
    BL.onBack('room', askLeave);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) stayAwake(); });
  }

  window.BLRooms = {
    register(type, d) {
      // Two-player games get a Format choice: winner stays on, a knockout tournament,
      // or (where the game supports it, d.ffa) everyone in one game.
      if (d.queue) {
        const rows = d.rows, defs = d.defaults, set = d.set;
        const opts = [['line', 'Winner stays on'], ['cup', 'Tournament']].concat(d.ffa ? [['all', 'Free for all']] : []);
        d.defaults = () => Object.assign({ format: 'line' }, defs ? defs() : {});
        d.rows = (st, one) => (one ? [] : [{ key: 'format', label: 'Format', value: st.format || 'line', options: opts }]).concat(rows ? rows(st, one) : []);
        d.set = (st, k, v) => (k === 'format' ? Object.assign({}, st, { format: v }) : set ? set(st, k, v) : Object.assign({}, st, { [k]: v }));
      }
      DEFS[type] = d;
    }, def, types: () => Object.keys(DEFS),
    connect(h) { host = Object.assign({}, host, h); },
    make, join, joinPrompt, enter, resume, cleanCode, leave, askLeave, current, canStart, invite, joinUrl,
    start, finish, toLobby, switchGame, pickGame, settingsFor, change, err,
    FORMAT, versionTrouble, pair, formatNote, line, nextUp, advertise, quiet, starter, deal, enough, needText, joinRecord, leaveRecord, freePiece, byJoin, nameOf, pieceOf, hostName,
  };
})();
