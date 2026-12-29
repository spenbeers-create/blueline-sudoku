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
  function hull(len, sunk) {
    const w = len * Z, [out, side, deck, line, gun, lit, top] = sunk ? ['#0B1526', '#1A2740', '#2C3852', '#243049', '#1A2740', '#35425F', '#3A4765'] : ['#17233F', '#7D8DAF', len === 5 ? '#59688C' : '#E2C08D', len === 5 ? '#FFFFFF' : '#C79D66', '#46547A', '#A9B7D3', '#F2F6FC'];
    const body = (a, b) => `M${9 + a} ${8 + a}H${w - 34}C${w - 18 - a} ${8 + a} ${w - 6 - a * 2} 15 ${w - 2 - a * 2.6} 20C${w - 6 - a * 2} 25 ${w - 18 - a} ${32 - a} ${w - 34} ${32 - a}H${9 + a}C${5 + a} ${32 - a} ${3 + a} ${29 - b} ${3 + a} ${25 - b}V${15 + b}C${3 + a} ${11 + b} ${5 + a} ${8 + a} ${9 + a} ${8 + a}Z`;
    const turret = (x, d = 1) => `<g transform="translate(${x} 20) scale(${d} 1)"><path d="M5-3.500H20M5 3.500H20" stroke="${out}" stroke-width="3.200" stroke-linecap="round"/><rect x="-8" y="-8" width="16" height="16" rx="5.500" fill="${gun}"/><rect x="-5" y="-5" width="8" height="10" rx="3" fill="${lit}"/></g>`;
    const bridge = (x, l) => `<rect x="${x}" y="12" width="${l}" height="16" rx="4" fill="${top}"/><rect x="${x + l - 7}" y="14" width="4" height="12" rx="1.500" fill="${gun}"/>`;
    const stack = x => `<circle cx="${x}" cy="20" r="5" fill="${out}"/><circle cx="${x}" cy="20" r="3" fill="${sunk ? gun : '#EA4F3B'}"/>`;
    const jet = (x, y) => `<path d="M${x} ${y - 1.200}h5l3-4h2l-1 4h3l2 1.200-2 1.200h-3l1 4h-2l-3-4h-5Z" fill="${top}"/>`;
    const more = len === 5 ? `<path d="M14 20H${w - 22}" stroke="${line}" stroke-width="2.200" stroke-dasharray="9 7"/>${jet(24, 14)}${jet(48, 26)}${jet(76, 14)}<rect x="104" y="10.500" width="30" height="8" rx="2.500" fill="${top}"/><circle cx="112" cy="14.500" r="2.400" fill="${sunk ? gun : '#EA4F3B'}"/>${jet(146, 26)}`
      : len === 4 ? `${turret(24, -1)}${bridge(52, 28)}${stack(46)}${turret(94)}${turret(121)}` : len === 3 ? `${turret(22, -1)}${bridge(44, 24)}${stack(38)}${turret(82)}` : `${bridge(24, 18)}${stack(17)}<path d="M50 20h10" stroke="${out}" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="20" r="4.500" fill="${gun}"/>`;
    return `${sunk ? '' : `<path d="${body(0, 0)}" fill="none" stroke="#fff" stroke-width="7" opacity=".28"/>`}<path d="${body(0, 0)}" fill="${out}"/><path d="${body(1.8, 0)}" fill="${side}"/><path d="${body(4.6, 1)}" fill="${deck}"/>${more}`;
  }
  const shipAt = (x, n, cls, i) => { const down = cls.includes('down'), c = x.at % n, r = Math.floor(x.at / n); return `<g class="sh-ship ${cls}" data-s="${i}" transform="translate(${c * Z} ${r * Z})${x.v ? ` translate(${Z} 0) rotate(90)` : ''}"><rect width="${x.len * Z}" height="${Z}" fill="transparent"/><g>${hull(x.len, down)}</g></g>`; };
  const mid = (k, n) => [(k % n) * Z + Z / 2, Math.floor(k / n) * Z + Z / 2];
  const FIRE = '<path d="M0-15C3-8 11-5 11 4A11 11 0 0 1-11 4C-11-1-7-3-6-8-3-7-1-10 0-15Z" fill="#FF7A2F"/><path d="M0-4C2 0 6 1 6 6A6 6 0 0 1-6 6C-6 2-2 1 0-4Z" fill="#FFD84A"/>';
  const PEG = '<circle r="5.500" fill="#EAF6FF"/><circle r="11" fill="none" stroke="#EAF6FF" stroke-width="2.500" opacity=".45"/>';
  const label = (k, n) => `${String.fromCharCode(65 + (k % n))}${Math.floor(k / n) + 1}`;
  const BOOM = `${window.BLArt.burst(0, 0, 34, 11, 0.55, '#FF7A2F')}${window.BLArt.burst(0, 0, 21, 9, 0.55, '#FFE27A')}`;
  const bits = (n, r, f) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.3; return `<circle class="sh-bit" r="${3 + (i % 3)}" fill="${f}" style="--x:${(Math.cos(a) * r).toFixed(0)}px;--y:${(Math.sin(a) * r).toFixed(0)}px"/>`; }).join('');

  // o: { ships: [[ship, class]], shots: [[square, hit]], aim, open }
  function draw(svg, n, o) {
    const L = n * Z, [deep, light, ink] = o.scan ? ['#0B3357', '#0F3E68', '#4FC3F7'] : ['#1D7FC2', '#2489CD', '#BFE8FF'];
    const waves = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => ((r + c) % 2 ? `<rect x="${c * Z}" y="${r * Z}" width="${Z}" height="${Z}"/>` : '')).join('')).join('');
    const extra = o.scan ? [0.17, 0.33, 0.49].map(q => `<circle cx="${L / 2}" cy="${L / 2}" r="${(L * q).toFixed(0)}"/>`).join('') : Array.from({ length: n * 2 }, (_, i) => { const x = ((i * 137) % (n * 10)) * 4, y = ((i * 89 + 23) % (n * 10)) * 4; return `<path d="M${x} ${y}q5-5 10 0t10 0"/>`; }).join('');
    const names = Array.from({ length: n }, (_, i) => `<text x="${i * Z + 6}" y="13">${String.fromCharCode(65 + i)}</text>${i ? `<text x="6" y="${i * Z + 13}">${i + 1}</text>` : ''}`).join('');
    const lines = Array.from({ length: n - 1 }, (_, i) => `M${(i + 1) * Z} 0V${n * Z}M0 ${(i + 1) * Z}H${n * Z}`).join('');
    const [ax, ay] = o.aim == null ? [0, 0] : mid(o.aim, n);
    const html = `<rect width="${L}" height="${L}" fill="${deep}"/><g fill="${light}">${waves}</g><g fill="none" stroke="${ink}" stroke-width="2.500" stroke-linecap="round" opacity="${o.scan ? 0.2 : 0.3}">${extra}</g><path d="${lines}" stroke="${ink}" stroke-width="1" opacity=".22"/>${o.tiny ? '' : `<g class="sh-names" fill="${ink}">${names}</g>`}
      ${o.ships.map(([x, cls], i) => shipAt(x, n, cls, i)).join('')}
      ${o.shots.map(([k, hit]) => { const [x, y] = mid(k, n); return `<g transform="translate(${x} ${y})">${hit ? `<g class="sh-fire" style="--d:${(k % 7) * -0.13}s">${FIRE}</g>` : PEG}</g>`; }).join('')}
      ${o.aim == null ? '' : `<g class="sh-aim" transform="translate(${ax} ${ay})"><path d="M${-ax} 0H${n * Z - ax}M0 ${-ay}V${n * Z - ay}" stroke="#FFCC3E" stroke-width="2" opacity=".5"/><circle r="17" fill="rgba(255,204,62,.25)" stroke="#FFCC3E" stroke-width="4"/><path d="M0-23V-11M0 11V23M-23 0H-11M11 0H23" stroke="#FFCC3E" stroke-width="4" stroke-linecap="round"/></g>`}<g class="sh-fx"></g>`;
    if (svg.dataset.html === html) return;
    svg.setAttribute('viewBox', `0 0 ${n * Z} ${n * Z}`);
    svg.innerHTML = html;
    svg.dataset.html = html;
  }
  const row = (fleet, gone) => fleet.map((len, i) => `<svg class="${gone[i] ? 'gone' : ''}" viewBox="0 0 ${len * Z} ${Z}" style="--l:${len}" role="img" aria-label="${G.NAMES[len]}${gone[i] ? ', sunk' : ''}">${hull(len, gone[i])}${gone[i] ? `<path d="M6 20H${len * Z - 6}" stroke="#FF7A2F" stroke-width="7" stroke-linecap="round"/>` : ''}</svg>`).join('');

  window.BLViews.ships = {
    hull: len => `<svg viewBox="0 0 ${len * Z} ${Z}" aria-hidden="true">${hull(len)}</svg>`,
    mark: hit => `<svg viewBox="-20 -20 40 40" aria-hidden="true"><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#0F3E68"/>${hit ? FIRE : PEG}</svg>`,
    mount(el, ctx) {
      const tv = ctx.mode === 'tv';
      el.innerHTML = `
        <div class="sh${tv ? ' tv' : ''}">
          <div class="sh-seas">
            <div class="sh-box big"><svg class="sh-sea" data-b="0"></svg><i class="sh-sweep"></i><p class="sh-flag" hidden></p></div>
            <div class="sh-side"><div class="sh-box small"><svg class="sh-sea" data-b="1"></svg><p class="sh-flag" hidden></p></div><div class="sh-left"></div></div>
          </div>
          <div class="sh-panel"><p class="sh-msg" role="status"><b></b><span></span></p><div class="sh-btns"></div></div>
          <div class="sh-cover" hidden><span></span><h2></h2><p></p><button type="button" class="btn big gold" data-a="mine"></button></div>
        </div>`;
      const q = s => el.querySelector(s), root = q('.sh'), seas = [...el.querySelectorAll('.sh-sea')], boxes = [...el.querySelectorAll('.sh-box')], left = q('.sh-left'), msg = q('.sh-msg'), btns = q('.sh-btns'), cover = q('.sh-cover'), panel = q('.sh-panel');
      let snap = null, front = 0, shown = null, gameId = null, busy = false, dead = false, aim = null, plan = null, drag = null, sending = 0, holder = '', holdTill = 0, ended = false, turnFor = '', timers = [], target = null;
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

      // The big sea is the one being fired at: theirs on your turn, yours on theirs.
      const bigSea = () => (target != null ? target : !G.ready(st()) || (st().winner == null && st().turn !== front) ? front : 1 - front);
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
        let big, small, fleet = 18;
        if (tv) big = small = Math.min(H, (w - 60) / 2);
        else if (wide) {
          fleet = Math.max(7, Math.min(18, h / 26));
          big = Math.min(h - 18, w * 0.46);
          small = Math.min(w * 0.64 - big - 34, h - 5 * (fleet + 5) - 50, 270);
        } else if (one) { big = Math.min(w - 20, H); small = 0; }
        else {
          const low = Math.max(84, Math.min(w * 0.46, H * 0.28));
          big = Math.min(w - 20, H - low - 18);
          small = Math.max(low, Math.min(H - big - 18, w * 0.5));
          fleet = Math.max(7, Math.min(18, (small - 26) / 5 - 5));
        }
        root.style.setProperty('--fl', `${fleet.toFixed(1)}px`);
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
          [0, 1].forEach(i => { draw(seas[i], z, Object.assign(sea(i, over && !busy), { scan: true })); boxes[i].classList.toggle('hot', G.ready(s) && !over && (target != null ? target : 1 - s.turn) === i); });
          say(!G.ready(s) ? 'Hide your ships on your phone' : over ? '' : said || `${nm(s.turn)} is aiming`, '');
        } else if (place) {
          drawPlan();
          say('Hide your ships', 'Drag to move them. Tap one to turn it.');
        } else {
          const big = bigSea(), e = sea(them, over && !busy), m = sea(front, !hide), theirs = { ships: hide ? [] : e.ships, shots: e.shots, aim: firing() ? aim : null, scan: true };
          if (root.dataset.big !== String(big)) { root.dataset.big = big; boxes[0].classList.remove('swap'); void boxes[0].offsetWidth; boxes[0].classList.add('swap'); }
          draw(seas[0], z, big === them ? theirs : m);
          draw(seas[1], z, Object.assign({}, big === them ? m : theirs, { tiny: true, aim: null }));
          root.classList.toggle('scan', big === them && !over);
          root.classList.toggle('home', big === front);
          put(left, `<p>${over ? '' : `${esc(them0)}’s fleet`}</p>${row(G.sea(s).fleet, G.ready(s) ? e.down : [])}`);
          const go = firing();
          say(said || (!G.ready(s) ? 'Your fleet’s hidden' : over ? '' : go ? (aim == null ? 'Pick a square' : `Aiming at ${label(aim, z)}`) : `${nm(s.turn)} is aiming`),
            said ? '' : !G.ready(s) ? `Waiting for ${them0} to finish.` : over ? '' : go ? (aim == null ? `Somewhere in there is ${them0}’s fleet.` : 'Tap it again to fire, or pick another.') : 'This is your sea. Hold on tight.');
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
        const s = st(), owner = 1 - p, z = n(), b = tv ? owner : 0, svg = seas[b], [x, y] = mid(k, z);
        target = owner;
        said = `${!tv && !ctx.local && p === front ? 'You fire' : `${nm(p)} fires`} at ${label(k, z)}…`;
        paint();
        const fx = svg.querySelector('.sh-fx');
        fx.innerHTML = `<g transform="translate(${x} ${y})"><circle r="15" fill="none" stroke="#FFCC3E" stroke-width="3" stroke-dasharray="7 5"/><circle class="sh-shell" r="8" fill="#10192F" stroke="#FFCC3E" stroke-width="3"/></g>`;
        sfx('sweep');
        await wait(430);
        if (dead) return;
        const was = sea(owner, false).down.filter(Boolean).length, hit = G.isHit(s, p, k);
        shown[p].push(k);
        const down = sea(owner, false).down, sank = down.filter(Boolean).length > was, ship = sank ? s.fleets[owner].find((q, i) => down[i] && G.cells(q, z).includes(k)) : null;
        said = sank ? `${G.NAMES[ship.len]} sunk!` : hit ? 'Hit!' : 'Splash. Nothing there.';
        paint();
        const now = svg.querySelector('.sh-fx');
        now.innerHTML = `<g transform="translate(${x} ${y})"><circle class="sh-ring${hit ? ' hot' : ''}" r="12" fill="none" stroke-width="6"/>${hit ? `<g class="sh-boom">${BOOM}</g>${bits(9, 46, '#FFCC3E')}` : `<circle class="sh-ring late" r="8" fill="none" stroke-width="4"/>${bits(8, 26, '#EAF6FF')}`}</g>`;
        sfx(sank ? 'boom' : hit ? 'bust' : 'drop');
        if (hit && !tv && !ctx.local && owner === front) BL.buzz(sank ? [120, 60, 120] : 60);
        if (hit) {
          const f = boxes[b].querySelector('.sh-flag');
          f.textContent = sank ? `${G.NAMES[ship.len]} sunk!` : 'Hit!'; f.className = `sh-flag${sank ? ' big' : ''}`; f.hidden = false;
          timers.push(setTimeout(() => { f.hidden = true; }, sank ? 1300 : 650));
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
        target = null;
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
