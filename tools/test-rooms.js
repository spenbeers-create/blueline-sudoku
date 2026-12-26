// Checks the rooms: joining and leaving, who can start, whose turn it is to play in
// winner-stays-on rooms, and which rooms go on the Open rooms list.
// Run: node tools/test-rooms.js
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
const kept = {}, server = {};
sandbox.window.BL = { esc: s => String(s), settings: { name: 'Ann' }, toast() {}, store: { get: (k, d) => (k in kept ? kept[k] : d), set: (k, v) => { kept[k] = v; }, del: k => { delete kept[k]; } } };
sandbox.window.Online = {
  me: () => 'A', now: () => 1000,
  listRoom: (c, info) => { listed.push([c, info]); return Promise.resolve(); },
  // Stands in for the server: runs the change on its copy, and keeps the result.
  updateRoom: (c, fn) => { const next = fn(JSON.parse(JSON.stringify(server[c]))); if (next === undefined) return Promise.resolve(null); server[c] = next; return Promise.resolve(next); },
};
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
  const base = { game: 'four', v: R.FORMAT, host: 'u1', max: 8, players: { u1: { name: 'Ann', at: 1 } } };
  const info = r => { listed.length = 0; R.advertise('K' + Math.random(), r, true); return listed[0][1]; };
  const lobby = info(Object.assign({ status: 'lobby' }, base));
  ok(lobby && lobby.game === 'four' && lobby.name === 'Ann' && lobby.n === 1 && !lobby.live, 'a lobby is listed with its host');
  ok(lobby.v === R.FORMAT, 'the list says which version a room is for');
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


const room = (ids, more) => Object.assign({ game: 'lucky', v: R.FORMAT, host: ids[0], max: 8, status: 'lobby', players: Object.fromEntries(ids.map((u, i) => [u, { name: u, piece: i, at: i }])), here: Object.fromEntries(ids.map(u => [u, 1])) }, more);

// Joining
{
  const r = room(['A', 'B']);
  eq(R.joinRecord(r, 'C', { name: 'Cat', piece: 1 }, 9), '', 'anyone can join a lobby');
  eq(r.players.C, { name: 'Cat', piece: 2, at: 9 }, 'your piece is taken, so you get the first one going spare');
  R.joinRecord(r, 'D', { name: 'Dee', piece: 6 }, 10);
  eq(r.players.D.piece, 6, 'you keep the piece you like when it is free');
  R.joinRecord(r, 'C', { name: 'Kat', piece: 1 }, 50);
  eq(r.players.C, { name: 'Kat', piece: 2, at: 9 }, 'coming back keeps your place and piece');
  eq(R.joinRecord(room(['A', 'B'], { max: 2 }), 'C', { name: 'C' }, 9), 'full', 'a full room');
  eq(R.joinRecord(room(['A', 'B'], { status: 'playing' }), 'C', { name: 'C' }, 9), 'started', 'a game that already started');
  eq(R.joinRecord(room(['A', 'B'], { status: 'playing', late: true }), 'C', { name: 'C' }, 9), '', 'rooms that let people in during a game');
  eq(R.joinRecord(room(['A', 'B'], { status: 'playing' }), 'B', { name: 'B' }, 9), '', 'someone already in it can always come back');
}
// Leaving
{
  let r = R.leaveRecord(room(['A', 'B', 'C']), 'A');
  ok(r.host === 'B' && !r.players.A && !r.here.A, 'when the host leaves, whoever joined next runs the room');
  R.joinRecord(r, 'A', { name: 'A' }, 60);
  eq(r.host, 'A', 'and whoever made it gets it back if they return');
  const asleep = room(['A', 'B', 'C']); delete asleep.here.B;
  eq(R.leaveRecord(asleep, 'A').host, 'C', 'someone whose phone is on gets it first');
  eq(R.leaveRecord(room(['A']), 'A'), null, 'the last one out closes the room');
  ok(R.leaveRecord(room(['A'], { screen: 'TV', host: 'TV' }), 'A') !== null, 'a TV keeps its room open');
  r = R.leaveRecord(room(['A', 'B', 'C'], { status: 'playing', seats: ['A', 'B', 'C'] }), 'C');
  ok(r.status === 'playing' && r.left.C.name === 'C' && r.left.C.piece === 2, 'two left: the game goes on, and it still knows who left');
  r = R.leaveRecord(r, 'B');
  ok(r.status === 'over' && r.winner === 0 && r.quit === 1 && r.score.A === 1, 'one left: they win');
  r = R.leaveRecord(room(['A', 'B', 'C'], { game: 'four', status: 'playing', seats: ['A', 'B'], order: ['A', 'B', 'C'] }), 'C');
  ok(r.status === 'playing' && !(r.left || {}).C && r.order.join() === 'A,B', 'someone waiting in line can go without ending the game');
}
// Who can start: whoever made the room, unless their phone has been gone a while
{
  const r = room(['A', 'B', 'C']);
  eq(R.starter(r, 0), 'A', 'the host starts');
  delete r.here.A;
  eq(R.starter(r, 20000), 'A', 'a short drop-out changes nothing');
  eq(R.starter(r, 50000), 'B', 'after a while the next person here can');
  delete r.here.B;
  eq(R.starter(r, 50000), 'C', 'as long as they are here themselves');
  r.here.A = 1;
  eq(R.starter(r, 50000), 'A', 'and the host can again once they are back');
}
// Enough players
{
  R.register('three', { title: 'Three', maxPlayers: 8, minPlayers: () => 3, start: () => {} });
  const r = room(['A'], { game: 'three' });
  ok(!R.enough(r) && R.needText(r) === '2 more players', 'two short');
  r.players.B = { name: 'B', at: 2 };
  ok(!R.enough(r) && R.needText(r) === 'one more player', 'one short');
  r.players.C = { name: 'C', at: 3 };
  ok(R.enough(r), 'three is enough');
}
// Starting a game clears away the last one
{
  let got = null;
  R.register('deal', { title: 'Deal', maxPlayers: 8, start: (r, people) => { got = { last: r.lastWinner, people: people.map(([u]) => u) }; r.seats = got.people; r.state = '{}'; } });
  const r = R.deal(room(['A', 'B'], { game: 'deal', status: 'over', winner: 1, quit: 0, left: { X: { name: 'X' } }, prog: { 0: 5 }, hurry: { by: 'A' }, draft: 'x', played: 2 }));
  ok(r.status === 'playing' && r.played === 3 && r.winner === null && !r.left && !r.prog && !r.hurry && !r.draft && r.quit === null, 'nothing is left over');
  eq(got, { last: 1, people: ['A', 'B'] }, 'the game hears who won last and who is playing');
  ok(!('lastWinner' in r), 'and that note is thrown away');
}
// Phones on different versions
{
  eq(R.versionTrouble(room(['A'])), '', 'same version');
  eq(R.versionTrouble(room(['A'], { v: undefined })), 'behind', 'a room from before 3.0');
  eq(R.versionTrouble(room(['A'], { v: R.FORMAT + 1 })), 'old', 'a room from a newer version');
  eq(R.versionTrouble(room(['A'], { game: 'nope' })), 'old', 'a game this version has never heard of');
}
(async () => {
  // Results: one winner, several, a draw, and only once
  const res = async (winner, more) => { server.X = room(['A', 'B', 'C'], Object.assign({ status: 'playing', seats: ['A', 'B', 'C'] }, more)); await R.finish('X', winner); return server.X; };
  let r = await res(1);
  ok(r.status === 'over' && r.winner === 1 && r.score.B === 1, 'one winner gets a point');
  r = await res([0, 2], { score: { A: 2 } });
  ok(r.score.A === 3 && r.score.C === 1 && !r.score.B, 'several winners all get one');
  await R.finish('X', [0, 2]);
  eq(server.X.score.A, 3, 'the same game never counts twice');
  r = await res('draw');
  ok(r.winner === 'draw' && !r.score, 'nobody gets one for a draw');
  r = await res([]);
  ok(r.winner === null && !r.score, 'nor when nobody won');
  // Another game, same people
  server.X = room(['A', 'B', 'C'], { status: 'over', score: { B: 2 }, seats: ['A', 'B'], order: ['A', 'B', 'C'], champ: 'B', state: '{}', winner: 1 });
  await R.switchGame('X', 'four');
  r = server.X;
  ok(r.game === 'four' && r.status === 'lobby' && r.score.B === 2 && !r.seats && !r.champ && !r.state && r.winner === null, 'changing the game keeps the people and their wins');
  server.X = room(['B', 'A'], { status: 'lobby' });
  await R.switchGame('X', 'four');
  eq(server.X.game, 'lucky', 'only whoever runs the room can change it');
  server.X = room(['A', 'B', 'C'], { status: 'playing', seats: ['A', 'B', 'C'] });
  await R.toLobby('X');
  eq(server.X.status, 'lobby', 'the host can take everyone back to the room');

  console.log(`rooms: ${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})();
