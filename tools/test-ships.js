// Broadside: placing, firing, sinking, and hundreds of whole games. Run: node tools/test-ships.js
const G = require('../js/games/ships.js'), AUTO = require('../js/auto.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  FAIL', m); } };
let a = 11; const rand = () => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return a / 0x7fffffff; };
const row = () => [5, 4, 3, 3, 2].map((len, i) => ({ at: i * 10, len, v: false }));

ok(G.cells({ at: 7, len: 3, v: false }, 10).join() === '7,8,9' && G.cells({ at: 8, len: 3, v: false }, 10) === null, 'ships don’t wrap round the edge');
ok(G.cells({ at: 75, len: 3, v: true }, 10).join() === '75,85,95' && G.cells({ at: 85, len: 3, v: true }, 10) === null, 'or hang off the bottom');
ok(G.fair(row()) && !G.fair(row().slice(1)) && !G.fair(row().map((x, i) => (i === 1 ? Object.assign({}, x, { at: 1 }) : x))), 'the whole fleet, and no overlaps');
{
  let s = G.create({ first: 1, again: true });
  ok(G.canAct(s, 0) && G.canAct(s, 1) && !G.legal(s, { fire: 3 }, 0), 'both hide ships first');
  s = G.apply(s, { place: row() }, 1);
  ok(!G.canAct(s, 1) && G.canAct(s, 0) && s.turn === 0, 'waits for the other one');
  s = G.apply(s, { place: row() }, 0);
  ok(s.turn === 1 && !G.canAct(s, 0), 'then the first player fires');
  s = G.apply(s, { fire: 40 }, 1);
  ok(s.last.hit && s.last.ship === -1 && s.turn === 1 && !G.legal(s, { fire: 40 }, 1) && !G.legal(s, { fire: 100 }, 1), 'a hit goes again, and never the same square twice');
  s = G.apply(s, { fire: 41 }, 1);
  ok(s.last.ship === 4 && G.sunk(s, 0).join() === 'false,false,false,false,true', 'the patrol boat sinks');
  s = G.apply(s, { fire: 99 }, 1);
  ok(!s.last.hit && s.turn === 0, 'a miss passes the turn');
  let t = G.create({ again: false });
  t = G.apply(G.apply(t, { place: row() }, 0), { place: row() }, 1);
  ok(G.apply(t, { fire: 0 }, 0).turn === 1, 'one shot each when that is switched off');
}
const shots = [];
for (let k = 0; k < 400; k++) {
  let s = G.create({ size: k % 2 ? 'quick' : 'classic', again: k % 3 > 0, first: k % 2 }), i = 0;
  while (!G.over(s) && i++ < 500) {
    const p = G.canAct(s, 0) && (!G.canAct(s, 1) || rand() < 0.5) ? 0 : 1, m = AUTO.pick('ships', s, p, rand);
    if (!m || !G.legal(s, m, p)) { ok(false, 'no legal move'); break; }
    s = G.apply(s, m, p);
  }
  ok(G.over(s) && G.sunk(s, 1 - s.winner).every(Boolean) && !G.sunk(s, s.winner).every(Boolean), `game ${k} has one winner`);
  if (!(k % 2)) shots.push(s.shots[s.winner].length);
}
const mean = shots.reduce((x, y) => x + y, 0) / shots.length;
ok(mean < 62, `stand-in shots are sensible (${mean.toFixed(0)})`);
console.log(fails ? `${fails} failure(s)` : `All Broadside checks passed (about ${mean.toFixed(0)} shots to win)`);
process.exit(fails ? 1 : 0);
