// Hands Off: pairs, steals, counting up, and hundreds of whole games. Run: node tools/test-loot.js
const G = require('../js/games/loot.js'), AUTO = require('../js/auto.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  FAIL', m); } };
let a = 7; const rand = () => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return a / 0x7fffffff; };
const set = (over = {}) => Object.assign(G.create({ seed: 'x', players: 3 }), over);
const all = s => s.stock.length + s.discard.length + s.hands.flat().length + s.piles.flat().reduce((t, x) => t + x.c.length, 0) + (s.duel ? s.duel.c.length : 0);

ok(all(G.create({ players: 4 })) === 110 && all(G.create({ players: 4, deck: 'short' })) === 55, 'deck sizes');
ok(G.kindOf('G', 'S') === '' && G.kindOf('G', 'H') === 'H' && G.kindOf('C', 'S') === 'C' && G.kindOf('C', 'C') === 'C' && G.kindOf('C', 'R') === '', 'what goes together');
ok(G.money(1360) === '$1.36M' && G.money(1000) === '$1M' && G.money(1200) === '$1.2M' && G.money(45) === '$45K' && G.money(0) === '$0', 'money reads right');

{ // pairs, the discards, and throwing away
  let s = set({ hands: [['H', 'H', 'C', 'G'], ['C', 'B', 'B', 'S'], ['P', 'P', 'V', 'V']], turn: 0, lead: 0 });
  ok(!G.legal(s, { pair: ['C', 'C'] }, 0), 'one car is not two');
  ok(!G.legal(s, { pair: ['H', 'C'] }, 0) && G.legal(s, { pair: ['H', 'G'] }, 0) && !G.legal(s, { pair: ['H', 'H'] }, 1), 'pairs match, and only on your turn');
  ok(!G.legal(s, { pick: 'H' }, 0), 'nothing to pick up yet');
  s = G.apply(s, { toss: 'C' }, 0);
  ok(s.turn === 1 && s.hands[0].length === 4 && s.discard.join() === 'C', 'throwing away draws one and passes the turn');
  ok(G.legal(s, { pick: 'C' }, 1) && G.legal(s, { pick: 'S' }, 1) && !G.legal(s, { pick: 'B' }, 1), 'pick up a match, wild or not');
  s = G.apply(s, { pick: 'C' }, 1);
  ok(s.piles[1].length === 1 && !s.discard.length && G.setWorth(s.piles[1][0]) === 30, 'the pair goes on the stack');
}
{ // stealing back and forth
  const base = () => set({ hands: [['C', 'G', 'B', 'B'], ['C', 'S', 'M', 'M'], ['P', 'P', 'V', 'V']], turn: 0, lead: 0, piles: [[], [{ k: 'H', c: ['H', 'H'] }, { k: 'C', c: ['C', 'C'] }], [{ k: 'C', c: ['C', 'G'] }]] });
  let s = base();
  ok(!G.legal(s, { steal: 2, card: 'C' }, 0), 'the last set is safe');
  ok(!G.legal(s, { steal: 1, card: 'B' }, 0) && !G.legal(s, { steal: 0, card: 'C' }, 0), 'steals have to match, and not from yourself');
  s = G.apply(s, { steal: 1, card: 'C' }, 0);
  ok(s.phase === 'steal' && s.turn === 1 && s.lead === 0 && G.legal(s, { card: 'S' }, 1) && !G.legal(s, { card: 'M' }, 1) && !G.legal(s, { toss: 'M' }, 1), 'the owner answers');
  s = G.apply(s, { card: 'S' }, 1);
  ok(s.turn === 0, 'then the thief');
  s = G.apply(s, { card: 'G' }, 0);
  const won = G.apply(s, { give: true }, 1);
  ok(won.piles[0].length === 1 && won.piles[0][0].c.length === 5 && G.setWorth(won.piles[0][0]) === 120 && won.piles[1].length === 1, 'the winner takes the set and all the cards');
  ok(won.turn === 1 && won.hands[0].length === 4 && won.hands[1].length === 4, 'both draw back up and play moves on');
  const kept = G.apply(G.apply(s, { card: 'C' }, 1), { give: true }, 0);
  ok(kept.piles[1].length === 2 && kept.piles[1][1].c.length === 6 && !kept.piles[0].length, 'a blocked steal leaves it with the owner, only bigger');
  let e = base(); e.hands[1] = []; e.stock = [];
  e = G.apply(e, { steal: 1, card: 'C' }, 0);
  ok(e.phase === 'play' && e.piles[0].length === 1 && e.turn === 2, 'no cards left means no defense, and empty hands are skipped');
}
{ // counting up
  const end = (goal, piles) => G.apply(set({ goal, stock: [], hands: [['B'], [], []], turn: 0, lead: 0, piles, total: [0, 0, 0] }), { toss: 'B' }, 0);
  const x = [{ k: 'H', c: ['H', 'H'] }], y = [{ k: 'C', c: ['C', 'C'] }];
  let s = end(1000, [x, y, []]);
  ok(s.phase === 'tally' && s.winner == null && s.total.join() === '40,30,0' && G.note(s) === 'Round 1 over' && G.legal(s, { deal: true }, 2), 'below the goal: anyone can deal again');
  s = G.apply(s, { deal: true }, 2);
  ok(s.round === 2 && s.phase === 'play' && all(s) === 110 && s.total[0] === 40 && s.lead === 1, 'a fresh deck, the totals stay, someone else starts');
  ok(end(40, [x, y, []]).winner === 0 && end(1, [y, y, []]).winner == null, 'past the goal wins, but not in a tie');
}
let steals = 0, rounds = 0, turns = 0;
for (let k = 0; k < 400; k++) {
  const n = 2 + (k % 5), silly = k % 2;
  let s = G.create({ seed: 'g' + k, players: n, goal: [1, 500, 1000][k % 3], deck: k % 4 ? 'short' : 'full', first: k % n });
  const size = all(s); let i = 0;
  while (!G.over(s) && i++ < 6000) {
    const p = s.turn, m = silly ? (l => l[Math.floor(rand() * l.length)])(G.legalMoves(s)) : AUTO.pick('loot', s, p, rand) || null;
    if (!m || !G.legal(s, m, p)) { ok(false, 'no legal move in game ' + k); break; }
    if (m.steal != null) steals++;
    s = G.apply(s, m, p);
    if (all(s) !== size) { ok(false, `cards went missing in game ${k}`); break; }
    if (s.phase === 'play' && !s.hands[s.turn].length) { ok(false, 'a player with no cards got a turn'); break; }
  }
  ok(G.over(s), `game ${k} ends`); rounds += s.round; turns += i;
}
ok(steals > 200, 'steals happen');
console.log(fails ? `${fails} failure(s)` : `All Hands Off checks passed (${(turns / rounds).toFixed(0)} moves a round)`);
process.exit(fails ? 1 : 0);
