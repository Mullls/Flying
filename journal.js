// Journal de trading Flying : trades, notes et captures. Stockage local (IndexedDB) + synchro facultative
// vers un dépôt GitHub privé (journal/trades.json + journal/img/<id>.jpg) avec un jeton gardé sur l'appareil.
{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
const CUR=['EUR','USD','GBP','CHF','AUD','CAD','NZD'];
const PAIRS=[];{const O=['EUR','GBP','AUD','NZD','USD','CAD','CHF'];for(let i=0;i<O.length;i++)for(let j=i+1;j<O.length;j++)PAIRS.push(O[i]+O[j])}
const OTHER=['XAUUSD','US500','NAS100','US30','GER40','FRA40','BTCUSD','ETHUSD','USDJPY','EURJPY','GBPJPY'];
// ---------- réglages ----------
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}};
const cfg={get cap(){return +LS('fx-jr-cap','10000')},get risk(){return +LS('fx-jr-risk','1')},get dev(){return LS('fx-jr-dev','$')},
 get repo(){return LS('fx-jr-repo','')},get tok(){return LS('fx-jr-tok','')}};
const oneR=()=>cfg.cap*cfg.risk/100;
const money=v=>(v<0?'-':v>0?'+':'')+Math.abs(Math.round(v)).toLocaleString('fr-FR')+' '+cfg.dev;
const fR=(v,s=true)=>(s&&v>0?'+':'')+(Math.round(v*100)/100).toLocaleString('fr-FR')+' R';
// ---------- IndexedDB ----------
let DB;
const idb=()=>DB||(DB=new Promise((ok,ko)=>{const r=indexedDB.open('flying-journal',1);r.onupgradeneeded=()=>{r.result.createObjectStore('trades',{keyPath:'id'});r.result.createObjectStore('imgs')};r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}));
const tx=async(st,mode,fn)=>{const d=await idb();return new Promise((ok,ko)=>{const t=d.transaction(st,mode),s=t.objectStore(st);const r=fn(s);t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>ko(t.error)})};
const allTrades=()=>tx('trades','readonly',s=>s.getAll());
const putTrade=t=>tx('trades','readwrite',s=>s.put(t));
const getImg=k=>tx('imgs','readonly',s=>s.get(k));
const putImg=(k,b)=>tx('imgs','readwrite',s=>s.put(b,k));
let T=[];
const live=()=>T.filter(t=>!t.del);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
// ---------- synchro GitHub ----------
const gh=async(path,opt={})=>{const r=await fetch('https://api.github.com/repos/'+cfg.repo+'/contents/'+path,{...opt,headers:{Authorization:'Bearer '+cfg.tok,Accept:opt.raw?'application/vnd.github.raw':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(opt.headers||{})},cache:'no-store'});return r};
const b64=s=>btoa(unescape(encodeURIComponent(s)));
const ub64=s=>decodeURIComponent(escape(atob(s.replace(/\n/g,''))));
const blob64=b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result.split(',')[1]);f.readAsDataURL(b)});
let syncing=false,again=false;
const syncOn=()=>!!(cfg.repo&&cfg.tok);
function sstat(t,bad){const e=$('sync');if(e){e.textContent=t;e.className='sync'+(bad?' bad':'')}}
async function sync(){if(!syncOn()){sstat('Sur cet appareil uniquement (synchro non configurée)');return}
 if(syncing){again=true;return}syncing=true;sstat('Synchronisation…');
 try{for(let k=0;k<4;k++){
  let sha=null,remote=[];const r=await gh('journal/trades.json');
  if(r.status===200){const j=await r.json();sha=j.sha;remote=JSON.parse(ub64(j.content||'')||'[]')}
  else if(r.status!==404)throw new Error(r.status===401?'jeton refusé':r.status===403?'accès refusé (droits du jeton ?)':'GitHub '+r.status);
  const m=new Map(T.map(t=>[t.id,t]));let ch=false;
  for(const t of remote){const l=m.get(t.id);if(!l||(t.u||0)>(l.u||0)){m.set(t.id,t);await putTrade(t);ch=true}}
  T=[...m.values()];if(ch)render();
  // images locales à envoyer
  for(const t of live())for(const im of t.imgs||[])if(!im.up){const b=await getImg(im.id);if(!b)continue;
   const p=await gh('journal/img/'+im.id+'.jpg',{method:'PUT',body:JSON.stringify({message:'capture '+im.id,content:await blob64(b)})});
   if(p.ok||p.status===422){im.up=1;await putTrade(t)}}
  const out=JSON.stringify(T.map(t=>t),null,0);
  const same=JSON.stringify(remote)===out;if(same)break;
  const p=await gh('journal/trades.json',{method:'PUT',body:JSON.stringify({message:'journal '+new Date().toISOString().slice(0,16),content:b64(out),...(sha?{sha}:{})})});
  if(p.ok)break;if(p.status!==409&&p.status!==422)throw new Error('écriture GitHub '+p.status)}
  sstat('Synchronisé avec GitHub · '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}))}
 catch(e){sstat('Synchro impossible : '+(e.message||e)+'. Les trades restent enregistrés sur cet appareil.',1)}
 syncing=false;if(again){again=false;sync()}}
// ---------- Plan d'action (4 phases, texte libre par colonne) ----------
const PH=[['Canaliser et appliquer','2026-11','2027-01','nov. 2026 → janv. 2027'],['Démo régulière + méthode répétable','2027-02','2027-04','févr. → avril 2027'],['Test sérieux du process','2027-05','2027-07','mai → juil. 2027'],['Sélection + montée prudente','2027-08','2027-09','août → sept. 2027']];
// o = { t:[titres], L:[[{k:'t'|'c', v, d}]] corps (lignes de texte ou cases), N:[[{v,d}]] conditions « Suivant si », u:[horodatage par colonne] }
const plGet=()=>{let o=null;try{o=JSON.parse(localStorage.getItem('fx-plan'))}catch(e){}o=o||{};o.u=o.u||[0,0,0,0];o.t=o.t||[];o.L=o.L||[];o.N=o.N||[];
 for(let i=0;i<4;i++){if(!Array.isArray(o.L[i]))o.L[i]=String((o.c||[])[i]||'').split('\n').filter((x,j,a)=>x||a.length===1).map(v=>({k:'t',v}));if(!o.L[i].length)o.L[i]=[{k:'t',v:''}];if(!Array.isArray(o.N[i]))o.N[i]=[]}
 delete o.c;return o};
const plSet=o=>{try{localStorage.setItem('fx-plan',JSON.stringify(o))}catch(e){}};
const growL=ta=>{ta.style.height='auto';ta.style.height=ta.scrollHeight+'px'};
const PHC=['#2563eb','#16a34a','#ea580c','#9333ea'];
const plDone=(o,i)=>o.N[i].length>0&&o.N[i].every(x=>x.d);
let plT=null;const plSave=(o,i)=>{o.u[i]=Date.now();plSet(o);clearTimeout(plT);plT=setTimeout(plSync,2500)};
function plRender(focus){const o=plGet();const box=$('plan');if(!box)return;
 let cur=PH.findIndex((_,i)=>!plDone(o,i));if(cur<0)cur=4;
 const line=(i,s,j,x)=>`<div class="pln${x.k==='c'||s==='N'?' ck':''}${x.d?' pdn':''}">${x.k==='c'||s==='N'?`<input type="checkbox" class="pcb" data-c="${i}" data-s="${s}" data-j="${j}"${x.d?' checked':''} aria-label="Fait">`:''}<textarea rows="1" class="plv" data-c="${i}" data-s="${s}" data-j="${j}" placeholder="${s==='N'?'Condition à remplir…':j===0?'Objectifs, règles, ce que je travaille…':''}">${esc(x.v||'')}</textarea></div>`;
 box.innerHTML=PH.map(([t,a,b,l],i)=>{const st=i<cur?'✅ validée':i===cur?'en cours':'🔒 à venir',N=o.N[i],nd=N.filter(x=>x.d).length;
  return `<div class="pcol${i===cur?' now':''}${i<cur?' ok':''}" style="--pc:${PHC[i]}"><div class="pht"><span class="pn">${i<cur?'✓':i+1}</span><div><textarea rows="1" class="pti" data-ti="${i}" aria-label="Titre de la phase ${i+1}" title="Clique pour modifier le titre">${esc(o.t[i]||t)}</textarea><small>${esc(l)} · ${st}</small></div></div>
  <div class="pbody">${o.L[i].map((x,j)=>line(i,'L',j,x)).join('')}</div><button type="button" class="padd" data-ac="${i}">+ Ajouter une case à cocher</button>
  <div class="pnext"><div class="pnh"><b>Suivant si</b><small>${N.length?`${nd}/${N.length} coché${nd>1?'s':''}`:'aucune condition'}</small></div><div class="pnl">${N.map((x,j)=>line(i,'N',j,x)).join('')}</div><button type="button" class="padd" data-an="${i}">+ Ajouter une condition</button></div></div>`}).join('');
 box.querySelectorAll('.plv,.pti').forEach(growL);
 if(focus){const el=box.querySelector(`.plv[data-c="${focus[0]}"][data-s="${focus[1]}"][data-j="${focus[2]}"]`);if(el){el.focus();const p=focus[3]==null?el.value.length:focus[3];el.setSelectionRange(p,p)}}}
const arr=(o,i,s)=>s==='N'?o.N[i]:o.L[i];
let plLast=null;
if($('plan')){const box=$('plan');
 box.addEventListener('focusin',e=>{const t=e.target.closest('.plv');if(t&&t.dataset.s==='L')plLast=[+t.dataset.c,+t.dataset.j]});
 box.addEventListener('input',e=>{const t=e.target;const o=plGet();
  if(t.classList.contains('pti')){const i=+t.dataset.ti;o.t[i]=t.value.replace(/\n/g,' ');growL(t);plSave(o,i);return}
  if(t.classList.contains('plv')){const i=+t.dataset.c,a=arr(o,i,t.dataset.s),j=+t.dataset.j;if(!a[j])return;a[j].v=t.value;growL(t);plSave(o,i)}});
 box.addEventListener('change',e=>{const t=e.target;if(!t.classList.contains('pcb'))return;const o=plGet(),i=+t.dataset.c,a=arr(o,i,t.dataset.s),j=+t.dataset.j;if(!a[j])return;a[j].d=t.checked?1:0;plSave(o,i);plRender()});
 box.addEventListener('keydown',e=>{const t=e.target;if(t.classList.contains('pti')&&e.key==='Enter'){e.preventDefault();t.blur();return}if(!t.classList.contains('plv'))return;const o=plGet(),i=+t.dataset.c,s=t.dataset.s,a=arr(o,i,s),j=+t.dataset.j;if(!a[j])return;
  if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();const p=t.selectionStart,cur=a[j];
   // Entrée sur une case vide : elle redevient une ligne de texte (comme dans Notes)
   if(s==='L'&&cur.k==='c'&&!cur.v){cur.k='t';delete cur.d;plSave(o,i);plRender([i,s,j]);return}
   const rest=cur.v.slice(p);cur.v=cur.v.slice(0,p);a.splice(j+1,0,s==='N'?{v:rest}:{k:cur.k,v:rest});plSave(o,i);plRender([i,s,j+1,0]);return}
  if(e.key==='Backspace'&&t.selectionStart===0&&t.selectionEnd===0){
   if(s==='L'&&a[j].k==='c'){e.preventDefault();a[j].k='t';delete a[j].d;plSave(o,i);plRender([i,s,j,0]);return}
   if(j>0||(s==='N'&&!a[j].v)){e.preventDefault();if(j>0){const pv=a[j-1],l=pv.v.length;pv.v+=a[j].v;a.splice(j,1);plSave(o,i);plRender([i,s,j-1,l])}else{a.splice(j,1);plSave(o,i);plRender()}}}
  if(e.key==='ArrowUp'&&j>0&&t.selectionStart===0){e.preventDefault();plRender([i,s,j-1])}
  if(e.key==='ArrowDown'&&j<a.length-1&&t.selectionStart===t.value.length){e.preventDefault();plRender([i,s,j+1,0])}});
 box.addEventListener('mousedown',e=>{if(e.target.closest('.pck'))e.preventDefault()});
 box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const o=plGet();
  if(b.dataset.tg!=null){const i=+b.dataset.tg;let j=plLast&&plLast[0]===i?plLast[1]:o.L[i].length-1;const x=o.L[i][j];
   if(x.k==='c'){x.k='t';delete x.d}else if(x.v||j===o.L[i].length-1&&!x.v){x.k='c'}plSave(o,i);plRender([i,'L',j]);return}
  if(b.dataset.ac!=null){const i=+b.dataset.ac,L=o.L[i];if(L.length===1&&!L[0].v&&L[0].k==='t')L.pop();L.push({k:'c',v:''});plSave(o,i);plRender([i,'L',L.length-1]);return}
  if(b.dataset.an!=null){const i=+b.dataset.an;o.N[i].push({v:''});plSave(o,i);plRender([i,'N',o.N[i].length-1]);return}});}
async function plSync(){if(!syncOn())return;try{for(let k=0;k<3;k++){const r=await gh('journal/plan.json');let sha=null,rem=null;
  if(r.status===200){const j=await r.json();sha=j.sha;rem=JSON.parse(ub64(j.content||'')||'null')}else if(r.status!==404)return;
  const o=plGet();let ch=false;
  if(rem){if(!Array.isArray(rem.L))rem.L=(rem.c||[]).map(c=>String(c||'').split('\n').map(v=>({k:'t',v})));rem.N=rem.N||[];rem.t=rem.t||[];rem.u=rem.u||[];
   for(let i=0;i<4;i++)if((rem.u[i]||0)>(o.u[i]||0)){o.L[i]=rem.L[i]||o.L[i];o.N[i]=rem.N[i]||[];o.t[i]=rem.t[i];o.u[i]=rem.u[i];ch=true}}
  if(ch){plSet(o);const a=document.activeElement;if(!(a&&a.closest&&a.closest('#plan')))plRender()}
  if(rem&&JSON.stringify(rem)===JSON.stringify(o))return;
  const p=await gh('journal/plan.json',{method:'PUT',body:JSON.stringify({message:'plan '+new Date().toISOString().slice(0,16),content:b64(JSON.stringify(o)),...(sha?{sha}:{})})});if(p.ok)return}}catch(e){}}
// ---------- Plan de Trade (sous-sections libres : titre, sous-titre facultatif, corps) ----------
const tpGet=()=>{try{const a=JSON.parse(localStorage.getItem('fx-tplan'));if(Array.isArray(a))return a}catch(e){}return []};
const tpSet=a=>{try{localStorage.setItem('fx-tplan',JSON.stringify(a))}catch(e){}};
const tpLive=()=>tpGet().filter(x=>!x.del).sort((a,b)=>(a.o||0)-(b.o||0));
const grow=ta=>{ta.style.height='auto';ta.style.height=Math.max(90,ta.scrollHeight+2)+'px'};
function tpRender(){const box=$('tplan');if(!box)return;const L=tpLive();
 box.innerHTML=L.length?L.map((x,i)=>`<div class="tps" data-id="${x.id}"><div class="tpt"><input class="tpti" data-k="t" value="${esc(x.t||'')}" placeholder="Titre"><span class="tpb"><button type="button" data-mv="-1" title="Monter"${i?'':' disabled'}>↑</button><button type="button" data-mv="1" title="Descendre"${i<L.length-1?'':' disabled'}>↓</button><button type="button" data-del title="Supprimer">🗑</button></span></div><input class="tpst" data-k="st" value="${esc(x.st||'')}" placeholder="Sous-titre (facultatif)"><textarea data-k="b" placeholder="Écris ici…">${esc(x.b||'')}</textarea></div>`).join(''):'<p class="empty">Rien pour l\'instant. Ajoute une sous-section pour commencer ton plan de trade (setups, règles d\'entrée et de sortie, gestion du risque…).</p>';
 box.querySelectorAll('textarea').forEach(grow)}
let tpT=null;const tpSave=a=>{tpSet(a);clearTimeout(tpT);tpT=setTimeout(tpSync,2500)};
$('tpadd')&&($('tpadd').onclick=()=>{const a=tpGet(),o=Math.max(0,...a.map(x=>x.o||0))+1,id=uid();a.push({id,t:'',st:'',b:'',o,u:Date.now()});tpSave(a);tpRender();const el=document.querySelector(`.tps[data-id="${id}"] .tpti`);el&&el.focus()});
document.addEventListener('input',e=>{const el=e.target.closest('#tplan [data-k]');if(!el)return;const id=el.closest('.tps').dataset.id,a=tpGet(),x=a.find(x=>x.id===id);if(!x)return;x[el.dataset.k]=el.value;x.u=Date.now();if(el.tagName==='TEXTAREA')grow(el);tpSave(a)});
document.addEventListener('click',e=>{const b=e.target.closest('#tplan button');if(!b)return;const id=b.closest('.tps').dataset.id,a=tpGet(),x=a.find(x=>x.id===id);if(!x)return;
 if(b.hasAttribute('data-del')){if(b.dataset.c!=='1'&&(x.t||x.b)){b.dataset.c='1';b.textContent='Supprimer ?';b.classList.add('warn');setTimeout(()=>{if(b.isConnected){b.dataset.c='';b.textContent='🗑';b.classList.remove('warn')}},3000);return}x.del=1;x.u=Date.now();tpSave(a);tpRender();return}
 if(b.dataset.mv){const L=tpLive(),i=L.findIndex(y=>y.id===id),j=i+ +b.dataset.mv;if(j<0||j>=L.length)return;L.forEach((y,k)=>{y.o=k});[L[i].o,L[j].o]=[L[j].o,L[i].o];const now=Date.now();for(const y of a){const z=L.find(z=>z.id===y.id);if(z&&y.o!==z.o){y.o=z.o;y.u=now}}tpSave(a);tpRender()}});
async function tpSync(){if(!syncOn())return;try{for(let k=0;k<3;k++){const r=await gh('journal/tplan.json');let sha=null,rem=null;
  if(r.status===200){const j=await r.json();sha=j.sha;rem=JSON.parse(ub64(j.content||'')||'null')}else if(r.status!==404)return;
  const m=new Map(tpGet().map(x=>[x.id,x]));let ch=false;for(const x of (Array.isArray(rem)?rem:[])){const l=m.get(x.id);if(!l||(x.u||0)>(l.u||0)){m.set(x.id,x);ch=true}}
  const a=[...m.values()];if(ch){tpSet(a);const f=document.activeElement;if(!(f&&f.closest&&f.closest('#tplan')))tpRender()}
  if(rem&&JSON.stringify(rem)===JSON.stringify(a))return;
  const p=await gh('journal/tplan.json',{method:'PUT',body:JSON.stringify({message:'plan de trade '+new Date().toISOString().slice(0,16),content:b64(JSON.stringify(a)),...(sha?{sha}:{})})});if(p.ok)return}}catch(e){}}
tpRender();tpSync();plRender();plSync();setTimeout(()=>{rcRender();rcSync()},0);
// ---------- Récap perso (PDF par jour, par semaine, par mois) ----------
// Fichiers dans IndexedDB (magasin imgs, clé rc-<type>-<période>), liste dans localStorage fx-rcp,
// synchro vers journal/recaps.json + journal/recap/<clé>.pdf du dépôt privé.
const RCT={d:['Quotidien','models/recap-quotidien.pdf'],w:['Hebdo','models/recap-hebdo.pdf'],m:['Mensuel','models/recap-mensuel.pdf']};
let rcM=new Date(new Date().getFullYear(),new Date().getMonth(),1),rcPick=null;
const rcGet=()=>{try{return JSON.parse(localStorage.getItem('fx-rcp'))||{}}catch(e){return {}}};
const rcSet=o=>{try{localStorage.setItem('fx-rcp',JSON.stringify(o))}catch(e){}};
const isoWk=d=>{const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const n=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-n);const y=new Date(Date.UTC(t.getUTCFullYear(),0,1));return [t.getUTCFullYear(),Math.ceil(((t-y)/864e5+1)/7)]};
const rcKey=(t,p)=>'rc-'+t+'-'+p;
function rcRender(){const box=$('rcp');if(!box)return;const o=rcGet(),y=rcM.getFullYear(),m=rcM.getMonth(),today=ymd(new Date());
 const has=k=>o[k]&&!o[k].del;
 const cell=(k,lab,sub,cls='')=>`<button type="button" class="rcc${has(k)?' on':''}${cls}" data-rk="${k}" title="${has(k)?'Ouvrir, remplacer ou supprimer le PDF':'Importer le PDF rempli'}"><b>${lab}</b>${sub?`<small>${sub}</small>`:''}<span class="rci">${has(k)?'📄':'＋'}</span></button>`;
 const nd=new Date(y,m+1,0).getDate(),first=(new Date(y,m,1).getDay()+6)%7;
 let days='';for(let i=0;i<first;i++)days+='<span class="rcc ph"></span>';
 for(let d=1;d<=nd;d++){const dt=new Date(y,m,d),k=rcKey('d',ymd(dt)),we=dt.getDay()===0||dt.getDay()===6;days+=cell(k,d,'',(we?' we':'')+(ymd(dt)===today?' td':''))}
 const wks=[];for(let d=1;d<=nd;d++){const [wy,wn]=isoWk(new Date(y,m,d));const k=rcKey('w',wy+'-S'+String(wn).padStart(2,'0'));if(!wks.some(x=>x[0]===k)){const mon=new Date(y,m,d-((new Date(y,m,d).getDay()+6)%7));wks.push([k,'Semaine '+wn,'du '+mon.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})])}}
 const mk=rcKey('m',y+'-'+String(m+1).padStart(2,'0'));
 const cnt=Object.keys(o).filter(k=>has(k)&&k.startsWith('rc-d-'+y+'-'+String(m+1).padStart(2,'0'))).length;
 box.innerHTML=`<div class="rcnav"><button type="button" data-rm="-1" aria-label="Mois précédent">‹</button><b>${rcM.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}</b><button type="button" data-rm="1" aria-label="Mois suivant">›</button><span class="legend">${cnt} récap${cnt>1?'s':''} quotidien${cnt>1?'s':''} ce mois-ci</span></div>
 <div class="rcg"><div class="rkd"><h3><i class="rkdot"></i>Quotidien <a class="rcdl" href="${RCT.d[1]}" download>modèle PDF ↓</a></h3><div class="rcw">${['L','M','M','J','V','S','D'].map(x=>`<span class="rch">${x}</span>`).join('')}${days}</div></div>
 <div><div class="rkw"><h3><i class="rkdot"></i>Hebdo <a class="rcdl" href="${RCT.w[1]}" download>modèle PDF ↓</a></h3><div class="rcl">${wks.map(([k,l,s])=>cell(k,l,s)).join('')}</div></div>
 <div class="rkm"><h3 style="margin-top:14px"><i class="rkdot"></i>Mensuel <a class="rcdl" href="${RCT.m[1]}" download>modèle PDF ↓</a></h3><div class="rcl">${cell(mk,rcM.toLocaleDateString('fr-FR',{month:'long'}),'récap du mois')}</div></div></div></div>
 <div class="rcpop" id="rcpop" hidden></div><input type="file" id="rcfile" accept="application/pdf" hidden>`}
let rcB={k:'',b:null};
// Lecteur PDF intégré (iPhone/iPad : les fenêtres et onglets blob y sont peu fiables)
const PDFJS='https://unpkg.com/pdfjs-dist@4.10.38/legacy/build/';
const rcTouch=()=>/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent));
// Champ de formulaire : la police rétrécit pour que tout le texte reste visible dans la case (comme le PDF enregistré).
function rvFit(el){const base=parseFloat(getComputedStyle(el).fontSize)||12,ta=el.tagName==='TEXTAREA';
 const fit=()=>{let f=base;el.style.fontSize=f+'px';const over=()=>ta?el.scrollHeight>el.clientHeight+1:el.scrollWidth>el.clientWidth+1;
  while(over()&&f>base*.4){f-=.5;el.style.fontSize=f+'px'}if(ta)el.style.lineHeight='1.15'};
 el.addEventListener('input',fit);fit()}
async function rcView(k,b){let ov=$('rcview');if(!ov){ov=document.createElement('div');ov.id='rcview';document.body.appendChild(ov)}
 if(!$('pdfjs-css')){const l=document.createElement('link');l.id='pdfjs-css';l.rel='stylesheet';l.href=PDFJS.replace('legacy/build/','web/pdf_viewer.css');document.head.appendChild(l)}
 const n=(rcGet()[k]||{}).n||'récap.pdf';let doc=null,dirty=false;
 ov.innerHTML=`<div class="rvh"><b>${esc(n)}</b><button type="button" data-rv="save" class="rvs" disabled>💾 Enregistrer</button>${navigator.share?'<button type="button" data-rv="shr">📤</button>':''}<button type="button" data-rv="x">✕</button></div><div class="rvb" id="rvb"><p class="rvw">Chargement du PDF…</p></div>`;
 ov.hidden=false;document.body.style.overflow='hidden';
 const close=()=>{ov.hidden=true;ov.innerHTML='';document.body.style.overflow=''};
 const save=async()=>{if(!doc)return;const bt=ov.querySelector('[data-rv="save"]');bt.disabled=true;bt.textContent='Enregistrement…';
  try{const out=new Blob([await doc.saveDocument()],{type:'application/pdf'});b=out;await putImg(k,out);rcB={k,b:out};const o=rcGet();o[k]={...(o[k]||{}),s:out.size,u:Date.now(),up:0};rcSet(o);rcRender();rcSync();dirty=false;bt.textContent='✓ Enregistré'}
  catch(e){bt.disabled=false;bt.textContent='💾 Enregistrer';sstat('Enregistrement impossible : '+(e.message||e),1)}};
 ov.onclick=async e=>{const a=e.target.closest('[data-rv]');if(!a)return;const v=a.dataset.rv;
  if(v==='x'){if(dirty){if(a.dataset.c!=='1'){a.dataset.c='1';a.textContent='Fermer sans enregistrer ?';return}}close()}
  if(v==='save')save();
  if(v==='shr'){let f=b;if(dirty&&doc)f=new Blob([await doc.saveDocument()],{type:'application/pdf'});navigator.share({files:[new File([f],n,{type:'application/pdf'})]}).catch(()=>{})}};
 try{const lib=await import(PDFJS+'pdf.min.mjs');lib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.mjs';
  doc=await lib.getDocument({data:new Uint8Array(await b.arrayBuffer())}).promise;const box=$('rvb');box.innerHTML='';
  const wd=Math.min(box.clientWidth-16,900),dpr=Math.min(window.devicePixelRatio||1,2.5);
  const link={externalLinkEnabled:true,isInPresentationMode:false,getDestinationHash:()=>'#',getAnchorUrl:()=>'#',addLinkAttributes(){},goToDestination(){},executeNamedAction(){},executeSetOCGState(){}};
  for(let i=1;i<=doc.numPages;i++){const pg=await doc.getPage(i),v0=pg.getViewport({scale:1}),sc=wd/v0.width,vc=pg.getViewport({scale:sc}),v=pg.getViewport({scale:sc*dpr});
   const wrap=document.createElement('div');wrap.className='rvp';wrap.style.width=wd+'px';wrap.style.height=vc.height+'px';wrap.style.setProperty('--scale-factor',sc);
   const c=document.createElement('canvas');c.width=v.width;c.height=v.height;c.style.width=wd+'px';c.style.height=vc.height+'px';wrap.appendChild(c);
   const al=document.createElement('div');al.className='annotationLayer';wrap.appendChild(al);box.appendChild(wrap);
   await pg.render({canvasContext:c.getContext('2d'),viewport:v,annotationMode:lib.AnnotationMode.ENABLE_FORMS,annotationStorage:doc.annotationStorage}).promise;
   const layer=new lib.AnnotationLayer({div:al,page:pg,viewport:vc.clone({dontFlip:true}),accessibilityManager:null,annotationCanvasMap:null,annotationEditorUIManager:null,structTreeLayer:null});
   await layer.render({viewport:vc.clone({dontFlip:true}),div:al,annotations:await pg.getAnnotations({intent:'display'}),page:pg,linkService:link,renderForms:true,annotationStorage:doc.annotationStorage,enableScripting:false,hasJSActions:false,fieldObjects:null})}
  box.querySelectorAll('.annotationLayer :is(textarea,input[type=text],input:not([type]))').forEach(rvFit);
  const sb=ov.querySelector('[data-rv="save"]');doc.annotationStorage.onSetModified=()=>{dirty=true;sb.disabled=false;sb.textContent='💾 Enregistrer'};
 }catch(e){$('rvb').innerHTML='<p class="rvw">Impossible d\'afficher le PDF ici ('+esc(e.message||e)+'). Utilise 📤 pour l\'ouvrir dans une autre appli.</p>'}}
async function rcOpen(k,w){const o=rcGet();let b=await getImg(k);if(!b&&syncOn()){try{const r=await gh('journal/recap/'+k+'.pdf',{raw:1});if(r.ok){b=await r.blob();await putImg(k,b)}}catch(e){}}
 if(!b){if(w)w.close();sstat(syncOn()?'PDF introuvable (ni sur cet appareil, ni dans le dépôt du journal).':'PDF introuvable sur cet appareil : active la synchro du journal dans Paramètres pour le retrouver sur tes autres appareils.',1);return}
 if(!w){rcView(k,b);return}
 const u=URL.createObjectURL(new Blob([b],{type:'application/pdf'}));
 // iPhone : la fenêtre est ouverte pendant le clic (sinon Safari la bloque), puis on y charge le PDF
 if(w&&!w.closed){w.location.href=u}else if(!window.open(u,'_blank')){location.href=u}}
if($('rcp')){const box=$('rcp');
 box.addEventListener('click',async e=>{const nv=e.target.closest('[data-rm]');if(nv){rcM=new Date(rcM.getFullYear(),rcM.getMonth()+ +nv.dataset.rm,1);rcRender();return}
  const act=e.target.closest('[data-ra]');if(act){const k=rcPick,a=act.dataset.ra;$('rcpop').hidden=true;if(a==='open'){if(rcB.k===k&&rcB.b)rcView(k,rcB.b);else getImg(k).then(b=>b?rcView(k,b):rcOpen(k,null));return}
   if(a==='open'&&rcB.k===k&&rcB.b){const u=URL.createObjectURL(new Blob([rcB.b],{type:'application/pdf'}));if(!window.open(u,'_blank'))location.href=u;return}
   if(a==='shr'){const go=b=>{const f=new File([b],(rcGet()[k]||{}).n||(k+'.pdf'),{type:'application/pdf'});navigator.share({files:[f]}).catch(e=>{if(e.name!=='AbortError')sstat('Partage impossible : '+e.message,1)})};
    if(rcB.k===k&&rcB.b)go(rcB.b);else getImg(k).then(b=>b?go(b):sstat('PDF introuvable sur cet appareil.',1));return}
   if(a==='open'){let w=null;try{w=window.open('','_blank');if(w)w.document.write('<p style="font:16px -apple-system,sans-serif;padding:20px">Ouverture du PDF…</p>')}catch(e){}rcOpen(k,w)}if(a==='rep')$('rcfile').click();
   if(a==='del'){if(act.dataset.c!=='1'){act.dataset.c='1';act.textContent='Confirmer la suppression';$('rcpop').hidden=false;return}const o=rcGet();o[k]={...(o[k]||{}),del:1,u:Date.now()};rcSet(o);rcRender();rcSync()}return}
  const c=e.target.closest('[data-rk]');if(!c)return;rcPick=c.dataset.rk;const o=rcGet();
  if(!o[rcPick]||o[rcPick].del){$('rcfile').click();return}
  const pop=$('rcpop'),r=c.getBoundingClientRect(),br=box.getBoundingClientRect();pop.style.left=Math.min(r.left-br.left,br.width-220)+'px';pop.style.top=(r.bottom-br.top+4)+'px';
  pop.innerHTML=`<small>${esc(o[rcPick].n||'récap.pdf')}</small><button type="button" data-ra="open">📖 Ouvrir</button>${navigator.share?'<button type="button" data-ra="shr">📤 Ouvrir dans… / Partager</button>':''}<button type="button" data-ra="rep">🔁 Remplacer</button><button type="button" data-ra="del">🗑 Supprimer</button>`;pop.hidden=false;rcB={k:rcPick,b:null};getImg(rcPick).then(b=>{if(rcB.k===rcPick)rcB.b=b}).catch(()=>{})});
 document.addEventListener('click',e=>{const p=$('rcpop');if(p&&!p.hidden&&!e.target.closest('#rcpop')&&!e.target.closest('[data-rk]'))p.hidden=true});
 box.addEventListener('change',async e=>{if(e.target.id!=='rcfile')return;const f=e.target.files[0];e.target.value='';if(!f||!rcPick)return;
  if(f.type&&f.type!=='application/pdf'&&!/\.pdf$/i.test(f.name)){sstat('Choisis un fichier PDF.',1);return}
  await putImg(rcPick,f);const o=rcGet();o[rcPick]={n:f.name,s:f.size,u:Date.now(),up:0};rcSet(o);rcRender();rcSync()});}
async function rcSync(){if(!syncOn())return;try{
  const o=rcGet();for(const [k,v] of Object.entries(o))if(!v.del&&!v.up){const b=await getImg(k);if(!b)continue;
   let sha;const h=await gh('journal/recap/'+k+'.pdf');if(h.ok)sha=(await h.json()).sha;
   const p=await gh('journal/recap/'+k+'.pdf',{method:'PUT',body:JSON.stringify({message:'récap '+k,content:await blob64(b),...(sha?{sha}:{})})});if(p.ok){v.up=1;rcSet(o)}}
  for(let t=0;t<3;t++){const r=await gh('journal/recaps.json');let sha=null,rem={};if(r.status===200){const j=await r.json();sha=j.sha;rem=JSON.parse(ub64(j.content||'')||'{}')}else if(r.status!==404)return;
   const l=rcGet();let ch=false;for(const [k,v] of Object.entries(rem))if(!l[k]||(v.u||0)>(l[k].u||0)){l[k]={...v,up:1};ch=true;try{await tx('imgs','readwrite',s=>s.delete(k))}catch(e){}}
   if(ch){rcSet(l);rcRender()}const out=Object.fromEntries(Object.entries(l).map(([k,v])=>[k,{n:v.n,s:v.s,u:v.u,...(v.del?{del:1}:{})}]));
   if(JSON.stringify(out)===JSON.stringify(rem))return;const p=await gh('journal/recaps.json',{method:'PUT',body:JSON.stringify({message:'récaps',content:b64(JSON.stringify(out)),...(sha?{sha}:{})})});if(p.ok)return}}catch(e){}}
async function imgURL(im){let b=await getImg(im.id);
 if(!b&&syncOn()){try{const r=await gh('journal/img/'+im.id+'.jpg',{raw:1});if(r.ok){b=await r.blob();await putImg(im.id,b)}}catch(e){}}
 return b?URL.createObjectURL(b):null}
// ---------- calculs ----------
const ymd=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
// Rmax (t.rm) : risque du trade en fraction de 1 R (ex. 0,5 R). Un résultat calculé depuis les prix est ramené en R standard.
const rmx=t=>t&&t.rm!=null&&t.rm!==''&&!isNaN(+t.rm)?+t.rm:1;
const resR=t=>{if(t.r!==''&&t.r!=null&&!isNaN(+t.r))return +t.r;if(t.o&&t.e&&t.sl){const risk=Math.abs(t.e-t.sl);if(risk>0)return Math.round((t.o-t.e)*t.side/risk*rmx(t)*100)/100}return null};
const closed=t=>resR(t)!=null;
let mref=new Date();mref=new Date(mref.getFullYear(),mref.getMonth(),1);let selDay=null;
const fM=new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric'});
const fDT=new Intl.DateTimeFormat('fr-FR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function stats(list){const c=list.filter(closed).sort((a,b)=>new Date(a.d)-new Date(b.d));const r=c.map(resR);
 const w=r.filter(x=>x>0),l=r.filter(x=>x<0),z=r.filter(x=>x===0),G=w.reduce((a,b)=>a+b,0),L=-l.reduce((a,b)=>a+b,0),net=G-L;
 let cum=0,pk=0,dd=0,ddi=null,pki=0;const curve=[0];r.forEach((x,i)=>{cum+=x;curve.push(cum);if(cum>pk){pk=cum;pki=i+1}if(pk-cum>dd){dd=pk-cum;ddi=[pki,i+1]}});
 const byDay={};c.forEach((t,i)=>{const k=ymd(t.d);byDay[k]=(byDay[k]||0)+r[i]});const dv=Object.values(byDay);
 const ev=c.filter(t=>t.plan==='oui'||t.plan==='non');
 return {c,r,n:c.length,w:w.length,l:l.length,z:z.length,G,L,net,pf:L?G/L:(G?Infinity:0),avg:c.length?net/c.length:0,best:r.length?Math.max(...r):0,worst:r.length?Math.min(...r):0,
  dd,ddi,curve,byDay,days:dv.length,worstDay:dv.length?Math.min(...dv):0,plan:ev.length?ev.filter(t=>t.plan==='oui').length/ev.length:null,planN:ev.length,
  avgW:w.length?G/w.length:0,avgL:l.length?-L/l.length:0}}
// ---------- graphiques SVG ----------
const GW='#22a06b',GL='#e5484d';
function lineChart(S){const W=640,H=260,P={l:40,r:16,t:16,b:24},v=S.curve,mn=Math.min(0,...v),mx=Math.max(0,...v),sp=(mx-mn)||1,lo=mn-sp*.1,hi=mx+sp*.1;
 const x=i=>P.l+(W-P.l-P.r)*i/Math.max(1,v.length-1),y=val=>P.t+(H-P.t-P.b)*(1-(val-lo)/(hi-lo));
 const step=sp>6?2:sp>2.5?1:.5;let g='';for(let t=Math.ceil(lo/step)*step;t<=hi;t+=step){g+=`<line x1="${P.l}" x2="${W-P.r}" y1="${y(t)}" y2="${y(t)}" class="gl${Math.abs(t)<1e-9?' z':''}"/><text x="${P.l-6}" y="${y(t)+4}" class="ax" text-anchor="end">${(Math.round(t*10)/10).toLocaleString('fr-FR')}R</text>`}
 const pts=v.map((p,i)=>`${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(' ');
 const area=`M${x(0)},${y(0)} L${pts.replace(/ /g,' L')} L${x(v.length-1)},${y(0)} Z`;
 let dd='';if(S.ddi&&S.dd>0){const [a,b]=S.ddi;dd=`<line x1="${x(a)}" x2="${x(b)}" y1="${y(v[a])}" y2="${y(v[a])}" class="ddl"/><line x1="${x(b)}" x2="${x(b)}" y1="${y(v[a])}" y2="${y(v[b])}" class="ddl"/><text x="${x(b)-4}" y="${y(v[a])-6}" class="ax" text-anchor="end">DD max -${(Math.round(S.dd*100)/100).toLocaleString('fr-FR')} R</text>`}
 const last=v[v.length-1];
 return `<svg viewBox="0 0 ${W} ${H}" class="ch">${g}<path d="${area}" class="ar"/><polyline points="${pts}" fill="none" stroke="#3b82f6" stroke-width="2.2"/>${v.map((p,i)=>i?`<circle cx="${x(i)}" cy="${y(p)}" r="3" fill="#3b82f6"><title>Trade ${i} : ${fR(S.r[i-1])} · cumul ${fR(p)}</title></circle>`:'').join('')}${dd}<text x="${x(v.length-1)}" y="${y(last)-8}" class="ax b" text-anchor="end">${fR(last)}</text></svg>`}
function barChart(S){const W=640,H=230,P={l:34,r:8,t:18,b:26},r=S.r,mx=Math.max(1,...r.map(Math.abs))*1.15,n=r.length||1;const y=v=>P.t+(H-P.t-P.b)*(1-(v+mx)/(2*mx)),bw=Math.min(46,(W-P.l-P.r)/n*.6);
 let g='';for(const t of [-mx,-mx/2,0,mx/2,mx]){g+=`<line x1="${P.l}" x2="${W-P.r}" y1="${y(t)}" y2="${y(t)}" class="gl${t===0?' z':''}"/><text x="${P.l-5}" y="${y(t)+4}" class="ax" text-anchor="end">${(Math.round(t*10)/10).toLocaleString('fr-FR')}</text>`}
 return `<svg viewBox="0 0 ${W} ${H}" class="ch">${g}${r.map((v,i)=>{const cx=P.l+(W-P.l-P.r)*(i+.5)/n,y0=y(0),y1=y(v);return `<g class="bar" data-i="${i}"><rect x="${cx-bw/2}" y="${Math.min(y0,y1)}" width="${bw}" height="${Math.max(2,Math.abs(y1-y0))}" rx="3" fill="${v>0?GW:v<0?GL:'#94a3b8'}"><title>#${i+1} · ${ymd(S.c[i].d)} · ${esc(S.c[i].pair||'')} · ${fR(v)}</title></rect><text x="${cx}" y="${v>=0?y1-5:y1+13}" class="ax b" text-anchor="middle">${fR(v)}</text><text x="${cx}" y="${H-6}" class="ax" text-anchor="middle">#${i+1}</text></g>`}).join('')}</svg>`}
function donut(a,b,la,lb){const t=a+b||1,C=100,R=15.9155,da=a/t*C;return `<svg viewBox="0 0 42 42" class="dn"><circle cx="21" cy="21" r="${R}" fill="none" stroke="${GL}" stroke-width="6"/><circle cx="21" cy="21" r="${R}" fill="none" stroke="${GW}" stroke-width="6" stroke-dasharray="${da.toFixed(2)} ${(C-da).toFixed(2)}" stroke-dashoffset="25"/><text x="21" y="20" text-anchor="middle" class="dt">${Math.round(100*a/t)} %</text><text x="21" y="26.5" text-anchor="middle" class="ds">${la}</text></svg>`}
// ---------- rendu ----------
const tile=(k,v,s,cls,tip)=>`<div class="kp"><div class="k">${k}${tip?` <span class="tip" title="${esc(tip)}">ⓘ</span>`:''}</div><div class="v ${cls||''}">${v}</div><div class="s">${s}</div></div>`;
const cl=v=>v>0?'u':v<0?'d':'';
function render(){
 const m0=mref,m1=new Date(m0.getFullYear(),m0.getMonth()+1,1);
 const mt=live().filter(t=>{const d=new Date(t.d);return d>=m0&&d<m1});const S=stats(mt);const open=mt.filter(t=>!closed(t));
 $('mlab').textContent=fM.format(m0).replace(/^./,c=>c.toUpperCase());
 $('net').innerHTML=`<div class="k">Résultat net</div><div class="bigv ${cl(S.net)}">${fR(S.net)}</div><div class="s">${money(S.net*oneR())} · 1 R = ${Math.round(oneR()).toLocaleString('fr-FR')} ${esc(cfg.dev)} (${cfg.risk} % de ${cfg.cap.toLocaleString('fr-FR')} ${esc(cfg.dev)})</div>`;
 $('kpis').innerHTML=tile('Trades clôturés',S.n,`${S.n} résultats connus${open.length?' · '+open.length+' en cours':''}`,'','Trades du mois avec un résultat (R ou prix de sortie).')
  +tile('Taux de réussite',S.n?(Math.round(1000*S.w/S.n)/10).toLocaleString('fr-FR')+' %':'–',`${S.w} gagnants · ${S.l} perdants`,'','Part des trades gagnants.')
  +tile('Profit factor',S.n?(S.pf===Infinity?'∞':(Math.round(S.pf*100)/100).toLocaleString('fr-FR')):'–','gains bruts / pertes brutes',S.pf>=1?'u':S.n?'d':'','Au-dessus de 1 : la stratégie gagne plus qu\'elle ne perd.')
  +tile('Moyenne par trade',S.n?fR(S.avg):'–','zéros inclus',cl(S.avg),'Espérance : ce que rapporte un trade en moyenne.')
  +tile('Meilleur / pire',S.n?`${fR(S.best)} / ${fR(S.worst)}`:'–','résultats individuels','')
  +tile('Drawdown maximal',S.n?(S.dd?'-'+fR(S.dd,false):'0 R'):'–',`recul du sommet au creux · ${money(-S.dd*oneR())}`,S.dd?'d':'','Plus forte baisse du cumul depuis un sommet.');
 $('curve').innerHTML=S.n?lineChart(S):'<p class="empty">Aucun trade clôturé ce mois-ci.</p>';
 $('bars').innerHTML=S.n?barChart(S):'<p class="empty">Aucun trade clôturé ce mois-ci.</p>';
 $('rep').innerHTML=`<div class="rw"><span>Gain moyen</span><b class="u">${S.w?fR(S.avgW):'–'}</b></div><div class="rw"><span>Perte moyenne</span><b class="d">${S.l?fR(S.avgL):'–'}</b></div><div class="rw"><span>Gain / perte moyens</span><b>${S.w&&S.l?(Math.round(S.avgW/-S.avgL*100)/100).toLocaleString('fr-FR')+'×':'–'}</b></div><div class="rw"><span>Résultats à zéro</span><b>${S.z}</b></div>
  <div class="dns">${S.n?`<div>${donut(S.w,S.l,'réussite')}<small>Taux de réussite<br><i class="lg g"></i>${S.w} gagnants · <i class="lg r"></i>${S.l} perdants</small></div><div>${donut(S.G,S.L,'des montants')}<small>Gains / pertes<br><i class="lg g"></i>${fR(S.G,false)} · <i class="lg r"></i>${fR(S.L,false)}</small></div>`:''}</div>`;
 $('mini').innerHTML=`<div><span>Jours avec résultats</span><b>${S.days}</b></div><div><span>Plus faible journée</span><b class="${cl(S.worstDay)}">${S.days?fR(S.worstDay):'–'}</b></div><div><span>Respect du plan</span><b>${S.plan==null?'–':Math.round(S.plan*1000)/10+' %'}</b><small>${S.planN} évalué${S.planN>1?'s':''}</small></div>`;
 // calendrier
 const st=new Date(m0);st.setDate(1-((m0.getDay()+6)%7));let c=`<div class="cmh"><button type="button" class="cmv" data-mv="-1" aria-label="Mois précédent">‹</button><b>${fM.format(m0).replace(/^./,x=>x.toUpperCase())}</b><button type="button" class="cmv" data-mv="1" aria-label="Mois suivant">›</button></div>`+'<div class="cg">'+['L','M','M','J','V','S','D'].map(x=>`<div class="ch2">${x}</div>`).join('');let pos=0,neg=0;
 for(let d=new Date(st);d<m1||((d.getDay()+6)%7)!==0;d.setDate(d.getDate()+1)){const k=ymd(d),inm=d.getMonth()===m0.getMonth(),v=S.byDay[k];if(inm&&v>0)pos++;if(inm&&v<0)neg++;
  const nt=mt.filter(t=>ymd(t.d)===k).length;
  c+=`<button type="button" class="cd${inm?'':' out'}${v>0?' p':v<0?' n':''}${selDay===k?' on':''}" data-k="${k}" ${inm?'':'disabled'}><b>${d.getDate()}</b><small>${v!=null?fR(v):nt?nt+' en cours':'·'}</small></button>`}
 $('cal').innerHTML=c+`</div><p class="s"><span class="u">${pos} jour${pos>1?'s':''} positif${pos>1?'s':''}</span> · <span class="d">${neg} négatif${neg>1?'s':''}</span> · clique sur un jour pour revoir ses trades.</p>`;
 // liste
 const lst=mt.filter(t=>!selDay||ymd(t.d)===selDay).sort((a,b)=>new Date(b.d)-new Date(a.d));
 $('lhd').innerHTML=selDay?`Trades du ${new Date(selDay+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})} <button type="button" class="lnk" id="alld">voir tout le mois</button>`:'Trades du mois';
 $('list').innerHTML=lst.length?lst.map(t=>{const r=resR(t);return `<button type="button" class="tr${r>0?' w':r<0?' l':''}${t.ex?' ex':''}" data-id="${t.id}"><span class="td">${fDT.format(new Date(t.d))}</span><span class="tp">${t.ex?'<span class="etag">E</span> ':''}${esc(t.pair||'—')} <em class="${t.side>0?'u':'d'}">${t.side>0?'Achat':'Vente'}</em></span><span class="ts">${esc(t.setup||'')}</span><span class="tpl">${t.plan==='oui'?'plan ✓':t.plan==='non'?'hors plan':''}${rmx(t)!==1?`${t.plan?' · ':''}${String(rmx(t)).replace('.',',')} R max`:''}</span><span class="tim">${(t.imgs||[]).length?'📷 '+t.imgs.length:''}</span><span class="tr2 ${cl(r)}">${r==null?'en cours':fR(r)}<small>${r==null?'':money(r*oneR())}</small></span></button>`}).join(''):'<p class="empty">Aucun trade'+(selDay?' ce jour-là':' ce mois-ci')+'. Clique sur « + Nouveau trade ».</p>';
}
// ---------- formulaire ----------
let edit=null,pend=[];
const F=id=>$('f-'+id);
function toLocal(d){const x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,16)}
function openForm(t){edit=t||null;pend=[];const n=t||{d:new Date().toISOString(),side:1,plan:''};
 $('ftitle').textContent=t?'Modifier le trade':'Nouveau trade';
 F('d').value=toLocal(n.d);F('x').value=n.x?toLocal(n.x):'';F('pair').value=n.pair||'';F('side').value=String(n.side||1);
 for(const k of ['e','sl','tp','o','r','setup','tf','why','lesson','emo'])F(k).value=n[k]??'';F('plan').value=n.plan||'';F('rm').value=String(rmx(n));F('ex').checked=!!n.ex;
 $('fimgs').innerHTML='';(n.imgs||[]).forEach(im=>addThumb(im,true));$('fdel').hidden=!t;calc();$('dlg').showModal()}
function calc(){const e=+F('e').value,sl=+F('sl').value,o=+F('o').value,tp=+F('tp').value,s=+F('side').value,rm=+F('rm').value||1;let h=`Perte max : <b>${fR(-rm)}</b> (${money(-rm*oneR())}) · `;
 if(e&&sl){const risk=Math.abs(e-sl);if(tp)h+=`Objectif = ${(Math.round(Math.abs(tp-e)/risk*rm*100)/100).toLocaleString('fr-FR')} R · `;if(o&&!F('r').value)h+=`Résultat calculé : <b>${fR((o-e)*s/risk*rm)}</b> · `}
 const rv=F('r').value!==''?+F('r').value:(e&&sl&&o?(o-e)*s/Math.abs(e-sl)*rm:null);if(rv!=null)h+=`soit ${money(rv*oneR())}`;
 $('fcalc').innerHTML=h||'Indique le résultat en R, ou les prix d\'entrée, de stop et de sortie pour le calculer.'}
async function shrink(file){const bmp=await createImageBitmap(file);const k=Math.min(1,1800/Math.max(bmp.width,bmp.height));const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return new Promise(ok=>c.toBlob(ok,'image/jpeg',.85))}
async function addFiles(files){for(const f of files){if(!/^image\//.test(f.type))continue;const b=await shrink(f);const im={id:uid(),cap:''};await putImg(im.id,b);pend.push(im);addThumb(im,false)}}
async function addThumb(im,old){const u=await imgURL(im);const d=document.createElement('div');d.className='th';d.dataset.id=im.id;d.innerHTML=`${u?`<img src="${u}" alt="">`:'<span>capture</span>'}<input placeholder="légende (facultatif)" value="${esc(im.cap||'')}"><button type="button" title="Retirer">✕</button>`;$('fimgs').appendChild(d)}
async function saveForm(){const g=k=>F(k).value.trim(),num=k=>g(k)===''?'':+g(k).replace(',','.');
 const imgs=[...$('fimgs').querySelectorAll('.th')].map(d=>{const id=d.dataset.id,old=[...(edit?.imgs||[]),...pend].find(x=>x.id===id)||{id};return {...old,cap:d.querySelector('input').value.trim()}});
 const t={...(edit||{id:uid()}),d:new Date(F('d').value||Date.now()).toISOString(),x:g('x')?new Date(g('x')).toISOString():'',pair:g('pair').toUpperCase().replace(/[^A-Z0-9]/g,''),side:+g('side'),
  e:num('e'),sl:num('sl'),tp:num('tp'),o:num('o'),r:num('r'),rm:+F('rm').value||1,ex:F('ex').checked,setup:g('setup'),tf:g('tf'),plan:g('plan'),why:F('why').value,lesson:F('lesson').value,emo:g('emo'),imgs,u:Date.now()};
 if(t.r===''&&resR(t)!=null)t.r=resR(t);
 await putTrade(t);const i=T.findIndex(x=>x.id===t.id);if(i>=0)T[i]=t;else T.push(t);
 const d=new Date(t.d);mref=new Date(d.getFullYear(),d.getMonth(),1);$('dlg').close();render();sync()}
// ---------- fiche ----------
async function show(t){const r=resR(t);$('vbody').innerHTML=`<h3>${t.ex?'<span class="etag">E</span> ':''}${esc(t.pair||'—')} · <span class="${t.side>0?'u':'d'}">${t.side>0?'Achat':'Vente'}</span> · <span class="${cl(r)}">${r==null?'en cours':fR(r)+' ('+money(r*oneR())+')'}</span></h3>
 <div class="vg"><div><span>Entrée</span><b>${fDT.format(new Date(t.d))}</b></div>${t.x?`<div><span>Sortie</span><b>${fDT.format(new Date(t.x))}</b></div>`:''}${t.e!==''?`<div><span>Prix d'entrée</span><b>${t.e}</b></div>`:''}${t.sl!==''?`<div><span>Stop</span><b>${t.sl}</b></div>`:''}${t.tp!==''?`<div><span>Objectif</span><b>${t.tp}</b></div>`:''}${t.o!==''?`<div><span>Prix de sortie</span><b>${t.o}</b></div>`:''}${t.tf?`<div><span>Unité de temps</span><b>${esc(t.tf)}</b></div>`:''}${t.setup?`<div><span>Setup</span><b>${esc(t.setup)}</b></div>`:''}<div><span>Plan</span><b>${t.plan==='oui'?'respecté':t.plan==='non'?'non respecté':'–'}</b></div><div><span>Rmax</span><b>${String(rmx(t)).replace('.',',')} R (${money(rmx(t)*oneR()).replace('+','')})</b></div>${t.emo?`<div><span>État d'esprit</span><b>${esc(t.emo)}</b></div>`:''}</div>
 ${t.why?`<h4>Pourquoi ce trade</h4><p class="nt">${esc(t.why)}</p>`:''}${t.lesson?`<h4>Ce que j'en retiens</h4><p class="nt">${esc(t.lesson)}</p>`:''}${t.pair?`<p><a href="https://www.tradingview.com/chart/?symbol=${encodeURIComponent(t.pair)}" target="_blank" rel="noopener">Graphique ${esc(t.pair)} sur TradingView ↗</a></p>`:''}
 <div class="vimgs" id="vimgs">${(t.imgs||[]).map(im=>`<figure data-id="${im.id}"><div class="ph">chargement…</div>${im.cap?`<figcaption>${esc(im.cap)}</figcaption>`:''}</figure>`).join('')}</div>`;
 $('vedit').onclick=()=>{$('view').close();openForm(t)};$('view').showModal();
 for(const im of t.imgs||[]){const u=await imgURL(im);const f=$('vimgs').querySelector(`[data-id="${im.id}"] .ph`);if(f)f.outerHTML=u?`<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="${esc(im.cap||'capture')}"></a>`:'<div class="ph">capture indisponible sur cet appareil</div>'}}
// ---------- événements ----------
$('prev').onclick=()=>{mref=new Date(mref.getFullYear(),mref.getMonth()-1,1);selDay=null;render()};
$('next').onclick=()=>{mref=new Date(mref.getFullYear(),mref.getMonth()+1,1);selDay=null;render()};
$('add').onclick=()=>openForm();
$('cal').addEventListener('click',e=>{const mv=e.target.closest('.cmv');if(mv){mref=new Date(mref.getFullYear(),mref.getMonth()+(+mv.dataset.mv),1);selDay=null;render();return}const b=e.target.closest('.cd');if(!b||b.disabled)return;selDay=selDay===b.dataset.k?null:b.dataset.k;render();$('lhd').scrollIntoView({behavior:'smooth',block:'start'})});
$('lhd').addEventListener('click',e=>{if(e.target.id==='alld'){selDay=null;render()}});
$('list').addEventListener('click',e=>{const b=e.target.closest('.tr');if(b)show(T.find(t=>t.id===b.dataset.id))});
$('bars').addEventListener('click',e=>{const g=e.target.closest('.bar');if(!g)return;const m0=mref,m1=new Date(m0.getFullYear(),m0.getMonth()+1,1);const S=stats(live().filter(t=>{const d=new Date(t.d);return d>=m0&&d<m1}));show(S.c[+g.dataset.i])});
$('form').addEventListener('input',calc);$('form').addEventListener('submit',e=>{e.preventDefault();saveForm()});
$('fcancel').onclick=()=>$('dlg').close();$('vclose').onclick=()=>$('view').close();
$('fdel').onclick=async()=>{if(!edit)return;if(!confirmDel){confirmDel=1;$('fdel').textContent='Confirmer la suppression';setTimeout(()=>{confirmDel=0;$('fdel').textContent='Supprimer'},3000);return}
 const t={...edit,del:1,u:Date.now()};await putTrade(t);T[T.findIndex(x=>x.id===t.id)]=t;$('dlg').close();render();sync()};let confirmDel=0;
$('ffile').addEventListener('change',e=>{addFiles([...e.target.files]);e.target.value=''});
$('fimgs').addEventListener('click',e=>{const b=e.target.closest('.th button');if(b)b.parentElement.remove()});
const dz=$('drop');['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('ov')}));['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,()=>dz.classList.remove('ov')));
dz.addEventListener('drop',e=>{e.preventDefault();addFiles([...e.dataTransfer.files])});
document.addEventListener('paste',e=>{if(!$('dlg').open)return;const f=[...(e.clipboardData?.files||[])];if(f.length){e.preventDefault();addFiles(f)}});
// réglages
$('cap').value=cfg.cap;$('risk').value=cfg.risk;$('dev').value=cfg.dev;
['cap','risk','dev'].forEach(k=>$(k).addEventListener('change',()=>{localStorage.setItem('fx-jr-'+k,$(k).value);render()}));
// export / import
$('exp').onclick=async()=>{const imgs={};for(const t of live())for(const im of t.imgs||[]){const b=await getImg(im.id);if(b)imgs[im.id]=await blob64(b)}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({v:1,trades:T,imgs})],{type:'application/json'}));a.download='journal-flying-'+ymd(Date.now())+'.json';a.click()};
$('imp').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const j=JSON.parse(await f.text());for(const [k,v] of Object.entries(j.imgs||{})){const bin=atob(v),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);await putImg(k,new Blob([u8],{type:'image/jpeg'}))}
 const m=new Map(T.map(t=>[t.id,t]));for(const t of j.trades||[]){const l=m.get(t.id);if(!l||(t.u||0)>(l.u||0)){m.set(t.id,t);await putTrade(t)}}T=[...m.values()];render();sync()}catch(x){sstat('Fichier d\'import illisible.',1)}e.target.value=''});
// paires proposées
$('pairs').innerHTML=[...PAIRS,...OTHER].map(p=>`<option value="${p}">`).join('');
(async()=>{T=await allTrades();render();sync();setInterval(()=>{if(!document.hidden&&!$('dlg').open)sync()},120000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})})();
window.JR={sync,cfg};
// ---------- Force des actifs : jauges −5 … +5 (pas de 0,25) ----------
const GZD=['EUR','USD','GBP','CAD','CHF','NZD','AUD','IA','BTC','Or','Pétrole'];
// ajoutés le 16 déc. (demande d'Alex) : actions et matières premières
const GZ2=[['S&P 500','stk'],['Nasdaq 100','stk'],['Dow Jones','stk'],['Russell 2000','stk'],['CAC 40','stk'],['DAX','stk'],['Nikkei 225','stk'],['Tech','stk'],['Semi-conducteurs','stk'],['Banques','stk'],['Énergie','stk'],['Défense','stk'],['Luxe','stk'],['Argent','com'],['Cuivre','com'],['Gaz naturel','com'],['Platine','com'],['Blé','com']];
const GZC={fx:'Forex',stk:'Actions',cry:'Crypto',com:'Matières premières',oth:'Autres'};
const gzGuess=n=>{const t=String(n).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 if(/^(eur|usd|gbp|chf|jpy|aud|cad|nzd|cny|sek|nok|mxn|dxy)$|\/|dollar|euro|yen|livre|franc/.test(t))return 'fx';
 if(/btc|bitcoin|eth|ether|crypto|sol|xrp|altcoin|total3/.test(t))return 'cry';
 if(/^or$|gold|argent|silver|petrole|oil|brent|wti|gaz|cuivre|copper|ble|mais|platine|uranium|commod|matiere/.test(t))return 'com';
 return 'stk'};
const gzGet=()=>{try{const o=JSON.parse(localStorage.getItem('fx-gauge'));if(o&&Array.isArray(o.it)){o.it.forEach(x=>{if(!x.c)x.c=gzGuess(x.n)});if(!o.m2){const have=new Set(o.it.map(x=>x.n.toLowerCase()));for(const [n,c] of GZ2)if(!have.has(n.toLowerCase()))o.it.push({id:uid(),n,v:0,c});o.m2=1;o.u=Date.now();try{localStorage.setItem('fx-gauge',JSON.stringify(o))}catch(e){}}return o}}catch(e){}const d={it:[...GZD.map(n=>({id:uid(),n,v:0,c:gzGuess(n)})),...GZ2.map(([n,c])=>({id:uid(),n,v:0,c}))],u:0,m2:1};try{localStorage.setItem('fx-gauge',JSON.stringify(d))}catch(e){}return d};
const gzSet=o=>{try{localStorage.setItem('fx-gauge',JSON.stringify(o))}catch(e){}};
let gzT=null;const gzSave=o=>{o.u=Date.now();gzSet(o);clearTimeout(gzT);gzT=setTimeout(gzSync,2500);gzStamp()};
const gzF=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
const gzPct=v=>(5-v)/10*100; // position verticale en % depuis le haut
function gzStamp(){const o=gzGet(),e=$('gzst');if(e)e.textContent=o.u?'Mis à jour le '+new Date(o.u).toLocaleString('fr-FR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''}
let gzFl=localStorage.getItem('fx-gzf')||'all';
function gzRender(){const box=$('gz');if(!box)return;const o=gzGet();
 const fb=$('gzfl');if(fb){const cnt=c=>o.it.filter(x=>x.c===c).length;fb.innerHTML=[['all','Tout',o.it.length],...Object.entries(GZC).map(([k,l])=>[k,l,cnt(k)])].filter(([k,,n])=>k==='all'||n).map(([k,l,n])=>`<button type="button" class="gzf gzc-${k}${gzFl===k?' on':''}" data-gf="${k}">${l} <small>${n}</small></button>`).join('')}
 const vis=o.it.filter(x=>gzFl==='all'||x.c===gzFl);
 let ax='';for(let i=5;i>=-5;i--)ax+=`<span style="top:${gzPct(i)}%">${i>0?'+'+i:i<0?'−'+(-i):'0'}</span>`;
 const cols=vis.map(x=>{const v=x.v||0,t=Math.min(gzPct(v),50),h=Math.abs(gzPct(v)-50);
  return `<div class="gzc" data-id="${x.id}"><div class="gzt" tabindex="0" role="slider" aria-label="${esc(x.n)}" aria-valuemin="-5" aria-valuemax="5" aria-valuenow="${v}"><i class="gzb ${v>0?'gzu':v<0?'gzd':''}" style="top:${t}%;height:${h}%"></i><b class="gzk" style="top:${gzPct(v)}%"></b></div><span class="gzv ${v>0?'gzu':v<0?'gzd':''}">${gzF(v)}</span><span class="gzn" title="${esc(x.n)} · ${GZC[x.c]||''}"><i class="gzdot gzc-${x.c}"></i>${esc(x.n)}</span></div>`}).join('');
 box.innerHTML=`<div class="gzg"><div class="gzax">${ax}</div><div class="gzp"><div class="gzin"><div class="gzgrid"></div>${cols||'<p class="legend" style="padding:20px">Aucun élément dans ce filtre : ajoute-en avec ＋ / −.</p>'}</div></div></div>`;gzStamp()}
function gzSetV(id,v,save){v=Math.max(-5,Math.min(5,Math.round(v*4)/4));const o=gzGet(),x=o.it.find(x=>x.id===id);if(!x)return;if(x.v===v&&!save)return;x.v=v;
 const c=document.querySelector(`.gzc[data-id="${id}"]`);if(c){const b=c.querySelector('.gzb'),k=c.querySelector('.gzk'),t=c.querySelector('.gzv');
  b.style.top=Math.min(gzPct(v),50)+'%';b.style.height=Math.abs(gzPct(v)-50)+'%';b.className='gzb '+(v>0?'gzu':v<0?'gzd':'');k.style.top=gzPct(v)+'%';t.textContent=gzF(v);t.className='gzv '+(v>0?'gzu':v<0?'gzd':'');c.querySelector('.gzt').setAttribute('aria-valuenow',v)}
 if(save)gzSave(o);else gzSet(o)}
(()=>{const box=$('gz');if(!box)return;let drag=null;
 const val=(tr,y)=>{const r=tr.getBoundingClientRect();return 5-((y-r.top)/r.height)*10};
 box.addEventListener('pointerdown',e=>{const tr=e.target.closest('.gzt');if(!tr)return;e.preventDefault();drag={tr,id:tr.closest('.gzc').dataset.id};tr.setPointerCapture(e.pointerId);tr.classList.add('on');gzSetV(drag.id,val(tr,e.clientY))});
 box.addEventListener('pointermove',e=>{if(drag)gzSetV(drag.id,val(drag.tr,e.clientY))});
 const end=()=>{if(!drag)return;drag.tr.classList.remove('on');const o=gzGet();gzSave(o);drag=null};
 box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);
 box.addEventListener('dblclick',e=>{const tr=e.target.closest('.gzt');if(tr)gzSetV(tr.closest('.gzc').dataset.id,0,1)});
 box.addEventListener('keydown',e=>{const tr=e.target.closest('.gzt');if(!tr)return;const d={ArrowUp:.25,ArrowRight:.25,ArrowDown:-.25,ArrowLeft:-.25,PageUp:1,PageDown:-1}[e.key];if(d==null&&e.key!=='0')return;e.preventDefault();
  const id=tr.closest('.gzc').dataset.id,x=gzGet().it.find(x=>x.id===id);gzSetV(id,e.key==='0'?0:(x.v||0)+d,1)});
 const fl=$('gzfl');fl&&fl.addEventListener('click',e=>{const b=e.target.closest('[data-gf]');if(!b)return;gzFl=b.dataset.gf;try{localStorage.setItem('fx-gzf',gzFl)}catch(e){}gzRender();if(!$('gzedp').hidden)edR()});
 // éditeur ＋ / −
 const ed=$('gzedp'),bt=$('gzed');
 const edR=()=>{const o=gzGet();ed.innerHTML=`<div class="gze">${o.it.map((x,i)=>`<div class="gzr" data-id="${x.id}"><input value="${esc(x.n)}" data-gn maxlength="18"><select data-gc title="Catégorie">${Object.entries(GZC).map(([k,l])=>`<option value="${k}"${x.c===k?' selected':''}>${l}</option>`).join('')}</select><button type="button" data-gm="-1" title="Vers la gauche"${i?'':' disabled'}>←</button><button type="button" data-gm="1" title="Vers la droite"${i<o.it.length-1?'':' disabled'}>→</button><button type="button" data-gd title="Enlever">✕</button></div>`).join('')}</div>
  <form class="gza" id="gzaf"><input id="gzan" placeholder="Nouvel élément (ex. Nasdaq, Argent, Tech…)" maxlength="18"><select id="gzac" title="Catégorie"><option value="">Catégorie auto</option>${Object.entries(GZC).map(([k,l])=>`<option value="${k}"${gzFl===k?' selected':''}>${l}</option>`).join('')}</select><button type="submit" class="jb">+ Ajouter</button><button type="button" class="jb" data-gz0>Tout remettre à 0</button></form>`};
 bt.onclick=()=>{const op=ed.hidden;ed.hidden=!op;bt.setAttribute('aria-expanded',op);bt.textContent=op?'✓ Terminé':'＋ / −';if(op)edR()};
 ed.addEventListener('change',e=>{const sl=e.target.closest('[data-gc]');if(!sl)return;const o=gzGet(),x=o.it.find(x=>x.id===sl.closest('.gzr').dataset.id);if(x){x.c=sl.value;gzSave(o);gzRender()}});
 ed.addEventListener('input',e=>{const i=e.target.closest('[data-gn]');if(!i)return;const o=gzGet(),x=o.it.find(x=>x.id===i.closest('.gzr').dataset.id);if(x){x.n=i.value.trim()||'?';gzSave(o);gzRender()}});
 ed.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const o=gzGet();
  if(b.hasAttribute('data-gz0')){if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Confirmer : tout à 0';return}o.it.forEach(x=>x.v=0);gzSave(o);gzRender();edR();return}
  const r=b.closest('.gzr');if(!r)return;const i=o.it.findIndex(x=>x.id===r.dataset.id);if(i<0)return;
  if(b.hasAttribute('data-gd'))o.it.splice(i,1);
  if(b.dataset.gm){const j=i+ +b.dataset.gm;if(j<0||j>=o.it.length)return;[o.it[i],o.it[j]]=[o.it[j],o.it[i]]}
  gzSave(o);gzRender();edR()});
 ed.addEventListener('submit',e=>{e.preventDefault();const n=$('gzan').value.trim();if(!n)return;const o=gzGet();o.it.push({id:uid(),n,v:0,c:$('gzac').value||gzGuess(n)});gzSave(o);gzRender();edR();$('gzan').focus()});
 gzRender();setTimeout(gzSync,0)})();
async function gzSync(){if(typeof syncOn!=='function'||!syncOn())return;try{for(let k=0;k<3;k++){const r=await gh('journal/gauges.json');let sha=null,rem=null;
  if(r.status===200){const j=await r.json();sha=j.sha;rem=JSON.parse(ub64(j.content||'')||'null')}else if(r.status!==404)return;
  let o=gzGet();if(rem&&Array.isArray(rem.it)&&(rem.u||0)>(o.u||0)){o=rem;gzSet(o);if(!document.querySelector('.gzt.on')&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#gzedp')))gzRender()}
  if(!o.u||(rem&&JSON.stringify(rem)===JSON.stringify(o)))return;
  const p=await gh('journal/gauges.json',{method:'PUT',body:JSON.stringify({message:'jauges '+new Date().toISOString().slice(0,16),content:b64(JSON.stringify(o)),...(sha?{sha}:{})})});if(p.ok)return}}catch(e){}}
}
