/* Lucky Seven: its room settings and its page on the main screen. */
(() => {
  'use strict';
  const R = window.BLRooms, L = window.BLGames.lucky, card = window.BLViews.lucky.cardHtml;

  // A different player goes first each game.
  R.register('lucky', {
    title: 'Lucky Seven', maxPlayers: 8,
    minPlayers: () => 2,
    defaults: () => ({ goal: L.GOAL }),
    rows: st => [{ key: 'goal', label: 'Points to win', value: st.goal || L.GOAL, options: [[100, '100'], [200, '200'], [300, '300']] }],
    set: (st, key, v) => Object.assign({}, st, { goal: +v }),
    describe: st => `first to ${st.goal || L.GOAL} points`,
    start(r, entries) {
      r.seats = entries.map(([uid]) => uid);
      r.state = JSON.stringify(L.create({ seed: Math.random().toString(36).slice(2), players: entries.map(([, p]) => ({ name: p.name || 'Player' })), goal: (r.settings || {}).goal, first: (r.played || 0) % entries.length }));
    },
  });

  const key = (c, text) => `<li class="l7-key">${card(c)}<span>${text}</span></li>`;
  window.BLMenus.lucky = {
    title: 'Lucky Seven',
    line: 'Everyone sits around one deck. Flip for points, but don’t flip a number you already have.',
    how: `<p>On your turn, <b>tap the deck</b> to flip a card, or <b>stay</b> to bank your points. Flip a number you already have and you bust: nothing for you this round.</p>
      <p>There’s one 1, two 2s, three 3s, all the way up to twelve 12s. Big numbers are worth more, but they’re the ones that bust you.</p>
      <ul>
        ${key('7', 'Numbers score what they say. Get <b>seven different ones</b> and the round ends right there, with 15 extra points for you.')}
        ${key('+4', 'Bonus cards add points. They can’t bust you, and they don’t count toward the seven.')}
        ${key('x2', 'Doubles your number cards.')}
        ${key('F', '<b>Freeze</b> someone. They keep their points but they’re out for the round.')}
        ${key('T', '<b>Take Three</b>. Pick someone, and they have to flip three cards in a row.')}
        ${key('L', 'A <b>Lifeline</b> saves you from your next double. You can hold one. Spares go to someone else.')}
      </ul>
      <p>Once somebody passes the target, the round finishes and the highest total wins.</p>`,
    solo: (el, api) => { el.innerHTML = ''; api.onePhone(el, 'lucky', { max: 8, opts: st => ({ goal: st.goal }), note: s => `round ${s.round}, ${s.players.length} players` }); },
  };
})();
