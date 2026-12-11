// Last Drop rules and bot checks: node tools/test-drop.js
const D = require('../js/games/drop.js');
const AI = require('../js/games/drop-ai.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  FAIL', m); } };
const play = (s, pairs) => { for (const [a, b] of pairs) { s = D.apply(s, { pour: a }, 0); s = D.apply(s, { pour: b }, 1); } return s; };

// Pouring at the same time
{
  let s = D.create({ seed: 'a' });
  ok(D.canAct(s, 0) && D.canAct(s, 1), 'both can pour at the start');
  s = D.apply(s, { pour: 60 }, 1);
  ok(D.canAct(s, 0) && !D.canAct(s, 1) && D.turn(s) === 0 && D.round(s) === 0, 'either player can lock in first');
  ok(!D.legal(s, { pour: 60 }, 1), 'one pour a round');
  s = D.apply(s, { pour: 61, round: 0 }, 0);
  ok(D.round(s) === 1 && D.tally(s, 1).points.join() === '1,0', 'the bigger pour gets the point');
  ok(!D.legal(s, { pour: 60, round: 0 }, 0) && D.legal(s, { pour: 60, round: 1 }, 0), 'a late pour for an old round is refused');
  s = play(s, [[50, 50]]);
  ok(D.tally(s, 2).points.join() === '1,0', 'an exact tie gets nothing');
  ok(D.leftOf(s, 0) === 500 - 111 && D.leftOf(s, 1) === 500 - 110, 'bottles go down by what was poured');
  ok(JSON.stringify(JSON.parse(JSON.stringify(s))) === JSON.stringify(s), 'the game saves as plain JSON');
}
// Limits
{
  const s = D.create();
  ok(!D.legal(s, { pour: 24 }, 0) && D.legal(s, { pour: 25 }, 0), 'at least 25 ml');
  ok(D.legal(s, { pour: 200 }, 0) && !D.legal(s, { pour: 201 }, 0), 'at most a full glass');
  ok(!D.legal(s, { pour: 30.5 }, 0) && !D.legal(s, { pour: '30' }, 0) && !D.legal(s, {}, 0) && !D.legal(s, { pour: 30 }, -1), 'only whole ml, only players');
  ok(D.amount(100, 98) === 100 && D.amount(202, 200) === 202 && D.amount(100, 97) === 97, 'a last dribble goes in too');
  const low = play(D.create(), [[200, 100], [200, 100], [90, 100]]);      // 10 left against 200
  ok(D.leftOf(low, 0) === 10 && D.legal(low, { pour: 10 }, 0) && !D.legal(low, { pour: 5 }, 0), 'with under 25 ml left you pour it all');
}
// Endings
{
  const bonus = play(D.create(), [[200, 100], [200, 100], [100, 101]]);   // 2-1, seat 1 has water: 2-2
  ok(bonus.winner === 'draw' && D.score(bonus).join() === '2,2', 'having water left earns the last point');
  const both = play(D.create(), [[200, 199], [200, 199], [100, 102]]);
  ok(both.winner === 0 && D.tally(both, 3).bonus === -1 && /both bottles/i.test(D.summary(both, ['A', 'B'])), 'no last point when both run dry');
  const swap = play(D.create(), [[25, 200], [25, 200], [101, 100]]);      // 1-2, seat 0 has water: 2-2
  ok(D.score(swap).join() === '2,2' && D.tally(swap, 3).bonus === 0, 'the last point works for either seat');
  ok(!D.legal(both, { pour: 25 }, 0) && !D.legalMoves(both).length && !D.canAct(both, 1), 'nothing after the end');
  const dry = D.apply(play(D.create(), [[200, 25], [200, 25]]), { pour: 100 }, 0);
  ok(dry.winner == null && D.canAct(dry, 1), 'the game waits for both pours before it ends');
}
// Bots
function match(a, b, games) {
  let wa = 0, wb = 0;
  for (let g = 0; g < games; g++) {
    let s = D.create(), n = 0;
    while (!D.over(s)) {
      const p = D.turn(s), mv = AI.think(s, p ? b : a);
      if (!D.legal(s, mv, p)) { ok(false, `illegal bot move ${JSON.stringify(mv)} with ${D.leftOf(s, p)} left`); return [0, 0]; }
      s = D.apply(s, mv, p);
      if (++n > 60) { ok(false, 'game did not finish'); return [0, 0]; }
    }
    if (s.winner === 0) wa++; else if (s.winner === 1) wb++;
  }
  return [wa, wb];
}
{
  const t0 = Date.now();
  AI.think(D.create(), 3);
  const ms = Date.now() - t0;
  ok(ms < 4000, `Hard's first pour is worked out in time (${ms} ms)`);
  // A locked-in pour must not change what the bot does.
  const seq = () => { let x = 7; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };
  const base = play(D.create(), [[60, 40]]);
  for (const l of AI.LEVELS) {
    const picks = [25, 100, 200].map(v => AI.think(D.apply(base, { pour: v }, 0), l.id, { rand: seq() }).pour);
    ok(new Set(picks).size === 1, `${l.name} never peeks at your pour (${picks})`);
  }
  ok(D.legalMoves(base).every(m => D.legal(base, m, 0)), 'every listed move is allowed');
  for (const [a, b] of [[3, 1], [2, 1], [3, 2]]) {
    const r1 = match(a, b, 1000), r2 = match(b, a, 1000), w = r1[0] + r2[1], l = r1[1] + r2[0];
    console.log(`  ${AI.LEVELS[a - 1].name} vs ${AI.LEVELS[b - 1].name}: ${w} won, ${l} lost, ${2000 - w - l} drawn`);
    ok(w > l * 1.1, `${AI.LEVELS[a - 1].name} beats ${AI.LEVELS[b - 1].name}`);
  }
}
console.log(fails ? `${fails} failure(s)` : 'All Last Drop checks passed');
process.exit(fails ? 1 : 0);
