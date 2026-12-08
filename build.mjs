// Builds the publishable site into docs/ (what GitHub Pages serves).
// The gift (private/gift.*) and its texts go into docs/g.json, loaded only when the button is pressed.
// The ticket PDF is not here at all: it stays on Google Drive, shared only with her account.
//
//   node build.mjs              refuses texts still marked RASCUNHO
//   node build.mjs --rascunho   allows them (for testing only)
//   node build.mjs --out dir    write somewhere else
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync } from 'node:fs';

const args = process.argv.slice(2);
const OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : 'docs';
const DRAFTS_OK = args.includes('--rascunho');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---- texts ----
const raw = JSON.parse(readFileSync('private/textos.json', 'utf8'));
const drafts = [];
function clean(obj, path) {
  for (const k in obj) {
    if (k.startsWith('_')) { delete obj[k]; continue; }
    if (typeof obj[k] === 'object') { clean(obj[k], path + k + '.'); continue; }
    let v = String(obj[k]).replace(/^FACTO\s*·\s*/, '');
    if (/RASCUNHO/.test(v)) { drafts.push(path + k); v = v.replace(/^RASCUNHO\s*·\s*/, ''); }
    obj[k] = v;
  }
}
clean(raw, '');
if (drafts.length && !DRAFTS_OK) {
  console.error('\nAinda há textos marcados como RASCUNHO em private/textos.json:\n  ' + drafts.join('\n  ') + '\nReescreve-os (e apaga a palavra RASCUNHO) antes de publicar.\n');
  process.exit(1);
}

if (!drafts.includes('presente.link_bilhetes') && !/^https:\/\/drive\.google\.com\//.test(raw.presente.link_bilhetes)) {
  console.error('presente.link_bilhetes tem de ser um link https://drive.google.com/… (partilhado como "Restrito", só com o email dela).'); process.exit(1);
}

// ---- write ----
mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) rmSync(`${OUT}/${f}`, { recursive: true }); // empty it, keep the folder
let html = readFileSync('src/index.html', 'utf8');
html = html.replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in raw.entrada)) throw new Error('texto em falta: entrada.' + k); return esc(raw.entrada[k]); });
writeFileSync(`${OUT}/index.html`, html);
cpSync('src/shell.css', `${OUT}/shell.css`);
cpSync('src/shell.js', `${OUT}/shell.js`);
cpSync('src/fonts', `${OUT}/fonts`, { recursive: true });
writeFileSync(`${OUT}/robots.txt`, 'User-agent: *\nDisallow: /\n');
writeFileSync(`${OUT}/.nojekyll`, '');

const gift = JSON.stringify({
  css: readFileSync('private/gift.css', 'utf8'),
  html: readFileSync('private/gift.html', 'utf8'),
  js: readFileSync('private/gift.js', 'utf8'),
  t: raw.presente,
});
writeFileSync(`${OUT}/g.json`, gift);

// ---- self-check: the entrance must not give the surprise away before the button is pressed ----
for (const f of ['index.html', 'shell.js', 'shell.css']) {
  const s = readFileSync(`${OUT}/${f}`, 'utf8');
  for (const leak of ['OVO', 'Soleil', 'C-6', 'C-7', 'Bock', '2027']) if (s.includes(leak)) { console.error(`ERRO: "${leak}" aparece no ficheiro público ${f}.`); process.exit(1); }
}
console.log(`Pronto: ${OUT}/${drafts.length ? `\nAVISO: ${drafts.length} textos ainda são rascunho.` : ''}`);
