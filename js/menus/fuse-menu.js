/* Short Fuse: its room settings, its page on the main screen, and playing alone. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, O = window.Online, R = window.BLRooms, F = window.BLGames.fuse;
  const DEFAULTS = { variant: 'pass', lives: 3, difficulty: 'normal', speed: 'normal', longLife: true };
  const all = st => Object.assign({}, DEFAULTS, st);
  // What the rules need, from the choices people see.
  const rules = st => {
    const x = all(st);
    return {
      variant: x.variant, lives: +x.lives, maxLives: Math.max(3, +x.lives), difficulty: x.difficulty, longLife: x.longLife !== false,
      minFuse: { short: 6000, normal: 9000, long: 12000 }[x.speed] || 9000, limit: { short: 8000, normal: 12000, long: 16000 }[x.speed] || 12000,
    };
  };
  const rows = (st, alone) => {
    const x = all(st);
    return (alone ? [] : [{ key: 'variant', label: 'Game', hint: x.variant === 'last' ? 'Everyone types at once. The last one in loses a life.' : 'Take turns. Whoever’s holding it when it blows loses a life.', value: x.variant, options: [['pass', 'Pass the fuse'], ['last', 'Last word']] }]).concat([
      { key: 'lives', label: 'Lives', value: x.lives, options: [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']] },
      { key: 'difficulty', label: 'Letters', value: x.difficulty, options: [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']] },
      { key: 'speed', label: 'Fuse', value: x.speed, options: [['short', 'Short'], ['normal', 'Normal'], ['long', 'Long']] },
      { key: 'longLife', label: 'Long words win a life', hint: 'A word of 6 letters or more.', value: x.longLife !== false ? '1' : '0', options: [['1', 'On'], ['0', 'Off']] },
    ]);
  };
  const set = (st, key, v) => Object.assign(all(st), { [key]: key === 'lives' ? +v : key === 'longLife' ? v === '1' : v });

  // Seats are shuffled so a different person starts each game.
  R.register('fuse', {
    title: 'Short Fuse', maxPlayers: 8,
    minPlayers: r => (r.screen ? 1 : 2),
    defaults: () => Object.assign({}, DEFAULTS),
    rows: st => rows(st), set,
    describe: st => `${all(st).variant === 'last' ? 'Last word' : 'Pass the fuse'}, ${all(st).lives} ${all(st).lives === 1 ? 'life' : 'lives'}`,
    start(r, entries) {
      const order = entries.slice();
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      const s = F.create(Object.assign({ seed: Math.random().toString(36).slice(2), players: order.map(([, p]) => ({ name: p.name || 'Player' })) }, rules(r.settings || {})));
      r.seats = order.map(([uid]) => uid);
      r.state = JSON.stringify(F.apply(s, { start: true, at: O.now() }, 0));
    },
  });

  // ---------------------------------------------------------- on your own
  const stats = () => Object.assign({ best: 0, words: 0, longest: '' }, BL.store.get('fuseStats', {}));
  const mine = () => Object.assign({}, DEFAULTS, BL.store.get('fuseAlone', {}));
  function practice(api) {
    BL.toast('Getting the dictionary ready…');
    F.loadDictionary().then(() => api.startPractice('fuse', Object.assign(rules(mine()), { variant: 'pass' })))
      .catch(() => BL.toast('The dictionary didn’t load. Check your connection and try again.'));
  }
  // How a run went, and whether it beat your best.
  function result(m) {
    const s = m.state, p = s.players[0], st = stats(), n = p.words || 0, record = n > st.best && !m.counted;
    if (!m.counted) {
      m.counted = true;
      m.record = record;
      BL.store.set('fuseStats', { best: Math.max(st.best, n), words: st.words + n, longest: (p.best || '').length > st.longest.length ? p.best : st.longest });
    }
    return {
      win: m.record ? true : null, title: `${n} word${n === 1 ? '' : 's'}`,
      text: `${m.record ? 'That’s your best run yet.' : `Your best run is ${stats().best}.`}${p.best ? ` Longest word: ${p.best.toUpperCase()}.` : ''}`,
      buttons: [{ label: 'Go again', cls: 'primary', run: () => window.BLMatch.again(m) }, { label: 'Done', run: window.BLMatch.leave }],
    };
  }

  window.BLMenus.fuse = {
    title: 'Short Fuse',
    line: 'Type a word with the letters on the bomb before it goes off.',
    how: `<p><b>Pass the fuse.</b> On your turn, type any real word with those letters in it, together and in that order. ING works with “singer”. That passes the bomb on. Nobody knows how long the fuse is, and whoever’s holding it when it blows loses a life.</p>
      <p>You always get a few seconds when it reaches you, and it won’t blow while you’re typing.</p>
      <p><b>Last word.</b> Everyone gets the letters at once. The last one to get a word in loses a life.</p>
      <p><b>Winning lives back.</b> A word of 6 letters or more earns you a life. So does using every letter of the alphabet (J, Q, X and Z don’t count). A word only works once per game.</p>`,
    result,
    solo(el, api) {
      const st = stats();
      el.innerHTML = UI.goCard('data-a="alone"', 'How long can you last?', st.best ? `On your own. Best run: ${st.best} word${st.best === 1 ? '' : 's'}` : 'On your own, one word after another');
      el.querySelector('[data-a=alone]').onclick = () => {
        UI.sfx('tap');
        BL.openSheet(`<h2 id="sheet-title">On your own</h2><div id="fz-rows">${UI.rows(rows(mine(), true))}</div>
          <div class="actions"><button type="button" class="btn primary big" data-a="go">Light it</button></div>`, {
          onMount: b => {
            UI.onRows(b.querySelector('#fz-rows'), (k, v) => { UI.sfx('tap'); BL.store.set('fuseAlone', set(mine(), k, v)); });
            b.querySelector('[data-a=go]').onclick = () => { BL.closeSheet(); practice(api); };
          },
        });
      };
    },
  };
})();
