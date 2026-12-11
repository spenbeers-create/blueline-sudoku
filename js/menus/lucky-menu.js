/* Lucky Seven menu: continue games, how to play, 1 to 7 bots, your partner, pass and
   play for up to 8, TV mode, party rooms, and your record. */
(() => {
  'use strict';
  const BL = window.BL, esc = BL.esc, L = window.BLGames.lucky, LV = window.BLViews.lucky, O = window.Online;
  const MENUS = window.BLMenus || (window.BLMenus = {});
  const R = () => window.BLRooms;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const on = (root, sel, fn) => { const el = root.querySelector(sel); if (el) el.onclick = fn; };
  const myName = () => (BL.settings.name || '').trim() || 'You';

  const LEVELS = [
    { id: 1, name: 'Easy', blurb: 'Goes by feel' },
    { id: 2, name: 'Normal', blurb: 'Knows when to stop' },
    { id: 3, name: 'Hard', blurb: 'Counts the cards' },
  ];
  const GOALS = [[100, '100'], [200, '200'], [300, '300']];
  const BOT_NAMES = ['Pip', 'Juno', 'Rex', 'Mabel', 'Ozzy', 'Tilly', 'Bruno', 'Clover', 'Dice'];
  const prefs = () => Object.assign({ bots: 3, skill: 2, goal: 200, local: 3, mode: 'live', sound: true }, BL.store.get('luckyPrefs', {}));
  const savePrefs = patch => BL.store.set('luckyPrefs', Object.assign(prefs(), patch));
  const stats = () => Object.assign({ bot: {}, partner: { w: 0, l: 0, d: 0 }, counted: {} }, BL.store.get('luckyStats', {}));
  const seg = (id, opts, val, name) => `<div class="seg" role="radiogroup" aria-label="${name}" id="${id}">${opts.map(([v, t]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${String(v) === String(val)}">${t}</button>`).join('')}</div>`;
  const arrow = cls => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
  const going = g => !!(g && g.state && g.state.winner == null && g.state.mv > 0);

  R().register('lucky', {
    title: 'Lucky Seven', maxPlayers: 8,
    minPlayers: () => 2,
    describe: st => `first to ${st.goal || L.GOAL} points`,
    start(r, entries) {
      r.seats = entries.map(([uid]) => uid);
      r.state = JSON.stringify(L.create({ seed: O.code(10), players: entries.map(([, p]) => ({ name: p.name || 'Player' })), goal: (r.settings || {}).goal, first: (r.played || 0) % entries.length }));
    },
  });

  // ------------------------------------------------------------- results
  function record(m) {
    const s = m.state, st = stats(), key = `bots:${s.seed}`;
    if (st.counted[key]) return;
    st.counted[key] = 1;
    const keys = Object.keys(st.counted);
    if (keys.length > 200) delete st.counted[keys[0]];
    const lv = m.cardCfg.level;
    st.bot[lv] = st.bot[lv] || { w: 0, l: 0, d: 0 };
    st.bot[lv][s.winner === m.seat ? 'w' : 'l']++;
    BL.store.set('luckyStats', st);
  }
  function renderResult(box, m, api) {
    const s = m.state;
    if (!L.over(s)) { box.hidden = true; return true; }
    record(m);
    const win = s.winner === m.seat;
    box.hidden = false;
    box.className = 'p-result';
    box.innerHTML = `<div><b>${win ? 'You win!' : `${esc(s.players[s.winner].name)} wins`}</b><p>${esc(win ? L.summary(s, []) : `${s.total[s.winner]} points. You had ${s.total[m.seat]}.`)}</p></div>
      <div class="actions row"><button type="button" class="btn primary" data-a="again">Deal again</button><button type="button" class="btn" data-a="menu">Menu</button></div>`;
    on(box, '[data-a=again]', () => api.startCards(m.cardCfg));
    on(box, '[data-a=menu]', () => api.back());
    return true;
  }
  function botGame(api) {
    const p = prefs(), names = BOT_NAMES.filter(n => n !== myName()).sort(() => Math.random() - 0.5);
    const players = [{ name: myName() }];
    for (let i = 0; i < p.bots; i++) players.push({ name: names[i], bot: p.skill });
    api.startCards({ type: 'lucky', players, goal: p.goal, level: p.skill });
  }

  function howTo() {
    const row = (c, t) => `<li>${LV.cardHtml(c, 'sm')}<span>${t}</span></li>`;
    BL.openSheet(`
      <h2 id="sheet-title">How to play</h2>
      <p class="lede">On your turn, <b>flip</b> a card or <b>stay</b> and keep your points. Flip a number you already have and you <b>bust</b>: nothing for you this round.</p>
      <p class="lede">There’s one 1, two 2s, three 3s, all the way up to twelve 12s. Big numbers are worth more, but they’re the ones that bust you.</p>
      <ul class="l7-key">
        ${row('7', 'Number cards score what they say. Get <b>seven different ones</b> and the round ends at once, with 15 extra points for you.')}
        ${row('+4', 'Bonus cards add points. They can’t bust you, and they don’t count toward the seven.')}
        ${row('x2', 'Doubles your number cards.')}
        ${row('F', '<b>Freeze</b> someone. They keep their points, but they’re out for the round.')}
        ${row('T', '<b>Take Three</b>: pick someone who has to flip three cards in a row.')}
        ${row('L', 'A <b>Lifeline</b> cancels your next double. You can hold one. Give a spare to someone else.')}
      </ul>
      <p class="lede">When someone passes the target, finish the round. The highest total wins.</p>
      <div class="actions"><button type="button" class="btn primary big" data-a="x">Got it</button></div>`, { onMount: b => on(b, '[data-a=x]', () => BL.closeSheet()) });
  }

  // ------------------------------------------------------------------ menu
  MENUS.lucky = {
    title: 'Lucky Seven',
    renderResult,
    render(el, api) {
      const p = prefs(), st = stats(), partner = api.partner(), pn = partner ? esc(partner.name) : '';
      const bot = BL.store.get('luckyBot', null), local = BL.store.get('luckyLocal', null);
      const rows = api.games('lucky').filter(([, r]) => r.status === 'active').map(([gid, r]) => {
        const mine = api.isMyMove(r);
        return `<button type="button" class="turn-row ${mine ? 'hot' : ''}" data-gid="${gid}"><span class="gi gi-lucky" aria-hidden="true"></span><span><b>vs ${pn}</b><small>${r.mode === 'live' ? 'Live' : 'Take turns'} · ${mine ? 'Your turn' : `${pn}’s turn`}</small></span>${arrow()}</button>`;
      }).join('');
      const others = going(bot) ? bot.state.players.length - 1 : 0;

      el.innerHTML = `
        ${going(bot) ? `<button type="button" class="resume" data-cont="bot"><span class="resume-k">Continue</span><span class="resume-t">vs ${others} bot${others === 1 ? '' : 's'}</span><span class="resume-m">Round ${bot.state.round} · you have ${bot.state.total[0]} points</span>${arrow('resume-go')}</button>` : ''}
        ${going(local) ? `<button type="button" class="turn-row" data-cont="local"><span class="gi gi-lucky" aria-hidden="true"></span><span><b>Pass and play</b><small>Round ${local.state.round} · ${local.state.players.length} players</small></span>${arrow()}</button>` : ''}
        ${rows ? `<section class="turns"><h2>Games with ${pn}</h2>${rows}</section>` : ''}

        <section class="panel" aria-labelledby="lm-rules">
          <h2 id="lm-rules">The game</h2>
          <p class="pick-note">Keep flipping cards for points, but match a number you already have and you lose the lot. Stay before that happens, or go for seven different ones.</p>
          <div class="pick-row"><span class="pick-label">Goal</span>${seg('lm-goal', GOALS, p.goal, 'Points to win')}</div>
          <div class="setting"><label for="lm-sound"><b>Sounds</b><small>Card flips, freezes and busts.</small></label><span class="switch"><input type="checkbox" id="lm-sound" ${p.sound ? 'checked' : ''}><span></span></span></div>
          <button type="button" class="btn" id="lm-how">How to play</button>
        </section>

        <section class="panel" aria-labelledby="lm-bot">
          <h2 id="lm-bot">Play the computer</h2>
          <div class="levels drop-levels" role="radiogroup" aria-label="Bot skill" id="lm-skill">${LEVELS.map(l => { const r = st.bot[l.id] || {}; return `
            <button type="button" role="radio" class="level" data-v="${l.id}" aria-checked="${l.id === p.skill}"><b>${esc(l.name)}</b><small>${esc(l.blurb)}</small><span class="best">${r.w || 0}–${r.l || 0}</span></button>`; }).join('')}</div>
          <div class="pick-row"><span class="pick-label">Bots</span>${seg('lm-bots', [1, 2, 3, 4, 5, 6, 7].map(n => [n, n]), p.bots, 'How many bots')}</div>
          <button type="button" class="btn primary big" id="lm-start">Play ${p.bots} bot${p.bots > 1 ? 's' : ''}</button>
        </section>

        <section class="panel">
          <h2>Party room</h2>
          <p class="pick-note">Up to 8 players, each on their own phone. Share the code or a link.</p>
          <div class="actions row"><button type="button" class="btn primary" id="lm-create">Create a room</button><button type="button" class="btn" id="lm-join">Join a room</button></div>
        </section>

        <button type="button" class="tile tv-tile" id="lm-tv">
          <span class="tile-k">TV mode</span>
          <span class="tile-t">Everyone’s cards on the big screen</span>
          <span class="tile-m">Flip and stay from your phones. 2 to 8 players. Open Blueline in a TV’s web browser, or on a laptop plugged into the TV, and tap here.</span>
        </button>

        <section class="panel" aria-labelledby="lm-online">
          <h2 id="lm-online">${partner ? `Play ${pn}` : 'Play your partner'}</h2>
          ${partner ? `${seg('lm-mode', [['live', 'Live'], ['turns', 'Take turns']], p.mode, 'How to play')}
            <p class="pick-note">${p.mode === 'live' ? `Play right now. ${pn} gets an alert to join.` : 'Play a turn whenever you like, and it waits on their phone.'}</p>
            <button type="button" class="btn primary big" id="lm-send">Send challenge</button>`
            : `<p class="pick-note">Link your phones from the main screen, then play live or a turn at a time through the day.</p>
               <button type="button" class="btn" id="lm-link">Link with your partner</button>`}
        </section>

        <section class="panel" aria-labelledby="lm-one">
          <h2 id="lm-one">Pass and play</h2>
          <p class="pick-note">One phone, passed round. All the cards are face up, so there’s nothing to hide.</p>
          <div class="pick-row"><span class="pick-label">Players</span>${seg('lm-count', [2, 3, 4, 5, 6, 7, 8].map(n => [n, n]), p.local, 'How many players')}</div>
          <button type="button" class="btn" id="lm-local">Start with ${p.local} players</button>
        </section>

        <section class="panel stats-panel" aria-labelledby="lm-stats">
          <h2 id="lm-stats">Your record</h2>
          <div class="table-wrap"><table class="stats-table">
            <thead><tr><th>Opponent</th><th>Won</th><th>Lost</th></tr></thead>
            <tbody>
              ${partner ? `<tr><td>${pn}</td><td>${st.partner.w || 0}</td><td>${st.partner.l || 0}</td></tr>` : ''}
              ${LEVELS.map(l => { const r = st.bot[l.id] || {}; return `<tr><td>${esc(l.name)} bots</td><td>${r.w || 0}</td><td>${r.l || 0}</td></tr>`; }).join('')}
            </tbody>
          </table></div>
        </section>`;

      const pick = (id, fn) => {
        const box = $('#' + id, el);
        if (box) box.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; savePrefs(fn(b.dataset.v)); MENUS.lucky.render(el, api); };
      };
      pick('lm-goal', v => ({ goal: +v }));
      pick('lm-skill', v => ({ skill: +v }));
      pick('lm-bots', v => ({ bots: +v }));
      pick('lm-count', v => ({ local: +v }));
      pick('lm-mode', v => ({ mode: v }));
      $('#lm-sound', el).onchange = e => savePrefs({ sound: e.target.checked });
      const replace = (text, go) => BL.openSheet(`<h2 id="sheet-title">Start a new game?</h2><p class="lede">${text}</p>
        <div class="actions"><button type="button" class="btn primary big" data-a="go">Start new game</button><button type="button" class="btn" data-a="keep">Keep my game</button></div>`,
      { onMount: b => { on(b, '[data-a=go]', () => { BL.closeSheet(); go(); }); on(b, '[data-a=keep]', () => BL.closeSheet()); } });
      const startLocal = () => {
        const q = prefs();
        BL.store.set('luckyLocal', null);
        api.startLocal('lucky', { goal: q.goal, players: Array.from({ length: q.local }, (_, i) => ({ name: `Player ${i + 1}` })) });
      };
      on(el, '#lm-how', howTo);
      on(el, '#lm-start', () => (going(bot) ? replace('Your game against the bots will be replaced.', () => botGame(api)) : botGame(api)));
      on(el, '#lm-local', () => (going(local) ? replace('Your pass and play game will be replaced.', startLocal) : startLocal()));
      on(el, '#lm-send', () => api.startOnline('lucky', { mode: prefs().mode, goal: prefs().goal }));
      on(el, '#lm-link', () => api.link());
      on(el, '#lm-tv', () => api.startTv('lucky'));
      on(el, '#lm-create', () => R().create('lucky', { goal: prefs().goal }, api));
      on(el, '#lm-join', () => R().joinPrompt('', '', api));
      $$('[data-gid]', el).forEach(b => { b.onclick = () => api.openOnline(b.dataset.gid); });
      on(el, '[data-cont=bot]', () => api.resumeCards('lucky'));
      on(el, '[data-cont=local]', () => api.resumeLocal('lucky'));
    },
    LEVELS, GOALS, prefs,
  };
})();
