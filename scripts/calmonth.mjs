// Calendrier économique sur ~1 mois et demi (mois en cours + mois suivant), pour compléter le flux
// ForexFactory hebdomadaire (qui ne donne que la semaine en cours).
// Source 1 : pages mensuelles ForexFactory (données JSON intégrées à la page).
// Source 2 (secours) : calendrier Investing.com (même service que leur page publique).
// Mis à jour une fois par jour, après 7 h 30 heure de Paris (en même temps que le récap du matin).
// Résultat : data/calmonth.json = { at, src, ok, err, events: [{ d, c, i, t, f, p }] }
import { readFile, writeFile } from 'node:fs/promises';

const OUT = new URL('../data/calmonth.json', import.meta.url);
const CUR = ['EUR', 'USD', 'GBP', 'CHF', 'AUD', 'CAD', 'NZD', 'JPY', 'CNY'];
const UA = {
  'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  'accept-language': 'en-US,en;q=0.9',
};

let old = null; try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
const now = new Date();
const paris = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(p => [p.type, p.value]));
const today = `${paris.year}-${paris.month}-${paris.day}`, hm = +paris.hour * 60 + +paris.minute;
const force = process.argv.includes('--force');
if (!force && old) {
  const okToday = old.ok && old.day === today;
  const okYesterdayBefore730 = old.ok && hm < 450 && old.at && now - new Date(old.at) < 30 * 36e5;
  const triedRecently = !old.ok && old.tried && now - new Date(old.tried) < 30 * 6e4;
  if (okToday || okYesterdayBefore730 || triedRecently) { console.log('Calendrier du mois : à jour'); process.exit(0); }
  if (old.ok && hm < 450) process.exit(0);
}

// Extrait le tableau JSON qui suit « days: » dans la page ForexFactory (comptage des crochets, chaînes comprises).
function arrayAfter(html, key) {
  const k = html.indexOf(key); if (k < 0) return null;
  const s = html.indexOf('[', k); if (s < 0) return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = s; i < html.length; i++) {
    const ch = html[i];
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === '[') depth++;
    else if (ch === ']' && --depth === 0) return html.slice(s, i + 1);
  }
  return null;
}
const IMP = { high: 'High', medium: 'Medium', low: 'Low', holiday: 'Holiday', non: 'Low' };

async function fromFF() {
  const out = [];
  for (const m of ['this', 'next']) {
    const r = await fetch('https://www.forexfactory.com/calendar?month=' + m, { headers: { ...UA, accept: 'text/html' }, signal: AbortSignal.timeout(25000) });
    if (!r.ok) throw new Error('ForexFactory HTTP ' + r.status);
    const html = await r.text();
    const raw = arrayAfter(html, 'days:');
    if (!raw) throw new Error('ForexFactory : données absentes de la page');
    for (const day of JSON.parse(raw)) for (const e of day.events || []) {
      if (!CUR.includes(e.currency) || !e.dateline) continue;
      out.push({ d: new Date(e.dateline * 1000).toISOString(), c: e.currency, i: IMP[String(e.impactName || '').toLowerCase()] || 'Low', t: e.name || e.title || '', f: e.forecast || '', p: e.previous || '' });
    }
  }
  if (out.length < 50) throw new Error('ForexFactory : trop peu d\'événements (' + out.length + ')');
  return out;
}

async function fromInvesting() {
  // Pays : zone euro 72, États-Unis 5, Royaume-Uni 4, Suisse 12, Australie 25, Canada 6, Nouvelle-Zélande 43, Japon 35, Chine 37.
  const from = new Date(now - 864e5).toISOString().slice(0, 10), to = new Date(+now + 45 * 864e5).toISOString().slice(0, 10);
  const out = [];
  for (let off = 0; off < 2000; off += 200) {
    const body = new URLSearchParams();
    for (const c of [72, 5, 4, 12, 25, 6, 43, 35, 37]) body.append('country[]', c);
    for (const i of [1, 2, 3]) body.append('importance[]', i);
    body.set('dateFrom', from); body.set('dateTo', to); body.set('timeZone', '55'); body.set('timeFilter', 'timeOnly');
    body.set('currentTab', 'custom'); body.set('limit_from', String(off ? 1 : 0)); if (off) body.set('last_time_scope', String(Math.floor(new Date(out.at(-1).d) / 1000)));
    const r = await fetch('https://www.investing.com/economic-calendar/Service/getCalendarFilteredData', {
      method: 'POST', body, signal: AbortSignal.timeout(25000),
      headers: { ...UA, 'x-requested-with': 'XMLHttpRequest', 'content-type': 'application/x-www-form-urlencoded', referer: 'https://www.investing.com/economic-calendar/' },
    });
    if (!r.ok) throw new Error('Investing HTTP ' + r.status);
    const j = await r.json();
    const rows = String(j.data || '').split(/<tr /).slice(1);
    const before = out.length;
    for (const row of rows) {
      const dt = row.match(/data-event-datetime="([^"]+)"/); if (!dt) continue;
      const cur = (row.match(/flagCur[^>]*>[\s\S]*?<\/span>\s*([A-Z]{3})/) || [])[1]; if (!CUR.includes(cur)) continue;
      const bulls = (row.match(/grayFullBullishIcon/g) || []).length;
      const name = (row.match(/class="[^"]*event"[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/) || [])[1];
      if (!name) continue;
      const cell = id => ((row.match(new RegExp('id="' + id + '_\\d+"[^>]*>([\\s\\S]*?)</td>')) || [])[1] || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '').trim();
      out.push({ d: new Date(dt[1].replace(/\//g, '-').replace(' ', 'T') + 'Z').toISOString(), c: cur, i: ['Low', 'Low', 'Medium', 'High'][bulls] || 'Low', t: name.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(), f: cell('eventForecast'), p: cell('eventPrevious') });
    }
    if (!j.bind_scroll_handler || out.length === before) break;
  }
  if (out.length < 50) throw new Error('Investing : trop peu d\'événements (' + out.length + ')');
  return out;
}


const fmtV = (v, unit, pot) => v == null || v === '' ? '' : (Math.round(v * 1000) / 1000) + ({ K: 'K', M: 'M', B: 'B', T: 'T' }[pot] || '') + (unit === '%' ? '%' : '');
async function fromFXStreet() {
  const from = new Date(now - 864e5).toISOString().slice(0, 10), to = new Date(+now + 45 * 864e5).toISOString().slice(0, 10);
  const r = await fetch(`https://calendar-api.fxstreet.com/en/api/v1/eventDates/${from}T00:00:00Z/${to}T00:00:00Z?volatilities=NONE&volatilities=LOW&volatilities=MEDIUM&volatilities=HIGH&countries=US&countries=EMU&countries=DE&countries=FR&countries=IT&countries=ES&countries=UK&countries=CH&countries=AU&countries=CA&countries=NZ&countries=JP&countries=CN`, {
    headers: { ...UA, accept: 'application/json', origin: 'https://www.fxstreet.com', referer: 'https://www.fxstreet.com/' }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error('FXStreet HTTP ' + r.status);
  const out = [];
  for (const e of await r.json()) {
    if (!CUR.includes(e.currencyCode) || !e.dateUtc) continue;
    out.push({ d: new Date(e.dateUtc).toISOString(), c: e.currencyCode, i: { HIGH: 'High', MEDIUM: 'Medium' }[e.volatility] || 'Low', t: e.name, f: fmtV(e.consensus, e.unit, e.potency), p: fmtV(e.revised ?? e.previous, e.unit, e.potency) });
  }
  if (out.length < 50) throw new Error('FXStreet : trop peu d\'événements (' + out.length + ')');
  return out;
}
const NQC = { 'United States': 'USD', 'Euro Zone': 'EUR', Germany: 'EUR', France: 'EUR', Italy: 'EUR', Spain: 'EUR', 'United Kingdom': 'GBP', Switzerland: 'CHF', Australia: 'AUD', Canada: 'CAD', 'New Zealand': 'NZD', Japan: 'JPY', China: 'CNY' };
const NQH = /\b(CPI|GDP|Nonfarm|Non-Farm|Payrolls|Interest Rate Decision|Rate Decision|Unemployment Rate|Retail Sales|PMI|PCE|Employment Change|Inflation Rate)\b/i;
async function fromNasdaq() {
  const out = [];
  for (let k = -1; k < 35; k++) {
    const day = new Date(+now + k * 864e5).toISOString().slice(0, 10);
    const r = await fetch('https://api.nasdaq.com/api/calendar/economicevents?date=' + day, { headers: { ...UA, accept: 'application/json', origin: 'https://www.nasdaq.com', referer: 'https://www.nasdaq.com/' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('Nasdaq HTTP ' + r.status);
    const j = await r.json();
    for (const e of (j.data && j.data.rows) || []) {
      const c = NQC[e.country]; if (!c || !CUR.includes(c)) continue;
      const tm = /^(\d{1,2}):(\d{2})$/.exec(e.gmt || ''); const d = new Date(day + 'T' + (tm ? tm[1].padStart(2, '0') + ':' + tm[2] : '00:00') + ':00Z');
      const t = String(e.eventName || '').replace(/&amp;/g, '&').trim();
      out.push({ d: d.toISOString(), c, i: NQH.test(t) ? 'High' : 'Low', t, f: (e.consensus || '').replace(/&nbsp;/g, '').trim(), p: (e.previous || '').replace(/&nbsp;/g, '').trim() });
    }
  }
  if (out.length < 50) throw new Error('Nasdaq : trop peu d\'événements (' + out.length + ')');
  return out;
}

let res = null; const errs = [];
for (const [src, fn] of [['ForexFactory', fromFF], ['FXStreet', fromFXStreet], ['Investing.com', fromInvesting], ['Nasdaq', fromNasdaq]]) {
  try { res = { src, events: await fn() }; break; } catch (e) { errs.push(String(e.message || e)); }
}
if (res) {
  const seen = new Set();
  res.events = res.events.filter(e => { const k = e.d + e.c + e.t; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.d.localeCompare(b.d));
  await writeFile(OUT, JSON.stringify({ at: now.toISOString(), day: today, ok: true, src: res.src, err: errs.join(' · ') || undefined, events: res.events }));
  console.log('Calendrier du mois :', res.src, res.events.length, 'événements', errs.length ? '(' + errs.join(' · ') + ')' : '');
} else {
  await writeFile(OUT, JSON.stringify({ ...(old || { events: [] }), ok: false, tried: now.toISOString(), err: errs.join(' · ') }));
  console.log('Calendrier du mois : échec', errs.join(' · '));
}
