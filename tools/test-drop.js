// Last Drop rules: node tools/test-drop.js
const D = require('../js/games/drop.js');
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
// Random games always end, and never pour more than there is
for (let g = 0; g < 500; g++) {
  let s = D.create({ seed: 'r' + g }), n = 0;
  while (!D.over(s) && n++ < 80) {
    const p = D.canAct(s, 0) && (!D.canAct(s, 1) || Math.random() < 0.5) ? 0 : 1, all = D.legalMoves(s, p);
    ok(all.every(m => D.legal(s, m, p)), 'every listed move is allowed');
    if (!all.length) { ok(false, 'nobody can pour'); break; }
    s = D.apply(s, all[Math.floor(Math.random() * all.length)], p);
    ok(D.leftOf(s, 0) >= 0 && D.leftOf(s, 1) >= 0, 'bottles never go below empty');
  }
  if (!D.over(s)) { ok(false, 'game did not end'); break; }
  const [a, b] = D.score(s);
  ok(s.winner === (a === b ? 'draw' : a > b ? 0 : 1), 'the higher score wins');
}
console.log(fails ? `${fails} failure(s)` : 'All Last Drop checks passed');
process.exit(fails ? 1 : 0);
