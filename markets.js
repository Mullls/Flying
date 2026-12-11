{
const $=id=>document.getElementById(id)||document.createElement('div');
const PAGE=document.body.dataset.page;
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
const safe=u=>/^https?:\/\//.test(u||'')?esc(u):'#';
const nf=(v,d=2)=>v==null?'–':(+v).toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
const pc=v=>v==null?'<span class="na">–</span>':`<span class="${v>0?'u':v<0?'d':''}">${v>0?'+':''}${nf(v)} %</span>`;
const fS=new Intl.DateTimeFormat('fr-FR',{weekday:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
const fD=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric'});
const fT=new Intl.DateTimeFormat('fr-FR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function spark(v,w=220,h=56,o={}){if(!v||v.length<2)return '';const mn=Math.min(...v,...(o.lines||[]).map(x=>x.y)),mx=Math.max(...v,...(o.lines||[]).map(x=>x.y)),X=i=>i/(v.length-1)*w,Y=x=>h-4-(x-mn)/((mx-mn)||1)*(h-8);
 const up=v.at(-1)>=v[0],c=o.c||(up?'#16a34a':'#e0304a');const d=v.map((x,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(x).toFixed(1)).join('');
 let s=`<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="spk" aria-hidden="true"><path d="${d}L${w} ${h}L0 ${h}Z" fill="${c}" opacity=".12"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${o.sw||1.8}" vector-effect="non-scaling-stroke"/>`;
 (o.series||[]).forEach(se=>{const p=se.v.map((x,i)=>x==null?'':(se.v[i-1]==null?'M':'L')+X(i).toFixed(1)+' '+Y(x).toFixed(1)).join('');s+=`<path d="${p}" fill="none" stroke="${se.c}" stroke-width="1.6" stroke-dasharray="${se.dash||''}" vector-effect="non-scaling-stroke"/>`});
 (o.lines||[]).forEach(l=>s+=`<line x1="0" x2="${w}" y1="${Y(l.y)}" y2="${Y(l.y)}" stroke="${l.c}" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>`);
 return s+'</svg>'}
const OPEN=[['New York','America/New_York',[9,30],[16,0]],['Europe (Paris, Francfort)','Europe/Paris',[9,0],[17,30]],['Londres','Europe/London',[8,0],[16,30]],['Tokyo','Asia/Tokyo',[9,0],[15,30]],['Hong Kong','Asia/Hong_Kong',[9,30],[16,0]],['Sydney','Australia/Sydney',[10,0],[16,0]]];
const hmz=(tz,t)=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:tz,weekday:'short',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(t);return {wd:p.find(x=>x.type==='weekday').value,m:(+p.find(x=>x.type==='hour').value%24)*60+(+p.find(x=>x.type==='minute').value)}};
const isO=(tz,a,b,t)=>{const z=hmz(tz,t);return !['Sat','Sun'].includes(z.wd)&&z.m>=a[0]*60+a[1]&&z.m<b[0]*60+b[1]};
function hours(now){return OPEN.map(([n,tz,a,b])=>{const o=isO(tz,a,b,now);let w='';for(let m=5;m<=4*1440;m+=5){if(isO(tz,a,b,new Date(+now+m*6e4))!==o){const h=Math.floor(m/60);w=(o?'ferme':'ouvre')+' dans '+(h>=24?Math.floor(h/24)+' j '+h%24+' h':(h?h+' h ':'')+String(m%60).padStart(2,'0')+' min');break}}
 return `<span class="ses${o?' on':''}"><i></i><b>${n}</b><small>${o?'ouverte':'fermée'} · ${w}</small></span>`}).join('')}
const opt=async f=>{try{const r=await fetch('data/'+f+'?'+Date.now(),{cache:'no-store'});return r.ok?await r.json():null}catch(e){return null}};
let M=null,D=null,AGD=null,sk='ch1',rv='w';
const TV={'^GSPC':'SP:SPX','^IXIC':'NASDAQ:IXIC','^DJI':'DJ:DJI','^RUT':'TVC:RUT','^STOXX50E':'TVC:SX5E','^STOXX':'TVC:SXXP','^FCHI':'EURONEXT:PX1','^GDAXI':'XETR:DAX','^FTSE':'TVC:UKX','^SSMI':'SIX:SMI','FTSEMIB.MI':'FTSEMIB','^IBEX':'BME:IBC'};
const tvu=s=>'https://www.tradingview.com/chart/?symbol='+encodeURIComponent(s);
Object.assign(TV,{'^VIX':'TVC:VIX','^TNX':'TVC:US10Y','^FVX':'TVC:US05Y','^TYX':'TVC:US30Y','DX-Y.NYB':'TVC:DXY','EURUSD=X':'FX:EURUSD','GC=F':'TVC:GOLD','BZ=F':'TVC:UKOIL','CL=F':'TVC:USOIL',
 AAPL:'NASDAQ:AAPL',MSFT:'NASDAQ:MSFT',NVDA:'NASDAQ:NVDA',AMZN:'NASDAQ:AMZN',GOOGL:'NASDAQ:GOOGL',META:'NASDAQ:META',TSLA:'NASDAQ:TSLA',JPM:'NYSE:JPM',
 'ASML.AS':'EURONEXT:ASML','SAP.DE':'XETR:SAP','MC.PA':'EURONEXT:MC','NOVO-B.CO':'OMXCOP:NOVO_B','NESN.SW':'SIX:NESN','TTE.PA':'EURONEXT:TTE','SIE.DE':'XETR:SIE','AIR.PA':'EURONEXT:AIR'});
['XLK','XLC','XLY','XLF','XLI','XLV','XLP','XLE','XLB','XLU','XLRE'].forEach(x=>TV[x]='AMEX:'+x);
const tvs=s=>tvu(TV[s]||(/\.DE$/.test(s)?'XETR:'+s.slice(0,-3):/\.T$/.test(s)?'TSE:'+s.slice(0,-2):s));
let sz=localStorage.getItem('fx-secz')||'US';const SZL={US:'Fonds indiciels sectoriels du S&P 500 (SPDR). En haut, les secteurs qui montent le plus.',EU:'Fonds iShares STOXX Europe 600 par secteur (cotés à Francfort). En haut, les secteurs qui montent le plus.',AS:'Fonds NEXT FUNDS TOPIX-17 (Bourse de Tokyo), un par secteur japonais. En haut, les secteurs qui montent le plus.'};
let MAN=false,MT='';let iper=localStorage.getItem('fx-iper')||'d1';const PERL={d1:'1 jour',w1:'1 semaine',m1:'1 mois',y1:'1 an',y5:'5 ans',y10:'10 ans'};
function idxCard(x){const v=(x.p&&x.p[iper])||(iper==='y1'||iper==='m1'?(iper==='m1'?(x.cl||[]).slice(-22):x.cl):null);const ch=v&&v.length>1?+((v.at(-1)/v[0]-1)*100).toFixed(2):(iper==='d1'?x.ch1:iper==='w1'?x.ch5:iper==='m1'?x.ch21:iper==='y1'?x.ch252:null);
 return `<a class="ic" title="Ouvrir le graphique TradingView" href="${tvu(TV[x.s]||x.n)}" target="_blank" rel="noopener"><div class="ih"><b>${esc(x.n)} <small class="tvl">TradingView ↗</small></b><span>${nf(x.px,x.px>1000?0:2)}</span></div><div class="ir">${pc(ch)}<small>${esc(PERL[iper])}</small></div>${v&&v.length>1?spark(v,220,56,{c:ch>=0?'#16a34a':'#e0304a'}):'<p class="empty">Historique pas encore disponible pour cette durée.</p>'}<div class="ig"><span>jour ${pc(x.ch1)}</span><span>5 j ${pc(x.ch5)}</span><span>1 mois ${pc(x.ch21)}</span><span>depuis janv. ${pc(x.ytd)}</span></div></a>`}
$('fper').addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(!b)return;iper=b.dataset.p;localStorage.setItem('fx-iper',iper);render()});
function tbl(L){return `<table class="tbl"><thead><tr><th>Valeur</th><th>Cours</th><th>Jour</th><th>5 j</th><th>1 mois</th></tr></thead><tbody>${L.map(x=>`<tr><td><a href="${tvs(x.s)}" target="_blank" rel="noopener"><b>${esc(x.n)}</b></a></td><td>${nf(x.px)} <small>${esc(x.cur||'')}</small></td><td>${pc(x.ch1)}</td><td>${pc(x.ch5)}</td><td>${pc(x.ch21)}</td></tr>`).join('')}</tbody></table>`}
function newsHtml(L){return L.length?L.map(n=>`<li><a href="${safe(n.u)}" target="_blank" rel="noopener">${esc(n.t)}</a><div class="meta">${n.d?`<span>${esc(fS.format(new Date(n.d)))}</span>`:''}<span>${esc(n.s||'')}</span></div></li>`).join(''):'<li class="empty">Pas encore de news.</li>'}

const AK=[['CAC','CAC 40','#2f6fe4'],['EU','Europe','#8a4fe0'],['US','USA','#109a68'],['SPX','S&P 500','#0aa0b4'],['NDQ','Nasdaq','#e98a00'],['DOW','Dow','#d0337f'],['AS','Asie','#c2410c']];
let asel=new Set(AK.map(x=>x[0]));try{const v=JSON.parse(localStorage.getItem('fx-act'));if(Array.isArray(v))asel=new Set(v)}catch(e){}
const ac=document.getElementById('achips');
if(ac){ac.innerHTML=AK.map(([k,n,c])=>`<button class="chip ak" id="a-${k}" data-k="${k}" style="--ac:${c}">${n}</button>`).join('')+'<span class="sep"></span><button class="tg" data-all="1">Tout</button><button class="tg" data-all="0">Aucun</button>';
 ac.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k){asel.has(b.dataset.k)?asel.delete(b.dataset.k):asel.add(b.dataset.k)}else asel=b.dataset.all==='1'?new Set(AK.map(x=>x[0])):new Set();try{localStorage.setItem('fx-act',JSON.stringify([...asel]))}catch(x){}render()})}
const IDXK={'^GSPC':'SPX','^IXIC':'NDQ','^DJI':'DOW','^FCHI':'CAC'};
const showIdx=x=>(x.r==='US'&&asel.has('US'))||(x.r==='EU'&&asel.has('EU'))||(x.r==='AS'&&asel.has('AS'))||asel.has(IDXK[x.s]);
const usOn=()=>['US','SPX','NDQ','DOW'].some(k=>asel.has(k)),euOn=()=>asel.has('EU')||asel.has('CAC');
const NKW={CAC:/\b(CAC|France|French|Paris|Euronext|LVMH|TotalEnergies|Airbus)\b/i,EU:/\b(Europe|European|euro ?zone|Stoxx|DAX|FTSE|CAC|Germany|German|France|French|UK|Britain|London|Frankfurt|ECB|ASML|SAP|LVMH|Novo|Nestl)\w*/i,US:/\b(Wall Street|U\.S\.|US|America|Fed|S&P|Nasdaq|Dow|NYSE|Treasur)/,SPX:/S&P|SP ?500/i,NDQ:/Nasdaq|tech stocks|Nvidia|Apple|Microsoft|Meta|Alphabet|Amazon|Tesla/i,DOW:/\bDow\b/};
const newsOk=n=>[...asel].some(k=>NKW[k]&&NKW[k].test(n.t));
function renderActions(now){
 $('hours').innerHTML=hours(now);
 AK.forEach(([k])=>$('a-'+k).setAttribute('aria-pressed',asel.has(k)));
 $('colus').hidden=!usOn();$('coleu').hidden=!euOn();$('colas').hidden=!asel.has('AS');$('stusw').hidden=!usOn();$('steuw').hidden=!euOn();
 if(!M){return}
 const I=M.indices||[];document.querySelectorAll('#fper button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===iper));
 $('us').innerHTML=I.filter(x=>x.r==='US'&&showIdx(x)).map(idxCard).join('');
 $('eu').innerHTML=I.filter(x=>x.r==='EU'&&showIdx(x)).map(idxCard).join('');
 $('as').innerHTML=I.filter(x=>x.r==='AS'&&showIdx(x)).map(idxCard).join('')||'<p class="empty">Indices asiatiques au prochain passage du robot.</p>';
 $('risk').innerHTML=(M.risk||[]).map(x=>`<a class="qc k-${x.k}" href="${tvs(x.s)}" target="_blank" rel="noopener"><span>${esc(x.n)}</span><b>${x.k==='rate'?nf(x.px,2)+' %':nf(x.px,x.px<10?4:2)}</b><small>${x.k==='rate'?`<span class="${x.ch1>0?'d':'u'}">${x.ch1>0?'+':''}${nf(x.px-x.px/(1+(x.ch1||0)/100),2)} pt</span>`:pc(x.ch1)} jour · ${pc(x.ch5)} 5 j</small></a>`).join('');
 document.querySelectorAll('#fsec button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===sk));
 document.querySelectorAll('#fzone button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.z===sz));$('secleg').textContent=SZL[sz];
 const S=(M.sectors||[]).filter(x=>(x.r||'US')===sz&&x[sk]!=null).sort((a,b)=>b[sk]-a[sk]),mx=Math.max(.1,...S.map(x=>Math.abs(x[sk])));
 $('sec').innerHTML=`<div class="str">${S.map(x=>`<a class="sr wide lnk" href="${tvs(x.s)}" target="_blank" rel="noopener"><span class="sl2">${esc(x.n)} <small>${esc(x.s)}</small></span><span class="track"><span class="mid"></span><i class="${x[sk]>=0?'pos':'neg'}" style="width:${50*Math.abs(x[sk])/mx}%"></i></span><b class="${x[sk]>=0?'u':'d'}">${x[sk]>0?'+':''}${nf(x[sk])} %</b></a>`).join('')}</div>`;
 $('stus').innerHTML=tbl((M.stocks||[]).filter(x=>x.r==='US'));$('steu').innerHTML=tbl((M.stocks||[]).filter(x=>x.r==='EU'&&(asel.has('EU')||/\.PA$/.test(x.s))));
}
let bvs=null,bch=null,bcs=null,bm=[],bfirst=true,brange=365;
function drawBtc(b){
 const box=$('btcchart');if(!window.LightweightCharts){box.innerHTML='<p class="empty">Graphique indisponible (bibliothèque non chargée).</p>';return}
 const O=b.ohlc||[];if(!O.length){box.innerHTML='<p class="empty">Les bougies arrivent au prochain passage du robot (moins de 15 minutes).</p>';return}
 if(!bch){const dark=matchMedia('(prefers-color-scheme: dark)').matches;
  bch=LightweightCharts.createChart(box,{autoSize:true,layout:{background:{color:'transparent'},textColor:dark?'#cfd5db':'#3b444d',fontFamily:'Manrope'},grid:{vertLines:{color:dark?'#1f262e':'#eef1f4'},horzLines:{color:dark?'#1f262e':'#eef1f4'}},timeScale:{rightOffset:6},rightPriceScale:{borderVisible:false}});
  bcs=bch.addCandlestickSeries({upColor:'#16a34a',downColor:'#dc2626',borderVisible:false,wickUpColor:'#16a34a',wickDownColor:'#dc2626',priceFormat:{type:'price',precision:0,minMove:1}});
  bvs=bch.addHistogramSeries({priceFormat:{type:'volume'},priceScaleId:'vol',lastValueVisible:false,priceLineVisible:false});bch.priceScale('vol').applyOptions({scaleMargins:{top:.8,bottom:0}});
  bm=[[20,'#2563eb'],[50,'#e98a00'],[200,'#8a4fe0']].map(([n,c])=>({n,s:bch.addLineSeries({color:c,lineWidth:n===200?2:1.5,priceLineVisible:false,lastValueVisible:false})}))}
 bcs.setData(O.map(x=>({time:x[0],open:x[1],high:x[2],low:x[3],close:x[4]})));
 bvs.setData(O.filter(x=>x[5]!=null).map(x=>({time:x[0],value:x[5]*1e6,color:x[4]>=x[1]?'rgba(22,163,74,.45)':'rgba(220,38,38,.45)'})));
 bm.forEach(({n,s})=>{const out=[];let t=0;O.forEach((x,i)=>{t+=x[4];if(i>=n)t-=O[i-n][4];if(i>=n-1)out.push({time:x[0],value:t/n})});s.setData(out)});
 if(bfirst){setRange();bfirst=false}
}
let vr=+(localStorage.getItem('fx-vr')||365);
function drawVol(b){const O=(b.ohlc||[]).filter(x=>x[5]>0);if(O.length<40){$('vchart').innerHTML='<p class="empty">Volumes au prochain passage du robot.</p>';return}
 document.querySelectorAll('#fvr button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.r===vr));
 const ma=O.map((_,i)=>i<29?null:O.slice(i-29,i+1).reduce((a,x)=>a+x[5],0)/30);const n=Math.min(vr,O.length),V=O.slice(-n),M=ma.slice(-n);
 const W=900,H=220,P={l:44,r:8,t:10,b:22},mx=Math.max(...V.map(x=>x[5]))*1.05,X=i=>P.l+(W-P.l-P.r)*(i+.5)/n,bw=Math.max(1,(W-P.l-P.r)/n*.75),Y=v=>P.t+(H-P.t-P.b)*(1-v/mx);
 const gs=[];const st=mx/1000>80?20:mx/1000>40?10:5;for(let v=0;v<=mx/1000;v+=st)gs.push(v);
 const ms=[];let lm=-1;V.forEach((x,i)=>{const d=new Date(x[0]*1000),m=d.getMonth();if(m!==lm&&d.getDate()<8){lm=m;if(n<=120||m%(n>400?3:2)===0)ms.push([i,d.toLocaleDateString('fr-FR',{month:'short',year:n>400?'2-digit':undefined})])}});
 const path=M.map((v,i)=>v==null?'':(M[i-1]==null?'M':'L')+X(i).toFixed(1)+' '+Y(v).toFixed(1)).join('');
 $('vchart').innerHTML=`<svg viewBox="0 0 ${W} ${H}" class="vsvg" role="img" aria-label="Volumes quotidiens du Bitcoin">${gs.map(v=>`<line x1="${P.l}" x2="${W-P.r}" y1="${Y(v*1000)}" y2="${Y(v*1000)}" stroke="currentColor" opacity=".1"/><text x="${P.l-6}" y="${Y(v*1000)+4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".6">${v}</text>`).join('')}${ms.map(([i,l])=>`<text x="${X(i)}" y="${H-5}" font-size="11" fill="currentColor" opacity=".6" text-anchor="middle">${l}</text>`).join('')}${V.map((x,i)=>`<rect x="${(X(i)-bw/2).toFixed(1)}" y="${Y(x[5]).toFixed(1)}" width="${bw.toFixed(1)}" height="${(H-P.b-Y(x[5])).toFixed(1)}" fill="${x[4]>=x[1]?'#16a34a':'#dc2626'}" opacity=".55"><title>${new Date(x[0]*1000).toLocaleDateString('fr-FR')} : ${nf(x[5]/1000,1)} Md$</title></rect>`).join('')}<path d="${path}" fill="none" stroke="#2563eb" stroke-width="2"/></svg>`;
 const avg=a=>a.reduce((s,x)=>s+x,0)/Math.max(1,a.length),v1=O.at(-1)[5],a30=avg(O.slice(-30).map(x=>x[5])),p30=avg(O.slice(-60,-30).map(x=>x[5])),a365=avg(O.slice(-365).map(x=>x[5])),tr=p30?(a30/p30-1)*100:null;
 $('vstats').innerHTML=`<div><span>Aujourd'hui (journée en cours)</span><b>${nf(v1/1000,1)} Md$</b></div><div><span>Moyenne 30 j</span><b>${nf(a30/1000,1)} Md$</b></div><div><span>Tendance (30 j vs 30 j d'avant)</span><b class="${tr>=0?'u':'d'}">${tr==null?'–':(tr>0?'+':'')+nf(tr,0)+' %'}</b></div><div><span>Moyenne 1 an</span><b>${nf(a365/1000,1)} Md$</b></div>`}
$('fvr').addEventListener('click',e=>{const x=e.target.closest('button[data-r]');if(!x)return;vr=+x.dataset.r;localStorage.setItem('fx-vr',vr);if(M&&M.btc)drawVol(M.btc)});
function setRange(){if(!bch)return;const n=(M.btc.ohlc||[]).length;bch.timeScale().setVisibleLogicalRange({from:Math.max(0,n-brange),to:n+4});document.querySelectorAll('#fbr button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.r===brange))}
function renderBtc(now){
 if(!M||!M.btc||!M.btc.px){$('btop').innerHTML='<p class="empty">Les données Bitcoin arrivent au prochain passage du robot (moins de 15 minutes).</p>';return}
 const b=M.btc;
 $('btop').href=tvu('BITSTAMP:BTCUSD');$('btop').innerHTML=`<div class="bt1"><span class="k">Bitcoin (BTC) · graphique TradingView ↗</span><b>${nf(b.px,0)} $</b>${b.eur?`<span class="eur">${nf(b.eur,0)} €</span>`:''}</div><div class="bt2"><span>24 h ${pc(b.ch1)}</span><span>7 j ${pc(b.ch7)}</span><span>30 j ${pc(b.ch30)}</span><span>1 an ${pc(b.ch365)}</span></div>`;
 const ma=b.cl.map((_,i)=>i<199?null:Math.round(b.cl.slice(i-199,i+1).reduce((a,c)=>a+c,0)/200));
 drawBtc(b);drawVol(b);
 const dATH=b.ath?((b.px/b.ath-1)*100):null;
 const tiles=[
  ['Plus haut historique',b.ath?nf(b.ath,0)+' $':'–',b.ath?`le ${esc(fD.format(new Date(b.athD)))} · ${pc(dATH)} depuis`:''],
  ['Moyenne 200 jours',b.ma200?nf(b.ma200,0)+' $':'–',b.ma200?(b.px>b.ma200?'<span class="u">cours au-dessus : tendance de fond haussière</span>':'<span class="d">cours en dessous : tendance de fond baissière</span>'):''],
  ['Sur 52 semaines',b.lo52?nf(b.lo52,0)+' – '+nf(b.hi52,0)+' $':'–',b.lo52?`position : ${Math.round(100*(b.px-b.lo52)/((b.hi52-b.lo52)||1))} % de la fourchette`:''],
  ['Dominance du Bitcoin',b.dom?nf(b.dom,1)+' %':'–','part du Bitcoin dans la valeur totale des cryptos'],
  ['Prochain halving',b.halving?'≈ '+esc(fD.format(new Date(b.halving.est))):'–',b.halving?`dans ${b.halving.left.toLocaleString('fr-FR')} blocs (bloc ${b.halving.block.toLocaleString('fr-FR')}) · la récompense passera à ${String(b.halving.reward).replace('.',',')} BTC`:''],
  ...(()=>{const O=(b.ohlc||[]).filter(x=>x[5]>0);if(!O.length)return [];const v=O.at(-1)[5],a30=O.slice(-31,-1).reduce((s,x)=>s+x[5],0)/Math.max(1,O.slice(-31,-1).length);return [['Volume échangé (dernier jour)',nf(v/1000,1)+' Md$',`moyenne 30 jours : ${nf(a30/1000,1)} Md$ · ${v>a30?'<span class="u">au-dessus</span>':'<span class="d">en dessous</span>'} de la moyenne`]]})()];
 const TL=['https://www.tradingview.com/chart/?symbol=BITSTAMP%3ABTCUSD','https://www.tradingview.com/chart/?symbol=BITSTAMP:BTCUSD','https://www.tradingview.com/chart/?symbol=BITSTAMP%3ABTCUSD','https://www.coingecko.com/en/global-charts','https://mempool.space/','https://www.tradingview.com/chart/?symbol=BITSTAMP%3ABTCUSD'];
 $('btiles').innerHTML=tiles.map(([k,v,s],i)=>`<a class="box bt lnk" href="${TL[i]}" target="_blank" rel="noopener"><span class="k">${k} ↗</span><b>${v}</b><small>${s}</small></a>`).join('');
 const e=M.eth||{},t=M.t3||{};
 if(e.px){const ema=e.cl.map((_,i)=>i<199?null:Math.round(e.cl.slice(i-199,i+1).reduce((a,c)=>a+c,0)/200));
  $('eth').innerHTML=`<a class="lnk" href="${tvu('BITSTAMP:ETHUSD')}" target="_blank" rel="noopener"><div class="ch3"><span class="k">Ethereum (ETH) · TradingView ↗</span><b>${nf(e.px,0)} $</b><div class="bt2"><span>24 h ${pc(e.ch1)}</span><span>7 j ${pc(e.ch7)}</span><span>30 j ${pc(e.ch30)}</span><span>1 an ${pc(e.ch365)}</span></div></div>${spark(e.cl,600,140,{c:'#8a4fe0',series:[{v:ema,c:'#2f6fe4',dash:'6 4'}]})}</a>
  <div class="mini3"><a class="lnk" href="${tvu('BINANCE:ETHBTC')}" target="_blank" rel="noopener"><span class="k">ETH/BTC ↗</span><b>${e.ethbtc?nf(e.ethbtc,4):'–'}</b><small>en hausse = l'ETH fait mieux que le Bitcoin</small></a><a class="lnk" href="https://www.tradingview.com/chart/?symbol=BITSTAMP%3AETHUSD" target="_blank" rel="noopener"><span class="k">Plus haut historique ↗</span><b>${e.ath?nf(e.ath,0)+' $':'–'}</b><small>${e.ath?esc(fD.format(new Date(e.athD)))+' · '+pc((e.px/e.ath-1)*100):''}</small></a><a class="lnk" href="https://www.coingecko.com/en/global-charts" target="_blank" rel="noopener"><span class="k">Dominance ETH ↗</span><b>${e.dom?nf(e.dom,1)+' %':'–'}</b><small>moyenne 200 j : ${e.ma200?nf(e.ma200,0)+' $':'–'}</small></a></div>`}
 else $('eth').innerHTML='<p class="empty">Données Ethereum au prochain passage du robot.</p>';
 if(t.v){const bn=v=>v>=1e12?nf(v/1e12,2)+' T$':nf(v/1e9,0)+' Md$';const h=(t.h||[]).map(x=>x[1]);
  $('t3').innerHTML=`<a class="lnk" href="${tvu('CRYPTOCAP:TOTAL3')}" target="_blank" rel="noopener"><div class="ch3"><span class="k">TOTAL3 · TradingView ↗</span><b>${bn(t.v)}</b><div class="bt2"><span>24 h ${pc(t.ch1)}</span><span>7 j ${pc(t.ch7)}</span><span>30 j ${pc(t.ch30)}</span></div></div>${h.length>3?spark(h,600,140,{c:'#0aa0b4'}):''}</a><p class="legend" style="display:block;margin:8px 0 0">Capitalisation de toutes les cryptos sauf Bitcoin et Ethereum : le baromètre des « altcoins ». Marché crypto total : ${bn(t.tot)} (${pc(t.totCh)} sur 24 h). Source : <a href="https://www.coingecko.com/en/global-charts" target="_blank" rel="noopener">CoinGecko ↗</a>. Les variations 7 et 30 jours se remplissent au fil des jours (historique tenu par le robot).</p>`}
 else $('t3').innerHTML='<p class="empty">TOTAL3 au prochain passage du robot.</p>';
 if(b.fng){const v=b.fng.v,col=v<25?'#e0304a':v<45?'#e98a00':v<55?'#9aa3ad':v<75?'#65a30d':'#16a34a';
  const FR={'Extreme Fear':'Peur extrême','Fear':'Peur','Neutral':'Neutre','Greed':'Avidité','Extreme Greed':'Avidité extrême'};
  const a=Math.PI*(1-v/100),x=60+48*Math.cos(a),y=60-48*Math.sin(a);
  $('fng').innerHTML=`<svg viewBox="0 0 120 70" class="gauge" aria-hidden="true"><defs><linearGradient id="gg"><stop offset="0" stop-color="#e0304a"/><stop offset=".5" stop-color="#e9c300"/><stop offset="1" stop-color="#16a34a"/></linearGradient></defs><path d="M12 60 A48 48 0 0 1 108 60" fill="none" stroke="url(#gg)" stroke-width="10" stroke-linecap="round"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="var(--bg)" stroke="currentColor" stroke-width="3"/></svg><div class="fv" style="color:${col}"><b>${v}</b><span>${esc(FR[b.fng.l]||b.fng.l)}</span></div><div class="fh">${b.fng.h.map(x=>`<i style="height:${Math.max(4,x)}%;background:${x<25?'#e0304a':x<45?'#e98a00':x<55?'#9aa3ad':x<75?'#65a30d':'#16a34a'}" title="${x}"></i>`).join('')}</div><p class="legend" style="display:block;margin:6px 0 0"><a href="https://alternative.me/crypto/fear-and-greed-index/" target="_blank" rel="noopener">Source : alternative.me ↗</a> · 30 derniers jours. 0 = peur extrême (souvent proche des points bas), 100 = avidité extrême (souvent proche des sommets).</p>`}
 else $('fng').innerHTML='<p class="empty">Indice indisponible pour le moment.</p>';
}
function posHtml(k,x){const w=x.w||[];if(!w.length)return '';const L=w[0],P=w[1]||L,net=a=>a[0]-a[1],pct=a=>a[0]+a[1]?Math.round(100*(a[0]-a[1])/(a[0]+a[1])):0;
 const G=[['am','Gérants d\'actifs'],['lm','Fonds spéculatifs'],['dl','Banques (dealers)'],['nr','Retail']];
 const sp=w.slice().reverse().map(r=>net(r.lm)),sa=w.slice().reverse().map(r=>net(r.am));
 return `<a class="box pos lnk" href="https://www.cftc.gov/dea/futures/financial_lf.htm" target="_blank" rel="noopener"><div class="ph"><b>${esc(x.n)}</b><small>rapport du ${esc(fD.format(new Date(L.d)))} ↗</small></div>${G.map(([g,n])=>{const v=pct(L[g]),dv=net(L[g])-net(P[g]);return `<div class="pr"><span>${n}</span><span class="pbar"><i class="${v>=0?'pos':'neg'}" style="width:${Math.min(50,Math.abs(v)/2)}%;${v>=0?'left:50%':'right:50%'}"></i></span><b class="${v>=0?'u':'d'}">${v>0?'+':''}${v} %</b><small>${dv>0?'+':''}${dv.toLocaleString('fr-FR')} contrats sur 1 sem.</small></div>`}).join('')}<div class="psp"><small>Net des fonds spéculatifs (orange) et des gérants d'actifs (bleu), 26 semaines</small>${(()=>{const all=[...sa,...sp,0],mn=Math.min(...all),mx=Math.max(...all),W=300,H=54,X=i=>i/(sa.length-1||1)*W,Y=v=>H-3-(v-mn)/((mx-mn)||1)*(H-6),pth=a=>a.map((v,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)).join('');return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="spk" aria-hidden="true"><line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="currentColor" opacity=".25" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/><path d="${pth(sa)}" fill="none" stroke="#2563eb" stroke-width="1.8" vector-effect="non-scaling-stroke"/><path d="${pth(sp)}" fill="none" stroke="#e98a00" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>`})()}</div></a>`}
function render(){const now=new Date();
 if(PAGE==='actions')renderActions(now);else renderBtc(now);
 {const P=(M&&M.pos&&M.pos.c)||{},K=PAGE==='actions'?['SPX','NDQ','DOW','RUT']:['BTC','ETH'];$('pos').innerHTML=K.filter(k=>P[k]).map(k=>posHtml(k,P[k])).join('')||'<p class="empty">Positionnement au prochain passage du robot (données CFTC).</p>'}
 const g=PAGE==='actions'?'STK':'CRY';
 $('news').innerHTML=newsHtml(((D&&D.assets&&D.assets.news)||[]).filter(n=>n.c&&n.c[0]===g&&(PAGE!=='actions'||newsOk(n))).slice(0,40));
 if(PAGE==='actions'&&D){const cs=[...(usOn()?['USD']:[]),...(euOn()?['EUR','GBP','CHF']:[]),...(asel.has('AS')?['AUD']:[])];
  document.querySelectorAll('#frdv button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===rv));
  const lim=rv==='w'?(()=>{const e=new Date(now);e.setDate(e.getDate()+((7-e.getDay())%7));e.setHours(23,59,59);return e})():new Date(+now+31*864e5);
  const ev=(D.events||[]).filter(e=>cs.includes(e.c)&&e.i==='High'&&new Date(e.d)>now-36e5&&new Date(e.d)<=lim).map(e=>({d:new Date(e.d),c:[e.c],t:e.t+(e.f?' · prévu '+e.f:''),u:e.u}));
  const ag=(AGD||[]).map(a=>({d:new Date(a.d.length===10?a.d+'T12:00:00':a.d),all:a.d.length===10,c:a.c,t:a.t,u:a.u})).filter(a=>a.d>now-864e5&&a.d<=lim&&a.c.some(c=>cs.includes(c)));
  const L=[...ev,...ag].sort((a,b)=>a.d-b.d);
  const fd=new Intl.DateTimeFormat('fr-FR',{weekday:'short',day:'numeric',month:'short'});
  $('rdv').innerHTML=L.length?L.map(e=>`<li><span class="tm">${esc(e.all?fd.format(e.d):fT.format(e.d))}</span><span><a href="${safe(e.u)}" target="_blank" rel="noopener">${e.c.length>=4?'<span class="pill p-ALL">tous</span>':e.c.map(c=>`<span class="pill p-${esc(c)}">${esc(c)}</span>`).join(' ')} ${esc(e.t)} ↗</a></span></li>`).join(''):`<li class="empty">Rien de majeur ${rv==='w'?'d\'ici la fin de la semaine':'dans les 30 prochains jours'}.</li>`;
  $('rdvleg').textContent=rv==='w'?'Annonces à fort impact jusqu\'à dimanche, plus les grands rendez-vous (banques centrales, sommets, élections).':'30 prochains jours : le détail des chiffres n\'est connu que pour la semaine en cours (ForexFactory) ; au-delà, les réunions des banques centrales et les grands rendez-vous.';}
 $('status').innerHTML=M&&M.updated?'Données du '+esc(fS.format(new Date(M.updated))):'Chargement…';
 $('src').innerHTML=((M&&M.sources)||[]).map(s=>`<li>${esc(s.label)} : ${s.ok?'OK':'en panne ('+esc(s.err)+')'}</li>`).join('');
}
const RSL={'pre-eu':'Avant l\'ouverture Europe','pre-us':'Avant l\'ouverture US','close-eu':'Clôture Europe','close-us':'Clôture US'};let RA=null,rsi=null;
const VB={ok:['✅','prévision confirmée'],ko:['❌','prévision démentie'],mixte:['➖','en partie']};
const RSM=['gen','syd','tyo','ldn','ny'],RSB={gen:'📋 Général',syd:'🇦🇺 Sydney',tyo:'🇯🇵 Tokyo',ldn:'🇬🇧 Londres',ny:'🇺🇸 New York'},RSN={syd:['23 h 45 la veille','7 h 45'],tyo:['23 h 45 la veille','7 h 45'],ldn:['7 h 45','17 h 45'],ny:['14 h 45','22 h 45']},ALI={'pre-eu':'pre-ldn','close-eu':'close-ldn','pre-us':'pre-ny','close-us':'close-ny'};
let rsk=localStorage.getItem('fx-rsk2')||'gen',rsp=null;
const raPts=b=>`<p><b>${esc(b.title)}</b></p><ul>${(b.points||[]).map(p=>{const u0=(p.s||[]).map(x=>x.u).find(u=>/^https?:\/\//.test(u||''));const v=VB[p.v];return `<li${u0?` class="rlk" data-u="${esc(u0)}"`:''}>${v?`<span class="rkv" title="${v[1]}">${v[0]}</span> `:''}${esc(p.t)}${(p.s||[]).length?'<br><span class="src">'+p.s.filter(x=>/^https?:\/\//.test(x.u||'')).map(x=>`<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.n||'source')} ↗</a>`).join(' · ')+'</span>':''}</li>`}).join('')}</ul>`;
function renderRA(){const I=((RA&&RA.items)||[]).map(x=>({...x,slot:ALI[x.slot]||x.slot})).sort((a,b)=>b.at.localeCompare(a.at));const last=k=>I.find(x=>x.slot===k);
 $('frs').innerHTML=RSM.map(k=>{const l=k==='gen'?null:[last('pre-'+k),last('close-'+k)].filter(Boolean).sort((a,b)=>b.at.localeCompare(a.at))[0];return `<button data-k="${k}" aria-pressed="${k===rsk}">${RSB[k]}${l?` <small>${esc(fS.format(new Date(l.at)))}</small>`:''}</button>`}).join('');
 if(rsk==='gen'){const G=RA&&RA.gen&&RA.gen.blocks&&RA.gen.blocks.length?RA.gen:null;
  $('rsleg').textContent=G?'Résumé des derniers récaps de Sydney, Tokyo, Londres et New York, mis à jour à chaque récap'+(G.at?' · '+fS.format(new Date(G.at)):'')+'.':'Les points clés du dernier récap de chaque place.';
  $('rsa').innerHTML=G?G.blocks.map(raPts).join(''):(RSM.slice(1).map(k=>{const R=[last('pre-'+k),last('close-'+k)].filter(Boolean).sort((a,b)=>b.at.localeCompare(a.at))[0];if(!R||!R.blocks||!R.blocks[0])return '';return raPts({title:RSB[k]+' · '+(/^close/.test(R.slot)?'clôture':'avant ouverture')+' · '+fS.format(new Date(R.at)),points:(R.blocks[0].points||[]).slice(0,2)})}).join('')||'<p class="empty">Le premier récap arrive avant la prochaine ouverture.</p>');return}
 const P=last('pre-'+rsk),C=last('close-'+rsk);let ph=rsp;if(!ph)ph=C&&(!P||C.at>P.at)?'close':'pre';const R=ph==='close'?C:P;
 const sub=`<div class="filt rsub"><button data-p="pre" aria-pressed="${ph==='pre'}">Avant l'ouverture${P?' <small>'+esc(fS.format(new Date(P.at)))+'</small>':''}</button><button data-p="close" aria-pressed="${ph==='close'}">Clôture${C?' <small>'+esc(fS.format(new Date(C.at)))+'</small>':''}</button></div>`;
 $('rsleg').textContent=ph==='close'?'Ce qui s\'est passé pendant la séance, puis les prévisions du récap d\'avant-ouverture confrontées aux résultats (✅ confirmée, ❌ démentie, ➖ en partie).':'Ce qui s\'est passé depuis la séance précédente, ce qui pourrait se passer et ce qu\'il faut regarder. Pas de conseil d\'achat ou de vente.';
 $('rsa').innerHTML=sub+(R?(R.blocks||[]).map(raPts).join(''):`<p class="empty">Pas encore de récap ${ph==='close'?'de clôture':'d\'avant-ouverture'} pour ${esc({syd:'Sydney',tyo:'Tokyo',ldn:'Londres',ny:'New York'}[rsk])}. Il arrive en semaine vers ${RSN[rsk][ph==='close'?1:0]} (heure de Paris).</p>`)}
$('frs').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;rsk=b.dataset.k;rsp=null;localStorage.setItem('fx-rsk2',rsk);renderRA()});
$('rsa').addEventListener('click',e=>{const sb=e.target.closest('.rsub button[data-p]');if(sb){rsp=sb.dataset.p;renderRA();return}const li=e.target.closest('li[data-u]');if(li&&!e.target.closest('a'))window.open(li.dataset.u,'_blank','noopener')});
async function load(ev){MAN=ev instanceof Event;MT=new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});let ag;[M,D,ag,RA]=await Promise.all([opt('markets.json'),opt('data.json'),PAGE==='actions'?opt('agenda.json'):null,PAGE==='actions'?opt('recap-actions.json'):null]);AGD=ag&&ag.items;render();if(PAGE==='actions')renderRA()}
$('fzone').addEventListener('click',e=>{const b=e.target.closest('button[data-z]');if(!b)return;sz=b.dataset.z;localStorage.setItem('fx-secz',sz);render()});
$('fsec').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sk=b.dataset.k;render()});
$('reload').addEventListener('click',load);
$('fbr').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;brange=+b.dataset.r;setRange()});
$('frdv').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;rv=b.dataset.v;render()});
{const bar=document.querySelector('.bar'),hdr=document.querySelector('header');if(bar&&hdr){const st=()=>bar.classList.toggle('stuck',bar.getBoundingClientRect().top<=hdr.offsetHeight+1);addEventListener('scroll',st,{passive:true});addEventListener('resize',st);st()}}
render();load();setInterval(render,60000);setInterval(load,300000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
}
