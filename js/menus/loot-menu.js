/* Hands Off: its room settings and its page on the main screen. */
(() => {
  'use strict';
  const R = window.BLRooms, L = window.BLGames.loot, card = window.BLViews.loot.cardHtml;
  const key = (list, text) => `<li class="l7-key hf-key"><i>${list.map(card).join('')}</i><span>${text}</span></li>`;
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
    how: `<p>You hold four cards. On your turn, do <b>one</b> thing, then draw back up to four.</p>
      <ul>
        ${key(['C', 'C'], '<b>Pair up.</b> Two of a kind go on your stack. The top discard can be half of the pair.')}
        ${key(['H'], '<b>Steal.</b> Play a match for somebody’s top set. They can block with another match, and back and forth it goes. Whoever plays last gets the set <b>and every card thrown in</b>.')}
        ${key(['B'], '<b>Throw one away</b> if nothing else works.')}
        ${key(['G', 'S'], '<b>Wild.</b> Gold and silver match anything, just not each other. They’re also worth the most.')}
      </ul>
      <p>Your very last set is locked, so nobody can steal it. Cover the good stuff with cheap stuff!</p>
      <p>When the cards run out, count your money. Most money past the goal wins, and if nobody’s there yet you deal again.</p>`,
    solo: (el, api) => { el.innerHTML = ''; api.onePhone(el, 'loot', { max: 6, opts: st => ({ goal: st.goal, deck: st.deck }), note: s => `round ${s.round}, ${s.players.length} players` }); },
  };
})();
