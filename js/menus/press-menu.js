/* Stop the Press: its room settings and its page on the main screen. */
(() => {
  'use strict';
  const BL = window.BL, O = window.Online, R = window.BLRooms, G = window.BLGames.press;
  const seed = () => Math.random().toString(36).slice(2);
  const LATELY = Math.floor(G.FACTS.length * 0.9);                // stories to go through before one can come back

  R.register('press', {
    title: 'Stop the Press', maxPlayers: G.MAX,
    minPlayers: () => G.MIN,
    defaults: () => ({ rounds: 5 }),
    rows: st => [{ key: 'rounds', label: 'Headlines', value: st.rounds, options: [[3, '3'], [5, '5'], [8, '8']] }],
    set: (st, k, v) => Object.assign({}, st, { [k]: +v }),
    describe: st => `${st.rounds} headlines`,
    // The room remembers its stories so they don't come up twice in a night.
    start(r, entries) {
      const st = r.settings || {};
      const s = G.create({ seed: seed(), players: entries.map(([, p]) => ({ name: p.name || 'Player' })), rounds: st.rounds, skip: r.used || [], at: O.now() });
      r.seats = entries.map(([uid]) => uid);
      r.used = s.facts.map(f => f.id).concat(r.used || []).slice(0, LATELY);
      r.state = JSON.stringify(s);
    },
  });

  window.BLMenus.press = {
    title: 'Stop the Press',
    line: 'A weird but true headline is missing a word. Make one up and get everyone to believe it.',
    how: `<div class="pr-how"><div class="pr-mast"><i></i><b>The Daily Fib</b><i></i></div>
        <p class="pr-ex">A group of owls is called a <span class="pr-gap set">hootenanny</span></p>
        <em class="pr-stamp fake">Fake</em></div>
      <p>Everyone gets the same <b>true headline with a gap</b>. Fill it with a lie that sounds real.</p>
      <p>Then all the lies are mixed in with the real answer, and you pick the one you believe.</p>
      <ul>
        <li><b>${G.num(G.TRUTH)} readers</b> if you spot the truth.</li>
        <li><b>${G.num(G.FOOL)} readers</b> for each person who falls for your lie.</li>
        <li>The last headline counts <b>double</b>.</li>
      </ul>
      <p>If it says yours is taken, someone else has it, or it’s the real answer. It won’t say which. The most readers at the end wins.</p>`,
    create(o) {
      const lately = BL.store.get('pressUsed', []), s = G.create(Object.assign({}, o, { one: true, skip: lately }));
      BL.store.set('pressUsed', s.facts.map(f => f.id).concat(lately).slice(0, LATELY));
      return s;
    },
    solo: (el, api) => { el.innerHTML = ''; api.onePhone(el, 'press', { min: G.MIN, max: G.MAX, named: true, opts: st => ({ rounds: st.rounds }), note: s => `${s.players.length} players, headline ${s.round + 1} of ${s.facts.length}` }); },
  };
})();
