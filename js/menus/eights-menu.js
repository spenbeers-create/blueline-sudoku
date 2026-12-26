/* Crazy Eights: its house rules, its page on the main screen and how the cards look. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, R = window.BLRooms, E = window.BLGames.eights, V = window.BLViews.eights;
  const rules = st => Object.assign({}, E.DEFAULT_RULES, st.rules || {});
  const ON_OFF = [['1', 'On'], ['0', 'Off']], sw = (key, label, hint, v) => ({ key, label, hint, value: v ? '1' : '0', options: ON_OFF });

  // The dealer moves round each game.
  R.register('eights', {
    title: 'Crazy Eights', maxPlayers: 6,
    minPlayers: () => 2,
    defaults: () => ({ rules: Object.assign({}, E.DEFAULT_RULES) }),
    rows(st) {
      const r = rules(st);
      return [
        sw('twos', 'Twos make you draw', 'The next player takes 2, or plays a 2 to pass it on.', r.twos),
        sw('skip', 'Queens skip', 'The next player misses a turn.', r.skip),
        sw('reverse', 'Aces reverse', 'Play goes back the other way.', r.reverse),
        { key: 'drawOne', label: 'If you can’t play', value: r.drawOne ? '1' : '0', options: [['0', 'Draw until you can'], ['1', 'Draw one card']] },
        { key: 'hand', label: 'Starting cards', value: r.hand || 0, options: [[0, 'Usual'], [5, '5'], [7, '7']] },
      ];
    },
    set: (st, key, v) => Object.assign({}, st, { rules: Object.assign(rules(st), { [key]: key === 'hand' ? +v : v === '1' }) }),
    describe: st => { const r = rules(st), on = [r.twos && 'twos', r.skip && 'queens', r.reverse && 'aces'].filter(Boolean); return on.length ? `${on.join(', ')} do something` : 'plain rules'; },
    start(r, entries) {
      const n = entries.length;
      r.seats = entries.map(([uid]) => uid);
      r.state = JSON.stringify(E.create({ seed: Math.random().toString(36).slice(2), players: entries.map(([, p]) => ({ name: p.name || 'Player' })), rules: (r.settings || {}).rules, first: (r.played || 0) % n }));
    },
  });

  window.BLMenus.eights = {
    title: 'Crazy Eights',
    line: 'Match the suit or the number, and get rid of every card first.',
    how: `<p>Play a card with the same suit or the same number as the top card. Can’t? Take one from the deck.</p>
      <p><b>Eights are wild.</b> Play one any time, then pick the suit everyone has to follow.</p>
      <p><b>Twos</b> make the next player draw 2, unless they play a 2 of their own. Then the one after draws 4, and so on. <b>Queens</b> skip the next player and <b>aces</b> turn the order around. Whoever makes the room can switch any of these off.</p>`,
    look: done => UI.lookSheet({
      title: 'Your cards', get: V.look, set: p => { BL.store.set('eightsLook', Object.assign(V.look(), p)); document.dispatchEvent(new Event('bl:look')); }, preview: V.preview,
      groups: [{ key: 'back', label: 'Card backs', options: V.BACKS }],
      switches: [{ key: 'four', label: 'Four-color suits', hint: 'Diamonds are orange and clubs are green, so suits are easier to tell apart.' }],
    }, done),
    lookLabel: 'Your cards',
    solo: (el, api) => { el.innerHTML = ''; api.onePhone(el, 'eights', { max: 6, opts: st => ({ rules: st.rules }), note: s => `${s.players.length} players` }); },
  };
})();
