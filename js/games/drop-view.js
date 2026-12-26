/* Last Drop's table: a bar with two upside-down bottles over two glasses. Yours is on the
   left. Hold the button to pour (it can't be poured back), then lock it in. The other side
   stays under wraps until both pours are in, then the covers lift together. Nobody sees
   how many ml anyone poured until the game is over, so you have to judge by eye what the
   other bottle has left. Pouring makes no sound on purpose: they could count along.
   The game state only holds the pours. Which reveal you're looking at is up to each screen,
   so someone quick can already be pouring for the next round. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, D = window.BLGames.drop;
  const esc = BL.esc;
  const FLOW = 58;                               // ml a second
  const X = [98, 262];                           // where the two bottles hang
  const SHAKE = 420, LIFT = 560, LOOK = 2700, LAST = 3600;    // ms of each part of a reveal
  const BOTTLE = 'M-40 16Q-40 2-26 2H26Q40 2 40 16V92C40 120 13 118 13 138V160H-13V138C-13 118-40 120-40 92Z';
  const INSIDE = 'M-35 18Q-35 7-24 7H24Q35 7 35 18V91C35 116 8 115 8 138V160H-8V138C-8 115-35 116-35 91Z';
  const GLASS = 'M-57 210H57L47 361Q46 372 35 372H-35Q-46 372-47 361Z';
  const HOLLOW = 'M-51 210H51L41.6 359Q41 365 35 365H-35Q-41 365-41.6 359Z';
  const COVER = 'M-61 206Q-61 194-49 194H49Q61 194 61 206L67 372H-67Z';
  const SLEEVE = 'M-47 14Q-47-4-30-4H30Q47-4 47 14V97C47 128 21 122 21 148H-21C-21 122-47 128-47 97Z';
  const WAVE = `M-130 0${'q10-3.4 20 0t20 0'.repeat(7)}`;

  // Where the water comes up to, going by the real shape of the bottle and the glass.
  function bottleY(ml) {
    const a = ml * 18.9;
    if (a <= 0) return 162;
    if (a <= 468) return 156 - a / 26;
    if (a <= 2906) return 138 - (-26 + Math.sqrt(676 + 2.348 * (a - 468))) / 1.174;
    return 92 - (a - 2906) / 80;
  }
  const glassY = ml => (ml <= 0 ? 380 : 366 - (-90 + Math.sqrt(8100 + 18.28 * ml)) / 0.1316);
  let made = 0;

  // The picture. seats: whose bottle hangs on the left and on the right.
  function scene(svg, seats, pieces, names) {
    const id = `dr${++made}`;
    const token = (seat, size, y, plain) => `<g class="dr-tok" transform="translate(${-size / 2} ${y - size / 2}) scale(${size / 40})"><path d="${UI.shape(pieces[seat])}" fill="${plain ? '#FFFFFF' : UI.color(pieces[seat])}"/><text x="20" y="20">${esc(UI.first(names[seat]))}</text></g>`;
    const water = clip => `<g clip-path="url(#${clip})"><g class="dr-lv"><g class="dr-wave"><path d="${WAVE}V200H-130Z" fill="url(#${id}w)"/><path d="${WAVE}" fill="none" stroke="#E9FCFF" stroke-width="4"/></g><g class="dr-bub">${[[-9, 0], [7, 0.25], [-1, 0.5], [12, 0.7]].map(([x, d], i) => `<circle cx="${x}" cy="0" r="${3 + (i % 3)}" style="animation-delay:-${d}s"/>`).join('')}</g></g></g>`;
    svg.setAttribute('viewBox', '0 -12 360 416');
    svg.innerHTML = `<defs>
        <linearGradient id="${id}w" x2="0" y2="1"><stop stop-color="#8CEBFF"/><stop offset="0.55" stop-color="#2FA9F7"/><stop offset="1" stop-color="#1B7FE0"/></linearGradient>
        <clipPath id="${id}b"><path d="${INSIDE}"/></clipPath><clipPath id="${id}g"><path d="${HOLLOW}"/></clipPath>
        <clipPath id="${id}u"><rect x="-80" y="172" width="160" height="210"/></clipPath></defs>
      ${seats.map((seat, i) => `<g transform="translate(${X[i]})" class="dr-side">
        <path d="${BOTTLE}" fill="#FFFFFF" fill-opacity="0.3"/>
        <g class="dr-bottle">${water(id + 'b')}</g>
        <path d="M-27 18V88" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="7" stroke-linecap="round"/>
        <g class="dr-sleeve"><path d="${SLEEVE}" fill="${UI.color(pieces[seat])}"/><path d="M-47 24H47M-47 98H47" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="9"/><text y="61">?</text></g>
      </g>`).join('')}
      <path d="M-900 144H1260V166H-900Z" fill="#FFE2AE"/><path d="M-900 164H1260V174H-900Z" fill="#D7A65C"/>
      ${seats.map((seat, i) => `<g transform="translate(${X[i]})" class="dr-side">
        <path d="M-13 174H13L7.5 192H-7.5Z" fill="#FFCC3E"/><path d="M-13 174H13L12 178H-12Z" fill="#C38A00"/>
        <rect class="dr-stream" x="-5" y="190" width="10" height="0" rx="5" fill="#8CEBFF"/><circle class="dr-drip" cy="196" r="5" fill="#8CEBFF"/>
        <path d="${GLASS}" fill="#FFFFFF" fill-opacity="0.28"/>
        <g class="dr-glass">${water(id + 'g')}<g class="dr-splash"><circle cx="-10" r="4"/><circle cx="9" r="3"/><circle cx="1" r="3.5"/></g></g>
        <path d="M-41 226L-34 342" stroke="#FFFFFF" stroke-opacity="0.42" stroke-width="7" stroke-linecap="round"/>
        <path class="dr-least" d="M26 ${glassY(D.MIN).toFixed(1)}H52" stroke="#FFCC3E" stroke-width="6" stroke-linecap="round"/>
        <g clip-path="url(#${id}u)"><g class="dr-cover"><g><path d="${COVER}" fill="${UI.color(pieces[seat])}"/><path d="M-65.6 348H65.6L67 372H-67Z" fill="#0C1A3E" fill-opacity="0.2"/>${token(seat, 62, 256, true)}<text class="dr-state" y="321"></text></g></g></g>
      </g>`).join('')}
      <path d="M-900 372H1260V388H-900Z" fill="#FFE2AE"/><path d="M-900 387H1260V396H-900Z" fill="#D7A65C"/><path d="M-900 396H1260V1400H-900Z" fill="#063B4A"/>
      <path class="dr-mark" stroke="#FFFFFF" stroke-width="4" stroke-dasharray="1 11" stroke-linecap="round"/>
      ${seats.map((seat, i) => `<g transform="translate(${X[i]} 236)"><g class="dr-plus"><circle r="29" fill="#FFCC3E"/><text y="-1">+1</text></g></g>`).join('')}`;
    const all = svg.querySelectorAll('.dr-side'), pluses = svg.querySelectorAll('.dr-plus'), mark = svg.querySelector('.dr-mark');
    const parts = seats.map((x, i) => ({ top: all[i], low: all[i + 2], q: c => all[i].querySelector(c) || all[i + 2].querySelector(c) }));
    return {
      // o: ml in the glass, left in the bottle, what hides them, and the words on the cover.
      side(i, o) {
        const p = parts[i], y = glassY(o.ml);
        p.q('.dr-bottle .dr-lv').style.transform = `translateY(${bottleY(o.left).toFixed(1)}px)`;
        p.q('.dr-glass .dr-lv').style.transform = `translateY(${y.toFixed(1)}px)`;
        p.q('.dr-splash').style.transform = `translateY(${Math.min(364, y).toFixed(1)}px)`;
        p.q('.dr-stream').setAttribute('height', o.on ? Math.max(0, Math.min(y, 366) - 186).toFixed(1) : 0);
        p.top.classList.toggle('on', !!o.on);
        p.low.classList.toggle('on', !!o.on);
        p.q('.dr-sleeve').style.display = o.sleeve ? '' : 'none';
        p.q('.dr-least').style.display = o.least ? '' : 'none';
        p.q('.dr-cover').setAttribute('class', `dr-cover${o.cover === 'up' ? ' up' : o.cover === 'shake' ? ' shake' : o.cover ? '' : ' none'}`);
        const t = p.q('.dr-state');
        if (t.textContent !== (o.text || '')) t.textContent = o.text || '';
      },
      // One last drop after you let go.
      drip(i, ml) {
        const c = parts[i].q('.dr-drip'), to = Math.min(364, glassY(ml)) - 196;
        if (UI.calm() || !c.animate) return;
        c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(2px)', opacity: 1, offset: 0.35 }, { transform: `translateY(${to}px)`, opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.6,0,.9,.6)' });
      },
      // A line at the bigger pour, and the point for whoever poured it (-1: a tie).
      result(ml, win) {
        if (ml) mark.setAttribute('d', `M34 ${glassY(ml).toFixed(1)}H326`);
        mark.classList.toggle('on', !!ml);
        pluses.forEach((g, i) => g.classList.toggle('on', win === i));
      },
    };
  }

  // Every round's pours, once the game is over.
  function recap(s, names, pieces, [a, b]) {
    const n = D.round(s), most = Math.max(...s.pours[0], ...s.pours[1]), t = D.tally(s, n);
    const bar = (seat, ml, won) => `<i class="${won ? 'won' : ''}"><u style="width:${((ml / most) * 100).toFixed(1)}%;background:${UI.color(pieces[seat])}"></u></i>`;
    const rows = Array.from({ length: n }, (_, r) => { const x = s.pours[a][r], y = s.pours[b][r]; return `<li><b>${x}</b>${bar(a, x, x > y)}<em>${r + 1}</em>${bar(b, y, y > x)}<b>${y}</b></li>`; });
    return `<h2>Every pour, in ml</h2><ol style="--n:${n}">${rows.join('')}</ol>${t.bonus >= 0 ? `<p>${esc(names[t.bonus])} had ${t.left[t.bonus]} ml left at the end. That’s 1 more point.</p>` : ''}`;
  }

  const DROP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5C15 7.5 19 11 19 15.5a7 7 0 0 1-14 0C5 11 9 7.5 12 2.5Z"/></svg>';

  window.BLViews.drop = {
    mount(el, ctx) {
      const tv = ctx.mode === 'tv';
      el.innerHTML = `
        <div class="dr">
          <div class="dr-scene"><svg preserveAspectRatio="xMidYMax meet" role="img" aria-label="Two upside-down bottles over two glasses"></svg></div>
          <div class="dr-recap" hidden></div>
          <div class="dr-panel">
            <p class="dr-msg" role="status"><b></b><span></span></p>
            <div class="dr-btns"${tv ? ' hidden' : ''}><button type="button" class="dr-pour">${DROP}<b>Hold to pour</b></button><button type="button" class="btn big gold" data-a="lock">Lock it in</button><button type="button" class="btn big gold" data-a="go"></button></div>
          </div>
        </div>`;
      const q = s => el.querySelector(s), pourBtn = q('.dr-pour'), lockBtn = q('[data-a=lock]'), goBtn = q('[data-a=go]'), msg = q('.dr-msg');
      let snap = null, pic = null, gameId = null, dead = false;
      let seen = 0;                              // reveals this screen has moved past
      let shown = -1, step = 0;                  // the reveal it's in the middle of: 0 shaking, 1 lifting, 2 all out
      let asked = -1;                            // one phone: the reveal both players asked to see
      let holder = '';                           // one phone: who said they have it, and for which round
      let cur = 0, curKey = '', pouring = false, raf = 0, lastT = 0, timers = [], doneAt = 0;

      const st = () => snap.state, me = () => snap.viewer;
      const seats = () => (!ctx.local && me() === 1 ? [1, 0] : [0, 1]);
      const turnKey = () => `${st().id}:${D.round(st())}:${me()}`;
      const canPour = () => snap.canAct && D.canAct(st(), me());
      const leftNow = () => D.leftOf(st(), me()), full = () => Math.min(D.GLASS, leftNow());
      const enough = () => cur >= D.least(leftNow()) - 0.5;
      const last = r => D.over(st()) && r === D.round(st()) - 1;
      const sfx = n => { if (tv || !ctx.quiet()) UI.sfx(n); };
      const later = (fn, ms) => timers.push(setTimeout(() => { if (!dead) fn(); }, ms));
      function phase() {
        const s = st();
        if (seen < D.round(s)) return ctx.local && asked !== seen ? 'ready' : 'show';
        if (D.over(s)) return 'end';
        if (tv) return 'wait';
        if (!canPour()) return D.canAct(s, me()) ? 'closed' : 'wait';
        // On one phone the next pourer takes it first, so nobody sees the other's bottle.
        return ctx.local && holder !== turnKey() && (D.round(s) || me()) ? 'pass' : 'pour';
      }

      // ------------------------------------------------------------ pouring
      function tick(t) {
        if (!pouring) return;
        cur = Math.min(full(), cur + (FLOW * Math.max(0, Math.min(250, t - lastT))) / 1000);
        lastT = t;
        if (cur >= full()) { stop(); BL.buzz(20); return; }
        draw(); hint();
        raf = requestAnimationFrame(tick);
      }
      function startPour() {
        if (pouring || !snap || phase() !== 'pour' || cur >= full()) return;
        pouring = true;
        lastT = performance.now();
        pourBtn.classList.add('on');
        raf = requestAnimationFrame(tick);
      }
      function stop() {
        if (!pouring) return;
        pouring = false;
        cancelAnimationFrame(raf);
        pourBtn.classList.remove('on');
        draw(); hint();
        if (pic) pic.drip(ctx.local ? me() : 0, cur);
      }
      function hint() {
        if (phase() !== 'pour') return;
        lockBtn.disabled = !enough();
        const dry = cur >= leftNow() - 0.5, them = ctx.names[1 - me()] || 'them';
        say(dry ? 'That’s your last drop!' : cur >= D.GLASS - 0.5 ? 'That’s a full glass' : ctx.local ? `${ctx.names[me()]}, pour in secret` : `Pour more than ${them}`,
          dry ? 'Lock it in and the game ends this round.' : !cur ? 'You can’t pour it back, and your bottle has to last.' : enough() ? 'Lock it in, or keep pouring.' : 'At least up to the yellow line.');
      }
      function say(a, b) {
        const [x, y] = [msg.firstElementChild, msg.lastElementChild];
        if (x.textContent !== a) x.textContent = a;
        if (y.textContent !== b) y.textContent = b;
      }
      function lock() {
        if (!snap || phase() !== 'pour' || !enough()) return;
        stop();
        const pour = D.amount(leftNow(), Math.max(cur, D.least(leftNow())));
        sfx('lock');
        BL.buzz(15);
        Promise.resolve(ctx.send({ pour, round: D.round(st()) })).then(e => { if (e) ctx.toast(e); });
      }
      lockBtn.addEventListener('click', lock);
      goBtn.addEventListener('click', () => {
        if (!snap) return;
        const ph = phase();
        if (ph === 'pass') { holder = turnKey(); sfx('tap'); } else if (ph === 'ready') asked = seen; else if (ph === 'show' && step === 2) { sfx('tap'); next(); return; } else return;
        paint();
      });
      pourBtn.addEventListener('pointerdown', e => { if (!e.button) { e.preventDefault(); startPour(); } });
      pourBtn.addEventListener('contextmenu', e => e.preventDefault());
      pourBtn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); startPour(); } });
      const ends = ['pointerup', 'pointercancel', 'blur', 'keyup'];
      ends.forEach(ev => window.addEventListener(ev, stop));
      document.addEventListener('visibilitychange', stop);

      // ------------------------------------------------------------- reveals
      // The covers rattle, go up together, and then you find out.
      function reveal() {
        const r = shown = seen, quick = UI.calm() || document.hidden;
        timers.forEach(clearTimeout);
        timers = [];
        step = 0;
        doneAt = Date.now() + (quick ? 0 : SHAKE + LIFT) + LAST;
        const all = () => {
          if (shown !== r || seen !== r) return;
          step = 2;
          const s = st(), [x, y] = [s.pours[0][r], s.pours[1][r]], mine = !tv && !ctx.local ? (x === y ? 0 : (x > y ? 0 : 1) === me() ? 1 : -1) : 0;
          sfx(x === y ? 'tick' : mine < 0 ? 'bad' : mine > 0 ? 'good' : 'nice');
          if (mine > 0) BL.buzz(25);
          paint();
          // The TV moves on by itself, and so does the last round, to the result.
          if (tv ? !last(r) : last(r)) later(() => { if (seen === r) next(); }, tv ? LOOK : LAST);
        };
        if (quick) { all(); return; }
        sfx('lock');
        later(() => { if (shown === r) { step = 1; sfx('sweep'); paint(); } }, SHAKE);
        later(all, SHAKE + LIFT);
      }
      function next() {
        seen++;
        if (tv) paint(); else ctx.redraw();
      }

      function draw() {
        const s = st(), ph = phase(), order = seats();
        let big = 0, win = -1;
        order.forEach((seat, i) => {
          const mine = !tv && !ctx.local && i === 0;
          if (ph === 'show' || ph === 'ready') {
            const ml = s.pours[seat][seen], other = s.pours[1 - seat][seen], up = ph === 'show' && step > 0;
            if (ph === 'show' && step === 2) { big = Math.max(big, ml); if (ml > other) win = i; }
            pic.side(i, { ml, left: D.tally(s, seen + 1).left[seat], sleeve: !mine, cover: up ? 'up' : ph === 'show' && !mine ? 'shake' : mine ? '' : 'on', text: 'Locked in' });
            return;
          }
          const r = D.round(s), locked = s.pours[seat].length > r, on = ph === 'pour' && seat === me(), see = on || mine;
          pic.side(i, {
            ml: on ? cur : locked ? s.pours[seat][r] : 0,
            left: D.leftOf(s, seat) - (on ? cur : 0),
            sleeve: !see, cover: see ? '' : 'on', on: on && pouring, least: on,
            text: locked ? 'Locked in' : ctx.local ? 'Secret' : ph === 'closed' ? '' : 'Pouring…',
          });
        });
        pic.result(big, win);
        el.firstElementChild.classList.toggle('pouring', pouring);
      }

      function paint() {
        if (!snap || dead) return;
        const s = st(), n = ctx.names, order = seats();
        if (!pic) pic = scene(q('.dr-scene svg'), order, ctx.pieces, n);
        let ph = phase();
        if (ph === 'show' && shown !== seen) { reveal(); ph = phase(); if (step === 2) return; }
        const out = ph === 'show' && step === 2, t = D.tally(s, out ? seen + 1 : seen), pts = ph === 'end' ? D.score(s) : t.points;
        const who = i => (!tv && !ctx.local && i === me() ? 'You' : n[i]);
        ctx.tags([0, 1].map(i => ({ score: pts[i] })));
        ctx.title(ph === 'end' ? null : last(seen) && ph === 'show' ? 'Last round' : `Round ${seen + 1}`);
        q('.dr-scene').hidden = ph === 'end' && !tv;
        const rec = q('.dr-recap');
        rec.hidden = ph !== 'end' || tv;
        if (!rec.hidden && !rec.firstElementChild) rec.innerHTML = recap(s, n, ctx.pieces, order);
        if (ph === 'end') { q('.dr-panel').hidden = !tv; if (!tv) return; }
        q('.dr-panel').hidden = false;
        draw();

        let go = '';
        if (ph === 'pass') { say(`Pass the phone to ${n[me()]}`, me() ? `${n[0]}’s pour is under the cover.` : 'Then pour for the next round in secret.'); go = `I’m ${n[me()]}`; }
        else if (ph === 'ready') { say('You’ve both locked in', 'Put the phone where you can both see it.'); go = 'Lift the covers'; }
        else if (ph === 'wait') say(tv ? 'Pour more than they do' : 'Locked in', tv ? 'Hold the button on your phone, then lock it in.' : `Waiting for ${n[1 - me()]} to pour.`);
        else if (ph === 'closed') say('', '');
        else if (ph === 'show') {
          if (!out) say('And the bigger pour is…', '');
          else {
            const [x, y] = [s.pours[0][seen], s.pours[1][seen]], w = x === y ? -1 : x > y ? 0 : 1, dry = [0, 1].filter(i => t.left[i] <= 0);
            const pt = i => (who(i) === 'You' ? 'you get' : `${n[i]} gets`);
            say(w < 0 ? 'Exactly the same. No point!' : `${who(w)} poured more${who(w) === 'You' ? '!' : ''}`,
              dry.length === 2 ? 'Both bottles are empty!' : dry.length ? `${who(dry[0]) === 'You' ? 'Your' : `${n[dry[0]]}’s`} bottle is empty, so ${pt(1 - dry[0])} 1 more point.` : tv ? '' : 'Both bottles still have water in them.');
            go = last(seen) ? 'See who won' : 'Next round';
          }
        }
        pourBtn.hidden = lockBtn.hidden = ph !== 'pour';
        goBtn.hidden = ph === 'pour';
        goBtn.style.visibility = go ? '' : 'hidden';
        if (go) goBtn.textContent = go;
        hint();
      }

      return {
        // The TV shows every reveal it still has coming before the result.
        holdMs: () => Math.max(1700, (D.round(st()) - 1 - seen) * (SHAKE + LIFT + LOOK) + (doneAt > Date.now() ? doneAt - Date.now() : SHAKE + LIFT + LAST)),
        render(sn) {
          snap = sn;
          const s = st(), r = D.round(s);
          if (gameId !== s.id) {
            // Coming back to a game starts at the latest reveal, unless you've poured since.
            const back = gameId === null && r > 0;
            gameId = s.id; asked = shown = -1; step = 0; holder = ''; seen = 0;
            if (back) {
              seen = D.over(s) || (!tv && s.pours[ctx.local ? 0 : me()].length > r) ? r : r - 1;
              if (tv && D.over(s)) seen = r - 1;
              if (seen < r) { asked = shown = seen; step = 2; }
            }
          }
          if (!tv && curKey !== turnKey()) { stop(); cur = 0; curKey = turnKey(); }
          if (pouring && !canPour()) stop();
          paint();
        },
        // The result waits until you've seen the last reveal.
        holdResult: () => !!snap && D.over(st()) && seen < D.round(st()),
        destroy() {
          dead = true; pouring = false;
          cancelAnimationFrame(raf);
          timers.forEach(clearTimeout);
          ends.forEach(ev => window.removeEventListener(ev, stop));
          document.removeEventListener('visibilitychange', stop);
        },
      };
    },
  };
})();
