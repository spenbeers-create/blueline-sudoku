/* Lucky Seven on a phone, for 2 to 8: everyone else's cards and points up top, the
   card that was just turned over and what it did, then your seven slots and two big
   buttons, Flip and Stay. Everything is face up, so nothing hides between turns
   when one phone is passed round. */
(() => {
  'use strict';
  const V = window.BLViews, BL = window.BL, esc = BL.esc;
  const G = () => window.BLGames.lucky;
  const COLORS = ['#6F9BFF', '#FF8A5B', '#4CC38A', '#F5C451', '#C38BFF', '#FF6FA8', '#4DD0E1', '#B9C4D6'];
  const ICON = {
    F: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M12 6 9.500 3.800M12 6l2.500-2.200M12 18l-2.500 2.200M12 18l2.500 2.200M6.800 9 3.700 9.800M6.800 9 6 5.900M17.200 15l3.100-.8M17.200 15l.8 3.100M17.200 9l.8-3.100M17.200 9l3.100.8M6.800 15 6 18.100M6.800 15l-3.100-.8"/></svg>',
    T: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.500" y="8" width="8" height="12" rx="1.500" transform="rotate(-14 6.500 14)"/><rect x="13.500" y="8" width="8" height="12" rx="1.500" transform="rotate(14 17.500 14)"/><rect class="f" x="8" y="5" width="8" height="12" rx="1.500"/></svg>',
    L: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.800"/><path d="m5.600 5.600 3.700 3.700M14.700 14.700l3.700 3.700M18.400 5.600l-3.700 3.700M9.300 14.700l-3.700 3.700"/></svg>',
  };
  const label = c => (c === 'x2' ? '×2' : c);
  const say = c => (c === 'x2' ? 'the double' : G().CARD_NAMES[c] || c);
  const kindOf = c => (G().isNum(c) ? 'num' : ICON[c] ? `act ${c}` : 'mod');
  function cardHtml(c, cls = '') {
    c = String(c);
    const num = G().isNum(c);
    return `<span class="l7c ${kindOf(c)} ${cls}"${num ? ` style="--h:${(+c * 47 + 200) % 360}"` : ''}><b>${ICON[c] || label(c)}</b></span>`;
  }
  // Seven slots: the cards, then empty places. A busting double is shown on top.
  function slots(h, freshN) {
    const out = h.n.map(n => cardHtml(n, `${h.dup === n ? 'dup' : ''}${freshN === n ? ' fresh' : ''}`));
    for (let k = h.n.length; k < 7; k++) out.push('<span class="l7c empty"></span>');
    return out.join('');
  }
  const extras = h => h.m.map(m => cardHtml(m)).join('') + (h.life ? cardHtml('L') : '');

  let audio = null;
  const soundOn = () => (BL.store.get('luckyPrefs', {}) || {}).sound !== false;
  function sound(kind) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const t0 = audio.currentTime;
      const tone = (f, at, dur, vol, type = 'triangle', to) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t0 + at);
        if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + at + dur);
        g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
        o.connect(g).connect(audio.destination); o.start(t0 + at); o.stop(t0 + at + dur + 0.02);
      };
      const swish = () => {
        const len = Math.floor(audio.sampleRate * 0.09), buf = audio.createBuffer(1, len, audio.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
        const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
        src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 2200; g.gain.value = 0.45;
        src.connect(f).connect(g).connect(audio.destination); src.start(t0);
      };
      if (kind === 'flip') swish();
      else if (kind === 'stay') { tone(660, 0, 0.1, 0.06); tone(880, 0.08, 0.14, 0.06); }
      else if (kind === 'bust') { swish(); tone(300, 0.05, 0.4, 0.09, 'sawtooth', 80); }
      else if (kind === 'freeze') [1760, 1480, 1245].forEach((f, i) => tone(f, i * 0.06, 0.2, 0.05, 'sine'));
      else if (kind === 'special') { swish(); tone(740, 0.05, 0.14, 0.06); }
      else if (kind === 'saved') { swish(); tone(392, 0.05, 0.12, 0.07); tone(784, 0.17, 0.2, 0.07); }
      else if (kind === 'lucky') [523, 587, 659, 784, 880, 1047, 1319].forEach((f, i) => tone(f, i * 0.07, 0.22, 0.08));
      else if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.26, 0.09));
    } catch (e) { /* no sound */ }
  }
  const soundFor = es => {
    const has = f => es.some(f);
    return has(e => e.r === 'lucky') ? 'lucky' : has(e => e.r === 'bust') ? 'bust' : has(e => e.r === 'saved') ? 'saved'
      : has(e => e.k === 'give' && e.c === 'F') ? 'freeze' : has(e => e.k === 'give' || e.r === 'action') ? 'special' : has(e => e.k === 'stay') ? 'stay' : 'flip';
  };

  // What the last move did, in words. me = -1 when nobody should be called "you".
  const lastMove = s => s.log.filter(e => e.t === s.mv);
  // The card to show in the middle: the last one flipped, or a dealt one waiting to be played.
  const shown = s => { const es = lastMove(s).filter(e => e.k === 'flip'), f = es.filter(e => !e.d); return f[f.length - 1] || es.filter(e => e.r === 'action').pop(); };
  const initial = name => { const m = /^Player (d)$/.exec(name); return esc(m ? m[1] : name[0].toUpperCase()); };
  function describe(s, nameOf, me) {
    const es = lastMove(s), out = [];
    if (es.some(e => e.d)) out.push('Everyone gets a card.');
    for (const e of es) {
      const who = e.p === me ? 'You' : nameOf(e.p), self = e.to === e.p, to = e.to === me ? 'you' : e.to != null ? nameOf(e.to) : '';
      if (e.k === 'stay') out.push(`${who} stayed with ${e.n}.`);
      else if (e.k === 'give') {
        if (e.c === 'F') out.push(self ? `${who} had to freeze.` : `${who} froze ${to}.`);
        else if (e.c === 'T') out.push(self ? `${who} will Take Three.` : `${who} made ${to} Take Three.`);
        else out.push(`${who} gave ${to} a Lifeline.`);
      } else if (e.r === 'bust') out.push(`${who} flipped another ${e.c}. Bust!`);
      else if (e.r === 'saved') out.push(`${who} flipped another ${e.c}, but a Lifeline cancelled it.`);
      else if (e.r === 'lucky') out.push(`${who} flipped ${e.c}. That’s a Lucky Seven!`);
      else if (e.r === 'held') out.push(`${who} flipped ${say(e.c)}, saved for after these cards.`);
      else if (!e.d) out.push(`${who} flipped ${e.c === 'L' ? 'a Lifeline' : say(e.c)}.`);
      else if (e.r === 'action') out.push(`${who} got ${say(e.c)}.`);
    }
    return out.join(' ');
  }
  // The short word beside a player's points.
  function status(s, i) {
    const h = s.hands[i], t = G().forced(s);
    if (h.st === 'bust') return { k: 'bust', t: 'Bust' };
    if (h.n.length >= 7) return { k: 'lucky', t: 'Lucky Seven!', short: '7!' };
    if (s.phase === 'tally') return { k: 'in', t: `+${s.gain[i]}` };
    if (h.st === 'frozen') return { k: 'frozen', t: `Frozen ${G().points(h)}`, short: `❄︎ ${G().points(h)}` };
    if (h.st === 'stay') return { k: 'stay', t: `Stayed ${G().points(h)}`, short: `✓ ${G().points(h)}` };
    if (t && t.p === i && t.left > 0) return { k: 'three', t: `${t.left} to flip`, short: `flip ${t.left}` };
    return { k: 'in', t: String(G().points(h)) };
  }

  V.lucky = {
    COLORS, cardHtml, slots, extras, describe, status, lastMove, shown, initial, sound, soundFor,
    mount(el, ctx) {
      el.innerHTML = `
        <div class="l7">
          <div class="l7-foes"></div>
          <div class="l7-mid" aria-live="polite"><div class="l7-last"></div><p></p></div>
          <section class="l7-me">
            <header><i class="e8-av"></i><b></b><span class="l7-tot"></span><em class="l7-st"></em></header>
            <div class="l7-slots"></div>
            <div class="l7-x"></div>
          </section>
          <div class="l7-acts"></div>
        </div>`;
      const q = x => el.querySelector(x), acts = q('.l7-acts');
      let snap = null, seenEv = -1, modeKey = '', armAt = 0, sentEv = -1;
      const nameOf = i => (ctx.names && ctx.names[i]) || snap.state.players[i].name;

      acts.addEventListener('click', e => {
        const b = e.target.closest('[data-m]');
        if (!b || !snap) return;
        const s = snap.state;
        // Buttons change places as the game moves on, so a double tap must not land on a new one.
        if (Date.now() < armAt || sentEv === s.ev) return;
        const m = JSON.parse(b.dataset.m);
        m.ev = s.ev;
        sentEv = s.ev;
        setTimeout(() => { if (sentEv === s.ev) sentEv = -1; }, 2500);
        ctx.send(m);
      });

      function foe(s, i, small) {
        const h = s.hands[i], st = status(s, i), turn = s.turn === i && s.phase === 'play' && s.winner == null;
        return `<div class="l7-foe ${h.st}${turn ? ' turn' : ''}${s.winner === i ? ' won' : ''}" style="--c:${COLORS[i % 8]}">
          <i class="e8-av">${initial(nameOf(i))}</i><b>${esc(nameOf(i))}</b><span class="l7-tot">${s.total[i]}</span>
          <span class="l7-row">${h.n.map(n => cardHtml(n, `xs${h.dup === n ? ' dup' : ''}`)).join('')}${h.m.map(m => cardHtml(m, 'xs')).join('')}${h.life ? cardHtml('L', 'xs') : ''}</span>
          <em class="l7-st ${st.k}" aria-label="${esc(st.t)}">${esc((small && st.short) || st.t)}</em></div>`;
      }

      function paint() {
        const s = snap.state, me = snap.viewer, n = s.hands.length, over = G().over(s), g = G();
        const es = lastMove(s), fresh = seenEv >= 0 && s.ev !== seenEv;
        const order = Array.from({ length: n - 1 }, (_, k) => (me + 1 + k) % n);
        q('.l7-foes').dataset.n = order.length;
        q('.l7-foes').innerHTML = order.map(i => foe(s, i, order.length > 3)).join('');

        const last = shown(s);
        q('.l7-last').innerHTML = last ? cardHtml(last.c, `${last.r}${fresh ? ' fresh' : ''}`) : '<span class="l7c back"></span>';
        const mine = snap.canAct && !over && s.phase === 'play', ask = g.asking(s), three = g.forced(s);
        const you = !ctx.local;
        let now = '';
        if (over) now = s.winner === me && you ? 'You win!' : `${nameOf(s.winner)} wins!`;
        else if (s.phase === 'tally') now = `Round ${s.round} is over.${Math.max(...s.total) >= s.goal ? ' It’s a tie at the top, so play on!' : ''}`;
        else if (!mine) now = ask ? `${nameOf(s.turn)} is choosing who gets ${say(ask.c)}…` : `${nameOf(s.turn)}’s turn…`;
        else {
          const w = you ? '' : `${nameOf(me)}: `;
          now = ask ? `${w}${ask.c === 'L' ? 'Who gets your spare Lifeline?' : ask.c === 'F' ? 'Who do you freeze?' : 'Who has to Take Three?'}`
            : three ? `${w}Take Three. ${three.left} more to flip.` : you ? 'Your turn. Flip or stay?' : `${nameOf(me)}’s turn. Flip or stay?`;
        }
        const said = describe(s, nameOf, you ? me : -1);
        q('.l7-mid p').innerHTML = `${said ? `<span>${esc(said)}</span>` : ''}<b>${esc(now)}</b>`;

        const h = s.hands[me], st = status(s, me), box = q('.l7-me');
        box.className = `l7-me ${h.st}${mine ? ' turn' : ''}${h.n.length >= 7 ? ' lucky' : ''}`;
        box.style.setProperty('--c', COLORS[me % 8]);
        q('.l7-me .e8-av').textContent = initial(nameOf(me));
        q('.l7-me header b').textContent = you ? `${nameOf(me)}${nameOf(me) === 'You' ? '' : ' (you)'}` : nameOf(me);
        q('.l7-me .l7-tot').textContent = `${s.total[me]} of ${s.goal}`;
        const stEl = q('.l7-me .l7-st');
        stEl.className = `l7-st ${st.k}`;
        stEl.textContent = st.k === 'in' && s.phase === 'play' ? `This round: ${st.t}` : st.t;
        const mineNew = fresh && last && last.p === me && last.r !== 'bust' && g.isNum(last.c) ? +last.c : -1;
        q('.l7-slots').innerHTML = slots(h, mineNew);
        q('.l7-x').innerHTML = extras(h) || '<small>Bonus cards and Lifelines go here</small>';

        // Buttons
        let html = '', key = 'wait';
        const btn = (m, cls, t) => `<button type="button" class="btn ${cls}" data-m='${JSON.stringify(m)}'>${t}</button>`;
        if (!over && s.phase === 'tally' && snap.canAct) { key = 'next'; html = btn({ next: true, round: s.round }, 'primary big wide', 'Deal the next round'); }
        else if (mine && ask) {
          key = `ask${s.ev}`;
          html = g.targets(s).map(i => `<button type="button" class="btn l7-to" style="--c:${COLORS[i % 8]}" data-m='${JSON.stringify({ to: i })}'><i class="e8-av">${initial(nameOf(i))}</i><span><b>${i === me ? (you ? 'Me' : `${esc(nameOf(i))} (me)`) : esc(nameOf(i))}</b><small>${g.points(s.hands[i])}${g.targets(s).length > 4 ? ' pts' : ' this round'}</small></span></button>`).join('');
        } else if (mine && three) { key = `three${me}`; html = btn({ hit: true }, 'primary big wide', `Flip (${three.left} to go)`); }
        else if (mine) {
          key = `turn${me}`;
          const can = g.legal(s, { stay: true }, me);
          html = btn({ hit: true }, 'primary big', 'Flip') + btn({ stay: true }, 'big l7-stay', can ? `Stay with ${g.points(h)}` : 'Stay').replace('<button', can ? '<button' : '<button disabled');
        }
        if (key !== modeKey) { armAt = modeKey ? Date.now() + 450 : 0; modeKey = key; }
        acts.className = `l7-acts${mine && ask ? ` ask${g.targets(s).length > 4 ? ' many' : ''}` : ''}`;
        acts.innerHTML = html;
        acts.hidden = over;

        if (fresh && soundOn() && !(ctx.quiet && ctx.quiet())) { sound(soundFor(es)); if (over) setTimeout(() => sound('win'), 700); }
        if (fresh && BL.buzz && last && last.p === me && (last.r === 'bust' || last.r === 'lucky')) BL.buzz(last.r === 'bust' ? [60, 40, 120] : [40, 30, 40, 30, 120]);
        seenEv = s.ev;
      }
      return {
        render(sn) { snap = sn; paint(); },
        refresh() { if (snap) paint(); },
        destroy() {},
      };
    },
  };
})();
