/* Imposter for 3 to 8: everyone gets the same secret word except the imposter, who only
   gets a hint. Each player gives a clue about the word, then everyone votes. If the
   imposter gets away, they win. If they're caught, they can still win by picking the
   right word out of eight. One word is one game.

   phase: 'look'  one phone going around, each player peeking at their word in turn
          'clue'  clues are typed: two rounds, everyone at once, shown when all are in
          'vote'  clues are said out loud (or all typed): talk, then vote in secret
          'guess' the imposter was caught and gets one guess
          'over'
   Moves carry `at` (the shared clock) so every phone and the TV agree:
     {seen} · {clue, round, at} · {vote: seat, at} · {guess: word, at} · {close, at} once
     time is up · {gone, at}: they left the room. On one phone the vote is the group's. */
(function (root) {
  'use strict';
  const GAMES = root.BLGames || (root.BLGames = {});
  const TOPICS = root.IMPOSTER_WORDS || (typeof require === 'function' ? require('./imposter-data.js') : []);
  const MIN = 3, MAX = 8, PICKS = 8, CLUES = 2, TWO_FROM = 6, CLUE_LEN = 18;
  const LOOK_MS = 12000, CLUE_MS = 75000, VOTE_MS = 120000, LATE_MS = 40000, SHOW_MS = 9000, GUESS_MS = 45000;

  function rng(seed) {
    let a = 0;
    for (let i = 0; i < seed.length; i++) a = (Math.imul(a ^ seed.charCodeAt(i), 2654435761) + i) | 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffle(arr, r) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  const clone = s => JSON.parse(JSON.stringify(s));
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9 -]/g, '').replace(/[\s-]+/g, ' ').trim();
  const tidy = t => String(t || '').replace(/\s+/g, ' ').trim();
  const list = names => (names.length < 2 ? names[0] || '' : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

  const active = s => s.players.map((x, i) => i).filter(i => !s.players[i].gone);
  const isImp = (s, p) => s.imps.includes(p);
  const did = (s, p) => (s.phase === 'clue' ? s.clues[s.round][p] != null : s.phase === 'vote' ? s.votes[p] != null : true);
  const waiting = s => (s.one ? [] : active(s).filter(p => !did(s, p)));

  // Why a clue can't be used, or ''. It never tells the imposter that they hit the word.
  function why(s, p, text) {
    const t = tidy(text), said = norm(t);
    if (!said) return 'Type a word first.';
    if (t.length > CLUE_LEN || said.split(' ').length > 2) return 'Keep it to one or two words.';
    if (s.clues.some((c, r) => r < s.round && Object.keys(c).some(k => norm(c[k]) === said))) return 'Someone already said that.';
    if (!isImp(s, p)) {
      const secret = norm(s.word).split(' ').filter(w => w.length > 2);
      if (norm(s.word) === said || said.split(' ').some(a => secret.some(b => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)))))) return 'That’s too close to the word.';
    }
    return '';
  }

  function finish(s, win, how) { s.phase = 'over'; s.win = win; s.how = how; s.by = 0; }
  function accuse(s, p, at) {
    s.caught = p;
    if (!isImp(s, p)) { finish(s, 'imps', 'wrong'); return; }
    s.phase = 'guess';
    s.by = s.one ? 0 : at + SHOW_MS + GUESS_MS;
  }
  function count(s, at) {
    const n = {};
    for (const k of Object.keys(s.votes)) n[s.votes[k]] = (n[s.votes[k]] || 0) + 1;
    const top = Math.max(0, ...Object.values(n)), lead = Object.keys(n).filter(k => n[k] === top).map(Number);
    if (lead.length === 1) accuse(s, lead[0], at); else finish(s, 'imps', lead.length ? 'tie' : 'quiet');
  }
  function next(s, at) {
    if (s.phase === 'vote') { count(s, at); return; }
    s.round++;
    if (s.round < CLUES) s.by = at + CLUE_MS;
    else { s.phase = 'vote'; s.by = at + VOTE_MS; }
  }
  // After someone's clue or vote: carry on if that was the last one. Once most people are
  // in, the rest don't get long.
  function check(s, at) {
    const left = waiting(s).length;
    if (!left) next(s, at);
    else if (left * 2 < active(s).length) s.by = s.by ? Math.min(s.by, at + LATE_MS) : at + LATE_MS;
  }

  const logic = {
    id: 'imposter', name: 'Imposter', category: 'party', kind: 'turns', shared: true, again: 'New word',
    blurb: 'Everyone knows the word except one of you.',
    MIN, MAX, CLUES, TWO_FROM, CLUE_LEN, SHOW_MS, TOPICS, active, waiting, isImp, did, why, list, norm,
    // opts: players [{name}], seed, one (one phone), clues ('talk' | 'type'), imps, hint, topic,
    //       skip (words used lately), at (now, for typed clues)
    create(opts = {}) {
      const seed = String(opts.seed || Math.random()), r = rng(seed);
      const names = Array.isArray(opts.players) ? opts.players : [];
      const players = names.slice(0, MAX).map(p => ({ name: String(p.name || 'Player').slice(0, 20) }));
      while (players.length < MIN) players.push({ name: `Player ${players.length + 1}` });
      const n = players.length;

      const pool = TOPICS.filter(t => t.id === opts.topic), all = [], skip = new Set((opts.skip || []).map(norm));
      (pool.length ? pool : TOPICS).forEach(t => t.groups.forEach(g => g.words.forEach(word => all.push({ word, group: g, topic: t }))));
      const fresh = all.filter(x => !skip.has(norm(x.word))), from = fresh.length ? fresh : all;
      const { word, group, topic } = from[Math.floor(r() * from.length)];

      // Eight to choose from if the imposter gets caught. Up to four more fit the hint.
      const picks = [word], add = (words, max) => { for (const w of shuffle(words.slice(), r)) { if (picks.length >= max) break; if (!picks.some(x => norm(x) === norm(w))) picks.push(w); } };
      add(group.words, 5);
      add([].concat(...topic.groups.map(g => g.words)), PICKS);

      const seats = shuffle(players.map((_, i) => i), r), imps = seats.slice(0, +opts.imps === 2 && n >= TWO_FROM ? 2 : 1).sort((a, b) => a - b);
      // Going first is hardest for the imposter, so it happens less often. But it does happen.
      let first = Math.floor(r() * n);
      if (imps.includes(first)) first = Math.floor(r() * n);

      const typed = !opts.one && opts.clues === 'type';
      return {
        word, hint: opts.hint === 0 || opts.hint === false ? '' : group.hint, topic: topic.id, imps, first, one: !!opts.one, typed, players,
        phase: opts.one ? 'look' : typed ? 'clue' : 'vote', at: 0, round: 0, clues: typed ? Array.from({ length: CLUES }, () => ({})) : [],
        votes: {}, by: typed ? (+opts.at || 0) + LOOK_MS + CLUE_MS : 0, caught: null, picks: shuffle(picks, r), guess: null, win: null, how: '', ev: 0,
      };
    },
    // Whose go it is, where only one person can act.
    turn: s => (s.phase === 'look' ? s.at : s.phase === 'guess' ? s.caught : s.one ? s.first : waiting(s)[0] || 0),
    over: s => s.phase === 'over',
    canAct(s, p) {
      if (s.phase === 'over' || !s.players[p] || s.players[p].gone) return false;
      return s.one || s.phase === 'guess' ? p === logic.turn(s) : !did(s, p);
    },
    // Everyone who won, by seat.
    winner: s => (!s.win ? [] : active(s).filter(i => (s.win === 'imps') === isImp(s, i))),

    legal(s, m, p) {
      if (!m || s.phase === 'over' || !s.players[p]) return false;
      const gone = !!s.players[p].gone, there = t => Number.isInteger(t) && !!s.players[t] && !s.players[t].gone;
      if (s.one) {
        if (m.seen) return s.phase === 'look' && p === s.at;
        if (m.vote != null) return s.phase === 'vote' && there(m.vote);
        return m.guess != null && s.phase === 'guess' && s.picks.includes(m.guess);
      }
      if (m.seen) return !gone && !s.players[p].seen;
      if (typeof m.at !== 'number') return false;
      if (m.gone) return !gone;
      if (m.close) return !!s.by && m.at >= s.by;
      if (gone) return false;
      if (m.clue != null) return s.phase === 'clue' && m.round === s.round && !did(s, p) && !why(s, p, m.clue);
      if (m.vote != null) return s.phase === 'vote' && !did(s, p) && m.vote !== p && there(m.vote);
      return m.guess != null && s.phase === 'guess' && p === s.caught && s.picks.includes(m.guess);
    },
    apply(s0, m, p) {
      const s = clone(s0);
      s.ev++;
      if (m.seen) {
        s.players[p].seen = 1;
        if (s.one && ++s.at >= s.players.length) s.phase = 'vote';
      } else if (m.clue != null) { s.clues[s.round][p] = tidy(m.clue); check(s, m.at); }
      else if (m.vote != null) {
        if (s.one) accuse(s, m.vote, 0); else { s.votes[p] = m.vote; check(s, m.at); }
      } else if (m.guess != null) {
        s.guess = m.guess;
        const hit = m.guess === s.word;
        finish(s, hit ? 'imps' : 'crew', hit ? 'stole' : 'caught');
      } else if (m.close) {
        if (s.phase === 'guess') finish(s, 'crew', 'caught'); else next(s, m.at);
      } else if (m.gone) {
        s.players[p].gone = 1;
        // Nobody can vote for someone who isn't there, so those votes are taken back.
        for (const k of Object.keys(s.votes)) if (s.votes[k] === p) delete s.votes[k];
        delete s.votes[p];
        const here = active(s);
        if (!here.some(i => isImp(s, i)) || (s.phase === 'guess' && p === s.caught)) finish(s, 'crew', 'left');
        else if (here.filter(i => !isImp(s, i)).length < 2) finish(s, null, 'few');
        else if (s.phase !== 'guess') check(s, m.at);
      }
      return s;
    },

    // How it ended, as seen from a seat (or from nobody's: the TV, or one phone).
    verdict(s, names, me = null) {
      const imps = s.imps.map(i => names[i] || s.players[i].name), who = list(imps), were = imps.length > 1 ? 'were the imposters' : 'was the imposter';
      const mine = me != null && isImp(s, me), them = s.caught == null ? '' : names[s.caught] || s.players[s.caught].name, word = `The word was ${s.word}.`;
      const win = me == null || !s.win ? null : logic.winner(s).includes(me);
      const [title, text] = {
        wrong: [mine ? 'You got away with it!' : `${who} fooled everyone`, `${them} had nothing to do with it. ${word}`],
        tie: [mine ? 'You got away with it!' : `${who} got away`, `The vote was a tie, so nobody was caught. ${word}`],
        quiet: [mine ? 'You got away with it!' : `${who} got away`, `Nobody voted. ${word}`],
        stole: me != null && me === s.caught ? ['You stole it!', `They caught you, but you still worked out the word: ${s.word}.`] : [`${them} stole it!`, `${them} got caught, but still worked out the word: ${s.word}.`],
        caught: [me != null && me === s.caught ? 'They caught you' : me == null ? `You caught ${them}!` : mine ? `They caught ${them}` : `You caught ${them}!`, `${s.guess ? `${me === s.caught ? 'You' : them} guessed ${s.guess}.` : 'No guess in time.'} ${word}`],
        left: ['The imposter left', `${who} ${were}. ${word}`],
        few: ['Not enough players left', `${who} ${were}. ${word}`],
      }[s.how] || ['Game over', word];
      return { win, title, text, piece: s.how === 'few' ? null : s.caught != null && isImp(s, s.caught) ? s.caught : s.imps[0] };
    },
    summary: (s, names) => logic.verdict(s, names).text,
  };
  GAMES.imposter = logic;
  if (typeof module === 'object' && module.exports) module.exports = logic;
})(typeof self !== 'undefined' ? self : globalThis);
