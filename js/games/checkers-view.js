/* Checkers' table. Your pieces are at the bottom, in your own color and shape. Tap a piece
   to see where it can go, or drag it there. When there's only one way to keep jumping it
   carries on by itself. Pieces that have to jump light up. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, K = window.BLGames.checkers;
  const two = (a, b) => `linear-gradient(135deg, ${a} 50%, ${b} 50%)`;
  // lt, dk: the squares. fr: the frame.
  const BOARDS = {
    green: { name: 'Green', lt: '#F1E9CC', dk: '#3E8257', fr: '#23452F' }, wood: { name: 'Wood', lt: '#F3D8A9', dk: '#AD6238', fr: '#7A3A1E' },
    blue: { name: 'Blue', lt: '#E4EBFB', dk: '#4467C6', fr: '#26397E' }, red: { name: 'Red', lt: '#F8E4D3', dk: '#BA3C34', fr: '#701C1A' }, slate: { name: 'Night', lt: '#96A2C2', dk: '#35426A', fr: '#141B35' },
  };
  for (const b of Object.values(BOARDS)) b.c = two(b.lt, b.dk);
  const look = () => { const L = Object.assign({ board: 'green', dots: true }, BL.store.get('checkersLook', {})); if (!BOARDS[L.board]) L.board = 'green'; return L; };
  const colors = b => `--lt:${b.lt};--dk:${b.dk};--fr:${b.fr}`;
  const SHOW = 1500;

  // A thick disc, with a second one and a crown on top for a king.
  const slab = (p, y) => `<circle cx="50" cy="${y + 8}" r="40" fill="${UI.color(p)}"/><circle cx="50" cy="${y + 8}" r="40" fill="#0C1A3E" fill-opacity="0.45"/><circle cx="50" cy="${y}" r="40" fill="${UI.color(p)}"/><circle cx="50" cy="${y}" r="33" fill="none" stroke="#0C1A3E" stroke-opacity="0.2" stroke-width="5"/>`;
  const pieceHtml = (p, king) => `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="62" rx="42" ry="36" fill="#0C1A3E" fill-opacity="0.22"/>${slab(p, 48)}${king
    ? `${slab(p, 36)}<path d="M27 50l-5-27 14.5 10L50 15l13.5 18L78 23l-5 27Z" fill="#FFD23F" stroke="#0C1A3E" stroke-width="4" stroke-linejoin="round"/>`
    : `<path d="${UI.shape(p)}" transform="translate(28 26) scale(1.1)" fill="#0C1A3E" fill-opacity="0.26"/><path d="M27 27A32 32 0 0 1 52 16" fill="none" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="5" stroke-linecap="round"/>`}</svg>`;

  window.BLViews.checkers = {
    look, BOARDS,
    preview() {
      const mine = +BL.settings.piece || 0, them = mine === 1 ? 0 : 1, at = { 1: [them, 0], 3: [them, 0], 8: [mine, 1], 12: [mine, 0] };
      return `<div class="bd-pre" style="${colors(BOARDS[look().board])}">${Array.from({ length: 15 }, (_, i) => { const x = at[i]; return `<span class="sq ${(Math.floor(i / 5) + (i % 5)) % 2 ? 'dk' : 'lt'}">${x ? pieceHtml(x[0], x[1]) : ''}</span>`; }).join('')}</div>`;
    },
    mount(el, ctx) {
      const tv = ctx.mode === 'tv';
      el.innerHTML = '<div class="ck"><div class="ck-box"></div><p class="ck-note" role="status"></p></div>';
      const root = el.firstElementChild, note = el.querySelector('.ck-note');
      let snap = null, sel = null, seen = -1, holdTill = 0, dead = false;
      const sfx = n => { if (tv || !ctx.quiet()) UI.sfx(n); };
      const later = (fn, ms) => setTimeout(() => { if (!dead) fn(); }, ms);
      const canMove = () => !tv && !!snap && snap.canAct && snap.state.winner == null && !board.ahead(snap.state);
      const matching = path => K.legalMoves(snap.state).filter(m => path.every((x, i) => m.path[i] === x));
      const board = window.BLBoard(el.querySelector('.ck-box'), {
        label: 'Checkers board',
        cells: s => s.board.split('').map(ch => (ch === '.' ? '' : pieceHtml(ctx.pieces[K.owner(ch)], K.isKing(ch)))),
        step(s) {
          const { path, caps } = s.last, col = i => i % 8, row = i => Math.floor(i / 8), inside = (x, a, b) => x > Math.min(a, b) && x < Math.max(a, b);
          return { path, jump: caps.length > 0, takes: caps.map(i => ({ i, k: Math.max(1, path.findIndex((p, k) => k && inside(row(i), row(path[k - 1]), row(p)) && Math.abs(row(i) - row(p)) === Math.abs(col(i) - col(p)) && Math.abs(row(i) - row(path[k - 1])) === Math.abs(col(i) - col(path[k - 1])))) })) };
        },
        name(s, i) { const ch = s.board[i], who = K.owner(ch); return `Row ${Math.floor(i / 8) + 1}, column ${(i % 8) + 1}${who < 0 ? '' : `, ${ctx.names[who]}${K.isKing(ch) ? ', king' : ''}`}`; },
        grab: i => canMove() && (sel && sel.length > 1 ? sel[sel.length - 1] === i : K.owner(snap.state.board[i]) === snap.state.turn && K.movesFrom(snap.state, i).length > 0),
        tap,
      });

      function tap(i, how) {
        if (!canMove()) return false;
        const s = snap.state;
        if (sel && i !== sel[sel.length - 1]) {
          const all = matching(sel), next = all.filter(m => m.path[sel.length] === i), ways = next.length ? next : all.filter(m => m.path[m.path.length - 1] === i);
          if (ways.length === 1 || (ways.length && !next.length)) { go(ways[0].path); return true; }
          if (ways.length) { sel = sel.concat(i); board.peek(sel); sfx('place'); say('Tap where it jumps next'); paint(); return true; }
        }
        if (sel && sel.length > 1) {                  // halfway through a jump: only a tap elsewhere calls it off
          if (how === 'tap' && i !== sel[sel.length - 1]) { sel = null; board.unpeek(); say(''); paint(); }
          return false;
        }
        if (how === 'drop') return false;
        if (K.owner(s.board[i]) === s.turn) {
          if (how === 'tap' && sel) { const same = sel[0] === i; sel = null; if (same) { paint(); return false; } }
          if (K.movesFrom(s, i).length) { sel = [i]; say(''); if (how === 'tap') sfx('tap'); } else { board.nudge(i); say(K.mustCapture(s) ? 'You have to jump. Pick a piece that can.' : 'That piece can’t move.'); }
        } else sel = null;
        paint();
        return false;
      }
      function go(path) {
        const s = snap.state;
        sel = null;
        say('');
        BL.buzz(8);
        play(K.apply(s, { path }, s.turn), true);       // shown right away, then sent
        paint();
        Promise.resolve(ctx.send({ path })).then(e => { if (e) ctx.toast(e); later(() => { play(snap.state, false, true); paint(); }, e ? 0 : 500); });
      }
      function play(s, ahead, settled) {
        const ms = settled ? board.settle(s) : board.show(s, ahead);
        if (ms < 0 || seen < 0 || s.moves.length <= seen) return ms;
        const { caps, crowned, path } = s.last;
        if (caps.length && ms) path.slice(1).forEach((x, k) => later(() => sfx(k === path.length - 2 ? 'take' : 'place'), ((k + 1) * ms) / (path.length - 1) - 20)); else later(() => sfx(caps.length ? 'take' : 'place'), Math.max(0, ms - 20));
        if (crowned) later(() => sfx('save'), ms + 60);
        if (s.winner != null) { holdTill = Date.now() + ms + SHOW; later(ctx.redraw, ms + SHOW + 30); }
        seen = s.moves.length;
        return ms;
      }
      function say(text) { if (note.textContent !== text) note.textContent = text; }

      function paint() {
        const s = board.state, L = look(), mine = canMove(), must = mine && !sel && K.mustCapture(snap.state) ? new Set(K.legalMoves(snap.state).map(m => m.path[0])) : null;
        const to = new Set(), last = new Set(s.last ? s.last.path : []);
        if (sel && mine && L.dots) for (const m of matching(sel)) if (m.path.length > sel.length) to.add(m.path[sel.length]);
        board.marks(i => (sel && sel.includes(i) ? (i === sel[sel.length - 1] ? 'sel' : 'last') : last.has(i) ? 'last' : '') + (to.has(i) ? ' dot' : '') + (must && must.has(i) ? ' must' : ''));
        root.classList.toggle('mine', mine);
        root.classList.toggle('done', !tv && snap.state.winner != null && Date.now() >= holdTill);
        if (mine && !sel && !note.textContent && must) say('You have to jump this turn');
        if (!mine) say('');
        ctx.tags([0, 1].map(p => { const n = K.pieces(s, p); return { tag: `${n.men + n.kings} left${n.kings ? `, ${n.kings} king${n.kings === 1 ? '' : 's'}` : ''}` }; }));
      }
      const dress = () => root.setAttribute('style', colors(BOARDS[look().board]));
      const onLook = () => { dress(); if (snap) paint(); };
      document.addEventListener('bl:look', onLook);
      dress();

      return {
        shrinks: true, holdMs: SHOW + 900,
        holdResult: () => Date.now() < holdTill,
        render(sn) {
          const first = !snap, was = snap && snap.state;
          snap = sn;
          if (was && was.moves.length !== sn.state.moves.length && sel) { sel = null; board.unpeek(); }
          board.turn(!tv && !ctx.local && sn.viewer === 1);
          play(sn.state, false);
          if (first) seen = sn.state.moves.length;
          paint();
        },
        refresh() { if (snap) { board.redraw(); paint(); } },
        destroy() { dead = true; document.removeEventListener('bl:look', onLook); },
      };
    },
  };
})();
