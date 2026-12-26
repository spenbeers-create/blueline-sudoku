/* The answer-at-once games, More or Less and Measure Up: room settings, their pages on
   the main screen, and playing alone. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, O = window.Online, R = window.BLRooms, G = window.BLGames;
  const stats = () => Object.assign({ mlBest: 0, mlStreak: 0, muBest: 0 }, BL.store.get('quizStats', {}));
  const secs = list => list.map(n => [n * 1000, `${n} s`]);
  const num = (st, key, v) => Object.assign({}, st, { [key]: +v });

  // Everyone starts together as soon as it's dealt.
  const startWith = type => (r, entries) => {
    const g = G[type], s = g.create(Object.assign({ seed: Math.random().toString(36).slice(2), players: entries.map(([, p]) => ({ name: p.name || 'Player' })) }, r.settings || {}));
    r.seats = entries.map(([uid]) => uid);
    r.state = JSON.stringify(g.apply(s, { start: true, at: O.now() }, 0));
  };
  const DEFS = {
    moreless: {
      title: 'More or Less',
      defaults: () => ({ lives: 3, time: 15000 }),
      rows: st => [
        { key: 'lives', label: 'Lives', value: st.lives, options: [[1, '1'], [3, '3'], [5, '5']] },
        { key: 'time', label: 'Time to answer', value: st.time, options: secs([10, 15, 25]) },
      ],
      describe: st => `${st.lives} ${st.lives === 1 ? 'life' : 'lives'}, ${Math.round(st.time / 1000)} seconds to answer`,
    },
    measure: {
      title: 'Measure Up',
      defaults: () => ({ rounds: 10, time: 25000 }),
      rows: st => [
        { key: 'rounds', label: 'Rounds', value: st.rounds, options: [[5, '5'], [10, '10'], [15, '15']] },
        { key: 'time', label: 'Time to guess', value: st.time, options: secs([15, 25, 40]) },
      ],
      describe: st => `${st.rounds} rounds, ${Math.round(st.time / 1000)} seconds to guess`,
    },
  };
  for (const type of Object.keys(DEFS)) R.register(type, Object.assign({ maxPlayers: 8, minPlayers: r => (r.screen ? 1 : 2), set: num, start: startWith(type) }, DEFS[type]));

  // How a game on your own went, and whether it beat your best.
  function result(m) {
    const p = m.state.players[0], ml = m.type === 'moreless', score = ml ? p.right : p.score, key = ml ? 'mlBest' : 'muBest', st = stats();
    if (!m.counted) {
      m.counted = true;
      m.record = score > st[key];
      BL.store.set('quizStats', Object.assign(st, { [key]: Math.max(st[key], score) }, ml ? { mlStreak: Math.max(st.mlStreak, p.best) } : {}));
    }
    const best = stats()[key];
    return {
      win: m.record ? true : null, title: ml ? `${score} right` : `${score} points`,
      text: `${m.record ? 'That’s your best yet.' : `Your best is ${best}.`}${ml && p.best > 1 ? ` You got ${p.best} in a row at one point.` : ''}`,
      buttons: [{ label: 'Go again', cls: 'primary', run: () => window.BLMatch.again(m) }, { label: 'Done', run: window.BLMatch.leave }],
    };
  }
  const alone = (type, title, sub) => (el, api) => {
    const best = stats()[type === 'moreless' ? 'mlBest' : 'muBest'];
    el.innerHTML = UI.goCard('data-a="alone"', title, `On your own. ${best ? `Your best: ${best} ${type === 'moreless' ? 'right' : 'points'}` : sub()}`);
    el.querySelector('[data-a=alone]').onclick = () => { UI.sfx('go'); api.startPractice(type, R.settingsFor(type)); };
  };

  const data = window.MORELESS_DATA || { items: [] };
  const month = ym => { const [y, mo] = String(ym || '').split('-'); return y ? new Date(+y, +mo - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : ''; };
  window.BLMenus.moreless = {
    title: 'More or Less',
    line: 'Which one do more people look up? Get it wrong and lose a life.',
    how: `<p>You see how many people look something up on Wikipedia each month. Did the next one get more, or less? Everyone answers at once.</p>
      <p>A wrong answer, or no answer, costs a life. Whoever lasts longest wins. If the last players go out together, most right answers wins.</p>
      <p class="small muted">Numbers are the average monthly views of each topic’s English Wikipedia page by people, not bots, from ${month(data.from)} to ${month(data.to)}. There are ${data.items.length} topics.</p>`,
    result, solo: alone('moreless', 'How far can you get?', () => { const n = R.settingsFor('moreless').lives; return n === 1 ? 'One wrong answer ends it' : `You get ${n} lives`; }),
  };
  window.BLMenus.measure = {
    title: 'Measure Up',
    line: 'How big is it next to the other thing? Trust your eyes. No numbers.',
    how: `<p>Two things stand side by side, and both start out the same size. Drag the one on the right up or down until it looks right next to the one on the left, then lock it in.</p>
      <p>Then you see how big it really is, next to everyone’s guesses. The closer you are, the more points you get, up to 100, and the closest guess gets 20 more. Most points at the end wins.</p>
      <p class="small muted">It’s about how tall things are. Buildings count to the very top, and animals to the top of the picture.</p>`,
    result, solo: alone('measure', 'Test your eye', () => 'Get as many points as you can'),
  };
})();
