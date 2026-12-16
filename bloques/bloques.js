/* Bloques · lógica de la página (antes en index.html)
   Movido sin cambios desde el HTML original (28-nov-2026). Ver claude/mapa-codigo.md */
let SEED=null;

/* ===================== Datos y configuración ===================== */
const API_URL=String(window.API_URL||'').trim(), ONLINE=/^https:\/\/script\.google\.com\//.test(API_URL);
let CFG,UMBRAL,EQ,PR,CA,lastLoad=0;
async function api(action,payload={}){let r;try{r=await fetch(API_URL,{method:'POST',body:JSON.stringify(Object.assign({action,token:S&&S.token},payload))})}catch(e){throw new Error('red')}
  const j=await r.json();if(!j.ok&&j.error==='sesion'){store.del(SS);S=null;render();throw new Error('sesion')}return j}
async function cargarDatos(){const j=await api('data');SEED=j.seed;initCat();loadDB();lastLoad=Date.now();if(j.user){S=Object.assign({},S,j.user);store.set(SS,S)}guardarCache(j)}
/* Rendimiento (23-nov): lo último cargado se guarda en este dispositivo (por usuario). Al entrar o cambiar de sección se muestra al instante
 * y se actualiza en segundo plano. ⟳, deslizar hacia abajo y recargar la página siempre traen todo del servidor (cargaForzada). */
const CK='dc_bloques_cache_v1',CACHES=['dc_bloques_cache_v1','dc_pref_cache_v1','dc_ruta_cache_v1','dc_trit_cache_v1','dc_conc_cache_v1'],FRESCO=300000;
function guardarCache(j){if(!S||!j||!j.seed)return;try{localStorage.setItem(CK,JSON.stringify({u:S.u,t:Date.now(),seed:j.seed,user:j.user||null}))}catch(e){try{localStorage.removeItem(CK)}catch(_){}}}
function leerCache(){const c=store.get(CK);return c&&S&&c.u===S.u&&c.seed?c:null}
let refrescando=false;
async function refrescoFondo(){if(!ONLINE||refrescando||!S)return;refrescando=true;const b=$('#refb');b&&b.classList.add('spin');
  try{await cargarDatos();
    const ae=document.activeElement,escribiendo=ae&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName);
    if(S&&view==='home'&&$('#modal').hidden&&!escribiendo&&!sinBloques()){const y=scrollY;render();if(!menuAbierto)scrollTo(0,y)}}
  catch(e){}finally{refrescando=false;const b2=$('#refb');b2&&b2.classList.remove('spin')}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S&&SEED&&ONLINE&&Date.now()-lastLoad>FRESCO)refrescoFondo()});
function pantallaCarga(msg){$('#app').innerHTML=`<div class="wrap" style="position:fixed;inset:0;display:grid;place-items:center;z-index:70;background:var(--bg)"><div style="text-align:center"><img src="${temaActual()==='dark'?LOGO_D:LOGO_L}" alt="Duracreto" style="width:240px;max-width:60vw;margin:0 auto 20px;display:block"><p class="note" style="font-size:16px">${msg}</p></div></div>`}
async function boot(){if(!ONLINE){if(!SEED){pantallaCarga('Falta configurar la dirección del servidor en config.js.');return}initCat();loadDB();render();return}if(!S||!S.token){S=null;render();return}
  if(sinBloques()){inicioSinBloques();return}
  const c=cargaForzada()?null:leerCache();
  if(c){try{SEED=c.seed;initCat();loadDB();lastLoad=c.t;if(c.user)S=Object.assign({},S,c.user);render();refrescoFondo();return}catch(e){SEED=null}}
  pantallaCarga('Cargando información…');try{await cargarDatos();render()}catch(e){if(e.message!=='sesion')pantallaCarga('No hay conexión. Revise el internet y vuelva a abrir la app.')}}
function initCat(){CFG=SEED.config;if(CFG.descansoDespuesDe==null)CFG.descansoDespuesDe=4;UMBRAL={bueno:CFG.umbralOptimo,aceptable:CFG.umbralMejorar};EQ=Object.fromEntries(SEED.equipos.map(e=>[e.id,e]));PR=Object.fromEntries(SEED.productos.map(p=>[p.id,p]));CA=Object.fromEntries(SEED.causas.map(c=>[c.id,c]));aplicarRotacion()}
/* Rotación semanal de turnos (lunes 6:00 am): A → B → C → A. Semana base 12-oct-2026: Grupo 1 = C, Grupo 2 = A, Grupo 3 = B */
const ROT={base:'2026-10-12',orden:['A','B','C'],ini:{E1:'C',E2:'A',E3:'B'}};
function semanaRot(d=new Date()){const x=new Date(d.getTime()-6*3600e3);const b=new Date(ROT.base+'T00:00:00');const lun=new Date(x.getFullYear(),x.getMonth(),x.getDate()-((x.getDay()+6)%7));return Math.round((lun-b)/(7*864e5))}
function turnoRot(id,d){const i0=ROT.orden.indexOf(ROT.ini[id]);if(i0<0)return null;const w=semanaRot(d);return ROT.orden[(((i0+w)%3)+3)%3]}
function aplicarRotacion(){Object.values(EQ).forEach(e=>{const t=turnoRot(e.id);if(t)e.turno=t})}
const TURNOS={A:{ini:'06:00',fin:'14:00',lbl:'Turno A · 6:00 am a 2:00 pm'},B:{ini:'14:00',fin:'22:00',lbl:'Turno B · 2:00 pm a 10:00 pm'},C:{ini:'22:00',fin:'06:00',lbl:'Turno C · 10:00 pm a 6:00 am'}};
const DEMO=!!window.DEMO;
const DANO='Daño / avería',DANO_MOT=[['Dañado en la máquina','Se quebró o deformó en la prensa, el paletizador o el volteador'],['Caído en el traslado','Se cayó con el montacargas, la multiforca o en el patio'],['Otra avería','Cualquier otro daño durante la producción']];
const esDes=r=>r.clase==='Desecho'||r.clase===DANO,esNC=t=>t==='nc'||t==='descarte';
const ROLES={DEMO:{nom:'Demostración',perm:['prod','corte','paro','alerta','cons','nc','rep','dash','aviso']},LIDER:{nom:'Líder de grupo',perm:['prod','corte','paro','alerta','cons']},CALIDAD:{nom:'Control de calidad',perm:['nc','descarte']},ALMACEN:{nom:'Almacén',perm:['mpin']},MANTENIMIENTO:{nom:'Mantenimiento',perm:['paro','alerta','cierre','programa']},SUPERVISOR:{nom:'Supervisión',perm:['rep','dash','bd','aviso']},GERENCIA:{nom:'Gerencia',perm:['rep','dash','aviso']},VISOR:{nom:'Consulta',perm:['rep','dash']},ADMIN:{nom:'Administrador',perm:['prod','corte','paro','alerta','cons','nc','rep','dash','bd','usr','aviso','costos','param','cierre','mpin','programa']}};
const LS=DEMO?'dc_bloques_demo_registros':'dc_bloques_registros_v2', SS=DEMO?'dc_bloques_demo_sesion':'dc_bloques_sesion_v2', TAB='dc_bloques_tab';
let LOCAL=store.get(LS)||{produccion:[],cortes:[],noconf:[],paros:[],alertas:[],consumos:[]};if(!LOCAL.alertas)LOCAL.alertas=[];
const THM='dc_bloques_tema';
function temaActual(){return document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}
function aplicarTema(){const t=store.get(THM);if(t)document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme}
function cambiarTema(){const n=temaActual()==='dark'?'light':'dark';store.set(THM,n);aplicarTema();render()}
const thmBtn=(cls='')=>`<button class="thm ${cls}" id="thm" aria-label="${temaActual()==='dark'?'Cambiar a modo claro':'Cambiar a modo oscuro'}" title="${temaActual()==='dark'?'Modo claro':'Modo oscuro'}">${temaActual()==='dark'?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>'}</button>`;
aplicarTema();
const DB={};
function loadDB(){if(ONLINE){for(const k of ['produccion','cortes','noconf','paros','consumos'])DB[k]=(SEED[k]||[]).slice();DB.alertas=(SEED.alertas||[]).slice();DB.inicios=(SEED.inicios||[]).slice();DB.solicitudes=(SEED.solicitudes||[]).slice();DB.entradasmp=(SEED.entradasmp||[]).slice();DB.salidas=(SEED.salidas||[]).slice();DB.consap=armarConsap();return}for(const k of ['produccion','cortes','noconf','paros','consumos'])DB[k]=(SEED[k]||[]).map(r=>({...r,migrado:true})).concat(LOCAL[k]||[]);DB.alertas=(LOCAL.alertas||[]).slice();DB.entradasmp=DB.entradasmp||[];DB.salidas=DB.salidas||[];DB.consap=armarConsap()}
function nextId(kind,pre){const n=DB[kind].length+1;return pre+'-'+String(n).padStart(4,'0')}
async function addRec(kind,rec){if(ONLINE){const j=await api('add',{kind,rec});if(!j.ok){const e=new Error(j.error||'No se pudo guardar');if(j.verif)e.verif=j.verif;throw e}DB[kind].push(j.rec);return j.rec}LOCAL[kind]=LOCAL[kind]||[];LOCAL[kind].push(rec);if(!store.set(LS,LOCAL)){delete rec.fotoData;LOCAL[kind][LOCAL[kind].length-1]=rec;store.set(LS,LOCAL)}DB[kind].push(rec);return rec}

/* ===================== Utilidades ===================== */
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const todayISO=()=>iso(new Date());
const nowHM=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const stamp=()=>todayISO()+' '+nowHM();
const fmt=n=>(n==null||isNaN(n))?'–':Math.round(n).toLocaleString('es-HN');
const pct=(n,d=0)=>(n==null||!isFinite(n))?'–':(n*100).toFixed(d)+'%';
const dmy=s=>{if(!s)return'';const [y,m,d]=s.slice(0,10).split('-');return d+'/'+m+'/'+y};
const dm=s=>{const [y,m,d]=s.split('-');return d+'/'+m};
const MESES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const eqv=r=>r.ciclos*CFG.baseEq;
/* Limpieza/mantenimiento presupuestado: hasta 60 min por turno no castigan el índice de los cortes */
const LIMP_MAX=60;
const relT=(turno,hm)=>{const st={A:6,B:14,C:22}[turno];const [h,m]=String(hm||'0:0').split(':').map(Number);return((h*60+m)-st*60+1440)%1440};
function limpiezaAntes(r){const fin=relT(r.turno,r.hora);let t=0;DB.paros.forEach(p=>{if(p.fecha!==r.fecha||p.turno!==r.turno||p.equipo!==r.equipo||(p.causaRev||p.causa)!=='MAN')return;const a=relT(p.turno,p.inicio),b=a+(+p.minutos||0);t+=Math.max(0,Math.min(b,fin)-a)});return Math.min(LIMP_MAX,t)}
function horasEfC(r){const he=horasEf(r.turno,r.hora);return Math.max(0,Math.round((he-limpiezaAntes(r)/60)*100)/100)}
function paroNeto(L){const g={};let tot=0;L.forEach(p=>{tot+=+p.minutos||0;if((p.causaRev||p.causa)==='MAN'){const k=p.fecha+p.turno+p.equipo;g[k]=(g[k]||0)+(+p.minutos||0)}});return tot-Object.values(g).reduce((s,v)=>s+Math.min(LIMP_MAX,v),0)}
function horasEf(turno,hm){const st={A:6,B:14,C:22}[turno];const [h,m]=hm.split(':').map(Number);let e=((h+m/60)-st+24)%24;return Math.round(Math.min(CFG.horasTurno,e)*100)/100}
/* Hora en formato de 12 h (mismo control que Trituración): se escribe la hora y se toca a. m. o p. m.
   El valor que usa el resto del código sigue siendo "HH:MM" de 24 h, en un input oculto con el mismo id. */
function hora12(id,v){const ap=new Date().getHours()<12?'am':'pm';
  return`<input type="hidden" id="${id}" data-h12 value="${v||''}"><div class="hbox" data-for="${id}" data-ap="${ap}"><input type="text" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="--:--" aria-label="Hora"><span class="apsel" role="group" aria-label="a. m. o p. m."><button type="button" data-ap="am" aria-pressed="${ap==='am'}">a. m.</button><button type="button" data-ap="pm" aria-pressed="${ap==='pm'}">p. m.</button></span></div>`}
function armarHora12(inp){if(inp._h12)return;inp._h12=1;const c=document.querySelector(`.hbox[data-for="${inp.id}"]`);if(!c)return;
  const T=c.querySelector('input'),B=[...c.querySelectorAll('button[data-ap]')],d=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value'),p2=n=>String(n).padStart(2,'0');
  const marca=ap=>{c.dataset.ap=ap;B.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ap===ap)))};
  const pinta=v=>{const m=/^(\d{1,2}):(\d{2})/.exec(v||'');if(!m){T.value='';return}const h=+m[1];T.value=(h%12||12)+':'+m[2];marca(h<12?'am':'pm')};
  const lee=()=>{const m=T.value.trim().match(/^(\d{1,2}):?(\d{2})$/);if(!m)return'';const h=+m[1],mm=+m[2];if(h<1||h>12||mm>59)return'';return p2(h%12+(c.dataset.ap==='pm'?12:0))+':'+p2(mm)};
  const fmt=fin=>{let x=T.value.replace(/\D/g,'').slice(0,4);if(fin&&x.length&&x.length<=2)x+='00';T.value=x.length>=3?x.slice(0,-2)+':'+x.slice(-2):x};
  const arma=()=>{const v=lee();if(v!==d.get.call(inp)){d.set.call(inp,v);inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}))}};
  T.addEventListener('input',()=>{fmt(false);c.classList.remove('bad');arma()});
  T.addEventListener('blur',()=>{fmt(true);c.classList.toggle('bad',!!T.value&&!lee());arma()});
  B.forEach(b=>b.onclick=()=>{marca(b.dataset.ap);arma()});
  Object.defineProperty(inp,'value',{configurable:true,get(){return d.get.call(inp)},set(v){d.set.call(inp,v);pinta(v)}});
  pinta(d.get.call(inp))}
new MutationObserver(()=>document.querySelectorAll('input[data-h12]').forEach(armarHora12)).observe(document.documentElement,{childList:true,subtree:true});
function minutos(a,b){const [h1,m1]=a.split(':').map(Number),[h2,m2]=b.split(':').map(Number);let d=(h2*60+m2)-(h1*60+m1);return d<0?d+1440:d}
function nivel(i){return i>=UMBRAL.bueno?['ok','Rendimiento óptimo']:i>=UMBRAL.aceptable?['warn','Por mejorar']:['bad','Rendimiento bajo']}
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(t._t);t._t=setTimeout(()=>t.hidden=true,3200)}
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const cssv=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const TEAMCOL={E1:'--c-gra',E2:'--c-bas',E3:'--c-cua'};
function turnoSugerido(){const h=new Date().getHours();return h>=6&&h<14?'A':h>=14&&h<22?'B':'C'}
/* Turno que se propone en los formularios (15-dic-2026): el de la hora actual, no el de la rotación (cuando se pausa un turno, los grupos se mueven).
   Producción y consumo se reportan al cierre: entre 1 h antes y 1 h después de terminar un turno se propone ese turno (a las 10:30 pm → B). */
function turnoDelMomento(tipo){if(tipo==='prod'||tipo==='cons'){const n=Date.now(),v=['A','B','C'].find(x=>{const f=finTurno(fechaJornada(x),x).getTime();return n>=f-60*60e3&&n<=f+60*60e3});if(v)return v}return turnoSugerido()}
function habil(dISO){const d=new Date(dISO+'T12:00');return d.getDay()!==0&&!SEED.feriados[dISO]}
function diasMes(ym){const [y,m]=ym.split('-').map(Number);const n=new Date(y,m,0).getDate();return Array.from({length:n},(_,i)=>ym+'-'+pad(i+1))}

const ICON={cal:'<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h3v3H8z"/></svg>',
programa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M9 15l2 2 4-4"/></svg>',
 prod:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="8" height="6" rx="1"/><rect x="13" y="4" width="8" height="6" rx="1"/><rect x="8" y="14" width="8" height="6" rx="1"/><path d="M3 20h3M18 20h3"/></svg>',
 corte:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>',
 nc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 4.5v9L12 21l-9-4.5v-9z"/><path d="M9 10l6 6M15 10l-6 6"/></svg>',
 paro:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
 sos:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 17V11a6 6 0 0112 0v6"/><path d="M4 17h16v3H4z"/><path d="M12 2v2M3.5 6.5l1.4 1.4M20.5 6.5l-1.4 1.4"/></svg>',
 trofeo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0z"/><path d="M17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/></svg>',
 corona:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4z"/></svg>',
 campana:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg>',
 reloj:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
 hoja:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21c6 0 14-4 14-16C9 5 5 10 5 15v6z"/><path d="M5 21l7-7"/></svg>',
 rayo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
 diana:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
 cons:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9a7 3 0 0114 0v8l-3 4H8l-3-4z"/><path d="M5 13h14"/><path d="M12 2v3"/></svg>',
 cierre:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/></svg>',
 check:'<svg viewBox="0 0 24 24" width="52" height="52" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>'
};

/* ===================== Duracreto 360: reinstalación en iPhone =====================
 * En iPhone el ícono y el nombre de la pantalla de inicio no se actualizan solos.
 * Cada app instalada guarda sus datos por separado: si al abrir esta versión ya había
 * una sesión guardada, es la instalación anterior («Bloques DC») → se muestra el aviso.
 * Una instalación nueva empieza sin sesión → nunca ve el aviso. */
const C360='dc360_contenedor',P360='dc360_aviso_luego',OK360='dc360_listo';
ICON.mpin=ICON.cons;
let aviso360=false;
function urlApp(){return location.origin+location.pathname.replace(/index\.html$/,'')}
function revisar360(){
  if(aviso360||DEMO||!S||!esIOS||!instalada()||!$('#modal').hidden)return;
  const c=store.get(C360);
  if(c==='antiguo'){const t=store.get(P360);if(t&&Date.now()<t)return;aviso360=true;setTimeout(mostrar360,700)}
  else if(c==='nuevo'&&!store.get(OK360)){aviso360=true;store.set(OK360,true);setTimeout(listo360,700)}
}
function mostrar360(){const md=$('#modal');if(!md.hidden)return;const url=urlApp();
  md.innerHTML=`<div class="dlg mig" role="dialog" aria-modal="true" aria-labelledby="mgT"><img class="app360" src="${ICON360}" alt="Ícono de Duracreto 360">
  <h2 id="mgT">Migramos a Duracreto 360</h2><p>Ahora somos una plataforma para todos los negocios de Duracreto, con nombre e ícono nuevos. En iPhone hay que instalarla otra vez (2 minutos). Su usuario y sus datos no cambian.</p>
  <ol><li>Toque <b>Copiar enlace</b>.</li>
  <li>Abra <b>Safari</b>, pegue el enlace en la barra de direcciones y entre.</li>
  <li>Toque <b>Compartir</b> (el cuadro con la flecha) › <b>Agregar a pantalla de inicio</b> › <b>Agregar</b>.</li>
  <li>Abra <b>Duracreto 360</b> desde el ícono nuevo e inicie sesión. Usuario: <span class="cred">${esc(S.u)}</span>. Contraseña: la misma que usa hoy.</li>
  ${pushPosible()?'<li>Active las notificaciones: <b>☰ › Notificaciones</b>.</li>':''}
  <li>Cuando confirme que todo funciona, mantenga presionado el ícono anterior <b>Bloques DC</b> › <b>Eliminar app</b>.</li></ol>
  <span class="url" id="mgU">${esc(url)}</span>
  <button class="btn primary" id="mgC">Copiar enlace</button><button class="btn ghost" id="mgL">Más tarde</button></div>`;
  md.hidden=false;md.onclick=null;
  $('#mgC').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(url);ok=true}catch(e){}
    if(!ok){try{const r=document.createRange();r.selectNodeContents($('#mgU'));const sel=getSelection();sel.removeAllRanges();sel.addRange(r);ok=document.execCommand('copy')}catch(e){}}
    $('#mgC').textContent=ok?'Enlace copiado ✓ · ahora ábralo en Safari':'Mantenga presionado el enlace y toque Copiar'};
  $('#mgL').onclick=()=>{store.set(P360,Date.now()+12*3600e3);md.hidden=true}}
function listo360(){const md=$('#modal');if(!md.hidden)return;
  md.innerHTML=`<div class="dlg mig" role="dialog" aria-modal="true" aria-labelledby="okT"><img class="app360" src="${ICON360}" alt="Ícono de Duracreto 360">
  <h2 id="okT">¡Bienvenido a Duracreto 360!</h2><p>Ya está en la plataforma nueva.${pushPosible()?' Active las notificaciones en <b>☰ › Notificaciones</b>.':''} Cuando confirme que todo funciona, puede eliminar el ícono anterior <b>Bloques DC</b> (manténgalo presionado › Eliminar app).</p>
  <button class="btn primary" id="okX">Entendido</button></div>`;
  md.hidden=false;md.onclick=e=>{if(e.target===md)md.hidden=true};$('#okX').onclick=()=>md.hidden=true}

/* ===================== Plataforma: módulos (negocios) ===================== */
const MOD='dc_plataforma_modulo';
const MODULOS=[
 {id:'bloques',nom:'Bloques',letra:'B',col:'#F9D600',ink:'#12130F',listo:true},
 {id:'ruta',nom:'Despachos',nomLargo:'Despachos · Programación, entregas e inventario',letra:'D',col:'#F49A29',ink:'#12130F',listo:true,href:'ruta.html'},
 {id:'trituracion',nom:'Trituración',nomLargo:'Trituración de agregados',letra:'T',col:'#F49A29',ink:'#12130F',listo:true,href:'trituracion.html',/* activo desde 1-dic-2026 */
  tit:'¡Calma, que aquí no se tritura la paciencia!',txt:'No hay prisa: Diego y su equipo están picando piedra (literalmente) para que la plataforma de Trituración de agregados esté disponible lo antes posible.'},
 {id:'concreto',nom:'Concreto',letra:'C',col:'#A0A19F',ink:'#12130F',listo:true,href:'concreto.html',/* 6-dic: producción desde las boletas de SAP */
  tit:'El buen concreto no se apura',txt:'Todo concreto necesita su tiempo de fraguado, y esta plataforma también. Diego y su equipo están trabajando duro para que Concreto esté disponible lo antes posible.'},
 {id:'prefabricados',nom:'Prefabricados',letra:'P',col:'#12130F',ink:'#F9D600',listo:true,href:'prefabricados.html',/* activo desde 17-nov-2026 */
  tit:'Estamos prefabricando algo bueno',txt:'No hay prisa: Diego y su equipo están armando pieza por pieza la plataforma de Prefabricados para tenerla disponible lo antes posible.'}];
const MODX=Object.fromEntries(MODULOS.map(m=>[m.id,m]));
const ROLES_PLANTA=['LIDER','CALIDAD','MANTENIMIENTO','ALMACEN'];/* personal de un solo negocio: entra directo, sin selector */
let menuAbierto=false,negAbierto=false;
const MFIJO='dc_plataforma_menu_fijo',ESCR=matchMedia('(min-width:1024px)');
const escritorio=()=>ESCR.matches,menuFijo=()=>escritorio()&&store.get(MFIJO)===true;
function marcarFijo(){document.documentElement.classList.toggle('mnu-fijo',!!S&&menuFijo());const h=document.querySelector('header.top');if(h)document.documentElement.style.setProperty('--hh',h.offsetHeight+'px')}
ESCR.addEventListener&&ESCR.addEventListener('change',()=>{if(S&&SEED){menuAbierto=false;document.body.style.overflow='';render()}});
addEventListener('resize',()=>{if(S)marcarFijo()});
function misNegocios(){const n=Object.assign({},S&&S.negocios||{});if(S&&!n.bloques&&S.rol)n.bloques=S.rol;if(S&&S.ruta)n.ruta=S.ruta.rol;return n}
/* Despachos (antes «Ruta 360»; id 'ruta') vive en ruta.html (misma sesión). Quien solo tiene rol en Despachos entra directo allí. */
const soloRuta=()=>!!S&&!!S.ruta&&!ROLES[S.rol];
/* Núcleo (17-nov): se entra con rol en cualquier negocio. Sin rol en Bloques → la página de su módulo (ruta.html, prefabricados.html…).
 * Producción primero y Despachos al final. Con un solo destino entra directo; con varios, elige. */
const sinBloques=()=>!!S&&!ROLES[S.rol];
function destinosSinBloques(){const n=misNegocios(),L=MODULOS.filter(m=>m.listo&&m.href&&n[m.id]);return L.filter(m=>m.id!=='ruta').concat(L.filter(m=>m.id==='ruta'))}
function inicioSinBloques(){const n=misNegocios(),d=destinosSinBloques(),prox=MODULOS.filter(m=>!m.listo&&n[m.id]);
  if(d.length===1&&!prox.length){location.replace(d[0].href);return}
  const opt=m=>`<button class="neg-opt ${m.listo?'':'px'}" data-ir="${m.id}">${bz(m)}<span><b>${m.nom}</b><small>${m.listo?esc(n[m.id]&&ROLES[n[m.id]]?ROLES[n[m.id]].nom:(m.id==='ruta'?'Programación, entregas e inventario':'')):'En construcción'}</small></span>${m.listo?'':'<span class="prox">Próximamente</span>'}</button>`;
  $('#app').innerHTML=`${thmBtn('login-thm')}<div class="login wrap"><div class="card"><img src="${temaActual()==='dark'?LOGO_D:LOGO_L}" alt="Duracreto">
   <h1>Hola, ${esc(String(S.nombre||'').split(/\s+/)[0])}</h1><p class="eyebrow">Duracreto 360</p><p class="sub">${d.length?'¿A dónde quiere entrar?':'Su módulo todavía está en construcción.'}</p>
   <div>${d.concat(prox).map(opt).join('')}</div>
   <button class="btn ghost" id="sbOut" style="margin-top:18px;width:100%">Cerrar sesión</button></div></div>`;
  $('#thm').onclick=()=>{cambiarTema()};
  document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>{const m=MODX[b.dataset.ir];if(!m.listo)proximamente(m);else location.href=m.href});
  $('#sbOut').onclick=()=>{if(ONLINE)api('logout').catch(()=>{});store.del(SS);S=null;view='home';render()}}
function moduloActual(){const n=misNegocios();let m=store.get(MOD);if(!m||!MODX[m]||!MODX[m].listo||MODX[m].href||!n[m])m=MODULOS.find(x=>x.listo&&!x.href&&n[x.id])?.id||'bloques';return MODX[m]}
function negociosMenu(){const n=misNegocios(),listos=MODULOS.filter(m=>m.listo&&n[m.id]);
  const prox=ROLES_PLANTA.includes(S.rol)?[]:MODULOS.filter(m=>!m.listo);
  return listos.length+prox.length>1?listos.concat(prox):[]}
const bz=(m,cls='')=>`<span class="bz ${cls}" style="background:${m.col};color:${m.ink}" aria-hidden="true">${m.letra}</span>`;
const MICON={registro:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M12 8v8M8 12h8"/></svg>',
 cierre:null,rep:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
 dash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V11M10 20V5M16 20v-7M21 20H3"/></svg>',
 rank:null,bd:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
 mp:null,usr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.5a3.5 3.5 0 010 7M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/></svg>'};
const micon=id=>MICON[id]||(id==='plan'?ICON.diana:id==='cierre'?ICON.cierre:id==='rank'?ICON.trofeo:id==='mp'?ICON.cons:'');
function menuHTML(tabs,mod){const negs=negociosMenu(),dark=temaActual()==='dark';
  const nPend=can('cierre')&&typeof pendCierre==='function'?pendCierre().length:0;
  const opt=m=>{const on=m.id===mod.id,rol=misNegocios()[m.id];
    return `<button class="neg-opt ${on?'on':''} ${m.listo?'':'px'}" data-neg="${m.id}" ${on?'aria-current="true"':''}>${bz(m)}<span><b>${m.nom}</b><small>${m.listo?(on?'Está aquí':'')+(rol?(on?' · ':'')+esc((ROLES[rol]||{}).nom||rol):''):'En construcción'}</small></span>${on?'<span class="chk" aria-hidden="true">✓</span>':''}${m.listo?'':'<span class="prox">Próximamente</span>'}</button>`};
  const sel=negs.length?`<div class="mnu-lb">Negocio</div><button class="neg-cur" id="negCur" aria-expanded="${negAbierto}" aria-controls="negList">${bz(mod)}<span><b>${mod.nom}</b><small>Cambiar de negocio</small></span><span class="chev" aria-hidden="true">▾</span></button><div class="neg-list" id="negList" ${negAbierto?'':'hidden'}>${negs.map(opt).join('')}</div>`:'';
  const pOn=pushPosible()&&pushActivo();
  return `<div class="mnu" id="mnu" ${menuAbierto||menuFijo()?'':'hidden'}><div class="mnu-sh" data-mclose></div><nav class="mnu-p" aria-label="Menú">
  <div class="mnu-h"><div><b>${esc(S.nombre)}</b><span>${esc(S.equipo?EQ[S.equipo].nombre:(S.cargo||ROLES[S.rol].nom))}</span></div><button class="mnu-x" data-mclose aria-label="${menuFijo()?'Ocultar menú':'Cerrar menú'}" title="${menuFijo()?'Ocultar menú':'Cerrar menú'}">×</button></div>
  <div class="mnu-b">${sel}<div class="mnu-lb">${negs.length?'Secciones de '+mod.nom:mod.nom}</div>
  ${tabs.map(t=>`<button class="mi" data-tab="${t[0]}" ${t[0]===tab?'aria-current="page"':''}>${micon(t[0])}<span>${t[1]}</span>${t[0]==='cierre'&&nPend?`<span class="cnt">${nPend}</span>`:''}</button>`).join('')}
  <div class="mnu-sep"></div>
  ${pushPosible()?`<button class="mi" id="mPush">${ICON.campana}<span>Notificaciones</span><span class="st">${pOn?'Activadas':'Activar'}</span></button>`:''}
  <button class="mi" id="mThm" role="switch" aria-checked="${dark}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"/></svg><span>Modo oscuro</span><span class="sw ${dark?'on':''}" aria-hidden="true"></span></button>
  <button class="mi out" id="mOut"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg><span>Cerrar sesión</span></button>
  <div class="mnu-f">Duracreto 360</div></div></nav></div>`}
function abrirMenu(si){if(escritorio()){store.set(MFIJO,si);menuAbierto=false;if(!si)negAbierto=false;const m=$('#mnu');if(m)m.hidden=!si;$('#hb')&&$('#hb').setAttribute('aria-expanded',si);marcarFijo();return}
  menuAbierto=si;if(!si)negAbierto=false;const m=$('#mnu');if(!m)return;m.hidden=!si;$('#hb')&&$('#hb').setAttribute('aria-expanded',si);document.body.style.overflow=si?'hidden':'';if(si){const c=m.querySelector('[aria-current="page"]')||m.querySelector('.mi');c&&c.focus({preventScroll:true})}else $('#hb')&&$('#hb').focus({preventScroll:true})}
function proximamente(m){const md=$('#modal');
  md.innerHTML=`<div class="dlg prox-dlg" role="dialog" aria-modal="true" aria-labelledby="pxT" style="--mc:${m.col};--mci:${m.ink}"><div class="av">${AVATAR_DIEGO}</div><span class="pt">${m.nomLargo||m.nom} · Próximamente</span><h2 id="pxT">${m.tit}</h2><p>${m.txt}</p><p class="firma">Atte., Diego y el equipo de la plataforma</p><button class="btn primary" id="pxOk">¡Entendido, aquí espero!</button></div>`;
  md.hidden=false;md.onclick=e=>{if(e.target===md)md.hidden=true};$('#pxOk').onclick=()=>md.hidden=true;$('#pxOk').focus()}
function conectarMenu(){
  $('#hb').onclick=()=>abrirMenu(escritorio()?!menuFijo():true);$('#hb').setAttribute('aria-expanded',menuAbierto||menuFijo());
  document.querySelectorAll('[data-mclose]').forEach(b=>b.onclick=()=>abrirMenu(false));
  if(negociosMenu().length)document.querySelectorAll('[data-mchip]').forEach(c=>c.onclick=()=>{negAbierto=true;if(escritorio())store.set(MFIJO,true);render();if(!escritorio())abrirMenu(true)});
  if($('#negCur'))$('#negCur').onclick=()=>{negAbierto=!negAbierto;$('#negCur').setAttribute('aria-expanded',negAbierto);$('#negList').hidden=!negAbierto};
  document.querySelectorAll('[data-neg]').forEach(b=>b.onclick=()=>{const m=MODX[b.dataset.neg];
    if(!m.listo){proximamente(m);return}
    if(m.href){location.href=m.href;return}
    if(m.id===moduloActual().id){negAbierto=false;abrirMenu(false);return}
    store.set(MOD,m.id);negAbierto=false;menuAbierto=false;render();toast('Está en '+m.nom)});
  if($('#mPush'))$('#mPush').onclick=()=>{if(!menuFijo())abrirMenu(false);panelPush()};
  $('#mThm').onclick=()=>{cambiarTema()};
  $('#mOut').onclick=()=>{menuAbierto=negAbierto=false;document.documentElement.classList.remove('mnu-fijo');document.body.style.overflow='';if(ONLINE)api('logout').catch(()=>{});store.del(SS);S=null;view='home';render()};
}
addEventListener('keydown',e=>{if(e.key==='Escape'&&menuAbierto&&!escritorio()&&$('#modal').hidden)abrirMenu(false)});

/* ===================== Sesión ===================== */
let S=store.get(SS); if(S&&!ONLINE&&!SEED.usuarios.find(u=>u.u===S.u&&u.rol===S.rol))S=null;
try{if(!store.get(C360))store.set(C360,S?'antiguo':'nuevo')}catch(e){}
let view='home', form=null, tab=store.get(TAB)||'registro';
function can(p){return !!S&&!!ROLES[S.rol]&&(ROLES[S.rol].perm.includes(p)||(S.extra||[]).includes(p))}

function render(){
  Object.values(charts).forEach(c=>c.destroy());charts={};
  if(!S){menuAbierto=negAbierto=false;document.documentElement.classList.remove('mnu-fijo');document.body.style.overflow='';CACHES.forEach(k=>store.del(k));renderLogin();return}
  if(ONLINE&&sinBloques()){inicioSinBloques();return}
  const r=ROLES[S.rol];const team=S.equipo?EQ[S.equipo].nombre:(S.cargo||r.nom);
  const tabs=[];
  if(r.perm.some(p=>['prod','corte','paro','nc'].includes(p))||can('descarte')||can('mpin')||can('programa'))tabs.push(['registro','Registro']);
  else if(can('cierre'))tabs.push(['cierre','Cierre de paros']);
  if(can('rep'))tabs.push(['rep','Reporte del día']);
  if(can('dash'))tabs.push(['dash','Dashboard']);
  if(ROLES[S.rol])tabs.push(['plan','Plan correctivo']);
  tabs.push(['rank','Ranking']);
  if(can('bd'))tabs.push(['bd','Bases de datos']);else if(bdPermit().length)tabs.push(['bd',bdPermit().length>1?'Bases de datos':BDDEF[bdPermit()[0]].n]);
  if((can('costos')||can('param'))&&SEED.mp)tabs.push(['mp',SEED.mp.verCostos?'Consumo vs ficha':'Ficha y factores']);
  if(can('usr'))tabs.push(['usr','Usuarios y equipos']);
  if(!tabs.find(t=>t[0]===tab))tab=tabs[0][0];
  const mod=moduloActual(),selMod=negociosMenu().length>0,secc=(tabs.find(t=>t[0]===tab)||tabs[0])[1],avisoPush=pushPosible()&&!pushActivo();
  const chip=`<button class="mchip ${selMod?'sel':''}" data-mchip style="--mc:${mod.col};--mci:${mod.ink}" ${selMod?'aria-label="Negocio actual: '+mod.nom+'. Cambiar de negocio"':'tabindex="-1" aria-label="Negocio: '+mod.nom+'"'}>${bz(mod)}${mod.nom}${selMod?' ▾':''}</button>`;
  $('#app').innerHTML=`<header class="top" style="--mc:${mod.col}"><div class="in wrap"><button class="hb" id="hb" aria-label="Abrir menú" aria-expanded="false" aria-controls="mnu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>${avisoPush?'<span class="dot" title="Notificaciones sin activar"></span>':''}</button><img src="${LOGO_D}" alt="Duracreto"><div class="brand"><b>Duracreto 360</b><span>Plataforma de operaciones</span></div><div class="crumb-d">${chip}<span aria-hidden="true">›</span><b>${secc}</b></div><div class="who"><b>${esc(team)}</b>${esc(S.nombre)}</div><span class="ini" aria-hidden="true">${esc(String(S.nombre||'').split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase())}</span><button class="thm ref" id="refb" aria-label="Actualizar" title="Actualizar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 11-2.34-5.66"/><path d="M20 4v5h-5"/></svg></button></div>
  <div class="crumb"><div class="in2 wrap">${chip}<span aria-hidden="true">›</span><b>${secc}</b></div></div></header>${menuHTML(tabs,mod)}<div id="alertas"></div><div id="recorda"></div>
  ${DEMO?`<div class="demobar wrap"><span><b>Modo demostración.</b> Lo que cargue aquí se queda solo en este dispositivo y no llega a la base de datos de la planta.</span><button id="demoReset">Reiniciar demo</button></div>`:''}<main class="wrap" id="main"></main>`;
  $('#refb').onclick=actualizarTodo;conectarMenu();
  if(DEMO)$('#demoReset').onclick=()=>{LOCAL={produccion:[],cortes:[],noconf:[],paros:[],alertas:[],consumos:[]};store.set(LS,LOCAL);loadDB();view='home';render();toast('Demostración reiniciada.')};
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=async()=>{menuAbierto=negAbierto=false;document.body.style.overflow='';tab=b.dataset.tab;cierreSel=null;store.set(TAB,tab);view='home';render();if(ONLINE&&Date.now()-lastLoad>FRESCO)refrescoFondo()});
  if(tab==='registro')renderRegistro();else if(tab==='rep')renderRep();else if(tab==='dash')renderDash();else if(tab==='rank')renderRank();else if(tab==='bd')renderBD();else if(tab==='mp')renderMP();else if(tab==='plan')renderPlan();else if(tab==='cierre')renderCierre(true);else renderUsers();
  pintarAlertas();refrescarPush();pintarRecordatorio();
  marcarFijo();revisar360();
  if(menuAbierto&&!escritorio()){document.body.style.overflow='hidden'}else{document.body.style.overflow='';window.scrollTo(0,0)}
}

/* Deslizar hacia abajo para actualizar (teléfono) */
(function(){const UM=90;let y0=null,x0=0,d=0;const el=()=>document.getElementById('ptr');
  const libre=()=>S&&!menuAbierto&&view!=='form'&&document.getElementById('modal').hidden&&window.scrollY<=0;
  addEventListener('touchstart',e=>{if(e.touches.length!==1||!libre()){y0=null;return}y0=e.touches[0].clientY;x0=e.touches[0].clientX;d=0},{passive:true});
  addEventListener('touchmove',e=>{if(y0==null)return;const dy=e.touches[0].clientY-y0,dx=Math.abs(e.touches[0].clientX-x0);if(dy<=0||dx>dy||window.scrollY>0){d=0;const p=el();p.style.opacity=0;p.style.transform='translateY(-60px)';return}
    d=Math.min(140,dy*.5);const p=el();p.classList.remove('vuelve');p.style.opacity=Math.min(1,d/50);p.style.transform=`translateY(${d}px) rotate(${d*3}deg)`;p.classList.toggle('listo',d>=UM)},{passive:true});
  addEventListener('touchend',()=>{if(y0==null)return;y0=null;const p=el();if(d>=UM){p.classList.add('vuelve','spin');p.style.transform=`translateY(${UM*.7}px)`;setTimeout(()=>location.reload(),250)}else{p.classList.add('vuelve');p.style.opacity=0;p.style.transform='translateY(-60px)'}d=0},{passive:true});
})();
let refAviso=0;
function actualizarTodo(){if(view==='form'&&Date.now()-refAviso>4000){refAviso=Date.now();toast('Toque otra vez para actualizar. Se borrará lo que lleva escrito en el formulario.');return}
  $('#refb').classList.add('spin');setTimeout(()=>location.reload(),150)}

function renderLogin(){
  $('#app').innerHTML=`${thmBtn('login-thm')}<div class="login wrap"><form class="card" id="lf" novalidate>
   <img src="${temaActual()==='dark'?LOGO_D:LOGO_L}" alt="Duracreto">
   <h1>Duracreto 360</h1><p class="eyebrow">Plataforma de operaciones</p><p class="sub">Inicie sesión una sola vez; el teléfono la recordará.</p>
   <div class="field"><label for="lu">Usuario</label><input class="in-ctl" id="lu" autocomplete="username" autocapitalize="none" placeholder="ej. grupo1"></div>
   <div class="field"><label for="lp">Contraseña</label><input class="in-ctl" id="lp" type="password" autocomplete="current-password"></div>
   <div class="errmsg" id="le" hidden>Usuario o contraseña incorrectos. Revise e intente de nuevo.</div>
   <button class="btn primary" type="submit" style="margin-top:8px">Ingresar</button>${DEMO?'<p class="note" style="margin-top:16px;text-align:center">Demostración · usuario <b>demo</b> · contraseña <b>Bloques2026</b></p>':''}
  </form></div>`;
  $('#thm').onclick=cambiarTema;
  $('#lf').onsubmit=async e=>{e.preventDefault();const u=$('#lu').value.trim().toLowerCase();
    if(ONLINE){const b=$('#lf button[type=submit]');b.disabled=true;b.textContent='Ingresando…';try{const j=await api('login',{u,p:$('#lp').value});
      if(!j.ok){$('#le').textContent=j.error==='credenciales'?'Usuario o contraseña incorrectos. Revise e intente de nuevo.':j.error;$('#le').hidden=false;b.disabled=false;b.textContent='Ingresar';return}
      S=Object.assign({token:j.token},j.user);store.set(SS,S);tab=null;if(sinBloques()){inicioSinBloques();return}pantallaCarga('Cargando información…');await cargarDatos();render()}
      catch(err){$('#le').textContent='No hay conexión. Revise el internet e intente de nuevo.';$('#le').hidden=false;b.disabled=false;b.textContent='Ingresar'}return}
    const h=await sha($('#lp').value);
    const usr=SEED.usuarios.find(x=>x.u===u&&x.hash===h);if(!usr){$('#le').hidden=false;return}
    S={u:usr.u,nombre:usr.nombre,rol:usr.rol,equipo:usr.equipo,cargo:usr.cargo};store.set(SS,S);tab=null;render()};
}

/* ===================== Registro (app móvil) ===================== */
let homeSel='';
function metaColor(p){return p>=.85?['ok','Por cumplir']:p>=.5?['blue','Más de la mitad']:p>=.25?['warn','A medias']:['bad','Lejos de la meta']}
/* Meta (desde 19-oct): 15,120 unidades eq. B6" por turno (1,260 ciclos × 12) × 3 turnos × días hábiles del mes */
const metaTurnoU=()=>CFG.metaTurno||15120;
function metaMes(ym){return metaTurnoU()*3*diasMes(ym).filter(habil).length}
function metaBar(eqId){const ym=todayISO().slice(0,7),meta=eqId?metaMes(ym)/3:metaMes(ym);
  const v=DB.produccion.filter(r=>r.fecha.slice(0,7)===ym&&(!eqId||r.equipo===eqId)).reduce((s,r)=>s+eqv(r),0),p=v/meta,[c,l]=metaColor(p);
  return `<section class="metacard"><div class="mh"><span class="lbl">Meta de ${MESES[+ym.slice(5)-1].toLowerCase()} · ${eqId?EQ[eqId].nombre:'planta completa'}</span><span class="pill ${c}">${l}</span></div>
   <div class="mpct num" style="color:var(--${c})">${pct(p,1)}</div><div class="mbar" role="img" aria-label="Avance ${pct(p,1)}"><i style="width:${Math.max(2,Math.min(100,p*100))}%;background:var(--${c})"></i></div>
   <div class="mf num"><span><b>${fmt(v)}</b> de ${fmt(meta)}</span><span>Faltan <b>${fmt(Math.max(0,meta-v))}</b></span></div><p class="note" style="margin:6px 0 0">Unidades equivalentes a Bloque de 6"</p></section>`}
const corteKey=r=>r.fecha+'ABC'.indexOf(r.turno)+((r.turno==='C'&&r.hora<'12:00')?'1':'0')+r.hora;
const ckT=r=>'ABC'.indexOf(r.turno)+((r.turno==='C'&&r.hora<'12:00')?'1':'0')+r.hora;
/* Jornada: el Turno C pertenece al día en que inicia (10:00 pm). Después de medianoche sigue siendo la jornada de ayer. */
function fechaJornada(turno){const d=new Date();if(turno==='C'&&d.getHours()<12)d.setDate(d.getDate()-1);return iso(d)}
function ultimoCorte(eqId){return DB.cortes.filter(r=>r.equipo===eqId).sort((a,b)=>corteKey(b).localeCompare(corteKey(a)))[0]}
function ultimos3(eqId){const g={};DB.produccion.filter(r=>!eqId||r.equipo===eqId).forEach(r=>g[r.fecha]=(g[r.fecha]||0)+r.unidades);return Object.keys(g).sort().reverse().slice(0,3).map(d=>[d,g[d]])}
const lista=rows=>rows.length?`<ul>${rows.map(r=>`<li><span>${r[0]}</span><b class="num">${r[1]}</b></li>`).join('')}</ul>`:'<p class="note">Sin registros todavía.</p>';
function renderRegistro(){
  if(view==='form')return renderForm();
  if(view==='done')return renderDone();
  if(view==='cierre')return renderCierre(false);
  if(view==='mpin')return renderEntradaMP();
  if(view==='programa')return renderProgramados();
  const m=$('#main');const eq=S.equipo?EQ[S.equipo]:null;
  const h=new Date().getHours();const sal=h<12?'Buenos días':h<19?'Buenas tardes':'Buenas noches';
  const tiles=[['prod','t1','Reporte de producción','Al terminar el turno: ciclos, unidades y foto del tablero'],['corte','t2','Hacer corte','Muestreo durante el turno para medir el rendimiento'],['paro','t4','Reportar paro','Paros por fallas, energía, materiales o personal'],['cons','t5','Reportar consumo','Materiales usados en el turno: cemento, arenas, grava, aditivo y agua'],['nc','t3','Producto no conforme','Producto de segunda o desecho (Control de calidad)'],['descarte','t3','Descarte por daño','Unidades que se dañan en la máquina o se caen en el traslado'],['cierre','t6','Cierre de paros','Contexto y solución de los paros terminados'],['mpin','t5','Ingreso de materia prima','Cemento, aditivo, arenas y grava que entran a la planta (guía de remisión)'],['programa','t7','Paro programado','Mantenimiento presupuestado: inicio, fin y cierre del paro de la planta']].filter(t=>can(t[0])) /* «Cierre de paros» también para quien tiene el acceso extra (p. ej. jefa de planta): si tiene pestaña Registro, ahí ve el botón */;
  const nPend=can('cierre')?pendCierre().length:0;
  const tileB=t=>`<button class="tile ${t[1]}" data-f="${t[0]}"><div class="ic">${ICON[t[0]]||ICON.nc}</div><div><b>${t[2]}</b><span>${t[3]}</span></div>${t[0]==='cierre'&&nPend?`<span class="badge" aria-label="${nPend} pendientes">${nPend}</span>`:''}</button>`;
  const conSos=can('alerta')&&(!!S.equipo||S.rol==='MANTENIMIENTO');
  const tilesHTML=tiles.length?`<div class="tiles">${tiles.map(t=>t[0]==='paro'&&conSos?`<div class="tile-row">${tileB(t)}<button class="sos" id="sos" aria-label="Avisar a jefes y gerencia que hay un paro" title="Avisar que hay un paro">${ICON.sos}</button></div><div id="alstate"></div>`:tileB(t)).join('')}</div>`:'';
  let body;
  if(eq){
    const uc=ultimoCorte(eq.id);
    body=tilesHTML+`<div class="recent"><h3>Último corte</h3>${lista(uc?[[`${dmy(uc.fecha)} · ${uc.hora}`,fmt(uc.unidades)+' u']]:[])}
      <h3 style="margin-top:18px">Producción · últimos 3 días</h3>${lista(ultimos3(eq.id).map(([d,u])=>[dmy(d),fmt(u)+' u']))}</div>`+`<div style="margin-top:22px">${metaBar(eq.id)}</div>`;
  }else if(S.rol==='CALIDAD'){
    const ym=todayISO().slice(0,7),N=DB.noconf.filter(r=>r.fecha.slice(0,7)===ym),seg=N.filter(r=>r.clase==='Segunda').reduce((s,r)=>s+r.cantidad,0),des=N.filter(r=>esDes(r)).reduce((s,r)=>s+r.cantidad,0);
    const last=DB.noconf.filter(r=>r.usuario===S.u).sort((a,b)=>b.registro.localeCompare(a.registro)).slice(0,5);
    body=tilesHTML+`<div class="recent"><h3>Mis últimos registros</h3>${lista(last.map(r=>[`${dmy(r.fechaProd)} · ${r.clase}`,fmt(r.cantidad)+' u']))}</div>`+`<div style="margin-top:22px">`+`<section class="metacard"><div class="mh"><span class="lbl">No conformes acumulados en ${MESES[+ym.slice(5)-1].toLowerCase()}</span></div>
      <div class="ncsum num"><div><b style="color:var(--gold)">${fmt(seg)}</b><span>De segunda</span></div><div><b style="color:var(--bad)">${fmt(des)}</b><span>Desecho y daños</span></div><div><b>${fmt(seg+des)}</b><span>Total</span></div></div></section>`+`</div>`;
  }else if(S.rol==='ALMACEN'){
    const ym=todayISO().slice(0,7),E=(DB.entradasmp||[]).filter(r=>r.usuario===S.u).sort((a,b)=>b.registro.localeCompare(a.registro));
    body=tilesHTML+`<div class="recent"><h3>Mis últimos ingresos</h3>${lista(E.slice(0,6).map(r=>[`${dmy(r.fecha)} · ${esc(r.material)} · guía ${esc(r.guia)}`,fmtQ(r.cantidad)+' '+esc(r.unidad)]))}<p class="note" style="margin-top:10px">Ingresos registrados en ${MESES[+ym.slice(5)-1].toLowerCase()}: ${E.filter(r=>r.fecha.slice(0,7)===ym).length}</p></div>`;
  }else if(S.rol==='MANTENIMIENTO'){
    const P=pendCierre().slice(0,6);
    body=tilesHTML+`<div class="recent"><h3>Paros pendientes de cierre</h3>${lista(P.map(i=>[itemTitulo(i),i.cierre?i.cierre.estado:'Sin revisar']))}</div>`;
  }else{
    const KN={produccion:'Producción',cortes:'Corte',paros:'Paro',noconf:'No conforme'};
    const nuevos=['produccion','cortes','paros','noconf'].flatMap(k=>DB[k].filter(r=>!r.migrado).map(r=>({...r,kind:k}))).sort((a,b)=>b.registro.localeCompare(a.registro)).slice(0,6);
    body=tilesHTML+`<div class="recent"><h3>Registros nuevos</h3>${lista(nuevos.map(r=>[`${KN[r.kind]} · ${dmy(r.fecha||r.fechaProd)}`,r.unidades!=null?fmt(r.unidades)+' u':r.cantidad!=null?fmt(r.cantidad)+' u':r.minutos+' min']))}</div>`;
  }
  m.innerHTML=`<div class="col"><div class="hello"><h2>${sal}, ${esc(S.nombre.split(' ')[0])}</h2>
   <p>${eq?`${esc(eq.nombre)} · Turno asignado: ${TURNOS[eq.turno].lbl}`:esc(ROLES[S.rol].nom)} · ${dmy(todayISO())}</p></div>${body}</div>`;
  document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{if(b.dataset.f==='mpin'){empF={};view='mpin';render();return}if(b.dataset.f==='programa'){view='programa';render();return}if(b.dataset.f==='cierre'){cierreSel=null;cierreTab='pend';view='cierre';render();return}if(b.dataset.f==='prod'&&necesitaVentana()){const t=turnoDelMomento('prod'),f=fechaJornada(t);if(!prodPermitida(f,t)){modalSolicitud(f,t);return}}form={tipo:b.dataset.f,v:{}};view='form';render()});
  document.querySelectorAll('[data-hs]').forEach(b=>b.onclick=()=>{homeSel=b.dataset.hs;renderRegistro()});
  if($('#sos'))$('#sos').onclick=confirmarAviso;
  if(S.rol==='LIDER'&&S.equipo)setTimeout(preguntarInicio,350);
  pintarAlertas();
}

/* ===================== Ingreso de materia prima (Almacén) ===================== */
const MP_IN={'Cemento':{base:'kg',u:['kg'],d:'A granel, en kg'},'Aditivo':{base:'galones',u:['galones','litros'],d:'Adiblock u otro aditivo'},'Arena Santa Elena':{base:'m³',u:['m³'],d:'Agregado'},'Arena San Jorge':{base:'m³',u:['m³'],d:'Agregado'},'Grava 3/8"':{base:'m³',u:['m³'],d:'Agregado'}};
const MP_F={'kg':1,'toneladas':1000,'bolsas de 42.5 kg':42.5,'m³':1,'galones':1,'litros':1/3.785};
let empF={};
function renderEntradaMP(){const m=$('#main');const d=new Date();const hh=pad(d.getHours())+':'+pad(d.getMinutes());
  const mat=empF.material||'',U=mat?MP_IN[mat].u:[];
  const ult=(DB.entradasmp||[]).filter(r=>can('usr')||r.usuario===S.u).sort((a,b)=>b.registro.localeCompare(a.registro)).slice(0,8);
  m.innerHTML=`<div class="col"><div class="formhead"><button id="back" aria-label="Volver">←</button><div><h2>Ingreso de materia prima</h2><p>Un registro por cada guía de remisión</p></div></div><form id="ffe" novalidate>
   <div class="field" data-k="material"><span class="lbl">Material</span><div class="choice-grid" id="empMat">${Object.entries(MP_IN).map(([k,v])=>`<button type="button" class="choice" data-v="${esc(k)}" aria-pressed="${mat===k}">${esc(k)}<small>${v.d}</small></button>`).join('')}</div></div>
   <div class="field" data-k="guia"><label for="eGuia">Número de guía de remisión</label><input class="in-ctl" id="eGuia" type="text" autocomplete="off" placeholder="Ej. 000-001-09-00012345" value="${esc(empF.guia||'')}"></div>
   <div class="row2"><div class="field" data-k="cantidad"><label for="eCant">Cantidad</label><input class="in-ctl bigNum num" id="eCant" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(empF.cantidad||'')}"></div>
   <div class="field" data-k="unidad"><label for="eUni">Unidad</label><select class="in-ctl" id="eUni" ${mat?'':'disabled'}>${mat?U.map(u=>`<option ${empF.unidad===u?'selected':''}>${u}</option>`).join(''):'<option>Elija el material</option>'}</select></div></div>
   <div class="row2"><div class="field" data-k="fecha"><label for="eFecha">Fecha del ingreso</label><input class="in-ctl" type="date" id="eFecha" value="${empF.fecha||todayISO()}"></div>
   <div class="field" data-k="hora"><label for="eHora">Hora</label>${hora12('eHora',empF.hora||hh)}</div></div>
   <p class="note" style="margin:-6px 0 14px">La fecha y la hora se llenan solas; cámbielas solo si registra un ingreso que llegó antes.</p>
   <div class="field"><label for="eOrig">Proveedor u origen (opcional)</label><input class="in-ctl" id="eOrig" type="text" autocomplete="off" placeholder="Ej. Planta de trituración San Jorge" value="${esc(empF.origen||'')}"></div>
   <div class="field"><label for="eNota">Nota (opcional)</label><textarea class="in-ctl" id="eNota" placeholder="Ej. llegó con 2 bolsas rotas">${esc(empF.nota||'')}</textarea></div>
   <button class="btn primary" type="submit" id="eSend">Registrar ingreso</button></form>
   <div class="recent" style="margin-top:22px"><h3>${can('usr')?'Últimos ingresos':'Mis últimos ingresos'}</h3>${lista(ult.map(r=>[`${dmy(r.fecha)} ${esc(r.hora)} · ${esc(r.material)} · guía ${esc(r.guia)}`,fmtQ(r.cantidad)+' '+esc(r.unidad)]))}</div></div>`;
  const keep=()=>{empF.guia=$('#eGuia').value;empF.cantidad=$('#eCant').value;empF.unidad=$('#eUni').value;empF.fecha=$('#eFecha').value;empF.hora=$('#eHora').value;empF.origen=$('#eOrig').value;empF.nota=$('#eNota').value};
  $('#back').onclick=()=>{empF={};view='home';render()};
  $('#empMat').onclick=e=>{const b=e.target.closest('.choice');if(!b)return;keep();empF.material=b.dataset.v;empF.unidad=MP_IN[b.dataset.v].u[0];renderEntradaMP()};
  $('#eCant').addEventListener('input',e=>{e.target.value=e.target.value.replace(/[^\d.,]/g,'').slice(0,12)});
  $('#ffe').onsubmit=async e=>{e.preventDefault();keep();
    document.querySelectorAll('#ffe .field.err').forEach(f=>{f.classList.remove('err');f.querySelector('.errmsg')?.remove()});
    const q=Number(String(empF.cantidad||'').replace(/,/g,''));const bad=[];if(!empF.material)bad.push('material');if(!String(empF.guia||'').trim())bad.push('guia');if(!(q>0))bad.push('cantidad');if(!empF.fecha)bad.push('fecha');if(!empF.hora)bad.push('hora');
    if(!bad.length&&empF.fecha+' '+empF.hora>todayISO()+' '+hh)bad.push('fecha');
    if(bad.length){bad.forEach(k=>{const f=document.querySelector(`#ffe [data-k="${k}"]`);if(f){f.classList.add('err');f.insertAdjacentHTML('beforeend',`<span class="errmsg">${k==='material'?'Elija el material.':k==='cantidad'?'Escriba una cantidad mayor que cero.':k==='fecha'&&empF.fecha?'La fecha y hora no puede ser futura.':'Este dato es obligatorio.'}</span>`)}});toast('Faltan datos. Revise los campos marcados en rojo.');return}
    const rec={material:empF.material,cantidad:q,unidad:empF.unidad,guia:String(empF.guia).trim(),fecha:empF.fecha,hora:empF.hora,origen:empF.origen||'',nota:empF.nota||''};
    const b=$('#eSend');b.disabled=true;b.textContent='Guardando…';
    try{let r;if(ONLINE){r=await api('entradaMP',{rec});if(!r.ok){b.disabled=false;b.textContent='Registrar ingreso';toast(r.error||'No se pudo guardar');return}}
      else{const id='EM-demo'+((DB.entradasmp||[]).length+1);r={ok:true,id,rec:{id,registro:todayISO()+' '+hh,fecha:rec.fecha,hora:rec.hora,material:rec.material,cantidad:q,unidad:rec.unidad,base:q*MP_F[rec.unidad],ubase:MP_IN[rec.material].base,guia:rec.guia,origen:rec.origen,usuario:S.u,nota:rec.nota}}}
      (DB.entradasmp=DB.entradasmp||[]).push(r.rec);empF={};toast(`Ingreso ${r.id} registrado: ${fmtQ(q)} ${rec.unidad} de ${rec.material}.`);renderEntradaMP()}
    catch(err){b.disabled=false;b.textContent='Registrar ingreso';if(err.message!=='sesion')toast('Sin conexión. Revise el internet e intente de nuevo.')}};
}
const teamChip=id=>`<span class="chip"><span class="dot" style="background:var(${TEAMCOL[id]})"></span>${EQ[id].nombre.replace('Equipo ','')}</span>`;

const prodOptions=sel=>{const g={};SEED.productos.forEach(p=>(g[p.linea]=g[p.linea]||[]).push(p));return `<option value="">Seleccione el producto</option>`+Object.entries(g).map(([l,ps])=>`<optgroup label="${l}">${ps.map(p=>`<option value="${p.id}" ${sel===p.id?'selected':''}>${p.nombre}</option>`).join('')}</optgroup>`).join('')};
const turnoOptions=sel=>`<option value="">Seleccione el turno</option>`+Object.entries(TURNOS).map(([k,t])=>`<option value="${k}" ${sel===k?'selected':''}>${t.lbl}</option>`).join('');
const eqField=(id,sel,extra)=>S.equipo&&!extra?`<div class="field"><span class="lbl">Grupo</span><div class="fixedteam"><span class="chip"><span class="dot" style="background:var(${TEAMCOL[S.equipo]})"></span>${EQ[S.equipo].nombre}</span><span class="note">Líder: ${esc(EQ[S.equipo].lider)}</span></div></div>`:
 `<div class="field" data-k="${id}"><label for="${id}">${extra?'Grupo de origen':'Grupo'}</label><select class="in-ctl" id="${id}"><option value="">Seleccione el grupo</option>${SEED.equipos.map(e=>`<option value="${e.id}" ${sel===e.id?'selected':''}>${e.nombre} - ${esc(e.lider)}</option>`).join('')}${extra?`<option value="ND" ${sel==='ND'?'selected':''}>No identificado</option>`:''}</select></div>`;
const numField=(id,label,hint)=>`<div class="field" data-k="${id}"><label for="${id}">${label}</label><input class="in-ctl bigNum num" id="${id}" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="0">${hint?`<span class="hint">${hint}</span>`:''}</div>`;
const MATS=[['cemento','Cemento','kg'],['arenaSE','Arena Santa Elena','kg'],['arenaSJ','Arena San Jorge','kg'],['grava','Grava 3/8"','kg'],['aditivo','Aditivo','L'],['agua','Agua','L']];
const numMat=s=>{s=String(s||'').trim();if(!s)return '';s=s.replace(/,(?=\d{3}(?!\d))/g,'').replace(',','.');return /^\d*\.?\d*$/.test(s)&&s!=='.'?s:'x'};
const matField=([id,label,u])=>`<div class="field" data-k="${id}"><label for="${id}">${esc(label)}</label><div class="uw"><input class="in-ctl bigNum num" id="${id}" type="text" inputmode="decimal" autocomplete="off" placeholder="0" data-mat><span class="u">${u==='kg'?'kg':'litros'}</span></div></div>`;
const photoField=(lbl='Foto del tablero de la máquina',hint='La foto es la evidencia de que el dato coincide con la pantalla de la máquina.')=>`<div class="field" data-k="foto"><span class="lbl">${lbl}</span><div class="photo" id="photo"><div class="btns"><label class="btn ghost small" for="fcam">Tomar foto</label><label class="btn ghost small" for="fgal">Elegir de galería</label></div>
 <input type="file" id="fcam" accept="image/*" capture="environment" hidden><input type="file" id="fgal" accept="image/*" hidden><div class="fpw"><img id="fprev" alt="Foto cargada" hidden><div class="scanov" aria-hidden="true"><i></i><b class="sc1"></b><b class="sc2"></b><b class="sc3"></b><b class="sc4"></b><span id="scanTxt">Analizando la imagen…</span></div></div><span class="hint" id="fhint">${hint}</span></div></div>`;

function renderForm(){
  const t=form.tipo,m=$('#main');const eq=S.equipo?EQ[S.equipo]:null;const defT=turnoDelMomento(t);
  const head={prod:['Reporte de producción','Cierre del turno'],corte:['Hacer corte','Muestreo de rendimiento · hora '+nowHM()],nc:['Producto no conforme','Control de calidad'],descarte:['Descarte por daño','Unidades dañadas o caídas durante la producción'],paro:['Reportar paro','Paro de producción'],cons:['Reportar consumo','Materiales usados en el turno']}[t];
  let body='';
  const fecha=`<div class="field" data-k="fecha"><label for="fecha">${esNC(t)?'Fecha de registro':'Fecha de producción'}</label><input class="in-ctl" type="date" id="fecha" value="${esNC(t)?todayISO():fechaJornada(defT)}"><span class="hint">${esNC(t)?'Hoy por defecto.':'El Turno C se reporta con la fecha del día en que inició (10:00 pm), aunque termine a las 6:00 am del día siguiente.'}</span></div>`;
  const turno=`<div class="field" data-k="turno"><label for="turno">Turno trabajado</label><select class="in-ctl" id="turno">${turnoOptions(defT)}</select></div>`;
  if(t==='prod'||t==='corte'){
    body=fecha+turno+eqField('equipo')+`<div class="field" data-k="producto"><label for="producto">Producto</label><select class="in-ctl" id="producto">${prodOptions('')}</select></div>`+
     numField('ciclos',t==='corte'?'Ciclos acumulados del turno':'Ciclos producidos','Copie el número que muestra la pantalla de la máquina.')+
     numField('unidades',t==='corte'?'Unidades acumuladas del turno':'Unidades producidas')+`<div id="chk"></div>`+photoField();
  }else if(t==='cons'){
    body=fecha+turno+`<div id="corteBox"></div>`+eqField('equipo')+`<div class="field" data-k="producto"><label for="producto">Producto</label><select class="in-ctl" id="producto">${prodOptions('')}</select></div>`+
     `<div class="field" data-k="tolvas"><span class="lbl">¿Qué agregado hay en cada tolva?</span><div class="tolvas">${[1,2,3].map(n=>`<div class="tv"><label for="tv${n}">Tolva ${n}</label><select class="in-ctl" id="tv${n}"></select></div>`).join('')}</div></div>`+
     photoField('Foto de la pantalla de consumo','La app lee de la foto el cemento, las tolvas, el agua y el aditivo (columna «Real»). Tómela de frente, que se vea toda la tabla.');
  }else if(t==='nc'){
    body=fecha+`<div class="field" data-k="fechaProd"><label for="fechaProd">Fecha de producción del producto</label><input class="in-ctl" type="date" id="fechaProd" value="${iso(new Date(Date.now()-864e5))}"><span class="hint">¿Qué día se fabricó el producto defectuoso?</span></div>`+
     eqField('equipo','', true)+`<div class="field" data-k="producto"><label for="producto">Producto</label><select class="in-ctl" id="producto">${prodOptions('')}</select></div>`+
     numField('cantidad','Cantidad de unidades')+
     `<div class="field" data-k="clase"><span class="lbl">Clasificación</span><div class="choice-grid" id="clase"><button type="button" class="choice" data-v="Segunda" aria-pressed="false">Segunda calidad<small>Se almacena aparte y se vende a menor precio</small></button><button type="button" class="choice" data-v="Desecho" aria-pressed="false">Desecho<small>Se descarta, no se vende</small></button></div></div>`+
     photoField('Foto del producto no conforme','Tome la foto del lote o de las piezas defectuosas.')+`<div class="field"><label for="obs">Observación (opcional)</label><textarea class="in-ctl" id="obs" placeholder="Ej. fisuras, aristas rotas, color disparejo"></textarea></div>`;
  }else if(t==='descarte'){
    body=fecha+`<div class="field" data-k="fechaProd"><label for="fechaProd">Fecha de producción de las unidades</label><input class="in-ctl" type="date" id="fechaProd" value="${todayISO()}"><span class="hint">¿Qué día se fabricaron las unidades dañadas?</span></div>`+
     eqField('equipo','', true)+`<div class="field" data-k="producto"><label for="producto">Producto</label><select class="in-ctl" id="producto">${prodOptions('')}</select></div>`+
     numField('cantidad','Unidades descartadas')+
     `<div class="field" data-k="clase"><span class="lbl">¿Qué pasó?</span><div class="choice-grid" id="clase">${DANO_MOT.map(([v,d])=>`<button type="button" class="choice" data-v="${v}" aria-pressed="false">${v}<small>${d}</small></button>`).join('')}</div></div>`+
     photoField('Foto de las unidades dañadas','Tome la foto de las piezas descartadas.')+`<div class="field"><label for="obs">Observación (opcional)</label><textarea class="in-ctl" id="obs" placeholder="Ej. se cayó una tarima del montacargas en el patio"></textarea></div>`;
  }else{
    body=fecha+turno+eqField('equipo')+`<div class="row2"><div class="field" data-k="inicio"><label for="inicio">Hora inicio del paro</label>${hora12('inicio')}</div><div class="field" data-k="fin"><label for="fin">Hora en que arrancó</label>${hora12('fin')}</div></div><div class="note" id="dur" style="margin:-8px 0 14px"></div>`+
     `<div class="field" data-k="comentario"><label for="comentario">Explique qué pasó</label><textarea class="in-ctl" id="comentario" placeholder="Ej. se rompió la balinera del vibrador; se esperó al mecánico"></textarea></div>`+
     `<div class="field" data-k="causa"><span class="lbl">Causa principal</span><span class="hint" id="sughint" style="margin-top:-2px">Escriba primero qué pasó: la app le sugerirá la causa.</span><div class="choice-grid" id="causa">${SEED.causas.map(c=>`<button type="button" class="choice" data-v="${c.id}" aria-pressed="false">${c.nombre}<small>${c.desc}</small></button>`).join('')}</div></div>`;
  }
  m.innerHTML=`<div class="col"><div class="formhead"><button id="back" aria-label="Volver">←</button><div><h2>${head[0]}</h2><p>${head[1]}</p></div></div><form id="ff" novalidate>${body}<button class="btn primary" type="submit" id="send">${t==='cons'?'Verificar':'Cargar'}</button></form></div>`;
  $('#back').onclick=()=>{view='home';render()};
  if(!esNC(t)&&$('#turno')&&$('#fecha')){let manual=false;$('#fecha').addEventListener('input',()=>manual=true);$('#turno').addEventListener('change',()=>{if(!manual)$('#fecha').value=fechaJornada($('#turno').value)})}
  document.querySelectorAll('input[inputmode="numeric"]').forEach(i=>i.addEventListener('input',()=>{i.value=i.value.replace(/\D/g,'').slice(0,7);checkUnits()}));
  document.querySelectorAll('input[data-mat]').forEach(i=>i.addEventListener('input',()=>{i.value=i.value.replace(/[^\d.,]/g,'').slice(0,12)}));
  document.querySelectorAll('.choice-grid').forEach(g=>g.addEventListener('click',e=>{const b=e.target.closest('.choice');if(!b)return;g.querySelectorAll('.choice').forEach(x=>x.setAttribute('aria-pressed',x===b));form.v[g.id]=b.dataset.v}));
  ['fcam','fgal'].forEach(id=>{const i=$('#'+id);if(i)i.onchange=()=>i.files[0]&&loadPhoto(i.files[0])});
  const pr=$('#producto');if(pr&&!esNC(t))pr.onchange=checkUnits;
  if(t==='paro'){form.sug='';form.causaManual=false;let tmS;$('#comentario').addEventListener('input',()=>{clearTimeout(tmS);tmS=setTimeout(()=>{form.sug=sugerirCausa($('#comentario').value);pintarSugerencia()},250)});
    $('#causa').addEventListener('click',e=>{if(e.target.closest('.choice')){form.causaManual=true;setTimeout(pintarSugerencia,0)}});}
  if(t==='paro'){const al=form.alerta||paroActivo(S.equipo);if(al&&!al.prol&&!$('#inicio').value){$('#inicio').value=al.registro.slice(11);$('#turno').value=al.turno;$('#fecha').value=fechaTurnoAl(al)}const u=()=>{const a=$('#inicio').value,b=$('#fin').value;$('#dur').textContent=a&&b?`Duración: ${minutos(a,b)} minutos (${(minutos(a,b)/60).toFixed(1)} h)`:''};$('#inicio').oninput=u;$('#fin').oninput=u}
  if(t==='cons'){pintarTolvas();const pv=form.prev;if(pv){['fecha','turno','producto'].forEach(k=>{if(pv[k]&&$('#'+k))$('#'+k).value=pv[k]})}
    pintarCorte();['turno','fecha'].forEach(k=>$('#'+k).addEventListener('change',()=>setTimeout(pintarCorte,0)));
    if(form.v.foto){const pi=$('#fprev');pi.src=form.v.foto;pi.hidden=false;$('#fhint').textContent='Foto lista. Puede cambiarla con los botones de arriba.'}}
  $('#ff').onsubmit=e=>{e.preventDefault();submit()};
}
/* ---------- Consumo: tolvas + lectura de la foto ---------- */
const AGR=[['arenaSE','Arena Santa Elena'],['arenaSJ','Arena San Jorge'],['grava','Grava 3/8"']],AGN=Object.fromEntries(AGR);
const TVK=()=>'dc_tolvas_'+(S&&S.u);
function pintarTolvas(){if(!form.tolvas)form.tolvas=(store.get(TVK())||[]).slice(0,3);const o=form.tolvas;
  const t1=$('#tv1'),t2=$('#tv2'),t3=$('#tv3');
  t1.innerHTML=`<option value="">Seleccione…</option>`+AGR.map(([k,n])=>`<option value="${k}" ${o[0]===k?'selected':''}>${esc(n)}</option>`).join('');
  const r2=AGR.filter(([k])=>k!==o[0]);t2.disabled=!o[0];
  t2.innerHTML=o[0]?`<option value="">Seleccione…</option>`+r2.map(([k,n])=>`<option value="${k}" ${o[1]===k?'selected':''}>${esc(n)}</option>`).join(''):`<option value="">Primero la tolva 1</option>`;
  const r3=o[0]&&o[1]?AGR.filter(([k])=>k!==o[0]&&k!==o[1]):[];if(r3.length)o[2]=r3[0][0];else o.length=Math.min(o.length,2);
  t3.disabled=true;t3.innerHTML=r3.length?`<option>${esc(r3[0][1])}</option>`:`<option>Se completa sola</option>`;
  t1.onchange=()=>{form.tolvas=[t1.value].filter(Boolean);pintarTolvas()};t2.onchange=()=>{form.tolvas=[o[0],t2.value].filter(Boolean);pintarTolvas()}}
/* ---------- Turno C: corte de medianoche (dos fotos que se suman) ---------- */
const PARTE_TXT={unico:'Una sola foto (sin corte)',medianoche:'Corte de medianoche',cierre:'Cierre (después del corte)'};
function medianocheCargada(f){return (DB.consumos||[]).find(c=>c.equipo===S.equipo&&c.fecha===f&&c.turno==='C'&&c.parte==='Corte de medianoche')}
function pintarCorte(){const box=$('#corteBox');if(!box)return;const t=$('#turno')?.value,f=$('#fecha')?.value;
  if(t!=='C'){box.innerHTML='';form.v.parte='unico';return}
  const med=medianocheCargada(f);
  if(med){form.v.parte='cierre';box.innerHTML=`<div class="verifbox duda" style="margin:0 0 16px"><b class="t">Esta es la foto del cierre</b>El corte de medianoche de este turno ya está cargado (${esc(med.registro.slice(11))}). Ahora suba la foto de la pantalla al terminar el turno.</div>`;return}
  if(form.v.parte==='cierre')form.v.parte='';
  box.innerHTML=`<div class="field" data-k="parte"><span class="lbl">¿Hizo corte de medianoche?</span><div class="choice-grid" id="parteG">
    <button type="button" class="choice" data-v="medianoche" aria-pressed="${form.v.parte==='medianoche'}">Sí, hice corte<small>Esta es la foto de medianoche. Al cierre del turno subirá la segunda.</small></button>
    <button type="button" class="choice" data-v="unico" aria-pressed="${form.v.parte==='unico'}">No hice corte<small>Una sola foto al terminar el turno.</small></button></div></div>`;
  $('#parteG').onclick=e=>{const b=e.target.closest('.choice');if(!b)return;form.v.parte=b.dataset.v;$('#parteG').querySelectorAll('.choice').forEach(x=>x.setAttribute('aria-pressed',x===b));$('[data-k="parte"]').classList.remove('err');$('[data-k="parte"] .errmsg')?.remove()}}
const LCF=[['cemento','Cemento','kg'],['t1','Tolva 1','kg'],['t2','Tolva 2','kg'],['t3','Tolva 3','kg'],['agua','Agua','L'],['aditivo','Aditivo','L']];
async function verificarConsumo(){const g=id=>{const e=$('#'+id);return e?e.value.trim():''};
  document.querySelectorAll('.field.err').forEach(f=>{f.classList.remove('err');f.querySelector('.errmsg')?.remove()});
  const val={fecha:g('fecha'),turno:g('turno'),producto:g('producto'),foto:form.v.foto},o=form.tolvas||[];
  const bad=['fecha','turno','producto','foto'].filter(k=>!val[k]);if(o.length<3)bad.push('tolvas');if(val.turno==='C'&&!form.v.parte)bad.push('parte');
  if(bad.length){bad.forEach(k=>{const f=document.querySelector(`[data-k="${k}"]`);if(f){f.classList.add('err');f.insertAdjacentHTML('beforeend',`<span class="errmsg">${k==='foto'?'Falta la foto.':k==='tolvas'?'Indique el agregado de cada tolva.':k==='parte'?'Indique si hizo corte de medianoche.':'Este dato es obligatorio.'}</span>`)}});document.querySelector('.field.err')?.scrollIntoView({behavior:'smooth',block:'center'});toast('Faltan datos. Revise los campos marcados en rojo.');return}
  store.set(TVK(),o);form.prev={fecha:val.fecha,turno:val.turno,producto:val.producto};
  const btn=$('#send');btn.disabled=true;btn.textContent='Leyendo la foto…';
  const ph=$('#photo');ph.classList.add('scanning');ph.scrollIntoView({behavior:'smooth',block:'center'});
  const pasos=['Analizando la imagen…','Detectando la tabla de consumo…','Leyendo cemento y tolvas…','Leyendo agua y aditivo…','Comprobando la fecha…'];let pi=0;const st=$('#scanTxt');const tick=setInterval(()=>{pi=(pi+1)%pasos.length;if(st)st.textContent=pasos[pi]},1100);
  const fin=()=>{clearInterval(tick);ph.classList.remove('scanning')};
  let res;
  try{if(ONLINE){res=await api('leerConsumo',{rec:{fecha:val.fecha,turno:val.turno,fotoData:val.foto}});if(!res.ok)throw new Error(res.error||'error')}
    else{await new Promise(r=>setTimeout(r,2800));const c=3000+Math.round(Math.random()*6000);res={id:'demo',lectura:{legible:true,fechaOk:true,cemento:{v:c},t1:{v:Math.round(c*4.6)},t2:{v:Math.round(c*5.1),opciones:[Math.round(c*5.1),Math.round(c*5.1)-100]},t3:{v:Math.round(c*3.1)},agua:{v:Math.round(c*.2)},aditivo:{faltante:true}}}}}
  catch(e){fin();btn.disabled=false;btn.textContent='Verificar';if(e.message!=='sesion')toast(e.message==='red'?'Sin conexión. Revise el internet e intente de nuevo.':'No se pudo leer la foto: '+e.message);return}
  fin();form.lect=res;form.val=val;form.eleg={};form.dig={};renderLectura()}
function renderLectura(){const m=$('#main'),r=form.lect.lectura||{},val=form.val,o=form.tolvas;const eq=EQ[S.equipo]||{};
  const fv=x=>Number.isInteger(+x)?fmt(+x):fmtQ(+x);
  const volver=`<button class="btn ghost" id="lcBack" style="margin-top:10px">Volver y cambiar la foto</button>`;
  let cuerpo;
  if(!r.legible||!form.lect.id)cuerpo=`<div class="verifbox duda"><b class="t">No pudimos leer la foto</b>Tome otra foto de la pantalla de consumo: de frente, más cerca, sin reflejos y que se vea toda la tabla.</div>${volver}`;
  else if(r.fechaOk===false)cuerpo=`<div class="verifbox"><b class="t">La fecha no coincide</b>La foto es del <b>${dmy(r.fechaFoto)}</b> y el reporte es del <b>${dmy(val.fecha)}</b> (Turno ${val.turno}). Revise la fecha o tome la foto correcta.</div>${volver}`;
  else{const fila=([k,l,u])=>{const x=r[k]||{faltante:true},nm=k[0]==='t'?`${l} · ${esc(AGN[o[+k[1]-1]])}`:l;
      if(x.opciones)return `<div class="lcrow duda"><span>${nm}<small>No se lee claro. Mire la pantalla y toque el número correcto:</small></span><div class="choice-grid lc" data-c="${k}">${x.opciones.map(v=>`<button type="button" class="choice" data-v="${v}" aria-pressed="${form.eleg[k]==v}">${fv(v)} ${u}</button>`).join('')}</div></div>`;
      if(x.faltante)return `<div class="lcrow duda"><span>${nm}<small>No se pudo leer. Escriba el número que muestra la pantalla:</small></span><div class="uw"><input class="in-ctl bigNum num" data-dig="${k}" inputmode="decimal" placeholder="0" value="${form.dig[k]??''}"><span class="u">${u==='kg'?'kg':'litros'}</span></div></div>`;
      return `<div class="lcrow"><span>${nm}</span><b class="num">${fv(x.v)} ${u}</b></div>`};
    cuerpo=`<div class="summary">${[['Fecha',dmy(val.fecha)],['Turno',TURNOS[val.turno].lbl],['Grupo',eq.nombre||''],['Producto',PR[val.producto].nombre]].map(x=>`<div><span class="note">${x[0]}</span><b>${esc(x[1])}</b></div>`).join('')}</div>
      <h3 class="lch">Leído de la foto</h3><div class="lcbox">${LCF.map(fila).join('')}</div>
      <img class="lcfoto" src="${val.foto}" alt="Foto de la pantalla de consumo">
      <button class="btn primary" id="lcOk">Cargar</button>${volver}`}
  m.innerHTML=`<div class="col"><div class="formhead"><button id="back" aria-label="Volver">←</button><div><h2>Revise el consumo</h2><p>Compare con la pantalla antes de cargar</p></div></div>${cuerpo}</div>`;
  const atras=()=>{view='form';renderForm()};$('#back').onclick=atras;if($('#lcBack'))$('#lcBack').onclick=atras;
  m.querySelectorAll('.choice-grid.lc').forEach(gr=>gr.onclick=e=>{const b=e.target.closest('.choice');if(!b)return;form.eleg[gr.dataset.c]=+b.dataset.v;gr.querySelectorAll('.choice').forEach(x=>x.setAttribute('aria-pressed',x===b))});
  m.querySelectorAll('[data-dig]').forEach(i=>i.oninput=()=>{i.value=i.value.replace(/[^\d.,]/g,'').slice(0,10);form.dig[i.dataset.dig]=i.value});
  if($('#lcOk'))$('#lcOk').onclick=()=>{
    const falta=LCF.filter(([k])=>{const x=r[k]||{faltante:true};return x.opciones?form.eleg[k]==null:x.faltante?(numMat(form.dig[k])===''||numMat(form.dig[k])==='x'):false});
    if(falta.length){toast('Complete: '+falta.map(x=>x[1]).join(', '));return}
    const md=$('#modal');md.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="cT"><div class="ic" style="background:var(--warn-bg);color:var(--warn)">${ICON.cons}</div><h2 id="cT">¿Los datos son correctos?</h2><p>Revise que coincidan con la pantalla. <b>Una vez cargados no se podrán cambiar.</b></p><button class="btn primary" id="cSi">Sí, cargar</button><button class="btn ghost" id="cNo">Revisar otra vez</button></div>`;
    md.hidden=false;md.onclick=e=>{if(e.target===md)md.hidden=true};$('#cNo').onclick=()=>md.hidden=true;
    $('#cSi').onclick=async()=>{const b=$('#cSi');b.disabled=true;b.textContent='Cargando…';
      const dig=Object.fromEntries(Object.entries(form.dig).map(([k,v])=>[k,+numMat(v)]));
      const rec={id:nextId('consumos','CN'),registro:stamp(),usuario:S.u,fecha:val.fecha,turno:val.turno,equipo:S.equipo,producto:val.producto,foto:'Foto adjunta',fotoData:val.foto,lecturaId:form.lect.id,elegidos:form.eleg,digitados:dig,tolvas:o.slice(),parte:val.turno==='C'?form.v.parte:'unico'};
      if(!ONLINE){const vv=k=>{const x=r[k];return x.opciones?form.eleg[k]:x.faltante?dig[k]:x.v};rec.cemento=vv('cemento');rec.agua=vv('agua');rec.aditivo=vv('aditivo');o.forEach((mat,i)=>rec[mat]=vv('t'+(i+1)));rec.ordenTolvas=o.map((mat,i)=>'T'+(i+1)+': '+AGN[mat]).join(' · ');rec.verif='Coincide';rec.parte=({unico:'Única (sin corte)',medianoche:'Corte de medianoche',cierre:'Cierre (después del corte)'})[rec.parte]}
      try{const saved=await addRec('consumos',rec);md.hidden=true;form.rec=saved||rec;form.kind='consumos';view='done';render()}
      catch(e){b.disabled=false;b.textContent='Sí, cargar';md.hidden=true;if(e.message!=='sesion')toast('No se pudo guardar: '+e.message)}}}}

function checkUnits(){const box=$('#chk');if(!box)return;form.forzar=false;const p=PR[$('#producto').value],c=+$('#ciclos').value,u=+$('#unidades').value;
  if(p&&p.upc&&c&&u){const exp=c*p.upc;if(Math.abs(u-exp)/exp>0.05){box.innerHTML=`<div class="warnbox">Revise los números: con ${fmt(c)} ciclos de ${p.nombre} se esperan unas <b>${fmt(exp)}</b> unidades (${p.upc} por ciclo). Si el tablero muestra ${fmt(u)}, puede cargar de todas formas.</div>`;return}}box.innerHTML=''}
function loadPhoto(file){const rd=new FileReader();rd.onload=()=>{const img=new Image();img.onload=()=>{const s=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);form.v.foto=c.toDataURL('image/jpeg',.72);const p=$('#fprev');p.src=form.v.foto;p.hidden=false;$('#fhint').textContent='Foto lista. Puede cambiarla con los botones de arriba.';$('[data-k="foto"]').classList.remove('err')};img.src=rd.result};rd.readAsDataURL(file)}

async function submit(){
  if(form.tipo==='cons')return verificarConsumo();
  const t=form.tipo,v=form.v,g=id=>{const e=$('#'+id);return e?e.value.trim():''};
  document.querySelectorAll('.field.err').forEach(f=>{f.classList.remove('err');f.querySelector('.errmsg')?.remove()});
  const need={prod:['fecha','turno','equipo','producto','ciclos','unidades','foto'],corte:['fecha','turno','equipo','producto','ciclos','unidades','foto'],nc:['fecha','fechaProd','equipo','producto','cantidad','clase','foto'],descarte:['fecha','fechaProd','equipo','producto','cantidad','clase','foto'],paro:['fecha','turno','equipo','inicio','fin','causa','comentario'],cons:['fecha','turno','equipo','producto',...MATS.map(x=>x[0]),'foto']}[t];
  const val={};need.forEach(k=>val[k]=t==='cons'&&MATS.some(x=>x[0]===k)?numMat(g(k)):k==='equipo'?(S.equipo&&!esNC(t)?S.equipo:g('equipo')):['foto','clase','causa'].includes(k)?v[k]:g(k));
  const bad=need.filter(k=>!val[k]||(['ciclos','unidades','cantidad'].includes(k)&&+val[k]<=0));
  if(t==='paro'&&val.inicio&&val.fin&&val.inicio===val.fin)bad.push('fin');
  const matIds=MATS.map(x=>x[0]);if(t==='cons')matIds.forEach(k=>{if(val[k]==='x'&&!bad.includes(k))bad.push(k)});
  if(!bad.length&&t==='cons'&&!matIds.some(k=>+val[k]>0)){toast('Escriba al menos una cantidad mayor que cero.');return}
  if(bad.length){bad.forEach(k=>{const f=document.querySelector(`[data-k="${k}"]`);if(f){f.classList.add('err');f.insertAdjacentHTML('beforeend',`<span class="errmsg">${k==='foto'?'Falta la foto.':matIds.includes(k)?(val[k]==='x'?'Revise el número: use punto para decimales.':'Escriba la cantidad (0 si no se usó).'):'Este dato es obligatorio.'}</span>`)}});document.querySelector('.field.err')?.scrollIntoView({behavior:'smooth',block:'center'});toast('Faltan datos. Revise los campos marcados en rojo.');return}
  if(t==='paro'&&form.horaOk!==val.inicio+'|'+val.fin){const r=await revisarHorasParo(val.turno,val.inicio,val.fin);if(!r)return;
    if(r.ini){val.inicio=r.ini;val.fin=r.fin;form.v.inicio=r.ini;form.v.fin=r.fin;$('#inicio').value=r.ini;$('#fin').value=r.fin;$('#inicio').dispatchEvent(new Event('input'))}}
  if(t==='paro'){form.sug=sugerirCausa(val.comentario);if(val.causa==='OTR'&&form.sug&&form.sug!=='OTR'&&!form.otraOk){const r=await confirmarOtra();if(!r)return;if(r==='OTR')form.otraOk=true;else{val.causa=r;form.v.causa=r;form.causaManual=true;pintarSugerencia()}}}
  if((t==='prod')&&$('#chk').innerHTML&&!form.forzar){form.forzar=true;toast('Los números no cuadran. Toque «Cargar» otra vez para confirmar.');return}
  if(t==='prod'&&!prodPermitida(val.fecha,val.turno)){modalSolicitud(val.fecha,val.turno);return}
  if(t==='prod'){const dup=DB.produccion.find(r=>r.fecha===val.fecha&&r.turno===val.turno&&r.equipo===val.equipo&&r.producto===val.producto);if(dup&&!form.dup){form.dup=true;toast('Ya existe un reporte igual para esa fecha y turno. Toque «Cargar» otra vez si es correcto.');return}}
  let rec,kind;const base={registro:stamp(),usuario:S.u};
  if(t==='prod'||t==='corte'){kind=t==='prod'?'produccion':'cortes';rec={id:nextId(kind,t==='prod'?'PR':'CO'),...base,fecha:val.fecha,turno:val.turno,equipo:val.equipo,producto:val.producto,ciclos:+val.ciclos,unidades:+val.unidades,foto:'Foto adjunta',fotoData:val.foto};if(t==='corte')rec.hora=nowHM()}
  else if(t==='nc'){kind='noconf';rec={id:nextId(kind,'NC'),...base,fecha:val.fecha,fechaProd:val.fechaProd,equipo:val.equipo,producto:val.producto,cantidad:+val.cantidad,clase:val.clase,obs:g('obs'),foto:'Foto adjunta',fotoData:val.foto}}
  else if(t==='descarte'){kind='noconf';rec={id:nextId(kind,'NC'),...base,fecha:val.fecha,fechaProd:val.fechaProd,equipo:val.equipo,producto:val.producto,cantidad:+val.cantidad,clase:DANO,motivo:val.clase,obs:'Motivo: '+val.clase+(g('obs')?' · '+g('obs'):''),foto:'Foto adjunta',fotoData:val.foto}}
  else if(t==='cons'){kind='consumos';rec={id:nextId(kind,'CN'),...base,fecha:val.fecha,turno:val.turno,equipo:val.equipo,producto:val.producto,foto:'Foto adjunta',fotoData:val.foto};matIds.forEach(k=>rec[k]=Math.round(+val[k]*100)/100)}
  else{kind='paros';rec={id:nextId(kind,'PA'),...base,fecha:val.fecha,turno:val.turno,equipo:val.equipo,inicio:val.inicio,fin:val.fin,minutos:minutos(val.inicio,val.fin),causa:val.causa,comentario:val.comentario,causaRev:'',subcausa:'',sugerida:form.sug||''}}
  const conFoto=['prod','corte','cons'].includes(t)&&ONLINE;
  const firma=conFoto?JSON.stringify([rec.fecha,rec.turno,rec.ciclos,rec.unidades,...MATS.map(x=>rec[x[0]]),(val.foto||'').length]):'';
  if(conFoto&&form.verifFirma===firma)rec.aceptarSinVerificar=true;
  $('#verifbox')?.remove();
  const btn=$('#send');btn.disabled=true;btn.textContent=conFoto?'Verificando la foto…':'Cargando…';
  try{const saved=await addRec(kind,rec);if(kind==='produccion')(DB.solicitudes||[]).forEach(x=>{if(x.equipo===rec.equipo&&x.fecha===rec.fecha&&x.turno===rec.turno&&x.estado==='Aprobada'&&!x.usada)x.usada=(saved||rec).id});form.rec=saved||rec;form.kind=kind;
    if(kind==='paros'){if(ONLINE){try{const j=await api('alertas');if(j.ok)DB.alertas=j.alertas}catch(e){}}else{(LOCAL.alertas||[]).forEach(a=>{if(a.equipo===rec.equipo&&a.estado!=='Resuelta'){a.estado='Resuelta';a.reanudo=rec.fin}});store.set(LS,LOCAL);DB.alertas=LOCAL.alertas.slice()}}
    view='done';render()}
  catch(e){btn.disabled=false;btn.textContent='Cargar';
    if(e.message==='fuera_horario'){modalSolicitud(val.fecha,val.turno);return}
    if(e.verif){mostrarVerif(e.verif,firma);return}
    if(e.message!=='sesion')toast(e.message==='red'?'Sin conexión. Revise el internet y toque «Cargar» de nuevo.':'No se pudo guardar: '+e.message)}
}
function mostrarVerif(v,firma){const P=v.problemas||[],D=v.dudosos||[];const fv=x=>typeof x==='number'?(Number.isInteger(x)?fmt(x):fmtQ(x)):esc(String(x));
  const F=P.filter(p=>!p.aprox),A=P.filter(p=>p.aprox);let h;
  const li=p=>`<li><b>${esc(p.campo)}:</b> usted escribió <b>${fv(p.escrito)}</b>, ${p.aprox?(typeof p.foto==='number'?`en la foto el número más parecido es <b>${fv(p.foto)}</b>`:'ese número no aparece en la foto'):`la foto muestra <b>${fv(p.foto)}</b>`}</li>`;
  if(F.length){form.verifFirma=null;h=`<div class="verifbox" id="verifbox" role="alert"><b class="t">Los datos no coinciden con la foto</b>Corrija estos valores para poder cargar:<ul>${F.concat(A).map(li).join('')}</ul></div>`}
  else if(A.length){form.verifFirma=firma;h=`<div class="verifbox" id="verifbox" role="alert"><b class="t">Hay valores que no encontramos en la foto</b>Revise y corrija:<ul>${A.map(li).join('')}</ul><p class="note" style="margin:6px 0 0">Si está seguro de que el número es correcto, tome otra foto más clara. Si aun así no coincide, toque «Cargar» otra vez: se guardará marcado como «Por revisar».</p></div>`}
  else{form.verifFirma=firma;h=`<div class="verifbox duda" id="verifbox" role="alert"><b class="t">No pudimos leer la foto</b>Tome otra foto de la pantalla más cerca, de frente y sin reflejos.<p class="note" style="margin:6px 0 0">Si está seguro de que los datos son correctos, toque «Cargar» otra vez: se guardará marcado como «Por revisar».</p></div>`}
  const b=$('#send');b.insertAdjacentHTML('beforebegin',h);$('#verifbox').scrollIntoView({behavior:'smooth',block:'center'});
  toast(P.length?'Hay valores que no coinciden con la foto.':'No pudimos leer la foto.')}
function renderDone(){
  const r=form.rec,k=form.kind,m=$('#main');let extra='',rows=[];
  const T={produccion:'Producción cargada',cortes:'Corte registrado',noconf:r.clase===DANO?'Descarte por daño registrado':'Producto no conforme registrado',paros:'Paro registrado',consumos:'Consumo registrado'}[k];
  if(k==='cortes'){const he=horasEfC(r),teo=Math.round(CFG.ciclosHora*he),i=teo?r.ciclos/teo:0,[c,l]=nivel(i);
    extra=`<div class="gauge"><div class="note">Índice de productividad del turno a las ${r.hora}</div><div class="big num" style="color:var(--${c})">${pct(i)}</div><span class="pill ${c}">${l}</span><div class="bar" style="margin-top:14px;height:12px"><i style="width:${Math.min(100,i*100)}%;background:var(--${c})"></i></div><p class="note">${fmt(r.ciclos)} ciclos producidos de ${fmt(teo)} teóricos en ${he} h efectivas</p></div>`}
  if(r.ciclos!=null)rows=[['Fecha',dmy(r.fecha)],['Turno',TURNOS[r.turno].lbl],['Grupo',EQ[r.equipo].nombre],['Producto',PR[r.producto].nombre],['Ciclos',fmt(r.ciclos)],['Unidades',fmt(r.unidades)]];
  else if(k==='consumos')rows=[['Fecha',dmy(r.fecha)],['Turno',TURNOS[r.turno].lbl],['Grupo',EQ[r.equipo].nombre],['Producto',PR[r.producto].nombre],...MATS.map(([id,l,u])=>[l,fmtQ(r[id])+' '+(u==='kg'?'kg':'L')])];
  else if(k==='noconf')rows=[['Fecha de producción',dmy(r.fechaProd)],['Grupo de origen',EQ[r.equipo]?.nombre||'No identificado'],['Producto',PR[r.producto].nombre],['Cantidad',fmt(r.cantidad)],['Clasificación',r.clase]];
  else rows=[['Fecha',dmy(r.fecha)],['Turno',TURNOS[r.turno].lbl],['Paro',`${r.inicio} a ${r.fin} · ${r.minutos} min`],['Causa',CA[r.causa].nombre]];
  if(k==='consumos'&&r.ordenTolvas)rows.push(['Tolvas',r.ordenTolvas]);
  if(k==='consumos'&&r.turno==='C'&&r.parte)rows.push(['Parte del turno',r.parte]);
  if(k==='consumos'&&r.parte==='Corte de medianoche')extra+=`<div class="verifbox duda" style="text-align:left;margin-top:14px"><b class="t">Falta la segunda foto</b>Al terminar el turno (6:00 am), suba la foto de la pantalla de consumo en «Reportar consumo». Se suma a esta.</div>`;
  if(r.verif)rows.push(['Foto',r.verif==='Coincide'?(k==='consumos'?'Datos leídos de la foto ✓':'Verificada ✓'):'Por revisar']);
  m.innerHTML=`<div class="col done"><div class="ok">${ICON.check}</div><h2>${T}</h2><p class="note">Su información quedó guardada con éxito el ${dmy(r.registro)} a las ${r.registro.slice(11)}.</p><span class="folio">Folio ${r.id}</span>${extra}
   <div class="summary">${rows.map(x=>`<div><span class="note">${x[0]}</span><b class="num">${esc(x[1])}</b></div>`).join('')}</div>
   <button class="btn primary" id="home">Volver al inicio</button></div>`;
  $('#home').onclick=()=>{view='home';render()};
}

/* ===================== Dashboard ===================== */
let charts={};
let F=null;
function monthsAvail(){const s=new Set(DB.produccion.map(r=>r.fecha.slice(0,7)));s.add(todayISO().slice(0,7));return [...s].sort().reverse()}
function initF(){if(F)return;const ym=monthsAvail()[0];F={mes:ym,desde:ym+'-01',hasta:diasMes(ym).slice(-1)[0],eq:'',tu:''}}
function inF(r,dateKey='fecha'){const d=r[dateKey];return d>=F.desde&&d<=F.hasta&&(!F.eq||r.equipo===F.eq)&&(!F.tu||!r.turno||r.turno===F.tu)}
const inCat=r=>!F.cat||F.cat.includes(r.causa);
function catLabel(){if(!F.cat)return 'Todas';if(!F.cat.length)return 'Ninguna';if(F.cat.length===1)return CA[F.cat[0]]?.nombre||F.cat[0];return F.cat.length+' de '+SEED.causas.length+' categorías'}
function catHTML(){return `<div class="f"><label>Categoría reportada</label><details class="msel" id="fcat" ${catOpen?'open':''}><summary>${esc(catLabel())}</summary><div class="mp"><div class="ma"><button type="button" data-ca="all">Seleccionar todas</button><button type="button" data-ca="none">Quitar todas</button></div>${SEED.causas.map(c=>`<label><input type="checkbox" value="${c.id}" ${!F.cat||F.cat.includes(c.id)?'checked':''}>${esc(c.nombre)}</label>`).join('')}</div></details></div>`}
let catOpen=false;
function filtrosOriginales(){return !(F.eq||F.tu||F.cat||F.desde!==F.mes+'-01'||F.hasta!==diasMes(F.mes).slice(-1)[0])}
function filtersHTML(extra='',pre=''){const ms=monthsAvail();return `<div class="filters"><div class="f"><label for="fm">Mes</label><select id="fm">${ms.map(m=>`<option value="${m}" ${m===F.mes?'selected':''}>${MESES[+m.slice(5)-1]} ${m.slice(0,4)}</option>`).join('')}</select></div>
  <div class="f"><label for="fd">Desde</label><input type="date" id="fd" value="${F.desde}"></div><div class="f"><label for="fh">Hasta</label><input type="date" id="fh" value="${F.hasta}"></div>
  <div class="f"><label for="fe">Grupo</label><select id="fe"><option value="">Todos</option>${SEED.equipos.map(e=>`<option value="${e.id}" ${F.eq===e.id?'selected':''}>${e.nombre}</option>`).join('')}</select></div>
  <div class="f"><label for="ft">Turno</label><select id="ft"><option value="">Todos</option>${['A','B','C'].map(t=>`<option ${F.tu===t?'selected':''}>${t}</option>`).join('')}</select></div>
  ${pre}<div class="sp">${extra}<button class="btn small ghost" id="fclr" ${filtrosOriginales()?'disabled style="opacity:.5"':''} title="Volver a todo el mes, todos los grupos y turnos">Limpiar filtros</button><button class="btn small ghost" id="xls">Descargar Excel</button></div></div>`}
function bindFilters(rr){$('#fm').onchange=e=>{const m=e.target.value;F.mes=m;F.desde=m+'-01';F.hasta=diasMes(m).slice(-1)[0];rr()};$('#fd').onchange=e=>{F.desde=e.target.value;rr()};$('#fh').onchange=e=>{F.hasta=e.target.value;rr()};$('#fe').onchange=e=>{F.eq=e.target.value;rr()};$('#ft').onchange=e=>{F.tu=e.target.value;rr()};$('#xls').onclick=elegirExcel;
  $('#fclr').onclick=()=>{F={mes:F.mes,desde:F.mes+'-01',hasta:diasMes(F.mes).slice(-1)[0],eq:'',tu:'',cat:null};catOpen=false;rr();toast('Filtros restablecidos.')};
  const fc=$('#fcat');if(fc){fc.ontoggle=()=>{catOpen=fc.open};
    fc.querySelectorAll('[data-ca]').forEach(b=>b.onclick=e=>{e.preventDefault();F.cat=b.dataset.ca==='all'?null:[];rr()});
    fc.querySelectorAll('input[type=checkbox]').forEach(i=>i.onchange=()=>{const v=[...fc.querySelectorAll('input:checked')].map(x=>x.value);F.cat=v.length===SEED.causas.length?null:v;rr()})}}
document.addEventListener('click',e=>{const fc=document.getElementById('fcat');if(fc&&fc.open&&e.target.isConnected&&!fc.contains(e.target)){fc.open=false;catOpen=false}});

function calc(){
  const ym=F.mes,dias=diasMes(ym),hab=dias.filter(habil),share=(F.eq||F.tu)?1/3:1;
  const meta=metaMes(ym)*share,equi=CFG.equilibrio*share,metaDia=meta/hab.length;
  const P=DB.produccion.filter(r=>inF(r)),Pm=DB.produccion.filter(r=>r.fecha.slice(0,7)===ym&&(!F.eq||r.equipo===F.eq)&&(!F.tu||r.turno===F.tu));
  const tot=Pm.reduce((s,r)=>s+eqv(r),0),totSel=P.reduce((s,r)=>s+eqv(r),0),realSel=P.reduce((s,r)=>s+r.unidades,0),cicSel=P.reduce((s,r)=>s+r.ciclos,0);
  const t=todayISO(),lim=t.slice(0,7)===ym?t:(t>ym?dias.slice(-1)[0]:dias[0]);const conDato=Pm.map(r=>r.fecha).filter(d=>d<=lim).sort();const corte=conDato.length?conDato[conDato.length-1]:lim;
  /* El ritmo usa solo días cerrados: el día en curso cuenta cuando ya tiene sus tres turnos (A, B y C), para que la proyección no baje con el primer turno del día. */
  const abierto=corte===t&&!['A','B','C'].every(x=>DB.produccion.some(r=>r.fecha===t&&r.turno===x));
  const corteR=abierto?(conDato.filter(d=>d<t).slice(-1)[0]||''):corte,totR=abierto?Pm.filter(r=>r.fecha<=corteR).reduce((s,r)=>s+eqv(r),0):tot;
  const habTrans=hab.filter(d=>d<=corteR).length,habRest=hab.filter(d=>d>corteR).length;
  const ritmo=habTrans?totR/habTrans:0,proy=ritmo*hab.length;
  const reqDia=habRest?Math.max(0,meta-tot)/habRest:0;
  const turnos=P.length,idx=turnos?cicSel/(turnos*CFG.ciclosHora*CFG.horasTurno):0;
  return {ym,dias,hab,meta,equi,metaDia,P,Pm,tot,totSel,realSel,cicSel,habTrans,habRest,ritmo,proy,reqDia,idx,turnos,corte,share};
}

function scaleCol(p){return p>=.85?'ok':p>=.5?'blue':p>=.25?'warn':'bad'}
function ncIn(eq,from,to){return DB.noconf.filter(r=>r.fechaProd>=from&&r.fechaProd<=to&&(!eq||r.equipo===eq))}

/* Desperdicio por tipo (planta completa, por fecha). Ripio, dañados y reposiciones: salidas que Jordi registra en Despachos.
   Segunda: Calidad en Duracreto 360 (no es desperdicio: se vende como otro producto). */
function perdidas(){const din=f=>f>=F.desde&&f<=F.hasta;
  const prod=DB.produccion.filter(r=>din(r.fecha)).reduce((s,r)=>s+r.unidades,0);
  const S=(DB.salidas||[]).filter(r=>din(r.fecha)),sum=k=>S.filter(r=>r.clase===k).reduce((s,r)=>s+r.cantidad,0);
  const N=DB.noconf.filter(r=>din(r.fechaProd));
  const nc=k=>N.filter(r=>r.clase===k).reduce((s,r)=>s+r.cantidad,0);
  /* 16-dic-2026: ripio/desecho y dañados toman el MAYOR entre lo que salió por Despachos (Jordi) y lo que registró Calidad.
     Son las mismas unidades vistas por dos personas: no se suman, pero si una de las dos no lo registró, la otra sí cuenta. */
  const dR=sum('ripio'),cR=nc('Desecho'),dD=sum('dano'),cD=nc(DANO);
  const o={prod,ripio:Math.max(dR,cR),dano:Math.max(dD,cD),fR:dR>=cR?(dR?'desp':''):'cal',fD:dD>=cD?(dD?'desp':''):'cal',repo:sum('repo'),lab:sum('lab'),seg:nc('Segunda'),cal:cR+cD};
  o.des=o.ripio+o.dano+o.repo;o.pDes=prod?o.des/prod:0;return o}
function perdidasHTML(W){const p=v=>W.prod?pct(v/W.prod,2):'–';
  const box=(lbl,v,col,sub)=>`<div><b style="color:var(--${col})">${p(v)}</b><span><b style="display:inline;font-size:inherit;color:var(--fg)">${lbl}</b><br>${fmt(v)} u${sub?' · '+sub:''}</span></div>`;
  return `<section class="card s12"><h3>Desperdicio y segunda</h3><p class="cap">Porcentaje sobre ${fmt(W.prod)} unidades producidas en el periodo · planta completa${F.eq||F.tu?' (las salidas no se asignan a grupo ni turno)':''}</p>
   <div class="ncsum num" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${box('Ripio / desecho',W.ripio,'bad',W.fR==='cal'?'según Control de calidad':W.fR==='desp'?'según Despachos':'desperdicio')}${box('Dañados',W.dano,'bad',W.fD==='cal'?'según Control de calidad':W.fD==='desp'?'según Despachos':'desperdicio')}${box('Reposiciones y reclamos',W.repo,'warn','desperdicio')}${box('Pasa a segunda',W.seg,'gold','no es desperdicio: se vende')}</div>
   <p class="note" style="margin-top:10px">Ripio / desecho: producto que no sirve ni para segunda (Calidad lo clasifica «Desecho»; Despachos lo saca como ripio). Dañados: unidades que se quiebran en la máquina o se caen en el traslado («Descarte por daño» en la app o salida por daño en Despachos). Como Calidad y Despachos pueden registrar las mismas unidades, se toma el mayor de los dos, sin sumarlos. Reposiciones: salidas de Despachos. Segunda: Control de calidad.${W.lab?` Pruebas de laboratorio: ${fmt(W.lab)} u (no se cuentan como desperdicio).`:''}</p></section>`}
function renderDash(){
  initF();const m=$('#main'),c=calc();const mesN=MESES[+c.ym.slice(5)-1];
  const pM=c.tot/c.meta,pE=c.tot/c.equi,esp=c.metaDia*c.habTrans,ratio=esp?c.tot/esp:0,pH=Math.min(1,esp/c.meta);
  const est=ratio>=1?['ok','Al día']:ratio>=.85?['warn','Ligeramente atrasado']:['bad','Atrasado'];
  const NC=DB.noconf.filter(r=>inF(r,'fechaProd')),seg=NC.filter(r=>r.clase==='Segunda').reduce((s,r)=>s+r.cantidad,0),des=NC.filter(r=>esDes(r)).reduce((s,r)=>s+r.cantidad,0);
  const PA=DB.paros.filter(r=>inF(r)),minP=PA.reduce((s,r)=>s+r.minutos,0);
  const tmef=PA.length?(c.turnos*CFG.horasTurno*60-minP)/PA.length/60:null,tmr=PA.length?minP/PA.length:null;
  const W=perdidas();const pDes=W.pDes,dMax=CFG.desperdicioMax,dB=dMax==null?null:(pDes<=dMax?['ok','Dentro de meta']:pDes<=dMax*1.25?['warn','Vigilar']:['bad','Fuera de meta']);
  const [ic,il]=nivel(c.idx);
  const scope=F.eq?EQ[F.eq].nombre:'Planta completa';const bc=scaleCol(pM);
  const tile=(lbl,val,sub,col,badge)=>`<div class="card s3 tile-k kc" style="border-top-color:var(--${col||'line'})"><div class="kt"><span class="l">${lbl}</span>${badge?`<span class="pill ${badge[0]}">${badge[1]}</span>`:''}</div><span class="v num" ${col&&col!=='line'?`style="color:var(--${col})"`:''}>${val}</span><span class="l">${sub}</span></div>`;
  m.innerHTML=filtersHTML()+`
  <div class="grid">
   <section class="card hero s12">
    <div><div class="hh"><h3>Avance de producción · ${mesN} ${c.ym.slice(0,4)}</h3><span class="pill ${est[0]}">${est[1]}</span></div>
     <p class="cap" style="margin:2px 0 0">${scope}${F.tu?' · Turno '+F.tu:''} · equivalente a Bloque de 6" · corte al ${dmy(c.corte)}</p>
     <div class="kpi num">${fmt(c.tot)} <small>de ${fmt(c.meta)} unidades</small></div></div>
    <div class="st num"><div><b style="color:var(--${bc})">${pct(pM,1)}</b><span>Cumplimiento de meta</span></div><div><b>${pct(pE,1)}</b><span>Del punto de equilibrio</span></div>
     <div><b>${fmt(c.proy)}</b><span>Proyección al cierre (${fmt(c.ritmo)} por día hábil)</span></div><div><b style="color:var(--accent-ink)">${fmt(c.reqDia)}</b><span>Requerido por día hábil (${c.habRest} días)</span></div></div>
    <div class="prog" role="img" aria-label="Avance ${pct(pM)} de la meta; a la fecha se esperaba ${pct(pH)}"><div class="fill" style="width:${Math.max(1,Math.min(100,pM*100))}%;background:var(--${bc})"></div>
     <div class="mk top" style="left:${pH*100}%"><span>Hoy deberíamos ir: ${fmt(esp)}</span></div><div class="mk eq" style="left:${c.equi/c.meta*100}%"><span>Equilibrio ${fmt(c.equi)}</span></div><div class="mk" style="left:calc(100% - 2px)"></div></div>
   </section>
   ${tile('Unidades producidas en el periodo',fmt(c.realSel),`${fmt(c.cicSel)} ciclos · ${c.turnos} turnos reportados`,'line')}
   ${tile('Índice de productividad',pct(c.idx,1),`Ciclos producidos ÷ teóricos (1,260 por turno) · Ciclos por minuto: ${soloSin()?'':`<b>${c.turnos?(c.cicSel/(c.turnos*480)).toFixed(2):'–'}</b> con paros · `}<b>${(m=>m?(c.cicSel/m).toFixed(2):'–')(minTrab(c.P))}</b> sin paros`,ic,[ic,il])}
   ${tile('Tiempo de paro',(minP/60).toFixed(1)+' h',`${PA.length} paros · TMEF ${tmef==null?'–':tmef.toFixed(1)+' h'} · TMR ${tmr==null?'–':Math.round(tmr)+' min'}`,'line')}
   ${tile('Desperdicio',pct(pDes,2),`${fmt(W.des)} u: ripio, dañados y reposiciones · planta completa${dMax==null?' · meta por definir':' · meta ≤ '+pct(dMax,1)}`,dB?dB[0]:'line',dB)}
   <section class="card s7"><h3>Producción acumulada contra la meta</h3><p class="cap">Equivalente Bloque 6". La meta y el equilibrio avanzan solo en días hábiles (sin domingos ni feriados).</p>
    <div class="legend"><span><i style="background:var(--accent)"></i>Producción</span><span><i style="background:var(--fg)"></i>Meta ${fmt(c.meta)}</span><span><i style="background:var(--brandgray)"></i>Equilibrio ${fmt(c.equi)}</span></div><div class="chartbox"><canvas id="chCum"></canvas></div></section>
   <section class="card s5"><h3>Producción por grupo</h3><p class="cap">Equivalente Bloque 6" en el periodo · línea negra = lo esperado a la fecha</p>
    <div class="legend"><span><i style="background:var(--fg);height:10px;width:10px"></i>Primera</span><span><i style="background:var(--gold);height:10px;width:10px"></i>Segunda</span></div>${groupBars(c)}</section>
   <section class="card s7"><h3>Producción diaria por grupo</h3><p class="cap">Meta diaria de planta: ${fmt(c.metaDia)} unidades por día hábil</p>
    <div class="legend">${SEED.equipos.map(e=>`<span><i style="background:var(${TEAMCOL[e.id]});height:10px;width:10px"></i>${e.nombre}</span>`).join('')}<span><i style="background:var(--fg)"></i>Meta diaria</span><span><i style="background:var(--muted);height:2px"></i>Tendencia (promedio de 3 días)</span></div><div class="chartbox"><canvas id="chDay"></canvas></div></section>
   <section class="card s5"><div class="kt" style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><h3>Principales causas de paro</h3><p class="cap">Minutos por causa, de mayor a menor</p></div><span class="pill bad">Rojo = 80 % del paro</span></div>${pareto(PA)}
    <div class="heroish" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px;border-top:1px solid var(--line);padding-top:12px">
     <div class="tile-k"><span class="v num" style="font-size:24px">${PA.length}</span><span class="l">Paros registrados</span></div>
     <div class="tile-k"><span class="v num" style="font-size:24px">${tmef==null?'–':tmef.toFixed(1)+' h'}</span><span class="l">TMEF · tiempo medio entre fallas</span></div>
     <div class="tile-k"><span class="v num" style="font-size:24px">${tmr==null?'–':Math.round(tmr)+' min'}</span><span class="l">TMR · tiempo medio de reparación</span></div></div></section>
   ${perdidasHTML(W)}
   <section class="card s6"><h3>Desempeño por turno</h3><p class="cap">Los grupos rotan de turno; esta vista mide el horario, no al grupo.</p><div class="tbl">${turnoTable(c)}</div></section>
   <section class="card s6"><h3>Producción por producto</h3><p class="cap">Unidades producidas tal como las reporta la máquina</p><div class="tbl">${productTable(c)}</div></section>
   <section class="card s12"><div class="ih"><h3>Cortes de rendimiento</h3>${info('Muestreos durante el turno. Índice = ciclos acumulados ÷ (180 ciclos/h × horas efectivas). El turno tiene 7 h de producción y 1 h final de limpieza y engrase; no se descuenta tiempo de comida (horas efectivas = tiempo desde el inicio del turno, máximo 7 h). Verde: óptimo (80 % o más). Ámbar: por mejorar (65 a 80 %). Rojo: bajo.')}</div><div id="cortes"></div></section>
   <section class="card s6"><h3>Producto no conforme por grupo</h3><p class="cap">Por fecha de producción del lote</p><div class="chartbox sm"><canvas id="chNC"></canvas></div></section>
   <section class="card s6 soon"><span class="tag">Próximamente</span><h3>Inventario mínimo y días de cobertura</h3><p class="cap" style="margin:4px 0 0">Se activará cuando conectemos existencias de producto terminado y despachos (ventas SAP). Mostrará unidades en patio por producto, inventario mínimo y cuántos días de venta cubre.</p></section>
  </div>`;
  bindFilters(renderDash);drawDash(c,PA,NC);renderCortes();
}
function groupBars(c){
  const habR=c.hab.filter(d=>d>=F.desde&&d<=F.hasta&&d<=c.corte).length,espG=metaMes(c.ym)/3/c.hab.length*habR;
  const rows=SEED.equipos.filter(e=>!F.eq||F.eq===e.id).map(e=>{const P=c.P.filter(r=>r.equipo===e.id),v=P.reduce((s,r)=>s+eqv(r),0),cy=P.reduce((s,r)=>s+r.ciclos,0);
   const N=ncIn(e.id,F.desde,F.hasta),sg=N.filter(r=>r.clase==='Segunda').reduce((s,r)=>s+r.cantidad,0),ds=N.filter(r=>esDes(r)).reduce((s,r)=>s+r.cantidad,0);
   const pa=DB.paros.filter(r=>r.equipo===e.id&&r.fecha>=F.desde&&r.fecha<=F.hasta&&(!F.tu||r.turno===F.tu)).reduce((s,r)=>s+r.minutos,0);
   return {e,v,sg,ds,pa,idx:P.length?cy/(P.length*1260):0,prim:Math.max(0,v-sg-ds)}});
  const mx=Math.max(espG,...rows.map(r=>r.v))*1.08||1;
  return rows.map(r=>{const [ic]=nivel(r.idx);return `<div class="gb"><div class="gt"><b>${r.e.nombre}</b><span class="num"><b>${fmt(r.v)}</b> u · ${pct(espG?r.v/espG:0)} de lo esperado</span></div>
   <div class="gbar" role="img" aria-label="${r.e.nombre}: ${fmt(r.v)} de ${fmt(espG)} esperadas"><i style="width:${r.prim/mx*100}%;background:var(--fg)"></i><i style="width:${r.sg/mx*100}%;background:var(--gold)"></i><span class="pm" style="left:${espG/mx*100}%"></span></div>
   <div class="gs num"><span>Segunda <b>${fmt(r.sg)}</b></span><span>Desecho <b>${pct(r.v?r.ds/r.v:0,2)}</b></span><span>Paro <b>${(r.pa/60).toFixed(1)} h</b></span><span>Índice <b style="color:var(--${ic})">${pct(r.idx,1)}</b></span></div></div>`}).join('')+`<p class="note" style="margin:8px 0 0">Esperado a la fecha por grupo: ${fmt(espG)} (${fmt(metaTurnoU())} por turno × días hábiles).</p>`}
function pareto(PA){const by={};PA.forEach(r=>{const k=r.causaRev||r.causa;by[k]=(by[k]||0)+r.minutos});const ks=Object.keys(by).sort((a,b)=>by[b]-by[a]),tot=ks.reduce((s,k)=>s+by[k],0),mx=by[ks[0]]||1;let acc=0;
  if(!ks.length)return '<p class="note">Sin paros en el periodo.</p>';
  return `<div class="tbl"><table class="pareto"><thead><tr><th>Causa</th><th></th><th class="r">Min</th><th class="r">Acum.</th></tr></thead><tbody>${ks.map(k=>{const prev=acc;acc+=by[k];const red=prev/tot<.8;return `<tr><td style="white-space:normal">${CA[k]?.nombre||k}</td><td class="pb"><div class="bar" style="height:12px"><i style="width:${by[k]/mx*100}%;background:var(${red?'--bad':'--brandgray'})"></i></div></td><td class="r num">${fmt(by[k])}</td><td class="r num">${pct(acc/tot)}</td></tr>`}).join('')}</tbody></table></div>`}
function teamCards(c){return SEED.equipos.map(e=>{const okD=r=>r.fecha>=F.desde&&r.fecha<=F.hasta&&(!F.tu||r.turno===F.tu)&&(!F.eq||F.eq===e.id);const P=DB.produccion.filter(r=>r.equipo===e.id&&okD(r));const u=P.reduce((s,r)=>s+eqv(r),0),cy=P.reduce((s,r)=>s+r.ciclos,0),idx=P.length?cy/(P.length*1260):0;
  const best=P.reduce((b,r)=>eqv(r)>(b?eqv(b):0)?r:b,null);const paro=DB.paros.filter(r=>r.equipo===e.id&&okD(r)).reduce((s,r)=>s+r.minutos,0);const [cl]=nivel(idx);
  return `<section class="card s4 team"><div class="hd"><span class="sw" style="background:var(${TEAMCOL[e.id]})"></span><div><b>${e.nombre}</b><div class="note">${e.grupo} · Líder ${esc(e.lider)} · ahora en Turno ${e.turno}</div></div></div>
   <div class="kv num"><div><b>${fmt(u)}</b>Unidades eq. B6"</div><div><b style="color:var(--${cl})">${pct(idx,1)}</b>Índice de productividad</div><div><b>${P.length}</b>Turnos reportados</div><div><b>${(paro/60).toFixed(1)} h</b>Horas de paro</div></div>
   <div class="bar"><i style="width:${Math.min(100,idx*100)}%;background:var(${TEAMCOL[e.id]})"></i></div><span class="note">Mejor turno: ${best?fmt(eqv(best))+' u el '+dmy(best.fecha):'–'}</span></section>`}).join('')}
/* Minutos trabajados de los turnos con producción: 480 por turno menos sus paros */
/* Usuarios que solo ven ciclos por minuto SIN paros (minutos efectivamente trabajados). */
const CPM_SOLO_SIN=['whall'];
const soloSin=()=>!!S&&CPM_SOLO_SIN.includes(String(S.u||'').toLowerCase());
function minTrab(P){const g={};P.forEach(r=>g[r.fecha+'|'+r.turno]=1);let m=Object.keys(g).length*480;DB.paros.forEach(p=>{if(g[p.fecha+'|'+p.turno])m-=Math.min(480,+p.minutos||0)});return Math.max(0,m)}
function turnoTable(c){const rows=['A','B','C'].map(t=>{const P=c.P.filter(r=>r.turno===t);const cy=P.reduce((s,r)=>s+r.ciclos,0);return [TURNOS[t].lbl,P.length,P.reduce((s,r)=>s+eqv(r),0),P.length?P.reduce((s,r)=>s+eqv(r),0)/P.length:0,P.length?cy/(P.length*1260):0,P.length?cy/(P.length*480):0,(m=>m?cy/m:0)(minTrab(P))]});
  return `<table><thead><tr><th>Turno</th><th class="r">Turnos</th><th class="r">Unid. eq. B6"</th><th class="r">Promedio/turno</th>${soloSin()?'':'<th class="r" title="Ciclos ÷ minutos del turno (incluye paros)">Ciclos/min con paros</th>'}<th class="r" title="Ciclos ÷ minutos trabajados (sin paros)">Ciclos/min sin paros</th><th>Índice</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r[0]}</td><td class="r num">${r[1]}</td><td class="r num">${fmt(r[2])}</td><td class="r num">${fmt(r[3])}</td>${soloSin()?'':`<td class="r num">${r[1]?r[5].toFixed(2):'–'}</td>`}<td class="r num">${r[1]?r[6].toFixed(2):'–'}</td><td>${idxBar(r[4])}</td></tr>`).join('')}</tbody></table>`}
function idxBar(i){const [c]=nivel(i);return `<div class="idxbar"><div class="bar"><i style="width:${Math.min(100,i*100)}%;background:var(--${c})"></i></div><b class="num" style="color:var(--${c});min-width:46px;text-align:right">${pct(i,1)}</b></div>`}
function productTable(c){const g={};c.P.forEach(r=>{const k=r.producto;g[k]=g[k]||{u:0,c:0};g[k].u+=r.unidades;g[k].c+=r.ciclos});const rows=Object.entries(g);
  return rows.length?`<table><thead><tr><th>Línea</th><th>Producto</th><th class="r">Unidades producidas</th><th class="r">Ciclos</th><th class="r">Eq. Bloque 6"</th></tr></thead><tbody>${rows.map(([k,v])=>`<tr><td>${PR[k].linea}</td><td>${PR[k].nombre}</td><td class="r num">${fmt(v.u)}</td><td class="r num">${fmt(v.c)}</td><td class="r num">${fmt(v.c*12)}</td></tr>`).join('')}</tbody></table>`:'<p class="note">Sin producción en el periodo.</p>'}
let corteDia=null;
function renderCortes(){const C=DB.cortes.filter(r=>inF(r));const dias=[...new Set(C.map(r=>r.fecha))].sort();const box=$('#cortes');if(!dias.length){box.innerHTML='<p class="note">No hay cortes en el periodo.</p>';return}
  if(!dias.includes(corteDia))corteDia=dias[dias.length-1];
  const rows=C.filter(r=>r.fecha===corteDia).sort((a,b)=>ckT(a).localeCompare(ckT(b)));
  box.innerHTML=`<div class="subtabs">${dias.slice(-7).map(d=>`<button data-cd="${d}" aria-pressed="${d===corteDia}">${dm(d)}</button>`).join('')}</div><div class="tbl"><table><thead><tr><th>Grupo</th><th>Turno</th><th>Hora</th><th class="r">Horas ef.</th><th class="r">Ciclos teóricos</th><th class="r">Ciclos producidos</th><th class="r">Unidades</th><th>Índice</th></tr></thead><tbody>${rows.map(r=>{const he=horasEfC(r),teo=Math.round(CFG.ciclosHora*he);return `<tr><td><span class="chip"><span class="dot" style="background:var(${TEAMCOL[r.equipo]})"></span>${EQ[r.equipo].nombre}</span></td><td>${r.turno}</td><td class="num">${r.hora}</td><td class="r num">${he}</td><td class="r num">${fmt(teo)}</td><td class="r num">${fmt(r.ciclos)}</td><td class="r num">${fmt(r.unidades)}</td><td>${idxBar(teo?r.ciclos/teo:0)}</td></tr>`}).join('')}</tbody></table></div>`;
  box.querySelectorAll('[data-cd]').forEach(b=>b.onclick=()=>{corteDia=b.dataset.cd;renderCortes()})}

function drawDash(c,PA,NC){
  if(!window.Chart)return;if(matchMedia('(prefers-reduced-motion: reduce)').matches)Chart.defaults.animation=false;
  const fg=cssv('--fg'),mu=cssv('--muted'),ln=cssv('--line'),ac=cssv('--accent');Chart.defaults.font.family=cssv('--font');Chart.defaults.color=mu;
  const grid={color:ln,drawTicks:false},tick={padding:6};
  const days=c.dias;let cum=0,mc=0,ec=0;const real=[],meta=[],equi=[];
  days.forEach(d=>{const inS=d>=F.desde&&d<=F.hasta;const v=c.Pm.filter(r=>r.fecha===d).reduce((s,r)=>s+eqv(r),0);cum+=v;if(habil(d)){mc+=c.metaDia;ec+=c.equi/c.hab.length}real.push(d<=c.corte?cum:null);meta.push(mc);equi.push(ec)});
  charts.cum=new Chart($('#chCum'),{type:'line',data:{labels:days.map(d=>+d.slice(8)),datasets:[
    {label:'Producción',data:real,borderColor:ac,backgroundColor:ac+'33',fill:true,borderWidth:3,pointRadius:0,tension:.15},
    {label:'Meta',data:meta,borderColor:fg,borderDash:[6,4],borderWidth:1.5,pointRadius:0},
    {label:'Equilibrio',data:equi,borderColor:cssv('--brandgray'),borderDash:[3,3],borderWidth:1.5,pointRadius:0}]},
    options:{maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{legend:{display:false},tooltip:{callbacks:{title:i=>'Día '+i[0].label,label:i=>i.dataset.label+': '+fmt(i.raw)}}},scales:{x:{grid:{display:false},ticks:{maxTicksLimit:16}},y:{grid,ticks:{...tick,callback:v=>v>=1000?(v/1000)+'k':v},border:{display:false}}}}});
  const dsel=days.filter(d=>d>=F.desde&&d<=F.hasta&&d<=c.corte);
  charts.day=new Chart($('#chDay'),{type:'bar',data:{labels:dsel.map(d=>+d.slice(8)),datasets:[...SEED.equipos.filter(e=>!F.eq||F.eq===e.id).map(e=>({label:e.nombre,data:dsel.map(d=>c.P.filter(r=>r.fecha===d&&r.equipo===e.id).reduce((s,r)=>s+eqv(r),0)),backgroundColor:cssv(TEAMCOL[e.id]),stack:'s',borderRadius:2,borderColor:cssv('--surface'),borderWidth:{top:2,right:0,bottom:0,left:0},borderSkipped:'bottom',order:2})),
    {type:'line',label:'Meta diaria',data:dsel.map(d=>habil(d)?c.metaDia:null),borderColor:fg,borderDash:[6,4],borderWidth:1.5,pointRadius:0,spanGaps:false,order:1,stack:'meta'},
    {type:'line',label:'Tendencia',data:(()=>{const tot=dsel.map(d=>c.P.filter(r=>r.fecha===d).reduce((s,r)=>s+eqv(r),0));const hist=[];return tot.map(v=>{if(!v)return null;hist.push(v);const w=hist.slice(-3);return w.reduce((a,b)=>a+b,0)/w.length})})(),borderColor:mu,borderWidth:2,pointRadius:0,pointHoverRadius:4,tension:.4,cubicInterpolationMode:'monotone',spanGaps:true,order:0,stack:'tend'}]},
    options:{maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{title:i=>'Día '+i[0].label,label:i=>i.dataset.label+': '+fmt(i.raw)}}},scales:{x:{stacked:true,grid:{display:false}},y:{stacked:true,grid,ticks:{...tick,callback:v=>v>=1000?(v/1000)+'k':v},border:{display:false}}}}});
  const teams=[...SEED.equipos.map(e=>e.id),'ND'];
  charts.nc=new Chart($('#chNC'),{type:'bar',data:{labels:teams.map(t=>EQ[t]?.nombre||'No identificado'),datasets:[{label:'Segunda',data:teams.map(t=>NC.filter(r=>r.equipo===t&&r.clase==='Segunda').reduce((s,r)=>s+r.cantidad,0)),backgroundColor:cssv('--gold'),stack:'n',borderRadius:2},{label:'Desecho',data:teams.map(t=>NC.filter(r=>r.equipo===t&&esDes(r)).reduce((s,r)=>s+r.cantidad,0)),backgroundColor:cssv('--bad'),stack:'n',borderRadius:2}]},
    options:{maintainAspectRatio:false,plugins:{legend:{position:'bottom',labels:{boxWidth:10,boxHeight:10}}},scales:{x:{stacked:true,grid:{display:false}},y:{stacked:true,grid,border:{display:false}}}}});
}

/* ===================== Reporte del día ===================== */
let repDia=null;
function renderRep(){
  const m=$('#main');const T0=todayISO();
  const dias=[...new Set(DB.produccion.map(r=>r.fecha).concat(DB.cortes.map(r=>r.fecha),(DB.alertas||[]).map(fechaTurnoAl),[T0,fechaJornada('C')]))].filter(d=>d<=T0).sort();
  if(!dias.length){m.innerHTML='<div class="rep"><p class="note">Aún no hay registros.</p></div>';return}
  if(!repDia||!dias.includes(repDia))repDia=dias[dias.length-1];
  const k=dias.indexOf(repDia),prev=dias[k-1],next=dias[k+1];
  const P=DB.produccion.filter(r=>r.fecha===repDia);
  const C=DB.cortes.filter(r=>r.fecha===repDia).sort((a,b)=>ckT(a).localeCompare(ckT(b)));
  const cidx=r=>{const t=Math.round(CFG.ciclosHora*horasEfC(r));return t?r.ciclos/t:0};
  // Avance en vivo: turno cerrado = su reporte; turno sin cierre = su último corte (el corte no se suma a los anteriores del mismo turno)
  const VT={};['A','B','C'].forEach(t=>{const R=P.filter(r=>r.turno===t),lc=C.filter(r=>r.turno===t).pop();
    VT[t]=R.length?{v:R.reduce((s,r)=>s+eqv(r),0),u:R.reduce((s,r)=>s+r.unidades,0),cy:R.reduce((s,r)=>s+r.ciclos,0),teo:R.length*1260,vivo:false,lc}
     :lc?{v:eqv(lc),u:lc.unidades,cy:lc.ciclos,teo:Math.round(CFG.ciclosHora*horasEfC(lc)),vivo:true,lc}:{v:0,u:0,cy:0,teo:0,vivo:false,lc:null}});
  const vivos=['A','B','C'].filter(t=>VT[t].vivo);
  // Ciclos por minuto: ciclos ÷ minutos del turno, incluidos los paros (480 si cerró; si va en curso, los minutos hasta su último corte)
  ['A','B','C'].forEach(t=>{const X=VT[t];X.min=X.vivo&&X.lc?Math.max(1,relT(t,X.lc.hora)):(X.cy?480:0)});
  if(soloSin())['A','B','C'].forEach(t=>{const X=VT[t];if(!X.min)return;const pm=DB.paros.filter(r=>r.fecha===repDia&&r.turno===t).reduce((s,r)=>s+(+r.minutos||0),0);X.min=Math.max(0,X.min-Math.min(X.min,pm))});
  const cpmTxt=X=>X.min?(X.cy/X.min).toFixed(2):'–';
  const minD=['A','B','C'].reduce((s,t)=>s+VT[t].min,0);
  const tot=['A','B','C'].reduce((s,t)=>s+VT[t].v,0),real=['A','B','C'].reduce((s,t)=>s+VT[t].u,0),cy=['A','B','C'].reduce((s,t)=>s+VT[t].cy,0),teoD=['A','B','C'].reduce((s,t)=>s+VT[t].teo,0);
  const acumCorte=r=>{const k='ABC'.indexOf(r.turno);return ['A','B','C'].slice(0,k).reduce((s,t)=>s+VT[t].v,0)+eqv(r)};
  const ym=repDia.slice(0,7),hab=diasMes(ym).filter(habil),metaDia=metaMes(ym)/hab.length,metaT=metaDia/3,pd=tot/metaDia,col=scaleCol(pd);
  const prevTot=prev?DB.produccion.filter(r=>r.fecha===prev).reduce((s,r)=>s+eqv(r),0):null,dl=prevTot?(tot-prevTot)/prevTot:null;
  const acum=DB.produccion.filter(r=>r.fecha.slice(0,7)===ym&&r.fecha<=repDia).reduce((s,r)=>s+eqv(r),0)+vivos.reduce((s,t)=>s+VT[t].v,0);
  const idx=teoD?cy/teoD:0,[ic,il]=nivel(idx);
  const PA=DB.paros.filter(r=>r.fecha===repDia),NC=DB.noconf.filter(r=>r.fechaProd===repDia),AV=(DB.alertas||[]).filter(r=>r.fecha===repDia);
  const estadoT=t=>{const h=new Date().getHours()+new Date().getMinutes()/60;const ayer=fechaJornada('C')!==T0;
    if(repDia===T0){if(t==='A'&&h<6||t==='B'&&h<14||t==='C'&&h<22)return ['blue','Por iniciar'];if(t==='A'&&h<14||t==='B'&&h<22||t==='C')return ['blue','En curso · sin cortes todavía']}
    if(t==='C'&&ayer&&repDia===fechaJornada('C')&&h<6)return ['blue','En curso · sin cortes todavía'];return ['warn','Sin reporte de cierre']};
  const parado=t=>{const pr=prolActivo();if(pr){const st={A:6,B:14,C:22}[t],p0=repDia.split('-').map(Number),s0=new Date(p0[0],p0[1]-1,p0[2],st),s1=new Date(s0.getTime()+8*3600e3);if(s0<new Date()&&s1>new Date(pr.registro.replace(' ','T')))return pr}
    return (DB.alertas||[]).filter(a=>a.turno===t&&a.estado!=='Resuelta'&&!a.reanudo&&msDesde(a.registro)<12*3600e3&&fechaTurnoAl(a)===repDia).sort((a,b)=>a.registro.localeCompare(b.registro)).pop()};
  const pilParo=a=>esProg(a)?`<span class="pill pprog" style="align-self:flex-start">${ICON.cal}PARO PROGRAMADO desde ${cuandoTxt(a.registro)}${finTxt(a)}</span>${a.desc?`<span class="note" style="font-size:12px;margin-top:-4px" title="${esc(a.desc)}">${esc(corto(a.desc,140))}</span>`:''}`:`<span class="pill parado" style="align-self:flex-start"><i></i>PARADO desde ${a.prol?desdeTxt(a.registro):a.registro.slice(11)} · ${hace(a.registro)}</span>${a.prol&&a.desc?`<span class="note" style="font-size:12px;margin-top:-4px">${esc(a.desc)}</span>`:''}`;
  /* Producto(s) del turno: discreto, bajo el encabezado. Si hubo cambio de producto se muestran en orden con sus unidades. */
  const prodTurno=(R,lc)=>{const L=[];R.slice().sort((a,b)=>a.registro.localeCompare(b.registro)).forEach(r=>{const o=L.find(x=>x.p===r.producto);if(o)o.u+=r.unidades;else L.push({p:r.producto,u:r.unidades})});
    if(!L.length&&lc&&lc.producto)L.push({p:lc.producto,u:null});if(!L.length)return '';
    return `<div class="tprod" title="Producto del turno"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="1.5"/><path d="M9 7v10M15 7v10"/></svg><span class="l">${L.map(x=>`<span class="it"><b>${esc(PR[x.p]?.nombre||'Producto')}</b>${L.length>1&&x.u!=null?` <small>${fmt(x.u)} u</small>`:''}</span>`).join('<i>→</i>')}</span></div>`};
  const iniT=t=>(DB.inicios||[]).filter(r=>r.fecha===repDia&&r.turno===t).sort((a,b)=>a.registro.localeCompare(b.registro)).pop();
  const iniLinea=i=>`<div class="tprod" title="Lo que el líder indicó al iniciar el turno"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="1.5"/><path d="M9 7v10M15 7v10"/></svg><span class="l"><span class="it"><b>${esc(i.producto?(PR[i.producto]?.nombre||'Producto'):i.actividad)}</b> <small>al inicio · ${amTxt(i.hora)}</small></span></span></div>`;
  const turnoCard=t=>{const R=P.filter(r=>r.turno===t),X=VT[t],v=X.v,u=X.u,ix=X.teo?X.cy/X.teo:0,pq=R.length?null:parado(t),it=R.length||X.vivo?null:iniT(t);
    const lc=X.lc,pa=PA.filter(r=>r.turno===t).reduce((s,r)=>s+r.minutos,0);
    const gRot=()=>{const p0=repDia.split('-').map(Number),s0=new Date(p0[0],p0[1]-1,p0[2],{A:6,B:14,C:22}[t]);return Object.keys(EQ).find(id=>turnoRot(id,s0)===t)};
    const gid=(R[0]||lc||PA.find(r=>r.turno===t)||it||{}).equipo||(pq&&pq.prol?gRot():pq&&pq.equipo);const [c3,l3]=nivel(ix),pc=v/metaT;
    return `<section class="card s4 tcard"><div class="th"><div><b>${TURNOS[t].lbl.split(' · ')[0]}</b><div class="note">${TURNOS[t].lbl.split(' · ')[1]}</div></div>${gid?teamChip(gid):''}</div>
     ${it?iniLinea(it):prodTurno(R,X.vivo?lc:null)}
     ${pq&&X.vivo?pilParo(pq):X.vivo?`<span class="pill blue" style="align-self:flex-start">En curso · según corte de las ${lc.hora}</span>`:''}
     ${R.length||X.vivo?`<div class="big num">${fmt(v)} <span class="note" style="font-size:13px;font-weight:500">de ${fmt(metaT)}</span></div>
     <div class="bar" style="height:10px"><i style="width:${Math.min(100,pc*100)}%;background:var(--${scaleCol(pc)})"></i></div>
     <div class="kv num"><div><b style="color:var(--${c3})">${pct(ix,1)}</b>Índice · ${(s=>s[0].toUpperCase()+s.slice(1))(l3.replace('Rendimiento ',''))}</div><div><b>${fmt(u)}</b>Unidades producidas${X.vivo?' (al corte)':''}</div>
     <div><b>${fmt(X.cy)} <span style="font-weight:400">· ${cpmTxt(X)}/min</span></b>Ciclos${X.vivo?' (al corte)':''} · prom. por minuto${soloSin()?' sin paros':''}</div><div><b>${pa} min</b>Paros</div></div>`:
     `${pq?pilParo(pq):`<span class="pill ${estadoT(t)[0]}" style="align-self:flex-start">${it&&/sin cortes/.test(estadoT(t)[1])?'En curso · todavía sin cortes':estadoT(t)[1]}</span>`}<div class="kv num"><div><b>–</b>Ciclos · prom. por minuto</div><div><b>${pa} min</b>Paros</div></div>`}</section>`};
  m.innerHTML=`<div class="rep">
   <div class="dnav"><button id="dprev" ${prev?'':'disabled'} aria-label="Día anterior">‹</button><select id="dsel" aria-label="Fecha del reporte">${dias.slice().reverse().map(d=>`<option value="${d}" ${d===repDia?'selected':''}>${['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'][new Date(d+'T12:00').getDay()]} ${dmy(d)}</option>`).join('')}</select><button id="dnext" ${next?'':'disabled'} aria-label="Día siguiente">›</button>
    <span style="margin-left:auto;display:flex;gap:8px">${can('bd')?'<button class="btn small ghost" id="xlsd">Descargar Excel del día</button>':''}</span></div>
   <div class="grid">
    <section class="card s12 kc" style="border-top-color:var(--${col})"><div class="kt" style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3>Producción del día · ${dmy(repDia)}</h3><span style="display:flex;gap:6px;flex-wrap:wrap">${['A','B','C'].filter(t=>!P.some(r=>r.turno===t)&&parado(t)).map(t=>esProg(parado(t))?`<span class="pill pprog">${ICON.cal}Turno ${t} · paro programado</span>`:`<span class="pill parado"><i></i>Turno ${t} PARADO</span>`).join('')}${vivos.length?`<span class="pill blue">En curso · Turno ${vivos.join(' y ')} al último corte</span>`:''}<span class="pill ${col==='ok'?'ok':col==='blue'?'blue':col==='warn'?'warn':'bad'}">${pct(pd)} de la meta diaria</span></span></div>
     <div style="display:flex;flex-wrap:wrap;gap:12px 32px;align-items:flex-end;margin-top:8px">
      <div><div class="num" style="font-size:44px;font-weight:800;line-height:1">${fmt(tot)}</div><span class="note">de ${fmt(metaDia)} · equivalente Bloque 6"</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt(real)}</span><span class="l">Unidades producidas</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px;color:var(--${ic})">${pct(idx,1)}</span><span class="l">Índice del día</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt(cy)}</span><span class="l">Ciclos del día</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${minD?(cy/minD).toFixed(2):'–'}</span><span class="l">Ciclos por minuto${soloSin()?' sin paros':''} (promedio)</span></div>
      <div class="tile-k"><span class="v num delta" style="font-size:22px;color:var(--${dl==null?'fg':dl>=0?'ok':'bad'})">${dl==null?'–':(dl>=0?'+':'')+pct(dl,1)}</span><span class="l">vs ${prev?dmy(prev):'día anterior'}</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt(acum)}</span><span class="l">Acumulado del mes · ${pct(acum/metaMes(ym),1)} de la meta</span></div></div>
     <div class="bar" style="height:12px;margin-top:14px"><i style="width:${Math.min(100,pd*100)}%;background:var(--${col})"></i></div>
     ${vivos.length?`<p class="note" style="margin:8px 0 0">Mientras un turno no cierra, se toma lo que marcó su último corte. Al cerrar, se reemplaza por el reporte de producción.</p>`:''}</section>
    ${['A','B','C'].map(turnoCard).join('')}
    <section class="card s12"><div class="ih"><h3>Cortes del día</h3>${info('Índice de rendimiento en cada muestreo. «Acumulado del día» = lo producido por los turnos anteriores del día + lo que marcaba este corte. La jornada va en orden A, B y C; el Turno C cuenta para el día en que inicia.')}</div>${C.length?`<div class="tbl"><table><thead><tr><th>Grupo</th><th>Turno</th><th>Hora</th><th class="r">Ciclos</th><th class="r">Unidades</th><th class="r">Acumulado del día</th><th>Índice</th></tr></thead><tbody>${['A','B','C'].flatMap(t=>C.filter(r=>r.turno===t)).map(r=>`<tr><td>${teamChip(r.equipo)}</td><td>${r.turno}</td><td class="num">${r.hora}</td><td class="r num">${fmt(r.ciclos)}</td><td class="r num">${fmt(r.unidades)}</td><td class="r num"><b>${fmt(acumCorte(r))}</b></td><td>${idxBar(cidx(r))}</td></tr>`).join('')}</tbody></table></div>`:'<p class="note">No hubo cortes este día.</p>'}</section>
    <section class="card s6"><h3>Paros del día</h3><p class="cap">${PA.length} ${PA.length===1?'paro':'paros'} · ${PA.reduce((s,r)=>s+r.minutos,0)} minutos${AV.length?` · ${AV.length} ${AV.length===1?'aviso':'avisos'} de paro`:''}</p>
    ${AV.length?`<div class="recent" style="margin:0 0 10px">${lista(AV.map(a=>[`${a.registro.slice(11)} · ${EQ[a.equipo]?.nombre||a.equipo} · Turno ${a.turno}`,a.estado==='Resuelta'?'Reanudó'+(a.reanudo?' '+esc(a.reanudo):''):a.estado==='Atendida'?'Atendido'+(a.atendidaPor?' por '+esc(a.atendidaPor.split(' ')[0]):''):'Sin atender']))}</div>`:''}${PA.length?`<ul style="margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px">${PA.map(r=>`<li style="border-bottom:1px solid var(--line);padding-bottom:8px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${CA[r.causaRev||r.causa].nombre}</b><span class="num">${r.inicio}–${r.fin} · ${r.minutos} min</span></div><div class="note">${teamChip(r.equipo)} Turno ${r.turno} · ${esc(r.comentario)}</div></li>`).join('')}</ul>`:'<p class="note">Sin paros reportados.</p>'}</section>
    <section class="card s6"><h3>No conformes de este día</h3><p class="cap">Producto fabricado el ${dmy(repDia)} que calidad clasificó</p>${NC.length?'<div class="recent" style="margin-top:0">'+lista(NC.map(r=>[`${EQ[r.equipo]?.nombre||'No identificado'} · ${r.clase} · ${PR[r.producto].nombre}`,fmt(r.cantidad)+' u']))+'</div>':'<p class="note">Sin no conformes reportados para esta fecha.</p>'}</section>
   </div></div>`;
  $('#dsel').onchange=e=>{repDia=e.target.value;renderRep()};
  if(prev)$('#dprev').onclick=()=>{repDia=prev;renderRep()};if(next)$('#dnext').onclick=()=>{repDia=next;renderRep()};
  if($('#xlsd'))$('#xlsd').onclick=()=>{initF();const keep={...F};F={...F,desde:repDia,hasta:repDia,eq:'',tu:'',cat:null};exportXLSX('filtrado').finally(()=>{F=keep})};
}

const info=txt=>`<details class="info"><summary aria-label="Más información" title="Más información">i</summary><div class="ib">${txt}</div></details>`;
document.addEventListener('click',e=>{document.querySelectorAll('details.info[open]').forEach(d=>{if(!d.contains(e.target))d.removeAttribute('open')})});
/* ===================== Avisos de paro ===================== */
const ALVISTOS=new Set();let alPrimera=true;
const msDesde=reg=>Date.now()-new Date(reg.replace(' ','T'));
const fechaTurnoAl=a=>{const f=a.registro.slice(0,10);if(a.turno==='C'&&a.registro.slice(11)<'12:00'){const d=new Date(f+'T12:00');d.setDate(d.getDate()-1);return iso(d)}return f};
const prolActivo=()=>(DB.alertas||[]).filter(a=>a.prol&&a.estado!=='Resuelta'&&a.estado!=='Cancelada'&&!a.reanudo&&a.registro<=stamp()&&!(a.fin&&a.fin<=stamp())).sort((a,b)=>a.registro.localeCompare(b.registro))[0];
const esProg=a=>!!a&&a.tipo==='Programado';
const corto=(t,n)=>t.length>n?t.slice(0,n).replace(/[\s,;:.]+\S*$/,'')+'…':t;
const amTxt=hm=>{const [h,m]=hm.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' am':' pm')};
const cuandoTxt=ts=>{if(!ts)return '';const d=new Date(ts.slice(0,10)+'T12:00');return ts.slice(0,10)===todayISO()?'las '+amTxt(ts.slice(11)):`el ${DIAS[d.getDay()]} ${dmy(ts.slice(0,10)).slice(0,5)} a las ${amTxt(ts.slice(11))}`};
const finTxt=a=>a&&a.fin?` hasta ${cuandoTxt(a.fin)}`:'';
const DIAS=['dom','lun','mar','mié','jue','vie','sáb'];
const desdeTxt=reg=>{const d=new Date(reg.replace(' ','T'));return reg.slice(0,10)===todayISO()?reg.slice(11):`${DIAS[d.getDay()]} ${dmy(reg.slice(0,10)).slice(0,5)} ${reg.slice(11)}`};
function paroActivo(eq,turno){const pr=prolActivo();if(pr)return pr;return (DB.alertas||[]).filter(a=>a.equipo===eq&&a.estado!=='Resuelta'&&!a.reanudo&&msDesde(a.registro)<12*3600e3&&(!turno||a.turno===turno)).sort((a,b)=>a.registro.localeCompare(b.registro)).pop()}
function hace(reg){const d=new Date(reg.replace(' ','T'));const m=Math.max(0,Math.round((Date.now()-d)/60000));return m<1?'hace un momento':m<60?`hace ${m} min`:m<1440?`hace ${Math.floor(m/60)} h ${m%60} min`:`hace ${Math.floor(m/1440)} d ${Math.floor(m%1440/60)} h`}
function confirmarAviso(){const md=$('#modal');const mio=paroActivo(S.equipo);
  if(mio){md.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgT"><div class="ic" style="background:var(--ok-bg);color:var(--ok)">${ICON.check.replace('width="52" height="52"','width="34" height="34"')}</div><h2 id="dlgT">¿Ya arrancó la producción?</h2>
   <p>${esProg(mio)?`La planta está en <b>paro programado</b> desde ${cuandoTxt(mio.registro)}${finTxt(mio)}. Si ya terminó el mantenimiento y arrancaron, toque «Sí, ya arrancamos»: el paro se cierra a esta hora.`:mio.prol?`La planta está marcada como <b>parada</b> desde el ${desdeTxt(mio.registro)}. Si la máquina ya está lista, toque «Sí, ya arrancamos»: el paro de este turno se registra solo hasta ahora.`:`Su grupo está marcado como <b>parado</b> desde las ${mio.registro.slice(11)}. Si ya se resolvió, puede quitar el aviso o reportar el paro completo ahora.`}</p>
   <button class="btn danger" id="alFin" style="background:var(--ok)">Sí, ya arrancamos</button>${mio.prol?'':'<button class="btn ghost" id="alRep">Reportar el paro ahora</button>'}<button class="btn ghost" id="alNo" style="margin-top:8px">Cancelar</button></div>`;
    md.hidden=false;md.onclick=e=>{if(e.target===md)md.hidden=true};$('#alNo').onclick=()=>md.hidden=true;
    if($('#alRep'))$('#alRep').onclick=()=>{md.hidden=true;form={tipo:'paro',v:{},alerta:mio};view='form';render()};
    $('#alFin').onclick=async()=>{const b=$('#alFin');b.disabled=true;b.textContent='Guardando…';
      try{await resolverAviso(mio.id);md.hidden=true;toast('Listo. Su grupo vuelve a aparecer en producción. Recuerde reportar el paro.');renderRegistro()}
      catch(e){b.disabled=false;b.textContent='Sí, ya arrancamos';if(e.message!=='sesion')toast('No se pudo guardar. Intente de nuevo.')}};return}
  const tAhora=turnoSugerido(),eqAhora=(SEED.equipos.find(e=>EQ[e.id].turno===tAhora)||{}).id;
  md.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgT"><div class="ic">${ICON.sos}</div><h2 id="dlgT">¿Quiere informar que hay un paro?</h2>
   <p>Se avisará a jefes de planta y gerencia, y ${S.equipo?'su turno':'el grupo'} aparecerá como <b>parado</b> hasta que ${S.equipo?'toque este botón otra vez o reporte el paro':'su líder toque «Ya arrancamos» o reporte el paro'}.</p>
   ${S.equipo?'':`<div class="field" style="text-align:left"><label for="alEq">Grupo que está parado</label><select class="in-ctl" id="alEq">${SEED.equipos.map(e=>`<option value="${e.id}" ${e.id===eqAhora?'selected':''}>${esc(e.nombre)} · Turno ${EQ[e.id].turno}</option>`).join('')}</select></div>`}
   <button class="btn danger" id="alSi">Sí, avisar</button><button class="btn ghost" id="alNo">Cancelar</button></div>`;
  md.hidden=false;md.onclick=e=>{if(e.target===md)md.hidden=true};$('#alNo').onclick=()=>md.hidden=true;
  $('#alSi').onclick=async()=>{const b=$('#alSi');b.disabled=true;b.textContent='Avisando…';
    try{await enviarAviso();md.hidden=true;toast('Aviso enviado. Jefes y gerencia ya fueron notificados.');render()}
    catch(e){b.disabled=false;b.textContent='Sí, avisar';if(e.message!=='sesion')toast(e.message==='red'?'Sin conexión. Revise el internet e intente de nuevo.':'No se pudo avisar: '+e.message)}}}
async function enviarAviso(){const eqId=S.equipo||($('#alEq')&&$('#alEq').value);const turno=EQ[eqId].turno;
  if(ONLINE){const j=await api('alerta',{turno,equipo:eqId});if(!j.ok)throw new Error(j.error||'error');DB.alertas=j.alertas;return}
  const rec={id:'AL-'+String((LOCAL.alertas.length||0)+1).padStart(4,'0'),registro:stamp(),fecha:todayISO(),turno,equipo:eqId,usuario:S.u,estado:'Activa',atendidaPor:'',atencion:''};
  LOCAL.alertas.push(rec);store.set(LS,LOCAL);DB.alertas=LOCAL.alertas.slice();ALVISTOS.add(rec.id)}
async function resolverAviso(id,hora){
  if(ONLINE){const j=await api('resolver',{id,hora});if(!j.ok)throw new Error(j.error||'error');DB.alertas=j.alertas}
  else{const a=LOCAL.alertas.find(x=>x.id===id);if(a){a.estado='Resuelta';a.reanudo=hora||nowHM()}store.set(LS,LOCAL);DB.alertas=LOCAL.alertas.slice()}
  pintarAlertas()}
async function atenderAviso(id){
  if(ONLINE){const j=await api('atender',{id});if(!j.ok)throw new Error(j.error||'error');DB.alertas=j.alertas}
  else{const a=LOCAL.alertas.find(x=>x.id===id);if(a){a.estado='Atendida';a.atendidaPor=S.nombre;a.atencion=nowHM()}store.set(LS,LOCAL);DB.alertas=LOCAL.alertas.slice()}
  pintarAlertas();toast('Aviso marcado como atendido.')}
function sonarAviso(){try{navigator.vibrate&&navigator.vibrate([300,120,300,120,300])}catch(e){}
  try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=new A();[0,.28,.56].forEach(t=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=880;o.connect(g);g.connect(c.destination);g.gain.setValueAtTime(.0001,c.currentTime+t);g.gain.exponentialRampToValueAtTime(.25,c.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+t+.22);o.start(c.currentTime+t);o.stop(c.currentTime+t+.24)})}catch(e){}}
function pintarAlertas(){if(!S)return;const L=DB.alertas||[];
  const box=$('#alertas');
  if(box&&can('aviso')){const act=L.filter(a=>a.estado==='Activa'&&!esProg(a)&&msDesde(a.registro)<12*3600e3&&a.registro<=stamp()).sort((a,b)=>b.registro.localeCompare(a.registro));
    const nuevos=act.filter(a=>!ALVISTOS.has(a.id));act.forEach(a=>ALVISTOS.add(a.id));
    if(nuevos.length&&!alPrimera){sonarAviso();toast(`Aviso de paro: ${EQ[nuevos[0].equipo]?.nombre||''} necesita apoyo.`)}
    box.innerHTML=act.length?`<div class="alertbar" role="alert"><div class="in wrap">${act.map(a=>`<div class="al">${ICON.paro}<span><b>${EQ[a.equipo]?.nombre||a.equipo} · Turno ${a.turno}</b> avisó que tiene un paro a las ${a.registro.slice(11)} (${hace(a.registro)}). Necesita apoyo o que alguien revise qué pasa.</span><button data-at="${a.id}">Ya lo estamos atendiendo</button></div>`).join('')}</div></div>`:'';
    box.querySelectorAll('[data-at]').forEach(b=>b.onclick=async()=>{b.disabled=true;b.textContent='Guardando…';try{await atenderAviso(b.dataset.at)}catch(e){b.disabled=false;b.textContent='Ya lo estamos atendiendo';if(e.message!=='sesion')toast('No se pudo guardar. Intente de nuevo.')}})}
  else if(box)box.innerHTML='';
  alPrimera=false;pintarSolicitudes();
  const st=$('#alstate');if(st&&S.equipo){const act=paroActivo(S.equipo);const ult=L.filter(a=>a.equipo===S.equipo&&msDesde(a.registro)<12*3600e3).sort((a,b)=>a.registro.localeCompare(b.registro)).pop();
    const sb=$('#sos');if(sb){sb.classList.toggle('on',!!act);sb.setAttribute('aria-label',act?'Avisar que ya arrancó la producción':'Avisar a jefes y gerencia que hay un paro')}
    st.innerHTML=esProg(act)?`<div class="alstate pprog">${ICON.cal}<span>La planta está en <b>PARO PROGRAMADO</b> desde ${cuandoTxt(act.registro)}${finTxt(act)}${act.desc?': '+esc(corto(act.desc.replace(/\.\s*$/,''),110)):''}${act.desc&&act.desc.length>110?'':'.'} No hay que reportar producción, consumo ni paros: se registra solo.</span></div>`
      :act&&act.prol?`<div class="alstate on">${ICON.reloj.replace('<svg','<svg width="18" height="18"')}<span>La planta está <b>PARADA</b> desde el ${desdeTxt(act.registro)} (${hace(act.registro).replace('hace ','')})${act.desc?': '+esc(act.desc.replace(/\.\s*$/,'')):''}. Cuando la máquina esté lista, toque «Ya arrancamos».</span><button class="btn ghost" id="alstB">Ya arrancamos</button></div>`
      :act?`<div class="alstate on">${ICON.reloj.replace('<svg','<svg width="18" height="18"')}<span>Su turno aparece como <b>PARADO</b> desde las ${act.registro.slice(11)}. ${act.estado==='Atendida'?'Lo está atendiendo '+esc((act.atendidaPor||'jefatura').split(' ')[0])+'.':'Esperando que jefatura lo atienda.'}</span><button class="btn ghost" id="alstB">Ya arrancamos</button></div>`
      :ult&&ult.estado==='Resuelta'?`<div class="alstate done">${ICON.check.replace('width="52" height="52"','width="18" height="18"')}<span>Producción reanudada${ult.reanudo?' a las '+esc(ult.reanudo):''}. ${PAROREP(ult)?'Paro reportado.':'Recuerde reportar el paro en «Reportar paro».'}</span></div>`:'';
    if($('#alstB'))$('#alstB').onclick=confirmarAviso}}
/* ===================== Paros programados (mantenimiento presupuestado) =====================
   Jefa de planta y mantenimiento (permiso «programa»). Se guardan en Alertas con Tipo = Programado. */
let progF={};
const tsOf=(d,h)=>d&&/^\d{2}:\d{2}$/.test(h||'')?d+' '+h:'';
const estProg=a=>a.estado==='Resuelta'?['ok','Terminado'+(a.reanudo?' · '+amTxt(a.reanudo):'')]:a.registro>stamp()?['blue','Programado · todavía no empieza']:['pprog','En curso'];
function renderProgramados(){const m=$('#main'),ahora=stamp();
  const L=(DB.alertas||[]).filter(esProg).sort((a,b)=>b.registro.localeCompare(a.registro));
  const vig=L.filter(a=>a.estado!=='Resuelta'),hist=L.filter(a=>a.estado==='Resuelta').slice(0,5);
  const card=a=>{const [c,t]=estProg(a),empezo=a.registro<=ahora;return `<div class="pgitem"><div class="cph"><b>${esc(a.desc||'Paro programado')}</b><span class="pill ${c}">${t}</span></div>
    <p class="note" style="margin:4px 0 0">Desde ${cuandoTxt(a.registro)} · ${a.fin?'hasta '+cuandoTxt(a.fin):'<b>sin hora de fin</b>'}${a.atendidaPor?' · registró '+esc(a.atendidaPor.split(' ')[0]):''}</p>
    ${a.estado!=='Resuelta'?`<div class="pgbtns"><button class="btn small primary" data-pfin="${a.id}">${empezo?'Terminar paro':a.fin?'Cambiar hora de fin':'Poner hora de fin'}</button>${empezo&&a.fin?`<button class="btn small ghost" data-pfin="${a.id}" data-cambia="1">Cambiar hora de fin</button>`:''}${!empezo?`<button class="btn small ghost" data-pcan="${a.id}">Cancelar</button>`:''}</div>`:''}</div>`};
  const hoy=todayISO(),hh=nowHM();
  m.innerHTML=`<div class="col"><div class="formhead"><button id="back" aria-label="Volver">←</button><div><h2>Paro programado</h2><p>Mantenimiento presupuestado de la planta</p></div></div>
   ${vig.length?`<h3 class="pgh">Vigentes</h3>${vig.map(card).join('')}`:''}
   <form id="pgf" novalidate class="${vig.length?'pgnew':''}">${vig.length?'<h3 class="pgh">Programar otro paro</h3>':''}
    <div class="field" data-k="desc"><label for="pgDesc">¿Qué mantenimiento se hará?</label><textarea class="in-ctl" id="pgDesc" placeholder="Ej. Mantenimiento preventivo de la bloquera: cambio de rodamientos de la mesa vibratoria">${esc(progF.desc||'')}</textarea></div>
    <div class="row2"><div class="field" data-k="ini"><label for="pgD0">Fecha de inicio</label><input class="in-ctl" type="date" id="pgD0" value="${progF.d0||hoy}"></div><div class="field" data-k="ini"><span class="lbl">Hora de inicio</span>${hora12('pgH0',progF.h0||hh)}</div></div>
    <div class="field" data-k="tfin"><span class="lbl">¿Ya sabe cuándo termina?</span><div class="choice-grid" id="pgTF"><button type="button" class="choice" data-v="no" aria-pressed="${!progF.conFin}">Todavía no<small>Queda en paro hasta que lo termine aquí</small></button><button type="button" class="choice" data-v="si" aria-pressed="${!!progF.conFin}">Sí<small>Se cierra solo a esa hora</small></button></div></div>
    <div class="row2" id="pgFinBox" ${progF.conFin?'':'hidden'}><div class="field" data-k="fin"><label for="pgD1">Fecha de fin</label><input class="in-ctl" type="date" id="pgD1" value="${progF.d1||hoy}"></div><div class="field" data-k="fin"><span class="lbl">Hora de fin</span>${hora12('pgH1',progF.h1||'')}</div></div>
    <p class="note" style="margin:-4px 0 14px">Mientras dure, la planta aparece en <b>paro programado</b> (no como paro en curso) y, al terminar cada turno, el paro se registra solo con la categoría «Mantenimiento / limpieza». Los líderes no tienen que reportar nada.</p>
    <button class="btn primary" type="submit" id="pgSend">Guardar paro programado</button></form>
   ${hist.length?`<div class="recent" style="margin-top:22px"><h3>Últimos terminados</h3>${hist.map(card).join('')}</div>`:''}</div>`;
  const keep=()=>{progF.desc=$('#pgDesc').value;progF.d0=$('#pgD0').value;progF.h0=$('#pgH0').value;progF.d1=$('#pgD1').value;progF.h1=$('#pgH1').value};
  $('#back').onclick=()=>{progF={};view='home';render()};
  $('#pgTF').onclick=e=>{const b=e.target.closest('.choice');if(!b)return;progF.conFin=b.dataset.v==='si';$('#pgTF').querySelectorAll('.choice').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#pgFinBox').hidden=!progF.conFin};
  const llamar=async(accion,datos,btn,ok)=>{if(!ONLINE){toast('Disponible solo con conexión al servidor.');return}
    const t=btn.textContent;btn.disabled=true;btn.textContent='Guardando…';
    try{const j=await api(accion,datos);if(!j.ok)throw new Error(j.error||'No se pudo guardar');DB.alertas=j.alertas;toast(ok);return true}
    catch(e){if(e.message!=='sesion')toast(e.message==='red'?'Sin conexión. Intente de nuevo.':e.message);return false}
    finally{btn.disabled=false;btn.textContent=t}};
  $('#pgf').onsubmit=async e=>{e.preventDefault();keep();document.querySelectorAll('#pgf .field.err').forEach(f=>{f.classList.remove('err');f.querySelector('.errmsg')?.remove()});
    const ini=tsOf(progF.d0,progF.h0),fin=progF.conFin?tsOf(progF.d1,progF.h1):'',bad=[];
    if(progF.desc.trim().length<5)bad.push(['desc','Describa el mantenimiento.']);if(!ini)bad.push(['ini','Escriba la fecha y la hora de inicio.']);
    if(progF.conFin&&!fin)bad.push(['fin','Escriba la fecha y la hora de fin, o elija «Todavía no».']);else if(fin&&fin<=ini)bad.push(['fin','El fin debe ser después del inicio.']);
    if(bad.length){bad.forEach(([k,msg])=>{const f=document.querySelector(`#pgf [data-k="${k}"]`);if(f&&!f.classList.contains('err')){f.classList.add('err');f.insertAdjacentHTML('beforeend',`<span class="errmsg">${msg}</span>`)}});toast('Faltan datos. Revise los campos marcados en rojo.');return}
    if(await llamar('paroProg',{rec:{ini,fin,desc:progF.desc.trim()}},$('#pgSend'),'Paro programado guardado. Ya aparece en la planta.')){progF={};renderProgramados()}};
  m.querySelectorAll('[data-pcan]').forEach(b=>b.onclick=async()=>{if(await llamar('cancelProg',{id:b.dataset.pcan},b,'Paro programado cancelado.'))renderProgramados()});
  m.querySelectorAll('[data-pfin]').forEach(b=>b.onclick=()=>{const a=L.find(x=>x.id===b.dataset.pfin),empezo=a.registro<=stamp(),ahoraFin=empezo&&!b.dataset.cambia;const md=$('#modal');
    md.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="pfT" style="text-align:left"><h2 id="pfT" style="text-align:center">${ahoraFin?'Terminar paro programado':'Hora de fin del paro'}</h2>
     <p style="text-align:center">${esc(a.desc||'')}<br><span class="note">Inició ${cuandoTxt(a.registro)}</span></p>
     <div class="row2"><div class="field"><label for="pfD">Fecha</label><input class="in-ctl" type="date" id="pfD" value="${ahoraFin?todayISO():(a.fin||'').slice(0,10)||todayISO()}"></div><div class="field"><span class="lbl">Hora</span>${hora12('pfH',ahoraFin?nowHM():(a.fin||'').slice(11))}</div></div>
     <p class="note">${ahoraFin?'Use la hora en que la planta arrancó. El paro de este turno se registra solo hasta esa hora.':'Si la hora ya pasó, el paro se cierra de una vez; si es futura, se cerrará solo a esa hora.'}</p>
     <button class="btn primary" id="pfOk">${ahoraFin?'Terminar paro':'Guardar hora de fin'}</button><button class="btn ghost" id="pfNo" style="margin-top:8px">Cancelar</button></div>`;
    md.hidden=false;md.onclick=e=>{if(e.target===md)md.hidden=true};$('#pfNo').onclick=()=>md.hidden=true;
    $('#pfOk').onclick=async()=>{const fin=tsOf($('#pfD').value,$('#pfH').value);if(!fin){toast('Escriba la fecha y la hora.');return}if(fin<=a.registro){toast('El fin debe ser después del inicio.');return}
      if(await llamar('finProg',{id:a.id,fin},$('#pfOk'),fin<=stamp()?'Paro terminado. Se registró hasta las '+amTxt(fin.slice(11))+'.':'Hora de fin guardada.')){md.hidden=true;renderProgramados()}}});
}
/* ===================== Inicio de turno (11-dic-2026) =====================
   Si el líder entra entre 30 min antes y 1 hora después del inicio de su turno, la app le pregunta con qué inician.
   Si no entra en ese rato, todo sigue igual: el primer corte o la producción dicen qué se está haciendo. */
function turnoPorIniciar(){if(!S||S.rol!=='LIDER'||!S.equipo||!EQ[S.equipo])return null;const t=EQ[S.equipo].turno,st={A:6,B:14,C:22}[t];
  const ahora=new Date(),hoy=new Date(ahora);hoy.setHours(st,0,0,0);
  const cand=[hoy,new Date(hoy.getTime()-864e5),new Date(hoy.getTime()+864e5)].find(s0=>ahora>=s0.getTime()-30*60e3&&ahora<=s0.getTime()+60*60e3);
  if(!cand)return null;const fecha=iso(cand),eq=S.equipo;
  if(prolActivo())return null; // planta parada o en paro programado
  const ya=[...(DB.inicios||[]),...DB.cortes,...DB.produccion].some(r=>r.fecha===fecha&&r.turno===t&&r.equipo===eq);
  return ya?null:{fecha,turno:t,eq}}
let iniVistos=new Set();
function preguntarInicio(){const x=turnoPorIniciar();if(!x)return;const k=x.fecha+x.turno;if(iniVistos.has(k)||store.get('ini_'+k))return;const md=$('#modal');if(!md.hidden)return;iniVistos.add(k);
  let modo='prod';
  md.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="itT" style="text-align:left"><h2 id="itT" style="text-align:center">¿Con qué inician el Turno ${x.turno}?</h2>
   <p style="text-align:center">Así jefatura y gerencia saben qué están haciendo desde el inicio, aunque todavía no hayan hecho el primer corte.</p>
   <div class="choice-grid" id="itM" style="margin-bottom:12px"><button type="button" class="choice" data-v="prod" aria-pressed="true">Producción<small>Elija el producto</small></button><button type="button" class="choice" data-v="otra" aria-pressed="false">Otra actividad<small>Limpieza, cambio de molde…</small></button></div>
   <div class="field" id="itPF"><label for="itP">Producto</label><select class="in-ctl" id="itP">${prodOptions(ultimoProductoEq(x.eq))}</select></div>
   <div class="field" id="itAF" hidden><label for="itA">¿Qué van a hacer?</label><input class="in-ctl" id="itA" type="text" autocomplete="off" placeholder="Ej. limpieza de moldes y cambio a adoquín"></div>
   <button class="btn primary" id="itOk">Guardar</button><button class="btn ghost" id="itNo" style="margin-top:8px">Ahora no</button></div>`;
  md.hidden=false;md.onclick=null;
  $('#itM').onclick=e=>{const b=e.target.closest('.choice');if(!b)return;modo=b.dataset.v;$('#itM').querySelectorAll('.choice').forEach(c=>c.setAttribute('aria-pressed',c===b));$('#itPF').hidden=modo!=='prod';$('#itAF').hidden=modo==='prod'};
  $('#itNo').onclick=()=>{md.hidden=true;store.set('ini_'+k,1)};
  $('#itOk').onclick=async()=>{const producto=modo==='prod'?$('#itP').value:'',actividad=modo==='otra'?$('#itA').value.trim():'';
    if(modo==='prod'&&!producto){toast('Elija el producto.');return}if(modo==='otra'&&actividad.length<3){toast('Escriba qué van a hacer.');return}
    const b=$('#itOk');b.disabled=true;b.textContent='Guardando…';
    try{const rec={fecha:x.fecha,turno:x.turno,equipo:x.eq,producto,actividad};
      if(ONLINE){const j=await api('inicioTurno',{rec});if(!j.ok)throw new Error(j.error||'No se pudo guardar');DB.inicios=j.inicios}
      else{(DB.inicios=DB.inicios||[]).push({id:'IT-'+Date.now(),registro:stamp(),hora:nowHM(),...rec,usuario:S.u})}
      store.set('ini_'+k,1);md.hidden=true;toast('Listo. Ya aparece en el reporte del día.')}
    catch(e){b.disabled=false;b.textContent='Guardar';if(e.message!=='sesion')toast(e.message==='red'?'Sin conexión. Intente de nuevo.':e.message)}}}
function ultimoProductoEq(eq){const L=[...DB.cortes,...DB.produccion].filter(r=>r.equipo===eq&&r.producto).sort((a,b)=>a.registro.localeCompare(b.registro));return L.length?L[L.length-1].producto:''}
/* ===================== Producción solo en la última hora del turno (o con autorización) ===================== */
const PROD_ANTES=60,PROD_DESPUES=60,SOLVISTAS=new Set();let solPrimera=true;
const necesitaVentana=()=>!!S&&S.rol==='LIDER'&&ONLINE;
function finTurno(fecha,turno){const st={A:6,B:14,C:22}[turno];const d=new Date(fecha+'T00:00:00');d.setHours(st+8,0,0,0);return d}
function ventanaProd(fecha,turno){if(!fecha||!turno)return false;const f=finTurno(fecha,turno).getTime(),n=Date.now();return n>=f-PROD_ANTES*60e3&&n<=f+PROD_DESPUES*60e3}
const hAmPm=x=>{x=(x+24)%24;return (x%12||12)+':00 '+(x<12?'am':'pm')};
const textoVentana=t=>{const f={A:14,B:22,C:6}[t];return `de ${hAmPm(f-1)} a ${hAmPm(f+1)}`};
const solDe=(f,t)=>(DB.solicitudes||[]).filter(s=>s.equipo===S.equipo&&s.fecha===f&&s.turno===t).sort((a,b)=>a.registro.localeCompare(b.registro)).pop();
const autorizada=(f,t)=>(DB.solicitudes||[]).some(s=>s.equipo===S.equipo&&s.fecha===f&&s.turno===t&&s.estado==='Aprobada'&&!s.usada);
function prodPermitida(f,t){return !necesitaVentana()||ventanaProd(f,t)||autorizada(f,t)}
function modalSolicitud(f,t){const md=$('#modal'),s=solDe(f,t);
  const est=s&&s.estado==='Pendiente'?`<div class="verifbox duda" style="text-align:left"><b class="t">Solicitud enviada</b>La envió a las ${esc(s.registro.slice(11))}. Le llegará un aviso cuando la jefa de planta la autorice.</div><button class="btn ghost" id="soRef">Revisar si ya la autorizaron</button>`
   :`${s&&s.estado==='Rechazada'?`<div class="verifbox" style="text-align:left"><b class="t">Su solicitud anterior no fue autorizada</b>${esc(s.por||'')}. Si necesita registrar el avance del turno, use «Hacer corte».</div>`:''}
    <div class="field" style="text-align:left"><label for="soMot">¿Por qué necesita cargarlo fuera de horario?</label><textarea class="in-ctl" id="soMot" placeholder="Ej. se terminó la producción antes por falta de cemento; o se me olvidó reportarlo al cierre"></textarea></div>
    <button class="btn primary" id="soEnv">Enviar solicitud a la jefa de planta</button>`;
  md.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="soT"><div class="ic">${ICON.reloj}</div><h2 id="soT">El reporte de producción aún no está habilitado</h2>
   <p>Se carga <b>una sola vez, al cerrar el turno</b>: Turno ${t} ${textoVentana(t)}. Si quiere registrar cuánto lleva, use <b>«Hacer corte»</b>.</p>
   <button class="btn ghost" id="soCorte" style="margin-bottom:10px">Hacer corte</button>${est}<button class="btn ghost" id="soX" style="margin-top:8px">Cancelar</button></div>`;
  md.hidden=false;md.onclick=e=>{if(e.target===md)md.hidden=true};$('#soX').onclick=()=>md.hidden=true;
  $('#soCorte').onclick=()=>{md.hidden=true;form={tipo:'corte',v:{}};view='form';render()};
  if($('#soRef'))$('#soRef').onclick=async()=>{await refrescarAlertas();if(autorizada(f,t)){md.hidden=true;toast('¡Autorizado! Ya puede cargar la producción.');form={tipo:'prod',v:{}};view='form';render()}else modalSolicitud(f,t)};
  if($('#soEnv'))$('#soEnv').onclick=async()=>{const m=$('#soMot').value.trim();if(m.length<5){toast('Escriba el motivo de la solicitud.');return}
    const b=$('#soEnv');b.disabled=true;b.textContent='Enviando…';
    try{const j=await api('solicitarProd',{rec:{fecha:f,turno:t,motivo:m}});if(!j.ok)throw new Error(j.error||'error');DB.solicitudes=j.solicitudes;toast('Solicitud enviada. Le avisaremos cuando la autoricen.');modalSolicitud(f,t)}
    catch(e){b.disabled=false;b.textContent='Enviar solicitud a la jefa de planta';if(e.message!=='sesion')toast(e.message==='red'?'Sin conexión.':e.message)}}}
function pintarSolicitudes(){if(!S)return;let box=$('#solic');const a=$('#alertas');if(!box&&a){a.insertAdjacentHTML('afterend','<div id="solic"></div>');box=$('#solic')}if(!box)return;
  const L=DB.solicitudes||[];
  if(can('autoriza')||S.rol==='ADMIN'){const p=L.filter(s=>s.estado==='Pendiente').sort((a,b)=>b.registro.localeCompare(a.registro));
    const nuevos=p.filter(s=>!SOLVISTAS.has(s.id));p.forEach(s=>SOLVISTAS.add(s.id));if(nuevos.length&&!solPrimera){sonarAviso();toast(`${EQ[nuevos[0].equipo]?.nombre||''} pide autorización para reportar producción.`)}
    box.innerHTML=p.length?`<div class="alertbar rec" role="alert"><div class="in wrap">${p.map(s=>`<div class="al">${ICON.reloj}<span><b>${esc(EQ[s.equipo]?.nombre||s.equipo)} · Turno ${s.turno} (${dmy(s.fecha).slice(0,5)})</b> pide cargar la producción fuera de horario: «${esc(s.motivo)}»</span><button data-sa="${s.id}">Autorizar</button><button class="ghost" data-sr="${s.id}">Rechazar</button></div>`).join('')}</div></div>`:'';
    box.querySelectorAll('[data-sa],[data-sr]').forEach(b=>b.onclick=async()=>{const ap=!!b.dataset.sa,id=b.dataset.sa||b.dataset.sr;b.disabled=true;
      try{const j=await api('resolverSolicitud',{id,aprobar:ap});if(!j.ok)throw new Error(j.error||'error');DB.solicitudes=j.solicitudes;toast(ap?'Autorizado. El líder recibirá un aviso.':'Solicitud rechazada.');pintarSolicitudes()}
      catch(e){b.disabled=false;if(e.message!=='sesion')toast('No se pudo guardar. Intente de nuevo.')}})}
  else if(S.rol==='LIDER'&&S.equipo){const ok=L.filter(s=>s.equipo===S.equipo&&s.estado==='Aprobada'&&!s.usada);
    if(ok.length&&$('#soT')&&!$('#modal').hidden)$('#modal').hidden=true;
    ok.forEach(s=>{if(!SOLVISTAS.has(s.id)){SOLVISTAS.add(s.id);if(!solPrimera){sonarAviso();toast('Su solicitud fue autorizada. Ya puede cargar la producción.')}}});
    box.innerHTML=ok.length&&view!=='form'?`<div class="alertbar rec" role="status"><div class="in wrap"><div class="al">${ICON.check.replace('width="52" height="52"','width="20" height="20"')}<span><b>Autorizado:</b> ya puede cargar la producción del Turno ${ok[0].turno} (${dmy(ok[0].fecha).slice(0,5)}).</span><button id="solGo">Reportar producción</button></div></div></div>`:'';
    if($('#solGo'))$('#solGo').onclick=()=>{form={tipo:'prod',v:{}};view='form';render()}}
  else box.innerHTML='';
  solPrimera=false;pintarClasificar()}
/* «Otra causa»: barra fija para la jefa de planta hasta que elija la causa correcta */
const CLASIF_DESDE='2026-11-03',CLVISTOS=new Set();let clPrimera=true;
function pendientesClasif(){if(DB.clasificar)return DB.clasificar;return DB.paros.filter(p=>p.causa==='OTR'&&!p.causaRev&&p.registro>=CLASIF_DESDE)}
function pintarClasificar(){if(!S)return;let box=$('#clasif');const a=$('#solic')||$('#alertas');if(!box&&a){a.insertAdjacentHTML('afterend','<div id="clasif"></div>');box=$('#clasif')}if(!box)return;
  if(!(can('autoriza')||S.rol==='ADMIN')){box.innerHTML='';return}
  const L=pendientesClasif().slice().sort((a,b)=>b.registro.localeCompare(a.registro));
  const nuevos=L.filter(p=>!CLVISTOS.has(p.id));L.forEach(p=>CLVISTOS.add(p.id));if(nuevos.length&&!clPrimera){sonarAviso();toast(`${EQ[nuevos[0].equipo]?.nombre||''} reportó un paro como «Otra causa». Elija la causa correcta.`)}clPrimera=false;
  const ops=sug=>Object.values(CA).filter(c=>c.id!=='OTR').map(c=>`<option value="${c.id}" ${c.id===sug?'selected':''}>${esc(c.nombre)}</option>`).join('');
  box.innerHTML=L.length?`<div class="alertbar rec" role="alert"><div class="in wrap">${L.map(p=>`<div class="al">${ICON.paro}<span><b>Clasificar causa · ${esc(EQ[p.equipo]?.nombre||p.equipo)} · Turno ${p.turno} (${dmy(p.fecha).slice(0,5)})</b> ${esc(p.id)} · ${p.inicio}–${p.fin} (${p.minutos} min) · «${esc(p.comentario)}»</span><select data-cs="${p.id}" aria-label="Causa correcta de ${p.id}"><option value="">Elija la causa…</option>${ops(p.sugerida)}</select><button data-cg="${p.id}">Guardar</button></div>`).join('')}</div></div>`:'';
  box.querySelectorAll('[data-cg]').forEach(b=>b.onclick=async()=>{const id=b.dataset.cg,sel=box.querySelector(`[data-cs="${id}"]`),c=sel&&sel.value;if(!c){toast('Elija la causa correcta.');return}b.disabled=true;
    try{const j=await api('clasificarParo',{id,causa:c});if(!j.ok)throw new Error(j.error||'error');DB.clasificar=j.clasificar;const p=DB.paros.find(x=>x.id===id);if(p)p.causaRev=j.causaRev;toast(`${id}: causa guardada como «${CA[c].nombre}».`);pintarClasificar();if(view==='rep'||view==='dash')render()}
    catch(e){b.disabled=false;if(e.message!=='sesion')toast('No se pudo guardar. Intente de nuevo.')}})}
const PAROREP=a=>DB.paros.some(p=>p.equipo===a.equipo&&p.registro>=a.registro);
async function refrescarAlertas(){if(!ONLINE||!S||!(can('aviso')||can('alerta')||can('autoriza')))return;try{const j=await api('alertas');if(j.ok){DB.alertas=j.alertas;if(j.inicios)DB.inicios=j.inicios;if(j.solicitudes)DB.solicitudes=j.solicitudes;if(j.clasificar)DB.clasificar=j.clasificar;pintarAlertas()}}catch(e){}}
setInterval(()=>{if(document.visibilityState==='visible')refrescarAlertas()},45000);

/* Recordatorio de corte para líderes: 3 cortes por turno, a las 2, 4 y 6 h del inicio; aviso desde 10 min antes */
const REC_ANTES=10,REC_DESPUES=20,REC_K='dc_rec_vistos';
const turnoAhora=()=>turnoSugerido();
function corteToca(){if(!S||!can('corte')||!S.equipo||!EQ[S.equipo])return null;const t=turnoAhora();if(EQ[S.equipo].turno!==t)return null;
  const rel=relT(t,nowHM()),fecha=fechaJornada(t);
  for(const k of [2,4,6]){const T=k*60;if(rel>=T-REC_ANTES&&rel<=T+REC_DESPUES){
    const hecho=DB.cortes.some(c=>c.equipo===S.equipo&&c.fecha===fecha&&c.turno===t&&relT(t,c.hora)>=T-30);
    if(hecho)return null;const st={A:6,B:14,C:22}[t],h=(st+k)%24;return {id:fecha+t+k,hora:pad(h)+':00',faltan:T-rel,turno:t}}}
  return null}
function recVistos(){return store.get(REC_K)||{}}
function pintarRecordatorio(){const box=$('#recorda');if(!box)return;const r=corteToca();
  if(!r||recVistos()[r.id]==='x'||view==='form'){box.innerHTML='';return}
  const txt=r.faltan>0?`Faltan <b>${r.faltan} min</b> para el corte de las <b>${r.hora}</b>. Prepárese para tomar la foto del tablero.`:`Es hora del corte de las <b>${r.hora}</b>. Haga el corte ahora.`;
  box.innerHTML=`<div class="alertbar rec" role="status"><div class="in wrap"><div class="al">${ICON.corte}<span>${txt}</span><button id="recG">Hacer corte</button><button class="ghost" id="recX">Entendido</button></div></div></div>`;
  $('#recG').onclick=()=>{form={tipo:'corte',v:{}};view='form';render()};
  $('#recX').onclick=()=>{const v=recVistos();v[r.id]='x';store.set(REC_K,v);box.innerHTML=''};
  const v=recVistos();if(!v[r.id]){v[r.id]=1;store.set(REC_K,v);sonarAviso();
    try{if('Notification' in window&&Notification.permission==='granted'&&navigator.serviceWorker)navigator.serviceWorker.ready.then(g=>g.showNotification('Recordatorio de corte',{body:`Corte de las ${r.hora} · ${EQ[S.equipo].nombre}`,icon:'icons/icon-192.png',tag:'corte-'+r.id}))}catch(e){}}}
setInterval(pintarRecordatorio,30000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refrescarAlertas()});

/* ===================== Notificaciones push (Firebase) ===================== */
const PTK='dc_bloques_push_token';let pushRefrescado=false,fbMsg=null;
const esIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const instalada=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const pushPosible=()=>ONLINE&&!!window.FIREBASE&&!!window.FIREBASE_VAPID&&(can('aviso')||can('corte')||can('cierre'));
const pushQue=()=>can('aviso')?'avisos de paro':'recordatorios de corte';
const pushSoportado=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const pushActivo=()=>pushSoportado()&&Notification.permission==='granted'&&!!store.get(PTK);
function pushBtn(){if(!pushPosible())return'';const on=pushActivo();return `<button class="thm ${on?'on':''}" id="pushb" aria-label="${on?'Notificaciones activadas en este teléfono':'Activar notificaciones en este teléfono'}" title="${on?'Avisos activados':'Activar avisos'}">${ICON.campana}${on?'':'<span class="dot"></span>'}</button>`}
function cargarScript(src){return new Promise((ok,no)=>{if(document.querySelector(`script[src="${src}"]`))return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('No se pudo cargar Firebase'));document.head.appendChild(s)})}
async function firebaseMsg(){if(fbMsg)return fbMsg;const v='10.12.5';
  await cargarScript(`https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js`);await cargarScript(`https://www.gstatic.com/firebasejs/${v}/firebase-messaging-compat.js`);
  if(!firebase.apps.length)firebase.initializeApp(window.FIREBASE);fbMsg=firebase.messaging();return fbMsg}
async function obtenerTokenPush(){const reg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;const m=await firebaseMsg();
  return m.getToken({vapidKey:window.FIREBASE_VAPID,serviceWorkerRegistration:reg})}
const nombreDisp=()=>{const u=navigator.userAgent;return (esIOS?'iPhone/iPad':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac/.test(u)?'Mac':'Otro')+(instalada()?' · app instalada':' · navegador')};
async function activarPush(){
  if(esIOS&&!instalada())throw new Error('ios');
  if(!pushSoportado())throw new Error('nosoporta');
  const p=await Notification.requestPermission();if(p!=='granted')throw new Error('denegado');
  const tk=await obtenerTokenPush();if(!tk)throw new Error('sintoken');
  const j=await api('suscribir',{pushToken:tk,disp:nombreDisp()});if(!j.ok)throw new Error(j.error||'error');
  store.set(PTK,tk);try{await api('probarPush')}catch(e){}}
async function desactivarPush(){const tk=store.get(PTK);store.del(PTK);try{if(tk)await api('desuscribir',{pushToken:tk})}catch(e){}try{const m=await firebaseMsg();await m.deleteToken()}catch(e){}}
async function refrescarPush(){if(pushRefrescado||!pushPosible()||!pushActivo())return;pushRefrescado=true;
  try{const tk=await obtenerTokenPush();if(tk){if(tk!==store.get(PTK))store.set(PTK,tk);await api('suscribir',{pushToken:tk,disp:nombreDisp()})}}catch(e){}}
function panelPush(){const md=$('#modal'),on=pushActivo(),den=pushSoportado()&&Notification.permission==='denied';
  const lider=!can('aviso');const soloCierre=!can('aviso')&&!can('corte');
  const cuerpo=on?`<p>${soloCierre?'Este teléfono recibe una notificación cada vez que hay un paro pendiente de cierre, y un resumen a las 7:00 am con los que siguen pendientes.':lider?'Este teléfono recibe el recordatorio 10 minutos antes de cada corte (8, 10 y 12 en el Turno A; 4, 6 y 8 pm en el B; 12, 2 y 4 am en el C), aunque la app esté cerrada.':'Este teléfono recibe una notificación cada vez que un líder avisa que hay un paro, aunque la app esté cerrada.'}</p><button class="btn ghost" id="pPrueba">Enviar una prueba</button><button class="btn ghost" id="pOff" style="margin-top:8px">Desactivar en este teléfono</button>`
   :esIOS&&!instalada()?`<p>En iPhone, los avisos solo funcionan con la app <b>instalada</b>: abra este enlace en Safari › Compartir › <b>Agregar a pantalla de inicio</b>. Luego abra la app desde el ícono y toque esta campana otra vez.</p>`
   :den?`<p>Las notificaciones están bloqueadas para esta app. Actívelas en la configuración del navegador o del teléfono (Notificaciones › Duracreto 360) y vuelva a tocar la campana.</p>`
   :!pushSoportado()?`<p>Este navegador no permite notificaciones. En Android use Chrome; en iPhone, instale la app en la pantalla de inicio (iOS 16.4 o más reciente).</p>`
   :`<p>${lider?'Reciba en este teléfono el recordatorio 10 minutos antes de cada corte, aunque la app esté cerrada.':'Reciba una notificación en este teléfono cuando un líder avise que hay un paro, aunque la app esté cerrada.'} Solo hay que aceptarlo una vez.</p><button class="btn danger" id="pOn" style="background:var(--yellow);color:#12130F">Activar avisos</button>`;
  md.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="pT"><div class="ic" style="background:var(--warn-bg);color:var(--warn)">${ICON.campana}</div><h2 id="pT">${on?'Notificaciones activadas':lider?'Recordatorios de corte':'Avisos de paro'}</h2>${cuerpo}<button class="btn ghost" id="pX" style="margin-top:8px">Cerrar</button></div>`;
  md.hidden=false;md.onclick=e=>{if(e.target===md)md.hidden=true};$('#pX').onclick=()=>md.hidden=true;
  if($('#pOn'))$('#pOn').onclick=async()=>{const b=$('#pOn');b.disabled=true;b.textContent='Activando…';
    try{await activarPush();md.hidden=true;toast('Notificaciones activadas. Le enviamos una de prueba.');render()}
    catch(e){b.disabled=false;b.textContent='Activar avisos';toast({ios:'Primero instale la app en la pantalla de inicio.',denegado:'No se dio permiso para notificaciones.',nosoporta:'Este navegador no admite notificaciones.',red:'Sin conexión. Intente de nuevo.'}[e.message]||'No se pudo activar: '+e.message)}};
  if($('#pPrueba'))$('#pPrueba').onclick=async()=>{try{const j=await api('probarPush');toast(j.ok&&j.enviados?'Prueba enviada. Debe llegar en unos segundos.':'No se pudo enviar: '+(j.error||'sin teléfonos registrados'))}catch(e){toast('Sin conexión.')}};
  if($('#pOff'))$('#pOff').onclick=async()=>{await desactivarPush();md.hidden=true;toast('Notificaciones desactivadas en este teléfono.');render()}}

/* ===================== Ranking ===================== */
let rankMes=null;
function rankDatos(ym){const metaG=metaMes(ym)/3,hab=diasMes(ym).filter(habil),metaTurno=metaTurnoU();
  return SEED.equipos.map(e=>{const P=DB.produccion.filter(r=>r.equipo===e.id&&r.fecha.slice(0,7)===ym),v=P.reduce((s,r)=>s+eqv(r),0),u=P.reduce((s,r)=>s+r.unidades,0),cy=P.reduce((s,r)=>s+r.ciclos,0);
    const N=DB.noconf.filter(r=>r.equipo===e.id&&r.fechaProd.slice(0,7)===ym),des=N.filter(r=>esDes(r)).reduce((s,r)=>s+r.cantidad,0);
    const pa=paroNeto(DB.paros.filter(r=>r.equipo===e.id&&r.fecha.slice(0,7)===ym));
    const best=P.reduce((b,r)=>!b||eqv(r)>eqv(b)?r:b,null),enMeta=P.filter(r=>eqv(r)>=metaTurno).length;
    return {e,v,u,p:v/metaG,idx:P.length?cy/(P.length*1260):0,n:P.length,des,pdes:u?des/u:null,pa,best,enMeta}}).sort((a,b)=>b.v-a.v||b.idx-a.idx)}
function contar(el){const to=+el.dataset.to,dec=+el.dataset.dec||0,suf=el.dataset.suf||'';if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=(dec?to.toFixed(dec):fmt(to))+suf;return}
  const t0=performance.now(),d=1100;const f=n=>{const k=Math.min(1,(n-t0)/d),e=1-Math.pow(1-k,3),x=to*e;el.textContent=(dec?x.toFixed(dec):fmt(x))+suf;if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
/* ===================== Plan correctivo (plan de acciones correctivas) =====================
   Lee el Sheets del plan (su base de datos) a través del servidor. Aquí solo se consulta; el plan se edita en el Sheets. */
let PLAN=null,planAbierto=null;
const nPl=s=>{const v=parseFloat(String(s||'').replace(/[^\d.\-]/g,''));return isFinite(v)?v:0};
const faseCol=f=>/cerrad/i.test(f)?'ok':/^3/.test(f)?'blue':/^2/.test(f)?'warn':'bad';
const faseTxt=f=>String(f||'').replace(/^\d\.\s*/,'')||'—';
/* Filtro de fechas del plan: '' = acumulado general (cifras tal cual del Sheets); mes 'aaaa-mm' y semana opcional (lunes a domingo dentro del mes) */
let planF={mes:'',sem:''};
const plD=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,d))},plI=d=>d.toISOString().slice(0,10);
const plHoy=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function plSemIso(dt){const d=new Date(dt);d.setUTCDate(d.getUTCDate()+3-(d.getUTCDay()+6)%7);const y=new Date(Date.UTC(d.getUTCFullYear(),0,4));return 1+Math.round(((d-y)/864e5-3+(y.getUTCDay()+6)%7)/7)}
function plSemanas(mes){const[y,m]=mes.split('-').map(Number),ult=new Date(Date.UTC(y,m,0)).getUTCDate(),out=[];let d=1;
  while(d<=ult){const dt=new Date(Date.UTC(y,m-1,d)),fin=Math.min(ult,d+6-(dt.getUTCDay()+6)%7);out.push({desde:plI(dt),hasta:plI(new Date(Date.UTC(y,m-1,fin))),n:plSemIso(dt),d1:d,d2:fin});d=fin+1}return out}
function plRango(){if(!planF.mes)return null;const ws=plSemanas(planF.mes),w=planF.sem&&ws.find(x=>x.desde===planF.sem);return w?{desde:w.desde,hasta:w.hasta,sem:w}:{desde:ws[0].desde,hasta:ws[ws.length-1].hasta}}
/* Recalcula el plan para el periodo elegido con las mismas reglas del Sheets: horas = minutos/60; ciclos = minutos × ciclos/min; unidades = ciclos × u/ciclo; ingresos = unidades × precio; paros = eventos */
function planVista(P){const rg=plRango();if(!rg||!Array.isArray(P.paros)||!P.paros.length)return P;
  const pr=P.param||{cpm:3,upc:12,hDia:24,precio:15.01},X=P.paros,d0=X.reduce((a,r)=>r[1]<a?r[1]:a,X[0][1]),hoy=plHoy();
  const R=X.filter(r=>r[1]>=rg.desde&&r[1]<=rg.hasta),desde=rg.desde<d0?d0:rg.desde,hasta=rg.hasta>hoy?hoy:rg.hasta;
  const dias=hasta>=desde?Math.round((plD(hasta)-plD(desde))/864e5)+1:0;
  const ag=L=>{let ev=0,min=0;L.forEach(r=>{ev+=r[6];min+=r[3]});const cic=min*pr.cpm,un=cic*pr.upc;return{ev,h:min/60,cic,un,ing:un*pr.precio}};
  const hS=h=>h.toFixed(1)+' h',lS=v=>'L '+v.toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2}),fr=(a,b)=>b?pct(a/b,1):'';
  const T=ag(R),Pl=ag(R.filter(r=>r[5])),dv=v=>dias?v/dias:0;
  const kpis=[{ind:'Paros registrados (eventos)',plan:fmt(Pl.ev),todos:fmt(T.ev),pct:fr(Pl.ev,T.ev)},{ind:'Horas de paro',plan:hS(Pl.h),todos:hS(T.h),pct:fr(Pl.h,T.h)},
    {ind:'Ciclos perdidos',plan:fmt(Pl.cic),todos:fmt(T.cic),pct:fr(Pl.cic,T.cic)},{ind:'Unidades desproducidas',plan:fmt(Pl.un),todos:fmt(T.un),pct:fr(Pl.un,T.un)},
    {ind:'Ingresos perdidos (PU)',plan:lS(Pl.ing),todos:lS(T.ing),pct:fr(Pl.ing,T.ing)},{ind:'Días del periodo',plan:String(dias),todos:String(dias),pct:''},
    {ind:'Horas de paro promedio por día',plan:hS(dv(Pl.h)),todos:hS(dv(T.h)),pct:fr(Pl.h,T.h)},{ind:'Tiempo programado perdido',plan:dias?pct(Pl.h/(dias*pr.hDia),1):'–',todos:dias?pct(T.h/(dias*pr.hDia),1):'–',pct:''}];
  const ranking=P.ranking.map(x=>{const a=ag(R.filter(r=>r[5]===x.id));return Object.assign({},x,{_h:a.h,paros:fmt(a.ev),horas:hS(a.h),pctPlan:fr(a.h,Pl.h)||'0.0%',ciclos:fmt(a.cic),ingresos:lS(a.ing)})})
    .filter(x=>x._h>0).sort((a,b)=>b._h-a._h).map((x,i)=>Object.assign(x,{rank:String(i+1)}));
  const grupo=(nombres,k)=>nombres.map(n=>{const a=ag(R.filter(r=>r[k]===n));return{nombre:n,paros:fmt(a.ev),horas:hS(a.h),pct:fr(a.h,T.h)}});
  const cats=P.categorias.map(c=>c.nombre).filter(n=>n&&n!=='Total');R.forEach(r=>{if(r[4]&&!cats.includes(r[4]))cats.push(r[4])});
  const presup=nPl((P.estado.find(x=>/^Presupuesto total/i.test(x.ind))||{}).valor);
  const estado=P.estado.map(x=>/^Ingresos perdidos por fallas/i.test(x.ind)?{ind:x.ind,valor:presup?(Pl.ing/presup).toFixed(1)+'x':'–'}:x);
  const w=rg.sem,mesN=MESES[+planF.mes.slice(5)-1];
  return Object.assign({},P,{kpis,ranking,estado,categorias:grupo(cats,4),turnos:grupo(['A','B','C'],2),total:{paros:fmt(Pl.ev),horas:hS(Pl.h),ciclos:fmt(Pl.cic),ingresos:lS(Pl.ing)},
    periodo:`Periodo: ${dmy(desde)} al ${dmy(hasta<desde?desde:hasta)} · ${w?`Semana ${w.n} de ${mesN.toLowerCase()}`:mesN+' '+planF.mes.slice(0,4)}`,_filtro:true,_sinParos:P.ranking.length-ranking.length})}
function planFiltrosHTML(P){if(!Array.isArray(P.paros)||!P.paros.length)return '';
  const ms=[...new Set(P.paros.map(r=>r[1].slice(0,7)))].sort().reverse(),hoy=plHoy(),ab=m=>MESES[+m.slice(5)-1].slice(0,3).toLowerCase();
  const ws=planF.mes?plSemanas(planF.mes):[];
  return `<div class="filters s12" style="margin:0"><div class="f"><label for="plm">Periodo</label><select id="plm"><option value="">Acumulado general</option>${ms.map(m=>`<option value="${m}" ${m===planF.mes?'selected':''}>${MESES[+m.slice(5)-1]} ${m.slice(0,4)}</option>`).join('')}</select></div>
   ${planF.mes?`<div class="f" style="flex:1 1 340px"><label>Semana del mes</label><div class="subtabs" style="margin:0"><button data-plw="" aria-pressed="${!planF.sem}">Todo el mes</button>${ws.map(w=>`<button data-plw="${w.desde}" aria-pressed="${planF.sem===w.desde}" ${w.desde>hoy?'disabled style="opacity:.45;cursor:default"':''} title="Del ${dmy(w.desde)} al ${dmy(w.hasta)}">Sem ${w.n} · ${w.d1===w.d2?w.d1:w.d1+'–'+w.d2} ${ab(planF.mes)}</button>`).join('')}</div></div>`:''}
   <div class="sp"><button class="btn small ghost" id="plRst" ${planF.mes?'':'disabled style="opacity:.5"'} title="Quitar el filtro y ver todo el acumulado">Ver acumulado general</button></div></div>`}
async function renderPlan(fresco){const m=$('#main');
  if(!PLAN||fresco||Date.now()-PLAN._t>5*60e3){
    if(!ONLINE){m.innerHTML='<p class="note">El plan correctivo se consulta en línea; no está disponible en la demostración.</p>';return}
    m.innerHTML='<p class="note" style="padding:24px 0">Cargando el plan de acciones correctivas…</p>';
    try{const j=await api('plan',{fresco:!!fresco});if(!j.ok)throw new Error(j.error||'error');PLAN=j;PLAN._t=Date.now()}
    catch(e){if(e.message==='sesion')return;m.innerHTML=`<p class="note">No se pudo leer el plan de acciones: ${esc(e.message==='red'?'sin conexión':e.message)}.</p><button class="btn ghost small" id="plRe">Intentar de nuevo</button>`;$('#plRe').onclick=()=>renderPlan(true);return}
    if(tab!=='plan')return}
  const P=planVista(PLAN),K=k=>P.kpis.find(x=>x.ind.toLowerCase().startsWith(k.toLowerCase()))||{};
  const E=k=>(P.estado.find(x=>x.ind.toLowerCase().startsWith(k.toLowerCase()))||{}).valor||'0';
  const kt=(lbl,k,hint)=>{const x=K(k);return `<div class="card s3 tile-k kc" style="border-top-color:var(--accent)"><span class="l">${lbl}</span><span class="v num">${esc(x.plan||'–')}</span><span class="l">${hint||`de ${esc(x.todos||'–')} en todos los paros${x.pct?' · '+esc(x.pct)+' por fallas del plan':''}`}</span></div>`};
  const fases=[['Diagnóstico',+E('En fase 1'),'bad'],['Acción local',+E('En fase 2'),'warn'],['Solución definitiva',+E('En fase 3'),'blue'],['Cerradas',+E('Cerradas'),'ok']],totF=fases.reduce((s,f)=>s+f[1],0)||1;
  const mxH=Math.max(...P.ranking.map(r=>nPl(r.horas)),1);
  const fila=r=>{const d=r.det||{},at=nPl(r.atraso),a=nPl(r.antes),b=nPl(r.despues),hayAD=r.antes&&r.despues,ab=planAbierto===r.id;
    return `<li class="plr${ab?' open':''}"><button class="plh" data-pl="${esc(r.id)}" aria-expanded="${ab}"><span class="plk num">${esc(r.rank)}</span>
     <span class="pln"><b>${esc(r.falla)}</b><span class="note">${esc(r.id)}${d.responsable?' · '+esc(d.responsable):''}${d.prioridad?' · Prioridad '+esc(d.prioridad.toLowerCase()):''}</span>
      <span class="plbar"><span class="bar"><i style="width:${nPl(r.horas)/mxH*100}%;background:var(--bad)"></i></span><span class="num"><b>${esc(r.horas)}</b> · ${esc(r.paros)} paros · ${esc(r.pctPlan)} del plan</span></span></span>
     <span class="plm"><span class="pill ${faseCol(r.fase)}">${esc(faseTxt(r.fase))}</span>${at>0?`<span class="pill bad">${at} días de atraso</span>`:''}<span class="num note">${esc(r.ingresos)} perdidos</span>
      ${hayAD?`<span class="num note">Paro diario: ${esc(r.antes)} → <b style="color:var(--${b<a?'ok':b>a?'bad':'fg'})">${esc(r.despues)}</b></span>`:''}</span></button>
     ${ab?`<div class="pld">${[['Diagnóstico / causa raíz',d.diagnostico,d.est1],['Acción local (corto plazo)',d.accion,d.est2+(d.finProp2?' · meta '+d.finProp2:'')],['Solución definitiva',d.solucion,d.est3+(d.finProp3?' · meta '+d.finProp3:'')],['Repuesto o dependencia',d.repuesto,''],['Proveedor',d.proveedor,''],['Mantenimientos',d.mantenimientos||r.mant&&r.mant+' trabajos','']].filter(x=>x[1]).map(x=>`<div><span class="lbl">${x[0]}${x[2]?` <span class="pill ${/complet/i.test(x[2])?'ok':/curso/i.test(x[2])?'warn':''}">${esc(x[2])}</span>`:''}</span><p>${esc(x[1])}</p></div>`).join('')||'<p class="note">Sin detalle en el plan.</p>'}
      ${d.obs?`<div class="plobs"><b>Observaciones / decisiones requeridas:</b> ${esc(d.obs)}</div>`:''}
      ${r.presupuesto?`<p class="note">Presupuesto total: <b>${esc(r.presupuesto)}</b>${d.metaFase?' · Meta de la fase actual: '+esc(d.metaFase):''}</p>`:d.metaFase?`<p class="note">Meta de la fase actual: ${esc(d.metaFase)}</p>`:''}</div>`:''}</li>`};
  const tablaBar=(L,lbl)=>{const mx=Math.max(...L.filter(x=>x.nombre!=='Total').map(x=>nPl(x.horas)),1);return `<ul class="plcat">${L.filter(x=>x.nombre!=='Total').map(x=>`<li><span>${esc(lbl?lbl+' '+x.nombre:x.nombre)}</span><span class="bar"><i style="width:${nPl(x.horas)/mx*100}%;background:var(--accent)"></i></span><span class="num"><b>${esc(x.horas)}</b> · ${esc(x.paros)} paros</span></li>`).join('')}</ul>`};
  m.innerHTML=`<div class="grid">
   <section class="card s12 plhero"><div><span class="pill ok" style="background:var(--yellow);color:#12130F">Planta de bloques</span><h2>Plan de acciones correctivas</h2><p class="note">${esc(P.periodo.replace(/\s*·\s*Fuente.*$/,''))}</p></div>
    <div class="plact"><span class="note">Leído ${esc((P.leido||'').slice(11))}</span><button class="btn ghost small" id="plRef">Actualizar</button>${can('bd')?`<a class="btn ghost small" href="${esc(P.url)}" target="_blank" rel="noopener">Abrir el plan</a>`:''}</div></section>
   ${planFiltrosHTML(PLAN)}
   ${kt('Horas de paro por fallas del plan','Horas de paro')}${kt('Ciclos perdidos','Ciclos perdidos')}${kt('Ingresos perdidos','Ingresos perdidos (')}${kt('Horas de paro por día','Horas de paro promedio')}
   <section class="card s6"><h3>Avance del plan</h3><p class="cap">${esc(E('Fallas recurrentes'))} fallas recurrentes en seguimiento</p>
    <div class="plfases">${fases.map(f=>`<i class="${f[2]}" style="flex:${f[1]||0}" title="${f[0]}: ${f[1]}"></i>`).join('')}</div>
    <div class="plleg">${fases.map(f=>`<span><i class="${f[2]}"></i>${f[0]} <b class="num">${f[1]}</b></span>`).join('')}</div>
    <div class="kv num" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px"><div><b style="color:var(--${+E('Fallas con atraso')>0?'bad':'ok'})">${esc(E('Fallas con atraso'))}</b><span class="note"> fallas con atraso</span></div><div><b>${esc(E('Presupuesto total'))}</b><span class="note"> presupuesto total</span></div>
     <div><b>${esc(E('Ingresos perdidos por fallas'))}</b><span class="note"> lo perdido en paros frente al presupuesto del plan</span></div><div><b>${esc(K('Tiempo programado').plan||'–')}</b><span class="note"> del tiempo programado se perdió en paros</span></div></div></section>
   <section class="card s6"><h3>Dónde se pierde el tiempo</h3><p class="cap">Horas de paro por categoría (todos los paros)</p>${tablaBar(P.categorias)}<h3 style="margin-top:16px">Por turno</h3>${tablaBar(P.turnos,'Turno')}</section>
   <section class="card s12"><div class="ih"><h3>Fallas del plan, de mayor a menor impacto</h3>${info('Ordenadas por horas de paro. Toque una falla para ver el diagnóstico, la acción local, la solución definitiva y las decisiones pendientes. «Paro diario» compara las horas de paro por día antes y después del último mantenimiento.')}</div>
    ${P._filtro?`<p class="cap">Solo los paros del periodo elegido. La fase, el atraso y el presupuesto son los del plan a hoy.</p>`:''}<ol class="plist">${P.ranking.map(fila).join('')||'<li class="note" style="padding:12px 0">No hay paros de fallas del plan en este periodo.</li>'}</ol>
    ${P._filtro&&P._sinParos?`<p class="note" style="margin-top:6px">${P._sinParos} ${P._sinParos===1?'falla del plan no tuvo':'fallas del plan no tuvieron'} paros en este periodo.</p>`:''}
    ${P.total?`<p class="note" style="margin-top:10px">Total fallas del plan: <b>${esc(P.total.paros)}</b> paros · <b>${esc(P.total.horas)}</b> · ${esc(P.total.ciclos)} ciclos · ${esc(P.total.ingresos)} en ingresos perdidos.</p>`:''}</section>
   <p class="note s12">Fuente: plan de acciones correctivas (Google Sheets), conectado al registro de paros de esta app. El plan se actualiza en el Sheets; aquí se consulta.</p></div>`;
  $('#plRef').onclick=()=>renderPlan(true);
  const plm=$('#plm');if(plm){plm.onchange=e=>{planF={mes:e.target.value,sem:''};planAbierto=null;renderPlan()};
    m.querySelectorAll('[data-plw]').forEach(b=>b.onclick=()=>{if(b.disabled)return;planF.sem=b.dataset.plw;planAbierto=null;renderPlan()});
    $('#plRst').onclick=()=>{planF={mes:'',sem:''};planAbierto=null;renderPlan();toast('Mostrando el acumulado general.')}}
  m.querySelectorAll('[data-pl]').forEach(b=>b.onclick=()=>{planAbierto=planAbierto===b.dataset.pl?null:b.dataset.pl;const y=scrollY;renderPlan();scrollTo(0,y)});
  m.querySelectorAll('.vt,.info').forEach(x=>{});
}
function renderRank(){const m=$('#main');const ms=monthsAvail();if(!rankMes||!ms.includes(rankMes))rankMes=ms[0];
  const D=rankDatos(rankMes),mesN=MESES[+rankMes.slice(5)-1];
  const hay=D.some(d=>d.n>0);
  const col=(d,pos)=>{const[ic]=nivel(d.idx);return `<div class="pcol p${pos}" style="--tc:var(${TEAMCOL[d.e.id]})">${pos===1&&hay?`<div class="crown">${ICON.corona}</div>`:''}<div class="medal">${pos}</div>
    <div class="who"><b>${esc(d.e.nombre)}</b><span>Líder ${esc(d.e.lider.split(' ')[0])}</span><span>Turno ${d.e.turno}</span></div>
    <div class="pblock"><span class="float"><i>Índice</i><b style="color:var(--${ic})">${pct(d.idx,1)}</b></span><span class="pp num" data-to="${(d.p*100).toFixed(1)}" data-dec="1" data-suf="%">0%</span><span class="pu num">${fmt(d.v)} de ${fmt(metaMes(rankMes)/3)}</span><span class="pos">${pos}</span></div></div>`};
  const lid=D[0];
  const menciones=[];
  if(hay){const conP=D.filter(d=>d.n>0);
    const gana=(arr,f,menor)=>{const vals=arr.map(f).filter(v=>v!=null);if(!vals.length)return null;const b=menor?Math.min(...vals):Math.max(...vals);return arr.filter(d=>f(d)===b)};
    const w1=gana(conP,d=>d.pa,true);menciones.push([ICON.reloj,'Menos tiempo de paro',w1,w1[0].pa?`${(w1[0].pa/60).toFixed(1)} h de paro en el mes (sin contar limpieza presupuestada)`:'Sin paros registrados en el mes']);
    const w2=gana(conP,d=>d.pdes,true);if(w2)menciones.push([ICON.hoja,'Menor desecho',w2,w2[0].des?`${pct(w2[0].pdes,2)} · ${fmt(w2[0].des)} u de desecho`:'Sin desecho reportado por calidad']);
    const w3=gana(conP,d=>eqv(d.best));const bt=w3[0].best;menciones.push([ICON.rayo,'Mejor turno del mes',w3,`${fmt(eqv(bt))} u el ${dmy(bt.fecha)} (Turno ${bt.turno})`]);
    const w4=gana(conP,d=>Math.round(d.idx*1000));menciones.push([ICON.diana,'Mejor índice de productividad',w4,`${pct(w4[0].idx,1)} en ${w4[0].n} turnos`]);
    const w5=gana(conP,d=>d.enMeta);if(w5[0].enMeta)menciones.push([ICON.trofeo,'Más turnos en meta',w5,`${w5[0].enMeta} ${w5[0].enMeta===1?'turno alcanzó':'turnos alcanzaron'} su meta del turno`])}
  m.innerHTML=`<div class="rank"><div class="dnav"><h2 style="font-size:20px;margin-right:auto">Ranking de grupos</h2><select id="rkm" aria-label="Mes">${ms.map(x=>`<option value="${x}" ${x===rankMes?'selected':''}>${MESES[+x.slice(5)-1]} ${x.slice(0,4)}</option>`).join('')}</select></div>
   <section class="card" style="padding-top:44px"><p class="cap" style="text-align:center;margin-top:-26px">Avance de ${mesN.toLowerCase()} contra la meta de cada grupo (${fmt(metaMes(rankMes)/3)} unidades eq. Bloque 6")</p>
    ${hay?`<div class="podium">${col(D[1],2)}${col(D[0],1)}${col(D[2],3)}</div>
    <div class="gap">${D.slice(1).map((d,i)=>`<div><span>${i+2}.º ${esc(d.e.nombre)}</span><b class="num">a ${fmt(lid.v-d.v)} u del primer lugar</b></div>`).join('')}</div>`:'<p class="note" style="text-align:center">Todavía no hay reportes de producción en este mes.</p>'}</section>
   ${menciones.length?`<h3 style="font-size:14px;margin:22px 0 10px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em">Menciones del mes</h3><div class="ment">${menciones.map(([ic,t,ws,txt])=>`<section class="card"><div class="mh">${ic}${t}</div>${ws.map(d=>`<div class="tm"><i style="background:var(${TEAMCOL[d.e.id]})"></i>${esc(d.e.nombre)}</div>`).join('')}${ws.length>1?'<span class="pill blue" style="align-self:flex-start">Empate</span>':''}<span class="note">${txt}</span></section>`).join('')}</div>`:''}
   <p class="note" style="margin-top:14px">Se actualiza con cada reporte de cierre de turno. Desecho según lo que reporta Control de Calidad.</p></div>`;
  $('#rkm').onchange=e=>{rankMes=e.target.value;renderRank()};
  m.querySelectorAll('[data-to]').forEach(contar)}

/* ===================== Bases de datos ===================== */
let bdTab='produccion';
const BDDEF={
 produccion:{n:'Producción',date:'fecha',cols:[['Folio','id'],['Registro','registro'],['Fecha prod.',r=>dmy(r.fecha)],['Turno','turno'],['Grupo',r=>EQ[r.equipo].nombre],['Usuario','usuario'],['Producto',r=>PR[r.producto].nombre],['Ciclos','ciclos',1],['Unidades','unidades',1],['Eq. B6"',r=>eqv(r),1],['Índice',r=>pct(r.ciclos/1260,1)],['Verificación foto','verif'],['Foto','foto']]},
 cortes:{n:'Cortes',date:'fecha',cols:[['Folio','id'],['Registro','registro'],['Fecha prod.',r=>dmy(r.fecha)],['Turno','turno'],['Grupo',r=>EQ[r.equipo].nombre],['Hora','hora'],['Horas ef.',r=>horasEfC(r),1],['Ciclos teóricos',r=>Math.round(180*horasEfC(r)),1],['Ciclos producidos','ciclos',1],['Unidades','unidades',1],['Índice',r=>{const t=Math.round(180*horasEfC(r));return pct(t?r.ciclos/t:0,1)}],['Verificación foto','verif'],['Foto','foto']]},
 noconf:{n:'No conformes',date:'fechaProd',cols:[['Folio','id'],['Registro','registro'],['Fecha prod.',r=>dmy(r.fechaProd)],['Grupo de origen',r=>EQ[r.equipo]?.nombre||'No identificado'],['Usuario','usuario'],['Producto',r=>PR[r.producto].nombre],['Cantidad','cantidad',1],['Clasificación','clase'],['Observación','obs'],['Foto','foto']]},
 consumos:{n:'Consumos',date:'fecha',fit:[6.5,9,7.5,4.5,6.5,6.5,8,6.6,6.6,6.6,6.6,5.8,6.4,4.4,6.4],cols:[['Folio','id'],['Registro','registro'],['Fecha prod.',r=>dmy(r.fecha)],['Turno','turno'],['Grupo',r=>EQ[r.equipo]?.nombre||''],['Usuario','usuario'],['Producto',r=>PR[r.producto]?.nombre||''],...MATS.map(([id,l,u])=>[`${l} (${u})`,id,1]),['Verificación foto','verif'],['Foto','foto']]},
 consap:{n:'Consumo diario (SAP)',date:'fecha',cols:[['Fecha',r=>dmy(r.fecha)],['Producto',r=>PR[r.producto]?.nombre||'(sin producto)'],['Cantidad de producción','unidades',1],['Cemento (kg)','cemento',1],['Arena Santa Elena (m³)','arenaSE',1],['Arena San Jorge (m³)','arenaSJ',1],['Grava 3/8" (m³)','grava',1],['Aditivo (gal)','aditivo',1],['Revisión','revision']]},
 entradasmp:{n:'Ingresos de materia prima',date:'fecha',cols:[['Folio','id'],['Registro','registro'],['Fecha ingreso',r=>dmy(r.fecha)],['Hora','hora'],['Material','material'],['Cantidad','cantidad',1],['Unidad','unidad'],['En unidad base',r=>fmtQ(r.base)+' '+r.ubase,1],['Guía de remisión','guia'],['Proveedor u origen','origen'],['Usuario','usuario'],['Nota','nota']]},
 paros:{n:'Paros',date:'fecha',fit:[6.5,9,8.6,5,6.4,5,4.8,6.2,10.8,32.7,5],cols:[['Folio','id'],['Registro','registro'],['Fecha prod.',r=>dmy(r.fecha)],['Turno','turno'],['Grupo',r=>EQ[r.equipo].nombre],['Inicio','inicio'],['Fin','fin'],['Minutos','minutos',1],['Categoría reportada',r=>CA[r.causa].nombre],['Comentario','comentario'],['Cierre mantenimiento','cierre']]}
};
const fmtQ=v=>(+v||0).toLocaleString('es-HN',{maximumFractionDigits:2});
function vIcon(t){t=String(t||'');if(!t||/^Sin foto/.test(t))return `<span class="vt na" title="${esc(t||'Sin verificación')}">–</span>`;
  const warn=/Por revisar|digitado|no legible|no coincide/i.test(t);return `<button type="button" class="vt ${warn?'warn':'ok'}" aria-label="${esc(t)}">${warn?'!':'✓'}<span class="tip">${esc(t)}</span></button>`}
/* El globo del ícono se ubica fijo en pantalla para que la tabla (con scroll) no lo recorte */
function ubicarTip(b){const t=b&&b.querySelector('.tip');if(!t)return;const ct=b.querySelector('.cmt');if(ct){b.classList.toggle('corto',ct.scrollWidth<=ct.clientWidth+1);if(b.classList.contains('corto'))return}const r=b.getBoundingClientRect();t.style.position='fixed';t.style.right='auto';t.style.bottom='auto';t.style.visibility='hidden';t.style.display='block';
  const w=t.offsetWidth,h=t.offsetHeight;let x=Math.min(innerWidth-w-8,Math.max(8,r.right+6-w));let y=r.top-h-10;const abajo=y<70;if(abajo)y=r.bottom+10;t.style.left=x+'px';t.style.top=y+'px';t.classList.toggle('abajo',abajo);t.style.setProperty('--ax',(r.left+r.width/2-x-6)+'px');t.style.display='';t.style.visibility=''}
document.addEventListener('mouseover',e=>{const b=e.target.closest&&e.target.closest('.vt');if(b)ubicarTip(b)});
addEventListener('scroll',()=>document.querySelectorAll('.vt.open').forEach(x=>x.classList.remove('open')),{passive:true,capture:true});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.vt');if(b)ubicarTip(b);document.querySelectorAll('.vt.open').forEach(x=>{if(x!==b)x.classList.remove('open')});if(b)b.classList.toggle('open')});
const cell=(r,c)=>typeof c[1]==='function'?c[1](r):r[c[1]];
const inBD=(k,r)=>k==='consap'?r.fecha>=F.desde&&r.fecha<=F.hasta:inF(r,BDDEF[k].date)&&(k!=='paros'||inCat(r));
function bdPermit(){return can('bd')?Object.keys(BDDEF):['produccion','consumos','consap'].filter(k=>can(k==='consap'?'consumos':k)).concat(can('mpin')?['entradasmp']:[])}

/* Reporte de consumo diario para SAP: totales del día por producto (sin grupos ni turnos). Arenas y grava en m³ con el factor vigente; aditivo en galones. */
function armarConsap(){const fac0={arenaSJ:1675.3,arenaSE:1607.6,grava:1537.5,aditivo:3.785};const F_=d=>(SEED&&SEED.mp&&vig(SEED.mp.factores||[],d))||fac0;
  const M={},key=(f,p)=>f+'|'+p,get=(f,p)=>M[key(f,p)]||(M[key(f,p)]={fecha:f,producto:p,unidades:0,cemento:0,arenaSE:0,arenaSJ:0,grava:0,aditivoL:0,tP:new Set(),tC:new Set(),med:0,cie:0});
  (DB.produccion||[]).forEach(r=>{const o=get(r.fecha,r.producto);o.unidades+=r.unidades||0;o.tP.add(r.turno)});
  (DB.consumos||[]).forEach(r=>{const o=get(r.fecha,r.producto);['cemento','arenaSE','arenaSJ','grava'].forEach(k=>o[k]+=r[k]||0);o.aditivoL+=r.aditivo||0;o.tC.add(r.turno);if(r.turno==='C'&&/medianoche/i.test(r.parte||''))o.med++;if(r.turno==='C'&&/^Cierre/i.test(r.parte||''))o.cie++});
  return Object.values(M).map(o=>{const f=F_(o.fecha),r2=v=>Math.round(v*100)/100;const x={fecha:o.fecha,producto:o.producto,registro:o.fecha+' '+(PR[o.producto]?.nombre||''),unidades:o.unidades,cemento:Math.round(o.cemento),
    arenaSE:r2(o.arenaSE/(f.arenaSE||fac0.arenaSE)),arenaSJ:r2(o.arenaSJ/(f.arenaSJ||fac0.arenaSJ)),grava:r2(o.grava/(f.grava||fac0.grava)),aditivo:r2(o.aditivoL/(f.aditivo||fac0.aditivo))};x.revision=revisarConsap(x,o);return x}).sort((a,b)=>a.registro.localeCompare(b.registro))}
/* Advertencias del reporte para SAP: turnos sin consumo, Turno C sin la foto de cierre, o consumo muy desviado de la ficha (más de 20 %). */
const DESV_SAP=0.20;
function revisarConsap(x,o){const w=[];const TN={A:'A',B:'B',C:'C'};
  if(!o.unidades&&o.tC.size)w.push('Hay consumo pero no hay producción reportada');
  const falta=[...o.tP].filter(t=>!o.tC.has(t)).sort();if(o.unidades&&!o.tC.size)w.push('Sin consumo reportado');else if(falta.length)w.push('Falta el consumo del Turno '+falta.join(' y '));
  if(o.med&&!o.cie)w.push('Turno C: falta la foto de cierre (solo hay corte de medianoche)');
  if(o.cie&&!o.med)w.push('Turno C: falta el consumo de antes de medianoche (solo hay la foto de cierre)');
  const fi=SEED&&SEED.mp&&vig(SEED.mp.ficha||[],x.fecha,r=>r.producto===x.producto);
  if(fi&&x.unidades&&o.tC.size&&!falta.length){const d=(real,teo)=>teo>0?(real-teo)/teo:null,fm=v=>(v>0?'+':'')+Math.round(v*100)+' %';
    [['Cemento',x.cemento,x.unidades*(fi.cemento||0)],['Arenas',x.arenaSE+x.arenaSJ,x.unidades*((fi.arenaSE||0)+(fi.arenaSJ||0))],['Aditivo',x.aditivo,x.unidades*(fi.aditivo||0)]].forEach(([n,re,te])=>{const v=d(re,te);if(v!=null&&Math.abs(v)>DESV_SAP)w.push(n+' '+fm(v)+' vs ficha')})}
  return w.join(' · ')}
async function exportConsap(){if(!window.XLSX){toast('No se pudo cargar el generador de Excel.');return}const d=BDDEF.consap,rows=DB.consap.filter(r=>inBD('consap',r)).sort((a,b)=>a.registro.localeCompare(b.registro));
  const aoa=[['DURACRETO · Consumo diario de materia prima por producto (para SAP)'],['Periodo',dmy(F.desde)+' a '+dmy(F.hasta)],[],d.cols.map(c=>c[0]),...rows.map(r=>d.cols.map(c=>cell(r,c)))];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),'Consumo para SAP');const buf=XLSX.write(wb,{bookType:'xlsx',type:'array'}),name=`Consumo_SAP_Bloques_${F.desde}_a_${F.hasta}.xlsx`;
  let dl=null;try{dl=window.claude?.use?await window.claude.use('downloads'):null}catch(e){}
  if(dl){try{await dl.save({filename:name,data:new Blob([buf])});toast('Excel descargado.')}catch(e){if(e?.code!=='declined')toast('No se pudo descargar el archivo en esta vista.')}}
  else{try{XLSX.writeFile(wb,name)}catch(e){toast('La descarga no está disponible en esta vista.')}}}
/* ===================== Validación No conformes vs salidas en SAP (16-dic-2026) =====================
   Lo que Calidad clasifica como desecho o daño debe tener su salida en SAP (Jordi la registra en Despachos con su documento SAP).
   Se compara por producto en el periodo filtrado: Calidad por fecha de producción del lote; salidas por su fecha. */
function validaNCsap(){if(!DB.salidas)return '';
  const din=f=>f>=F.desde&&f<=F.hasta;const N=DB.noconf.filter(r=>inBD('noconf',r)),S=(DB.salidas||[]).filter(r=>din(r.fecha));
  const T=[['Desecho','ripio','Ripio / desecho'],[DANO,'dano','Dañados']],g={};
  T.forEach(([cn,cs,lbl])=>{N.filter(r=>r.clase===cn).forEach(r=>{const k=r.producto+'|'+cs,o=g[k]=g[k]||{p:r.producto,lbl,c:0,s:0,docs:new Set()};o.c+=r.cantidad});
    S.filter(r=>r.clase===cs).forEach(r=>{const k=r.producto+'|'+cs,o=g[k]=g[k]||{p:r.producto,lbl,c:0,s:0,docs:new Set()};o.s+=r.cantidad;if(r.doc)o.docs.add(r.doc)})});
  const L=Object.values(g).sort((a,b)=>a.lbl.localeCompare(b.lbl)||(PR[a.p]?.nombre||'').localeCompare(PR[b.p]?.nombre||''));
  const est=o=>{const d=o.c-o.s,tol=Math.max(5,Math.round(Math.max(o.c,o.s)*.02));return Math.abs(d)<=tol?['ok','Coincide']:d>0?['bad','Falta dar salida en SAP']:['warn','SAP tiene más que Calidad']};
  const tc=L.reduce((s,o)=>s+o.c,0),ts=L.reduce((s,o)=>s+o.s,0),malos=L.filter(o=>est(o)[0]!=='ok').length;
  return `<section class="card" style="margin-bottom:16px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h3 style="margin:0">Validación contra SAP</h3>${L.length?`<span class="pill ${malos?'bad':'ok'}">${malos?malos+(malos===1?' diferencia':' diferencias'):'Todo coincide'}</span>`:''}</div>
   <p class="cap">Desecho y daños registrados por Control de calidad contra las salidas registradas en SAP (Despachos, con su documento) en el mismo periodo. Deben coincidir; la segunda no se compara porque en SAP es un traslado, no una salida.</p>
   ${L.length?`<div class="tbl"><table><thead><tr><th>Tipo</th><th>Producto</th><th class="r">Calidad (u)</th><th class="r">Salida en SAP (u)</th><th class="r">Diferencia</th><th>Estado</th><th>Documentos SAP</th></tr></thead><tbody>
   ${L.map(o=>{const [c,t]=est(o),d=o.c-o.s;return `<tr><td>${esc(o.lbl)}</td><td><b>${esc(PR[o.p]?.nombre||'Producto sin identificar')}</b></td><td class="r num">${fmt(o.c)}</td><td class="r num">${fmt(o.s)}</td><td class="r num">${d>0?'+':''}${fmt(d)}</td><td><span class="pill ${c}">${t}</span></td><td class="note" style="white-space:normal">${[...o.docs].map(esc).join(', ')||'–'}</td></tr>`}).join('')}
   <tr class="tot"><td colspan="2"><b>Total</b></td><td class="r num"><b>${fmt(tc)}</b></td><td class="r num"><b>${fmt(ts)}</b></td><td class="r num"><b>${tc-ts>0?'+':''}${fmt(tc-ts)}</b></td><td colspan="2"></td></tr></tbody></table></div>`
   :'<p class="note">Sin desecho ni daños en el periodo, ni en Calidad ni en SAP.</p>'}</section>`}
function renderBD(){initF();const BP=bdPermit(),soloCons=!can('bd');if(!BP.includes(bdTab))bdTab=BP[0];const m=$('#main'),d=BDDEF[bdTab];const rows=DB[bdTab].filter(r=>inBD(bdTab,r)).sort((a,b)=>b.registro.localeCompare(a.registro));
  m.innerHTML=filtersHTML('',bdTab==='paros'?catHTML():'')+`<div class="subtabs">${Object.entries(BDDEF).filter(([k])=>BP.includes(k)).map(([k,v])=>`<button data-bt="${k}" aria-pressed="${k===bdTab}">${v.n} (${DB[k].filter(r=>inBD(k,r)).length})</button>`).join('')}</div>
  <section class="card"><div class="tbl"><table class="${d.fit?'fit':''}">${d.fit?`<colgroup>${d.fit.map(w=>`<col style="width:${w}%">`).join('')}</colgroup>`:''}<thead><tr>${d.cols.map(c=>`<th class="${c[2]?'r':''}">${c[1]==='verif'?'<span title="Verificación de la foto">Verif.</span>':c[1]==='cierre'?'<span title="Cierre de mantenimiento">Cierre</span>':d.fit?esc(c[0]).replace(/ \((kg|L)\)$/,'<small>($1)</small>'):c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${d.cols.map(c=>{if(c[1]==='verif')return `<td>${vIcon(r.verif)}</td>`;if(c[1]==='cierre')return `<td style="text-align:center">${cIcon(r)}</td>`;if(c[1]==='comentario'&&bdTab==='paros'){const t=String(r.comentario||'');return `<td>${t?`<span class="vt cm" role="button" tabindex="0" aria-label="${esc(t)}"><span class="cmt">${esc(t)}</span><span class="tip">${esc(t)}</span></span>`:''}</td>`}if(c[1]==='foto')return `<td>${r.fotoData?`<img class="thumb" src="${r.fotoData}" alt="Foto ${r.id}" data-ph="${r.id}">`:/^https?:/.test(r.foto||'')?`<a href="${esc(r.foto)}" target="_blank" rel="noopener">Ver foto</a>`:`<span class="note">${esc(r.foto)}</span>`}</td>`;const v=cell(r,c);return `<td class="${c[2]?'r num':''}">${esc(c[2]&&typeof v==='number'?(Number.isInteger(v)?fmt(v):fmtQ(v)):v)}</td>`}).join('')}</tr>`).join('')||`<tr><td colspan="${d.cols.length}" class="note">Sin registros en el periodo.</td></tr>`}</tbody></table></div>
  ${bdTab==='paros'&&can('usr')?'<p class="note" style="margin-top:10px">La reclasificación de causas se hará en la hoja de Google (columnas «Categoría revisada» y «Subcategoría»).</p>':''}</section>`;
  bindFilters(renderBD);document.querySelectorAll('[data-bt]').forEach(b=>b.onclick=()=>{bdTab=b.dataset.bt;renderBD()});
  if(bdTab==='noconf'){const sc=document.querySelector('#main section.card');if(sc)sc.insertAdjacentHTML('beforebegin',validaNCsap())}
  if(bdTab==='consap'){const sc=document.querySelector('#main section.card');if(sc){sc.insertAdjacentHTML('afterbegin',`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px"><p class="cap" style="margin:0">Totales del día por producto, sin grupos ni turnos. Arenas y grava convertidas a m³ con el factor vigente de cada día; aditivo en galones. <b style="color:var(--bad)">En rojo:</b> días incompletos o con consumo desviado más de 20 % de la ficha; revíselos antes de subirlos a SAP.</p><button class="btn small primary" id="xsap" style="width:auto;flex:none">Descargar reporte para SAP</button></div>`);$('#xsap').onclick=exportConsap;sc.querySelectorAll('tbody tr').forEach(tr=>{const td=tr.lastElementChild;if(td&&td.textContent.trim()&&tr.children.length>1){tr.style.background='color-mix(in srgb,var(--bad) 12%,transparent)';td.style.color='var(--bad)';td.style.fontWeight='600';td.style.whiteSpace='normal';td.style.minWidth='240px';td.textContent='⚠ '+td.textContent}})}}
  document.querySelectorAll('[data-ph]').forEach(i=>i.onclick=()=>{const md=$('#modal');md.innerHTML=`<img src="${i.src}" alt="Foto del tablero">`;md.hidden=false;md.onclick=()=>md.hidden=true});
}
function renderUsers(){const m=$('#main');
  m.innerHTML=`<div class="grid"><section class="card s12"><h3>Usuarios</h3><p class="cap">Cada líder entra una sola vez; la sesión queda guardada en su teléfono hasta que toque «Cerrar sesión».</p><div class="tbl"><table><thead><tr><th>Usuario</th><th>Nombre</th><th>Cargo</th><th>Correo</th><th>Rol en Bloques</th><th>Otros negocios</th><th>Puede usar en Bloques</th></tr></thead><tbody>${SEED.usuarios.map(u=>`<tr><td><b>${u.u}</b></td><td>${esc(u.nombre)}</td><td>${esc(u.cargo||'')}</td><td>${esc(u.email||'–')}</td><td>${ROLES[u.rol]?ROLES[u.rol].nom:'—'}</td><td>${Object.entries(u.negocios||{}).filter(([k,v])=>k!=='bloques'&&v).map(([k,v])=>`${esc((typeof MODX!=='undefined'&&MODX[k])?MODX[k].nom:k)}: ${esc((ROLES[v]||{}).nom||v)}`).join(' · ')||'—'}</td><td>${[...new Set([...(ROLES[u.rol]?ROLES[u.rol].perm:[]),...(ROLES[u.rol]?(u.extra||[]):[])])].map(p=>({prod:'Producción',corte:'Corte',paro:'Paros',nc:'No conformes',rep:'Reporte del día',dash:'Dashboard',bd:'Bases y Excel',usr:'Usuarios',alerta:'Avisar paro',aviso:'Recibe avisos de paro',cons:'Consumos',costos:'Consumo vs ficha',param:'Ficha y factores',cierre:'Cierre de paros'}[p]||p)).join(' · ')||'—'}</td></tr>`).join('')}</tbody></table></div></section>
  ${SEED.equipos.map(e=>`<section class="card s4 team"><div class="hd"><span class="sw" style="background:var(${TEAMCOL[e.id]})"></span><div><b>${e.nombre}</b><div class="note">${e.grupo} · Turno asignado ${TURNOS[e.turno].lbl}</div></div></div><ol style="margin:0;padding-left:20px;font-size:14px">${e.integrantes.map((n,i)=>`<li>${esc(n)}${i===0?' <span class="chip">Líder</span>':''}</li>`).join('')}</ol></section>`).join('')}
  <section class="card s12"><h3>Registros de este navegador</h3><p class="cap">Borra lo cargado desde este navegador y deja solo el histórico.</p><button class="btn small ghost" id="reset">Borrar registros de este navegador</button></section></div>`;
  if(ONLINE){const rs=$('#reset');rs.closest('section').remove()}else $('#reset').onclick=()=>{LOCAL={produccion:[],cortes:[],noconf:[],paros:[],alertas:[],consumos:[]};store.set(LS,LOCAL);loadDB();toast('Registros borrados.')};
}

/* ===================== Sugerencia de causa del paro (según el comentario) ===================== */
const normTxt=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const SUG_FALLA=/problema|danad|dano|falla|quebr|revent|roto|rompi|cambi(o|ar|ando) de (sensor|banda|balinera|cadena|pieza)|sold|repar|trab|fuga|desajust|no funciona|sin funcionar/;
const SUG_REGLAS=[
 ['ELE',/\b(luz|enee|generador|apagon|energia|electricidad|voltaje|planta electrica)\b/],
 ['MOL',/cambio de (molde|producto)|calibra|ajuste (de|del) molde|montaje de molde|cambiando molde/],
 ['TRA',/cargadora|multiforca|m[ao]nta ?carga|llanta|ponchad|bandejas? caidas? en (el )?tunel|tunel \d/],
 ['MAT',/\b(cemento|arena|grava|aditivo|adiblock)\b|agregado contaminado|piedra|tolvas? vacias?|falta de (material|materia|rampla|rampa|tarima|bandeja|agregado)|cisterna|sin material/],
 ['PER',/reunion|capacitacion|ausencia|falta de personal|accidente|personal/],
 ['LIM',/limpi|aseo|engras|lubric/],
 ['MEC',/molde|pin\b|pines|piston|volteador|voltiador|sprocket|banda|freno|skip|sky|cono|sensor|sonda|motor|balinera|cadena|cajon|mesa|fuga|sold|rodo|rodillo|ascensor|descensor|desensor|inyector|contactor|paletizador|mezcladora|prensa|vibra|reductor|tornillo|una\b|unas\b|pata|contramolde|contra molde|guia|cable|rampa|brazo|eje\b|agitador|tope|cilindro|hidraul|compresor|valvula|manguera|bomba|faja|polea|rueda|parrilla|tolva|danad|quebr|revent|falla|averia|corto ?circuito/]
];
function sugerirCausa(txt){const t=normTxt(txt);if(t.replace(/\W/g,'').length<4)return '';
  for(const [id,re] of SUG_REGLAS){if(!re.test(t))continue;
    if(id==='LIM')return SUG_FALLA.test(t)?'MEC':'MAN';
    if(id==='PER'&&/personal de vacaciones/.test(t))continue;
    return id}
  return ''}
function pintarSugerencia(){const g=$('#causa');if(!g)return;const s=form.sug||'';
  g.querySelectorAll('.choice').forEach(b=>{const on=b.dataset.v===s;b.classList.toggle('sugerida',on);let e=b.querySelector('.sugtag');if(on&&!e)b.insertAdjacentHTML('afterbegin','<span class="sugtag">Sugerida</span>');if(!on&&e)e.remove()});
  if(s&&!form.causaManual){form.v.causa=s;g.querySelectorAll('.choice').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===s))}
  const h=$('#sughint');if(h)h.textContent=s?(form.causaManual&&form.v.causa!==s?`La app sugiere «${CA[s]?.nombre}». Usted eligió otra causa.`:`La app sugiere «${CA[s]?.nombre}» según su comentario. Puede cambiarla si no corresponde.`):'Escriba primero qué pasó: la app le sugerirá la causa.'}
/* Horas del paro incoherentes con el turno (p. ej. 10:00 en vez de 22:00 en el Turno C): pide confirmar o corregir */
function problemasHoras(turno,ini,fin){const ri=relT(turno,ini),dur=minutos(ini,fin),p=[];
  if(ri>480&&ri<1410)p.push(`la hora de inicio (${ini}) está fuera del ${TURNOS[turno].lbl.replace(' · ',', de ')}`);
  if(dur>480)p.push(`el paro duraría ${dur} min (${(dur/60).toFixed(1)} h), más que un turno completo`);
  else if(ri<=480&&ri+dur>510)p.push(`la hora en que arrancó (${fin}) queda después del fin del turno`);
  return p}
const mas12=h=>{const [a,b]=h.split(':');return ('0'+((+a+12)%24)).slice(-2)+':'+b};
function revisarHorasParo(turno,ini,fin){const p=problemasHoras(turno,ini,fin);if(!p.length)return Promise.resolve({});
  const cands=[[mas12(ini),fin],[ini,mas12(fin)],[mas12(ini),mas12(fin)]].filter(([a,b])=>!problemasHoras(turno,a,b).length&&minutos(a,b)>0);const sug=cands[0];
  return new Promise(ok=>{const md=$('#modal');
    md.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="hrT"><div class="ic">${ICON.reloj}</div><h2 id="hrT">Revise las horas del paro</h2>
     <p>Parece que hay un error: ${p.join(' y ')}.</p>${sug?`<p>¿Quiso decir de <b>${sug[0]}</b> a <b>${sug[1]}</b> (${minutos(sug[0],sug[1])} min)? Recuerde: después del mediodía las horas van de 12:00 a 23:59.</p>`:''}
     ${sug?`<button class="btn primary" id="hrFix">Sí, corregir a ${sug[0]} – ${sug[1]}</button>`:''}<button class="btn ghost" id="hrRev">Revisar las horas</button><button class="btn ghost" id="hrOk" style="margin-top:8px">Las horas están bien, cargar así</button></div>`;
    md.hidden=false;md.onclick=e=>{if(e.target===md){md.hidden=true;ok(null)}};
    if($('#hrFix'))$('#hrFix').onclick=()=>{md.hidden=true;ok({ini:sug[0],fin:sug[1]})};
    $('#hrRev').onclick=()=>{md.hidden=true;$('#inicio').focus();ok(null)};
    $('#hrOk').onclick=()=>{md.hidden=true;form.horaOk=ini+'|'+fin;ok({})}})}
function confirmarOtra(){return new Promise(ok=>{const md=$('#modal'),s=form.sug;
  md.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="otT"><div class="ic">${ICON.paro}</div><h2 id="otT">¿Seguro que es «Otra causa»?</h2>
   <p>Por lo que escribió, parece <b>${esc(CA[s]?.nombre||'')}</b>. Elegir la causa correcta ayuda a saber dónde se pierde más tiempo. Si deja «Otra causa», la jefa de planta tendrá que clasificarla.</p>
   <button class="btn primary" id="otUsar">Usar «${esc(CA[s]?.nombre||'')}»</button><button class="btn ghost" id="otSi">Sí, es otra causa</button></div>`;
  md.hidden=false;md.onclick=e=>{if(e.target===md){md.hidden=true;ok(null)}};
  $('#otUsar').onclick=()=>{md.hidden=true;ok(s)};$('#otSi').onclick=()=>{md.hidden=true;ok('OTR')}})}

/* ===================== Cierre de paros (mantenimiento) ===================== */
const CIERRE_OK='Cerrado – solucionado';
const CIERRE_EST=[[CIERRE_OK,'ok','La falla quedó resuelta de forma definitiva. El paro sale de la lista de pendientes.'],['Solución provisional','warn','La máquina opera, pero falta la reparación definitiva. Sigue en pendientes.'],['Pendiente – repuesto o proveedor externo','bad','Se espera un repuesto, una compra o un técnico/taller externo. Sigue en pendientes.']];
const marcaRx=/\s*\[paro prolongado [^\]]+\]\s*(\(hasta el arranque\))?/g;
function requiereCierre(p){if((p.causaRev||p.causa)==='MAN')return false;return !!p.evento||(!!SEED.cierreDesde&&p.registro>=SEED.cierreDesde)}
function itemsCierre(){const g={};DB.paros.filter(requiereCierre).forEach(p=>{const k=p.evento||p.id;(g[k]=g[k]||[]).push(p)});
  return Object.entries(g).map(([k,rows])=>{const ok=r=>r.fecha+'ABC'.indexOf(r.turno)+String(relT(r.turno,r.inicio)).padStart(4,'0');rows.sort((a,b)=>ok(a).localeCompare(ok(b)));
    const c=rows.map(r=>r.cierre).filter(Boolean).sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||''))[0]||null;const pa=prolActivo();
    return {k,evento:rows[0].evento,rows,cierre:c,min:rows.reduce((s,r)=>s+(+r.minutos||0),0),enCurso:!!(rows[0].evento&&pa&&pa.id===rows[0].evento),ult:rows[rows.length-1].registro}}).sort((a,b)=>b.ult.localeCompare(a.ult))}
const pendCierre=()=>itemsCierre().filter(i=>!i.cierre||i.cierre.estado!==CIERRE_OK);
const estCls=e=>(CIERRE_EST.find(x=>x[0]===e)||[])[1]||'na';
function itemTitulo(i){const r=i.rows[0];return i.evento?`Paro prolongado · ${i.evento}`:`${r.id} · ${CA[r.causaRev||r.causa]?.nombre||''}`}
function itemSub(i){const a=i.rows[0],b=i.rows[i.rows.length-1];const h=m=>m>=60?`${Math.floor(m/60)} h ${m%60?m%60+' min':''}`.trim():m+' min';
  return i.evento?`Desde ${dmy(a.fecha)} (Turno ${a.turno}, ${a.inicio}) ${i.enCurso?'· <b>en curso</b>':'hasta '+dmy(b.fecha)+' '+b.fin} · ${h(i.min)} en ${i.rows.length} tramos`
   :`${dmy(a.fecha)} · Turno ${a.turno} · ${EQ[a.equipo]?.nombre||''} · ${a.inicio} a ${a.fin} · ${h(i.min)}`}
let cierreTab='pend',cierreSel=null;
function renderCierre(desdeTab){const m=$('#main');if(cierreSel)return renderCierreForm(desdeTab);
  const all=itemsCierre(),pend=all.filter(i=>!i.cierre||i.cierre.estado!==CIERRE_OK),hist=all.filter(i=>i.cierre&&i.cierre.estado===CIERRE_OK);
  const L=cierreTab==='pend'?pend:hist;
  const card=i=>{const r=i.rows[0];const com=(r.comentario||'').replace(marcaRx,'').trim();return `<button class="cpitem" data-ci="${esc(i.k)}"><div class="cph"><b>${esc(itemTitulo(i))}</b><span class="cst ${i.cierre?estCls(i.cierre.estado):'nuevo'}">${i.cierre?esc(i.cierre.estado):'Sin revisar'}</span></div>
    <span class="cps">${itemSub(i)}</span>${com?`<span class="cpc">${esc(com)}</span>`:''}${i.cierre?`<span class="cpu">Última actualización: ${esc(i.cierre.por)} · ${esc(dmy(i.cierre.fecha)+' '+(i.cierre.fecha||'').slice(11))}</span>`:''}</button>`};
  m.innerHTML=`<div class="col">${desdeTab?'':`<div class="formhead"><button id="back" aria-label="Volver">←</button><div><h2>Cierre de paros</h2><p>Contexto y solución de cada paro</p></div></div>`}
   ${desdeTab?'<h2 style="font-size:20px;margin-bottom:4px">Cierre de paros</h2><p class="note" style="margin:0 0 14px">Contexto y solución de cada paro terminado. Limpieza y mantenimiento programado no requieren cierre.</p>':''}
   <div class="subtabs"><button data-ct="pend" aria-pressed="${cierreTab==='pend'}">Pendientes (${pend.length})</button><button data-ct="hist" aria-pressed="${cierreTab==='hist'}">Histórico (${hist.length})</button></div>
   ${L.length?`<div class="cplist">${L.map(card).join('')}</div>`:`<p class="note" style="padding:18px 0;text-align:center">${cierreTab==='pend'?'No hay paros pendientes de cierre.':'Todavía no hay paros cerrados.'}</p>`}</div>`;
  if($('#back'))$('#back').onclick=()=>{view='home';render()};
  document.querySelectorAll('[data-ct]').forEach(b=>b.onclick=()=>{cierreTab=b.dataset.ct;renderCierre(desdeTab)});
  document.querySelectorAll('[data-ci]').forEach(b=>b.onclick=()=>{cierreSel=b.dataset.ci;form={tipo:'cierre',v:{}};renderCierre(desdeTab);window.scrollTo(0,0)});
}
function renderCierreForm(desdeTab){const m=$('#main');const i=itemsCierre().find(x=>x.k===cierreSel);if(!i){cierreSel=null;return renderCierre(desdeTab)}
  const c=i.cierre;const det=i.rows.map(r=>`<li><b>${esc(r.id)}</b> · ${dmy(r.fecha)} · Turno ${r.turno} · ${esc(EQ[r.equipo]?.nombre||'')} · ${r.inicio}–${r.fin} (${r.minutos} min) · ${esc(CA[r.causaRev||r.causa]?.nombre||'')}${r.comentario?`<br><span class="note">${esc(r.comentario.replace(marcaRx,'').trim())}</span>`:''}</li>`).join('');
  if(!form||form.tipo!=='cierre')form={tipo:'cierre',v:{}};
  m.innerHTML=`<div class="col"><div class="formhead"><button id="back" aria-label="Volver">←</button><div><h2>${esc(itemTitulo(i))}</h2><p>${itemSub(i)}</p></div></div>
   <section class="cpdet"><span class="lbl">Lo que reportó el líder</span><ul>${det}</ul>${i.rows[0].subcausa?`<span class="note">Componente: ${esc(i.rows[0].subcausa)}</span>`:''}</section>
   ${c?`<section class="cpdet prev"><span class="lbl">Último cierre registrado (${c.n||1} ${c.n>1?'actualizaciones':'actualización'})</span><p><span class="cst ${estCls(c.estado)}">${esc(c.estado)}</span> · ${esc(c.por)} · ${esc(dmy(c.fecha)+' '+(c.fecha||'').slice(11))}</p>${/^https?:/.test(c.foto||'')?`<a href="${esc(c.foto)}" target="_blank" rel="noopener">Ver foto</a>`:''}</section>`:''}
   <form id="cf" novalidate>
    <div class="field" data-k="contexto"><label for="contexto">Contexto del paro</label><textarea class="in-ctl" id="contexto" placeholder="¿Qué se encontró? Ej. el plato del freno del motor del skip estaba desgastado y el cable se patinaba">${esc(c?c.contexto:'')}</textarea></div>
    <div class="field" data-k="proc"><label for="proc">Procedimiento de solución</label><textarea class="in-ctl" id="proc" placeholder="¿Qué se hizo para solucionarlo? Piezas cambiadas, ajustes, pruebas">${esc(c?c.proc:'')}</textarea></div>
    <div class="field" data-k="estado"><span class="lbl">Estado del paro</span><div class="choice-grid one" id="estado">${CIERRE_EST.map(([e,k,d])=>`<button type="button" class="choice cs-${k}" data-v="${esc(e)}" aria-pressed="false">${esc(e)}<small>${d}</small></button>`).join('')}</div></div>
    ${photoField('Foto (opcional)','Puede agregar una foto de la pieza o de la reparación. No es obligatoria.')}
    <button class="btn primary" type="submit" id="send">Guardar cierre</button></form></div>`;
  $('#back').onclick=()=>{cierreSel=null;renderCierre(desdeTab)};
  const g=$('#estado');g.addEventListener('click',e=>{const b=e.target.closest('.choice');if(!b)return;g.querySelectorAll('.choice').forEach(x=>x.setAttribute('aria-pressed',x===b));form.v.estado=b.dataset.v});
  ['fcam','fgal'].forEach(id=>{const x=$('#'+id);if(x)x.onchange=()=>x.files[0]&&loadPhoto(x.files[0])});
  $('#cf').onsubmit=async e=>{e.preventDefault();document.querySelectorAll('.field.err').forEach(f=>{f.classList.remove('err');f.querySelector('.errmsg')?.remove()});
    const v={contexto:$('#contexto').value.trim(),proc:$('#proc').value.trim(),estado:form.v.estado||''};
    const bad=[];if(v.contexto.length<5)bad.push('contexto');if(v.proc.length<5)bad.push('proc');if(!v.estado)bad.push('estado');
    if(bad.length){bad.forEach(k=>{const f=document.querySelector(`[data-k="${k}"]`);f.classList.add('err');f.insertAdjacentHTML('beforeend',`<span class="errmsg">${k==='estado'?'Seleccione el estado.':'Escriba un poco más de detalle.'}</span>`)});document.querySelector('.field.err')?.scrollIntoView({behavior:'smooth',block:'center'});toast('Faltan datos. Revise los campos marcados en rojo.');return}
    const btn=$('#send');btn.disabled=true;btn.textContent='Guardando…';
    try{let res;const rec={id:i.evento?'':i.k,evento:i.evento||'',...v,fotoData:form.v.foto||''};
      if(ONLINE){res=await api('cierre',{rec});if(!res.ok)throw new Error(res.error||'No se pudo guardar')}
      else res={ok:true,ids:i.rows.map(r=>r.id),cierre:{estado:v.estado,contexto:v.contexto,proc:v.proc,por:S.nombre,fecha:stamp(),foto:form.v.foto?'(foto en este dispositivo)':(c&&c.foto)||'',n:(c?c.n||1:0)+1}};
      DB.paros.forEach(p=>{if(res.ids.includes(p.id))p.cierre=res.cierre});
      cierreSel=null;form=null;toast(v.estado===CIERRE_OK?'Paro cerrado. Lo encuentra en el histórico.':'Guardado. El paro sigue en pendientes.');renderCierre(desdeTab);window.scrollTo(0,0)}
    catch(err){btn.disabled=false;btn.textContent='Guardar cierre';if(err.message!=='sesion')toast(err.message==='red'?'Sin conexión. Revise el internet e intente de nuevo.':err.message)}};
}
function cierreTip(p){if(!requiereCierre(p))return null;const c=p.cierre;if(!c)return 'Pendiente de cierre de mantenimiento';
  return `${c.estado} · ${c.por} · ${dmy(c.fecha)} ${(c.fecha||'').slice(11)}\nContexto: ${c.contexto}\nSolución: ${c.proc}`}
function cIcon(p){const t=cierreTip(p);if(!t)return `<span class="vt na" title="No requiere cierre">–</span>`;const ok=p.cierre&&p.cierre.estado===CIERRE_OK;
  return `<button type="button" class="vt ${ok?'ok':'warn'}" aria-label="${esc(t)}">${ok?'✓':'!'}<span class="tip" style="white-space:pre-line">${esc(t)}</span></button>`}
function cierreTxt(p){if(!requiereCierre(p))return 'No requiere';const c=p.cierre;if(!c)return 'Pendiente de cierre';
  return `${c.estado} | Contexto: ${c.contexto} | Procedimiento: ${c.proc} | Responsable: ${c.por} | Fecha: ${dmy(c.fecha)} ${(c.fecha||'').slice(11)}${/^https?:/.test(c.foto||'')?' | Foto: '+c.foto:''}`}

/* ===================== Consumo vs ficha ===================== */
const MPM=[['cemento','Cemento','kg'],['arenaSJ','Arena San Jorge','m³'],['arenaSE','Arena Santa Elena','m³'],['grava','Grava 3/8"','m³'],['aditivo','Aditivo','gal']];
const lps=n=>(n==null||!isFinite(n))?'–':(n<0?'−':'')+'L '+Math.abs(n).toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2});
const qf=(n,u)=>(n==null||!isFinite(n))?'–':n.toLocaleString('es-HN',{maximumFractionDigits:u==='kg'?0:2});
const vig=(L,d,extra)=>L.filter(r=>r.desde<=d&&(!extra||extra(r))).sort((a,b)=>a.desde.localeCompare(b.desde)).pop()||null;
function mpDia(d){const mp=SEED.mp;const imp=mp.diario.filter(r=>r.fecha===d);const fac=vig(mp.factores,d)||{arenaSJ:1600,arenaSE:1600,grava:1550,aditivo:3.785};const cos=vig(mp.costos,d);
  const prods={};let fuente,falta=[];
  if(imp.length){fuente='Bodega';imp.forEach(r=>{const o=prods[r.producto]=prods[r.producto]||{u:0,real:{}};o.u+=r.unidades;MPM.forEach(([k])=>o.real[k]=(o.real[k]||0)+(+r[k]||0))})}
  else{const C=DB.consumos.filter(r=>r.fecha===d);const P=DB.produccion.filter(r=>r.fecha===d);if(!C.length&&!P.length)return null;fuente='App';
    C.forEach(r=>{const o=prods[r.producto]=prods[r.producto]||{u:0,real:{},kg:{}};o.real.cemento=(o.real.cemento||0)+(+r.cemento||0);
      ['arenaSJ','arenaSE','grava'].forEach(k=>{o.kg[k]=(o.kg[k]||0)+(+r[k]||0);o.real[k]=(o.real[k]||0)+(+r[k]||0)/fac[k]});o.real.aditivo=(o.real.aditivo||0)+(+r.aditivo||0)/(fac.aditivo||3.785)});
    const tc=new Set(C.map(r=>r.turno+'|'+r.producto));P.forEach(r=>{if(tc.has(r.turno+'|'+r.producto))prods[r.producto].u+=r.unidades;else if(!falta.includes(r.turno))falta.push(r.turno)});
    if(!C.length){return {d,fuente,falta,sinCons:true,prods:{},real:{},ficha:{},u:P.reduce((s,r)=>s+r.unidades,0)}}}
  const real={},ficha={},sinFicha=[],pp={};let u=0;
  Object.entries(prods).forEach(([p,o])=>{const f=vig(mp.ficha,d,r=>r.producto===p);if(!f||f.cemento==null){sinFicha.push(p);return}u+=o.u;
    MPM.forEach(([k])=>{real[k]=(real[k]||0)+(o.real[k]||0);ficha[k]=(ficha[k]||0)+o.u*(+f[k]||0)});
    if(cos)pp[p]={u:o.u,cR:MPM.reduce((s,[k])=>s+(o.real[k]||0)*(+cos[k]||0),0),cF:MPM.reduce((s,[k])=>s+o.u*(+f[k]||0)*(+cos[k]||0),0)}});
  const cR=cos?MPM.reduce((s,[k])=>s+(real[k]||0)*(+cos[k]||0),0):null,cF=cos?MPM.reduce((s,[k])=>s+(ficha[k]||0)*(+cos[k]||0),0):null;
  return {d,fuente,falta,sinFicha,prods,real,ficha,u,cos,fac,cR,cF,pp}}
const lpu=n=>(n==null||!isFinite(n))?'–':(n<0?'−':'')+'L '+Math.abs(n).toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2});
const sg=n=>n>0.0005?'+':'';
let mpChU=false;
let mpMes=null,mpTab='cmp',mpOpen=null;
function mpMeses(){const s=new Set([...(SEED.mp?.diario||[]).map(r=>r.fecha.slice(0,7)),...DB.consumos.map(r=>r.fecha.slice(0,7))]);s.add(todayISO().slice(0,7));return [...s].sort().reverse()}
function renderMP(){const m=$('#main'),mp=SEED.mp;if(!mp){m.innerHTML='<p class="note">Sin datos.</p>';return}
  if(!mp.verCostos)mpTab='par';
  const sub=mp.verCostos?`<div class="subtabs"><button data-mt="cmp" aria-pressed="${mpTab==='cmp'}">Comparativo</button><button data-mt="par" aria-pressed="${mpTab==='par'}">Ficha, factores y costos</button></div>`:'';
  m.innerHTML=`<div class="mp">${sub}<div id="mpb"></div></div>`;
  document.querySelectorAll('[data-mt]').forEach(b=>b.onclick=()=>{mpTab=b.dataset.mt;renderMP()});
  if(mpTab==='cmp')renderMPcmp();else renderMPpar()}
function renderMPcmp(){const box=$('#mpb');const ms=mpMeses();if(!mpMes||!ms.includes(mpMes))mpMes=ms[0];
  const dias=diasMes(mpMes).filter(d=>d<=todayISO()).map(mpDia).filter(Boolean);
  const ok=dias.filter(x=>!x.sinCons&&x.u>0);const T={real:{},ficha:{},cR:0,cF:0,u:0};
  ok.forEach(x=>{T.u+=x.u;T.cR+=x.cR||0;T.cF+=x.cF||0;MPM.forEach(([k])=>{T.real[k]=(T.real[k]||0)+(x.real[k]||0);T.ficha[k]=(T.ficha[k]||0)+(x.ficha[k]||0)})});
  const cosAct=vig(SEED.mp.costos,todayISO());const imp=k=>ok.reduce((s,x)=>s+((x.real[k]||0)-(x.ficha[k]||0))*(+x.cos?.[k]||0),0);
  const dv=T.cR-T.cF,dp=T.cF?dv/T.cF:0;const cls=v=>v>0.005?'bad':v<-0.005?'ok':'';
  const avisos=[];dias.filter(x=>x.sinCons).forEach(x=>avisos.push(`${dmy(x.d)}: hay producción pero no hay consumo reportado (no entra en el comparativo).`));
  ok.filter(x=>x.falta.length).forEach(x=>avisos.push(`${dmy(x.d)}: falta el consumo del turno ${x.falta.join(' y ')}; se compara solo lo de los turnos que reportaron.`));
  ok.filter(x=>x.sinFicha.length).forEach(x=>avisos.push(`${dmy(x.d)}: ${x.sinFicha.map(p=>PR[p]?.nombre||p).join(', ')} sin ficha cargada (no entra).`));
  box.innerHTML=`<div class="dnav"><h2 style="font-size:20px;margin-right:auto">Consumo real vs ficha</h2><button class="btn small ghost" id="mpx" title="Resumen, detalle diario, desviaciones por material, entradas y kardex del mes">Descargar reporte Excel</button><select id="mpm" aria-label="Mes">${ms.map(x=>`<option value="${x}" ${x===mpMes?'selected':''}>${MESES[+x.slice(5)-1]} ${x.slice(0,4)}</option>`).join('')}</select></div>
   ${ok.length?`<div class="mpk">
     <section class="card"><span class="lbl">Costo real de materia prima</span><b class="num">${lps(T.cR)}</b><span class="note">${fmt(T.u)} unidades · ${ok.length} ${ok.length===1?'día':'días'}</span></section>
     <section class="card"><span class="lbl">Costo según ficha</span><b class="num">${lps(T.cF)}</b><span class="note">Lo que debió costar con la ficha vigente</span></section>
     <section class="card ${cls(dp)}"><span class="lbl">${dv>0?'Sobrecosto':'Ahorro'} por variación</span><b class="num">${lps(Math.abs(dv))}</b><span class="note">${dv>0?'+':'−'}${pct(Math.abs(dp),1)} contra la ficha</span></section>
     <section class="card"><span class="lbl">Costo por unidad</span><b class="num">${lps(T.u?T.cR/T.u:null)}</b><span class="note">Ficha: ${lps(T.u?T.cF/T.u:null)}</span></section></div>
   <section class="card" style="margin-top:16px"><h3>Variación por material</h3><p class="cap">Real − ficha. Rojo: se consumió más de lo que indica la ficha; verde: menos.</p><div class="tbl"><table><thead><tr><th>Material</th><th class="r">Real</th><th class="r">Ficha</th><th class="r">Variación</th><th class="r">%</th><th class="r">Costo unitario</th><th class="r">Impacto</th></tr></thead><tbody>
     ${MPM.map(([k,n,u])=>{const r=T.real[k]||0,f=T.ficha[k]||0,v=r-f,p=f?v/f:0,i=imp(k);return `<tr><td><b>${n}</b> <span class="note">(${u})</span></td><td class="r num">${qf(r,u)}</td><td class="r num">${qf(f,u)}</td><td class="r num ${cls(p)}">${v>0?'+':''}${qf(v,u)}</td><td class="r num ${cls(p)}">${f?(p>0?'+':'')+pct(p,1):'–'}</td><td class="r num">${cosAct?lps(+cosAct[k])+' / '+u:'–'}</td><td class="r num ${cls(i)}"><b>${i>0?'+':''}${lps(i)}</b></td></tr>`}).join('')}
     <tr class="tot"><td><b>Total</b></td><td></td><td></td><td></td><td class="r num ${cls(dp)}">${(dp>0?'+':'')+pct(dp,1)}</td><td></td><td class="r num ${cls(dv)}"><b>${dv>0?'+':''}${lps(dv)}</b></td></tr></tbody></table></div></section>
   <div class="grid" style="margin-top:16px">
   <section class="card s6"${window.Chart?'':' hidden'}><div class="mph"><h3>Variación diaria</h3><div class="seg"><button data-cu="0" aria-pressed="${!mpChU}">Total del día</button><button data-cu="1" aria-pressed="${mpChU}">Por unidad</button></div></div><p class="cap">${mpChU?'Lempiras de más o de menos por cada unidad producida.':'Lempiras de más o de menos en el día.'} Arriba de cero: sobrecosto. Abajo: ahorro.</p><div style="height:240px"><canvas id="chMP"></canvas></div></section>
   <section class="card ${window.Chart?'s6':'s12'}"><h3>Costo unitario por producto</h3><p class="cap">Costo de materia prima por unidad en el mes: real contra ficha.</p><div class="tbl"><table><thead><tr><th>Producto</th><th class="r">Unidades</th><th class="r">Real /u</th><th class="r">Ficha /u</th><th class="r">Variación /u</th><th class="r">%</th></tr></thead><tbody>
     ${(()=>{const g={};ok.forEach(x=>Object.entries(x.pp||{}).forEach(([p,o])=>{const a=g[p]=g[p]||{u:0,cR:0,cF:0};a.u+=o.u;a.cR+=o.cR;a.cF+=o.cF}));
       const rows=Object.entries(g).filter(([,a])=>a.u>0).sort((a,b)=>b[1].u-a[1].u);
       return rows.map(([p,a])=>{const r=a.cR/a.u,f=a.cF/a.u,v=r-f,pc=f?v/f:0;return `<tr><td><b>${esc(PR[p]?.nombre||p)}</b></td><td class="r num">${fmt(a.u)}</td><td class="r num">${lpu(r)}</td><td class="r num">${lpu(f)}</td><td class="r num ${cls(pc)}"><b>${sg(v)}${lpu(v)}</b></td><td class="r num ${cls(pc)}">${(pc>0?'+':'')+pct(pc,1)}</td></tr>`}).join('')
        +(rows.length>1?`<tr class="tot"><td><b>Todos</b></td><td class="r num">${fmt(T.u)}</td><td class="r num">${lpu(T.cR/T.u)}</td><td class="r num">${lpu(T.cF/T.u)}</td><td class="r num ${cls(dp)}"><b>${sg(T.cR/T.u-T.cF/T.u)}${lpu(T.cR/T.u-T.cF/T.u)}</b></td><td class="r num ${cls(dp)}">${(dp>0?'+':'')+pct(dp,1)}</td></tr>`:'')})()}
   </tbody></table></div></section></div>
   <section class="card" style="margin-top:16px"><h3>Detalle por día</h3><p class="cap">Toque un día para ver cada material. Bodega = dato de la hoja «MATERIA PRIMA BLOQUES» (día completo). App = consumo reportado por los líderes, convertido con el peso volumétrico vigente.</p><div class="tbl"><table class="mpd"><thead><tr><th>Fecha</th><th>Producto</th><th class="r">Unidades</th><th>Fuente</th><th class="r">Costo real</th><th class="r">Costo ficha</th><th class="r">Variación</th><th class="r">%</th><th class="r">Real /u</th><th class="r">Ficha /u</th><th class="r">Variación /u</th></tr></thead><tbody>
     ${ok.slice().reverse().map(x=>{const v=x.cR-x.cF,p=x.cF?v/x.cF:0;const open=mpOpen===x.d;return `<tr class="dr" data-dd="${x.d}"><td><span class="car">${open?'▾':'▸'}</span> ${dmy(x.d)}</td><td>${Object.keys(x.prods).map(p=>esc(PR[p]?.nombre||p)).join(', ')}</td><td class="r num">${fmt(x.u)}</td><td><span class="chip">${x.fuente}${x.falta.length?' · falta '+x.falta.join(','):''}</span></td><td class="r num">${lps(x.cR)}</td><td class="r num">${lps(x.cF)}</td><td class="r num ${cls(p)}"><b>${v>0?'+':''}${lps(v)}</b></td><td class="r num ${cls(p)}">${(p>0?'+':'')+pct(p,1)}</td><td class="r num">${lpu(x.cR/x.u)}</td><td class="r num">${lpu(x.cF/x.u)}</td><td class="r num ${cls(p)}"><b>${sg(v/x.u)}${lpu(v/x.u)}</b></td></tr>
       ${open?`<tr class="dx"><td colspan="11"><table><thead><tr><th>Material</th><th class="r">Real</th><th class="r">Ficha</th><th class="r">Variación</th><th class="r">Real por unidad</th><th class="r">Ficha por unidad</th><th class="r">Impacto</th></tr></thead><tbody>${MPM.map(([k,n,u])=>{const r=x.real[k]||0,f=x.ficha[k]||0,vv=r-f,pp=f?vv/f:0,i=vv*(+x.cos?.[k]||0);return `<tr><td>${n} <span class="note">(${u})</span></td><td class="r num">${qf(r,u)}</td><td class="r num">${qf(f,u)}</td><td class="r num ${cls(pp)}">${vv>0?'+':''}${qf(vv,u)}</td><td class="r num">${x.u?(r/x.u).toFixed(4):'–'}</td><td class="r num">${x.u?(f/x.u).toFixed(4):'–'}</td><td class="r num ${cls(i)}">${i>0?'+':''}${lps(i)}</td></tr>`}).join('')}</tbody></table>${x.fuente==='App'?`<p class="note" style="margin:6px 0 0">Peso volumétrico usado: San Jorge ${fmt(x.fac.arenaSJ)}, Santa Elena ${fmt(x.fac.arenaSE)}, grava ${fmt(x.fac.grava)} kg/m³ (vigente desde ${dmy(x.fac.desde||'')}).</p>`:''}</td></tr>`:''}`}).join('')}</tbody></table></div></section>`
   :`<section class="card"><p class="note" style="text-align:center;padding:20px 0">No hay días con consumo y producción en este mes.</p></section>`}
   ${avisos.length?`<section class="card" style="margin-top:16px"><h3>Avisos</h3><ul class="mpav">${avisos.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></section>`:''}
   <p class="note" style="margin-top:14px">Costo de materia prima y flete. Cemento en kg; arenas y grava en m³; aditivo en galones. La ficha, los factores y los costos se actualizan en «Ficha, factores y costos».</p>`;
  $('#mpm').onchange=e=>{mpMes=e.target.value;mpOpen=null;renderMPcmp()};
  $('#mpx').onclick=exportReporteMP;
  box.querySelectorAll('[data-dd]').forEach(r=>r.onclick=()=>{mpOpen=mpOpen===r.dataset.dd?null:r.dataset.dd;renderMPcmp()});
  if(ok.length&&window.Chart&&$('#chMP')){const L=ok;charts.mp=new Chart($('#chMP'),{type:'bar',data:{labels:L.map(x=>dm(x.d)),datasets:[{label:'Variación (L)',data:L.map(x=>mpChU?Math.round((x.cR-x.cF)/x.u*1000)/1000:Math.round((x.cR-x.cF)*100)/100),backgroundColor:L.map(x=>cssv(x.cR-x.cF>0?'--bad':'--ok')),borderRadius:3}]},
    options:{maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>mpChU?lpu(c.raw)+' por unidad':lps(c.raw)}}},scales:{x:{grid:{display:false},ticks:{color:cssv('--muted')}},y:{grid:{color:cssv('--line')},ticks:{color:cssv('--muted'),callback:v=>'L '+v.toLocaleString('es-HN')}}}}})}
  box.querySelectorAll('[data-cu]').forEach(b=>b.onclick=()=>{mpChU=b.dataset.cu==='1';const y=scrollY;Object.values(charts).forEach(c=>c.destroy());charts={};renderMPcmp();scrollTo(0,y)});
}
function renderMPpar(){const box=$('#mpb'),mp=SEED.mp,hoy=todayISO();const ed=mp.editar;
  const fac=vig(mp.factores,hoy),cos=vig(mp.costos,hoy);
  const prods=SEED.productos;
  const inp=(id,v,ph)=>`<input class="in-ctl num" id="${id}" inputmode="decimal" value="${v==null?'':v}" placeholder="${ph||''}">`;
  box.innerHTML=`<h2 style="font-size:20px;margin-bottom:4px">Ficha, factores y costos</h2><p class="note" style="margin:0 0 14px">Cada cambio se guarda con su fecha «vigente desde»: los días anteriores conservan el valor que tenían. ${ed?'':'Solo lectura.'}</p>
   <div class="grid">
   <section class="card s6"><h3>Peso volumétrico (factor de conversión)</h3><p class="cap">Convierte los kg que reportan los líderes a m³. Lo actualiza Control de calidad a diario.</p>
     ${fac?`<div class="mppv">${[['arenaSJ','Arena San Jorge'],['arenaSE','Arena Santa Elena'],['grava','Grava 3/8"']].map(([k,n])=>`<div><span>${n}</span><b class="num">${fmt(fac[k])}</b><small>kg/m³</small></div>`).join('')}<div><span>Aditivo</span><b class="num">${fac.aditivo}</b><small>L/gal</small></div></div><p class="note">Vigente desde ${dmy(fac.desde)} · ${esc(fac.por||'')}${fac.nota?' · '+esc(fac.nota):''}</p>`:'<p class="note">Sin factores cargados.</p>'}
     ${ed?`<details class="mped"><summary>Registrar factores del día</summary><div class="row2"><div class="field"><label for="fd">Vigente desde</label><input class="in-ctl" type="date" id="fd" value="${hoy}"></div><div class="field"><label for="fa">Aditivo (L/gal)</label>${inp('fa',fac?fac.aditivo:3.785)}</div></div>
       <div class="row3"><div class="field"><label for="fsj">San Jorge (kg/m³)</label>${inp('fsj',fac?.arenaSJ)}</div><div class="field"><label for="fse">Santa Elena (kg/m³)</label>${inp('fse',fac?.arenaSE)}</div><div class="field"><label for="fgr">Grava (kg/m³)</label>${inp('fgr',fac?.grava)}</div></div>
       <div class="field"><label for="fn">Nota (opcional)</label><input class="in-ctl" id="fn" placeholder="Ej. muestra de las 7 am, arena húmeda"></div><button class="btn primary" id="fsave">Guardar factores</button></details>`:''}
     ${mp.factores.length>1?`<details class="mped"><summary>Historial (${mp.factores.length})</summary><div class="tbl"><table><thead><tr><th>Desde</th><th class="r">S. Jorge</th><th class="r">S. Elena</th><th class="r">Grava</th><th>Por</th></tr></thead><tbody>${mp.factores.slice().sort((a,b)=>b.desde.localeCompare(a.desde)).slice(0,30).map(r=>`<tr><td>${dmy(r.desde)}</td><td class="r num">${fmt(r.arenaSJ)}</td><td class="r num">${fmt(r.arenaSE)}</td><td class="r num">${fmt(r.grava)}</td><td>${esc(r.por)}</td></tr>`).join('')}</tbody></table></div></details>`:''}</section>
   ${mp.verCostos?`<section class="card s6"><h3>Costo unitario de materia prima y flete</h3><p class="cap">Se usa para calcular el impacto en dinero de la variación.</p>
     ${cos?`<div class="mppv">${MPM.map(([k,n,u])=>`<div><span>${n}</span><b class="num">${lps(+cos[k])}</b><small>por ${u}</small></div>`).join('')}</div><p class="note">Vigente desde ${dmy(cos.desde)} · ${esc(cos.fuente||cos.por||'')}</p>`:'<p class="note">Sin costos cargados.</p>'}
     ${ed?`<details class="mped"><summary>Actualizar costos</summary><div class="field"><label for="cd">Vigente desde</label><input class="in-ctl" type="date" id="cd" value="${hoy}"></div><div class="row3">${MPM.map(([k,n,u])=>`<div class="field"><label for="c_${k}">${n} (L/${u})</label>${inp('c_'+k,cos?.[k])}</div>`).join('')}</div><button class="btn primary" id="csave">Guardar costos</button></details>`:''}</section>`:''}
   <section class="card s12"><h3>Ficha de consumo por unidad</h3><p class="cap">Consumo teórico de cada producto por unidad. ${ed?'Toque «Editar» para cambiar la ficha desde una fecha.':''}</p><div class="tbl"><table><thead><tr><th>Producto</th>${MPM.map(([k,n,u])=>`<th class="r">${n} <small>(${u}/u)</small></th>`).join('')}<th>Vigente desde</th><th>Fuente</th>${ed?'<th></th>':''}</tr></thead><tbody>
     ${prods.map(p=>{const f=vig(mp.ficha,hoy,r=>r.producto===p.id);return `<tr><td><b>${esc(p.nombre)}</b></td>${MPM.map(([k])=>`<td class="r num">${f&&f[k]!=null?f[k]:'–'}</td>`).join('')}<td>${f?dmy(f.desde):'<span class="note">Sin ficha</span>'}</td><td class="note" style="white-space:normal">${f?esc(f.fuente):''}</td>${ed?`<td><button class="btn small ghost" data-fe="${p.id}">Editar</button></td>`:''}</tr>
       ${ed&&mpOpen==='f'+p.id?`<tr class="dx"><td colspan="${MPM.length+4}"><div class="fedit"><div class="field"><label for="ed">Vigente desde</label><input class="in-ctl" type="date" id="ed" value="${hoy}"></div>${MPM.map(([k,n,u])=>`<div class="field"><label for="e_${k}">${n} (${u}/u)</label>${inp('e_'+k,f?.[k])}</div>`).join('')}<div class="field" style="grid-column:1/-1"><label for="ef">Fuente o comentario</label><input class="in-ctl" id="ef" placeholder="Ej. diseño de mezcla de octubre aprobado por calidad"></div><button class="btn primary" id="esave" data-p="${p.id}">Guardar ficha</button></div></td></tr>`:''}`}).join('')}</tbody></table></div></section></div>`;
  const val=id=>{const e=$('#'+id);return e?e.value.trim().replace(',','.'):''};
  const guardar=async(rec,btn)=>{btn.disabled=true;const t=btn.textContent;btn.textContent='Guardando…';
    try{if(!ONLINE)throw new Error('Disponible solo con conexión al servidor');const j=await api('param',{rec});if(!j.ok)throw new Error(j.error||'No se pudo guardar');SEED.mp=j.mp;mpOpen=null;toast('Guardado.');renderMPpar()}
    catch(e){btn.disabled=false;btn.textContent=t;if(e.message!=='sesion')toast(e.message==='red'?'Sin conexión.':e.message)}};
  if($('#fsave'))$('#fsave').onclick=()=>guardar({tipo:'factor',desde:val('fd'),arenaSJ:val('fsj'),arenaSE:val('fse'),grava:val('fgr'),aditivo:val('fa'),nota:val('fn')},$('#fsave'));
  if($('#csave'))$('#csave').onclick=()=>guardar({tipo:'costo',desde:val('cd'),...Object.fromEntries(MPM.map(([k])=>[k,val('c_'+k)]))},$('#csave'));
  document.querySelectorAll('[data-fe]').forEach(b=>b.onclick=()=>{mpOpen=mpOpen==='f'+b.dataset.fe?null:'f'+b.dataset.fe;renderMPpar()});
  if($('#esave'))$('#esave').onclick=()=>guardar({tipo:'ficha',producto:$('#esave').dataset.p,desde:val('ed'),fuente:val('ef'),...Object.fromEntries(MPM.map(([k])=>[k,val('e_'+k)]))},$('#esave'));
}

/* ===================== Reporte ejecutivo de Consumo vs ficha (Excel) =====================
   4-dic-2026. Se descarga desde «Consumo vs ficha». Hojas: Resumen · Detalle diario · Desviaciones · Entradas · Kardex · Ficha y costos.
   El Kardex usa fórmulas: lo que Almacén escriba en las filas amarillas de «Entradas» (y el inventario inicial / conteo físico) se suma solo. */
const MP_NOM={cemento:'Cemento',arenaSJ:'Arena San Jorge',arenaSE:'Arena Santa Elena',grava:'Grava 3/8"',aditivo:'Aditivo'};
const MP_UX={kg:'kg','m³':'m³',gal:'gal',galones:'gal',litros:'L'};
function cargarExcelJS(){if(window.ExcelJS)return Promise.resolve();return new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';s.onload=()=>ok();s.onerror=()=>no(new Error('excel'));document.head.appendChild(s)})}
async function guardarArchivo(name,buf){let dl=null;try{dl=window.claude?.use?await window.claude.use('downloads'):null}catch(e){}
  const blob=new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  if(dl){try{await dl.save({filename:name,data:blob});toast('Excel descargado.')}catch(e){if(e?.code!=='declined')toast('No se pudo descargar el archivo en esta vista.')}return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast('Excel descargado.')}catch(e){toast('La descarga no está disponible en esta vista.')}}
/* Datos del mes: una fila por día y producto */
function mpReporteDatos(ym){const mp=SEED.mp,fin=diasMes(ym).slice(-1)[0];
  const dias=diasMes(ym).filter(d=>d<=todayISO()).map(mpDia).filter(Boolean);
  const ok=dias.filter(x=>!x.sinCons&&Object.keys(x.prods).length);const filas=[];
  ok.forEach(x=>Object.entries(x.prods).forEach(([p,o])=>{const f=vig(mp.ficha,x.d,r=>r.producto===p),cf=!!(f&&f.cemento!=null),cos=x.cos;
    const real={},ficha={};MPM.forEach(([k])=>{real[k]=o.real[k]||0;ficha[k]=cf?o.u*(+f[k]||0):null});
    const cR=cf&&cos?MPM.reduce((s,[k])=>s+real[k]*(+cos[k]||0),0):null,cF=cf&&cos?MPM.reduce((s,[k])=>s+ficha[k]*(+cos[k]||0),0):null;
    const nota=[];if(x.falta.length)nota.push('Falta el consumo del turno '+x.falta.join(' y '));if(!cf)nota.push('Sin ficha: no entra en el comparativo (sí en el Kardex)');
    filas.push({d:x.d,p,nom:PR[p]?.nombre||p,u:o.u,fuente:x.fuente,real,ficha,cf,cos,cR,cF,nota:nota.join(' · ')})}));
  const avisos=[];dias.filter(x=>x.sinCons).forEach(x=>avisos.push(`${dmy(x.d)}: hay producción (${fmt(x.u)} u) pero no hay consumo reportado. No entra en el comparativo ni en el Kardex.`));
  ok.filter(x=>x.falta.length).forEach(x=>avisos.push(`${dmy(x.d)}: falta el consumo del turno ${x.falta.join(' y ')}; se compara solo lo de los turnos que reportaron.`));
  filas.filter(r=>!r.cf).forEach(r=>avisos.push(`${dmy(r.d)}: ${r.nom} sin ficha cargada (no entra en el comparativo).`));
  const ent=(DB.entradasmp||[]).filter(r=>r.fecha&&r.fecha.slice(0,7)===ym).sort((a,b)=>(a.fecha+a.hora).localeCompare(b.fecha+b.hora));
  return {ym,fin,filas,avisos,ent}}
async function exportReporteMP(){const btn=$('#mpx');if(btn){btn.disabled=true;btn.textContent='Preparando…'}
  try{await cargarExcelJS()}catch(e){toast('No se pudo cargar el generador de Excel. Revise la conexión.');if(btn){btn.disabled=false;btn.textContent='Descargar reporte Excel'}return}
  try{const R=mpReporteDatos(mpMes),buf=await armarReporteMP(R);await guardarArchivo(`Consumo_vs_Ficha_Bloques_${R.ym}.xlsx`,buf)}
  catch(e){console.error(e);toast('No se pudo generar el reporte.')}
  if(btn){btn.disabled=false;btn.textContent='Descargar reporte Excel'}}
async function armarReporteMP(R){const mp=SEED.mp,X=ExcelJS,wb=new X.Workbook();wb.creator='Duracreto 360';wb.created=new Date();wb.calcProperties.fullCalcOnLoad=true;
  const mesTxt=MESES[+R.ym.slice(5)-1]+' '+R.ym.slice(0,4),dias=diasMes(R.ym);
  const NEG='FF12130F',AMA='FFF9D600',NAR='FFF49A29',GRI='FFF2F2EE',GR2='FFE4E4DE',INP='FFFFF4B8',BLA='FFFFFFFF';
  const FN='Poppins',font=(o={})=>({name:FN,size:o.size||10,bold:!!o.b,italic:!!o.i,color:{argb:o.c||NEG}});
  const fill=a=>({type:'pattern',pattern:'solid',fgColor:{argb:a}}),thin={style:'thin',color:{argb:'FFD6D6CF'}},box={top:thin,left:thin,bottom:thin,right:thin};
  const NF={kg:'#,##0;-#,##0;"–"','m³':'#,##0.00;-#,##0.00;"–"',gal:'#,##0.00;-#,##0.00;"–"',u:'#,##0',L:'"L" #,##0.00;-"L" #,##0.00;"–"',Lu:'"L" #,##0.000;-"L" #,##0.000;"–"',pct:'+0.0%;-0.0%;0.0%',vq:'+#,##0.00;-#,##0.00;"–"',vkg:'+#,##0;-#,##0;"–"',d:'dd/mm/yyyy'};
  const nfQ=u=>NF[u]||NF.gal,nfV=u=>u==='kg'?NF.vkg:NF.vq;
  const fecha=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,d,12))};
  const col=n=>{let s='';while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
  const titulo=(ws,t,sub,ncol)=>{ws.mergeCells(1,1,1,ncol);const a=ws.getCell(1,1);a.value=t;a.font=font({size:15,b:true,c:AMA});a.fill=fill(NEG);a.alignment={vertical:'middle',indent:1};ws.getRow(1).height=30;
    ws.mergeCells(2,1,2,ncol);const b=ws.getCell(2,1);b.value=sub;b.font=font({size:9.5,c:'FF55554D'});b.alignment={indent:1,wrapText:true};ws.getRow(2).height=Math.max(18,Math.ceil(sub.length/(ncol*11))*15)};
  const head=(c,v,o={})=>{c.value=v;c.font=font({b:true,c:o.c||(o.bg===AMA?NEG:BLA),size:o.size||9.5});c.fill=fill(o.bg||NEG);c.alignment={horizontal:o.h||'center',vertical:'middle',wrapText:true};c.border=box};
  const put=(c,v,nf,o={})=>{c.value=v;if(nf)c.numFmt=nf;c.font=font(o);c.border=box;if(o.bg)c.fill=fill(o.bg);c.alignment={vertical:'middle',horizontal:o.h,wrapText:!!o.wrap}};
  const cfRojoVerde=(ws,ref,umbral=0.05)=>ws.addConditionalFormatting({ref,rules:[
    {type:'cellIs',operator:'greaterThan',formulae:[String(umbral*3)],priority:1,style:{fill:{type:'pattern',pattern:'solid',bgColor:{argb:'FFF4B4B4'}},font:{color:{argb:'FF8A1111'},bold:true}}},
    {type:'cellIs',operator:'greaterThan',formulae:[String(umbral)],priority:2,style:{fill:{type:'pattern',pattern:'solid',bgColor:{argb:'FFFBE0E0'}},font:{color:{argb:'FF9B1C1C'}}}},
    {type:'cellIs',operator:'lessThan',formulae:[String(-umbral)],priority:3,style:{fill:{type:'pattern',pattern:'solid',bgColor:{argb:'FFDDF3E4'}},font:{color:{argb:'FF1E6B3A'}}}}]});
  const F=R.filas,FC=F.filter(r=>r.cf&&r.cos);
  const ws=wb.addWorksheet('Resumen',{views:[{showGridLines:false}],properties:{tabColor:{argb:AMA}},pageSetup:{orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0}});
  /* ---------- Detalle diario ---------- */
  const wd=wb.addWorksheet('Detalle diario',{views:[{state:'frozen',xSplit:2,ySplit:5,showGridLines:false}],properties:{tabColor:{argb:NEG}}});
  const NC=22;titulo(wd,`Detalle diario de consumo · ${mesTxt}`,'Una fila por día y producto, igual que el «Detalle por día» de la app. Real: lo que se consumió (Bodega = hoja de materia prima; App = reporte de los líderes convertido con el peso volumétrico vigente). Ficha: unidades × consumo teórico por unidad. Costos con la tarifa de materia prima y flete vigente ese día.',NC);
  [[1,4,'Producción'],[5,9,'Consumo real'],[10,14,'Consumo según ficha'],[15,21,'Costo de materia prima'],[22,22,'']].forEach(([a,b,t],i)=>{if(b>a)wd.mergeCells(4,a,4,b);head(wd.getCell(4,a),t,{bg:i===1?AMA:i===2?GR2:NEG,c:i===1||i===2?NEG:undefined})});
  const hd=['Fecha','Producto','Unidades','Fuente',...MPM.map(([,n,u])=>`${n} (${u})`),...MPM.map(([,n,u])=>`${n} (${u})`),'Costo real','Costo ficha','Variación','%','Real por unidad','Ficha por unidad','Variación por unidad','Nota'];
  hd.forEach((t,i)=>head(wd.getCell(5,i+1),t,{bg:i>=4&&i<9?AMA:i>=9&&i<14?GR2:NEG,c:i>=4&&i<14?NEG:undefined}));wd.getRow(5).height=42;wd.getRow(4).height=20;
  const r0=6;F.forEach((r,i)=>{const n=r0+i,row=wd.getRow(n),z=i%2?GRI:BLA;
    put(row.getCell(1),fecha(r.d),NF.d,{bg:z,h:'center'});put(row.getCell(2),r.nom,null,{bg:z,b:true});put(row.getCell(3),r.u,NF.u,{bg:z});put(row.getCell(4),r.fuente,null,{bg:z,h:'center'});
    MPM.forEach(([k,,u],j)=>{put(row.getCell(5+j),+(r.real[k]).toFixed(u==='kg'?0:3),nfQ(u),{bg:z});put(row.getCell(10+j),r.ficha[k]==null?null:+(r.ficha[k]).toFixed(u==='kg'?0:3),nfQ(u),{bg:z})});
    put(row.getCell(15),r.cR==null?null:+r.cR.toFixed(2),NF.L,{bg:z});put(row.getCell(16),r.cF==null?null:+r.cF.toFixed(2),NF.L,{bg:z});
    const ok=r.cR!=null;put(row.getCell(17),ok?{formula:`O${n}-P${n}`,result:+(r.cR-r.cF).toFixed(2)}:null,NF.L,{bg:z,b:true});
    put(row.getCell(18),ok?{formula:`IF(P${n}=0,"",Q${n}/P${n})`,result:r.cF?(r.cR-r.cF)/r.cF:''}:null,NF.pct,{bg:z});
    put(row.getCell(19),ok?{formula:`IF(C${n}=0,"",O${n}/C${n})`,result:r.u?r.cR/r.u:''}:null,NF.Lu,{bg:z});put(row.getCell(20),ok?{formula:`IF(C${n}=0,"",P${n}/C${n})`,result:r.u?r.cF/r.u:''}:null,NF.Lu,{bg:z});
    put(row.getCell(21),ok?{formula:`IF(C${n}=0,"",Q${n}/C${n})`,result:r.u?(r.cR-r.cF)/r.u:''}:null,NF.Lu,{bg:z,b:true});put(row.getCell(22),r.nota||'',null,{bg:z,size:9,wrap:true})});
  const rL=Math.max(r0,r0+F.length-1),rT=r0+F.length+(F.length?0:1),DR=`$${r0}:$`;
  { const row=wd.getRow(rT);put(row.getCell(1),'Total del mes',null,{b:true,c:AMA,bg:NEG});wd.mergeCells(rT,1,rT,2);
    const sum=(c,nf)=>put(row.getCell(c),{formula:`SUM(${col(c)}${r0}:${col(c)}${rL})`},nf,{b:true,bg:AMA});
    sum(3,NF.u);put(row.getCell(4),'',null,{bg:AMA});MPM.forEach(([,,u],j)=>{sum(5+j,nfQ(u));sum(10+j,nfQ(u))});sum(15,NF.L);sum(16,NF.L);sum(17,NF.L);
    put(row.getCell(18),{formula:`IF(P${rT}=0,"",Q${rT}/P${rT})`},NF.pct,{b:true,bg:AMA});['O','P','Q'].forEach((L,j)=>put(row.getCell(19+j),{formula:`IF(SUMIFS(C${r0}:C${rL},P${r0}:P${rL},"<>")=0,"",${L}${rT}/SUMIFS(C${r0}:C${rL},P${r0}:P${rL},"<>"))`},NF.Lu,{b:true,bg:AMA}));put(row.getCell(22),'Costos y % solo con productos que tienen ficha',null,{bg:AMA,size:8.5,i:true,wrap:true})}
  cfRojoVerde(wd,`R${r0}:R${rT}`);
  for(let c=1;c<=NC;c++)wd.getColumn(c).width=c===1?11.5:c===2?26:c===4?9:c===22?40:c>=15&&c<=21?14:12.5;
  if(F.length)wd.autoFilter={from:{row:5,column:1},to:{row:rL,column:NC}};
  /* ---------- Desviaciones ---------- */
  const wv=wb.addWorksheet('Desviaciones',{views:[{showGridLines:false}],properties:{tabColor:{argb:NAR}}});
  const NV=3+MPM.length*2+2;titulo(wv,`Desviaciones por material · ${mesTxt}`,'Real − ficha, por material. Rojo: se consumió más de lo que indica la ficha (rojo fuerte: más de 15 %). Verde: menos de lo indicado (más de 5 % por debajo). Impacto en lempiras = variación × costo unitario vigente.',NV);
  /* bloque 1: por producto en el mes */
  let y=4;wv.mergeCells(y,1,y,NV);head(wv.getCell(y,1),'Resumen del mes por producto',{bg:AMA,h:'left'});y++;
  const hv=(yy,primero)=>{head(wv.getCell(yy,1),primero);wv.mergeCells(yy,1,yy+1,1);head(wv.getCell(yy,2),'Producto');wv.mergeCells(yy,2,yy+1,2);head(wv.getCell(yy,3),'Unidades');wv.mergeCells(yy,3,yy+1,3);
    MPM.forEach(([,n,u],j)=>{const c=4+j*2;wv.mergeCells(yy,c,yy,c+1);head(wv.getCell(yy,c),`${n} (${u})`,{bg:j%2?GR2:AMA,c:NEG});head(wv.getCell(yy+1,c),'Variación',{bg:j%2?GR2:AMA,c:NEG});head(wv.getCell(yy+1,c+1),'%',{bg:j%2?GR2:AMA,c:NEG})});
    head(wv.getCell(yy,NV-1),'Impacto total');wv.mergeCells(yy,NV-1,yy+1,NV-1);head(wv.getCell(yy,NV),'Material con más impacto');wv.mergeCells(yy,NV,yy+1,NV);wv.getRow(yy).height=20;wv.getRow(yy+1).height=18};
  const fila=(yy,a,b,r,z,neg)=>{const row=wv.getRow(yy);put(row.getCell(1),a,a instanceof Date?NF.d:null,{bg:z,h:'center',b:neg});put(row.getCell(2),b,null,{bg:z,b:true});put(row.getCell(3),r.u,NF.u,{bg:z,b:neg});
    let mx=null;MPM.forEach(([k,n,u],j)=>{const c=4+j*2,v=r.real[k]-r.ficha[k],p=r.ficha[k]?v/r.ficha[k]:null,i=v*(+r.cosk?.[k]||0);if(mx==null||Math.abs(i)>Math.abs(mx[1]))mx=[n,i];
      put(row.getCell(c),+v.toFixed(u==='kg'?0:2),nfV(u),{bg:z,b:neg});put(row.getCell(c+1),p,NF.pct,{bg:z,b:true})});
    put(row.getCell(NV-1),+r.imp.toFixed(2),NF.L,{bg:z,b:true});put(row.getCell(NV),mx&&Math.abs(mx[1])>=0.5?`${mx[0]} (${mx[1]>0?'+':'−'}L ${Math.abs(mx[1]).toLocaleString('es-HN',{maximumFractionDigits:0})})`:'—',null,{bg:z,size:9})};
  hv(y,'Periodo');y+=2;const yP0=y;const mesCorto=MESES[+R.ym.slice(5)-1].slice(0,3)+' '+R.ym.slice(0,4);
  const gp={};FC.forEach(r=>{const a=gp[r.p]=gp[r.p]||{nom:r.nom,u:0,real:{},ficha:{},imp:0,impk:{}};a.u+=r.u;a.imp+=r.cR-r.cF;MPM.forEach(([k])=>{a.real[k]=(a.real[k]||0)+r.real[k];a.ficha[k]=(a.ficha[k]||0)+r.ficha[k];a.impk[k]=(a.impk[k]||0)+(r.real[k]-r.ficha[k])*(+r.cos[k]||0)})});
  const conCos=a=>({...a,cosk:Object.fromEntries(MPM.map(([k])=>{const v=a.real[k]-a.ficha[k];return [k,v?a.impk[k]/v:0]}))});
  Object.values(gp).sort((a,b)=>b.u-a.u).forEach((a,i)=>{fila(y,mesCorto,a.nom,conCos(a),i%2?GRI:BLA);y++});
  const TT={u:0,real:{},ficha:{},imp:0,impk:{}};Object.values(gp).forEach(a=>{TT.u+=a.u;TT.imp+=a.imp;MPM.forEach(([k])=>{TT.real[k]=(TT.real[k]||0)+a.real[k];TT.ficha[k]=(TT.ficha[k]||0)+a.ficha[k];TT.impk[k]=(TT.impk[k]||0)+a.impk[k]})});
  if(FC.length){fila(y,mesCorto,'Todos los productos',conCos(TT),AMA,true);y++}else{wv.mergeCells(y,1,y,NV);put(wv.getCell(y,1),'No hay días con consumo, producción y ficha en este mes.',null,{i:true});y++}
  cfRojoVerde(wv,MPM.map((_,j)=>`${col(5+j*2)}${yP0}:${col(5+j*2)}${y-1}`).join(' '));
  /* bloque 2: por producción (día y producto) */
  y+=2;wv.mergeCells(y,1,y,NV);head(wv.getCell(y,1),'Cada producción (día y producto)',{bg:AMA,h:'left'});y++;hv(y,'Fecha');y+=2;const yD0=y;
  FC.forEach((r,i)=>{fila(y,fecha(r.d),r.nom,{...r,cosk:r.cos,imp:r.cR-r.cF},i%2?GRI:BLA);y++});
  if(FC.length)cfRojoVerde(wv,MPM.map((_,j)=>`${col(5+j*2)}${yD0}:${col(5+j*2)}${y-1}`).join(' '));
  for(let c=1;c<=NV;c++)wv.getColumn(c).width=c===1?11.5:c===2?26:c===3?10:c===NV-1?14:c===NV?32:11;
  /* ---------- Entradas ---------- */
  const we=wb.addWorksheet('Entradas',{views:[{state:'frozen',ySplit:4,showGridLines:false}],properties:{tabColor:{argb:'FF2E7D4F'}}});
  titulo(we,`Entradas de materia prima · ${mesTxt}`,'Filas blancas: ingresos registrados en la app por Almacén. Filas amarillas: espacio temporal para que el responsable de almacén anote los ingresos que todavía no se registran en la app (fecha, material de la lista y cantidad en la unidad indicada). Todo lo que se escriba aquí se suma automáticamente al Kardex.',9);
  ['Fecha','Material','Cantidad','Unidad','Guía de remisión','Proveedor u origen','Registrado por','Fuente','Nota'].forEach((t,i)=>head(we.getCell(4,i+1),t));we.getRow(4).height=22;
  const MATS=MPM.map(([k])=>MP_NOM[k]),e0=5,EMAN=40;let ey=e0;
  R.ent.forEach(r=>{const row=we.getRow(ey),u=MP_UX[r.ubase]||r.ubase;put(row.getCell(1),fecha(r.fecha),NF.d,{h:'center'});put(row.getCell(2),r.material,null,{b:true});put(row.getCell(3),+r.base,nfQ(u==='gal'?'gal':u));put(row.getCell(4),u,null,{h:'center'});
    put(row.getCell(5),r.guia||'');put(row.getCell(6),r.origen||'');put(row.getCell(7),r.usuario||'');put(row.getCell(8),'App',null,{h:'center'});put(row.getCell(9),[r.hora?'Hora '+r.hora:'',r.nota].filter(Boolean).join(' · '),null,{size:9});ey++});
  const eMan=ey;for(let i=0;i<EMAN;i++,ey++){const row=we.getRow(ey);[1,2,3,5,6,7,9].forEach(c=>put(row.getCell(c),null,c===1?NF.d:c===3?'#,##0.00':null,{bg:INP,h:c===1?'center':undefined}));
    put(row.getCell(4),{formula:`IF(B${ey}="","",IF(B${ey}="Cemento","kg",IF(B${ey}="Aditivo","gal","m³")))`},null,{bg:INP,h:'center'});put(row.getCell(8),{formula:`IF(B${ey}="","","Manual")`},null,{bg:INP,h:'center'});
    row.getCell(2).dataValidation={type:'list',allowBlank:true,showErrorMessage:true,errorTitle:'Material',error:'Elija un material de la lista.',formulae:['$K$5:$K$9']};
    row.getCell(1).dataValidation={type:'date',operator:'greaterThan',allowBlank:true,showErrorMessage:true,error:'Escriba una fecha válida (dd/mm/aaaa).',formulae:[new Date(Date.UTC(2020,0,1))]};
    row.getCell(3).dataValidation={type:'decimal',operator:'greaterThan',allowBlank:true,showErrorMessage:true,error:'La cantidad debe ser un número mayor que cero.',formulae:[0]}}
  const eL=ey-1;if(eMan>e0){we.getCell(eMan,9).note='Desde aquí: filas para ingresos manuales de Almacén.'}
  MATS.forEach((m,i)=>{const c=we.getCell(5+i,11);c.value=m;c.font=font({size:8,c:'FF999990'})});we.getColumn(11).hidden=true;
  [12,20,13,8,22,26,16,9,34,2,18].forEach((w,i)=>we.getColumn(i+1).width=w);
  const ER=c=>`Entradas!$${c}$${e0}:$${c}$${eL}`;
  /* ---------- Kardex ---------- */
  const wk=wb.addWorksheet('Kardex',{views:[{state:'frozen',xSplit:1,ySplit:5,showGridLines:false}],properties:{tabColor:{argb:AMA}}});
  const NK=1+MPM.length*3;titulo(wk,`Kardex de materia prima · ${mesTxt}`,'Saldo = saldo anterior + entradas − consumo. Escriba en las celdas amarillas el inventario inicial (conteo físico al primer día del mes) y, al cierre, el conteo físico para ver la diferencia. Entradas: hoja «Entradas»; consumo: hoja «Detalle diario» (todos los productos). Unidades: cemento en kg; arenas y grava en m³; aditivo en galones.',NK);
  head(wk.getCell(4,1),'Fecha');wk.mergeCells(4,1,5,1);
  MPM.forEach(([k,n,u],j)=>{const c=2+j*3;wk.mergeCells(4,c,4,c+2);head(wk.getCell(4,c),MP_NOM[k],{bg:j%2?GR2:AMA,c:NEG});['Entradas','Consumo','Saldo'].forEach((t,q)=>head(wk.getCell(5,c+q),`${t} (${u})`,{bg:j%2?GR2:AMA,c:NEG}))});wk.getRow(5).height=30;
  const k0=6;{const row=wk.getRow(k0);put(row.getCell(1),'Inventario inicial',null,{b:true,size:9,wrap:true});MPM.forEach(([,, u],j)=>{const c=2+j*3;put(row.getCell(c),'',null,{bg:GRI});put(row.getCell(c+1),'',null,{bg:GRI});put(row.getCell(c+2),null,nfQ(u),{bg:INP,b:true})});row.height=28}
  const cDet={};MPM.forEach(([k],j)=>cDet[k]=col(5+j));
  const sumE=(d,k)=>R.ent.filter(r=>r.fecha===d&&r.material===MP_NOM[k]).reduce((s,r)=>s+(+r.base||0),0),sumC=(d,k)=>F.filter(r=>r.d===d).reduce((s,r)=>s+r.real[k],0);
  const sal={};MPM.forEach(([k])=>sal[k]=0);
  dias.forEach((d,i)=>{const n=k0+1+i,row=wk.getRow(n),z=i%2?GRI:BLA,fut=d>todayISO();put(row.getCell(1),fecha(d),NF.d,{bg:z,h:'center',c:fut?'FFA0A098':NEG});
    MPM.forEach(([k,,u],j)=>{const c=2+j*3,L=col(c),e=sumE(d,k),q=sumC(d,k);sal[k]+=e-q;
      put(row.getCell(c),{formula:`SUMIFS(${ER('C')},${ER('A')},$A${n},${ER('B')},${L}$4)`,result:e},nfQ(u),{bg:z});
      put(row.getCell(c+1),{formula:`SUMIFS('Detalle diario'!$${cDet[k]}$${r0}:$${cDet[k]}$${rL},'Detalle diario'!$A$${r0}:$A$${rL},$A${n})`,result:+q.toFixed(3)},nfQ(u),{bg:z});
      put(row.getCell(c+2),{formula:`${col(c+2)}${n-1}+${L}${n}-${col(c+1)}${n}`,result:+sal[k].toFixed(3)},nfQ(u),{bg:z,b:true})})});
  const kL=k0+dias.length,kT=kL+1;
  const filaK=(n,t,fn,o={})=>{const row=wk.getRow(n);put(row.getCell(1),t,null,{b:true,size:9,wrap:true,bg:o.bg||BLA});MPM.forEach(([,,u],j)=>{const c=2+j*3;fn(row,c,u)});row.height=o.h||22};
  filaK(kT,'Total del mes',(row,c,u)=>{put(row.getCell(c),{formula:`SUM(${col(c)}${k0+1}:${col(c)}${kL})`},nfQ(u),{b:true,bg:AMA});put(row.getCell(c+1),{formula:`SUM(${col(c+1)}${k0+1}:${col(c+1)}${kL})`},nfQ(u),{b:true,bg:AMA});put(row.getCell(c+2),{formula:`${col(c+2)}${kL}`},nfQ(u),{b:true,bg:AMA})},{bg:AMA});
  filaK(kT+1,'Conteo físico al cierre',(row,c,u)=>{put(row.getCell(c),'',null,{bg:GRI});put(row.getCell(c+1),'',null,{bg:GRI});put(row.getCell(c+2),null,nfQ(u),{bg:INP,b:true})},{h:28});
  filaK(kT+2,'Diferencia (físico − kardex)',(row,c,u)=>{put(row.getCell(c),'',null,{bg:GRI});put(row.getCell(c+1),'',null,{bg:GRI});put(row.getCell(c+2),{formula:`IF(${col(c+2)}${kT+1}="","",${col(c+2)}${kT+1}-${col(c+2)}${kT})`},nfV(u),{b:true})},{h:28});
  filaK(kT+3,'Consumo promedio por día con producción',(row,c,u)=>{wk.mergeCells(kT+3,c,kT+3,c+1);put(row.getCell(c),{formula:`IF(COUNTIF(${col(c+1)}${k0+1}:${col(c+1)}${kL},">0")=0,"",${col(c+1)}${kT}/COUNTIF(${col(c+1)}${k0+1}:${col(c+1)}${kL},">0"))`},nfQ(u),{h:'right'});put(row.getCell(c+2),'',null,{})},{h:30});
  filaK(kT+4,'Días de inventario (mínimo 5)',(row,c,u)=>{wk.mergeCells(kT+4,c,kT+4,c+1);put(row.getCell(c),'',null,{});put(row.getCell(c+2),{formula:`IF(OR(${col(c+2)}${k0}="",${col(c)}${kT+3}="",${col(c)}${kT+3}=0),"",MAX(0,${col(c+2)}${kT})/${col(c)}${kT+3})`},'0.0 "días"',{b:true,h:'right'})},{h:28});
  wk.addConditionalFormatting({ref:MPM.map((_,j)=>`${col(4+j*3)}${kT+4}`).join(' '),rules:[{type:'cellIs',operator:'lessThan',formulae:['5'],priority:1,style:{fill:{type:'pattern',pattern:'solid',bgColor:{argb:'FFF4B4B4'}},font:{color:{argb:'FF8A1111'},bold:true}}},{type:'cellIs',operator:'greaterThanOrEqual',formulae:['5'],priority:2,style:{fill:{type:'pattern',pattern:'solid',bgColor:{argb:'FFDDF3E4'}},font:{color:{argb:'FF1E6B3A'},bold:true}}}]});
  wk.addConditionalFormatting({ref:MPM.map((_,j)=>`${col(4+j*3)}${k0+1}:${col(4+j*3)}${kT}`).join(' '),rules:[{type:'cellIs',operator:'lessThan',formulae:['0'],priority:3,style:{font:{color:{argb:'FFC62828'},bold:true}}}]});
  wk.getColumn(1).width=25;for(let c=2;c<=NK;c++)wk.getColumn(c).width=12.5;
  /* ---------- Ficha y costos ---------- */
  const wf=wb.addWorksheet('Ficha y costos',{views:[{showGridLines:false}],properties:{tabColor:{argb:'FF8C8C84'}}});
  titulo(wf,`Ficha, factores y costos usados · ${mesTxt}`,'Valores vigentes durante el mes (cada cambio aplica desde su fecha «vigente desde»). Se editan en la app: Consumo vs ficha › Ficha, factores y costos.',8);
  const ini=R.ym+'-01',enMes=(L,g)=>{const o={};L.filter(r=>r.desde<=R.fin).forEach(r=>{const key=g?g(r):'_';(o[key]=o[key]||[]).push(r)});return Object.values(o).flatMap(a=>{a.sort((x,y)=>x.desde.localeCompare(y.desde));return a.filter((r,i)=>!a[i+1]||a[i+1].desde>ini)})};
  let fy=4;wf.mergeCells(fy,1,fy,8);head(wf.getCell(fy,1),'Ficha de consumo por unidad',{bg:AMA,h:'left'});fy++;
  ['Producto',...MPM.map(([,n,u])=>`${n} (${u}/u)`),'Vigente desde','Fuente'].forEach((t,i)=>head(wf.getCell(fy,i+1),t));fy++;
  enMes(mp.ficha||[],r=>r.producto).sort((a,b)=>(PR[a.producto]?.nombre||a.producto).localeCompare(PR[b.producto]?.nombre||b.producto)||a.desde.localeCompare(b.desde)).forEach((r,i)=>{const row=wf.getRow(fy++),z=i%2?GRI:BLA;put(row.getCell(1),PR[r.producto]?.nombre||r.producto,null,{b:true,bg:z});MPM.forEach(([k],j)=>put(row.getCell(2+j),r[k]==null?null:+r[k],'0.0000',{bg:z}));put(row.getCell(7),fecha(r.desde),NF.d,{bg:z,h:'center'});put(row.getCell(8),r.fuente||'',null,{bg:z,size:9,wrap:true})});
  fy+=1;wf.mergeCells(fy,1,fy,8);head(wf.getCell(fy,1),'Costo unitario de materia prima y flete',{bg:AMA,h:'left'});fy++;
  ['Vigente desde',...MPM.map(([,n,u])=>`${n} (L/${u})`),'Fuente',''].forEach((t,i)=>head(wf.getCell(fy,i+1),t));fy++;
  enMes(mp.costos||[]).forEach((r,i)=>{const row=wf.getRow(fy++),z=i%2?GRI:BLA;put(row.getCell(1),fecha(r.desde),NF.d,{bg:z,h:'center'});MPM.forEach(([k],j)=>put(row.getCell(2+j),r[k]==null?null:+r[k],NF.L,{bg:z}));put(row.getCell(7),r.fuente||r.por||'',null,{bg:z,size:9});put(row.getCell(8),'',null,{bg:z})});
  fy+=1;wf.mergeCells(fy,1,fy,8);head(wf.getCell(fy,1),'Peso volumétrico (convierte kg a m³ en los consumos de la app)',{bg:AMA,h:'left'});fy++;
  ['Vigente desde','Arena San Jorge (kg/m³)','Arena Santa Elena (kg/m³)','Grava 3/8" (kg/m³)','Aditivo (L/gal)','Registró','Nota',''].forEach((t,i)=>head(wf.getCell(fy,i+1),t));fy++;
  enMes(mp.factores||[]).forEach((r,i)=>{const row=wf.getRow(fy++),z=i%2?GRI:BLA;put(row.getCell(1),fecha(r.desde),NF.d,{bg:z,h:'center'});['arenaSJ','arenaSE','grava'].forEach((k,j)=>put(row.getCell(2+j),+r[k],'#,##0',{bg:z}));put(row.getCell(5),+r.aditivo,'0.000',{bg:z});put(row.getCell(6),r.por||'',null,{bg:z,size:9});put(row.getCell(7),r.nota||'',null,{bg:z,size:9,wrap:true});put(row.getCell(8),'',null,{bg:z})});
  [26,15,15,15,15,15,14,40].forEach((w,i)=>wf.getColumn(i+1).width=w);
  /* ---------- Resumen (primera hoja) ---------- */
  titulo(ws,`DURACRETO · Planta de Bloques — Consumo de materia prima vs ficha`,`${mesTxt} · generado el ${dmy(todayISO())} ${nowHM()} por ${S.nombre||S.u||''} desde Duracreto 360`,8);
  const T={u:0,cR:0,cF:0,real:{},ficha:{},imp:{}};FC.forEach(r=>{T.u+=r.u;T.cR+=r.cR;T.cF+=r.cF;MPM.forEach(([k])=>{T.real[k]=(T.real[k]||0)+r.real[k];T.ficha[k]=(T.ficha[k]||0)+r.ficha[k];T.imp[k]=(T.imp[k]||0)+(r.real[k]-r.ficha[k])*(+r.cos[k]||0)})});
  const dv=T.cR-T.cF,dP=T.cF?dv/T.cF:null,nd=new Set(FC.map(r=>r.d)).size;
  const kpi=(c,lbl,val,nf,sub,neg)=>{ws.mergeCells(4,c,4,c+1);ws.mergeCells(5,c,5,c+1);ws.mergeCells(6,c,6,c+1);const a=ws.getCell(4,c),b=ws.getCell(5,c),d=ws.getCell(6,c);
    a.value=lbl;a.font=font({size:9,c:'FF55554D',b:true});b.value=val;b.numFmt=nf;b.font=font({size:17,b:true,c:neg===true?'FFC62828':neg===false?'FF1E7A44':NEG});d.value=sub;d.font=font({size:8.5,c:'FF77776E'});
    [a,b,d].forEach(x=>{x.fill=fill(GRI);x.alignment={indent:1,vertical:'middle',wrapText:true}});
    for(let rr=4;rr<=6;rr++)for(let cc=c;cc<=c+1;cc++){ws.getCell(rr,cc).border={left:cc===c?{style:'thick',color:{argb:AMA}}:undefined}}};
  kpi(1,'Costo real de materia prima',+T.cR.toFixed(2),NF.L,`${fmt(T.u)} unidades · ${nd} ${nd===1?'día':'días'}`);
  kpi(3,'Costo según ficha',+T.cF.toFixed(2),NF.L,'Lo que debió costar con la ficha vigente');
  kpi(5,dv>0?'Sobrecosto por variación':'Ahorro por variación',+Math.abs(dv).toFixed(2),NF.L,dP==null?'':`${dv>0?'+':'−'}${(Math.abs(dP)*100).toFixed(1)} % contra la ficha`,dv>0.005?true:dv<-0.005?false:null);
  kpi(7,'Costo por unidad',T.u?+(T.cR/T.u).toFixed(3):null,NF.Lu,T.u?`Ficha: L ${(T.cF/T.u).toFixed(3)}`:'');
  ws.getRow(4).height=18;ws.getRow(5).height=28;ws.getRow(6).height=26;
  let sy=8;const sec=(t)=>{ws.mergeCells(sy,1,sy,8);head(ws.getCell(sy,1),t,{bg:NEG,c:AMA,h:'left',size:10.5});ws.getRow(sy).height=20;sy++};
  sec('Variación por material');['Material','Unidad','Real','Ficha','Variación','%','Costo unitario','Impacto'].forEach((t,i)=>head(ws.getCell(sy,i+1),t,{bg:AMA}));sy++;const sv0=sy;const cosAct=vig(mp.costos||[],R.fin>todayISO()?todayISO():R.fin);
  MPM.forEach(([k,n,u],i)=>{const row=ws.getRow(sy++),z=i%2?GRI:BLA,r=T.real[k]||0,f=T.ficha[k]||0;put(row.getCell(1),n,null,{b:true,bg:z});put(row.getCell(2),u,null,{bg:z,h:'center'});put(row.getCell(3),+r.toFixed(3),nfQ(u),{bg:z});put(row.getCell(4),+f.toFixed(3),nfQ(u),{bg:z});
    put(row.getCell(5),+(r-f).toFixed(3),nfV(u),{bg:z,b:true});put(row.getCell(6),f?(r-f)/f:null,NF.pct,{bg:z,b:true});put(row.getCell(7),cosAct?+cosAct[k]:null,NF.L,{bg:z});put(row.getCell(8),+(T.imp[k]||0).toFixed(2),NF.L,{bg:z,b:true})});
  {const row=ws.getRow(sy);put(row.getCell(1),'Total',null,{b:true,bg:AMA});[2,3,4,5,7].forEach(c=>put(row.getCell(c),'',null,{bg:AMA}));put(row.getCell(6),dP,NF.pct,{b:true,bg:AMA});put(row.getCell(8),+dv.toFixed(2),NF.L,{b:true,bg:AMA});sy++}
  cfRojoVerde(ws,`F${sv0}:F${sy-1}`);
  sy++;sec('Costo de materia prima por producto');['Producto','Unidades','Costo real','Costo ficha','Real por unidad','Ficha por unidad','Variación por unidad','%'].forEach((t,i)=>head(ws.getCell(sy,i+1),t,{bg:AMA}));sy++;const sp0=sy;
  const gq={};FC.forEach(r=>{const a=gq[r.p]=gq[r.p]||{nom:r.nom,u:0,cR:0,cF:0};a.u+=r.u;a.cR+=r.cR;a.cF+=r.cF});
  Object.values(gq).sort((a,b)=>b.u-a.u).forEach((a,i)=>{const row=ws.getRow(sy++),z=i%2?GRI:BLA;put(row.getCell(1),a.nom,null,{b:true,bg:z});put(row.getCell(2),a.u,NF.u,{bg:z});put(row.getCell(3),+a.cR.toFixed(2),NF.L,{bg:z});put(row.getCell(4),+a.cF.toFixed(2),NF.L,{bg:z});
    put(row.getCell(5),a.u?a.cR/a.u:null,NF.Lu,{bg:z});put(row.getCell(6),a.u?a.cF/a.u:null,NF.Lu,{bg:z});put(row.getCell(7),a.u?(a.cR-a.cF)/a.u:null,NF.Lu,{bg:z,b:true});put(row.getCell(8),a.cF?(a.cR-a.cF)/a.cF:null,NF.pct,{bg:z,b:true})});
  if(!FC.length){ws.mergeCells(sy,1,sy,8);put(ws.getCell(sy,1),'No hay días con consumo, producción y ficha en este mes.',null,{i:true});sy++}
  cfRojoVerde(ws,`H${sp0}:H${Math.max(sp0,sy-1)}`);
  sy++;sec('Inventario del mes (se calcula en la hoja «Kardex»)');['Material','Unidad','Inventario inicial','Entradas','Consumo','Saldo al cierre','Días de inventario','Conteo físico − kardex'].forEach((t,i)=>head(ws.getCell(sy,i+1),t,{bg:AMA}));sy++;const si0=sy;
  MPM.forEach(([k,n,u],j)=>{const row=ws.getRow(sy++),z=j%2?GRI:BLA,c=2+j*3;put(row.getCell(1),n,null,{b:true,bg:z});put(row.getCell(2),u,null,{bg:z,h:'center'});
    put(row.getCell(3),{formula:`IF(Kardex!${col(c+2)}${k0}="","Falta",Kardex!${col(c+2)}${k0})`},nfQ(u),{bg:z,h:'right'});put(row.getCell(4),{formula:`Kardex!${col(c)}${kT}`},nfQ(u),{bg:z});put(row.getCell(5),{formula:`Kardex!${col(c+1)}${kT}`},nfQ(u),{bg:z});
    put(row.getCell(6),{formula:`Kardex!${col(c+2)}${kT}`},nfQ(u),{bg:z,b:true});put(row.getCell(7),{formula:`Kardex!${col(c+2)}${kT+4}`},'0.0 "días"',{bg:z,b:true});put(row.getCell(8),{formula:`Kardex!${col(c+2)}${kT+2}`},nfV(u),{bg:z})});
  ws.addConditionalFormatting({ref:`G${si0}:G${sy-1}`,rules:[{type:'cellIs',operator:'lessThan',formulae:['5'],priority:1,style:{fill:{type:'pattern',pattern:'solid',bgColor:{argb:'FFF4B4B4'}},font:{color:{argb:'FF8A1111'},bold:true}}}]});
  ws.addConditionalFormatting({ref:`C${si0}:C${sy-1}`,rules:[{type:'containsText',operator:'containsText',text:'Falta',priority:2,style:{font:{color:{argb:'FFC62828'},italic:true}}}]});
  {ws.mergeCells(sy,1,sy,8);const c=ws.getCell(sy,1);c.value='«Falta»: escriba el inventario inicial en la hoja Kardex (celdas amarillas). Mientras falten entradas por registrar, el saldo será menor que el real.';c.font=font({size:8.5,i:true,c:'FF77776E'});c.alignment={wrapText:true};ws.getRow(sy).height=24;sy++}
  if(R.avisos.length){sy++;sec('Avisos');R.avisos.forEach(a=>{ws.mergeCells(sy,1,sy,8);const c=ws.getCell(sy,1);c.value='• '+a;c.font=font({size:9});c.alignment={wrapText:true,indent:1};ws.getRow(sy).height=Math.max(16,Math.ceil(a.length/120)*15);sy++})}
  sy++;sec('Cómo leer este reporte');['Detalle diario: el consumo de cada día y producto, real contra ficha, con su costo.','Desviaciones: en una sola vista, cuánto se pasó o se quedó corto cada material en cada producción (rojo = más que la ficha; verde = menos).','Entradas: ingresos de material del mes. Las filas amarillas son temporales para que Almacén anote lo que aún no registra en la app.','Kardex: saldo diario por material (inventario inicial + entradas − consumo) y días de inventario contra el mínimo de 5 días.','Ficha y costos: los valores usados para calcular el reporte. Celdas amarillas = para llenar a mano.']
    .forEach(t=>{ws.mergeCells(sy,1,sy,8);const c=ws.getCell(sy,1);c.value=t;c.font=font({size:9});c.alignment={wrapText:true,indent:1};ws.getRow(sy).height=18;sy++});
  [24,12,16,16,16,16,16,18].forEach((w,i)=>ws.getColumn(i+1).width=w);
  wb.worksheets.forEach(w=>{w.pageSetup={...w.pageSetup,orientation:'landscape',paperSize:1,fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:0.4,right:0.4,top:0.5,bottom:0.5,header:0.2,footer:0.2}};w.headerFooter={oddFooter:'&8Duracreto 360 · &A · página &P de &N'}});
  return await wb.xlsx.writeBuffer()}

/* ===================== Exportar ===================== */
function elegirExcel(){const md=$('#modal');const desc=`${dmy(F.desde)} a ${dmy(F.hasta)} · ${F.eq?EQ[F.eq].nombre:'todos los grupos'} · ${F.tu?'Turno '+F.tu:'todos los turnos'}${F.cat?' · paros: '+catLabel().toLowerCase():''}`;
  md.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="xT" style="text-align:left"><h2 id="xT" style="text-align:center">Descargar Excel</h2><p style="text-align:center">¿Qué información quiere descargar?</p>
   <button class="opt" id="xF"><b>Solo lo filtrado</b><span>${esc(desc)}</span></button>
   <button class="opt" id="xA"><b>Toda la base de datos</b><span>Todos los registros de producción, cortes, no conformes, consumos y paros, sin filtros</span></button>
   <button class="btn ghost" id="xX">Cancelar</button></div>`;
  md.hidden=false;md.onclick=e=>{if(e.target===md)md.hidden=true};$('#xX').onclick=()=>md.hidden=true;
  $('#xF').onclick=()=>{md.hidden=true;exportXLSX('filtrado')};$('#xA').onclick=()=>{md.hidden=true;exportXLSX('todo')}}
async function exportXLSX(modo='filtrado'){
  if(!window.XLSX){toast('No se pudo cargar el generador de Excel.');return}
  const todo=modo==='todo';
  const wb=XLSX.utils.book_new(),c=todo?(()=>{const k=F;F={...F,desde:F.mes+'-01',hasta:diasMes(F.mes).slice(-1)[0],eq:'',tu:'',cat:null};const r=calc();F=k;return r})():calc();
  const res=[['DURACRETO · Control de Producción de Bloques'],['Periodo',dmy(F.desde)+' a '+dmy(F.hasta)],['Grupo',F.eq?EQ[F.eq].nombre:'Todos'],['Turno',F.tu||'Todos'],[],
   ['Indicador','Valor'],['Meta del mes (eq. B6")',Math.round(c.meta)],['Punto de equilibrio (eq. B6")',Math.round(c.equi)],['Producción acumulada del mes (eq. B6")',c.tot],['Cumplimiento de meta',+(c.tot/c.meta).toFixed(4)],['Proyección al cierre',Math.round(c.proy)],['Requerido por día hábil',Math.round(c.reqDia)],['Unidades producidas en el periodo',c.realSel],['Ciclos en el periodo',c.cicSel],...(soloSin()?[]:[['Ciclos por minuto con paros',c.turnos?+(c.cicSel/(c.turnos*480)).toFixed(2):0]]),['Ciclos por minuto sin paros',(m=>m?+(c.cicSel/m).toFixed(2):0)(minTrab(c.P))],['Índice de productividad',+c.idx.toFixed(4)]];
  if(todo){res.splice(1,3,['Contenido','Toda la base de datos (sin filtros)'],['Generado',dmy(todayISO())+' '+nowHM()],['Resumen de indicadores',`Mes de ${MESES[+F.mes.slice(5)-1].toLowerCase()} ${F.mes.slice(0,4)}, planta completa`])}
  else if(F.cat)res.splice(4,0,['Categorías de paro',catLabel()]);
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(res),'Resumen');
  for(const [k,d] of Object.entries(BDDEF)){const rows=todo?DB[k].slice().sort((a,b)=>a.registro.localeCompare(b.registro)):DB[k].filter(r=>inBD(k,r));const aoa=[d.cols.map(c=>c[0]),...rows.map(r=>d.cols.map(c=>c[1]==='foto'?(r.fotoData?'Foto adjunta':r.foto):c[1]==='cierre'?cierreTxt(r):cell(r,c)))];XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),d.n)}
  const buf=XLSX.write(wb,{bookType:'xlsx',type:'array'}),name=todo?`Produccion_Bloques_BD_completa_${todayISO()}.xlsx`:`Produccion_Bloques_${F.desde}_a_${F.hasta}.xlsx`;
  let dl=null;try{dl=window.claude?.use?await window.claude.use('downloads'):null}catch(e){}
  if(dl){try{await dl.save({filename:name,data:new Blob([buf])});toast('Excel descargado.')}catch(e){if(e?.code!=='declined')toast('No se pudo descargar el archivo en esta vista.')}}
  else{try{XLSX.writeFile(wb,name)}catch(e){toast('La descarga no está disponible en esta vista.')}}
}
boot();
