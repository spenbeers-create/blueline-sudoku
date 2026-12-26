/* The shared kit every screen draws with: player pieces, the blue line (players join
   it, wait on it, race along it and take turns across it), settings rows, card flights,
   QR codes, sounds and the winner's confetti. */
(() => {
  'use strict';
  const BL = window.BL, esc = BL.esc;
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

  // --------------------------------------------------------- player pieces
  // Everyone gets a piece: a color and a shape, so it's clear who's who even without color.
  const PIECES = [
    { name: 'Blue circle', c: '#5B8CFF' }, { name: 'Coral square', c: '#FF7553' }, { name: 'Green hexagon', c: '#35C97C' }, { name: 'Yellow scallop', c: '#FFCC3E' },
    { name: 'Violet diamond', c: '#B07CFF' }, { name: 'Pink star', c: '#FF85C0' }, { name: 'Cyan clover', c: '#35CBE0' }, { name: 'Cream pebble', c: '#EADFC6' },
  ];
  // A closed shape that swells n times around the middle.
  function lobes(n, r, amp, turn) {
    let d = '';
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2, q = r + amp * Math.cos(n * a);
      d += `${i ? 'L' : 'M'}${(20 + q * Math.sin(a + turn)).toFixed(1)} ${(20 - q * Math.cos(a + turn)).toFixed(1)}`;
    }
    return d + 'Z';
  }
  const SHAPES = [
    lobes(1, 18, 0, 0),
    'M10 2.5h20a7.5 7.5 0 0 1 7.5 7.5v20a7.5 7.5 0 0 1-7.5 7.5H10A7.5 7.5 0 0 1 2.5 30V10A7.5 7.5 0 0 1 10 2.5Z',
    'M17 2.9a6 6 0 0 1 6 0l10 5.8a6 6 0 0 1 3 5.2v12.2a6 6 0 0 1-3 5.2l-10 5.8a6 6 0 0 1-6 0L7 31.3a6 6 0 0 1-3-5.2V13.9a6 6 0 0 1 3-5.2Z',
    lobes(9, 17.3, 1.5, 0),
    'M16 3.4a5.7 5.7 0 0 1 8 0L36.6 16a5.7 5.7 0 0 1 0 8L24 36.6a5.7 5.7 0 0 1-8 0L3.4 24a5.7 5.7 0 0 1 0-8Z',
    lobes(5, 16.6, 2.6, 0),
    lobes(4, 16.2, 2.8, Math.PI / 4),
    lobes(3, 16.8, 2, Math.PI),
  ];
  // What goes on someone's piece: their first letter, or the number for "Player 2".
  const first = name => { const t = String(name || '?').trim() || '?', n = /^Player (\d)$/.exec(t); return n ? n[1] : Array.from(t)[0].toUpperCase(); };
  const piece = (i, name, cls = '') => {
    const k = ((+i || 0) % 8 + 8) % 8;
    return `<svg class="tok ${cls}" viewBox="0 0 40 40" aria-hidden="true"><path d="${SHAPES[k]}" fill="${PIECES[k].c}"/>${name == null ? '' : `<text x="20" y="20">${esc(first(name))}</text>`}</svg>`;
  };
  const color = i => PIECES[((+i || 0) % 8 + 8) % 8].c;

  // ------------------------------------------------------------- the line
  // Players sit along the blue line, which runs along the top row and curls back under.
  // It grows to each new player as they join.
  function seats(box, { list, max }) {
    const cols = max > 6 ? 4 : 3, n = Math.max(list.length, Math.min(max, cols * 2));
    if (box.dataset.n !== String(n)) {
      box.dataset.n = n;
      box.className = 'seats';
      box.style.setProperty('--cols', cols);
      box.innerHTML = `<svg class="seats-line" aria-hidden="true"><path/><path class="run"/></svg>`
        + Array.from({ length: n }, (_, i) => `<div class="seat" style="grid-column:${i < cols ? i + 1 : 2 * cols - i};grid-row:${i < cols ? 1 : 2}"></div>`).join('');
      if (!box.watching) { box.watching = true; fit(box, () => box.isConnected && line(box)); }
    }
    const cells = box.querySelectorAll('.seat');
    cells.forEach((cell, i) => {
      const p = list[i];
      const html = p ? `${piece(p.piece, p.name)}<b>${esc(p.name)}</b><small>${esc(p.tag || '')}</small>` : '<span class="seat-hole"></span>';
      if (cell.dataset.html !== html) {
        const joined = p && cell.classList.contains('free');
        cell.innerHTML = html;
        cell.dataset.html = html;
        if (joined) { cell.classList.remove('pop'); void cell.offsetWidth; cell.classList.add('pop'); }
      }
      cell.classList.toggle('free', !p);
      cell.classList.toggle('me', !!(p && p.me));
      cell.classList.toggle('host', !!(p && p.host));
      cell.classList.toggle('away', !!(p && p.away));
    });
    box.dataset.on = list.length;
    line(box);
  }
  function line(box) {
    const svg = box.querySelector('.seats-line'), w = box.clientWidth;
    if (!svg || !w) return;
    const cols = +box.style.getPropertyValue('--cols'), n = Math.min(+box.dataset.on, cols * 2), cw = w / cols, h = svg.clientHeight;
    const a = cw / 2, b = w - a, k = b + Math.min(cw * 0.72, h * 0.7);
    const paths = svg.querySelectorAll('path');
    paths.forEach(p => p.setAttribute('d', `M${a} 0H${b}C${k} 0 ${k} ${h} ${b} ${h}H${a}`));
    const total = paths[1].getTotalLength(), len = !n ? 0 : n <= cols ? (n - 1) * cw : total - (2 * cols - n) * cw;
    paths[1].style.strokeDasharray = `${total} ${total + 20}`;
    paths[1].style.strokeDashoffset = String(total - len);
    paths[1].style.visibility = n ? '' : 'hidden';
  }
  // A small still version for lists: filled dots are people, open ones are free seats.
  const dots = (n, max) => `<span class="dots" aria-hidden="true">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

  // Two players at either end of the line. A bead slides to whoever's turn it is.
  // seats: [{ piece, name, tag, score, me, low }, …] left then right. turn: 0, 1 or -1.
  // low: they're nearly out of time.
  function versus(box, { seats: two, turn = -1 }) {
    if (!box.firstElementChild) {
      box.className = 'vs';
      box.innerHTML = '<div class="vs-p"></div><div class="vs-line" aria-hidden="true"><i></i></div><div class="vs-p r"></div>';
    }
    box.dataset.turn = turn === 0 ? 'l' : turn === 1 ? 'r' : '';
    box.querySelectorAll('.vs-p').forEach((cell, i) => {
      const p = two[i];
      const html = p ? `${piece(p.piece, p.name)}<span><b>${esc(p.name)}</b><small>${p.tag || ''}</small></span>${p.score == null ? '' : `<em>${esc(p.score)}</em>`}` : '';
      if (cell.dataset.html !== html) { cell.innerHTML = html; cell.dataset.html = html; }
      cell.classList.toggle('on', turn === i);
      cell.classList.toggle('me', !!(p && p.me));
      cell.classList.toggle('low', !!(p && p.low));
    });
  }
  // Everyone's progress: pieces slide along the line toward the end.
  // list: [{ piece, name, pct, me, status }]
  function track(box, list) {
    if (box.dataset.n !== String(list.length)) {
      box.dataset.n = list.length;
      box.className = 'track';
      box.innerHTML = `<i class="track-line"></i><i class="track-run"></i>${list.map(p => `<span class="track-p">${piece(p.piece, p.name)}</span>`).join('')}`;
    }
    box.querySelectorAll('.track-p').forEach((el, i) => {
      const p = list[i];
      el.style.setProperty('--at', p.pct / 100);
      el.className = `track-p${p.me ? ' me' : ''}${p.status === 'out' || p.status === 'left' ? ' out' : ''}${p.status === 'done' ? ' done' : ''}`;
      const html = piece(p.piece, p.name);
      if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
    });
    const mine = list.find(p => p.me) || list.slice().sort((a, b) => b.pct - a.pct)[0];
    box.style.setProperty('--at', mine ? mine.pct / 100 : 0);
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', list.map(p => `${p.name} ${p.pct}%`).join(', '));
  }

  // Everyone in the game in a row, for tables where nobody has a seat of their own.
  // list: [{ piece, name, note, me, out, mark: 'in' | 'ok' | 'bad' | '' }]
  const MARK = {
    in: '<svg class="mk in" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M6 10.5l2.8 2.8L14.2 7.5"/></svg>',
    ok: '<svg class="mk ok" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M6 10.5l2.8 2.8L14.2 7.5"/></svg>',
    bad: '<svg class="mk bad" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M7 7l6 6M13 7l-6 6"/></svg>',
  };
  function people(box, list) {
    if (box.dataset.n !== String(list.length)) {
      box.dataset.n = list.length;
      box.classList.add('people');
      box.innerHTML = list.map(() => '<span class="pp"></span>').join('');
    }
    box.querySelectorAll('.pp').forEach((cell, i) => {
      const p = list[i], html = `<i>${piece(p.piece, p.name)}${MARK[p.mark] || ''}</i><b>${esc(p.name)}</b><small>${p.note || ''}</small>`;
      if (cell.dataset.html !== html) { cell.innerHTML = html; cell.dataset.html = html; }
      cell.className = `pp${p.me ? ' me' : ''}${p.out ? ' out' : ''}`;
    });
  }

  // Keeps an answer-at-once game moving: ends the round when everyone's in or time is up,
  // then deals the next one. Every phone and the TV can do it, and the first one counts.
  // each({ open, left }) runs a few times a second. open: the question can be answered.
  function roundClock(ctx, get, each) {
    let sent = '', sentAt = 0;
    const t = setInterval(() => {
      const s = get();
      if (!s) return;
      const now = ctx.now(), g = window.BLGames[s.game], live = s.started && s.winner == null;
      const move = !live ? null : s.phase === 'ask' && (!g.waiting(s).length || (s.time && now >= s.deadline)) ? { reveal: true } : s.phase === 'reveal' && now >= s.revealUntil ? { next: true } : null;
      if (move) {
        const key = `${s.phase}${s.round}`;
        if (sent !== key || Date.now() - sentAt > 2500) { sent = key; sentAt = Date.now(); ctx.send(Object.assign(move, { round: s.round, at: now })); }
      }
      each({ open: s.started && now >= s.askedAt, left: live && s.time && s.phase === 'ask' && now >= s.askedAt ? Math.max(0, s.deadline - now) : null });
    }, 150);
    return () => clearInterval(t);
  }
  // The bar that runs out. It ticks for the last few seconds if you still have to answer.
  function timeBar(box, left, total, hush) {
    const show = left != null;
    if (box.hidden === show) box.hidden = !show;
    if (!show) { box.dataset.s = ''; return; }
    box.firstElementChild.style.transform = `scaleX(${Math.min(1, left / total)})`;
    const low = left < 5000, sec = String(Math.ceil(left / 1000));
    box.classList.toggle('low', low);
    if (low && box.dataset.s !== sec) { box.dataset.s = sec; if (!hush && left > 0) sfx('tick'); }
  }

  // A tappable card that takes you somewhere: carry on a game, today's puzzle.
  const ARROW = '<svg class="go-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  const goCard = (attrs, title, sub, cls = '') => `<button type="button" class="go-card ${cls}" ${attrs}><span><b>${esc(title)}</b><small>${esc(sub)}</small></span>${ARROW}</button>`;

  // -------------------------------------------------------- settings rows
  // rows: [{ key, label, hint?, value, options: [[value, label]] }]. On/off choices become switches.
  const isSwitch = r => r.options.length === 2 && r.options.some(o => o[1] === 'On') && r.options.some(o => o[1] === 'Off');
  function rows(list, locked) {
    return list.map(r => {
      const now = r.options.find(o => String(o[0]) === String(r.value)) || r.options[0];
      const name = `<span>${esc(r.label)}${r.hint ? `<small>${esc(r.hint)}</small>` : ''}</span>`;
      if (locked) return `<div class="row">${name}<b>${esc(now[1])}</b></div>`;
      if (isSwitch(r)) {
        const on = now[1] === 'On';
        return `<label class="row">${name}<span class="switch"><input type="checkbox" data-row="${esc(r.key)}" data-on="${esc(r.options.find(o => o[1] === 'On')[0])}" data-off="${esc(r.options.find(o => o[1] === 'Off')[0])}" ${on ? 'checked' : ''}><span></span></span></label>`;
      }
      const long = r.options.length > 3 || r.options.map(o => String(o[1])).join('').length > 16;
      return `<div class="row${long ? ' tall' : ''}">${name}<div class="seg${r.options.length > 7 ? ' many' : r.options.length > 4 && r.options.some(o => String(o[1]).length > 4) ? ' many three' : ''}" role="radiogroup" aria-label="${esc(r.label)}" data-row="${esc(r.key)}">${r.options.map(([v, t]) => `<button type="button" role="radio" data-v="${esc(v)}" aria-checked="${String(v) === String(now[0])}">${esc(t)}</button>`).join('')}</div></div>`;
    }).join('');
  }
  // fn(key, value) when someone changes a row.
  function onRows(root, fn) {
    root.addEventListener('click', e => {
      const b = e.target.closest('.seg[data-row] [data-v]');
      if (!b || !root.contains(b) || b.disabled) return;
      b.parentNode.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-checked', String(x === b)));
      fn(b.parentNode.dataset.row, b.dataset.v);
    });
    root.addEventListener('change', e => {
      const c = e.target.closest('input[data-row]');
      if (c && root.contains(c)) fn(c.dataset.row, c.checked ? c.dataset.on : c.dataset.off);
    });
  }

  // ------------------------------------------------------------- the table
  // Tells a table how big it is, so one layout fits a phone, a laptop and a TV (older TV
  // browsers don't have container queries): --sw and --sh in px, "wide" when it's wider
  // than it is tall. Returns a function that stops watching.
  function fit(box, then) {
    const go = () => {
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      box.style.setProperty('--sw', `${w}px`);
      box.style.setProperty('--sh', `${h}px`);
      // An upright phone with its keyboard up is short, not wide.
      box.classList.toggle('wide', w > h * 1.15 && !(w < 560 && document.documentElement.classList.contains('kb')));
      if (then) then(w, h);
    };
    let ro = null;
    try { ro = new ResizeObserver(go); ro.observe(box); } catch (e) { window.addEventListener('resize', go); }
    go();
    return () => { if (ro) ro.disconnect(); else window.removeEventListener('resize', go); };
  }

  // Where everyone else sits around a table, in % of it, starting on your left and going round.
  const SPOTS = {
    1: [[50, 15]], 2: [[23, 18], [77, 18]], 3: [[17, 40], [50, 13], [83, 40]], 4: [[17, 53], [27, 15], [73, 15], [83, 53]],
    5: [[17, 62], [17, 29], [50, 12], [83, 29], [83, 62]], 6: [[17, 71], [17, 43], [28, 12], [72, 12], [83, 43], [83, 71]],
    7: [[17, 76], [17, 51], [19, 24], [50, 11], [81, 24], [83, 51], [83, 76]],
  };
  // k: 0 is the first player on your left. On a wide table they sit in an arc instead.
  function around(k, others, wide) {
    if (!wide) return SPOTS[others][k];
    const a = (180 + ((k + 0.5) * 180) / others) * (Math.PI / 180);
    return [50 + 41 * Math.cos(a), 62 + 46 * Math.sin(a)];
  }
  // On the TV nobody's at the front, so everyone sits in a ring.
  function ring(i, n) {
    const a = ((n === 2 ? 180 : -90) + (i * 360) / n) * (Math.PI / 180);
    return [50 + (n === 2 ? 30 : 37.5) * Math.cos(a), 47 + 35 * Math.sin(a)];
  }

  // -------------------------------------------------------- how it looks
  // The sheet for changing a game's colors. groups: [{ key, label, options: { id: { name, c } } }],
  // where c is the swatch. switches: [{ key, label, hint }]. preview() draws a sample.
  function lookSheet({ title, get, set, preview, groups = [], switches = [] }, done) {
    const L = get();
    BL.openSheet(`
      <h2 id="sheet-title">${esc(title)}</h2>
      <div class="look-show" id="lk-show">${preview()}</div>
      ${groups.map(g => `<div class="field"><span>${esc(g.label)}</span><div class="swatches" style="--cols:${Math.max(4, Object.keys(g.options).length)}" role="radiogroup" aria-label="${esc(g.label)}" data-k="${g.key}">${Object.entries(g.options).map(([v, o]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${L[g.key] === v}"><i style="background:${o.c}"></i><small>${esc(o.name)}</small></button>`).join('')}</div></div>`).join('')}
      <div id="lk-rows">${rows(switches.map(x => ({ key: x.key, label: x.label, hint: x.hint, value: L[x.key] ? '1' : '0', options: [['1', 'On'], ['0', 'Off']] })))}</div>
      <div class="actions"><button type="button" class="btn primary big" data-a="done">Done</button></div>`, {
      onClose: () => done && done(),
      onMount: b => {
        const save = (k, v) => { set({ [k]: v }); sfx('tap'); b.querySelector('#lk-show').innerHTML = preview(); };
        b.querySelectorAll('.swatches').forEach(box => {
          box.onclick = e => {
            const x = e.target.closest('[data-v]');
            if (!x) return;
            box.querySelectorAll('[data-v]').forEach(y => y.setAttribute('aria-checked', String(y === x)));
            save(box.dataset.k, x.dataset.v);
          };
        });
        onRows(b.querySelector('#lk-rows'), (k, v) => save(k, v === '1'));
        b.querySelector('[data-a=done]').onclick = () => BL.closeSheet();
      },
    });
  }

  // --------------------------------------------------------- card flights
  // Moves a card from one place to another, turning it over on the way if asked.
  // from, to: elements or rects. front, back: what each side looks like.
  function fly({ from, to, front, back, ms = 560, delay = 0, turn = true, lift = 46, spin = 0, cls = '' }) {
    const rect = x => (x && x.getBoundingClientRect ? x.getBoundingClientRect() : x);
    const a = rect(from), b = rect(to);
    if (!a || !b || !a.width || !b.width || calm() || document.hidden || !document.body.animate) return Promise.resolve();
    // Draw at the bigger of the two sizes and scale down, so it never looks blurry.
    const w = Math.max(a.width, b.width), h = Math.max(a.height, b.height);
    const card = document.createElement('div');
    card.className = `fly ${cls}`;
    card.setAttribute('aria-hidden', 'true');
    card.style.width = `${w}px`; card.style.height = `${h}px`;
    card.innerHTML = `<div class="fly-in"><div class="fly-f">${front || ''}</div><div class="fly-b">${back || ''}</div></div>`;
    document.body.appendChild(card);
    const spot = r => `translate(${r.left + r.width / 2 - w / 2}px, ${r.top + r.height / 2 - h / 2}px)`;
    const mid = { left: (a.left + b.left) / 2, top: (a.top + b.top) / 2 - lift, width: (a.width + b.width) / 2, height: (a.height + b.height) / 2 };
    const sa = a.height / h, sb = b.height / h, sm = Math.max(sa, sb) * 1.08;
    const opts = { duration: ms, delay, fill: 'both', easing: 'cubic-bezier(.3,.1,.25,1)' };
    card.animate([
      { transform: `${spot(a)} rotate(0deg) scale(${sa})` },
      { transform: `${spot(mid)} rotate(${spin / 2}deg) scale(${sm})`, offset: 0.5 },
      { transform: `${spot(b)} rotate(${spin}deg) scale(${sb})` },
    ], opts);
    const inner = card.firstElementChild;
    const go = inner.animate(turn ? [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: 0.12 }, { transform: 'rotateY(0deg)', offset: 0.82 }, { transform: 'rotateY(0deg)' }] : [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(0deg)' }], opts);
    return new Promise(done => {
      const end = () => { card.remove(); done(); };
      go.onfinish = end;
      go.oncancel = end;
      setTimeout(() => { if (card.isConnected) end(); }, ms + delay + 400);
    });
  }

  // ------------------------------------------------------------- QR codes
  const QR_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
  let qrP = null;
  // Resolves to an SVG of the code. Rejects when the library can't load (offline).
  function qr(text, label) {
    if (!qrP) {
      qrP = window.qrcode ? Promise.resolve() : new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = QR_SRC; s.onload = resolve;
        s.onerror = () => { qrP = null; s.remove(); reject(new Error('qr')); };
        document.head.appendChild(s);
      });
    }
    return qrP.then(() => {
      const q = window.qrcode(0, 'M');
      q.addData(text); q.make();
      const n = q.getModuleCount(), m = 2;
      let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
      return `<svg viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges" role="img" aria-label="${esc(label || 'QR code')}"><rect width="100%" height="100%" fill="#FFFFFF"/><path d="${d}" fill="#0C1A3E"/></svg>`;
    });
  }

  // ------------------------------------------------------------- confetti
  function cheer(box, colors) {
    if (calm()) return;
    const c = colors && colors.length ? colors : ['#FFCC3E', '#FF7553', '#5B8CFF', '#35C97C', '#FF85C0'];
    const p = document.createElement('div');
    p.className = 'cheer';
    p.setAttribute('aria-hidden', 'true');
    p.innerHTML = Array.from({ length: 34 }, (_, i) => {
      const x = Math.random() * 100, s = 6 + Math.random() * 8;
      return `<i style="left:${x.toFixed(1)}%;width:${s.toFixed(1)}px;height:${(s * (0.5 + Math.random())).toFixed(1)}px;background:${c[i % c.length]};--dx:${(Math.random() * 120 - 60).toFixed(0)}px;--r:${(Math.random() * 900 - 450).toFixed(0)}deg;animation-delay:${(Math.random() * 0.35).toFixed(2)}s;animation-duration:${(1.5 + Math.random() * 1.1).toFixed(2)}s"></i>`;
    }).join('');
    (box || document.body).appendChild(p);
    setTimeout(() => p.remove(), 3200);
  }

  // --------------------------------------------------------------- sounds
  // One small synth for the whole app. Phones only allow sound after a tap.
  let ac = null;
  function audio() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!ac && C) { try { ac = new C(); } catch (e) { return null; } }
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, () => { if (soundOn()) audio(); }, { passive: true, capture: true });
  const tvOpen = () => { const t = document.getElementById('tv'); return !!(t && !t.hidden); };
  const soundOn = () => (tvOpen() ? BL.store.get('tvSound', true) !== false : BL.settings.sound !== false);
  function tone(f, { to, t = 0.12, type = 'triangle', v = 0.16, at = 0 } = {}) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + t);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + Math.min(0.012, t / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
    o.connect(g).connect(a.destination);
    o.start(t0); o.stop(t0 + t + 0.03);
  }
  let noiseBuf = null;
  function hiss({ t = 0.08, v = 0.2, f = 1800, to, q = 0.8, at = 0, type = 'bandpass' } = {}) {
    const a = audio(); if (!a) return;
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime + at;
    s.buffer = noiseBuf; s.loop = true;
    b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f, t0);
    if (to) b.frequency.exponentialRampToValueAtTime(to, t0 + t);
    g.gain.setValueAtTime(v, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
    s.connect(b).connect(g).connect(a.destination);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + t + 0.03);
  }
  const run = (notes, o = {}) => notes.forEach((f, i) => tone(f, Object.assign({ t: 0.16, v: 0.14, at: i * 0.085 }, o)));
  const SFX = {
    tap: () => tone(620, { t: 0.05, v: 0.09 }),
    key: () => hiss({ t: 0.03, f: 2600, v: 0.1 }),
    back: () => tone(360, { t: 0.05, v: 0.08 }),
    join: () => run([440, 660], { t: 0.13 }),
    place: () => { hiss({ t: 0.05, f: 900, v: 0.28 }); tone(190, { t: 0.09, v: 0.2, type: 'sine' }); },
    drop: () => { tone(420, { to: 150, t: 0.16, v: 0.12, type: 'sine' }); hiss({ t: 0.05, f: 1100, v: 0.26, at: 0.17 }); tone(170, { t: 0.08, v: 0.2, type: 'sine', at: 0.17 }); },
    take: () => { hiss({ t: 0.06, f: 700, v: 0.34 }); tone(140, { t: 0.14, v: 0.24, type: 'sine' }); },
    card: () => hiss({ t: 0.09, f: 1500, to: 3400, v: 0.2, q: 0.6 }),
    flip: () => { hiss({ t: 0.1, f: 1300, to: 4200, v: 0.18, q: 0.7 }); hiss({ t: 0.035, f: 2400, v: 0.24, at: 0.3 }); },
    good: () => run([523, 784], { t: 0.14 }),
    nice: () => run([523, 659, 784], { t: 0.14 }),
    bad: () => { tone(220, { to: 130, t: 0.26, type: 'sawtooth', v: 0.09 }); },
    bust: () => { hiss({ t: 0.22, f: 420, to: 120, v: 0.36, q: 0.5 }); tone(180, { to: 60, t: 0.36, type: 'square', v: 0.09 }); },
    freeze: () => run([1568, 1319, 1047, 1397], { t: 0.2, v: 0.07, type: 'sine' }),
    save: () => run([659, 880, 1175], { t: 0.16, v: 0.11, type: 'sine' }),
    tick: () => tone(1180, { t: 0.03, v: 0.06, type: 'square' }),
    stamp: () => { hiss({ t: 0.06, f: 480, v: 0.55 }); tone(105, { to: 46, t: 0.2, v: 0.42, type: 'sine' }); },
    count: () => tone(440, { t: 0.1, v: 0.14 }),
    go: () => tone(880, { t: 0.28, v: 0.16 }),
    lock: () => { tone(500, { t: 0.05, v: 0.12 }); tone(750, { t: 0.09, v: 0.12, at: 0.06 }); },
    grow: () => tone(180, { to: 560, t: 0.6, v: 0.09, type: 'sine' }),
    sweep: () => tone(300, { to: 900, t: 0.35, v: 0.07, type: 'sine' }),
    turn: () => tone(740, { t: 0.11, v: 0.12, type: 'sine' }),
    boom: () => { hiss({ t: 0.8, f: 900, to: 60, v: 0.6, q: 0.4, type: 'lowpass' }); tone(110, { to: 34, t: 0.7, v: 0.4, type: 'sine' }); },
    win: () => run([523, 659, 784, 1047, 1319], { t: 0.24, v: 0.15 }),
    lose: () => run([392, 349, 294, 220], { t: 0.24, v: 0.1 }),
  };
  function sfx(name) { if (SFX[name] && soundOn()) { try { SFX[name](); } catch (e) { /* no sound */ } } }

  window.BLViews = window.BLViews || {};         // every game's table goes in here
  window.BLUI = { el, calm, piece, MARK, shape: i => SHAPES[((+i || 0) % 8 + 8) % 8], color, PIECES, first, seats, versus, track, people, roundClock, timeBar, goCard, qr, dots, rows, onRows, fit, around, ring, lookSheet, fly, cheer, sfx, tone, hiss, soundOn, audio };
})();
