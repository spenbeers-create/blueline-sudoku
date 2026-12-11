/* Lucky Seven on the big screen: every player's seven slots, points and bonus cards,
   with the card that was just turned over and what it did along the bottom. */
(() => {
  'use strict';
  const BL = window.BL, esc = BL.esc, L = window.BLGames.lucky;
  const TVG = window.BLTVGames || (window.BLTVGames = {});
  const LV = () => window.BLViews.lucky;
  const parse = v => { try { return typeof v === 'string' ? JSON.parse(v) : v; } catch (e) { return null; } };

  TVG.lucky = {
    title: 'Lucky Seven',
    minPlayers: 2,
    maxPlayers: 8,
    defaults: () => ({ goal: window.BLMenus.lucky.prefs().goal }),
    settingsRows: st => [{ key: 'goal', label: 'Play to', value: String(st.goal || L.GOAL), options: window.BLMenus.lucky.GOALS }],
    setSetting: (st, key, v) => Object.assign({}, st, { [key]: +v }),
    lobbyNote: () => 'Flip cards for points, but match a number you already have and you bust. Stay to keep what you’ve got, or go for seven different numbers. Up to 8 players.',
    start: code => window.BLRooms.start(code),
    unlock: () => LV().sound('unlock'),

    mount(el, ctx) {
      el.innerHTML = `
        <div class="tv7">
          <div class="tv7-seats"></div>
          <div class="tv7-foot"><div class="tv7-last"></div><p></p></div>
          <div class="tvf-over" hidden></div>
        </div>`;
      const q = x => el.querySelector(x), overBox = q('.tvf-over');
      let s = null, room = null, seenEv = -1, overKey = '', overT = 0;
      const snd = k => { if (ctx.soundOn()) LV().sound(k); };
      const nameOf = i => s.players[i].name;
      const uidOf = i => (room && room.seats ? room.seats[i] : null);
      const wins = i => (room && room.score && uidOf(i) ? room.score[uidOf(i)] || 0 : 0);
      const colorOf = i => LV().COLORS[i % 8];

      function paint() {
        const over = L.over(s), n = s.hands.length, fresh = seenEv >= 0 && s.ev !== seenEv, es = LV().lastMove(s);
        const last = LV().shown(s);
        q('.tv7-seats').dataset.n = n;
        q('.tv7-seats').style.setProperty('--rows', Math.ceil(n / 2));
        q('.tv7-seats').innerHTML = s.hands.map((h, i) => {
          const st = LV().status(s, i), turn = s.turn === i && s.phase === 'play' && !over;
          const freshN = fresh && last && last.p === i && last.r !== 'bust' && L.isNum(last.c) ? +last.c : -1;
          return `<div class="tv7-seat ${h.st}${turn ? ' turn' : ''}${h.n.length >= 7 ? ' lucky' : ''}" style="--c:${colorOf(i)}">
            <header><i class="tvf-av">${LV().initial(nameOf(i))}</i><b>${esc(nameOf(i))}</b><em class="l7-st ${st.k}">${esc(st.t)}</em><strong>${s.total[i]}</strong></header>
            <div class="tv7-cards">${LV().slots(h, freshN)}<span class="tv7-x">${LV().extras(h)}</span></div></div>`;
        }).join('');
        q('.tv7-last').innerHTML = last ? LV().cardHtml(last.c, `${last.r}${fresh ? ' fresh' : ''}`) : '<span class="l7c back"></span>';
        const ask = L.asking(s);
        const now = over ? `${nameOf(s.winner)} wins!` : s.phase === 'tally' ? `Round ${s.round} is over.${Math.max(...s.total) >= s.goal ? ' It’s a tie at the top, so play on!' : ''} Deal the next one from any phone.`
          : ask ? `${nameOf(s.turn)} is choosing who gets ${L.CARD_NAMES[ask.c]}.` : L.forced(s) ? `${nameOf(s.turn)} has to keep flipping.` : `${nameOf(s.turn)}’s turn. Flip or stay?`;
        q('.tv7-foot p').innerHTML = `<span>${esc(LV().describe(s, nameOf, -1))}</span><b>${esc(now)}</b>`;
        ctx.info(`Game ${(room && room.played) || 1} · round ${s.round} · first to ${s.goal}`);
        if (fresh) snd(LV().soundFor(es));
        seenEv = s.ev;

        const key = `${s.seed}:${s.ev}`;
        if (over && overKey !== key) {
          overKey = key;
          clearTimeout(overT);
          overT = setTimeout(showOver, 3000);
        } else if (!over) { overBox.hidden = true; overKey = ''; clearTimeout(overT); }
      }

      function showOver() {
        if (!s || !L.over(s)) return;
        snd('win');
        const order = s.total.map((t, i) => i).sort((a, b) => s.total[b] - s.total[a]);
        overBox.innerHTML = `
          <p class="tv-k">Game ${(room && room.played) || 1} · ${s.round} rounds</p>
          <h1><i class="tvf-av" style="--c:${colorOf(s.winner)}">${LV().initial(nameOf(s.winner))}</i>${esc(nameOf(s.winner))} wins!</h1>
          <ol class="tvf-table${order.length > 5 ? ' tight' : ''}">${order.map(i => `<li style="--c:${colorOf(i)}"><span class="tvf-place">${1 + s.total.filter(t => t > s.total[i]).length}</span><i class="tvf-av">${LV().initial(nameOf(i))}</i><b>${esc(nameOf(i))}</b><span>${s.total[i]} points</span><span class="tvf-best">${wins(i)} win${wins(i) === 1 ? '' : 's'}</span></li>`).join('')}</ol>
          <div class="tvf-over-actions"><button type="button" class="btn primary big" data-a="again">Play again</button><button type="button" class="btn big" data-a="lobby">Back to the lobby</button><button type="button" class="btn big" data-a="exit">Exit TV mode</button></div>`;
        overBox.hidden = false;
        overBox.querySelector('[data-a=again]').onclick = () => ctx.rematch();
        overBox.querySelector('[data-a=lobby]').onclick = () => ctx.playAgain();
        overBox.querySelector('[data-a=exit]').onclick = () => ctx.exit();
        try { overBox.querySelector('[data-a=again]').focus(); } catch (e) { /* ignore */ }
      }

      return {
        update(r) {
          const st = parse(r.state);
          if (!st) return;
          if (s && st.seed !== s.seed) seenEv = -1;
          const tally = JSON.stringify(r.score || null) !== JSON.stringify((room && room.score) || null);
          room = r; s = st;
          paint();
          if (tally && !overBox.hidden) showOver();
        },
        destroy() { clearTimeout(overT); },
      };
    },
  };
})();
