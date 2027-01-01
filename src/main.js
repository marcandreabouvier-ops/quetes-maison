import './style.css';
import { seedQuests } from './seed.js';
import { burst, fireworks, floatText, buzz, banner, setMode } from './fx.js';
import { drawBig } from './bigavatar.js';
import { hasCloud, watchUser, signIn, signOutUser, cloudDb } from './firebase.js';

const $=s=>document.querySelector(s);
const DAY=864e5;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/* ---------- données de jeu ---------- */
const SZ={S:{xp:10,l:'Petite'},M:{xp:25,l:'Moyenne'},L:{xp:50,l:'Grande'},XL:{xp:100,l:'Épique'}};
const TYPES={daily:'Quotidienne',rec:'Récurrente',main:'Principale',side:'Secondaire',timed:'À durée limitée'};
const ZONES={vaisselle:'Cuisine et vaisselle',linge:'Linge (canapé, séchoir)',jouets:'Jouets par terre',sol:'Sol',plantes:'Plante',poubelles:'Poubelles',frigo:'Frigo',courses:'Courses',buffet:'Buffet',creche:'Sacs de crèche (entrée)',sapin:'Sapin',aucune:'Hors de cette pièce'};
const CATS={cuisine:['Cuisine','#ff9f6b'],linge:['Linge','#7fb8ff'],menage:['Ménage','#5fcfa5'],enfants:['Enfants','#ff9fc6'],courses:['Courses et repas','#ffcf4a'],rangement:['Rangement','#b99bff'],autre:['Autre','#bdb5aa']};
const MEMBERS={marc:{name:'Marc',color:'#ff7a59'},guillemette:{name:'Guillemette',color:'#4f8fff'}};
const WD=['L','M','M','J','V','S','D'];
const ITEMS=[
 {id:'h_bonnet',s:'hat',n:'Bonnet douillet',r:0,c:'#e0605a'},
 {id:'h_cap',s:'hat',n:'Casquette',r:0,c:'#4f8fd8'},
 {id:'h_chef',s:'hat',n:'Toque de chef',r:1,c:'#ffffff'},
 {id:'h_flowers',s:'hat',n:'Couronne de fleurs',r:1,c:'#ff9fc4'},
 {id:'h_wizard',s:'hat',n:'Chapeau de magicien',r:2,c:'#6b4fc9'},
 {id:'h_crown',s:'hat',n:'Couronne royale',r:3,c:'#ffc94a'},
 {id:'o_mustard',s:'outfit',n:'Sweat moutarde',r:0,c:'#e8b23c'},
 {id:'o_apron',s:'outfit',n:'Tablier vert',r:0,c:'#5fae7a'},
 {id:'o_marin',s:'outfit',n:'Marinière',r:1,c:'#ffffff',c2:'#2d4f9e'},
 {id:'o_overall',s:'outfit',n:'Salopette',r:1,c:'#4d79c7'},
 {id:'o_cape',s:'outfit',n:'Cape de héros',r:2,c:'#c8413b'},
 {id:'o_gold',s:'outfit',n:'Armure dorée',r:3,c:'#f2c14e'},
 {id:'p_bunny',s:'pet',n:'Lapin',r:0},
 {id:'p_cat',s:'pet',n:'Chat roux',r:1},
 {id:'p_dog',s:'pet',n:'Chiot',r:1},
 {id:'p_fox',s:'pet',n:'Renard',r:2},
 {id:'p_axo',s:'pet',n:'Axolotl',r:2},
 {id:'p_dragon',s:'pet',n:'Petit dragon',r:3},
 {id:'f_wood',s:'frame',n:'Cadre en bois',r:0,c:'#b07a4a'},
 {id:'f_silver',s:'frame',n:'Cadre argent',r:1,c:'#aeb8c6'},
 {id:'f_gold',s:'frame',n:'Cadre doré',r:2,c:'#f2c14e'},
 {id:'f_rainbow',s:'frame',n:'Cadre arc-en-ciel',r:3,c:'#ff6fa8'}
];
const SLOTS={hat:'Chapeaux',outfit:'Tenues',pet:'Compagnons',frame:'Cadres'};
const RAR=[{n:'Commun',c:'#9aa5b1',w:60},{n:'Rare',c:'#4fa3ff',w:28},{n:'Épique',c:'#b26bff',w:10},{n:'Légendaire',c:'#ffb020',w:2}];
const need=l=>50*l*(l-1);
const levelOf=xp=>{let l=1;while(need(l+1)<=xp)l++;return l};
const BADGES=[
 {id:'first',n:'Premier pas',d:'Valider une première quête',k:'b',f:p=>p.stats.n>=1},
 {id:'q25',n:'Habitué du foyer',d:'25 quêtes validées',k:'b',f:p=>p.stats.n>=25},
 {id:'q100',n:'Pilier de la maison',d:'100 quêtes validées',k:'t',f:p=>p.stats.n>=100},
 {id:'linge',n:'As de la lessive',d:'10 quêtes de linge',k:'b',f:p=>(p.stats.z.linge||0)>=10},
 {id:'vaiss',n:'Vaisselle étincelante',d:'20 quêtes de cuisine',k:'b',f:p=>(p.stats.z.vaisselle||0)>=20},
 {id:'sol',n:'Sol miroir',d:'10 quêtes de sol',k:'b',f:p=>(p.stats.z.sol||0)>=10},
 {id:'jouets',n:'Maître des jouets',d:'15 rangements de jouets',k:'b',f:p=>(p.stats.z.jouets||0)>=15},
 {id:'s7',n:'Semaine parfaite',d:'7 jours de suite',k:'b',f:p=>(p.streak.best||0)>=7},
 {id:'s30',n:'Mois sans faille',d:'30 jours de suite',k:'t',f:p=>(p.streak.best||0)>=30},
 {id:'l5',n:'Niveau 5',d:'Atteindre le niveau 5',k:'b',f:p=>levelOf(p.xp)>=5},
 {id:'l10',n:'Niveau 10',d:'Atteindre le niveau 10',k:'t',f:p=>levelOf(p.xp)>=10},
 {id:'chrono',n:'Contre la montre',d:'Finir une quête limitée à temps',k:'b',f:p=>p.stats.timed>=1},
 {id:'hero',n:'Héros du foyer',d:'Finir une quête principale',k:'t',f:p=>p.stats.main>=1},
 {id:'early',n:'Lève-tôt',d:'Une quête avant 8 h',k:'b',f:p=>p.stats.early>=1},
 {id:'night',n:'Oiseau de nuit',d:'Une quête après 22 h',k:'b',f:p=>p.stats.night>=1}
];
/* ---------- état ---------- */
setMode(ls.get('qm.fx')||'auto');
const S={quests:{},players:{},logs:{},meta:{},me:MEMBERS[ls.get('qm.me')]?ls.get('qm.me'):'marc',db:null,mode:'wait',qOk:false,pOk:false,light:'auto',hover:0,undo:null};
const nm=id=>MEMBERS[id]?.name||'Quelqu’un';
const dayStart=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const isoWd=t=>{const g=new Date(t).getDay();return g===0?7:g};
const ymd=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const isRec=q=>q.type==='daily'||q.type==='rec';
const MULTI_DEF=['vaisselle','poub','jouets'];
const isMulti=(id,q)=>isRec(q)&&(q.multi??MULTI_DEF.includes(id));
function ago(t){const m=Math.round((Date.now()-t)/6e4);if(m<1)return'à l’instant';if(m<60)return`il y a ${m} min`;const h=Math.round(m/60);if(h<24)return`il y a ${h} h`;const d=Math.round(h/24);return d===1?'hier':`il y a ${d} j`}
function dur(ms){if(ms<0)return'0 h';const h=Math.floor(ms/36e5),d=Math.floor(h/24);return d?`${d} j ${h%24} h`:`${h} h ${Math.floor(ms/6e4)%60} min`}
const fmtDay=t=>{const d=dayStart(t),td=dayStart(Date.now());if(d===td+DAY)return'demain';return new Date(t).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})};
function recText(q){if(!isRec(q))return'';if(q.wd&&q.wd.length){if(q.wd.length===7)return'Tous les jours';if(q.wd.join()==='1,2,3,4,5')return'En semaine';return'Chaque '+q.wd.map(d=>['lun.','mar.','mer.','jeu.','ven.','sam.','dim.'][d-1]).join(', ')}const e=q.every||1;return e===1?'Tous les jours':e===7?'Chaque semaine':e===14?'Toutes les deux semaines':e>=28&&e<=31?'Chaque mois':`Tous les ${e} jours`}

/* ---------- mode vacances ----------
 meta/pause = {from, by, past:[{from,to}]}. Pendant une pause, le temps du jeu est gelé au départ :
 rien ne passe en retard, la maison reste comme on l'a laissée. Au retour, les échéances sont décalées
 de la durée de l'absence, et les jours de pause ne cassent pas la série. */
const pause=()=>S.meta.pause||{};
const onPause=()=>!!pause().from;
const gameNow=(now=Date.now())=>onPause()?Math.min(now,pause().from):now;
const pauses=()=>[...(pause().past||[]),...(onPause()?[{from:pause().from,to:Infinity}]:[])];
const dayPaused=t=>{const a=dayStart(t),b=a+DAY;return pauses().some(x=>x.from<b&&x.to>a)};
const parseYmd=s=>{const[y,m,d]=String(s).split('-').map(Number);return y?new Date(y,m-1,d,12).getTime():0};
/* La série continue si chaque jour entre la dernière quête et aujourd'hui était en pause. */
function streakAlive(last,now=Date.now()){
 if(!last)return false;if(last===ymd(now))return true;
 let t=parseYmd(last)+DAY;const today=dayStart(now);
 for(let k=0;dayStart(t)<today&&k<400;k++,t+=DAY)if(!dayPaused(t))return false;
 return dayStart(t)>=today;
}
function pausedMs(a,b){return pauses().reduce((s,x)=>s+Math.max(0,Math.min(b,x.to)-Math.max(a,x.from)),0)}

function status(q,now=Date.now()){
 now=gameNow(now);
 const today=dayStart(now);
 if(!isRec(q)){
  if(q.done)return{due:false,done:true,dirt:0};
  const exp=q.type==='timed'&&q.dl&&now>q.dl;
  return{due:true,dirt:.55,exp};
 }
 if(!q.last)return{due:true,over:0,dirt:.6,never:true,next:today};
 let d=dayStart(dayStart(q.last)+Math.max(1,q.every||1)*DAY+3*36e5);
 if(q.wd&&q.wd.length){let k=0;while(!q.wd.includes(isoWd(d))&&k++<8)d=dayStart(d+DAY+3*36e5)}
 if(d>today)return{due:false,next:d,dirt:0};
 const over=Math.round((today-d)/DAY);
 return{due:true,over,next:d,dirt:Math.min(1,.35+.65*over/Math.max(2,q.every||1))};
}
const active=()=>Object.entries(S.quests).filter(([,q])=>!q.arch);
function zoneDirt(){const z={};for(const[,q]of active()){if(!q.z||q.z==='aucune')continue;const s=status(q);z[q.z]=Math.max(z[q.z]||0,s.dirt)}return z}
function wellbeing(){
 const zd=zoneDirt(),vals=Object.values(zd);
 const house=vals.length?1-vals.reduce((a,b)=>a+b,0)/vals.length:1;
 let exp=0;for(const[,q]of active())if(isRec(q))exp+=q.wd&&q.wd.length&&(q.every||1)===1?q.wd.length:7/(q.every||1);
 const now=Date.now(),since=now-7*DAY,done=Object.values(S.logs).filter(l=>l.at>=since).length;
 const live=Math.max(0,1-pausedMs(since,now)/(7*DAY));exp*=live;
 const reg=exp>=1?Math.min(1,done/exp):1;
 return Math.round(100*(.55*house+.45*reg));
}
function defPlayer(id){return{name:MEMBERS[id].name,xp:0,chests:1,inv:[],eq:{},look:id==='marc'?{skin:1,hair:'short',hc:0}:{skin:1,hair:'long',hc:1},stats:{n:0,z:{},timed:0,main:0,early:0,night:0},streak:{n:0,last:'',best:0},badges:[]}}
function player(id){const p=S.players[id];if(!p)return defPlayer(id);const d=defPlayer(id);return{...d,...p,stats:{...d.stats,...(p.stats||{}),z:{...((p.stats||{}).z||{})}},streak:{...d.streak,...(p.streak||{})},eq:{...(p.eq||{})},look:{...d.look,...(p.look||{})},inv:[...(p.inv||[])],badges:[...(p.badges||[])]}}

/* ---------- stockage ---------- */
const clean=o=>JSON.parse(JSON.stringify(o));
function saveLocal(){ls.set('qm.local',JSON.stringify({quests:S.quests,players:S.players,meta:S.meta,logs:Object.fromEntries(Object.entries(S.logs).sort((a,b)=>b[1].at-a[1].at).slice(0,600))}))}
const W={
 async q(id,q){if(S.db)return S.db.doc('quests/'+id).set(clean(q));S.quests[id]=clean(q);saveLocal();renderAll()},
 async qdel(id){if(S.db)return S.db.doc('quests/'+id).delete();delete S.quests[id];saveLocal();renderAll()},
 async p(id,p){if(S.db)return S.db.doc('players/'+id).set(clean(p));S.players[id]=clean(p);saveLocal();renderAll()},
 async log(id,l){if(S.db)return S.db.doc('logs/'+id).set(clean(l));S.logs[id]=clean(l);saveLocal();renderAll()},
 async meta(id,m){if(S.db)return S.db.doc('meta/'+id).set(clean(m));S.meta[id]=clean(m);saveLocal();renderAll()},
 async logdel(id){if(S.db)return S.db.doc('logs/'+id).delete();delete S.logs[id];saveLocal();renderAll()}
};
function startLocal(){
 if(S.mode!=='wait')return;S.mode='local';
 let d=null;try{d=JSON.parse(ls.get('qm.local')||'null')}catch(e){}
 if(d&&d.quests){S.quests=d.quests;S.players=d.players||{};S.logs=d.logs||{};S.meta=d.meta||{}}
 else S.quests=seedQuests();
 S.qOk=S.pOk=S.lOk=true;
 $('#mode').textContent=hasCloud?'Mode démo : les données restent dans ce navigateur.':'Mode local : les données restent dans ce navigateur.';
 renderAll();
}
function startDb(db){
 S.db=db;S.mode='db';S.unsubs=[];
 const t=setTimeout(()=>{if(!S.qOk)$('#mode').textContent='Connexion lente : les quêtes arriveront dès que le réseau répond.'},10000);
 const err=e=>{clearTimeout(t);$('#mode').textContent='Les données partagées ne répondent pas ('+(e&&e.code||'erreur')+'). Recharge la page plus tard.'};
 const online=()=>{$('#mode').textContent=`Connecté en tant que ${nm(S.me)}${S.email?' ('+S.email+')':''} · données partagées en direct.`};
 S.unsubs.push(db.collection('quests').onSnapshot(s=>{
  S.quests=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));
  if(!s.metadata.fromCache){S.qOk=true;clearTimeout(t);online();if(!s.docs.length)seedIfEmpty(db)}
  renderAll()},err));
 S.unsubs.push(db.collection('players').onSnapshot(s=>{S.players=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));if(!s.metadata.fromCache)S.pOk=true;renderAll()},err));
 S.unsubs.push(db.collection('meta').onSnapshot(s=>{S.meta=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));renderAll()},()=>{}));
 S.unsubs.push(db.collection('logs').where('at','>=',Date.now()-40*DAY).onSnapshot(s=>{S.logs=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));if(!s.metadata.fromCache)S.lOk=true;renderAll()},err));
}
async function seedIfEmpty(db){
 if(S.seedTried)return;S.seedTried=true;
 try{const m=await db.doc('meta/seed').get();if(m.exists)return;
  await db.batchSet([...Object.entries(seedQuests()).map(([id,q])=>['quests/'+id,q]),['meta/seed',{at:Date.now()}]])}catch(e){}
}
function stopDb(){(S.unsubs||[]).forEach(u=>u());S.unsubs=[];S.db=null;S.quests={};S.players={};S.logs={};S.meta={};S.qOk=S.pOk=false;S.mode='wait'}

/* ---------- connexion ---------- */
function gate(kind,db){
 const g=$('#gate'),b=$('#gbody');g.hidden=false;
 const demo=`<button class="btn ghost" data-act="demo">Essayer la démo sans compte</button>`;
 if(kind==='loading')b.innerHTML=`<h2 id="gt">Quêtes de la maison</h2><p>Chargement…</p>`;
 else if(kind==='signin')b.innerHTML=`<h2 id="gt">Quêtes de la maison</h2><p>Les tâches du foyer deviennent des quêtes : XP, coffres, tenues et un salon en pixel art qui se range quand on s’y met.</p><div class="rowb"><button class="btn pri" data-act="signin">Se connecter avec Google</button>${demo}</div><p class="note" id="gerr"></p>`;
 else if(kind==='denied')b.innerHTML=`<h2 id="gt">Accès réservé à la famille</h2><p>Ce compte Google (${esc(S.email||'')}) n’a pas accès aux quêtes de cette maison.</p><div class="rowb"><button class="btn" data-act="signout">Changer de compte</button>${demo}</div>`;
 else if(kind==='pick'){b.innerHTML=`<h2 id="gt">Qui es-tu ?</h2><p class="note">${esc(S.email||'')}</p><div class="pick">${Object.entries(MEMBERS).map(([id,m])=>`<button data-act="iam" data-id="${id}"><canvas width="30" height="26" data-av="${id}"></canvas>${esc(m.name)}</button>`).join('')}</div>`;
  b.querySelectorAll('[data-av]').forEach(c=>drawAvatar(c,player(c.dataset.av),c.dataset.av));S.pickDb=db}
}
const hideGate=()=>{$('#gate').hidden=true};
async function boot(){
 if(!hasCloud||ls.get('qm.demo')==='1'){startLocal();return}
 gate('loading');
 try{await watchUser(async u=>{
  stopDb();
  if(!u){S.uid=S.email=null;gate('signin');return}
  S.uid=u.uid;S.email=u.email;
  const db=cloudDb();
  try{const s=await db.doc('users/'+u.uid).get();
   if(s.exists&&MEMBERS[s.data().member]){S.me=s.data().member;hideGate();startDb(db)}else gate('pick',db)}
  catch(e){gate(e&&e.code==='permission-denied'?'denied':'signin');const ge=$('#gerr');if(ge&&e.code!=='permission-denied')ge.textContent='Connexion impossible pour le moment ('+(e.code||'réseau')+').'}
 })}catch(e){startLocal()}
}
async function pickMember(id){
 const db=S.pickDb;if(!db||!MEMBERS[id])return;
 try{await db.doc('users/'+S.uid).set({member:id,at:Date.now()});S.me=id;hideGate();startDb(db)}
 catch(e){gate(e&&e.code==='permission-denied'?'denied':'pick',db)}
}
setTimeout(boot,0);
if('serviceWorker' in navigator&&import.meta.env.PROD)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));

/* ---------- action principale : valider ---------- */
const POWER={S:1,M:2,L:3,XL:4};
const KEYS=5,GOAL=3;
const todayLogs=(m,now=Date.now())=>Object.values(S.logs).filter(l=>l.m===m&&l.at>=dayStart(now));
function originOf(el){if(el&&el.getBoundingClientRect){const r=el.getBoundingClientRect();if(r.width)return[r.left+r.width/2,r.top+r.height/2]}return[innerWidth/2,innerHeight/2]}
async function complete(id,el,who=S.me){
 const q=S.quests[id];if(!q)return;
 if(S.mode==='db'&&!S.pOk){toast('Encore un instant, les profils se chargent.');return}
 const me=MEMBERS[who]?who:S.me,forOther=me!==S.me,now=Date.now(),[ox,oy]=originOf(el);
 const had=!!S.players[me],p0=S.players[me];
 const p=player(me);
 let mult=1;const notes=[];
 if(q.type==='timed'&&q.dl&&now<=q.dl){mult+=.5;notes.push('bonus chrono');p.stats.timed++}
 const td=ymd(now);let streakUp=false;
 if(p.streak.last!==td){p.streak.n=streakAlive(p.streak.last,now)?p.streak.n+1:1;p.streak.last=td;p.streak.best=Math.max(p.streak.best||0,p.streak.n);streakUp=true}
 const sb=Math.min(.2,(p.streak.n-1)*.02);if(sb>0){mult+=sb;notes.push(`série de ${p.streak.n} j`)}
 if(enForme(p,now)){mult+=FORME_BONUS;notes.push('en forme')}
 const crit=Math.random()<.1;if(crit){mult+=1;notes.push('coup critique')}
 let xp=Math.round((SZ[q.sz]?.xp||10)*mult);
 if(streakUp){xp+=10;notes.push('premier exploit du jour')}
 const nToday=todayLogs(me,now).length+1,goal=nToday===GOAL;
 if(goal){xp+=20;notes.push('objectif du jour')}
 const lv0=levelOf(p.xp);p.xp+=xp;const lv1=levelOf(p.xp);
 let ch=lv1-lv0;
 p.keys=(p.keys||0)+1;let keyChest=false;if(p.keys>=KEYS){p.keys=0;ch++;keyChest=true}
 let surprise=false;if((q.sz==='L'||q.sz==='XL')&&Math.random()<.2){ch++;surprise=true}
 if(streakUp&&p.streak.n%7===0)ch++;
 p.chests+=ch;
 p.stats.n++;if(q.z)p.stats.z[q.z]=(p.stats.z[q.z]||0)+1;
 const h=new Date(now).getHours();if(h<8&&h>=4)p.stats.early++;if(h>=22)p.stats.night++;if(q.type==='main')p.stats.main++;
 const nb=BADGES.filter(b=>!p.badges.includes(b.id)&&b.f(p));p.badges.push(...nb.map(b=>b.id));
 const q2=clean(q);
 if(isRec(q)){q2.last=now;q2.lastBy=me;delete q2.realLast}else{q2.done=true;q2.doneAt=now;q2.doneBy=me}
 const lid=uid();
 S.undo={qid:id,q:clean(q),pid:me,p:had?clean(p0):null,lid};
 const dueBefore=dayQuestsLeft();
 try{
  await W.q(id,q2);await W.p(me,p);await W.log(lid,{q:id,t:q.t,m:me,xp,at:now,z:q.z||'',c:q.c||'autre',sz:q.sz||'S',...(forOther?{by:S.me}:{})});
 }catch(e){toast('Enregistrement impossible : '+(e&&e.code||'erreur'));return}
 sparkle(q.z);
 /* effets : plus la quête est grosse, plus ça éclate */
 const pw=POWER[q.sz]||1,cat=(CATS[q.c]||CATS.autre)[1];
 burst(ox,oy,crit?pw+2:pw,crit?['#ffc94a','#fff3b0','#ff7a59','#ffffff']:[cat,'#ffc94a','#ffffff',MEMBERS[me].color]);
 floatText(ox,oy-18,`+${xp} XP`,'#ffc94a',18+pw*3);
 if(crit)setTimeout(()=>floatText(ox,oy-48,'Coup critique ×2 !','#ff7a59',22),180);
 buzz(crit||pw>=3?[20,40,30]:18);
 if(!forOther){pulse('#wxp');pulse('#av')}
 if(ch&&!forOther){setTimeout(()=>{const b=$('#bChest');floatText(...originOf(b),`+${ch} coffre${ch>1?'s':''}`,'#ffc94a',20);pulse('#bChest')},500)}
 const big=[];
 if(lv1>lv0)big.push(()=>{fireworks(5);buzz([30,60,30,60,60]);banner(forOther?`${nm(me)} passe niveau ${lv1} !`:`Niveau ${lv1} !`,forOther?'Un coffre l’attend.':'Un coffre t’attend.','#ffc94a')});
 if(nb.length)big.push(()=>{fireworks(2,['#b26bff','#ffc94a']);banner(nb.length>1?'Badges débloqués':'Badge débloqué',nb.map(b=>b.n).join(', '),'#b26bff')});
 if(goal)big.push(()=>{fireworks(3,['#5fcf8a','#ffc94a']);banner('Objectif du jour atteint',`${GOAL} quêtes, +20 XP de bonus`,'#5fcf8a')});
 if(dueBefore>0&&dayQuestsLeft()===0)big.push(()=>{fireworks(7);buzz([40,60,40,60,80]);banner('Journée parfaite !','Toutes les quêtes du jour sont faites.','#ff8fc6',3200)});
 big.forEach((f,k)=>setTimeout(f,350+k*2900));
 let msg=`+${xp} XP pour ${nm(me)}`;if(notes.length)msg+=' ('+notes.join(', ')+')';
 if(keyChest)msg+=' · clé complète';else if(surprise)msg+=' · coffre surprise';
 toast(msg,true);
}
function dayQuestsLeft(){const td=dayStart(Date.now());return active().filter(([,q])=>isRec(q)&&status(q).due&&!(q.last&&q.last>=td)).length}
function pulse(sel){const e=$(sel);if(!e)return;e.classList.remove('pulse');void e.offsetWidth;e.classList.add('pulse')}
/* Changer qui a fait une quête déjà validée : l'XP, la clé et le compteur passent à l'autre. */
function relogModal(lid){
 const l=S.logs[lid];if(!l)return;
 openModal(`<h2 id="mt">Qui a fait « ${esc(l.t)} » ?</h2><p class="note">${esc(new Date(l.at).toLocaleString('fr-FR',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}))} · +${Number(l.xp)||0} XP</p>
 <div class="pick">${Object.entries(MEMBERS).map(([id,m])=>`<button data-act="relogok" data-id="${id}" data-lid="${esc(lid)}" aria-pressed="${id===l.m}"><canvas width="30" height="26" data-av="${id}"></canvas>${esc(m.name)}</button>`).join('')}</div>
 <p class="note">Les ${Number(l.xp)||0} XP, la clé et la quête dans la répartition passent à la personne choisie.</p>`);
 $('#mbody').querySelectorAll('[data-av]').forEach(c=>drawAvatar(c,player(c.dataset.av),c.dataset.av));
}
async function reassign(lid,to){
 const l=S.logs[lid];if(!l||!MEMBERS[to])return;
 if(l.m===to){closeModal();return}
 if(S.mode==='db'&&!S.pOk){toast('Encore un instant, les profils se chargent.');return}
 const from=l.m,xp=Number(l.xp)||0,pf=player(from),pt=player(to);
 pf.xp=Math.max(0,pf.xp-xp);pf.stats.n=Math.max(0,pf.stats.n-1);if(l.z&&pf.stats.z[l.z])pf.stats.z[l.z]--;pf.keys=Math.max(0,(pf.keys||0)-1);
 const lv0=levelOf(pt.xp);pt.xp+=xp;let ch=levelOf(pt.xp)-lv0;
 pt.stats.n++;if(l.z)pt.stats.z[l.z]=(pt.stats.z[l.z]||0)+1;
 pt.keys=(pt.keys||0)+1;if(pt.keys>=KEYS){pt.keys=0;ch++}
 pt.chests+=ch;
 const nb=BADGES.filter(b=>!pt.badges.includes(b.id)&&b.f(pt));pt.badges.push(...nb.map(b=>b.id));
 const q=S.quests[l.q];
 try{
  await W.p(from,pf);await W.p(to,pt);await W.log(lid,{...l,m:to,by:S.me});
  if(q){const q2=clean(q);let c=false;
   if(isRec(q)&&q.last===l.at){q2.lastBy=to;c=true}
   if(q.done&&q.doneAt===l.at){q2.doneBy=to;c=true}
   if(c)await W.q(l.q,q2)}
 }catch(e){toast('Changement impossible : '+(e&&e.code||'erreur'));return}
 closeModal();toast(`C’est noté : « ${l.t} » compte pour ${nm(to)} (+${xp} XP${ch?`, +${ch} coffre${ch>1?'s':''}`:''}).`);
}
async function undo(){
 const u=S.undo;if(!u)return;S.undo=null;hideToast();
 try{await W.q(u.qid,u.q);if(u.p)await W.p(u.pid,u.p);else if(S.db)await S.db.doc('players/'+u.pid).delete();else{delete S.players[u.pid];saveLocal()}await W.logdel(u.lid)}catch(e){toast('Annulation impossible.')}
 renderAll();
}

/* ---------- rendu des listes ---------- */
function qCard(id,q){
 const st=status(q),cat=CATS[q.c]||CATS.autre,sub=[];
 const doneToday=isRec(q)&&q.last&&q.last>=dayStart(Date.now()),multi=isMulti(id,q);
 if(isRec(q)){
  const today=doneToday?Object.values(S.logs).filter(l=>l.q===id&&l.at>=dayStart(Date.now())):[];
  if(doneToday){sub.push(today.length>1?`fait ${today.length} fois aujourd’hui (${[...new Set(today.map(l=>nm(l.m)))].join(', ')})`:`fait par ${nm(q.lastBy)} ${ago(q.last)}`);if(multi)sub.push('refaisable')}
  else if(st.due)sub.push(st.never?'À faire':st.over>0?`En retard de ${st.over} j`:'Aujourd’hui');
  else sub.push('Prochaine : '+fmtDay(st.next));
  if(!doneToday&&q.last)sub.push(`dernière fois par ${nm(q.lastBy)} ${ago(q.realLast||q.last)}`);
 }else if(q.type==='timed'&&q.dl){sub.push(st.exp?'Temps écoulé, sans bonus':`Reste ${dur(q.dl-Date.now())}, bonus +50 %`)}
 if(q.type==='main'&&q.steps&&q.steps.length)sub.push(`${q.steps.filter(s=>s.d).length}/${q.steps.length} étapes`);
 return`<div class="q${doneToday?' done':''}${st.over>0?' late':''}" data-id="${esc(id)}" style="--cc:${cat[1]}">
 <button class="chk${doneToday&&multi?' again':''}" data-act="do" aria-label="${doneToday&&multi?'Refaire':'Valider'} ${esc(q.t)}">${doneToday?(multi?'+1':'✓'):''}</button>
 <button class="qb" data-act="open"><b>${esc(q.t)}</b><small>${esc([cat[0],...sub].join(' · '))}</small></button>
 <span class="xp xp-${SZ[q.sz]?q.sz:'S'}" title="${esc(SZ[q.sz]?.l||'Petite')} quête">+${SZ[q.sz]?.xp||10}</span></div>`;
}
function renderLists(){
 const A=active(),td=dayStart(Date.now());
 const day=A.filter(([,q])=>isRec(q)&&(status(q).due||(q.last&&q.last>=td)));
 day.sort((a,b)=>{const da=a[1].last>=td?1:0,db=b[1].last>=td?1:0;if(da!==db)return da-db;return(status(b[1]).over||0)-(status(a[1]).over||0)||(SZ[b[1].sz]?.xp||10)-(SZ[a[1].sz]?.xp||10)||(a[1].ord??99)-(b[1].ord??99)});
 const later=A.filter(([,q])=>isRec(q)&&!status(q).due&&!(q.last&&q.last>=td)).sort((a,b)=>status(a[1]).next-status(b[1]).next);
 const one=t=>A.filter(([,q])=>q.type===t&&!q.done).sort((a,b)=>(SZ[b[1].sz]?.xp||10)-(SZ[a[1].sz]?.xp||10));
 const fill=(el,arr,empty)=>{$(el).innerHTML=arr.length?arr.map(([id,q])=>qCard(id,q)).join(''):`<p class="empty">${empty}</p>`};
 const loading=S.mode==='wait'||(S.mode==='db'&&!S.qOk&&!A.length);
 fill('#listDay',day,loading?'Chargement des quêtes…':A.length?'Tout est fait pour aujourd’hui. Bravo !':'Aucune quête pour l’instant. Crée la première !');
 fill('#listMain',one('main'),'Aucune quête principale en cours.');
 fill('#listTimed',one('timed'),'Aucune quête à durée limitée.');
 fill('#listSide',one('side'),'Aucune quête secondaire.');
 fill('#listLater',later,'Rien de prévu plus tard.');
 $('#laterSum').textContent=`Plus tard (${later.length})`;
}
function renderTop(){
 const p=player(S.me),lv=levelOf(p.xp),a=need(lv),b=need(lv+1);
 $('#wname').textContent=nm(S.me);
 $('#wlvl').textContent=`Niveau ${lv}`+(p.streak.n>1&&p.streak.last===ymd(Date.now())?` · série ${p.streak.n} j`:'');
 $('#wxp').style.width=Math.round(100*(p.xp-a)/(b-a))+'%';
 $('#wxpt').textContent=`${p.xp-a} / ${b-a} XP`;
 const k=p.keys||0,nt=todayLogs(S.me).length;
 $('#wlvl').textContent+=enForme(p)?' · ⚡ en forme':'';
 $('#wkeys').innerHTML=`<span class="pips" aria-label="Clés : ${k} sur ${KEYS}">${Array.from({length:KEYS},(_,i)=>`<i class="${i<k?'on':''}"></i>`).join('')}</span> prochain coffre`;
 $('#wgoal').innerHTML=`<span class="ring${nt>=GOAL?' full':''}" style="--g:${Math.min(1,nt/GOAL)}"></span> objectif du jour ${Math.min(nt,GOAL)}/${GOAL}`;
 $('#nChest').textContent=p.chests||0;
 frameStyle($('#avbox'),p);
 drawAvatar($('#av'),p,S.me);
 const pb=$('#pausebar');pb.hidden=!onPause();
 if(onPause())pb.innerHTML=`<span>🏖️ <b>Mode vacances</b> depuis ${esc(new Date(pause().from).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))} : rien ne prend de retard.</span><button class="btn pri" data-act="vacend">On est rentrés</button>`;
 $('#bVac').textContent=onPause()?'En vacances':'Vacances';
 const w=wellbeing();
 $('#gval').textContent=w;$('#gfill').style.width=w+'%';
 $('#gtxt').textContent=onPause()?'En pause : la maison vous attend tranquillement.':w>=80?'Cocon serein : la maison respire.':w>=60?'Ça roule, quelques petites quêtes en attente.':w>=40?'Un peu de bazar, on s’y met ensemble ?':'Mode survie : une petite quête à la fois.';
}
function renderFeed(){
 const L=Object.entries(S.logs).map(([lid,l])=>({...l,lid})).sort((a,b)=>b.at-a.at).slice(0,5);
 $('#feed').innerHTML=L.length?L.map(l=>`<li><span class="dot" style="background:${MEMBERS[l.m]?.color||'#999'}"></span><span><b>${esc(nm(l.m))}</b> · ${esc(l.t)} · +${Number(l.xp)||0} XP · ${esc(ago(l.at))}</span><button class="link" data-act="relog" data-id="${esc(l.lid)}" aria-label="Changer qui a fait ${esc(l.t)}">changer</button></li>`).join(''):'<li class="note">Rien pour l’instant. La première quête validée apparaîtra ici.</li>';
}
function frameStyle(el,p){const f=ITEMS.find(i=>i.id===p.eq.frame);el.style.borderColor=f?f.c:'transparent';el.style.background=f&&f.id==='f_rainbow'?'linear-gradient(135deg,#ffd1e3,#d7f0ff,#e4ffd6)':''}
function renderAll(){renderLists();renderTop();renderFeed();drawRoom();if(S.refresh)S.refresh();maybeWelcome()}
/* À l'ouverture : ce que l'autre a fait pendant ton absence, puis les coffres qui attendent. */
function maybeWelcome(){
 if(S.welcomed||!S.pOk||!S.lOk||!S.me||S.mode==='wait')return;S.welcomed=true;
 const key='qm.seen.'+S.me,seen=+(ls.get(key)||0),now=Date.now();ls.set(key,String(now));
 const other=seen?Object.values(S.logs).filter(l=>l.m!==S.me&&l.by!==S.me&&l.at>seen):[];
 const forMe=seen?Object.values(S.logs).filter(l=>l.m===S.me&&l.by&&l.by!==S.me&&l.at>seen):[];
 setTimeout(()=>{
  if(other.length){const by={};other.forEach(l=>{by[l.m]=by[l.m]||{n:0,xp:0};by[l.m].n++;by[l.m].xp+=Number(l.xp)||0});
   const [m,v]=Object.entries(by).sort((a,b)=>b[1].n-a[1].n)[0];
   banner(`${nm(m)} a assuré !`,`${v.n} quête${v.n>1?'s':''} depuis ta dernière visite · +${v.xp} XP`,MEMBERS[m]?.color||'#ffc94a',3400)}
  if(forMe.length)setTimeout(()=>banner(`${nm(forMe[0].by)} a noté ${forMe.length} quête${forMe.length>1?'s':''} pour toi`,`+${forMe.reduce((a,l)=>a+(Number(l.xp)||0),0)} XP sur ton compte`,MEMBERS[S.me].color,3400),other.length?3500:0);
  const p=player(S.me),wait=(other.length?3500:0)+(forMe.length?3500:0);
  if(p.chests>0)setTimeout(()=>{if($('#modal').hidden)chestModal()},wait||400);
 },500);
}

/* ---------- toast ---------- */
let tT=0;
function toast(msg,withUndo){const t=$('#toast');t.innerHTML=`<span>${esc(msg)}</span>`+(withUndo?'<button data-act="undo">Annuler</button>':'');t.hidden=false;clearTimeout(tT);tT=setTimeout(hideToast,withUndo?8000:4000)}
function hideToast(){$('#toast').hidden=true}

/* ---------- modales ---------- */
function openModal(html){$('#modal').classList.remove('tall');$('#mbody').innerHTML=html;$('#modal').hidden=false;S.refresh=null;setTimeout(()=>{const f=$('#mbody').querySelector('input,select,button');if(f)f.focus()},30)}
function closeModal(){$('#modal').hidden=true;$('#modal').classList.remove('tall');S.refresh=null}
function questModal(id){
 const q=S.quests[id];if(!q)return;
 const st=status(q),cat=CATS[q.c]||CATS.autre;
 const hist=Object.entries(S.logs).map(([lid,l])=>({...l,lid})).filter(l=>l.q===id).sort((a,b)=>b.at-a.at).slice(0,6);
 const steps=q.type==='main'&&q.steps&&q.steps.length?`<h3>Étapes</h3><div class="steps">${q.steps.map((s,i)=>`<label><input type="checkbox" data-step="${i}" ${s.d?'checked':''}> ${esc(s.t)}</label>`).join('')}</div>`:'';
 const info=[TYPES[q.type],SZ[q.sz]?.l+' · +'+(SZ[q.sz]?.xp||10)+' XP',cat[0],ZONES[q.z]||'',recText(q)].filter(Boolean);
 let when='';
 if(isRec(q))when=st.due?(st.never?'À faire dès maintenant.':st.over?`En retard de ${st.over} jour${st.over>1?'s':''}.`:'À faire aujourd’hui.'):`Prochaine fois : ${fmtDay(st.next)}.`;
 if(q.type==='timed'&&q.dl)when=st.exp?'Le temps est écoulé : elle rapporte encore l’XP, sans bonus.':`Échéance : ${new Date(q.dl).toLocaleString('fr-FR',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}. Bonus +50 % si elle est finie à temps.`;
 if(q.done)when=`Terminée par ${nm(q.doneBy)} ${ago(q.doneAt)}.`;
 openModal(`<h2 id="mt">${esc(q.t)}</h2><p class="note">${esc(info.join(' · '))}</p><p>${esc(when)}</p>${steps}
 <h3>Historique</h3>${hist.length?`<ul class="hist">${hist.map(l=>`<li><span>${esc(nm(l.m))}${l.by&&l.by!==l.m?` <small class="note">(noté par ${esc(nm(l.by))})</small>`:''}, ${esc(new Date(l.at).toLocaleString('fr-FR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}, +${Number(l.xp)||0} XP</span> <button class="link" data-act="relog" data-id="${esc(l.lid)}">changer</button></li>`).join('')}</ul>`:'<p class="note">Pas encore faite sur les 40 derniers jours.</p>'}
 <div class="rowb">${q.done||(isRec(q)&&q.last>=dayStart(Date.now())&&!isMulti(id,q))?'':Object.keys(MEMBERS).sort((a,b)=>(b===S.me)-(a===S.me)).map((m,k)=>`<button class="btn ${k?'':'pri'}" data-act="domodal" data-id="${esc(id)}" data-who="${m}">${k?'':(isRec(q)&&q.last>=dayStart(Date.now())?'Refaire':'Valider')+' '}pour ${esc(m===S.me?'moi':nm(m))}</button>`).join('')}<button class="btn" data-act="edit" data-id="${esc(id)}">Modifier</button><button class="btn ghost" data-act="del" data-id="${esc(id)}">Supprimer</button></div>`);
 $('#mbody').querySelectorAll('[data-step]').forEach(c=>c.addEventListener('change',()=>{const q2=clean(S.quests[id]);q2.steps[+c.dataset.step].d=c.checked;W.q(id,q2)}));
}
function toLocalInput(t){if(!t)return'';const d=new Date(t),p=n=>String(n).padStart(2,'0');return`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`}
function editModal(id){
 const q=id?S.quests[id]:{t:'',type:'rec',sz:'M',every:7,wd:[],z:'aucune',c:'menage'};
 const opt=(o,v)=>Object.entries(o).map(([k,l])=>`<option value="${k}" ${k===v?'selected':''}>${esc(Array.isArray(l)?l[0]:l)}</option>`).join('');
 openModal(`<h2 id="mt">${id?'Modifier la quête':'Nouvelle quête'}</h2><form id="qf">
 <label for="f_t">Nom de la quête</label><input id="f_t" name="t" required maxlength="80" value="${esc(q.t)}" placeholder="Ex. : Détartrer la bouilloire">
 <label for="f_type">Type</label><select id="f_type" name="type">${opt(TYPES,q.type)}</select>
 <label>Taille (l’XP gagnée)</label><div class="chips">${Object.entries(SZ).map(([k,s])=>`<label><input type="radio" name="sz" value="${k}" ${k===q.sz?'checked':''}>${s.l} · ${s.xp} XP</label>`).join('')}</div>
 <div id="f_rec"><label for="f_ev">Revient tous les … jours</label><input id="f_ev" type="number" name="every" min="1" max="90" value="${q.every||1}">
 <label>Ou seulement certains jours</label><div class="chips">${WD.map((d,i)=>`<label><input type="checkbox" name="wd" value="${i+1}" ${(q.wd||[]).includes(i+1)?'checked':''}>${d}</label>`).join('')}</div>
 <p class="note">Si des jours sont cochés, la quête revient ces jours-là (laisse 1 dans « tous les … jours »).</p>
 <div class="chips" style="margin-top:10px"><label><input type="checkbox" name="multi" ${(id?isMulti(id,q):false)?'checked':''}>Peut se faire plusieurs fois par jour</label></div></div>
 <div id="f_tim"><label for="f_dl">Échéance</label><input id="f_dl" type="datetime-local" name="dl" value="${toLocalInput(q.dl)}"></div>
 <div id="f_main"><label for="f_st">Étapes, une par ligne</label><textarea id="f_st" name="steps">${esc((q.steps||[]).map(s=>s.t).join('\n'))}</textarea></div>
 <label for="f_c">Catégorie</label><select id="f_c" name="c">${opt(CATS,q.c)}</select>
 <label for="f_z">Où ça se voit dans la pièce</label><select id="f_z" name="z">${opt(ZONES,q.z||'aucune')}</select>
 <div class="rowb"><button class="btn pri" type="submit">Enregistrer</button><button class="btn" type="button" data-act="close">Annuler</button></div></form>`);
 const f=$('#qf');
 const sync=()=>{const t=f.type.value;$('#f_rec').hidden=!(t==='daily'||t==='rec');$('#f_tim').hidden=t!=='timed';$('#f_main').hidden=t!=='main'};
 f.type.addEventListener('change',()=>{if(f.type.value==='daily')f.every.value=1;sync()});sync();
 f.addEventListener('submit',async e=>{e.preventDefault();
  const fd=new FormData(f),type=fd.get('type');
  const n=id?clean(S.quests[id]):{ord:Object.keys(S.quests).length};
  n.t=String(fd.get('t')).trim().slice(0,80);n.type=type;n.sz=fd.get('sz')||'M';n.c=fd.get('c');n.z=fd.get('z');
  if(isRec(n)){n.every=Math.max(1,Math.min(90,+fd.get('every')||1));n.wd=fd.getAll('wd').map(Number);if(n.wd.length)n.every=1;n.multi=fd.get('multi')==='on'}else{delete n.every;n.wd=[];delete n.multi}
  if(type==='timed'){const v=fd.get('dl');n.dl=v?new Date(v).getTime():Date.now()+3*DAY}else delete n.dl;
  if(type==='main'){const old=n.steps||[];n.steps=String(fd.get('steps')).split('\n').map(s=>s.trim()).filter(Boolean).slice(0,20).map(t=>({t,d:!!(old.find(o=>o.t===t)||{}).d}))}else delete n.steps;
  if(!n.t)return;
  try{await W.q(id||uid(),n);closeModal();toast(id?'Quête modifiée.':'Nouvelle quête ajoutée.')}catch(err){toast('Enregistrement impossible.')}
 });
}
function delModal(id){const q=S.quests[id];openModal(`<h2 id="mt">Supprimer « ${esc(q.t)} » ?</h2><p>La quête disparaît pour toute la famille. L’XP déjà gagnée reste.</p><div class="rowb"><button class="btn pri" data-act="delok" data-id="${esc(id)}">Supprimer</button><button class="btn" data-act="close">Garder</button></div>`)}
function whoModal(){
 if(S.mode==='db'){openModal(`<h2 id="mt">${esc(nm(S.me))}</h2><p class="note">Connecté avec ${esc(S.email||'Google')}.</p><div class="rowb"><button class="btn" data-act="signout">Se déconnecter</button></div>`);return}
 openModal(`<h2 id="mt">Qui joue ?</h2><div class="pick">${Object.entries(MEMBERS).map(([id,m])=>`<button data-act="me" data-id="${id}" aria-pressed="${id===S.me}"><canvas width="30" height="26" data-av="${id}"></canvas>${esc(m.name)} · niv. ${levelOf(player(id).xp)}</button>`).join('')}</div><p class="note">Ce choix est gardé sur cet appareil.</p>${hasCloud?'<div class="rowb"><button class="btn ghost" data-act="leavedemo">Quitter la démo et se connecter</button></div>':''}`);
 $('#mbody').querySelectorAll('[data-av]').forEach(c=>drawAvatar(c,player(c.dataset.av),c.dataset.av));
}
function profModal(){
 const draw=()=>{
  const p=player(S.me),L=p.look;
  const sw=(arr,key)=>arr.map((c,i)=>`<button type="button" data-look="${key}" data-v="${i}" aria-pressed="${L[key]===i}" aria-label="Couleur ${i+1}" style="width:40px;height:40px;border:3px solid var(--line);border-radius:8px;background:${c}${L[key]===i?';outline:3px solid var(--acc)':''}"></button>`).join('');
  const inv=Object.entries(SLOTS).map(([s,l])=>{const own=ITEMS.filter(i=>i.s===s&&p.inv.includes(i.id));return`<h3>${l}</h3>${own.length?`<div class="inv">${own.map(i=>`<button class="it" data-act="equip" data-id="${i.id}" aria-pressed="${p.eq[s]===i.id}" style="--rc:${RAR[i.r].c}"><b>${esc(i.n)}</b><small>${RAR[i.r].n}${p.eq[s]===i.id?' · porté':''}</small></button>`).join('')}</div>`:'<p class="note">À gagner dans les coffres.</p>'}`}).join('');
  const bd=BADGES.map(b=>`<div class="bd${p.badges.includes(b.id)?'':' off'}"><b>${esc(b.n)} ${b.k==='t'?'<span class="k">Trophée</span>':''}</b><small>${esc(b.d)}</small></div>`).join('');
  $('#mbody').innerHTML=`<h2 id="mt">Profil de ${esc(nm(S.me))}</h2>
  <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center"><span class="avbox" id="pfb" style="width:150px;height:130px"><canvas id="pav" width="30" height="26" style="width:150px;height:130px;image-rendering:pixelated"></canvas></span>
  <div><p style="margin:0" class="px">Niveau ${levelOf(p.xp)} · ${p.xp} XP au total</p><p class="note" style="margin:4px 0">${p.stats.n} quêtes · meilleure série ${p.streak.best||0} j · ${p.inv.length}/${ITEMS.length} objets</p></div></div>
  <h3>Apparence</h3><p class="note" style="margin:0 0 4px">Peau</p><div class="chips">${sw(SKIN,'skin')}</div>
  <p class="note" style="margin:8px 0 4px">Cheveux</p><div class="chips">${sw(HAIRC,'hc')}</div>
  <div class="seg" style="margin-top:8px">${Object.entries(HAIRS).map(([k,l])=>`<button type="button" data-look="hair" data-v="${k}" aria-pressed="${L.hair===k}">${l}</button>`).join('')}</div>
  <h3>Effets visuels</h3><div class="seg">${[['auto','Auto'],['full','Complets'],['soft','Doux'],['off','Aucun']].map(([k,l])=>`<button type="button" data-act="fxmode" data-id="${k}" aria-pressed="${(ls.get('qm.fx')||'auto')===k}">${l}</button>`).join('')}</div>
  <p class="note" style="margin:4px 0 0">Auto passe en doux si ton téléphone demande de réduire les animations. Réglage gardé sur cet appareil.</p>
  ${inv}<h3>Trophées et badges</h3><div class="bdg">${bd}</div>`;
  frameStyle($('#pfb'),p);drawAvatar($('#pav'),p,S.me);
 };
 openModal('');draw();S.refresh=draw;
}
async function setLook(k,v){if(S.mode==='db'&&!S.pOk)return;const p=player(S.me);p.look[k]=k==='hair'?v:+v;await W.p(S.me,p)}
async function equip(id){if(S.mode==='db'&&!S.pOk)return;const it=ITEMS.find(i=>i.id===id),p=player(S.me);if(!it||!p.inv.includes(id))return;p.eq[it.s]=p.eq[it.s]===id?null:id;await W.p(S.me,p)}
function chestModal(){
 const draw=()=>{const p=player(S.me);$('#mbody').innerHTML=`<h2 id="mt">${p.chests?`${p.chests>1?p.chests+' coffres t’attendent':'Un coffre t’attend'}, ${esc(nm(S.me))} !`:`Coffres de ${esc(nm(S.me))}`}</h2><div class="chest"><canvas id="chc" width="32" height="24"></canvas><p class="px" style="margin:0;font-size:20px">${p.chests||0} coffre${(p.chests||0)>1?'s':''} à ouvrir</p>
 ${p.chests?'<button class="btn gold" data-act="open-chest">Ouvrir un coffre</button>':'<p class="note">On gagne un coffre à chaque niveau, parfois en finissant une grande quête, et tous les 7 jours de série.</p>'}<div id="loot"></div></div>
 <p class="note">Chances : commun 60 %, rare 28 %, épique 10 %, légendaire 2 %. Un objet en double donne 25 XP.</p>`;drawChest($('#chc'),false)};
 openModal('');draw();
}
async function openChest(){
 if(S.mode==='db'&&!S.pOk)return;
 const p=player(S.me);if(!p.chests)return;
 const btn=$('[data-act="open-chest"]');if(btn)btn.disabled=true;
 const c=$('#chc');c.classList.add('shake');
 let r=Math.random()*100,ri=0;for(;ri<3;ri++){if(r<RAR[ri].w)break;r-=RAR[ri].w}
 const pool=ITEMS.filter(i=>i.r===ri),it=pool[Math.floor(Math.random()*pool.length)];
 const dup=p.inv.includes(it.id);
 p.chests--;if(dup)p.xp+=25;else p.inv.push(it.id);
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,wait=ms=>new Promise(r=>setTimeout(r,calm?0:ms));
 buzz([15,80,15,80,15]);
 await wait(1000);
 c.style.setProperty('--glow',RAR[ri].c);c.classList.add('glow');
 const tease=$('#loot');if(tease)tease.innerHTML=`<p class="px tease" style="color:${RAR[ri].c}">${['Ça s’ouvre…','Ça brille…','Ça brille très fort…','Une lumière dorée !'][ri]}</p>`;
 await wait(ri?900:400);
 try{await W.p(S.me,p)}catch(e){toast('Le coffre n’a pas pu s’ouvrir.');return}
 c.classList.remove('shake','glow');drawChest(c,true,RAR[ri].c);
 {const [x,y]=originOf(c);burst(x,y,ri+2,[RAR[ri].c,'#ffffff','#ffc94a']);if(ri>=2)fireworks(ri===3?7:3,[RAR[ri].c,'#ffc94a']);buzz(ri>=2?[40,50,40,50,90]:25)}
 const cnt=$('#mbody .chest .px');if(cnt)cnt.textContent=`${p.chests} coffre${p.chests>1?'s':''} à ouvrir`;const ob=$('[data-act="open-chest"]');if(ob)ob.remove();
 $('#loot').innerHTML=`<p class="reveal" style="color:${RAR[ri].c}">${RAR[ri].n} !</p><p style="margin:0"><b>${esc(it.n)}</b> · ${SLOTS[it.s].toLowerCase().replace(/s$/,'')}${dup?' (déjà obtenu : +25 XP)':''}</p>
 <canvas id="lootav" width="30" height="26" style="width:120px;height:104px;image-rendering:pixelated"></canvas>
 <div class="rowb" style="justify-content:center">${dup?'':`<button class="btn pri" data-act="equip-close" data-id="${it.id}">Équiper</button>`}${p.chests?'<button class="btn gold" data-act="again">Coffre suivant</button>':''}</div>`;
 const pv=player(S.me);pv.eq={...pv.eq,[it.s]:it.id};drawAvatar($('#lootav'),pv,S.me);
}
/* Retour de vacances : on décale ce qui attendait, de la durée de l'absence. */
async function shiftFor(from,to){
 const d=to-from;if(d<=0)return;
 for(const[id,q]of Object.entries(S.quests)){
  const q2=clean(q);let ch=false;
  if(isRec(q)&&q.last&&q.last<from){q2.last=q.last+d;q2.realLast=q.realLast||q.last;ch=true}
  if(q.type==='timed'&&q.dl&&!q.done&&q.dl>from){q2.dl=q.dl+d;ch=true}
  if(ch)await W.q(id,q2);
 }
}
async function startPause(from){
 const p=pause();
 try{await W.meta('pause',{from,by:S.me,past:(p.past||[]).slice(-20)});closeModal();toast('Bonnes vacances ! Le jeu est en pause.')}catch(e){toast('Impossible de lancer la pause : '+(e&&e.code||'erreur'))}
}
async function endPause(to,from=pause().from){
 if(!from)return;to=Math.max(from,Math.min(to,Date.now()));
 try{
  await shiftFor(from,to);
  await W.meta('pause',{from:null,by:S.me,past:[...(pause().past||[]),{from,to}].slice(-20)});
  closeModal();banner('Bon retour !','Les quêtes reprennent là où vous les aviez laissées.',MEMBERS[S.me].color);
 }catch(e){toast('Impossible de terminer la pause : '+(e&&e.code||'erreur'))}
}
function vacModal(){
 const iso=t=>{const d=new Date(t);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
 const today=iso(Date.now());
 if(onPause()){openModal(`<h2 id="mt">Mode vacances</h2><p>En pause depuis le ${esc(new Date(pause().from).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))}${pause().by?` (lancé par ${esc(nm(pause().by))})`:''}.</p>
  <form id="vacend"><label>Retour le <input type="date" name="to" value="${today}" max="${today}" min="${iso(pause().from)}"></label>
  <div class="rowb"><button class="btn pri" type="submit">On est rentrés</button><button class="btn" type="button" data-act="close">Rester en pause</button></div></form>`);
  $('#vacend').addEventListener('submit',e=>{e.preventDefault();const v=new FormData(e.target).get('to');const t=v===today?Date.now():new Date(v+'T00:00').getTime();endPause(t)});return}
 openModal(`<h2 id="mt">Partir en vacances</h2>
 <p>Le jeu se met en pause pour toute la maison : aucune quête ne prend de retard, la maison ne se salit plus et la série de chacun est gardée. Au retour, tout reprend là où vous l'aviez laissé.</p>
 <p class="note">L'XP, les niveaux, les clés et les coffres ne bougent jamais. On peut toujours valider une quête pendant la pause.</p>
 <form id="vacgo"><label>Départ le <input type="date" name="from" value="${today}" max="${today}"></label>
 <label>Retour le <input type="date" name="to" max="${today}"> <small class="note">à remplir seulement si vous êtes déjà rentrés</small></label>
 <div class="rowb"><button class="btn pri" type="submit">Mettre en pause</button><button class="btn" type="button" data-act="close">Annuler</button></div></form>`);
 $('#vacgo').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.target),f=fd.get('from'),t=fd.get('to');
  const from=f===today?Date.now():new Date(f+'T00:00').getTime();
  if(t){if(t<f){toast('Le retour doit être après le départ.');return}
   const to=t===today?Date.now():new Date(t+'T00:00').getTime();
   try{await W.meta('pause',{from:null,by:S.me,past:[...(pause().past||[]),{from,to}].slice(-20)})}catch(err){toast('Impossible : '+(err&&err.code||'erreur'));return}
   await shiftFor(from,to);closeModal();toast('Absence enregistrée : les échéances sont décalées et la série est gardée.');return}
  startPause(from)});
}
/* ---------- Mon perso : grand avatar et soins ----------
 Les soins sont personnels : hors XP du foyer, hors répartition. Ils remplissent la jauge « Allure ».
 Avec le temps, cheveux et barbe repoussent et l'avatar est moins frais : chaque soin se voit aussitôt. */
const CARE=[
 {id:'douche',n:'Prendre une douche',d:'Frais pour la journée',a:5,ico:'🚿'},
 {id:'rasage',n:'Se raser',d:'Barbe nette',a:5,ico:'🪒',who:['marc']},
 {id:'visage',n:'Soin du visage',d:'Teint frais pour la journée',a:5,ico:'🧴',who:['guillemette']},
 {id:'coiffeur',n:'Aller chez le coiffeur',d:'Coupe toute neuve',a:30,ico:'💈'},
 {id:'pompes',n:'Faire 10 pompes',d:'Plus c’est régulier, plus il a la carrure',a:5,ico:'💪',multi:true},
 {id:'marche',n:'Marcher 30 min',d:'Compte aussi pour la carrure',a:10,ico:'👟',multi:true}
];
const careFor=id=>CARE.filter(c=>!c.who||c.who.includes(id));
/* Bonus « En forme » : 2 soins différents dans la journée = +20 % d'XP sur les quêtes de la maison jusqu'à minuit. */
const FORME=2,FORME_BONUS=.2;
const careToday=(p,now=Date.now())=>{const t=dayStart(now),c=p.care||{};return CARE.filter(x=>(c[x.id]||0)>=t).length};
const enForme=(p,now)=>careToday(p,now)>=FORME;
const ALLURE=[0,30,80,150,250,400,600,850,1150,1500];
const allureLv=a=>{let l=1;while(l<ALLURE.length&&a>=ALLURE[l])l++;return l};
function careState(p,now=Date.now()){
 const c=p.care||{},days=t=>t?(now-t)/DAY:Infinity;
 const sh=days(c.rasage),hr=days(c.coiffeur),fr=Math.min(days(c.douche),days(c.visage));
 const sport=(c.sport||[]).filter(t=>now-t<14*DAY).length;
 return{
  beard:sh<2?0:sh<4?1:sh<9?2:3,
  hair:!c.coiffeur?1:hr<14?0:hr<35?1:hr<60?2:3,
  fresh:fr<1?1:fr<2?.5:.1,
  fit:sport>=8?2:sport>=3?1:0,sport,sh,hr,fr};
}
function careLabel(id,st){
 const j=d=>d===Infinity?'jamais noté':d<1?'aujourd’hui':`il y a ${Math.floor(d)} j`;
 return[
  st.fresh>=1?'Tout frais':st.fresh>=.5?'Encore frais':'Pas très frais',
  ...(id==='marc'?[['Rasé de près','Barbe naissante','Barbe de quelques jours','Grande barbe'][st.beard]]:[]),
  ['Coupe toute fraîche','Coupe nette','Cheveux qui poussent','Crinière'][st.hair]+(st.hr!==Infinity?` (${j(st.hr)})`:''),
  ['Carrure normale','Carrure affûtée','Carrure de héros'][st.fit]+` · ${st.sport} séance${st.sport>1?'s':''} en 14 j`];
}
function persoModal(who=S.me){
 const draw=()=>{
  const p=player(who),st=careState(p),a=p.allure||0,lv=allureLv(a),lo=ALLURE[lv-1]||0,hi=ALLURE[lv]||lo+500;
  const mine=who===S.me,today=dayStart(Date.now());
  $('#mbody').innerHTML=`<div class="perso"><h2 id="mt">${mine?'Mon perso':esc(nm(who))}</h2>
  <div class="seg">${Object.entries(MEMBERS).map(([id,m])=>`<button data-act="perso" data-id="${id}" aria-pressed="${id===who}">${esc(m.name)}</button>`).join('')}</div>
  <div class="bigav" style="--mc:${MEMBERS[who].color}"><canvas id="bigav" width="256" height="416" aria-label="Grand avatar de ${esc(nm(who))}"></canvas></div>
  <div class="allure"><b>Allure ${lv}</b><span class="bar"><i style="width:${Math.round(100*Math.min(1,(a-lo)/(hi-lo)))}%"></i></span><small>${a-lo} / ${hi-lo}</small></div>
  <p class="chips">${careLabel(who,st).map(t=>`<span>${esc(t)}</span>`).join('')}</p>
  <div class="forme${enForme(p)?' on':''}">${enForme(p)?`<b>⚡ En forme !</b> +20 % d’XP sur les quêtes de la maison jusqu’à ce soir.`:`<b>⚡ En forme : ${careToday(p)}/${FORME}</b> Encore ${FORME-careToday(p)} soin${FORME-careToday(p)>1?'s':''} aujourd’hui pour +20 % d’XP sur les quêtes de la maison.`}</div>
  <h3>Prendre soin de ${mine?'moi':esc(nm(who))}</h3><p class="note" style="margin:0 0 6px">Personnel : ça ne compte pas dans la répartition du foyer.</p>
  <div class="care">${careFor(who).map(c=>{const last=c.id==='pompes'||c.id==='marche'?(p.care?.[c.id]||0):(p.care?.[c.id]||0);const done=last>=today&&!c.multi;
   return`<button class="cq${done?' done':''}" data-act="care" data-id="${c.id}" data-who="${who}"><span class="ico">${c.ico}</span><span><b>${esc(c.n)}</b><small>${esc(c.d)}${last?` · ${esc(ago(last))}`:''}</small></span><em>+${c.a}</em></button>`}).join('')}</div></div>`;
  drawBig($('#bigav'),player(who).look,player(who).eq,MEMBERS[who].color,st,ITEMS);
 };
 openModal('');$('#modal').classList.add('tall');draw();S.refresh=draw;S.persoWho=who;
}
async function doCare(cid,who,el){
 const c=CARE.find(x=>x.id===cid);if(!c)return;
 if(S.mode==='db'&&!S.pOk){toast('Encore un instant, les profils se chargent.');return}
 const p=player(who),now=Date.now(),before=careState(p,now),lv0=allureLv(p.allure||0);
 const ct0=careToday(p,now);
 p.care={...(p.care||{})};p.care[cid]=now;
 if(cid==='pompes'||cid==='marche')p.care.sport=[...(p.care.sport||[]).filter(t=>now-t<30*DAY),now];
 p.allure=(p.allure||0)+c.a;
 try{await W.p(who,p)}catch(e){toast('Enregistrement impossible : '+(e&&e.code||'erreur'));return}
 const after=careState(p,now),cv=$('#bigav');
 const [x,y]=cv?originOf(cv):originOf(el);
 burst(x,y-40,2,['#ffd34d','#ffffff',MEMBERS[who].color,'#8fd3ff']);floatText(...originOf(el),`+${c.a} allure`,'#ff8fc6',18);buzz(18);
 if(cv){cv.classList.remove('glow');void cv.offsetWidth;cv.classList.add('glow')}
 const ch=[];if(after.beard<before.beard)ch.push('barbe nette');if(after.hair<before.hair)ch.push('coupe neuve');if(after.fresh>before.fresh)ch.push('tout frais');if(after.fit>before.fit)ch.push('carrure en hausse');
 const lv1=allureLv(p.allure);
 const formeOn=ct0<FORME&&careToday(p,now)>=FORME;
 if(formeOn)setTimeout(()=>{fireworks(2,['#ffd34d','#5fcf8a']);banner('En forme !','+20 % d’XP sur les quêtes de la maison jusqu’à ce soir','#5fcf8a')},lv1>lv0?3300:350);
 if(lv1>lv0)setTimeout(()=>{fireworks(3,['#ff8fc6','#ffd34d']);banner(`Allure ${lv1} !`,who===S.me?'Tu as la classe.':`${nm(who)} a la classe.`,'#ff8fc6')},350);
 else if(ch.length)toast(ch.join(', ')+' !');
}
function duel(per,since){
 const ids=Object.keys(MEMBERS),L=Object.values(S.logs).filter(l=>l.at>=since);
 const top=(arr,key)=>{const c={};arr.forEach(l=>{const k=key(l);if(k)c[k]=(c[k]||0)+1});const e=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];return e?{k:e[0],n:e[1]}:null};
 const st=ids.map(id=>{const p=player(id),mine=L.filter(l=>l.m===id);return{id,p,lv:levelOf(p.xp),mine,xp:mine.reduce((a,l)=>a+(Number(l.xp)||0),0),fav:top(mine,l=>l.t),cat:top(mine,l=>CATS[l.c]?l.c:'autre'),
  streak:streakAlive(p.streak.last)?p.streak.n:0}});
 const rows=[
  ['Niveau',s=>s.lv,1],['XP au total',s=>s.p.xp,1],[per==='w'?'XP sur 7 jours':'XP sur 30 jours',s=>s.xp,1],[per==='w'?'Quêtes sur 7 jours':'Quêtes sur 30 jours',s=>s.mine.length,1],
  ['Série en cours',s=>s.streak,1,' j'],['Meilleure série',s=>s.p.streak.best||0,1,' j'],['Badges et trophées',s=>s.p.badges.length,1],['Objets gagnés',s=>s.p.inv.length,1],['Coffres à ouvrir',s=>s.p.chests||0,0]];
 const row=([l,f,cmp,u=''])=>{const v=st.map(f),mx=Math.max(...v);return`<div class="drow"><b class="${cmp&&v[0]>v[1]?'win':''}">${v[0]}${u}</b><span>${l}</span><b class="${cmp&&v[1]>v[0]?'win':''}">${v[1]}${u}</b>
  <div class="dbar">${st.map((s,k)=>`<span style="justify-content:${k?'flex-start':'flex-end'}"><i style="width:${mx?100*v[k]/mx:0}%;background:${MEMBERS[s.id].color}"></i></span>`).join('')}</div></div>`};
 const fav=s=>`<div class="fav" style="border-color:${MEMBERS[s.id].color}"><small class="note">${esc(nm(s.id))} fait le plus</small><b>${s.fav?esc(s.fav.k):'—'}</b><small class="note">${s.fav?`${s.fav.n} fois`:'Rien sur la période'}${s.cat?` · surtout ${esc(CATS[s.cat.k][0].toLowerCase())}`:''}</small></div>`;
 return`<div class="duel"><div class="dhead">${st.map(s=>`<div><span class="avbox dav" data-fr="${s.id}"><canvas width="30" height="26" data-av="${s.id}"></canvas></span><b class="px">${esc(nm(s.id))}</b><small class="note">Niveau ${s.lv}</small></div>`).join('<span class="vs px">VS</span>')}</div>
 ${rows.map(row).join('')}<div class="favs">${st.map(fav).join('')}</div></div>`;
}
function statsModal(per='w'){
 const since=dayStart(Date.now())-(per==='w'?6:29)*DAY;
 const L=Object.values(S.logs).filter(l=>l.at>=since);
 const ids=Object.keys(MEMBERS),tot={};ids.forEach(i=>tot[i]={n:0,xp:0});
 const byC={};for(const l of L){if(!tot[l.m])continue;const w=SZ[l.sz]?.xp||Number(l.xp)||0;tot[l.m].n++;tot[l.m].xp+=w;const c=CATS[l.c]?l.c:'autre';byC[c]=byC[c]||{};byC[c][l.m]=(byC[c][l.m]||0)+w}
 const all=ids.reduce((a,i)=>a+tot[i].xp,0);
 const pc=i=>all?Math.round(100*tot[i].xp/all):0;
 const split=(o,sum)=>ids.map(i=>{const w=sum?100*(o[i]||0)/sum:0;return w?`<i style="width:${w}%;background:${MEMBERS[i].color}">${w>=18?Math.round(w)+' %':''}</i>`:''}).join('');
 const bal=all?Math.abs(pc(ids[0])-50):0;
 openModal(`<h2 id="mt">Répartition et duel</h2><div class="seg"><button data-act="per" data-id="w" aria-pressed="${per==='w'}">7 derniers jours</button><button data-act="per" data-id="m" aria-pressed="${per==='m'}">30 derniers jours</button></div>
 ${duel(per,since)}<h3>Répartition des charges</h3>
 ${all?`<p class="px" style="font-size:20px;margin:12px 0 0">${bal<=10?'Charge bien partagée':`${nm(pc(ids[0])>50?ids[0]:ids[1])} porte la plus grosse part`}</p>
 <div class="split">${split(Object.fromEntries(ids.map(i=>[i,tot[i].xp])),all)}</div>
 <div class="big">${ids.map(i=>`<div style="border-left:8px solid ${MEMBERS[i].color}"><span>${esc(nm(i))}</span><b>${tot[i].xp} XP</b><small class="note">${tot[i].n} quête${tot[i].n>1?'s':''}</small></div>`).join('')}</div>
 <h3>Par catégorie</h3>${Object.entries(byC).sort((a,b)=>Object.values(b[1]).reduce((x,y)=>x+y,0)-Object.values(a[1]).reduce((x,y)=>x+y,0)).map(([c,o])=>{const s=Object.values(o).reduce((x,y)=>x+y,0);return`<div class="crow"><span>${esc(CATS[c][0])}</span><div class="split">${split(o,s)}</div><span class="note">${s} XP</span></div>`}).join('')}
 <p class="note">La charge est mesurée en XP : une grande quête pèse plus qu’une petite.</p>`:'<p class="empty" style="margin-top:12px">Aucune quête validée sur cette période pour l’instant.</p>'}`);
 $('#mbody').querySelectorAll('[data-av]').forEach(c=>drawAvatar(c,player(c.dataset.av),c.dataset.av));
 $('#mbody').querySelectorAll('[data-fr]').forEach(e=>frameStyle(e,player(e.dataset.fr)));
}

/* ---------- événements ---------- */
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act,card=b.closest('[data-id]'),id=b.dataset.id||(card&&card.dataset.id);
 if(a==='do'){const q=S.quests[id];if(q&&isRec(q)&&q.last>=dayStart(Date.now())&&!isMulti(id,q)){questModal(id);return}hidePop();complete(id,b)}
 else if(a==='open'){hidePop();questModal(id)}
 else if(a==='domodal'){closeModal();complete(id,b,b.dataset.who)}
 else if(a==='edit')editModal(id);
 else if(a==='del')delModal(id);
 else if(a==='delok'){W.qdel(id).then(()=>{closeModal();toast('Quête supprimée.')}).catch(()=>toast('Suppression impossible.'))}
 else if(a==='close')closeModal();
 else if(a==='undo')undo();
 else if(a==='me'){S.me=id;ls.set('qm.me',id);closeModal();renderAll()}
 else if(a==='equip')equip(id);
 else if(a==='equip-close'){equip(id);closeModal()}
 else if(a==='open-chest')openChest();
 else if(a==='again')chestModal();
 else if(a==='per')statsModal(id);
 else if(a==='popclose')hidePop();
 else if(a==='signin'){signIn().catch(err=>{const ge=$('#gerr');if(ge)ge.textContent=err&&err.code==='auth/popup-blocked'?'La fenêtre de connexion a été bloquée : autorise les pop-ups pour ce site.':err&&err.code==='auth/popup-closed-by-user'?'':'Connexion impossible ('+(err&&err.code||'erreur')+').'})}
 else if(a==='signout'){closeModal();signOutUser()}
 else if(a==='demo'){ls.set('qm.demo','1');hideGate();startLocal()}
 else if(a==='leavedemo'){ls.set('qm.demo','0');location.reload()}
 else if(a==='iam')pickMember(id);
 else if(a==='vacend')endPause(Date.now());
 else if(a==='relog')relogModal(id);
 else if(a==='perso')persoModal(id);
 else if(a==='care')doCare(id,b.dataset.who,b);
 else if(a==='relogok')reassign(b.dataset.lid,id);
 else if(a==='fxmode'){ls.set('qm.fx',id);setMode(id);if(S.refresh)S.refresh();burst(...originOf(b),2)}
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-look]');if(b)setLook(b.dataset.look,b.dataset.v)});
$('#mx').addEventListener('click',closeModal);
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();hidePop()}});
$('#who').addEventListener('click',whoModal);
$('#addQ').addEventListener('click',()=>editModal(null));
$('#bProf').addEventListener('click',profModal);
$('#bPerso').addEventListener('click',()=>persoModal());
$('#bChest').addEventListener('click',chestModal);
$('#bStats').addEventListener('click',()=>statsModal('w'));
$('#bVac').addEventListener('click',vacModal);
$('#light').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b)return;S.light=b.dataset.l;$('#light').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));drawRoom()});

/* ================= SPRITES ================= */
const SKIN=['#ffe3cc','#f5c7a1','#d9a074','#a8704b','#6b4430'];
const HAIRC=['#3b2a20','#6e4b2e','#b9783f','#e6c36d','#2a2a35','#b5483d','#d8d8d8'];
const HAIRS={short:'Courts',long:'Longs',bun:'Chignon',curly:'Bouclés',buzz:'Très courts'};
const BODY=['....HHHHHH....','...HHHHHHHH...','..HHHHHHHHHH..','..HSSSSSSSSH..','..SSESSSSESS..','..SCSSSSSSCS..','..SSSSMMSSSS..','...SSSSSSSS...','....OOOOOO....','...OOOOOOOO...','..SOOOOOOOOS..','..SOOOOOOOOS..','...PPPPPPPP...','...PPP..PPP...','...BBB..BBB...'];
const HATS={
 h_bonnet:{y:-3,m:['......WW......','....cccccc....','...cccccccc...','..cccccccccc..','..WWWWWWWWWW..']},
 h_cap:{y:-2,m:['....cccccc....','...cccccccc...','..cccccccccc..','..ccccccccccdd']},
 h_chef:{y:-5,m:['...WWWWWWWW...','..WWWWWWWWWW..','..WWWWWWWWWW..','...WWWWWWWW...','...WWWWWWWW...','..gggggggggg..']},
 h_flowers:{y:0,m:['..pgygpgypgp..']},
 h_wizard:{y:-6,m:['.......c......','......cc......','......ccc.....','.....ccycc....','....ccccccc...','...ccccccccc..','.cccccccccccc.']},
 h_crown:{y:-3,m:['...y..yy..y...','...yyyyyyyy...','...yryyyyry...']}
};
const PETS={
 p_cat:{p:{o:'#f0954a',w:'#fff3e0',e:'#2b2540',n:'#ff8fa3'},m:['.o.....o..','.oo...oo..','.ooooooo..','.oeooeoo..','.oownwoo.o','..ooooo..o','..o.o.oooo']},
 p_dog:{p:{o:'#c08a5a',d:'#7a5236',e:'#2b2540',n:'#2b2540'},m:['.dooooood.','ddooooooodd','dooeoooeod','.oooonoooo.','..ooooooo.','..oo...oo.']},
 p_bunny:{p:{o:'#ffffff',k:'#ffb3c6',e:'#2b2540'},m:['..o..o....','..ok.ko...','..ok.ko...','.ooooooo..','.oeoooeo..','.ookkkoo..','..ooooo...']},
 p_fox:{p:{o:'#ff8a3d',w:'#fff6ea',e:'#2b2540',k:'#3b2a20'},m:['.o.....o..','.oo...oo..','.ooooooo..','.oeooeoo..','.wwwkwww.o','..wwwww.oo','..o.o.oow.']},
 p_axo:{p:{o:'#ffb3d1',f:'#ff6fa8',e:'#2b2540'},m:['f.......f.','fooooooof.','.oeoooeo..','fooooooof.','..oooooo..','..o.o..oo.']},
 p_dragon:{p:{o:'#5fcf8a',w:'#3f9e66',y:'#ffd76a',e:'#2b2540'},m:['.w.o..o...','ww.oooo...','wwooeoeo..','.wooooooo.','..oyyyoo.o','..oyyyooo.','..o.o..o..']}
};
function drawPix(ctx,pix,outline='#2b2540'){
 const set=new Map(pix.map(([x,y,c])=>[x+','+y,c]));
 ctx.fillStyle=outline;
 for(const k of set.keys()){const[x,y]=k.split(',').map(Number);for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(!set.has((x+dx)+','+(y+dy)))ctx.fillRect(x+dx,y+dy,1,1)}
 for(const[k,c]of set){const[x,y]=k.split(',').map(Number);ctx.fillStyle=c;ctx.fillRect(x,y,1,1)}
}
function drawAvatar(cv,p,id){
 const ctx=cv.getContext('2d');ctx.clearRect(0,0,cv.width,cv.height);
 const L=p.look||{},eq=p.eq||{},it=i=>ITEMS.find(x=>x.id===i);
 const sk=SKIN[L.skin??1]||SKIN[1],hc=HAIRC[L.hc??0]||HAIRC[0],out=it(eq.outfit),hat=it(eq.hat);
 const oc=out&&out.id!=='o_cape'?out.c:(MEMBERS[id]?.color||'#ff7a59');
 const pc=out&&out.id==='o_overall'?out.c:'#4a4e69';
 const ox=1,oy=10,pix=[],put=(x,y,c)=>pix.push([ox+x,oy+y,c]);
 const style=L.hair||'short';
 BODY.forEach((row,y)=>[...row].forEach((ch,x)=>{
  let c=null;
  if(ch==='H')c=style==='buzz'&&y===0?null:hc;
  else if(ch==='S')c=sk;else if(ch==='E')c='#2b2540';else if(ch==='C')c='#ff9aa2';else if(ch==='M')c='#c4505a';
  else if(ch==='O'){c=oc;if(out&&out.id==='o_marin')c=y%2?out.c2:out.c;if(out&&out.id==='o_gold'&&x===5&&y===9)c='#fff3b0'}
  else if(ch==='P')c=pc;else if(ch==='B')c='#3b2f2f';
  if(c)put(x,y,c);
 }));
 if(style==='buzz'){pix.splice(0,pix.length,...pix.filter(([x,y,c])=>!(y===oy+1&&c===hc&&(x===ox+3||x===ox+10))))}
 if(style==='long'){for(let y=2;y<=10;y++){put(1,y,hc);put(12,y,hc)}for(let y=3;y<=5;y++){put(2,y,hc);put(11,y,hc)}}
 if(style==='bun'){for(let x=5;x<=8;x++){put(x,-1,hc);put(x,-2,hc)}}
 if(style==='curly'){for(let y=1;y<=6;y++){put(1,y,hc);put(12,y,hc)}[3,5,7,9].forEach(x=>put(x,-1,hc))}
 if(out&&out.id==='o_cape'){for(let y=8;y<=13;y++){put(1,y,out.c);put(12,y,out.c)}}
 if(hat&&HATS[hat.id]){const H=HATS[hat.id];H.m.forEach((row,r)=>[...row].forEach((ch,x)=>{const c={c:hat.c,W:'#ffffff',g:'#d7d0c6',d:'#2c5f9e',y:'#ffc94a',r:'#e0405a',p:'#ff8fb8',G:'#6fbf73'}[ch];if(c&&ch!=='.')put(x,H.y+r,ch==='g'&&hat.id==='h_flowers'?'#6fbf73':c)}))}
 drawPix(ctx,pix);
 const pet=PETS[eq.pet];
 if(pet){const pp=[];pet.m.forEach((row,y)=>[...row].forEach((ch,x)=>{const c=pet.p[ch];if(c)pp.push([18+x,18+y,c])}));drawPix(ctx,pp)}
}
function drawChest(cv,open,glow){
 const ctx=cv.getContext('2d');ctx.clearRect(0,0,32,24);
 if(open&&glow){ctx.fillStyle=glow;ctx.globalAlpha=.35;ctx.fillRect(6,0,20,12);ctx.globalAlpha=1}
 const pix=[];const R=(x0,y0,w,h,c)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)pix.push([x,y,c])};
 R(6,12,20,9,'#b0703a');R(6,12,20,2,'#8a5228');R(6,18,20,1,'#8a5228');R(14,11,4,6,'#ffc94a');R(15,13,2,2,'#7a4a1a');
 if(open){R(7,5,18,4,'#c98446');R(7,5,18,1,'#ffc94a')}else{R(6,6,20,6,'#c98446');R(6,6,20,1,'#e0a060');R(6,9,20,1,'#8a5228')}
 R(6,12,2,9,'#ffc94a');R(24,12,2,9,'#ffc94a');
 drawPix(ctx,pix);
 if(open){ctx.fillStyle='#fff6c8';[[12,2],[19,1],[16,4],[22,3]].forEach(([x,y])=>ctx.fillRect(x,y,1,1))}
}

/* ================= LA PIÈCE ================= */
const CW=256,CH=212,RW=13,RD=11,RH=6.4,OX=118,OY=82;
const cv=$('#cv'),g=cv.getContext('2d'),IM=g.createImageData(CW,CH),PX=IM.data,IDS=new Uint8Array(CW*CH);
const HC={},hx=h=>HC[h]||(HC[h]=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
const K=c=>typeof c==='string'?hx(c):c;
const sh=(c,f)=>{c=K(c);return f>=0?c.map(v=>v+(255-v)*f|0):c.map(v=>v*(1+f)|0)};
const mix=(a,b,t)=>{a=K(a);b=K(b);return a.map((v,i)=>v+(b[i]-v)*t|0)};
const P=(x,y,z=0)=>[OX+(x-y)*10,OY+(x+y)*5-z*11];
const OBJ=[null,
 {k:'cuisine',n:'Cuisine',z:['vaisselle']},{k:'frigo',n:'Frigo',z:['frigo','courses']},{k:'lave',n:'Machine à laver',z:['linge']},
 {k:'canape',n:'Canapé',z:['linge']},{k:'table',n:'Table',z:['vaisselle']},{k:'sapin',n:'Sapin',z:['sapin']},
 {k:'plante',n:'Plante',z:['plantes']},{k:'buffet',n:'Buffet',z:['buffet']},{k:'porte',n:'Entrée',z:['creche']},
 {k:'sol',n:'Sol',z:['sol','jouets']},{k:'sechoir',n:'Séchoir',z:['linge']},{k:'poubelles',n:'Poubelles',z:['poubelles']},
 {k:'etagere',n:'Étagères',z:['jouets']},{k:'fenetre',n:'Baie vitrée',z:[]}];
const I=Object.fromEntries(OBJ.map((o,i)=>o&&[o.k,i]).filter(Boolean));

function pt(x,y,c,a=1,id=0){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=CW||y>=CH)return;const i=y*CW+x,j=i*4;
 if(a>=1||!PX[j+3]){PX[j]=c[0];PX[j+1]=c[1];PX[j+2]=c[2];PX[j+3]=a>=1?255:Math.max(PX[j+3],a*255)}
 else{PX[j]+=(c[0]-PX[j])*a;PX[j+1]+=(c[1]-PX[j+1])*a;PX[j+2]+=(c[2]-PX[j+2])*a}
 if(id)IDS[i]=id}
function poly(ps,c,a=1,id=0){c=K(c);let y0=1e9,y1=-1e9;for(const p of ps){if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1]}
 y0=Math.max(0,Math.floor(y0));y1=Math.min(CH-1,Math.ceil(y1));const n=ps.length;
 for(let y=y0;y<=y1;y++){const yc=y+.5,xs=[];for(let i=0;i<n;i++){const A=ps[i],B=ps[(i+1)%n];if((A[1]<=yc)!==(B[1]<=yc))xs.push(A[0]+(yc-A[1])/(B[1]-A[1])*(B[0]-A[0]))}
  xs.sort((p,q)=>p-q);for(let k=0;k+1<xs.length;k+=2){const xa=Math.max(0,Math.round(xs[k])),xb=Math.min(CW,Math.round(xs[k+1]));for(let x=xa;x<xb;x++)pt(x,y,c,a,id)}}}
function ln(A,B,c,a=1,id=0){c=K(c);let x0=Math.round(A[0]),y0=Math.round(A[1]);const x1=Math.round(B[0]),y1=Math.round(B[1]);
 const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;
 for(let k=0;k<600;k++){pt(x0,y0,c,a,id);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}
function el(cx,cy,rx,ry,c,a=1,id=0){c=K(c);for(let y=Math.ceil(cy-ry-.5);y<=cy+ry;y++){const v=(y+.5-cy)/ry,t=1-v*v;if(t<0)continue;const w=rx*Math.sqrt(t);for(let x=Math.round(cx-w);x<Math.round(cx+w);x++)pt(x,y,c,a,id)}}
function rect(x,y,w,h,c,a=1,id=0){c=K(c);for(let j=0;j<h;j++)for(let i=0;i<w;i++)pt(x+i,y+j,c,a,id)}
function box(x,y,z,w,d,h,c,id=0,o={}){
 const T=o.t?K(o.t):sh(c,.14),L=o.l?K(o.l):K(c),R=o.r?K(o.r):sh(c,-.13);
 poly([P(x,y+d,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x,y+d,z+h)],L,1,id);
 poly([P(x+w,y,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x+w,y,z+h)],R,1,id);
 poly([P(x,y,z+h),P(x+w,y,z+h),P(x+w,y+d,z+h),P(x,y+d,z+h)],T,1,id);
 if(o.e!==0){const E=o.e?K(o.e):sh(c,-.38);const s=[P(x,y,z+h),P(x+w,y,z+h),P(x+w,y,z),P(x+w,y+d,z),P(x,y+d,z),P(x,y+d,z+h)];
  for(let i=0;i<6;i++)ln(s[i],s[(i+1)%6],E,1,id);const hl=sh(c,.45);ln(P(x+w,y+d,z+h),P(x,y+d,z+h),hl,.6,id);ln(P(x+w,y+d,z+h),P(x+w,y,z+h),hl,.6,id)}}
const fx=(x,y0,y1,z0,z1,c,a=1,id=0)=>poly([P(x,y0,z0),P(x,y1,z0),P(x,y1,z1),P(x,y0,z1)],c,a,id);
const fy=(y,x0,x1,z0,z1,c,a=1,id=0)=>poly([P(x0,y,z0),P(x1,y,z0),P(x1,y,z1),P(x0,y,z1)],c,a,id);
const fz=(z,x0,y0,x1,y1,c,a=1,id=0)=>poly([P(x0,y0,z),P(x1,y0,z),P(x1,y1,z),P(x0,y1,z)],c,a,id);
function blob(x,y,z,cols,id,s=1){const b=P(x,y,z);cols.forEach((c,i)=>{const dx=[0,4,-4,2,-2,5][i%6]*s,dy=[0,-1,1,-3,-2,1][i%6]*s;el(b[0]+dx,b[1]+dy,4.5*s,2.6*s,sh(c,-.25),1,id);el(b[0]+dx,b[1]+dy-1,4*s,2.2*s,c,1,id)})}

function tree(x,y,f,id,lightsOn){
 const b=P(x,y,0);el(b[0],b[1],12,5,'#d9b65a',1,id);el(b[0],b[1]-1,10,4,'#ecd27e',1,id);
 rect(b[0]-1,b[1]-6,3,5,'#6b4a2f',1,id);
 const h=46;
 for(let r=0;r<h;r++){const yy=b[1]-6-r,rr=r%12,wd=Math.max(0,Math.round((h-r)*.3+(11-rr)*.42-1));
  for(let k=-wd;k<=wd;k++){const c=k<-wd*.35?'#3d8a5a':k>wd*.4?'#22603e':'#2d7149';pt(b[0]+k,yy,K(c),1,id)}
  if(rr===0&&wd>2){pt(b[0]-wd,yy,K('#5aa877'),1,id)}}
 const orn=[[-7,-12,'#e0405a'],[6,-16,'#ffc94a'],[-3,-22,'#4f8fff'],[4,-27,'#e0405a'],[-5,-31,'#ffc94a'],[2,-37,'#e0405a'],[-9,-8,'#ffc94a'],[9,-9,'#4f8fff'],[0,-16,'#e0405a']];
 orn.forEach(([dx,dy,c])=>{rect(b[0]+dx,b[1]+dy,2,2,c,1,id);pt(b[0]+dx,b[1]+dy,K('#ffffff'),.7,id)});
 const lights=[[-6,-18],[5,-21],[-2,-29],[3,-33],[-8,-14],[7,-13],[0,-40],[-4,-38],[8,-5],[-10,-4]];
 lights.forEach(([dx,dy],i)=>{const on=lightsOn&&((i+f)%3!==0);pt(b[0]+dx,b[1]+dy,K(on?'#fff2a8':'#c98d3a'),1,id)});
 const t=b[1]-6-h;rect(b[0]-1,t-3,3,3,'#ffd34a',1,id);pt(b[0],t-4,K('#ffd34a'),1,id);pt(b[0]-2,t-2,K('#ffd34a'),1,id);pt(b[0]+2,t-2,K('#ffd34a'),1,id);
}
function plant(x,y,z,w,f,id){
 const b=P(x,y,z);
 rect(b[0]-4,b[1]-6,9,6,'#f4efe8',1,id);rect(b[0]-4,b[1]-6,9,1,'#ffffff',1,id);rect(b[0]+3,b[1]-6,2,6,'#d9d2c6',1,id);
 const gA=mix('#5fb86a','#c9a24a',w),gB=mix('#3c8f4f','#a77c34',w);
 for(let i=0;i<11;i++){const a=-Math.PI*.15-Math.PI*.7*(i/10),len=10+(i%3)*3;
  const tx=b[0]+Math.cos(a)*len*(1+w*.15),ty=b[1]-6+Math.sin(a)*len*(1-w*.55)+w*5;
  ln([b[0],b[1]-6],[tx,ty],sh(gB,-.15),1,id);
  el(tx,ty,3,1.6,i%2?gA:gB,1,id);pt(tx-1,ty-1,sh(gA,.35),1,id)}
 if(w>.55){[[-9,3],[8,4]].forEach(([dx,dy])=>el(b[0]+dx,b[1]+dy,2,1,'#b58a3c',1,id))}
}
function heart(x,y,c){const m=['.X.X.','XXXXX','.XXX.','..X..'],C=K(c),Wh=K('#ffffff');
 m.forEach((r,j)=>[...r].forEach((ch,i)=>{if(ch==='X'){for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])pt(x+i+dx,y+j+dy,Wh)}}));
 m.forEach((r,j)=>[...r].forEach((ch,i)=>{if(ch==='X')pt(x+i,y+j,C)}))}
function star(x,y,f){const s=(f%4)<2?1:2,c=K('#fff8c0');pt(x,y,c);for(let k=1;k<=s;k++){pt(x+k,y,c,.9);pt(x-k,y,c,.9);pt(x,y+k,c,.9);pt(x,y-k,c,.9)}}

function scene(D,f,hr,hov,marks){
 PX.fill(0);IDS.fill(0);
 const night=hr<7||hr>=20,eve=hr>=17&&hr<20,morn=hr>=7&&hr<10;
 const d=k=>D[k]||0;
 /* murs */
 box(-.45,0,-.6,.45,RD,RH+.6,'#ffffff',0,{t:'#ddd2c3',l:'#d2c6b6',r:'#f1ece3',e:0});
 box(-.45,-.45,-.6,RW+.45,.45,RH+.6,'#ffffff',0,{t:'#ddd2c3',l:'#fbf8f3',r:'#d2c6b6',e:0});
 ln(P(0,0,.18),P(0,RD,.18),'#e5dccf');ln(P(0,0,.18),P(RW,0,.18),'#ebe3d7');
 /* sol */
 box(0,0,-.6,RW,RD,.6,'#d99a5b',I.sol,{t:'#e0a464',l:'#b97c48',r:'#a56b3e',e:0});
 for(let r=0,y=0;y<RD;r++,y+=.55){ln(P(0,y,0),P(RW,y,0),'#c98b52',1,I.sol);for(let x=(r*1.7)%2.6;x<RW;x+=2.6)ln(P(x,y,0),P(x,y+.55,0),'#c98b52',1,I.sol)}
 for(let k=0;k<46;k++){const x=(k*3.7)%(RW-1),y=(k*2.3)%RD+.27;ln(P(x,y,0),P(x+.5,y,0),'#ebb878',1,I.sol)}
 fz(0,0,0,2.9,3.6,'#dadee2',1,I.sol);for(let t=0;t<=2.9;t+=.58)ln(P(t,0,0),P(t,3.6,0),'#c4c9cf',1,I.sol);for(let t=0;t<=3.6;t+=.6)ln(P(0,t,0),P(2.9,t,0),'#c4c9cf',1,I.sol);
 if(d('sol')>0)fz(0,0,0,RW,RD,'#9c917c',d('sol')*.2,I.sol);
 if(d('sol')>.5){for(let k=0;k<6;k++){const a=P(2.6+k*.55,3.4+k*.62,0);el(a[0],a[1],1.6,.8,'#7a6650',.3,I.sol);el(a[0]+3,a[1]+1,1.6,.8,'#7a6650',.3,I.sol)}}
 if(!night){const sc=eve?'#ffc07e':morn?'#ffe0c6':'#fff4cf',al=eve?.34:.3,len=eve||morn?4.4:3.1,sk=eve?-1.7:-1;
  for(const[a,b]of[[6.5,7.58],[7.82,8.9]])poly([P(.1,a,0),P(.1,b,0),P(len,b+sk,0),P(len,a+sk,0)],sc,al,I.sol)}
 /* mur gauche : crédence, fenêtre */
 fx(.01,0,3.45,1.55,3.4,'#eef4f6');for(let z=1.85;z<3.4;z+=.3)ln(P(.01,0,z),P(.01,3.45,z),'#d6dfe4');
 const sky=night?'#2d3768':eve?'#ffb987':morn?'#ffd9c6':'#bfe4ff';
 fx(.01,6.25,9.15,.1,5.35,'#ffffff',1,I.fenetre);fx(.02,6.4,9,.25,5.2,sky,1,I.fenetre);
 fx(.025,6.4,9,.25,4.1,night?'#4a4560':'#efe2c8',1,I.fenetre);
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){const y=6.6+i*.6,z=1.9+j*1.05;fx(.03,y,y+.32,z,z+.68,night?((i+j)%2?'#ffd77a':'#3a3550'):'#8a9bb0',1,I.fenetre);if(!night)fx(.031,y,y+.32,z+.55,z+.68,'#ffffff',.6,I.fenetre)}
 fx(.03,6.4,9,4.1,4.3,night?'#3a3550':'#a7b0bb',1,I.fenetre);
 if(!night&&!eve){const c=P(.03,8.3,4.85);el(c[0],c[1],6,2,'#ffffff',.9,I.fenetre);el(c[0]+4,c[1]-1,4,2,'#ffffff',.9,I.fenetre)}
 fx(.04,7.62,7.78,.25,5.2,'#ffffff',1,I.fenetre);
 ln(P(.05,6.4,1.6),P(.05,9,1.6),'#3b3946',1,I.fenetre);for(let y=6.55;y<9;y+=.22)ln(P(.05,y,.25),P(.05,y,1.6),'#3b3946',1,I.fenetre);
 fx(.06,6,6.45,.15,5.45,'#f1e3cc',1,I.fenetre);fx(.06,8.95,9.4,.15,5.45,'#f1e3cc',1,I.fenetre);
 ln(P(.07,6.22,.15),P(.07,6.22,5.45),'#e2cfb1',1,I.fenetre);ln(P(.07,9.17,.15),P(.07,9.17,5.45),'#e2cfb1',1,I.fenetre);
 /* mur droit : graffiti, porte, affiches */
 fy(.02,5.5,8.4,2.25,5.25,'#7a5a3e',1,I.buffet);fy(.025,5.58,8.32,2.33,5.17,'#f6cfc4',1,I.buffet);
 const gc=(r,c)=>{const ps=[];for(let k=0;k<22;k++){const t=k/22*Math.PI*2;ps.push(P(6.95+Math.cos(t)*r,.03,3.75+Math.sin(t)*r*.95))}poly(ps,c,1,I.buffet)};
 gc(1.15,'#23232b');gc(.92,'#8fd0f0');gc(.55,'#23232b');gc(.36,'#f6cfc4');
 poly([P(6.95,.035,3.75),P(8.3,.035,3.85),P(8.3,.035,5.1),P(7.75,.035,5.1)],'#f6cfc4',1,I.buffet);
 fy(.036,6.98,8.12,3.42,3.98,'#23232b',1,I.buffet);fy(.037,7.06,8.04,3.52,3.88,'#8fd0f0',1,I.buffet);
 fy(.02,8.85,10.05,0,4.55,'#ffffff',1,I.porte);fy(.03,9,9.9,0,4.4,'#f2ece3',1,I.porte);
 const hd=P(9.15,.04,2.1);rect(hd[0]-1,hd[1],3,1,'#b39a6a',1,I.porte);
 const wr=P(9.45,.04,3.3);el(wr[0],wr[1],4,4,'#3f7a4a',1,I.porte);el(wr[0],wr[1],2,2,'#f2ece3',1,I.porte);[[-3,0],[2,-3],[3,2],[-1,3]].forEach(([dx,dy])=>pt(wr[0]+dx,wr[1]+dy,K('#e0405a'),1,I.porte));
 [[10.35,1],[11.65,2]].forEach(([a,s])=>{fy(.02,a,a+.95,2.55,4.45,'#2b2a33',1,I.canape);fy(.03,a+.07,a+.88,2.63,4.37,s===1?'#9ad1e6':'#f7d08a',1,I.canape);
  for(let k=0;k<7;k++){const x=a+.12+k*.1,hh=.3+((k*7+s*3)%5)*.13;fy(.035,x,x+.09,2.78,2.78+hh,['#e9774f','#f2c14e','#6fb07f','#ffffff','#5b7fd1'][(k+s)%5],1,I.canape)}
  fy(.035,a+.1,a+.85,2.66,2.78,'#4b88c9',1,I.canape)});
 /* cuisine */
 box(0,.15,3.45,.62,3.1,1.55,'#ffffff',I.cuisine,{e:'#d9d4cc'});for(const y of[1.15,2.15])ln(P(.62,y,3.5),P(.62,y,4.95),'#e2ddd5',1,I.cuisine);
 box(0,1.85,3,.72,1,.38,'#cdd3da',I.cuisine,{e:'#a9b0b8'});
 box(0,0,0,1.15,3.45,1.55,'#ffffff',I.cuisine,{t:'#d9b98d',e:'#cfc6b8'});
 ln(P(1.15,0,.95),P(1.15,3.45,.95),'#e3ddd3',1,I.cuisine);for(const y of[.9,1.8,2.7])ln(P(1.15,y,.1),P(1.15,y,1.45),'#e3ddd3',1,I.cuisine);
 for(const y of[.45,1.35,2.25,3.1]){const h=P(1.16,y,1.3);rect(h[0],h[1],2,1,'#9aa1aa',1,I.cuisine)}
 fz(1.56,.15,1.85,.95,2.85,'#2c2c33',1,I.cuisine);for(const[x,y]of[[.4,2.1],[.7,2.6]]){const c=P(x,y,1.56);el(c[0],c[1],3,1.5,'#55555f',1,I.cuisine)}
 fz(1.56,.2,.35,.95,1.35,'#b8c1ca',1,I.cuisine);fz(1.56,.3,.45,.85,1.25,'#97a2ae',1,I.cuisine);
 ln(P(.1,.85,1.56),P(.1,.85,2.05),'#9aa1aa',1,I.cuisine);ln(P(.1,.85,2.05),P(.35,.85,2.05),'#9aa1aa',1,I.cuisine);
 box(.15,3.05,1.55,.25,.25,.42,'#6fb07f',I.cuisine,{e:0});
 if(d('vaisselle')>.35){for(let k=0;k<3+Math.round(d('vaisselle')*3);k++){const c=P(.55,.8,1.6+k*.12);el(c[0],c[1],4,1.6,k%2?'#ffffff':'#e6eef5',1,I.cuisine);pt(c[0]-4,c[1],K('#8fb6d8'),1,I.cuisine)}
  box(.5,2.9,1.55,.2,.2,.3,'#ff9f6b',I.cuisine,{e:0});box(.25,3.15,1.97,.2,.2,.25,'#7fb8ff',I.cuisine,{e:0})}
 if(d('vaisselle')>.6){box(.35,2.25,1.56,.45,.45,.35,'#7a7f88',I.cuisine,{e:'#55585f'})}
 /* étagère micro-ondes, cubes noirs, Kallax */
 box(0,3.6,0,.95,1.05,2.7,'#ffffff',I.etagere,{e:'#d9d4cc'});for(const z of[.9,1.8])ln(P(.95,3.6,z),P(.95,4.65,z),'#e3ddd3',1,I.etagere);
 box(.1,3.75,.95,.35,.3,.45,'#cfe5ff',I.etagere,{e:0});box(.1,4.15,.95,.35,.3,.45,'#cfe5ff',I.etagere,{e:0});box(.15,3.8,1.85,.3,.8,.3,'#f4d6a0',I.etagere,{e:0});
 box(.06,3.66,2.7,.8,.92,.68,'#e6e8eb',I.cuisine,{e:'#b2b7bd'});fx(.861,3.76,4.3,2.82,3.28,'#3c414a',1,I.cuisine);
 box(.2,3.85,3.38,.5,.5,.25,'#e9773f',I.cuisine,{e:0});
 box(0,4.85,0,.95,1.35,1.75,'#3e3633',I.etagere,{e:'#241f1d'});
 for(const[y,z]of[[4.92,.08],[5.55,.08],[4.92,.92],[5.55,.92]]){fx(.951,y,y+.58,z,z+.75,'#c99a5a',1,I.etagere);for(let k=1;k<4;k++)ln(P(.952,y,z+k*.19),P(.952,y+.58,z+k*.19),'#a97c43',1,I.etagere)}
 box(.08,4.92,1.75,.8,1.2,.5,'#bfe0b5',I.etagere,{e:'#8fb586'});
 plant(.48,5.52,2.25,d('plantes'),f,I.plante);
 box(0,9.4,0,1,1.6,2.45,'#ffffff',I.etagere,{e:'#d9d4cc'});
 ln(P(1,10.2,0),P(1,10.2,2.45),'#e3ddd3',1,I.etagere);for(const z of[.82,1.64])ln(P(1,9.4,z),P(1,11,z),'#e3ddd3',1,I.etagere);
 fx(1.001,9.47,10.13,.06,.76,'#eeeeee',1,I.etagere);fx(1.001,10.27,10.93,.06,.76,'#eeeeee',1,I.etagere);fx(1.001,9.47,10.13,.88,1.58,'#eeeeee',1,I.etagere);
 for(let k=0;k<6;k++)fx(1.002,10.3+k*.1,10.38+k*.1,.9,1.35+(k%3)*.08,['#e0405a','#4f8fd8','#ffc94a','#5fae7a','#b26bff','#ff9f6b'][k],1,I.etagere);
 fx(1.002,9.5,10.1,1.7,2.35,'#e8484f',1,I.etagere);fx(1.003,9.6,10.0,1.8,2.25,'#ffd6d6',1,I.etagere);
 box(.15,10.25,2.45,.15,.65,.6,'#2b2a33',I.etagere,{e:0});fx(.301,10.3,10.85,2.5,3,'#ffb3c6',1,I.etagere);
 /* frigo, machine, buffet, canapé */
 box(1.25,0,0,1.05,1,3.75,'#ccd2d9',I.frigo,{e:'#9aa2ab'});ln(P(1.25,1,2.35),P(2.3,1,2.35),'#9aa2ab',1,I.frigo);ln(P(1.38,1.01,2.5),P(1.38,1.01,3.05),'#7d858e',1,I.frigo);ln(P(1.38,1.01,1.6),P(1.38,1.01,2.1),'#7d858e',1,I.frigo);
 for(let k=0;k<9;k++){const m=P(1.55+(k%3)*.25,1.01,2.6+Math.floor(k/3)*.38);rect(m[0],m[1],2,2,['#e0405a','#ffc94a','#4f8fff','#5fae7a','#ff9fc6'][k%5],1,I.frigo)}
 fy(1.01,1.5,2.1,1.0,1.9,'#ffffff',.9,I.frigo);
 if(d('frigo')>.3){const s=P(1.8,1.05,2.9);for(let k=0;k<3;k++)for(let q=0;q<7;q++)pt(s[0]-4+k*4+Math.round(Math.sin((q+f)*.9+k)*1.4),s[1]-q*2-((f+k)%3),K('#8bd17c'),.85,I.frigo)}
 box(2.4,0,0,1.5,1,1.55,'#ffffff',I.lave,{t:'#d9b98d',e:'#cfc6b8'});
 const wc=P(3.15,1,.75);el(wc[0],wc[1],5,5,'#c7ccd2',1,I.lave);el(wc[0],wc[1],3.4,3.4,'#7fa7c9',1,I.lave);pt(wc[0]-1,wc[1]-2,K('#e3f1ff'),1,I.lave);
 box(2.6,.2,1.55,.2,.2,.45,'#ff8fa3',I.lave,{e:0});box(2.95,.15,1.55,.3,.3,.3,'#ffffff',I.lave,{e:0});
 box(5.3,0,0,3.3,.85,1.9,'#ffffff',I.buffet,{e:'#d6d0c6'});
 for(let x=5.42;x<8.6;x+=.14)ln(P(x,.851,.12),P(x,.851,1.8),'#f0ece5',1,I.buffet);for(const x of[6.12,6.95,7.77])ln(P(x,.852,.05),P(x,.852,1.9),'#d6d0c6',1,I.buffet);
 const u=d('buffet');
 box(8.0,.25,1.9,.2,.2,.4,'#ffffff',I.buffet,{e:'#d6d0c6'});{const v=P(8.1,.35,2.35);el(v[0],v[1]-2,3,2,'#5fae7a',1,I.buffet)}
 if(u>.1){box(5.45,.2,1.9,.65,.5,.18,'#f4f1ea',I.buffet,{e:'#cfc8bb'});box(5.5,.25,2.08,.55,.4,.12,'#e9f0ff',I.buffet,{e:0})}
 if(u>.3){box(6.3,.15,1.9,.6,.4,.55,'#f0d34a',I.buffet,{e:'#c8a92c'});blob(7.3,.4,2.0,['#c8323c','#e0405a','#a8222c'],I.buffet,.8)}
 if(u>.5){box(7.55,.2,1.9,.4,.4,.35,'#d7b98c',I.buffet,{e:'#a88b5f'});const t=P(5.9,.55,2.1);el(t[0],t[1],3,3,'#b07a4a',1,I.buffet);el(t[0],t[1]-4,2.4,2.2,'#b07a4a',1,I.buffet)}
 box(10.15,.05,0,2.8,1.4,.8,'#717986',I.canape,{e:'#4f5560'});box(10.15,.05,.8,2.8,.45,1,'#68707c',I.canape,{e:'#4f5560'});
 box(10.15,.5,.8,.35,.95,.45,'#68707c',I.canape,{e:'#4f5560'});box(12.6,.5,.8,.35,.95,.45,'#68707c',I.canape,{e:'#4f5560'});
 ln(P(11.55,.5,.8),P(11.55,1.45,.8),'#5d646f',1,I.canape);
 box(10.6,.5,.8,.55,.22,.55,'#efe3cf',I.canape,{e:'#cbbfa9'});box(12,.5,.8,.5,.22,.5,'#e7d9c0',I.canape,{e:'#cbbfa9'});
 const l=d('linge');
 if(l>.15)blob(10.9,1.0,1.0,['#4f7fd8','#3c66b8','#5b8ee6'],I.canape);
 if(l>.35)blob(11.9,.95,.95,['#f4a6b8','#ffd0dc'],I.canape,.8);
 /* objets au sol, triés par profondeur */
 const items=[];const add=(dp,fn)=>items.push([dp,fn]);
 add(3.9,()=>{const c='#e6cfa4';for(const[dx,dy]of[[0,0],[.75,0]])box(2.7+dx,1.25+dy,0,.08,.08,2,c,I.cuisine,{e:0});
  box(2.7,1.25,.9,.83,.83,.1,c,I.cuisine,{e:'#c4a777'});box(2.7,1.25,.35,.83,.83,.08,c,I.cuisine,{e:0});
  for(const[dx,dy]of[[0,.75],[.75,.75]])box(2.7+dx,1.25+dy,0,.08,.08,2,c,I.cuisine,{e:0});fy(2.08,2.72,3.53,1.25,1.75,'#9fd3c7',1,I.cuisine)});
 if(d('courses')>.4)add(3.0,()=>{box(1.45,1.35,0,.5,.35,.75,'#c9a271',I.frigo,{e:'#9c7a4f'});fy(1.71,1.55,1.85,.3,.55,'#ffffff',.8,I.frigo)});
 add(6.6,()=>{box(4.3,1.55,0,.6,.6,RH,'#ffffff',0,{e:'#ddd6cb',r:'#efe9e0'});box(4.22,2.15,1.5,.76,.5,.1,'#d7b98c',0,{e:'#b89a6e'});
  box(4.32,2.2,1.6,.28,.35,.5,'#3a3a40',I.cuisine,{e:0});box(4.66,2.25,1.6,.22,.22,.4,'#4fae7b',I.cuisine,{e:0});
  const m=P(4.9,1.8,3.6);rect(m[0]-3,m[1],6,8,'#2b2a33',1,0);rect(m[0]-2,m[1]+1,4,6,'#4a5a7a',1,0)});
 add(7.4,()=>{const b=d('poubelles');box(4.3,2.75,0,.6,.45,1.25,'#b8c0c8',I.poubelles,{e:'#8a929b'});
  const b0=P(3.8,3.25,0),b1=P(3.8,3.25,1);rect(b0[0]-4,b1[1],8,b0[1]-b1[1],'#c3cad1',1,I.poubelles);rect(b0[0]+2,b1[1],2,b0[1]-b1[1],'#a9b1ba',1,I.poubelles);el(b0[0],b0[1],4,2,'#a7afb8',1,I.poubelles);el(b1[0],b1[1],4,2,'#e2e6ea',1,I.poubelles);
  if(b>.3){const t=P(4.6,2.95,1.3);el(t[0],t[1]-2,5,3.5,'#2f3036',1,I.poubelles);pt(t[0],t[1]-6,K('#ffc94a'),1,I.poubelles);el(b1[0],b1[1]-2,4,2.5,'#3a3b42',1,I.poubelles)}
  if(b>.6){const t=P(3.7,4.1,0);el(t[0],t[1]-3,5,4,'#2f3036',1,I.poubelles);pt(t[0],t[1]-7,K('#ffc94a'),1,I.poubelles);const fl=P(4.2,3.4,2.2);pt(fl[0]+Math.round(Math.cos(f*.8)*5),fl[1]+Math.round(Math.sin(f*1.3)*3),K('#2b2540'),1,I.poubelles)}});
 add(10.1,()=>{const c=d('creche');
  box(9.05,.55,0,.45,.32,.6,'#e86a5c',I.porte,{e:'#b84a3f'});box(9.65,.6,0,.42,.3,.55,'#5fb8b0',I.porte,{e:'#3f8f88'});
  if(c>.3){[[9.3,1.25],[9.9,1.35],[9.55,1.55]].forEach(([x,y],i)=>{const p=P(x,y,0);rect(p[0]-2,p[1]-2,4,3,i===1?'#ffd6e6':'#ffffff',1,I.porte)});const bt=P(10.2,1.1,0);rect(bt[0],bt[1]-5,2,5,'#e6f4ff',1,I.porte);pt(bt[0],bt[1]-6,K('#ffb020'),1,I.porte)}});
 add(9.4,()=>{tree(1.75,7.7,f,I.sapin,true);
  if(d('sapin')>0){box(2.35,8.35,0,.5,.45,.4,'#c49a6c',I.sapin,{e:'#9c774c'});box(2.5,7.5,0,.4,.35,.3,'#c49a6c',I.sapin,{e:'#9c774c'});const r=P(2.9,9.1,0);ln([r[0]-6,r[1]-1],[r[0]+3,r[1]-4],'#e0405a',1,I.sapin);ln([r[0]-6,r[1]],[r[0]+3,r[1]-3],'#e0405a',1,I.sapin)}
  else{[[2.3,8.3,'#e0405a'],[2.6,7.55,'#4f8fd8'],[1.2,8.9,'#5fae7a']].forEach(([x,y,c])=>{box(x,y,0,.42,.38,.35,c,I.sapin,{e:sh(c,-.35)});const t=P(x+.21,y+.19,.35);ln([t[0]-4,t[1]],[t[0]+4,t[1]],'#ffc94a',1,I.sapin);ln([t[0],t[1]-2],[t[0],t[1]+2],'#ffc94a',1,I.sapin)})}});
 add(8.6,()=>{const wc2='#f2f2f2',tc='#3fb0b0';
  for(const x of[2.85,4.05]){ln(P(x,5.0,0),P(x,5.0,2),wc2,1,I.sechoir);ln(P(x,5.55,0),P(x,5.55,2),wc2,1,I.sechoir);ln(P(x,5.0,2),P(x,5.55,2),wc2,1,I.sechoir);const k=P(x,5.55,0);rect(k[0]-1,k[1]-1,2,2,tc,1,I.sechoir)}
  for(const z of[1.3,1.65,2])for(const y of[5.0,5.55])ln(P(2.85,y,z),P(4.05,y,z),wc2,1,I.sechoir);
  if(l>.2){const n=Math.min(4,Math.ceil(l*4));for(let k=0;k<n;k++){const x=2.92+k*.28;fy(5.56,x,x+.22,1.1-(k%2)*.35,2,['#ffffff','#ffd0dc','#bfe0ff','#f7e3a1'][k],1,I.sechoir)}}});
 add(9.7,()=>{const c='#cfe9ff';ln(P(4.9,4.6,0),P(5.45,4.6,0),'#b7bec5',1,I.table);ln(P(4.9,5.15,0),P(5.45,5.15,0),'#b7bec5',1,I.table);ln(P(5.45,4.6,0),P(5.45,4.6,1.1),'#b7bec5',1,I.table);ln(P(5.45,5.15,0),P(5.45,5.15,1.1),'#b7bec5',1,I.table);
  fz(1.1,4.85,4.55,5.5,5.2,c,.6,I.table);fx(4.85,4.55,5.2,1.1,2.05,c,.5,I.table);ln(P(4.85,4.55,2.05),P(4.85,5.2,2.05),'#ffffff',.8,I.table)});
 add(11.6,()=>{box(6.22,5.12,0,.26,.26,1.35,'#cbd1d6',I.table,{e:'#9aa2ab'});const bs=P(6.35,5.25,0);el(bs[0],bs[1],8,3.5,'#b7bec5',1,I.table);
  const tc=P(6.35,5.25,1.38),tt=P(6.35,5.25,1.5);el(tc[0],tc[1],17,8.5,'#6fa38d',1,I.table);el(tt[0],tt[1],17,8.5,'#a7dcc4',.95,I.table);el(tt[0]-5,tt[1]-2,6,2,'#d6f5e8',.6,I.table);
  rect(tt[0]+1,tt[1]-8,3,7,'#eef6f3',1,I.table);[[0,-11],[3,-12],[2,-9],[5,-10]].forEach(([dx,dy])=>{ln([tt[0]+2,tt[1]-8],[tt[0]+dx,tt[1]+dy+2],'#4f9a5a',1,I.table);rect(tt[0]+dx-1,tt[1]+dy,2,2,'#d8344a',1,I.table)});
  const v=d('vaisselle');
  if(v>.15){el(tt[0]-8,tt[1]+2,4,1.8,'#8fb6d8',1,I.table);el(tt[0]-8,tt[1]+1.6,3.4,1.4,'#ffffff',1,I.table)}
  if(v>.4){el(tt[0]+8,tt[1]+3,4,1.8,'#8fb6d8',1,I.table);el(tt[0]+8,tt[1]+2.6,3.4,1.4,'#ffffff',1,I.table);rect(tt[0]-2,tt[1]+2,3,3,'#ff9f6b',1,I.table)}
  if(v>.7){[[-12,-1],[11,-2],[-3,5],[5,6]].forEach(([dx,dy])=>pt(tt[0]+dx,tt[1]+dy,K('#b58a5c'),1,I.table))}
  if(d('sol')>.35){[[-6,10],[4,11],[9,8],[-10,7]].forEach(([dx,dy])=>pt(bs[0]+dx,bs[1]+dy-1,K('#c9a46a'),1,I.sol))}});
 const hchair=(x,y)=>{const c='#a7b9b6',e='#7d8f8c';box(x,y,0,.1,.75,2.05,c,I.table,{e});box(x+.1,y+.05,.72,.55,.6,.08,c,I.table,{e:0});box(x+.1,y+.1,1.25,.55,.55,.09,c,I.table,{e:0});box(x+.1,y+.62,1.45,.55,.08,.2,c,I.table,{e:0});box(x+.1,y+.62,1.85,.55,.08,.2,c,I.table,{e:0});box(x+.65,y,0,.1,.75,2.05,c,I.table,{e})};
 add(12.7,()=>hchair(5.85,6.4));add(13.5,()=>hchair(7.05,6.05));
 add(13.9,()=>{const b=P(11.6,2.5,0),t=P(11.6,2.5,1.5);ln(b,t,'#2b2b30',1,I.canape);ln([b[0]-5,b[1]],[b[0]+5,b[1]],'#2b2b30',1,I.canape);el(t[0],t[1],8,4,'#2f2f35',1,I.canape);fz(1.52,11.35,2.3,11.85,2.7,'#d7dbe0',1,I.canape)});
 add(14.6,()=>{const b=P(12.85,1.75,0);el(b[0],b[1],4,2,'#8f969c',1,I.canape);ln(b,P(12.85,1.75,5),'#b8bec4',1,I.canape);ln(P(12.85,1.75,5),P(12.45,2.1,5.5),'#b8bec4',1,I.canape);ln(P(12.45,2.1,5.5),P(12,2.5,5.2),'#b8bec4',1,I.canape);const dm=P(11.95,2.55,4.75);el(dm[0],dm[1],7,4,'#f6f3ee',1,I.canape);el(dm[0],dm[1]+2,6,1.6,'#fff6d8',1,I.canape)});
 if(l>.5)add(12.1,()=>{box(9.2,2.4,0,.7,.55,.6,'#e8d6b0',I.canape,{e:'#bfa983'});blob(9.55,2.65,.65,['#ffffff','#bfe0ff','#f4a6b8','#f7e3a1'],I.canape,.8)});
 if(l>.75)add(14.9,()=>{blob(12.2,2.8,0,['#e9e1d2','#7fb8ff'],I.sol,.8)});
 const toys=[[7.9,7.7,'b','#ef5b5b',.1],[8.35,8.05,'b','#f6c343',.25],[9.2,6.6,'o','#ff8ec7',.2],[5.2,8.7,'b','#5b8def',.4],[3.9,8.5,'t','#b07a4a',.55],[6.8,9.2,'b','#59c48b',.7],[10.4,8.2,'c','#ef5b5b',.85]];
 const j=d('jouets');
 toys.forEach(([x,y,k,c,th])=>{if(j>th)add(x+y,()=>{
  if(k==='b')box(x,y,0,.32,.32,.32,c,I.sol,{e:sh(c,-.35)});
  else if(k==='o'){const p=P(x,y,.22);el(p[0],p[1],3,3,c,1,I.sol);pt(p[0]-1,p[1]-1,K('#ffffff'),1,I.sol)}
  else if(k==='t'){const p=P(x,y,0);el(p[0],p[1]-3,3.5,3,c,1,I.sol);el(p[0],p[1]-7,2.6,2.4,c,1,I.sol);pt(p[0]-2,p[1]-9,K(c),1,I.sol);pt(p[0]+2,p[1]-9,K(c),1,I.sol);pt(p[0]-1,p[1]-7,K('#2b2540'),1,I.sol);pt(p[0]+1,p[1]-7,K('#2b2540'),1,I.sol)}
  else{box(x,y,.1,.55,.3,.22,c,I.sol,{e:sh(c,-.35)});const a=P(x+.1,y+.3,0),b=P(x+.45,y+.3,0);el(a[0],a[1],1.5,1.5,'#2b2540',1,I.sol);el(b[0],b[1],1.5,1.5,'#2b2540',1,I.sol)}})});
 const dust=[[5.5,9.5],[8.8,4.6],[11.8,6.3],[3.2,6.8],[9.9,9.7],[7.4,3.2],[12.3,8.9],[2.4,9.9]];
 dust.slice(0,Math.round(d('sol')*8)).forEach(([x,y])=>add(x+y,()=>{const p=P(x,y,0);el(p[0],p[1]-1,2.6,1.7,'#bdb4a8',1,I.sol);pt(p[0]-1,p[1]-2,K('#d9d2c6'),1,I.sol);pt(p[0]+3,p[1],K('#bdb4a8'),1,I.sol)}));
 items.sort((a,b)=>a[0]-b[0]).forEach(i=>i[1]());
 /* suspensions */
 for(const[x,y,z]of[[6.35,5.25,4.7],[10.6,4.2,4.9]]){const b=P(x,y,z);ln([b[0],P(x,y,RH+.9)[1]],[b[0],b[1]-4],'#cfc8bd');for(let r=0;r<5;r++)rect(b[0]-1-r,b[1]-4+r,3+r*2,1,'#fbf8f3');rect(b[0]-6,b[1]+1,13,1,'#e6e0d6');if(night||eve)el(b[0],b[1]+2,4,1,'#fff2b0')}
 /* qui a fait quoi */
 const ZA={vaisselle:P(.6,1.5,2.4),linge:P(11,1,2.5),jouets:P(7,8.2,1),sol:P(9,7.2,.9),plantes:P(.5,5.5,4.3),poubelles:P(4.6,3,2.2),frigo:P(1.8,.6,4.4),buffet:P(6.9,.5,2.9),creche:P(9.5,1,1.4),sapin:P(1.8,7.7,5.2),courses:P(1.9,1.6,1.4)};
 for(const[z,mk]of Object.entries(marks)){const a=ZA[z];if(!a)continue;const bob=Math.round(Math.sin(f*.7+a[0])*1);heart(a[0]-2,a[1]-6+bob,MEMBERS[mk.m]?.color||'#ff7a59');if(mk.fresh){star(a[0]+5,a[1]-9,f);star(a[0]-6,a[1]-2,f+2)}}
 /* lumière */
 let m=[1,1,1],ad=[0,0,0];
 if(night)m=[.52,.56,.82];else if(morn&&hr<8.5){m=[.97,.92,.94];ad=[14,6,8]}else if(eve&&hr>=18.5){m=[.86,.76,.8];ad=[24,8,0]}else if(eve){m=[1,.93,.86];ad=[10,5,0]}
 const glows=night||(eve&&hr>=18.5)?[[...P(6.35,5.25,4.2),62,.5],[...P(11.95,2.55,4.4),50,.55],[...P(1.75,7.7,2.2),26,.35]]:[];
 for(let i=0,n=CW*CH;i<n;i++){const j=i*4;if(!PX[j+3])continue;let r=PX[j]*m[0]+ad[0],gg=PX[j+1]*m[1]+ad[1],bb=PX[j+2]*m[2]+ad[2];
  if(glows.length){const x=i%CW,y=(i/CW)|0;for(const G of glows){const dx=(x-G[0])/G[2],dy=(y-G[1])*1.7/G[2],q=dx*dx+dy*dy;if(q<1){const k=Math.ceil((1-q)*4)/4*G[3];r+=k*110;gg+=k*80;bb+=k*30}}}
  if(hov&&IDS[i]===hov){r+=(255-r)*.18;gg+=(255-gg)*.18;bb+=(255-bb)*.18}
  PX[j]=r;PX[j+1]=gg;PX[j+2]=bb}
 g.putImageData(IM,0,0);
}
let FR=0;
function hourNow(){if(S.light!=='auto')return+S.light;const d=new Date();return d.getHours()+d.getMinutes()/60}
function marks(){const out={},now=Date.now();for(const l of Object.values(S.logs)){if(!l.z||now-l.at>DAY)continue;if(!out[l.z]||out[l.z].at<l.at)out[l.z]={m:l.m,at:l.at,fresh:now-l.at<6*36e5}}return out}
function drawRoom(){const hr=hourNow();const sc=$('#scene');sc.className='scene '+(hr<7||hr>=20?'t-night':hr>=17?'t-evening':hr<10?'t-morning':'t-day');scene(zoneDirt(),FR,hr,S.hover,marks())}
let SPK=0;function sparkle(){SPK=Date.now()}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(()=>{if(document.hidden)return;FR++;drawRoom()},180);
setInterval(()=>{renderLists();renderTop()},60000);
/* survol et clic sur la pièce */
const tip=$('#tip'),pop=$('#pop');
function hit(e){const r=cv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*CW),y=Math.floor((e.clientY-r.top)/r.height*CH);if(x<0||y<0||x>=CW||y>=CH)return{id:0};return{id:IDS[y*CW+x],lx:e.clientX-r.left,ly:e.clientY-r.top}}
cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const h=hit(e);const o=OBJ[h.id];if(h.id!==S.hover){S.hover=h.id;drawRoom()}cv.style.cursor=o?'pointer':'default';if(o){tip.hidden=false;tip.textContent=o.n;tip.style.left=h.lx+'px';tip.style.top=h.ly+'px'}else tip.hidden=true});
cv.addEventListener('pointerleave',()=>{tip.hidden=true;if(S.hover){S.hover=0;drawRoom()}});
function hidePop(){pop.hidden=true}
cv.addEventListener('click',e=>{
 const h=hit(e),o=OBJ[h.id];if(!o){hidePop();return}
 const qs=active().filter(([,q])=>o.z.includes(q.z)&&!q.done);
 const last=Object.values(S.logs).filter(l=>o.z.includes(l.z)).sort((a,b)=>b.at-a.at)[0];
 pop.innerHTML=`<button class="x" data-act="popclose" aria-label="Fermer">×</button><h3>${esc(o.n)}</h3>${last?`<p class="note" style="margin:0 0 8px">Dernière quête : ${esc(last.t)}, par ${esc(nm(last.m))} ${esc(ago(last.at))}.</p>`:''}${qs.length?qs.map(([id,q])=>qCard(id,q)).join(''):`<p class="note">${o.z.length?'Aucune quête liée à cet objet.':'Juste pour le plaisir des yeux.'}</p>`}${o.z.length?`<button class="btn ghost" data-act="newz" data-id="${esc(o.z[0])}" style="width:100%">+ Quête pour cet objet</button>`:''}`;
 pop.hidden=false;
 const sc=$('#scene').getBoundingClientRect(),w=pop.offsetWidth,hgt=pop.offsetHeight;
 pop.style.left=Math.max(6,Math.min(sc.width-w-6,h.lx-w/2))+'px';pop.style.top=Math.max(6,Math.min(sc.height-hgt-6,h.ly+12))+'px';
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="newz"]');if(!b)return;hidePop();editModal(null);const f=$('#qf');if(f){f.z.value=b.dataset.id}});
renderAll();
