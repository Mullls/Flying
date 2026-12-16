{
const $=id=>document.getElementById(id)||document.createElement('div');
const PAGE=document.body.dataset.page||'home';
const GRP=['STK','CRY'],GL={STK:'Actions',CRY:'Crypto'};
const CUR=['EUR','USD','GBP','CHF','AUD','CAD','NZD'];
const BANKS={
 EUR:{n:'BCE',u:'https://www.ecb.europa.eu/press/html/index.fr.html'},
 USD:{n:'Fed',u:'https://www.federalreserve.gov/newsevents.htm'},
 GBP:{n:'Banque d\'Angleterre',u:'https://www.bankofengland.co.uk/news'},
 CHF:{n:'BNS (SNB)',u:'https://www.snb.ch/fr/'},
 AUD:{n:'RBA',u:'https://www.rba.gov.au/media-releases/'},
 CAD:{n:'Banque du Canada',u:'https://www.banqueducanada.ca/'},
 NZD:{n:'RBNZ',u:'https://www.rbnz.govt.nz/news-and-events'}};
const KW={EUR:/\b(euro|ecb|eur\/|\/eur|german|germany|lagarde|eurozone|eu)\b/i,USD:/\b(us dollar|usd|fed|federal reserve|fomc|us|dow jones|s&p 500|nasdaq|treasury|powell|nfp)\b/i,GBP:/\b(pound|sterling|gbp|boe|bailey|uk|britain|british)\b/i,CHF:/\b(swiss|snb|franc|chf)\b/i,AUD:/\b(australian|australia|aud|rba|aussie)\b/i,CAD:/\b(canadian|canada|cad|boc|loonie)\b/i,NZD:/\b(nzd|rbnz|new zealand|kiwi)\b/i};
const CBRE=/(rate|statement|press conference|monetary policy|projections|speaks|minutes)/i;
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
const safeUrl=u=>/^https?:\/\//.test(u)?esc(u):'#';
const FR=t=>t.replace(/Press Conference/,'Conférence de presse').replace(/Rate Statement/,'Communiqué de taux').replace(/ Speaks$/,' : discours').replace(/Economic Projections/,'Projections économiques').replace(/Monetary Policy Statement/,'Rapport de politique monétaire').replace(/Monetary Policy Assessment/,'Décision de politique monétaire').replace(/Meeting Minutes/,'Compte rendu de réunion').replace(/Bank Holiday/,'Jour férié');
const fT=new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit'});
const fD=new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const fS=new Intl.DateTimeFormat('fr-FR',{weekday:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
const fN=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short'});
const dk=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
let MRA=+(localStorage.getItem('fx-mra')||0),WKO=0,DYO=0,MRD=new Set(JSON.parse(localStorage.getItem('fx-mread')||'[]')),RKH=new Set(JSON.parse(localStorage.getItem('fx-rk')||'[]')),RT=null,RH=[],AN=[],AQ=[],MJ=[],DEC=null,shw=localStorage.getItem('fx-strk')||'ch1',EV=[],NW=[],CB={},UPD=null,SRC=[],COT={},TECH={},WD=[],ARC=[],AG=[],RC=null,view='list',mref=null,selDay=null;const openSc=new Set();
// Week-end : la semaine en cours est terminée, la vue Semaine s'ouvre sur la semaine suivante (avec ses alertes ⏰).
{const wd=new Date().getDay();if(wd===6||wd===0)WKO=1}
let sel=new Set(CUR),imp='all',imps=new Set(['High','Medium']),typ='all';
try{view=localStorage.getItem('fx-view')||'list';const s=JSON.parse(localStorage.getItem('fx-sel'));if(Array.isArray(s))sel=new Set(s.filter(c=>CUR.includes(c)||GRP.includes(c)));const i2=JSON.parse(localStorage.getItem('fx-imps'));if(Array.isArray(i2))imps=new Set(i2);typ=localStorage.getItem('fx-typ')||'all'}catch(e){}
const save=()=>{try{localStorage.setItem('fx-sel',JSON.stringify([...sel]));localStorage.setItem('fx-imps',JSON.stringify([...imps]));localStorage.setItem('fx-typ',typ);localStorage.setItem('fx-view',view)}catch(e){}};
const chips=$('chips');
chips.innerHTML=CUR.map(c=>`<button class="chip" id="c-${c}" data-c="${c}">${c}</button>`).join('')+(PAGE==='home'?'<span class="vsep" aria-hidden="true"></span>'+GRP.map(g=>`<button class="chip g" id="c-${g}" data-c="${g}">${GL[g]}</button>`).join(''):'')+`<span class="sep"></span><span class="status" id="status">Chargement…</span><button class="tg" id="all">Toutes</button><button class="tg" id="none">Aucune</button>`;
chips.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.id==='reload')return;
 if(b.dataset.c){sel.has(b.dataset.c)?sel.delete(b.dataset.c):sel.add(b.dataset.c)}
 else if(b.id==='all')sel=new Set([...CUR,...GRP.filter(g=>sel.has(g))]);else if(b.id==='none')sel=new Set(GRP.filter(g=>sel.has(g)));
 save();render()});
const GSW=new Set('that this with from have will were been says said after over into than more about amid what when their they them also could would should just your other some there which while being under news live update updates breaking financialjuice reuters report reports according first last week year years today latest again through still dans pour avec sont mais plus sans leur cette entre apres selon january february march april june july august september october november december monday tuesday wednesday thursday friday saturday sunday expected'.split(' ')),GSY={quake:'earthquake',ceasefire:'truce',blast:'explosion',explode:'explosion',exploded:'explosion',explosions:'explosion'};
const gnw=w=>{w=w.replace(/[’']s$/,'').replace(/^['’]|['’]$/g,'');if(w.length>4&&/[^s]s$/.test(w))w=w.slice(0,-1);return GSY[w]||w};
const gkw=t=>{const o=new Map();for(const m of String(t).replace(/^FinancialJuice:\s*/i,'').replace(/\s+-\s+[^-]+$/,'').matchAll(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’-]{3,}/g)){const w=gnw(m[0].toLowerCase());if(w.length>=4&&!GSW.has(w))o.set(w,(o.get(w)||0)|(/^[A-ZÀ-Ý]/.test(m[0])?1:0))}return o};
const gsame=(x,y)=>{let c=0,p=0;for(const[w,f]of x)if(y.has(w)){c++;if(f|y.get(w))p++}const m=Math.min(x.size,y.size);return m>0&&c>=2&&(c/m>=0.5||p>=2||(c>=3&&c/m>=0.3))};
// Regroupe les articles du même sujet (mots-clés communs, moins de 24 h d'écart) ; L trié du plus récent au plus ancien.
const groupNews=L=>{const W=L.map(n=>gkw(n.t)),P=L.map((_,i)=>i),f=i=>P[i]===i?i:(P[i]=f(P[i]));for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(Math.abs(L[i].d-L[j].d)<864e5&&f(i)!==f(j)&&gsame(W[i],W[j]))P[Math.max(f(i),f(j))]=Math.min(f(i),f(j));const G=new Map();L.forEach((n,i)=>{const r=f(i);if(!G.has(r))G.set(r,{m:[]});G.get(r).m.push(n)});return [...G.values()]};
const GXO=new Set();
const hl=(t,Q)=>{let h=esc(t);if(!Q||!Q.length)return h;const src=NRM(t);const mk=new Array(t.length).fill(0);for(const w of Q){let i=0;while((i=src.indexOf(w,i))>=0){for(let k=i;k<i+w.length;k++)mk[k]=1;i+=w.length}}if(!mk.some(Boolean))return h;let o='',on=0;for(let i=0;i<t.length;i++){if(mk[i]&&!on){o+='<mark>';on=1}if(!mk[i]&&on){o+='</mark>';on=0}o+=esc(t[i])}return o+(on?'</mark>':'')};
const NRM=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();let NQ='';
let nf='all',NK=localStorage.getItem('fx-nk')||'all';const NXO=new Set();const NKL={cat:['🌪️','Catastrophe naturelle'],cb:['🏦','Banque centrale'],geo:['⚔️','Géopolitique, conflit'],eco:['📊','Économie'],pol:['🏛️','Politique'],mkt:['📈','Marchés'],oth:['📰','Autre']};const BIG=0.15,BIGC={STK:.2,CRY:.5,CAC:.2},RXL={STK:'S&P 500',CRY:'Bitcoin',CAC:'CAC 40'},big=r=>Math.abs(r.v)>=(BIGC[r.c]||BIG);
const fp=v=>(v>0?'+':'')+v.toFixed(2).replace('.',',')+' %';
const rxh=r=>`<span class="rx ${r.v>0?'up':r.v<0?'dn':''}" title="${esc(r.pair)} sur ${r.m} min${r.partial?' (en cours)':''}">${esc(RXL[r.c]||r.c)} ${fp(r.v)}</span>${big(r)?' <span class="big">a compté</span>':''}`;
$('nf').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;nf=b.dataset.n;render()});
if($('nq')&&$('nq').tagName==='INPUT'){let qt=null;const q=$('nq'),x=$('nqx');q.addEventListener('input',()=>{x.hidden=!q.value;clearTimeout(qt);qt=setTimeout(()=>{NQ=q.value.trim();render()},200)});x.onclick=()=>{q.value='';x.hidden=true;NQ='';render();q.focus()}}
$('nk').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;NK=b.dataset.k;localStorage.setItem('fx-nk',NK);render()});
$('news').addEventListener('click',e=>{const gb=e.target.closest('button.gmore');if(gb){const u=gb.dataset.g,ul=gb.nextElementSibling,op=ul.hidden;ul.hidden=!op;op?GXO.add(u):GXO.delete(u);gb.firstChild.textContent=(op?'▴':'▾')+gb.firstChild.textContent.slice(1);return}const a=e.target.closest('a.nt[data-x]');if(!a||e.metaKey||e.ctrlKey)return;e.preventDefault();const li=a.closest('li'),u=li.dataset.mu,x=li.querySelector('.nx');const op=x.hidden;x.hidden=!op;op?NXO.add(u):NXO.delete(u);a.querySelector('.more').textContent=op?'▴':'▾'});
const pk=e=>'fx-plan:'+e.c+'|'+e.t+'|'+e.d.toISOString();
const getPlan=e=>{try{return JSON.parse(localStorage.getItem(pk(e)))||{}}catch(x){return{}}};
function scHtml(e,id){const p=getPlan(e),st=e.st||{},filled=p.up||p.dn;
 const hi=st.hi||e.f||'la prévision',lo=st.lo||e.f||'la prévision';
 let res='';if(e.a){const a=parseFloat(e.a),f=parseFloat(e.f);if(!isNaN(a)&&!isNaN(f))res=`<div class="res">Publié ${esc(e.a)} contre ${esc(e.f)} prévu : ${a>f?'<b>fort</b>':a<f?'<b>faible</b>':'conforme'}</div>`}
 else if(e.rx&&e.d<new Date())res=`<div class="res">Réaction du marché : ${rxh(e.rx)}</div>`;
 return `<details class="sc" data-id="${id}"${openSc.has(id)?' open':''}><summary><b>Mon plan</b>${filled?' · rempli':''}</summary><div class="row2"><div><label for="u-${id}">Si le chiffre sort fort (au-dessus de ${esc(hi)})</label><textarea id="u-${id}" data-k="up">${esc(p.up||'')}</textarea></div><div><label for="d-${id}">Si le chiffre sort faible (en dessous de ${esc(lo)})</label><textarea id="d-${id}" data-k="dn">${esc(p.dn||'')}</textarea></div>${res}<div class="res"><a href="${e.c==='USD'?'https://us.econoday.com/byweek.aspx?cust=us':'https://global.econoday.com/byweek.aspx?cust=global'}" target="_blank" rel="noopener">Consensus et fourchette des économistes sur Econoday ↗</a></div></div></details>`}
const nf0=v=>Math.round(v/1000).toLocaleString('fr-FR')+' k';
function cotHtml(c){const r=COT[c];if(!r||!r.length)return '';const a=r[0],b=r[1];
 const G=[['am','Institutionnels'],['lm','Fonds spéculatifs'],['nr','Retail']];
 return `<a class="card lnk" href="https://www.cftc.gov/dea/futures/financial_lf.htm" target="_blank" rel="noopener" title="Rapport CFTC (Traders in Financial Futures)"><h3><span><span class="pill p-${c}">${c}</span>${c==='USD'?' indice dollar':''}</span><small>au ${esc(a.d)} · CFTC ↗</small></h3><div class="dns">${G.map(([k,l])=>{const[L,S]=a[k],t=L+S||1,net=L-S,pn=b?b[k][0]-b[k][1]:null;const ch=pn==null?'':` (${net-pn>=0?'+':''}${nf0(net-pn)} sur 1 sem.)`;
  const pl=L/t,R=15.9155,C=100,dl=pl*C;
  return `<div class="dnut"><svg viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="${R}" fill="none" stroke="var(--hi)" stroke-width="6"/><circle cx="21" cy="21" r="${R}" fill="none" stroke="#16a34a" stroke-width="6" stroke-dasharray="${dl.toFixed(2)} ${(C-dl).toFixed(2)}" stroke-dashoffset="25"/><text x="21" y="23.5" text-anchor="middle" font-size="8" font-weight="800" fill="currentColor">${Math.round(100*pl)} %</text></svg><b>${l}</b><small>achat · net ${nf0(net)}${ch}</small></div>`}).join('')}</div></a>`}
function rtSpark(h){const W=260,H=56,v=h.map(x=>x[1]),lo=Math.min(...v,0),hi=Math.max(...v,0),sy=y=>H-3-(H-6)*(y-lo)/((hi-lo)||1),sx=i=>W*i/((h.length-1)||1),ln=k=>h.map((x,i)=>`${i?'L':'M'}${sx(i).toFixed(1)},${sy(x[k]).toFixed(1)}`).join('');
 return `<svg class="rsp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="${W}" y1="${sy(0)}" y2="${sy(0)}" stroke="#16a34a" stroke-opacity=".6" stroke-dasharray="3 3"/><path d="${ln(1)}" fill="none" stroke="#f59e0b" stroke-width="2.2"/></svg>`}
function retailHtml(c){const r=RT&&RT.c&&RT.c[c];if(!r)return '';
 const zone=r.ix>=80?['ext-b','Extrême acheteur']:r.ix<=20?['ext-s','Extrême vendeur']:r.ix>=60?['b','Plutôt acheteur']:r.ix<=40?['s','Plutôt vendeur']:['n','Neutre'];
 const sg=v=>(v>=0?'+':'')+(Math.abs(v)<1000?Math.round(v).toLocaleString('fr-FR'):nf0(v)),side=v=>v>=0?'acheteurs':'vendeurs';
 const opp=Math.sign(r.net)!==Math.sign(r.lm);
 const stk=r.streak?`${Math.abs(r.streak)} sem. de suite ${r.streak>0?'à renforcer les achats':'à renforcer les ventes'}`:'stable';
 const ex=r.ix>=80?r.hi:r.ix<=20?r.lo:null;
 const exl=ex?`<p class="rnote">Par le passé (${ex.n} sem. depuis ${r.since}), après une position aussi ${r.ix>=80?'acheteuse':'vendeuse'}, le ${c} a <b>baissé ${ex.dn} %</b> / <b>monté ${ex.up} %</b> du temps sur 4 semaines (moy. ${ex.avg>=0?'+':''}${String(ex.avg).replace('.',',')} %).</p>`:
  `<p class="rnote">Par le passé, après un extrême acheteur, le ${c} a baissé ${r.hi?r.hi.dn:'–'} % du temps sur 4 sem. ; après un extrême vendeur, il a monté ${r.lo?r.lo.up:'–'} % du temps.</p>`;
 return `<a class="card lnk rcard" href="https://www.cftc.gov/dea/futures/financial_lf.htm" target="_blank" rel="noopener" title="Rapport CFTC (Traders in Financial Futures)">
 <h3><span><span class="pill p-${c}">${c}</span>${c==='USD'?' indice dollar':''}</span><small>au ${esc(r.d)} · CFTC ↗</small></h3>
 <div class="rtop"><div><b class="rbig">${r.pl!=null?r.pl+' %':''}</b> <small>${r.pl!=null?'acheteurs':''}</small><div class="rsub">net ${sg(r.net)} contrats (${side(r.net)})</div></div><span class="rz rz-${zone[0]}">${zone[1]}</span></div>
 <div class="rgauge" title="Indice 3 ans : ${r.ix}"><i style="left:${r.ix}%"></i></div><div class="rgl"><span>vendeurs (3 ans)</span><span>indice ${r.ix}${r.ix4!=null?` (${r.ix>=r.ix4?'+':''}${r.ix-r.ix4} sur 4 sem.)`:''}</span><span>acheteurs</span></div>
 <ul class="rli"><li>Cette semaine : <b>${sg(r.ch1)}</b> · sur 4 sem. : <b>${sg(r.ch4)}</b> (${stk})</li>
 <li>Face aux fonds spéculatifs : ${opp?'<b>sens opposé</b> (les fonds sont '+side(r.lm)+')':'<b>même sens</b> (fonds aussi '+side(r.lm)+')'}</li>
 <li>Achètent dans les baisses (ou vendent dans les hausses) <b>${r.contra} %</b> des semaines : ${r.contra<50?'ils suivent plutôt la tendance':'ils jouent plutôt à contre-courant'}</li></ul>
 ${rtSpark(r.h)}<div class="rleg"><span><i style="background:#f59e0b"></i>Retail net</span><span>vert pointillé = zéro (au-dessus : acheteurs)</span><span>52 semaines</span></div>
 ${exl}</a>`}
const trd=x=>{if(!x)return '<span class="tr-no">–</span>';const up=x.pdi>x.mdi,str=x.adx>=25;return `<span class="${str?(up?'tr-up':'tr-dn'):'tr-no'}">${str?(up?'Haussière':'Baissière'):'Sans tendance'}</span> <small>ADX ${x.adx} · +DI ${x.pdi} / −DI ${x.mdi}</small>`};
$('fview').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;view=b.dataset.v;save();render()});
const CATL={bc:'Banque centrale',politique:'Politique',sommet:'Sommet',energie:'Énergie'};
function agHtml(a){return `<a class="agi" href="${safeUrl(a.u)}" target="_blank" rel="noopener"><span class="tm">${a.all?'':fT.format(a.d)}</span><span><span class="k">${esc(CATL[a.cat]||a.cat)} · ${a.c.length>=7?'toutes devises':a.c.map(esc).join(' ')}</span><br>${esc(a.t)}${a.approx?' <span class="ql">date approximative</span>':''}${window.FLA&&!a.approx?FLA.btn({c:a.c.length>=7?'ALL':a.c[0],t:a.t,n:a.t,d:a.d,i:'High',u:a.u,all:a.all,day:a.all?new Intl.DateTimeFormat('fr-CA').format(a.d):null},new Date()):''}</span></a>`}
function evRow(e,now){return `<a class="ev${e.d<now?' past':''}" href="${safeUrl(e.u||'https://www.forexfactory.com/calendar')}" target="_blank" rel="noopener"><span class="tm">${fT.format(e.d)}</span><span class="cur c-${esc(e.c)}">${esc(e.c)}</span><span class="ttl"><i class="imp ${esc(e.i)}"></i>${esc(FR(e.t))}${e.q?'':'<span class="ql">qualitatif</span>'}${window.FLA?FLA.btn({...e,n:FR(e.t)},now):''}</span>${cells(e)}</a>`}
const HD=`<div class="ev hd"><span>Heure</span><span></span><span>Événement</span><span class="n">Précédent</span><span class="n">Prévision</span><span class="n">Actuel</span><span class="n">Fourchette</span><span class="n">Surprise</span></div>`;
const RKS=new Set('dans pour avec sans plus moins cette sont alors apres avant entre leur leurs mais elle elles nous vous dont tout tous etre avoir semaine jour hier aujourd devise devises marche marches cela reste pourrait encore aussi comme sous depuis selon notamment toujours'.split(' '));
const rkw=t=>new Set((t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z0-9%,.]+/g)?.filter(w=>(w.length>=4||/^\d/.test(w))&&!RKS.has(w))||[]);
const pDay=d=>new Intl.DateTimeFormat('fr-CA',{timeZone:'Europe/Paris'}).format(new Date(d));
const fHM=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'});
function rcTag(p){
 if(!RC||!RC.at)return null;const old=RH.filter(r=>r.at<RC.at);if(!old.length)return null;
 const k=rkw(p.t),us=new Set((p.s||[]).map(x=>x.u));const last=old[old.length-1];let inLast=false,inOld=null;
 for(const r of old)for(const q of r.p||[]){const kq=rkw(q.t);let n=0;for(const w of k)if(kq.has(w))n++;
  const m=(q.u||[]).some(u=>us.has(u))||(Math.min(k.size,kq.size)>0&&n/Math.min(k.size,kq.size)>=.4);
  if(m){if(r===last)inLast=true;else if(!inOld)inOld=r}}
 const lb=r=>'du '+new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',weekday:'short',day:'numeric',month:'short'}).format(new Date(r.at))+' à '+fHM.format(new Date(r.at)).replace(':','h');
 if(inOld)return{c:'yd',l:'Déjà au récap '+lb(inOld)};if(inLast)return{c:'pv',l:'Déjà au récap précédent'};return{c:'nw',l:'Nouveau'};
}
function renderMonth(now){
 const box=$('month');
 if(!mref)mref=new Date(now.getFullYear(),now.getMonth(),1);
 if(!selDay)selDay=dk(now);
 const seen=new Set(),all=[];
 for(const e of [...EV,...ARC]){const k=e.d.getTime()+e.c+e.t;if(seen.has(k))continue;seen.add(k);if(sel.has(e.c)&&keepImp(e))all.push(e)}
 const ags=AG.filter(a=>a.c.some(c=>sel.has(c)));
 const byDay={};const put=(k,x)=>(byDay[k]||(byDay[k]=[])).push(x);
 all.forEach(e=>put(dk(e.d),e));
 ags.forEach(a=>{const d=new Date(a.d);const end=a.end||a.d;for(let t=new Date(d);t<=end;t.setDate(t.getDate()+1))put(dk(t),{...a,ag:1})});
 const first=new Date(mref),start=new Date(first);start.setDate(1-((first.getDay()+6)%7));
 let cells='';
 for(let i=0;i<42;i++){const d=new Date(start);d.setDate(start.getDate()+i);if(i>=35&&d.getMonth()!==mref.getMonth())break;
  const k=dk(d),it=byDay[k]||[],imp=['High','Medium','Low','Holiday'];
  const dots=it.filter(x=>x.ag).slice(0,2).map(()=>'<i class="ag"></i>').join('')+it.filter(x=>!x.ag).sort((a,b)=>imp.indexOf(a.i)-imp.indexOf(b.i)).slice(0,4).map(x=>`<i class="${esc(x.i)}"></i>`).join('');
  cells+=`<button class="mc${d.getMonth()!==mref.getMonth()?' out':''}${k===dk(now)?' today':''}${k===selDay?' sel':''}" data-k="${k}" aria-label="${esc(fD.format(d))}, ${it.length} événements"><span class="num">${d.getDate()}</span><span class="dots">${dots}</span></button>`}
 const fm=new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric'});
 const its=(byDay[selDay]||[]).slice().sort((a,b)=>(a.all?-1:0)-(b.all?-1:0)||a.d-b.d);
 const [y,m,dd]=selDay.split('-').map(Number),sd=new Date(y,m-1,dd);
 box.innerHTML=`<div class="mhead"><h3>${fm.format(mref)}</h3><button class="tg" data-m="-1" aria-label="Mois précédent">‹</button><button class="tg" data-m="0">Aujourd'hui</button><button class="tg" data-m="1" aria-label="Mois suivant">›</button></div>
 <div class="mgrid">${['L','M','M','J','V','S','D'].map(x=>`<span class="dn">${x}</span>`).join('')}${cells}</div>
 <div class="dlist"><h4>${esc(fD.format(sd))}</h4>${its.length?(its.some(x=>!x.ag)?HD:'')+its.map(x=>x.ag?agHtml(x):evRow(x,now)).join(''):'<p class="empty">Rien ce jour-là pour tes devises et filtres. Le calendrier détaillé ne couvre que la semaine en cours et les semaines déjà passées (archivées par le robot) ; plus loin, seuls les grands rendez-vous et les réunions des banques centrales sont connus.</p>'}</div>`}
$('month').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.k){selDay=b.dataset.k;const[y,m]=b.dataset.k.split('-').map(Number);if(m-1!==mref.getMonth())mref=new Date(y,m-1,1)}
 else if(b.dataset.m==='0'){const n=new Date();mref=new Date(n.getFullYear(),n.getMonth(),1);selDay=dk(n)}
 else mref=new Date(mref.getFullYear(),mref.getMonth()+(+b.dataset.m),1);
 render()});
const keepImp=e=>imps.has(e.i)&&(typ==='all'||String(e.q??0)===typ);
$('fimp').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;imps.has(b.dataset.i)?imps.delete(b.dataset.i):imps.add(b.dataset.i);save();render()});
$('ftyp').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;typ=b.dataset.t;save();render()});
const LBL={High:'Fort impact',Medium:'Impact moyen',Low:'Faible impact',Holiday:'Jour férié'};
function cells(e){
 if(!e.q)return `<span class="n na" data-l="Précédent"></span><span class="n na" data-l="Prévision"></span><span class="n na" data-l="Actuel"></span><span class="n na" data-l="Fourchette"></span><span class="n na" data-l="Surprise"></span>`;
 const st=e.st||{},has=st.sp!=null;
 const rng=has&&st.lo?`${esc(st.lo)} à ${esc(st.hi)}`:'–';
 const sp=has?`<span title="Sur ${st.n} publications : ${st.up} % au-dessus, ${st.dn} % en dessous">${st.sp} % <small>↑${st.up} ↓${st.dn}</small></span>`:`<span title="Historique en construction (${st.n||0}/4 publications)">à venir</span>`;
 return `<span class="n" data-l="Précédent">${e.rv?`<span class="rev" title="Chiffre précédent révisé : ${esc(e.rv[0])} → ${esc(e.rv[1])}">♻️ ${esc(e.rv[1])} <s>${esc(e.rv[0])}</s></span>`:esc(e.p||'–')}</span><span class="n" data-l="Prévision">${esc(e.f||'–')}</span><span class="n f act" data-l="Actuel">${e.a?(()=>{const a=parseFloat(e.a),f=parseFloat(e.f);const ar=isNaN(a)||isNaN(f)||a===f?'':a>f?' ↑':' ↓';return esc(e.a)+ar})():(e.d<new Date()?'<span class="na" title="Chiffre pas encore récupéré">…</span>':'')}</span><span class="n${has?'':' na'}" data-l="Fourchette">${rng}</span><span class="n${has?'':' na'}" data-l="Surprise">${sp}</span>`}
const updB=m=>{const t=new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});return m?` <b class="updb m" title="Rechargé à la main (bouton Actualiser) à ${t}">M</b>`:` <b class="updb" title="Rechargé automatiquement à ${t}">A</b>`};
const ORD=['EUR','GBP','AUD','NZD','USD','CAD','CHF'];
async function load(ev){
 const st=$('status'),man=ev instanceof Event;
 try{const r=await fetch('data/data.json?'+Date.now(),{cache:'no-store'});const j=await r.json();
  EV=(j.events||[]).map(e=>({...e,d:new Date(e.d)})).filter(e=>!isNaN(e.d));
  NW=(j.news||[]).map(n=>({...n,d:n.d?new Date(n.d):null,c:[...new Set([...(n.c||[]),...CUR.filter(c=>KW[c].test(n.t))])].filter(c=>CUR.includes(c))}));
  AN=((j.assets&&j.assets.news)||[]).map(n=>({...n,d:n.d?new Date(n.d):null}));AQ=(j.assets&&j.assets.quotes)||[];
  CB=j.cb||{};COT=j.cot||{};TECH=j.tech||{};
  WD=(j.world||[]).map(n=>({...n,d:n.d?new Date(n.d):null}));
  const opt=async f=>{try{const r=await fetch('data/'+f+'?'+Date.now(),{cache:'no-store'});return r.ok?await r.json():null}catch(x){return null}};
  const [ar,ag,rc,mj,rh,dc,rt]=await Promise.all([opt('archive.json'),opt('agenda.json'),opt('recap.json'),PAGE==='home'?opt('majors.json'):null,PAGE==='home'?opt('recaps.json'):null,PAGE==='forex'?opt('bt/decisions.json'):null,PAGE==='forex'?opt('retail.json'):null]);
  if(mj)MJ=mj;RH=rh||[];RT=rt;if(dc)DEC=dc;
  ARC=(ar||[]).map(e=>({...e,d:new Date(e.d),q:(e.f||e.p)?1:0})).filter(e=>!isNaN(e.d));
  AG=((ag&&ag.items)||[]).map(e=>({...e,all:e.d.length===10,d:new Date(e.d.length===10?e.d+'T12:00:00':e.d),end:e.end?new Date(e.end+'T12:00:00'):null}));
  RC=rc;UPD=j.updated?new Date(j.updated):null;SRC=j.sources||[];
  st.textContent=UPD?'Données du '+fS.format(UPD):'Pas encore de données';
  $('src').innerHTML=SRC.map(s=>`<li>${esc(s.label)} : ${s.ok?'OK':'en panne ('+esc(s.err)+')'}</li>`).join('');
 }catch(e){st.textContent='Impossible de charger les données'}
 render();
}
function render(){if(PAGE==='home'&&MRA){try{if(mrAll(MRA))mrSave()}catch(e){}}
 const now=new Date();
 [...CUR,...GRP].forEach(c=>$('c-'+c).setAttribute('aria-pressed',sel.has(c)));
 document.querySelectorAll('#fimp button').forEach(b=>b.setAttribute('aria-pressed',imps.has(b.dataset.i)));
 document.querySelectorAll('#fview button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===view));
 $('cal').hidden=view!=='list'&&view!=='day';$('month').hidden=view!=='month';if(view==='month')renderMonth(now);
 document.querySelectorAll('#ftyp button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===typ));
 const ev=EV.filter(e=>sel.has(e.c)&&keepImp(e)).sort((a,b)=>a.d-b.d);
 const nx=ev.find(e=>e.i==='High'&&e.d>now)||ev.find(e=>e.d>now);
 const slab=$('next');
 if(nx)slab.href=nx.u||'https://www.forexfactory.com/calendar';else slab.removeAttribute('href');
 if(nx){const ms=nx.d-now,h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);
  slab.innerHTML=`<div><div class="k">Prochain événement${nx.i==='High'?' à fort impact':''}</div><div class="t"><span class="pill p-${esc(nx.c)}" style="font-size:.6em;vertical-align:middle">${esc(nx.c)}</span> ${esc(FR(nx.t))}</div><div class="m">${esc(fD.format(nx.d))} à ${fT.format(nx.d)}${nx.f?' · prévision '+esc(nx.f):''}</div></div><div class="c">dans ${h>=24?Math.floor(h/24)+' j '+h%24+' h':h+' h '+String(m).padStart(2,'0')}</div>`}
 else slab.innerHTML=`<div><div class="k">Prochain événement</div><div class="t">${sel.size?'Rien de prévu dans les données chargées':'Choisis au moins une devise'}</div></div>`;
 const s=ORD.filter(c=>sel.has(c)),pr=[];
 for(let i=0;i<s.length;i++)for(let j=i+1;j<s.length;j++)pr.push(s[i]+s[j]);
 $('pairs').innerHTML=pr.length?`<span style="color:var(--mute)">Graphiques :</span>`+pr.map(p=>`<a href="https://www.tradingview.com/chart/?symbol=FX:${p}" target="_blank" rel="noopener">${p.slice(0,3)}/${p.slice(3)}</a>`).join(''):'';
 const tk=dk(now);let last='',h='';
 const DAYV=view==='day';const w0=DAYV?new Date(now.getFullYear(),now.getMonth(),now.getDate()+DYO):new Date(now.getFullYear(),now.getMonth(),now.getDate()-((now.getDay()+6)%7)+7*WKO),w1=new Date(w0.getFullYear(),w0.getMonth(),w0.getDate()+(DAYV?1:7));
 const isoW=d=>{const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()+3-((d.getDay()+6)%7)));const f=new Date(Date.UTC(t.getUTCFullYear(),0,4));return 1+Math.round(((t-f)/864e5-3+((f.getUTCDay()+6)%7))/7)};
 const seenW=new Set(),wev=[];for(const e of [...EV,...ARC]){if(e.d<w0||e.d>=w1||!sel.has(e.c)||!keepImp(e))continue;const k=e.d.getTime()+e.c+e.t;if(seenW.has(k))continue;seenW.add(k);wev.push(e)}wev.sort((a,b)=>a.d-b.d);
 const fW=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short'});
 const wnav=DAYV?`<div class="wnav"><button type="button" data-w="-1" aria-label="Jour précédent">‹</button><span><b>${esc(fD.format(w0))}</b>${DYO===0?' · aujourd\'hui':DYO===1?' · demain':DYO===-1?' · hier':''} · semaine ${isoW(w0)}</span><button type="button" data-w="1" aria-label="Jour suivant">›</button>${DYO?'<button type="button" data-w="0" class="wtoday">Aujourd\'hui</button>':''}</div>`:`<div class="wnav"><button type="button" data-w="-1" aria-label="Semaine précédente">‹</button><span><b>Semaine ${isoW(w0)}</b> · ${fW.format(w0)} – ${fW.format(new Date(w1-864e5))}${WKO===0?' · cette semaine':WKO===1?' · semaine prochaine':''}</span><button type="button" data-w="1" aria-label="Semaine suivante">›</button>${WKO?'<button type="button" data-w="0" class="wtoday">Cette semaine</button>':''}</div>`;
 const wag=wev.length?[]:AG.filter(a=>a.c.some(c=>sel.has(c))&&a.d>=w0&&a.d<w1).sort((a,b)=>a.d-b.d);
 wev.forEach(e=>{const k=dk(e.d);if(k!==last){last=k;h+=`<div class="day${k===tk?' today':''}"><span>${esc(fD.format(e.d))}</span>${k===tk?'<span>Aujourd\'hui</span>':''}</div>`}
  h+=`<a class="ev${e.d<now?' past':''}" href="${safeUrl(e.u||'https://www.forexfactory.com/calendar')}" target="_blank" rel="noopener"><span class="tm">${fT.format(e.d)}</span><span class="cur c-${esc(e.c)}">${esc(e.c)}</span><span class="ttl"><i class="imp ${esc(e.i)}" title="${LBL[e.i]||''}"></i>${esc(FR(e.t))}${e.q?'':'<span class="ql">qualitatif</span>'}${e.rx?' <span class="ql">réaction '+rxh(e.rx)+'</span>':''}${window.FLA?FLA.btn({...e,n:FR(e.t)},now):''}</span>${cells(e)}</a>`;
  if(e.i==='High'&&e.q)h+=scHtml(e,(e.c+e.t+e.d.getTime()).replace(/[^A-Za-z0-9]/g,''));});
 if(h)h=HD+h;else if(wag.length)h='<p class="legend">Le calendrier détaillé de cette période n\'est pas encore publié (ForexFactory le donne le dimanche). Grands rendez-vous connus :</p><div class="dlist">'+wag.map(agHtml).join('')+'</div>';
 if(!$('cal').contains(document.activeElement))$('cal').innerHTML=wnav+(h||`<p class="empty">${(DAYV?DYO:WKO)>0?'Calendrier détaillé pas encore publié pour cette période (ForexFactory le donne le dimanche), et aucun grand rendez-vous connu.':(DAYV?DYO:WKO)<0?'Aucun événement archivé pour cette période et cette sélection (l\'archive a démarré début décembre 2026).':'Aucun événement pour cette sélection.'}</p>`);
 $('cb').innerHTML=s.length?CUR.filter(c=>sel.has(c)).map(c=>{const b=BANKS[c];
  const it=EV.filter(e=>e.c===c&&CBRE.test(e.t)&&!/treasury/i.test(e.t)&&e.d>now-864e5).sort((a,b)=>a.d-b.d).slice(0,5);
  const pr=(CB[c]||[]).slice(0,3);
  return `<div class="cb"><h3><span><span class="pill p-${c}">${c}</span> ${esc(b.n)}</span><span class="cbbt">${(BANKF||{})[c]?`<button type="button" class="tg" data-cbf="${c}">Fiche ▸</button>`:''}<a href="${b.u}" target="_blank" rel="noopener">Site officiel ↗</a></span></h3><ul>${it.length?it.map(e=>`<li${e.d<now?' style="opacity:.6"':''}><span class="tm">${esc(fS.format(e.d))}</span><span>${esc(FR(e.t))}${e.f?' · prévu '+esc(e.f):''}${e.a?' · <b>publié '+esc(e.a)+'</b>':''}</span></li>`).join(''):'<li class="empty">Aucune décision ni discours prévu.</li>'}${pr.map(p=>`<li><span class="tm">${p.d?esc(fN.format(new Date(p.d))):''}</span><a href="${safeUrl(p.u)}" target="_blank" rel="noopener">${esc(p.t)}</a></li>`).join('')}</ul></div>`}).join(''):'<p class="empty">Aucune devise choisie.</p>';
 $('retail').innerHTML=RT&&RT.c?(CUR.filter(c=>sel.has(c)).map(retailHtml).join('')||'<p class="empty">Aucune devise choisie.</p>'):'<p class="empty">Pas encore de données retail.</p>';
 $('cot').innerHTML=s.length?CUR.filter(c=>sel.has(c)).map(cotHtml).join('')||'<p class="empty">Pas encore de données COT.</p>':'<p class="empty">Aucune devise choisie.</p>';
const maj=(()=>{const a=[...NW,...WD].filter(n=>n.major&&n.d),k=new Set(a.map(n=>n.u));MJ.forEach(n=>{if(!k.has(n.u)){k.add(n.u);a.push({...n,d:new Date(n.d)})}});return a.sort((x,y)=>y.d-x.d).slice(0,2)})();
 $('alerts').innerHTML=maj.map(n=>`<a class="alert${MRD.has(n.u)?' read':''}" data-mu="${esc(n.u)}" href="${safeUrl(n.u)}" target="_blank" rel="noopener"><b>Actu majeure · ${esc(fS.format(n.d))} · ${esc(n.s||'')}</b><span>${esc(n.t)}</span></a>`).join('');
 $('world').innerHTML=WD.slice(0,30).map(n=>{const rx=(n.rx||[]).filter(r=>r.c==='CAC'||sel.has(r.c));return `<li data-mu="${esc(n.u)}"${MRD.has(n.u)?'':' class="unr"'}><a href="${safeUrl(n.u)}" target="_blank" rel="noopener">${n.major?'<span class="big bmj">majeure</span> ':''}${esc(n.t)}</a><div class="meta">${n.d?`<span>${esc(fS.format(n.d))}</span>`:''}<span>${esc(n.s||'')}</span></div>${rx.length?'<div class="meta">'+rx.map(rxh).join(' · ')+'</div>':''}</li>`}).join('')||'<li class="empty">Pas encore de données.</li>';
 $('recap').dataset.hide=[...RKH].join(' ');$('recap').innerHTML=RC&&RC.at?`<p class="legend">${RC.wb?'<b class="wbk">👋 Welcome Back</b> '+esc(RC.since?'depuis ta dernière visite ('+fS.format(new Date(RC.since))+')':''):esc(RC.slot==='manuel'?'Récap à la demande':RC.we==='sat'?'Récap du weekend':RC.we==='mon'?'Récap du lundi (week-end inclus)':'Récap du matin')} · ${esc(fS.format(new Date(RC.at)))}${RH.some(r=>r.at<RC.at)?' · <span class="rkl">filtrer : <button type="button" data-rk="nw" class="rkf rk-nw'+(RKH.has("nw")?" off":"")+'"><i></i>nouveau</button><button type="button" data-rk="pv" class="rkf rk-pv'+(RKH.has("pv")?" off":"")+'"><i></i>déjà au récap précédent</button><button type="button" data-rk="yd" class="rkf rk-yd'+(RKH.has("yd")?" off":"")+'"><i></i>déjà dans un récap plus ancien</button></span>':''}</p>${(RC.blocks||[]).map(b=>`<p><b>${esc(b.title)}</b></p><ul>${(b.points||[]).filter(p=>!p.c||!p.c.length||p.c.some(c=>sel.has(c))).map(p=>{const g=rcTag(p);const u0=(p.s||[]).map(x=>x.u).find(u=>/^https?:\/\//.test(u||''));return `<li${g?` class="rk rk-${g.c}${u0?' rlk':''}"`:(u0?' class="rlk"':'')}${u0?` data-u="${esc(u0)}"`:''}>${g?`<span class="rkb">${esc(g.l)}</span> `:''}${esc(p.t)}${p.c&&p.c.length?' '+p.c.map(c=>`<span class="pill p-${esc(c)}">${esc(c)}</span>`).join(' '):''}${(p.s||[]).length?'<br><span class="src">'+p.s.filter(x=>/^https?:\/\//.test(x.u||'')).map(x=>`<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.n||'source')} ↗</a>`).join(' · ')+'</span>':''}</li>`}).join('')}</ul>`).join('')}`:'<p class="empty">Le récap arrive chaque matin vers 8 h.</p>';
 renderExtra(now,pr,s);
 document.querySelectorAll('#nf button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.n===nf));
 if(PAGE==='home'){const ok=n=>nf==='all'||(n.rx||[]).some(r=>(sel.has(r.c)||r.c==='CAC')&&big(r));
  const cbI=CUR.filter(c=>sel.has(c)).flatMap(c=>(CB[c]||[]).map(n=>({...n,d:n.d?new Date(n.d):null,c:[c],k:'cb',s:n.s||BANKS[c].n,o:'cb'})));
  let L=[...NW.filter(n=>(n.c.some(c=>sel.has(c))||(n.rx||[]).some(r=>GRP.includes(r.c)&&sel.has(r.c)&&big(r)))).map(n=>({...n,o:'fx'})),...AN.filter(n=>n.c.some(c=>sel.has(c))).map(n=>({...n,o:'fx',k:n.k||'mkt'})),...WD.map(n=>({...n,o:'w'})),...cbI].filter(n=>n.d&&ok(n));
  {const k=new Set();L=L.filter(n=>!k.has(n.u)&&k.add(n.u))}
  const QW=NRM(NQ).split(/\s+/).filter(Boolean);if(QW.length)L=L.filter(n=>{const h=NRM(n.t+' '+(n.x||'')+' '+(n.s||''));return QW.every(w=>h.includes(w))});
  const cnt={};L.forEach(n=>{const g=n.k||'oth';cnt[g]=(cnt[g]||0)+1;cnt[n.o]=(cnt[n.o]||0)+1});
  document.querySelectorAll('#nk button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.k===NK);const c=b.dataset.k==='all'?L.length:(cnt[b.dataset.k]||0);b.querySelector('small').textContent=c});
  L=L.filter(n=>NK==='all'||n.k===NK||n.o===NK||(NK==='cb'&&n.o==='cb')).sort((a,b)=>b.d-a.d).slice(0,150);
  const GR=groupNews(L).slice(0,80);
  $('news').innerHTML=GR.length?GR.map(g=>{const n=g.m[0],more=g.m.slice(1),gu=g.m.map(o=>o.u),unr=gu.some(u=>!MRD.has(u)),gop=GXO.has(n.u);const k=n.k||'oth',x=n.x&&n.x.trim(),op=x&&NXO.has(n.u);const rx=(n.rx||[]).filter(r=>sel.has(r.c)||r.c==='CAC');
   return `<li data-mu="${esc(n.u)}"${more.length?` data-gu="${esc(gu.join('\n'))}"`:''} class="nk-${k}${unr?' unr':''}"><span class="ke" title="${esc(NKL[k][1])}">${NKL[k][0]}</span><div class="nb"><a class="nt${x?' hx':''}" href="${safeUrl(n.u)}" target="_blank" rel="noopener"${x?' data-x="1"':''}>${hl(n.t,QW)}${x?` <span class="more">${op?'▴':'▾'}</span>`:''}</a>${x?`<div class="nx"${op?'':' hidden'}>${esc(x)}<br><span class="src"><a href="${safeUrl(n.u)}" target="_blank" rel="noopener">${esc(n.s||'source')} ↗</a></span></div>`:''}<div class="meta">${n.o==='w'?'<span class="ql">Monde</span>':''}${(n.c||[]).filter(c=>CUR.includes(c)||GRP.includes(c)).map(c=>`<span class="pill p-${esc(c)}">${esc(GL[c]||c)}</span>`).join(' ')}<span>${esc(fS.format(n.d))}</span><span>${esc(n.s||'')}</span></div>${rx.length?'<div class="meta">'+rx.map(rxh).join(' · ')+'</div>':''}${more.length?`<button type="button" class="gmore" data-g="${esc(n.u)}">${gop?'▴':'▾'} ${more.length} autre${more.length>1?'s':''} article${more.length>1?'s':''} sur ce sujet${more.some(o=>!MRD.has(o.u))?' <b class="gnew">dont du nouveau</b>':''}</button><ul class="gsub"${gop?'':' hidden'}>${more.map(o=>`<li class="${MRD.has(o.u)?'':'gunr'}"><a href="${safeUrl(o.u)}" target="_blank" rel="noopener">${esc(o.t)}</a><div class="meta"><span>${esc(fS.format(o.d))}</span><span>${esc(o.s||'')}</span></div></li>`).join('')}</ul>`:''}</div></li>`}).join(''):(NQ?`<li class="empty">Aucune info ne contient « ${esc(NQ)} ».</li>`:'<li class="empty">Aucune info pour ce filtre.</li>');
 }else{const nw=[...NW.filter(n=>(n.c.some(c=>sel.has(c))||(n.rx||[]).some(r=>GRP.includes(r.c)&&sel.has(r.c)&&big(r)))&&(nf==='all'||(n.rx||[]).some(r=>sel.has(r.c)&&big(r))))].sort((a,b)=>(b.d||0)-(a.d||0)).slice(0,60);
 $('news').innerHTML=nw.length?nw.map(n=>`<li data-mu="${esc(n.u)}"${MRD.has(n.u)?'':' class="unr"'}><a href="${safeUrl(n.u)}" target="_blank" rel="noopener">${esc(n.t)}</a><div class="meta"><span class="tag">${n.c.map(c=>`<span class="pill p-${esc(c)}">${esc(GL[c]||c)}</span>`).join(' ')}</span>${n.d?`<span>${esc(fS.format(n.d))}</span>`:''}<span>${esc(n.s)}</span></div></li>`).join(''):'<li class="empty">Aucune news pour cette sélection.</li>';}
}
const cal=$('cal');
cal.addEventListener('input',ev=>{const t=ev.target;if(t.tagName!=='TEXTAREA')return;const d=t.closest('.sc');const e=EV.find(x=>(x.c+x.t+x.d.getTime()).replace(/[^A-Za-z0-9]/g,'')===d.dataset.id);if(!e)return;const p=getPlan(e);p[t.dataset.k]=t.value;p.saved=new Date().toISOString();try{localStorage.setItem(pk(e),JSON.stringify(p))}catch(x){}});
cal.addEventListener('toggle',ev=>{const d=ev.target;if(!d.classList||!d.classList.contains('sc'))return;d.open?openSc.add(d.dataset.id):openSc.delete(d.dataset.id)},true);
// ---- Ajouts : séances, force des devises, taux directeurs, historique des actus majeures ----
const SESS=[['Sydney','Australia/Sydney',7,16],['Tokyo','Asia/Tokyo',9,18],['Londres','Europe/London',8,17],['New York','America/New_York',8,17]];
const isOpen=(tz,a,b,t)=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:tz,weekday:'short',hour:'numeric',hour12:false}).formatToParts(t);const wd=p.find(x=>x.type==='weekday').value,h=+p.find(x=>x.type==='hour').value%24;return !['Sat','Sun'].includes(wd)&&h>=a&&h<b};
const hm=(tz,t)=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'numeric',minute:'numeric',hour12:false}).formatToParts(t);return (+p.find(x=>x.type==='hour').value%24)*60+(+p.find(x=>x.type==='minute').value)};
function sessHtml(now){
 const m0=hm('Europe/Paris',now),day0=+now-m0*6e4-now.getSeconds()*1e3-now.getMilliseconds();
 const ticks=[0,3,6,9,12,15,18,21,24].map(h=>`<span class="${h%6?'odd':''}" style="left:${h/24*100}%">${h} h</span>`).join('');
 const rows=SESS.map(([n,tz,a,b])=>{const o=isOpen(tz,a,b,now);let segs=[],st=null;
  for(let k=0;k<=96;k++){const t=new Date(day0+k*15*6e4),h=hm(tz,t)/60,in_=k<96&&h>=a&&h<b;if(in_&&st==null)st=k;if(!in_&&st!=null){segs.push([st,k]);st=null}}
  let w='';const step=(test)=>{for(let m=15;m<=3*24*60;m+=15)if(test(new Date(+now+m*6e4))){const h=Math.floor(m/60);return h>=24?Math.floor(h/24)+' j '+(h%24)+' h':(h?h+' h ':'')+(m%60?String(m%60).padStart(2,'0')+' min':'')}return ''};
  w=o?'ferme dans '+step(t=>!isOpen(tz,a,b,t)):'ouvre dans '+step(t=>isOpen(tz,a,b,t));
  return `<div class="srow${o?' on':''}"><div class="sn"><b>${n}</b><small>${o?'ouverte':'fermée'} · ${w}</small></div><div class="strk">${segs.map(([x,y])=>`<i style="left:${x/96*100}%;width:${(y-x)/96*100}%"></i>`).join('')}</div></div>`}).join('');
 return `<div class="tl">${rows}<div class="srow ax"><div class="sn"></div><div class="strk tk">${ticks}</div></div><div class="nowl" style="--x:${m0/1440}"><span>${new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'}).format(now)}</span></div></div>`}
const IDXS={EUR:'EXY',USD:'DXY',GBP:'BXY',CHF:'SXY',AUD:'AXY',CAD:'CXY',NZD:'ZXY'};
function strength(k){const acc={};CUR.forEach(c=>acc[c]=[]);for(const[p,t]of Object.entries(TECH)){const v=t&&t[k];if(v==null)continue;const b=p.slice(0,3),q=p.slice(3);if(acc[b])acc[b].push(v);if(acc[q])acc[q].push(-v)}
 return CUR.map(c=>({c,v:acc[c].length?acc[c].reduce((a,b)=>a+b,0)/acc[c].length:null})).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v)}
function strHtml(k){const L=strength(k);if(!L.length)return '<p class="empty">La force des devises apparaîtra au prochain passage du robot (moins de 15 minutes).</p>';
 const mx=Math.max(...L.map(x=>Math.abs(x.v)),.05);
 return `<div class="str">${L.map(x=>`<a class="sr lnk${sel.has(x.c)?'':' dim'}" href="https://www.tradingview.com/chart/?symbol=TVC:${IDXS[x.c]}" target="_blank" rel="noopener" title="Indice ${x.c} sur TradingView"><span class="pill p-${x.c}">${x.c}</span><span class="track"><span class="mid"></span><i class="${x.v>=0?'pos':'neg'}" style="width:${50*Math.abs(x.v)/mx}%"></i></span><b class="${x.v>=0?'u':'d'}">${fp(x.v)}</b></a>`).join('')}</div>`}
const RATE_RE=/^(Federal Funds Rate|Main Refinancing Rate|Official Bank Rate|Cash Rate|Official Cash Rate|Overnight Rate|SNB Policy Rate)$/;
function rates(now){const R={};const seen=new Set();const evs=[...EV,...ARC].filter(e=>RATE_RE.test(e.t)&&!seen.has(e.c+e.d.getTime())&&seen.add(e.c+e.d.getTime())).sort((a,b)=>a.d-b.d);
 for(const c of CUR){const d=DEC&&DEC[c];let r={c,bank:BANKS[c].n,v:null,since:null,chg:null,pend:null,next:null};
  if(d&&d.ch&&d.ch.length){const l=d.ch.at(-1);r.v=l[1];r.since=new Date(l[0]+'T12:00:00');r.chg=l[2];r.lab=d.rate}
  for(const e of evs.filter(e=>e.c===c)){
   if(e.d<=now){if(r.since&&e.d<=r.since)continue;const a=parseFloat(e.a);
    if(!isNaN(a)){const old=r.v;r.v=a;if(old!=null&&a!==old){r.chg=+(a-old).toFixed(2);r.since=e.d}r.pend=null}
    else{r.pend={d:e.d,f:e.f};if(r.v==null&&e.p)r.v=parseFloat(e.p)}}
   else if(!r.next)r.next=e.d}
  if(!r.next){const a=AG.filter(x=>x.cat==='bc'&&x.c.includes(c)&&x.d>now).sort((a,b)=>a.d-b.d)[0];if(a)r.next=a.d}
  R[c]=r}
 return R}
const pct=v=>v==null?'–':(+v).toFixed(2).replace('.',',')+' %';
function ratesHtml(R){return `<table class="tbl"><thead><tr><th>Devise</th><th>Taux</th><th>Dernier changement</th><th>Prochaine réunion</th></tr></thead><tbody>${CUR.filter(c=>sel.has(c)).map(c=>{const r=R[c];
 return `<tr><td><a href="${BANKS[c].u}" target="_blank" rel="noopener"><span class="pill p-${c}">${c}</span> ${esc(r.bank)} ↗</a></td><td><b>${pct(r.v)}</b>${r.pend?`<br><small class="warn">décision du ${esc(fN.format(r.pend.d))}${r.pend.f?' : prévu '+esc(r.pend.f):''}, chiffre à confirmer</small>`:''}</td><td>${r.since?`${r.chg>0?'<span class="u">▲ +':r.chg<0?'<span class="d">▼ ':'<span>'}${r.chg!=null?pct(r.chg).replace(' %',''):''}</span> <small>${esc(fN.format(r.since))} ${r.since.getFullYear()}</small>`:'–'}</td><td>${r.next?esc(fN.format(r.next))+(r.next.getFullYear()!==now0().getFullYear()?' '+r.next.getFullYear():''):'–'}</td></tr>`}).join('')||'<tr><td class="empty">Aucune devise choisie.</td></tr>'}</tbody></table>`}
const now0=()=>new Date();
function chg(v){return v==null?'<span class="na">–</span>':`<span class="${v>0?'u':v<0?'d':''}">${fp(v)}</span>`}
function renderExtra(now,pr,s){
 if(PAGE==='home'){
  $('sess').innerHTML=sessHtml(now);try{renderMap()}catch(e){}
  const maj=(()=>{const a=[...NW,...WD].filter(n=>n.major&&n.d),k=new Set(a.map(n=>n.u));MJ.forEach(n=>{if(!k.has(n.u)){k.add(n.u);a.push({...n,d:new Date(n.d)})}});return a.sort((x,y)=>y.d-x.d).slice(0,2)})();
  if(!maj.length)$('alerts').innerHTML='<p class="calm">Aucune actu majeure pour l\'instant.</p>';
 }
 if(PAGE==='forex'){
  document.querySelectorAll('#fstr button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===shw));
  $('str').innerHTML=strHtml(shw);
  const R=rates(now);$('rates').innerHTML=ratesHtml(R);
  const tp=pr.filter(p=>TECH[p]);
  $('dmi').innerHTML=tp.length?`<thead><tr><th>Paire</th><th>Prix</th><th>Jour</th><th>5 jours</th><th title="Taux de la 1re devise moins taux de la 2e">Écart de taux</th><th>Tendance journalière</th><th>Tendance 4 heures</th></tr></thead><tbody>${tp.map(p=>{const t=TECH[p],a=R[p.slice(0,3)],b=R[p.slice(3)];const dif=a&&b&&a.v!=null&&b.v!=null?a.v-b.v:null;
   return `<tr><td><a href="https://www.tradingview.com/chart/?symbol=FX:${p}" target="_blank" rel="noopener"><b>${p.slice(0,3)}/${p.slice(3)}</b></a></td><td>${t.px?(+t.px).toFixed(p.includes('JPY')?3:5):'–'}</td><td>${chg(t.ch1)}</td><td>${chg(t.ch5)}</td><td>${dif==null?'–':`<span class="${dif>0?'u':dif<0?'d':''}">${dif>0?'+':''}${dif.toFixed(2).replace('.',',')}</span>`}</td><td>${trd(t.d1)}</td><td>${trd(t.h4)}</td></tr>`}).join('')}</tbody>`:'<tbody><tr><td class="empty">Choisis au moins deux devises pour voir des paires.</td></tr></tbody>';
 }}
$('fstr').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;shw=b.dataset.k;try{localStorage.setItem('fx-strk',shw)}catch(e){}render()});
// Historique des actus majeures
const hd=$('hist');
$('histbtn').addEventListener('click',()=>{const all=[...MJ.map(n=>({...n,d:new Date(n.d)}))];const k=new Set(all.map(n=>n.u));[...NW,...WD].filter(n=>n.major&&n.d&&!k.has(n.u)).forEach(n=>all.push(n));all.sort((a,b)=>b.d-a.d);
 let last='',h='';all.forEach(n=>{const dd=fD.format(n.d);if(dd!==last){last=dd;h+=`<h4>${esc(dd)}</h4>`}h+=`<a class="hi" href="${safeUrl(n.u)}" target="_blank" rel="noopener"><span class="tm">${fT.format(n.d)}</span><span>${esc(n.t)}<small>${esc(n.s||'')}</small></span></a>`});
 hd.querySelector('.hb').innerHTML=h||'<p class="empty">Pas encore d\'historique. Le robot enregistre chaque actu majeure à partir de maintenant (60 jours gardés).</p>';
 hd.showModal()});
hd.addEventListener?.('click',e=>{if(e.target===hd||e.target.closest('.x'))hd.close()});
{const bar=document.querySelector('.bar'),hdr=document.querySelector('header');if(bar&&hdr){const st=()=>bar.classList.toggle('stuck',bar.getBoundingClientRect().top<=hdr.offsetHeight+1);addEventListener('scroll',st,{passive:true});addEventListener('resize',st);st()}}
render();load();
const tick=setInterval(render,60000),poll=setInterval(load,300000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
$('recap').addEventListener('click',e=>{const b=e.target.closest('button[data-rk]');if(!b){const li=e.target.closest('li[data-u]');if(li&&!e.target.closest('a'))window.open(li.dataset.u,'_blank','noopener');return}e.preventDefault();const k=b.dataset.rk;
 RKH.has(k)?RKH.delete(k):RKH.add(k);if(RKH.size===3)RKH.clear();
 localStorage.setItem('fx-rk',JSON.stringify([...RKH]));$('recap').dataset.hide=[...RKH].join(' ');
 $('recap').querySelectorAll('button[data-rk]').forEach(x=>x.classList.toggle('off',RKH.has(x.dataset.rk)))});
const mrT=()=>{const t=(localStorage.getItem('fx-ntfy')||'').trim();return t?'https://ntfy.sh/'+encodeURIComponent(t+'-lu'):null};
const mrAll=ts=>{let n=0;[...NW,...WD,...AN,...MJ.map(x=>({...x,d:new Date(x.d)})),...Object.values(CB).flat().map(x=>({...x,d:x.d?new Date(x.d):null}))].forEach(x=>{if(x&&x.u&&x.d&&+x.d<=ts&&!MRD.has(x.u)){MRD.add(x.u);n++}});return n};
const mrSave=()=>localStorage.setItem('fx-mread',JSON.stringify([...MRD].slice(-2000)));
const mrPaint=()=>{try{renderMap()}catch(e){}document.querySelectorAll('#alerts a[data-mu]').forEach(a=>a.classList.toggle('read',MRD.has(a.dataset.mu)));document.querySelectorAll('#world li[data-mu],#news li[data-mu]').forEach(l=>{l.classList.toggle('unr',mrKeys(l).some(k=>!MRD.has(k)));l.querySelectorAll('.gsub li').forEach((s,i)=>s.classList.toggle('gunr',!MRD.has(mrKeys(l)[i+1])));const gn=l.querySelector('.gnew');if(gn&&!mrKeys(l).slice(1).some(k=>!MRD.has(k)))gn.remove()})};
async function mrPull(){const u=mrT();if(!u)return;try{const r=await fetch(u+'/json?poll=1&since=24h',{cache:'no-store'});if(!r.ok)return;const t=await r.text();let ch=false;
 for(const l of t.split('\n')){if(!l.trim())continue;try{const m=JSON.parse(l);if(m.event==='message'&&m.message){if(m.message.startsWith('ALL:')){const t=+m.message.slice(4);if(t>MRA){MRA=t;localStorage.setItem('fx-mra',t)}if(mrAll(t))ch=true}else if(!MRD.has(m.message)){MRD.add(m.message);ch=true}}}catch(x){}}
 if(ch){mrSave();mrPaint()}}catch(x){}}
const mrKeys=el=>el.dataset.gu?el.dataset.gu.split('\n'):[el.dataset.mu];
const mrPost=ks=>{const u=mrT();if(u)ks.forEach(k=>fetch(u,{method:'POST',body:k,keepalive:true}).catch(()=>{}))};
const mrClick=e=>{const a=e.target.closest('[data-mu]');if(!a||!e.target.closest('a'))return;const sa=e.target.closest('.gsub a');const ks=(sa?[sa.getAttribute('href')]:mrKeys(a)).filter(k=>!MRD.has(k));ks.forEach(k=>MRD.add(k));mrSave();mrPaint();mrPost(ks)};
['alerts','world','news'].forEach(id=>{$(id).addEventListener('click',mrClick);$(id).addEventListener('auxclick',mrClick)});
const mrMark=el=>{const ks=mrKeys(el).filter(k=>!MRD.has(k));if(!ks.length)return;ks.forEach(k=>MRD.add(k));mrSave();mrPost(ks);
 el.classList.add('swiped');setTimeout(()=>{el.classList.remove('swiped');el.style.transform='';mrPaint()},220)};
function mrSwipe(box){let st=null;
 box.addEventListener('touchstart',e=>{const el=e.target.closest('[data-mu]');if(!el||e.touches.length>1)return;st={el,x:e.touches[0].clientX,y:e.touches[0].clientY,h:null}},{passive:true});
 box.addEventListener('touchmove',e=>{if(!st)return;const dx=e.touches[0].clientX-st.x,dy=e.touches[0].clientY-st.y;if(st.h===null&&(Math.abs(dx)>8||Math.abs(dy)>8))st.h=Math.abs(dx)>Math.abs(dy)*1.3;
  if(st.h){e.preventDefault();st.dx=Math.min(0,dx);st.el.style.transition='none';st.el.style.transform=`translateX(${st.dx}px)`;st.el.style.opacity=String(1+st.dx/400)}},{passive:false});
 box.addEventListener('touchend',()=>{if(!st)return;const {el,dx,h}=st;st=null;el.style.transition='';el.style.opacity='';if(h&&dx<-70)mrMark(el);else el.style.transform=''});
 // Mac : glisser à deux doigts vers la gauche sur le trackpad
 let acc=0,tw=null,tel=null;box.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;const el=e.target.closest('[data-mu]');if(!el)return;e.preventDefault();if(el!==tel){acc=0;tel=el}acc+=e.deltaX;
  el.style.transition='none';el.style.transform=`translateX(${-Math.min(Math.max(acc,0),120)}px)`;clearTimeout(tw);tw=setTimeout(()=>{el.style.transition='';if(acc>90)mrMark(el);else el.style.transform='';acc=0;tel=null},120)},{passive:false});
}
['alerts','world','news'].forEach(id=>mrSwipe($(id)));
$('wmall').addEventListener('click',()=>{const ts=Date.now();MRA=ts;localStorage.setItem('fx-mra',ts);const n=mrAll(ts);mrSave();mrPaint();try{render()}catch(e){}const u=mrT();if(u)fetch(u,{method:'POST',body:'ALL:'+ts,keepalive:true}).catch(()=>{});const b=$('wmall');b.textContent=n?`✓ ${n} actu${n>1?'s':''} marquée${n>1?'s':''} comme lue${n>1?'s':''}`:'✓ Tout est déjà lu';setTimeout(()=>b.textContent='✓ Tout marquer comme lu',2500)});
if(PAGE==='home'){mrPull();setInterval(mrPull,60e3);document.addEventListener('visibilitychange',()=>{if(!document.hidden)mrPull()})}
$('cal').addEventListener('click',e=>{const b=e.target.closest('button[data-w]');if(!b)return;e.preventDefault();const v=+b.dataset.w;if(view==='day')DYO=v===0?0:DYO+v;else WKO=v===0?0:WKO+v;b.blur();render();$('cal').querySelector('.wnav').scrollIntoView({block:'nearest'})});
// ---------- Carte du monde des actus (accueil) ----------
const WM_KW=(()=>{const K={
 'United States of America':String.raw`\b(US|U\.S\.|USA|United States|Americans?|Washington|White House|Trump|Fed|Federal Reserve|FOMC|Powell|Wall Street|Pentagon|Congress|Senate|Treasury|Dow|Nasdaq|S&P)\b|\bÉtats-Unis\b|\bam[ée]ricain`,
 'United Kingdom':String.raw`\b(UK|U\.K\.|Britain|British|England|English|London|Scotland|Wales|BoE|Bank of England|Starmer|Reeves|sterling|pound|gilts?)\b|Royaume-Uni|britannique`,
 'China':String.raw`\b(China|Chinese|Beijing|Xi Jinping|PBOC|PBoC|yuan|renminbi|Shanghai|Shenzhen)\b|\bChine\b|chinois`,
 'Russia':String.raw`\b(Russia|Russian|Moscow|Kremlin|Putin|rouble|ruble)\b|\bRussie\b|\brusse`,
 'Ukraine':String.raw`\b(Ukraine|Ukrainian|Kyiv|Kiev|Zelensky|Zelenskyy|Odesa|Kharkiv|Donbas)\b|ukrainien`,
 'Israel':String.raw`\b(Israel|Israeli|Jerusalem|Tel Aviv|Netanyahu|Eisenkot|IDF|Knesset)\b|\bIsraël\b|israélien`,
 'Palestine':String.raw`\b(Gaza|Palestinian|Palestine|West Bank|Hamas|Ramallah)\b|Cisjordanie|palestinien`,
 'Iran':String.raw`\b(Iran|Iranian|Tehran|Khamenei|Hormuz)\b|iranien|Ormuz`,
 'Japan':String.raw`\b(Japan|Japanese|Tokyo|BoJ|Bank of Japan|yen|Nikkei)\b|\bJapon\b|japonais`,
 'Germany':String.raw`\b(Germany|German|Berlin|Bundesbank|Merz|DAX|Bund)\b|Allemagne|allemand`,
 'France':String.raw`\b(France|French|Paris|Macron|Élysée|CAC 40|CAC)\b|français|Assemblée nationale`,
 'Switzerland':String.raw`\b(Switzerland|Swiss|SNB|Zurich|Bern|Geneva)\b|\bSuisse\b|BNS`,
 'Australia':String.raw`\b(Australia|Australian|Aussie|RBA|Canberra|Sydney|Melbourne)\b|Australie`,
 'New Zealand':String.raw`\b(New Zealand|RBNZ|Kiwi|Wellington|Auckland)\b|Nouvelle-Zélande`,
 'Canada':String.raw`\b(Canada|Canadian|Ottawa|Toronto|BoC|Bank of Canada|Carney|loonie)\b|canadien`,
 'Saudi Arabia':String.raw`\b(Saudi|Riyadh|Jeddah|Aramco)\b|saoudien`,
 'Yemen':String.raw`\b(Yemen|Yemeni|Houthis?|Sanaa)\b`,
 'India':String.raw`\b(India|Indian|New Delhi|Delhi|Modi|Mumbai|RBI|rupee)\b|\bInde\b|indien`,
 'Taiwan':String.raw`\b(Taiwan|Taiwanese|Taipei|TSMC)\b`,
 'South Korea':String.raw`\b(South Korea|Korean|Seoul|Kospi)\b|Corée du Sud`,
 'North Korea':String.raw`\b(North Korea|Pyongyang|Kim Jong)\b|Corée du Nord`,
 'Turkey':String.raw`\b(Turkey|Turkish|Türkiye|Ankara|Istanbul|Erdogan|Erdoğan|lira)\b|Turquie|turc`,
 'Italy':String.raw`\b(Italy|Italian|Rome|Meloni|Milan)\b|Italie|italien`,
 'Spain':String.raw`\b(Spain|Spanish|Madrid|Sánchez)\b|Espagne|espagnol`,
 'Mexico':String.raw`\b(Mexico|Mexican|peso|Banxico|Sheinbaum)\b|Mexique|mexicain`,
 'Brazil':String.raw`\b(Brazil|Brazilian|Brasilia|Lula|real)\b|Brésil|brésilien`,
 'Venezuela':String.raw`\b(Venezuela|Venezuelan|Caracas|Maduro)\b`,
 'Syria':String.raw`\b(Syria|Syrian|Damascus)\b|Syrie`,
 'Lebanon':String.raw`\b(Lebanon|Lebanese|Beirut|Hezbollah)\b|Liban`,
 'Iraq':String.raw`\b(Iraq|Iraqi|Baghdad)\b|Irak`,
 'Egypt':String.raw`\b(Egypt|Egyptian|Cairo|Suez)\b|Égypte`,
 'Qatar':String.raw`\b(Qatar|Qatari|Doha)\b`,'United Arab Emirates':String.raw`\b(UAE|Emirates|Emirati|Dubai|Abu Dhabi)\b|Émirats`,
 'Netherlands':String.raw`\b(Netherlands|Dutch|Amsterdam|The Hague)\b|Pays-Bas`,'Belgium':String.raw`\b(Belgium|Belgian|Brussels)\b|Belgique|Bruxelles`,
 'Poland':String.raw`\b(Poland|Polish|Warsaw)\b|Pologne`,'Sweden':String.raw`\b(Sweden|Swedish|Stockholm|Riksbank)\b|Suède`,'Norway':String.raw`\b(Norway|Norwegian|Oslo|Norges)\b|Norvège`,
 'Greenland':String.raw`\b(Greenland)\b|Groenland`,'Denmark':String.raw`\b(Denmark|Danish|Copenhagen)\b|Danemark`,
 'Georgia':String.raw`\b(Tbilisi|Georgian Dream)\b`,'Jordan':String.raw`\b(Jordanian|Amman)\b|\bJordanie\b`,'Chad':String.raw`\b(N'Djamena|Chadian)\b|\bTchad\b`,
 'South Africa':String.raw`\b(South Africa|South African|Johannesburg|Pretoria|rand)\b|Afrique du Sud`,'Nigeria':String.raw`\b(Nigeria|Nigerian|Lagos|Abuja)\b`,
 'Argentina':String.raw`\b(Argentina|Argentine|Buenos Aires|Milei)\b|Argentine`,'Indonesia':String.raw`\b(Indonesia|Indonesian|Jakarta)\b|Indonésie`,
 'Pakistan':String.raw`\b(Pakistan|Pakistani|Islamabad)\b`,'Afghanistan':String.raw`\b(Afghanistan|Afghan|Kabul|Taliban)\b`,
 'Hong Kong':String.raw`\b(Hong Kong|Hang Seng)\b`,'Singapore':String.raw`\b(Singapore|Singaporean)\b|Singapour`,'Philippines':String.raw`\b(Philippines|Philippine|Filipino|Manila)\b`,
 'Vietnam':String.raw`\b(Vietnam|Vietnamese|Hanoi)\b`,'Thailand':String.raw`\b(Thailand|Thai|Bangkok)\b|Thaïlande`,'Cuba':String.raw`\b(Cuba|Cuban|Havana)\b`,
 'Ireland':String.raw`\b(Ireland|Irish|Dublin)\b|Irlande`,'Greece':String.raw`\b(Greece|Greek|Athens)\b|Grèce`,'Hungary':String.raw`\b(Hungary|Hungarian|Budapest|Orbán|Orban)\b|Hongrie`,
 'Serbia':String.raw`\b(Serbia|Serbian|Belgrade)\b|Serbie`,'Belarus':String.raw`\b(Belarus|Belarusian|Minsk|Lukashenko)\b|Biélorussie`,'Libya':String.raw`\b(Libya|Libyan|Tripoli)\b|Libye`,
 'Sudan':String.raw`\b(Sudan|Sudanese|Khartoum)\b|Soudan`,'Ethiopia':String.raw`\b(Ethiopia|Ethiopian|Addis Ababa)\b|Éthiopie`,'Kenya':String.raw`\b(Kenya|Kenyan|Nairobi)\b`,
 'Dem. Rep. Congo':String.raw`\b(DR Congo|DRC|Congolese|Kinshasa|Goma)\b|RDC`,'Somalia':String.raw`\b(Somalia|Somali|Mogadishu)\b|Somalie`,
 'Colombia':String.raw`\b(Colombia|Colombian|Bogota|Bogotá)\b|Colombie`,'Chile':String.raw`\b(Chile|Chilean|Santiago)\b|Chili`,'Peru':String.raw`\b(Peru|Peruvian|Lima)\b|Pérou`,
 'Kazakhstan':String.raw`\b(Kazakhstan|Astana)\b`,'Azerbaijan':String.raw`\b(Azerbaijan|Baku)\b`,'Armenia':String.raw`\b(Armenia|Armenian|Yerevan)\b`,'Cyprus':String.raw`\b(Cyprus|Cypriot|Nicosia)\b|Chypre`,
 'Kuwait':String.raw`\b(Kuwait)\b`,'Oman':String.raw`\b(Oman|Muscat)\b`,'Bahrain':String.raw`\b(Bahrain)\b`,'Myanmar':String.raw`\b(Myanmar|Burma|Burmese)\b`,'Malaysia':String.raw`\b(Malaysia|Malaysian|Kuala Lumpur)\b|Malaisie`,
 'Austria':String.raw`\b(Austria|Austrian|Vienna)\b|Autriche`,'Portugal':String.raw`\b(Portugal|Portuguese|Lisbon)\b`,'Finland':String.raw`\b(Finland|Finnish|Helsinki)\b|Finlande`,
 'Czechia':String.raw`\b(Czech|Prague)\b|tchèque`,'Romania':String.raw`\b(Romania|Romanian|Bucharest)\b|Roumanie`,'Moldova':String.raw`\b(Moldova|Chisinau)\b`,
 'Morocco':String.raw`\b(Morocco|Moroccan|Rabat)\b|Maroc`,'Algeria':String.raw`\b(Algeria|Algerian|Algiers)\b|Algérie`,'Tunisia':String.raw`\b(Tunisia|Tunisian|Tunis)\b|Tunisie`,
 'Haiti':String.raw`\b(Haiti|Haitian)\b|Haïti`,'Panama':String.raw`\b(Panama)\b`,'Ecuador':String.raw`\b(Ecuador)\b|Équateur`,'Bolivia':String.raw`\b(Bolivia)\b|Bolivie`,'Iceland':String.raw`\b(Iceland|Icelandic|Reykjavik)\b|Islande`,
 'Bangladesh':String.raw`\b(Bangladesh|Dhaka)\b`,'Sri Lanka':String.raw`\b(Sri Lanka|Colombo)\b`,'Nepal':String.raw`\b(Nepal|Kathmandu)\b`,'Mongolia':String.raw`\b(Mongolia)\b|Mongolie`,
 'Lithuania':String.raw`\b(Lithuania|Vilnius)\b`,'Latvia':String.raw`\b(Latvia|Riga)\b`,'Estonia':String.raw`\b(Estonia|Tallinn)\b`,'Slovakia':String.raw`\b(Slovakia|Bratislava)\b`,'Bulgaria':String.raw`\b(Bulgaria|Sofia)\b`,
 'Croatia':String.raw`\b(Croatia|Zagreb)\b`,'Slovenia':String.raw`\b(Slovenia|Ljubljana)\b`,'Kosovo':String.raw`\b(Kosovo|Pristina)\b`,'Bosnia and Herz.':String.raw`\b(Bosnia|Sarajevo)\b`,'Albania':String.raw`\b(Albania|Tirana)\b`,
 'Mali':String.raw`\b(Mali|Bamako)\b`,'Niger':String.raw`\b(Niger|Niamey)\b`,'Burkina Faso':String.raw`\b(Burkina Faso|Ouagadougou)\b`,'Senegal':String.raw`\b(Senegal|Dakar)\b|Sénégal`,'Ghana':String.raw`\b(Ghana|Accra)\b`,
 'Angola':String.raw`\b(Angola|Luanda)\b`,'Mozambique':String.raw`\b(Mozambique)\b`,'Zimbabwe':String.raw`\b(Zimbabwe|Harare)\b`,'Zambia':String.raw`\b(Zambia|Lusaka)\b`,'Uganda':String.raw`\b(Uganda|Kampala)\b`,'Rwanda':String.raw`\b(Rwanda|Kigali)\b`,
 'Tanzania':String.raw`\b(Tanzania|Dar es Salaam)\b`,'Madagascar':String.raw`\b(Madagascar)\b`,'Cambodia':String.raw`\b(Cambodia|Phnom Penh)\b|Cambodge`,'Laos':String.raw`\b(Laos)\b`,'Uzbekistan':String.raw`\b(Uzbekistan|Tashkent)\b`,
 'Luxembourg':String.raw`\b(Luxembourg)\b`,'Malta':String.raw`\b(Malta|Maltese)\b|Malte`,'Monaco':String.raw`\b(Monaco)\b`,'Puerto Rico':String.raw`\b(Puerto Rico)\b`,'Jamaica':String.raw`\b(Jamaica)\b`,'Dominican Rep.':String.raw`\b(Dominican Republic)\b`,
 'Guatemala':String.raw`\b(Guatemala)\b`,'Honduras':String.raw`\b(Honduras)\b`,'El Salvador':String.raw`\b(El Salvador|Bukele)\b`,'Nicaragua':String.raw`\b(Nicaragua)\b`,'Costa Rica':String.raw`\b(Costa Rica)\b`,'Uruguay':String.raw`\b(Uruguay)\b`,'Paraguay':String.raw`\b(Paraguay)\b`,
 'Eritrea':String.raw`\b(Eritrea)\b`,'Djibouti':String.raw`\b(Djibouti)\b`,'S. Sudan':String.raw`\b(South Sudan)\b|Soudan du Sud`,'Cameroon':String.raw`\b(Cameroon)\b|Cameroun`,"Côte d'Ivoire":String.raw`\b(Ivory Coast|Abidjan)\b|Côte d'Ivoire`,
 'Papua New Guinea':String.raw`\b(Papua New Guinea)\b`,'Fiji':String.raw`\b(Fiji)\b`,'Kyrgyzstan':String.raw`\b(Kyrgyzstan|Bishkek)\b`,'Tajikistan':String.raw`\b(Tajikistan)\b`,'Turkmenistan':String.raw`\b(Turkmenistan)\b`};
 const o={};for(const[k,v]of Object.entries(K)){const ci=!/\\b\(US\|/.test(v);o[k]=new RegExp(v,ci?'i':'')}
 // « US » en majuscules seulement ; le reste sans tenir compte de la casse.
 o['United States of America']=new RegExp(K['United States of America'].replace(/\b\(US\|U\\\.S\\\.\|USA\|/,'('),'i');o.__US=/\b(US|U\.S\.|USA)\b/;
 return o})();
const FRN={'United States of America':'États-Unis','United Kingdom':'Royaume-Uni','China':'Chine','Russia':'Russie','Ukraine':'Ukraine','Israel':'Israël','Palestine':'Palestine','Iran':'Iran','Japan':'Japon','Germany':'Allemagne','France':'France','Switzerland':'Suisse','Australia':'Australie','New Zealand':'Nouvelle-Zélande','Canada':'Canada','Saudi Arabia':'Arabie saoudite','Yemen':'Yémen','India':'Inde','Taiwan':'Taïwan','South Korea':'Corée du Sud','North Korea':'Corée du Nord','Turkey':'Turquie','Italy':'Italie','Spain':'Espagne','Mexico':'Mexique','Brazil':'Brésil','Syria':'Syrie','Lebanon':'Liban','Iraq':'Irak','Egypt':'Égypte','United Arab Emirates':'Émirats arabes unis','Netherlands':'Pays-Bas','Belgium':'Belgique','Poland':'Pologne','Sweden':'Suède','Norway':'Norvège','Greenland':'Groenland','Denmark':'Danemark','South Africa':'Afrique du Sud','Argentina':'Argentine','Indonesia':'Indonésie','Hong Kong':'Hong Kong','Singapore':'Singapour','Thailand':'Thaïlande','Ireland':'Irlande','Greece':'Grèce','Hungary':'Hongrie','Libya':'Libye','Sudan':'Soudan','Ethiopia':'Éthiopie','Dem. Rep. Congo':'RD Congo','Colombia':'Colombie','Chile':'Chili','Peru':'Pérou','Morocco':'Maroc','Algeria':'Algérie','Austria':'Autriche','Finland':'Finlande','Czechia':'Tchéquie','Romania':'Roumanie','Cyprus':'Chypre','Belarus':'Biélorussie','Serbia':'Serbie','Malaysia':'Malaisie','Jordan':'Jordanie','Georgia':'Géorgie','Chad':'Tchad','Somalia':'Somalie','Iceland':'Islande','Haiti':'Haïti'};
const frn=n=>FRN[n]||n;
let WMAP=null,WSEL=null;
function wmCountries(t){const out=[];for(const [k,re] of Object.entries(WM_KW)){if(k==='__US')continue;if(re.test(t))out.push(k)}if(!out.includes('United States of America')&&WM_KW.__US.test(t))out.push('United States of America');return out}
function wmItems(){const now=Date.now(),seen=new Set(),a=[];const add=(n,maj)=>{if(!n||!n.u||seen.has(n.u))return;const d=n.d?new Date(n.d):null;if(!d||now-d>48*36e5)return;seen.add(n.u);const cs=wmCountries(n.t);if(cs.length)a.push({...n,d,maj:maj||!!n.major,cs})};
 [...NW,...WD].forEach(n=>add(n,n.major));(MJ||[]).forEach(n=>add(n,true));return a.sort((x,y)=>y.d-x.d)}
function renderMap(){if(PAGE!=='home'||!WMAP)return;const it=wmItems(),now=Date.now(),st={};
 for(const n of it){const unread=!MRD.has(n.u),fresh=now-n.d<24*36e5;for(const c of n.cs){const s=st[c]||(st[c]={u:0,all:0,mu:0,mr:0});s.all++;if(unread&&fresh)s.u++;if(n.maj&&fresh){if(unread)s.mu++;else s.mr++}}}
 const blue=u=>u>=8?'#1e40af':u>=5?'#2563eb':u>=3?'#3b82f6':u>=2?'#60a5fa':'#93c5fd';
 $('wmsvg').innerHTML=WMAP.c.map(c=>{const s=st[c.n];const fill=s&&s.mu?'#ef4444':s&&s.u?blue(s.u):'';const red=s&&(s.mu||s.mr);
  return `<path d="${c.d}" data-n="${esc(c.n)}" class="wc${fill?' on':''}${red?' mj':''}${WSEL===c.n?' sel':''}"${fill?` style="fill:${fill}"`:''}><title>${esc(frn(c.n))}${s?` : ${s.u} actu${s.u>1?'s':''} non lue${s.u>1?'s':''}${s.mu?' · actu majeure non lue':s.mr?' · actu majeure (lue)':''}`:''}</title></path>`}).join('');
 const top=Object.entries(st).sort((a,b)=>(b[1].mu-a[1].mu)||(b[1].u-a[1].u)||(b[1].all-a[1].all)).slice(0,14);
 $('wmtop').innerHTML=top.length?top.map(([c,s])=>`<button type="button" data-n="${esc(c)}" class="wchip${WSEL===c?' on':''}${s.mu?' mj':''}">${esc(frn(c))} <b>${s.u||''}</b></button>`).join(''):'<span class="legend">Aucun pays cité dans les actus des dernières 48 h.</span>';
 if(WSEL){const L=it.filter(n=>n.cs.includes(WSEL)).sort((a,b)=>(b.maj-a.maj)||(b.d-a.d));$('wmpan').hidden=false;
  $('wmpan').innerHTML=`<div class="wmh"><h3>${esc(frn(WSEL))} <small>${L.length} actu${L.length>1?'s':''} sur 48 h</small></h3><button type="button" class="tg" id="wmx">Fermer</button></div><ul class="news" id="mapl">${L.map(n=>`<li data-mu="${esc(n.u)}"${MRD.has(n.u)?'':' class="unr"'}><a href="${safeUrl(n.u)}" target="_blank" rel="noopener">${n.maj?'<span class="big bmj">majeure</span> ':''}${esc(n.t)}</a><div class="meta"><span>${esc(fS.format(n.d))}</span><span>${esc(n.s||'')}</span></div>${(n.rx||[]).length?'<div class="meta">'+n.rx.filter(r=>r.c==='CAC'||sel.has(r.c)).map(rxh).join(' · ')+'</div>':''}</li>`).join('')||'<li class="empty">Rien sur 48 h.</li>'}</ul>`;
  wmBind()}else{$('wmpan').hidden=true;$('wmpan').innerHTML=''}}
let wmBound=false;function wmBind(){const box=$('mapl');if(!box||box._b)return;box._b=1;box.addEventListener('click',mrClick);box.addEventListener('auxclick',mrClick);mrSwipe(box)}
if(PAGE==='home'){fetch('data/worldmap.json').then(r=>r.json()).then(m=>{WMAP=m;$('wmsvg').setAttribute('viewBox',`0 ${m.y0} ${m.w} ${m.h-m.y0}`);renderMap()}).catch(()=>{});
 const pick=n=>{WSEL=WSEL===n?null:n;renderMap();if(WSEL)$('wmpan').scrollIntoView({behavior:'smooth',block:'nearest'})};
 $('wmsvg').addEventListener('click',e=>{const p=e.target.closest('path[data-n]');if(p)pick(p.dataset.n)});
 $('wmtop').addEventListener('click',e=>{const b=e.target.closest('button[data-n]');if(b)pick(b.dataset.n)});
 $('wmpan').addEventListener('click',e=>{if(e.target.id==='wmx'){WSEL=null;renderMap()}});}

// ---------- Notes et modifications personnelles des fiches banques centrales ----------
var CBN=(()=>{try{return JSON.parse(localStorage.getItem('fx-cbn')||'{}')}catch(e){return {}}})();
const cbnSave=()=>{localStorage.setItem('fx-cbn',JSON.stringify(CBN));cbnPush()};
const cbnGet=(c,f)=>{const x=CBN[c]&&CBN[c][f];return x&&!x.del&&x.v!=null?x.v:null};
const cbnSet=(c,f,v)=>{(CBN[c]=CBN[c]||{})[f]=v==null?{del:1,u:Date.now()}:{v,u:Date.now()};cbnSave()};
const cbnCfg=()=>({repo:(localStorage.getItem('fx-jr-repo')||'').trim(),tok:(localStorage.getItem('fx-jr-tok')||'').trim()});
const cbnMerge=(a,b)=>{const o=JSON.parse(JSON.stringify(a||{}));for(const c in b||{}){o[c]=o[c]||{};for(const f in b[c]){if(!o[c][f]||(b[c][f].u||0)>(o[c][f].u||0))o[c][f]=b[c][f]}}return o};
let cbnT=null;function cbnPush(){clearTimeout(cbnT);cbnT=setTimeout(cbnSync,800)}
async function cbnSync(){const g=cbnCfg();if(!g.repo||!g.tok)return;const url='https://api.github.com/repos/'+g.repo+'/contents/journal/cbnotes.json',H={Authorization:'Bearer '+g.tok,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
 const b64=s=>btoa(unescape(encodeURIComponent(s))),ub64=s=>decodeURIComponent(escape(atob(s.replace(/\n/g,''))));
 try{for(let k=0;k<3;k++){const r=await fetch(url,{headers:H,cache:'no-store'});let sha=null,rem={};if(r.status===200){const j=await r.json();sha=j.sha;rem=JSON.parse(ub64(j.content||'')||'{}')}else if(r.status!==404)return;
  const m=cbnMerge(rem,CBN);const ch=JSON.stringify(m)!==JSON.stringify(CBN);CBN=m;localStorage.setItem('fx-cbn',JSON.stringify(CBN));
  if(JSON.stringify(m)!==JSON.stringify(rem)){const p=await fetch(url,{method:'PUT',headers:H,body:JSON.stringify({message:'Notes banques centrales',content:b64(JSON.stringify(m)),...(sha?{sha}:{})})});if(p.status===409||p.status===422)continue}
  if(ch&&$('cbdlg').open)$('cbdlg').dispatchEvent(new Event('cbn-refresh'));return}}catch(e){}}
if(PAGE==='forex')cbnSync();
// ---------- Fiches banques centrales (page Forex) ----------
var BANKF={
 USD:{n:'Réserve fédérale (Fed)',who:'Le FOMC : 12 votants (les 7 gouverneurs, le président de la Fed de New York et 4 présidents de Fed régionales qui tournent chaque année).',mand:'Double mandat : plein emploi et stabilité des prix. Cible : 2 % d\'inflation (indice PCE).',tool:'Fourchette cible des fed funds (largeur 0,25 pt), bilan (achats ou réductions de titres), communication.',meet:'8 réunions par an. Communiqué à 14 h, heure de New York (20 h à Paris, 19 h quelques semaines par an au changement d\'heure), puis conférence de presse du président 30 minutes après. Compte rendu (minutes) 3 semaines plus tard.',proj:'Projections économiques (SEP) et « dot plot » 4 fois par an (mars, juin, septembre, décembre) : chaque membre place un point pour le taux qu\'il juge approprié en fin d\'année.',watch:'Le ton du communiqué et de la conférence, le dot plot (nombre de baisses ou hausses prévues), l\'inflation PCE et CPI, l\'emploi (NFP, chômage). Un dot plot plus haut que prévu fait en général monter le dollar.',ppl:[['Kevin Warsh','Président (Chairman) de la Fed et du FOMC, depuis mai 2026'],['Philip N. Jefferson','Vice-président (Vice Chair)'],['Michelle W. Bowman','Vice-présidente chargée de la supervision'],['Michael S. Barr','Gouverneur'],['Lisa D. Cook','Gouverneure'],['Jerome H. Powell','Gouverneur (ancien président)'],['Christopher J. Waller','Gouverneur']],ppu:'https://www.federalreserve.gov/aboutthefed/bios/board/default.htm',ppn:'Les présidents des Fed régionales votent aussi au FOMC (celui de New York en permanence, vice-président du FOMC).',fomc:{u:'https://www.federalreserve.gov/monetarypolicy/fomc.htm',g:[['Votants en 2026 (12)',[['Kevin Warsh','Gouverneur, président du FOMC'],['John C. Williams','Président de la Fed de New York, vice-président du FOMC (vote en permanence)'],['Philip N. Jefferson','Gouverneur, vice-président de la Fed'],['Michelle W. Bowman','Gouverneure, vice-présidente supervision'],['Michael S. Barr','Gouverneur'],['Lisa D. Cook','Gouverneure'],['Jerome H. Powell','Gouverneur'],['Christopher J. Waller','Gouverneur'],['Beth M. Hammack','Fed de Cleveland'],['Neel Kashkari','Fed de Minneapolis'],['Lorie K. Logan','Fed de Dallas'],['Anna Paulson','Fed de Philadelphie']]],['Suppléants en 2026',[['Thomas I. Barkin','Fed de Richmond'],['Mary C. Daly','Fed de San Francisco'],['Austan D. Goolsbee','Fed de Chicago'],['Sushmita Shukla','Première vice-présidente, Fed de New York'],['Cheryl Venable','Présidente par intérim, Fed d\'Atlanta']]],['Participent sans voter en 2026',[['Susan M. Collins','Fed de Boston'],['Alberto G. Musalem','Fed de Saint-Louis'],['Jeffrey R. Schmid','Fed de Kansas City']]]],n:'En 2027, les présidents votants changent : New York, Chicago, Richmond, Atlanta et San Francisco. Cleveland, Minneapolis, Dallas et Philadelphie ne votent plus. Les 7 gouverneurs votent toujours.'},links:[['Calendrier FOMC et projections','https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm'],['Communiqués','https://www.federalreserve.gov/newsevents/pressreleases.htm']]},
 EUR:{n:'Banque centrale européenne (BCE)',who:'Le Conseil des gouverneurs : les 6 membres du directoire et les gouverneurs des banques centrales nationales de la zone euro (vote par rotation).',mand:'Mandat unique : stabilité des prix. Cible : 2 % d\'inflation (HICP), symétrique, à moyen terme.',tool:'Trois taux directeurs ; le taux de la facilité de dépôt est le taux qui pilote le marché. Programmes d\'achats d\'actifs, outil anti-fragmentation (TPI).',meet:'Décision de politique monétaire toutes les 6 semaines (8 par an) : communiqué à 14 h 15, conférence de presse de la présidente à 14 h 45 (heure de Paris). Compte rendu 4 semaines plus tard.',proj:'Projections des services de la BCE (inflation, croissance) 4 fois par an : mars, juin, septembre, décembre. Pas de dot plot.',watch:'Les nouvelles projections d\'inflation, les mots de la présidente sur les prochaines réunions (« dépendant des données »), l\'inflation de la zone euro et de l\'Allemagne, les écarts de taux Italie-Allemagne.',ppl:[['Christine Lagarde','Présidente (mandat jusqu\'au 7 février 2027)'],['Boris Vujčić','Vice-président, depuis juin 2026'],['Philip R. Lane','Membre du directoire et chef économiste'],['Isabel Schnabel','Membre du directoire (départ annoncé pour le FMI)'],['Frank Elderson','Membre du directoire'],['Piero Cipollone','Membre du directoire']],ppu:'https://www.ecb.europa.eu/ecb/decisions/eb/html/index.fr.html',ppn:'Les gouverneurs des banques centrales nationales (Banque de France, Bundesbank…) votent aussi au Conseil des gouverneurs.',links:[['Calendrier des réunions','https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.fr.html'],['Projections','https://www.ecb.europa.eu/press/projections/html/index.fr.html']]},
 GBP:{n:'Banque d\'Angleterre (BoE)',who:'Le Comité de politique monétaire (MPC) : 9 membres (gouverneur, sous-gouverneurs, chef économiste et 4 membres externes). Le détail des votes est publié.',mand:'Stabilité des prix, cible de 2 % d\'inflation (CPI) fixée par le gouvernement, en soutenant la politique économique du gouvernement.',tool:'Bank Rate, bilan (ventes et arrivées à échéance de gilts).',meet:'8 décisions par an, annoncées à 12 h (heure de Londres) avec le compte rendu le même jour.',proj:'Rapport de politique monétaire (MPR) 4 fois par an (février, mai, août, novembre) avec projections. Pas de dot plot, mais la répartition des votes (par exemple 5-4) donne la direction.',watch:'La répartition des votes, le ton sur l\'inflation des services et les salaires, les chiffres d\'inflation et d\'emploi britanniques.',ppl:[['Andrew Bailey','Gouverneur'],['Clare Lombardelli','Sous-gouverneure, politique monétaire'],['Sarah Breeden','Sous-gouverneure, stabilité financière'],['Sir Dave Ramsden','Sous-gouverneur, marchés et banques'],['Huw Pill','Chef économiste'],['Megan Greene','Membre externe du MPC'],['Catherine L. Mann','Membre externe du MPC'],['Swati Dhingra','Membre externe du MPC'],['Alan Taylor','Membre externe du MPC']],ppu:'https://www.bankofengland.co.uk/about/people/monetary-policy-committee',ppn:'',links:[['Dates du MPC','https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates'],['Rapport de politique monétaire','https://www.bankofengland.co.uk/monetary-policy-report/monetary-policy-report']]},
 CHF:{n:'Banque nationale suisse (BNS)',who:'La Direction générale : 3 membres (président, vice-président, un membre).',mand:'Stabilité des prix : inflation (IPC) entre 0 et 2 %, en tenant compte de la conjoncture.',tool:'Taux directeur de la BNS, interventions sur le marché des changes (achats ou ventes de devises pour freiner un franc trop fort ou trop faible).',meet:'4 examens de la situation par an (mars, juin, septembre, décembre), annoncés à 9 h 30 (heure de Paris), suivis d\'une conférence de presse.',proj:'Prévision d\'inflation conditionnelle publiée à chaque examen trimestriel.',watch:'Le niveau du taux (proche de 0 %), les mots sur les interventions de change, l\'inflation suisse. Le franc sert aussi de valeur refuge pendant les crises.',ppl:[['Martin Schlegel','Président de la Direction générale'],['Antoine Martin','Vice-président de la Direction générale'],['Petra Tschudin','Membre de la Direction générale']],ppu:'https://www.snb.ch/en/the-snb/organisation/supervisory-management-boards',ppn:'',links:[['Calendrier','https://www.snb.ch/fr/services-events/digital-services/event-schedule'],['Politique monétaire','https://www.snb.ch/fr/the-snb/mandates-goals/monetary-policy']]},
 AUD:{n:'Banque de réserve d\'Australie (RBA)',who:'Le Monetary Policy Board (depuis 2025), présidé par le gouverneur, avec des membres externes.',mand:'Stabilité des prix (inflation de 2 à 3 %, au milieu de la fourchette) et plein emploi.',tool:'Cash rate cible.',meet:'8 réunions par an sur 2 jours. Décision à 14 h 30 (heure de Sydney), puis conférence de presse du gouverneur.',proj:'Statement on Monetary Policy (prévisions) 4 fois par an : février, mai, août, novembre.',watch:'L\'inflation trimestrielle et mensuelle australienne, l\'emploi, la Chine et les matières premières (minerai de fer), qui pèsent beaucoup sur l\'AUD.',ppl:[['Michele Bullock','Gouverneure, présidente du Monetary Policy Board'],['Andrew Hauser','Sous-gouverneur, vice-président du Board'],['Jenny Wilkinson','Secrétaire du Trésor australien (membre de droit)']],ppu:'https://www.rba.gov.au/about-rba/boards/monetary-policy-board',ppn:'Plus 6 membres externes (Marnie Baker, Melinda Cilento, Renée Fry-McKibbin, Carolyn Hewson, Bruce Preston, Iain Ross).',links:[['Calendrier','https://www.rba.gov.au/schedules-events/calendar.html'],['Décisions','https://www.rba.gov.au/monetary-policy/int-rate-decisions/']]},
 CAD:{n:'Banque du Canada (BdC)',who:'Le Conseil de direction (Governing Council), décision par consensus.',mand:'Cible d\'inflation de 2 % (milieu d\'une fourchette de 1 à 3 %), revue avec le gouvernement tous les 5 ans.',tool:'Taux directeur (taux cible du financement à un jour), bilan.',meet:'8 dates fixes par an, annonce à 9 h 45 (heure d\'Ottawa), conférence de presse ensuite. Résumé des délibérations 2 semaines plus tard.',proj:'Rapport sur la politique monétaire (RPM) 4 fois par an : janvier, avril, juillet, octobre.',watch:'L\'inflation et l\'emploi canadiens, le prix du pétrole, l\'économie américaine (premier client du Canada) et les droits de douane.',ppl:[['Tiff Macklem','Gouverneur'],['Carolyn Rogers','Première sous-gouverneure'],['Toni Gravelle','Sous-gouverneur'],['Marc-André Gosselin','Sous-gouverneur'],['Nicolas Vincent','Sous-gouverneur'],['Michelle Alexopoulos','Sous-gouverneure externe']],ppu:'https://www.bankofcanada.ca/about/governing-council/',ppn:'',links:[['Calendrier des annonces','https://www.banqueducanada.ca/grandes-fonctions/politique-monetaire/taux-directeur/'],['Rapport sur la politique monétaire','https://www.banqueducanada.ca/publications/rpm/']]},
 NZD:{n:'Banque de réserve de Nouvelle-Zélande (RBNZ)',who:'Le Comité de politique monétaire (MPC), présidé par le gouverneur.',mand:'Stabilité des prix : inflation entre 1 et 3 %, objectif au milieu (2 %).',tool:'Official Cash Rate (OCR).',meet:'7 décisions par an, à 14 h (heure de Wellington).',proj:'Monetary Policy Statement 4 fois par an avec une trajectoire projetée de l\'OCR : c\'est l\'équivalent d\'un dot plot, très suivi.',watch:'La trajectoire d\'OCR publiée, l\'inflation trimestrielle, les prix laitiers (enchères GDT) et la Chine.',ppl:[['Anna Breman','Gouverneure, présidente du Comité de politique monétaire']],ppu:'https://www.rbnz.govt.nz/about-us/our-people/monetary-policy-committee',ppn:'Les autres membres du comité (internes et externes) sont sur la page officielle.',links:[['Calendrier','https://www.rbnz.govt.nz/monetary-policy/about-monetary-policy/monetary-policy-decisions'],['Monetary Policy Statement','https://www.rbnz.govt.nz/monetary-policy/monetary-policy-statement']]},
};
// --- Données macro des fiches banques centrales (historique FXStreet, data/macro.json) ---
var MAC=null;
var MACK={USD:[['Inflation (CPI, a/a)','Consumer Price Index (YoY)'],['Inflation sous-jacente (CPI hors énergie et alimentation, a/a)','Consumer Price Index ex Food & Energy (YoY)'],['PCE sous-jacent (a/a), cible de la Fed','Core Personal Consumption Expenditures - Price Index (YoY)'],['Prix à la production (PPI, a/a)','Producer Price Index (YoY)'],['Taux de chômage','Unemployment Rate'],['Créations d\'emplois (NFP)','Nonfarm Payrolls'],['Salaire horaire moyen (a/a)','Average Hourly Earnings (YoY)'],['PIB (annualisé, t/t)','Gross Domestic Product Annualized'],['Ventes au détail (m/m)','Retail Sales (MoM)'],['Production industrielle (m/m)','Industrial Production (MoM)'],['ISM industrie','ISM Manufacturing PMI'],['ISM services','ISM Services PMI']],
 EUR:[['Inflation (IPCH, a/a)','Harmonized Index of Consumer Prices (YoY)'],['Inflation sous-jacente (IPCH, a/a)','Core Harmonized Index of Consumer Prices (YoY)'],['Prix à la production (PPI, a/a)','Producer Price Index (YoY)'],['Taux de chômage','Unemployment Rate'],['Emploi (t/t)','Employment Change (QoQ)'],['PIB (a/a)','Gross Domestic Product s.a. (YoY)'],['PIB (t/t)','Gross Domestic Product s.a. (QoQ)'],['Ventes au détail (a/a)','Retail Sales (YoY)'],['Production industrielle (m/m)','Industrial Production s.a. (MoM)'],['Allemagne : inflation (CPI, a/a)','Allemagne : Consumer Price Index (YoY)'],['Allemagne : climat des affaires IFO','Allemagne : IFO – Business Climate'],['ZEW (sentiment économique)','ZEW Survey – Economic Sentiment']],
 GBP:[['Inflation (CPI, a/a)','Consumer Price Index (YoY)'],['Inflation sous-jacente (a/a)','Core Consumer Price Index (YoY)'],['Prix à la production (a/a)','Producer Price Index - Output (YoY) n.s.a'],['Taux de chômage (BIT, 3 mois)','ILO Unemployment Rate (3M)'],['Emploi (variation sur 3 mois)','Employment Change (3M)'],['Salaires hors primes (3 mois, a/a)','Average Earnings Excluding Bonus (3Mo/Yr)'],['PIB (a/a)','Gross Domestic Product (YoY)'],['PIB (m/m)','Gross Domestic Product (MoM)'],['Ventes au détail (a/a)','Retail Sales (YoY)'],['Production industrielle (m/m)','Industrial Production (MoM)']],
 CHF:[['Inflation (CPI, a/a)','Consumer Price Index (YoY)'],['Inflation (CPI, m/m)','Consumer Price Index (MoM)'],['PIB (a/a)','Gross Domestic Product (YoY)'],['PIB (t/t)','Gross Domestic Product (QoQ)'],['Ventes au détail réelles (a/a)','Real Retail Sales (YoY)'],['Production industrielle (a/a)','Industrial Production (YoY)'],['ZEW (attentes)','ZEW Survey – Expectations']],
 AUD:[['Inflation mensuelle (CPI, a/a)','Consumer Price Index (YoY)'],['Inflation « trimmed mean » (a/a)','Trimmed Mean CPI (YoY)'],['Prix à la production (a/a)','Producer Price Index (YoY)'],['Taux de chômage','Unemployment Rate s.a.'],['Emploi (variation)','Employment Change s.a.'],['Salaires (Wage Price Index, t/t)','Wage Price Index (QoQ)'],['PIB (a/a)','Gross Domestic Product (YoY)'],['PIB (t/t)','Gross Domestic Product (QoQ)'],['Ventes au détail (m/m)','Retail Sales s.a. (MoM)'],['Balance commerciale','Trade Balance (MoM)']],
 CAD:[['Inflation (CPI, a/a)','Consumer Price Index (YoY)'],['Inflation sous-jacente BoC (a/a)','BoC Consumer Price Index Core (YoY)'],['Taux de chômage','Unemployment Rate'],['Emploi (variation)','Net Change in Employment'],['Salaire horaire moyen (a/a)','Average Hourly Wages (YoY)'],['PIB (m/m)','Gross Domestic Product (MoM)'],['PIB (annualisé, t/t)','Gross Domestic Product Annualized'],['Ventes au détail (m/m)','Retail Sales (MoM)'],['Indice Ivey (achats)','Ivey Purchasing Managers Index s.a']],
 NZD:[['Inflation (CPI, a/a)','Consumer Price Index (YoY)'],['Taux de chômage','Unemployment Rate'],['Emploi (t/t)','Employment Change'],['Coût du travail (t/t)','Labour Cost Index (QoQ)'],['PIB (a/a)','Gross Domestic Product (YoY)'],['PIB (t/t)','Gross Domestic Product (QoQ)'],['Prix à la production (t/t)','Producer Price Index - Output (QoQ)'],['Ventes au détail (t/t)','Retail Sales (QoQ)'],['PMI industrie (Business NZ)','Business NZ PMI']]};
if(PAGE==='forex')(async()=>{try{const r=await fetch('data/macro.json?'+Date.now(),{cache:'no-store'});if(r.ok){MAC=await r.json();const b=document.querySelector('#cbdlg .cbmac');if(b&&b.dataset.c)b.outerHTML=macroHtml(b.dataset.c)}}catch(e){}})();
const fmV=(v,u)=>(v==null?'–':(Math.round(v*100)/100).toLocaleString('fr-FR')+(u||'').replace('%',' %'));
function macSvg(v,big){const p=v.filter(x=>x[1]!=null);if(p.length<2)return '';const W=big?640:220,H=big?170:54,P=big?{l:38,r:8,t:10,b:20}:{l:2,r:2,t:4,b:4};
 const ys=p.flatMap(x=>[x[1],...(big&&x[2]!=null?[x[2]]:[])]),lo=Math.min(...ys,0>Math.min(...ys)?Math.min(...ys):Infinity),mn=Math.min(...ys),mx=Math.max(...ys),r=mx-mn||1,y=t=>P.t+(H-P.t-P.b)*(1-(t-mn)/r),x=i=>P.l+(W-P.l-P.r)*i/(p.length-1);
 const z=mn<0&&mx>0?`<line x1="${P.l}" x2="${W-P.r}" y1="${y(0)}" y2="${y(0)}" class="z"/>`:'';
 const line=p.map((q,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(q[1]).toFixed(1)}`).join('');
 const cons=big?p.map((q,i)=>q[2]!=null?`<circle cx="${x(i).toFixed(1)}" cy="${y(q[2]).toFixed(1)}" r="2.2" class="cs"><title>${esc(q[0])} · consensus ${q[2]}</title></circle>`:'').join(''):'';
 const pts=big?p.map((q,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(q[1]).toFixed(1)}" r="2.6" class="pt"><title>${esc(q[0])} : ${q[1]}${q[2]!=null?' (consensus '+q[2]+')':''}</title></circle>`).join(''):'';
 const ax=big?`<text x="${P.l-4}" y="${y(mx)+4}" text-anchor="end">${(Math.round(mx*100)/100).toLocaleString('fr-FR')}</text><text x="${P.l-4}" y="${y(mn)+4}" text-anchor="end">${(Math.round(mn*100)/100).toLocaleString('fr-FR')}</text><text x="${P.l}" y="${H-4}">${esc(p[0][0].slice(0,7))}</text><text x="${W-P.r}" y="${H-4}" text-anchor="end">${esc(p.at(-1)[0].slice(0,7))}</text>`:'';
 return `<svg class="msvg${big?' mbg':''}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${z}<path d="${line}"/>${cons}${pts}${ax}</svg>`}
function macroHtml(c){const L=MACK[c]||[];if(!L.length)return '';
 if(!MAC)return `<div class="cbmac" data-c="${c}"><h4>Économie</h4><p class="legend">Chargement…</p></div>`;
 const tiles=L.map(([lab,k],i)=>{const s=MAC.s[c+'|'+k];if(!s||!s.v.length)return '';const v=s.v.slice(-24),l=v.at(-1),pv=v.length>1?v.at(-2):null;
  const sur=l[2]!=null&&l[1]!=null?l[1]-l[2]:null,tr=pv&&pv[1]!=null&&l[1]!=null?l[1]-pv[1]:null;
  return `<button type="button" class="mt" data-mk="${i}" title="Clique pour agrandir"><span class="ml">${esc(lab)}</span><span class="mv">${fmV(l[1],s.u)}${tr!=null&&tr!==0?` <small class="${tr>0?'up':'dn2'}">${tr>0?'▲':'▼'}</small>`:''}</span><span class="md">${esc(new Date(l[0]).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'}))}${l[2]!=null?` · consensus ${fmV(l[2],s.u)}`:''}${sur!=null&&Math.abs(sur)>1e-9?` · <b class="${sur>0?'u':'d'}">${sur>0?'au-dessus':'en dessous'}</b>`:''}</span>${macSvg(v)}</button>`}).join('');
 return `<div class="cbmac" data-c="${c}"><h4>Économie <small class="legend">(derniers chiffres publiés, 2 ans)</small></h4><div class="mgrid">${tiles}</div><div class="mbig" hidden></div><p class="src"><a href="${MAC.src}" target="_blank" rel="noopener">Source : calendrier économique FXStreet ↗</a> · mis à jour ${esc(fS.format(new Date(MAC.at)))}</p></div>`}
document.addEventListener('click',e=>{const t=e.target.closest('#cbdlg .mt');if(!t)return;const box=t.closest('.cbmac'),c=box.dataset.c,[lab,k]=MACK[c][+t.dataset.mk],s=MAC.s[c+'|'+k],bg=box.querySelector('.mbig');
 if(!bg.hidden&&bg.dataset.k===k){bg.hidden=true;t.classList.remove('on');return}box.querySelectorAll('.mt.on').forEach(x=>x.classList.remove('on'));t.classList.add('on');bg.dataset.k=k;bg.hidden=false;
 bg.innerHTML=`<div class="mbh"><b>${esc(lab)}</b><small class="legend">${s.v.length} publications · trait = chiffre publié, points gris = consensus</small></div>${macSvg(s.v,true)}<ul class="cbh">${s.v.slice(-6).reverse().map(x=>`<li><span class="tm">${esc(new Date(x[0]).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'}))}</span>${fmV(x[1],s.u)}${x[2]!=null?` <span class="legend">(consensus ${fmV(x[2],s.u)})</span>`:''}</li>`).join('')}</ul>`});
var CBI=null;if(PAGE==='forex')(async()=>{try{const r=await fetch('data/cbinfo.json?'+Date.now(),{cache:'no-store'});if(r.ok)CBI=await r.json()}catch(e){}})();
function rateSvg(ch){if(!ch||ch.length<2)return '';const p=ch.map(x=>[new Date(x[0]).getTime(),x[1]]);p.push([Date.now(),p.at(-1)[1]]);const W=640,H=180,P={l:34,r:8,t:10,b:20};
 const t0=p[0][0],t1=p.at(-1)[0],mn=Math.min(0,...p.map(x=>x[1])),mx=Math.max(...p.map(x=>x[1]))+.25,X=t=>P.l+(W-P.l-P.r)*(t-t0)/(t1-t0),Y=v=>P.t+(H-P.t-P.b)*(mx-v)/((mx-mn)||1);
 let d='M'+X(p[0][0]).toFixed(1)+' '+Y(p[0][1]).toFixed(1);for(let i=1;i<p.length;i++)d+='H'+X(p[i][0]).toFixed(1)+'V'+Y(p[i][1]).toFixed(1);
 const ys=[];for(let y=new Date(t0).getFullYear()+1;y<=new Date(t1).getFullYear();y+=Math.max(1,Math.round((new Date(t1).getFullYear()-new Date(t0).getFullYear())/6)))ys.push(y);
 const gs=[];const st=mx-mn>4?1:.5;for(let v=Math.ceil(mn/st)*st;v<=mx;v+=st)gs.push(v);
 return `<svg viewBox="0 0 ${W} ${H}" class="ratesvg" role="img" aria-label="Historique du taux">${gs.map(v=>`<line x1="${P.l}" x2="${W-P.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".12"/><text x="${P.l-4}" y="${Y(v)+4}" text-anchor="end" font-size="10" fill="currentColor" opacity=".6">${v.toLocaleString('fr-FR')}</text>`).join('')}${ys.map(y=>`<text x="${X(new Date(y,0,1).getTime())}" y="${H-4}" text-anchor="middle" font-size="10" fill="currentColor" opacity=".6">${y}</text>`).join('')}<path d="${d}" fill="none" stroke="#2563eb" stroke-width="2"/></svg>`}
function sepSvg(f,cur){const ys=(f.med||[]).map(x=>x[0]);if(!ys.length)return '';const g=(k,y)=>{const r=(f[k]||[]).find(x=>x[0]===y);return r?r[1]:null};
 const cols=[...ys.map(y=>({l:y,m:g('med',y),h:g('hi',y),lo:g('lo',y),ch:g('cth',y),cl:g('ctl',y)})),...(f.lrmed&&f.lrmed.length?[{l:'Long terme',m:f.lrmed.at(-1)[1],h:f.lrhi?.at(-1)?.[1],lo:f.lrlo?.at(-1)?.[1]}]:[])];
 const W=640,H=200,P={l:34,r:8,t:12,b:22},vals=cols.flatMap(c=>[c.m,c.h,c.lo]).concat(cur!=null?[cur]:[]).filter(v=>v!=null),mn=Math.floor(Math.min(...vals))-.25,mx=Math.ceil(Math.max(...vals))+.25,Y=v=>P.t+(H-P.t-P.b)*(mx-v)/(mx-mn),cw=(W-P.l-P.r)/cols.length;
 const gs=[];for(let v=Math.ceil(mn*2)/2;v<=mx;v+=.5)gs.push(v);
 return `<svg viewBox="0 0 ${W} ${H}" class="ratesvg" role="img" aria-label="Projections de taux de la Fed">${gs.map(v=>`<line x1="${P.l}" x2="${W-P.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".1"/><text x="${P.l-4}" y="${Y(v)+4}" text-anchor="end" font-size="10" fill="currentColor" opacity=".6">${v.toLocaleString('fr-FR')}</text>`).join('')}${cur!=null?`<line x1="${P.l}" x2="${W-P.r}" y1="${Y(cur)}" y2="${Y(cur)}" stroke="#e0304a" stroke-dasharray="4 3"/><text x="${W-P.r}" y="${Y(cur)-4}" text-anchor="end" font-size="10" fill="#e0304a">taux actuel (milieu de fourchette) ${cur.toLocaleString('fr-FR')} %</text>`:''}${cols.map((c,i)=>{const x=P.l+cw*(i+.5);return `${c.h!=null&&c.lo!=null?`<line x1="${x}" x2="${x}" y1="${Y(c.h)}" y2="${Y(c.lo)}" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"><title>Fourchette de tous les membres : ${c.lo} à ${c.h} %</title></line>`:''}${c.ch!=null&&c.cl!=null?`<line x1="${x}" x2="${x}" y1="${Y(c.ch)}" y2="${Y(c.cl)}" stroke="#2563eb" stroke-width="9" stroke-linecap="round" opacity=".45"><title>Tendance centrale : ${c.cl} à ${c.ch} %</title></line>`:''}${c.m!=null?`<circle cx="${x}" cy="${Y(c.m)}" r="6" fill="#2563eb"><title>Médiane : ${c.m} %</title></circle><text x="${x+10}" y="${Y(c.m)+4}" font-size="11" font-weight="700" fill="currentColor">${c.m.toLocaleString('fr-FR')} %</text>`:''}<text x="${x}" y="${H-5}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".75">${esc(String(c.l))}</text>`}).join('')}</svg>`}
function cbFiche(c){const b=BANKF[c],now=new Date(),D=DEC&&DEC[c],ch=(D&&D.ch)||[];const last=ch.at(-1);
 let trend='Pas d\'historique de décisions disponible pour cette banque.';
 if(last){const dir=Math.sign(last[2]);let n=0;for(let i=ch.length-1;i>=0&&Math.sign(ch[i][2])===dir;i--)n++;const since=Math.round((now-new Date(last[0]))/864e5/30.4);
  const y1=ch.filter(x=>now-new Date(x[0])<365*864e5),sum=y1.reduce((a,x)=>a+x[2],0);
  trend=`Taux actuel : <b>${last[1].toLocaleString('fr-FR')} %</b> (${esc(D.rate)}). Dernier mouvement : <b>${dir>0?'hausse':'baisse'} de ${Math.abs(last[2]).toLocaleString('fr-FR')} pt</b> le ${esc(new Date(last[0]).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}))}${since>0?` (il y a ${since} mois)`:''}. ${n>1?`${n} ${dir>0?'hausses':'baisses'} d'affilée. `:''}Sur 12 mois : ${y1.length} mouvement${y1.length>1?'s':''}, ${sum>0?'+':''}${(Math.round(sum*100)/100).toLocaleString('fr-FR')} pt au total.`}
 const nx=[...AG.filter(a=>a.c.includes(c)&&a.cat==='bc'&&a.d>now).map(a=>({d:a.d,t:a.t,u:a.u})),...EV.filter(e=>e.c===c&&CBRE.test(e.t)&&!/treasury/i.test(e.t)&&e.d>now).map(e=>({d:e.d,t:FR(e.t),u:e.u}))].sort((a,b)=>a.d-b.d).slice(0,6);
 const f=c==='USD'&&CBI&&CBI.fed;const cur=last&&c==='USD'?last[1]-.125:null;
 return `<div class="cbfh"><h3><span class="pill p-${c}">${c}</span> ${esc(b.n)}</h3><button type="button" class="tg" id="cbfx">Fermer</button></div>
 <p class="cbtr">${trend}</p>
 <div class="cbnote"><label for="cbnt">📝 Mes notes</label><textarea id="cbnt" data-c="${c}" rows="3" placeholder="Tes remarques sur cette banque : ce que tu as observé, tes idées de trades, ce qu'il faut surveiller…">${esc(cbnGet(c,'notes')||'')}</textarea><small id="cbns" class="legend">${cbnCfg().repo&&cbnCfg().tok?'Synchronisé avec ton dépôt du journal (Mac et iPhone).':'Gardé sur cet appareil. Pour le partager entre Mac et iPhone, configure la synchro du Journal dans Paramètres.'}</small></div>
 ${b.ppl?(()=>{const m=cbnGet(c,'ppl'),L=m!=null?m.split('\n').map(x=>x.split(/\s*:\s*/)).filter(x=>x[0].trim()).map(([n,...t])=>[n.trim(),t.join(' : ')]):b.ppl;return `<h4>Personnes clés <small class="legend">${m!=null?'(modifié par toi)':'(vérifié le 12 déc. 2026)'}</small> <button type="button" class="cbed" data-ed="ppl" title="Modifier">✏️</button></h4><div data-f="ppl"><ul class="cbppl${m!=null?' mine':''}">${L.map(([n,t])=>`<li><b>${esc(n)}</b><span>${esc(t)}</span></li>`).join('')}</ul></div>`})()+`${b.ppn?`<p class="legend">${esc(b.ppn)}</p>`:''}<p class="src"><a href="${b.ppu}" target="_blank" rel="noopener">Liste officielle ↗</a></p>`:''}${b.fomc?`<details class="cbfomc"><summary>Membres FOMC <small class="legend">(liste officielle du 9 déc. 2026)</small></summary>${b.fomc.g.map(([h,L])=>`<p class="legend"><b>${esc(h)}</b></p><ul class="cbppl">${L.map(([n,t])=>`<li><b>${esc(n)}</b><span>${esc(t)}</span></li>`).join('')}</ul>`).join('')}<p class="legend">${esc(b.fomc.n)}</p><p class="src"><a href="${b.fomc.u}" target="_blank" rel="noopener">Federal Reserve : About the FOMC ↗</a></p></details>`:''}
 <dl class="cbdl">${[['who','Qui décide'],['mand','Mandat'],['tool','Outils'],['meet','Réunions'],['proj','Projections'],['watch','À surveiller']].map(([k,l])=>{const m=cbnGet(c,k);return `<dt>${l} <button type="button" class="cbed" data-ed="${k}" title="Modifier">✏️</button></dt><dd data-f="${k}"${m!=null?' class="mine"':''}>${esc(m!=null?m:b[k])}${m!=null?'<small class="mtag">modifié par toi</small>':''}</dd>`}).join('')}</dl>
 ${f?`<h4>Projections de taux de la Fed (dot plot résumé)</h4><p class="legend">Point bleu = médiane des membres du FOMC pour la fin de chaque année ; barre bleue = tendance centrale ; trait gris = fourchette de tous les membres. Ligne rouge = taux actuel.</p>${sepSvg(f,cur)}<p class="src"><a href="${safeUrl(f.src)}" target="_blank" rel="noopener">FRED (Fed, Summary of Economic Projections) ↗</a> · <a href="${safeUrl(f.page)}" target="_blank" rel="noopener">Dot plot complet sur le site de la Fed ↗</a></p>`:''}
 ${ch.length?`<h4>Historique du taux depuis ${new Date(ch[0][0]).getFullYear()}</h4>${rateSvg(ch)}<ul class="cbh">${ch.slice(-6).reverse().map(x=>`<li><span class="tm">${esc(new Date(x[0]).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'}))}</span><span class="${x[2]>0?'u':'d'}">${x[2]>0?'+':''}${x[2].toLocaleString('fr-FR')} pt</span> → ${x[1].toLocaleString('fr-FR')} %</li>`).join('')}</ul>`:''}
 ${macroHtml(c)}
 <h4>Prochains rendez-vous</h4><ul class="cbh">${nx.length?nx.map(e=>`<li><span class="tm">${esc(fS.format(e.d))}</span><a href="${safeUrl(e.u)}" target="_blank" rel="noopener">${esc(e.t)} ↗</a></li>`).join(''):'<li class="empty">Rien de connu pour l\'instant.</li>'}</ul>
 <h4>Derniers communiqués</h4><ul class="cbh">${(CB[c]||[]).slice(0,5).map(p=>`<li><span class="tm">${p.d?esc(fN.format(new Date(p.d))):''}</span><a href="${safeUrl(p.u)}" target="_blank" rel="noopener">${esc(p.t)} ↗</a></li>`).join('')||'<li class="empty">Aucun.</li>'}</ul>
 <p class="src">${b.links.map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${esc(n)} ↗</a>`).join(' · ')}${D?` · Historique des taux : FRED et sites des banques (mis à jour chaque samedi)`:''}</p>`}
if(PAGE==='forex'){let CBC=null;const cbOpen=(c,keep)=>{const dl=$('cbdlg'),inn=dl.querySelector('.cbin'),st=inn.scrollTop;CBC=c;inn.innerHTML=cbFiche(c);if(!dl.open)dl.showModal();inn.scrollTop=keep?st:0};
 $('cb').addEventListener('click',e=>{const b=e.target.closest('button[data-cbf]');if(!b)return;cbOpen(b.dataset.cbf)});
 $('cbdlg').addEventListener('cbn-refresh',()=>{if(CBC&&!$('cbdlg').querySelector('.cbedit')&&document.activeElement?.id!=='cbnt')cbOpen(CBC,1)});
 $('cbdlg').addEventListener('input',e=>{if(e.target.id!=='cbnt')return;clearTimeout(e.target._t);e.target._t=setTimeout(()=>{const v=e.target.value.trim();cbnSet(CBC,'notes',v||null);$('cbns').textContent='Enregistré.'},600)});
 $('cbdlg').addEventListener('click',e=>{const ed=e.target.closest('[data-ed]');if(ed){const k=ed.dataset.ed,box=$('cbdlg').querySelector(`[data-f="${k}"]`),b=BANKF[CBC];const cur=cbnGet(CBC,k)??(k==='ppl'?b.ppl.map(x=>x.join(' : ')).join('\n'):b[k]);
   box.innerHTML=`<div class="cbedit"><textarea rows="${k==='ppl'?8:4}">${esc(cur)}</textarea>${k==='ppl'?'<small class="legend">Une personne par ligne : Nom : titre</small>':''}<div class="cbeb"><button type="button" class="tg on" data-sv="${k}">Enregistrer</button><button type="button" class="tg" data-cx="1">Annuler</button>${cbnGet(CBC,k)!=null?`<button type="button" class="tg" data-rs="${k}">Rétablir l'original</button>`:''}</div></div>`;box.querySelector('textarea').focus();return}
  const sv=e.target.closest('[data-sv]');if(sv){const v=$('cbdlg').querySelector('.cbedit textarea').value.trim();cbnSet(CBC,sv.dataset.sv,v||null);cbOpen(CBC,1);return}
  const rs=e.target.closest('[data-rs]');if(rs){cbnSet(CBC,rs.dataset.rs,null);cbOpen(CBC,1);return}
  if(e.target.closest('[data-cx]')){cbOpen(CBC,1);return}});
 $('cbdlg').addEventListener('click',e=>{if(e.target.id==='cbfx'||e.target===$('cbdlg'))$('cbdlg').close()})}
}


// Radio financière en direct (page Forex) : lecteurs TuneIn officiels, à droite des filtres du calendrier.
if(document.body.dataset.page==='forex'&&document.getElementById('radio')){const $=id=>document.getElementById(id);const sel=$('rdsel'),box=$('rdbox');sel.value=localStorage.getItem('fx-radio')||'s165740';
 const load=()=>{box.innerHTML=`<iframe src="https://tunein.com/embed/player/${sel.value}/" title="Radio en direct" allow="autoplay; encrypted-media" style="width:100%;height:100px;border:0;border-radius:8px"></iframe>`};
 load();sel.onchange=()=>{localStorage.setItem('fx-radio',sel.value);load()};
 $('fjsq').onclick=()=>{const w=window.open('https://www.financialjuice.com/home','fjsquawk','popup,width=460,height=760');if(!w)location.href='https://www.financialjuice.com/home'};}
