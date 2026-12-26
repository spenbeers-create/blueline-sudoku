/* The 8×8 board that Checkers and Chess share: squares to tap, and pieces that slide or
   jump between them and can be dragged too. Squares are 0 to 63 from the top left as seat 0
   sees them, and the board can be turned round.
   BLBoard(box, o) with o:
     label             what the board is called
     cells(s)          the drawing on each square in state s ('' when it's empty)
     step(s, prev)     how the last move went: { path, jump?, takes?: [{ i, k }], also?: [[from, to]] }
                       takes: pieces that come off, and on which hop. also: others that move too
     name(s, i)        a square in words, for screen readers
     grab(i)           true if that piece can be picked up right now
     tap(i, how)       a square was tapped ('tap'), or a piece picked up ('grab') or let go
                       over a square ('drop'). Returns true if that was a move.
   It gives back { show(s, ahead), settle(s), marks(fn), turn(flip), peek(path), unpeek(), nudge(i),
   piece(i), redraw(), ahead(s), state }.
   show() animates when s is one move on from what's there, and says how long that takes
   (-1: nothing changed). ahead: it's your own move, shown before the room has confirmed it. */
(() => {
  'use strict';
  const UI = window.BLUI;

  window.BLBoard = function (box, o) {
    box.innerHTML = `<div class="bd"><div class="bd-grid" role="grid" aria-label="${o.label}">${Array.from({ length: 64 }, (_, v) => `<button type="button" class="sq ${(Math.floor(v / 8) + v) % 2 ? 'dk' : 'lt'}" data-v="${v}" tabindex="${v ? -1 : 0}"></button>`).join('')}</div><div class="bd-pcs" aria-hidden="true"></div></div>`;
    const grid = box.querySelector('.bd-grid'), layer = box.querySelector('.bd-pcs'), squares = Array.from(grid.children), base = squares.map(b => b.className);
    const els = new Array(64).fill(null);
    let flip = false, shown = null, until = 0, run = null, drag = null, loose = null, draggedAt = 0, peeked = null, hover = -1;
    const turned = i => (flip ? 63 - i : i);
    const at = i => { const v = turned(i); return `translate(${(v % 8) * 100}%, ${Math.floor(v / 8) * 100}%)`; };
    const between = (a, b) => { const x = turned(a), y = turned(b); return `translate(${((x % 8) + (y % 8)) * 50}%, ${(Math.floor(x / 8) + Math.floor(y / 8)) * 50}%)`; };
    const far = (a, b) => Math.max(Math.abs((a % 8) - (b % 8)), Math.abs(Math.floor(a / 8) - Math.floor(b / 8)));
    const moving = () => !UI.calm() && !document.hidden && !!layer.animate;

    // Puts every piece where state s says it is, without any fuss.
    function sync(s) {
      const cells = o.cells(s);
      for (let i = 0; i < 64; i++) {
        let el = els[i];
        if (!cells[i]) { if (el) el.remove(); els[i] = null; continue; }
        if (!el) { el = els[i] = document.createElement('div'); el.className = 'bd-pc'; layer.appendChild(el); }
        if (el.art !== cells[i]) { el.innerHTML = cells[i]; el.art = cells[i]; }
        el.style.zIndex = '';
        el.style.transform = at(i);
      }
    }
    function finish() { if (run) { const r = run; run = null; clearTimeout(r.t); r.end(); } }
    function slide(s) {
      const { path, jump, takes = [], also = [] } = o.step(s, shown), el = els[path[0]], end = path[path.length - 1];
      if (!el || !moving()) { sync(s); return 0; }
      const anims = [], timers = [], offs = [];
      let first = peeked && peeked.from === path[0] ? peeked.k : 0, total = 0;
      const frames = [], times = [0];
      if (loose === el) {                              // let go of it over the square: it just drops in
        total = 130;
        times[path.length - 1] = total;
        frames.push({ transform: el.style.transform, easing: 'cubic-bezier(.2,.8,.3,1)' }, { transform: at(end) });
      } else {
        for (let k = first + 1; k < path.length; k++) { total += jump ? 250 : 105 + 42 * far(path[k - 1], path[k]); times[k] = total; }
        frames.push({ transform: at(path[first]), offset: 0, easing: jump ? 'cubic-bezier(.2,.5,.5,1)' : 'cubic-bezier(.35,.05,.25,1)' });
        for (let k = first + 1; k < path.length; k++) {
          const t0 = times[k - 1] || 0;
          if (jump) frames.push({ transform: `${between(path[k - 1], path[k])} scale(1.28)`, offset: (t0 + times[k]) / 2 / total, easing: 'cubic-bezier(.5,0,.8,.5)' });
          frames.push({ transform: at(path[k]), offset: times[k] / total, easing: jump ? 'cubic-bezier(.2,.5,.5,1)' : 'cubic-bezier(.35,.05,.25,1)' });
        }
      }
      for (const t of takes) {
        const c = els[t.i];
        if (!c) continue;
        els[t.i] = null;
        offs.push(c);
        const when = loose === el ? 0 : jump ? Math.max(0, ((times[t.k - 1] || 0) + (times[t.k] || 0)) / 2) : Math.max(0, total - 70);
        timers.push(setTimeout(() => {
          const a = c.animate([{ transform: c.style.transform, opacity: 1 }, { transform: `${c.style.transform} scale(1.2)`, opacity: 1, offset: 0.3 }, { transform: `${c.style.transform} scale(0.3)`, opacity: 0 }], { duration: 230, fill: 'forwards' });
          a.onfinish = () => c.remove();
        }, when));
      }
      els[path[0]] = null;
      els[end] = el;
      el.style.zIndex = 5;
      el.style.transform = at(end);
      anims.push(el.animate(frames, { duration: total }));
      for (const [a, b] of also) {
        const r = els[a];
        if (!r) continue;
        els[a] = null; els[b] = r;
        r.style.transform = at(b);
        anims.push(r.animate([{ transform: at(a) }, { transform: at(b) }], { duration: total, easing: 'cubic-bezier(.35,.05,.25,1)' }));
      }
      peeked = null;
      run = {
        t: setTimeout(() => { run = null; sync(s); }, total + 240),
        end() { timers.forEach(clearTimeout); anims.forEach(a => a.cancel()); offs.forEach(c => c.remove()); sync(s); },
      };
      return total;
    }

    function show(s, ahead) {
      const n = s.moves.length, m = shown ? shown.moves.length : -1;
      if (shown && !ahead && n < m && Date.now() < until) return -1;        // your own move is still on its way
      if (shown && n === m && s.board === shown.board) { shown = s; if (!ahead) until = 0; return -1; }
      finish();
      let ms = 0;
      if (shown && n === m + 1) ms = slide(s); else { peeked = null; sync(s); }
      shown = s;
      until = ahead ? Date.now() + 6000 : 0;
      label();
      return ms;
    }
    function label() { if (shown) squares.forEach((b, v) => b.setAttribute('aria-label', o.name(shown, turned(v)))); }

    // Marks: fn(i) gives the classes for each square.
    const marks = fn => squares.forEach((b, v) => { const c = `${base[v]} ${fn(turned(v)) || ''}${hover === turned(v) ? ' over' : ''}`; if (b.className !== c) b.className = c; });
    function turn(f) {
      if (f === flip) return false;
      finish();
      flip = f;
      els.forEach((el, i) => { if (el) el.style.transform = at(i); });
      label();
      return true;
    }
    // Shows a piece part of the way along a longer jump.
    function peek(path) {
      const el = els[path[0]], k = path.length - 1;
      if (!el) return;
      const was = loose === el ? el.style.transform : at(path[k - 1]);
      el.style.zIndex = 5;
      el.style.transform = at(path[k]);
      if (moving()) el.animate(loose === el ? [{ transform: was }, { transform: at(path[k]) }] : [{ transform: was }, { transform: `${between(path[k - 1], path[k])} scale(1.28)` }, { transform: at(path[k]) }], { duration: loose === el ? 130 : 250 });
      peeked = { from: path[0], k, on: path[k] };
    }
    function unpeek() { if (peeked && els[peeked.from]) { const el = els[peeked.from]; el.style.zIndex = ''; el.style.transform = at(peeked.from); } peeked = null; }
    // A little shake for a piece that can't go anywhere.
    function nudge(i) { const el = els[i]; if (el && moving()) el.animate([0, -5, 5, -3, 0].map(x => ({ transform: `${at(i)} translateX(${x}%)` })), { duration: 260 }); }

    // ------------------------------------------------------- tapping, dragging
    const squareAt = e => { const r = grid.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * 8), y = Math.floor(((e.clientY - r.top) / r.height) * 8); return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : turned(y * 8 + x); };
    const over = i => { if (i === hover) return; squares.forEach((b, v) => b.classList.toggle('over', turned(v) === i)); hover = i; };
    grid.addEventListener('pointerdown', e => {
      if (e.button || drag) return;
      const i = squareAt(e), el = i < 0 ? null : peeked && peeked.on === i ? els[peeked.from] : els[i];
      if (!el || run || !o.grab(i)) return;
      drag = { i, el, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, touch: e.pointerType !== 'mouse' };
    });
    grid.addEventListener('pointermove', e => {
      const d = drag;
      if (!d || e.pointerId !== d.id) return;
      if (!d.moved) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < (d.touch ? 11 : 5)) return;       // a finger wobbles a little on a tap
        d.moved = true;
        try { grid.setPointerCapture(d.id); } catch (x) { /* fine without */ }
        o.tap(d.i, 'grab');
        d.el.classList.add('held');
      }
      const r = grid.getBoundingClientRect(), c = r.width / 8;
      d.el.style.transform = `translate(${(e.clientX - r.left - c / 2).toFixed(1)}px, ${(e.clientY - r.top - c / 2 - (d.touch ? c * 0.5 : 0)).toFixed(1)}px) scale(1.25)`;
      over(squareAt(e));
    });
    const drop = e => {
      const d = drag;
      if (!d || e.pointerId !== d.id) return;
      drag = null;
      over(-1);
      if (!d.moved) return;
      draggedAt = Date.now();
      d.el.classList.remove('held');
      const j = e.type === 'pointerup' ? squareAt(e) : -1;
      loose = d.el;
      const went = j >= 0 && j !== d.i && o.tap(j, 'drop');
      loose = null;
      if (went) return;
      const home = peeked && els[peeked.from] === d.el ? peeked.on : els.indexOf(d.el), was = d.el.style.transform;
      if (home < 0) return;
      d.el.style.transform = at(home);
      if (moving()) d.el.animate([{ transform: was }, { transform: at(home) }], { duration: 170, easing: 'cubic-bezier(.2,.8,.3,1)' });
    };
    grid.addEventListener('pointerup', drop);
    grid.addEventListener('pointercancel', drop);
    grid.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b && Date.now() - draggedAt > 350) o.tap(turned(+b.dataset.v), 'tap'); });
    grid.addEventListener('keydown', e => {
      const b = e.target.closest('[data-v]'), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!b || !d) return;
      const v = +b.dataset.v, x = (v % 8) + d[0], y = Math.floor(v / 8) + d[1];
      e.preventDefault();
      if (x < 0 || x > 7 || y < 0 || y > 7) return;
      b.tabIndex = -1;
      squares[y * 8 + x].tabIndex = 0;
      squares[y * 8 + x].focus();
    });

    return {
      show, marks, turn, peek, unpeek, nudge,
      // The room has answered: go with what it says, even if that takes your move back.
      settle(s) { until = 0; return show(s); },
      redraw() { finish(); if (shown) { sync(shown); label(); } },
      ahead: s => !!shown && shown.moves.length > s.moves.length && Date.now() < until,
      piece: i => els[i],
      get state() { return shown; },
    };
  };
})();
