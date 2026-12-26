/* Word Duel: its room settings and its page on the main screen. The page also has the
   word of the day, practice words, words you make for someone else, and your stats. */
(() => {
  'use strict';
  const BL = window.BL, UI = window.BLUI, R = window.BLRooms, W = window.BLGames.words, V = window.BLViews.words;
  const esc = BL.esc;
  const on = (root, sel, fn) => { const el = root.querySelector(sel); if (el) el.onclick = fn; };
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const seed = () => Math.random().toString(36).slice(2);

  const pad2 = n => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const addDays = (key, n) => { const d = new Date(key + 'T12:00:00'); d.setDate(d.getDate() + n); return dayKey(d); };
  const site = () => window.BLHub.site();
  const myName = () => (BL.settings.name || '').trim() || 'A friend';
  const prefs = () => Object.assign({ len: 5, hard: false, contrast: false }, BL.store.get('wordsPrefs', {}));
  const setPrefs = p => BL.store.set('wordsPrefs', Object.assign(prefs(), p));
  const ON_OFF = [['1', 'On'], ['0', 'Off']];
  const lenRow = v => ({ key: 'len', label: 'Letters', value: v, options: W.LENGTHS.map(n => [n, String(n)]) });
  const hardRow = v => ({ key: 'hard', label: 'Hard mode', hint: 'Letters you’ve found have to be in every guess after that.', value: v ? '1' : '0', options: ON_OFF });

  // Everyone races on the same word at once, after a shared countdown.
  R.register('words', {
    title: 'Word Duel', maxPlayers: 8,
    minPlayers: r => (r.screen ? 1 : 2),
    defaults: () => ({ len: 5, hard: false }),
    rows: st => [lenRow(st.len), hardRow(st.hard)],
    set: (st, key, v) => Object.assign({}, st, { [key]: key === 'len' ? +v : v === '1' }),
    describe: st => `${st.len || 5}-letter word${st.hard ? ', hard mode' : ''}`,
    async prepare(r) {
      await W.load();
      const st = r.settings || {};
      return W.create({ seed: seed(), len: st.len || 5, hard: !!st.hard, mode: 'live' });
    },
    start(r, entries, state) {
      r.seats = entries.map(([uid]) => uid);
      r.state = JSON.stringify(state);
      r.startAt = window.Online.now() + 4500;
    },
  });

  // --------------------------------------------------------------- stats
  const blank = () => ({ daily: { played: 0, won: 0, streak: 0, best: 0, lastWin: '', lastPlayed: '', dist: {} }, practice: { played: 0, won: 0, dist: {} } });
  const stats = () => { const s = Object.assign(blank(), BL.store.get('wordsStats', {})); s.daily = Object.assign(blank().daily, s.daily); s.practice = Object.assign(blank().practice, s.practice); return s; };
  const streak = () => { const d = stats().daily, t = dayKey(); return d.lastWin === t || d.lastWin === addDays(t, -1) ? d.streak : 0; };
  // How many guesses it usually takes you. mark: the one you just did.
  function bars(dist, mark) {
    const rows = [1, 2, 3, 4, 5, 6].map(i => [String(i), dist[i] || 0]).concat([['Missed', dist.x || 0]]);
    const top = Math.max(1, ...rows.map(r => r[1]));
    return `<div class="dist" role="img" aria-label="${rows.map(([k, v]) => `${k}: ${v}`).join(', ')}">${rows.map(([k, v]) => `<div><span>${k}</span><i class="${k === String(mark) ? 'me' : ''}" style="width:${Math.round(100 * v / top)}%"></i><b>${v}</b></div>`).join('')}</div>`;
  }
  function recordDaily(key, p) {
    const s = stats(), d = s.daily;
    if (d.lastPlayed === key) return;
    d.lastPlayed = key;
    d.played++;
    if (p.solved) {
      d.won++;
      d.dist[p.guesses.length] = (d.dist[p.guesses.length] || 0) + 1;
      d.streak = d.lastWin === addDays(key, -1) ? d.streak + 1 : 1;
      d.best = Math.max(d.best, d.streak);
      d.lastWin = key;
    } else { d.dist.x = (d.dist.x || 0) + 1; d.streak = 0; }
    BL.store.set('wordsStats', s);
  }
  function recordPractice(p) {
    const s = stats(), d = s.practice, k = p.solved ? p.guesses.length : 'x';
    d.played++;
    if (p.solved) d.won++;
    d.dist[k] = (d.dist[k] || 0) + 1;
    BL.store.set('wordsStats', s);
  }

  // --------------------------------------------------------- on your own
  let api = null;
  function playDaily() {
    const key = dayKey(), saved = BL.store.get('wordsDaily', null);
    api.openSolo('words', {
      state: W.daily(key, prefs().hard), prog: saved && saved.key === key ? saved.prog : null, title: `Word of the day #${W.dailyNumber(key)}`,
      save: p => BL.store.set('wordsDaily', { key, prog: p }),
      done: m => recordDaily(key, m.mine),
      result: m => result(m, 'daily', key),
    });
  }
  function playPractice(fresh) {
    const saved = BL.store.get('wordsPractice', null), p = prefs();
    const keep = !fresh && saved && saved.state && saved.prog && !saved.prog.done;
    const state = keep ? saved.state : W.create({ len: p.len, hard: p.hard, mode: 'practice' });
    api.openSolo('words', {
      state, prog: keep ? saved.prog : null, title: 'Practice',
      save: prog => BL.store.set('wordsPractice', { state, prog }),
      done: m => recordPractice(m.mine),
      result: m => result(m, 'practice'),
    });
  }
  function playLink(code) {
    const o = W.decodeLink(code);
    if (!o) { BL.toast('That word link doesn’t work. Ask them to send it again.'); return; }
    const by = o.n || 'A friend';
    api.openSolo('words', {
      state: W.create({ word: o.w, mode: 'custom', by, hint: o.h, max: o.m }), prog: BL.store.get('wordsLinks', {})[code] || null, title: `${by}’s word`,
      save: p => { const a = BL.store.get('wordsLinks', {}); a[code] = p; const keys = Object.keys(a); if (keys.length > 30) delete a[keys[0]]; BL.store.set('wordsLinks', a); },
      result: m => result(m, 'link'),
    });
  }
  function shareFor(m, kind, key) {
    const s = m.state, p = m.mine, n = p.solved ? p.guesses.length : 'X', map = prefs().contrast ? { g: '🟧', y: '🟦', '.': '⬛' } : { g: '🟩', y: '🟨', '.': '⬛' };
    const grid = p.marks.map(mk => mk.split('').map(x => map[x]).join('')).join('\n');
    if (kind === 'daily') return `Blueline word of the day #${W.dailyNumber(key)}: ${n}/${s.max}${s.hard ? '*' : ''}\n\n${grid}\n\n${site()}`;
    if (kind === 'link') return `${p.solved ? `I got ${s.by}’s word in ${n}/${s.max}!` : `${s.by}’s word beat me.`}\n\n${grid}\n\nMake one for me on Blueline: ${site()}`;
    return `Blueline Word Duel, ${s.len} letters: ${n}/${s.max}${s.hard ? '*' : ''}\n\n${grid}\n\n${site()}`;
  }
  // The panel at the end of a word on your own.
  function result(m, kind, key) {
    const p = m.mine, s = m.state, n = p.guesses.length, days = streak();
    const title = p.solved ? ['How did you know?', 'Two guesses!', 'That was quick', 'Nice', 'Got there', 'Just in time'][Math.min(5, n - 1)] : 'Not this time';
    const text = `${p.solved ? `You got it in ${plural(n, 'guess', 'guesses')}.` : `The word was ${s.word.toUpperCase()}.`}${kind === 'daily' ? ` ${days ? `That’s ${plural(days, 'day')} in a row. ` : ''}There’s a new word tomorrow.` : ''}`;
    const done = { label: 'Done', run: window.BLMatch.leave };
    return {
      win: p.solved || null, title, text, extra: kind === 'link' ? '' : bars(stats()[kind].dist, p.solved ? n : 'Missed'),
      buttons: kind === 'practice' ? [{ label: 'New word', cls: 'primary', run: () => playPractice(true) }, { label: 'Share', run: () => BL.shareText(shareFor(m, kind)) }, done]
        : [{ label: 'Share', cls: 'primary', run: () => BL.shareText(shareFor(m, kind, key)) }, kind === 'link' ? { label: 'Make one', run: makeWord } : null, done].filter(Boolean),
    };
  }

  // -------------------------------------------------- a word for someone else
  function makeWord() {
    BL.openSheet(`
      <h2 id="sheet-title">Make a word</h2>
      <p class="lede">Pick a word and send the link to anyone. They get six guesses.</p>
      <input class="input code" id="mw-word" maxlength="7" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="PIZZA" aria-label="Your word">
      <p class="status-line" id="mw-msg">Any real word with 4 to 7 letters.</p>
      <label class="field"><span>Hint, if you want one</span><input class="input" id="mw-hint" maxlength="60" autocomplete="off" placeholder="Good on a Friday"></label>
      <div class="actions"><button type="button" class="btn primary big" data-a="link">Send the link</button><button type="button" class="btn ghost" data-a="close">Cancel</button></div>
      <p class="small muted">The word is scrambled in the link, so they can’t peek.</p>`, {
      onMount: b => {
        const inp = b.querySelector('#mw-word'), msg = b.querySelector('#mw-msg');
        const say = (cls, t) => { msg.className = `status-line ${cls}`; msg.textContent = t; };
        const check = () => {
          const w = inp.value.toLowerCase().replace(/[^a-z]/g, '');
          if (w.length < 4) { say('', 'Any real word with 4 to 7 letters.'); return null; }
          if (!W.isWord(w)) { say('err', `${w.toUpperCase()} isn’t in the word list. Try another.`); return null; }
          say('ok', `${w.toUpperCase()} works.`);
          return w;
        };
        inp.addEventListener('input', check);
        on(b, '[data-a=link]', () => {
          const w = check(), hint = b.querySelector('#mw-hint').value.trim().slice(0, 60);
          if (!w) { inp.focus(); return; }
          BL.shareText(`I made you a word on Blueline${hint ? ` (hint: ${hint})` : ''}. Can you get it in six? ${site()}#w-${W.encodeLink({ w, n: myName(), h: hint, m: 6 })}`);
        });
        on(b, '[data-a=close]', () => BL.closeSheet());
        inp.focus();
      },
    });
  }

  // -------------------------------------------------------------- the page
  function solo(el, a) {
    api = a;
    if (!W.ready()) {
      el.innerHTML = '<p class="wait-line"><span class="spinner"></span>Loading the words</p>';
      W.load().then(() => api.redraw()).catch(() => { el.innerHTML = '<p class="page-note">The words didn’t load. Check your connection, then open Word Duel again.</p>'; });
      return;
    }
    const p = prefs(), st = stats(), key = dayKey(), days = streak();
    const daily = BL.store.get('wordsDaily', null), today = daily && daily.key === key ? daily.prog : null, prac = BL.store.get('wordsPractice', null);
    const over = !!(today && today.done), going = !!(today && today.guesses.length);
    const sub = over ? (today.solved ? `You got it in ${today.guesses.length}. ${plural(days, 'day')} in a row` : 'You missed it. New word tomorrow') : going ? `${plural(today.guesses.length, 'guess', 'guesses')} in` : days ? `${plural(days, 'day')} in a row. Keep it going` : 'The same word for everyone today';
    el.innerHTML = `
      ${UI.goCard('data-a="daily"', over ? 'Today’s word: done' : going ? 'Finish today’s word' : 'Word of the day', sub, over ? 'done' : 'hot')}
      ${prac && prac.prog && !prac.prog.done && prac.prog.guesses.length ? UI.goCard('data-a="cont"', 'Finish your practice word', `${prac.state.len} letters, ${plural(prac.prog.guesses.length, 'guess', 'guesses')} in`) : ''}
      ${UI.goCard('data-a="make"', 'Make a word for someone', 'Pick any word and send them a link')}
      <section class="card"><h2>Practice</h2><div id="wd-rows">${UI.rows([lenRow(p.len), hardRow(p.hard)])}</div><button type="button" class="btn go" data-a="practice">Give me a word</button></section>
      ${st.daily.played ? `<section class="card"><h2>Your daily words</h2>
        <div class="facts"><div class="fact"><span>Solved</span><b>${Math.round(100 * st.daily.won / st.daily.played)}%</b></div><div class="fact"><span>Days in a row</span><b>${days}</b></div><div class="fact"><span>Best run</span><b>${st.daily.best}</b></div></div>
        ${bars(st.daily.dist)}</section>` : ''}`;
    on(el, '[data-a=daily]', () => { UI.sfx('tap'); playDaily(); });
    on(el, '[data-a=cont]', () => { UI.sfx('tap'); playPractice(false); });
    on(el, '[data-a=make]', () => { UI.sfx('tap'); makeWord(); });
    on(el, '[data-a=practice]', () => { UI.sfx('go'); playPractice(true); });
    UI.onRows(el.querySelector('#wd-rows'), (k, v) => { UI.sfx('tap'); setPrefs({ [k]: k === 'len' ? +v : v === '1' }); });
  }

  window.BLMenus.words = {
    title: 'Word Duel',
    line: 'Everyone gets the same secret word. First to work it out wins.',
    how: `<p>Type a guess. Each letter turns <b>green</b> if it’s in the right spot, <b>yellow</b> if it’s in the word but somewhere else, or <b>gray</b> if it’s not in the word at all.</p>
      <p>You get six guesses. In a room, everyone guesses the same word at the same time, and you can see how close the others are, but not their letters.</p>`,
    look: done => UI.lookSheet({ title: 'Letter colors', get: prefs, set: setPrefs, preview: V.preview, switches: [{ key: 'contrast', label: 'Stronger colors', hint: 'Orange and blue instead of green and yellow. Easier if you’re color blind.' }] }, done),
    lookLabel: 'Letter colors',
    solo,
    openLink(code, a) { api = a; W.load().then(() => playLink(code)).catch(() => BL.toast('The words didn’t load. Check your connection.')); },
  };
})();
