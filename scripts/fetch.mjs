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
  { src: 'Financial Juice', url: 'https://www.financialjuice.com/feed.ashx?xy=rss' },
  { src: 'Myfxbook', url: 'https://www.myfxbook.com/rss/latest-forex-news' },
];
// Monde et géopolitique (pas lié à une devise précise).
const WORLD_FEEDS = [
  { src: 'Google News Monde', url: 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en' },
  { src: 'Google News Géopolitique', url: 'https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q=' + encodeURIComponent('(geopolitics OR sanctions OR tariffs OR war OR election OR earthquake OR summit) when:1d') },
  { src: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { src: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
];
// Mots qui signalent une actu majeure susceptible de faire bouger tout le marché.
const MAJOR = /(^breaking\b|^urgent\b|\binvasion\b|\binvades\b|declares? war|missile (strike|attack)s?|nuclear (strike|attack|test)|(?<![\d.])[6-9](\.\d)?[- ]magnitude|magnitude [6-9]|\btsunami\b|\bcoup\b|assassinat\w*|terror\w* attack|emergency (rate )?cut|(fx|currency|yen) intervention|\bintervenes\b|sovereign default|bank run|tariffs? (on|hike)|sanctions? on|\bceasefire\b|martial law|\bimpeach\w*|(president|prime minister|chancellor|governor|chair) resigns|snap election|government shutdown|cyberattack)/i;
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
  NZD: ['NZDUSD=X', 1, 'NZD/USD'], CAD: ['USDCAD=X', -1, 'USD/CAD'], CHF: ['USDCHF=X', -1, 'USD/CHF'], USD: ['DX-Y.NYB', 1, 'Indice dollar'],
  STK: ['ES=F', 1, 'S&P 500 (contrat à terme)'], CRY: ['BTC-USD', 1, 'Bitcoin'], CAC: ['^FCHI', 1, 'CAC 40'] };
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
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).trim();
const tag = (x, n) => { const m = x.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`, 'i')); return m ? decode(m[1]) : ''; };

function parseFeed(xml) {
  const items = [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)].map(m => m[0]);
  return items.map(it => {
    let link = tag(it, 'link');
    if (!link) { const m = it.match(/<link[^>]*href="([^"]+)"/i); link = m ? m[1] : ''; }
    const d = tag(it, 'pubDate') || tag(it, 'dc:date') || tag(it, 'published') || tag(it, 'updated');
    const dt = new Date(d);
    // Résumé court tiré du flux (description / summary), quand il apporte plus que le titre.
    const t = tag(it, 'title');
    let x = (tag(it, 'description') || tag(it, 'summary') || tag(it, 'content:encoded') || tag(it, 'content')).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    if (x && (x.length < 40 || x.toLowerCase().startsWith(t.toLowerCase().slice(0, 60)) || /news\.google\./.test(link))) x = '';
    if (x.length > 420) x = x.slice(0, 400).replace(/\s+\S*$/, '') + '…';
    return { t, u: link, d: isNaN(dt) ? null : dt.toISOString(), ...(x ? { x } : {}) };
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
  // Au-delà de la semaine en cours : calendrier du mois (data/calmonth.json, scripts/calmonth.mjs, mis à jour chaque matin).
  try { const { execFileSync } = await import('node:child_process'); console.log(execFileSync(process.execPath, [new URL('./macro.mjs', import.meta.url).pathname], { encoding: 'utf8', timeout: 150000 }).trim()); } catch (e) { console.warn('macro', e.message); }
  try { const { execFileSync } = await import('node:child_process'); console.log(execFileSync(process.execPath, [new URL('./calmonth.mjs', import.meta.url).pathname], { encoding: 'utf8', timeout: 120000 }).trim()); } catch (e) { console.warn('calmonth', e.message); }
  try {
    const cm = JSON.parse(await readFile(new URL('../data/calmonth.json', import.meta.url), 'utf8'));
    const lastW = events.reduce((m, e) => Math.max(m, +new Date(e.d)), 0);
    let n = 0;
    for (const e of cm.events || []) if (CUR.includes(e.c) && +new Date(e.d) > Math.max(lastW, Date.now() - 864e5) + 6e4) { events.push({ ...e, a: '' }); n++; }
    sources.push({ label: 'Calendrier du mois (' + (cm.src || '?') + (cm.at ? ', ' + cm.at.slice(0, 10) : '') + ')', ok: !!cm.ok || n > 0, ...(cm.ok ? {} : { err: cm.err || 'pas encore récupéré' }), url: { 'Investing.com': 'https://www.investing.com/economic-calendar/', FXStreet: 'https://www.fxstreet.com/economic-calendar', Nasdaq: 'https://www.nasdaq.com/market-activity/economic-calendar' }[cm.src] || 'https://www.forexfactory.com/calendar?month=this' });
  } catch { sources.push({ label: 'Calendrier du mois', ok: false, err: 'pas encore récupéré' }); }
  // Chiffre publié (« actual ») : le flux ForexFactory ne le donne pas. On essaie le flux RSS public
  // du calendrier Myfxbook et on rapproche par devise + heure.
  {
    // On récupère les chiffres déjà trouvés lors des passages précédents (archive).
    try { const prev = JSON.parse(await readFile(new URL('../data/archive.json', import.meta.url), 'utf8'));
      const m = new Map(prev.filter(e => e.a).map(e => [e.d + '|' + e.c + '|' + e.t, e.a]));
      for (const e of events) if (!e.a && m.has(e.d + '|' + e.c + '|' + e.t)) e.a = m.get(e.d + '|' + e.c + '|' + e.t); } catch {}
    // Chiffres publiés via l'API publique du calendrier FXStreet (3 derniers jours), rapprochés par devise + heure
    // + même prévision ou même précédent que ForexFactory.
    try {
      const from = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10), to = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
      const cs = ['US', 'EMU', 'DE', 'FR', 'IT', 'ES', 'UK', 'CH', 'AU', 'CA', 'NZ'].map(c => '&countries=' + c).join('');
      const r = await fetch(`https://calendar-api.fxstreet.com/en/api/v1/eventDates/${from}T00:00:00Z/${to}T00:00:00Z?volatilities=NONE&volatilities=LOW&volatilities=MEDIUM&volatilities=HIGH${cs}`,
        { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', accept: 'application/json', origin: 'https://www.fxstreet.com', referer: 'https://www.fxstreet.com/' }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const fx = (await r.json()).filter(e => e.actual != null && e.dateUtc && CUR.includes(e.currencyCode));
      const fv = (v, e) => (Math.round(v * 1000) / 1000) + ({ K: 'K', M: 'M', B: 'B', T: 'T' }[e.potency] || '') + (e.unit === '%' ? '%' : '');
      const nv = s => { const m = String(s || '').replace(/,/g, '').match(/^\s*([+-]?\d*\.?\d+)\s*([KMBT%]?)/i); return m ? [+m[1], m[2].toUpperCase()] : null; };
      const eqv = (a, b) => { const x = nv(a), y = nv(b); return !!x && !!y && Math.abs(x[0] - y[0]) < 1e-9 && x[1] === y[1]; };
      const wds = t => new Set(String(t).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2));
      let n = 0;
      for (const e of events) {
        if (!(e.f || e.p)) continue;
        const t = +new Date(e.d);
        const sc = fx.filter(x => x.currencyCode === e.c && Math.abs(+new Date(x.dateUtc) - t) < 12e4).map(x => {
          const fc = x.consensus != null ? fv(x.consensus, x) : '', pv = x.previous != null ? fv(x.previous, x) : '', rv = x.revised != null ? fv(x.revised, x) : '';
          const okF = e.f && fc && eqv(e.f, fc), okP = e.p && (eqv(e.p, pv) || (rv && eqv(e.p, rv)));
          const w1 = wds(e.t), w2 = wds(x.name); let c = 0; for (const w of w1) if (w2.has(w)) c++;
          return { x, s: (okF ? 4 : 0) + (okP ? 2 : 0) + Math.min(c, 3) * 0.5, need: okF || okP };
        }).filter(o => o.need).sort((a, b) => b.s - a.s);
        if (sc.length && (sc.length === 1 || sc[0].s > sc[1].s)) {
          const x = sc[0].x;
          if (!e.a) { e.a = fv(x.actual, x); n++; }
          // Révision du chiffre précédent (FXStreet : previous = chiffre d'origine, revised = chiffre révisé).
          if (x.revised != null && x.previous != null && Math.abs(x.revised - x.previous) > 1e-9) e.rv = [fv(x.previous, x), fv(x.revised, x)];
        }
      }
      sources.push({ label: 'Chiffres publiés (FXStreet)', ok: true, url: 'https://www.fxstreet.com/economic-calendar' });
      console.log('Chiffres publiés FXStreet :', n, 'rapprochés sur', fx.length, 'publiés');
    } catch (err) { sources.push({ label: 'Chiffres publiés (FXStreet)', ok: false, err: String(err.message || err) }); }
    const x = await get('https://www.myfxbook.com/rss/forex-economic-calendar-events', 'Chiffres publiés (Myfxbook)');
    if (x) {
      const items = [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => m[1]);
      if (items[0]) console.log('Exemple Myfxbook :', items[0].replace(/\s+/g, ' ').slice(0, 700));
      let n = 0; const found = new Map();
      const CTRY = [['United States', 'USD'], ['Euro Area', 'EUR'], ['European Union', 'EUR'], ['Germany', 'EUR'], ['France', 'EUR'], ['Italy', 'EUR'], ['Spain', 'EUR'],
        ['United Kingdom', 'GBP'], ['Switzerland', 'CHF'], ['Australia', 'AUD'], ['Canada', 'CAD'], ['New Zealand', 'NZD']];
      const ent = t => t.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
      for (const it of items) {
        let title = tag(it, 'title'); const d = new Date(tag(it, 'pubDate'));
        const raw = ent((it.match(/<description>([\s\S]*?)<\/description>/) || [])[1] || '');
        const tds = [...raw.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
        const act = tds[4] || '';
        const ct = CTRY.find(([n]) => title.startsWith(n));
        if (!act || !ct || isNaN(d)) continue;
        if (!n) console.log('Exemple avec chiffre :', title, d.toISOString(), JSON.stringify(tds));
        title = title.slice(ct[0].length).trim();
        const am = [null, act], cm = [null, ct[1]];
        const cands = events.filter(e => e.c === cm[1] && Math.abs(new Date(e.d) - d) < 6e4 * 2 && !e.a && (e.f || e.p));
        const norm = t => t.toLowerCase().replace(/inflation rate|consumer price index/g, 'cpi').replace(/\bmom\b/g, 'm/m').replace(/\byoy\b/g, 'y/y').replace(/[^a-z0-9/ ]/g, ' ').split(/\s+/).filter(w => w.length > 1);
        const tw = new Set(norm(title));
        // Règles strictes pour ne jamais afficher un mauvais chiffre :
        // même période (m/m, y/y, q/q…), au moins 2 mots en commun, meilleur score unique, valeur plausible.
        const per = w => w.filter(x => /^(m\/m|y\/y|q\/q|3m\/3m)$/.test(x)).sort().join();
        const ADJ = /^(french|german|italian|spanish|swiss|british|australian|canadian|final|prelim|flash|revised|sa|nsa)$/;
        // Tous les mots importants du titre ForexFactory doivent se retrouver dans le titre Myfxbook.
        const fits = e => { const w = norm(e.t); return per(w) === per([...tw]) && w.filter(x => !ADJ.test(x) && !/^(m\/m|y\/y|q\/q|3m\/3m)$/.test(x)).every(x => tw.has(x)); };
        for (const e of cands.filter(fits)) {
          const a = parseFloat(act.replace(/[^0-9.+-]/g, '')), f = parseFloat(e.f), pv = parseFloat(e.p);
          const sameUnit = /%/.test(act) === /%/.test(e.f || e.p || '') && (act.match(/[KMBT]$/i) || [''])[0].toUpperCase() === ((e.f || e.p || '').match(/[KMBT]$/i) || [''])[0].toUpperCase();
          const ref = !isNaN(f) ? f : pv, spread = Math.max(Math.abs((isNaN(f) ? pv : f) - (isNaN(pv) ? f : pv)), Math.abs(ref) * 0.5, 0.5);
          if (!sameUnit || isNaN(a) || isNaN(ref) || Math.abs(a - ref) > 4 * spread) continue;
          const v = act.replace(/(NZ\$|A\$|C\$|US\$|CHF|[£$€¥])/g, '').replace(/\s+/g, '');
          (found.get(e) || found.set(e, new Set()).get(e)).add(v);
        }
      }
      // On n'affiche un chiffre que si toutes les correspondances trouvées donnent la même valeur.
      for (const [e, vs] of found) if (vs.size === 1 && !e.a) { e.a = [...vs][0]; n++; }
      console.log('Chiffres publiés rapprochés :', n, 'sur', items.length, 'éléments');
    }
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
  // Archive : on garde tous les événements passés pour la vue mensuelle.
  const ARCH = new URL('../data/archive.json', import.meta.url);
  let arch = [];
  try { arch = JSON.parse(await readFile(ARCH, 'utf8')); } catch {}
  { const key = e => e.d + '|' + e.c + '|' + e.t, m = new Map(arch.map(e => [key(e), e]));
    for (const e of events) m.set(key(e), { d: e.d, c: e.c, i: e.i, t: e.t, f: e.f, p: e.p, ...(e.a ? { a: e.a } : {}) });
    const lim = new Date(Date.now() - 400 * 864e5).toISOString();
    arch = [...m.values()].filter(e => new Date(e.d).toISOString() > lim).sort((x, y) => new Date(x.d) - new Date(y.d));
    await writeFile(ARCH, JSON.stringify(arch)); }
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
    const rx = [...cs, 'STK', 'CRY'].map(c => reaction(c, n.d)).filter(Boolean);
    if (rx.length) n.rx = rx;
  }
  for (const e of events) if (e.i === 'High' || e.i === 'Medium') { const r = reaction(e.c, e.d); if (r) e.rx = r; }

  // --- COT (CFTC, rapport « Traders in Financial Futures », gratuit, hebdomadaire) ---
  const COT_CODES = { EUR: '099741', GBP: '096742', CHF: '092741', AUD: '232741', CAD: '090741', NZD: '112741', USD: '098662' };
  const cot = {};
  {
    const codes = Object.values(COT_CODES).map(c => `'${c}'`).join(',');
    const url = 'https://publicreporting.cftc.gov/resource/gpe5-46if.json?$limit=400&$order=report_date_as_yyyy_mm_dd%20DESC&$where=' + encodeURIComponent(`cftc_contract_market_code in(${codes})`);
    const t = await get(url, 'COT (CFTC)');
    try {
      const rows = JSON.parse(t);
      const n = v => +v || 0;
      for (const [c, code] of Object.entries(COT_CODES)) {
        cot[c] = rows.filter(r => r.cftc_contract_market_code === code).slice(0, 26).map(r => ({
          d: r.report_date_as_yyyy_mm_dd.slice(0, 10), oi: n(r.open_interest_all),
          am: [n(r.asset_mgr_positions_long), n(r.asset_mgr_positions_short)],       // gérants d'actifs (institutionnels)
          lm: [n(r.lev_money_positions_long), n(r.lev_money_positions_short)],       // fonds spéculatifs
          dl: [n(r.dealer_positions_long_all), n(r.dealer_positions_short_all)],     // banques / dealers
          nr: [n(r.nonrept_positions_long_all), n(r.nonrept_positions_short_all)],   // petits porteurs
        }));
      }
    } catch (e) { console.warn('COT illisible', e.message); }
  }

  // --- Sentiment des particuliers (Myfxbook Community Outlook, page publique) ---
  const sentiment = {};
  {
    const t = await get('https://www.myfxbook.com/community/outlook', 'Sentiment (Myfxbook)');
    if (t) {
      for (const m of t.matchAll(/<a[^>]*symbol[^>]*>\s*([A-Z]{6})\s*<\/a>[\s\S]{0,1500}?(\d{1,3})\s*%[\s\S]{0,400}?(\d{1,3})\s*%/g)) {
        const sym = m[1];
        if (!CUR.includes(sym.slice(0, 3)) || !CUR.includes(sym.slice(3))) continue;
        if (!sentiment[sym]) sentiment[sym] = { short: +m[2], long: +m[3] };
      }
      if (!Object.keys(sentiment).length) { sources.at(-1).ok = false; sources.at(-1).err = 'page illisible'; }
    }
  }

  // --- DMI / ADX (14) sur les paires, en journalier et en 4 heures ---
  const ORD = ['EUR', 'GBP', 'AUD', 'NZD', 'USD', 'CAD', 'CHF'];
  const pairs = []; for (let i = 0; i < ORD.length; i++) for (let j = i + 1; j < ORD.length; j++) pairs.push(ORD[i] + ORD[j]);
  function dmi(H, L, C, n = 14) {
    if (C.length < n * 3) return null;
    let tr = 0, pd = 0, md = 0, adx = null; const dxs = [];
    let sTR = 0, sP = 0, sM = 0;
    for (let i = 1; i < C.length; i++) {
      const up = H[i] - H[i - 1], dn = L[i - 1] - L[i];
      const p = up > dn && up > 0 ? up : 0, m = dn > up && dn > 0 ? dn : 0;
      const t = Math.max(H[i] - L[i], Math.abs(H[i] - C[i - 1]), Math.abs(L[i] - C[i - 1]));
      if (i <= n) { sTR += t; sP += p; sM += m; if (i < n) continue; }
      else { sTR = sTR - sTR / n + t; sP = sP - sP / n + p; sM = sM - sM / n + m; }
      const pdi = 100 * sP / sTR, mdi = 100 * sM / sTR, dx = 100 * Math.abs(pdi - mdi) / (pdi + mdi || 1);
      dxs.push(dx); pd = pdi; md = mdi;
      if (dxs.length === n) adx = dxs.reduce((a, b) => a + b) / n; else if (dxs.length > n) adx = (adx * (n - 1) + dx) / n;
    }
    return adx == null ? null : { adx: +adx.toFixed(1), pdi: +pd.toFixed(1), mdi: +md.toFixed(1) };
  }
  const tech = {};
  for (const p of pairs) {
    const out = {};
    for (const [k, iv, rg, grp] of [['d1', '1d', '1y', 1], ['h4', '60m', '2mo', 4]]) {
      const t = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${p}=X?interval=${iv}&range=${rg}`, 'DMI ' + p + ' ' + k);
      try {
        const r = JSON.parse(t).chart.result[0], q = r.indicators.quote[0];
        let H = [], L = [], C = [];
        r.timestamp.forEach((_, i) => { if (q.close[i] != null && q.high[i] != null) { H.push(q.high[i]); L.push(q.low[i]); C.push(q.close[i]); } });
        if (grp > 1) { const h = [], l = [], c = []; for (let i = 0; i + grp <= C.length; i += grp) { h.push(Math.max(...H.slice(i, i + grp))); l.push(Math.min(...L.slice(i, i + grp))); c.push(C[i + grp - 1]); } H = h; L = l; C = c; }
        out[k] = dmi(H, L, C); out.px = C.at(-1);
        if (k === 'd1' && C.length > 6) { out.ch1 = +((C.at(-1) / C.at(-2) - 1) * 100).toFixed(3); out.ch5 = +((C.at(-1) / C.at(-6) - 1) * 100).toFixed(3);
          const chN = n => C.length > n ? +((C.at(-1) / C.at(-1 - n) - 1) * 100).toFixed(3) : null;
          out.ch21 = chN(21); out.ch63 = chN(63); out.ch250 = +((C.at(-1) / C[0] - 1) * 100).toFixed(3); }
      } catch { out[k] = null; }
    }
    tech[p] = out;
  }
  // On ne garde dans la liste des sources qu'une ligne de synthèse pour le DMI.
  const dmiSrc = sources.filter(s => s.label.startsWith('DMI '));
  for (const s of dmiSrc) sources.splice(sources.indexOf(s), 1);
  sources.push({ label: 'DMI (Yahoo Finance)', ok: dmiSrc.some(s => s.ok), err: dmiSrc.every(s => s.ok) ? undefined : `${dmiSrc.filter(s => !s.ok).length} requêtes en échec` });

  // --- Monde / géopolitique ---
  let world = [];
  for (const f of WORLD_FEEDS) {
    const x = await get(f.url, f.src);
    if (x) world.push(...parseFeed(x).slice(0, 40).map(n => { const m = /google/i.test(f.src) && n.t.match(/^(.*) - ([^-]{2,40})$/); return m ? { ...n, t: m[1], s: m[2] } : { ...n, s: f.src }; }));
  }
  const NOISE = /\b(nba|nfl|nhl|mlb|fifa|world cup|premier league|champions league|lakers|olympic|tennis|golf|f1|grand prix|oscars?|grammys?|celebrity|royal family|harry|meghan|kardashian|recipe|tomatoes)\b/i;
  world = world.filter(n => !NOISE.test(n.t));
  { const k = new Set(); world = world.filter(n => !k.has(n.t.toLowerCase()) && k.add(n.t.toLowerCase())).sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 120); }
  const WKW = {
    EUR: /\b(euro|europe\w*|eu|ecb|lagarde|german\w*|berlin|merz|france|french|paris|macron|ital\w*|spain|spanish|ukrain\w*|russia\w*|putin|nato|brussels)\b/i,
    USD: /\b(u\.?s\.?|united states|america\w*|trump|white house|washington|congress|senate|house|fed|powell|pentagon|shutdown|treasury|tariffs?)\b/i,
    GBP: /\b(uk|britain|british|england|london|starmer|reeves|boe|scotland)\b/i,
    CHF: /\b(swiss|switzerland|snb|war|missile|strike|attack\w*|invasion|nuclear|terror\w*|iran\w*|israel\w*|gaza|hezbollah|hormuz|conflict|escalat\w*|ceasefire|coup)\b/i,
    AUD: /\b(australia\w*|sydney|canberra|china|chinese|beijing|xi|iron ore|rba)\b/i,
    NZD: /\b(new zealand|wellington|auckland|china|chinese|beijing|xi|dairy|rbnz)\b/i,
    CAD: /\b(canada|canadian|ottawa|carney|oil|crude|opec\w*|brent|hormuz|pipeline)\b/i,
    STK: /\b(stocks?|wall street|s&p|nasdaq|dow|equit\w*|shares|tariffs?|ai|tech|earnings|recession|shutdown|markets?)\b/i,
    CRY: /\b(bitcoin|btc|crypto\w*|ethereum|stablecoins?|blockchain)\b/i,
  };
  for (const n of world) n.rx = [...Object.keys(WKW).filter(k => WKW[k].test(n.t)), 'CAC'].map(c => reaction(c, n.d)).filter(Boolean);

  // --- Actus majeures + alerte push (ntfy) ---
  const day = Date.now() - 864e5;
  const majors = [...news, ...world].filter(n => n.d && new Date(n.d).getTime() > day && (MAJOR.test(n.t) || (n.s === 'Financial Juice' && /^(\*|!|breaking)/i.test(n.t))));
  // Dédoublonnage : une actu majeure qui reprend, dans l'heure, une actu majeure déjà vue (autre source) n'est pas retenue.
  let majHist = [];
  try { majHist = JSON.parse(await readFile(new URL('../data/majors.json', import.meta.url), 'utf8')); } catch {}
  {
    const MSW = new Set('that this with from have will were been says said after over into than more about amid what when their they them also could would should just your other some there which while being under news live update updates breaking financialjuice reuters report reports according first last week year years today latest again through still'.split(' '));
    const MSY = { quake: 'earthquake', ceasefire: 'truce', cyberattack: 'cyber', hack: 'cyber', hacked: 'cyber', hacker: 'cyber' };
    const nw = w => { w = w.replace(/[’']s$/, '').replace(/^['’]|['’]$/g, ''); if (w.length > 4 && /[^s]s$/.test(w)) w = w.slice(0, -1); return MSY[w] || w; };
    const kw = t => { const o = new Map(); for (const m of String(t).replace(/^FinancialJuice:\s*/i, '').matchAll(/[A-Za-z][A-Za-z'’-]{3,}/g)) { const w = nw(m[0].toLowerCase()); if (w.length >= 4 && !MSW.has(w)) o.set(w, (o.get(w) || 0) | (/^[A-Z]/.test(m[0]) ? 1 : 0)); } return o; };
    const same = (a, b) => { const x = kw(a.t), y = kw(b.t); let c = 0, p = 0; for (const [w, f] of x) if (y.has(w)) { c++; if (f | y.get(w)) p++; } const m = Math.min(x.size, y.size); return m > 0 && c >= 2 && (c / m >= 0.5 || p >= 2 || (c >= 3 && c / m >= 0.3)); };
    const histU = new Set(majHist.map(h => h.u));
    const kept = majHist.map(h => ({ t: h.t, u: h.u, ts: new Date(h.d).getTime() }));
    const out = [];
    for (const n of majors.slice().sort((a, b) => new Date(a.d) - new Date(b.d))) {
      const ts = new Date(n.d).getTime();
      if (!histU.has(n.u) && kept.some(k => k.u !== n.u && Math.abs(ts - k.ts) < 36e5 && same(k, n))) { console.log('Majeure en doublon ignorée :', n.s, '|', n.t); continue; }
      out.push(n); if (!histU.has(n.u)) kept.push({ t: n.t, u: n.u, ts });
    }
    majors.length = 0; majors.push(...out);
  }
  for (const n of majors) n.major = 1;
  let sent = [];
  try { sent = JSON.parse(await readFile(new URL('../data/alerts.json', import.meta.url), 'utf8')); } catch {}
  const topic = process.env.NTFY_TOPIC;
  console.log('Alertes push :', topic ? 'activées' : 'non configurées (secret NTFY_TOPIC absent)');
  if (topic && !sent.includes('ntfy-test')) {
    try { const r = await fetch('https://ntfy.sh/' + topic, { method: 'POST', body: 'Les alertes du Terminal Forex sont activées. Tu recevras ici les actus majeures.', headers: { Title: 'Terminal Forex', Tags: 'white_check_mark' } }); console.log('Notification de test :', r.status); sent.push('ntfy-test'); } catch (e) { console.warn('ntfy test', e.message); }
  }
  const fresh = majors.filter(n => !sent.includes(n.u) && new Date(n.d).getTime() > Date.now() - 3 * 36e5);
  if (topic && sent.length) for (const n of fresh.slice(0, 5)) {
    try {
      await fetch('https://ntfy.sh/' + topic, { method: 'POST', body: n.t, headers: { Title: 'Actu majeure · ' + (n.s || ''), Click: n.u, Priority: 'high', Tags: 'rotating_light' } });
    } catch (e) { console.warn('ntfy', e.message); }
  }
  // Au tout premier passage on ne fait que mémoriser, pour ne pas envoyer d'un coup les actus déjà sorties.
  sent = [...new Set([...fresh.map(n => n.u), ...majors.map(n => n.u), ...sent])].slice(0, 500);
  if (topic && !sent.includes('ntfy-test')) sent.push('ntfy-test');
  if (!sent.length) sent = ['init'];
  await writeFile(new URL('../data/alerts.json', import.meta.url), JSON.stringify(sent));
  // Historique des actus majeures (60 jours, 300 max) pour la fenêtre « Historique » de l'accueil.
  {
    let hist = majHist;
    const known = new Set(hist.map(h => h.u));
    for (const n of majors) if (!known.has(n.u)) hist.push({ t: n.t, u: n.u, s: n.s || '', d: n.d });
    const lim = Date.now() - 60 * 864e5;
    hist = hist.filter(h => new Date(h.d).getTime() > lim).sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 300);
    await writeFile(new URL('../data/majors.json', import.meta.url), JSON.stringify(hist));
  }

  // Historique des récaps (3 jours) pour colorer les infos déjà vues (récap précédent / veille / nouvelles).
  {
    let rh = [];
    try { rh = JSON.parse(await readFile(new URL('../data/recaps.json', import.meta.url), 'utf8')); } catch {}
    try {
      const rc = JSON.parse(await readFile(new URL('../data/recap.json', import.meta.url), 'utf8'));
      if (rc && rc.at && !rh.some(r => r.at === rc.at)) rh.push({ at: rc.at, slot: rc.slot || '', p: (rc.blocks || []).flatMap(b => (b.points || []).map(x => ({ t: x.t, u: (x.s || []).map(y => y.u).filter(Boolean) }))) });
    } catch {}
    const lim = Date.now() - 3 * 864e5;
    rh = rh.filter(r => new Date(r.at).getTime() > lim).sort((a, b) => a.at.localeCompare(b.at)).slice(-20);
    await writeFile(new URL('../data/recaps.json', import.meta.url), JSON.stringify(rh));
  }

  const cb = {};
  for (const f of CB_FEEDS) {
    const x = await get(f.url, 'Banque centrale ' + f.c);
    cb[f.c] = x ? parseFeed(x).sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 6) : [];
  }

  // --- Actions et crypto (accueil) ---
  const ASSET_FEEDS = [
    { g: 'STK', src: 'CNBC', url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html' },
    { g: 'STK', src: 'MarketWatch', url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories' },
    { g: 'STK', src: 'Google News', url: 'https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q=' + encodeURIComponent('(stock market OR Wall Street OR S&P 500 OR Nasdaq OR CAC 40 OR DAX OR earnings) when:2d') },
    { g: 'CRY', src: 'CoinDesk', url: 'https://www.coindesk.com/arc/outboundfeeds/rss/' },
    { g: 'CRY', src: 'Cointelegraph', url: 'https://cointelegraph.com/rss' },
    { g: 'CRY', src: 'Decrypt', url: 'https://decrypt.co/feed' },
    { g: 'CRY', src: 'Google News', url: 'https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q=' + encodeURIComponent('(bitcoin OR ethereum OR altcoins OR crypto market) when:2d') },
  ];
  let anews = [];
  for (const f of ASSET_FEEDS) {
    const x = await get(f.url, (f.g === 'STK' ? 'Actions · ' : 'Crypto · ') + f.src);
    if (x) anews.push(...parseFeed(x).slice(0, 25).map(n => { const m = f.src === 'Google News' && n.t.match(/^(.*) - ([^-]{2,40})$/); return m ? { ...n, t: m[1], s: m[2], c: [f.g] } : { ...n, s: f.src, c: [f.g] }; }));
  }
  { const k = new Set(); anews = anews.filter(n => n.d && (n.c[0] !== 'CRY' || /\b(bitcoin|btc|ether|ethereum|eth|altcoins?|crypto market|total3)\b/i.test(n.t)) && !k.has(n.t.toLowerCase()) && k.add(n.t.toLowerCase())).sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 120); }
  const QUOTES = [['^GSPC', 'S&P 500', 'STK'], ['^IXIC', 'Nasdaq', 'STK'], ['^DJI', 'Dow Jones', 'STK'], ['^FCHI', 'CAC 40', 'STK'], ['^GDAXI', 'DAX', 'STK'], ['^STOXX50E', 'Euro Stoxx 50', 'STK'], ['^VIX', 'VIX (peur)', 'STK'], ['BTC-USD', 'Bitcoin', 'CRY']];
  const quotes = [];
  for (const [sym, n, g] of QUOTES) {
    const t = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1d&range=10d`, 'Cours ' + n);
    try {
      const r = JSON.parse(t).chart.result[0], C = r.indicators.quote[0].close.filter(v => v != null), m = r.meta;
      const px = m.regularMarketPrice ?? C.at(-1), prev = m.chartPreviousClose != null && C.length < 2 ? m.chartPreviousClose : C.at(-2);
      quotes.push({ s: sym, n, g, px, ch1: prev ? +((px / prev - 1) * 100).toFixed(2) : null, ch5: C.length > 5 ? +((px / C.at(-6) - 1) * 100).toFixed(2) : null, cur: m.currency });
    } catch {}
  }
  { const qs = sources.filter(x => x.label.startsWith('Cours ')); for (const x of qs) sources.splice(sources.indexOf(x), 1); sources.push({ label: 'Cours actions et crypto (Yahoo Finance)', ok: quotes.length > 0, err: quotes.length ? undefined : 'aucun cours' }); }
  for (const n of anews) { const r = reaction(n.c[0], n.d); if (r) n.rx = [r]; }
  const assets = { news: anews, quotes };

  // Si une source échoue, on garde ses anciennes données plutôt que d'afficher du vide.
  let old = null;
  try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
  if (old) {
    if (!events.length && old.events) events = old.events;
    if (!news.length && old.news) news = old.news;
    if (!assets.news.length && old.assets?.news) assets.news = old.assets.news;
    if (!assets.quotes.length && old.assets?.quotes) assets.quotes = old.assets.quotes;
    for (const c of CUR) if (!cb[c].length && old.cb?.[c]) cb[c] = old.cb[c];
  }

  if (old) { if (!Object.values(cot).some(v => v.length) && old.cot) Object.assign(cot, old.cot); if (!Object.keys(sentiment).length && old.sentiment) Object.assign(sentiment, old.sentiment); }
  // --- Résumés manquants (balise og:description de l'article), catégories et notification de chaque nouvelle info ---
  {
    const SUMS = new URL('../data/sums.json', import.meta.url);
    let sums = {}; try { sums = JSON.parse(await readFile(SUMS, 'utf8')); } catch {}
    const cbAll = Object.values(cb).flat();
    const all = [...news, ...world, ...cbAll];
    for (const n of all) if (!n.x && sums[n.u]) n.x = sums[n.u];
    // Titres Google News (pas de résumé dans leur flux) : on reprend l'extrait du flux RSS public de Bing News quand le même article y figure.
    {
      const nt = t => t.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
      const words = t => new Set(nt(t).split(' ').filter(w => w.length > 3));
      const B = [];
      for (const q of [...Object.values(GN), 'world news', 'geopolitics OR sanctions OR war OR election OR earthquake']) {
        const x = await get('https://www.bing.com/news/search?format=rss&q=' + encodeURIComponent(q), 'Résumés (Bing News)');
        if (!x) continue;
        for (const m of x.matchAll(/<item>([\s\S]*?)<\/item>/g)) { const t = tag(m[1], 'title'), d = tag(m[1], 'description').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); if (t && d.length > 40) B.push({ k: nt(t), w: words(t), d }); }
      }
      let hit = 0, asked = 0;
      const pick = (n, list) => { const k = nt(n.t), w = words(n.t); return list.find(b => b.k === k || b.k.startsWith(k.slice(0, 60)) || k.startsWith(b.k.slice(0, 60))) || list.find(b => { let c = 0; for (const x of w) if (b.w.has(x)) c++; return w.size >= 4 && c / Math.max(w.size, Math.min(b.w.size, w.size + 3)) >= 0.6; }); };
      const setX = (n, b) => { n.x = b.d.length > 420 ? b.d.slice(0, 400).replace(/\s+\S*$/, '') + '…' : b.d; sums[n.u] = n.x; hit++; };
      for (const n of all) {
        if (n.x || !/news\.google\./.test(n.u)) continue;
        let b = pick(n, B);
        // Pas trouvé dans les flux généraux : on cherche le titre lui-même sur Bing News (une fois par article, 15 par passage).
        if (!b && !(('b|' + n.u) in sums) && asked < 15) {
          asked++; sums['b|' + n.u] = '';
          const x = await get('https://www.bing.com/news/search?format=rss&q=' + encodeURIComponent('"' + n.t.slice(0, 90) + '"'), 'Résumés (Bing News)');
          const L = [];
          if (x) for (const m of x.matchAll(/<item>([\s\S]*?)<\/item>/g)) { const t = tag(m[1], 'title'), d = tag(m[1], 'description').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); if (t && d.length > 40) L.push({ k: nt(t), w: words(t), d }); }
          b = pick(n, L);
        }
        if (b) setX(n, b);
      }
      const bs = sources.filter(x => x.label === 'Résumés (Bing News)'); for (const x of bs) sources.splice(sources.indexOf(x), 1);
      if (bs.length) sources.push({ label: 'Résumés des titres Google News (Bing News RSS)', ok: bs.some(x => x.ok), err: bs.some(x => x.ok) ? undefined : 'flux en échec' });
      const bsrc = sources.find(x => x.label === 'Résumés des titres Google News (Bing News RSS)'); if (bsrc) bsrc.n = { extraits: B.length, trouves: hit, demandes: asked };
      console.log('Résumés Bing pour Google News :', hit, 'sur', all.filter(n => /news\.google\./.test(n.u)).length, '(', B.length, 'extraits Bing )');
    }
    const need = all.filter(n => !n.x && !(n.u in sums) && !/news\.google\.|financialjuice/.test(n.u) && n.d && new Date(n.d) > Date.now() - 2 * 864e5).slice(0, 25);
    await Promise.all(need.map(async n => {
      try {
        const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 6000);
        const r = await fetch(n.u, { signal: ac.signal, headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15', Accept: 'text/html' } });
        clearTimeout(tm);
        const h = r.ok ? (await r.text()).slice(0, 300000) : '';
        const m = h.match(/<meta[^>]+(?:property|name)=["'](?:og:description|description|twitter:description)["'][^>]*content=["']([^"']{40,})["']/i) || h.match(/<meta[^>]+content=["']([^"']{40,})["'][^>]*(?:property|name)=["'](?:og:description|description)["']/i);
        let x = m ? decode(m[1]).replace(/\s+/g, ' ').trim() : '';
        if (x.toLowerCase().startsWith(n.t.toLowerCase().slice(0, 60))) x = '';
        if (x.length > 420) x = x.slice(0, 400).replace(/\s+\S*$/, '') + '…';
        sums[n.u] = x; if (x) n.x = x;
      } catch { sums[n.u] = ''; }
    }));
    const keep = new Set(all.flatMap(n => [n.u, 'b|' + n.u]));
    sums = Object.fromEntries(Object.entries(sums).filter(([u]) => keep.has(u)));
    await writeFile(SUMS, JSON.stringify(sums));
    console.log('Résumés :', all.filter(n => n.x).length, 'sur', all.length, '(', need.length, 'pages lues )');
    // Catégorie de chaque info (emoji côté site).
    const K = {
      cat: /\b(earthquakes?|quakes?|tsunami|hurricanes?|typhoons?|cyclones?|floods?|flooding|wildfires?|bushfires?|volcan\w*|eruptions?|tornado\w*|landslides?|droughts?|heatwaves?|blizzards?|avalanche|(tropical|winter|snow|severe|deadly) storms?|storm (kills|hits|batters|leaves))\b/i,
      cb: /\b(central banks?|fed|fomc|ecb|boe|snb|rba|rbnz|boc|boj|pboc|bank of (england|canada|japan)|reserve bank|swiss national bank|rate (cuts?|hikes?|decision)|interest rates?|powell|lagarde|bailey|bullock|macklem|schlegel|monetary policy|policy rate|dot plot|minutes)\b/i,
      geo: /\b(wars?|missiles?|airstrikes?|strikes? on|attacks?|troops|military|army|navy|drones?|ceasefire|truce|sanctions?|nato|invasion|invades?|conflict|hostages?|nuclear|terror\w*|bomb\w*|gaza|ukrain\w*|russia\w*|kremlin|putin|zelensky\w*|iran\w*|israel\w*|taiwan|north korea\w*|hezbollah|houthis?|hamas|diplomat\w*|peace (talks|deal|plan)|geopolitic\w*|pentagon|defen[cs]e)\b/i,
      eco: /\b(gdp|inflation|cpi|ppi|pce|jobs|payrolls|nfp|unemployment|jobless|retail sales|pmi|trade (deficit|surplus|balance|war|deal)|tariffs?|econom\w*|recession|growth|budget|deficit|debt|imf|world bank|wages|consumer (confidence|spending|prices)|manufacturing|housing|exports?|imports?|opec\+?|output)\b/i,
      pol: /\b(elections?|vot(e|es|ing)|parliament\w*|congress\w*|senate|senators?|president\w*|prime minister|ministers?|government|shutdown|impeach\w*|supreme court|court|lawmakers|bill|party|campaign|protests?|coalition|referendum|cabinet|white house|trump|starmer|macron|merz)\b/i,
      mkt: /\b(stocks?|shares|s&p|nasdaq|dow|equit\w*|bonds?|yields?|treasur\w*|dollar|euro|pound|sterling|yen|franc|loonie|aussie|kiwi|[A-Z]{3}\/[A-Z]{3}|forex|fx|currenc\w*|gold|silver|crude|brent|wti|oil|bitcoin|crypto\w*|futures|index|rally|sell-?off|earnings|price forecast|technical|cftc|positions|vix|ipo)\b/i,
    };
    const cat = (n, fx) => { const t = n.t + ' ' + (n.x || '').slice(0, 160); for (const k of fx ? ['cat', 'cb', 'geo', 'eco', 'mkt', 'pol'] : ['cat', 'cb', 'geo', 'eco', 'pol', 'mkt']) if (K[k].test(k === 'cb' || k === 'mkt' ? t : t.toLowerCase().replace(/[a-z]{3}\/[a-z]{3}/g, ''))) return k; return 'oth'; };
    for (const n of news) n.k = cat(n, true);
    for (const n of world) n.k = cat(n, false);
    for (const n of cbAll) n.k = 'cb';
    // Notification ntfy pour chaque nouvelle info (News, Monde, banques centrales). Les actus majeures ont déjà la leur.
    const NOTI = new URL('../data/notified.json', import.meta.url);
    let nt = null; try { nt = JSON.parse(await readFile(NOTI, 'utf8')); } catch {}
    const first = !nt; nt = new Set(nt || []);
    const fresh = all.filter(n => !nt.has(n.u) && !n.major && n.d && new Date(n.d) > Date.now() - 3 * 36e5).sort((a, b) => (a.d || '').localeCompare(b.d || ''));
    const TAG = { cat: 'tornado', cb: 'bank', geo: 'crossed_swords', eco: 'bar_chart', pol: 'classical_building', mkt: 'chart_with_upwards_trend', oth: 'newspaper' };
    const EMO = { cat: '🌪️', cb: '🏦', geo: '⚔️', eco: '📊', pol: '🏛️', mkt: '📈', oth: '📰' };
    const LBL = { cat: 'Catastrophe', cb: 'Banque centrale', geo: 'Geopolitique', eco: 'Economie', pol: 'Politique', mkt: 'Marches', oth: 'Info' };
    const ascii = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7e]/g, '');
    // Alex : notifications d'actualité seulement de 8 h à 20 h (heure de Paris) ; les actus majeures restent 24 h/24. Les infos de la nuit ne sont pas renvoyées le matin.
    const hParis = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).format(new Date());
    if (topic && !first && fresh.length && hParis >= 8 && hParis < 20) {
      const site = 'https://mullls.github.io/Flying/';
      try {
        if (fresh.length <= 3) for (const n of fresh) {
          await fetch('https://ntfy.sh/' + topic, { method: 'POST', body: n.t + (n.x ? '\n' + n.x.slice(0, 220) : ''), headers: { Title: ascii(LBL[n.k] + ' - ' + (n.s || '')), Click: n.u, Priority: '3', Tags: TAG[n.k] } });
        }
        else await fetch('https://ntfy.sh/' + topic, { method: 'POST', body: fresh.slice(-12).reverse().map(n => EMO[n.k] + ' ' + n.t).join('\n') + (fresh.length > 12 ? `\n… et ${fresh.length - 12} autres` : ''), headers: { Title: ascii(fresh.length + ' nouvelles infos'), Click: site, Priority: '3', Tags: 'newspaper' } });
        console.log('Notifications infos :', fresh.length);
      } catch (e) { console.warn('ntfy infos', e.message); }
    }
    for (const n of all) nt.add(n.u);
    await writeFile(NOTI, JSON.stringify([...nt].slice(-3000)));
  }
  // Dernière visite d'Alex sur le site (le site l'envoie sur le sujet ntfy <sujet>-vu) → data/lastseen.json, lu par le récap du matin (« Welcome Back »).
  if (topic) {
    const LS = new URL('../data/lastseen.json', import.meta.url);
    let ls = {}; try { ls = JSON.parse(await readFile(LS, 'utf8')); } catch {}
    try {
      const r = await fetch(`https://ntfy.sh/${topic}-vu/json?poll=1&since=12h`);
      const msgs = r.ok ? (await r.text()).split('\n').filter(Boolean).map(l => { try { const m = JSON.parse(l); return m.event === 'message' ? JSON.parse(m.message) : null; } catch { return null; } }).filter(m => m && m.t) : [];
      const last = msgs.sort((a, b) => a.t - b.t).at(-1);
      if (last && (!ls.at || last.t > new Date(ls.at).getTime())) {
        const nl = { at: new Date(last.t).toISOString(), tz: last.tz || ls.tz || 'Europe/Paris' };
        // « prev » = visite d'avant, gardée quand l'écart dépasse 24 h (début de l'absence).
        if (ls.at && last.t - new Date(ls.at).getTime() > 864e5) nl.prev = ls.at; else if (ls.prev) nl.prev = ls.prev;
        await writeFile(LS, JSON.stringify(nl));
        console.log('Dernière visite :', nl.at, nl.tz);
      }
    } catch (e) { console.warn('lastseen', e.message); }
  }
  const body = { events, news, world, cb, cot, sentiment, tech, assets };
  if (old && JSON.stringify({ events: old.events, news: old.news, cb: old.cb, world: old.world, cot: old.cot, sentiment: old.sentiment, tech: old.tech, assets: old.assets }) === JSON.stringify(body)) {
    console.log('Aucun changement.');
    return;
  }
  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), sources, ...body }));
  console.log(`OK : ${events.length} événements, ${news.length} news.`);
}
main();
