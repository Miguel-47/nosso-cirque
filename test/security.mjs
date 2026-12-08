// Checks a built site (local or the live GitHub Pages URL): no ticket file on it, nothing given away before the button.
// Usage: node test/security.mjs <url>
const [base] = process.argv.slice(2);
const url = base.endsWith('/') ? base : base + '/';
let failed = 0;
const check = (name, ok, extra = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); if (!ok) failed++; };
const get = async (p) => { const r = await fetch(url + p, { cache: 'no-store' }); return { status: r.status, text: await r.text() }; };

const SURPRISE = ['OVO', 'Soleil', 'C-6', 'C-7', 'Bock', '2027', 'drive.google'];
for (const f of ['', 'shell.js', 'shell.css']) {
  const s = (await get(f)).text;
  check(`entrance ${f || 'index.html'} gives nothing away`, !SURPRISE.some((k) => s.includes(k)), SURPRISE.filter((k) => s.includes(k)).join(','));
}
const g = (await get('g.json')).text;
check('gift points to the Drive link and contains no PDF', g.includes('https://drive.google.com/') && !g.includes('%PDF'));
for (const p of ['bilhetes.pdf', 'b.bin', 'private/bilhetes.pdf', 'private/textos.json', 'Compra%20TicketLine.pdf', 'textos.json'])
  check(`no file at /${p}`, (await get(p)).status === 404);
check('robots.txt disallows everything', /Disallow:\s*\/\s*$/m.test((await get('robots.txt')).text));
check('page asks not to be indexed', /noindex/.test((await get('')).text));

// the Drive file must refuse visitors who are not signed in with access
const link = JSON.parse(g).t.link_bilhetes, id = link.match(/\/d\/([^/]+)/)[1];
const dl = await fetch(`https://drive.google.com/uc?export=download&id=${id}`, { redirect: 'follow' });
const body = new Uint8Array(await dl.arrayBuffer());
const isPdf = new TextDecoder().decode(body.subarray(0, 5)) === '%PDF-';
check('Drive does not hand the PDF to an anonymous visitor', !isPdf, `HTTP ${dl.status}, ${dl.headers.get('content-type')}`);

console.log(failed ? `\n${failed} FAILED` : '\nall checks passed');
process.exit(failed ? 1 : 0);
