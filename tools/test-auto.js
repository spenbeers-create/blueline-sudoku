// The moves the game makes for someone who ran out of time or left. Every one has to be
// legal, and games played by nothing else have to finish: node tools/test-auto.js
const G = globalThis.BLGames = {};
for (const id of ['four', 'chess', 'checkers', 'drop', 'eights', 'lucky']) G[id] = Object.assign({}, require(`../js/games/${id}.js`));
globalThis.BLGames = G;
const AUTO = require('../js/auto.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; if (fails < 20) console.log('  FAIL', m); } };
let r = 7;
const rand = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
const names = n => Array.from({ length: n }, (_, i) => ({ name: 'P' + i }));

function play(type, s, max, seat) {
  const g = G[type];
  let n = 0;
  while (!g.over(s) && n++ < max) {
    const p = seat ? seat(s) : g.turn(s), m = AUTO.pick(type, s, p, rand);
    if (!m) { ok(false, `${type}: no move for seat ${p} after ${n} moves`); return s; }
    if (type === 'chess') m.at = n * 1000;
    if (!g.legal(s, m, p)) { ok(false, `${type}: illegal ${JSON.stringify(m)} for seat ${p}`); return s; }
    s = g.apply(s, m, p);
  }
  return s;
}

for (let k = 0; k < 40; k++) {
  ok(G.four.over(play('four', G.four.create({ size: ['quick', 'classic', 'big'][k % 3], first: k % 2 }), 200)), 'four: ends');
  play('checkers', G.checkers.create({ rules: { flying: k % 3 === 0, forced: k % 5 !== 0 } }), 120);
  ok(G.eights.over(play('eights', G.eights.create({ seed: 'e' + k, players: names(2 + (k % 5)), rules: { twos: k % 2 === 0, skip: k % 3 !== 0, reverse: k % 4 !== 0, drawOne: k % 5 === 0 } }), 6000)), 'eights: ends');
  ok(G.lucky.over(play('lucky', G.lucky.create({ seed: 'l' + k, players: names(2 + (k % 7)), goal: 100 }), 6000)), 'lucky: ends');
}
for (let k = 0; k < 3; k++) play('chess', G.chess.create({}), 60);
// Last Drop: both pour at once, so either one can be the slow one, right down to the last few ml.
for (let k = 0; k < 400; k++) {
  const s = play('drop', G.drop.create({ seed: 'd' + k }), 80, s => (G.drop.canAct(s, 0) && (!G.drop.canAct(s, 1) || rand() < 0.5) ? 0 : 1));
  ok(G.drop.over(s), 'drop: ends');
}
{
  // Seat 1 is nearly empty and hasn't poured; seat 0 hasn't either.
  let s = G.drop.create({ seed: 'low' });
  for (const [a, b] of [[25, 200], [25, 200], [25, 90]]) { s = G.drop.apply(s, { pour: a }, 0); s = G.drop.apply(s, { pour: b }, 1); }
  const m = AUTO.pick('drop', s, 1, rand);
  ok(m && m.pour === 10 && G.drop.legal(s, m, 1), 'drop: pours the last bit when that is all there is');
}
// A sensible move, not just a legal one
{
  let s = G.four.create();
  for (const col of [0, 6, 1, 6, 2, 5]) s = G.four.apply(s, { col }, s.turn);
  ok(AUTO.pick('four', s, 0, rand).col === 3, 'four: takes the win');
  s = G.four.create();
  for (const col of [6, 0, 6, 1, 5, 2]) s = G.four.apply(s, { col }, s.turn);
  ok(AUTO.pick('four', s, 0, rand).col === 3, 'four: blocks');
}
ok(AUTO.pick('four', Object.assign(G.four.create(), { winner: 0 }), 0, rand) === null, 'nothing to do once a game is over');
ok(AUTO.pick('nope', {}, 0, rand) === null, 'an unknown game is left alone');
console.log(fails ? `${fails} failure(s)` : 'All automatic move checks passed');
process.exit(fails ? 1 : 0);
