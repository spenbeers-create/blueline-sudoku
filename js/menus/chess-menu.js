/* Chess: its clocks and room settings, its page on the main screen, and how it looks. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, R = window.BLRooms, C = window.BLGames.chess, V = window.BLViews.chess;
  const CLOCKS = [
    { id: '3+2', minutes: 3, increment: 2, label: '3+2' }, { id: '5+0', minutes: 5, increment: 0, label: '5' },
    { id: '10+0', minutes: 10, increment: 0, label: '10' }, { id: '15+10', minutes: 15, increment: 10, label: '15+10' },
    { id: '30+0', minutes: 30, increment: 0, label: '30' },
  ];
  const clock = st => CLOCKS.find(c => c.id === st.tc) || null;

  // Colors swap every game.
  R.register('chess', {
    title: 'Chess', maxPlayers: 8, queue: true,
    minPlayers: () => 2,
    defaults: () => ({ tc: '10+0' }),
    rows: st => [{ key: 'tc', label: 'Minutes each', hint: 'The + is seconds you get back every move.', value: st.tc || '', options: [['', 'No clock']].concat(CLOCKS.map(c => [c.id, c.label])) }],
    set: (st, key, v) => Object.assign({}, st, { [key]: v }),
    describe: st => { const c = clock(st); return c ? `${c.label} minutes each` : 'no clock'; },
    start(r, entries) {
      const c = clock(r.settings || {});
      r.seats = R.pair(r, entries, true);
      r.state = JSON.stringify(C.create({ clock: c ? { minutes: c.minutes, increment: c.increment } : null }));
    },
  });

  window.BLMenus.chess = {
    title: 'Chess',
    line: 'The classic, with or without a clock.',
    how: `<p>Tap a piece to see where it can go, then tap a square. Trap the other king so it can’t escape and you win.</p>
      <p>With a clock, your time only runs on your turn. Run out and you lose. You can offer a draw or resign from the buttons under the board.</p>`,
    look: done => UI.lookSheet({
      title: 'Board and pieces', get: V.look, set: p => { BL.store.set('chessLook', Object.assign(V.look(), p)); document.dispatchEvent(new Event('bl:look')); }, preview: V.preview,
      groups: [{ key: 'board', label: 'Board', options: V.BOARDS }, { key: 'pieces', label: 'Pieces', options: V.SETS }],
      switches: [{ key: 'dots', label: 'Show moves', hint: 'Marks where the piece you picked can go.' }, { key: 'coords', label: 'Letters and numbers', hint: 'Along the edge of the board.' }],
    }, done),
    lookLabel: 'Board and pieces',
    solo: (el, api) => { el.innerHTML = ''; api.onePhone(el, 'chess', { settings: false, opts: () => ({}), note: s => `${Math.ceil((s.moves || []).length / 2)} moves in` }); },
  };
})();
