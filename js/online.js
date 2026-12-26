/* Online play through Firebase Realtime Database.
   Layout:
     rooms/{code}    a game room: its players, settings, seats and the game itself
     lobby/{code}    the public list of open rooms on the main screen
   Each phone signs in anonymously; Firebase keeps that sign-in on the device. */
(() => {
  'use strict';
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const CODE_ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let db = null, uid = null, readyP = null, offset = 0;

  const configured = () => !!(window.BLUELINE_FIREBASE && window.BLUELINE_FIREBASE.apiKey);

  function load(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[data-src="${src}"]`)) { resolve(); return; }
      const s = document.createElement('script');
      s.src = src; s.async = false; s.dataset.src = src;
      s.onload = resolve;
      s.onerror = () => { s.remove(); reject(Object.assign(new Error('sdk'), { code: 'offline' })); };
      document.head.appendChild(s);
    });
  }

  function ready() {
    if (readyP) return readyP;
    readyP = (async () => {
      if (!configured()) throw Object.assign(new Error('not set up'), { code: 'no-config' });
      await load(SDK + 'firebase-app-compat.js');
      await load(SDK + 'firebase-auth-compat.js');
      await load(SDK + 'firebase-database-compat.js');
      const fb = window.firebase;
      if (!fb.apps.length) fb.initializeApp(window.BLUELINE_FIREBASE);
      db = fb.database();
      const user = await new Promise((resolve, reject) => {
        const off = fb.auth().onAuthStateChanged(u => {
          if (u) { off(); resolve(u); }
          else fb.auth().signInAnonymously().catch(err => { off(); reject(err); });
        });
      });
      uid = user.uid;
      db.ref('.info/serverTimeOffset').on('value', s => { offset = s.val() || 0; });
      // A phone that slept or lost signal was taken off the room's "here" list by the
      // server, so say we're back every time the connection returns.
      db.ref('.info/connected').on('value', s => { if (s.val() && hereIn) mark(hereIn).catch(() => {}); });
      return uid;
    })();
    readyP.catch(() => { readyP = null; });
    return readyP;
  }

  const ref = path => db.ref(path);
  const now = () => Date.now() + offset;
  const TS = () => window.firebase.database.ServerValue.TIMESTAMP;
  function code(n = 5) {
    const a = new Uint32Array(n);
    crypto.getRandomValues(a);
    return Array.from(a, x => CODE_ALPHA[x % CODE_ALPHA.length]).join('');
  }
  function watch(path, fn) {
    const r = ref(path);
    const cb = s => fn(s.val());
    r.on('value', cb);
    return () => r.off('value', cb);
  }

  // ----------------------------------------------------------------- rooms
  // Anyone signed in who knows the code (or sees the room on the list) can join.
  // asScreen: a TV or laptop that shows the game but doesn't play in it.
  async function createRoom(player, settings, asScreen, game, max, extra) {
    await ready();
    let c = code();
    for (let i = 0; i < 5 && (await ref(`rooms/${c}`).get()).exists(); i++) c = code();
    const rec = Object.assign({ host: uid, game, max: max || 8, status: 'lobby', created: TS(), updated: TS(), settings }, extra || {});
    if (asScreen) rec.screen = uid;
    else rec.players = { [uid]: Object.assign({ at: TS() }, player) };
    await ref(`rooms/${c}`).set(rec);
    return c;
  }
  async function getRoom(c) { await ready(); return (await ref(`rooms/${c}`).get()).val(); }
  function watchRoom(c, fn) { return watch(`rooms/${c}`, fn); }
  // Runs fn on the latest copy of the room. fn returns the new record, null to delete
  // the room, or undefined to leave it alone.
  async function updateRoom(c, fn) {
    await ready();
    const res = await ref(`rooms/${c}`).transaction(cur => {
      if (cur === null) return cur;
      const next = fn(JSON.parse(JSON.stringify(cur)));
      if (next) next.updated = TS();
      return next;
    });
    return res.committed ? res.snapshot.val() : null;
  }
  // Moves run on the game state alone, so typing and presence writes never slow them down.
  async function roomMove(c, fn) {
    await ready();
    const res = await ref(`rooms/${c}/state`).transaction(cur => (cur === null ? cur : fn(cur)));
    return res.committed ? res.snapshot.val() : null;
  }
  // Each player's progress in a race lives under its own key, so players never collide.
  async function roomProg(c, seat, value) { await ready(); await ref(`rooms/${c}/prog/${seat}`).set(value); }
  async function patchRoom(c, fields) { await ready(); await ref(`rooms/${c}`).update(Object.assign({ updated: TS() }, fields)); }
  async function roomDraft(c, value) { await ready(); await ref(`rooms/${c}/draft`).set(value); }
  async function roomHurry(c, value) { await ready(); await ref(`rooms/${c}/hurry`).set(value); }

  // Who has the room open right now. The server clears it when a phone drops off.
  let hereIn = null;
  async function mark(c) {
    // Never bring a closed room back to life just by saying "I'm here".
    if (!(await ref(`rooms/${c}/game`).get()).exists() || hereIn !== c) return;
    const r = ref(`rooms/${c}/here/${uid}`);
    r.onDisconnect().remove();
    await r.set(TS());
  }
  async function roomHere(c, on) {
    await ready();
    if (on !== false) { hereIn = c; await mark(c); return; }
    if (hereIn === c) hereIn = null;
    const r = ref(`rooms/${c}/here/${uid}`);
    r.onDisconnect().cancel();
    await r.remove();
  }

  // ------------------------------------------------------- the open rooms list
  // info null takes a room off the list.
  async function listRoom(c, info) {
    await ready();
    if (info) await ref(`lobby/${c}`).set(Object.assign({ at: TS() }, info));
    else await ref(`lobby/${c}`).remove();
  }
  // fn(null) when the list can't be read.
  function watchLobby(fn) {
    const r = ref('lobby');
    const cb = s => fn(s.val() || {});
    r.on('value', cb, () => fn(null));
    return () => r.off('value', cb);
  }

  window.Online = {
    configured, ready, now, me: () => uid,
    createRoom, getRoom, watchRoom, updateRoom, patchRoom, roomMove, roomProg, roomDraft, roomHurry, roomHere,
    listRoom, watchLobby,
  };
})();
