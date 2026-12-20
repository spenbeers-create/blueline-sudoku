/* Last Drop on the big screen: both glasses stay covered while the players pour on
   their phones, then the covers slide away for everyone at once. After the last
   reveal, every round's pours are shown side by side. */
(() => {
  'use strict';
  const BL = window.BL, esc = BL.esc, D = window.BLGames.drop;
  const TVG = window.BLTVGames || (window.BLTVGames = {});
  const parse = v => { try { return typeof v === 'string' ? JSON.parse(v) : v; } catch (e) { return null; } };
  const DV = () => window.BLViews.drop;
  const SHOW = 4500, CATCH_UP = 1500;            // how long each reveal stays up (less if the players are ahead)

  TVG.drop = {
    title: 'Last Drop',
    minPlayers: 2,
    maxPlayers: 8,
    defaults: () => ({ game: 'drop' }),
    settingsRows: () => [],
    setSetting: st => st,
    lobbyNote: () => 'Two players secretly pour from their phones. The bigger pour gets a point, and whoever still has water when the other runs dry gets one more. Up to 8 can join: the winner stays on and the loser goes to the back of the line.',
    start: code => window.BLRooms.start(code),
    unlock: () => DV().sound('unlock'),

    mount(el, ctx) {
      const side = i => `<div class="tv4-side" data-side="${i}"><i class="tvf-av"></i><b></b><span class="tv4-score"></span><small></small></div>`;
      el.innerHTML = `
        <div class="tv4 tvd">${side(0)}
          <div class="tv4-mid"><div class="ld-wall"><svg class="ld-scene" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Two bottles above two glasses"></svg></div></div>
          ${side(1)}<div class="tvf-over" hidden></div>
        </div>`;
      const q = s => el.querySelector(s), pic = DV().scene(q('.ld-scene')), overBox = q('.tvf-over');
      let s = null, room = null, seen = 0, timer = 0;
      const names = () => (room.seats || []).map(uid => ((room.players || {})[uid] || {}).name || 'Player');
      const wins = i => (room.score && room.seats ? room.score[room.seats[i]] || 0 : 0);
      const snd = k => { if (ctx.soundOn()) DV().sound(k); };
      const tallyLine = n => `${D.summary(s, n)} Games won: ${n[0]} ${wins(0)}, ${n[1]} ${wins(1)}.`;

      function paint() {
        const n = names(), reveal = seen < D.round(s), over = !reveal && D.over(s);
        const t = D.tally(s, reveal ? seen + 1 : seen), pts = over ? D.score(s) : t.points;
        const pours = reveal ? [s.pours[0][seen], s.pours[1][seen]] : null;
        const win = pours ? (pours[0] > pours[1] ? 0 : pours[1] > pours[0] ? 1 : -1) : -1;
        for (const i of [0, 1]) {
          const locked = s.pours[i].length > seen;
          pic.side(i, pours ? { ml: pours[i], left: t.left[i], sleeve: true } : { ml: 0, left: 100, sleeve: true, cover: true, text: over ? '' : locked ? 'Locked in' : 'Pouring…' });
          const box = q(`[data-side="${i}"]`);
          box.classList.toggle('won', over ? s.winner === i : win === i);
          box.classList.toggle('turn', !pours && !over && !locked);
          box.querySelector('.tvf-av').textContent = (n[i] || '?')[0].toUpperCase();
          box.querySelector('b').textContent = n[i];
          box.querySelector('.tv4-score').textContent = pts[i];
          box.querySelector('small').textContent = pours ? (t.left[i] <= 0 ? 'Ran dry!' : win === i ? 'Poured more' : '') : over ? '' : locked ? 'Locked in' : 'Pouring…';
        }
        pic.result(pours ? Math.max(...pours) : 0, win);
        ctx.info(`Game ${room.played || 1} · ${over ? 'Final' : `round ${seen + 1}`}`);
        if (pours && !timer) {
          snd(win < 0 ? 'tick' : 'right');
          timer = setTimeout(() => { timer = 0; seen++; paint(); if (seen >= D.round(s) && D.over(s)) showOver(); }, D.round(s) > seen + 1 ? CATCH_UP : SHOW);
        }
        if (!over) overBox.hidden = true;
      }

      function showOver() {
        const n = names(), w = s.winner;
        snd('win');
        overBox.innerHTML = `
          <p class="tv-k">Game ${room.played || 1}</p>
          <h1>${w !== 'draw' ? `<i class="tvf-av" style="--c:var(--p${w})">${esc((n[w] || '?')[0].toUpperCase())}</i>` : ''}${esc(w === 'draw' ? 'It’s a draw' : `${n[w]} wins!`)}</h1>
          <p class="tvf-longest">${esc(tallyLine(n))}</p>${window.BLRooms.nextUp(room, w) ? `<p class="tvf-next">${esc(window.BLRooms.nextUp(room, w))}</p>` : ''}
          <div class="ld-recap" style="--rows:${D.round(s)}">${DV().recap(s, n, 0, 1)}</div>
          <div class="tvf-over-actions"><button type="button" class="btn primary big" data-a="again">${window.BLRooms.nextUp(room, w) ? 'Next game' : 'Play again'}</button><button type="button" class="btn big" data-a="lobby">Back to the lobby</button><button type="button" class="btn big" data-a="exit">Exit TV mode</button></div>`;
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
          const first = !s, fresh = first || st.id !== s.id;
          room = r; s = st;
          if (fresh) { clearTimeout(timer); timer = 0; seen = first ? D.round(s) : 0; }
          paint();
          if (first && D.over(s)) showOver();
          // The win tally lands just after the last pour.
          else if (!overBox.hidden) overBox.querySelector('.tvf-longest').textContent = tallyLine(names());
        },
        destroy() { clearTimeout(timer); },
      };
    },
  };
})();
