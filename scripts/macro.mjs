// Historique des indicateurs macro (CPI, PPI, chômage, PIB, salaires, ventes, emploi, production…) par devise,
// tiré de l'API publique du calendrier FXStreet (chiffre publié + consensus). Écrit data/macro.json :
// { at, s: { "USD|Consumer Price Index (YoY)": { v: [[date, publié, consensus]], u: unité } } }
// Premier passage : 3 ans d'historique (par tranches d'un mois) ; ensuite les 45 derniers jours une fois par jour.
import { readFile, writeFile } from 'node:fs/promises';
const OUT = new URL('../data/macro.json', import.meta.url);
let old = null; try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
if (old && old.at && Date.now() - new Date(old.at) < 20 * 36e5 && old.full) { console.log('macro : à jour'); process.exit(0); }
const CUR = ['EUR', 'USD', 'GBP', 'CHF', 'AUD', 'CAD', 'NZD'];
const H = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', accept: 'application/json', origin: 'https://www.fxstreet.com', referer: 'https://www.fxstreet.com/' };
const cs = ['US', 'EMU', 'DE', 'UK', 'CH', 'AU', 'CA', 'NZ'].map(c => '&countries=' + c).join('');
const S = old && old.full ? old.s : {};
const full = !(old && old.full);
const now = Date.now(), start = full ? now - 3 * 365 * 864e5 : now - 45 * 864e5;
let n = 0, fails = 0;
for (let t = start; t < now + 864e5; t += 31 * 864e5) {
  const a = new Date(t).toISOString().slice(0, 10), b = new Date(Math.min(t + 31 * 864e5, now + 864e5)).toISOString().slice(0, 10);
  try {
    const r = await fetch(`https://calendar-api.fxstreet.com/en/api/v1/eventDates/${a}T00:00:00Z/${b}T00:00:00Z?volatilities=MEDIUM&volatilities=HIGH${cs}`, { headers: H, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    for (const e of await r.json()) {
      if (!CUR.includes(e.currencyCode) || e.actual == null || !e.dateUtc) continue;
      const k = e.currencyCode + '|' + (e.countryCode === 'DE' ? 'Allemagne : ' : '') + e.name;
      const s = S[k] || (S[k] = { v: [], u: (e.unit === '%' ? '%' : '') + ({ K: 'K', M: 'M', B: 'B', T: 'T' }[e.potency] || ''), vol: e.volatility });
      const d = e.dateUtc.slice(0, 10);
      const row = [d, e.actual, e.consensus ?? null];
      const i = s.v.findIndex(x => x[0] === d);
      if (i >= 0) s.v[i] = row; else s.v.push(row);
      if (e.volatility === 'HIGH') s.vol = 'HIGH';
      n++;
    }
  } catch (err) { fails++; console.warn('macro', a, err.message); }
  await new Promise(r => setTimeout(r, 400));
}
for (const s of Object.values(S)) s.v.sort((x, y) => x[0].localeCompare(y[0]));
if (n === 0 && fails) { console.log('macro : échec'); process.exit(0); }
await writeFile(OUT, JSON.stringify({ at: new Date().toISOString(), full: true, src: 'https://www.fxstreet.com/economic-calendar', s: S }));
console.log('macro :', Object.keys(S).length, 'séries,', n, 'publications', fails ? `(${fails} tranches en échec)` : '');
