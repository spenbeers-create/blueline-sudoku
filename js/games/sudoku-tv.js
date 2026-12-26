/* A Sudoku race on the big screen: everyone's grid filling in with their own color (which
   squares are done, never the numbers), and their pieces racing along the line below. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, esc = BL.esc, SR = () => window.BLSudokuRoom;
  const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const nth = n => ['1st', '2nd', '3rd'][n - 1] || `${n}th`;
  const BLOCK = { 9: [3, 3], 12: [3, 4], 16: [4, 4] };               // rows and columns in each box
  const BEAT = 850;                                                  // the phones count 3, 2, 1 at this speed
  const CROSS = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>';

  (window.BLTVGames || (window.BLTVGames = {})).sudoku = {
    mount(el, ctx) {
      el.innerHTML = '<div class="sdt"><div class="sdt-boards"></div><div class="sdt-line"></div><div class="wd-count" hidden></div></div>';
      const q = s => el.querySelector(s), root = q('.sdt'), box = q('.sdt-boards'), count = q('.wd-count'), line = q('.sdt-line');
      let snap = null, cards = [], was = [], beat = '', waiting = false, ending = 0, size = 9;
      const pct = (p, s) => (p.status === 'done' ? 100 : Math.round((100 * (p.filled || 0)) / Math.max(1, s.total)));
      const finished = ps => ps.map((p, i) => i).filter(i => ps[i].status === 'done').sort((a, b) => ps[a].time - ps[b].time);

      const tick = setInterval(() => {
        if (!snap) return;
        const left = (snap.startAt || 0) - ctx.now(), n = left > 0 && left <= 3 * BEAT ? String(Math.ceil(left / BEAT)) : '';
        if (n) {
          waiting = true;
          if (beat !== n) { beat = n; count.textContent = n; count.hidden = false; count.classList.remove('in'); void count.offsetWidth; count.classList.add('in'); UI.sfx('count'); }
        } else if (waiting) { waiting = false; beat = ''; count.hidden = true; UI.sfx('go'); }
        ctx.title(snap.over ? 'That’s it!' : left > 0 ? 'Get ready' : clock(-left));
      }, 200);

      function build(s, n) {
        size = s.puzzle.size;
        const [bh, bw] = BLOCK[size], down = size / bh, across = size / bw;
        const grid = Array.from({ length: down * across }, (_, b) => {
          const r0 = Math.floor(b / across) * bh, c0 = (b % across) * bw;
          return `<span>${Array.from({ length: size }, (__, k) => `<i data-k="${(r0 + Math.floor(k / bw)) * size + c0 + (k % bw)}"></i>`).join('')}</span>`;
        }).join('');
        box.innerHTML = Array.from({ length: n }, () => `<div class="sdt-b"><p></p><div class="sdt-g">${grid}</div></div>`).join('');
        root.style.setProperty('--bw', bw);
        root.style.setProperty('--across', across);
        cards = Array.from(box.children).map(card => { const cells = []; card.querySelectorAll('[data-k]').forEach(c => { cells[+c.dataset.k] = c; }); return { card, cells, head: card.firstElementChild }; });
        was = cards.map(() => null);
        layout();
      }
      // Grids as big as they'll go, in as many rows as that takes.
      function layout() {
        const n = cards.length, w = box.clientWidth, h = box.clientHeight;
        if (!n || !w) return;
        let best = 0, cols = n;
        for (let c = 1; c <= n; c++) {
          const r = Math.ceil(n / c), t = Math.min((w / c) * 0.92, (h / r) * 0.8);
          if (t > best) { best = t; cols = c; }
        }
        box.style.gridTemplateColumns = `repeat(${cols}, auto)`;
        root.style.setProperty('--grid', `${best.toFixed(1)}px`);
      }

      function paint() {
        const s = snap.state, r = ctx.room(), ps = SR().progress(r), order = finished(ps);
        if (cards.length !== ps.length || size !== s.puzzle.size) build(s, ps.length);
        ps.forEach((p, i) => {
          const { card, cells, head } = cards[i], done = order.indexOf(i), marks = p.cells || s.puzzle.givens.map(v => (v ? '2' : '0')).join('');
          const say = p.status === 'done' ? `${nth(done + 1)}, ${clock(p.time)}` : p.status === 'out' ? 'Out' : p.status === 'left' ? 'Left' : `${pct(p, s)}%`;
          const html = `${UI.piece(ctx.pieces[i], ctx.names[i])}<b>${esc(ctx.names[i])}</b><span class="sdt-x" aria-label="${p.mistakes || 0} of 3 mistakes">${[0, 1, 2].map(k => `<i class="${k < (p.mistakes || 0) ? 'on' : ''}">${CROSS}</i>`).join('')}</span><em>${say}</em>`;
          if (head.was !== html) { head.innerHTML = html; head.was = html; }
          card.className = `sdt-b ${p.status}${snap.over && r.winner === i ? ' won' : ''}`;
          card.style.setProperty('--c', UI.color(ctx.pieces[i]));
          const old = was[i];
          if (!old || old.marks !== marks) cells.forEach((c, k) => { const cls = marks[k] === '2' ? 'g' : marks[k] === '1' ? 'f' : ''; if (c.className !== cls) c.className = cls; });
          if (old && (p.mistakes || 0) > old.wrong) { UI.sfx('bad'); card.classList.add('oops'); }
          if (old && p.status === 'done' && old.status !== 'done') UI.sfx('nice');
          was[i] = { marks, wrong: p.mistakes || 0, status: p.status };
        });
        UI.track(line, ps.map((p, i) => ({ piece: ctx.pieces[i], name: ctx.names[i], pct: pct(p, s), status: p.status })));
        if (!ending) ending = SR().settle(ctx.code, r, () => (snap ? ctx.room() : null));
      }
      const unfit = UI.fit(root, layout);

      return {
        holdMs: 2200,
        render(sn) { snap = sn; paint(); },
        outcome() {
          const s = snap.state, ps = SR().progress(ctx.room()), order = finished(ps);
          const rest = ps.map((p, i) => i).filter(i => !order.includes(i)).sort((a, b) => ps[b].filled - ps[a].filled);
          return {
            title: 'Nobody finished', text: SR().describe(s.puzzle),
            list: order.concat(rest).map(i => ({ piece: ctx.pieces[i], name: ctx.names[i], note: ps[i].status === 'done' ? clock(ps[i].time) : ps[i].status === 'out' ? 'Three mistakes' : ps[i].status === 'left' ? 'Left' : `${pct(ps[i], s)}% done` })),
          };
        },
        destroy() { snap = null; clearInterval(tick); clearTimeout(ending); unfit(); },
      };
    },
  };
})();
