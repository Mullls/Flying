// Projections de taux de la Fed (Summary of Economic Projections, « dot plot ») via FRED : médiane, fourchette et tendance centrale.
// Écrit data/cbinfo.json. Rafraîchi au plus toutes les 12 h.
import { readFile, writeFile } from 'node:fs/promises';
const OUT = new URL('../data/cbinfo.json', import.meta.url);
let old = null; try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
if (old && old.at && Date.now() - new Date(old.at) < 12 * 36e5) console.log('cbinfo : à jour');
else {
const S = { med: 'FEDTARMD', hi: 'FEDTARRH', lo: 'FEDTARRL', cth: 'FEDTARCTH', ctl: 'FEDTARCTL', lrmed: 'FEDTARMDLR', lrhi: 'FEDTARRHLR', lrlo: 'FEDTARRLLR' };
const sep = {};
for (const [k, id] of Object.entries(S)) {
  try {
    const r = await fetch(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}`, { headers: { 'User-Agent': 'Mozilla/5.0 Flying' } });
    if (!r.ok) throw new Error(r.status);
    const rows = (await r.text()).trim().split('\n').slice(1).map(l => l.split(',')).filter(x => x[1] && x[1] !== '.');
    sep[k] = rows.map(([d, v]) => [d.slice(0, 4), +v]);
  } catch (e) { console.warn('FRED', id, e.message); }
}
const out = { at: new Date().toISOString(), fed: sep.med && sep.med.length ? { ...sep, src: 'https://fred.stlouisfed.org/series/FEDTARMD', page: 'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm' } : old?.fed || null };
await writeFile(OUT, JSON.stringify(out));
console.log('cbinfo : projections Fed', out.fed ? out.fed.med.map(x => x.join(':')).join(' ') : 'indisponibles');
}
