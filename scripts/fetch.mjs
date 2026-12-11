// Récupère les données gratuites et écrit data/data.json. Node 20+, aucune dépendance.
import { readFile, writeFile } from 'node:fs/promises';

const CUR = ['EUR', 'USD', 'GBP', 'CHF', 'AUD', 'CAD', 'NZD'];
const UA = { 'user-agent': 'Mozilla/5.0 (terminal-forex personal dashboard)' };
const OUT = new URL('../data/data.json', import.meta.url);
const HIST = new URL('../data/history.json', import.meta.url);

// --- Statistiques de surprise -------------------------------------------
// Aucune source gratuite ne publie la fourchette des économistes (haut/bas).
// On l'estime à partir de l'historique de l'indicateur : écarts passés entre
// le chiffre publié et la prévision. L'historique se construit au fil des semaines.
const MULT = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 };
function num(v) {
  const m = String(v || '').trim().match(/^([+-]?\d+(?:\.\d+)?)\s*(%|K|M|B|T)?$/i);
  if (!m) return null;
  const u = (m[2] || '').toUpperCase();
  return { v: parseFloat(m[1]) * (MULT[u] || 1), u, dec: (m[1].split('.')[1] || '').length };
}
function fmt(x, u, dec) {
  const v = x / (MULT[u] || 1);
  return v.toFixed(dec) + u;
}
const q = (arr, p) => { const a = [...arr].sort((x, y) => x - y); const i = (a.length - 1) * p; const lo = Math.floor(i); return a[lo] + (a[Math.ceil(i)] - a[lo]) * (i - lo); };
function stats(ev, hist) {
  const f = num(ev.f);
  const past = (hist[ev.c + '|' + ev.t] || []).filter(h => h.d < ev.d).slice(-24);
  const devs = past.map(h => { const a = num(h.a), ff = num(h.f); return a && ff ? { dv: a.v - ff.v, step: Math.pow(10, -Math.max(a.dec, ff.dec)) * (MULT[a.u] || 1) } : null; }).filter(Boolean);
  if (devs.length < 4) return { n: devs.length };
  const tol = devs[0].step / 2;
  const up = devs.filter(x => x.dv > tol).length, dn = devs.filter(x => x.dv < -tol).length;
  const out = { n: devs.length, sp: Math.round(100 * (up + dn) / devs.length), up: Math.round(100 * up / devs.length), dn: Math.round(100 * dn / devs.length) };
  if (f) { const ds = devs.map(x => x.dv); out.lo = fmt(f.v + q(ds, 0.1), f.u, f.dec); out.hi = fmt(f.v + q(ds, 0.9), f.u, f.dec); }
  return out;
}


const NEWS_FEEDS = [
  { src: 'FXStreet', url: 'https://www.fxstreet.com/rss/news' },
  { src: 'FXStreet Analyses', url: 'https://www.fxstreet.com/rss/analysis' },
  { src: 'Investing.com', url: 'https://www.investing.com/rss/news_1.rss' },
  { src: 'FXEmpire', url: 'https://www.fxempire.com/api/v1/en/articles/rss/news' },
  { src: 'investingLive', url: 'https://investinglive.com/feed/news' },
];
// Google News : une recherche par devise (les titres sont ensuite rattachés à cette devise).
const GN = {
  EUR: '"EUR/USD" OR ECB OR Lagarde OR "eurozone" OR "euro zone"', USD: '"US dollar" OR Fed OR FOMC', GBP: '"GBP/USD" OR "Bank of England" OR sterling',
  CHF: '"Swiss franc" OR SNB', AUD: '"AUD/USD" OR RBA OR "Australian dollar"', CAD: '"USD/CAD" OR "Bank of Canada" OR "Canadian dollar"',
  NZD: '"NZD/USD" OR RBNZ OR "New Zealand dollar"',
};
for (const [c, qq] of Object.entries(GN))
  NEWS_FEEDS.push({ src: 'Google News', c, url: 'https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q=' + encodeURIComponent(qq + ' when:2d') });
// Flux officiels des banques centrales. Un flux en panne n'arrête pas le reste.
const CB_FEEDS = [
  { c: 'EUR', url: 'https://www.ecb.europa.eu/rss/press.html' },
  { c: 'USD', url: 'https://www.federalreserve.gov/feeds/press_all.xml' },
  { c: 'GBP', url: 'https://www.bankofengland.co.uk/rss/news' },
  { c: 'CHF', url: 'https://www.snb.ch/public/en/rss/pressrel' },
  { c: 'AUD', url: 'https://www.rba.gov.au/rss/rss-cb-media-releases.xml' },
  { c: 'CAD', url: 'https://www.bankofcanada.ca/content_type/press-releases/feed/' },
  { c: 'NZD', url: 'https://www.rbnz.govt.nz/feeds/news' },
];

const sources = [];

// --- Réaction du prix ---------------------------------------------------
// Bougies 5 min gratuites (Yahoo Finance). Pour chaque devise on suit une paire
// contre le dollar; pour l'USD, l'indice dollar (DXY).
const PX = { EUR: ['EURUSD=X', 1, 'EUR/USD'], GBP: ['GBPUSD=X', 1, 'GBP/USD'], AUD: ['AUDUSD=X', 1, 'AUD/USD'],
  NZD: ['NZDUSD=X', 1, 'NZD/USD'], CAD: ['USDCAD=X', -1, 'USD/CAD'], CHF: ['USDCHF=X', -1, 'USD/CHF'], USD: ['DX-Y.NYB', 1, 'Indice dollar'] };
const bars = {};
async function loadPrices() {
  for (const [c, [sym]] of Object.entries(PX)) {
    const t = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=5m&range=5d`, 'Prix ' + c);
    try {
      const r = JSON.parse(t).chart.result[0], cl = r.indicators.quote[0].close;
      bars[c] = r.timestamp.map((ts, i) => [ts * 1000, cl[i]]).filter(b => b[1] != null);
    } catch { bars[c] = []; }
  }
}
// Variation en % sur 30 min après l'heure donnée, exprimée pour la devise (positif = la devise monte).
function reaction(c, iso, mins = 30) {
  const b = bars[c]; if (!b?.length || !iso) return null;
  const t0 = new Date(iso).getTime(), i0 = b.findIndex(x => x[0] >= t0 - 5 * 6e4);
  if (i0 < 0) return null;
  const base = b[i0][1];
  let i1 = b.findIndex(x => x[0] >= t0 + mins * 6e4);
  const partial = i1 < 0; if (partial) i1 = b.length - 1;
  if (i1 <= i0) return null;
  const v = (b[i1][1] / base - 1) * 100 * PX[c][1];
  return { c, pair: PX[c][2], v: Math.round(v * 100) / 100, m: Math.round((b[i1][0] - b[i0][0]) / 6e4), partial: partial || undefined };
}
async function get(url, label) {
  try {
    const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const t = await r.text();
    sources.push({ label, ok: true });
    return t;
  } catch (e) {
    sources.push({ label, ok: false, err: String(e.message || e) });
    console.warn('échec', label, url, e.message);
    return null;
  }
}

const decode = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).trim();
const tag = (x, n) => { const m = x.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`, 'i')); return m ? decode(m[1]) : ''; };

function parseFeed(xml) {
  const items = [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)].map(m => m[0]);
  return items.map(it => {
    let link = tag(it, 'link');
    if (!link) { const m = it.match(/<link[^>]*href="([^"]+)"/i); link = m ? m[1] : ''; }
    const d = tag(it, 'pubDate') || tag(it, 'dc:date') || tag(it, 'published') || tag(it, 'updated');
    const dt = new Date(d);
    return { t: tag(it, 'title'), u: link, d: isNaN(dt) ? null : dt.toISOString() };
  }).filter(x => x.t && /^https?:\/\//.test(x.u));
}

async function main() {
  // Calendrier ForexFactory (semaine en cours; la semaine suivante si le flux existe)
  let events = [];
  for (const [label, url] of [['Calendrier (semaine)', 'https://nfs.faireconomy.media/ff_calendar_thisweek.json'],
                              ['Calendrier (semaine suivante)', 'https://nfs.faireconomy.media/ff_calendar_nextweek.json']]) {
    const t = await get(url, label);
    if (!t) continue;
    try {
      for (const e of JSON.parse(t)) {
        if (!CUR.includes(e.country)) continue;
        events.push({ d: e.date, c: e.country, i: e.impact, t: e.title, f: e.forecast || '', p: e.previous || '', a: e.actual || '' });
      }
    } catch { sources.at(-1).ok = false; sources.at(-1).err = 'JSON invalide'; }
  }
  // Historique : on garde chaque publication pour les stats. Le flux gratuit ne donne pas
  // le chiffre publié; on le déduit du « précédent » de la publication suivante du même
  // indicateur (peut différer un peu si le chiffre a été révisé).
  let hist = {};
  try { hist = JSON.parse(await readFile(HIST, 'utf8')); } catch {}
  for (const e of events) {
    if (!num(e.f) && !num(e.p)) continue;
    const k = e.c + '|' + e.t, list = hist[k] || (hist[k] = []);
    const cur = list.find(h => h.d === e.d);
    if (cur) Object.assign(cur, { f: e.f || cur.f, p: e.p || cur.p, a: e.a || cur.a || '' });
    else list.push({ d: e.d, f: e.f, p: e.p, a: e.a || '' });
  }
  for (const list of Object.values(hist)) {
    list.sort((x, y) => x.d.localeCompare(y.d));
    for (let i = 0; i < list.length - 1; i++) if (!list[i].a && list[i + 1].p) { list[i].a = list[i + 1].p; list[i].inf = 1; }
    if (list.length > 40) list.splice(0, list.length - 40);
  }
  await writeFile(HIST, JSON.stringify(hist));
  const seen = new Set();
  events = events.filter(e => { const k = e.d + e.c + e.t; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => new Date(a.d) - new Date(b.d));
  for (const e of events) {
    e.q = num(e.f) || num(e.p) || num(e.a) ? 1 : 0;   // 1 = quantitatif, 0 = qualitatif
    e.u = 'https://www.forexfactory.com/calendar?day=' + new Date(e.d).toLocaleString('en-US', { month: 'short', timeZone: 'America/New_York' }).toLowerCase() + new Date(e.d).toLocaleString('en-US', { day: 'numeric', timeZone: 'America/New_York' }) + '.' + new Date(e.d).toLocaleString('en-US', { year: 'numeric', timeZone: 'America/New_York' });
    if (e.q) Object.assign(e, { st: stats(e, hist) });
  }

  let news = [];
  for (const f of NEWS_FEEDS) {
    const x = await get(f.url, f.src + (f.c ? ' ' + f.c : ''));
    if (x) news.push(...parseFeed(x).slice(0, f.c ? 15 : 40).map(n => {
      // Google News met la source à la fin du titre : « Titre - Reuters »
      const m = f.c && n.t.match(/^(.*) - ([^-]{2,40})$/);
      return m ? { ...n, t: m[1], s: m[2], c: [f.c] } : { ...n, s: f.src, ...(f.c ? { c: [f.c] } : {}) };
    }));
  }
  const nseen = new Set();
  news = news.filter(n => { const k = n.t.toLowerCase(); if (nseen.has(k)) { const o = news.find(x => x.t.toLowerCase() === k); if (o && n.c) o.c = [...new Set([...(o.c || []), ...n.c])]; return false; } nseen.add(k); return true; }).sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 200);

  await loadPrices();
  const KW = { EUR: /\b(euro|ecb|eur\/|\/eur|german|germany|lagarde|eurozone)\b/i, USD: /\b(us dollar|usd|fed|federal reserve|fomc|dollar|treasury|powell|nfp|cpi)\b/i, GBP: /\b(pound|sterling|gbp|boe|bailey|uk|britain|british)\b/i, CHF: /\b(swiss|snb|franc|chf)\b/i, AUD: /\b(australian|australia|aud|rba|aussie)\b/i, CAD: /\b(canadian|canada|cad|boc|loonie)\b/i, NZD: /\b(nzd|rbnz|new zealand|kiwi)\b/i };
  for (const n of news) {
    const cs = [...new Set([...(n.c || []), ...CUR.filter(c => KW[c].test(n.t))])];
    const rx = cs.map(c => reaction(c, n.d)).filter(Boolean);
    if (rx.length) n.rx = rx;
  }
  for (const e of events) if (e.i === 'High' || e.i === 'Medium') { const r = reaction(e.c, e.d); if (r) e.rx = r; }

  const cb = {};
  for (const f of CB_FEEDS) {
    const x = await get(f.url, 'Banque centrale ' + f.c);
    cb[f.c] = x ? parseFeed(x).sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 6) : [];
  }

  // Si une source échoue, on garde ses anciennes données plutôt que d'afficher du vide.
  let old = null;
  try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
  if (old) {
    if (!events.length && old.events) events = old.events;
    if (!news.length && old.news) news = old.news;
    for (const c of CUR) if (!cb[c].length && old.cb?.[c]) cb[c] = old.cb[c];
  }

  const body = { events, news, cb };
  if (old && JSON.stringify({ events: old.events, news: old.news, cb: old.cb }) === JSON.stringify(body)) {
    console.log('Aucun changement.');
    return;
  }
  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), sources, ...body }));
  console.log(`OK : ${events.length} événements, ${news.length} news.`);
}
main();
