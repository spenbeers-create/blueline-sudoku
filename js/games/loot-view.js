/* Hands Off's table. Everyone sits around the deck with their top set in front of them,
   which is the one you can steal. Your hand is at the front: tap a card, then what it goes
   with (another card, the discards, or somebody's set). A steal opens in the middle of the
   table, where everyone can see the cards going in. What happened comes from the game's
   log and is played one step at a time, on the TV as well. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, L = window.BLGames.loot;
  const esc = BL.esc;

  // ------------------------------------------------------------- the cards
  const K = '#1B2340', W = '#FFFFFF';
  const bar = (a, b, c) => `<path d="M12 36L17 22H43L48 36Z" fill="${a}"/><path d="M12 36H48L45 48H15Z" fill="${b}"/><path d="M20 27H40" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
  // background, picture (60 wide, drawn between y 16 and 62)
  const ART = {
    G: ['#232B4D', bar('#FFE07A', '#F2B21D', '#FFF6D0')],
    S: ['#3C4668', bar('#EEF3FA', '#AEBBD0', '#FFFFFF')],
    H: ['#2FA872', `<path d="M10 36L30 18 50 36V56H10Z" fill="#FFF1D6"/><path d="M6 37L30 15 54 37" fill="none" stroke="#B9352A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M25 56V43a5 5 0 0 1 10 0V56Z" fill="#7A4A2B"/><path d="M14 40h7v7h-7ZM39 40h7v7h-7Z" fill="#6FC3FF"/>`],
    C: ['#F2C230', `<path d="M7 46c0-7 3-9 9-10l7-9c1-2 3-3 5-3h10c3 0 5 1 7 4l4 8c4 1 5 4 5 10Z" fill="#E23E28"/><path d="M20 36l6-8h6v8ZM35 28h4c2 0 3 1 4 3l2 5H35Z" fill="#CFEBFF"/><circle cx="18" cy="47" r="6.5" fill="${K}"/><circle cx="43" cy="47" r="6.5" fill="${K}"/><circle cx="18" cy="47" r="2.6" fill="#C9D4E4"/><circle cx="43" cy="47" r="2.6" fill="#C9D4E4"/>`],
    R: ['#6B4FD8', `<circle cx="30" cy="45" r="12" fill="none" stroke="#FFCC3E" stroke-width="5"/><path d="M19 23l5-6h12l5 6-11 13Z" fill="#CFF2FF"/><path d="M19 23h22L30 36Z" fill="#8FDCFF"/><path d="M26 23h8l-4 13Z" fill="#E9FAFF"/>`],
    P: ['#C75A2E', `<rect x="9" y="19" width="42" height="36" rx="3" fill="#FFCC3E"/><rect x="14" y="24" width="32" height="26" fill="#A9D8F7"/><circle cx="38" cy="31" r="3.6" fill="#FF8A3D"/><path d="M14 50V43l9-9 8 9 5-5 10 9v3Z" fill="#3FA76A"/>`],
    V: ['#7F8DB0', `<rect x="10" y="18" width="40" height="36" rx="5" fill="#2B3557"/><rect x="14" y="22" width="32" height="28" rx="3" fill="#49577F"/><circle cx="30" cy="36" r="9" fill="#C9D4E4"/><circle cx="30" cy="36" r="3.4" fill="#2B3557"/><path d="M30 24v5M30 43v5M18 36h5M37 36h5" stroke="#C9D4E4" stroke-width="3" stroke-linecap="round"/><path d="M14 54h7v4h-7ZM39 54h7v4h-7Z" fill="#2B3557"/>`],
    U: ['#1E8FA6', `<g transform="rotate(38 30 38)"><path d="M27 6h6v26h-6Z" fill="#5B3420"/><rect x="25" y="2" width="10" height="8" rx="2.5" fill="${K}"/><path d="M30 26c7 0 9 4 8 9 5 3 7 7 7 11 0 7-6 12-15 12s-15-5-15-12c0-4 2-8 7-11-1-5 1-9 8-9Z" fill="#F09A3E"/><circle cx="30" cy="40" r="4.4" fill="#5B3420"/><path d="M25 50h10" stroke="#5B3420" stroke-width="3" stroke-linecap="round"/></g>`],
    B: ['#F6E3C0', `<path d="M17 50h6v7h-6ZM35 50h6v7h-6Z" fill="#E0709C"/><ellipse cx="29" cy="39" rx="18" ry="14" fill="#FF93B9"/><path d="M36 25l8-4v10Z" fill="#E0709C"/><rect x="42" y="35" width="9" height="10" rx="4" fill="#E0709C"/><circle cx="39" cy="34" r="2" fill="${K}"/><path d="M23 28h11" stroke="#A33E68" stroke-width="3" stroke-linecap="round"/><circle cx="28" cy="18" r="5" fill="#FFCC3E"/><path d="M12 37c-4-1-4-6-1-6" fill="none" stroke="#E0709C" stroke-width="2.5" stroke-linecap="round"/>`],
    M: ['#3E7BFA', `<path d="M14 17h32a2 2 0 0 1 2 2v36a2 2 0 0 1-2 2H14Z" fill="#FFF1D6"/><path d="M12 17h32v38H12Z" fill="#EA4F3B"/>${window.BLArt.burst(28, 36, 15, 10, 0.62, '#FFCC3E')}<text x="28" y="36.500" font-size="11" fill="${K}">POW</text>`],
    K: ['#E8527E', `<path d="M10 28c4 3 9 3 13-1 5 8 11 12 20 13 6 1 8 4 8 9H9Z" fill="${W}"/><path d="M8 48h44v3a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5Z" fill="${K}"/><path d="M24 33l5-3M28 37l5-3M33 40l4-3" stroke="#3E7BFA" stroke-width="2.6" stroke-linecap="round"/><path d="M10 40c7 3 13 3 18 0" fill="none" stroke="#3E7BFA" stroke-width="4"/>`],
    N: ['#39424F', `<path d="M18 26h24c8 0 12 9 12 19 0 6-6 8-10 3l-4-5H20l-4 5c-4 5-10 3-10-3 0-10 4-19 12-19Z" fill="#35CBE0"/><path d="M19 31v8M15 35h8" stroke="${K}" stroke-width="3.4" stroke-linecap="round"/><circle cx="38" cy="38" r="2.7" fill="#FFCC3E"/><circle cx="43" cy="33" r="2.7" fill="#EA4F3B"/>`],
  };
  const pale = c => 'CB'.includes(c);
  function cardHtml(c) {
    const [bg, pic] = ART[c], [name, v] = L.CARDS[c], ink = pale(c) ? K : W;
    return `<svg class="hfc" viewBox="0 0 60 84" role="img" aria-label="${name}, ${L.money(v)}"><rect width="60" height="84" rx="8" fill="#FFFFFF"/><rect x="3" y="3" width="54" height="78" rx="6" fill="${bg}"/>
      <text x="30" y="12" font-size="13" fill="${ink}">${L.money(v)}</text><g transform="translate(4.500 8.500) scale(.85)">${pic}</g>${L.wild(c) ? `<rect x="9" y="58" width="42" height="17" rx="8.500" fill="#FFCC3E"/><text x="30" y="67" font-size="12.500" fill="${K}">Wild</text>` : `<text x="30" y="69" font-size="${name.length > 10 ? 8.5 : 11.5}" fill="${ink}">${name}</text>`}</svg>`;
  }
  const HANDPRINT = '<path d="M20 50V32a3.500 3.500 0 0 1 7 0V24a3.500 3.500 0 0 1 7 0v2a3.500 3.500 0 0 1 7 0v5a3.500 3.500 0 0 1 7 0V46c0 9-5 14-13 14-7 0-10-3-13-8L14 43c-2-4 3-6 5-3Z" fill="#C8E05A"/>';
  const backHtml = () => `<svg class="hfc" viewBox="0 0 60 84" aria-hidden="true"><rect width="60" height="84" rx="8" fill="#FFFFFF"/><rect x="3" y="3" width="54" height="78" rx="6" fill="#33430F"/><g transform="translate(-1 0)">${HANDPRINT}</g></svg>`;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const the = k => L.CARDS[k][0].toLowerCase();
  const GRAB = '<svg class="hf-grab" viewBox="0 0 40 24" aria-hidden="true"><path d="M4 12H33M24 4l9 8-9 8" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const LOCK = '<svg class="hf-lock" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 9V6.500a4 4 0 0 1 8 0V9" fill="none" stroke="currentColor" stroke-width="2.400"/><rect x="4" y="9" width="12" height="8.500" rx="2" fill="currentColor"/></svg>';

  window.BLViews.loot = {
    cardHtml,
    mount(el, ctx) {
      const tv = ctx.mode === 'tv';
      el.innerHTML = `
        <div class="hf${tv ? ' tv' : ''}">
          <div class="hf-table">
            <div class="hf-felt"></div>
            <div class="hf-seats"></div>
            <div class="hf-mid"><div class="hf-deck"><span class="c"></span><i></i><i></i><i></i><em></em></div><button type="button" class="hf-pile" aria-label="Discards"></button></div>
            <div class="hf-dim"></div>
            <div class="hf-duel" hidden><div class="hf-vs"></div><h3></h3><div class="hf-pot"></div><p></p></div>
            <p class="hf-prompt" role="status"></p>
          </div>
          ${tv ? '' : `<div class="hf-me">
            <div class="hf-row"><span class="l7-tok"></span><p class="hf-say"></p><div class="hf-mine"></div></div>
            <div class="hf-hand"></div>
            <div class="hf-act"></div>
          </div>
          <div class="hf-cover" hidden><span></span><h2></h2><p></p><button type="button" class="btn big gold" data-a="reveal">Show my cards</button></div>`}
          <div class="hf-tally" hidden></div>
        </div>`;
      const q = s => el.querySelector(s), root = q('.hf'), table = q('.hf-table'), seatBox = q('.hf-seats'), deck = q('.hf-deck'), pile = q('.hf-pile'), duel = q('.hf-duel'), prompt = q('.hf-prompt'), tally = q('.hf-tally');
      const hand = q('.hf-hand'), say = q('.hf-say'), act = q('.hf-act'), mineBox = q('.hf-mine'), cover = q('.hf-cover');
      let snap = null, shown = null, front = -1, seen = 0, busy = false, dead = false, queue = [], sel = null, coverFor = -1, ended = false, holdTill = 0, sending = 0, turnFor = -1, said = '', uid = 0, veil = new Set();
      const flags = {};
      const sfx = n => { if (tv || !ctx.quiet()) UI.sfx(n); };
      const wait = ms => new Promise(r => setTimeout(r, dead || document.hidden || UI.calm() ? 0 : ms));
      const name = i => ctx.names[i] || snap.state.players[i].name;
      const you = i => !tv && !ctx.local && i === front;
      const put = (box, html) => { if (box.dataset.html === html) return false; box.innerHTML = html; box.dataset.html = html; return true; };
      const mk = c => ({ c, id: ++uid });
      const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
      function copy(s) {
        // Cards you already hold keep their place in your hand.
        const keep = (old, now) => { const left = now.slice(), out = []; (old || []).forEach(x => { const i = left.indexOf(x.c); if (i >= 0) { left.splice(i, 1); out.push(x); } }); return out.concat(left.map(mk)); };
        return { hands: s.hands.map((h, i) => keep(shown && shown.hands[i], h)), piles: JSON.parse(JSON.stringify(s.piles)), discard: s.discard.slice(-3), stock: s.stock.length, duel: s.duel && JSON.parse(JSON.stringify(s.duel)) };
      }

      // ------------------------------------------------------- where things go
      function layout() {
        const w = table.clientWidth, h = table.clientHeight;
        if (!shown || !w || !h) return;
        const n = shown.hands.length, others = tv ? n : n - 1, wide = w > h * 1.2, few = others <= 2 ? 1.3 : others <= 3 ? 1.12 : 1;
        const u = tv ? clamp(Math.min(w / 880, h / 480), 0.8, 4) * 1.1 : wide ? clamp(Math.min(w / 660, h / 340), 0.6, 1.8) : clamp(Math.min(w / 390, h / 400) * few, 0.72, 1.7);
        table.style.setProperty('--u', `${u.toFixed(3)}px`);
        table.style.setProperty('--cw', `${(tv ? h * 0.15 : Math.min(w * 0.18, h * (wide ? 0.27 : 0.2))).toFixed(1)}px`);
        table.style.setProperty('--my', tv ? '47%' : wide ? '76%' : others < 3 ? '68%' : '62%');
        Array.from(seatBox.children).forEach((cell, i) => {
          const [x, y] = tv ? UI.ring(i, n) : i === front ? [50, 112] : UI.around((i - front - 1 + n) % n, others, wide);
          cell.style.left = `${x}%`;
          cell.style.top = `${y}%`;
          cell.classList.toggle('front', !tv && i === front);
        });
      }
      function sizeHand() {
        if (tv) return;
        const W = hand.clientWidth, short = window.innerHeight < 480;
        if (W) hand.style.setProperty('--hw', `${clamp(Math.min((W - 30) / 4, window.innerHeight * (short ? 0.24 : 0.135)), 44, 124).toFixed(1)}px`);
      }
      // A stack: the top set in full, and the edges of the ones underneath.
      const stackHtml = (pile, max = 3) => {
        const under = pile.slice(Math.max(0, pile.length - 4), -1).reverse();
        return `${under.map((x, i) => `<u style="--k:${i + 1};background:${ART[x.k][0]}"></u>`).join('')}${L.top(pile).c.slice(-max).map(c => `<span class="c">${cardHtml(c)}</span>`).join('')}`;
      };

      // --------------------------------------------------------------- drawing
      const myTurn = () => !tv && !busy && snap.canAct && snap.state.winner == null && snap.state.phase !== 'tally' && !(ctx.local && coverFor !== front);
      const legal = m => L.legal(snap.state, m, front);
      const picked = () => (sel == null ? null : shown.hands[front].find(x => x.id === sel) || null);
      const canPair = (x, all) => all.some(y => y.id !== x.id && legal({ pair: [x.c, y.c] }));
      // The plain (not wild) card that would do it, for when you tap the target first.
      const plain = make => (shown.hands[front].find(x => !L.wild(x.c) && legal(make(x.c))) || {}).c;
      const using = make => { const p = picked(); return p ? (legal(make(p.c)) ? p.c : null) : plain(make) || null; };
      function paint() {
        if (dead || !shown) return;
        const s = snap.state, over = s.winner != null, my = myTurn(), stealing = my && s.phase === 'steal', mine = my && s.phase === 'play';
        Array.from(seatBox.children).forEach((box, i) => {
          const f = flags[i] && flags[i].till > Date.now() ? flags[i] : null, p = shown.piles[i], x = L.top(p), dueling = shown.duel && shown.duel.from === i;
          put(box.children[0], `${UI.piece(ctx.pieces[i], name(i))}${f ? `<em class="l7-flag ${f.tone}">${esc(f.text)}</em>` : ''}`);
          put(box.children[1], `<b>${esc(name(i))}</b>${s.round > 1 || over ? `<small>${L.money(s.total[i])}</small>` : ''}`);
          put(box.children[2], x && !dueling ? stackHtml(p) : '<i></i>');
          put(box.children[3], dueling ? '' : x ? `${p.length === 1 ? LOCK : ''}<b>${L.money(L.setWorth(x))}</b>` : '');
          box.children[3].classList.toggle('safe', p.length === 1);
          const target = mine && i !== front && !!using(c => ({ steal: i, card: c }));
          box.className = `l7-seat hf-seat${!busy && !over && s.phase !== 'tally' && s.turn === i ? ' on' : ''}${!tv && i === front ? ' front' : ''}${over && s.winner === i ? ' won' : ''}${target ? ' target' : ''}`;
          if (!tv) box.setAttribute('aria-label', `${name(i)}${x ? `, top set ${the(x.k)}, ${L.money(L.setWorth(x))}` : ''}`);
        });
        put(deck.firstElementChild, shown.stock ? backHtml() : '');
        deck.classList.toggle('empty', !shown.stock);
        put(deck.lastElementChild, String(shown.stock));
        put(pile, shown.discard.length ? shown.discard.map((c, i) => `<span class="c" style="--r:${((c.charCodeAt(0) * 7 + (shown.discard.length - i) * 5) % 13) - 6}deg">${cardHtml(c)}</span>`).join('') : '<small>Throw away</small>');
        const pickup = mine && !!using(c => ({ pick: c }));
        pile.classList.toggle('target', pickup);
        pile.classList.toggle('bin', mine && !!picked() && !pickup);
        pile.disabled = tv || !mine;
        paintDuel();
        const line = shown.duel ? '' : tv || busy ? said : '';
        if (prompt.textContent !== line) prompt.textContent = line;
        paintTally();
        if (tv) return;

        const hidden = ctx.local && coverFor !== front && !over && s.phase !== 'tally', cards = hidden ? [] : shown.hands[front], p = picked();
        const have = new Map(Array.from(hand.children).map(b => [b.dataset.id, b]));
        have.forEach((b, id) => { if (!cards.some(x => String(x.id) === id)) b.remove(); });
        cards.forEach((x, i) => {
          let b = have.get(String(x.id));
          if (!b) b = UI.el(`<button type="button" class="hf-card" data-id="${x.id}" data-c="${x.c}" aria-label="${L.CARDS[x.c][0]}, ${L.money(L.worth(x.c))}">${cardHtml(x.c)}</button>`);
          if (hand.children[i] !== b) hand.insertBefore(b, hand.children[i] || null);
          const good = stealing ? legal({ card: x.c }) : mine && (p ? p.id !== x.id && legal({ pair: [p.c, x.c] }) : canPair(x, cards) || legal({ pick: x.c }) || s.piles.some((_, j) => legal({ steal: j, card: x.c })));
          b.classList.toggle('ok', !!good);
          b.classList.toggle('sel', sel === x.id);
          b.classList.toggle('no', stealing && !good);
          b.classList.toggle('wait', veil.has(x.id));
          b.disabled = !my;
        });
        sizeHand();
        put(q('.hf-row .l7-tok'), UI.piece(ctx.pieces[front], name(front)));
        const own = shown.piles[front], x = L.top(own), theirs = shown.duel && shown.duel.from === front, f = flags[front] && flags[front].till > Date.now() ? flags[front] : null;
        put(mineBox, x && !theirs ? `<span class="hf-set">${stackHtml(own)}</span><small><b>${L.money(L.pileWorth(own))}</b>${own.length === 1 ? LOCK : ''}${plural(own.length, 'set')}</small>` : theirs ? '' : '<span class="hf-set none"></span><small>No sets yet</small>');
        const d = s.duel, them = d && name(front === d.by ? d.from : d.by), stuck = stealing && !s.hands[front].some(c => L.fits(c, d.k)), anyTarget = mine && p && (canPair(p, cards) || pickup || s.piles.some((_, j) => legal({ steal: j, card: p.c })));
        put(say, f ? `<em class="l7-flag ${f.tone}">${esc(f.text)}</em>` : over || s.phase === 'tally' ? '' : stealing ? (front === d.from ? `<b>${esc(them)} wants your ${the(d.k)}!</b><small>${stuck ? 'You’ve got nothing to block it with' : 'Block it with a match or a wild'}</small>` : `<b>${esc(them)} blocked you!</b><small>${stuck ? 'You’ve got nothing left to play' : 'Play another match, or give up'}</small>`)
          : mine ? (p ? `<b>${L.CARDS[p.c][0]}</b><small>${anyTarget ? 'Tap something it matches' : 'Nothing matches. Throw it away?'}</small>` : `<b>Your move</b><small>${hand.querySelector('.ok') ? 'Tap a card, then what it matches' : 'No matches. Pick a card to throw away'}</small>`)
            : `<b>${esc(busy ? name(front) : `${name(s.turn)}’s ${s.phase === 'steal' ? 'answer' : 'turn'}`)}</b><small>${s.phase === 'steal' ? 'Will they fight for it?' : shown.hands[front].length ? 'Watch your top set' : 'You’re out of cards'}</small>`);
        put(act, stealing ? `<button type="button" class="btn big" data-a="give">${front === d.from ? 'Let it go' : 'Give up'}</button>` : mine ? `<button type="button" class="btn big" data-a="toss" ${p ? '' : 'disabled'}>${p ? `Throw away the ${the(p.c)}` : 'Pick a card'}</button>` : '');
        cover.hidden = !hidden || busy;
        if (!cover.hidden) {
          put(cover.querySelector('span'), UI.piece(ctx.pieces[front], name(front)));
          cover.querySelector('h2').textContent = `Pass the phone to ${name(front)}`;
          cover.querySelector('p').textContent = s.phase === 'steal' ? `${name(d.by === front ? d.from : d.by)} ${d.by === front ? 'blocked your steal' : `is stealing your ${the(d.k)}`}` : '';
        }
      }
      function paintDuel() {
        const d = shown.duel;
        duel.hidden = !d;
        table.classList.toggle('dueling', !!d);
        if (!d) { duel.dataset.k = ''; return; }
        const set = L.top(shown.piles[d.from]) || { c: [] }, total = L.setWorth(set) + d.c.reduce((t, c) => t + L.worth(c), 0);
        const now = !busy && snap.state.phase === 'steal' ? snap.state.turn : -1;
        put(duel.children[0], [d.by, d.from].map(i => `<span class="${now === i ? 'on' : ''}">${UI.piece(ctx.pieces[i], name(i))}<b>${esc(you(i) ? 'You' : name(i))}</b></span>`).join(GRAB));
        put(duel.children[1], `${you(d.by) ? 'You want' : `${esc(name(d.by))} wants`} ${you(d.from) ? 'your' : `${esc(name(d.from))}’s`} ${the(d.k)}`);
        const count = set.c.length + d.c.length;
        duel.style.setProperty('--n', Math.max(3, count));
        put(duel.children[2], set.c.map(c => `<span class="c">${cardHtml(c)}</span>`).join('') + d.c.map((c, i) => { const who = i % 2 ? d.from : d.by; return `<span class="c in" data-j="${i}">${cardHtml(c)}<i>${UI.piece(ctx.pieces[who], name(who))}</i></span>`; }).join(''));
        put(duel.children[3], `<b>${L.money(total)}</b> to whoever plays last`);
      }
      function paintTally() {
        const s = snap.state, on = !busy && s.phase === 'tally' && (s.winner == null || tv);
        tally.hidden = !on;
        if (!on) { tally.dataset.html = ''; return; }
        const rows = s.total.map((t, i) => ({ i, t })).sort((a, b) => b.t - a.t), far = Math.max(s.goal, rows[0].t, 1);
        put(tally, `<h2>${s.winner != null ? 'The final count' : `Round ${s.round}`}</h2><ol>${rows.map(({ i, t }) => `<li class="${you(i) ? 'me' : ''}">${UI.piece(ctx.pieces[i], name(i))}<b>${esc(name(i))}</b><i>+${L.money(s.gain[i])}</i><em>${L.money(t)}</em><u><s style="width:${((t / far) * 100).toFixed(1)}%;--was:${t ? ((t - s.gain[i]) / t).toFixed(3) : 0};background:${UI.color(ctx.pieces[i])}"></s></u></li>`).join('')}</ol>
          <p>${s.goal > 1 ? `First past ${L.money(s.goal)} wins.` : 'It’s a tie, so play one more.'}</p>${tv ? '' : '<button type="button" class="btn big gold" data-a="deal">Deal the next round</button>'}`);
      }
      function flag(i, text, tone, ms = 1500) { flags[i] = { text, tone, till: Date.now() + ms }; setTimeout(() => { if (!dead) paint(); }, ms + 30); }

      // ----------------------------------------------------------- the action
      async function run() {
        if (busy) return;
        busy = true;
        sel = null;
        while (queue.length && !dead) {
          const e = queue.shift();
          if (e.deal) { shown = null; queue = []; break; }
          await play(e, queue.length > 6 ? 0.55 : 1);
        }
        busy = false;
        if (!dead) settle();
      }
      function settle() {
        const s = snap.state;
        shown = copy(s);
        veil = new Set();
        sending = 0;
        said = '';
        const f = tv ? -1 : snap.viewer;
        if (ctx.local && f !== front && s.winner == null) coverFor = -1;
        if (f !== front) sel = null;
        front = f;
        build(); paint(); layout();
        if (s.winner != null && !ended) { ended = true; holdTill = Date.now() + 1000; setTimeout(() => { if (!dead) ctx.redraw(); }, 1050); }
        else if (snap.canAct && ctx.mode === 'online' && s.phase !== 'tally' && turnFor !== s.ev) { turnFor = s.ev; sfx(s.phase === 'steal' ? 'bad' : 'turn'); BL.buzz(s.phase === 'steal' ? [40, 40, 40] : 20); }
      }
      function build() {
        const n = shown.hands.length;
        if (seatBox.children.length !== n) seatBox.innerHTML = Array.from({ length: n }, (_, i) => `<div class="l7-seat hf-seat" data-i="${i}"${tv ? '' : ' role="button" tabindex="0"'}><span class="l7-tok"></span><span class="l7-tag"></span><span class="hf-set"></span><span class="hf-val"></span></div>`).join('');
      }
      const isFront = i => !tv && i === front;
      const handSpot = i => (isFront(i) ? hand : seatBox.children[i].children[0]);
      const setSpot = i => (isFront(i) ? mineBox.querySelector('.hf-set') || mineBox : seatBox.children[i].children[2]);
      // Takes a card out of somebody's hand, and says where it was.
      function takeOut(i, c) {
        const h = shown.hands[i], x = (isFront(i) && sel != null && h.find(y => y.id === sel && y.c === c)) || h.find(y => y.c === c), b = x && isFront(i) && hand.querySelector(`[data-id="${x.id}"]`);
        const r = card(b || handSpot(i));
        if (x) h.splice(h.indexOf(x), 1);
        return r;
      }
      // A card-shaped box in the middle of something, so flights keep their proportions.
      function card(x) {
        const r = x.getBoundingClientRect(), w = x.classList.contains('hf-card') || x.classList.contains('c') ? r.width : clamp(r.width, 20, tv ? 90 : 46);
        return { left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - w * 0.7, width: w, height: w * 1.4 };
      }
      const fly = (from, to, c, pace, back) => UI.fly({ from, to, front: back ? backHtml() : cardHtml(c), back: backHtml(), ms: 470 * pace, turn: false, lift: 26 });
      async function play(e, pace) {
        if (e.draw) {
          const flights = [];
          for (const c of e.draw) {
            const x = mk(c), me = isFront(e.p) && (!ctx.local || coverFor === front);
            shown.hands[e.p].push(x);
            shown.stock = Math.max(0, shown.stock - 1);
            veil.add(x.id);
            paint();
            const b = me && hand.querySelector(`[data-id="${x.id}"]`);
            sfx('card');
            flights.push(UI.fly({ from: card(deck.firstElementChild), to: card(b || handSpot(e.p)), front: me ? cardHtml(c) : backHtml(), back: backHtml(), ms: 420 * pace, turn: me, lift: 20 }).then(() => { veil.delete(x.id); if (!dead) paint(); }));
            await wait(130 * pace);
          }
          await Promise.all(flights);
          return;
        }
        if (e.set) {
          const spots = e.pick ? [card(pile), takeOut(e.p, e.c[1])] : e.c.map(c => takeOut(e.p, c));
          if (e.pick) shown.discard.pop();
          said = `${name(e.p)} pairs up ${e.pick ? 'from the discards' : `a ${the(e.set)}`}`;
          paint();
          sfx('card');
          await Promise.all(e.c.map((c, i) => fly(spots[i], card(setSpot(e.p)), c, pace)));
          if (dead) return;
          const v = e.c.reduce((t, c) => t + L.worth(c), 0);
          shown.piles[e.p].push({ k: e.set, c: e.c.slice() });
          flag(e.p, `+${L.money(v)}`, 'good', 1200);
          sfx(v >= 40 ? 'nice' : 'good');
          paint();
          await wait(460 * pace);
        } else if (e.toss) {
          const from = takeOut(e.p, e.toss);
          said = `${name(e.p)} throws away a ${the(e.toss)}`;
          paint();
          sfx('card');
          await fly(from, card(pile), e.toss, pace);
          shown.discard = shown.discard.concat(e.toss).slice(-3);
          paint();
          await wait(200 * pace);
        } else if (e.steal != null) {
          const from = takeOut(e.p, e.card);
          shown.duel = { by: e.p, from: e.steal, k: e.k, c: [e.card] };
          paint();
          sfx('bad');
          await into(from, e.card, pace);
          await wait(700 * pace);
        } else if (e.counter) {
          const from = takeOut(e.p, e.counter);
          if (shown.duel) shown.duel.c.push(e.counter);
          paint();
          await into(from, e.counter, pace);
          sfx('stamp');
          await wait(600 * pace);
        } else if (e.won) {
          const d = shown.duel;
          if (d) {
            const x = L.top(shown.piles[d.from]) || { k: e.won, c: [] }, stolen = e.p !== d.from, cards = Array.from(duel.querySelectorAll('.c')), spots = cards.map(card), all = x.c.concat(d.c);
            shown.piles[d.from].pop();
            shown.duel = null;
            paint();
            await Promise.all(all.map((c, i) => (spots[i] ? fly(spots[i], card(setSpot(e.p)), c, pace) : null)));
            if (dead) return;
            shown.piles[e.p].push({ k: x.k, c: all });
            flag(e.p, stolen ? 'Got it!' : 'Safe!', stolen ? 'win' : 'good', 1700);
            if (stolen) flag(d.from, 'Stolen!', 'bad', 1700);
            said = `${name(e.p)} ${stolen ? 'steals' : 'keeps'} the ${the(x.k)}: ${L.money(e.v)}`;
            sfx(stolen ? 'win' : 'save');
            if (stolen && you(d.from)) BL.buzz([90, 60, 90]);
            paint();
            await wait(1000 * pace);
          }
        } else if (e.tally) { sfx('sweep'); await wait(500); }
      }
      async function into(from, c, pace) {
        const all = duel.querySelectorAll('.in'), to = all[all.length - 1];
        if (!to) return;
        to.style.visibility = 'hidden';
        await fly(from, card(to), c, pace);
        to.style.visibility = '';
      }

      // ------------------------------------------------------------- your move
      function go(move) {
        if (busy || !snap || !snap.canAct || Date.now() - sending < 1500) return;
        sending = Date.now();
        ctx.send(move);
      }
      if (!tv) {
        const nudge = x => { x.classList.remove('nudge'); void x.offsetWidth; x.classList.add('nudge'); UI.sfx('back'); };
        const steal = box => {
          const i = +box.dataset.i, c = using(x => ({ steal: i, card: x }));
          if (!myTurn() || snap.state.phase !== 'play' || i === front) return;
          if (c) { go({ steal: i, card: c }); return; }
          const x = L.top(snap.state.piles[i]);
          ctx.toast(!x ? `${name(i)} has nothing to steal yet.` : snap.state.piles[i].length < 2 ? 'Their last set is safe. You can’t steal it.' : snap.state.hands[front].some(L.wild) && !picked() ? 'Tap the wild card you want to use first.' : `You need a ${the(x.k)} or a wild card for that.`);
        };
        seatBox.addEventListener('click', e => { const b = e.target.closest('.hf-seat'); if (b) steal(b); });
        seatBox.addEventListener('keydown', e => { const b = e.target.closest('.hf-seat'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); steal(b); } });
        pile.addEventListener('click', () => {
          if (!myTurn() || snap.state.phase !== 'play') return;
          const c = using(x => ({ pick: x })), p = picked();
          if (c) go({ pick: c }); else if (p) go({ toss: p.c }); else ctx.toast(snap.state.discard.length ? 'You need a match in your hand to take that.' : 'Pick a card to throw away first.');
        });
        hand.addEventListener('click', e => {
          const b = e.target.closest('[data-id]');
          if (!b || !myTurn()) return;
          const c = b.dataset.c, id = +b.dataset.id, p = picked();
          if (snap.state.phase === 'steal') { if (legal({ card: c })) { sel = id; go({ card: c }); } else nudge(b); return; }
          if (p && p.id === id) sel = null;
          else if (p && legal({ pair: [p.c, c] })) { go({ pair: [p.c, c] }); return; } else sel = id;
          UI.sfx('tap');
          paint();
        });
        root.addEventListener('click', e => {
          const a = e.target.closest('[data-a]'), p = picked();
          if (!a) return;
          if (a.dataset.a === 'toss' && p && myTurn()) go({ toss: p.c });
          else if (a.dataset.a === 'give') go({ give: true });
          else if (a.dataset.a === 'deal') { UI.sfx('go'); go({ deal: true }); }
          else if (a.dataset.a === 'reveal') { coverFor = front; UI.sfx('flip'); paint(); }
        });
      }
      const unfit = [UI.fit(root, sizeHand), UI.fit(table, layout)];

      return {
        holdMs: 2600,
        holdResult: () => busy || Date.now() < holdTill,
        render(sn) {
          const st = sn.state, first = !snap;
          snap = sn;
          if (first) { front = tv ? -1 : sn.viewer; shown = copy(st); seen = st.ev; ended = false; build(); layout(); }
          const missed = st.ev < seen || st.ev - seen > st.log.length;
          queue = missed ? [] : queue.concat(st.log.slice(st.log.length - (st.ev - seen)));
          seen = st.ev;
          if (busy) return;
          if (queue.length) run(); else settle();
        },
        refresh: () => paint(),
        destroy() { dead = true; queue = []; unfit.forEach(f => f()); document.querySelectorAll('.fly').forEach(x => x.remove()); },
      };
    },
  };
})();
