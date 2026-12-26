/* Crazy Eights' table. Everyone sits around the deck and the pile, you're at the front
   with your cards fanned out, and every card that's played or drawn flies to where it's
   going. The big sign in the middle of the felt is the suit to follow. What just happened
   comes from the game's log and is played one card at a time, on the TV as well.
   Look (eightsLook): card backs, two or four suit colors, and how your hand is sorted. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, E = window.BLGames.eights;
  const esc = BL.esc;

  // ------------------------------------------------------------- the cards
  const GLYPH = {
    S: 'M0-11C3-5.5 11-1.5 11 4.5A5.5 5.5 0 0 1 2 8.2L4 12H-4L-2 8.2A5.5 5.5 0 0 1-11 4.5C-11-1.5-3-5.5 0-11Z',
    H: 'M0 11C-4 6-12 1.5-12-4.5A6.2 6.2 0 0 1 0-6.5A6.2 6.2 0 0 1 12-4.5C12 1.5 4 6 0 11Z',
    D: 'M0-12.5L9.5 0L0 12.5L-9.5 0Z',
    C: 'M0-11.5A5.4 5.4 0 0 1 4.8-3.6A5.4 5.4 0 1 1 1.8 5.2L4 12H-4L-1.8 5.2A5.4 5.4 0 1 1-4.8-3.6A5.4 5.4 0 0 1 0-11.5Z',
  };
  const BACKS = {
    blue: { name: 'Blue', c: '#2457F5', d: '#173DB4' }, coral: { name: 'Coral', c: '#F0502F', d: '#B9331A' }, violet: { name: 'Violet', c: '#7B45E0', d: '#5526B0' },
    gold: { name: 'Gold', c: '#F0B429', d: '#B98100' }, night: { name: 'Night', c: '#22305A', d: '#131C3A' },
  };
  const look = () => { const L = Object.assign({ back: 'blue', four: false, sort: 'suit' }, BL.store.get('eightsLook', {})); if (!BACKS[L.back]) L.back = 'blue'; return L; };
  const rankOf = c => (c[0] === 'T' ? '10' : c[0]);
  const ink = (st, four) => (four ? { S: '#1B2238', H: '#D0321F', D: '#E07A00', C: '#0F7F55' }[st] : 'HD'.includes(st) ? '#D0321F' : '#1B2238');
  const glyph = (st, x, y, k, fill, more = '') => `<path d="${GLYPH[st]}" transform="translate(${x} ${y}) scale(${k})" fill="${fill}" ${more}/>`;
  const suitSvg = (st, fill, cls = '') => `<svg class="${cls}" viewBox="-14 -14 28 28" aria-hidden="true"><path d="${GLYPH[st]}" fill="${fill}"/></svg>`;
  // Jack, queen and king: a hat, a face, and a coat in the suit's color.
  function court(r, col) {
    const face = `<circle cx="37" cy="45" r="9.5" fill="#FFFFFF" stroke="${col}" stroke-width="2"/><circle cx="33.7" cy="44.5" r="1.4" fill="${col}"/><circle cx="40.3" cy="44.5" r="1.4" fill="${col}"/>`;
    const coat = `<path d="M18 79.5C18 66 25 58 37 58S56 66 56 79.5Z" fill="${col}"/>`;
    if (r === 'K') return `${coat}<path d="M31 59l6 7 6-7" fill="none" stroke="#FFCC3E" stroke-width="3" stroke-linejoin="round"/>${face}<path d="M28 47.5c1 9 5 13.5 9 13.5s8-4.5 9-13.5c-3 3-6 3.5-9 3.5s-6-.5-9-3.5Z" fill="${col}"/><path d="M26 36V23l5.5 5.5L37 20l5.5 8.5L48 23v13Z" fill="#FFCC3E" stroke="${col}" stroke-width="1.8" stroke-linejoin="round"/>`;
    if (r === 'Q') return `<path d="M24.5 62C22 44 26 33 37 33s15 11 12.5 29Z" fill="${col}"/>${coat}<circle cx="37" cy="63" r="2.6" fill="#FFCC3E"/>${face}<path d="M34.5 50q2.5 2 5 0" fill="none" stroke="#D0321F" stroke-width="2.2" stroke-linecap="round"/><path d="M27 37c1-6 1-9 0-12l6 4 4-7 4 7 6-4c-1 3-1 6 0 12-6-2.5-14-2.5-20 0Z" fill="#FFCC3E" stroke="${col}" stroke-width="1.8" stroke-linejoin="round"/>`;
    return `<path d="M26.5 54V41h21v13c-3 2-4-1-4-4h-13c0 3-1 6-4 4Z" fill="${col}"/>${coat}${face}<path d="M34.5 50.5h5" stroke="${col}" stroke-width="2" stroke-linecap="round"/><path d="M25 38c0-9 5-13 12-13s12 4 12 13c-7-3-17-3-24 0Z" fill="${col}"/><path d="M45 28c0-6 3-10 9-12-1 7-3 11-7 14Z" fill="#FFCC3E"/>`;
  }
  function face(c, L) {
    const r = c[0], st = c[1], col = ink(st, L.four), corner = `<text x="11" y="15.5" font-size="${r === 'T' ? 18 : 22}" fill="${col}">${rankOf(c)}</text>${glyph(st, 11, 32, 0.6, col)}`;
    if (r === '8') return `<rect x="22" y="5" width="33" height="74" rx="6" fill="#1B2238"/>${['S', 'H', 'D', 'C'].map((x, i) => glyph(x, 38.5, 16.5 + i * 17, 0.56, x === 'S' ? '#FFFFFF' : { H: '#FF7553', D: L.four ? '#FFB627' : '#FF7553', C: L.four ? '#35C97C' : '#FFFFFF' }[x])).join('')}${corner}`;
    if ('JQK'.includes(r)) return court(r, col) + corner;
    return `${glyph(st, 36, r === 'A' ? 46 : 50, r === 'A' ? 1.75 : 1.5, col)}${r === 'A' ? `<text x="36" y="${st === 'S' || st === 'C' ? 49 : 45}" font-size="17" fill="#FFFFFF">A</text>` : ''}${corner}`;
  }
  const cardHtml = (c, L = look()) => `<svg class="e8c" viewBox="0 0 60 84" role="img" aria-label="${E.cardName(c)}"><rect width="60" height="84" rx="8" fill="#FFFFFF"/>${face(c, L)}</svg>`;
  function backHtml(L = look()) {
    const b = BACKS[L.back];
    return `<svg class="e8c" viewBox="0 0 60 84" aria-hidden="true"><rect x="2" y="2" width="56" height="80" rx="7" fill="${b.c}"/><g fill="none" stroke="${b.d}" stroke-width="4">${[11, 22, 33].map(r => `<rect x="${30 - r * 0.8}" y="${42 - r * 0.8}" width="${r * 1.6}" height="${r * 1.6}" rx="3" transform="rotate(45 30 42)"/>`).join('')}</g><path d="M8 0H52A8 8 0 0 1 60 8V76A8 8 0 0 1 52 84H8A8 8 0 0 1 0 76V8A8 8 0 0 1 8 0ZM9.5 4A5.5 5.5 0 0 0 4 9.5V74.5A5.5 5.5 0 0 0 9.5 80H50.5A5.5 5.5 0 0 0 56 74.5V9.5A5.5 5.5 0 0 0 50.5 4Z" fill="#FFFFFF" fill-rule="evenodd"/><path d="M30 26L46 42 30 58 14 42Z" fill="${b.d}"/><text x="30" y="43" font-size="24" fill="#FFFFFF">8</text></svg>`;
  }
  // A steady little tilt for each card, so the pile looks thrown and not stacked.
  const tilt = c => ((c.charCodeAt(0) * 31 + c.charCodeAt(1) * 17) % 19) - 9;
  const RANKS = E.RANKS, SUITS = 'SHCD';
  const sorted = (hand, by) => hand.slice().sort(by === 'rank' ? (a, b) => RANKS.indexOf(a[0]) - RANKS.indexOf(b[0]) || SUITS.indexOf(a[1]) - SUITS.indexOf(b[1]) : (a, b) => SUITS.indexOf(a[1]) - SUITS.indexOf(b[1]) || RANKS.indexOf(a[0]) - RANKS.indexOf(b[0]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const ARROWS = `<svg class="e8-ring" viewBox="0 0 200 200" aria-hidden="true"><g>${[0, 120, 240].map(a => `<g transform="rotate(${a} 100 100)"><path d="M100 8A92 92 0 0 1 172 43"/><path class="tip" d="M178 24L179 52 152 46Z"/></g>`).join('')}</g></svg>`;

  window.BLViews.eights = {
    look, BACKS, cardHtml,
    preview: () => { const L = look(); return `<div class="e8-pre">${['QD', '7C', '8S'].map(c => `<span class="c">${cardHtml(c, L)}</span>`).join('')}<span class="c">${backHtml(L)}</span></div>`; },
    mount(el, ctx) {
      const tv = ctx.mode === 'tv';
      el.innerHTML = `
        <div class="e8${tv ? ' tv' : ''}">
          <div class="e8-table">
            <div class="e8-sign" aria-hidden="true"></div>${ARROWS}
            <div class="e8-seats"></div>
            <div class="e8-mid">
              <button type="button" class="e8-deck" ${tv ? 'tabindex="-1"' : ''}><span class="e8-under"></span><span class="c"></span><em hidden></em></button>
              <div class="e8-pile"></div>
            </div>
            <p class="e8-prompt" role="status"></p>
          </div>
          ${tv ? '' : `<div class="e8-me">
            <div class="e8-row"><span class="l7-tok"></span><p class="e8-say"></p><button type="button" class="btn small e8-sort" data-a="sort"></button></div>
            <div class="e8-hand"></div>
            <div class="e8-act"></div>
            <div class="e8-pick" hidden><p>Which suit next?</p><div></div><button type="button" class="btn small ghost" data-a="keep">Play something else</button></div>
          </div>
          <div class="e8-cover" hidden><span></span><h2></h2><button type="button" class="btn big gold" data-a="reveal">Show my cards</button></div>`}
        </div>`;
      const q = s => el.querySelector(s), root = q('.e8'), table = q('.e8-table'), seatBox = q('.e8-seats'), deck = q('.e8-deck'), pile = q('.e8-pile'), prompt = q('.e8-prompt'), sign = q('.e8-sign');
      const hand = q('.e8-hand'), say = q('.e8-say'), act = q('.e8-act'), pick = q('.e8-pick'), cover = q('.e8-cover');
      let snap = null, shown = null, front = -1, seen = 0, busy = false, dead = false, queue = [], landing = '', hidden = [], eight = null, coverFor = -1, ended = false, holdTill = 0, sending = 0, turnFor = -1, L = look(), said = '';
      const flags = {};
      const sfx = n => { if (tv || !ctx.quiet()) UI.sfx(n); };
      const still = () => dead || document.hidden || UI.calm();
      const wait = ms => new Promise(r => setTimeout(r, still() ? 0 : ms));
      const name = i => ctx.names[i] || snap.state.players[i].name;
      const put = (box, html) => { if (box.dataset.html === html) return false; box.innerHTML = html; box.dataset.html = html; return true; };
      const copy = s => ({ hands: s.hands.map(h => h.slice()), pile: s.discard.slice(-4), suit: s.suit, dir: s.dir || 1, pending: s.pending || 0, stock: s.stock.length });

      // ------------------------------------------------------- where things go
      function layout() {
        const w = table.clientWidth, h = table.clientHeight;
        if (!shown || !w || !h) return;
        const n = shown.hands.length, others = tv ? n : n - 1, wide = w > h * 1.2, few = others <= 2 ? 1.28 : others <= 3 ? 1.12 : 1;
        const u = tv ? clamp(Math.min(w / 880, h / 480), 0.8, 4) * 1.12 : wide ? clamp(Math.min(w / 700, h / 380) * few, 0.72, 1.8) : clamp(Math.min(w / 390, h / 390) * few, 0.76, 1.7);
        const tight = !tv && !wide && others >= 3;
        let cw = tv ? h * 0.2 : Math.min(w * (wide ? 0.13 : tight ? 0.195 : 0.25), h * (wide ? 0.31 : 0.26));
        table.style.setProperty('--u', `${u.toFixed(3)}px`);
        table.classList.toggle('tight', tight);
        table.style.setProperty('--my', tv ? '47%' : wide ? '60%' : others === 1 ? '60%' : '59%');
        Array.from(seatBox.children).forEach((cell, i) => {
          const [x, y] = tv ? UI.ring(i, n) : i === front ? [50, 112] : UI.around((i - front - 1 + n) % n, others, wide);
          cell.style.left = `${x}%`;
          cell.style.top = `${y}%`;
          cell.classList.toggle('front', !tv && i === front);
          // On a phone the piles have to fit between the people at the sides.
          if (tight && i !== front && Math.abs(x - 50) > 25) cw = Math.min(cw, ((Math.abs(x - 50) / 100) * w - cell.children[1].offsetWidth / 2 - 5) / 1.2);
        });
        table.style.setProperty('--cw', `${Math.max(cw, w * 0.13).toFixed(1)}px`);
      }
      // Your cards in a fan. More than fit comfortably go in a second row, or a third.
      function fan() {
        if (tv || !shown) return;
        const cards = Array.from(hand.children), n = cards.length, W = hand.clientWidth, short = window.innerHeight < 480;
        if (!W) return;
        const cw = clamp(Math.min(W * 0.215, window.innerHeight * (short ? 0.19 : 0.125)), 46, 104), ch = cw * 1.4;
        let rows = 1;
        while (rows < 4 && (W - cw) / Math.max(1, Math.ceil(n / rows) - 1) < Math.max(29, cw * 0.4)) rows++;
        const per = Math.ceil(n / rows), step = ch * (rows > 1 ? 0.52 : 0);
        cards.forEach((b, i) => {
          const r = Math.floor(i / per), k = Math.min(per, n - r * per), t = (i % per) - (k - 1) / 2;
          const gap = Math.min(cw * 0.86, (W - cw - 4) / Math.max(1, k - 1)), bend = rows > 1 ? 0.6 : 1;
          b.style.width = `${cw.toFixed(1)}px`;
          b.style.height = `${ch.toFixed(1)}px`;
          b.style.setProperty('--x', `${(W / 2 - cw / 2 + t * gap).toFixed(1)}px`);
          b.style.setProperty('--y', `${(14 + r * step + (t * t * bend * 22) / Math.max(4, per * per / 4)).toFixed(1)}px`);
          b.style.setProperty('--r', `${(t * bend * Math.min(5, 24 / Math.max(1, per))).toFixed(2)}deg`);
          b.style.zIndex = String(i + 1);
        });
        hand.style.height = `${(ch + 26 + (rows - 1) * step).toFixed(0)}px`;
      }
      function build() {
        const n = shown.hands.length;
        if (seatBox.children.length !== n) seatBox.innerHTML = Array.from({ length: n }, (_, i) => `<div class="l7-seat e8-seat" data-i="${i}"><span class="l7-tok"></span><span class="l7-tag"><b></b><small></small></span><span class="e8-fan"></span></div>`).join('');
      }

      // --------------------------------------------------------------- drawing
      const myTurn = () => !busy && snap.canAct && snap.state.winner == null && !(ctx.local && coverFor !== front);
      function playable(c) {
        const s = snap.state;
        return E.legal(s, c[0] === '8' ? { play: c, suit: 'S' } : { play: c }, front);
      }
      function paintHand() {
        const open = !ctx.local || coverFor === front || snap.state.winner != null, mine = open ? sorted(shown.hands[front], L.sort) : [], my = myTurn();
        const have = new Map(Array.from(hand.children).map(b => [b.dataset.c, b]));
        have.forEach((b, c) => { if (!mine.includes(c)) b.remove(); });
        mine.forEach((c, i) => {
          let b = have.get(c);
          if (!b) {
            b = UI.el(`<button type="button" class="e8-card" data-c="${c}" aria-label="${E.cardName(c)}"></button>`);
            b.classList.add('new');
          }
          if (b.dataset.look !== `${L.four}`) { b.dataset.look = `${L.four}`; b.innerHTML = cardHtml(c, L); }
          if (hand.children[i] !== b) hand.insertBefore(b, hand.children[i] || null);
          const ok = my && playable(c);
          b.classList.toggle('ok', ok && c !== eight);
          b.classList.toggle('no', my && !ok);
          b.classList.toggle('sel', c === eight);
          b.classList.toggle('wait', hidden.includes(c));
        });
        fan();
        // New cards go straight to their place instead of sliding in from the corner.
        hand.querySelectorAll('.new').forEach(b => { void b.offsetWidth; b.classList.remove('new'); });
      }
      function wants(s) {
        const t = E.top(s);
        return `${{ S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' }[s.suit]}${t[0] === '8' ? '' : `, ${t[0] === 'A' ? 'aces' : { J: 'jacks', Q: 'queens', K: 'kings' }[t[0]] || `${rankOf(t)}s`}`} or eights`;
      }
      function paint() {
        if (dead || !shown) return;
        const s = snap.state, over = s.winner != null, my = !tv && myTurn(), seat = tv ? -1 : front;
        L = look();
        Array.from(seatBox.children).forEach((box, i) => {
          const cnt = shown.hands[i].length, on = !busy && !over && s.turn === i, f = flags[i] && flags[i].till > Date.now() ? flags[i] : null;
          put(box.children[0], `${UI.piece(ctx.pieces[i], name(i))}${f ? `<em class="l7-flag ${f.tone}">${esc(f.text)}</em>` : ''}`);
          const [b, small] = box.children[1].children, note = cnt === 1 && !over ? 'last card' : String(cnt);
          if (b.textContent !== name(i)) b.textContent = name(i);
          if (small.textContent !== note) small.textContent = note;
          const back = backHtml(L), k = Math.min(cnt, 7);
          put(box.children[2], Array.from({ length: k }, (_, j) => `<span class="c" style="--t:${j - (k - 1) / 2}">${back}</span>`).join(''));
          box.className = `l7-seat e8-seat${on ? ' on' : ''}${i === seat ? ' front' : ''}${over && s.winner === i ? ' won' : ''}${cnt === 1 && !over ? ' last' : ''}`;
        });
        const col = ink(shown.suit, L.four);
        if (put(sign, suitSvg(shown.suit, 'HD'.includes(shown.suit) ? '#FF7553' : '#06382C'))) { sign.classList.remove('in'); void sign.offsetWidth; sign.classList.add('in'); }
        table.classList.toggle('turns', shown.hands.length > 2);
        table.classList.toggle('back', shown.dir < 0);
        put(deck.querySelector('.c'), backHtml(L));
        put(deck.querySelector('.e8-under'), shown.stock > 1 ? `<span class="c">${backHtml(L)}</span>`.repeat(Math.min(3, Math.ceil(shown.stock / 14))) : '');
        deck.classList.toggle('empty', !shown.stock);
        const pen = deck.querySelector('em');
        pen.hidden = !shown.pending;
        if (shown.pending) pen.textContent = `+${shown.pending}`;
        put(pile, shown.pile.map((c, i, all) => `<span class="c${landing === c && i === all.length - 1 ? ' wait' : ''}" style="--r:${tilt(c)}deg">${cardHtml(c, L)}</span>`).join('') + (landing ? '' : `<i class="e8-suit">${suitSvg(shown.suit, col)}</i>`));
        const draw = my && !eight && E.legal(s, { draw: true }, front);
        root.classList.toggle('ready', draw);
        deck.disabled = tv || !draw;
        deck.setAttribute('aria-label', s.pending ? `Take ${s.pending} cards` : 'Draw a card');
        const line = tv ? said : draw ? (s.pending ? `Tap to take ${s.pending}` : 'Tap to draw') : '';
        if (prompt.textContent !== line) prompt.textContent = line;
        if (tv) return;
        put(q('.e8-row .l7-tok'), UI.piece(ctx.pieces[front], name(front)));
        const f = flags[front] && flags[front].till > Date.now() ? flags[front] : null, rl = E.rules(s), stuck = E.mustDraw(s, front), n = shown.hands[front].length;
        put(say, f ? `<em class="l7-flag ${f.tone}">${esc(f.text)}</em>` : over ? '' : !my ? `<b>${esc(ctx.local || busy ? name(front) : `${name(s.turn)}’s turn`)}</b><small>${n} card${n === 1 ? '' : 's'} left</small>`
          : s.pending ? `<b>Take ${s.pending}</b><small>${s.hands[front].some(c => c[0] === '2') ? 'or play a 2 to pass it on' : 'no 2 to pass it on'}</small>`
            : stuck ? `<b>No match</b><small>${draw ? 'Take a card from the deck' : 'You have to pass'}</small>`
              : n === 1 ? '<b>Last card!</b><small>Play it to win</small>' : `<b>Play a card</b><small>${wants(s)}</small>`);
        const sort = q('[data-a=sort]'), label = L.sort === 'rank' ? 'Sort by suit' : 'Sort by number';
        if (sort.textContent !== label) sort.textContent = label;
        const canPass = my && E.legal(s, { pass: true }, front);
        put(act, canPass ? '<button type="button" class="btn big gold" data-a="pass">Pass</button>' : draw ? `<button type="button" class="btn big gold" data-a="draw">${s.pending ? `Take ${s.pending}` : rl.drawOne ? 'Draw one card' : 'Draw a card'}</button>` : '');
        if (eight && !my) eight = null;
        pick.hidden = !eight;
        if (eight) put(pick.querySelector('div'), ['S', 'H', 'C', 'D'].map(st => `<button type="button" data-s="${st}" aria-label="${cap(E.SUIT_NAMES[st])}">${suitSvg(st, ink(st, L.four))}</button>`).join(''));
        const hide = ctx.local && coverFor !== front && !over && !busy;
        cover.hidden = !hide;
        if (hide) { put(cover.querySelector('span'), UI.piece(ctx.pieces[front], name(front))); cover.querySelector('h2').textContent = `Pass the phone to ${name(front)}`; }
        paintHand();
      }
      function flag(i, text, tone, ms = 1500) { flags[i] = { text, tone, till: Date.now() + ms }; setTimeout(() => { if (!dead) paint(); }, ms + 30); }

      // ----------------------------------------------------------- the action
      async function run() {
        if (busy) return;
        busy = true;
        eight = null;
        while (queue.length && !dead) await play(queue.shift(), queue.length > 5 ? 0.6 : 1);
        busy = false;
        if (!dead) settle();
      }
      function settle() {
        const s = snap.state, f = tv ? -1 : snap.viewer;
        shown = copy(s);
        landing = '';
        hidden = [];
        sending = 0;
        if (ctx.local && f !== front && s.winner == null) coverFor = -1;
        front = f;
        build();
        paint();
        layout();
        if (s.winner != null && !ended) { ended = true; holdTill = Date.now() + 1100; setTimeout(() => { if (!dead) ctx.redraw(); }, 1150); }
        else if (snap.canAct && ctx.mode === 'online' && s.winner == null && turnFor !== s.ev) { turnFor = s.ev; sfx('turn'); BL.buzz(20); }
      }
      const seatFan = i => { const c = seatBox.children[i], k = c.children[2].lastElementChild; return k || c.children[0]; };
      const fromHand = (i, c) => (!tv && i === front ? hand.querySelector(`[data-c="${c}"]`) || hand : seatFan(i));
      async function play(e, pace) {
        const h = shown.hands[e.p];
        if (e.play) {
          const from = fromHand(e.p, e.play), r = from.getBoundingClientRect(), at = h.indexOf(e.play);
          h.splice(at < 0 ? 0 : at, 1);
          shown.pile = shown.pile.concat(e.play).slice(-4);
          landing = e.play;
          said = `${name(e.p)} played the ${E.cardName(e.play)}`;
          paint();
          const to = pile.querySelector('.wait');
          if (from !== hand && to) await UI.fly({ from: r, to, front: cardHtml(e.play, L), back: backHtml(L), ms: 480 * pace, turn: tv || e.p !== front, lift: 30, spin: tilt(e.play) });
          if (dead) return;
          landing = '';
          shown.suit = e.suit || e.play[1];
          sfx('card');
          if (e.suit) { flag(e.p, `${cap(E.SUIT_NAMES[e.suit])}!`, 'win', 1700); said = `${name(e.p)} picked ${E.SUIT_NAMES[e.suit]}`; sfx('nice'); }
          if (e.fx === 'draw') { shown.pending = e.n; sfx('bad'); said = `Next player takes ${e.n}, or plays a 2`; }
          if (e.fx === 'skip') { flag(e.who, 'Skipped!', 'ice'); said = `${name(e.who)} misses a turn`; sfx('freeze'); }
          if (e.fx === 'reverse') { shown.dir = -shown.dir; said = 'The order turns around'; sfx('sweep'); }
          if (h.length === 1) { flag(e.p, 'Last card!', 'hot', 1700); }
          paint();
          await wait((e.fx || e.suit || h.length === 1 ? 760 : 170) * pace);
        } else if (e.draw != null) {
          said = e.penalty ? `${name(e.p)} takes ${e.draw}` : `${name(e.p)} draws a card`;
          if (e.penalty) { flag(e.p, `Takes ${e.draw}`, 'bad'); shown.pending = 0; }
          const flights = [];
          for (let k = 0; k < e.draw; k++) {
            const later = queue.filter(x => x.p === e.p && x.play).map(x => x.play), c = snap.state.hands[e.p].concat(later).find(x => !h.includes(x) && !hidden.includes(x));
            if (!c) break;
            h.push(c);
            hidden.push(c);
            shown.stock = Math.max(0, shown.stock - 1);
            paint();
            const mine = !tv && e.p === front, to = mine ? hand.querySelector(`[data-c="${c}"]`) || hand : seatFan(e.p);
            if (k < 10) {
              sfx('card');
              // Your fan leans, so aim at the card's flat box and let it settle.
              flights.push(UI.fly({ from: deck.querySelector('.c'), to: to === hand ? seatFan(e.p) : box(to), front: mine && (!ctx.local || coverFor === front) ? cardHtml(c, L) : backHtml(L), back: backHtml(L), ms: 460 * pace, turn: mine, lift: 24 }).then(() => { hidden = hidden.filter(x => x !== c); if (!dead) paint(); }));
              await wait((e.draw > 1 ? 170 : 0) * pace);
            } else hidden = hidden.filter(x => x !== c);
          }
          await Promise.all(flights);
          await wait(120 * pace);
        } else if (e.pass) {
          said = `${name(e.p)} passes`;
          flag(e.p, 'Pass', '');
          paint();
          await wait(520 * pace);
        }
      }
      // A turned card's own size, centered where it is.
      function box(x) { const r = x.getBoundingClientRect(), w = x.offsetWidth, h = x.offsetHeight; return { left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - h / 2, width: w, height: h }; }

      // ------------------------------------------------------------- your move
      function go(move) {
        if (busy || !snap || !snap.canAct || Date.now() - sending < 1500) return;
        sending = Date.now();
        eight = null;
        ctx.send(move);
      }
      if (!tv) {
        hand.addEventListener('click', e => {
          const b = e.target.closest('[data-c]');
          if (!b || !myTurn()) return;
          const c = b.dataset.c;
          if (!playable(c)) {
            b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge');
            sfx('back');
            return;
          }
          if (c[0] === '8' && shown.hands[front].length > 1) { eight = eight === c ? null : c; UI.sfx('tap'); paint(); return; }
          go(c[0] === '8' ? { play: c, suit: c[1] } : { play: c });
        });
        pick.addEventListener('click', e => {
          const b = e.target.closest('[data-s]');
          if (b && eight) { UI.sfx('tap'); go({ play: eight, suit: b.dataset.s }); } else if (e.target.closest('[data-a=keep]')) { eight = null; paint(); }
        });
        const draw = () => { if (myTurn() && E.legal(snap.state, { draw: true }, front)) go({ draw: true }); };
        deck.addEventListener('click', draw);
        root.addEventListener('click', e => {
          const a = e.target.closest('[data-a]');
          if (!a) return;
          if (a.dataset.a === 'draw') draw();
          else if (a.dataset.a === 'pass') go({ pass: true });
          else if (a.dataset.a === 'sort') { BL.store.set('eightsLook', Object.assign(look(), { sort: L.sort === 'rank' ? 'suit' : 'rank' })); UI.sfx('card'); paint(); }
          else if (a.dataset.a === 'reveal') { coverFor = front; UI.sfx('flip'); paint(); }
        });
      }
      const onLook = () => paint();
      document.addEventListener('bl:look', onLook);
      const unfit = [UI.fit(root, fan), UI.fit(table, layout)];

      return {
        holdMs: 1900,
        holdResult: () => busy || Date.now() < holdTill,
        render(sn) {
          const st = sn.state, first = !snap;
          snap = sn;
          if (first) { front = tv ? -1 : sn.viewer; shown = copy(st); seen = st.ev || 0; build(); layout(); }
          const ev = st.ev || 0, missed = ev < seen || ev - seen > 28;
          queue = missed ? [] : queue.concat(st.log.slice(Math.max(0, st.log.length - (ev - seen))));
          seen = ev;
          if (busy) return;
          if (queue.length) run(); else settle();
        },
        refresh: () => paint(),
        destroy() { dead = true; queue = []; unfit.forEach(f => f()); document.removeEventListener('bl:look', onLook); document.querySelectorAll('.fly').forEach(x => x.remove()); },
      };
    },
  };
})();
