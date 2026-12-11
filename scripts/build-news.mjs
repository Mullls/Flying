// Archive des news Forex pour l'entraînement : Google News (recherche datée after:/before:), semaine par semaine depuis 2012.
// Chaque passage complète au plus MAX semaines manquantes (les plus récentes d'abord), puis s'arrête.
// Sortie : data/bt/news/AAAA.json = { "AAAA-MM-JJ" (lundi): [[ts, titre, source, url, groupe], ...] }, data/bt/news/state.json.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const DIR = new URL('../data/bt/news/', import.meta.url);
await mkdir(DIR, { recursive: true });
const MAX = +(process.env.MAX_WEEKS || 90), PER = 35;
const UA = { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36' };
// Trois recherches par semaine pour couvrir toutes les devises.
const Q = {
  A: '(ECB OR eurozone OR "euro dollar" OR "Federal Reserve" OR Fed OR FOMC OR "US dollar" OR "nonfarm payrolls") (currency OR rates OR inflation OR forex)',
  B: '("Bank of England" OR sterling OR pound OR SNB OR "Swiss franc" OR "Bank of Japan" OR yen) (currency OR rates OR inflation OR forex)',
  C: '(RBA OR "Australian dollar" OR "Bank of Canada" OR "Canadian dollar" OR loonie OR RBNZ OR "New Zealand dollar" OR kiwi OR oil) (currency OR rates OR inflation OR forex)',
  W: '(war OR sanctions OR election OR geopolitical OR crisis OR summit) (markets OR economy)',
};
const decode = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).trim();
const tag = (x, n) => { const m = x.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`, 'i')); return m ? decode(m[1]) : ''; };
const ymd = t => new Date(t).toISOString().slice(0, 10);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function search(q, a, b) {
  const url = 'https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q=' + encodeURIComponent(`${q} after:${a} before:${b}`);
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
      if (r.status === 429 || r.status >= 500) { await sleep(5000 * (k + 1)); continue; }
      if (!r.ok) return null;
      const x = await r.text();
      return [...x.matchAll(/<item>[\s\S]*?<\/item>/gi)].map(m => m[0]).map(it => {
        let t = tag(it, 'title'), s = tag(it, 'source'); const u = tag(it, 'link'), d = Date.parse(tag(it, 'pubDate'));
        const mm = t.match(/^(.*) - ([^-]{2,60})$/); if (mm) { t = mm[1]; s = s || mm[2]; }
        return { t, s, u, d };
      }).filter(n => n.t && n.u && !isNaN(n.d));
    } catch { await sleep(3000); }
  }
  return null;
}
const files = {};
const load = async y => files[y] ??= JSON.parse(await readFile(new URL(y + '.json', DIR), 'utf8').catch(() => '{}'));
// Lundis depuis 2012, du plus récent au plus ancien (la semaine en cours est refaite à chaque passage).
const weeks = [];
let m = new Date('2012-01-02T00:00:00Z').getTime();
while (m < Date.now()) { weeks.push(m); m += 7 * 864e5; }
weeks.reverse();
let done = 0, empty = 0, fails = 0;
for (const w of weeks) {
  const key = ymd(w), y = key.slice(0, 4), f = await load(y);
  const cur = w + 7 * 864e5 > Date.now() - 864e5; // semaine en cours ou toute récente : on rafraîchit
  if (f[key] && !cur) continue;
  if (done >= MAX) break;
  const a = ymd(w - 864e5), b = ymd(w + 7 * 864e5); // after: est exclusif
  const out = [], seen = new Set();
  let ok = true;
  for (const [g, q] of Object.entries(Q)) {
    const r = await search(q, a, b); await sleep(1200);
    if (!r) { ok = false; fails++; continue; }
    for (const n of r.filter(n => n.d >= w && n.d < w + 7 * 864e5).sort((p, q2) => q2.d - p.d).slice(0, PER)) {
      const k = n.t.toLowerCase().slice(0, 80); if (seen.has(k)) continue; seen.add(k);
      out.push([Math.round(n.d / 1000), n.t, n.s, n.u, g]);
    }
  }
  if (!ok && !out.length) { if (fails > 12) break; continue; }
  if (!out.length) empty++;
  f[key] = out.sort((p, q2) => p[0] - q2[0]);
  done++;
  if (done % 10 === 0) console.log(key, out.length, 'news');
}
for (const [y, f] of Object.entries(files)) await writeFile(new URL(y + '.json', DIR), JSON.stringify(f));
// État : semaines couvertes par année (pour la page).
const st = {};
for (const y of Object.keys(files)) { const f = files[y]; st[y] = { weeks: Object.keys(f).length, news: Object.values(f).reduce((s, a) => s + a.length, 0) }; }
const old = JSON.parse(await readFile(new URL('state.json', DIR), 'utf8').catch(() => '{}'));
await writeFile(new URL('state.json', DIR), JSON.stringify({ ...old, ...st, updated: new Date().toISOString() }));
console.log('semaines traitées', done, 'vides', empty, 'échecs', fails, JSON.stringify(st));
