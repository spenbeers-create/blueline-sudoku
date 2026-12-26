/* Imposter: its room settings and its page on the main screen. */
(() => {
  'use strict';
  const BL = window.BL, O = window.Online, R = window.BLRooms, G = window.BLGames.imposter;
  const seed = () => Math.random().toString(36).slice(2);
  const topics = [['mix', 'Mix']].concat(G.TOPICS.map(t => [t.id, t.name]));
  const LATELY = 150;                              // words to go through before one can come back

  R.register('imposter', {
    title: 'Imposter', maxPlayers: G.MAX,
    minPlayers: () => G.MIN,
    defaults: () => ({ clues: 'talk', imps: 1, hint: 1, topic: 'mix' }),
    rows: (st, onePhone) => (onePhone ? [] : [{ key: 'clues', label: 'Clues', hint: 'Type them if you’re not in the same place', value: st.clues, options: [['talk', 'Out loud'], ['type', 'Typed']] }]).concat([
      { key: 'imps', label: 'Imposters', hint: `Two needs ${G.TWO_FROM} or more players`, value: st.imps, options: [[1, '1'], [2, '2']] },
      { key: 'hint', label: 'Give the imposter a hint', value: st.hint, options: [[1, 'On'], [0, 'Off']] },
      { key: 'topic', label: 'Words', value: st.topic, options: topics },
    ]),
    set: (st, k, v) => Object.assign({}, st, { [k]: k === 'imps' || k === 'hint' ? +v : v }),
    describe: st => (st.clues === 'type' ? 'typed clues' : 'clues out loud'),
    note: (st, onTV) => (onTV || st.clues === 'type' ? '' : 'You’ll need to hear each other: be in the same room, or on a call.'),
    // The room remembers its last words so they don't come up twice in a night.
    start(r, entries) {
      const st = r.settings || {};
      const s = G.create({ seed: seed(), players: entries.map(([, p]) => ({ name: p.name || 'Player' })), clues: st.clues, imps: st.imps, hint: st.hint, topic: st.topic, skip: r.used || [], at: O.now() });
      r.seats = entries.map(([uid]) => uid);
      r.used = [s.word].concat(r.used || []).slice(0, LATELY);
      r.state = JSON.stringify(s);
    },
  });

  window.BLMenus.imposter = {
    title: 'Imposter',
    line: 'Everyone gets the same secret word, except one of you. Work out who’s faking it.',
    how: `<p>Hold the file to see your word, and let go to hide it. Everyone has the same one, except the <b>imposter</b>, who only gets a hint.</p>
      <p>Take turns saying <b>one word about it</b>. Say enough to show you know it, but not so much that the imposter works it out. Then vote for who you think is faking.</p>
      <ul>
        <li><b>Catch the imposter</b> and everyone else wins.</li>
        <li><b>Get it wrong, or tie,</b> and the imposter wins.</li>
        <li>A caught imposter gets <b>one last guess</b> at the word, out of eight. Get it right and they win anyway.</li>
      </ul>
      <p>With one phone, pass it around so everyone can peek, then decide together who to accuse. If you’re not in the same place, make a room and set the clues to typed.</p>`,
    create(o) {
      const lately = BL.store.get('imposterUsed', []), s = G.create(Object.assign({}, o, { one: true, skip: lately }));
      BL.store.set('imposterUsed', [s.word].concat(lately).slice(0, LATELY));
      return s;
    },
    solo: (el, api) => { el.innerHTML = ''; api.onePhone(el, 'imposter', { min: G.MIN, max: G.MAX, named: true, opts: st => ({ imps: st.imps, hint: st.hint, topic: st.topic }), note: s => (s.phase === 'look' ? `${s.players.length} players, still passing it around` : `${s.players.length} players, time to vote`) }); },
  };
})();
