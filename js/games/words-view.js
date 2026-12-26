/* Word Duel's table: your guesses as chunky tiles, a keyboard that remembers what you've
   learned, and everyone else's guesses along the top in colors only, so you can see how
   close they are but not what they typed. In a room it starts with a 3-2-1.
   snap: { state, viewer, mine, all, over, startAt }, all: everyone's progress by seat. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, W = window.BLGames.words;
  const esc = BL.esc;
  const KEYS = ['qwertyuiop', 'asdfghjkl', '+zxcvbnm-'];
  const CLS = { g: 'hit', y: 'near', '.': 'miss' };
  const FLIP = 105;                        // between one tile turning over and the next
  const contrast = () => !!(BL.store.get('wordsPrefs', {}) || {}).contrast;
  const DEL = '<svg viewBox="0 0 28 24" aria-hidden="true"><path d="M9 4h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H9l-7-8ZM13 9l6 6M19 9l-6 6"/></svg>';
  const ENTER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  // Somebody's guesses as rows of little colored squares.
  const mini = (marks, rows, len) => `<span class="wd-mini" style="--len:${len}">${Array.from({ length: rows }, (_, r) => Array.from({ length: len }, (_, c) => `<i class="${marks[r] ? CLS[marks[r][c]] : ''}"></i>`).join('')).join('')}</span>`;
  const plural = n => `${n} guess${n === 1 ? '' : 'es'}`;

  window.BLViews.words = {
    mini, contrast,
    preview: () => `<div class="wd-pre${contrast() ? ' hc' : ''}">${[['W', 'hit'], ['O', 'near'], ['R', 'miss'], ['D', 'hit'], ['S', '']].map(([c, k]) => `<span class="wd-t ${k || 'typed'}">${c}</span>`).join('')}</div>`,
    mount(el, ctx) {
      const alone = ctx.solo;
      el.innerHTML = `
        <div class="wd">
          <div class="wd-top"></div>
          <div class="wd-area"><div class="wd-grid" role="group" aria-label="Your guesses"></div><p class="wd-note" role="status" hidden></p><div class="wd-count" hidden></div></div>
          <div class="wd-kb">${KEYS.map(r => `<div>${r.split('').map(k => (k === '+' ? `<button type="button" class="wide" data-k="enter" aria-label="Enter">${ENTER}</button>` : k === '-' ? `<button type="button" class="wide" data-k="back" aria-label="Delete">${DEL}</button>` : `<button type="button" data-k="${k}">${k}</button>`)).join('')}</div>`).join('')}</div>
        </div>`;
      const q = s => el.querySelector(s), root = q('.wd'), area = q('.wd-area'), grid = q('.wd-grid'), note = q('.wd-note'), count = q('.wd-count'), kb = q('.wd-kb');
      let snap = null, typed = '', busy = false, shownRows = -1, turning = 0, noteT = 0, dead = false, waiting = false, beat = '';
      const sfx = n => { if (!ctx.quiet() || ['key', 'back'].includes(n)) UI.sfx(n); };
      const len = () => snap.state.len || snap.state.word.length;
      const locked = () => !!snap.startAt && ctx.now() < snap.startAt;
      const canType = () => !!snap && !snap.mine.done && !snap.over && !busy && !locked() && Date.now() >= turning;

      function tell(text, bad) {
        clearTimeout(noteT);
        note.textContent = text;
        note.hidden = !text;
        if (!text) return;
        note.classList.remove('in'); void note.offsetWidth; note.classList.add('in');
        if (bad) {
          const row = grid.children[snap.mine.guesses.length];
          if (row) { row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake'); }
          sfx('bad');
          BL.buzz(30);
        }
        noteT = setTimeout(() => { if (!dead) note.hidden = true; }, 2100);
      }
      async function press(k) {
        if (!canType()) return;
        const L = len();
        if (k === 'back') { if (typed) sfx('back'); typed = typed.slice(0, -1); } else if (k === 'enter') {
          if (typed.length < L) { tell(typed ? 'Not enough letters' : `Type a ${L}-letter word`, true); return; }
          busy = true;
          const move = { guess: typed };
          if (snap.startAt) move.time = Math.max(0, ctx.now() - snap.startAt);
          const guess = typed;
          typed = '';
          const err = await ctx.send(move);
          busy = false;
          if (dead) return;
          if (err) { typed = guess; paint(); tell(err, true); return; }
        } else if (/^[a-z]$/.test(k) && typed.length < L) { typed += k; sfx('key'); if (!note.hidden) note.hidden = true; }
        paint();
      }
      kb.addEventListener('pointerdown', e => {
        const b = e.target.closest('[data-k]');
        if (!b || e.button) return;
        e.preventDefault();                    // no double taps, and quick typing never misses a key
        b.classList.add('down');
        setTimeout(() => b.classList.remove('down'), 110);
        press(b.dataset.k);
      });
      kb.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b && !e.detail) press(b.dataset.k); });
      const onKey = e => {
        if (e.ctrlKey || e.metaKey || e.altKey || BL.sheetOpen() || (e.target.closest && e.target.closest('input, textarea'))) return;
        if (e.key === 'Enter' && e.target.closest && e.target.closest('button') && !el.contains(e.target)) return;
        if (e.key === 'Enter') { e.preventDefault(); press('enter'); } else if (e.key === 'Backspace') { e.preventDefault(); press('back'); } else if (/^[a-zA-Z]$/.test(e.key)) press(e.key.toLowerCase());
      };
      document.addEventListener('keydown', onKey);

      function layout() {
        if (!snap) return;
        const w = area.clientWidth - 24, h = area.clientHeight - 14, L = len(), rows = snap.state.max || 6, gap = Math.max(4, Math.min(8, w * 0.016));
        const t = Math.max(20, Math.min((w - gap * (L - 1)) / L, (h - gap * (rows - 1)) / rows, 86));
        root.style.setProperty('--tile', `${t.toFixed(1)}px`);
        root.style.setProperty('--gap', `${gap.toFixed(1)}px`);
      }
      function paint() {
        if (!snap || dead) return;
        const s = snap.state, m = snap.mine, L = len(), rows = s.max || 6, now = m.done ? -1 : m.guesses.length;
        root.classList.toggle('hc', contrast());
        // Tiles are updated in place, so each one turns over just once.
        const dims = `${rows}x${L}`;
        if (grid.dataset.dims !== dims) { grid.dataset.dims = dims; grid.innerHTML = Array.from({ length: rows }, () => `<div class="wd-line">${'<span class="wd-t"></span>'.repeat(L)}</div>`).join(''); layout(); }
        const news = shownRows >= 0 && m.guesses.length === shownRows + 1 && !UI.calm();
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < L; c++) {
            const t = grid.children[r].children[c], g = m.guesses[r];
            const text = g ? g[c] : r === now && typed[c] ? typed[c] : '', cls = `wd-t${g ? ` ${CLS[m.marks[r][c]]}${news && r === shownRows ? ' turn' : ''}` : text ? ' typed' : r === now && c === typed.length && !locked() ? ' next' : ''}`;
            if (t.textContent !== text) t.textContent = text;
            if (t.className !== cls && !(t.className === `${cls} turn`)) { t.style.setProperty('--d', `${c * FLIP}ms`); t.className = cls; }
          }
        }
        if (news) {
          const row = shownRows, mark = m.marks[row];
          turning = Date.now() + L * FLIP + 160;
          for (let c = 0; c < L; c++) setTimeout(() => { if (!dead) sfx(mark[c] === 'g' ? 'place' : 'key'); }, c * FLIP + 90);
          setTimeout(() => { if (dead) return; keys(); if (m.solved && grid.children[row]) grid.children[row].classList.add('won'); else if (!m.done) paint(); }, L * FLIP + 200);
        } else keys();
        shownRows = m.guesses.length;
        kb.classList.toggle('off', m.done || snap.over || locked());

        // Everyone else, or what kind of word this is.
        let top = '';
        if (snap.all && snap.all.length > 1) {
          top = `<div class="wd-others">${snap.all.map((p, i) => (i === snap.viewer ? '' : `<div class="wd-other${p && p.solved ? ' got' : p && p.done ? ' out' : ''}">${UI.piece(ctx.pieces[i], ctx.names[i])}${mini((p && p.marks) || [], rows, L)}<b>${esc(p && p.solved ? `Got it in ${p.guesses.length}` : ctx.names[i] || '')}</b></div>`)).join('')}</div>`;
        } else {
          const bits = [s.hint ? `<b>Hint: ${esc(s.hint)}</b>` : '', s.hard ? '<span>Hard mode</span>' : ''].filter(Boolean);
          top = bits.length ? `<p class="wd-info">${bits.join('')}</p>` : '';
        }
        const box = q('.wd-top');
        if (box.dataset.html !== top) { box.innerHTML = top; box.dataset.html = top; layout(); }
      }
      // What your guesses have told you about each letter.
      function keys() {
        const best = {};
        snap.mine.guesses.forEach((g, r) => g.split('').forEach((ch, c) => { best[ch] = Math.max(best[ch] || 0, { g: 3, y: 2, '.': 1 }[snap.mine.marks[r][c]]); }));
        kb.querySelectorAll('[data-k]').forEach(b => { const v = best[b.dataset.k], cls = `${b.dataset.k.length > 1 ? 'wide ' : ''}${['', 'miss', 'near', 'hit'][v || 0]}`; if (!b.classList.contains('down') && b.className !== cls) b.className = cls; });
      }
      // 3, 2, 1, and everyone starts together.
      const tick = setInterval(() => {
        if (!snap || !snap.startAt) return;
        const left = snap.startAt - ctx.now(), n = left > 0 ? String(Math.min(3, Math.ceil(left / 1000))) : '';
        if (n && !snap.over) {
          waiting = true;
          if (beat !== n) { beat = n; count.textContent = n; count.hidden = false; count.classList.remove('in'); void count.offsetWidth; count.classList.add('in'); sfx('count'); }
        } else if (waiting) { waiting = false; beat = ''; count.hidden = true; sfx('go'); BL.buzz(20); paint(); }
      }, 100);
      const unfit = [UI.fit(root), UI.fit(area, layout)];

      return {
        render(sn) { const first = !snap; snap = sn; if (first) shownRows = sn.mine.guesses.length; paint(); },
        refresh: () => paint(),
        // Let the last guess finish turning over before saying how it went.
        holdResult: () => {
          const left = turning + 350 - Date.now();
          if (left > 0) setTimeout(() => { if (!dead) ctx.redraw(); }, left + 20);
          return left > 0;
        },
        destroy() { dead = true; clearInterval(tick); clearTimeout(noteT); unfit.forEach(f => f()); document.removeEventListener('keydown', onKey); },
      };
    },
  };
})();
