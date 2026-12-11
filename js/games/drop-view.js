/* Last Drop screen: two upside-down bottles over two glasses. Hold the button to pour
   (it can't be poured back), lock it in, and the striped covers slide away once both
   pours are in. Your own glass is on the left. The amounts stay off the screen until
   the game is over, so you have to judge what the other bottle has left.
   The game state only holds the pours; which reveal you're looking at is up to each
   phone, so a partner can pour for the next round while you're still on this one. */
(() => {
  'use strict';
  const V = window.BLViews, BL = window.BL, D = window.BLGames.drop, esc = BL.esc;
  const FLOW = 58;                               // ml a second
  const X = [95, 265];                           // where the two bottles stand
  const BOTTLE = 'M-30 16Q-30 6-20 6H20Q30 6 30 16V96C30 114 9 112 9 126V138H-9V126C-9 112-30 114-30 96Z';
  const GLASS = 'M-50 168L-43 318Q-42 326-34 326H34Q42 326 43 318L50 168Z';
  const glassY = ml => 320 - (ml / D.GLASS) * 142;
  const bottleY = l => (l <= 0 ? 150 : l < 25 ? 138 - (l / 25) * 34 : 104 - ((l - 25) / (D.FULL - 25)) * 88);
  const sound = k => V.moreless.sound(k);
  let made = 0;

  // The picture, shared by phones and the TV.
  function scene(svg) {
    const id = `ld${++made}`, INK = 'var(--ld-ink)';
    svg.setAttribute('viewBox', '0 0 360 328');
    svg.innerHTML = `<defs>
      <linearGradient id="${id}w" x2="0" y2="1"><stop stop-color="#49beff"/><stop offset="1" stop-color="#1257e6"/></linearGradient>
      <clipPath id="${id}b"><path d="${BOTTLE}"/></clipPath><clipPath id="${id}g"><path d="${GLASS}"/></clipPath>
      <pattern id="${id}s" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#ff4f4a"/><rect width="11" height="22" fill="#e93a3c"/></pattern></defs>
      <circle cx="180" cy="150" r="150" fill="#ffd85c"/>${X.map((x, i) => `
      <g transform="translate(${x})" class="ld-side ${i ? 'right' : 'left'}">
        <path d="${BOTTLE}" fill="#fff" fill-opacity=".55"/>
        <g clip-path="url(#${id}b)"><rect class="bw" x="-32" width="64" height="140" fill="url(#${id}w)"/><rect x="-22" y="10" width="8" height="94" rx="4" fill="#fff" opacity=".45"/></g>
        <path d="${BOTTLE}" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
        <g class="sleeve"><rect x="-36" y="0" width="72" height="112" rx="10" fill="url(#${id}s)" stroke="${INK}" stroke-width="4"/><text y="74" font-size="48" fill="#fff">?</text></g>
        <rect x="-13" y="134" width="26" height="13" rx="4" fill="${INK}"/>
        <rect class="stream" x="-4" y="146" width="8" height="0" rx="4" fill="#49beff"/>
        <path d="${GLASS}" fill="#fff" fill-opacity=".5"/>
        <g clip-path="url(#${id}g)"><rect class="gw" x="-52" width="104" height="170" fill="url(#${id}w)"/><rect class="gs" x="-52" width="104" height="5" fill="#b5e6ff"/><rect x="-37" y="176" width="8" height="134" rx="4" fill="#fff" opacity=".4"/></g>
        <path d="${GLASS}" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
        <path class="least" d="M28 ${glassY(D.MIN).toFixed(1)}H46" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
        <text class="plus late" y="308" font-size="38" fill="#fff" stroke="${INK}" stroke-width="7" paint-order="stroke" stroke-linejoin="round">+1</text>
        <g class="cover"><rect x="-60" y="156" width="120" height="172" rx="10" fill="url(#${id}s)" stroke="${INK}" stroke-width="4"/><text class="tag" y="252" font-size="22" fill="#fff"></text></g>
      </g>`).join('')}<path class="mark late" stroke="${INK}" stroke-width="3" stroke-dasharray="7 6"/>`;
    const sides = Array.from(svg.querySelectorAll('.ld-side')).map(g => c => g.querySelector('.' + c));
    const mark = svg.querySelector('.mark');
    return {
      // o: ml in the glass, left in the bottle, sleeve/cover hide them, text on the cover
      side(i, o) {
        const q = sides[i], y = o.ml > 0 ? glassY(o.ml) : 340;
        q('bw').setAttribute('y', bottleY(o.sleeve && o.left > 0 ? 100 : o.left));
        q('gw').setAttribute('y', y); q('gs').setAttribute('y', y);
        q('stream').setAttribute('height', o.stream ? Math.max(0, Math.min(y, 324) - 144) : 0);
        q('sleeve').style.display = o.sleeve ? '' : 'none';
        q('least').style.display = o.least ? '' : 'none';
        q('cover').classList.toggle('off', !o.cover);
        q('tag').textContent = o.text || '';
      },
      // The dashed line at the bigger pour, and +1 over the winner (-1 for a tie).
      result(ml, win) {
        if (ml) mark.setAttribute('d', `M40 ${glassY(ml)}H320`);
        mark.classList.toggle('on', !!ml);
        sides.forEach((q, i) => q('plus').classList.toggle('on', win === i));
      },
    };
  }

  // Every round's pours as bars, once the game is over. a and b are seats.
  function recap(s, n, a, b) {
    const most = Math.max(...s.pours[0], ...s.pours[1]), rows = D.round(s);
    const bar = (ml, won) => `<span class="t"><i class="${won ? 'w' : ''}" style="width:${(ml / most) * 100}%"></i></span>`;
    return `<div class="ld-rw ld-rh"><span></span><b>${esc(n[a])}</b><span></span><b>${esc(n[b])}</b><span class="r">ml</span></div>${
      Array.from({ length: rows }, (_, r) => {
        const x = s.pours[a][r], y = s.pours[b][r];
        return `<div class="ld-rw"><span>${x}</span>${bar(x, x > y)}<em>${r + 1}</em>${bar(y, y > x)}<span class="r">${y}</span></div>`;
      }).join('')}`;
  }

  V.drop = {
    scene, recap, sound,
    mount(el, ctx) {
      el.innerHTML = `
        <div class="ld">
          <div class="ld-score" aria-live="polite"><div><b></b><strong></strong></div><span></span><div><b></b><strong></strong></div></div>
          <div class="ld-wall"><svg class="ld-scene" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Two upside-down bottles above two glasses"></svg></div>
          <div class="ld-recap" hidden></div>
          <div class="ld-panel">
            <p class="ld-msg" aria-live="polite"><b></b><span></span></p>
            <button type="button" class="ld-pour">Hold to pour</button>
            <button type="button" class="btn primary big ld-go"></button>
          </div>
        </div>`;
      const q = s => el.querySelector(s), pic = scene(q('.ld-scene'));
      const pourBtn = q('.ld-pour'), goBtn = q('.ld-go'), msg = q('.ld-msg');
      let snap = null, gameId = null;
      let seenRounds = 0;                        // reveals this phone has moved past
      let uncovered = -1;                        // one phone: the reveal both players asked to see
      let holder = '';                           // one phone: who said they have it, and for which round
      let cur = 0, curKey = '', pouring = false, raf = 0, lastT = 0, sounded = -1;

      const st = () => snap.state;
      const me = () => snap.viewer;
      const seatOf = side => (ctx.local ? side : side ? 1 - snap.viewer : snap.viewer);
      const turnKey = () => `${st().id}:${D.round(st())}:${me()}`;
      const canPour = () => snap.canAct && D.canAct(st(), me());
      function phase() {
        const s = st();
        if (seenRounds < D.round(s)) return ctx.local && uncovered !== seenRounds ? 'cover' : 'reveal';
        if (D.over(s)) return 'end';
        if (!canPour()) return D.canAct(s, me()) ? 'closed' : 'wait';
        // On one phone the next pourer takes it first, so nobody sees the other's bottle.
        return ctx.local && holder !== turnKey() && (D.round(s) || me()) ? 'handoff' : 'pour';
      }
      const leftNow = () => D.leftOf(st(), me());
      const full = () => Math.min(D.GLASS, leftNow());

      function tick(t) {
        if (!pouring) return;
        cur = Math.min(full(), cur + (FLOW * Math.max(0, Math.min(250, t - lastT))) / 1000);
        lastT = t;
        if (cur >= full()) { stop(); return; }
        drawScene(); hint();
        raf = requestAnimationFrame(tick);
      }
      function startPour() {
        if (pouring || !snap || phase() !== 'pour' || cur >= full()) return;
        pouring = true; lastT = performance.now();
        pourBtn.classList.add('on');
        raf = requestAnimationFrame(tick);
      }
      function stop() {
        if (!pouring) return;
        pouring = false; cancelAnimationFrame(raf);
        pourBtn.classList.remove('on');
        drawScene(); hint();
      }
      const ready = () => cur >= D.least(leftNow()) - 0.5;
      function hint() {
        if (phase() !== 'pour') return;
        const left = leftNow();
        goBtn.disabled = !ready();
        msg.querySelector('span').textContent = cur >= left - 0.5 ? 'That’s all your water. Lock it in and the game ends this round.'
          : cur >= D.GLASS - 0.5 ? 'Your glass is full.'
          : ready() ? 'Pour more, or lock it in. You can’t pour it back.' : 'Pour at least up to the small line.';
      }

      goBtn.addEventListener('click', () => {
        if (!snap) return;
        const s = st(), ph = phase();
        if (ph === 'pour') {
          if (!ready()) return;
          stop();
          const pour = D.amount(leftNow(), Math.max(cur, D.least(leftNow())));
          if (!ctx.quiet()) sound('lock');
          Promise.resolve(ctx.send({ pour, round: D.round(s) })).then(e => { if (e) ctx.toast(e); });
          return;
        }
        if (ph === 'handoff') holder = turnKey();
        else if (ph === 'cover') uncovered = seenRounds;
        else if (ph === 'reveal') seenRounds++;
        else return;
        ctx.redraw();
      });
      pourBtn.addEventListener('pointerdown', e => { e.preventDefault(); startPour(); });
      pourBtn.addEventListener('contextmenu', e => e.preventDefault());
      pourBtn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); startPour(); } });
      const ends = ['pointerup', 'pointercancel', 'blur', 'keyup'];
      ends.forEach(ev => window.addEventListener(ev, stop));
      document.addEventListener('visibilitychange', stop);

      function drawScene() {
        const s = st(), ph = phase(), r = ph === 'reveal' ? seenRounds : D.round(s);
        let big = 0, win = -1;
        for (const side of [0, 1]) {
          const seat = seatOf(side), mine = !ctx.local && side === 0;
          if (ph === 'reveal' || ph === 'cover') {
            // Both pours are in: under the covers until everyone's looking.
            const ml = s.pours[seat][seenRounds], other = s.pours[1 - seat][seenRounds], hide = ph === 'cover';
            if (!hide) { big = Math.max(big, ml); if (ml > other) win = side; }
            pic.side(side, { ml: hide ? 0 : ml, left: hide ? 100 : D.tally(s, r + 1).left[seat], sleeve: !mine, cover: hide, text: 'Locked in' });
            continue;
          }
          const locked = s.pours[seat].length > r, on = ph === 'pour' && seat === me(), see = on || mine;
          pic.side(side, {
            ml: on ? cur : mine && locked ? s.pours[seat][r] : 0,
            left: see ? D.leftOf(s, seat) - (on ? cur : 0) : 100,
            sleeve: !see, cover: !see, stream: on && pouring, least: on,
            text: locked ? 'Locked in' : ctx.local ? 'Secret' : ph === 'closed' ? '' : 'Pouring…',
          });
        }
        pic.result(big, win);
      }

      function paint() {
        const s = st(), n = ctx.names, ph = phase(), [a, b] = [seatOf(0), seatOf(1)];
        const t = D.tally(s, ph === 'reveal' ? seenRounds + 1 : seenRounds);
        const pts = ph === 'end' ? D.score(s) : t.points;
        const who = i => (!ctx.local && i === me() ? 'You' : n[i]);
        el.querySelectorAll('.ld-score > div').forEach((box, side) => {
          const seat = seatOf(side);
          box.querySelector('b').textContent = n[seat];
          box.querySelector('strong').textContent = pts[seat];
        });
        q('.ld-score > span').textContent = ph === 'end' ? 'Final' : `Round ${seenRounds + 1}`;
        q('.ld-wall').hidden = ph === 'end';
        q('.ld-recap').hidden = ph !== 'end';
        if (ph === 'end') q('.ld-recap').innerHTML = recap(s, n, a, b);
        else drawScene();

        let head = '', text = '', go = '';
        if (ph === 'pour') { head = ctx.local ? `${n[me()]}, your pour` : ''; go = 'Lock it in'; }
        else if (ph === 'handoff') { head = `Hand the phone to ${n[me()]}`; text = me() ? `${n[0]}’s pour is hidden.` : 'Pour for the next round in secret.'; go = `I’m ${n[me()]}, ready`; }
        else if (ph === 'cover') { head = 'Both locked in'; text = 'Put the phone where you can both see it.'; go = 'Reveal'; }
        else if (ph === 'wait') { head = 'Locked in'; text = `Waiting for ${n[1 - me()]} to pour…`; }
        else if (ph === 'reveal') {
          const x = s.pours[a][seenRounds], y = s.pours[b][seenRounds], w = x > y ? a : y > x ? b : -1;
          const dry = [a, b].filter(i => t.left[i] <= 0);
          head = w < 0 ? 'Exact tie. No point.' : `${who(w)} poured more${who(w) === 'You' ? '!' : ''}`;
          text = dry.length === 2 ? 'Both bottles are dry!' : dry.length ? `${who(dry[0])} ran out of water!` : 'Nobody’s dry yet.';
          go = t.over ? 'See who won' : 'Next round';
          if (sounded !== seenRounds) { sounded = seenRounds; if (!ctx.quiet()) sound(w < 0 ? 'tick' : ctx.local || w === me() ? 'right' : 'wrong'); }
        }
        msg.querySelector('b').textContent = head;
        msg.querySelector('span').textContent = text;
        msg.hidden = ph === 'end' || ph === 'closed';
        pourBtn.hidden = ph !== 'pour';
        goBtn.hidden = !go;
        goBtn.textContent = go;
        goBtn.disabled = false;
        hint();
      }

      return {
        render(sn) {
          snap = sn;
          const s = st(), r = D.round(s);
          if (gameId !== s.id) {
            // Coming back to a game starts at the latest reveal, unless you've poured since.
            const fresh = gameId === null;
            gameId = s.id; uncovered = -1; holder = ''; sounded = -1; seenRounds = 0;
            if (fresh && r) {
              const pouredSince = s.pours[ctx.local ? 0 : me()].length > r;
              seenRounds = D.over(s) || pouredSince ? r : r - 1;
              if (seenRounds < r) sounded = uncovered = seenRounds;
            }
          }
          if (curKey !== turnKey()) { stop(); cur = 0; curKey = turnKey(); }
          if (pouring && !canPour()) stop();
          paint();
        },
        // The result stays hidden until you've seen the last reveal.
        holdResult: () => !!snap && D.over(st()) && seenRounds < D.round(st()),
        destroy() {
          pouring = false; cancelAnimationFrame(raf);
          ends.forEach(ev => window.removeEventListener(ev, stop));
          document.removeEventListener('visibilitychange', stop);
        },
      };
    },
  };
})();
