/* Four in a Row's table: a chunky board standing up on it. Press a column to hold your disc
   over it, slide along if you change your mind, and let go to drop it. It falls behind the
   board and bounces. Nothing marks where someone could win next, so a trap stays a
   surprise. Each player's discs have their own color and shape. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, G = window.BLGames.four;
  // c: the board, d: its shaded side and the backs of the holes.
  const BOARDS = {
    blue: { name: 'Blue', c: '#2A50DB', d: '#14257A' }, red: { name: 'Red', c: '#D8402A', d: '#6B150C' }, forest: { name: 'Green', c: '#1F8E5C', d: '#0A4229' },
    plum: { name: 'Violet', c: '#7440DC', d: '#2E1370' }, night: { name: 'Navy', c: '#2A3A66', d: '#0C1430' },
  };
  const look = () => { const L = Object.assign({ board: 'blue' }, BL.store.get('fourLook', {})); if (!BOARDS[L.board]) L.board = 'blue'; return L; };
  const HOLE = 38, DISC = 45, OVER = -80;            // in cells 100 across. OVER: where a disc waits above the board
  const SHOW = 1500;                                 // ms to look at the winning line before the result
  const mid = n => n * 100 + 50;

  const disc = p => `<circle r="${DISC}" fill="${UI.color(p)}"/><circle r="${DISC - 4}" fill="none" stroke="#0C1A3E" stroke-opacity="0.2" stroke-width="8"/><path d="M-27-24A36 36 0 0 1 8-35" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="6" stroke-linecap="round"/><path d="${UI.shape(p)}" transform="translate(-23 -22) scale(1.15)" fill="#0C1A3E" fill-opacity="0.26"/>`;
  // The board in layers: behind goes the back of the holes and the discs, in front the board itself.
  function layers(rows, cols, b) {
    const w = cols * 100, h = rows * 100, holes = [], rims = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = mid(c), y = mid(r);
        holes.push(`M${x - HOLE} ${y}a${HOLE} ${HOLE} 0 1 0 ${2 * HOLE} 0a${HOLE} ${HOLE} 0 1 0 ${-2 * HOLE} 0Z`);
        rims.push(`M${x - HOLE - 1} ${y + 3}a${HOLE + 1} ${HOLE + 1} 0 0 1 ${2 * HOLE + 2} 0`);
      }
    }
    const plate = `M10-24H${w - 10}a34 34 0 0 1 34 34V${h - 10}a34 34 0 0 1-34 34H10a34 34 0 0 1-34-34V10a34 34 0 0 1 34-34Z`;
    const foot = x => `<path d="M${x - 34} ${h - 40}H${x + 34}L${x + 58} ${h + 58}a10 10 0 0 1-10 12H${x - 48}a10 10 0 0 1-10-12Z" fill="${b.d}"/>`;
    return {
      back: `<ellipse cx="${w / 2}" cy="${h + 66}" rx="${w / 2 + 40}" ry="16" fill="#0C1A3E" fill-opacity="0.18"/>${foot(24)}${foot(w - 24)}<path d="${plate}" fill="${b.d}"/>`,
      front: `<path d="${plate}${holes.join('')}" fill="${b.c}" fill-rule="evenodd"/><path d="${holes.join('')}" fill="none" stroke="${b.d}" stroke-width="5"/><path d="${rims.join('')}" fill="none" stroke="${b.d}" stroke-width="9"/><path d="M10-18H${w - 10}" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="8" stroke-linecap="round"/><path d="M-20 ${h - 14}a30 30 0 0 0 30 30H${w - 10}a30 30 0 0 0 30-30" fill="none" stroke="${b.d}" stroke-opacity="0.55" stroke-width="10"/>`,
    };
  }

  window.BLViews.four = {
    look, BOARDS,
    preview() {
      const l = layers(2, 5, BOARDS[look().board]), mine = +BL.settings.piece || 0, them = mine === 1 ? 0 : 1;
      const at = [[1, 0, mine], [1, 1, them], [1, 2, mine], [0, 2, them], [1, 4, them]];
      return `<svg class="fr-pre" viewBox="-60 -40 620 330" aria-hidden="true">${l.back}${at.map(([r, c, p]) => `<g transform="translate(${mid(c)} ${mid(r)})">${disc(p)}</g>`).join('')}${l.front}</svg>`;
    },
    mount(el, ctx) {
      const tv = ctx.mode === 'tv';
      el.innerHTML = `<div class="fr"><div class="fr-board"><svg aria-hidden="true"><g class="fr-back"></g><g class="fr-discs"></g><g class="fr-land"></g><g class="fr-front"></g><g class="fr-win"></g><g class="fr-aim"></g></svg><div class="fr-cols" role="group" aria-label="Columns"></div></div><p class="sr" role="status"></p></div>`;
      const q = s => el.querySelector(s), root = q('.fr'), board = q('.fr-board'), svg = q('svg'), cols = q('.fr-cols'), aimBox = q('.fr-aim'), landBox = q('.fr-land');
      let snap = null, built = '', els = [], seen = -1, aim = -1, held = false, waiting = -1, holdTill = 0, lineAt = 0, dead = false;
      const sfx = n => { if (tv || !ctx.quiet()) UI.sfx(n); };
      const free = c => snap.state.board[c] === '.';
      const canDrop = () => !tv && !!snap && snap.canAct && snap.state.winner == null && waiting < 0;

      function build(s) {
        const { rows, cols: n } = G.dims(s), l = layers(rows, n, BOARDS[look().board]), w = n * 100 + 100, h = rows * 100 + 212;
        svg.setAttribute('viewBox', `-50 -134 ${w} ${h}`);
        board.style.setProperty('--ar', (w / h).toFixed(4));
        q('.fr-back').innerHTML = l.back;
        q('.fr-front').innerHTML = l.front;
        q('.fr-discs').innerHTML = q('.fr-win').innerHTML = '';
        els = [];
        aimBox.dataset.p = '';
        if (!tv && cols.childElementCount !== n) cols.innerHTML = Array.from({ length: n }, (_, c) => `<button type="button" data-c="${c}" style="left:${((50 + c * 100) / w * 100).toFixed(3)}%;width:${(10000 / w).toFixed(3)}%"></button>`).join('');
      }
      // Drops the disc in from above the board, with a bounce. Returns how long it takes to land.
      function fall(g, row) {
        const d = mid(row) - OVER, ms = 95 + 118 * Math.sqrt(d / 100);
        if (UI.calm() || document.hidden || !g.animate) return 0;
        const up1 = d * 0.085, up2 = d * 0.018, b1 = 200 * Math.sqrt(up1 / 100) + 40, b2 = 200 * Math.sqrt(up2 / 100) + 30, all = ms + b1 + b2;
        const down = 'cubic-bezier(.45,.05,.85,.55)', up = 'cubic-bezier(.15,.45,.55,.95)', y = v => `translateY(${v.toFixed(1)}px)`;
        g.animate([
          { transform: y(-d), easing: down }, { transform: y(0), offset: ms / all, easing: up }, { transform: y(-up1), offset: (ms + b1 / 2) / all, easing: down },
          { transform: y(0), offset: (ms + b1) / all, easing: up }, { transform: y(-up2), offset: (ms + b1 + b2 / 2) / all, easing: down }, { transform: y(0) },
        ], { duration: all });
        return ms;
      }

      function showAim() {
        const s = snap.state, { cols: n } = G.dims(s), c = waiting >= 0 ? waiting : aim, on = waiting >= 0 || (canDrop() && aim >= 0 && free(aim));
        const p = ctx.pieces[s.turn];
        if (aimBox.dataset.p !== String(p)) { aimBox.dataset.p = p; aimBox.innerHTML = `<g>${disc(p)}</g>`; landBox.innerHTML = disc(p); }
        aimBox.classList.toggle('on', on);
        landBox.classList.toggle('on', on && waiting < 0);
        if (on) {
          aimBox.style.transform = `translate(${mid(c)}px, ${OVER}px)`;
          landBox.setAttribute('transform', `translate(${mid(c)} ${mid(G.landing(s, c))})`);
        }
        for (let i = 0; i < n && !tv; i++) {
          const b = cols.children[i], full = !free(i);
          b.disabled = !canDrop();
          b.setAttribute('aria-label', `Column ${i + 1}${full ? ', full' : ''}`);
        }
      }
      function drop(c) {
        if (!canDrop() || c < 0) return;
        if (!free(c)) { ctx.toast('That column is full.'); return; }
        waiting = c;                                   // it stays up there until the move goes through
        BL.buzz(10);
        showAim();
        Promise.resolve(ctx.send({ col: c })).then(e => { if (e) ctx.toast(e); }).finally(() => { if (!dead && waiting === c) { waiting = -1; showAim(); } });
      }
      if (!tv) {
        const colAt = e => { const r = cols.getBoundingClientRect(), n = cols.childElementCount, x = ((e.clientX - r.left) / r.width) * (n * 100 + 100) - 50; return x < -40 || x > n * 100 + 40 ? -1 : Math.max(0, Math.min(n - 1, Math.floor(x / 100))); };
        const point = c => { if (c !== aim) { if (held && c >= 0 && aim >= 0) UI.sfx('key'); aim = c; showAim(); } };
        cols.addEventListener('pointerdown', e => {
          if (e.button || !canDrop()) return;
          held = true;
          try { cols.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ }
          point(colAt(e));
        });
        cols.addEventListener('pointermove', e => { if (snap && (held || e.pointerType === 'mouse')) point(colAt(e)); });
        cols.addEventListener('pointerup', e => { if (!held) return; held = false; const c = colAt(e); drop(c); if (e.pointerType !== 'mouse') aim = -1; showAim(); });
        cols.addEventListener('pointercancel', () => { held = false; aim = -1; if (snap) showAim(); });
        cols.addEventListener('pointerleave', () => { if (!held && snap) point(-1); });
        cols.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b && !e.detail) drop(+b.dataset.c); });      // the keyboard
        cols.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) point(+e.target.dataset.c); });
      }
      const onLook = () => { built = ''; if (snap) paint(); };
      document.addEventListener('bl:look', onLook);

      function win(s) {
        const n = G.dims(s).cols, xy = i => [mid(i % n), mid(Math.floor(i / n))], [x1, y1] = xy(s.line[0]), [x2, y2] = xy(s.line[s.line.length - 1]);
        s.line.forEach(i => els[i] && els[i].classList.add('win'));
        root.classList.add('won');
        q('.fr-win').innerHTML = `<path pathLength="100" d="M${x1} ${y1}L${x2} ${y2}" stroke="#0C1A3E" stroke-width="30"/><path pathLength="100" d="M${x1} ${y1}L${x2} ${y2}" stroke="#FFFFFF" stroke-width="16"/>`;
      }
      function paint() {
        const s = snap.state, { rows, cols: n } = G.dims(s), key = `${rows}x${n}:${ctx.pieces}:${look().board}`, first = seen < 0;
        if (built !== key) { build(s); built = key; }
        const news = !first && s.moves.length > seen;
        let land = 0;
        for (let i = 0; i < s.board.length; i++) {
          if (s.board[i] === '.' || els[i]) continue;
          const g = els[i] = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          g.setAttribute('transform', `translate(${mid(i % n)} ${mid(Math.floor(i / n))})`);
          g.innerHTML = `<g class="fr-d">${disc(ctx.pieces[+s.board[i]])}</g>`;
          q('.fr-discs').appendChild(g);
          if (news && i === s.last) {
            waiting = -1;
            if (aim >= 0 && !held && !canDrop()) aim = -1;
            land = fall(g.firstElementChild, Math.floor(i / n));
            setTimeout(() => { if (!dead) sfx('place'); }, land);
          }
        }
        if (news || first) {
          els.forEach((g, i) => { if (g) g.classList.toggle('last', i === s.last); });
          if (s.winner != null) {
            const wait = news && !UI.calm() ? land + 260 : 0;
            if (news) { holdTill = Date.now() + wait + SHOW; setTimeout(() => { if (!dead) ctx.redraw(); }, wait + SHOW + 30); }
            if (s.line && !lineAt) { lineAt = 1; setTimeout(() => { if (dead) return; win(s); ctx.title('Four in a row!'); if (news) sfx('sweep'); }, wait); }
          }
          if (s.last >= 0) q('.sr').textContent = `${ctx.names[+s.board[s.last]]}: column ${(s.last % n) + 1}`;
        }
        seen = s.moves.length;
        showAim();
      }

      return {
        shrinks: true, holdMs: SHOW + 900,
        holdResult: () => Date.now() < holdTill,
        render(sn) { snap = sn; if (!sn.canAct) held = false; paint(); },
        refresh() { if (snap) paint(); },
        destroy() { dead = true; document.removeEventListener('bl:look', onLook); },
      };
    },
  };
})();
