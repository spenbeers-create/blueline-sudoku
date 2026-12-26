/* More or Less' table: two big panels of color. The first shows a topic and how many
   people look it up. The second only shows its name until everyone has picked, then its
   number counts up. For the next question the panels slide along, so the topic you just
   guessed becomes the one to beat. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, G = window.BLGames.moreless;
  const esc = BL.esc;
  const COUNT_MS = 1150, LOOK_MS = 1900;
  const fmt = n => Math.round(n).toLocaleString();

  // Each kind of topic has its own color and drawing. c: the panel, i: what's on it.
  const P = 'var(--p)';
  const KINDS = {
    food: { c: '#F5772B', i: '#2B1030', art: '<path d="M7 16C16 7 32 7 41 16L24 45Z" fill="#FFD75E"/><path d="M4 15C15 2 33 2 44 15l-4.5 4.5C30 9.5 18 9.5 8.5 19.5Z" fill="#8A3F12"/><g fill="#D8392B"><circle cx="19" cy="20" r="3.6"/><circle cx="29.5" cy="22" r="3.6"/><circle cx="23.5" cy="32" r="3.2"/></g>' },
    animals: { c: '#23844A', i: '#FFFFFF', art: '<g fill="currentColor"><ellipse cx="8.5" cy="22" rx="5" ry="7" transform="rotate(-18 8.5 22)"/><ellipse cx="18" cy="12" rx="5.2" ry="7.8"/><ellipse cx="30" cy="12" rx="5.2" ry="7.8"/><ellipse cx="39.5" cy="22" rx="5" ry="7" transform="rotate(18 39.5 22)"/><path d="M24 23c8 0 14 8 14 14 0 5-4 6.5-7.5 5.5-4-1.2-9-1.2-13 0C14 43.5 10 42 10 37c0-6 6-14 14-14Z"/></g>' },
    places: { c: '#2470D8', i: '#FFFFFF', art: `<path d="M24 2.5A16.5 16.5 0 0 1 40.5 19C40.5 30 24 46 24 46S7.5 30 7.5 19A16.5 16.5 0 0 1 24 2.5Z" fill="currentColor"/><circle cx="24" cy="18.5" r="7" fill="${P}"/>` },
    screen: { c: '#7440DC', i: '#FFFFFF', art: `<path d="M5 20h38v19a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5Z" fill="currentColor"/><path d="M4 11.5L40 3.5l2.2 8.6L6 20Z" fill="currentColor"/><path d="M11 10l5 6.3M20 8l5 6.3M29 6l5 6.3" stroke="${P}" stroke-width="4"/><path d="M20 26l11 6-11 6Z" fill="${P}"/>` },
    games: { c: '#D92F7C', i: '#FFFFFF', art: `<path d="M14 12h20c8 0 13 9 13 19 0 7-7.5 8-11 2.5L33 29H15l-3 4.5C8.5 39 1 38 1 31c0-10 5-19 13-19Z" fill="currentColor"/><path d="M15 16.5v9M10.5 21h9" stroke="${P}" stroke-width="3.6" stroke-linecap="round"/><circle cx="31" cy="23.5" r="2.6" fill="${P}"/><circle cx="36" cy="18.5" r="2.6" fill="${P}"/>` },
    sports: { c: '#0B8080', i: '#FFFFFF', art: `<circle cx="24" cy="24" r="21" fill="currentColor"/><path d="M24 15l8.5 6.2-3.2 10H18.7l-3.2-10Z" fill="${P}"/><path d="M24 15V4M32.5 21.2l10.5-4M29.3 31.2l6.5 9M18.7 31.2l-6.5 9M15.5 21.2L5 17.2" stroke="${P}" stroke-width="3"/>` },
    music: { c: '#F6B92C', i: '#2B1030', art: '<path d="M17 8.5L42 3v28h-5V13.5L22 17v20h-5Z" fill="currentColor"/><ellipse cx="14.5" cy="37.5" rx="8" ry="6.5" fill="currentColor"/><ellipse cx="34.5" cy="32" rx="8" ry="6.5" fill="currentColor"/>' },
    history: { c: '#96441C', i: '#FFFFFF', art: '<path d="M24 3L45 15v4H3v-4Z" fill="currentColor"/><path d="M7 22h6v14H7ZM21 22h6v14h-6ZM35 22h6v14h-6ZM4 38h40v6H4Z" fill="currentColor"/>' },
    space: { c: '#27327E', i: '#FFFFFF', art: `<circle cx="24" cy="24" r="13.5" fill="#FFCC3E"/><path d="M13 30.5C5 36 1.5 40 3 42c3 3.5 17-3.5 28-13S48 9.5 45 6c-1.7-2-7 .5-14 5" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>` },
    brands: { c: '#CF3327', i: '#FFFFFF', art: `<rect x="11" y="2.5" width="26" height="43" rx="6" fill="currentColor"/><rect x="15" y="8.5" width="18" height="27" rx="2" fill="${P}"/><circle cx="24" cy="40.5" r="2.2" fill="${P}"/>` },
    fun: { c: '#FF94C6', i: '#2B1030', art: '<path d="M24 3c9 0 15 6.5 15 15S30 34 24 34 9 26.5 9 18 15 3 24 3Z" fill="currentColor"/><path d="M20 38l4-5 4 5Z" fill="currentColor"/><path d="M24 38c0 4-4 4-4 8" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M16 17c0-4 2.5-7 6-7.5" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/>' },
  };
  const kind = c => KINDS[c] || KINDS.fun;
  const ARROW = { more: '<path d="M12 21V4M4.5 11.5L12 4l7.5 7.5"/>', less: '<path d="M12 3v17M4.5 12.5L12 20l7.5-7.5"/>' };
  const arrow = k => `<svg class="ml-arrow" viewBox="0 0 24 24" aria-hidden="true">${ARROW[k]}</svg>`;
  const HEART = '<svg viewBox="0 0 20 18" aria-hidden="true"><path d="M10 17.5C4 13 1 9.5 1 5.7A4.7 4.7 0 0 1 10 4a4.7 4.7 0 0 1 9 1.7c0 3.8-3 7.3-9 11.8Z"/></svg>';
  const hearts = (n, of) => (of > 3 ? `<span class="ml-lives">${HEART}${n}</span>` : `<span class="ml-lives">${Array.from({ length: of }, (_, i) => (i < n ? HEART : HEART.replace('<svg', '<svg class="gone"'))).join('')}</span>`);

  window.BLViews.moreless = {
    mount(el, ctx) {
      const tv = ctx.mode === 'tv';
      el.innerHTML = `
        <div class="ml${tv ? ' tv' : ''}">
          <div class="ml-top"><div class="ml-people"></div><div class="tbar" hidden><i></i></div></div>
          <div class="ml-field"><div class="ml-strip"></div><div class="ml-seam" role="status"></div></div>
        </div>`;
      const q = s => el.querySelector(s), root = q('.ml'), strip = q('.ml-strip'), seam = q('.ml-seam'), box = q('.ml-people');
      let snap = null, key = '', open = false, shownAt = 0, counted = '', raf = 0, holdTill = 0, dead = false;
      const me = () => snap.viewer;
      const hush = () => !tv && ctx.quiet();
      const sfx = n => { if (!hush()) UI.sfx(n); };
      const roundKey = s => `${s.seed}:${s.round}`;

      function panel(item, second) {
        const k = kind(item.c), size = item.t.length <= 9 ? 1 : item.t.length <= 15 ? 0.86 : item.t.length <= 23 ? 0.72 : 0.6;
        return UI.el(`<section class="ml-p" style="--p:${k.c};--pi:${k.i};--k:${size}">
          <svg class="ml-ic" viewBox="0 0 48 48" aria-hidden="true">${k.art}</svg>
          <div class="ml-w"><h2>${esc(item.t)}</h2><p class="ml-n"${second ? ' hidden' : ''}><b>${fmt(item.v)}</b><small>look-ups a month</small></p>
          ${second ? (tv ? '<p class="ml-q">Does it get more, or less?</p>' : `<div class="ml-btns">${['more', 'less'].map(a => `<button type="button" data-a="${a}">${arrow(a)}<b>${a === 'more' ? 'More' : 'Less'}</b></button>`).join('')}</div>`) : ''}</div>
        </section>`);
      }
      // The next question: everything moves along by one panel.
      function deal(s) {
        const { a, b } = G.current(s), old = Array.from(strip.children);
        const slide = old.length === 2 && old[1].dataset.t === a.t && !UI.calm() && !document.hidden && strip.animate;
        const next = panel(b, true);
        next.dataset.t = b.t;
        if (slide) {
          const across = root.classList.contains('wide') ? 'X' : 'Y';
          strip.appendChild(next);
          tidy(old[1], a);
          const move = strip.animate([{ transform: 'none' }, { transform: `translate${across}(-50%)` }], { duration: 480, easing: 'cubic-bezier(.5,0,.15,1)' });
          const end = () => { if (old[0].isConnected) old[0].remove(); };
          move.onfinish = end; move.oncancel = end;
          setTimeout(end, 700);
          sfx('sweep');
        } else {
          strip.innerHTML = '';
          const first = panel(a, false);
          first.dataset.t = a.t;
          strip.append(first, next);
        }
      }
      // A panel that was the question is now the one to beat.
      function tidy(p, item) {
        const n = p.querySelector('.ml-n'), gone = p.querySelector('.ml-btns, .ml-q');
        if (gone) gone.remove();
        n.hidden = false;
        n.querySelector('b').textContent = fmt(item.v);
        p.classList.remove('up', 'down');
      }
      const second = () => strip.lastElementChild;

      // Everyone has answered: the number runs up to where it really is.
      function reveal(fresh) {
        const s = snap.state, k = roundKey(s), { a, b } = G.current(s), p = second(), n = p.querySelector('.ml-n'), num = n.querySelector('b');
        counted = k;
        n.hidden = false;
        const gone = p.querySelector('.ml-btns, .ml-q');
        if (gone) gone.remove();
        const end = () => {
          if (dead || counted !== k || shownAt) return;
          shownAt = Date.now();
          num.textContent = fmt(b.v);
          p.classList.add(s.results.truth === 'less' ? 'down' : 'up');
          const mine = s.results.picks[me()];
          if (fresh) { sfx(tv ? 'nice' : mine ? (mine.ok ? 'good' : 'bad') : 'nice'); if (mine && !mine.ok) BL.buzz([50, 40, 50]); }
          paint();
        };
        shownAt = 0;
        if (!fresh || UI.calm() || document.hidden) { end(); return; }
        sfx('grow');
        const t0 = performance.now(), from = Math.min(a.v, b.v) * 0.2;
        const go = now => {
          if (dead || counted !== k || shownAt) return;
          const t = Math.min(1, (now - t0) / COUNT_MS), e = 1 - Math.pow(1 - t, 3);
          num.textContent = fmt(from + (b.v - from) * e);
          if (t < 1) raf = requestAnimationFrame(go); else end();
        };
        num.textContent = fmt(from);
        raf = requestAnimationFrame(go);
        setTimeout(end, COUNT_MS + 300);
      }

      function paint() {
        const s = snap.state, k = roundKey(s), many = s.players.length > 1, first = key === '';
        if (key !== k) { key = k; shownAt = 0; counted = ''; cancelAnimationFrame(raf); deal(s); }
        const done = s.results && (s.phase === 'reveal' || s.winner != null);
        if (done && counted !== k) {
          if (s.winner != null && !first) { holdTill = Date.now() + COUNT_MS + LOOK_MS; setTimeout(() => { if (!dead) ctx.redraw(); }, COUNT_MS + LOOK_MS + 60); }
          reveal(!first);
          if (shownAt) return;
        }
        const seen = done && shownAt, mine = s.players[me()], pick = s.answers[String(me())] || null, can = snap.canAct && open;
        // The buttons
        strip.querySelectorAll('[data-a]').forEach(b => {
          b.disabled = !can;
          b.classList.toggle('on', pick === b.dataset.a);
          b.classList.toggle('off', !!pick && pick !== b.dataset.a);
        });
        root.classList.toggle('open', can);
        root.classList.toggle('sat', !tv && !!mine && mine.out && !seen);
        // What it says where the panels meet
        const r = seen && !tv ? s.results.picks[me()] : null;
        const say = seen ? `${arrow(s.results.truth === 'less' ? 'less' : 'more')}<b>${r ? (r.ok ? 'Right!' : r.pick ? 'Wrong' : 'Too slow') : s.results.truth === 'less' ? 'Less!' : 'More!'}</b>`
          : done ? '<b>…</b>' : !open ? '<b>Get ready</b>' : tv ? '<b>More or less?</b>' : mine && mine.out ? '<b>You’re out. Watch this one.</b>' : pick ? `<b>${many ? 'Waiting for the others' : 'Let’s see'}</b>` : '<b>More or less?</b>';
        if (seam.dataset.html !== say) { seam.innerHTML = say; seam.dataset.html = say; }
        seam.className = `ml-seam${seen ? ' in' : ''}${r ? (r.ok ? ' ok' : ' bad') : ''}`;
        // Everyone, with the lives they have left. A life lost shows once the number has landed.
        const lives = i => { const p = s.players[i], x = done && !shownAt && s.results.picks[i]; return p.lives + (x && !x.ok ? 1 : 0); };
        if (many || tv) {
          UI.people(box, s.players.map((p, i) => {
            const x = seen && s.results.picks[i];
            return { piece: ctx.pieces[i], name: ctx.names[i] || p.name, me: many && i === me(), out: p.out && !(done && !shownAt), note: hearts(lives(i), s.lives), mark: x ? (x.ok ? 'ok' : 'bad') : !done && String(i) in s.answers ? 'in' : '' };
          }));
        } else {
          const html = `${hearts(lives(0), s.lives)}<span><b>${mine.right}</b> right</span><span><b>${mine.run}</b> in a row</span>`;
          box.className = 'ml-people solo';
          if (box.dataset.html !== html) { box.innerHTML = html; box.dataset.html = html; }
        }
      }

      function answer(a) {
        if (!snap || !snap.canAct || !open) return;
        const s = snap.state;
        UI.sfx('lock');
        BL.buzz(12);
        ctx.send({ answer: a, round: s.round, at: ctx.now() });
      }
      const onKey = e => { const a = { ArrowUp: 'more', ArrowDown: 'less' }[e.key]; if (a && !BL.sheetOpen()) { e.preventDefault(); answer(a); } };
      if (!tv) {
        strip.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) answer(b.dataset.a); });
        document.addEventListener('keydown', onKey);
      }
      const unfit = UI.fit(root);
      const stop = UI.roundClock(ctx, () => snap && snap.state, ({ open: o, left }) => {
        UI.timeBar(q('.tbar'), left, snap.state.time, hush() || (!tv && !snap.canAct));
        if (o !== open) { open = o; paint(); }
      });

      return {
        holdMs: COUNT_MS + LOOK_MS,
        holdResult: () => Date.now() < holdTill,
        render(sn) { snap = sn; paint(); },
        destroy() { dead = true; stop(); unfit(); cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); },
      };
    },
  };
})();
