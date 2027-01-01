/* Checks for Stop the Press: the stories, telling the truth from a fake, scoring, time
   running out, leaving, and lots of random games. Run: node tools/test-press.js */
'use strict';
const G = require('../js/games/press.js'), F = G.FACTS;
let bad = 0, n = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.log('FAIL', what); } };
const people = k => Array.from({ length: k }, (_, i) => ({ name: 'P' + (i + 1) }));
const make = (k, o) => G.create(Object.assign({ seed: 's' + Math.random(), players: people(k), at: 1000 }, o));
const play = (s, m, p) => { m = Object.assign({ round: s.round, at: 2000 }, m); ok(G.legal(s, m, p), `should be allowed: ${JSON.stringify(m)} by ${p} in ${s.phase}`); return G.apply(s, m, p); };
const no = (s, m, p, what) => ok(!G.legal(s, Object.assign({ round: s.round, at: 2000 }, m), p), what);

// The stories.
ok(F.length >= 200, `plenty of stories (${F.length})`);
ok(new Set(F.map(f => f.id)).size === F.length, 'every story has its own id');
for (const f of F) {
  ok(f.q.split('___').length === 2 && f.q.length <= 125, `one gap, and it fits: ${f.q}`);
  ok(f.fakes.length === 5 && f.note && f.page, `five fakes and a note: ${f.q}`);
  ok([f.a].concat(f.fakes).every(t => t && t.length <= 42), `answers fit: ${f.q}`);
  ok(f.fakes.every((t, i) => !G.isTrue(f, t) && !f.fakes.some((u, j) => j > i && G.same(t, u))), `fakes are fake and all different: ${f.q} ${f.fakes.filter(t => G.isTrue(f, t))}`);
  ok(G.isTrue(f, f.a) && f.alt.every(t => G.isTrue(f, t)) && G.isTrue(f, `the ${f.a.toUpperCase()}!`), `the truth is spotted: ${f.q}`);
}
const pig = F.find(f => f.a === 'guinea pig');
for (const t of ['Guinea pigs', 'a guinea-pig', 'guineapig', 'GUINEA PIG.', 'ginea pig', 'a small guinea pig']) ok(G.isTrue(pig, t), `${t} is the truth`);
for (const t of ['pig', 'guinea fowl', 'hamster']) ok(!G.isTrue(pig, t), `${t} is not`);

// A round between three.
{
  let s = make(3, { rounds: 3 });
  s.facts[0] = pig;
  ok(G.why(s, 0, 'guinea pig') === G.why(G.apply(s, { fake: 'spoon', round: 0, at: 2000 }, 1), 0, 'Spoons'), 'the truth and a repeat get the same answer');
  ok(G.why(s, 0, '  ') && G.why(s, 0, 'x'.repeat(40)) && !G.why(s, 0, 'left sock'), 'empty and long ones are turned down');
  no(s, { pick: 0 }, 0, 'no picking yet');
  s = play(s, { fake: ' “Spoon.” ' }, 0);
  ok(s.fakes[0] === 'Spoon', 'answers are tidied');
  no(s, { fake: 'fork' }, 0, 'one each');
  s = play(s, { fake: 'fork' }, 1);
  ok(s.by <= 2000 + 30000, 'the last one gets hurried');
  s = play(s, { fake: 'hat' }, 2);
  ok(s.phase === 'pick' && s.opts.length === 5 && s.opts.filter(o => o.real).length === 1, 'five to pick from, one true');
  const at = f => s.opts.findIndex(f), truth = at(o => o.real), a = at(o => o.by === 0), b = at(o => o.by === 1);
  no(s, { pick: a }, 0, 'not your own');
  s = play(s, { pick: truth }, 0); s = play(s, { pick: a }, 1); s = play(s, { pick: a }, 2);
  ok(s.phase === 'show' && String(s.gain) === '2000,0,0', `readers: ${s.gain}`);
  ok(String(G.order(s)) === String([a, truth]), 'fakes first, truth last');
  ok(b >= 0 && !G.order(s).includes(b), 'nobody fell for that one');
  for (const p of [0, 1, 2]) s = play(s, { ready: true }, p);
  ok(s.phase === 'write' && s.round === 1 && !Object.keys(s.fakes).length, 'next headline');
  s = G.apply(s, { close: true, at: s.by }, 0);
  ok(s.phase === 'pick' && s.opts.length === 5 && s.opts.every(o => o.by == null), 'nobody wrote: ours fill in');
  s = G.apply(s, { close: true, at: s.by }, 0);
  ok(s.phase === 'show' && String(s.gain) === '0,0,0', 'nobody picked');
  s = G.apply(s, { close: true, at: s.by }, 0);
  for (const p of [0, 1, 2]) s = play(s, { fake: 'zz' + 'abc'[p].repeat(5) }, p);
  const t2 = s.opts.findIndex(o => o.real);
  for (const p of [0, 1, 2]) s = play(s, { pick: t2 }, p);
  ok(String(s.gain) === '2000,2000,2000', 'the last one counts double');
  no(s, { close: true, at: s.by - 1 }, 0, 'not before time');
  s = G.apply(s, { close: true, at: s.by }, 0);
  const v = G.verdict(s, ['Ann', 'Ben', 'Cat'], 0);
  ok(G.over(s) && String(G.winner(s)) === '0' && v.win && v.title === 'You win!' && /4,000/.test(v.text), `Ann wins: ${JSON.stringify(v)}`);
}
// Leaving.
{
  let s = play(play(make(3), { fake: 'one' }, 0), { fake: 'two' }, 1);
  s = play(s, { gone: true }, 2);
  ok(s.phase === 'pick', 'nobody waits for someone who left');
  s = play(s, { gone: true }, 1);
  ok(G.over(s) && String(G.winner(s)) === '0', 'one person can’t play alone');
}
// Stories don't come back until they've all been used.
{
  let used = [], seen = new Set();
  for (let i = 0; i < Math.floor(F.length / 8); i++) { const s = make(2, { rounds: 8, skip: used }); s.facts.forEach(f => { ok(!seen.has(f.id), 'no repeats'); seen.add(f.id); }); used = s.facts.map(f => f.id).concat(used); }
  ok(make(2, { rounds: 8, skip: F.map(f => f.id) }).facts.length === 8, 'and then they start again');
}
// Random games, together and on one phone.
let ties = 0;
for (let i = 0; i < 1500; i++) {
  const k = 2 + (i % 7), one = i % 3 === 0;
  let s = make(k, { one, rounds: [3, 5, 8][i % 3] }), now = 5000, guard = 0;
  while (!G.over(s) && guard++ < 500) {
    now += 500;
    const x = Math.random(), p = one ? G.turn(s) : Math.floor(Math.random() * k);
    let m = !one && x < 0.004 ? { gone: true } : s.phase === 'write' ? { fake: 'fake ' + 'qwxzvjkp'[p].repeat(4) } : s.phase === 'pick' ? { pick: Math.floor(Math.random() * s.opts.length) } : { ready: true };
    if (!one && x > 0.96) { now = Math.max(now, s.by); m = { close: true }; }
    m = Object.assign({ round: s.round, at: now }, m);
    if (!G.legal(s, m, p)) continue;
    const before = JSON.stringify(s), t = G.apply(s, m, p);
    ok(JSON.stringify(s) === before && JSON.stringify(G.apply(s, m, p)) === JSON.stringify(t), 'the same move always does the same thing');
    if (t.phase === 'pick' && s.phase === 'write') ok(t.opts.length >= 5 && new Set(t.opts.map(o => o.t.toLowerCase())).size === t.opts.length && t.opts.filter(o => o.real).length === 1, 'a proper set of answers');
    if (t.phase === 'show' && s.phase === 'pick') ok(t.score.every((v, j) => v === s.score[j] + t.gain[j]), 'the scores add up');
    s = t;
  }
  ok(G.over(s), 'it ends');
  const w = G.winner(s), v = G.verdict(s, s.players.map(p => p.name), i % k);
  if (w.length > 1) ties++;
  ok(w.length && v.title && v.text && G.ranking(s).length === G.active(s).length, 'and someone wins');
}
ok(ties > 5, 'ties happen');
console.log(bad ? `${bad} of ${n} checks failed` : `Stop the Press: all ${n} checks passed (${F.length} stories)`);
process.exit(bad ? 1 : 0);
