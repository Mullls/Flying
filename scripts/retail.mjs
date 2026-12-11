// Statistiques « Retail » (petits traders non déclarés du COT CFTC) : position, extrêmes sur 3 ans,
// comportement passé et ce qui a suivi les extrêmes. Aucun réseau : lit data/bt/cot.json, data/data.json et les prix d1.
import { readFile, writeFile } from 'node:fs/promises';
const rd = async f => { try { return JSON.parse(await readFile(new URL('../data/' + f, import.meta.url), 'utf8')); } catch { return null; } };
const bt = await rd('bt/cot.json') || {};
const live = (await rd('data.json') || {}).cot || {};
const CUR = ['EUR', 'GBP', 'CHF', 'AUD', 'CAD', 'NZD', 'USD'];
// Prix de chaque devise contre dollar (USD = moyenne inverse des 6 paires).
const PAIR = { EUR: ['EURUSD', 1], GBP: ['GBPUSD', 1], AUD: ['AUDUSD', 1], NZD: ['NZDUSD', 1], CAD: ['USDCAD', -1], CHF: ['USDCHF', -1] };
const px = {};
for (const [c, [p]] of Object.entries(PAIR)) {
  const a = await rd(`bt/px-${p}-d1.json`) || [];
  px[c] = new Map(a.map(r => [new Date(r[0] * 1000).toISOString().slice(0, 10), r[4]]));
}
const close = (c, d) => { // dernier cours connu à la date d (ou avant, 5 jours max)
  const f = (k, dd) => { for (let i = 0; i < 6; i++) { const t = new Date(Date.parse(dd) - i * 864e5).toISOString().slice(0, 10); if (px[k].has(t)) return px[k].get(t); } return null; };
  if (c === 'USD') { let s = 0, n = 0; for (const k of Object.keys(PAIR)) { const v = f(k, d); if (v) { s += Math.log(v) * PAIR[k][1]; n++; } } return n === 6 ? Math.exp(-s / 6) : null; }
  const v = f(c, d); return v == null ? null : (PAIR[c][1] > 0 ? v : 1 / v);
};
const add = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const out = { c: {} };
for (const c of CUR) {
  // Série hebdo : date, retail net, fonds spéculatifs net, OI.
  const m = new Map((bt[c] || []).map(r => [r[0], { d: r[0], nr: r[4], lm: r[3], oi: r[5] }]));
  for (const r of live[c] || []) m.set(r.d, { d: r.d, nr: r.nr[0] - r.nr[1], lm: r.lm[0] - r.lm[1], oi: r.oi, L: r.nr[0], S: r.nr[1] });
  const s = [...m.values()].sort((a, b) => a.d.localeCompare(b.d));
  if (s.length < 160) continue;
  const ix = i => { const w = s.slice(Math.max(0, i - 155), i + 1).map(x => x.nr); const lo = Math.min(...w), hi = Math.max(...w); return hi > lo ? Math.round(100 * (s[i].nr - lo) / (hi - lo)) : 50; };
  for (let i = 155; i < s.length; i++) s[i].ix = ix(i);
  const last = s.at(-1), prev = s.at(-2), m4 = s.at(-5);
  let streak = 0; for (let i = s.length - 1; i > 0; i--) { const dlt = Math.sign(s[i].nr - s[i - 1].nr); if (!dlt) break; if (!streak) streak = dlt; else if (Math.sign(streak) === dlt) streak += dlt; else break; }
  // Comportement : semaines où les retails achètent pendant que la devise baisse (ou l'inverse).
  let contra = 0, tot = 0;
  // Ce qui a suivi les extrêmes (indice ≥ 80 / ≤ 20) : variation de la devise sur 4 semaines.
  const ext = { hi: [], lo: [] };
  for (let i = 156; i < s.length; i++) {
    const p0 = close(c, s[i - 1].d), p1 = close(c, s[i].d);
    if (p0 && p1) { const dn = s[i].nr - s[i - 1].nr, r = p1 / p0 - 1; if (dn && Math.abs(r) > 1e-4) { tot++; if (Math.sign(dn) !== Math.sign(r)) contra++; } }
    const f = close(c, add(s[i].d, 28)); if (!p1 || !f || add(s[i].d, 28) > last.d) continue;
    const r4 = 100 * (f / p1 - 1);
    if (s[i].ix >= 80) ext.hi.push(r4); else if (s[i].ix <= 20) ext.lo.push(r4);
  }
  const st = a => a.length ? { n: a.length, dn: Math.round(100 * a.filter(x => x < 0).length / a.length), up: Math.round(100 * a.filter(x => x > 0).length / a.length), avg: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) } : null;
  out.c[c] = {
    d: last.d, net: last.nr, ch1: last.nr - prev.nr, ch4: last.nr - m4.nr, pl: last.L != null ? Math.round(100 * last.L / ((last.L + last.S) || 1)) : null,
    lm: last.lm, lm1: last.lm - prev.lm, ix: last.ix, ix4: s.at(-5).ix, streak,
    oiPct: +(100 * Math.abs(last.nr) / (last.oi || 1)).toFixed(1),
    h: s.slice(-52).map(x => [x.d, x.nr, x.lm]),
    contra: tot ? Math.round(100 * contra / tot) : null, weeks: tot, since: s[156] ? s[156].d.slice(0, 4) : null,
    hi: st(ext.hi), lo: st(ext.lo),
  };
}
await writeFile(new URL('../data/retail.json', import.meta.url), JSON.stringify(out));
console.log('retail', Object.entries(out.c).map(([c, v]) => `${c} ix${v.ix} contra${v.contra}% hi${JSON.stringify(v.hi)} lo${JSON.stringify(v.lo)}`).join('\n'));

// Projections de la Fed pour les fiches banques centrales (page Forex).
try { await import('./cbinfo.mjs'); } catch (e) { console.warn('cbinfo', e.message); }
