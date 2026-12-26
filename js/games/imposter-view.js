/* Imposter's table: a police line-up. Your word is in a file at the bottom edge: hold it
   and the page slides up, let go and it drops back in. Everyone else stands against the
   wall, and you tap who you think it is. When the votes are in the lights go out, and a
   spotlight finds whoever got the most. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, G = window.BLGames.imposter, esc = BL.esc;
  const PRINT = '<svg viewBox="0 0 40 46" aria-hidden="true"><path d="M20 22v7c0 5-1.4 9.5-4 14"/><path d="M14 28v-6a6 6 0 0 1 12 0v7c0 5.5-1 10-3 14"/><path d="M8.6 36c.3-2.5.4-5 .4-8v-6a11 11 0 0 1 22 0v7c0 4.5-.4 8-1.4 12"/><path d="M4 29c.7-2 1-4 1-7a15 15 0 0 1 4.8-11M14.5 8a15 15 0 0 1 20.5 14v7"/></svg>';
  const SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 11.5l6-6 6 6"/></svg>';
  const FULL = 40000;                                             // the time bar starts moving with this long left
  const put = (el, html) => { if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; } };
  const size = t => (t.length > 15 ? 'xs' : t.length > 9 ? 's' : '');

  window.BLViews.imposter = {
    mount(el, ctx) {
      const tv = ctx.mode === 'tv', one = !!ctx.local, tag = tv ? 'div' : 'button';
      el.innerHTML = `
        <div class="im">
          <div class="im-say" aria-live="polite"><h2></h2><p></p></div>
          <div class="im-time tbar" hidden><i></i></div>
          <div class="im-mid"><div class="im-line"></div><div class="im-picks"></div><div class="im-end"></div></div>
          <div class="im-foot"></div>
          ${tv ? '' : `<div class="im-file">
            <div class="im-back"><span></span></div>
            <div class="im-page"></div>
            <button type="button" class="im-pocket">${PRINT}<span></span></button>
          </div>`}
          <div class="im-dark" aria-hidden="true"><i></i></div>
        </div>`;
      const root = el.firstElementChild, q = s => root.querySelector(s);
      const h2 = q('.im-say h2'), sub = q('.im-say p'), time = q('.im-time'), mid = q('.im-mid'), line = q('.im-line'), picks = q('.im-picks'), end = q('.im-end'), foot = q('.im-foot');
      const file = q('.im-file'), page = q('.im-page'), pocket = q('.im-pocket'), dark = q('.im-dark'), spot = dark.firstElementChild;
      let snap = null, was = '', pick = null, looked = null, told = false, held = false, heldAt = 0, closedAt = 0, ticked = 0;
      let acting = false, until = 0, run = 0, timers = [], after = null;

      const sfx = n => { if (tv || !ctx.quiet()) UI.sfx(n); };
      const nm = i => ctx.names[i] || snap.state.players[i].name;
      const me = () => (one ? G.turn(snap.state) : snap.viewer);
      const seen = s => tv || (one ? looked === s.at : looked != null || !!(s.players[me()] && s.players[me()].seen));
      const canVote = s => s.phase === 'vote' && (one || (!tv && seen(s) && G.canAct(s, me())));
      const say = (a, b) => { if (h2.textContent !== a) h2.textContent = a; if (sub.textContent !== b) sub.textContent = b; };

      // ------------------------------------------------------------- the words
      function waitFor(s, what) {
        const left = G.waiting(s);
        return left.length > 3 ? `Waiting for ${left.length} more ${what}` : `Waiting for ${G.list(left.map(nm))}`;
      }
      function speak(s) {
        const two = s.imps.length > 1, start = me() === s.first && !one && !tv ? 'You go first' : `${nm(s.first)} goes first`;
        const rule = !s.hint ? (two ? 'Two of you don’t get the word.' : 'One of you doesn’t get the word.') : two ? 'Two of you only get a hint.' : 'One of you only gets a hint.';
        if (s.phase === 'look') return [`${nm(s.at)}, hold to look`, seen(s) ? 'Got it? Keep it to yourself.' : 'Make sure nobody else can see.'];
        if (s.phase === 'guess') {
          if (one) return [`${nm(s.caught)}, what’s the word?`, 'Hand over the phone for one last guess.'];
          return me() === s.caught ? ['What’s the word?', 'You get one guess. Get it right and you win.'] : [`${nm(s.caught)} gets one guess`, 'If it’s right, the imposter wins after all.'];
        }
        if (one) return [start, 'Take turns saying one word about it. Then tap who you all think it is.'];
        if (tv && !G.active(s).every(i => s.players[i].seen)) return ['Look at your phone', `${rule} Keep yours to yourself.`];
        if (!seen(s)) return ['Hold to see your word', `${rule} Keep yours to yourself.`];
        if (s.phase === 'clue') {
          if (!tv && G.did(s, me())) return ['Clue sent', waitFor(s, 'clues')];
          return s.round ? ['One more clue', 'The first ones are in. Does anybody’s look odd?'] : [tv ? 'Type a clue on your phone' : 'Type a clue', 'One or two words about it. Don’t give it away.'];
        }
        if (!tv && G.did(s, me())) return [`You voted for ${nm(s.votes[me()])}`, waitFor(s, 'votes')];
        if (s.typed) return ['Who’s the imposter?', tv ? 'Vote on your phone.' : 'Tap whoever’s clues don’t add up.'];
        return [start, tv ? 'Take turns saying one word about it. Vote on your phone when you’re ready.' : 'Take turns saying one word about it. Tap who you think it is when you’re ready.'];
      }
      const heading = s => (acting ? 'The votes are in' : s.phase === 'over' ? '' : s.phase === 'guess' ? 'Last chance' : s.phase === 'look' ? 'Pass it around' : s.phase === 'clue' ? `Clue ${s.round + 1} of ${G.CLUES}` : s.typed ? 'Time to vote' : 'Who’s the imposter?');

      // ----------------------------------------------------------- the line-up
      const mug = i => UI.piece(ctx.pieces[i], ctx.names[i]);
      function lineUp(s) {
        if (line.children.length !== s.players.length) {
          line.innerHTML = s.players.map((_, i) => `<${tag} class="im-s" data-i="${i}"${tv ? '' : ' type="button"'}><span class="im-mug"></span><span class="im-t"><b></b><small></small></span><span class="im-v"></span><em></em></${tag}>`).join('');
          layout();
        }
        const mine = one || tv ? -1 : snap.viewer, can = canVote(s) && !acting, all = G.active(s).every(i => s.players[i].seen), voted = !one && !tv ? s.votes[mine] : null;
        [...line.children].forEach((cell, i) => {
          const gone = !!s.players[i].gone, on = !acting && (pick === i || voted === i);
          const inn = !acting && !one && !gone && (tv && !all ? s.players[i].seen : G.did(s, i));
          cell.className = `im-s${i === mine ? ' me' : ''}${gone ? ' gone' : ''}${on ? ' on' : ''}`;
          put(cell.children[0], mug(i) + (inn ? UI.MARK.in : ''));
          put(cell.children[1].children[0], esc(i === mine ? 'You' : nm(i)));
          // Clues stay hidden until everyone has sent theirs.
          const said = s.clues.map((c, r) => (r < s.round || s.phase !== 'clue' ? c[i] : i === mine ? c[i] : null)).filter(Boolean);
          put(cell.children[1].children[1], said.map(t => `<i${t.length > 14 ? ' class="xl"' : t.length > 10 ? ' class="l"' : ''}>${esc(t)}</i>`).join(''));
          cell.classList.toggle('said', said.length > 0);
          if (!tv) {
            cell.disabled = !can || i === mine || gone;
            cell.setAttribute('aria-pressed', String(on));
          }
        });
        line.classList.toggle('dim', !one && !tv && !seen(s));
      }

      // Lines everyone up in whatever number of rows makes them biggest.
      function layout() {
        const n = line.children.length, W = mid.clientWidth, H = mid.clientHeight;
        end.classList.toggle('slim', !tv && H < 150);
        if (!n || !W || !H || !snap) return;
        const typed = snap.state.typed, u = W / 100, gap = tv ? 2 * u : W < 340 ? 7 : 10, side = tv ? 4 * u : 16, plate = tv ? (typed ? 12 : 5) * u : 34;
        let best = null;
        for (let cols = 1; cols <= n; cols++) {
          if (typed && !tv && cols !== (n < 5 ? 1 : W > 560 && H < 150 ? 4 : 2)) continue;
          const rows = Math.ceil(n / cols), cw = Math.min(typed && !tv ? 420 : tv ? 25 * u : 190, (W - 2 * side - (cols - 1) * gap) / cols), ch = Math.min(typed && !tv ? 76 : cw * (tv ? 1.25 : 1.34), (H - 10 - (rows - 1) * gap) / rows);
          const fit = Math.min(cw * 0.74, (ch - plate) * 0.92) * (n % cols ? 0.94 : 1);
          if (!best || fit > best.fit) best = { fit, cols, cw: Math.floor(cw), ch: Math.floor(ch) };
        }
        const rows = typed && !tv;
        line.classList.toggle('duo', rows && best.cols > 1);
        line.classList.toggle('low', rows && best.ch < 68);
        line.classList.toggle('tiny', rows && best.ch < 50);
        const pad = Math.floor((W - best.cols * best.cw - (best.cols - 1) * gap) / 2);
        for (const [k, v] of [['--cw', best.cw], ['--ch', best.ch], ['--gap', gap], ['--pad', pad]]) line.style.setProperty(k, `${v}px`);
      }

      // ------------------------------------------------------ guessing the word
      function choices(s) {
        const mine = !tv && G.canAct(s, me()) && !acting;
        put(picks, s.picks.map(w => `<${tag} class="im-w ${size(w)}"${tv ? '' : ' type="button"'} data-w="${esc(w)}">${esc(w)}</${tag}>`).join(''));
        [...picks.children].forEach(b => {
          b.classList.toggle('on', pick === b.dataset.w);
          if (!tv) b.disabled = !mine;
        });
        picks.classList.toggle('mine', mine);
      }
      function ending(s) {
        end.classList.toggle('two', s.imps.length > 1);
        put(end, `<div class="im-who">${s.imps.map(i => `<div class="im-s"><span class="im-mug">${mug(i)}</span><span class="im-t"><b>${esc(nm(i))}</b></span><em class="hit">Imposter</em></div>`).join('')}</div>
          <div class="im-word"><small>The word</small><b class="${size(s.word)}">${esc(s.word)}</b>${s.hint ? `<small>The hint</small><i>${esc(s.hint)}</i>` : ''}</div>`);
      }

      // ------------------------------------------------------------ the buttons
      function buttons(s) {
        let html = '';
        if (s.phase === 'look') {
          const nx = s.at + 1 < s.players.length ? nm(s.at + 1) : '';
          html = `<button type="button" class="im-go" data-a="pass" ${seen(s) ? '' : 'hidden'}>${nx ? `Pass it to ${esc(nx)}` : 'Everyone’s seen theirs'}</button>`;
        } else if (s.phase === 'clue' && !tv && seen(s) && G.canAct(s, me())) {
          html = `<form class="im-form" data-r="${s.round}"><p class="im-err" role="alert" hidden></p><div class="im-box"><input type="text" maxlength="${G.CLUE_LEN}" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="send" placeholder="${s.round ? 'Your second clue' : 'Your clue'}" aria-label="Your clue"><button type="submit" class="im-send" aria-label="Send">${SEND}</button></div></form>`;
        } else if (canVote(s)) {
          html = `<button type="button" class="im-go" data-a="vote" ${pick == null ? 'disabled' : ''}>${pick == null ? 'Tap who you think it is' : `${one ? 'Accuse' : 'Vote for'} ${esc(nm(pick))}`}</button>`;
        } else if (s.phase === 'guess' && !tv && G.canAct(s, me())) {
          html = `<button type="button" class="im-go" data-a="guess" ${pick == null ? 'disabled' : ''}>${pick == null ? 'Tap a word' : `It’s ${esc(pick)}`}</button>`;
        }
        put(foot, html);
      }

      function paint() {
        if (!snap || acting) return;
        const s = snap.state, stage = s.phase === 'over' ? 'end' : s.phase === 'guess' ? 'picks' : s.phase === 'look' ? 'look' : 'line';
        root.className = `im ${stage}${s.typed ? ' typed' : ''}${one ? ' one' : ''}`;
        ctx.title(heading(s));
        if (stage === 'end') { ending(s); put(foot, ''); time.hidden = true; return; }
        say(...speak(s));
        if (stage === 'line') lineUp(s);
        if (stage === 'picks') choices(s);
        if (stage === 'look') put(end, `<div class="im-s"><span class="im-mug">${mug(s.at)}</span><span class="im-t"><b>${esc(nm(s.at))}</b></span></div>`);
        buttons(s);
        if (!tv) {
          put(file.firstElementChild.firstElementChild, esc(s.phase === 'look' ? nm(s.at) : 'Top secret'));
          put(pocket.lastElementChild, held ? 'Let go to hide it' : seen(s) ? 'Hold to look again' : 'Hold to look');
          file.classList.toggle('new', !seen(s));
        }
      }

      // -------------------------------------------------- holding the file open
      // Everybody's page looks the same from across the room, so it can't give anyone away.
      const canPeek = s => !acting && (s.phase === 'look' || (!one && (s.phase === 'clue' || s.phase === 'vote')));
      function open() {
        if (held || tv || !snap || !canPeek(snap.state)) return;
        const s = snap.state, p = me(), imp = G.isImp(s, p), big = imp ? s.hint || 'No hint' : s.word;
        held = true;
        heldAt = Date.now();
        page.innerHTML = `<small>${imp ? `You’re ${s.imps.length > 1 ? 'an' : 'the'} imposter. Your hint:` : 'You know the word. It’s:'}</small><b class="${size(big)}">${esc(big)}</b>`;
        file.classList.add('open');
        sfx('card');
        put(pocket.lastElementChild, 'Let go to hide it');
      }
      function shut() {
        if (!held) return;
        held = false;
        file.classList.remove('open');
        setTimeout(() => { if (!held) page.innerHTML = ''; }, 300);
        if (snap && Date.now() - heldAt > 250) {
          const s = snap.state;
          looked = one ? s.at : snap.viewer;
          if (!one && !told && !s.players[snap.viewer].seen) { told = true; ctx.send({ seen: true }); }
        }
        paint();
      }

      // ------------------------------------------------- lights out: the reveal
      function stop() { run++; timers.forEach(clearTimeout); timers = []; acting = false; after = null; root.classList.remove('dark'); }
      // steps: [wait, what to do]. Then `tail` ms later, `then` (or whatever came in meanwhile).
      function play(steps, tail, then) {
        stop();
        const mine = run;
        let t = 0;
        acting = true;
        for (const [wait, fn] of steps) { t += wait; timers.push(setTimeout(() => { if (run === mine) fn(); }, t)); }
        until = Date.now() + t + tail;
        timers.push(setTimeout(() => { if (run !== mine) return; const go = after || then; stop(); go(); }, t + tail));
      }
      const cellOf = i => line.children[i];
      function aim(i) {
        const a = cellOf(i).getBoundingClientRect(), b = root.getBoundingClientRect(), r = Math.hypot(a.width, a.height) / 2 + (tv ? 14 : 4);
        // A row of typed clues is long and low, so its light is too.
        const row = a.width > a.height * 1.8, rx = row ? a.width * 0.58 : r, ry = row ? a.height * 1.1 : r;
        spot.style.width = `${2 * rx}px`;
        spot.style.height = `${2 * ry}px`;
        spot.style.transform = `translate(${a.left - b.left + a.width / 2 - rx}px, ${a.top - b.top + a.height / 2 - ry}px)`;
      }
      function stamp(i, guilty) {
        const e = cellOf(i).querySelector('em');
        e.textContent = guilty ? 'Imposter' : 'Innocent';
        e.className = `hit${guilty ? '' : ' ok'}`;
        sfx('stamp');
        if (!tv) BL.buzz(guilty ? [30, 40, 90] : 30);
      }
      function reveal(s) {
        const steps = [], voters = Object.keys(s.votes).map(Number), calm = UI.calm(), guilty = s.caught != null && G.isImp(s, s.caught);
        pick = null;
        acting = true;
        root.className = `im line show${s.typed ? ' typed' : ''}${one ? ' one' : ''}`;
        lineUp(s);
        time.hidden = true;
        [...line.children].forEach(c => { c.querySelector('.im-v').innerHTML = ''; c.querySelector('em').className = ''; });
        say('Let’s see…', '');
        ctx.title(heading(s));
        voters.forEach((v, k) => steps.push([k ? 240 : 550, () => {
          cellOf(s.votes[v]).querySelector('.im-v').insertAdjacentHTML('beforeend', UI.piece(ctx.pieces[v], ctx.names[v]));
          sfx('place');
        }]));
        const lights = i => { aim(i); root.classList.add('dark'); sfx('sweep'); };
        // The spotlight wanders before it settles.
        const wander = to => {
          const others = s.players.map((_, i) => i).filter(i => i !== to), hops = calm ? [] : Array.from({ length: 4 }, (_, k) => others[(k * 2 + to) % others.length]);
          hops.forEach((h, k) => steps.push([k ? 360 : 650, k ? () => { aim(h); sfx('tick'); } : () => lights(h)]));
          steps.push([calm ? 600 : 420, () => (calm ? lights(to) : aim(to))]);
        };
        const unmask = () => s.imps.forEach((i, k) => {
          steps.push([k ? 900 : 1500, () => { aim(i); say(k ? `And ${nm(i)}!` : `It was ${nm(i)}!`, ''); }]);
          steps.push([520, () => stamp(i, true)]);
        });
        if (s.caught != null) {
          wander(s.caught);
          steps.push([900, () => { stamp(s.caught, guilty); say(guilty ? `${nm(s.caught)} is ${s.imps.length > 1 ? 'an' : 'the'} imposter!` : `${nm(s.caught)} is innocent`, ''); if (guilty) sfx('nice'); }]);
          if (!guilty) unmask();
        } else {
          steps.push([700, () => say(s.how === 'tie' ? 'It’s a tie. Nobody’s caught.' : 'Nobody voted', '')]);
          if (!calm) wander(s.imps[0]);
          unmask();
        }
        if (!guilty) steps.push([250, () => sfx('bust')]);
        play(steps, 1600, () => { paint(); ctx.redraw(); });
      }
      // The imposter's one guess, turned over for everyone.
      function answer(s) {
        const at = w => [...picks.children].find(b => b.dataset.w === w), hit = s.guess === s.word;
        pick = s.guess;
        acting = false;
        root.className = `im picks${one ? ' one' : ''}`;
        choices(s);
        put(foot, '');
        time.hidden = true;
        say(s.guess ? `${s.guess}?` : 'Out of time', '');
        play([[1100, () => {
          if (s.guess) at(s.guess).classList.add(hit ? 'ok' : 'bad');
          say(hit ? 'That’s it!' : s.guess ? 'Wrong!' : 'Out of time', '');
          sfx(hit ? 'nice' : 'bust');
        }], [hit ? 0 : 800, () => { const b = at(s.word); if (b) b.classList.add('ok'); }]], 1500, () => { paint(); ctx.redraw(); });
      }

      // ------------------------------------------------------- keeping the time
      function beat() {
        if (!snap || acting) return;
        const s = snap.state, on = !!s.by && s.phase !== 'over';
        if (time.hidden === on) time.hidden = !on;
        if (!on) return;
        const now = ctx.now(), left = s.by - now, sec = Math.ceil(left / 1000);
        time.firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, left / FULL))})`;
        time.classList.toggle('low', left < 10000);
        if (left > 0 && sec <= 5 && sec !== ticked && (tv || G.canAct(s, me()))) { ticked = sec; sfx('tick'); }
        // Anybody can call time. They take turns trying, so it's usually just one.
        if (left < -(tv ? 100 : 400 + snap.viewer * 350) && Date.now() - closedAt > 2500) { closedAt = Date.now(); ctx.send({ close: true, at: now }); }
      }
      const clock = setInterval(beat, 200);

      // ------------------------------------------------------------- the touch
      line.addEventListener('click', e => {
        const b = e.target.closest('.im-s');
        if (!b || !snap || acting || !canVote(snap.state)) return;
        const i = +b.dataset.i;
        pick = pick === i ? null : i;
        sfx('tap');
        paint();
      });
      picks.addEventListener('click', e => {
        const b = e.target.closest('.im-w');
        if (!b || !snap || acting || tv || !G.canAct(snap.state, me())) return;
        pick = pick === b.dataset.w ? null : b.dataset.w;
        sfx('tap');
        paint();
      });
      async function send(move) {
        const why = await ctx.send(move);
        if (why && why !== 'late') ctx.toast(why);
      }
      foot.addEventListener('click', e => {
        const b = e.target.closest('[data-a]');
        if (!b || !snap || acting) return;
        const p = pick;
        sfx('lock');
        if (b.dataset.a === 'pass') { looked = null; ctx.send({ seen: true }); return; }
        pick = null;
        if (b.dataset.a === 'vote') send({ vote: p, at: ctx.now() }); else send({ guess: p, at: ctx.now() });
      });
      foot.addEventListener('submit', e => {
        e.preventDefault();
        const inp = foot.querySelector('input'), err = foot.querySelector('.im-err'), s = snap.state, why = G.why(s, me(), inp.value);
        err.hidden = !why;
        err.textContent = why;
        if (why) { sfx('bad'); return; }
        sfx('lock');
        inp.blur();
        send({ clue: inp.value, round: s.round, at: ctx.now() });
      });
      foot.addEventListener('input', () => { const err = foot.querySelector('.im-err'); if (err) err.hidden = true; });
      const hush = e => e.preventDefault(), away = () => shut();
      if (!tv) {
        pocket.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); try { pocket.setPointerCapture(e.pointerId); } catch (x) { /* fine without it */ } open(); });
        for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) pocket.addEventListener(ev, away);
        pocket.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) open(); } });
        pocket.addEventListener('keyup', away);
        root.addEventListener('contextmenu', hush);
        window.addEventListener('blur', away);
        document.addEventListener('visibilitychange', away);
      }
      const unfit = UI.fit(mid, layout);

      return {
        shrinks: true,
        render(x) {
          const before = was;
          snap = x;
          const s = x.state;
          was = s.phase;
          if (before !== s.phase) {
            pick = null;
            if (held) shut();
            if (before === 'vote' && s.how !== 'left' && s.how !== 'few') { reveal(s); return; }
            // Somebody was very quick: let the reveal finish, then show their guess.
            if (before === 'guess' && s.phase === 'over' && s.how !== 'left') { if (acting) after = () => answer(snap.state); else answer(s); return; }
            if (s.phase === 'over') stop();
          }
          if (pick != null && s.phase === 'vote' && s.players[pick] && s.players[pick].gone) pick = null;
          paint();
          beat();
        },
        holdResult: () => acting,
        holdMs: () => (acting ? Math.max(0, until - Date.now()) : 0) + 1400,
        outcome() {
          end.classList.add('told');                     // the TV's result says it all again, right on top
          const v = G.verdict(snap.state, snap.state.players.map((_, i) => nm(i)));
          return { title: v.title, text: v.text, piece: v.piece == null ? null : ctx.pieces[v.piece], name: v.piece == null ? '' : nm(v.piece) };
        },
        refresh: paint,
        destroy() {
          snap = null;
          stop();
          unfit();
          clearInterval(clock);
          window.removeEventListener('blur', away);
          document.removeEventListener('visibilitychange', away);
        },
      };
    },
  };
})();
