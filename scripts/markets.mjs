// Marchés actions (US + Europe) et Bitcoin pour les pages Actions et Cryptos. Écrit data/markets.json. Node 20+, aucune dépendance.
import { readFile, writeFile } from 'node:fs/promises';
const OUT = new URL('../data/markets.json', import.meta.url);
const UA = { 'user-agent': 'Mozilla/5.0 (flying personal dashboard)' };
const src = [];
async function get(url, label, json = true) {
  try {
    const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const v = json ? await r.json() : await r.text();
    src.push({ label, ok: true }); return v;
  } catch (e) { src.push({ label, ok: false, err: String(e.message || e) }); console.warn('échec', label, e.message); return null; }
}
const pc = (a, b) => (a != null && b) ? +((a / b - 1) * 100).toFixed(2) : null;
async function chart(sym, range = '1y', interval = '1d') {
  const j = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=${interval}&range=${range}`, sym);
  try {
    const r = j.chart.result[0], q = r.indicators.quote[0];
    const pts = r.timestamp.map((t, i) => [t * 1000, q.close[i], q.high?.[i], q.open?.[i], q.low?.[i], q.volume?.[i]]).filter(p => p[1] != null);
    return { meta: r.meta, pts };
  } catch { return null; }
}
async function quote(sym, n, extra = {}, long = false) {
  const c = await chart(sym, long ? '1y' : '3mo');
  if (!c || !c.pts.length) return null;
  const C = c.pts.map(p => p[1]), px = c.meta.regularMarketPrice ?? C.at(-1);
  const y0 = new Date(new Date().getFullYear(), 0, 1).getTime();
  const ytdBase = long ? (c.pts.filter(p => p[0] < y0).at(-1) || c.pts[0])[1] : null;
  const o = { s: sym, n, px: +px.toFixed(4), ch1: pc(px, C.at(-2)), ch5: pc(px, C.at(-6)), ch21: pc(px, C.at(-22)), cur: c.meta.currency, ...extra };
  if (long) { o.ytd = pc(px, ytdBase); o.ch252 = pc(px, C[0]); o.cl = c.pts.slice(-130).map(p => +p[1].toFixed(2)); o.t0 = c.pts.at(-130)?.[0] ?? c.pts[0][0]; }
  return o;
}
// Clôture de la séance précédente. Yahoo omet parfois une séance dans les bougies quotidiennes, et chartPreviousClose peut
// lui aussi avoir un jour de retard : on repère donc les séances avec les bougies de 30 min (w) avant de choisir le chiffre.
function prevClose(w, daily, cpc) {
  const day = (t, m) => new Date(t + (m.gmtoffset || 0) * 1000).toISOString().slice(0, 10);
  if (!w?.pts.length) return null;
  const last = day(w.pts.at(-1)[0], w.meta), before = w.pts.filter(p => day(p[0], w.meta) < last).at(-1);
  if (!before) return null;
  const d = day(before[0], w.meta), bar = daily?.pts.find(p => day(p[0], daily.meta) === d);
  if (bar) return bar[1];                                                 // bougie quotidienne de cette séance
  // clôture officielle, sauf si c'est en fait celle d'une autre séance ou si elle s'écarte trop du dernier cours de 30 min
  const old = daily?.pts.slice(-10).some(p => Math.abs(cpc / p[1] - 1) < 1e-5);
  if (cpc && !old && Math.abs(cpc / before[1] - 1) < 0.005) return cpc;
  return before[1];                                                       // à défaut, dernier cours de la séance
}
async function main() {
  let old = null; try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
  const IDX = [['^GSPC', 'S&P 500', 'US'], ['^IXIC', 'Nasdaq', 'US'], ['^DJI', 'Dow Jones', 'US'], ['^RUT', 'Russell 2000', 'US'],
    ['^STOXX50E', 'Euro Stoxx 50', 'EU'], ['^STOXX', 'Stoxx 600', 'EU'], ['^FCHI', 'CAC 40', 'EU'], ['^GDAXI', 'DAX', 'EU'], ['^FTSE', 'FTSE 100', 'EU'], ['^SSMI', 'SMI', 'EU'], ['FTSEMIB.MI', 'FTSE MIB', 'EU'], ['^IBEX', 'IBEX 35', 'EU'],
    ['^N225', 'Nikkei 225', 'AS'], ['^HSI', 'Hang Seng', 'AS'], ['000001.SS', 'Shanghai Composite', 'AS'], ['^AXJO', 'ASX 200', 'AS'], ['^KS11', 'Kospi', 'AS'], ['^NSEI', 'Nifty 50', 'AS']];
  const indices = [];
  for (const [s, n, r] of IDX) {
    const q = await quote(s, n, { r }, true); if (!q) continue;
    // Séries par période pour le choix 1 j / 1 sem / 1 mois / 1 an / 5 ans / 10 ans (la couleur du graphique suit la variation sur la période).
    const prev = old?.indices?.find(x => x.s === s)?.p;
    const p = {};
    const r2 = v => +(+v).toFixed(2);
    const d1 = await chart(s, '1d', '5m');
    if (d1 && d1.pts.length) { const pc0 = d1.meta.chartPreviousClose ?? d1.meta.previousClose; p.d1 = [...(pc0 ? [r2(pc0)] : []), ...d1.pts.map(x => r2(x[1]))]; }
    const w1 = await chart(s, '5d', '30m');
    if (w1 && w1.pts.length) p.w1 = w1.pts.map(x => r2(x[1]));
    const y1 = await chart(s, '1y', '1d');
    if (y1 && y1.pts.length) { p.y1 = y1.pts.map(x => r2(x[1])); p.m1 = p.y1.slice(-22); }
    // Hebdo 10 ans : rafraîchi toutes les 6 h seulement.
    if (prev?.y10 && prev.t10 > Date.now() - 6 * 36e5) { p.y10 = prev.y10; p.y5 = prev.y5; p.t10 = prev.t10; }
    else { const w = await chart(s, '10y', '1wk'); if (w && w.pts.length) { const W = w.pts.map(x => r2(x[1])); p.y5 = W.slice(-261); p.y10 = W.filter((_, i) => i % 2 === (W.length - 1) % 2); p.t10 = Date.now(); } else if (prev?.y10) { p.y10 = prev.y10; p.y5 = prev.y5; p.t10 = prev.t10; } }
    const pcl = prevClose(w1, y1, d1?.meta.chartPreviousClose ?? d1?.meta.previousClose);
    if (pcl) { q.ch1 = pc(q.px, pcl); if (p.d1) { if (d1.meta.chartPreviousClose ?? d1.meta.previousClose) p.d1[0] = r2(pcl); else p.d1.unshift(r2(pcl)); } }
    for (const k of ['d1', 'w1', 'm1', 'y1']) if (!p[k] && prev?.[k]) p[k] = prev[k];
    q.p = p; indices.push(q);
  }
  const risk = [];
  for (const [s, n, k] of [['^VIX', 'VIX (peur US)', 'vol'], ['^TNX', 'Taux US 10 ans', 'rate'], ['^FVX', 'Taux US 5 ans', 'rate'], ['^TYX', 'Taux US 30 ans', 'rate'], ['DX-Y.NYB', 'Indice dollar', 'fx'], ['EURUSD=X', 'EUR/USD', 'fx'], ['GC=F', 'Or', 'cmd'], ['BZ=F', 'Pétrole Brent', 'cmd'], ['CL=F', 'Pétrole WTI', 'cmd']]) { const q = await quote(s, n, { k }); if (q) risk.push(q); }
  const sectors = [];
  for (const [s, n] of [['XLK', 'Technologie'], ['XLC', 'Communication'], ['XLY', 'Conso. discrétionnaire'], ['XLF', 'Finance'], ['XLI', 'Industrie'], ['XLV', 'Santé'], ['XLP', 'Conso. de base'], ['XLE', 'Énergie'], ['XLB', 'Matériaux'], ['XLU', 'Services publics'], ['XLRE', 'Immobilier']]) { const q = await quote(s, n, { r: 'US' }); if (q) sectors.push(q); }
  // Europe : ETF iShares STOXX Europe 600 par secteur (Xetra). Asie : ETF NEXT FUNDS TOPIX-17 (Tokyo). Le nom Yahoo (nm) sert à vérifier le secteur.
  for (const [s, n, r] of [['EXV1.DE', 'Banques', 'EU'], ['EXV3.DE', 'Technologie', 'EU'], ['EXH1.DE', 'Pétrole et gaz', 'EU'], ['EXV4.DE', 'Santé', 'EU'], ['EXH3.DE', 'Alimentation et boissons', 'EU'], ['EXV6.DE', 'Matières premières', 'EU'], ['EXH4.DE', 'Industrie', 'EU'], ['EXV5.DE', 'Automobile', 'EU'], ['EXH9.DE', 'Services publics', 'EU'], ['EXI5.DE', 'Immobilier', 'EU'], ['EXH7.DE', 'Biens de consommation', 'EU'], ['EXH5.DE', 'Assurance', 'EU'], ['EXV2.DE', 'Télécoms', 'EU'],
    ['1617.T', 'Alimentation', 'AS'], ['1618.T', 'Énergie', 'AS'], ['1619.T', 'Construction', 'AS'], ['1620.T', 'Matériaux et chimie', 'AS'], ['1621.T', 'Pharmacie', 'AS'], ['1622.T', 'Automobile', 'AS'], ['1623.T', 'Acier et métaux', 'AS'], ['1624.T', 'Machines', 'AS'], ['1625.T', 'Électronique', 'AS'], ['1626.T', 'Informatique et services', 'AS'], ['1627.T', 'Électricité et gaz', 'AS'], ['1628.T', 'Transport', 'AS'], ['1629.T', 'Négoce', 'AS'], ['1630.T', 'Distribution', 'AS'], ['1631.T', 'Banques', 'AS'], ['1632.T', 'Finance (hors banques)', 'AS'], ['1633.T', 'Immobilier', 'AS']]) {
    const c = await chart(s, '3mo'); if (!c || !c.pts.length) continue;
    const C = c.pts.map(p => p[1]), px = c.meta.regularMarketPrice ?? C.at(-1);
    sectors.push({ s, n, r, nm: c.meta.longName || c.meta.shortName || '', px: +px.toFixed(2), ch1: pc(px, C.at(-2)), ch5: pc(px, C.at(-6)), ch21: pc(px, C.at(-22)) });
  }
  console.log('Secteurs EU/Asie :', sectors.filter(x => x.r !== 'US').map(x => x.s + '=' + x.nm).join(' | '));
  const stocks = [];
  for (const [s, n, r] of [['AAPL', 'Apple', 'US'], ['MSFT', 'Microsoft', 'US'], ['NVDA', 'Nvidia', 'US'], ['AMZN', 'Amazon', 'US'], ['GOOGL', 'Alphabet', 'US'], ['META', 'Meta', 'US'], ['TSLA', 'Tesla', 'US'], ['JPM', 'JPMorgan', 'US'],
    ['ASML.AS', 'ASML', 'EU'], ['SAP.DE', 'SAP', 'EU'], ['MC.PA', 'LVMH', 'EU'], ['NOVO-B.CO', 'Novo Nordisk', 'EU'], ['NESN.SW', 'Nestlé', 'EU'], ['TTE.PA', 'TotalEnergies', 'EU'], ['SIE.DE', 'Siemens', 'EU'], ['AIR.PA', 'Airbus', 'EU']]) { const q = await quote(s, n, { r }); if (q) stocks.push(q); }

  // --- Positionnement (CFTC, Traders in Financial Futures) : indices actions et cryptos, rafraîchi toutes les 6 h ---
  let pos = old?.pos && old.pos.at && Date.now() - new Date(old.pos.at) < 6 * 36e5 ? old.pos : null;
  if (!pos) {
    const since = new Date(Date.now() - 200 * 864e5).toISOString().slice(0, 10);
    const w = `report_date_as_yyyy_mm_dd > '${since}' AND (market_and_exchange_names like '%S&P 500%' OR market_and_exchange_names like '%NASDAQ%' OR market_and_exchange_names like '%DJIA%' OR market_and_exchange_names like '%RUSSELL%' OR market_and_exchange_names like '%BITCOIN%' OR market_and_exchange_names like '%ETHER%')`;
    const rows = await get('https://publicreporting.cftc.gov/resource/gpe5-46if.json?$limit=5000&$order=report_date_as_yyyy_mm_dd%20DESC&$where=' + encodeURIComponent(w), 'Positionnement actions et cryptos (CFTC)');
    if (Array.isArray(rows) && rows.length) {
      const n = v => +v || 0;
      const T = { SPX: [/S&P 500/i, 'S&P 500 (E-mini)'], NDQ: [/NASDAQ/i, 'Nasdaq-100 (E-mini)'], DOW: [/DJIA/i, 'Dow Jones (E-mini)'], RUT: [/RUSSELL/i, 'Russell 2000 (E-mini)'], BTC: [/^BITCOIN/i, 'Bitcoin (CME)'], ETH: [/^ETHER/i, 'Ether (CME)'] };
      const last = rows[0].report_date_as_yyyy_mm_dd;
      pos = { at: new Date().toISOString(), c: {} };
      for (const [k, [rx, lbl]] of Object.entries(T)) {
        const cand = rows.filter(r => r.report_date_as_yyyy_mm_dd === last && rx.test(r.market_and_exchange_names) && !/MICRO|ANNUAL|DIVIDEND|VALUE|GROWTH|CONSOL|TOTAL RETURN|ESG|SECTOR|BTIC|INDEX\s+SWAP|VOLATILITY/i.test(r.market_and_exchange_names)).sort((a, b) => n(b.open_interest_all) - n(a.open_interest_all));
        if (!cand[0]) continue;
        const code = cand[0].cftc_contract_market_code;
        pos.c[k] = { n: lbl, m: cand[0].market_and_exchange_names, w: rows.filter(r => r.cftc_contract_market_code === code).slice(0, 26).map(r => ({ d: r.report_date_as_yyyy_mm_dd.slice(0, 10), oi: n(r.open_interest_all), am: [n(r.asset_mgr_positions_long), n(r.asset_mgr_positions_short)], lm: [n(r.lev_money_positions_long), n(r.lev_money_positions_short)], dl: [n(r.dealer_positions_long_all), n(r.dealer_positions_short_all)], nr: [n(r.nonrept_positions_long_all), n(r.nonrept_positions_short_all)] })) };
      }
      console.log('Positionnement :', Object.entries(pos.c).map(([k, v]) => k + '=' + v.m).join(' | '));
    } else pos = old?.pos || null;
  }

  // --- Bitcoin ---
  const btc = {};
  const d = await chart('BTC-USD', '1y', '1d');
  if (d && d.pts.length) {
    const C = d.pts.map(p => p[1]), px = d.meta.regularMarketPrice ?? C.at(-1);
    Object.assign(btc, { px: Math.round(px), ch1: pc(px, C.at(-2)), ch7: pc(px, C.at(-8)), ch30: pc(px, C.at(-31)), ch365: pc(px, C[0]), cl: C.map(v => Math.round(v)), t0: d.pts[0][0] });
    btc.ma200 = C.length >= 200 ? Math.round(C.slice(-200).reduce((a, b) => a + b, 0) / 200) : null;
    btc.hi52 = Math.round(Math.max(...d.pts.map(p => p[2] ?? p[1]))); btc.lo52 = Math.round(Math.min(...C));
  }
  const d2 = await chart('BTC-USD', '2y', '1d');
  if (d2 && d2.pts.length) btc.ohlc = d2.pts.filter(p => p[2] != null && p[3] != null && p[4] != null).map(p => [Math.floor(p[0] / 1000), Math.round(p[3]), Math.round(p[2]), Math.round(p[4]), Math.round(p[1]), Math.round((p[5] || 0) / 1e6)]);
  const w = await chart('BTC-USD', 'max', '1wk');
  if (w && w.pts.length) { let m = w.pts[0]; for (const p of w.pts) if ((p[2] ?? p[1]) > (m[2] ?? m[1])) m = p; btc.ath = Math.round(m[2] ?? m[1]); btc.athD = new Date(m[0]).toISOString().slice(0, 10); }
  const e = await chart('BTC-EUR', '5d', '1d'); if (e) btc.eur = Math.round(e.meta.regularMarketPrice ?? e.pts.at(-1)[1]);
  const fng = await get('https://api.alternative.me/fng/?limit=31', 'Peur et avidité (alternative.me)');
  if (fng?.data?.length) btc.fng = { v: +fng.data[0].value, l: fng.data[0].value_classification, h: fng.data.map(x => +x.value).reverse() };
  const h = await get('https://mempool.space/api/blocks/tip/height', 'Hauteur de bloc (mempool.space)', false);
  if (h && /^\d+$/.test(h.trim())) { const H = +h.trim(), next = (Math.floor(H / 210000) + 1) * 210000; btc.height = H; btc.halving = { block: next, left: next - H, est: new Date(Date.now() + (next - H) * 600e3).toISOString().slice(0, 10), reward: 50 / 2 ** (Math.floor(H / 210000) + 1) }; }
  const fee = await get('https://mempool.space/api/v1/fees/recommended', 'Frais (mempool.space)'); if (fee) btc.fees = { fast: fee.fastestFee, hour: fee.hourFee, eco: fee.economyFee };
  const hr = await get('https://mempool.space/api/v1/mining/hashrate/1m', 'Hashrate (mempool.space)'); if (hr?.currentHashrate) btc.hash = +(hr.currentHashrate / 1e18).toFixed(0);
  const g = await get('https://api.coingecko.com/api/v3/global', 'Dominance (CoinGecko)'); if (g?.data?.market_cap_percentage?.btc) btc.dom = +g.data.market_cap_percentage.btc.toFixed(1);

  // --- Ethereum et TOTAL3 ---
  const eth = {};
  const de = await chart('ETH-USD', '1y', '1d');
  if (de && de.pts.length) {
    const C = de.pts.map(p => p[1]), px = de.meta.regularMarketPrice ?? C.at(-1);
    Object.assign(eth, { px: +px.toFixed(2), ch1: pc(px, C.at(-2)), ch7: pc(px, C.at(-8)), ch30: pc(px, C.at(-31)), ch365: pc(px, C[0]), cl: C.map(v => Math.round(v)), t0: de.pts[0][0] });
    eth.ma200 = C.length >= 200 ? Math.round(C.slice(-200).reduce((a, b) => a + b, 0) / 200) : null;
    if (btc.px) { eth.ethbtc = +(px / btc.px).toFixed(5); if (btc.cl && btc.cl.length === C.length) eth.ethbtcCl = C.map((v, i) => +(v / btc.cl[i]).toFixed(5)); }
  }
  const we = await chart('ETH-USD', 'max', '1wk');
  if (we && we.pts.length) { let m = we.pts[0]; for (const p of we.pts) if ((p[2] ?? p[1]) > (m[2] ?? m[1])) m = p; eth.ath = Math.round(m[2] ?? m[1]); eth.athD = new Date(m[0]).toISOString().slice(0, 10); }
  const t3 = {};
  if (g?.data?.total_market_cap?.usd) {
    const tot = g.data.total_market_cap.usd, pb = g.data.market_cap_percentage.btc || 0, pe = g.data.market_cap_percentage.eth || 0;
    t3.v = Math.round(tot * (1 - (pb + pe) / 100)); t3.tot = Math.round(tot); t3.totCh = +(g.data.market_cap_change_percentage_24h_usd || 0).toFixed(2); eth.dom = +pe.toFixed(1);
  }
  let h3 = old?.t3?.h || [];
  if (t3.v) { const hr = Math.floor(Date.now() / 36e5) * 36e5; h3 = h3.filter(x => x[0] !== hr); h3.push([hr, t3.v]); h3 = h3.filter(x => x[0] > Date.now() - 400 * 864e5).sort((a, b) => a[0] - b[0]); }
  const back = d => { const t = Date.now() - d * 864e5; const x = h3.filter(p => p[0] <= t).at(-1); return x && t - x[0] < 2 * 864e5 ? x[1] : null; };
  if (t3.v) { t3.ch1 = pc(t3.v, back(1)); t3.ch7 = pc(t3.v, back(7)); t3.ch30 = pc(t3.v, back(30)); }
  t3.h = h3;
  if (old?.btc) for (const k of ['fng', 'fees', 'hash', 'dom', 'height', 'halving', 'ath', 'athD', 'ohlc']) if (btc[k] == null && old.btc[k] != null) btc[k] = old.btc[k];

  const body = { pos, indices: indices.length ? indices : old?.indices || [], risk: risk.length ? risk : old?.risk || [], sectors: sectors.length ? sectors : old?.sectors || [], stocks: stocks.length ? stocks : old?.stocks || [], btc: btc.px ? btc : old?.btc || {}, eth: eth.px ? eth : old?.eth || {}, t3: t3.v ? t3 : old?.t3 || {} };
  const ok = s => src.filter(x => s(x.label)); const summary = [
    { label: 'Indices, secteurs, valeurs (Yahoo Finance)', ok: indices.length > 0, err: indices.length ? undefined : 'aucun cours' },
    ...src.filter(x => / \(/.test(x.label))];
  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), sources: summary, ...body }));
  console.log(`Marchés : ${indices.length} indices, ${sectors.length} secteurs, ${stocks.length} valeurs, BTC ${btc.px}`);
}
main().catch(e => { console.error(e); process.exit(0); });
