/* Lucky Seven's table. Everyone sits around one deck, and you're at the front. Tap the
   deck and a card flips over in the air and lands in front of you; when somebody else
   flips, it flies to them, on every phone and on the TV. What just happened comes from
   the game's log and is played one card at a time, so nothing appears out of nowhere. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, L = window.BLGames.lucky;
  const esc = BL.esc;

  // ------------------------------------------------------------- the cards
  const TONE = ['#5D6784', '#D4541C', '#0F8A92', '#7B45E0', '#1C8A4B', '#CB2A77', '#2C5BE0', '#F0B429', '#C4302B', '#0B7BB5', '#8A3FC4', '#0E7A5F', '#A8471A'];
  const burst = (cx, cy, n, a, b, fill) => `<path d="${Array.from({ length: n * 2 }, (_, i) => { const t = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? b : a; return `${i ? 'L' : 'M'}${(cx + r * Math.sin(t)).toFixed(1)} ${(cy - r * Math.cos(t)).toFixed(1)}`; }).join('')}Z" fill="${fill}"/>`;
  const panel = fill => `<rect x="4.5" y="4.5" width="51" height="75" rx="6.5" fill="${fill}"/>`;
  const label = (t, fill) => `<text x="30" y="70" font-size="${t.length > 7 ? 10.5 : 12}" fill="${fill}">${t}</text>`;
  function face(c) {
    if (c === '7') return `${panel(TONE[7])}<g opacity=".5">${burst(30, 42, 12, 36, 12, '#FFDF85')}</g><text x="30" y="43" font-size="56" fill="#5A1240">7</text>`;
    if (L.isNum(c)) return `${panel(TONE[+c])}<path d="M4.5 55C19 45 38 63 55.5 50v23a6.5 6.5 0 0 1-6.5 6.5H11A6.5 6.5 0 0 1 4.5 73Z" fill="#FFFFFF" opacity=".15"/><text x="30" y="43" font-size="${c.length > 1 ? 41 : 52}" fill="#FFFFFF">${c}</text>`;
    if (c === 'x2') return `${panel('#FFE9B0')}${burst(30, 42, 11, 27, 19, '#CB2A77')}<text x="30" y="43" font-size="27" fill="#FFFFFF">×2</text>`;
    if (c[0] === '+') return `${panel('#FFE9B0')}${burst(30, 42, 11, 27, 19, '#F0B429')}<text x="30" y="43" font-size="${c.length > 2 ? 21 : 27}" fill="#5A1240">${c}</text>`;
    if (c === 'F') return `${panel('#BDE8FF')}<g fill="none" stroke="#1768A6" stroke-width="3.6" stroke-linecap="round">${[0, 60, 120].map(a => `<path d="M30 14v42M24.5 18.5l5.5 5 5.5-5M24.5 51.5l5.5-5 5.5 5" transform="rotate(${a} 30 35)"/>`).join('')}</g>${label('Freeze', '#0F4A7A')}`;
    if (c === 'T') return `${panel('#FF8A3D')}<g stroke="#FF8A3D" stroke-width="2.5" fill="#FFF8E6"><rect x="9" y="19" width="22" height="31" rx="4" transform="rotate(-14 20 34)"/><rect x="29" y="19" width="22" height="31" rx="4" transform="rotate(14 40 34)"/><rect x="18.5" y="14" width="23" height="33" rx="4"/></g><text x="30" y="31" font-size="27" fill="#A83E0B">3</text>${label('Take Three', '#5E2002')}`;
    return `${panel('#EAF7EF')}<circle cx="30" cy="35" r="15.5" fill="none" stroke="#FFFFFF" stroke-width="12"/><circle cx="30" cy="35" r="15.5" fill="none" stroke="#D8392B" stroke-width="12" stroke-dasharray="12.17 12.17" stroke-dashoffset="6"/><circle cx="30" cy="35" r="21.5" fill="none" stroke="#14532D" stroke-width="1.5"/><circle cx="30" cy="35" r="9.5" fill="none" stroke="#14532D" stroke-width="1.5"/>${label('Lifeline', '#14532D')}`;
  }
  const NAMES = Object.assign({}, L.CARD_NAMES, { x2: 'Double' });
  const cardHtml = c => `<svg class="l7c" viewBox="0 0 60 84" role="img" aria-label="${NAMES[c] || c}"><rect width="60" height="84" rx="10" fill="#FFF8E6"/>${face(c)}</svg>`;
  const BACK = `<svg class="l7c" viewBox="0 0 60 84" aria-hidden="true"><rect width="60" height="84" rx="10" fill="#FFF8E6"/>${panel('#C92C78')}<g opacity=".28">${burst(30, 42, 12, 40, 10, '#FFFFFF')}</g><path d="M30 17L48 42 30 67 12 42Z" fill="#5A1240" stroke="#FFCC3E" stroke-width="2.5" stroke-linejoin="round"/><text x="30" y="43" font-size="29" fill="#FFCC3E">7</text></svg>`;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  window.BLViews.lucky = {
    cardHtml,
    mount(el, ctx) {
      const tv = ctx.mode === 'tv';
      el.innerHTML = `
        <div class="l7${tv ? ' tv' : ''}">
          <div class="l7-table">
            <div class="l7-felt" aria-hidden="true"></div>
            <div class="l7-seats"></div>
            <button type="button" class="l7-deck" aria-label="Flip a card" ${tv ? 'tabindex="-1"' : ''}><span class="l7-pile" aria-hidden="true">${`<i>${BACK}</i>`.repeat(4)}</span></button>
            <p class="l7-prompt" role="status"></p>
            <div class="l7-show" hidden></div>
          </div>
          ${tv ? '' : `<div class="l7-me">
            <div class="l7-head"><span class="l7-tok"></span><span class="l7-id"><b></b><small></small></span><span class="l7-mods"></span><span class="l7-sum"></span></div>
            <div class="l7-slots"></div>
            <div class="l7-act"></div>
          </div>`}
        </div>`;
      const q = s => el.querySelector(s), root = q('.l7'), table = q('.l7-table'), seatBox = q('.l7-seats'), deck = q('.l7-deck'), show = q('.l7-show'), prompt = q('.l7-prompt');
      const mine = { tok: q('.l7-head .l7-tok'), name: q('.l7-id b'), total: q('.l7-id small'), mods: q('.l7-mods'), sum: q('.l7-sum'), slots: q('.l7-slots'), act: q('.l7-act') };
      let snap = null, shown = null, front = -1, seen = 0, planned = 0, busy = false, dead = false, queue = [], landing = null, holdTill = 0, ended = false, sending = 0;
      const flags = {};
      const hush = () => !tv && ctx.quiet();
      const sfx = n => { if (!hush()) UI.sfx(n); };
      const still = () => dead || document.hidden || UI.calm();
      const wait = ms => new Promise(r => setTimeout(r, still() ? 0 : ms));
      const name = i => ctx.names[i] || snap.state.players[i].name;
      const isMe = i => ctx.mode === 'online' && i === snap.viewer;
      const put = (box, html) => { if (box.dataset.html === html) return false; box.innerHTML = html; box.dataset.html = html; return true; };
      const cell = (c, cls = '') => `<span class="c ${cls}">${cardHtml(c)}</span>`;

      // What's on the table right now. It trails the real game while cards are in the air.
      const blank = () => ({ n: [], m: [], life: false, st: 'in', dup: null, x: null, held: [] });
      function copy(s) {
        const t = s.todo.filter(x => x.k === 'three');
        return { round: s.round, total: s.total.slice(), gain: s.phase === 'tally' ? s.gain : null, hands: s.hands.map((h, i) => ({ n: h.n.slice(), m: h.m.slice(), life: h.life, st: h.st, dup: h.dup, x: h.st === 'bust' ? String(h.dup) : null, held: [].concat(...t.filter(x => x.p === i).map(x => x.held)) })) };
      }

      // ------------------------------------------------------- where things go
      function layout() {
        const w = table.clientWidth, h = table.clientHeight;
        if (!snap || !shown || !w || !h) return;
        const n = shown.hands.length, wide = w > h * 1.1, others = tv ? n : n - 1;
        const few = others <= 2 ? 1.28 : others <= 4 ? 1.12 : 1;
        const u = tv ? clamp(Math.min(w / 880, h / 480), 0.8, 4) * (n <= 4 ? 1.15 : 1) : wide ? clamp(Math.min(w / 700, h / 400) * few, 0.72, 1.8) : clamp(Math.min(w / 390, h / 430) * few, 0.76, 1.7);
        const dw = tv ? h * 0.21 : Math.min(w * (wide ? 0.17 : others <= 2 ? 0.33 : 0.285), h * (wide ? 0.31 : others > 4 ? 0.215 : others <= 2 ? 0.28 : 0.245));
        table.style.setProperty('--u', `${u.toFixed(3)}px`);
        table.style.setProperty('--dw', `${dw.toFixed(1)}px`);
        table.classList.toggle('crowd', !tv && others >= 6);
        table.style.setProperty('--dy', others > 4 && !tv && !wide ? '50%' : wide ? (tv ? '48%' : '57%') : others <= 2 ? '60%' : '57%');
        Array.from(seatBox.children).forEach((cell, i) => {
          const [x, y] = tv ? UI.ring(i, n) : i === front ? [50, 112] : UI.around((i - front - 1 + n) % n, others, wide);
          cell.style.left = `${x}%`;
          cell.style.top = `${y}%`;
          cell.classList.toggle('front', !tv && i === front);
        });
      }
      function build() {
        const n = shown.hands.length;
        if (seatBox.children.length === n) return;
        seatBox.innerHTML = Array.from({ length: n }, (_, i) => `<button type="button" class="l7-seat" data-i="${i}" ${tv ? 'tabindex="-1"' : ''}><span class="l7-tok"></span><span class="l7-tag"><b></b><small></small></span><span class="l7-cards"></span></button>`).join('');
      }

      // --------------------------------------------------------------- drawing
      // A card still in the air doesn't count yet.
      function worth(i) {
        const h = shown.hands[i], k = landing && landing.p === i ? landing.kind : '';
        return L.points(k === 'n' ? Object.assign({}, h, { n: h.n.slice(0, -1) }) : k === 'm' ? Object.assign({}, h, { m: h.m.slice(0, -1) }) : h);
      }
      // The little sign on each player: what their cards add up to, or how their round ended.
      function badge(i) {
        const h = shown.hands[i], f = flags[i] && flags[i].till > Date.now() ? flags[i] : null;
        if (f) return `<em class="l7-flag ${f.tone}">${esc(f.text)}</em>`;
        if (shown.gain) return `<em class="l7-pts ${shown.gain[i] ? 'gain' : 'none'}">+${shown.gain[i]}</em>`;
        if (h.st === 'bust') return '<em class="l7-pts bust">Bust</em>';
        const w = worth(i);
        return w || h.n.length > (hides(i, 'n') ? 1 : 0) ? `<em class="l7-pts ${h.st}">${w}</em>` : '';
      }
      const hides = (i, kind) => !!landing && landing.p === i && landing.kind === kind;
      function numbers(i) {
        const h = shown.hands[i], out = h.n.map((n, k) => cell(String(n), `${h.st === 'bust' && n === h.dup ? 'dup' : ''}${hides(i, 'n') && k === h.n.length - 1 ? ' wait' : ''}`));
        if (h.x != null) out.push(cell(h.x, `${h.st === 'bust' ? 'dup' : ''}${hides(i, 'x') ? ' wait' : ''}`));
        return out;
      }
      function extras(i) {
        const h = shown.hands[i];
        return h.m.map((m, k) => cell(m, hides(i, 'm') && k === h.m.length - 1 ? 'wait' : '')).concat(h.life ? [cell('L', hides(i, 'L') ? 'wait' : '')] : [], h.held.map((c, k) => cell(c, hides(i, 'held') && k === h.held.length - 1 ? 'wait' : '')));
      }
      function paint() {
        if (dead || !shown) return;
        const s = snap.state, over = s.winner != null, ask = !busy && L.asking(s), three = !busy && L.forced(s), tally = !busy && s.phase === 'tally';
        const my = !busy && !over && snap.canAct && !tally, picks = ask && my ? L.targets(s) : [];
        Array.from(seatBox.children).forEach((box, i) => {
          const h = shown.hands[i], on = !busy && !over && !tally && s.turn === i;
          put(box.children[0], `${UI.piece(ctx.pieces[i], name(i))}${badge(i)}`);
          const [b, small] = box.children[1].children, tot = String(shown.total[i]);
          if (b.textContent !== name(i)) b.textContent = name(i);
          if (small.textContent !== tot) small.textContent = tot;
          put(box.children[2], `<span>${numbers(i).join('')}</span><span>${extras(i).join('')}</span>`);
          box.className = `l7-seat ${h.st}${on ? ' on' : ''}${i === front && !tv ? ' front' : ''}${picks.includes(i) ? ' pick' : ''}${over && s.winner === i ? ' won' : ''}${h.n.length >= 7 ? ' seven' : ''}`;
          box.disabled = !picks.includes(i);
          box.setAttribute('aria-label', `${name(i)}, ${tot} points${picks.includes(i) ? ', give it to them' : ''}`);
        });
        const flip = (my && !ask) || (tally && !over && !tv);
        root.classList.toggle('ready', flip);
        deck.disabled = !flip;
        deck.setAttribute('aria-label', tally ? 'Deal the next round' : 'Flip a card');
        deck.querySelectorAll('i').forEach((x, k) => { x.hidden = k > 0 && s.deck.length < k * 14; });
        if (ask) {
          show.hidden = false;
          put(show, cell(ask.c));
        } else if (!busy) show.hidden = true;
        const who = i => (isMe(i) ? 'You' : name(i));
        const say = over || busy ? '' : ask ? (my ? '' : `${name(s.turn)} is choosing who gets it`) : tally ? (tv ? 'Deal the next round from your phone' : 'Tap to deal') : three ? (my ? (three.left === 1 ? 'Flip one more' : `Flip ${three.left} more`) : `${name(s.turn)} has to flip ${three.left}`) : my ? 'Tap to flip' : tv ? `${name(s.turn)}, flip or stay?` : '';
        if (!busy || !say) { if (prompt.textContent !== say) prompt.textContent = say; }
        ctx.title(busy || over || tally ? (tally && !over ? '' : null) : my && ask ? { F: 'Freeze who?', T: 'Who takes three?', L: 'Who gets the Lifeline?' }[ask.c] : '');
        if (!tv) paintMine({ s, over, ask, three, tally, my, picks, who });
      }
      function paintMine({ s, over, ask, three, tally, my, picks, who }) {
        const h = shown.hands[front], pts = worth(front);
        put(mine.tok, UI.piece(ctx.pieces[front], name(front)));
        mine.name.textContent = name(front);
        mine.total.textContent = `${shown.total[front]} of ${s.goal}`;
        put(mine.mods, extras(front).join(''));
        const f = flags[front] && flags[front].till > Date.now() ? flags[front] : null;
        put(mine.sum, f ? `<em class="l7-flag ${f.tone}">${esc(f.text)}</em>` : shown.gain ? `<b class="gain">+${shown.gain[front]}</b><small>this round</small>` : `<b class="${h.st}">${pts}</b><small>this round</small>`);
        const cards = numbers(front);
        put(mine.slots, Array.from({ length: 7 }, (_, i) => `<span class="slot${cards[i] ? ' full' : ''}">${cards[i] || ''}</span>`).join(''));
        mine.slots.style.setProperty('--full', String(Math.min(7, h.n.length)));
        q('.l7-me').className = `l7-me ${h.st}${my ? ' my' : ''}${h.n.length >= 7 ? ' seven' : ''}`;
        let html;
        if (over) html = '';
        else if (tally) html = `<button type="button" class="btn big gold" data-a="deal">Deal round ${s.round + 1}</button>`;
        else if (my && ask) html = `<div class="l7-who">${picks.map(i => `<button type="button" data-to="${i}">${UI.piece(ctx.pieces[i], name(i))}<b>${esc(isMe(i) || (ctx.local && i === front) ? 'You' : name(i))}</b></button>`).join('')}</div>`;
        else if (my && three) html = `<p><b>Take Three!</b> ${three.left === 1 ? 'One more card to flip.' : `${three.left} cards to flip.`}</p>`;
        else if (my) html = L.legal(s, { stay: true }, s.turn) ? `<button type="button" class="btn big gold" data-a="stay">Stay and bank ${L.points(s.hands[s.turn])}</button>` : '<p>Tap the deck to flip your first card.</p>';
        else if (busy) html = mine.act.dataset.html || '';
        else html = `<p>${h.st === 'bust' ? '<b>Bust!</b> Nothing for you this round.' : h.st === 'stay' ? `<b>${pts} banked.</b> You’re safe this round.` : h.st === 'frozen' ? `<b>Frozen.</b> You keep your ${pts}.` : `${esc(name(s.turn))} is up.`}</p>`;
        put(mine.act, html);
        mine.act.classList.toggle('off', busy);
      }
      function flag(i, text, tone, ms = 1500) { flags[i] = { text, tone, till: Date.now() + ms }; setTimeout(() => { if (!dead) paint(); }, ms + 30); }

      // ----------------------------------------------------------- the action
      // Cards that are still to be shown go in a queue and play one after another.
      async function run() {
        if (busy) return;
        busy = true;
        paint();
        while (queue.length && !dead) await play(queue.shift(), queue.length > 6 ? 0.62 : 1);
        busy = false;
        if (!dead) settle();
      }
      // Everything has landed: show the game as it really stands.
      function settle() {
        const s = snap.state, f = tv ? -1 : snap.viewer, turned = front >= 0 && f !== front;
        shown = copy(s);
        landing = null;
        sending = 0;
        front = f;
        build();
        paint();
        layout();
        if (turned) { const box = q('.l7-me'); box.classList.remove('turned'); void box.offsetWidth; box.classList.add('turned'); }
        if (s.winner != null && !ended) { ended = true; holdTill = Date.now() + 1900; setTimeout(() => { if (!dead) ctx.redraw(); }, 1950); }
        else if (snap.canAct && s.phase === 'play' && ctx.mode === 'online' && turnFor !== s.ev) { turnFor = s.ev; sfx('turn'); BL.buzz(20); }
      }
      let turnFor = -1;
      const anchor = i => (!tv && i === front ? mine.tok : seatBox.children[i].children[0]);
      async function play(e, pace) {
        const h = shown.hands[e.p];
        if (e.k === 'round') { await sweep(); return; }
        if (e.k === 'stay') {
          h.st = 'stay';
          flag(e.p, `Banks ${e.n}`, 'good');
          sfx('lock');
          paint();
          await wait(620 * pace);
          return;
        }
        if (e.k === 'give') { await give(e, pace); return; }
        // A card comes off the deck and turns over on its way to whoever flipped it.
        const c = e.c, side = e.r === 'action' || e.r === 'spare';
        let to;
        if (side) {
          show.hidden = false;
          put(show, cell(c, 'wait'));
          paint();
          to = show.firstElementChild;
        } else {
          let kind = 'n';
          if (e.r === 'bust' || e.r === 'saved') { h.x = c; kind = 'x'; }
          else if (e.r === 'held') { h.held.push(c); kind = 'held'; }
          else if (L.isNum(c)) h.n.push(+c);
          else if (c === 'L') { h.life = true; kind = 'L'; } else { h.m.push(c); kind = 'm'; }
          landing = { p: e.p, kind };
          paint();
          to = (!tv && e.p === front ? q('.l7-me') : seatBox.children[e.p]).querySelector('.wait');
        }
        const top = deck.querySelector('.l7-pile i');
        sfx('flip');
        if (to) await UI.fly({ from: top, to, front: cardHtml(c), back: BACK, ms: (e.d ? 430 : 640) * pace, lift: tv ? 70 : 34, spin: 0 });
        if (dead) return;
        landing = null;
        if (side) { put(show, cell(c)); await wait(420 * pace); return; }
        if (e.r === 'bust') {
          h.st = 'bust'; h.dup = +c;
          flag(e.p, 'Bust!', 'bad', 1700);
          sfx('bust');
          if (e.p === snap.viewer) BL.buzz([60, 40, 120]);
          paint();
          await wait(950 * pace);
        } else if (e.r === 'saved') {
          flag(e.p, 'Saved!', 'good');
          sfx('save');
          paint();
          await wait(780 * pace);
          h.x = null; h.life = false;
          paint();
        } else if (e.r === 'lucky') {
          flag(e.p, 'Lucky Seven!', 'win', 2600);
          sfx('win');
          UI.cheer();
          paint();
          await wait(1500);
        } else {
          paint();
          await wait((e.d ? 40 : 190) * pace);
        }
      }
      async function give(e, pace) {
        const h = shown.hands[e.to], held = shown.hands[e.p].held, k = held.indexOf(e.c);
        const from = (show.hidden || !show.firstElementChild ? anchor(e.p) : show.firstElementChild).getBoundingClientRect();
        if (k >= 0) held.splice(k, 1);
        show.hidden = true;
        if (e.c === 'L') { h.life = true; landing = { p: e.to, kind: 'L' }; }
        paint();
        const to = e.c === 'L' ? (!tv && e.to === front ? q('.l7-me') : seatBox.children[e.to]).querySelector('.wait') : anchor(e.to);
        sfx('card');
        if (to) await UI.fly({ from, to, front: cardHtml(e.c), back: BACK, ms: 520 * pace, turn: false, lift: 26 });
        if (dead) return;
        landing = null;
        if (e.c === 'F') { h.st = 'frozen'; flag(e.to, 'Frozen!', 'ice'); sfx('freeze'); }
        else if (e.c === 'T') { flag(e.to, 'Take three!', 'hot'); sfx('bad'); }
        else { flag(e.to, 'Lifeline!', 'good'); sfx('save'); }
        if (isMe(e.to) && e.c !== 'L') BL.buzz([40, 30, 40]);
        paint();
        await wait(720 * pace);
      }
      // A new round: every card on the table slides back under the deck.
      async function sweep() {
        const at = deck.getBoundingClientRect(), all = still() ? [] : Array.from(root.querySelectorAll('.l7-cards .c, .l7-me .c')).filter(x => x.offsetParent).slice(0, 60);
        if (all.length && all[0].animate) {
          sfx('card');
          all.forEach((x, i) => {
            const r = x.getBoundingClientRect();
            x.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.7 }, { transform: `translate(${at.left + at.width / 2 - r.left - r.width / 2}px, ${at.top + at.height / 2 - r.top - r.height / 2}px) rotate(${(i % 5) * 9 - 18}deg) scale(0.8)`, opacity: 0 }], { duration: 400, delay: Math.min(i * 9, 200), easing: 'cubic-bezier(.5,0,.7,1)', fill: 'both' });
          });
          await wait(600);
        }
        if (dead) return;
        shown = { round: snap.state.round, total: snap.state.phase === 'tally' ? snap.state.total.map((t, i) => t - snap.state.gain[i]) : snap.state.total.slice(), gain: null, hands: snap.state.hands.map(blank) };
        paint();
      }

      // ------------------------------------------------------------- your move
      // A tap that beats the last card's landing is simply ignored: the deck isn't ready yet.
      function go(move) {
        if (busy || !snap || !snap.canAct || Date.now() - sending < 1500) return;
        sending = Date.now();
        ctx.send(move);
      }
      const s = () => snap.state;
      if (!tv) {
        deck.addEventListener('click', () => {
          if (!snap || busy) return;
          if (s().phase === 'tally') { if (s().winner == null) go({ next: true, round: s().round }); } else if (!L.asking(s())) { BL.buzz(10); go({ hit: true, ev: s().ev }); }
        });
        root.addEventListener('click', e => {
          const b = e.target.closest('[data-to], .l7-seat.pick, [data-a]');
          if (!b) return;
          if (b.dataset.a === 'stay') go({ stay: true, ev: s().ev });
          else if (b.dataset.a === 'deal') go({ next: true, round: s().round });
          else if (b.dataset.to != null || b.classList.contains('pick')) { UI.sfx('tap'); go({ to: +(b.dataset.to != null ? b.dataset.to : b.dataset.i), ev: s().ev }); }
        });
      }
      const unfit = [UI.fit(root), UI.fit(table, layout)];

      return {
        holdMs: 2600,
        holdResult: () => busy || Date.now() < holdTill,
        render(sn) {
          const st = sn.state, first = !snap;
          snap = sn;
          const opening = first && st.round === 1 && st.mv === 0 && !still();
          if (first) {
            front = tv ? -1 : sn.viewer;
            shown = opening ? { round: 1, total: st.total.map(() => 0), gain: null, hands: st.hands.map(blank) } : copy(st);
            planned = st.round;
            seen = opening ? 0 : st.ev;
            build();
            layout();
          }
          const missed = st.ev < seen || st.ev - seen > 40 || st.round > planned + 1 || st.round < planned;
          const news = missed ? [] : st.log.slice(Math.max(0, st.log.length - (st.ev - seen)));
          seen = st.ev;
          if (!missed && st.round !== planned) { const at = news.findIndex(e => e.d); queue.push(...news.slice(0, Math.max(0, at)), { k: 'round' }, ...news.slice(Math.max(0, at))); } else queue.push(...news);
          planned = st.round;
          if (missed) queue = [];
          if (busy) return;
          if (queue.length) run(); else settle();
        },
        refresh: () => paint(),
        destroy() { dead = true; queue = []; unfit.forEach(f => f()); document.querySelectorAll('.fly').forEach(x => x.remove()); },
      };
    },
  };
})();
