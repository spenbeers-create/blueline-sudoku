/* Broadside's table. First you hide your fleet: drag the ships about and tap one to turn
   it. Then their sea is the big one and yours is underneath. Tap a square to aim, then
   fire. The TV shows both seas, but never where a ship is until it's been hit. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, G = window.BLGames.ships;
  const esc = BL.esc;
  const Z = 40;                                        // one square, in drawing units

  // ----------------------------------------------------------- the pictures
  // A ship from above, pointing right, len squares long.
  function hull(len) {
    const w = len * Z, m = Z / 2, guns = Array.from({ length: len - 1 }, (_, i) => (i + 1) * Z - (len > 3 ? 4 : 0)).filter(x => x < w - 26);
    return `<path d="M10 7H${w - 28}Q${w - 8} 9 ${w - 3} ${m}Q${w - 8} ${Z - 9} ${w - 28} ${Z - 7}H10Q4 ${Z - 7} 4 ${Z - 13}V13Q4 7 10 7Z" fill="#C9D4E4"/><path d="M12 12H${w - 29}Q${w - 16} 14 ${w - 12} ${m}Q${w - 16} ${Z - 14} ${w - 29} ${Z - 12}H12Q9 ${Z - 12} 9 ${Z - 15}V15Q9 12 12 12Z" fill="#8795B2"/>
      ${guns.map((x, i) => (i === Math.floor((guns.length - 1) / 2) && len > 2 ? `<rect x="${x - 12}" y="13" width="24" height="14" rx="4" fill="#EEF3FA"/><rect x="${x - 4}" y="16" width="9" height="8" rx="2" fill="#EA4F3B"/>` : `<circle cx="${x}" cy="${m}" r="6" fill="#4B5877"/><path d="M${x} ${m}h13" stroke="#4B5877" stroke-width="3.500" stroke-linecap="round"/>`)).join('')}`;
  }
  const shipAt = (x, n, cls, i) => { const c = x.at % n, r = Math.floor(x.at / n); return `<g class="sh-ship ${cls}" data-s="${i}" transform="translate(${c * Z} ${r * Z})${x.v ? ` translate(${Z} 0) rotate(90)` : ''}"><rect width="${x.len * Z}" height="${Z}" fill="transparent"/><g>${hull(x.len)}</g></g>`; };
  const mid = (k, n) => [(k % n) * Z + Z / 2, Math.floor(k / n) * Z + Z / 2];
  const FIRE = '<path d="M0-15C3-8 11-5 11 4A11 11 0 0 1-11 4C-11-1-7-3-6-8-3-7-1-10 0-15Z" fill="#FF7A2F"/><path d="M0-4C2 0 6 1 6 6A6 6 0 0 1-6 6C-6 2-2 1 0-4Z" fill="#FFD84A"/>';
  const PEG = '<circle r="6.500" fill="#EAF6FF" opacity=".9"/><circle r="11" fill="none" stroke="#EAF6FF" stroke-width="2" opacity=".35"/>';

  // o: { ships: [[ship, class]], shots: [[square, hit]], aim, open }
  function draw(svg, n, o) {
    const waves = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => ((r + c) % 2 ? `<rect x="${c * Z}" y="${r * Z}" width="${Z}" height="${Z}"/>` : '')).join('')).join('');
    const lines = Array.from({ length: n - 1 }, (_, i) => `M${(i + 1) * Z} 0V${n * Z}M0 ${(i + 1) * Z}H${n * Z}`).join('');
    const [ax, ay] = o.aim == null ? [0, 0] : mid(o.aim, n);
    const html = `<rect width="${n * Z}" height="${n * Z}" rx="12" fill="#1C6FB5"/><g fill="#2580C9">${waves}</g><path d="${lines}" stroke="#0E4E87" stroke-width="1.500" opacity=".6"/>
      ${o.ships.map(([x, cls], i) => shipAt(x, n, cls, i)).join('')}
      ${o.shots.map(([k, hit]) => { const [x, y] = mid(k, n); return `<g transform="translate(${x} ${y})">${hit ? `<g class="sh-fire" style="--d:${(k % 7) * -0.13}s">${FIRE}</g>` : PEG}</g>`; }).join('')}
      ${o.aim == null ? '' : `<g class="sh-aim" transform="translate(${ax} ${ay})"><path d="M${-ax} 0H${n * Z - ax}M0 ${-ay}V${n * Z - ay}" stroke="#FFCC3E" stroke-width="2" opacity=".5"/><circle r="17" fill="rgba(255,204,62,.25)" stroke="#FFCC3E" stroke-width="4"/><path d="M0-23V-11M0 11V23M-23 0H-11M11 0H23" stroke="#FFCC3E" stroke-width="4" stroke-linecap="round"/></g>`}<g class="sh-fx"></g>`;
    if (svg.dataset.html === html) return;
    svg.setAttribute('viewBox', `0 0 ${n * Z} ${n * Z}`);
    svg.innerHTML = html;
    svg.dataset.html = html;
  }
  const row = (fleet, gone) => fleet.map((len, i) => `<svg class="${gone[i] ? 'gone' : ''}" viewBox="0 0 ${len * Z} ${Z}" style="--l:${len}" role="img" aria-label="${G.NAMES[len]}${gone[i] ? ', sunk' : ''}">${hull(len)}</svg>`).join('');

  window.BLViews.ships = {
    mount(el, ctx) {
      const tv = ctx.mode === 'tv';
      el.innerHTML = `
        <div class="sh${tv ? ' tv' : ''}">
          <div class="sh-seas">
            <div class="sh-box big"><svg class="sh-sea" data-b="0"></svg><p class="sh-flag" hidden></p></div>
            <div class="sh-side"><div class="sh-box small"><svg class="sh-sea" data-b="1"></svg><p class="sh-flag" hidden></p></div><div class="sh-left"></div></div>
          </div>
          <div class="sh-panel"><p class="sh-msg" role="status"><b></b><span></span></p><div class="sh-btns"></div></div>
          <div class="sh-cover" hidden><span></span><h2></h2><p></p><button type="button" class="btn big gold" data-a="mine"></button></div>
        </div>`;
      const q = s => el.querySelector(s), root = q('.sh'), seas = [...el.querySelectorAll('.sh-sea')], boxes = [...el.querySelectorAll('.sh-box')], left = q('.sh-left'), msg = q('.sh-msg'), btns = q('.sh-btns'), cover = q('.sh-cover'), panel = q('.sh-panel');
      let snap = null, front = 0, shown = null, gameId = null, busy = false, dead = false, aim = null, plan = null, drag = null, sending = 0, holder = '', holdTill = 0, ended = false, turnFor = '', timers = [];
      const st = () => snap.state, n = () => G.sea(st()).n;
      const sfx = x => { if (tv || !ctx.quiet()) UI.sfx(x); };
      const wait = ms => new Promise(r => setTimeout(r, dead || document.hidden || UI.calm() ? 0 : ms));
      const put = (box, html) => { if (box.dataset.html === html) return; box.innerHTML = html; box.dataset.html = html; };
      const nm = i => ctx.names[i] || `Player ${i + 1}`;
      const key = () => `${st().id}:${G.ready(st()) ? 'f' : 'p'}:${front}:${st().shots.map(x => x.length).join()}`;
      // On one phone, whoever's next has to say they've got it.
      const covered = () => ctx.local && !busy && st().winner == null && holder !== `${st().id}:${G.ready(st()) ? 'f' : 'p'}:${front}`;
      const placing = () => !tv && !G.ready(st()) && snap.canAct && !st().fleets[front];
      const firing = () => !tv && !busy && G.ready(st()) && snap.canAct && st().turn === front && st().winner == null && !covered();

      // What's in somebody's sea. see: their ships show even if they haven't been hit.
      function sea(owner, see) {
        const s = st(), fleet = s.fleets[owner] || [], shots = shown[1 - owner], hit = new Set(shots), z = n();
        const down = fleet.map(x => G.cells(x, z).every(k => hit.has(k))), all = new Set(fleet.flatMap(x => G.cells(x, z)));
        return { ships: fleet.map((x, i) => [x, down[i] ? 'down' : see ? '' : 'hide']).filter(x => x[1] !== 'hide'), shots: shots.map(k => [k, all.has(k)]), down };
      }
      function layout() {
        const w = root.clientWidth, h = root.clientHeight;
        if (!w || !h) return;
        const wide = tv || w > h * 1.15, ph = tv || !wide ? panel.offsetHeight : 0, H = h - ph - 16, one = snap && placing();
        root.classList.toggle('side', wide);
        let big, small;
        if (tv) big = small = Math.min(H, (w - 60) / 2);
        else if (wide) { big = Math.min(h - 16, w * 0.55); small = Math.min(w - big - 40, h - panel.offsetHeight - 30, big * 0.72); }
        else if (one) { big = Math.min(w - 20, H); small = 0; }
        else { big = Math.min(w - 20, H - 104); small = Math.max(76, Math.min(H - big - 12, w * 0.52)); }
        root.style.setProperty('--big', `${Math.max(90, big).toFixed(0)}px`);
        root.style.setProperty('--small', `${Math.max(64, small).toFixed(0)}px`);
      }
      function say(a, b) { put(msg.children[0], esc(a)); put(msg.children[1], esc(b || '')); }

      function paint() {
        if (dead || !snap) return;
        const s = st(), z = n(), them = 1 - front, over = s.winner != null, hide = covered(), place = placing(), them0 = nm(them);
        if (place && !plan) plan = s.fleets[front] || G.random(s.size);
        root.classList.toggle('placing', place);
        root.classList.toggle('live', firing());
        const lost = [0, 1].map(i => (G.ready(s) ? sea(i, true).down.filter(Boolean).length : 0)), total = G.sea(s).fleet.length;
        ctx.tags([0, 1].map(i => ({ tag: G.ready(s) ? `${total - lost[i]} ship${total - lost[i] === 1 ? '' : 's'} left` : s.fleets[i] ? 'Ready' : 'Hiding ships' })));
        ctx.title(over ? 'Game over' : !G.ready(s) ? (tv || place ? 'Hide your ships' : `Waiting for ${them0}`) : tv || ctx.local || s.turn !== front ? `${nm(s.turn)}’s turn` : 'Your turn');
        if (tv) {
          [0, 1].forEach(i => draw(seas[i], z, sea(i, over && !busy)));
          say(!G.ready(s) ? 'Hide your ships on your phone' : over ? '' : said || `${nm(s.turn)} is aiming`, '');
        } else if (place) {
          drawPlan();
          say('Hide your ships', 'Drag to move them. Tap one to turn it.');
        } else {
          const e = sea(them, over && !busy), m = sea(front, !hide);
          draw(seas[0], z, { ships: hide ? [] : e.ships, shots: e.shots, aim: firing() ? aim : null });
          draw(seas[1], z, m);
          put(left, `<p>${over ? '' : `${esc(them0)}’s fleet`}</p>${row(G.sea(s).fleet, G.ready(s) ? e.down : [])}`);
          const go = firing();
          say(said || (!G.ready(s) ? 'Your fleet’s hidden' : over ? '' : go ? (aim == null ? 'Pick a square' : 'Ready to fire') : `${nm(s.turn)} is aiming`),
            said ? '' : !G.ready(s) ? `Waiting for ${them0} to finish.` : over ? '' : go ? (aim == null ? 'This is their sea. Yours is the small one.' : 'Or tap somewhere else.') : 'Hold on tight.');
        }
        put(btns, tv || over ? '' : place ? '<button type="button" class="btn big" data-a="mix">Shuffle</button><button type="button" class="btn big gold" data-a="ready">Ready</button>' : G.ready(s) ? `<button type="button" class="btn big gold" data-a="fire" ${firing() && aim != null ? '' : 'disabled'}>Fire!</button>` : '');
        panel.hidden = over && !busy && !tv;
        cover.hidden = !hide;
        if (hide) {
          put(cover.children[0], UI.piece(ctx.pieces[front], nm(front)));
          cover.children[1].textContent = `Pass the phone to ${nm(front)}`;
          cover.children[2].textContent = G.ready(s) ? '' : `${them0}, no peeking.`;
          cover.children[3].textContent = `I’m ${nm(front)}`;
        }
        layout();
      }
      let said = '';

      // ------------------------------------------------------- hiding the fleet
      function drawPlan() {
        const z = n(), bad = drag && !G.fair(plan.map((x, i) => (i === drag.i ? drag.x : x)), st().size);
        draw(seas[0], z, { ships: plan.map((x, i) => [drag && drag.i === i ? drag.x : x, drag && drag.i === i ? (bad ? 'held bad' : 'held') : 'mine']), shots: [] });
      }
      const at = e => { const r = seas[0].getBoundingClientRect(), z = n(); return [Math.floor(((e.clientX - r.left) / r.width) * z), Math.floor(((e.clientY - r.top) / r.height) * z)]; };
      // Turns a ship about the square you tapped, or as near to that as there's room for.
      function turn(i, c, r) {
        const z = n(), x = plan[i], v = !x.v, off = x.v ? r - Math.floor(x.at / z) : c - (x.at % z);
        const want = v ? [r - off, c] : [r, c - off];
        let best = null, near = 1e9;
        for (let k = 0; k < z * z; k++) {
          const y = { at: k, len: x.len, v }, d = Math.abs(Math.floor(k / z) - want[0]) + Math.abs((k % z) - want[1]);
          if (d < near && G.fair(plan.map((p, j) => (j === i ? y : p)), st().size)) { best = y; near = d; }
        }
        if (best && near <= 3) { plan = plan.map((p, j) => (j === i ? best : p)); UI.sfx('place'); } else { UI.sfx('back'); ctx.toast('There’s no room to turn it there.'); }
      }
      if (!tv) {
        const s0 = seas[0];
        s0.addEventListener('pointerdown', e => {
          if (e.button || !placing() || covered()) return;
          const [c, r] = at(e), z = n(), k = r * z + c, i = plan.findIndex(x => G.cells(x, z).includes(k));
          if (i < 0) return;
          e.preventDefault();
          try { s0.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
          drag = { i, c, r, x: plan[i], moved: false };
          drawPlan();
        });
        s0.addEventListener('pointermove', e => {
          if (!drag) return;
          const [c, r] = at(e), z = n(), x = plan[drag.i];
          const nr = Math.max(0, Math.min(z - (x.v ? x.len : 1), Math.floor(x.at / z) + r - drag.r)), nc = Math.max(0, Math.min(z - (x.v ? 1 : x.len), (x.at % z) + c - drag.c));
          if (c !== drag.c || r !== drag.r) drag.moved = true;
          if (nr * z + nc !== drag.x.at) { drag.x = Object.assign({}, x, { at: nr * z + nc }); drawPlan(); }
        });
        const drop = e => {
          if (!drag) return;
          const d = drag, next = plan.map((x, i) => (i === d.i ? d.x : x));
          drag = null;
          if (e.type === 'pointercancel') { /* leave it where it was */ } else if (!d.moved) turn(d.i, d.c, d.r);
          else if (G.fair(next, st().size)) { plan = next; UI.sfx('place'); } else UI.sfx('back');
          paint();
        };
        s0.addEventListener('pointerup', drop);
        s0.addEventListener('pointercancel', drop);
        s0.addEventListener('click', e => {
          if (!firing()) return;
          const [c, r] = at(e), z = n(), k = r * z + c;
          if (c < 0 || r < 0 || c >= z || r >= z) return;
          if (st().shots[front].includes(k)) { UI.sfx('back'); return; }
          if (aim === k) { fire(); return; }
          aim = k;
          UI.sfx('tap');
          paint();
        });
        root.addEventListener('click', e => {
          const b = e.target.closest('[data-a]'), a = b && b.dataset.a;
          if (a === 'fire') fire();
          else if (a === 'mix' && placing()) { plan = G.random(st().size); UI.sfx('card'); paint(); }
          else if (a === 'ready' && placing()) { UI.sfx('lock'); send({ place: plan }); }
          else if (a === 'mine') { holder = `${st().id}:${G.ready(st()) ? 'f' : 'p'}:${front}`; UI.sfx('tap'); paint(); }
        });
      }
      function send(m) {
        if (Date.now() - sending < 1500) return;
        sending = Date.now();
        Promise.resolve(ctx.send(m)).then(e => { if (e) { sending = 0; ctx.toast(e); } });
      }
      function fire() { if (firing() && aim != null) send({ fire: aim }); }

      // ------------------------------------------------------------- the shots
      async function run() {
        if (busy) return;
        busy = true;
        aim = null;
        for (;;) {
          // In the order they were fired: whoever isn't caught up yet, oldest first.
          const s = st(), p = [0, 1].filter(i => shown[i].length < s.shots[i].length);
          if (dead || !p.length) break;
          const who = p.length > 1 ? 1 - s.last.p : p[0];
          await shot(who, s.shots[who][shown[who].length]);
        }
        busy = false;
        if (!dead) settle();
      }
      async function shot(p, k) {
        const s = st(), owner = 1 - p, z = n(), b = tv ? owner : owner === front ? 1 : 0, svg = seas[b], [x, y] = mid(k, z);
        said = `${!tv && !ctx.local && p === front ? 'You fire' : `${nm(p)} fires`}…`;
        paint();
        const fx = svg.querySelector('.sh-fx');
        fx.innerHTML = `<g transform="translate(${x} ${y})"><circle class="sh-shell" r="9" fill="#10192F" stroke="#FFCC3E" stroke-width="3"/></g>`;
        sfx('sweep');
        await wait(430);
        if (dead) return;
        const was = sea(owner, false).down.filter(Boolean).length, hit = G.isHit(s, p, k);
        shown[p].push(k);
        const down = sea(owner, false).down, sank = down.filter(Boolean).length > was, ship = sank ? s.fleets[owner].find((q, i) => down[i] && G.cells(q, z).includes(k)) : null;
        said = sank ? `${G.NAMES[ship.len]} sunk!` : hit ? 'Hit!' : 'Splash. Nothing there.';
        paint();
        const now = svg.querySelector('.sh-fx');
        now.innerHTML = `<g transform="translate(${x} ${y})"><circle class="sh-ring${hit ? ' hot' : ''}" r="12" fill="none" stroke-width="6"/></g>`;
        sfx(sank ? 'boom' : hit ? 'bust' : 'drop');
        if (hit && !tv && !ctx.local && owner === front) BL.buzz(sank ? [120, 60, 120] : 60);
        if (sank) {
          const f = boxes[b].querySelector('.sh-flag');
          f.textContent = 'Sunk!'; f.hidden = false;
          timers.push(setTimeout(() => { f.hidden = true; }, 1300));
          boxes[b].classList.remove('shake'); void boxes[b].offsetWidth; boxes[b].classList.add('shake');
        }
        await wait(sank ? 1300 : hit ? 700 : 900);
        if (!dead && svg.querySelector('.sh-fx')) svg.querySelector('.sh-fx').innerHTML = '';
        said = '';
      }
      function settle() {
        const s = st();
        if (!tv && snap.viewer !== front) { front = snap.viewer; plan = null; aim = null; }
        sending = 0;
        said = '';
        shown = s.shots.map(x => x.slice());
        paint();
        const k = key();
        if (s.winner != null && !ended) { ended = true; holdTill = Date.now() + 900; timers.push(setTimeout(() => { if (!dead) ctx.redraw(); }, 950)); }
        else if (ctx.mode === 'online' && G.ready(s) && snap.canAct && turnFor !== k) { turnFor = k; sfx('turn'); BL.buzz(20); }
      }
      const unfit = UI.fit(root, layout);

      return {
        shrinks: true,
        holdMs: 3400,
        holdResult: () => busy || Date.now() < holdTill,
        render(sn) {
          snap = sn;
          const s = st();
          if (gameId !== s.id) { gameId = s.id; front = tv ? 0 : sn.viewer; shown = s.shots.map(x => x.slice()); plan = null; aim = null; ended = false; holder = ''; }
          if (busy) return;
          if (s.shots.some((x, i) => x.length < shown[i].length) || s.shots.reduce((t, x, i) => t + x.length - shown[i].length, 0) > 12) shown = s.shots.map(x => x.slice());
          if (s.shots.some((x, i) => x.length > shown[i].length)) run(); else settle();
        },
        destroy() { dead = true; timers.forEach(clearTimeout); unfit(); },
      };
    },
  };
})();
