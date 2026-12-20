// Checks the room line for two-player games: who plays next in winner-stays-on rooms,
// and which rooms go on the Open rooms list. Run: node tools/test-rooms.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) passes++; else { fails++; console.log('FAIL', msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

// Load rooms.js with just enough of the page around it.
const listed = [];
const sandbox = {
  console, setInterval: () => 0, location: { origin: '', pathname: '/' }, document: {},
  window: {},
};
sandbox.window.BL = { esc: s => String(s), settings: { name: 'Ann' } };
sandbox.window.Online = { listRoom: (c, info) => { listed.push([c, info]); return Promise.resolve(); } };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/rooms.js'), 'utf8'), sandbox);
const R = sandbox.window.BLRooms;
R.register('four', { title: 'Four in a Row', maxPlayers: 8, queue: true, describe: () => '' });
R.register('lucky', { title: 'Lucky Seven', maxPlayers: 8, describe: () => '' });

const entriesOf = ids => ids.map((u, i) => [u, { name: u, at: i }]);
// Play a game: d.start picks the seats, then the result is filed the way finish() does.
function deal(r, ids, swap) {
  r.lastWinner = r.winner == null ? null : r.winner;
  r.winner = null;
  r.seats = R.pair(r, entriesOf(ids), swap);
  delete r.lastWinner;
  r.played = (r.played || 0) + 1;
  return r.seats.slice();
}

// Two players: the same two every game, and first move swaps when asked.
{
  const r = {};
  eq(deal(r, ['A', 'B'], true), ['A', 'B'], 'first game, two players');
  r.winner = 0;
  eq(deal(r, ['A', 'B'], true), ['B', 'A'], 'second game swaps who goes first');
  r.winner = 'draw';
  eq(deal(r, ['A', 'B'], true).slice().sort(), ['A', 'B'], 'still the same two after a draw');
  const d = {};
  deal(d, ['A', 'B'], false); d.winner = 1;
  eq(deal(d, ['A', 'B'], false), ['B', 'A'], 'without swapping, the winner keeps the first spot');
}

// Four players: the winner stays on and the loser goes to the back.
{
  const r = {}, ids = ['A', 'B', 'C', 'D'];
  eq(deal(r, ids, false), ['A', 'B'], 'first two in the room play first');
  r.winner = 1;                         // B beats A
  eq(deal(r, ids, false), ['B', 'C'], 'winner B stays, C comes in');
  eq(R.line(Object.assign({ players: Object.fromEntries(entriesOf(ids)) }, r)), ['D', 'A'], 'line after B beat A');
  r.winner = 0;                         // B beats C
  eq(deal(r, ids, false), ['B', 'D'], 'B stays again, D comes in');
  r.winner = 'draw';                    // B and D draw: the challenger goes to the back
  eq(deal(r, ids, false), ['B', 'A'], 'after a draw the champion stays');
  r.winner = 1;                         // A beats B
  eq(deal(r, ids, false), ['A', 'C'], 'new champion A');
  eq(r.champ, 'A', 'champion is recorded');
}

// With swapping on, the right two still play; only the order changes.
{
  const r = {}, ids = ['A', 'B', 'C'];
  deal(r, ids, true); r.winner = 0;     // A beats B
  eq(deal(r, ids, true).slice().sort(), ['A', 'C'], 'swap keeps the right pair');
}

// Someone joins mid-game: they go to the back of the line.
{
  const r = {};
  deal(r, ['A', 'B'], false); r.winner = 0;
  eq(deal(r, ['A', 'B', 'C'], false), ['A', 'C'], 'late joiner plays the winner next');
}

// Someone leaves: they drop out of the line, and a missing champion is cleared.
{
  const r = {};
  deal(r, ['A', 'B', 'C'], false); r.winner = 0;   // A beats B
  eq(deal(r, ['B', 'C'], false).slice().sort(), ['B', 'C'], 'the two left play when A leaves');
  ok(r.champ == null, 'champion who left is cleared');
}

// Open rooms list: which rooms are listed.
{
  const base = { game: 'four', host: 'u1', max: 8, players: { u1: { name: 'Ann', at: 1 } } };
  const info = r => { listed.length = 0; R.advertise('K' + Math.random(), r, true); return listed[0][1]; };
  const lobby = info(Object.assign({ status: 'lobby' }, base));
  ok(lobby && lobby.game === 'four' && lobby.name === 'Ann' && lobby.n === 1 && !lobby.live, 'a lobby is listed with its host');
  ok(info(Object.assign({ status: 'lobby', private: true }, base)) === null, 'a private room is not listed');
  ok(info(Object.assign({ status: 'playing', late: true }, base)).live === true, 'a winner-stays-on room is listed while playing');
  ok(info(Object.assign({ status: 'playing' }, base, { game: 'lucky' })) === null, 'a started group game is not listed');
  const full = Object.assign({ status: 'lobby' }, base, { max: 2, players: { u1: { name: 'Ann' }, u2: { name: 'Ben' } } });
  ok(info(full) === null, 'a full room is not listed');
  ok(info(null) === null, 'a closed room is taken off the list');
  ok(info(Object.assign({ status: 'lobby' }, base, { game: 'nope' })) === null, 'an unknown game is not listed');
  // The same entry isn't written again on every change.
  listed.length = 0;
  const r = Object.assign({ status: 'lobby' }, base);
  R.advertise('SAME1', r); R.advertise('SAME1', r);
  eq(listed.length, 1, 'unchanged entry is written once');
}

console.log(`rooms: ${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
