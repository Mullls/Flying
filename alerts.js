// Alertes calendrier : réveil à côté de chaque événement à venir, notification ntfy programmée N min avant.
// La liste et le sujet ntfy sont gardés dans ce navigateur (localStorage). ntfy accepte une programmation jusqu'à 3 jours :
// au-delà, l'alerte attend et part dès qu'une page de Flying est ouverte dans les 3 jours qui précèdent.
(function(){
const LK='fx-alm',TK='fx-ntfy',MK='fx-alm-min',NTFY='https://ntfy.sh/';
const ld=()=>{try{return JSON.parse(localStorage.getItem(LK)||'{}')}catch(e){return {}}};
let A=ld();const EV={};
const sv=()=>localStorage.setItem(LK,JSON.stringify(A));
const topic=()=>(localStorage.getItem(TK)||'').trim();
const mins=()=>+(localStorage.getItem(MK)||15);
const key=e=>e.c+'|'+e.t+'|'+new Date(e.d).toISOString();
const sid=k=>{let h=5381;for(const ch of k)h=((h<<5)+h+ch.charCodeAt(0))>>>0;return 'fly'+h.toString(36)+k.length};
const WK='fx-alm-all';const wdef=()=>localStorage.getItem(WK)||'jour';
const parisTs=(day,h)=>{const [y,m,d]=day.split('-').map(Number);let t=Date.UTC(y,m-1,d,h);for(let k=0;k<2;k++){const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',hour:'2-digit',hourCycle:'h23',day:'2-digit'}).formatToParts(new Date(t));const ph=+p.find(x=>x.type==='hour').value,pd=+p.find(x=>x.type==='day').value;t-=((pd-d)*24+(ph-h))*36e5}return t};
const addDay=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
const fireAt=a=>a.all?(a.w==='veille'?parisTs(addDay(a.day,-1),18):parisTs(a.day,8)):a.d-a.m*60e3;
const todayP=()=>new Intl.DateTimeFormat('fr-CA',{timeZone:'Europe/Paris'}).format(new Date());
const fr=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function btn(e,now){const d=new Date(e.d);if(e.all){if(!e.day||e.day<=todayP())return ''}else if(d<=(now||new Date()))return '';const k=key(e);EV[k]=e;const on=!!A[k];
 return `<button type="button" class="alm${on?' on':''}" data-alm="${k.replace(/"/g,'&quot;')}" title="${on?'Alerte active : clique pour l\'enlever':'Choisir quand être prévenu'}" aria-label="Alerte">⏰</button>`}
async function send(a){const t=topic();if(!t)return false;const at=Math.round(fireAt(a)/1000);
 const q=new URLSearchParams({title:a.all?`${a.c==='ALL'?'Toutes devises':a.c} ${a.w==='veille'?'demain':'aujourd\'hui'} : ${a.n||a.t}`:`${a.c} dans ${a.m} min : ${a.n||a.t}`,tags:'alarm_clock',priority:a.i==='High'?'5':'4',click:a.u||'https://mullls.github.io/Flying/forex.html',at:String(at)});
 try{const r=await fetch(NTFY+encodeURIComponent(t)+'/'+a.sid+'?'+q,{method:'POST',body:`${a.all?new Date(a.day+'T12:00:00Z').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})+' (sans heure précise)':fr.format(new Date(a.d))+' (heure de Paris)'} · importance ${a.i==='High'?'forte':a.i==='Medium'?'moyenne':'faible'}${a.p?' · précédent '+a.p:''}${a.f?' · prévision '+a.f:''}`});return r.ok}catch(x){return false}}
function cancel(a){const t=topic();if(t&&a.st==='sched')fetch(NTFY+encodeURIComponent(t)+'/'+a.sid+'/delete').catch(()=>{})}
let busy=false;
async function sync(){if(busy)return;busy=true;A=ld();const now=Date.now();let ch=false;
 for(const [k,a] of Object.entries(A)){const fire=fireAt(a);
  if((a.all?Date.parse(a.day+'T23:59:00Z'):a.d)<now-864e5){delete A[k];ch=true;continue}
  if(fire<=now){if(a.st==='sched'||(a.all?Date.parse(a.day+'T23:59:00Z'):a.d)<now){delete A[k];ch=true}else if(a.st!=='late'){a.st='late';ch=true}continue}
  if(fire<=now+15e3)continue;
  if(a.st!=='sched'&&fire-now<71*36e5&&topic()){if(await send(a)){a.st='sched';a.sat=now;ch=true}else if(a.st!=='err'){a.st='err';ch=true}}}
 if(ch)sv();busy=false;document.dispatchEvent(new Event('fla'))}
function toggle(k,e,opt){A=ld();if(A[k]){cancel(A[k]);delete A[k];sv();document.dispatchEvent(new Event('fla'));return false}
 const d=new Date(e.d).getTime();A[k]={k,sid:sid(k),c:e.c,t:e.t,n:e.n||(typeof FR==='function'?FR(e.t):e.t),i:e.i,d,u:e.u||'',p:e.p||'',f:e.f||'',m:(opt&&opt.m)||mins(),st:'wait',add:Date.now(),...(e.all?{all:1,day:e.day,w:(opt&&opt.w)||wdef()}:{})};sv();sync();return true}
let pop=null;const closePop=()=>{if(pop){pop.remove();pop=null}};
function done(b,k,on){b.classList.toggle('on',on);b.title=on?'Alerte active : clique pour l\'enlever':'Choisir quand être prévenu';const a=A[k];
 const ww=a?(a.all?(a.w==='veille'?'la veille à 18h':'le jour même à 8h'):a.m+' min avant'):'';
 toast(on?(topic()?`Alerte activée : notification ${ww}.`:`Alerte activée (${ww}). Pour la recevoir, indique ton sujet ntfy dans <a href="parametres.html#alertes">Paramètres › Alertes</a>.`):'Alerte enlevée.')}
document.addEventListener('click',ev=>{
 const o=ev.target.closest('#almpop button');if(o){ev.preventDefault();ev.stopPropagation();const {k,b}=pop._ctx;const e=EV[k];closePop();A=ld();
  const opt=o.dataset.m?{m:+o.dataset.m}:{w:o.dataset.w};done(b,k,toggle(k,e,opt));return}
 if(pop&&!ev.target.closest('#almpop'))closePop();
 const b=ev.target.closest('button.alm');if(!b)return;ev.preventDefault();ev.stopPropagation();const k=b.dataset.alm,e=EV[k];A=ld();
 if(A[k]){done(b,k,toggle(k,A[k]));return}if(!e)return;
 pop=document.createElement('div');pop.id='almpop';pop._ctx={k,b};pop._y=scrollY;
 pop.innerHTML='<div class="ph">Me prévenir…</div>'+(e.all?`<button data-w="jour">le jour même à 8h</button><button data-w="veille">la veille à 18h</button>`:[5,10,15,30,60].map(m=>`<button data-m="${m}">${m} min avant</button>`).join(''));
 document.body.appendChild(pop);const r=b.getBoundingClientRect(),pw=pop.offsetWidth,ph=pop.offsetHeight;
 pop.style.left=Math.max(8,Math.min(innerWidth-pw-8,r.left+r.width/2-pw/2))+'px';pop.style.top=(r.bottom+ph+8>innerHeight?r.top-ph-6:r.bottom+6)+'px'},true);
addEventListener('scroll',()=>{if(pop&&Math.abs(scrollY-pop._y)>80)closePop()},{passive:true});addEventListener('keydown',e=>{if(e.key==='Escape')closePop()});
function toast(h){let t=document.getElementById('almtoast');if(!t){t=document.createElement('div');t.id='almtoast';document.body.appendChild(t)}t.innerHTML=h;t.className='show';clearTimeout(t._t);t._t=setTimeout(()=>t.className='',4000)}
window.FLA={fireAt,wdef,btn,sync,toggle,list:()=>(A=ld(),A),save:x=>{A=x;sv()},topic,mins,send,cancel,sid,fr};
sync();setInterval(sync,10*60e3);
// Dernière visite (pour le récap « Welcome Back ») : envoyée au plus toutes les 20 minutes, avec le fuseau horaire de l'appareil.
const vu=()=>{if(document.hidden)return;const t=topic();if(!t)return;const now=Date.now(),l=+(localStorage.getItem('fx-vu')||0);if(now-l<20*60e3)return;localStorage.setItem('fx-vu',now);
 fetch('https://ntfy.sh/'+encodeURIComponent(t+'-vu'),{method:'POST',body:JSON.stringify({t:now,tz:Intl.DateTimeFormat().resolvedOptions().timeZone}),keepalive:true}).catch(()=>{})};
vu();setInterval(vu,5*60e3);document.addEventListener('visibilitychange',vu);
})();
