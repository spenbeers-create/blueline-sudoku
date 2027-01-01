/* Stop the Press's table: the front page of The Daily Fib. The headline is as big as the
   page allows, with a gap that fills in while you type. Answers come back as slips cut
   out of the paper, then each one is set in the headline and stamped. The stamping runs
   off the shared clock, so every phone and the TV do it together. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, G = window.BLGames.press, esc = BL.esc;
  const SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 11.5l6-6 6 6"/></svg>';
  const FULL = 45000;                                             // the time bar starts moving with this long left
  const put = (el, html) => { if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; } };
  const plus = n => `+${G.num(n)}`;

  window.BLViews.press = {
    mount(el, ctx) {
      const tv = ctx.mode === 'tv', one = !!ctx.local, tag = tv ? 'div' : 'button';
      el.innerHTML = `
        <div class="pr">
          <div class="pr-page">
            <div class="pr-mast"><i></i><b>The Daily Fib</b><i></i></div>
            <div class="pr-strip"><span></span><b></b><span></span></div>
            <div class="pr-time tbar" hidden><i></i></div>
            <div class="pr-main">
              <div class="pr-photo"></div>
              <div class="pr-story"><h2 class="pr-head"></h2><em class="pr-stamp" hidden></em></div>
              <div class="pr-side"></div>
            </div>
            <div class="pr-say" aria-live="polite"></div>
            <div class="pr-foot"></div>
          </div>
          <div class="pr-pass" hidden></div>
        </div>`;
      const root = el.firstElementChild, q = s => root.querySelector(s);
      const page = q('.pr-page'), strip = q('.pr-strip').children, time = q('.pr-time'), photo = q('.pr-photo'), story = q('.pr-story'), head = q('.pr-head'), stamp = q('.pr-stamp'), side = q('.pr-side'), say = q('.pr-say'), foot = q('.pr-foot'), pass = q('.pr-pass');
      let snap = null, was = '', pick = null, typed = '', took = '', closedAt = 0, ticked = 0, beatAt = '', sending = false;

      const sfx = n => { if (tv || !ctx.quiet()) UI.sfx(n); };
      const nm = i => ctx.names[i] || snap.state.players[i].name;
      const me = () => (one ? G.turn(snap.state) : snap.viewer);
      const face = i => UI.piece(ctx.pieces[i], ctx.names[i]);
      const turnKey = s => `${s.round}:${s.phase}:${s.at}`;
      const covered = s => one && (s.phase === 'write' || s.phase === 'pick') && took !== turnKey(s);

      // ---------------------------------------------------------- the headline
      function headline(s, text, cls = '') {
        const [a, b] = G.fact(s).q.split('___');
        // Whatever comes straight after the gap ("-pound", ",") has to stay on its line.
        const stuck = /^[^\s]+/.exec(b), rest = stuck ? b.slice(stuck[0].length) : b;
        put(head, `${esc(a)}<span class="pr-gap ${cls}">${text ? esc(text) : '<i></i>'}</span>${stuck ? esc(stuck[0]) : ''}${esc(rest)}`);
      }
      // As big as fits.
      function size() {
        const H = story.clientHeight - 8, W = story.clientWidth;
        if (!H || !W) return;
        let lo = 15, hi = Math.min(tv ? root.clientWidth * 0.075 : 58, H * 0.5);
        for (let i = 0; i < 9; i++) {
          const mid = (lo + hi) / 2;
          head.style.fontSize = `${mid}px`;
          if (head.offsetHeight <= H && head.scrollWidth <= W + 1) lo = mid; else hi = mid;
        }
        head.style.fontSize = `${lo.toFixed(1)}px`;
      }
      function mark(text, cls) {
        stamp.hidden = !text;
        if (!text) return;
        stamp.textContent = text;
        stamp.className = `pr-stamp ${cls}`;
      }

      // ------------------------------------------------------------- the parts
      function edition(s) {
        const n = s.facts.length;
        put(strip[0], `${s.round + 1} of ${n}`);
        put(strip[1], G.last(s) ? 'Final edition: double!' : ['Morning edition', 'Late edition', 'Special edition', 'Evening edition'][s.round % 4]);
        put(strip[2], tv || one || snap.viewer == null ? 'Price: 1 lie' : `<b>${G.num(s.score[snap.viewer] - (s.phase === 'show' && !step(s).end ? s.gain[snap.viewer] : 0))}</b> readers`);
      }
      const crowd = s => `<div class="pr-crowd">${s.players.map((x, i) => (x.gone ? '' : `<span class="${G.did(s, i) ? 'in' : ''}">${face(i)}${G.did(s, i) ? UI.MARK.in : ''}${tv ? `<b>${esc(nm(i))}</b>` : ''}</span>`)).join('')}</div>`;
      function waitFor(s) {
        const left = G.waiting(s);
        return left.length > 3 ? `Waiting for ${left.length} more people` : `Waiting for ${G.list(left.map(nm))}`;
      }
      const slips = (s, can) => s.opts.map((o, i) => {
        const mine = !tv && o.by === me(), n = o.t.length;
        return `<${tag} class="pr-slip${n > 24 ? ' xs' : n > 15 ? ' s' : ''}${mine ? ' mine' : ''}" data-i="${i}" style="--r:${[-1.1, 0.8, -0.5, 1.2, 0.4, -0.9, 1, -0.6, 0.5][i % 9]}deg"${tv ? '' : ` type="button" ${mine || !can ? 'disabled' : ''}`}><span>${esc(o.t)}</span>${mine ? '<small>Yours</small>' : ''}</${tag}>`;
      }).join('');

      function board(s) {
        const list = G.ranking(s).map(x => x.seat), top = Math.max(1, ...s.score);
        return `<ol class="pr-board${list.length > 5 ? ' many' : ''}">${list.map(i => `<li class="${!tv && !one && i === snap.viewer ? 'me' : ''}">${face(i)}<b>${esc(!tv && !one && i === snap.viewer ? 'You' : nm(i))}</b><u><i style="--a:${((s.score[i] - s.gain[i]) / top).toFixed(3)};--b:${(s.score[i] / top).toFixed(3)}"></i></u><em>${s.gain[i] ? plus(s.gain[i]) : ''}</em><span>${G.num(s.score[i])}</span></li>`).join('')}</ol>`;
      }

      // ------------------------------------------------- stamping, by the clock
      function step(s) {
        const t = ctx.now() - s.shown - G.LEAD_MS, ord = G.order(s), i = Math.floor(t / G.BEAT_MS);
        if (t < 0) return { i: -1, ord };
        if (i >= ord.length) return { end: true, ord, i: ord.length };
        return { i, ord, o: ord[i], hit: t - i * G.BEAT_MS >= G.STAMP_MS };
      }
      function show(s, fresh) {
        const x = step(s), who = x.o == null ? [] : G.pickers(s, x.o), o = x.o == null ? null : s.opts[x.o];
        root.classList.toggle('done', !!x.end);
        if (x.end) {
          mark('', '');
          headline(s, G.fact(s).a, 'true');
          put(photo, window.PRESS_ART(G.fact(s).topic));
          put(side, `<p class="pr-note">${esc(G.fact(s).note)}</p>${board(s)}`);
          put(say, '');
          const again = !tv && G.canAct(s, me()), nx = G.last(s) ? 'See who won' : 'Next headline';
          put(foot, again ? `<button type="button" class="pr-go" data-a="ready">${nx}</button>` : tv ? '' : `<p class="pr-wait">${esc(waitFor(s))}</p>`);
          size();
          return;
        }
        put(foot, '');
        if (!o) { headline(s, ''); mark('', ''); put(side, ''); put(say, '<h3>Hot off the press…</h3>'); size(); return; }
        headline(s, o.t, x.hit ? (o.real ? 'true' : 'fake') : 'set');
        mark(x.hit ? (o.real ? 'True' : 'Fake') : '', o.real ? 'true' : 'fake');
        const by = o.by == null ? 'We made that one up' : `${!tv && !one && o.by === snap.viewer ? 'You' : nm(o.by)} made that up`, gain = G.FOOL * who.length * (G.last(s) ? 2 : 1);
        const title = !x.hit ? (who.length ? `${G.list(who.map(p => (!tv && !one && p === snap.viewer ? 'You' : nm(p))))} believed it` : 'Nobody went for this one') : o.real ? (who.length ? `${plus(G.TRUTH * (G.last(s) ? 2 : 1))} readers${who.length > 1 ? ' each' : ''}` : 'And nobody spotted it!') : by;
        put(say, `<h3 class="${x.hit ? 'pop' : ''}">${x.hit && !o.real && o.by != null ? face(o.by) : ''}<span>${esc(title)}</span>${x.hit && !o.real && o.by != null ? `<em>${plus(gain)}</em>` : ''}</h3>`);
        put(side, `<div class="pr-fans">${who.map((p, k) => `<span style="--d:${k * 0.12}s">${face(p)}<b>${esc(nm(p))}</b></span>`).join('')}</div>`);
        size();
        if (!fresh) return;
        const mine = !tv && !one && who.includes(snap.viewer);
        if (!x.hit) sfx('card');
        else {
          sfx('stamp');
          if (!tv) BL.buzz(mine ? [30, 40, 60] : 25);
          setTimeout(() => sfx(o.real ? (who.length ? 'nice' : 'bust') : mine ? 'bad' : 'good'), 260);
        }
      }

      // ------------------------------------------------------------- the page
      function paint(fresh) {
        if (!snap) return;
        const s = snap.state, cover = covered(s);
        const mine = !tv && !cover && G.canAct(s, me());
        root.className = `pr ${s.phase}${tv ? ' tv' : ''}${one ? ' one' : ''}${mine ? ' mine' : ''}${s.opts.length > 6 ? ' lots' : ''}${root.classList.contains('wide') ? ' wide' : ''}`;
        ctx.title({ write: 'Make something up', pick: 'Spot the truth', show: 'The truth comes out', over: '' }[s.phase]);
        pass.hidden = !cover;
        page.inert = cover;
        if (cover) {
          const p = me();
          put(pass, `<div class="pr-hand">${face(p)}<h2>Pass it to ${esc(nm(p))}</h2><p>${s.phase === 'write' ? 'You’re making something up. Don’t let anyone see it.' : 'Time to pick the one you believe.'}</p><button type="button" class="pr-go" data-a="took">I’m ${esc(nm(p))}</button></div>`);
        }
        edition(s);
        if (s.phase !== 'show') mark('', '');
        if (s.phase === 'over') {
          const w = G.winner(s), v = G.verdict(s, s.players.map((_, i) => nm(i)));
          put(photo, `<div class="pr-star">${w.map(face).join('')}</div>`);
          put(head, esc(w.length > 1 ? `${G.list(w.map(nm))} share the front page` : `${nm(w[0])} is the best liar in town`));
          put(side, `<p class="pr-note">${esc(v.text)}</p>`);
          put(say, ''); put(foot, '');
          time.hidden = true;
          size();
          return;
        }
        const art = window.PRESS_ART(G.fact(s).topic);
        put(photo, art);
        if (s.phase === 'show') { time.hidden = true; show(s, fresh); return; }
        if (s.phase === 'write') {
          const sent = !tv && !one && s.fakes[me()];
          headline(s, tv ? '' : sent || typed, sent ? 'set' : 'typing');
          put(side, '');
          put(say, tv ? `<h3>Make something up on your phone</h3>${crowd(s)}` : mine ? '' : `<h3>It’s at the printers</h3><p>${esc(waitFor(s))}</p>${crowd(s)}`);
          put(foot, mine ? `<form class="pr-form" data-k="${turnKey(s)}"><p class="pr-err" role="alert" hidden></p><div class="pr-box"><input type="text" maxlength="${G.LEN}" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="send" placeholder="Fill the gap with a lie" aria-label="Your made-up answer"><button type="submit" class="pr-send" aria-label="Send">${SEND}</button></div></form>` : '');
        } else {
          const mineIn = !tv && !one ? s.picks[me()] : null, sel = mineIn != null ? mineIn : pick;
          headline(s, sel != null && s.opts[sel] ? s.opts[sel].t : '', 'set');
          put(side, `<div class="pr-slips" style="--n:${s.opts.length}">${slips(s, mine)}</div>`);
          [...side.querySelectorAll('.pr-slip')].forEach(b => { b.classList.toggle('on', +b.dataset.i === sel); if (!tv) b.setAttribute('aria-pressed', String(+b.dataset.i === sel)); });
          put(say, tv ? crowd(s) : mine ? '' : `<p>${esc(waitFor(s))}</p>${crowd(s)}`);
          put(foot, mine ? `<button type="button" class="pr-go" data-a="pick" ${pick == null ? 'disabled' : ''}>${pick == null ? 'Tap the one you believe' : 'That’s the real one'}</button>` : '');
        }
        size();
      }

      // ------------------------------------------------------- keeping the time
      function beat() {
        if (!snap) return;
        const s = snap.state, now = ctx.now(), left = s.by - now, on = !!s.by && (s.phase === 'write' || s.phase === 'pick');
        if (s.phase === 'show') {
          const x = step(s), k = `${s.round}:${x.end ? 'end' : `${x.i}${x.hit ? '!' : ''}`}`;
          if (k !== beatAt) { const live = beatAt !== ''; beatAt = k; paint(live || x.i < 1); if (x.end && live) sfx('sweep'); }
        }
        if (time.hidden === on) time.hidden = !on;
        if (on) {
          time.firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, left / FULL))})`;
          time.classList.toggle('low', left < 10000);
          const sec = Math.ceil(left / 1000);
          if (left > 0 && sec <= 5 && sec !== ticked && (tv || G.canAct(s, me()))) { ticked = sec; sfx('tick'); }
        }
        // Out of time with something half typed: send it, it's better than nothing.
        if (on && !tv && s.phase === 'write' && left < 700 && left > -300 && !sending && G.canAct(s, me()) && typed && !G.why(s, me(), typed)) send({ fake: typed });
        // Anybody can call time. They take turns trying, so it's usually just one.
        if (s.by && s.phase !== 'over' && left < -(tv ? 100 : 400 + snap.viewer * 350) && Date.now() - closedAt > 2500) { closedAt = Date.now(); ctx.send({ close: true, at: now }); }
      }
      const clock = setInterval(beat, 120);

      // ------------------------------------------------------------- the touch
      function grumble(text) {
        const err = foot.querySelector('.pr-err');
        if (!err) { if (text) ctx.toast(text); return; }
        err.hidden = !text;
        err.textContent = text;
        size();
        if (text) sfx('bad');
      }
      async function send(move) {
        const s = snap.state, p = me();
        sending = true;
        const no = await ctx.send(Object.assign({ round: s.round, at: ctx.now() }, move));
        sending = false;
        if (!no || !snap) return;
        // Somebody may have sent the same thing a moment before.
        const t = snap.state, why = move.fake != null && t.phase === 'write' && t.round === s.round && G.canAct(t, p) ? G.why(t, p, move.fake) : '';
        if (why) grumble(why); else if (no !== 'late') ctx.toast(no);
      }
      root.addEventListener('click', e => {
        if (!snap || tv) return;
        const s = snap.state, slip = e.target.closest('.pr-slip'), b = e.target.closest('[data-a]');
        if (slip && s.phase === 'pick' && !slip.disabled) {
          pick = pick === +slip.dataset.i ? null : +slip.dataset.i;
          sfx('tap');
          paint();
        } else if (b && b.dataset.a === 'took') {
          took = turnKey(s); typed = ''; pick = null;
          sfx('flip');
          paint();
          const inp = foot.querySelector('input');
          if (inp) inp.focus();
        } else if (b && !sending) {
          sfx('lock');
          if (b.dataset.a === 'pick') send({ pick }); else send({ ready: true });
        }
      });
      foot.addEventListener('input', e => { typed = G.tidy(e.target.value); grumble(''); headline(snap.state, typed, 'typing'); size(); sfx('key'); });
      foot.addEventListener('submit', e => {
        e.preventDefault();
        if (sending) return;
        const inp = foot.querySelector('input'), why = G.why(snap.state, me(), inp.value);
        grumble(why);
        if (why) return;
        sfx('lock');
        inp.blur();
        send({ fake: inp.value });
      });
      const unfit = UI.fit(root, () => { if (snap) size(); });

      return {
        shrinks: true,
        render(x) {
          const s = x.state, k = `${s.round}:${s.phase}`;
          snap = x;
          if (k !== was) {
            // A new front page spins in.
            if (s.phase === 'write' && !UI.calm()) { page.classList.remove('spin'); void page.offsetWidth; page.classList.add('spin'); sfx('sweep'); }
            if (s.phase === 'pick' && was) sfx('card');
            typed = ''; pick = null; beatAt = '';
            was = k;
          }
          paint();
          beat();
        },
        outcome() {
          const v = G.verdict(snap.state, snap.state.players.map((_, i) => nm(i)));
          return { title: v.title, text: v.text, piece: ctx.pieces[v.piece], name: nm(v.piece) };
        },
        refresh: () => paint(),
        destroy() { snap = null; unfit(); clearInterval(clock); },
      };
    },
  };
})();
