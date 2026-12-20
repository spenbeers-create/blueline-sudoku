/* Last Drop menu: continue games, play the computer (three levels), play your partner
   (live or through the day), pass and play, TV mode, rooms for playing anyone with a
   code, how to play, and your record. */
(() => {
  'use strict';
  const BL = window.BL, esc = BL.esc, D = window.BLGames.drop, AI = window.DropAI, O = window.Online;
  const MENUS = window.BLMenus || (window.BLMenus = {});
  const R = () => window.BLRooms;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const on = (root, sel, fn) => { const el = root.querySelector(sel); if (el) el.onclick = fn; };

  const prefs = () => Object.assign({ level: 2, mode: 'live' }, BL.store.get('dropPrefs', {}));
  const savePrefs = p => BL.store.set('dropPrefs', Object.assign(prefs(), p));
  const stats = () => Object.assign({ bot: {}, partner: { w: 0, l: 0, d: 0 } }, BL.store.get('dropStats', {}));
  const rec = o => (o ? `${o.w || 0}–${o.l || 0}${o.d ? '–' + o.d : ''}` : '0–0');
  const going = g => !!(g && g.state && g.state.winner == null && g.state.ev);
  const level = id => AI.LEVELS.find(l => l.id === id) || AI.LEVELS[1];
  const roundOf = s => `Round ${D.round(s) + 1}`;
  const arrow = cls => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;

  R().register('drop', {
    title: 'Last Drop', maxPlayers: 8, queue: true,
    minPlayers: () => 2,
    describe: () => 'one bottle each',
    start(r, entries) {
      r.seats = R().pair(r, entries, false);
      r.state = JSON.stringify(D.create({ seed: O.code(10) }));
    },
  });

  MENUS.drop = {
    title: 'Last Drop',
    render(el, api) {
      const p = prefs(), st = stats(), partner = api.partner(), pn = partner ? esc(partner.name) : '';
      const bot = BL.store.get('dropBot', null), local = BL.store.get('dropLocal', null);
      const rows = api.games('drop').filter(([, r]) => r.status === 'active').map(([gid, r]) => {
        const mine = api.isMyMove(r);
        return `<button type="button" class="turn-row ${mine ? 'hot' : ''}" data-gid="${gid}"><span class="gi gi-drop" aria-hidden="true"></span><span><b>vs ${pn}</b><small>${r.mode === 'live' ? 'Live' : 'Take turns'} · ${mine ? 'Your pour' : `Waiting for ${pn} to pour`}</small></span>${arrow()}</button>`;
      }).join('');

      el.innerHTML = `
        ${going(bot) ? `<button type="button" class="resume" data-cont="bot"><span class="resume-k">Continue</span><span class="resume-t">vs ${esc(level(bot.level).name)} bot</span><span class="resume-m">${roundOf(bot.state)}</span>${arrow('resume-go')}</button>` : ''}
        ${going(local) ? `<button type="button" class="turn-row" data-cont="local"><span class="gi gi-drop" aria-hidden="true"></span><span><b>Pass and play</b><small>${roundOf(local.state)}</small></span>${arrow()}</button>` : ''}
        ${rows ? `<section class="turns"><h2>Games with ${pn}</h2>${rows}</section>` : ''}

        <section class="panel" aria-labelledby="ldm-how">
          <h2 id="ldm-how">How to play</h2>
          <ol class="ld-rules">
            <li>You each get one full bottle. Nobody can see how much the other has left.</li>
            <li>Each round, secretly pour into your glass. The bigger pour gets 1 point. Exact ties get nothing.</li>
            <li>When a bottle runs dry the game ends. If the other player still has water, they win one last point.</li>
          </ol>
        </section>

        <section class="panel" aria-labelledby="ldm-bot">
          <h2 id="ldm-bot">Play the computer</h2>
          <div class="levels drop-levels" role="radiogroup" aria-label="Bot level" id="ldm-level">${AI.LEVELS.map(l => `
            <button type="button" role="radio" class="level" data-v="${l.id}" aria-checked="${l.id === p.level}"><b>${esc(l.name)}</b><small>${esc(l.blurb)}</small><span class="best">${rec(st.bot[l.id])}</span></button>`).join('')}</div>
          <button type="button" class="btn primary big" id="ldm-start">Play ${esc(level(p.level).name)} bot</button>
        </section>

        <section class="panel" aria-labelledby="ldm-online">
          <h2 id="ldm-online">${partner ? `Play ${pn}` : 'Play your partner'}</h2>
          ${partner ? `
            <div class="seg" role="radiogroup" id="ldm-mode">${[['live', 'Live'], ['turns', 'Take turns']].map(([v, t]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${v === p.mode}">${t}</button>`).join('')}</div>
            <p class="pick-note" id="ldm-mode-note"></p>
            <button type="button" class="btn primary big" id="ldm-send">Send challenge</button>`
            : `<p class="pick-note">Link your phones from the main screen, then play live or a pour at a time through the day.</p>
               <button type="button" class="btn" id="ldm-link">Link with your partner</button>`}
        </section>

        <button type="button" class="tile" id="ldm-local"><span class="tile-k">One phone</span><span class="tile-t">Pass and play</span><span class="tile-m">Pour in secret, then hand it over</span></button>

        <button type="button" class="tile tv-tile" id="ldm-tv">
          <span class="tile-k">TV mode</span>
          <span class="tile-t">Reveal on the big screen</span>
          <span class="tile-m">Open Blueline in a TV’s web browser, or on a laptop plugged into the TV, and tap here. You both pour from your phones.</span>
        </button>

        <section class="panel">
          <h2>Play anyone with a code</h2>
          <p class="pick-note">Up to 8 people, two at a time: the winner stays on and the loser goes to the back of the line. Rooms show up in Open rooms on the main screen, or send the code.</p>
          <div class="actions row"><button type="button" class="btn" id="ldm-create">Make a room</button><button type="button" class="btn" id="ldm-join">Join a room</button></div>
        </section>

        <section class="panel stats-panel" aria-labelledby="ldm-stats">
          <h2 id="ldm-stats">Your record</h2>
          <div class="table-wrap"><table class="stats-table">
            <thead><tr><th>Opponent</th><th>Won</th><th>Lost</th><th>Drawn</th></tr></thead>
            <tbody>${(partner ? [[pn, st.partner]] : []).concat(AI.LEVELS.map(l => [`${esc(l.name)} bot`, st.bot[l.id] || {}]))
              .map(([name, s]) => `<tr><td>${name}</td><td>${s.w || 0}</td><td>${s.l || 0}</td><td>${s.d || 0}</td></tr>`).join('')}</tbody>
          </table></div>
        </section>`;

      const modeNote = () => {
        const n = $('#ldm-mode-note', el);
        if (n) n.textContent = prefs().mode === 'live' ? `Play right now. ${partner.name} gets an alert to join.` : 'Pour whenever you like. Each round is revealed once you’ve both poured.';
      };
      modeNote();
      const pick = (sel, after) => {
        const box = $(sel, el);
        if (box) box.onclick = e => {
          const b = e.target.closest('[data-v]'); if (!b) return;
          $$('[data-v]', box).forEach(x => x.setAttribute('aria-checked', String(x === b)));
          after(b.dataset.v);
        };
      };
      pick('#ldm-level', v => { savePrefs({ level: +v }); $('#ldm-start', el).textContent = `Play ${level(+v).name} bot`; });
      pick('#ldm-mode', v => { savePrefs({ mode: v }); modeNote(); });

      on(el, '#ldm-start', () => {
        const go = () => api.startBot({ type: 'drop', level: prefs().level, seat: 0 });
        if (!going(bot)) { go(); return; }
        BL.openSheet(`<h2 id="sheet-title">Start a new bot game?</h2><p class="lede">Your game against the ${esc(level(bot.level).name)} bot will be replaced.</p>
          <div class="actions"><button type="button" class="btn primary big" data-a="go">Start new game</button><button type="button" class="btn" data-a="keep">Keep my game</button></div>`,
        { onMount: b => { on(b, '[data-a=go]', () => { BL.closeSheet(); go(); }); on(b, '[data-a=keep]', () => BL.closeSheet()); } });
      });
      on(el, '#ldm-send', () => api.startOnline('drop', { mode: prefs().mode }));
      on(el, '#ldm-link', () => api.link());
      on(el, '#ldm-local', () => (going(local) ? api.resumeLocal('drop') : api.startLocal('drop')));
      on(el, '#ldm-tv', () => api.startTv('drop'));
      on(el, '#ldm-create', () => R().create('drop', {}, api));
      on(el, '#ldm-join', () => R().joinPrompt('', '', api));
      $$('[data-gid]', el).forEach(b => { b.onclick = () => api.openOnline(b.dataset.gid); });
      on(el, '[data-cont=bot]', () => api.resumeBot('drop'));
      on(el, '[data-cont=local]', () => api.resumeLocal('drop'));
    },
  };
})();
