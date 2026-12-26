// Four in a Row rules: node tools/test-four.js
const four = require('../js/games/four.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  FAIL', m); } };
const playAll = (s, cols) => { for (const col of cols) s = four.apply(s, { col }, s.turn); return s; };

// Board sizes
for (const [size, rows, cols] of [['quick', 5, 6], ['classic', 6, 7], ['big', 7, 9]]) {
  let s = four.create({ size });
  ok(s.rows === rows && s.cols === cols && s.board.length === rows * cols, `${size}: ${cols}×${rows}`);
  ok(four.legalMoves(s).length === cols, `${size}: every column open`);
  for (let i = 0; i < rows; i++) s = four.apply(s, { col: cols - 1 }, s.turn);
  ok(!four.legal(s, { col: cols - 1 }, s.turn) && four.legal(s, { col: 0 }, s.turn), `${size}: full column closes`);
  let w = playAll(four.create({ size }), [0, 1, 0, 1, 0, 1, 0]);
  ok(w.winner === 0 && w.line.length === 4, `${size}: vertical four wins`);
}
// Old saved games (no size) still work
{
  const old = { board: '.'.repeat(42), turn: 0, moves: [], winner: null, line: null, last: -1 };
  const s = four.apply(old, { col: 3 }, 0);
  ok(s.board[38] === '0' && s.rows === 6 && s.cols === 7, 'old saves default to 7×6');
}
// Threats
{
  const s = playAll(four.create(), [0, 6, 1, 6, 2]);   // blue has 0,1,2 on the bottom row
  const t = four.threats(s, 0);
  ok(t.includes(5 * 7 + 3), 'threat found at the end of three in a row');
  ok(four.threats(s, 1).length === 0, 'no threats for orange');
}
// First player
{
  const s = four.create({ first: 1 });
  ok(s.turn === 1 && s.first === 1, 'second player can start');
}

// Random games always end, and the winner really has four in a row
for (let g = 0; g < 400; g++) {
  const size = ['quick', 'classic', 'big'][g % 3];
  let s = four.create({ size, first: g % 2 }), n = 0;
  while (!four.over(s) && n++ < 200) { const m = four.legalMoves(s); s = four.apply(s, m[Math.floor(Math.random() * m.length)], s.turn); }
  if (!four.over(s)) { ok(false, 'game did not end'); break; }
  if (s.winner === 'draw') ok(!s.board.includes('.'), 'a draw is a full board');
  else {
    const { cols } = four.dims(s), at = s.line.map(i => [Math.floor(i / cols), i % cols]), dr = at[1][0] - at[0][0], dc = at[1][1] - at[0][1];
    ok(s.line.length >= 4 && s.line.every(i => s.board[i] === String(s.winner)) && Math.max(Math.abs(dr), Math.abs(dc)) === 1 && at.every(([r, c], i) => !i || (r - at[i - 1][0] === dr && c - at[i - 1][1] === dc)), 'the winning line is four of theirs in a row');
  }
}
console.log(fails ? `${fails} failure(s)` : 'All Four in a Row checks passed');
process.exit(fails ? 1 : 0);
