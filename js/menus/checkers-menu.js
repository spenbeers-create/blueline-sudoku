/* Checkers: its room settings, its page on the main screen and its board colors. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, R = window.BLRooms, K = window.BLGames.checkers, V = window.BLViews.checkers;
  const rules = st => Object.assign({}, K.DEFAULT_RULES, st.rules || {});
  const ON_OFF = [['1', 'On'], ['0', 'Off']];

  // Who moves first swaps every game.
  R.register('checkers', {
    title: 'Checkers', maxPlayers: 8, queue: true,
    minPlayers: () => 2,
    defaults: () => ({ rules: Object.assign({}, K.DEFAULT_RULES) }),
    rows(st) {
      const r = rules(st);
      return [
        { key: 'forced', label: 'Must jump', hint: 'When you can take a piece, you have to.', value: r.forced !== false ? '1' : '0', options: ON_OFF },
        { key: 'flying', label: 'Flying kings', hint: 'Kings slide as far as they like.', value: r.flying ? '1' : '0', options: ON_OFF },
      ];
    },
    set: (st, key, v) => Object.assign({}, st, { rules: Object.assign(rules(st), { [key]: v === '1' }) }),
    describe: st => [rules(st).forced !== false ? 'must jump' : 'jumps optional', rules(st).flying ? 'flying kings' : ''].filter(Boolean).join(', '),
    start(r, entries) {
      r.seats = R.pair(r, entries, true);
      r.state = JSON.stringify(K.create({ rules: (r.settings || {}).rules }));
    },
  });

  window.BLMenus.checkers = {
    title: 'Checkers',
    line: 'Jump their pieces, crown your kings, clear the board.',
    how: `<p>Pieces move one square diagonally forward. Jump over a piece next to you, onto the empty square behind it, to take it.</p>
      <p>If you land where you can jump again, keep going: tap each landing square in turn.</p>
      <p>Reach the far side and your piece becomes a king, which can go backward too. Take every piece, or leave them with no moves, and you win.</p>`,
    look: done => UI.lookSheet({ title: 'Board color', get: V.look, set: p => { BL.store.set('checkersLook', Object.assign(V.look(), p)); document.dispatchEvent(new Event('bl:look')); }, preview: V.preview, groups: [{ key: 'board', label: 'Board', options: V.BOARDS }], switches: [{ key: 'dots', label: 'Show moves', hint: 'Marks where the piece you picked can go.' }] }, done),
    lookLabel: 'Board color',
    solo: (el, api) => { el.innerHTML = ''; api.onePhone(el, 'checkers', { opts: st => ({ rules: st.rules }), note: s => `${s.moves.length} move${s.moves.length === 1 ? '' : 's'} in` }); },
  };
})();
