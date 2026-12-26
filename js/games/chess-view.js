/* Chess's table. Your pieces are at the bottom. Tap a piece to see where it can go, or drag
   it there. Under the board is every move so far: tap one to look back at it. When a game is
   lost, that side's king tips over. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, C = window.BLGames.chess;
  const esc = BL.esc;
  const two = (a, b) => `linear-gradient(135deg, ${a} 50%, ${b} 50%)`;
  // lt, dk: the squares. fr: the frame.
  const BOARDS = {
    blue: { name: 'Blue', lt: '#E6ECFB', dk: '#7391DC', fr: '#101A38' }, wood: { name: 'Wood', lt: '#F4DCB2', dk: '#BF8053', fr: '#5E301A' },
    green: { name: 'Green', lt: '#EFF0D3', dk: '#74A568', fr: '#274A2D' }, rose: { name: 'Rose', lt: '#FCE6E8', dk: '#D58A9C', fr: '#6E2C40' },
    sand: { name: 'Sand', lt: '#F8EED6', dk: '#D2AD76', fr: '#6B4B22' }, slate: { name: 'Night', lt: '#AEB9D6', dk: '#66749F', fr: '#0B1024' },
  };
  for (const b of Object.values(BOARDS)) b.c = two(b.lt, b.dk);
  // White then black: [body, its shaded side, outline, fine lines]. team: each player's own color.
  const SETS = {
    ivory: { name: 'Ivory', sides: [['#FFF8E8', '#E4D5B7', '#18213F', '#18213F'], ['#3B487A', '#28325A', '#090E22', '#B4C3F8']] },
    wood: { name: 'Wood', sides: [['#FBE2AF', '#E0BC7C', '#43240F', '#43240F'], ['#86492A', '#633318', '#271105', '#F2C79C']] },
    team: { name: 'Your colors' },
  };
  SETS.ivory.c = two('#FFF8E8', '#3B487A'); SETS.wood.c = two('#FBE2AF', '#86492A'); SETS.team.c = two(UI.color(0), UI.color(1));
  const look = () => {
    const L = Object.assign({ board: 'blue', pieces: 'ivory', dots: true, coords: true }, BL.store.get('chessLook', {}));
    if (!BOARDS[L.board]) L.board = 'blue';
    if (!SETS[L.pieces]) L.pieces = 'ivory';
    return L;
  };
  const colors = b => `--lt:${b.lt};--dk:${b.dk};--fr:${b.fr}`;
  const darker = hex => `#${[1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.78).toString(16).padStart(2, '0')).join('')}`;
  const sidesOf = (set, pieces) => SETS[set].sides || pieces.map(p => [UI.color(p), darker(UI.color(p)), '#0C1330', '#0C1330']);

  // ------------------------------------------------------------- the pieces
  // Drawn for Blueline in a 100×100 square, from the back: trunk, foot, then the rest.
  const FOOT = 'M21 85c0-6 5-10 11-10h36c6 0 11 4 11 10v3a5 5 0 0 1-5 5H26a5 5 0 0 1-5-5Z';
  const bar = (x, y, w, h) => `M${x + h / 2} ${y}h${w - h}a${h / 2} ${h / 2} 0 0 1 0 ${h}h-${w - h}a${h / 2} ${h / 2} 0 0 1 0-${h}Z`;
  const ball = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0Z`;
  const ART = {
    p: { parts: ['M33 78c8-8 11-16 11-27h12c0 11 3 19 11 27Z', FOOT, bar(33, 47, 34, 9), ball(50, 35, 14.5)], shine: 'M42 34a9 9 0 0 1 6-7.5' },
    r: { parts: ['M32 78l4-33h28l4 33Z', FOOT, 'M26 19h11v8h7v-8h12v8h7v-8h11v18c0 5-4 9-9 9H35c-5 0-9-4-9-9Z'], shine: 'M32 25v10' },
    n: { parts: ['M33 78c1-10 13-14 16-26-6 2-9 3-12 7-3 4-8 4-12 1-4-3-5-7-3-11l13-21c3-5 7-8 12-9l7-9c2-2 5-1 5 1l1 8c13 6 18 20 16 41l-1 18Z', FOOT], fine: 'M62 28c6 8 8 19 7 32', dots: [[43, 34, 3.6], [28.5, 50, 2.2]], shine: 'M33 38l6-9' },
    b: { parts: ['M33 78c8-7 10-13 10-22h14c0 9 2 15 10 22Z', FOOT, 'M50 16c12 8 18 17 18 25 0 7-4 11-10 11H42c-6 0-10-4-10-11 0-8 6-17 18-25Z', bar(32, 50, 36, 9), ball(50, 14, 6)], fine: 'M52 40l8-13', shine: 'M39 40c0-5 3-9 7-13' },
    q: { parts: ['M33 78c4-6 5-9 5-16h24c0 7 1 10 5 16Z', FOOT, 'M17 32l15 14 1-25 12 20 5-25 5 25 12-20 1 25 15-14-9 30H26Z', bar(26, 56, 48, 9), ball(17, 30, 5), ball(33, 19, 5), ball(50, 13, 5.5), ball(67, 19, 5), ball(83, 30, 5)], shine: 'M30 53l-4-9' },
    k: { parts: ['M33 78c4-6 5-9 5-16h24c0 7 1 10 5 16Z', FOOT, 'M46 5h8v7h8v8h-8v14h-8V20h-8v-8h8Z', 'M50 34c-14-8-30-3-29 11 0 7 4 13 8 16h42c4-3 8-9 8-16 1-14-15-19-29-11Z', bar(26, 56, 48, 9)], fine: 'M50 36v18', shine: 'M28 47c0-5 3-8 8-8.5' },
  };
  const defs = sides => `<svg class="cs-defs" width="0" height="0" aria-hidden="true"><defs>${sides.map((c, i) => `<linearGradient id="cs-g${i}"><stop offset="0.62" stop-color="${c[0]}"/><stop offset="0.62" stop-color="${c[1]}"/></linearGradient>`).join('')}</defs></svg>`;
  function pieceHtml(ch, sides) {
    const t = ch.toLowerCase(), i = ch === t ? 1 : 0, a = ART[t], [, , line, fine] = sides[i];
    return `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="91" rx="37" ry="6" fill="#080C20" fill-opacity="0.25"/><g fill="url(#cs-g${i})" stroke="${line}" stroke-width="4.5" stroke-linejoin="round">${a.parts.map(d => `<path d="${d}"/>`).join('')}</g>`
      + `<path d="M23 86h54v2a3 3 0 0 1-3 3H26a3 3 0 0 1-3-3Z" fill="${line}" fill-opacity="0.3"/>${a.fine ? `<path d="${a.fine}" fill="none" stroke="${fine}" stroke-width="4" stroke-linecap="round"/>` : ''}${(a.dots || []).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fine}"/>`).join('')}`
      + `<path d="${a.shine}" fill="none" stroke="#FFFFFF" stroke-opacity="${i ? 0.35 : 0.9}" stroke-width="4" stroke-linecap="round"/></svg>`;
  }
  // The same shapes in one plain color, small enough to sit in a line of text.
  const mini = t => `<svg class="cs-mi" viewBox="14 0 72 96" aria-hidden="true"><path d="${ART[t.toLowerCase()].parts.join('')}" fill="currentColor"/></svg>`;
  const san = m => esc(m).replace(/^[KQRBN]/, mini).replace(/=([QRBN])/, (x, t) => `=${mini(t)}`);

  const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9 }, KIND = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  const seatOf = ch => (ch === '.' ? -1 : ch === ch.toUpperCase() ? 0 : 1);
  const clockText = ms => { ms = Math.max(0, ms); if (ms < 10000) return (ms / 1000).toFixed(1); const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  // What each side is ahead by, after matching pieces cancel out.
  function ahead(board) {
    const n = [{}, {}];
    let sum = 0;
    for (const ch of board) { const s = seatOf(ch), t = ch.toLowerCase(); if (s < 0 || t === 'k') continue; n[s][t] = (n[s][t] || 0) + 1; sum += s ? -WORTH[t] : WORTH[t]; }
    return [0, 1].map(s => ({ up: 'qrbnp'.split('').map(t => t.repeat(Math.max(0, (n[s][t] || 0) - (n[1 - s][t] || 0)))).join(''), by: s ? -sum : sum }));
  }
  const ICON = {
    draw: '<path d="M4 9h16M4 15h16"/>', resign: '<path d="M6 21V4M6 5h11l-2.5 4L17 13H6"/>', turn: '<path d="M8 20V5M4.5 8.5L8 5l3.5 3.5M16 4v15M12.5 15.5L16 19l3.5-3.5"/>',
    back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>',
  };
  const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
  const SHOW = 1900;

  window.BLViews.chess = {
    look, BOARDS, SETS,
    preview() {
      const L = look(), mine = +BL.settings.piece || 0, sides = sidesOf(L.pieces, [mine, mine === 1 ? 0 : 1]), at = 'rnbqkppp..PPPPP'.split('');
      return `${defs(sides)}<div class="bd-pre" style="${colors(BOARDS[L.board])}">${at.map((ch, i) => `<span class="sq ${(Math.floor(i / 5) + (i % 5)) % 2 ? 'dk' : 'lt'}">${ch === '.' ? '' : pieceHtml(i > 9 ? 'RNBQK'[i - 10] : ch, sides)}</span>`).join('')}</div>`;
    },
    mount(el, ctx) {
      const tv = ctx.mode === 'tv';
      el.innerHTML = `<div class="cs"><div class="cs-defs-box"></div><div class="cs-cap" data-s="0"></div>
        <div class="cs-note" role="status"></div>
        <div class="cs-mid"><div class="cs-box"></div><div class="cs-co" aria-hidden="true"></div><div class="cs-pick" hidden><p>Swap your pawn for</p><div></div></div></div>
        <div class="cs-moves"><button type="button" data-g="back" aria-label="Back a move">${icon('back')}</button><div class="cs-list"></div><button type="button" data-g="next" aria-label="Forward a move">${icon('next')}</button></div>
        <div class="cs-tools"></div><div class="cs-cap r" data-s="1"></div></div>`;
      const q = s => el.querySelector(s), root = q('.cs'), note = q('.cs-note'), pickBox = q('.cs-pick'), list = q('.cs-list'), tools = q('.cs-tools');
      let snap = null, sel = -1, back = null, picking = null, flip = null, seen = -1, took = 0, holdTill = 0, flagAt = 0, beep = 0, hint = '', sides = SETS.ivory.sides, down = null, dead = false;
      const sfx = n => { if (tv || !ctx.quiet()) UI.sfx(n); };
      const later = (fn, ms) => setTimeout(() => { if (!dead) fn(); }, ms);
      const canMove = () => !tv && !!snap && snap.canAct && snap.state.winner == null && back == null && !picking && !board.ahead(snap.state);
      const turned = () => !tv && (flip != null ? flip : !ctx.local && !!snap && snap.viewer === 1);
      const board = window.BLBoard(q('.cs-box'), {
        label: 'Chess board',
        cells: s => s.board.split('').map(ch => (ch === '.' ? '' : pieceHtml(ch, sides))),
        step(s, prev) {
          const { from, to } = s.last, t = prev.board[from].toLowerCase(), side = Math.abs((from % 8) - (to % 8)), takes = [], also = [];
          if (prev.board[to] !== '.') takes.push({ i: to, k: 1 });
          else if (t === 'p' && side) takes.push({ i: Math.floor(from / 8) * 8 + (to % 8), k: 1 });              // en passant
          if (t === 'k' && side === 2) also.push(to > from ? [from + 3, from + 1] : [from - 4, from - 1]);       // castling
          return { path: [from, to], jump: t === 'n', takes, also };
        },
        name(s, i) { const ch = s.board[i], who = seatOf(ch); return `${C.squareName(i)}${who < 0 ? '' : `, ${who ? 'black' : 'white'} ${KIND[ch.toLowerCase()]}`}`; },
        grab: i => canMove() && seatOf(snap.state.board[i]) === snap.state.turn && C.movesFrom(snap.state, i).length > 0,
        tap,
      });

      // ----------------------------------------------------------- your moves
      function tap(i, how) {
        if (back != null) { goTo(Infinity); return false; }
        if (!canMove()) return false;
        const s = snap.state;
        if (sel >= 0 && i !== sel) {
          const ways = C.movesFrom(s, sel).filter(m => m.to === i);
          if (ways.length) { hint = ''; if (ways.length > 1) pick(ways); else go(ways[0]); return true; }
        }
        if (how === 'drop') return false;
        if (seatOf(s.board[i]) === s.turn) {
          hint = '';
          if (how === 'tap' && sel === i) sel = -1;
          else if (C.movesFrom(s, i).length) { sel = i; if (how === 'tap') sfx('tap'); } else { sel = -1; board.nudge(i); hint = s.check ? 'You’re in check. Save your king!' : 'That piece can’t move.'; }
        } else { sel = -1; hint = ''; }
        paint();
        return false;
      }
      // A pawn that reaches the far side turns into something better.
      function pick(ways) {
        picking = ways;
        pickBox.hidden = !ways;
        if (!ways) return;
        board.peek([ways[0].from, ways[0].to]);
        pickBox.lastElementChild.innerHTML = 'qrbn'.split('').map(t => `<button type="button" data-p="${t}" aria-label="${KIND[t]}">${pieceHtml(snap.state.turn ? t : t.toUpperCase(), sides)}</button>`).join('');
        paint();
      }
      function unpick() { if (picking) { pick(null); board.unpeek(); } }
      pickBox.addEventListener('click', e => {
        const b = e.target.closest('[data-p]'), ways = picking;
        if (!ways) return;
        if (b) { pick(null); go(ways.find(m => m.promo === b.dataset.p)); } else if (e.target === pickBox) { unpick(); paint(); }
      });
      function go(m) {
        const s = snap.state, move = { from: m.from, to: m.to, promo: m.promo, at: ctx.now() };
        sel = -1;
        BL.buzz(8);
        play(C.apply(s, move, s.turn), true);           // shown right away, then sent
        paint();
        Promise.resolve(ctx.send(move)).then(e => { if (e) ctx.toast(e); later(() => { if (back == null) play(snap.state, false, true); paint(); }, e ? 0 : 500); });
      }
      function play(s, early, settled) {
        const ms = settled ? board.settle(s) : board.show(s, early), took0 = took;
        took = s.captured.length;
        if (ms < 0 || seen < 0 || s.moves.length <= seen) return;
        later(() => sfx(took > took0 ? 'take' : 'place'), Math.max(0, ms - 20));
        if (s.check && s.winner == null) later(() => sfx('lock'), ms + 90);
        if (s.moves[s.moves.length - 1].promo) later(() => sfx('save'), ms + 60);
        if (s.winner != null) { holdTill = Date.now() + ms + SHOW; later(ctx.redraw, ms + SHOW + 30); }
        seen = s.moves.length;
      }

      // -------------------------------------------------------- looking back
      function goTo(n) {
        const all = snap.state.moves;
        if (!all.length) return;
        unpick();
        sel = -1;
        hint = '';
        n = Math.max(0, Math.min(all.length, n));
        back = n === all.length ? null : n;
        if (back == null) board.show(snap.state);
        else { let s = C.create(); for (let k = 0; k < n; k++) s = C.apply(s, all[k], s.turn); board.settle(s); }
        paint();
      }
      el.addEventListener('click', e => {
        const g = e.target.closest('[data-g]'), n = e.target.closest('[data-n]'), t = e.target.closest('[data-t]'), o = e.target.closest('[data-o]');
        if (!snap) return;
        const at = back == null ? snap.state.moves.length : back, them = ctx.names[1 - snap.viewer];
        if (g) { sfx('tap'); goTo(at + (g.dataset.g === 'back' ? -1 : 1)); }
        if (n) { sfx('tap'); goTo(+n.dataset.n); }
        if (o) ctx.send(o.dataset.o === 'yes' ? { accept: true } : { decline: true });
        if (!t) return;
        if (t.dataset.t === 'turn') { flip = !turned(); board.turn(flip); coords(); paint(); }
        if (t.dataset.t === 'draw') ctx.confirm('Offer a draw?', `${them} can take it or keep playing.`, 'Offer draw', () => ctx.send({ offer: true }));
        if (t.dataset.t === 'resign') ctx.confirm('Resign this game?', `${ctx.names[1 - (ctx.local ? snap.state.turn : snap.viewer)]} gets the win.`, 'Resign', () => ctx.send({ resign: true }));
      });

      // -------------------------------------------------------------- drawing
      function coords() {
        const f = turned();
        q('.cs-co').innerHTML = !look().coords ? '' : Array.from({ length: 8 }, (_, k) => `<i class="${k % 2 ? 'on-dk' : 'on-lt'}" style="top:${k * 12.5}%;left:0">${f ? k + 1 : 8 - k}</i><b class="${k % 2 ? 'on-lt' : 'on-dk'}" style="left:${k * 12.5}%;bottom:0">${'abcdefgh'[f ? 7 - k : k]}</b>`).join('');
      }
      const html = (box, s) => { if (box.was !== s) { box.innerHTML = s; box.was = s; } };
      function tags() {
        const s = snap.state, now = ctx.now(), up = ahead((board.state || s).board);
        ctx.tags([0, 1].map(p => {
          const left = C.clockLeft(s, p, now), u = up[p], name = p ? 'Black' : 'White', time = left == null ? null : clockText(left);
          const plain = (ctx.names[p] === name ? '' : name) + (tv && u.by > 0 ? `, ${u.by} ahead` : ''), taken = `${time ? '' : u.up.split('').map(mini).join('')}${u.by > 0 ? ` +${u.by}` : ''}`;
          // A phone hasn't the width for a clock beside the name, so it goes under it.
          return { tag: tv ? plain : `${time ? `<em>${time}</em>` : ''}<span>${u.up ? taken : time ? '' : plain}</span>`, score: tv ? time : null, low: left != null && left < 20000 && s.winner == null };
        }));
      }
      function paint() {
        const s = board.state, live = snap.state, L = look(), mine = canMove(), over = live.winner != null, total = live.moves.length, at = back == null ? total : back;
        const ways = sel >= 0 && mine && L.dots ? new Map(C.movesFrom(live, sel).map(m => [m.to, m])) : new Map(), last = s.last || {}, king = s.check ? s.board.indexOf(s.turn ? 'k' : 'K') : -1;
        board.marks(i => (i === sel ? 'sel' : i === king ? 'check' : i === last.from || i === last.to ? 'last' : '') + (ways.has(i) ? (s.board[i] !== '.' || ways.get(i).ep ? ' cap' : ' dot') : ''));
        root.classList.toggle('mine', mine);
        root.classList.toggle('done', over && !tv && Date.now() >= holdTill);
        // The king that lost lies down.
        const lost = over && back == null && live.winner !== 'draw' ? s.board.indexOf(live.winner === 0 ? 'k' : 'K') : -1, k = lost < 0 ? null : board.piece(lost);
        if (down !== k) { if (down) down.classList.remove('down'); down = k; if (k) later(() => { if (down === k) k.classList.add('down'); }, Math.max(0, holdTill - SHOW - Date.now()) + 120); }
        ctx.title(back != null ? 'Looking back' : over && Date.now() < holdTill ? (live.result === 'checkmate' ? 'Checkmate!' : '') : !over && s.check ? 'Check!' : '');

        const other = ctx.mode === 'online' ? ctx.names[1 - snap.viewer] : '';
        html(note, back != null ? `<span>Move ${at} of ${total}</span><button type="button" class="cs-pill" data-n="${total}">Back to the game</button>`
          : !over && live.offer != null && other ? (live.offer === snap.viewer ? `<span>Draw offered. ${esc(other)} decides.</span>` : `<span>${esc(other)} offers a draw</span><button type="button" class="cs-pill" data-o="yes">Take it</button><button type="button" class="cs-pill off" data-o="no">Play on</button>`)
            : `<span>${esc(hint)}</span>`);
        if (tv) { [0, 1].forEach(p => html(q(`.cs-cap[data-s="${p}"]`), live.captured.split('').filter(ch => seatOf(ch) === 1 - p).sort((a, b) => WORTH[b.toLowerCase()] - WORTH[a.toLowerCase()]).map(ch => pieceHtml(ch, sides)).join(''))); tags(); return; }
        html(list, total ? live.history.map((m, i) => `${i % 2 ? '' : `<b>${i / 2 + 1}.</b>`}<button type="button" data-n="${i + 1}"${i + 1 === at ? ' class="on"' : ''}>${san(m)}</button>`).join('') : '<span>White goes first</span>');
        const cur = list.querySelector('.on');
        if (cur && list.at !== at) list.scrollLeft = cur.offsetLeft - list.clientWidth / 2 + 24;
        list.at = at;
        q('[data-g=back]').disabled = at < 1;
        q('[data-g=next]').disabled = back == null;
        html(tools, `${ctx.mode === 'online' ? `<button type="button" data-t="draw" ${live.offer != null || total < 2 ? 'disabled' : ''}>${icon('draw')}Offer draw</button>` : ''}<button type="button" data-t="resign">${icon('resign')}Resign</button><button type="button" data-t="turn">${icon('turn')}Turn board</button>`);
        tags();
      }
      function dress() {
        const L = look();
        sides = sidesOf(L.pieces, ctx.pieces.length > 1 ? ctx.pieces : [7, 4]);
        root.setAttribute('style', colors(BOARDS[L.board]));
        html(q('.cs-defs-box'), defs(sides));
        coords();
      }
      const onLook = () => { if (!snap) return; dress(); board.redraw(); paint(); };
      document.addEventListener('bl:look', onLook);

      // The clocks tick here. Either phone calls time, and calls again if nobody heard.
      const tick = setInterval(() => {
        const s = snap && snap.state;
        if (!s || !s.clock || s.winner != null) return;
        tags();
        const now = ctx.now(), left = C.clockLeft(s, s.turn, now);
        if (tv || !s.clock.running) return;
        if (left <= 0 && Date.now() - flagAt > 1800) { flagAt = Date.now(); ctx.send({ flag: true, at: now }); }
        if (left > 0 && left < 10000 && snap.canAct && Date.now() - beep > 990) { beep = Date.now(); sfx('tick'); }
      }, 200);

      return {
        shrinks: true, holdMs: SHOW + 900,
        holdResult: () => Date.now() < holdTill,
        render(sn) {
          const first = !snap, was = snap && snap.state;
          snap = sn;
          if (first) { dress(); took = sn.state.captured.length; }
          if (was && was.moves.length !== sn.state.moves.length) { if (back != null) back = null; if (!board.ahead(sn.state)) { unpick(); sel = -1; hint = ''; } }
          if (sn.state.winner != null) { back = null; unpick(); }
          const swung = board.turn(turned());
          if (first || swung) coords();
          if (back == null) play(sn.state, false);
          if (first) seen = sn.state.moves.length;
          paint();
        },
        refresh: onLook,
        destroy() { dead = true; clearInterval(tick); document.removeEventListener('bl:look', onLook); },
      };
    },
  };
})();
