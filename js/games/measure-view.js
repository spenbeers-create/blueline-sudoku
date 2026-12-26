/* Measure Up's table. Two things stand side by side and start out the same size. You drag
   the one on the right until it looks right next to the one on the left, then lock it in,
   and it grows or shrinks to its real size next to everyone's guesses. It's all done by
   eye: no height ever appears as a number, here or on the TV. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, G = window.BLGames.measure, ART = window.MEASURE_ART;
  const esc = BL.esc;
  const LIMIT = Math.log(30);           // the furthest a guess can get from the other thing
  const PER_PX = 0.0052, FINE_PX = 0.0036;
  const REVEAL_MS = 1500, LOOK_MS = 3400;

  // ------------------------------------------------------------ the scenery
  // Where they're standing depends on how big a view you need: a table for small things,
  // then a yard, a street, a city and the mountains. y = 400 is the ground.
  const cloud = (x, y, s, o = 0.85) => `<path d="M${x} ${y}c-${9 * s} 0-${10 * s}-${13 * s} 0-${13 * s} 1-${11 * s} ${18 * s}-${13 * s} ${22 * s}-${3 * s} ${10 * s}-${6 * s} ${18 * s} ${3 * s} ${14 * s} ${8 * s} ${9 * s} 1 ${7 * s} ${8 * s}-1 ${8 * s}Z" fill="#fff" opacity="${o}"/>`;
  const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const bush = (x, r, c) => `<path d="M${x - r * 1.7} 400c-${r * 0.5}-${r * 0.9} ${r * 0.3}-${r * 1.5} ${r * 0.8}-${r * 1.2} ${r * 0.2}-${r} ${r * 1.5}-${r} ${r * 1.8} 0 ${r * 0.9}-${r * 0.4} ${r * 1.4} ${r * 0.4} ${r * 0.8} ${r * 1.2}Z" fill="${c}"/>`;
  const home = (x, w, h, c, roof) => `<path d="M${x} 400v-${h}h${w}v${h}Z" fill="${c}"/><path d="M${x - 5} ${400 - h}l${w / 2 + 5}-${w * 0.42} ${w / 2 + 5} ${w * 0.42}Z" fill="${roof}"/><path d="M${x + w * 0.2} ${400 - h * 0.72}h${w * 0.2}v${h * 0.26}h-${w * 0.2}ZM${x + w * 0.6} ${400 - h * 0.72}h${w * 0.2}v${h * 0.26}h-${w * 0.2}ZM${x + w * 0.4} 400v-${h * 0.36}h${w * 0.22}v${h * 0.36}Z" fill="#fff" opacity=".6"/>`;
  const block = (x, w, h, c) => `<rect x="${x}" y="${400 - h}" width="${w}" height="${h}" fill="${c}"/>`;
  const SCENES = [
    { to: 0.9, sky: '#F9DFB4', ground: '#B96F42', lip: '#D58C5B',
      art: `${each(14, i => `<rect x="${i * 32 - 20}" width="16" height="400" fill="#FFE9C6"/>`)}
        <rect x="232" y="196" width="104" height="122" rx="6" fill="#FFF7E6"/><rect x="241" y="205" width="86" height="104" fill="#A9DDF3"/><path d="M241 288c20-16 42-12 86 2v19h-86Z" fill="#8CCB84"/>${cloud(262, 244, 1.1)}<path d="M284 205v104M241 257h86" stroke="#FFF7E6" stroke-width="6"/>
        <rect x="82" y="224" width="58" height="70" rx="4" fill="#E9B974"/><rect x="89" y="231" width="44" height="56" fill="#FFF7E6"/><circle cx="111" cy="256" r="12" fill="#F2A65E"/>` },
    { to: 8, sky: '#8ED7F7', ground: '#56AE5C', lip: '#74C678',
      art: `<circle cx="306" cy="196" r="24" fill="#FFD75E"/>${cloud(96, 214, 1.5)}${cloud(220, 158, 1.2, 0.7)}${cloud(30, 120, 1.7, 0.7)}${cloud(322, 96, 1.6, 0.7)}
        <path d="M-10 400v-46c60-30 120-34 190-14s150 14 230-18v78Z" fill="#9BD98E"/>${bush(62, 30, '#6FBF6C')}${bush(346, 36, '#6FBF6C')}
        <path d="M-10 362h420v9H-10ZM-10 383h420v9H-10Z" fill="#F3E3C3"/>${each(17, i => `<path d="M${i * 26 - 14} 400v-46l7-8 7 8v46Z" fill="#FFF6E2"/>`)}` },
    { to: 80, sky: '#86D2F6', ground: '#5BAE5F', lip: '#79C57C',
      art: `<circle cx="96" cy="180" r="22" fill="#FFD75E"/>${cloud(240, 206, 1.6)}${cloud(130, 128, 1.3, 0.7)}${cloud(330, 110, 1.4, 0.7)}
        <path d="M-10 400v-64c70-34 130-20 200-2s140-22 220-20v86Z" fill="#A6DDA0"/>
        ${home(24, 44, 34, '#F6D9A8', '#D9825F')}${home(92, 38, 30, '#CDE4F2', '#7F9CC6')}${home(262, 42, 33, '#F7C9B2', '#B4675A')}${home(328, 46, 36, '#EFE0F2', '#9C86BE')}
        ${[80, 146, 172, 236, 318, 384].map((x, i) => `<path d="M${x - 1.5} 400v-14h3v14Z" fill="#94694A"/><circle cx="${x}" cy="${381 - (i % 2) * 5}" r="${10 + (i % 3) * 2}" fill="${i % 2 ? '#5FB467' : '#74C476'}"/>`).join('')}` },
    { to: 1100, sky: '#7ACBF2', ground: '#4DA55B', lip: '#6BBE74',
      art: `${cloud(80, 176, 1.5)}${cloud(268, 138, 1.7)}${cloud(330, 232, 1.1, 0.7)}${cloud(150, 86, 1.3, 0.7)}
        ${[[0, 30, 40], [26, 24, 66], [54, 20, 48], [78, 28, 84], [110, 22, 58], [136, 26, 96], [166, 20, 62], [190, 30, 76], [224, 22, 52], [250, 28, 90], [282, 20, 60], [306, 26, 78], [336, 24, 48], [364, 40, 68]].map(([x, w, h]) => block(x, w, h, '#A6DAF3')).join('')}
        ${[[12, 26, 26], [44, 20, 40], [70, 24, 30], [100, 30, 48], [138, 22, 34], [168, 28, 44], [204, 22, 28], [234, 30, 46], [272, 24, 32], [300, 22, 42], [330, 30, 30], [366, 30, 40]].map(([x, w, h]) => block(x, w, h, '#8CCBEC')).join('')}
        <path d="M-10 400v-12c80-12 160 4 240-4s120-8 180-2v18Z" fill="#7CCB7E"/>` },
    { to: Infinity, sky: '#4F86CC', ground: '#3F8A63', lip: '#5AA67B',
      art: `<defs><linearGradient id="mu-hi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D3C86"/><stop offset=".55" stop-color="#4F86CC"/><stop offset="1" stop-color="#A9D6F2"/></linearGradient></defs><rect width="400" height="400" fill="url(#mu-hi)"/>
        <g fill="#fff">${[[40, 40], [92, 84], [150, 30], [206, 70], [262, 36], [318, 80], [366, 44], [120, 130], [290, 128], [58, 150]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1.2 + (i % 3) * 0.6}" opacity=".8"/>`).join('')}</g>
        <path d="M-10 400V330l46-40 34 28 52-62 48 52 40-30 62 58 44-44 54 42 50-24v90Z" fill="#7FA8D8"/><path d="M122 256l16 17-13 8-10-8-13 7ZM36 290l14 11-12 7-12-6-10 5Z" fill="#DCEBF8"/>
        ${cloud(60, 372, 2.2, 0.9)}${cloud(236, 366, 2.6, 0.9)}${cloud(330, 384, 2, 0.9)}` },
  ];
  // How many meters tall the view is decides the scene. Within a scene, the background
  // grows a little as you zoom in.
  function sceneOf(h) {
    if (!(h > 0) || !isFinite(h)) h = 2;
    const i = SCENES.findIndex(x => h < x.to), lo = i ? SCENES[i - 1].to : 0.02, hi = isFinite(SCENES[i].to) ? SCENES[i].to : 12000;
    return { i, zoom: 1.35 - 0.35 * Math.min(1, Math.max(0, Math.log(h / lo) / Math.log(hi / lo))) };
  }

  const svg = id => `<svg viewBox="0 0 ${ART[id][0]} 100" preserveAspectRatio="none" aria-hidden="true">${ART[id][1]}</svg>`;
  const cap = t => t[0].toUpperCase() + t.slice(1);
  // How good a guess was, in words. off: over 0 is too big.
  function verdict(off) {
    const a = Math.abs(off), dir = off > 0 ? 'big' : 'small';
    return a < 0.05 ? 'Spot on!' : a < 0.16 ? 'So close!' : a < 0.45 ? `A bit too ${dir}` : a < 1 ? `Too ${dir}` : `Way too ${dir}`;
  }
  // For screen readers, how the thing you're sizing compares right now.
  function inWords(x) {
    const a = Math.abs(x), way = x > 0 ? 'taller' : 'shorter';
    return a < 0.04 ? 'The same height' : a < 0.3 ? `A bit ${way}` : a < 0.6 ? `Clearly ${way}` : a < 0.9 ? (x > 0 ? 'About twice as tall' : 'About half as tall') : a < 1.6 ? `Much ${way}` : `Many times ${way}`;
  }
  const smooth = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  window.BLViews.measure = {
    mount(el, ctx) {
      const tv = ctx.mode === 'tv';
      el.innerHTML = `
        <div class="mu${tv ? ' tv' : ''}">
          <div class="mu-sky" aria-hidden="true">${SCENES.map(x => `<div class="mu-bg" style="background:${x.sky}"><svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMax slice">${x.art}</svg><i style="background:${x.ground};border-color:${x.lip}"></i></div>`).join('')}</div>
          <div class="mu-hud"><div class="tbar" hidden><i></i></div><div class="mu-people"></div><p class="mu-say" role="status"></p></div>
          <div class="mu-stage">
            <div class="mu-thing ref"></div><div class="mu-thing ghost" hidden></div><div class="mu-thing tgt"></div>
            <span class="mu-grip" aria-hidden="true" hidden><svg viewBox="0 0 24 24"><path d="M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5"/></svg></span>
            <i class="mu-top" hidden></i><div class="mu-line" hidden></div>
          </div>
          <div class="mu-ground">
            <div class="mu-plates"><p></p><p></p></div>
            ${tv ? '' : `<div class="mu-ctl">
              <div class="mu-dial" role="slider" tabindex="0" aria-label="How big it is" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0"><i></i><b></b></div>
              <button type="button" class="btn go big mu-lock">Lock it in</button>
            </div>`}
          </div>
        </div>`;
      const q = s => el.querySelector(s), root = q('.mu'), stage = q('.mu-stage'), dial = q('.mu-dial'), lock = q('.mu-lock');
      const refBox = q('.mu-thing.ref'), tgtBox = q('.mu-thing.tgt'), ghost = q('.mu-thing.ghost'), grip = q('.mu-grip');
      const bgs = Array.from(el.querySelectorAll('.mu-bg'));
      let snap = null, key = '', x = 0, open = false, raf = 0, show = null, holdTill = 0, scene = -1, touched = false, drag = null;
      const me = () => snap.viewer;
      const pair = () => G.current(snap.state);
      const locked = () => !tv && snap.state.answers[String(me())] != null;
      const canSize = () => !!snap && snap.canAct && open && snap.state.phase === 'ask' && !locked();
      const hush = () => tv ? false : ctx.quiet();

      // ------------------------------------------------------------ drawing
      // Puts everything where it goes for a target g meters tall. mix: 0 is the view you
      // guess in, 1 is the view for the reveal, which makes room for the guesses.
      function camera(g, mix) {
        const W = stage.clientWidth, S = Math.max(60, stage.clientHeight - q('.mu-hud').offsetHeight + 6), p = pair();
        const wr = ART[p.ref.id][0] / 100, wt = ART[p.tgt.id][0] / 100, ref = p.ref.v, room = Math.min(W, S * 1.7);
        const start = tv ? 0.56 : 0.46;
        const tall = Math.min(0.84 * S / Math.max(ref, g), Math.max(start * S / ref, 0.1 * S / g));
        const line = 62 * mix, k = Math.min(tall, (room - 40 - line) / (ref * wr + g * wt));
        const a = ref * wr * k, b = g * wt * k, left = (W - room) / 2;
        const cr = Math.max(left + 8 + a / 2, left + room * 0.26), ct = Math.min(left + room - 8 - line - b / 2, Math.max(left + room * (0.72 - 0.06 * mix), cr + a / 2 + 14 + b / 2));
        return { W, S, k, cr, ct, wr, wt, ref, lx: left + room - 30 };
      }
      function put(box, cx, w, h) {
        box.style.width = `${w}px`;
        box.style.height = `${h}px`;
        box.style.transform = `translateX(${cx - w / 2}px)`;
      }
      function draw(g, cam) {
        const { k, cr, ct, wr, wt, ref, S } = cam;
        put(refBox, cr, ref * wr * k, ref * k);
        put(tgtBox, ct, g * wt * k, g * k);
        grip.style.transform = `translate(${ct}px, ${-g * k}px)`;
        names(cam);
        const sc = sceneOf(S / k);
        if (sc.i !== scene) { scene = sc.i; bgs.forEach((b, i) => b.classList.toggle('on', i === scene)); }
        bgs[scene].firstElementChild.style.transform = `scale(${sc.zoom.toFixed(3)})`;
      }
      // Their names go right underneath, kept on the screen and off each other.
      let nameW = null;
      function names({ W, cr, ct }) {
        const p = el.querySelectorAll('.mu-plates p');
        if (!nameW) nameW = [p[0].offsetWidth / 2, p[1].offsetWidth / 2];
        const [a, b] = nameW, gap = a + b + 8;
        let l = Math.max(8 + a, Math.min(W - 8 - a, cr)), r = Math.max(8 + b, Math.min(W - 8 - b, ct));
        if (r - l < gap) {
          const mid = (l * b + r * a) / (a + b);
          l = Math.max(8 + a, mid - gap / 2);
          r = l + gap;
          if (r > W - 8 - b) { r = W - 8 - b; l = r - gap; }
        }
        p[0].style.left = `${l}px`;
        p[1].style.left = `${r}px`;
      }
      function paintSize() {
        if (!snap || !stage.clientWidth || show) return;
        const mine = snap.state.answers[String(me())], g = mine != null ? mine : pair().ref.v * Math.exp(x);
        draw(g, camera(g, 0));
        if (dial) {
          dial.firstElementChild.style.backgroundPositionX = `calc(50% + ${(x / FINE_PX).toFixed(1)}px)`;
          dial.setAttribute('aria-valuenow', String(Math.round(100 * x / LIMIT)));
          dial.setAttribute('aria-valuetext', inWords(x));
        }
      }
      // On the TV it slowly swells and shrinks while everyone's deciding.
      function breathe() {
        cancelAnimationFrame(raf);
        if (!snap || show || snap.state.phase !== 'ask') return;
        x = UI.calm() ? 0 : 0.3 * Math.sin(ctx.now() / 1300);
        paintSize();
        raf = requestAnimationFrame(breathe);
      }

      // --------------------------------------------------------- the reveal
      function reveal(fresh) {
        const s = snap.state, p = pair(), real = p.tgt.v, res = s.results.guesses, mine = !tv && res[me()] && res[me()].guess;
        const from = mine || p.ref.v * Math.exp(tv ? x : 0), quick = !fresh || UI.calm() || document.hidden;
        show = { key };
        cancelAnimationFrame(raf);
        grip.hidden = true;
        ghost.innerHTML = mine ? svg(p.tgt.id) : '';
        ghost.hidden = !mine;
        ghost.classList.toggle('front', !!mine && mine < real);
        const a = camera(from, 0), step = t => {
          const e = smooth(t), g = Math.exp(Math.log(from) + (Math.log(real) - Math.log(from)) * e), z = camera(real, 1);
          const cam = Object.assign({}, z, { k: Math.exp(Math.log(a.k) + (Math.log(z.k) - Math.log(a.k)) * e), cr: a.cr + (z.cr - a.cr) * e, ct: a.ct + (z.ct - a.ct) * e });
          draw(g, cam);
          if (mine) put(ghost, cam.ct, mine * cam.wt * cam.k, mine * cam.k);
          return cam;
        };
        const end = () => { if (show && show.key === key) { show.at = step(1); guesses(show.at); say(); peopleRow(); } };
        if (quick) { end(); return; }
        if (!hush()) UI.sfx('grow');
        const t0 = performance.now();
        const go = now => {
          if (!show || show.key !== key || show.at) return;
          const t = Math.min(1, (now - t0) / REVEAL_MS);
          if (t < 1) { step(t); raf = requestAnimationFrame(go); } else land();
        };
        const land = () => {
          if (!show || show.key !== key || show.at) return;
          end();
          const r = res[me()], good = tv || (r && r.pts >= 60);
          if (!hush()) UI.sfx(good ? 'good' : 'bad');
        };
        raf = requestAnimationFrame(go);
        setTimeout(land, REVEAL_MS + 250);          // in case the screen stopped drawing
      }
      // Everyone's guess, as their piece on a line beside the real thing.
      function guesses(cam) {
        const s = snap.state, box = q('.mu-line'), top = q('.mu-top'), real = pair().tgt.v * cam.k, size = tv ? Math.max(40, cam.S * 0.075) : 34;
        const list = s.players.map((_, i) => ({ i, g: s.results.guesses[i].guess })).filter(o => o.g != null)
          .map(o => { const y = o.g * cam.k, max = cam.S - size * 0.4; return { i: o.i, y: Math.min(y, max), up: y > max }; }).sort((a, b) => a.y - b.y);
        // Guesses at nearly the same height sit side by side.
        const lanes = [];
        list.forEach(o => { let n = 0; while (lanes[n] != null && o.y - lanes[n] < size * 0.94) n++; lanes[n] = o.y; o.lane = n; });
        box.style.left = `${cam.lx}px`;
        box.style.setProperty('--size', `${size}px`);
        box.innerHTML = `<i style="height:${cam.S}px"></i>${list.map((o, n) => `<span class="${o.i === me() ? 'me' : ''}" style="bottom:${o.y - size / 2}px;right:${o.lane * size * 0.9 - size / 2}px;--n:${n}">${UI.piece(ctx.pieces[o.i], ctx.names[o.i])}${o.up ? '<em></em>' : ''}</span>`).join('')}`;
        box.hidden = false;
        top.style.bottom = `${real}px`;
        top.style.left = `${cam.ct}px`;
        top.style.width = `${Math.max(0, cam.lx - cam.ct)}px`;
        top.hidden = false;
      }

      // ---------------------------------------------------- what's going on
      function say() {
        const s = snap.state, box = q('.mu-say'), many = s.players.length > 1, done = show && show.at;
        let html = '';
        if (done) {
          const res = s.results.guesses, r = res[me()];
          if (tv) {
            const best = s.players.map((_, i) => i).filter(i => res[i].closest || (s.players.length === 1 && res[i].guess != null));
            const top = best.length ? res[best[0]] : null;
            html = !top ? '<b>Nobody guessed</b>' : many ? `<b>${best.map(i => esc(ctx.names[i])).join(' and ')} ${top.err < 0.05 ? 'nailed it!' : best.length > 1 ? 'were closest' : 'was closest'}</b>` : `<b>${verdict(Math.log(top.guess / s.results.real))}</b>`;
          } else if (r && r.guess != null) {
            const off = Math.log(r.guess / s.results.real);
            html = `<b>${verdict(off)}</b><span>${r.pts ? `+${r.pts} points` : 'No points'}${r.closest && many ? ', and the closest guess' : ''}</span>`;
          } else html = '<b>Too slow</b><span>No guess, no points</span>';
        } else if (show) html = '<b>Let’s see…</b>';
        else if (!s.started || !open) html = '<b>Get ready</b>';
        else if (tv) html = `<b>How big is ${esc(pair().tgt.t)}?</b><span>Size it up on your phone</span>`;
        else if (locked()) html = `<b>Locked in</b>${many ? '<span>Waiting for the others</span>' : ''}`;
        else html = `<b>How big is ${esc(pair().tgt.t)}?</b>${touched ? '' : '<span>Drag it up or down</span>'}`;
        if (box.dataset.html !== html) { box.innerHTML = html; box.dataset.html = html; box.classList.toggle('big', !!done); }
      }
      function peopleRow() {
        const s = snap.state, done = show && show.at, many = s.players.length > 1;
        const box = q('.mu-people');
        box.hidden = !many && !tv;
        UI.people(box, s.players.map((p, i) => {
          const r = done && s.results.guesses[i], before = s.results && !done ? p.score - s.results.guesses[i].pts : p.score;
          return { piece: ctx.pieces[i], name: ctx.names[i] || p.name, me: many && i === me(), note: r ? `<b>+${r.pts}</b>` : String(before), mark: r ? (r.closest ? 'ok' : '') : !show && String(i) in s.answers ? 'in' : '' };
        }));
      }

      function paint() {
        const s = snap.state, k = `${s.seed}:${s.round}`, p = pair(), first = key === '';
        if (key !== k) {
          key = k; x = 0; show = null; touched = touched && s.round > 1;
          refBox.innerHTML = svg(p.ref.id);
          tgtBox.innerHTML = svg(p.tgt.id);
          const plates = el.querySelectorAll('.mu-plates p');
          plates[0].textContent = cap(p.ref.t);
          plates[1].textContent = cap(p.tgt.t);
          nameW = null;
          ghost.hidden = true; q('.mu-line').hidden = true; q('.mu-top').hidden = true;
          tgtBox.classList.remove('in'); void tgtBox.offsetWidth; tgtBox.classList.add('in');
        }
        if ((s.phase === 'reveal' || s.winner != null) && s.results) {
          if (!show) {
            if (s.winner != null && !first) { holdTill = Date.now() + REVEAL_MS + LOOK_MS; setTimeout(() => { if (snap) ctx.redraw(); }, REVEAL_MS + LOOK_MS + 60); }
            reveal(!first);
          }
        } else if (tv) breathe();
        else paintSize();
        root.classList.toggle('asking', canSize());
        root.classList.toggle('locked', locked() && !show);
        grip.hidden = !canSize();
        if (lock) {
          lock.disabled = !canSize();
          q('.mu-ctl').classList.toggle('off', !canSize());
          lock.textContent = locked() || show ? 'Locked in' : 'Lock it in';
        }
        say();
        peopleRow();
      }

      // -------------------------------------------------------- sizing it up
      const setX = v => {
        x = Math.max(-LIMIT, Math.min(LIMIT, v));
        if (!touched) { touched = true; say(); }
        paintSize();
      };
      function dragging(box, along, per) {
        box.addEventListener('pointerdown', e => {
          if (!canSize() || drag) return;
          drag = { id: e.pointerId, from: along(e), x };
          try { box.setPointerCapture(e.pointerId); } catch (er) { /* fine */ }
          root.classList.add('dragging');
        });
        box.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id && canSize()) setX(drag.x + (along(e) - drag.from) * per); });
        const stop = e => { if (drag && e.pointerId === drag.id) { drag = null; root.classList.remove('dragging'); } };
        box.addEventListener('pointerup', stop);
        box.addEventListener('pointercancel', stop);
      }
      if (!tv) {
        dragging(stage, e => -e.clientY, PER_PX);
        dragging(dial, e => e.clientX, FINE_PX);
        stage.addEventListener('wheel', e => { if (canSize()) { e.preventDefault(); setX(x - e.deltaY * 0.0016); } }, { passive: false });
        dial.addEventListener('keydown', e => {
          const d = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, PageUp: 0.3, PageDown: -0.3 }[e.key];
          if (d && canSize()) { e.preventDefault(); setX(x + d); }
        });
        lock.addEventListener('click', () => {
          if (!canSize()) return;
          UI.sfx('lock');
          BL.buzz(12);
          ctx.send({ answer: +(pair().ref.v * Math.exp(x)).toPrecision(6), round: snap.state.round, at: ctx.now() });
        });
      }
      const unfit = UI.fit(root, () => {
        root.style.setProperty('--gy', `${q('.mu-ground').offsetHeight}px`);
        nameW = null;
        if (!snap) return;
        if (show && show.at) { show = null; reveal(false); } else if (!show) paintSize();
      });
      const stop = UI.roundClock(ctx, () => snap && snap.state, ({ open: o, left }) => {
        UI.timeBar(q('.tbar'), left, snap.state.time, hush() || (!tv && !canSize()));
        if (o !== open) { open = o; if (o && !hush()) UI.sfx('sweep'); paint(); }
      });

      return {
        holdMs: REVEAL_MS + LOOK_MS,
        holdResult: () => Date.now() < holdTill,
        render(sn) { snap = sn; paint(); },
        destroy() { snap = null; stop(); unfit(); cancelAnimationFrame(raf); },
      };
    },
  };
})();
