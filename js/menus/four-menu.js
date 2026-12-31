/* Four in a Row: its room settings, its page on the main screen and its board colors. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, R = window.BLRooms, F = window.BLGames.four, V = window.BLViews.four;

  // Who drops first swaps every game.
  R.register('four', {
    title: 'Four in a Row', maxPlayers: 8, queue: true, ffa: true,
    minPlayers: () => 2,
    defaults: () => ({ size: 'classic' }),
    rows: st => [{ key: 'size', label: 'Board', value: st.size, options: Object.entries(F.SIZES).map(([k, z]) => [k, z.name]) }],
    set: (st, key, v) => Object.assign({}, st, { [key]: v }),
    describe: st => { const z = F.SIZES[st.size] || F.SIZES.classic; return `${z.name} board, ${z.sub}`; },
    start(r, entries) {
      const st = r.settings || {};
      if (st.format === 'all' && entries.length > 2) {
        // Everyone in one game: who goes first moves round each game, and a bigger board for a crowd.
        r.seats = entries.map(([u]) => u);
        const n = r.seats.length, size = n > 4 ? 'huge' : n > 2 && st.size !== 'huge' ? 'big' : st.size;
        r.state = JSON.stringify(F.create({ size, n, first: (r.played || 0) % n }));
        return;
      }
      r.seats = R.pair(r, entries, true);
      r.state = JSON.stringify(F.create({ size: st.size, first: 0 }));
    },
  });

  window.BLMenus.four = {
    title: 'Four in a Row',
    line: 'Drop a disc, block theirs, and line up four before they do.',
    how: `<p>Take turns dropping a disc into a column. It falls to the lowest empty spot.</p>
      <p>The first to get four in a row wins: across, up and down, or diagonally. If the board fills up, it doubles in height and you keep going.</p>`,
    look: done => UI.lookSheet({ title: 'Board color', get: V.look, set: p => { BL.store.set('fourLook', Object.assign(V.look(), p)); document.dispatchEvent(new Event('bl:look')); }, preview: V.preview, groups: [{ key: 'board', label: 'Board', options: V.BOARDS }] }, done),
    lookLabel: 'Board color',
    solo: (el, api) => { el.innerHTML = ''; api.onePhone(el, 'four', { note: s => `${s.moves.length} disc${s.moves.length === 1 ? '' : 's'} in` }); },
  };
})();
