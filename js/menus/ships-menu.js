/* Broadside: its room settings and its page on the main screen. */
(() => {
  'use strict';
  const R = window.BLRooms, G = window.BLGames.ships;
  R.register('ships', {
    title: 'Broadside', maxPlayers: 8, queue: true,
    minPlayers: () => 2,
    defaults: () => ({ size: 'classic', again: true }),
    rows: st => [
      { key: 'size', label: 'Sea', value: st.size, options: Object.entries(G.SEAS).map(([k, z]) => [k, z.name]) },
      { key: 'again', label: 'Hit and go again', value: st.again === false ? '0' : '1', options: [['1', 'On'], ['0', 'Off']] },
    ],
    set: (st, key, v) => Object.assign({}, st, { [key]: key === 'again' ? v === '1' : v }),
    describe: st => `${(G.SEAS[st.size] || G.SEAS.classic).name} sea`,
    start(r, entries) {
      const st = r.settings || {};
      r.seats = R.pair(r, entries, true);
      r.state = JSON.stringify(G.create({ seed: Math.random().toString(36).slice(2), size: st.size, again: st.again, first: 0 }));
    },
  });
  window.BLMenus.ships = {
    title: 'Broadside',
    line: 'Hide your fleet, then hunt theirs down one shot at a time.',
    how: `<p>Drag your ships where you want them and tap one to turn it. Nobody else can see them.</p>
      <p>Then take turns firing at squares in the other sea. Fire means a hit, a white ring means a miss. Hit every square of a ship and it sinks.</p>
      <p>Sink their whole fleet first and you win.</p>`,
    solo: (el, api) => { el.innerHTML = ''; api.onePhone(el, 'ships', { note: s => `${s.shots[0].length + s.shots[1].length} shots fired` }); },
  };
})();
