/* Broadside: its room settings and its page on the main screen. */
(() => {
  'use strict';
  const R = window.BLRooms, G = window.BLGames.ships, V = window.BLViews.ships;
  R.register('ships', {
    title: 'Broadside', maxPlayers: 8, queue: true,
    minPlayers: () => 2,
    defaults: () => ({ size: 'classic', hitAgain: false }),
    rows: st => [
      { key: 'size', label: 'Sea', value: st.size, options: Object.entries(G.SEAS).map(([k, z]) => [k, z.name]) },
      { key: 'hitAgain', label: 'Hit and go again', value: st.hitAgain ? '1' : '0', options: [['1', 'On'], ['0', 'Off']] },
    ],
    set: (st, key, v) => Object.assign({}, st, { [key]: key === 'hitAgain' ? v === '1' : v }),
    describe: st => `${(G.SEAS[st.size] || G.SEAS.classic).name} sea`,
    start(r, entries) {
      const st = r.settings || {};
      r.seats = R.pair(r, entries, true);
      r.state = JSON.stringify(G.create({ seed: Math.random().toString(36).slice(2), size: st.size, again: st.hitAgain, first: 0 }));
    },
  });
  window.BLMenus.ships = {
    title: 'Broadside',
    line: 'Hide your fleet, then hunt theirs down one shot at a time.',
    how: `<p>First, hide your fleet. <b>Drag</b> a ship to move it and <b>tap</b> it to turn it. Nobody else can see where they are.</p>
      <div class="sh-fleet">${G.SEAS.classic.fleet.map(l => `<span style="--l:${l}">${V.hull(l)}</span>`).join('')}</div>
      <p>Then take turns firing at a square in their sea.</p>
      <ul>
        <li class="l7-key sh-key">${V.mark(true)}<span><b>Hit!</b> There’s a ship under there. Then it’s their turn.</span></li>
        <li class="l7-key sh-key">${V.mark(false)}<span><b>Miss.</b> Just water, and it’s their turn.</span></li>
      </ul>
      <p>Hit every square of a ship to sink it. Sink the whole fleet first and you win.</p>`,
    solo: (el, api) => { el.innerHTML = ''; api.onePhone(el, 'ships', { note: s => `${s.shots[0].length + s.shots[1].length} shots fired` }); },
  };
})();
