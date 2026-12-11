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
const fr=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function btn(e,now){const d=new Date(e.d);if(d<=(now||new Date()))return '';const k=key(e);EV[k]=e;const on=!!A[k];
 return `<button type="button" class="alm${on?' on':''}" data-alm="${k.replace(/"/g,'&quot;')}" title="${on?'Alerte active : clique pour l\'enlever':'Me prévenir '+mins()+' min avant'}" aria-label="Alerte">⏰</button>`}
async function send(a){const t=topic();if(!t)return false;const at=Math.round((a.d-a.m*60e3)/1000);
 const q=new URLSearchParams({title:`${a.c} dans ${a.m} min : ${a.n||a.t}`,tags:'alarm_clock',priority:a.i==='High'?'5':'4',click:a.u||'https://mullls.github.io/Flying/forex.html',at:String(at)});
 try{const r=await fetch(NTFY+encodeURIComponent(t)+'/'+a.sid+'?'+q,{method:'POST',body:`${fr.format(new Date(a.d))} (heure de Paris) · importance ${a.i==='High'?'forte':a.i==='Medium'?'moyenne':'faible'}${a.p?' · précédent '+a.p:''}${a.f?' · prévision '+a.f:''}`});return r.ok}catch(x){return false}}
function cancel(a){const t=topic();if(t&&a.st==='sched')fetch(NTFY+encodeURIComponent(t)+'/'+a.sid+'/delete').catch(()=>{})}
let busy=false;
async function sync(){if(busy)return;busy=true;A=ld();const now=Date.now();let ch=false;
 for(const [k,a] of Object.entries(A)){const fire=a.d-a.m*60e3;
  if(a.d<now-864e5){delete A[k];ch=true;continue}
  if(fire<=now+15e3){if(a.st!=='sched'&&a.st!=='late'){a.st='late';ch=true}continue}
  if(a.st!=='sched'&&fire-now<71*36e5&&topic()){if(await send(a)){a.st='sched';a.sat=now;ch=true}else if(a.st!=='err'){a.st='err';ch=true}}}
 if(ch)sv();busy=false;document.dispatchEvent(new Event('fla'))}
function toggle(k,e){A=ld();if(A[k]){cancel(A[k]);delete A[k];sv();document.dispatchEvent(new Event('fla'));return false}
 const d=new Date(e.d).getTime();A[k]={k,sid:sid(k),c:e.c,t:e.t,n:e.n||(typeof FR==='function'?FR(e.t):e.t),i:e.i,d,u:e.u||'',p:e.p||'',f:e.f||'',m:mins(),st:'wait',add:Date.now()};sv();sync();return true}
document.addEventListener('click',ev=>{const b=ev.target.closest('button.alm');if(!b)return;ev.preventDefault();ev.stopPropagation();const k=b.dataset.alm,e=EV[k];if(!e&&!A[k])return;
 const on=toggle(k,e||A[k]);b.classList.toggle('on',on);b.title=on?'Alerte active : clique pour l\'enlever':'Me prévenir '+mins()+' min avant';
 toast(on?(topic()?`Alerte ajoutée : notification ${mins()} min avant.`:'Alerte ajoutée. Pour recevoir la notification, indique ton sujet ntfy dans <a href="parametres.html#alertes">Paramètres › Alertes</a>.'):'Alerte enlevée.')},true);
function toast(h){let t=document.getElementById('almtoast');if(!t){t=document.createElement('div');t.id='almtoast';document.body.appendChild(t)}t.innerHTML=h;t.className='show';clearTimeout(t._t);t._t=setTimeout(()=>t.className='',4000)}
window.FLA={btn,sync,toggle,list:()=>(A=ld(),A),save:x=>{A=x;sv()},topic,mins,send,cancel,sid,fr};
sync();setInterval(sync,10*60e3);
})();
