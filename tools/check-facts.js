// Looks up every story in Stop the Press on Wikipedia and prints the sentences that back it
// up, for a person to read. Needs the internet. It asks for many pages at once and waits
// when told to. A few stories (Oklahoma, the mouse, Psycho) were checked elsewhere. Run: node tools/check-facts.js [file to keep the pages in]
const fs = require('fs'), F = require('../js/games/press-data.js'), keep = process.argv[2];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pages = keep && fs.existsSync(keep) ? JSON.parse(fs.readFileSync(keep, 'utf8')) : {};
const plain = t => t.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '')
  .replace(/\[\[(?:[^\]|]*\|)?([^\]|]*)\]\]/g, '$1').replace(/\{\{(?:convert|cvt)\|([^|}]*)\|([^|}]*)[^}]*\}\}/g, '$1 $2')
  .replace(/\{\{[^{}]*\}\}/g, '').replace(/'{2,}/g, '').replace(/&nbsp;/g, ' ');

async function load(titles) {
  const ask = { action: 'query', format: 'json', formatversion: '2', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: titles.join('|') };
  let more = {};
  while (more) {
    const r = await fetch('https://en.wikipedia.org/w/api.php', { method: 'POST', headers: { 'User-Agent': 'fact-check-script/1.0' }, body: new URLSearchParams(Object.assign({}, ask, more)) });
    if (!r.ok) { const wait = (+r.headers.get('retry-after') || 20) + 1; console.error(`${r.status}, waiting ${wait}s`); await sleep(wait * 1000); continue; }
    const j = await r.json(), to = {};
    for (const x of [].concat(j.query.normalized || [], j.query.redirects || [])) to[x.from] = x.to;
    for (const t of titles) {
      let n = t;
      for (let k = 0; k < 4 && to[n]; k++) n = to[n];
      const p = j.query.pages.find(x => x.title === n);
      if (p && p.missing) pages[t] = '';
      if (p && p.revisions) pages[t] = plain(p.revisions[0].slots.main.content);
    }
    more = j.continue || null;
    await sleep(2500);
  }
}
(async () => {
  const need = [...new Set(F.map(f => f.page))].filter(t => !(t in pages));
  while (need.length) {
    await load(need.splice(0, 20));
    if (keep) fs.writeFileSync(keep, JSON.stringify(pages));
  }
  F.forEach((f, i) => {
    const text = pages[f.page], re = new RegExp(f.find, 'i'), words = [f.a, ...f.alt].map(x => x.toLowerCase());
    const key = f.q.toLowerCase().match(/[a-z0-9]{4,}/g) || [];
    const best = (text || '').split(/(?<=[.!?])\s+|\n+/).filter(x => re.test(x)).map(x => { const l = x.toLowerCase(); return [x, (words.some(w => l.includes(w)) ? 3 : 0) + key.filter(k => l.includes(k)).length]; }).sort((a, b) => b[1] - a[1])[0];
    console.log(`${i} ${f.a} << ${f.q.slice(0, 48)}\n   ${best ? best[0].slice(0, 210) : text ? 'NOT FOUND' : 'NO PAGE: ' + f.page}`);
  });
})();
