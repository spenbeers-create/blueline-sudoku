/* Checks for Imposter: the words, dealing, clues, votes, time running out, leaving, and
   lots of random games. Run: node tools/test-imposter.js */
'use strict';
const G = require('../js/games/imposter.js'), TOPICS = require('../js/games/imposter-data.js');
let bad = 0, n = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.log('FAIL', what); } };
const people = k => Array.from({ length: k }, (_, i) => ({ name: 'P' + (i + 1) }));
const make = (k, o) => G.create(Object.assign({ seed: 's' + Math.random(), players: people(k), at: 1000 }, o));
const play = (s, m, p) => { ok(G.legal(s, m, p), `should be allowed: ${JSON.stringify(m)} by ${p} in ${s.phase}`); return G.apply(s, m, p); };
const names = s => s.players.map(p => p.name);

// The words.
const all = [];
TOPICS.forEach(t => {
  ok(t.id && t.name && t.groups.length >= 8, `topic ${t.id} has enough hints`);
  t.groups.forEach(g => {
    ok(g.hint && g.words.length >= 5, `${t.id}: ${g.hint} fits at least five words`);
    ok(new Set(g.words.map(G.norm)).size === g.words.length, `${t.id}: ${g.hint} repeats a word`);
    g.words.forEach(w => { all.push(w); ok(G.norm(w) !== G.norm(g.hint), `${w} is its own hint`); ok(w.length <= 22, `${w} is too long for the page`); });
  });
  ok(new Set([].concat(...t.groups.map(g => g.words)).map(G.norm)).size >= G.create({ players: people(3) }).picks.length, `${t.id} can fill eight choices`);
});
ok(all.length > 700, `plenty of words (${all.length})`);

// Dealing.
for (let i = 0; i < 3000; i++) {
  const k = 3 + (i % 6), s = make(k, { imps: 1 + (i % 2), clues: i % 3 ? 'talk' : 'type', topic: i % 4 ? 'mix' : TOPICS[i % TOPICS.length].id });
  ok(s.imps.length === (i % 2 && k >= G.TWO_FROM ? 2 : 1) && new Set(s.imps).size === s.imps.length && s.imps.every(x => x >= 0 && x < k), 'imposters are dealt');
  ok(s.picks.length === 8 && new Set(s.picks.map(G.norm)).size === 8 && s.picks.includes(s.word), 'eight different choices, with the word among them');
  ok(s.first >= 0 && s.first < k, 'someone goes first');
  if (!(i % 4)) ok(s.topic === TOPICS[i % TOPICS.length].id, 'the topic asked for');
}
ok(make(3, { hint: 0 }).hint === '' && make(3).hint, 'the hint can be turned off');
{ // Words used lately don't come back while there are others.
  const t = TOPICS[0], words = [].concat(...t.groups.map(g => g.words)), keep = words[3];
  for (let i = 0; i < 40; i++) ok(G.norm(make(3, { topic: t.id, skip: words.filter(w => G.norm(w) !== G.norm(keep)) }).word) === G.norm(keep), 'skips words used lately');
  ok(make(3, { topic: t.id, skip: words }).word, 'still deals when every word was used');
}
{ // Everybody gets to be the imposter about as often as anyone.
  const c = [0, 0, 0, 0, 0];
  for (let i = 0; i < 10000; i++) c[make(5).imps[0]]++;
  ok(c.every(x => x > 1700 && x < 2300), `fair imposters: ${c}`);
}

// One phone going around.
for (let i = 0; i < 300; i++) {
  let s = make(3 + (i % 6), { one: true, clues: 'type', imps: 1 + (i % 2) });
  ok(s.phase === 'look' && !s.typed, 'one phone never types clues');
  for (let p = 0; p < s.players.length; p++) {
    ok(G.turn(s) === p && !G.legal(s, { vote: 0 }, p), 'everybody looks in turn before the vote');
    s = play(s, { seen: true }, p);
  }
  ok(s.phase === 'vote', 'then you vote');
  const t = i % 3 ? s.imps[0] : s.players.map((_, x) => x).find(x => !s.imps.includes(x));
  s = play(s, { vote: t }, G.turn(s));
  if (s.imps.includes(t)) {
    ok(s.phase === 'guess' && G.turn(s) === t, 'a caught imposter gets a guess');
    const right = i % 2, w = right ? s.word : s.picks.find(x => x !== s.word);
    s = play(s, { guess: w }, t);
    ok(s.win === (right ? 'imps' : 'crew') && s.how === (right ? 'stole' : 'caught'), 'the guess decides it');
  } else ok(s.win === 'imps' && s.how === 'wrong', 'blaming the wrong person loses');
  ok(G.over(s), 'and it is over');
}

// Which clues are allowed.
{
  let s = make(3, { clues: 'type', seed: 'c' });
  const crew = s.players.map((_, i) => i).filter(i => !s.imps.includes(i)), imp = s.imps[0];
  s.word = 'Hot-air balloon';
  ok(G.why(s, crew[0], '  '), 'not an empty clue');
  ok(G.why(s, crew[0], 'one two three'), 'not three words');
  ok(G.why(s, crew[0], 'abcdefghijklmnopqrst'), 'not a very long one');
  for (const t of ['balloon', 'Balloons', 'AIR', 'hot air', 'hot']) ok(G.why(s, crew[0], t), `not part of the word: ${t}`);
  for (const t of ['sky', 'basket', 'up high', 'é!?']) ok(!G.why(s, crew[0], t), `a fine clue: ${t}`);
  ok(!G.why(s, imp, 'balloon'), 'the imposter is never told they hit the word');
  s = play(s, { clue: 'Sky', round: 0, at: 2000 }, crew[0]);
  ok(!G.legal(s, { clue: 'Fly', round: 0, at: 2000 }, crew[0]), 'one clue a round');
  ok(!G.why(s, crew[1], 'sky'), 'two people can think of the same clue at the same time');
  s = play(s, { clue: 'sky', round: 0, at: 2000 }, crew[1]);
  s = play(s, { clue: 'Loud', round: 0, at: 2000 }, imp);
  ok(s.round === 1 && s.phase === 'clue' && s.by > 2000, 'then the second round');
  ok(G.why(s, imp, 'SKY'), 'but not one that was already shown');
  ok(!G.legal(s, { clue: 'High', round: 0, at: 2000 }, imp), 'a clue for the last round comes too late');
}

// Voting in a room.
{
  const vote = (k, votes, o) => { let s = make(k, o); votes(s).forEach((v, p) => { if (v != null) s = play(s, { vote: v, at: 5000 }, p); }); return s; };
  let s = make(4);
  ok(!G.legal(s, { vote: 1, at: 1 }, 1), 'you can’t vote for yourself');
  ok(!G.legal(s, { vote: 9, at: 1 }, 1) && !G.legal(s, { vote: 1.5, at: 1 }, 0), 'or for nobody');
  s = vote(4, x => x.players.map((_, p) => (p === x.imps[0] ? (p + 1) % 4 : x.imps[0])));
  ok(s.phase === 'guess' && s.caught === s.imps[0], 'most votes: caught');
  ok(!G.legal(s, { guess: s.word, at: 1 }, (s.caught + 1) % 4), 'only they can guess');
  ok(!G.legal(s, { guess: 'Not a choice', at: 1 }, s.caught), 'and only from the eight');
  ok(!G.legal(s, { close: true, at: s.by - 1 }, 0), 'not over before time is up');
  const late = play(s, { close: true, at: s.by }, 0);
  ok(late.win === 'crew' && late.how === 'caught' && late.guess == null, 'no guess in time: the others win');
  s = vote(4, () => [1, 0, 1, 0]);
  ok(s.win === 'imps' && s.how === 'tie' && s.caught == null, 'a tie lets the imposter go');
  s = vote(5, () => [1, 0, 0, null, null]);
  ok(s.phase === 'vote' && s.by === 5000 + 40000, 'once most have voted, the rest don’t get long');
  s = play(s, { close: true, at: s.by }, 4);
  ok(s.phase !== 'vote' && s.caught === 0, 'late votes don’t count');
  s = make(4, { clues: 'type' });
  let guard = 0;
  while (!G.over(s) && guard++ < 9) s = play(s, { close: true, at: s.by }, 2);
  ok(s.how === 'quiet' && s.win === 'imps', 'if nobody ever does anything it still ends');
}

// People leaving.
{
  let s = make(5);
  const crew = [0, 1, 2, 3, 4].filter(i => !s.imps.includes(i));
  s = play(s, { vote: crew[0], at: 1 }, crew[1]);
  s = play(s, { gone: true, at: 2 }, crew[0]);
  ok(s.votes[crew[1]] == null && G.canAct(s, crew[1]), 'a vote for someone who left is handed back');
  ok(!G.legal(s, { vote: crew[0], at: 3 }, crew[1]) && !G.canAct(s, crew[0]), 'they are out of it');
  s = play(s, { gone: true, at: 4 }, crew[1]);
  ok(s.phase === 'vote', 'three are enough to go on');
  const few = play(s, { gone: true, at: 5 }, crew[2]);
  ok(few.how === 'few' && G.winner(few).length === 0, 'two are not, and nobody wins');
  const left = play(s, { gone: true, at: 5 }, s.imps[0]);
  ok(left.how === 'left' && left.win === 'crew' && !G.winner(left).includes(s.imps[0]), 'the imposter leaving gives it to the others');
  s = make(6, { imps: 2 });
  const on = play(s, { gone: true, at: 1 }, s.imps[0]);
  ok(on.phase === 'vote', 'with two imposters, one leaving isn’t the end');
}

// Lots of random games in a room, with people dropping out now and then.
const ends = {};
let seedN = 7;
const rnd = k => { seedN = (seedN + 0x6D2B79F5) | 0; let t = Math.imul(seedN ^ (seedN >>> 15), 1 | seedN); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % k; };
for (let g = 0; g < 4000; g++) {
  const k = 3 + rnd(6);
  let s = make(k, { clues: rnd(2) ? 'type' : 'talk', imps: 1 + rnd(2), seed: 'g' + g }), at = 1000, guard = 0;
  while (!G.over(s) && guard++ < 200) {
    at += rnd(30000);
    const p = rnd(k), s0 = JSON.stringify(s);
    let m;
    if (s.by && at >= s.by) m = { close: true, at };
    else if (!rnd(40)) m = { gone: true, at };
    else if (s.phase === 'clue') m = { clue: ['sky', 'wet', 'loud thing', 'old', 'round', 'fast', 'green', 'tiny'][rnd(8)] + (s.round ? ' x' : ''), round: s.round, at };
    else if (s.phase === 'vote') m = { vote: rnd(k), at };
    else m = { guess: s.picks[rnd(8)], at };
    const q = m.guess ? s.caught : p;
    if (!G.legal(s, m, q)) continue;
    s = G.apply(s, m, q);
    ok(JSON.stringify(s0) !== JSON.stringify(s) && s0 === JSON.stringify(JSON.parse(s0)), 'moves change a copy');
    // What a phone saves and loads must come back the same.
    s = JSON.parse(JSON.stringify(s));
  }
  ok(G.over(s), `game ${g} ends`);
  ends[s.how] = (ends[s.how] || 0) + 1;
  const w = G.winner(s), here = G.active(s);
  ok(w.every(i => here.includes(i)), 'nobody who left wins');
  ok(s.how === 'few' ? !w.length : w.length > 0 && w.every(i => G.isImp(s, i) === (s.win === 'imps')), 'one side wins together');
  for (const me of [null, ...s.players.map((_, i) => i)]) {
    const v = G.verdict(s, names(s), me);
    ok(v.title && v.text.includes(s.word) && !/undefined|null|NaN/.test(v.title + v.text), `says how it ended: ${v.title} / ${v.text}`);
    ok(me == null ? v.win == null : v.win === (s.win ? w.includes(me) : null), 'and who won');
    ok(v.piece == null || G.isImp(s, v.piece), 'the picture is an imposter');
  }
}
ok(['wrong', 'tie', 'stole', 'caught', 'left', 'few'].every(x => ends[x] > 10), `every ending comes up: ${JSON.stringify(ends)}`);

console.log(bad ? `${bad} of ${n} checks failed` : `Imposter: all ${n} checks passed (${all.length} words). Endings: ${JSON.stringify(ends)}`);
process.exit(bad ? 1 : 0);
