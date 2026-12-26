/* Last Drop: its rooms and its page on the main screen. */
(() => {
  'use strict';
  const R = window.BLRooms, D = window.BLGames.drop;

  R.register('drop', {
    title: 'Last Drop', maxPlayers: 8, queue: true,
    minPlayers: () => 2,
    describe: () => 'one bottle each',
    start(r, entries) {
      r.seats = R.pair(r, entries, false);
      r.state = JSON.stringify(D.create({ seed: Math.random().toString(36).slice(2) }));
    },
  });

  window.BLMenus.drop = {
    title: 'Last Drop',
    line: 'One bottle each. Pour more than they do, but don’t run dry first.',
    how: `<p>You each get one full bottle. Nobody can see how much the other has left.</p>
      <p>Every round, hold the button to pour into your glass in secret. When you’ve both poured, the bigger glass gets a point. An exact tie gets nothing.</p>
      <p>The game ends when a bottle runs dry. If the other one still has water in it, that player gets one last point.</p>`,
    solo: (el, api) => { el.innerHTML = ''; api.onePhone(el, 'drop', { settings: false, note: s => `Round ${D.round(s) + 1}` }); },
  };
})();
