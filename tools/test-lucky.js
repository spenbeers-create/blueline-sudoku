// Lucky Seven rules, 2 to 8 players, and bots: node tools/test-lucky.js
const L = require('../js/games/lucky.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  FAIL', m); } };
const players = (n, bot) => Array.from({ length: n }, (_, i) => ({ name: 'P' + i, bot: bot || 0 }));
const cardsIn = s => s.deck.length + s.out.length + s.hands.reduce((a, h) => a + h.n.length + h.m.length + (h.life ? 1 : 0), 0)
  + s.todo.reduce((a, t) => a + (t.k === 'ask' ? 1 : t.held.length), 0);
// A fixed position: hands given directly, and `next` is the order cards will come.
function setup(hands, next, extra = {}) {
  const s = L.create({ seed: 'fix', players: players(hands.length) });
  const full = hands.map(h => Object.assign({ n: [], m: [], life: false, st: 'in', dup: null }, h));
  const rest = L.fullDeck();
  const take = c => { const i = rest.indexOf(c); if (i < 0) throw new Error('no card ' + c); rest.splice(i, 1); };
  for (const h of full) { h.n.forEach(n => take(String(n))); h.m.forEach(take); if (h.life) take('L'); }
  next.forEach(take);
  return Object.assign(s, { hands: full, deck: rest.concat(next.slice().reverse()), out: [], todo: [], phase: 'play', dealt: hands.length, at: hands.length - 1, turn: 0, first: 0, round: 1, total: hands.map(() => 0), hist: [], winner: null, goal: 200 }, extra);
}
const hit = (s, p) => { ok(L.legal(s, { hit: true }, p), `player ${p} may flip`); return L.apply(s, { hit: true }, p); };

// The deck
{
  const d = L.fullDeck(), count = c => d.filter(x => x === c).length;
  ok(d.length === 94, '94 cards');
  ok(count('0') === 1 && count('1') === 1 && count('7') === 7 && count('12') === 12, 'number cards: as many as their value');
  ok(count('F') === 3 && count('T') === 3 && count('L') === 3 && count('x2') === 1, 'action and bonus cards');
}
// Scoring
ok(L.points({ n: [12, 5], m: ['x2', '+4'], st: 'in' }) === 38, 'double counts numbers only, then bonuses are added');
ok(L.points({ n: [0, 1, 2, 3, 4, 5, 6], m: ['x2'], st: 'in' }) === 57, 'the 15 for seven cards is not doubled');
ok(L.points({ n: [12], m: ['+10'], st: 'bust' }) === 0, 'a bust scores nothing');

// Flip, stay, bust
{
  let s = setup([{ n: [5] }, { n: [9] }], ['8', '9']);
  s = hit(s, 0);
  ok(s.hands[0].n.join() === '5,8' && s.turn === 1, 'a new number joins your hand, and the turn moves on');
  ok(!L.legal(s, { hit: true }, 0), 'not out of turn');
  s = hit(s, 1);
  ok(s.hands[1].st === 'bust' && s.hands[1].dup === 9 && s.turn === 0, 'a double busts');
  s = L.apply(s, { stay: true }, 0);
  ok(s.phase === 'tally' && s.total.join() === '13,0', 'round ends when nobody is left, and points are banked');
  ok(L.canAct(s, 0) && L.canAct(s, 1) && L.legal(s, { next: true, round: 1 }, 1) && !L.legal(s, { next: true, round: 9 }, 1), 'anyone can deal the next round, once');
  const n = L.apply(s, { next: true, round: 1 }, 1);
  ok(n.round === 2 && n.first === 1 && cardsIn(n) === 94, 'next round starts with the next player and keeps all 94 cards');
}
ok(!L.legal(setup([{}, { n: [9] }], ['8']), { stay: true }, 0), 'no staying with an empty hand');

// Lucky Seven ends the round for everyone, and the others keep their points
{
  const s = hit(setup([{ n: [1, 2, 3, 4, 5, 6] }, { n: [12] }], ['7']), 0);
  ok(s.phase === 'tally' && s.total.join() === '43,12', 'seven different numbers: 28 + 15, and the round stops');
}
// Lifeline
{
  let s = hit(setup([{ n: [5], life: true }, { n: [9] }], ['5']), 0);
  ok(s.hands[0].st === 'in' && !s.hands[0].life && s.hands[0].n.length === 1 && s.out.length === 2, 'a lifeline cancels one double');
  s = hit(setup([{ n: [5], life: true }, { n: [9] }, { n: [8] }], ['L']), 0);
  ok(L.asking(s) && L.targets(s).join() === '1,2', 'a second lifeline goes to someone else');
  s = L.apply(s, { to: 2 }, 0);
  ok(s.hands[2].life && s.turn === 1, 'and they keep it');
  s = hit(setup([{ n: [5], life: true }, { n: [9], life: true }], ['L']), 0);
  ok(!L.asking(s) && s.out.includes('L') && s.turn === 1, 'nobody can take it: thrown away');
}
// Freeze
{
  let s = hit(setup([{ n: [5] }, { n: [9] }, { n: [8] }], ['F']), 0);
  ok(s.turn === 0 && L.targets(s).join() === '0,1,2' && !L.legal(s, { hit: true }, 0), 'freeze: pick anyone still in, yourself included');
  s = L.apply(s, { to: 1 }, 0);
  ok(s.hands[1].st === 'frozen' && s.turn === 2, 'the frozen player is skipped');
  s = L.apply(s, { stay: true }, 2); s = L.apply(s, { stay: true }, 0);
  ok(s.total.join() === '5,9,8', 'and keeps their points');
  s = hit(setup([{ n: [5] }, { n: [9], st: 'stay' }], ['F']), 0);
  ok(s.phase === 'tally' && s.total.join() === '5,9', 'last one in has to freeze themselves');
}
// Take Three
{
  let s = hit(setup([{ n: [5] }, { n: [9] }, { n: [8] }], ['T', '1', '2', '3', '4']), 0);
  s = L.apply(s, { to: 1 }, 0);
  ok(L.forced(s) && s.turn === 1 && !L.legal(s, { stay: true }, 1), 'take three: they must flip');
  s = hit(hit(hit(s, 1), 1), 1);
  ok(s.hands[1].n.join() === '9,1,2,3' && s.turn === 1 && !L.forced(s), 'three cards, then normal turns carry on after whoever played it');
  s = hit(setup([{ n: [5] }, { n: [9] }, { n: [8] }], ['T', '9', '2']), 0);
  s = hit(L.apply(s, { to: 1 }, 0), 1);
  ok(s.hands[1].st === 'bust' && s.turn === 2 && !s.todo.length, 'a bust stops it early');
  // Actions turned up along the way wait until all three are out, the last card included.
  s = hit(setup([{ n: [5] }, { n: [9] }, { n: [8] }], ['T', 'F', '2', 'T']), 0);
  s = hit(L.apply(s, { to: 1 }, 0), 1);
  ok(!L.asking(s) && L.forced(s).held.join() === 'F', 'freeze is set aside');
  s = hit(hit(s, 1), 1);
  ok(L.asking(s) && L.asking(s).c === 'F' && s.turn === 1, 'then played, first one first');
  s = L.apply(s, { to: 2 }, 1);
  ok(L.asking(s) && L.asking(s).c === 'T' && cardsIn(s) === 94, 'then the next one');
  s = L.apply(s, { to: 0 }, 1);
  ok(s.turn === 0 && L.forced(s).left === 3, 'and it works as usual');
  s = hit(setup([{ n: [5] }, { n: [9] }, { n: [8] }], ['T', 'F', '9']), 0);
  s = hit(hit(L.apply(s, { to: 1 }, 0), 1), 1);
  ok(s.hands[1].st === 'bust' && !s.todo.length && cardsIn(s) + 0 === 94 - 0, 'set-aside cards are lost on a bust');
}
// Winning
{
  let s = L.apply(setup([{ n: [12] }, { n: [9], st: 'stay' }], [], { total: [190, 195] }), { stay: true }, 0);
  ok(s.winner === 1 && s.total.join() === '202,204' && !L.canAct(s, 0), 'past 200 the highest total wins, not the first there');
  s = L.apply(setup([{ n: [12] }, { n: [9], st: 'stay' }], [], { total: [190, 193] }), { stay: true }, 0);
  ok(s.winner == null && s.phase === 'tally', 'a tie at the top plays another round');
}

// Whole games: nothing illegal, no cards lost, always an end
let rounds = 0, games = 0;
for (let g = 0; g < 600; g++) {
  const n = 2 + (g % 7);
  let s = L.create({ seed: 'g' + g, players: players(n, 1), goal: [100, 200, 300][g % 3], first: g });
  let steps = 0;
  while (!L.over(s) && steps++ < 6000) {
    const all = L.legalMoves(s), m = g % 2 ? all[Math.floor(Math.random() * all.length)] : L.botMove(s, s.turn, 1 + (steps % 3));
    if (!all.length || !L.legal(s, m, s.turn)) { ok(false, `illegal move ${JSON.stringify(m)}`); break; }
    const before = JSON.stringify(s), nx = L.apply(s, m, s.turn);
    if (JSON.stringify(s) !== before) { ok(false, 'apply changed the old state'); break; }
    s = nx;
    if (cardsIn(s) !== 94) { ok(false, `cards: ${cardsIn(s)}`); break; }
    if (s.hands.some(h => new Set(h.n).size !== h.n.length)) { ok(false, 'a hand holds a double'); break; }
  }
  if (!L.over(s)) ok(false, `game ${g} did not end`);
  ok(s.total[s.winner] >= s.goal && s.total.every((t, i) => i === s.winner || t < s.total[s.winner]), 'winner is past the goal and clear of the rest');
  rounds += s.round; games++;
}
console.log(`${games} games, ${(rounds / games).toFixed(1)} rounds each on average`);

// Bots: each level should beat the one below it, one against one
for (const [a, b] of [[2, 1], [3, 1], [3, 2]]) {
  let w = 0; const N = 2000;
  for (let g = 0; g < N; g++) {
    const seat = g % 2;
    let s = L.create({ seed: `b${a}${b}${g}`, players: players(2), first: (g >> 1) % 2 });
    while (!L.over(s)) s = L.apply(s, L.botMove(s, s.turn, s.turn === seat ? a : b), s.turn);
    if (s.winner === seat) w++;
  }
  console.log(`level ${a} beat level ${b} in ${((100 * w) / N).toFixed(1)}% of ${N}`);
  ok(w / N > 0.52, `level ${a} should beat level ${b}`);
}
// Bots may count cards but never see the order
{
  let same = true;
  for (let g = 0; g < 300; g++) {
    let s = L.create({ seed: 'peek' + g, players: players(3) });
    for (let k = 0; k < g % 12 && !L.over(s); k++) s = L.apply(s, L.botMove(s, s.turn, 2, () => 0.5), s.turn);
    const t = JSON.parse(JSON.stringify(s)); t.deck.reverse();
    for (const lv of [1, 2, 3]) if (JSON.stringify(L.botMove(s, s.turn, lv, () => 0.5)) !== JSON.stringify(L.botMove(t, t.turn, lv, () => 0.5))) same = false;
  }
  ok(same, 'bots do not peek at the deck order');
}
console.log(fails ? `${fails} failure(s)` : 'All Lucky Seven checks passed');
process.exit(fails ? 1 : 0);
