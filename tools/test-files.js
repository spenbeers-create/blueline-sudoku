// Is everything there that the app needs? Every script and style the page asks for has to
// exist and be saved for offline use, and the version numbers have to match.
// Run: node tools/test-files.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  FAIL', m); } };
const walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const strip = f => f.replace(/^\.\//, '').replace(/[?#].*$/, '');
const local = f => f && !/^(https?:|data:|#|\/\/)/.test(f);

const sw = read('sw.js'), html = read('index.html');
const shell = [...sw.match(/SHELL = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => strip(m[1])).filter(Boolean);
const page = [...html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(local).map(strip).filter(Boolean);
// Workers and anything else a script opens by name.
const files = walk('js').concat(walk('css'));
const named = files.filter(f => f.endsWith('.js')).flatMap(f => [...read(f).matchAll(/new Worker\('([^']+)'/g)].map(m => strip(m[1])));

ok(new Set(shell).size === shell.length, 'nothing is on the offline list twice');
for (const f of shell) ok(fs.existsSync(path.join(root, f)), `offline list: ${f} is missing`);
for (const f of page) ok(fs.existsSync(path.join(root, f)), `index.html: ${f} is missing`);
for (const f of page.concat(named)) ok(shell.includes(f), `${f} isn't saved for offline use`);
for (const f of files) ok(page.includes(f) || named.includes(f) || read('js/engine.js').includes(f), `${f} isn't used by the page`);
const v = (sw.match(/VERSION = 'blueline-([\d.]+)'/) || [])[1], a = (read('js/app.js').match(/VERSION = '([\d.]+)'/) || [])[1];
ok(v && v === a, `sw.js (${v}) and app.js (${a}) have the same version`);
const man = JSON.parse(read('manifest.webmanifest'));
for (const i of man.icons) ok(fs.existsSync(path.join(root, strip(i.src))), `manifest: ${i.src} is missing`);
console.log(fails ? `${fails} failure(s)` : `All file checks passed (${shell.length} files, version ${v})`);
process.exit(fails ? 1 : 0);
