// Fourchettes de consensus (Consensus Range) d'Econoday, publiées gratuitement sur les pages calendrier de CME Group.
// Étape 1 : repérer comment le calendrier CME liste les événements (le résultat est écrit dans data/ranges.json → diag).
import { readFile, writeFile } from 'node:fs/promises';
const OUT = new URL('../data/ranges.json', import.meta.url);
let old = {}; try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
if (old.diagAt && Date.now() - new Date(old.diagAt) < 6 * 36e5 && !process.argv.includes('--force')) process.exit(0);
const H = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'accept-language': 'en-US,en;q=0.9', accept: 'text/html,application/json' };
const diag = [];
async function look(u) {
  try {
    const r = await fetch(u, { headers: H, signal: AbortSignal.timeout(20000) });
    const t = await r.text();
    const urls = [...new Set([...t.matchAll(/["'(]((?:https?:\/\/[^"' )]+|\/[^"' )]+)(?:\.json|ssfajax|\/api\/|econoday)[^"' )]*)/g)].map(m => m[1]))].slice(0, 40);
    diag.push({ u, st: r.status, len: t.length, urls, head: t.replace(/\s+/g, ' ').slice(0, 300), range: (t.match(/Consensus Range[\s\S]{0,400}/) || [''])[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 200) });
    return { t, urls };
  } catch (e) { diag.push({ u, err: String(e.message || e) }); return { t: '', urls: [] }; }
}
const cal = await look('https://www.cmegroup.com/education/events/economic-releases-calendar.html');
const ev = await look('https://www.cmegroup.com/education/events/econoday/2025/12/feed678136.html');
for (const u of [...cal.urls, ...ev.urls].filter(u => /\.json/.test(u)).slice(0, 4)) {
  const full = u.startsWith('/') ? 'https://www.cmegroup.com' + u : u;
  try { const r = await fetch(full, { headers: H, signal: AbortSignal.timeout(20000) }); const t = await r.text(); diag.push({ u: full, st: r.status, len: t.length, head: t.slice(0, 1500) }); } catch (e) { diag.push({ u: full, err: String(e.message || e) }); }
}
await writeFile(OUT, JSON.stringify({ ...old, diagAt: new Date().toISOString(), diag }, null, 1));
console.log('Fourchettes CME : diagnostic', diag.map(d => d.st || d.err).join(' '));
