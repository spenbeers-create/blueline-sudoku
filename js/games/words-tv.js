/* Word Duel on the big screen: a 3-2-1, then everyone's guesses filling in, colors only
   so nobody can copy a letter, with the clock running. The word shows at the end. */
(() => {
  'use strict';
  const UI = window.BLUI, W = window.BLGames.words, V = window.BLViews.words;
  const esc = window.BL.esc;
  const parse = v => { try { return typeof v === 'string' ? JSON.parse(v) : v; } catch (e) { return null; } };
  const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const guesses = n => `${n} guess${n === 1 ? '' : 'es'}`;

  (window.BLTVGames || (window.BLTVGames = {})).words = {
    mount(el, ctx) {
      el.innerHTML = '<div class="wdt"><div class="wdt-boards"></div><div class="wdt-word" hidden></div><div class="wd-count" hidden></div></div>';
      const q = s => el.querySelector(s), root = q('.wdt'), boards = q('.wdt-boards'), count = q('.wd-count'), word = q('.wdt-word');
      let snap = null, seen = {}, beat = '', waiting = false;
      const progs = () => { const r = ctx.room(); return r.seats.map((u, i) => parse((r.prog || {})[i]) || W.progress()); };
      const len = s => s.len || s.word.length;

      const tick = setInterval(() => {
        if (!snap) return;
        const left = (snap.startAt || 0) - ctx.now(), n = left > 0 ? String(Math.min(3, Math.ceil(left / 1000))) : '';
        if (n) {
          waiting = true;
          if (beat !== n) { beat = n; count.textContent = n; count.hidden = false; count.classList.remove('in'); void count.offsetWidth; count.classList.add('in'); UI.sfx('count'); }
        } else if (waiting) { waiting = false; beat = ''; count.hidden = true; UI.sfx('go'); }
        ctx.title(snap.over ? 'That’s it!' : n ? 'Get ready' : clock(-left));
      }, 200);

      // Boards as big as they'll go, in as many rows as that takes.
      function layout() {
        if (!snap) return;
        const n = boards.children.length, w = root.clientWidth, h = root.clientHeight, L = len(snap.state), rows = snap.state.max || 6;
        if (!n || !w) return;
        let best = 0, cols = n;
        for (let c = 1; c <= n; c++) {
          const r = Math.ceil(n / c), t = Math.min((w * 0.94 / c - w * 0.03) / (L * 1.12), (h * 0.95 / r - h * 0.13) / (rows * 1.12));
          if (t > best) { best = t; cols = c; }
        }
        boards.style.gridTemplateColumns = `repeat(${cols}, auto)`;
        root.style.setProperty('--cell', `${Math.min(best, h * 0.1).toFixed(1)}px`);
      }
      function paint() {
        const s = snap.state, ps = progs(), r = ctx.room(), rows = s.max || 6;
        root.classList.toggle('hc', V.contrast());
        const html = ps.map((p, i) => `<div class="wdt-b${p.solved ? ' got' : p.done ? ' out' : ''}${snap.over && r.winner === i ? ' won' : ''}"><p>${UI.piece(ctx.pieces[i], ctx.names[i])}<b>${esc(ctx.names[i])}</b><small>${p.solved ? `Got it in ${p.guesses.length}!` : p.done ? 'Out of guesses' : ''}</small></p>${V.mini(p.marks, rows, len(s))}</div>`).join('');
        if (boards.dataset.html !== html) { boards.innerHTML = html; boards.dataset.html = html; layout(); }
        ps.forEach((p, i) => { if (seen[i] != null && p.guesses.length > seen[i]) UI.sfx(p.solved ? 'nice' : 'tap'); seen[i] = p.guesses.length; });
        if (snap.over && word.hidden) {
          word.hidden = false;
          word.innerHTML = s.word.toUpperCase().split('').map((c, i) => `<span class="wd-t hit turn" style="--d:${i * 110}ms">${esc(c)}</span>`).join('');
        }
        // The TV can call the winner too, in case that phone went to sleep.
        if (r.status !== 'playing') return;
        const best = Math.min(...ps.map(p => (p.solved ? p.time : Infinity))), top = ps.map((p, i) => i).filter(i => ps[i].solved && ps[i].time === best);
        const open = r.seats.some((u, i) => !ps[i].done && (r.players || {})[u]);
        if (top.length || !open) window.BLRooms.finish(ctx.code, top.length === 1 ? top[0] : 'draw');
      }
      const unfit = UI.fit(root, layout);

      return {
        holdMs: 2600,
        render(sn) { snap = sn; paint(); },
        outcome() {
          const ps = progs(), s = snap.state;
          return {
            title: 'Nobody got it', text: `The word was ${s.word.toUpperCase()}.`,
            list: ps.map((p, i) => ({ piece: ctx.pieces[i], name: ctx.names[i], v: p.solved ? p.time : 1e12, note: p.solved ? `${guesses(p.guesses.length)}, ${clock(p.time)}` : p.done ? 'Missed it' : 'Not solved' })).sort((a, b) => a.v - b.v),
          };
        },
        destroy() { snap = null; clearInterval(tick); unfit(); },
      };
    },
  };
})();
