/* Hands Off: its room settings and its page on the main screen. */
(() => {
  'use strict';
  const R = window.BLRooms, L = window.BLGames.loot;
  R.register('loot', {
    title: 'Hands Off', maxPlayers: 6,
    minPlayers: () => 2,
    defaults: () => ({ goal: L.GOAL, deck: 'full' }),
    rows: st => [
      { key: 'goal', label: 'Money to win', value: st.goal || L.GOAL, options: [[500, '$500K'], [1000, '$1M'], [2000, '$2M']] },
      { key: 'deck', label: 'Deck', value: st.deck || 'full', options: [['short', 'Short'], ['full', 'Full']] },
    ],
    set: (st, key, v) => Object.assign({}, st, { [key]: key === 'goal' ? +v : v }),
    describe: st => `first past ${L.money(st.goal || L.GOAL)}`,
    start(r, entries) {
      const st = r.settings || {};
      r.seats = entries.map(([uid]) => uid);
      r.state = JSON.stringify(L.create({ seed: Math.random().toString(36).slice(2), players: entries.map(([, p]) => ({ name: p.name || 'Player' })), goal: st.goal, deck: st.deck, first: (r.played || 0) % entries.length }));
    },
  });
  window.BLMenus.loot = {
    title: 'Hands Off',
    line: 'Pair up treasures, stack them high, and steal everyone else’s.',
    how: `<p>On your turn, do one thing: <b>pair up</b> two matching cards, match the top <b>discard</b>, <b>steal</b> a set, or <b>throw a card away</b>. Then you draw back up to four.</p>
      <p>To steal, play a card that matches somebody’s top set. They can block with a match, you can answer, and so on. Whoever plays last gets the set and every card thrown in.</p>
      <p>Your last set is safe. Gold and silver are wild, but two wilds don’t make a pair.</p>
      <p>When the cards run out, count your money. Most money past the goal wins.</p>`,
    solo: (el, api) => { el.innerHTML = ''; api.onePhone(el, 'loot', { max: 6, opts: st => ({ goal: st.goal, deck: st.deck }), note: s => `round ${s.round}, ${s.players.length} players` }); },
  };
})();
