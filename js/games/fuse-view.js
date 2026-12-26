/* Short Fuse's table. Everyone sits around a loop of fuse rope with the bomb in the
   middle. The spark runs along the rope to whoever's turn it is. In Last word the rope
   itself burns away while everyone types at once. The typing box stays awake all game,
   so a phone's keyboard doesn't drop between turns. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, F = window.BLGames.fuse;
  const esc = BL.esc;
  const HEART = '<svg viewBox="0 0 20 18" aria-hidden="true"><path d="M10 17S1 11.6 1 5.8C1 2.8 3.2 1 5.6 1 7.6 1 9.2 2.2 10 3.8 10.8 2.2 12.4 1 14.4 1 16.8 1 19 2.8 19 5.8 19 11.6 10 17 10 17Z"/></svg>';
  const BOMB = `<svg class="fz-shell" viewBox="0 0 200 216" aria-hidden="true">
    <path d="M100 32C98 8 120 0 138 10" fill="none" stroke="#F6DDA8" stroke-width="10" stroke-linecap="round"/><path d="M100 32C98 8 120 0 138 10" fill="none" stroke="#B98646" stroke-width="10" stroke-dasharray="4 8"/>
    <rect x="72" y="22" width="56" height="34" rx="10" fill="#46356F"/><circle cx="100" cy="125" r="90" fill="#1B1236"/><circle cx="93" cy="116" r="75" fill="#291D4B"/>
    <ellipse cx="50" cy="71" rx="20" ry="9" transform="rotate(-45 50 71)" fill="#FFFFFF" opacity="0.92"/><circle cx="31" cy="96" r="5" fill="#FFFFFF" opacity="0.92"/></svg>`;
  const star = (n, a, b) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? b : a * (1 - ((i * 7) % 5) * 0.045), t = (i / (n * 2)) * Math.PI * 2; return `${i ? 'L' : 'M'}${(r * Math.sin(t)).toFixed(1)} ${(-r * Math.cos(t)).toFixed(1)}`; }).join('') + 'Z';
  const SPARK = `<svg viewBox="-30 -30 60 60"><path class="a" d="${star(9, 29, 11)}" fill="#FFCC3E"/><path class="b" d="${star(7, 18, 8)}" fill="#FFF3C4"/></svg>`;
  const BURST = `<svg viewBox="-100 -100 200 200" aria-hidden="true"><path d="${star(15, 99, 66)}" fill="#FF7A2E"/><path d="${star(13, 84, 56)}" fill="#FFCC3E"/><path d="${star(11, 66, 48)}" fill="#FFF6D8"/></svg>`;
  const SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.500L12 5l6.5 6.5"/></svg>';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lit = (w, k) => { const i = w.indexOf(k); return i < 0 ? esc(w) : `${esc(w.slice(0, i))}<b>${esc(k)}</b>${esc(w.slice(i + k.length))}`; };
  const list = names => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] || '');

  window.BLViews.fuse = {
    mount(el, ctx) {
      const tv = ctx.mode === 'tv', solo = ctx.mode === 'practice';
      el.innerHTML = `
        <div class="fz${tv ? ' tv' : ''}">
          <div class="fz-scene">
            <svg class="fz-rope" aria-hidden="true"><path class="ash"/><path class="cord"/><path class="twist"/></svg>
            <div class="fz-bomb">${BOMB}<div class="fz-face"><b class="fz-key" aria-live="polite"></b><span class="fz-typed"></span></div></div>
            <div class="fz-seats"></div>
            <div class="fz-spark" aria-hidden="true">${SPARK}</div>
            <div class="fz-burst" hidden>${BURST}<p><b>Boom!</b><span></span></p></div>
          </div>
          ${solo ? '<div class="fz-recap" hidden></div>' : ''}
          ${tv ? '<div class="fz-log"></div>' : `<form class="fz-form" autocomplete="off">
            <p class="fz-note" role="status"></p>
            <div class="fz-box"><input type="text" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="send" maxlength="30" aria-label="Your word"><button type="submit" class="fz-send" aria-label="Send">${SEND}</button></div>
            <div class="fz-abc" role="img"></div>
          </form>`}
        </div>`;
      const q = s => el.querySelector(s), root = q('.fz'), scene = q('.fz-scene'), bomb = q('.fz-bomb'), spark = q('.fz-spark'), burst = q('.fz-burst'), seatBox = q('.fz-seats');
      const form = q('.fz-form'), input = q('input'), note = q('.fz-note'), typed = q('.fz-typed'), key = q('.fz-key');
      let snap = null, words = F.hasDictionary(), failed = false, geo = null, seen = -1, seats = 0;
      let paused = null, lastKey = 0, heldAt = 0, sentAt = 0, upKey = '', upAt = 0, beatAt = 0, beat = 0, draftT = 0, noteT = 0, burstT = 0, loadT = 0;
      let angle = null, slide = 0, turnKey = '', shownKey = '', round = 0;
      const said = {};                     // the word each player just played: { w, k, gained, till }
      const hush = () => !tv && ctx.quiet();
      const me = () => snap.viewer;
      const name = i => ctx.names[i] || (snap.state.players[i] || {}).name || 'Player';
      const alive = i => !!snap.state.players[i] && snap.state.players[i].lives > 0;
      const mine = () => !tv && !!snap && snap.canAct && snap.state.started && !F.over(snap.state);

      // The word list is big, so keep trying if it doesn't come through the first time.
      function load() {
        F.loadDictionary().then(() => { words = true; failed = false; paint(); }).catch(() => { failed = true; paint(); loadT = setTimeout(load, 3000); });
      }
      load();

      // ------------------------------------------------------- where things go
      // Seats go around an oval, starting with you at the front and carrying on in turn order.
      function layout() {
        const w = scene.clientWidth, h = scene.clientHeight;
        if (!snap || !w || !h) return;
        const n = snap.state.players.length, wide = w > h * 1.15, front = tv ? 0 : Math.max(0, me());
        const tok = n === 1 ? clamp(h / 9, 30, 52) : clamp(Math.min(w / (wide ? 9 : 7.6), h / 7.4), 30, tv ? 130 : 60), low = h < 300 && !tv;
        // What hangs under a player: their name and hearts. When there's little height, yours
        // is only your hearts (the front seat is always you).
        const under = tv ? tok * 1.34 : Math.max(tok * 1.34, tok * 0.52 + 38), foot = low && n > 1 && me() >= 0 ? tok * 0.52 + 25 : under;
        const flat = wide && n === 2;
        let cx = w / 2, cy, rx, ry, d, by;
        if (n === 1) {
          d = Math.min((h - under - tok) * 0.86, w * 0.62); by = (h - under - tok * 0.4) / 2 + d * 0.03;
          cy = h - under - 2; rx = ry = 0;
        } else {
          const top = tok * (tv ? 0.92 : 0.68) + 4, end = h - foot - 4;
          cy = flat ? h * 0.44 : (top + end) / 2; ry = flat ? h * 0.3 : (end - top) / 2; rx = Math.min(w / 2 - tok * 1.12, Math.max(ry * 2.3, w * 0.34));
          // The bomb goes between whoever's at the top and you. With nobody at the top, it can
          // have that space too.
          const a = flat ? 4 : top + under, b = flat ? h - 4 : end - tok * 0.66, roof = flat || tv || n % 2 === 0 ? a : top + 6;
          d = Math.min((b - roof) / 1.1, n > 2 || flat ? (rx - tok * 0.95) * 2 : w * 0.6);
          by = clamp((a + b) / 2 + d * 0.04, roof + d * 0.58, Math.max(roof + d * 0.58, b - d * 0.52));
        }
        const start = flat ? 180 : tv ? -90 : 90;
        geo = { w, h, cx, cy, rx, ry, tok, d, by, n, front, start };
        root.classList.toggle('low', low);
        root.classList.toggle('alone', n === 1);
        scene.style.setProperty('--tok', `${tok.toFixed(1)}px`);
        scene.style.setProperty('--d', `${d.toFixed(1)}px`);
        bomb.style.transform = `translate(${cx - d / 2}px, ${by - d * 0.58}px)`;
        burst.style.transform = `translate(${cx}px, ${by}px)`;
        seatBox.querySelectorAll('.fz-seat').forEach((s, i) => { const p = spot(seatAngle(i)); s.style.transform = `translate(${p.x}px, ${p.y}px)`; });
        rope();
        settle();
      }
      const seatAngle = i => geo.start + (((i - geo.front + geo.n) % geo.n) * 360) / geo.n;
      const spot = deg => ({ x: geo.cx + geo.rx * Math.cos((deg * Math.PI) / 180), y: geo.cy + geo.ry * Math.sin((deg * Math.PI) / 180) });
      const arc = (a, b) => {
        const p = spot(a), m = spot((a + b) / 2), z = spot(b), e = `A${geo.rx} ${geo.ry} 0 0 1`;
        return `M${p.x.toFixed(1)} ${p.y.toFixed(1)}${e} ${m.x.toFixed(1)} ${m.y.toFixed(1)}${e} ${z.x.toFixed(1)} ${z.y.toFixed(1)}`;
      };
      // How much of the rope has burned: only in Last word, where everyone can see the time.
      function burned() {
        const s = snap.state, now = ctx.now();
        if (s.variant !== 'last' || !s.started) return 0;
        if (F.over(s)) return 1;
        return clamp((now - s.roundStart) / Math.max(1, s.deadline - s.roundStart), 0, 1);
      }
      function rope() {
        if (!geo || geo.n < 2) { q('.fz-rope').style.display = 'none'; return; }
        const a = geo.start, b = burned(), whole = arc(a, a + 359.9), left = b >= 1 ? '' : arc(a + b * 359.9, a + 359.9);
        q('.fz-rope').style.display = '';
        q('.fz-rope .ash').setAttribute('d', whole);
        q('.fz-rope .cord').setAttribute('d', left);
        q('.fz-rope .twist').setAttribute('d', left);
      }
      function putSpark(deg) {
        angle = deg;
        const p = geo.n === 1 ? { x: geo.cx + geo.d * 0.19, y: geo.by - geo.d * 0.535 } : spot(deg);
        spark.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      }
      // Where the spark belongs right now, with no travelling.
      function settle() {
        cancelAnimationFrame(slide); slide = 0;
        putSpark(snap.state.variant === 'last' ? geo.start + burned() * 360 : seatAngle(snap.state.turn));
      }
      function runTo(seat) {
        const from = angle, to = seatAngle(seat);
        cancelAnimationFrame(slide); slide = 0;
        const go = from == null ? 0 : (((to - from) % 360) + 360) % 360;
        if (geo.n === 1 || go < 0.5 || UI.calm() || document.hidden) { putSpark(to); return; }
        const t0 = performance.now(), ms = 260 + go * 1.1;
        const step = now => {
          const t = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - t, 3);
          putSpark(from + go * e);
          slide = t < 1 ? requestAnimationFrame(step) : 0;
        };
        slide = requestAnimationFrame(step);
        setTimeout(() => { if (snap && geo && slide && performance.now() - t0 > ms) settle(); }, ms + 120);
      }

      // ------------------------------------------------------------- the clock
      function tick() {
        if (!snap) return;
        const s = snap.state, last = s.variant === 'last';
        if (!s.started || F.over(s)) return;
        const now = ctx.now(), wait = now < s.roundStart;
        if (wait !== paused) { paused = wait; if (!wait && last && !hush()) UI.sfx('go'); paint(); }
        if (last && !wait && geo) { rope(); putSpark(geo.start + burned() * 360); }
        if (wait) { if (last) countdown(); return; }
        const end = last ? s.deadline : s.fuseEnd;
        // Typing keeps the fuse lit. This only asks near the end, so a normal turn sends nothing extra.
        if (!last && mine() && input.value && now - lastKey < 2000 && end - now < 2600 && now < end && now - heldAt > 700 && (s.heldN !== s.n || (s.held || 0) < F.MAX_HOLD)) {
          heldAt = now;
          ctx.send({ typing: true, at: now });
        }
        // Time's up. Everyone's phone says so, and keeps saying so until the game has moved
        // on: the first message can lose to a word or a keystroke that was already on its way.
        const grace = last ? 500 : mine() ? 0 : 600;
        if (now >= end + grace && Date.now() - sentAt > 1500) {
          const k = `${s.round}:${end}`;
          if (k !== upKey || Date.now() - upAt > 1800) {
            upKey = k; upAt = Date.now();
            ctx.send(Object.assign(last ? { timeout: true } : { boom: true }, { round: s.round, at: now }));
          }
        }
        // The bomb beats faster the longer the round goes on. It never gives the fuse's length away.
        const left = end - now, pace = last ? (left < 2500 ? 0.25 : left < 5000 ? 0.5 : 1) : Math.max(0.34, 1 - (now - s.roundStart) / 26000);
        if (Math.abs(pace - beat) > 0.04) { beat = pace; root.style.setProperty('--beat', `${pace.toFixed(2)}s`); }
        if (now - beatAt >= pace * 1000 && now < end) { beatAt = now; if (!hush() && (tv || mine())) UI.sfx('tick'); }
      }
      const timer = setInterval(tick, 80);
      function countdown() {
        const s = snap.state, k = String(clamp(Math.ceil((s.roundStart - ctx.now()) / 700), 1, 3));
        if (key.textContent !== k) { key.textContent = k; key.dataset.n = 1; if (!hush() && burst.hidden) UI.sfx('count'); }
      }

      // ------------------------------------------------------- what just happened
      function happened(news) {
        const booms = news.filter(x => x.boom).map(x => x.p), quiet = hush();
        for (const x of news) if (x.w) said[x.p] = { w: x.w, k: x.k, gained: x.gained || 0, till: Date.now() + 2400 };
        if (news.some(x => x.w)) {
          setTimeout(paint, 2450);
          if (!quiet) UI.sfx(news.some(x => x.gained) ? 'save' : 'place');
        }
        for (const x of news) if (x.left) BL.toast(`${name(x.p)} left the game.`);
        if (!booms.length) return;
        const who = booms.map(i => (!tv && i === me() && !solo ? 'You' : name(i))), out = booms.filter(i => !alive(i));
        q('.fz-burst span').textContent = solo ? (out.length ? 'That was your last life' : 'You lost a life') : out.length === booms.length ? (who.length === 1 ? `${who[0]} ${who[0] === 'You' ? 'are' : 'is'} out` : `${list(who)} are out`) : `${list(who)} lost a life`;
        burst.hidden = false;
        burst.classList.remove('go'); void burst.offsetWidth; burst.classList.add('go');
        root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake', 'blown');
        for (const i of booms) { const s = seatBox.children[i]; if (s) { s.classList.remove('hit'); void s.offsetWidth; s.classList.add('hit'); } }
        if (!quiet) UI.sfx('boom');
        BL.buzz(!tv && booms.includes(me()) ? [70, 40, 160] : 45);
        clearTimeout(burstT);
        burstT = setTimeout(() => { burst.hidden = true; root.classList.remove('blown', 'shake'); }, 1700);
      }

      // --------------------------------------------------------------- drawing
      function paintSeats() {
        const s = snap.state, over = F.over(s), last = s.variant === 'last', done = s.done || {}, n = s.players.length;
        if (seats !== n) {
          seats = n;
          seatBox.innerHTML = s.players.map(() => '<div class="fz-seat"><span class="fz-tok"></span><span class="fz-plate"><b></b><span class="fz-under"></span></span></div>').join('');
          geo = null;
        }
        s.players.forEach((p, i) => {
          const cell = seatBox.children[i], out = p.lives <= 0, on = !over && s.started && !out && (last ? false : s.turn === i);
          const word = last ? done[i] : said[i] && said[i].till > Date.now() ? said[i] : null, up = said[i] && said[i].till > Date.now() ? said[i].gained : 0;
          const html = { tok: UI.piece(ctx.pieces[i], name(i)), under: out ? '<em>Out</em>' : word ? `<span class="fz-word">${lit(word.w, last ? s.prompt : word.k)}${up ? `<i>+${up}${HEART}</i>` : ''}</span>` : `<span class="fz-lives">${Array.from({ length: Math.max(p.lives, s.settings.lives) }, (_, k) => `<i class="${k < p.lives ? '' : 'gone'}">${HEART}</i>`).join('')}</span>` };
          const tokBox = cell.firstElementChild, under = cell.querySelector('.fz-under'), label = cell.querySelector('b');
          if (tokBox.dataset.html !== html.tok) { tokBox.innerHTML = html.tok; tokBox.dataset.html = html.tok; }
          if (under.dataset.html !== html.under) { under.innerHTML = html.under; under.dataset.html = html.under; }
          const text = !tv && i === me() && n > 1 ? 'You' : name(i);
          if (label.textContent !== text) label.textContent = text;
          cell.setAttribute('aria-label', `${text}, ${out ? 'out' : `${p.lives} ${p.lives === 1 ? 'life' : 'lives'}`}`);
          for (const [c, v] of [['me', !tv && i === me()], ['on', on], ['out', out], ['in', last && !!done[i]], ['won', s.winner === i]]) cell.classList.toggle(c, v);
        });
        if (!geo) layout();
      }
      function face() {
        const s = snap.state, over = F.over(s), last = s.variant === 'last', d = snap.draft;
        const text = over ? '' : s.prompt.toUpperCase();
        if (!(last && paused && !over) && key.textContent !== text) {
          key.textContent = text;
          key.dataset.n = text.length;
          const face = q('.fz-face');
          face.classList.remove('new'); void face.offsetWidth; face.classList.add('new');
        }
        let w = '';
        if (!over && !paused) {
          if (mine()) w = input.value.trim().toLowerCase();
          else if (!last && d && d.seat === s.turn && (d.n == null || d.n === s.n)) w = String(d.text || '').toLowerCase();
        }
        const html = w ? lit(w, s.prompt) : '';
        if (typed.dataset.html !== html) {
          typed.innerHTML = html;
          typed.dataset.html = html;
          typed.style.setProperty('--n', Math.max(7, w.length));
        }
      }
      function letters() {
        const box = q('.fz-abc'), p = snap.state.players[me()];
        if (!box || !p) return;
        const left = F.BONUS.length - p.letters.length, html = F.BONUS.split('').map(ch => `<i class="${p.letters.includes(ch) ? 'on' : ''}">${ch}</i>`).join('');
        if (box.dataset.html !== html) { box.innerHTML = html; box.dataset.html = html; box.setAttribute('aria-label', `${left} letter${left === 1 ? '' : 's'} left to use for an extra life`); }
      }
      function paint() {
        if (!snap) return;
        const s = snap.state, over = F.over(s), last = s.variant === 'last', ev = s.ev != null ? s.ev : s.log.length;
        paused = ctx.now() < (s.roundStart || 0);
        const fresh = seen >= 0 && ev > seen ? s.log.slice(Math.max(0, s.log.length - (ev - seen))) : [];
        seen = ev;
        // New letters: whatever was half typed for the old ones goes.
        if (round !== s.round) { if (round && input && input.value) input.value = ''; round = s.round; }
        if (fresh.length) happened(fresh);
        paintSeats();
        face();
        root.classList.toggle('last', last);
        root.classList.toggle('lit', s.started && !over && !paused);
        root.classList.toggle('mine', mine());
        root.classList.toggle('over', over);
        spark.hidden = over;
        if (over) { cancelAnimationFrame(slide); slide = 0; rope(); }
        else if (!last && geo && turnKey !== `${s.turn}`) { const first = turnKey === ''; turnKey = `${s.turn}`; if (first) settle(); else runTo(s.turn); }
        // What the top of the screen says
        const p = s.players[me()], count = solo && p ? p.words || 0 : 0;
        ctx.title(over ? '' : solo ? (count ? `${count} word${count === 1 ? '' : 's'}` : 'Get ready') : tv ? (last ? (paused ? 'Get ready' : 'Everyone, type a word!') : `${name(s.turn)} has the bomb`)
          : !alive(me()) ? 'You’re out' : last ? (paused ? 'Get ready' : mine() ? 'Type a word!' : 'You’re in') : mine() ? 'Your turn!' : `${name(s.turn)} has the bomb`);
        if (tv) { feed(); return; }
        if (solo) recap(over);
        // Typing
        const up = mine(), k = `${s.round}:${s.n}:${up}`;
        form.hidden = over || !alive(me());
        if (form.hidden && document.activeElement === input) input.blur();
        form.classList.toggle('wait', !up);
        const awake = document.activeElement === input;
        const P = s.prompt.toUpperCase();
        const hint = !words ? (failed ? 'Still loading the word list…' : 'Loading the word list…') : last && paused ? 'Get ready…' : !awake ? 'Tap here to type' : up ? `A word with ${P}` : last ? 'You’re in!' : `${name(s.turn)} is typing`;
        if (input.placeholder !== hint) input.placeholder = hint;
        if (k !== shownKey) {
          shownKey = k;
          if (up) { tell(''); if (!last && !hush() && s.players.length > 1) UI.sfx('turn'); if (!last && s.players.length > 1) BL.buzz(25); if (!awake) wake(); }
          else if (input.value) input.value = '';
        }
        letters();
      }
      // On your own, the end shows every word you got in, newest first.
      function recap(over) {
        const box = q('.fz-recap'), words = snap.state.used;
        box.hidden = !over || !words.length;
        if (!box.hidden && !box.firstChild) box.innerHTML = `<h2>Your words</h2><p>${words.slice(-80).reverse().map((w, i) => `<span style="--i:${Math.min(i, 24)}">${w}</span>`).join('')}</p>`;
      }
      function feed() {
        const s = snap.state, box = q('.fz-log');
        const html = s.log.filter(x => x.w).slice(-6).reverse().map(x => `<span>${UI.piece(ctx.pieces[x.p], name(x.p))}<b>${lit(x.w, x.k)}</b>${x.gained ? `<i>+${x.gained}${HEART}</i>` : ''}</span>`).join('');
        if (box.dataset.html !== html) { box.innerHTML = html; box.dataset.html = html; }
      }

      // --------------------------------------------------------------- typing
      const wake = () => { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } };
      function tell(text, bad) {
        clearTimeout(noteT);
        note.textContent = text;
        note.classList.toggle('on', !!text);
        if (!text) return;
        noteT = setTimeout(() => note.classList.remove('on'), 2600);
        if (bad) { if (!hush()) UI.sfx('bad'); BL.buzz(30); const b = q('.fz-box'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
      }
      if (!tv) {
        form.addEventListener('submit', async e => {
          e.preventDefault();
          if (document.activeElement !== input) wake();
          if (!mine()) return;
          const s = snap.state, w = input.value.trim().toLowerCase();
          if (s.variant === 'last' && paused) return;
          const why = F.problem(s, w);
          if (why) {
            tell(why, true);
            // A word that doesn't count is wiped, so you can go straight into the next one.
            if (w.length >= 2 && words) { input.value = ''; draft(); face(); }
            return;
          }
          input.value = '';
          tell('');
          sentAt = Date.now();
          const err = await ctx.send({ word: w, at: ctx.now() });
          sentAt = 0;
          if (err && snap) tell('Too late! The fuse ran out.', true);
        });
        const draft = () => { clearTimeout(draftT); draftT = setTimeout(() => { if (snap && snap.state.variant !== 'last') ctx.setDraft(input.value.slice(0, 30)); }, 100); };
        input.addEventListener('input', () => {
          if (!mine() || (snap.state.variant === 'last' && paused)) { input.value = ''; return; }
          lastKey = ctx.now();                 // every letter keeps the fuse lit (the clock asks for the time)
          if (note.classList.contains('on')) tell('');
          face();
          draft();
        });
        for (const ev of ['focus', 'blur']) input.addEventListener(ev, () => { if (snap) paint(); });
        // Tapping Send, or anywhere on the table, must not put the keyboard away.
        q('.fz-send').addEventListener('mousedown', e => e.preventDefault());
        scene.addEventListener('mousedown', e => { if (snap && !form.hidden) { e.preventDefault(); wake(); } });
        scene.addEventListener('click', () => { if (snap && !form.hidden && document.activeElement !== input) wake(); });
      }
      const unfit = UI.fit(scene, layout);

      return {
        holdMs: 2100,
        render(sn) { snap = sn; paint(); },
        refresh() { paint(); },
        destroy() { snap = null; clearInterval(timer); unfit(); cancelAnimationFrame(slide); for (const t of [draftT, noteT, burstT, loadT]) clearTimeout(t); },
      };
    },
  };
})();
