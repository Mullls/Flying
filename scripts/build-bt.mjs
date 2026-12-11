// Construit l'historique pour l'onglet Entraînement (backtesting) : prix, données éco, COT.
// Lancé chaque semaine par .github/workflows/backtest-data.yml. Les échecs sont tolérés et listés.
import { writeFile, mkdir } from 'node:fs/promises';
const OUT = new URL('../data/bt/', import.meta.url);
await mkdir(OUT, { recursive: true });
const UA = { 'user-agent': 'Mozilla/5.0 (terminal-forex personal dashboard)' };
const log = [];
async function get(url) {
  try { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.text(); }
  catch (e) { log.push({ url, err: String(e.message || e) }); return null; }
}
const ORD = ['EUR', 'GBP', 'AUD', 'NZD', 'USD', 'CAD', 'CHF'];
const pairs = []; for (let i = 0; i < ORD.length; i++) for (let j = i + 1; j < ORD.length; j++) pairs.push(ORD[i] + ORD[j]);

// --- Prix (Yahoo Finance) : journalier sur 15 ans, horaire sur 2 ans ---
const px = {};
for (const p of pairs) {
  px[p] = {};
  for (const [k, iv, rg] of [['d1', '1d', '15y'], ['h1', '60m', '730d']]) {
    const t = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${p}=X?interval=${iv}&range=${rg}`);
    try {
      const r = JSON.parse(t).chart.result[0], q = r.indicators.quote[0], dec = p.includes('JPY') ? 3 : 5;
      const rows = r.timestamp.map((ts, i) => [ts, q.open[i], q.high[i], q.low[i], q.close[i]]).filter(x => x.slice(1).every(v => v != null && v > 0))
        .map(x => [x[0], ...x.slice(1).map(v => +v.toFixed(dec))]);
      await writeFile(new URL(`px-${p}-${k}.json`, OUT), JSON.stringify(rows));
      px[p][k] = rows.length;
    } catch { px[p][k] = 0; }
  }
}

// --- Données économiques (FRED, téléchargement CSV public) ---
// lag = délai approximatif (jours après la fin de la période) avant publication : on ne montre
// une valeur qu'une fois ce délai passé, pour ne jamais voir une donnée « du futur ».
const S = [
  ['USD', 'CPIAUCSL', 'Inflation (CPI) sur 1 an', 'yoy', 12, 'M'], ['USD', 'PAYEMS', 'Emplois créés (NFP), milliers', 'diff', 5, 'M'],
  ['USD', 'UNRATE', 'Taux de chômage', 'lvl', 5, 'M'], ['USD', 'FEDFUNDS', 'Taux directeur (Fed funds)', 'lvl', 1, 'M'],
  ['USD', 'RSAFS', 'Ventes au détail sur 1 mois', 'mom', 15, 'M'], ['USD', 'GDPC1', 'PIB sur 1 trimestre (annualisé)', 'qoqa', 30, 'Q'],
  ['EUR', 'CP0000EZ19M086NEST', 'Inflation (HICP) sur 1 an', 'yoy', 1, 'M'], ['EUR', 'LRHUTTTTEZM156S', 'Taux de chômage', 'lvl', 32, 'M'],
  ['EUR', 'ECBDFR', 'Taux de dépôt BCE', 'lvl', 0, 'D'], ['EUR', 'CLVMEURSCAB1GQEA19', 'PIB sur 1 trimestre', 'qoq', 30, 'Q'],
  ['GBP', 'GBRCPIALLMINMEI', 'Inflation (CPI) sur 1 an', 'yoy', 17, 'M'], ['GBP', 'LRHUTTTTGBM156S', 'Taux de chômage', 'lvl', 45, 'M'],
  ['GBP', 'IUDSOIA', 'Taux SONIA', 'lvl', 1, 'D'],
  ['CHF', 'CHECPIALLMINMEI', 'Inflation (CPI) sur 1 an', 'yoy', 5, 'M'], ['CHF', 'IRSTCI01CHM156N', 'Taux court', 'lvl', 1, 'M'],
  ['AUD', 'AUSCPIALLQINMEI', 'Inflation (CPI) sur 1 an', 'yoy', 28, 'Q'], ['AUD', 'LRHUTTTTAUM156S', 'Taux de chômage', 'lvl', 16, 'M'],
  ['AUD', 'IRSTCI01AUM156N', 'Taux court', 'lvl', 1, 'M'],
  ['CAD', 'CANCPIALLMINMEI', 'Inflation (CPI) sur 1 an', 'yoy', 18, 'M'], ['CAD', 'LRHUTTTTCAM156S', 'Taux de chômage', 'lvl', 7, 'M'],
  ['CAD', 'IRSTCI01CAM156N', 'Taux court', 'lvl', 1, 'M'],
  ['NZD', 'NZLCPIALLQINMEI', 'Inflation (CPI) sur 1 an', 'yoy', 18, 'Q'], ['NZD', 'LRHUTTTTNZQ156S', 'Taux de chômage', 'lvl', 35, 'Q'],
  ['NZD', 'IRSTCI01NZM156N', 'Taux court', 'lvl', 1, 'M'],
];
const eco = {}; const ecoOk = [];
for (const [c, id, label, tr, lag, fq] of S) {
  const t = await get(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=2008-01-01`);
  if (!t) continue;
  const rows = t.trim().split('\n').slice(1).map(l => l.split(',')).filter(x => x[1] && x[1] !== '.').map(x => [x[0], +x[1]]).filter(x => !isNaN(x[1]));
  if (!rows.length) { log.push({ url: id, err: 'vide' }); continue; }
  const per = fq === 'Q' ? 3 : 1, yo = fq === 'Q' ? 4 : 12;
  let vals = rows.map((r, i) => {
    let v = r[1];
    if (tr === 'yoy') v = i >= yo ? (r[1] / rows[i - yo][1] - 1) * 100 : null;
    else if (tr === 'mom' || tr === 'qoq') v = i >= 1 ? (r[1] / rows[i - 1][1] - 1) * 100 : null;
    else if (tr === 'qoqa') v = i >= 1 ? (Math.pow(r[1] / rows[i - 1][1], 4) - 1) * 100 : null;
    else if (tr === 'diff') v = i >= 1 ? r[1] - rows[i - 1][1] : null;
    if (v == null) return null;
    // date de publication estimée = fin de période + délai
    const d = new Date(r[0] + 'T00:00:00Z');
    if (fq !== 'D') d.setUTCMonth(d.getUTCMonth() + per);
    d.setUTCDate(d.getUTCDate() + lag);
    return [r[0], d.toISOString().slice(0, 10), +v.toFixed(tr === 'diff' ? 0 : 2)];
  }).filter(Boolean);
  if (fq === 'D') { // on réduit les séries quotidiennes à un point par changement
    vals = vals.filter((v, i) => i === 0 || v[2] !== vals[i - 1][2]);
  }
  (eco[c] || (eco[c] = [])).push({ id, label, unit: tr === 'diff' ? 'k' : '%', lag, vals });
  ecoOk.push(id);
}
await writeFile(new URL('eco.json', OUT), JSON.stringify(eco));

// --- COT historique (CFTC TFF) : visible seulement à partir du vendredi de publication ---
const COT = { EUR: '099741', GBP: '096742', CHF: '092741', AUD: '232741', CAD: '090741', NZD: '112741', USD: '098662' };
const cot = {};
for (const [c, code] of Object.entries(COT)) {
  const t = await get(`https://publicreporting.cftc.gov/resource/gpe5-46if.json?$limit=2000&$order=report_date_as_yyyy_mm_dd%20ASC&$where=` + encodeURIComponent(`cftc_contract_market_code='${code}' AND report_date_as_yyyy_mm_dd>'2010-01-01'`));
  try {
    const n = v => +v || 0;
    cot[c] = JSON.parse(t).map(r => { const d = r.report_date_as_yyyy_mm_dd.slice(0, 10), pub = new Date(d + 'T00:00:00Z'); pub.setUTCDate(pub.getUTCDate() + 3);
      return [d, pub.toISOString().slice(0, 10), n(r.asset_mgr_positions_long) - n(r.asset_mgr_positions_short), n(r.lev_money_positions_long) - n(r.lev_money_positions_short), n(r.nonrept_positions_long_all) - n(r.nonrept_positions_short_all), n(r.open_interest_all)]; });
  } catch { cot[c] = []; }
}
await writeFile(new URL('cot.json', OUT), JSON.stringify(cot));

await writeFile(new URL('manifest.json', OUT), JSON.stringify({ updated: new Date().toISOString(), px, eco: ecoOk, cot: Object.fromEntries(Object.entries(cot).map(([k, v]) => [k, v.length])), errors: log }, null, 1));
console.log('Prix', JSON.stringify(px)); console.log('Éco OK', ecoOk.length, '/', S.length); console.log('Erreurs', JSON.stringify(log));
