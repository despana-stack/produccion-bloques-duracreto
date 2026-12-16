/* Trituración de agregados · lógica de la página (módulo de Duracreto 360)
   1-dic-2026, chat «Trituración» · 2-dic: carga a tolva por hora, producción (3-dic: una por turno), 4-dic: cribas, capacidad instalada por turno, campana de paro, horas a. m./p. m. y envío en segundo plano. Decisiones: claude/decisiones-trituracion.md · Mapa: claude/mapa-codigo.md
   Armazón (menú, sesión, caché, tema) copiado de prefabricados.js para que se vea y funcione igual. */

/* ===================== Conexión con Duracreto 360 (misma sesión, mismos usuarios) ===================== */
const SS='dc_bloques_sesion_v2',THM='dc_bloques_tema',MOD='dc_plataforma_modulo',MFIJO='dc_plataforma_menu_fijo',NEG='trituracion',TABK='dc_trit_tab',PLK='dc_trit_planta',UNK='dc_trit_unidad';
const API_URL=String(window.API_URL||'').trim();
let S=store.get(SS);
const ROL=()=>String((S&&S.negocios&&S.negocios[NEG])||'');
if(!S||!S.token||!ROL())location.replace('./');
async function api(action,payload={}){let r;
  try{r=await fetch(API_URL,{method:'POST',body:JSON.stringify(Object.assign({action,token:S&&S.token},payload))})}catch(e){throw new Error('Sin conexión. Revise el internet e intente de nuevo.')}
  let j;try{j=await r.json()}catch(e){throw new Error('El servidor no respondió bien. Intente de nuevo.')}
  if(!j.ok&&j.error==='sesion'){store.del(SS);location.replace('./');throw new Error('sesion')}return j}
const ROLNOM={LIDER:'Operación de planta',CALIDAD:'Control de calidad',MANTENIMIENTO:'Mantenimiento',ALMACEN:'Almacén',SUPERVISOR:'Jefatura de planta',GERENCIA:'Gerencia',VISOR:'Consulta',ADMIN:'Administrador'};

/* ===================== Utilidades ===================== */
const fmt=n=>Math.round(Number(n)||0).toLocaleString('en-US');
const fmt1=n=>(Math.round((Number(n)||0)*10)/10).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1});
const pct=(a,b)=>b?(a/b*100):0;
const DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const dOf=iso=>{const p=iso.split('-').map(Number);return new Date(p[0],p[1]-1,p[2],12)};
const isoOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addD=(iso,n)=>{const d=dOf(iso);d.setDate(d.getDate()+n);return isoOf(d)};
const dmy=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4):'';
const dm=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7):'';
const diaN=iso=>DIAS[dOf(iso).getDay()];
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
const mesN=ym=>cap1(MESES[Number(ym.slice(5,7))-1])+' '+ym.slice(0,4);
const finMes=ym=>isoOf(new Date(Number(ym.slice(0,4)),Number(ym.slice(5,7)),0,12));
const h12=hm=>{if(!hm)return'';let[h,m]=hm.split(':').map(Number);const ap=h<12?'a. m.':'p. m.';h=h%12||12;return h+':'+String(m).padStart(2,'0')+' '+ap};
const minOf=hm=>{const p=String(hm||'').split(':');return p.length===2?Number(p[0])*60+Number(p[1]):NaN};
const rel=(hm,ini)=>{const m=minOf(hm),i=minOf(ini);if(isNaN(m)||isNaN(i))return NaN;return m>=i?m-i:m+1440-i};
const largo=(i,f)=>{const d=minOf(f)-minOf(i);return d>0?d:d+1440};
const hmOf=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const durTxt=min=>min<60?Math.round(min)+' min':fmt1(min/60)+' h';
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(t._t);t._t=setTimeout(()=>t.hidden=true,3600)}
function temaActual(){return document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}
function aplicarTema(){const t=store.get(THM);if(t)document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme}
aplicarTema();
const escritorio=()=>matchMedia('(min-width:1024px)').matches;
function pantallaCarga(msg){$('#app').innerHTML=`<div class="wrap" style="position:fixed;inset:0;display:grid;place-items:center;z-index:70;background:var(--bg)"><div style="text-align:center"><img src="${temaActual()==='dark'?LOGO_D:LOGO_L}" alt="Duracreto" style="width:240px;max-width:60vw;margin:0 auto 20px;display:block"><p class="note" style="font-size:16px">${msg}</p></div></div>`}

/* ===================== Estado ===================== */
let D=null;                       // respuesta de trit_data
let tab=store.get(TABK)||'',view='home',PL=null,menuAbierto=false;
let DS={mes:''};const CACHE={};   // dashboard
let repF='',PAROSEL=null;         // fecha del Reporte del día · paro que se va a terminar
const can=p=>!!D&&D.perms.includes(p);
const PLANTAS=()=>D.plantas;
const plantaDe=n=>D.plantas.find(p=>p.n===n)||null;
/* Una planta opera en una fecha si ya empezó («Desde», cribas nuevas) y está «Operando» (o su estado de paro empezó después de esa fecha) */
/* 4-dic: la capacidad cuenta aunque la planta esté en reparación (capacidad sin aprovechar); deja de contar si queda «Fuera de servicio» */
const operaEn=(p,f)=>!!p&&(!p.desde||f>=p.desde)&&(!/fuera|inactiv|traslad|baja|apoyo/i.test(p.est)||(!!p.estD&&f<p.estD));
/* ¿Se le exige reporte? Solo si estaba operando ese día */
const reportaEn=(p,f)=>!!p&&(!p.desde||f>=p.desde)&&(p.est==='Operando'||(!!p.estD&&f<p.estD));
const prodsDe=pl=>D.prods.filter(x=>!x.pls||x.pls.split(',').map(s=>s.trim()).includes(pl));
/* «Apoyo» (6-dic): la planta trabaja y reporta, pero su capacidad no entra en la meta (T-02 mientras opera la Metso) */
const activa=p=>p.est==='Operando'||/apoyo/i.test(p.est);
const operando=()=>D.plantas.filter(p=>activa(p)&&(!p.desde||D.hoy>=p.desde));
const corto=n=>String(n); // 6-dic: siempre el nombre completo de la planta (Diego)
const sitios=()=>[...new Set(D.plantas.map(p=>p.ub||'San Jorge'))].join(' y ');
const enPlanta=(pl,sel)=>!sel||pl===sel;
const prodN=id=>(D.prods.find(p=>p.id===id)||{n:id}).n;
const PCOL={'T-02 Telsmith':['#eb6834','#d95926'],'T-03 Metso':['#2a78d6','#3987e5'],'Criba San Jorge':['#1baf7a','#199e70'],'Criba Santa Elena':['#8a5cd0','#a07ae6']};
const colPl=n=>(PCOL[n]||['#F49A29','#F49A29'])[temaActual()==='dark'?1:0];

const IC={reg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="2.5"></rect><path d="M12 8v8M8 12h8"></path></svg>',
 rep:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="2"></rect><path d="M8 8h8M8 12h8M8 16h5"></path></svg>',
 dash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V11M10 20V5M16 20v-7M21 20H3"></path></svg>',
 bd:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="8" ry="3"></ellipse><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"></path></svg>',
 turno:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 20l6-9 4 5 3-4 7 8z"></path><path d="M14 4h6M17 1v6"></path></svg>',
 paro:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"></path><path d="M12 9v4M12 17h.01"></path></svg>',
 diesel:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V5a2 2 0 012-2h6a2 2 0 012 2v16M3 21h12M6 8h6M14 10h2a2 2 0 012 2v5a1.5 1.5 0 003 0V9l-3-3"></path></svg>',
 ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"></path></svg>',
 moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"></path></svg>',
 home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"></path><path d="M5 10v10h14V10"></path></svg>',
 bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.7 21a2 2 0 01-3.4 0"></path></svg>',
 tolva:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18l-6 8v6l-6 3v-9z"></path></svg>',
 out:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"></path></svg>'};
const bz=(l,bg,c)=>`<span class="bz" style="background:${bg};color:${c}" aria-hidden="true">${l}</span>`;

/* ===================== Turnos (misma regla que Trituracion.gs) ===================== */
/* Turnos vigentes de una planta en una fecha: el grupo con la fecha «Desde» más reciente entre los de esa planta y los generales */
/* 4-dic: «Días del mes» (1-15 / 16-31) y «Desde» de la planta, igual que Trituracion.gs */
const enDiasMes=(dm,f)=>{const m=String(dm||'').match(/(\d+)\s*-\s*(\d+)/);if(!m)return true;const d=+f.slice(8,10);return d>=+m[1]&&d<=+m[2]};
function turnosDe(planta,fecha){const p=plantaDe(planta);if(p&&p.desde&&fecha<p.desde)return[];
  const propia=D.turnos.some(x=>x.pl===planta&&x.d<=fecha);
  const b=D.turnos.filter(x=>(propia?x.pl===planta:!x.pl)&&x.d<=fecha&&enDiasMes(x.dm,fecha));if(!b.length)return[];const d=b.reduce((m,x)=>x.d>m?x.d:m,'');return b.filter(x=>x.d===d).slice().sort((a,b)=>minOf(a.i)-minOf(b.i))}
/* Capacidad instalada = m³/h de la planta × horas de sus turnos del día (solo días hábiles y con la planta operando) */
const hProg=(pl,f)=>{const p=plantaDe(pl);if(!p||!habil(f)||!operaEn(p,f))return 0;return turnosDe(pl,f).reduce((s,t)=>s+largo(t.i,t.f),0)/60};
const capInstDia=(pl,f)=>{const p=plantaDe(pl);return p?p.cap*hProg(pl,f):0};
/* 11-dic: meta fija del mes (Config «Meta mensual», 26,500 m³). Se reparte por día, planta y turno en proporción a la capacidad programada
   (m³/h × horas de los turnos, solo días hábiles). Con meta 0 la meta es la capacidad instalada. */
function capInstMes(ym){const c=D._capM||(D._capM={});if(c[ym]===undefined){let s=0;for(let d=ym+'-01';d<=finMes(ym);d=addD(d,1))D.plantas.forEach(p=>{s+=capInstDia(p.n,d)});c[ym]=s}return c[ym]}
function kMeta(f){const m=Number(D.cfg.meta)||0;if(!(m>0))return 1;const c=capInstMes(f.slice(0,7));return c?m/c:0}
const metaFija=()=>Number(D.cfg.meta)>0;
const capDia=(pl,f)=>capInstDia(pl,f)*kMeta(f);
const capTurno=(pl,t,f)=>{const p=plantaDe(pl);return p?p.cap*largo(t.i,t.f)/60*kMeta(f):0};
/* Meta por producto: la meta de cada planta × su % en la hoja «Mezcla» (sin mezcla: partes iguales entre sus productos) */
function pctMezcla(pl,id){const ms=(D.mezcla||[]).filter(x=>x.pl===pl),t=suma(ms,'pct');if(t>0){const r=ms.find(x=>x.id===id);return r?r.pct/t:0}
  const ps=prodsDe(pl);return ps.some(x=>x.id===id)?1/ps.length:0}
function metaProd(id,f0,f1,sel){let s=0;D.plantas.forEach(p=>{if(!enPlanta(p.n,sel))return;const k=pctMezcla(p.n,id);if(k)s+=capRango(f0,f1,p.n)*k});return s}
/* 11-dic: siempre se puede registrar fuera del horario programado (día sin turno, quincena sin turno u horas extra). No suma a la meta. */
const EXTRA='Fuera de horario',TEXTRA={t:EXTRA,i:'00:00',f:'00:00',extra:true};
const turnosReg=(pl,f)=>turnosDe(pl,f).concat([TEXTRA]);
const turnoInfo=(pl,f,tn)=>tn===EXTRA?TEXTRA:turnosDe(pl,f).find(t=>t.t===tn);
function capRango(f0,f1,sel){let s=0;for(let d=f0;d<=f1;d=addD(d,1))D.plantas.forEach(p=>{if(enPlanta(p.n,sel))s+=capDia(p.n,d)});return s}
/* Turno al que pertenece la hora actual (un turno que cruza la medianoche pertenece al día en que empezó) */
function turnoAhora(planta){const f=D.hoy,m=minOf(D.ahora);
  for(const t of turnosDe(planta,f)){const r=(m-minOf(t.i)+1440)%1440;if(r<largo(t.i,t.f)&&!(minOf(t.i)>minOf(t.f)&&m<minOf(t.f)))return{fecha:f,t}}
  const ay=addD(f,-1);for(const t of turnosDe(planta,ay))if(minOf(t.i)>minOf(t.f)&&m<minOf(t.f))return{fecha:ay,t};
  return null}
/* El turno más reciente que ya terminó (para proponer qué reportar) */
function ultimoTurnoTerminado(planta){const ahora=D.hoy+' '+D.ahora,lista=[];
  for(let k=-3;k<=0;k++){const f=addD(D.hoy,k);turnosDe(planta,f).forEach(t=>{const fin=minOf(t.i)>minOf(t.f)?addD(f,1)+' '+t.f:f+' '+t.f;if(fin<=ahora)lista.push({fecha:f,t,fin})})}
  return lista.sort((a,b)=>a.fin<b.fin?-1:1).pop()||null}
const paroAbierto=pl=>D.paros.find(p=>p.est==='Abierto'&&p.pl===pl);
const habil=f=>{if((D.cfg.feriados||[]).includes(f))return false;const dw=dOf(f).getDay(),s=String(D.cfg.dias||'Lun-Sáb').toLowerCase();if(/lun-vie/.test(s))return dw>=1&&dw<=5;if(/lun-dom|todos/.test(s))return true;return dw>=1&&dw<=6};
function diasHabiles(f0,f1){let n=0;for(let d=f0;d<=f1;d=addD(d,1))if(habil(d))n++;return n}
const equilDia=f=>{const ym=f.slice(0,7);return D.cfg.equil/Math.max(1,diasHabiles(ym+'-01',finMes(ym)))};
const suma=(a,k)=>a.reduce((s,x)=>s+(Number(x[k])||0),0);
const relPill=r=>`<span class="pill ${r>=.95?'ok':r>=.8?'warn':'bad'}">${Math.round(r*100)}% de la meta</span>`;
const tipoCorto=t=>t==='Mecánica · equipo de trituración'?'Mecánica · trituración':t==='Mecánica · equipo amarillo'?'Mecánica · equipo amarillo':t;

/* ===================== Armazón (igual que Bloques y Prefabricados) ===================== */
function tabs(){const t=[];if(can('prod')||can('paro'))t.push(['registro','Registro','reg']);if(can('rep'))t.push(['rep','Reporte del día','rep']);if(can('dash'))t.push(['dash','Dashboard','dash']);if(can('bd'))t.push(['bd','Bases de datos','bd']);return t}
function menuFijo(){return escritorio()&&store.get(MFIJO)!==false}
function negociosMenu(){const n=Object.assign({},S.negocios||{}),out=[];
  if(n.bloques||S.rol)out.push({id:'bloques',nom:'Bloques',l:'B',bg:'#F9D600',c:'#12130F',ir:()=>{store.set(MOD,'bloques');location.href='./'}});
  if(n.prefabricados)out.push({id:'prefabricados',nom:'Prefabricados',l:'P',bg:'#12130F',c:'#F9D600',ir:()=>{location.href='prefabricados.html'}});
  out.push({id:'trituracion',nom:'Trituración',l:'T',bg:'#F49A29',c:'#12130F',cur:true});
  if(n.concreto)out.push({id:'concreto',nom:'Concreto',l:'C',bg:'#A0A19F',c:'#12130F',ir:()=>{location.href='concreto.html'}});
  if(S.ruta)out.push({id:'ruta',nom:'Despachos',l:'D',bg:'#F49A29',c:'#12130F',ir:()=>{location.href='ruta.html'}});
  return out}
/* Reloj en vivo (hora de Honduras): la app puede quedar abierta horas, así que «ahora» no puede ser la hora en que se cargaron los datos */
function tic(){if(!D)return;try{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Tegucigalpa',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).reduce((o,x)=>(o[x.type]=x.value,o),{});
  const h=p.year+'-'+p.month+'-'+p.day,a=p.hour+':'+p.minute;if(h>=D.hoy){D.hoy=h;D.ahora=a}}catch(e){}}
function render(){tic();
  const T=tabs();if(!T.length){$('#app').innerHTML='<div class="empty">Su usuario no tiene secciones en Trituración.</div>';return}
  if(!T.find(x=>x[0]===tab))tab=T[0][0];store.set(TABK,tab);
  const secc=T.find(x=>x[0]===tab)[1],negs=negociosMenu(),fijo=menuFijo(),varios=negs.length>1;
  const chip=`<button class="mchip ${varios?'sel':''}" data-mchip style="--mc:#F49A29;--mci:#12130F" aria-label="Negocio actual: Trituración${varios?'. Cambiar de negocio':''}">${bz('T','#F49A29','#12130F')}Trituración${varios?' ▾':''}</button>`;
  const grupo=D.yo&&D.rol==='LIDER'?'Trituración · '+sitios():(ROLNOM[D.rol]||D.rol)+' · '+sitios();
  document.documentElement.classList.toggle('mnu-fijo',fijo);
  $('#app').innerHTML=`<header class="top" style="--mc:#F49A29"><div class="in wrap"><button class="hb" id="hb" aria-label="Abrir menú" aria-controls="mnu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"></path></svg></button><img src="${LOGO_D}" alt="Duracreto"><div class="brand"><b>Duracreto 360</b><span>Plataforma de operaciones</span></div><div class="crumb-d">${chip}<span aria-hidden="true">›</span><b>${secc}</b></div><div class="who"><b>${esc(grupo)}</b>${esc(S.nombre||'')}</div><span class="ini" aria-hidden="true" style="background:#F49A29">${esc(String(S.nombre||'?').trim()[0]||'?')}</span><button class="thm ref" id="refb" aria-label="Actualizar" title="Actualizar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 11-2.34-5.66"></path><path d="M20 4v5h-5"></path></svg></button></div>
  <div class="crumb"><div class="in2 wrap">${chip}<span aria-hidden="true">›</span><b>${secc}</b></div></div></header>
  <div class="mnu" id="mnu" ${fijo||menuAbierto?'':'hidden'}><div class="mnu-sh" data-mclose></div><nav class="mnu-p" aria-label="Menú">
   <div class="mnu-h" style="--mc:#F49A29"><div><b>${esc(S.nombre||'')}</b><span>${esc(S.cargo||ROLNOM[D.rol]||'')}</span></div><button class="mnu-x" data-mclose aria-label="Cerrar menú" title="Cerrar menú">×</button></div>
   <div class="mnu-b">${varios?`<div class="mnu-lb">Negocio</div><button class="neg-cur" id="negCur" aria-expanded="false" aria-controls="negList">${bz('T','#F49A29','#12130F')}<span><b>Trituración</b><small>Cambiar de negocio</small></span><span class="chev" aria-hidden="true">▾</span></button>
   <div class="neg-list" id="negList" hidden>${negs.map((m,i)=>`<button class="neg-opt ${m.cur?'on':''} ${m.prox?'px':''}" data-neg="${i}" ${m.cur?'aria-current="true"':''}>${bz(m.l,m.bg,m.c)}<span><b>${m.nom}</b><small>${m.cur?'Está aquí':m.prox?'En construcción':'Abrir'}</small></span>${m.cur?'<span class="chk">✓</span>':m.prox?'<span class="prox">Próximamente</span>':''}</button>`).join('')}</div>`:''}
   <div class="mnu-lb">Secciones de Trituración</div>
   ${T.map(([id,n,ic])=>`<button class="mi" data-tab="${id}" ${id===tab?'aria-current="page"':''}>${IC[ic]}<span>${n}</span></button>`).join('')}
   <div class="mnu-sep"></div>
   <button class="mi" id="mThm" role="switch" aria-checked="${temaActual()==='dark'}">${IC.moon}<span>Modo oscuro</span><span class="sw ${temaActual()==='dark'?'on':''}" aria-hidden="true"></span></button>
   <button class="mi" id="mHome">${IC.home}<span>Inicio de Duracreto 360</span></button>
   <button class="mi out" id="mOut">${IC.out}<span>Cerrar sesión</span></button><div class="mnu-f">Duracreto 360 · Trituración de agregados</div></div></nav></div>
  <main class="wrap" id="main"></main>`;
  document.documentElement.style.setProperty('--hh',$('header.top').offsetHeight+'px');
  conectarMenu();
  ({registro:renderRegistro,rep:renderRep,dash:renderDash,bd:renderBD})[tab]();
  if(menuAbierto&&!escritorio())document.body.style.overflow='hidden';else{document.body.style.overflow='';window.scrollTo(0,0)}
}
function abrirMenu(si){if(escritorio()){store.set(MFIJO,si);menuAbierto=false;render();return}menuAbierto=si;$('#mnu').hidden=!si;document.body.style.overflow=si?'hidden':''}
function conectarMenu(){
  $('#hb').onclick=()=>abrirMenu(escritorio()?!menuFijo():true);
  document.querySelectorAll('[data-mclose]').forEach(b=>b.onclick=()=>abrirMenu(false));
  const negs=negociosMenu();
  if($('#negCur')){
    document.querySelectorAll('[data-mchip]').forEach(c=>c.onclick=()=>{if(escritorio()&&!menuFijo())store.set(MFIJO,true);menuAbierto=!escritorio();render();$('#negList').hidden=false;$('#negCur').setAttribute('aria-expanded','true')});
    $('#negCur').onclick=()=>{const l=$('#negList');l.hidden=!l.hidden;$('#negCur').setAttribute('aria-expanded',String(!l.hidden))};
    document.querySelectorAll('[data-neg]').forEach(b=>b.onclick=()=>{const m=negs[Number(b.dataset.neg)];if(m.cur){$('#negList').hidden=true;return}if(m.prox){toast(m.nom+' está en construcción.');return}m.ir()});
  }
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{menuAbierto=false;tab=b.dataset.tab;view='home';render()});
  $('#mThm').onclick=()=>{store.set(THM,temaActual()==='dark'?'light':'dark');aplicarTema();render()};
  $('#mHome').onclick=()=>{location.href='./'};
  $('#mOut').onclick=()=>{api('logout').catch(()=>{});store.del(SS);store.del(CK);location.replace('./')};
  $('#refb').onclick=async()=>{if(view!=='home'&&!confirm('Se borrará lo que lleva escrito en el formulario. ¿Actualizar?'))return;procesarCola();$('#refb').classList.add('spin');try{await recargar()}catch(e){toast(e.message)}view='home';render()};
}
let _esc=escritorio();addEventListener('resize',()=>{clearTimeout(window._rt);window._rt=setTimeout(()=>{if(!D||escritorio()===_esc)return;_esc=escritorio();menuAbierto=false;if(view==='home')render();else document.documentElement.classList.toggle('mnu-fijo',menuFijo())},200)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&menuAbierto&&!escritorio())abrirMenu(false)});

const plantaSel=()=>`<div class="plsel" role="group" aria-label="Planta">${D.plantas.map(p=>`<button class="${PL===p.n?'on':''}" data-pl="${esc(p.n)}" title="${esc(p.n)}">${esc(corto(p.n))}</button>`).join('')}<button class="${PL===''?'on':''}" data-pl="">Todas</button></div>`;
function conectarPlanta(fn){document.querySelectorAll('[data-pl]').forEach(b=>b.onclick=()=>{PL=b.dataset.pl;store.set(PLK,PL);fn()})}
const plTxt=()=>PL||'Todas las plantas';
const estPlanta=p=>{const a=D&&paroAbierto(p.n);if(a)return`<span class="pill parado"><i></i>En paro desde las ${h12(a.i)}${a.f!==D.hoy?' del '+dm(a.f):''}</span>`;
  return p.est==='Operando'?'<span class="pill ok">Operando</span>':`<span class="pill ${/apoyo/i.test(p.est)?'blue':'bad'}">${esc(p.est)}${p.estD?' desde '+dm(p.estD):''}</span>`};

/* ===================== Envío en segundo plano =====================
 * Al tocar Guardar el registro entra a una cola en el teléfono, se ve al instante y se envía solo (con reintentos si no hay señal).
 * El servidor no duplica: cada registro lleva «cid». Lo pendiente se vuelve a aplicar encima de cada actualización hasta que llega. */
const QK='dc_trit_cola_v1';
let COLA=(store.get(QK)||[]).filter(x=>S&&x.u===S.u),ENVIANDO=false,FALLOS=[];
const nuevoCid=()=>'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function guardarCola(){store.set(QK,COLA)}
function encolar(accion,rec,desc){rec.cid=rec.cid||nuevoCid();const it={cid:rec.cid,accion,rec,desc,u:S.u,t:Date.now()};COLA.push(it);guardarCola();aplicar(it);pintarCola();setTimeout(procesarCola,50);return rec.cid}
async function procesarCola(){if(ENVIANDO||!COLA.length)return;ENVIANDO=true;pintarCola();let hubo=false;
  try{while(COLA.length){const it=COLA[0];let j;
    try{j=await api(it.accion,{rec:it.rec})}catch(e){if(e.message==='sesion')return;it.n=(it.n||0)+1;guardarCola();break}
    COLA.shift();guardarCola();hubo=true;
    if(!j.ok){FALLOS.push({desc:it.desc,error:j.error||'Error',t:Date.now()});toast('No se guardó '+it.desc+': '+(j.error||'error'))}}}
  finally{ENVIANDO=false;pintarCola()}
  if(hubo)refrescoFondo()}
setInterval(()=>{if(COLA.length)procesarCola()},20000);addEventListener('online',()=>procesarCola());
function pintarCola(){let el=$('#colaDc');if(!el){el=document.createElement('button');el.id='colaDc';el.className='cola';el.onclick=()=>{procesarCola();toast(COLA.length?'Enviando '+COLA.length+' registro'+(COLA.length>1?'s':'')+'…':'Todo enviado')};document.body.appendChild(el)}
  el.hidden=!COLA.length;el.innerHTML=COLA.length?`<span class="dot ${ENVIANDO?'spin':''}"></span>${ENVIANDO?'Guardando':'Pendiente'} ${COLA.length} registro${COLA.length>1?'s':''}${!ENVIANDO&&COLA[0].n?' · sin señal, se reintenta solo':''}`:''}
const plN=n=>plantaDe(n)||{cubA:3,cubC:3};
const causaDe=id=>D.causas.find(c=>c.id===id);
/* Efecto local de cada registro (lo mismo que hará el servidor, para verlo al instante) */
function aplicar(it){if(!D)return;const r=it.rec;
  if(it.accion==='trit_carga'){if(D.alim.some(x=>x.cid===r.cid))return;const l=rel(r.fin,(turnoInfo(r.planta,r.fecha,r.turno)||{i:r.ini}).i)-rel(r.ini,(turnoInfo(r.planta,r.fecha,r.turno)||{i:r.ini}).i);
    D.alim.push({id:r.cid,cid:r.cid,f:r.fecha,pl:r.planta,t:r.turno,i:r.ini,fin:r.fin,min:l,cub:Number(r.cubetas),m3:Number(r.cubetas)*(Number(r.cubeta)||plN(r.planta).cubA),op:r.operador,u:S.u,n:S.nombre,pend:true})}
  else if(it.accion==='trit_sol'){const x=(D.sol||[]).find(s=>s.id===r.id);if(!x)return;const cb=Number(r.cubeta)||3;Object.assign(x,{est:'Respondida',cub:Number(r.cubetas),cb});
    D.alim=D.alim.filter(a=>a.cid!=='SOL-'+r.id);D.alim.push({id:r.cid,cid:'SOL-'+r.id,f:x.f,pl:x.pl,t:x.t||EXTRA,i:'00:00',fin:'00:00',min:0,cub:Number(r.cubetas),m3:Number(r.cubetas)*cb,op:'Confirmado por '+S.nombre,u:S.u,n:S.nombre,pend:true})}
  else if(it.accion==='trit_carga_quitar'){D.alim=D.alim.filter(x=>x.id!==r.id&&x.cid!==r.id)}
  else if(it.accion==='trit_prod'){if(D.rep.some(x=>x.cid===r.cid))return;const c=Number(r.cubeta)||plN(r.planta).cubC;
    const tn=r.turno||'Día',old=D.rep.filter(x=>x.f===r.fecha&&x.pl===r.planta&&(x.t===tn||x.o==='Sheet')).map(x=>x.r);D.rep=D.rep.filter(x=>!old.includes(x.r));D.prod=D.prod.filter(x=>!old.includes(x.r));
    const its=r.items.map(i=>({r:r.cid,f:r.fecha,pl:r.planta,t:tn,id:i.id,c:i.cub!==undefined?Number(i.cub):null,q:i.cub!==undefined?Number(i.cub)*c:Number(i.m3)}));
    D.prod.push(...its);D.rep.push({r:r.cid,cid:r.cid,f:r.fecha,pl:r.planta,t:tn,o:'App',op:r.operador,n:S.nombre,m3:suma(its,'q'),obs:r.obs||'',pend:true})}
  else if(it.accion==='trit_paro'){if(D.paros.some(x=>x.cid===r.cid))return;const c=causaDe(r.causa);
    D.paros.push({id:r.cid,cid:r.cid,f:r.fecha,pl:r.planta,t:(turnoEn(r.planta,r.fecha,r.ini)||{t:''}).t,tp:c?c.tp:'',c:c?c.n:'',e:r.equipo||'',i:r.ini,fin:'',m:0,tx:r.texto||'',n:S.nombre,est:'Abierto',o:'Aviso',pend:true})}
  else if(it.accion==='trit_paro_det'){const p=paroRef(r.ref);if(!p)return;const c=causaDe(r.causa);if(c){p.c=c.n;p.tp=c.tp}if(r.equipo)p.e=r.equipo;if(r.texto)p.tx=r.texto}
  else if(it.accion==='trit_cerrar'){const p=paroRef(r.ref);if(!p)return;const c=causaDe(r.causa);Object.assign(p,{f:r.fecha,i:r.ini,fin:r.fin,ff:r.fechaFin,m:minEntre(r.fecha,r.ini,r.fechaFin,r.fin),est:'Cerrado',e:r.equipo||p.e,tx:r.texto||p.tx},c?{c:c.n,tp:c.tp}:{})}
  else if(it.accion==='trit_paro_rep'){if(D.paros.some(x=>x.cid===r.cid))return;const c=causaDe(r.causa),ff=minOf(r.fin)>minOf(r.ini)?r.fecha:addD(r.fecha,1);
    D.paros.push({id:r.cid,cid:r.cid,f:r.fecha,pl:r.planta,t:(turnoEn(r.planta,r.fecha,r.ini)||{t:''}).t,tp:c.tp,c:c.n,e:r.equipo||'',i:r.ini,fin:r.fin,ff,m:minEntre(r.fecha,r.ini,ff,r.fin),tx:r.texto||'',n:S.nombre,est:'Cerrado',o:'Reportado',pend:true})}}
function aplicarCola(){COLA.forEach(aplicar)}
/* Fecha de calendario en que empezó un paro (un paro del Turno 2 después de medianoche pertenece al turno del día anterior) */
function fechaReal(x){const t=turnosDe(x.pl,x.f).find(t=>t.t===x.t);return t&&minOf(t.i)>minOf(t.f)&&minOf(x.i)<minOf(t.i)?addD(x.f,1):x.f}
const paroRef=ref=>D.paros.find(p=>p.id===ref||(p.cid&&p.cid===ref));
const minEntre=(f0,i,f1,f)=>Math.round((dOf(f1)-dOf(f0))/864e5)*1440+minOf(f)-minOf(i);
/* Turno al que pertenece una hora de una fecha */
function turnoEn(planta,fecha,hm){const m=minOf(hm);for(const t of turnosDe(planta,fecha)){const r=(m-minOf(t.i)+1440)%1440;if(r<largo(t.i,t.f)&&!(minOf(t.i)>minOf(t.f)&&m<minOf(t.f)))return t}return turnosDe(planta,fecha)[0]||null}

/* ===================== Hora en formato de 12 horas: se escribe la hora (teclado numérico) y se toca a. m. o p. m.
   Se ve como el campo de hora de Bloques, pero no depende del reloj de 24 h del teléfono. ===================== */
const p2=n=>String(n).padStart(2,'0');
function hm12(hm){const v=minOf(hm);if(isNaN(v))return{t:'',ap:''};const h=Math.floor(v/60);return{t:(h%12||12)+':'+p2(v%60),ap:h<12?'am':'pm'}}
function horaCtl(id,hm,lbl){const x=hm12(hm),ap=x.ap||(Number(D.ahora.slice(0,2))<12?'am':'pm');
  return`<div class="hbox" id="${id}" data-ap="${ap}"><input type="text" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="--:--" value="${x.t}" aria-label="${esc(lbl||'Hora')}">
   <span class="apsel" role="group" aria-label="a. m. o p. m."><button type="button" data-ap="am" aria-pressed="${ap==='am'}">a. m.</button><button type="button" data-ap="pm" aria-pressed="${ap==='pm'}">p. m.</button></span></div>`}
function leerHora(id){const c=$('#'+id);if(!c)return'';const m=c.querySelector('input').value.trim().match(/^(\d{1,2}):?(\d{2})$/);if(!m)return'';
  const h=Number(m[1]),mm=Number(m[2]);if(h<1||h>12||mm>59)return'';return p2(h%12+(c.dataset.ap==='pm'?12:0))+':'+p2(mm)}
function ponerHora(id,hm){const c=$('#'+id);if(!c||!hm)return;const x=hm12(hm);c.querySelector('input').value=x.t;marcarAp(c,x.ap)}
function marcarAp(c,ap){c.dataset.ap=ap;c.querySelectorAll('[data-ap]').forEach(b=>b.tagName==='BUTTON'&&b.setAttribute('aria-pressed',String(b.dataset.ap===ap)))}
/* Mientras escribe: «730» → «7:30», «1015» → «10:15»; al salir completa «7» → «7:00» */
function formatoHora(i,final){let d=i.value.replace(/\D/g,'').slice(0,4);
  if(final&&d.length&&d.length<=2)d=d+'00';
  i.value=d.length>=3?d.slice(0,d.length-2)+':'+d.slice(-2):d}
const alCambiarHora=(id,fn)=>{const c=$('#'+id);if(!c)return;const i=c.querySelector('input');
  i.addEventListener('input',()=>{formatoHora(i,false);fn&&fn()});i.addEventListener('blur',()=>{formatoHora(i,true);c.classList.toggle('bad',!!i.value&&!leerHora(id));fn&&fn()});
  i.addEventListener('focus',()=>i.select());
  c.querySelectorAll('button[data-ap]').forEach(b=>b.onclick=()=>{marcarAp(c,b.dataset.ap);fn&&fn()})};
const ahoraRedondo=()=>{const m=minOf(D.ahora);return hmOf(m-m%5)};

/* ===================== Registro ===================== */
function renderRegistro(){
  if(view==='carga')return formCarga();if(view==='prodq')return formProdDia();if(view==='prod')return formProd();if(view==='paro')return formParoRep();if(view==='cerrar')return formCerrar();
  const h=Number(D.ahora.slice(0,2)),ay=diaAnteriorHabil();
  const avisos=[];
  if(can('prod'))operando().forEach(p=>{
    turnosSinProd(p.n).forEach(x=>avisos.push(`Falta la producción del ${esc(x.t)} del ${diaN(x.f)} ${dmy(x.f)} · ${esc(corto(p.n))}.`));
    const ta=p.mi?turnoAhora(p.n):null;if(ta){const cs=D.alim.filter(a=>a.f===ta.fecha&&a.pl===p.n&&a.t===ta.t.t),ult=cs.reduce((m,a)=>Math.max(m,rel(a.fin,ta.t.i)),-1),ya=rel(D.ahora,ta.t.i);
      if(ult>=0&&ya-ult>75)avisos.push(`${esc(corto(p.n))} · ${esc(ta.t.t)}: la última carga a tolva llega hasta las ${h12(hmOf(minOf(ta.t.i)+ult))}.`);
      else if(ult<0&&ya>(ta.t.prev?D.cfg.prevMax:0)+60)avisos.push(`${esc(corto(p.n))} · ${esc(ta.t.t)}: todavía no hay carga a tolva en este turno.`)}});
  const hoyCargas=D.alim.filter(a=>a.f>=addD(D.hoy,-1)).sort((a,b)=>(b.f+b.t+String(rel(b.i,'00:00')).padStart(5,'0')).localeCompare(a.f+a.t+String(rel(a.i,'00:00')).padStart(5,'0'))).slice(0,6);
  $('#main').innerHTML=`<div class="col"><div class="hello"><h2>${h<12?'Buenos días':h<18?'Buenas tardes':'Buenas noches'}, ${esc(String(S.nombre||'').split(/\s+/)[0])}</h2>
   <p>Trituración ${esc(sitios())} · ${diaN(D.hoy)} ${dmy(D.hoy)} · ${h12(D.ahora)}</p></div>
   ${FALLOS.map((f,i)=>`<div class="warnbox bad">No se guardó ${esc(f.desc)}: ${esc(f.error)} <button class="lnk" data-xf="${i}">Entendido</button></div>`).join('')}
   ${solHTML()}${avisos.map(a=>`<div class="warnbox">${a}</div>`).join('')}
   <div class="pstate">${D.plantas.map(p=>{const a=paroAbierto(p.n),ta=activa(p)?turnoAhora(p.n):null;
     return`<div class="pst ${a?'bad':''}" style="--pc:${colPl(p.n)}"><div class="h"><b>${esc(p.n)}</b>${a?'<span class="pill parado"><i></i>En paro</span>':estPlanta(p)}</div>
      <span class="note">${a?`${a.c?esc(a.c):'Causa por definir'}${a.e?' · '+esc(a.e):''} · desde las ${h12(a.i)}${a.f!==D.hoy?' del '+dm(a.f):''} · avisó ${esc(String(a.n).split(' ')[0])}`:ta?`${esc(ta.t.t)} · ${h12(ta.t.i)} a ${h12(ta.t.f)}`:p.est==='Operando'?'Fuera de turno':'No se reporta mientras esté en reparación'}</span>
      ${can('paro')?(a?`<button class="btn small dark" data-cerrar="${esc(a.id)}">Terminar paro</button>`:activa(p)?`<button class="bell" data-bell="${esc(p.n)}" aria-label="Avisar paro en ${esc(p.n)}">${IC.bell}<span>Avisar paro</span></button>`:''):''}</div>`}).join('')}</div>
   <div class="tiles">
    ${can('prod')&&D.plantas.some(p=>p.mi&&activa(p))?`<button class="tile t1" data-f="carga"><div class="ic">${IC.tolva}</div><div><b>Carga a tolva</b><span>Cubetas de material integral, cada hora (trituradoras)</span></div></button>`:''}
    ${can('prod')?`<button class="tile t5" data-f="prodq"><div class="ic">${IC.turno}</div><div><b>Producción</b><span>Producto terminado por pila, al terminar cada turno</span></div></button>`:''}
    ${can('paro')?`<button class="tile t4" data-f="paro"><div class="ic">${IC.paro}</div><div><b>Reportar paro</b><span>Un paro que ya pasó: inicio, fin y causa</span></div></button>`:''}
    <div class="tile t3 prox-t" aria-disabled="true"><div class="ic">${IC.diesel}</div><div><b>Diésel</b><span>Despachos del camión cisterna por equipo</span></div><span class="prox">Próximamente</span></div>
   </div>
   <div class="recent"><h3>Últimas cargas a tolva</h3><ul>${hoyCargas.length?hoyCargas.map(a=>`<li><span>${dm(a.f)} · ${corto(a.pl)} · ${h12(a.i)} a ${h12(a.fin)}<br><span class="note">${esc(a.op)}${a.pend?' · enviando…':''}</span></span><b class="num">${fmt(a.cub)} cub.</b></li>`).join(''):'<li><span>Todavía no hay cargas en la app.</span></li>'}</ul></div></div>`;
  document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{view=b.dataset.f;F=null;render()});
  document.querySelectorAll('[data-cerrar]').forEach(b=>b.onclick=()=>{PAROSEL=b.dataset.cerrar;view='cerrar';render()});
  document.querySelectorAll('[data-bell]').forEach(b=>b.onclick=()=>campana(b.dataset.bell));
  document.querySelectorAll('[data-xf]').forEach(b=>b.onclick=()=>{FALLOS.splice(Number(b.dataset.xf),1);render()});
}
/* Turnos ya terminados (ayer y hoy, días hábiles) que todavía no tienen su producción */
function turnosSinProd(pl){const out=[],ahora=D.hoy+' '+D.ahora;[diaAnteriorHabil(),D.hoy].filter(Boolean).forEach(f=>{if(!habil(f)||!reportaEn(plantaDe(pl),f))return;
  const reps=D.rep.filter(r=>r.f===f&&r.pl===pl);if(reps.some(r=>r.t==='Día'||r.o==='Sheet'))return;
  turnosDe(pl,f).forEach(t=>{const fin=(minOf(t.i)>minOf(t.f)?addD(f,1):f)+' '+t.f;if(fin<=ahora&&!reps.some(r=>r.t===t.t))out.push({f,t:t.t})})});return out}
function diaAnteriorHabil(){for(let k=1;k<=7;k++){const f=addD(D.hoy,-k);if(habil(f))return f}return null}
function formHead(t,s){return`<div class="formhead"><button id="back" type="button" aria-label="Volver">←</button><div><h2>${t}</h2><p>${s}</p></div></div>`}
function volver(){view='home';F=null;render()}
function marcarErr(k,msg){const f=document.querySelector(`[data-k="${k}"]`);if(f){f.classList.add('err');f.scrollIntoView({behavior:'smooth',block:'center'})}toast(msg);return false}
document.addEventListener('input',e=>{const f=e.target.closest&&e.target.closest('.field.err');if(f)f.classList.remove('err')});
document.addEventListener('change',e=>{const f=e.target.closest&&e.target.closest('.field.err');if(f)f.classList.remove('err')});
function listo(msg){view='home';F=null;render();toast(msg)}
function choice(id,opts,sel){return`<div class="choice-grid" id="${id}">${opts.map(([v,t,s])=>`<button type="button" class="choice" data-v="${esc(v)}" aria-pressed="${v===sel}">${t}${s?`<small>${s}</small>`:''}</button>`).join('')}</div>`}
function conectarChoice(fn){document.querySelectorAll('.choice-grid').forEach(g=>g.querySelectorAll('.choice').forEach(c=>c.onclick=()=>{g.querySelectorAll('.choice').forEach(x=>x.setAttribute('aria-pressed','false'));c.setAttribute('aria-pressed','true');fn&&fn(g.id,c.dataset.v)}))}
const minFecha=()=>can('todas')?'':addD(D.hoy,-D.cfg.diasLider);
const fechaOk=f=>f&&f<=D.hoy&&(!minFecha()||f>=minFecha());
const causasOpts=sel=>{const g={};D.causas.filter(c=>c.act&&c.tp!=='Preventivo').forEach(c=>(g[c.tp]=g[c.tp]||[]).push(c));
  return`<option value="">Elija la causa…</option>`+Object.keys(g).map(tp=>`<optgroup label="${esc(tipoCorto(tp))}">${g[tp].map(c=>`<option value="${c.id}" ${c.id===sel?'selected':''}>${esc(c.n)}</option>`).join('')}</optgroup>`).join('')};
const causaIdDe=n=>(D.causas.find(c=>c.n===n)||{}).id||'';
const equiposOpts=(pl,sel)=>`<option value="">Sin equipo específico</option>`+D.equipos.filter(e=>!e.pl||e.pl===pl).map(e=>`<option value="${esc(e.id)}" ${e.id===sel?'selected':''}>${esc(e.n)}</option>`).join('');
const yoPersonal=()=>D.personal.find(x=>x.u&&x.u.toLowerCase()===String(S.u).toLowerCase());
const opsOpts=sel=>{const ops=D.personal.slice().sort((a,b)=>(a.p==='Operador de controles'?0:1)-(b.p==='Operador de controles'?0:1));return`<option value="">Elija…</option>${ops.map(x=>`<option ${x.n===sel?'selected':''}>${esc(x.n)}</option>`).join('')}${sel&&!ops.some(x=>x.n===sel)?`<option selected>${esc(sel)}</option>`:''}`};
const plantaDefecto=()=>(operando()[0]||D.plantas[0]).n;

/* ---------- Campana: avisa el paro al instante; la causa es opcional ---------- */
function campana(pl){tic();if(paroAbierto(pl))return toast('Ya hay un paro abierto en '+pl);
  const ini=D.ahora,cid=encolar('trit_paro',{planta:pl,fecha:D.hoy,ini},'el aviso de paro');render();
  const md=$('#modal');md.innerHTML=`<div class="mbox" role="dialog" aria-modal="true" aria-labelledby="mdT"><h3 id="mdT">Paro avisado · ${esc(pl)}</h3>
   <p class="note">Desde las ${h12(ini)}. Ya se avisó al jefe de planta y a la gerencia. Si quiere, diga por qué (también lo puede poner al terminar el paro).</p>
   <div class="field"><label for="bCausa">Causa</label><select class="in-ctl" id="bCausa">${causasOpts('')}</select></div>
   <div class="field"><label for="bTx">Qué pasó <span class="note">(opcional)</span></label><input class="in-ctl" id="bTx" placeholder="Ej.: banda desalineada"></div>
   <div class="btns"><button class="btn ghost" id="bNo">Ahora no</button><button class="btn primary" id="bSi">Listo</button></div></div>`;
  md.hidden=false;const cerrar=()=>{md.hidden=true;md.innerHTML=''};
  $('#bNo').onclick=cerrar;md.onclick=e=>{if(e.target===md)cerrar()};
  $('#bSi').onclick=()=>{const c=$('#bCausa').value,t=$('#bTx').value.trim();if(c||t){encolar('trit_paro_det',{ref:cid,causa:c,texto:t},'la causa del paro');render()}cerrar();toast('Paro avisado')}}

/* ---------- Equipo y tamaño de su cubeta (7-dic): se muestra; si lo cambian, se pide confirmación ---------- */
function eqDefecto(tipo){const p=plantaDe(F.planta)||{};if(tipo==='A'){F.eqN=p.alim||'Equipo de alimentación';F.eqCub=p.cubA||3}else{F.eqN='Cargadora';F.eqCub=p.cubC||3}}
function eqLinea(tipo){return`<div class="eqline" data-k="eq"><div><span class="note">${tipo==='A'?'Equipo que alimenta la tolva':'Equipo que recoge el producto terminado'}</span><b>${esc(F.eqN)}</b> · ${F.eqCub} m³ por cubeta</div>
   <select class="eqsel" id="eqSel" aria-label="Cambiar equipo"><option value="">Cambiar</option>${D.equipos.filter(e=>e.cub>0).map(e=>`<option value="${esc(e.id)}">${esc(e.n)} · ${e.cub} m³</option>`).join('')}</select></div>`}
function conectarEq(re){const s=$('#eqSel');if(!s)return;s.onchange=()=>{const e=D.equipos.find(x=>x.id===s.value);s.value='';if(!e||(e.n===F.eqN&&e.cub===F.eqCub))return;
  if(!confirm(`¿Está seguro de cambiar el equipo?\n\n${F.eqN} (${F.eqCub} m³ por cubeta)\n→ ${e.n} (${e.cub} m³ por cubeta)\n\nCambian los m³ que se calculan con las cubetas de este registro.`))return;F.eqN=e.n;F.eqCub=e.cub;re()}}

/* ---------- Carga a tolva (cada hora) ---------- */
let F=null;
function nuevaCarga(){const pl=(operando().find(p=>p.mi)||D.plantas.find(p=>p.mi)||D.plantas[0]).n,ta=turnoAhora(pl)||{fecha:D.hoy,t:turnosDe(pl,D.hoy)[0]},yo=yoPersonal();
  F={k:'carga',planta:pl,fecha:ta.fecha,turno:ta.t?ta.t.t:'',op:yo?yo.n:'',ini:'',fin:'',finTocado:false,cub:''};eqDefecto('A');sugerirHoras()}
function sugerirHoras(){const t=turnoInfo(F.planta,F.fecha,F.turno);if(!t)return;
  const cs=D.alim.filter(a=>a.f===F.fecha&&a.pl===F.planta&&a.t===F.turno),ult=cs.reduce((m,a)=>Math.max(m,rel(a.fin,t.i)===0?largo(t.i,t.f):rel(a.fin,t.i)),-1);
  const ini=ult>=0?hmOf(minOf(t.i)+ult):t.extra?(F.fecha===D.hoy?hmOf(Math.floor(minOf(D.ahora)/60)*60):'07:00'):t.i;F.ini=ini;F.finTocado=false;F.fin=hmOf(minOf(ini)+60)}
function formCarga(){if(!F||F.k!=='carga')nuevaCarga();
  const p=plantaDe(F.planta),ts=turnosReg(F.planta,F.fecha);if(!ts.find(t=>t.t===F.turno)){F.turno=ts[0].t;sugerirHoras()}
  const t=ts.find(x=>x.t===F.turno),cs=D.alim.filter(a=>a.f===F.fecha&&a.pl===F.planta&&a.t===F.turno).sort((a,b)=>rel(a.i,t?t.i:'00:00')-rel(b.i,t?t.i:'00:00'));
  $('#main').innerHTML=`<div class="col">${formHead('Carga a tolva','Cubetas de material integral que entraron a la tolva')}
   <div class="field" data-k="planta"><span class="lbl">Planta</span>${choice('cPlanta',D.plantas.filter(x=>x.mi).map(x=>[x.n,esc(x.n),activa(x)?esc(x.alim):esc(x.est)]),F.planta)}<span class="hint">Las cribas no llevan carga a tolva: su integral es igual a lo que producen.</span></div>
   <div class="field" data-k="fecha"><label for="fFecha">Fecha en que empezó el turno</label><input class="in-ctl" type="date" id="fFecha" value="${F.fecha}" max="${D.hoy}" ${minFecha()?`min="${minFecha()}"`:''}></div>
   <div class="field" data-k="turno"><span class="lbl">Turno</span>${choice('cTurno',ts.map(x=>[x.t,esc(x.t),x.extra?'Cualquier hora del día':h12(x.i)+' a '+h12(x.f)]),F.turno)}${avisoExtra(ts)}</div>
   <div class="field" data-k="op"><label for="fOp">Operador de controles</label><select class="in-ctl" id="fOp">${opsOpts(F.op)}</select><span class="hint">Si rotaron, elija quién operó la planta en esa hora.</span></div>
   <div class="row2"><div class="field" data-k="ini"><span class="lbl">Desde</span>${horaCtl('hIni',F.ini,'Desde')}</div><div class="field" data-k="fin"><span class="lbl">Hasta</span>${horaCtl('hFin',F.fin,'Hasta')}</div></div>
   <p class="note" style="margin:-6px 0 12px">Se registra cada hora. Si va a escribir varias horas juntas, cambie la hora «Hasta».</p>
   <div class="field" data-k="cub"><label for="fCub">Cubetas descargadas en la tolva</label><div class="uw"><input class="in-ctl big" type="number" inputmode="numeric" min="0" step="1" id="fCub" value="${F.cub}" placeholder="0"><span class="u">cub.</span></div>
    <span class="hint" id="cubH">${F.cub>0?fmt1(F.cub*F.eqCub)+' m³ de integral':''}</span></div>
   ${eqLinea('A')}
   <button class="btn primary" id="ok">Guardar carga</button>
   ${cs.length?`<div class="recent"><h3>Cargas de este turno · ${fmt(suma(cs,'cub'))} cub. · ${fmt1(suma(cs,'m3'))} m³</h3><ul>${cs.map(a=>`<li><span>${h12(a.i)} a ${h12(a.fin)}<br><span class="note">${esc(a.op)}${a.pend?' · enviando…':''}</span></span><span style="display:flex;gap:10px;align-items:center"><b class="num">${fmt(a.cub)} cub.</b>${!a.pend&&(can('todas')||a.u===S.u)?`<button class="lnk" data-q="${esc(a.id)}">Quitar</button>`:''}</span></li>`).join('')}</ul></div>`:''}</div>`;
  $('#back').onclick=volver;
  const leer=()=>{F.op=$('#fOp').value;F.ini=leerHora('hIni');F.fin=leerHora('hFin');F.cub=$('#fCub').value};
  conectarChoice((g,v)=>{leer();if(g==='cPlanta'){F.planta=v;eqDefecto('A');const ta=turnoAhora(v);if(ta){F.fecha=ta.fecha;F.turno=ta.t.t}}else F.turno=v;sugerirHoras();formCarga()});
  conectarEq(()=>{leer();formCarga()});
  $('#fFecha').onchange=()=>{leer();F.fecha=$('#fFecha').value||D.hoy;sugerirHoras();formCarga()};
  alCambiarHora('hIni',()=>{F.ini=leerHora('hIni');if(F.ini&&!F.finTocado){F.fin=hmOf(minOf(F.ini)+60);ponerHora('hFin',F.fin)}});
  alCambiarHora('hFin',()=>{F.finTocado=true;F.fin=leerHora('hFin')});
  $('#fCub').oninput=()=>{const v=Number($('#fCub').value);$('#cubH').textContent=v>0?fmt1(v*F.eqCub)+' m³ de integral':''};
  document.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{if(!confirm('¿Quitar esta carga? Úselo solo si se escribió por error.'))return;leer();encolar('trit_carga_quitar',{id:b.dataset.q},'quitar la carga');formCarga()});
  $('#ok').onclick=()=>{leer();
    if(!fechaOk(F.fecha))return marcarErr('fecha','Revise la fecha');if(!t)return marcarErr('turno','Elija el turno');if(!F.op)return marcarErr('op','Elija quién operó');
    if(!F.ini)return marcarErr('ini','Escriba la hora de inicio');if(!F.fin)return marcarErr('fin','Escriba la hora de fin');
    const a=rel(F.ini,t.i),b=rel(F.fin,t.i)===0?largo(t.i,t.f):rel(F.fin,t.i);
    if(!(b>a))return marcarErr('fin','La hora de fin debe ser después de la de inicio');if(a>=largo(t.i,t.f)||b>largo(t.i,t.f))return marcarErr('ini','Las horas deben estar dentro del '+t.t+' ('+h12(t.i)+' a '+h12(t.f)+')');
    const ch=cs.find(x=>{const xa=rel(x.i,t.i),xb=rel(x.fin,t.i)===0?largo(t.i,t.f):rel(x.fin,t.i);return a<xb&&b>xa});if(ch)return marcarErr('ini','Ya hay una carga de '+h12(ch.i)+' a '+h12(ch.fin));
    if(F.cub===''||!(Number(F.cub)>=0))return marcarErr('cub','Escriba las cubetas');if(Number(F.cub)>500)return marcarErr('cub','Revise las cubetas: el número es demasiado grande');
    encolar('trit_carga',{fecha:F.fecha,planta:F.planta,turno:F.turno,operador:F.op,ini:F.ini,fin:F.fin,cubetas:Number(F.cub),cubeta:F.eqCub,equipo:F.eqN},'la carga de '+h12(F.ini)+' a '+h12(F.fin));
    const sig={planta:F.planta,fecha:F.fecha,turno:F.turno,op:F.op,eqN:F.eqN,eqCub:F.eqCub};F={k:'carga',...sig,cub:''};sugerirHoras();formCarga();toast('Carga guardada')};
}

/* ---------- Producción del día: primero pregunta el día ---------- */
function formProdDia(){const ay=addD(D.hoy,-1);
  $('#main').innerHTML=`<div class="col">${formHead('Producción','¿De qué día es el turno que va a reportar?')}
   <div class="daypick"><button class="choice" data-d="${ay}" aria-pressed="true">Ayer<small>${cap1(diaN(ay))} ${dmy(ay)}</small></button><button class="choice" data-d="${D.hoy}" aria-pressed="false">Hoy<small>${cap1(diaN(D.hoy))} ${dmy(D.hoy)}</small></button></div>
   <div class="field" style="margin-top:14px"><label for="oFecha">Otra fecha</label><input class="in-ctl" type="date" id="oFecha" max="${D.hoy}" ${minFecha()?`min="${minFecha()}"`:''}></div>
   <p class="note">Un turno que cruza la medianoche (7:00 p. m. a 7:00 a. m.) va con el día en que empezó.</p></div>`;
  $('#back').onclick=volver;
  const ir=f=>{if(!fechaOk(f))return toast('Esa fecha no se puede cargar'+(minFecha()?': hasta '+D.cfg.diasLider+' días atrás':''));F={k:'prod',fecha:f};view='prod';render()};
  document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>ir(b.dataset.d));$('#oFecha').onchange=e=>e.target.value&&ir(e.target.value)}
function formProd(){if(!F||F.k!=='prod'){view='prodq';return render()}
  if(!F.planta){const yo=yoPersonal();Object.assign(F,{planta:plantaDefecto(),op:yo?yo.n:'',unidad:store.get(UNK)||'cub',items:{},obs:''});eqDefecto('C');F.turno=turnoProdDefecto();cargarProd()}
  const ts=turnosReg(F.planta,F.fecha);if(!ts.some(t=>t.t===F.turno)){F.turno=turnoProdDefecto();cargarProd()}
  const p=plantaDe(F.planta),prev=D.rep.find(r=>r.f===F.fecha&&r.pl===F.planta&&r.t===F.turno);
  const otros=D.rep.filter(r=>r.f===F.fecha&&r.pl===F.planta&&r.t!==F.turno);
  $('#main').innerHTML=`<div class="col">${formHead(prev?'Corregir producción':'Producción','Producto terminado por pila')}
   <div class="dayline"><span>${cap1(diaN(F.fecha))} <b>${dmy(F.fecha)}</b></span><button class="btn small ghost" id="cambiaDia">Cambiar día</button></div>
   <div class="field"><span class="lbl">Planta</span>${choice('cPlanta',D.plantas.map(x=>[x.n,esc(x.n),activa(x)?'':esc(x.est)]),F.planta)}</div>
   <div class="field" data-k="turno"><span class="lbl">Turno</span>${choice('cTurno',ts.map(x=>{const r=D.rep.find(q=>q.f===F.fecha&&q.pl===F.planta&&q.t===x.t);return[x.t,esc(x.t),(x.extra?'Cualquier hora del día':h12(x.i)+' a '+h12(x.f))+(r?' · ya reportó '+fmt(r.m3)+' m³':'')]}),F.turno)}${avisoExtra(ts)}</div>
   ${prev?`<div class="warnbox">Ya hay producción del ${esc(F.turno)} de ${esc(corto(F.planta))} del ${dmy(F.fecha)} (${fmt(prev.m3)} m³${prev.op&&!/^Sin dato/.test(prev.op)?', '+esc(prev.op):''}). Lo que guarde ahora la reemplaza.</div>`:''}
   ${otros.length?`<p class="note" style="margin:-4px 0 12px">Ese día ya reportó: ${otros.map(r=>`${r.t==='Día'?'sin turno':esc(r.t)} ${fmt(r.m3)} m³${r.op&&!/^Sin dato/.test(r.op)?' ('+esc(r.op)+')':''}`).join(' · ')}. Se suma a lo que guarde ahora.</p>`:''}
   <div class="field" data-k="op"><label for="fOp">Quién reporta</label><select class="in-ctl" id="fOp">${opsOpts(F.op)}</select></div>
   <div class="field"><span class="lbl">¿Cómo lo va a escribir?</span>${choice('cUni',[['cub','En cubetas',F.eqCub+' m³ cada una'],['m3','En m³','']],F.unidad)}</div>
   ${F.unidad==='cub'?eqLinea('C'):''}
   <div class="matgrid">${prodsDe(F.planta).map(x=>`<div class="field"><label for="q_${x.id}">${esc(x.n)}</label><div class="uw"><input class="in-ctl" type="number" inputmode="decimal" min="0" step="any" id="q_${x.id}" data-q="${x.id}" value="${F.items[x.id]!==undefined?F.items[x.id]:''}" placeholder="0"><span class="u">${F.unidad==='cub'?'cub.':'m³'}</span></div></div>`).join('')}</div>
   <div class="summary" id="sumP"></div>
   <div class="field"><label for="fObs">Observación <span class="note">(opcional)</span></label><textarea class="in-ctl" id="fObs" placeholder="Ej.: se cambió la malla para sacar solo arena">${esc(F.obs)}</textarea></div>
   <button class="btn primary" id="ok">${prev?'Guardar corrección':'Guardar producción'}</button></div>`;
  $('#back').onclick=volver;$('#cambiaDia').onclick=()=>{view='prodq';F=null;render()};
  const leer=()=>{F.op=$('#fOp').value;F.obs=$('#fObs').value;prodsDe(F.planta).forEach(x=>{const v=$('#q_'+x.id);if(v.value==='')delete F.items[x.id];else F.items[x.id]=v.value})};
  conectarEq(()=>{leer();formProd()});
  conectarChoice((g,v)=>{leer();if(g==='cPlanta'){F.planta=v;eqDefecto('C');F.turno=turnoProdDefecto();cargarProd()}else if(g==='cTurno'){F.turno=v;cargarProd()}else{convertirUnidad(v)}formProd()});
  const resumen=()=>{leer();const c=F.eqCub,m3=Object.values(F.items).reduce((s,v)=>s+(Number(v)||0),0)*(F.unidad==='cub'?c:1);
    const d=D.dias.find(x=>x.f===F.fecha&&x.pl===F.planta),integ=suma(D.alim.filter(a=>a.f===F.fecha&&a.pl===F.planta),'m3')||(d&&d.int)||0;
    $('#sumP').innerHTML=`<div><span>Producto terminado</span><b class="num">${fmt1(m3)} m³</b></div>${integ?`<div><span>Integral cargado a tolva ese día</span><b class="num">${fmt1(integ)} m³</b></div><div><span>Limo</span><b class="num">${fmt1(integ-m3)} m³ (${Math.round(pct(integ-m3,integ))}%)</b></div>${m3>integ?'<div class="errmsg">El producto terminado es mayor que lo que entró a la tolva: revise.</div>':''}`:''}`};
  document.querySelectorAll('[data-q]').forEach(i=>i.oninput=resumen);resumen();
  $('#ok').onclick=()=>{leer();if(!F.turno)return marcarErr('turno','Elija el turno');if(!F.op)return marcarErr('op','Elija quién reporta');
    const items=Object.keys(F.items).filter(id=>Number(F.items[id])>0).map(id=>F.unidad==='cub'?{id,cub:Number(F.items[id])}:{id,m3:Number(F.items[id])});
    if(!items.length&&!F.obs.trim())return toast('Escriba la producción de al menos un producto');
    const tot=items.reduce((s,i)=>s+(i.cub!==undefined?i.cub*F.eqCub:i.m3),0);
    encolar('trit_prod',{fecha:F.fecha,planta:F.planta,turno:F.turno,operador:F.op,items,obs:F.obs,cubeta:F.unidad==='cub'?F.eqCub:'',equipo:F.unidad==='cub'?F.eqN:''},'la producción del '+F.turno+' del '+dm(F.fecha));
    listo('Producción guardada: '+fmt(tot)+' m³')}}
function avisoExtra(ts){const t=ts.find(x=>x.t===F.turno);if(!t||!t.extra)return'';
  return`<span class="hint">${ts.length===1?'Este día no tiene turno programado para esta planta. ':''}Se guarda como «Fuera de horario»: cuenta en la producción, pero no en la meta.</span>`}
/* Turno por defecto: el que acaba de terminar (o el que está en curso) de ese día; si no, el primero sin producción */
function turnoProdDefecto(){const ts=turnosDe(F.planta,F.fecha);if(!ts.length)return EXTRA;const u=ultimoTurnoTerminado(F.planta);
  if(u&&u.fecha===F.fecha&&!D.rep.some(r=>r.f===F.fecha&&r.pl===F.planta&&r.t===u.t.t))return u.t.t;
  const ta=turnoAhora(F.planta);if(ta&&ta.fecha===F.fecha&&!D.rep.some(r=>r.f===F.fecha&&r.pl===F.planta&&r.t===ta.t.t))return ta.t.t;
  const sin=ts.find(t=>!D.rep.some(r=>r.f===F.fecha&&r.pl===F.planta&&r.t===t.t));return(sin||(u&&u.fecha===F.fecha?u.t:ts[0])).t}
function cargarProd(){const r=D.rep.find(x=>x.f===F.fecha&&x.pl===F.planta&&x.t===F.turno);F.items={};if(!r)return;F.obs=/^Tomado|^Paro anotado/.test(r.obs)?'':r.obs;if(r.op&&!/^Sin dato/.test(r.op))F.op=r.op;
  const pr=D.prod.filter(x=>x.r===r.r);if(F.unidad==='cub'&&pr.some(x=>x.c===null))F.unidad='m3';pr.forEach(x=>F.items[x.id]=F.unidad==='cub'?x.c:x.q)}
function convertirUnidad(u){if(u===F.unidad)return;const c=F.eqCub||3;
  Object.keys(F.items).forEach(k=>{const v=Number(F.items[k]);if(!isFinite(v))return;F.items[k]=u==='cub'?Math.round(v/c*10)/10:Math.round(v*c*100)/100});F.unidad=u;store.set(UNK,u)}

/* ---------- Reportar paro (ya pasado) ---------- */
function formParoRep(){if(!F||F.k!=='paro'){const pl=plantaDefecto();F={k:'paro',planta:pl,fecha:D.hoy,ini:'',fin:ahoraRedondo(),causa:'',equipo:'',texto:''}}
  $('#main').innerHTML=`<div class="col">${formHead('Reportar paro','Un paro que no se avisó en el momento. Para avisar en el momento use la campana.')}
   <div class="field"><span class="lbl">Planta</span>${choice('cPl',D.plantas.map(x=>[x.n,esc(x.n),activa(x)?'':esc(x.est)]),F.planta)}</div>
   <div class="field" data-k="fecha"><label for="pFecha">Fecha en que empezó</label><input class="in-ctl" type="date" id="pFecha" value="${F.fecha}" max="${D.hoy}" ${minFecha()?`min="${minFecha()}"`:''}></div>
   <div class="row2"><div class="field" data-k="ini"><span class="lbl">Hora de inicio</span>${horaCtl('pIni',F.ini,'Hora de inicio')}</div><div class="field" data-k="fin"><span class="lbl">Hora de fin</span>${horaCtl('pFin',F.fin,'Hora de fin')}</div></div>
   <p class="note" id="pDur" style="margin:-6px 0 12px"></p>
   <div class="field" data-k="causa"><label for="pCausa">Causa</label><select class="in-ctl" id="pCausa">${causasOpts(F.causa)}</select></div>
   <div class="field"><label for="pEq">Equipo</label><select class="in-ctl" id="pEq">${equiposOpts(F.planta,F.equipo)}</select></div>
   <div class="field"><label for="pTx">Qué pasó <span class="note">(opcional)</span></label><textarea class="in-ctl" id="pTx" placeholder="Ej.: se rompió la malla del piso 3/4">${esc(F.texto)}</textarea></div>
   <button class="btn primary" id="ok">Guardar paro</button></div>`;
  $('#back').onclick=volver;
  const leer=()=>{F.fecha=$('#pFecha').value;F.ini=leerHora('pIni');F.fin=leerHora('pFin');F.causa=$('#pCausa').value;F.equipo=$('#pEq').value;F.texto=$('#pTx').value};
  const dur=()=>{leer();$('#pDur').textContent=F.ini&&F.fin?'Duración: '+durTxt((minOf(F.fin)-minOf(F.ini)+1440)%1440||1440)+(minOf(F.fin)<=minOf(F.ini)?' (terminó al día siguiente)':''):''};
  alCambiarHora('pIni',dur);alCambiarHora('pFin',dur);dur();
  conectarChoice((g,v)=>{leer();F.planta=v;formParoRep()});
  $('#ok').onclick=()=>{leer();if(!fechaOk(F.fecha))return marcarErr('fecha','Revise la fecha');if(!F.ini)return marcarErr('ini','Escriba la hora de inicio');if(!F.fin)return marcarErr('fin','Escriba la hora de fin');
    if(F.fin===F.ini)return marcarErr('fin','La hora de fin debe ser distinta a la de inicio');if(!F.causa)return marcarErr('causa','Elija la causa');
    const ff=minOf(F.fin)>minOf(F.ini)?F.fecha:addD(F.fecha,1);if(ff+' '+F.fin>D.hoy+' '+hmOf(minOf(D.ahora)+5))return marcarErr('fin','La hora de fin no puede ser futura');
    encolar('trit_paro_rep',{planta:F.planta,fecha:F.fecha,ini:F.ini,fin:F.fin,causa:F.causa,equipo:F.equipo,texto:F.texto},'el paro de '+h12(F.ini));listo('Paro guardado')}}

/* ---------- Terminar paro (o corregirlo): inicio = cuando se avisó, fin = ahora; se pueden cambiar ---------- */
function formCerrar(){const x=paroRef(PAROSEL);if(!x){view='home';return render()}
  if(!F||F.k!=='cerrar'||F.ref!==PAROSEL)F={k:'cerrar',ref:PAROSEL,fecha:fechaReal(x),ini:x.i,fechaFin:x.est==='Cerrado'?(x.ff||x.f):D.hoy,fin:x.est==='Cerrado'?x.fin:D.ahora,causa:causaIdDe(x.c),equipo:x.e,texto:x.tx};
  $('#main').innerHTML=`<div class="col">${formHead(x.est==='Cerrado'?'Corregir paro':'Terminar paro',esc(x.pl)+(x.c?' · '+esc(x.c):'')+' · avisó '+esc(String(x.n).split(' ')[0]))}
   <div class="row2"><div class="field" data-k="fecha"><label for="cF0">Fecha de inicio</label><input class="in-ctl" type="date" id="cF0" value="${F.fecha}" max="${D.hoy}"></div><div class="field" data-k="ini"><span class="lbl">Hora de inicio</span>${horaCtl('cIni',F.ini,'Hora de inicio')}</div></div>
   <div class="row2"><div class="field" data-k="ff"><label for="cF1">Fecha de fin</label><input class="in-ctl" type="date" id="cF1" value="${F.fechaFin}" max="${D.hoy}"></div><div class="field" data-k="fin"><span class="lbl">Hora de fin</span>${horaCtl('cFin',F.fin,'Hora de fin')}</div></div>
   <div class="summary"><div><span>Duración</span><b id="cDur"></b></div></div>
   <div class="field" data-k="causa"><label for="cCausa">Causa</label><select class="in-ctl" id="cCausa">${causasOpts(F.causa)}</select></div>
   <div class="field"><label for="cEq">Equipo</label><select class="in-ctl" id="cEq">${equiposOpts(x.pl,F.equipo)}</select></div>
   <div class="field"><label for="cTx">Qué pasó / qué se hizo</label><textarea class="in-ctl" id="cTx">${esc(F.texto)}</textarea></div>
   <button class="btn primary" id="ok">${x.est==='Cerrado'?'Guardar corrección':'Terminar paro'}</button></div>`;
  $('#back').onclick=volver;
  const leer=()=>{F.fecha=$('#cF0').value;F.ini=leerHora('cIni');F.fechaFin=$('#cF1').value;F.fin=leerHora('cFin');F.causa=$('#cCausa').value;F.equipo=$('#cEq').value;F.texto=$('#cTx').value};
  const dur=()=>{leer();const m=F.ini&&F.fin&&F.fecha&&F.fechaFin?minEntre(F.fecha,F.ini,F.fechaFin,F.fin):NaN;$('#cDur').textContent=isNaN(m)?'–':m>0?durTxt(m):'Revise las horas';$('#cDur').style.color=m>0?'':'var(--bad)'};
  ['cIni','cFin'].forEach(i=>alCambiarHora(i,dur));$('#cF0').onchange=dur;$('#cF1').onchange=dur;dur();
  $('#ok').onclick=()=>{leer();if(!F.ini)return marcarErr('ini','Escriba la hora de inicio');if(!F.fin)return marcarErr('fin','Escriba la hora de fin');
    if(!(minEntre(F.fecha,F.ini,F.fechaFin,F.fin)>0))return marcarErr('fin','El fin debe ser después del inicio');if(F.fechaFin+' '+F.fin>D.hoy+' '+hmOf(minOf(D.ahora)+5)&&F.fechaFin>=D.hoy)return marcarErr('fin','La hora de fin no puede ser futura');
    if(!F.causa)return marcarErr('causa','Elija la causa del paro');
    const m=minEntre(F.fecha,F.ini,F.fechaFin,F.fin),eraCerrado=x.est==='Cerrado';
    encolar('trit_cerrar',{ref:x.id,fecha:F.fecha,ini:F.ini,fechaFin:F.fechaFin,fin:F.fin,causa:F.causa,equipo:F.equipo,texto:F.texto},'el cierre del paro');
    listo((eraCerrado?'Paro corregido: ':'Paro terminado: ')+durTxt(m))}}

/* ===================== Reporte del día ===================== */
/* Totales del día por planta: de la hoja Totales (servidor) + lo pendiente de enviar en este teléfono */
function diaDe(X,f,pl){const d=X.dias.find(x=>x.f===f&&x.pl===pl)||{f,pl,m3:0,int:null,limo:null,ha:null,hp:0,mp:0,mv:0};
  const o=Object.assign({},d);const reps=X.rep.filter(r=>r.f===f&&r.pl===pl);if(X===D&&reps.some(r=>r.pend))o.m3=suma(reps,'m3');
  if(X===D){const pend=D.alim.filter(a=>a.pend&&a.f===f&&a.pl===pl);if(pend.length)o.int=(o.int||0)+suma(pend,'m3')}
  if(o.int!==null&&reps.length)o.limo=o.int-o.m3;o.cap=capDia(pl,f);o.capI=capInstDia(pl,f);o.hpc=hProg(pl,f);return o}
const diasDe=(X,f0,f1,sel)=>{const ks={};X.dias.concat(X.rep).concat(X.alim).forEach(x=>{if(x.f>=f0&&x.f<=f1&&enPlanta(x.pl,sel))ks[x.f+'|'+x.pl]=1});
  for(let d=f0;d<=f1;d=addD(d,1))D.plantas.forEach(p=>{if(enPlanta(p.n,sel)&&hProg(p.n,d))ks[d+'|'+p.n]=1});return Object.keys(ks).sort().map(k=>diaDe(X,...k.split('|')))};
/* Cumplimiento contra la meta (11-dic: meta fija repartida según la capacidad programada; «cap» = meta de ese día, planta o turno) */
function rend(ds){const m=suma(ds,'m3'),cap=suma(ds,'cap'),h=suma(ds,'hpc');/* la producción de una planta de apoyo suma, aunque su capacidad no entre en la meta */return{m,cap,h,mh:h?m/h:0,rel:cap?m/cap:0,n:ds.filter(d=>d.cap>0).length}}
const nivel=r=>r>=.95?'ok':r>=.8?'warn':'bad';
const tsTxt=ts=>{const m=String(ts||'').match(/(\d{4}-\d{2}-\d{2})\s+(\d{1,2}):(\d{2})/);return m?dm(m[1])+' '+h12(p2(m[2])+':'+m[3]):''};
const opCorto=o=>o&&!/^Sin dato/.test(o)?o:'';
/* Una tarjeta por turno, como en Bloques: m³ contra la capacidad del turno, % de cumplimiento, paros y hora del corte */
function turnosDia(X,f,sel){const out=[];
  D.plantas.filter(p=>enPlanta(p.n,sel)).forEach(p=>{const reps=X.rep.filter(r=>r.f===f&&r.pl===p.n),ts=turnosDe(p.n,f),opera=hProg(p.n,f)>0;
    ts.forEach(t=>{const r=reps.find(x=>x.t===t.t);if(!opera&&!r)return;
      const fin=(minOf(t.i)>minOf(t.f)?addD(f,1):f)+' '+t.f,ini=f+' '+t.i,ahora=D.hoy+' '+D.ahora;
      const pr=X.paros.filter(x=>x.f===f&&x.pl===p.n&&x.t===t.t&&(x.tp!=='Preventivo'||x.c==='Preventivo excedido'));
      const cs=X.alim.filter(a=>a.f===f&&a.pl===p.n&&a.t===t.t);
      out.push({p,t,r,cap:opera?capTurno(p.n,t,f):0,h:largo(t.i,t.f)/60,m3:r?r.m3:0,paro:suma(pr,'m'),abierto:pr.some(x=>x.est==='Abierto'),cub:suma(cs,'cub'),
        est:r?'ok':!reportaEn(p,f)?'rep':ahora>=fin?'falta':ahora>=ini?'curso':'prox'})});
    reps.filter(r=>!ts.some(t=>t.t===r.t)).forEach(r=>{const ex=r.t===EXTRA,pr=X.paros.filter(x=>x.f===f&&x.pl===p.n&&(ex?x.t===EXTRA:true)&&(x.tp!=='Preventivo'||x.c==='Preventivo excedido'));
      const cs=X.alim.filter(a=>a.f===f&&a.pl===p.n&&a.t===r.t);
      out.push({p,t:{t:r.t==='Día'?'Día completo':r.t,i:'',f:''},r,cap:ex?0:capDia(p.n,f),h:ex?suma(cs,'min')/60:hProg(p.n,f),m3:r.m3,paro:suma(pr,'m'),cub:suma(cs,'cub'),est:'ok',dia:!ex,extra:ex})})});
  return out}
function tarjetaTurno(x){const rel=x.cap?x.m3/x.cap:0,c=nivel(rel),pend=x.r&&x.r.pend;
  return`<section class="card s4 tcard" style="border-top:4px solid ${colPl(x.p.n)}"><div class="th"><div><b>${esc(x.t.t)}</b><div class="note">${x.t.i?h12(x.t.i)+' a '+h12(x.t.f):x.extra?'Fuera del horario programado':x.r&&x.r.o==='Sheet'?'Sheet de Oscar':'Sin turno'}</div></div><span class="chip"><span class="dot" style="background:${colPl(x.p.n)}"></span>${esc(corto(x.p.n))}</span></div>
   ${x.r?`<div class="op">${opCorto(x.r.op)?'<b>'+esc(x.r.op)+'</b>':'<span class="note">Operador sin dato</span>'}${x.r.ts?`<span class="note">Corte registrado ${tsTxt(x.r.ts)}${x.r.n&&x.r.n!==x.r.op&&!/^Sheet/.test(x.r.n)?' por '+esc(String(x.r.n).split(' ')[0]):''}</span>`:pend?'<span class="note">Enviando…</span>':''}</div>`:
     `<span class="pill ${x.est==='falta'||x.est==='rep'?'bad':x.est==='curso'?'blue':'warn'}" style="align-self:flex-start">${x.est==='rep'?esc(x.p.est)+' · meta sin aprovechar':x.est==='falta'?'Falta el reporte':x.est==='curso'?'En curso':'Todavía no empieza'}</span>`}
   ${x.r||x.est==='falta'||x.est==='rep'?`<div class="big num">${fmt(x.m3)} <span class="note" style="font-size:13px;font-weight:500">${x.cap?'m³ de '+fmt(x.cap)+' de meta':x.extra?'m³ · no suma a la meta':'m³ · '+esc(x.p.est)+' (fuera de la meta)'}</span></div>
   <div class="bar"><i style="width:${Math.min(100,rel*100)}%;background:var(--${c})"></i></div>`:''}
   <div class="kv num"><div><b style="color:var(--${x.r||x.est==='falta'||x.est==='rep'?c:'muted'})">${x.cap&&(x.r||x.est==='falta'||x.est==='rep')?Math.round(rel*100)+'%':'–'}</b>De la meta del turno</div><div><b>${x.r&&x.h?fmt1(x.m3/x.h):'–'}</b>m³ por hora${x.h?' ('+fmt1(x.h)+' h'+(x.extra?' de carga':'')+')':''}</div>
    <div><b style="${x.paro?'color:var(--bad)':''}">${x.paro?durTxt(x.paro):'0 min'}${x.abierto?' + en curso':''}</b>Paros</div><div><b>${x.p.mi?fmt(x.cub)+' cub.':'–'}</b>${x.p.mi?'Integral a tolva':'Criba: integral = producción'}</div></div></section>`}
function renderRep(){
  const fechas=[...new Set(D.rep.concat(D.paros).concat(D.alim).filter(r=>enPlanta(r.pl,PL)).map(r=>r.f).concat([D.hoy]))].filter(f=>f>=D.desde).sort().reverse();
  if(!repF||!fechas.includes(repF))repF=fechas.find(f=>D.rep.some(r=>r.f===f&&enPlanta(r.pl,PL)))||D.hoy;
  const i=fechas.indexOf(repF),f=repF;
  const plsV=D.plantas.filter(x=>enPlanta(x.n,PL)&&(hProg(x.n,f)>0||D.rep.some(r=>r.f===f&&r.pl===x.n)||D.alim.some(a=>a.f===f&&a.pl===x.n)));
  const ds=plsV.map(p=>diaDe(D,f,p.n)),reps=D.rep.filter(r=>r.f===f&&enPlanta(r.pl,PL));
  const paros=D.paros.filter(x=>x.f===f&&enPlanta(x.pl,PL)).sort((a,b)=>(a.pl+a.i).localeCompare(b.pl+b.i));
  const cargas=D.alim.filter(a=>a.f===f&&enPlanta(a.pl,PL));
  const tot=suma(ds,'m3'),R=rend(ds),capD=suma(ds,'cap'),capID=suma(ds,'capI');const dL=ds.filter(d=>d.limo!==null&&d.limo!==undefined&&d.int),limD={n:dL.length,l:suma(dL,'limo'),i:suma(dL,'int')};
  const pM=paros.filter(x=>x.tp!=='Preventivo'||x.c==='Preventivo excedido'),prevM=suma(paros.filter(x=>x.c==='Mantenimiento preventivo'),'m');
  const conInt=ds.filter(d=>d.int!==null&&d.int>0),intT=suma(conInt,'int'),limoT=suma(conInt.filter(d=>d.limo!==null),'limo');
  const ym=f.slice(0,7),acum=suma(diasDe(D,ym+'-01',f,PL),'m3'),capAcum=capRango(ym+'-01',f,PL);
  const prods=D.prods.filter(p=>plsV.some(x=>prodsDe(x.n).includes(p))).map(p=>({p,v:plsV.map(x=>prodsDe(x.n).includes(p)?suma(D.prod.filter(q=>q.f===f&&q.pl===x.n&&q.id===p.id),'q'):null),mt:metaProd(p.id,f,f,PL)}));
  const TT=turnosDia(D,f,PL);
  const grupos={};cargas.forEach(a=>{const k=a.pl+'|'+a.t;(grupos[k]=grupos[k]||[]).push(a)});
  const filasT=Object.keys(grupos).sort().map(k=>{const cs=grupos[k],[pl,tn]=k.split('|'),t=turnosDe(pl,f).find(x=>x.t===tn)||{i:'00:00'};cs.sort((a,b)=>rel(a.i,t.i)-rel(b.i,t.i));
    return{pl,tn,ops:[...new Set(cs.map(a=>a.op))].join(', '),ini:cs[0].i,fin:cs[cs.length-1].fin,h:suma(cs,'min')/60,cub:suma(cs,'cub'),m3:suma(cs,'m3'),cs}});
  $('#main').innerHTML=`<div class="rep">
   <div class="dnav"><button id="dprev" aria-label="Día anterior" ${i>=fechas.length-1?'disabled':''}>‹</button><select id="dsel" aria-label="Fecha del reporte">${fechas.map(x=>`<option value="${x}" ${x===f?'selected':''}>${cap1(diaN(x))} ${dmy(x)}</option>`).join('')}</select><button id="dnext" aria-label="Día siguiente" ${i<=0?'disabled':''}>›</button>
    <span style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;align-items:center" class="no-print">${plantaSel()}<button class="btn small ghost" id="pdf">PDF</button><button class="btn small ghost" id="wa">WhatsApp</button></span></div>
   <div class="grid">
    ${abiertosHTML()}${solHTML()}
    <section class="card s12 kc" style="border-top-color:${capD?'var(--'+nivel(R.rel)+')':'var(--line)'}"><div class="kt" style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3>Producción del día · ${dmy(f)} · ${esc(plTxt())}</h3>
     <span style="display:flex;gap:6px;flex-wrap:wrap">${capD?relPill(R.rel):habil(f)?'':'<span class="pill blue">Día no hábil</span>'}${reps.length?'':'<span class="pill warn">Sin producción reportada</span>'}</span></div>
     <div style="display:flex;flex-wrap:wrap;gap:12px 32px;align-items:flex-end;margin-top:8px">
      <div><div class="num" style="font-size:44px;font-weight:800;line-height:1">${fmt(tot)}</div><span class="note">m³ de producto terminado · meta del día ${fmt(capD)} m³</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${R.h?fmt1(R.mh):'–'}</span><span class="l">m³ por hora programada${R.h?' · '+fmt1(R.h)+' h de turnos':''}</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px;${suma(pM,'m')?'color:var(--bad)':''}">${durTxt(suma(pM,'m'))}</span><span class="l">Paros (sin preventivo)${prevM?' · preventivo '+durTxt(prevM):''}</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${conInt.length?fmt(intT)+' m³':'–'}</span><span class="l">${conInt.length?`Integral a tolva (${fmt(suma(cargas,'cub'))} cubetas) · limo ${conInt.some(d=>d.limo!==null)?Math.round(pct(limoT,intT))+'%':'cuando se reporte la producción'}`:'Integral a tolva · sin cargas'}</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt(acum)}</span><span class="l">Acumulado de ${MESES[Number(ym.slice(5))-1]} · ${capAcum?Math.round(pct(acum,capAcum))+'% de la meta a la fecha · ':''}meta del mes ${fmt(capRango(ym+'-01',finMes(ym),PL))} m³</span></div></div></section>
    ${TT.length?`<div class="s12 sechd"><h3>Producción por turno</h3><span class="note">Cada turno contra su parte de la meta (según las horas del turno)</span></div>${TT.map(tarjetaTurno).join('')}`:''}
    <section class="card s12"><h3>Producción por producto</h3><p class="cap">m³ que se pasaron a cada pila · todos los productos, aunque estén en cero · meta del día según la mezcla de cada planta</p>
     ${plsV.length?`<div class="tbl"><table><thead><tr><th>Producto</th>${plsV.map(x=>`<th style="text-align:right"><span class="sw3" style="background:${colPl(x.n)}"></span>${esc(corto(x.n))}</th>`).join('')}${plsV.length>1?'<th style="text-align:right">Total</th>':''}<th style="text-align:right">Meta del día</th></tr></thead><tbody>
     ${prods.map(x=>`<tr class="${x.v.some(Boolean)?'':'cero'}"><td>${esc(x.p.n)}</td>${x.v.map(v=>`<td class="num" style="text-align:right">${v===null?'<span class="note">–</span>':fmt1(v)}</td>`).join('')}${plsV.length>1?`<td class="num" style="text-align:right"><b>${fmt1(x.v.reduce((a,b)=>a+b,0))}</b></td>`:''}<td class="num note" style="text-align:right">${x.mt?fmt1(x.mt):'–'}</td></tr>`).join('')}
     <tr class="tot"><td><b>Total producido</b></td>${ds.map(d=>`<td class="num" style="text-align:right"><b>${fmt1(d.m3)}</b></td>`).join('')}${plsV.length>1?`<td class="num" style="text-align:right"><b>${fmt1(tot)}</b></td>`:''}<td class="num" style="text-align:right"><b>${capD?fmt1(capD):'–'}</b></td></tr>
     <tr class="limo"><td>Limo<br><small class="note">integral − producto terminado</small></td>${ds.map(d=>`<td class="num" style="text-align:right">${d.limo!==null&&d.limo!==undefined&&d.int?`${fmt1(d.limo)}<br><small class="note">${Math.round(pct(d.limo,d.int))}% del integral</small>`:'<span class="note">–</span>'}</td>`).join('')}${plsV.length>1?`<td class="num" style="text-align:right">${limD.n?`<b>${fmt1(limD.l)}</b><br><small class="note">${Math.round(pct(limD.l,limD.i))}% del integral</small>`:'<span class="note">–</span>'}</td>`:''}<td></td></tr>
     <tr><td>Meta del día<br><small class="note">capacidad instalada</small></td>${ds.map(d=>`<td class="num note" style="text-align:right">${d.cap?fmt(d.cap):'–'}<br><small>${d.capI?fmt(d.capI)+' ('+plantaDe(d.pl).cap+' m³/h × '+fmt1(d.hpc)+' h)':'sin turno'}</small></td>`).join('')}${plsV.length>1?`<td class="num note" style="text-align:right">${fmt(capD)}<br><small>${fmt(capID)}</small></td>`:''}<td></td></tr>
     <tr><td>Cumplimiento de la meta</td>${ds.map(d=>`<td style="text-align:right">${d.cap?`<span class="pill ${nivel(d.m3/d.cap)}">${Math.round(d.m3/d.cap*100)}%</span>`:'–'}</td>`).join('')}${plsV.length>1?`<td style="text-align:right">${capD?`<span class="pill ${nivel(tot/capD)}">${Math.round(tot/capD*100)}%</span>`:'–'}</td>`:''}<td></td></tr></tbody></table></div>
     ${reps.some(r=>r.obs)?`<p class="note" style="margin:10px 0 0">${reps.filter(r=>r.obs).map(r=>`<b>${corto(r.pl)} · ${esc(r.t)}:</b> ${esc(r.obs)}`).join(' · ')}</p>`:''}`:'<p class="note">Ninguna planta trabaja este día.</p>'}</section>
    ${filasT.length?`<section class="card s12"><h3>Carga a tolva</h3><p class="cap">Cubetas de material integral por turno · toque un turno para ver cada hora</p>
     <div class="tbl"><table><thead><tr><th>Planta</th><th>Turno</th><th>Operó</th><th>Horario</th><th style="text-align:right">Horas</th><th style="text-align:right">Cubetas</th><th style="text-align:right">m³ integral</th></tr></thead><tbody>
     ${filasT.map((r,k)=>`<tr class="clk" data-tg="${k}"><td><span class="sw3" style="background:${colPl(r.pl)}"></span>${esc(corto(r.pl))}</td><td>${esc(r.tn)} ▾</td><td>${esc(r.ops)}</td><td>${r.h||r.ini!==r.fin?h12(r.ini)+' a '+h12(r.fin):'Total confirmado'}</td><td class="num" style="text-align:right">${fmt1(r.h)}</td><td class="num" style="text-align:right"><b>${fmt(r.cub)}</b></td><td class="num" style="text-align:right">${fmt1(r.m3)}</td></tr>
      <tr class="det" data-det="${k}" hidden><td colspan="7"><div class="hrs">${r.cs.map(a=>`<span>${h12(a.i)}–${h12(a.fin)} <b>${fmt(a.cub)}</b> <i>${esc(a.op.split(' ')[0])}</i></span>`).join('')}</div></td></tr>`).join('')}
     </tbody></table></div></section>`:''}
    <section class="card s12"><h3>Paros del día</h3><p class="cap">${paros.length} registro${paros.length===1?'':'s'}</p>
     ${paros.length?`<div class="incg">${paros.map(x=>`<div class="inc"><div class="h"><b>${x.c?esc(x.c):'Causa por definir'}</b><span class="pill ${x.est==='Abierto'?'bad':x.tp==='Preventivo'?(x.c==='Preventivo excedido'?'warn':'blue'):'bad'}">${x.est==='Abierto'?'En curso':esc(tipoCorto(x.tp))}</span></div><p>${esc(corto(x.pl))} · ${esc(x.t)} · ${h12(x.i)} a ${x.fin?h12(x.fin):'…'}${x.m?' · <b>'+durTxt(x.m)+'</b>':''}${x.e?' · '+esc(x.e):''}</p>${x.tx||x.n?`<span class="note">${esc(x.tx)}${x.n&&!/^Sheet|^Automático/.test(x.n)?(x.tx?' · ':'')+esc(String(x.n).split(' ')[0]):''}</span>`:''}${can('paro')&&x.est==='Cerrado'&&x.o!=='Automático'&&!x.pend&&(can('todas')||x.f>=minFecha())?` <button class="lnk no-print" data-cerrar="${esc(x.id)}">Corregir</button>`:''}</div>`).join('')}</div>`:'<p class="note">Sin paros registrados.</p>'}</section>
    <section class="card s12"><h3>Plantas</h3><p class="cap">Estado en este momento${f!==D.hoy?' · y paros que tuvo el '+dmy(f):''}</p><div class="plst">${D.plantas.map(p=>{const pm=suma(D.paros.filter(x=>x.f===f&&x.pl===p.n&&(x.tp!=='Preventivo'||x.c==='Preventivo excedido')),'m');
     return`<div><span class="sw3" style="background:${colPl(p.n)}"></span><b>${esc(p.n)}</b> <span class="note">${esc(p.ub)} · ${p.cap} m³/h</span> ${estPlanta(p)}${pm||D.paros.some(x=>x.f===f&&x.pl===p.n&&x.est==='Abierto')?` <span class="note">· paros del ${dm(f)}: <b style="color:var(--bad)">${durTxt(pm)}${D.paros.some(x=>x.f===f&&x.pl===p.n&&x.est==='Abierto')?' + en curso':''}</b></span>`:''}</div>`}).join('')}</div></section>
   </div></div>`;
  $('#dsel').onchange=e=>{repF=e.target.value;renderRep()};
  $('#dprev').onclick=()=>{repF=fechas[i+1];renderRep()};$('#dnext').onclick=()=>{repF=fechas[i-1];renderRep()};
  document.querySelectorAll('[data-tg]').forEach(r=>r.onclick=()=>{const d=document.querySelector(`[data-det="${r.dataset.tg}"]`);d.hidden=!d.hidden});
  conectarPlanta(renderRep);$('#pdf').onclick=()=>window.print();conectarAbiertos();
  $('#wa').onclick=()=>{const txt=`*Trituración · ${plTxt()}*\nProducción del ${cap1(diaN(f))} ${dmy(f)}: *${fmt(tot)} m³*${capD?` (${Math.round(tot/capD*100)}% de la meta del día, ${fmt(capD)} m³)`:''}\n`+
    TT.map(x=>`• ${corto(x.p.n)} ${x.t.t}${x.r&&opCorto(x.r.op)?' ('+x.r.op+')':''}: ${x.r?fmt(x.m3)+' m³'+(x.cap?' · '+Math.round(x.m3/x.cap*100)+'%':''):'sin reporte'}`).join('\n')+'\n'+
    prods.filter(x=>x.v.some(Boolean)).map(x=>`  ${x.p.n}: ${fmt1(x.v.reduce((a,b)=>a+b,0))} m³`).join('\n')+(pM.length?`\nParos: ${durTxt(suma(pM,'m'))} (${pM.map(x=>x.c||'sin causa').join(', ')})`:'')+`\nAcumulado del mes: ${fmt(acum)} m³`;open('https://wa.me/?text='+encodeURIComponent(txt),'_blank')};
}
function abiertosHTML(){const a=D.paros.filter(x=>x.est==='Abierto'&&enPlanta(x.pl,PL));if(!a.length)return'';
  return`<section class="card s12 kc" style="border-top-color:var(--bad)"><h3>Paro en curso</h3>${a.map(x=>`<div class="alrow"><div><b>${esc(x.pl)} · ${x.c?esc(x.c):'Causa por definir'}</b>${x.e?' · '+esc(x.e):''}<br><span class="note">Desde las ${h12(x.i)} del ${dm(x.f)} · avisó ${esc(x.n)}${x.tx?' · '+esc(x.tx):''}</span></div><div>${can('paro')?`<button class="btn small ghost" data-cerrar="${esc(x.id)}">Terminar paro</button>`:'<span class="pill bad">En paro</span>'}</div></div>`).join('')}</section>`}
/* 14-dic: solicitudes dentro de la app (p. ej. Diego → Víctor: cubetadas que entraron a la criba en producciones ya reportadas) */
function solHTML(){const ss=(D.sol||[]).filter(x=>x.est==='Pendiente'&&(x.para===S.u||can('todas')));if(!ss.length)return'';
  const pid=[...new Set(ss.map(x=>String(x.pid).split(' ')[0]).filter(Boolean))].join(' y ')||'la jefatura';
  return`<section class="card s12 kc sol" style="border-top-color:var(--orange)"><h3>Solicitud de ${esc(pid)}</h3>
   <p class="cap" style="margin-bottom:10px">${esc(ss[0].q||'Confirme cuántas cubetadas de material entraron para cada producción.')}${ss.some(x=>x.para!==S.u)?` · Para ${esc([...new Set(ss.map(x=>x.para))].join(', '))}`:''}</p>
   ${ss.map(x=>{const p=plN(x.pl);return`<div style="display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;padding:10px 0;border-top:1px solid var(--line)">
    <div style="flex:1 1 180px"><b>${cap1(diaN(x.f))} ${dmy(x.f)}</b><br><span class="note"><span class="sw3" style="background:${colPl(x.pl)}"></span>${esc(x.pl)} · ${esc(x.t)} · produjo <b>${fmt(x.m3)} m³</b></span></div>
    <div style="flex:1 1 150px"><div class="uw"><input class="in-ctl" type="number" inputmode="numeric" min="0" step="1" data-solq="${esc(x.id)}" placeholder="0" aria-label="Cubetadas que entraron el ${dmy(x.f)}"><span class="u">cub.</span></div><span class="note">${esc(p.alim||'Cargadora')} · ${p.cubA||3} m³ cada una</span></div>
    <button class="btn small primary" data-sol="${esc(x.id)}">Enviar</button></div>`}).join('')}</section>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-sol]');if(!b)return;const id=b.dataset.sol,x=(D.sol||[]).find(s=>s.id===id),i=document.querySelector(`[data-solq="${id}"]`);if(!x||!i)return;
  const v=i.value.trim(),n=Number(v);if(v===''||!(n>=0)||Math.round(n)!==n){i.focus();return toast('Escriba las cubetadas (número entero)')}if(n>3000)return toast('Revise las cubetadas: el número es demasiado grande');
  const p=plN(x.pl);encolar('trit_sol',{id,cubetas:n,cubeta:p.cubA||3,equipo:p.alim||'Cargadora'},'la respuesta del '+dm(x.f)+' · '+x.pl);toast('Enviado: '+n+' cubetadas · '+fmt1(n*(p.cubA||3))+' m³');render()});
function conectarAbiertos(){document.querySelectorAll('[data-cerrar]').forEach(b=>b.onclick=()=>{PAROSEL=b.dataset.cerrar;tab='registro';view='cerrar';F=null;render()})}

/* ===================== Dashboard ===================== */
async function datosPeriodo(desde,hasta){if(desde>=D.desde&&hasta<=D.hasta)return D;const k=desde+'|'+hasta;if(CACHE[k])return CACHE[k];
  const x=$('#main');if(x)x.innerHTML='<div class="empty">Cargando el periodo…</div>';
  const j=await api('trit_data',{desde,hasta});if(!j.ok)throw new Error(j.error||'No se pudo leer el periodo');j.alim=j.alim||[];j.dias=j.dias||[];return CACHE[k]=j}
function mesesDisp(){const out=[];let ym=String(D.cfg.inicio||D.hoy).slice(0,7);const fin=D.hoy.slice(0,7);while(ym<=fin){out.push(ym);const y=+ym.slice(0,4),m=+ym.slice(5,7);ym=m===12?(y+1)+'-01':y+'-'+String(m+1).padStart(2,'0')}return out.reverse()}
async function renderDash(){
  if(!DS.mes){const m=D.hoy.slice(0,7);DS.mes=D.rep.some(r=>r.f.slice(0,7)===m)||D.hoy.slice(8)>'05'?m:mesesDisp()[1]||m}
  const desde=DS.mes+'-01',fm=finMes(DS.mes),hasta=fm<D.hoy?fm:D.hoy,hastaCap=fm<D.hoy?fm:addD(D.hoy,-1)>=desde?addD(D.hoy,-1):desde;
  let X;try{X=await datosPeriodo(desde,hasta)}catch(e){if(e.message!=='sesion')$('#main').innerHTML=`<div class="empty">${esc(e.message)}<br><button class="btn small ghost" style="margin-top:10px" onclick="renderDash()">Reintentar</button></div>`;return}
  if(tab!=='dash')return;
  const ds=diasDe(X,desde,hasta,PL),paros=X.paros.filter(x=>x.f>=desde&&x.f<=hasta&&enPlanta(x.pl,PL)),prod=X.prod.filter(x=>x.f>=desde&&x.f<=hasta&&enPlanta(x.pl,PL));
  const tot=suma(ds,'m3'),dsCerr=ds.filter(d=>d.f<=hastaCap),R=rend(dsCerr.concat(ds.filter(d=>d.f>hastaCap&&d.m3>0)));
  const capMes=capRango(desde,fm,PL),capFecha=capRango(desde,hastaCap,PL)+suma(ds.filter(d=>d.f>hastaCap&&d.m3>0),'cap');
  const meta=capMes,dhM=diasHabiles(desde,fm),dhT=diasHabiles(desde,hastaCap);
  const diasProd=new Set(ds.filter(d=>d.m3>0).map(d=>d.f)).size;
  const proy=fm<D.hoy?tot:(capFecha?tot/capFecha*capMes:0);
  const hpT=suma(dsCerr,'hpc'),mpT=suma(dsCerr,'mp')/60;
  const pTipo={};paros.filter(x=>x.est==='Cerrado').forEach(x=>{const k=x.c==='Mantenimiento preventivo'?'Preventivo':x.c==='Preventivo excedido'?'Preventivo excedido':x.tp;pTipo[k]=(pTipo[k]||0)+(x.m||0)});
  const paroH=Object.entries(pTipo).filter(([k])=>k!=='Preventivo').reduce((s,[,v])=>s+v,0)/60;
  const conInt=ds.filter(d=>d.int>0&&d.limo!==null);
  const plsV=D.plantas.filter(p=>enPlanta(p.n,PL));
  const serie=[];for(let d=desde;d<=fm;d=addD(d,1))serie.push([d,plsV.map(p=>diaDe(X,d,p.n).m3),plsV.reduce((s,p)=>s+capDia(p.n,d),0)]);
  const smx=Math.max(1,...serie.map(s=>Math.max(s[1].reduce((a,b)=>a+b,0),s[2])));
  const ppM=D.prods.filter(p=>plsV.some(x=>prodsDe(x.n).includes(p))).map(p=>({n:p.n,v:suma(prod.filter(x=>x.id===p.id),'q'),mm:metaProd(p.id,desde,fm,PL),mf:metaProd(p.id,desde,hastaCap,PL)})).sort((a,b)=>b.mm-a.mm||b.v-a.v),pp=ppM.map(x=>[x.n,x.v,Math.round(x.mf),Math.round(x.mm)]);
  const cz={};paros.filter(x=>x.est==='Cerrado'&&(x.tp!=='Preventivo'||x.c==='Preventivo excedido')).forEach(x=>cz[x.c]=(cz[x.c]||0)+(x.m||0));const czs=Object.entries(cz).sort((a,b)=>b[1]-a[1]),czx=Math.max(1,...czs.map(x=>x[1]));
  const porPl=plsV.map(p=>{const dd=ds.filter(d=>d.pl===p.n),rn=rend(dd.filter(d=>d.f<=hastaCap||d.m3>0));return{p,m:suma(dd,'m3'),d:dd.filter(d=>d.m3>0).length,rn,par:suma(paros.filter(x=>x.pl===p.n&&x.est==='Cerrado'&&(x.tp!=='Preventivo'||x.c==='Preventivo excedido')),'m')/60}}).filter(x=>x.m||x.rn.cap);
  // Por turno y por operador (cada reporte de turno contra la capacidad de su turno)
  const TT=[];for(let d=desde;d<=hasta;d=addD(d,1))TT.push(...turnosDia(X,d,PL).filter(x=>x.r&&!x.dia));
  const porT={};TT.forEach(x=>{const k=corto(x.p.n)+' · '+x.t.t,o=porT[k]=porT[k]||{k,p:x.p,n:0,m3:0,cap:0,paro:0};o.n++;o.m3+=x.m3;o.cap+=x.cap;o.paro+=x.paro});
  const porO={};TT.forEach(x=>{const n=opCorto(x.r.op)||'Sin dato',o=porO[n]=porO[n]||{n,t:0,m3:0,cap:0,paro:0,h:0,pls:new Set()};o.t++;o.m3+=x.m3;o.cap+=x.cap;o.paro+=x.paro;o.h+=x.h;o.pls.add(corto(x.p.n))});
  const opsL=Object.values(porO).sort((a,b)=>(b.cap?b.m3/b.cap:0)-(a.cap?a.m3/a.cap:0));
  const TC={'Preventivo':'var(--brandgray)','Preventivo excedido':'var(--orange)','Mecánica · equipo de trituración':'var(--bad)','Mecánica · equipo amarillo':'#8a5cd0','No mecánica':'var(--blue)'};
  const tiposOrd=['Mecánica · equipo de trituración','Mecánica · equipo amarillo','No mecánica','Preventivo excedido','Preventivo'].filter(k=>pTipo[k]);
  const tx=Math.max(1,...tiposOrd.map(k=>pTipo[k]));
  $('#main').innerHTML=`<div class="filters"><div class="f"><label for="fm">Mes</label><select id="fm">${mesesDisp().map(m=>`<option value="${m}" ${m===DS.mes?'selected':''}>${mesN(m)}</option>`).join('')}</select></div>
   <div class="f"><label for="fp">Planta</label><select id="fp">${D.plantas.map(p=>`<option ${PL===p.n?'selected':''}>${esc(p.n)}</option>`).join('')}<option value="" ${PL===''?'selected':''}>Todas</option></select></div>
   <div class="sp"><button class="btn small ghost" id="xls">Descargar Excel</button></div></div>
  <div class="grid">
   ${abiertosHTML()}${solHTML()}
   <section class="card hero s12" style="border-top-color:var(--orange)"><div><div class="hh"><h3>Producción · ${mesN(DS.mes)}</h3><span class="pill ${nivel(capFecha?tot/capFecha:0)}">${fm<D.hoy?'Cierre':'Proyección'}: ${fmt(proy)} m³</span></div>
    <p class="cap" style="margin:2px 0 0">${esc(plTxt())} · m³ de producto terminado · del ${dmy(desde)} al ${dmy(hasta)}</p>
    <div class="kpi num">${fmt(tot)} <small>m³ de ${fmt(capMes)} · ${metaFija()?(PL?'meta del mes de la planta (parte de '+fmt(D.cfg.meta)+' m³)':'meta del mes'):'meta = capacidad instalada del mes'}</small></div>
    <div class="tprog"><div class="mbar"><i style="width:${Math.min(100,pct(tot,capMes))}%;background:${tot>=capFecha*.95?'var(--ok)':'var(--orange)'}"></i><em class="exp" style="left:${Math.min(100,pct(capFecha,capMes))}%" title="Meta a la fecha"></em>${D.cfg.equil&&D.cfg.equil<capMes?`<em style="left:${pct(D.cfg.equil,capMes)}%" title="Punto de equilibrio"></em>`:''}</div>
    <div class="mf"><span>${Math.round(pct(tot,capMes))}% de la meta del mes · meta a la fecha ${fmt(capFecha)} m³</span><span>Equilibrio ${fmt(D.cfg.equil)} m³</span></div></div></div>
    <div class="st num"><div><b style="color:var(--${nivel(R.rel)})">${R.cap?Math.round(R.rel*100)+'%':'–'}</b><span>De la meta a la fecha</span></div><div><b>${diasProd?fmt(tot/diasProd):'–'}</b><span>m³ por día producido (${diasProd} días)</span></div>
    <div><b>${Math.round(pct(tot,meta))}%</b><span>De la meta del mes (${fmt(meta)} m³)</span></div><div><b>${dhT} de ${dhM}</b><span>Días hábiles transcurridos</span></div></div></section>
   <div class="card s3 tile-k kc" style="border-top-color:${R.cap?'var(--'+nivel(R.rel)+')':'var(--line)'}"><div class="kt"><span class="l">Cumplimiento de la meta</span></div><span class="v num">${R.cap?Math.round(R.rel*100)+'%':'–'}</span><span class="l">${R.cap?`${fmt(R.m)} de ${fmt(R.cap)} m³ · ${fmt1(R.mh)} m³ por hora programada`:'Sin turnos programados'}</span></div>
   <div class="card s3 tile-k kc"><div class="kt"><span class="l">Disponibilidad</span></div><span class="v num">${hpT?Math.round(Math.max(0,100-pct(mpT,hpT)))+'%':'–'}</span><span class="l">${fmt(hpT)} h programadas · ${fmt1(mpT)} h de paro</span></div>
   <div class="card s3 tile-k kc" style="border-top-color:${paroH?'var(--bad)':'var(--line)'}"><div class="kt"><span class="l">Horas de paro</span></div><span class="v num">${fmt1(paroH)} h</span><span class="l">Sin preventivo${pTipo.Preventivo?' ('+fmt1(pTipo.Preventivo/60)+' h)':''}</span></div>
   <div class="card s3 tile-k kc"><div class="kt"><span class="l">Limo</span></div><span class="v num">${conInt.length?Math.round(pct(suma(conInt,'limo'),suma(conInt,'int')))+'%':'–'}</span><span class="l">${conInt.length?`${fmt(suma(conInt,'limo'))} m³ de ${fmt(suma(conInt,'int'))} m³ a tolva`:'Solo trituradoras: carga a tolva contra producción'}</span></div>
   <section class="card s12"><h3>Producción diaria contra la meta</h3><p class="cap">m³ por día y planta. La marca negra es la meta de ese día: la meta del mes repartida según los turnos programados (días hábiles y horas de cada planta).</p>
    <div class="legend">${plsV.map(p=>`<span><i style="background:${colPl(p.n)}"></i>${esc(corto(p.n))}</span>`).join('')}<span><i class="ln"></i>Meta del día</span></div>
    <div class="scols">${serie.map(([d,v,c])=>{const t=v.reduce((a,b)=>a+b,0);return`<div class="c ${t?'':'z'} ${habil(d)?'':'nh'}" title="${dmy(d)}: ${fmt(t)} m³ de ${fmt(c)} (${c?Math.round(t/c*100):0}%)${v.length>1?' · '+plsV.map((p,k)=>corto(p.n)+' '+fmt(v[k])).join(' · '):''}"><em class="num">${t?fmt(t):''}</em><div class="cbox" style="height:${Math.max(t,c)/smx*200}px">${c?`<b class="capm" style="bottom:${c/smx*200}px"></b>`:''}<div class="stk" style="height:${t?Math.max(3,t/smx*200):3}px">${plsV.map((p,k)=>v[k]?`<i style="flex:${v[k]};background:${colPl(p.n)}"></i>`:'').join('')}</div></div><span>${+d.slice(8)}</span></div>`}).join('')}</div></section>
   ${opsL.length?`<div class="s12 sechd"><h3>Rendimiento por operador</h3><span class="note">Turnos reportados en la app · m³ contra la meta de sus turnos</span></div>
   ${opsL.map(o=>{const r=o.cap?o.m3/o.cap:0;return`<section class="card s4 tcard"><div class="th"><div><b>${esc(o.n)}</b><div class="note">${o.t} turno${o.t===1?'':'s'} · ${[...o.pls].join(', ')}</div></div><span class="pill ${nivel(r)}">${Math.round(r*100)}%</span></div>
    <div class="big num">${fmt(o.m3)} <span class="note" style="font-size:13px;font-weight:500">m³ de ${fmt(o.cap)}</span></div><div class="bar"><i style="width:${Math.min(100,r*100)}%;background:var(--${nivel(r)})"></i></div>
    <div class="kv num"><div><b>${o.t?fmt(o.m3/o.t):'–'}</b>m³ por turno</div><div><b>${o.h?fmt1(o.m3/o.h):'–'}</b>m³ por hora</div><div><b style="${o.paro?'color:var(--bad)':''}">${fmt1(o.paro/60)} h</b>Paros en sus turnos</div><div><b>${fmt1(o.h)} h</b>Horas de turno</div></div></section>`}).join('')}`:''}
   <section class="card s6"><h3>Por planta</h3><p class="cap">Producción contra la meta a la fecha</p>
    <div class="tbl"><table><thead><tr><th>Planta</th><th style="text-align:right">m³</th><th style="text-align:right">Meta</th><th style="text-align:right">%</th><th style="text-align:right">Días</th><th style="text-align:right">Paros</th></tr></thead><tbody>
    ${porPl.map(x=>`<tr><td><span class="sw3" style="background:${colPl(x.p.n)}"></span>${esc(x.p.n)}<br><span class="note">${x.p.cap} m³/h · ${esc(x.p.ub)}${x.p.est!=='Operando'?' · '+esc(x.p.est):''}</span></td><td class="num" style="text-align:right"><b>${fmt(x.m)}</b></td><td class="num" style="text-align:right">${fmt(x.rn.cap)}</td><td style="text-align:right">${x.rn.cap?`<span class="pill ${nivel(x.rn.rel)}">${Math.round(x.rn.rel*100)}%</span>`:'–'}</td><td class="num" style="text-align:right">${x.d}</td><td class="num" style="text-align:right">${fmt1(x.par)} h</td></tr>`).join('')}</tbody></table></div></section>
   <section class="card s6"><h3>Por turno</h3><p class="cap">Promedio de cada turno contra su meta</p>
    ${Object.keys(porT).length?`<div class="tbl"><table><thead><tr><th>Turno</th><th style="text-align:right">Reportes</th><th style="text-align:right">m³</th><th style="text-align:right">m³ por turno</th><th style="text-align:right">%</th></tr></thead><tbody>${Object.values(porT).sort((a,b)=>a.k.localeCompare(b.k)).map(o=>`<tr><td><span class="sw3" style="background:${colPl(o.p.n)}"></span>${esc(o.k)}</td><td class="num" style="text-align:right">${o.n}</td><td class="num" style="text-align:right"><b>${fmt(o.m3)}</b></td><td class="num" style="text-align:right">${fmt(o.m3/o.n)}</td><td style="text-align:right">${o.cap?`<span class="pill ${nivel(o.m3/o.cap)}">${Math.round(o.m3/o.cap*100)}%</span>`:'–'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="note">Todavía no hay reportes por turno en este mes.</p>'}</section>
   <section class="card s6"><h3>Por producto</h3><p class="cap">m³ pasados a pila contra la meta de cada producto (mezcla de cada planta)</p>
    <div class="tbl"><table><thead><tr><th>Producto</th><th style="text-align:right">m³</th><th style="text-align:right">Meta a la fecha</th><th style="text-align:right">%</th><th style="text-align:right">Meta del mes</th></tr></thead><tbody>
    ${ppM.map(x=>`<tr class="${x.v||x.mm?'':'cero'}"><td>${esc(x.n)}</td><td class="num" style="text-align:right"><b>${fmt(x.v)}</b></td><td class="num" style="text-align:right">${x.mf?fmt(x.mf):'–'}</td><td style="text-align:right">${x.mf?`<span class="pill ${nivel(x.v/x.mf)}">${Math.round(x.v/x.mf*100)}%</span>`:'–'}</td><td class="num note" style="text-align:right">${x.mm?fmt(x.mm):'–'}</td></tr>`).join('')}
    <tr class="tot"><td><b>Total</b></td><td class="num" style="text-align:right"><b>${fmt(suma(ppM,'v'))}</b></td><td class="num" style="text-align:right"><b>${fmt(suma(ppM,'mf'))}</b></td><td></td><td class="num" style="text-align:right"><b>${fmt(suma(ppM,'mm'))}</b></td></tr>
    <tr class="limo"><td>Limo<br><small class="note">integral − producto terminado</small></td><td class="num" style="text-align:right"><b>${conInt.length?fmt(suma(conInt,'limo')):'–'}</b>${conInt.length?`<br><small class="note">${Math.round(pct(suma(conInt,'limo'),suma(conInt,'int')))}% del integral</small>`:''}</td><td colspan="3"></td></tr></tbody></table></div></section>
   <section class="card s6"><h3>Horas de paro por tipo</h3><p class="cap">Como el KPI de causales de incumplimiento de la planta</p>
    ${tiposOrd.length?`<div class="hbars">${tiposOrd.map(k=>`<div><span>${esc(tipoCorto(k))}</span><i><b style="width:${pTipo[k]/tx*100}%;background:${TC[k]}"></b></i><em class="num">${fmt1(pTipo[k]/60)} h</em></div>`).join('')}</div>`:'<p class="note">Sin paros.</p>'}</section>
   <section class="card s12"><h3>Causas de paro</h3><p class="cap">Horas por causa, sin el preventivo</p>
    ${czs.length?`<div class="hbars">${czs.slice(0,8).map(([n,v])=>`<div><span>${esc(n)}</span><i><b style="width:${v/czx*100}%;background:var(--bad)"></b></i><em class="num">${fmt1(v/60)} h</em></div>`).join('')}</div>`:'<p class="note">Sin paros.</p>'}</section>
  </div>`;
  $('#fm').onchange=e=>{DS.mes=e.target.value;renderDash()};
  $('#fp').onchange=e=>{PL=e.target.value;store.set(PLK,PL);renderDash()};conectarAbiertos();
  $('#xls').onclick=()=>excel(`Trituracion_${DS.mes}_${(PL||'Todas').replace(/\s+/g,'_')}.xlsx`,[
    ['Por día',[['Fecha','Planta','Producto terminado m³','Meta m³','% de la meta','Capacidad instalada m³','Horas programadas','Integral m³','Limo m³','Minutos de paro','Minutos de preventivo'],...ds.map(d=>[d.f,d.pl,d.m3,Math.round(d.cap),d.cap?Math.round(d.m3/d.cap*1000)/10:'',Math.round(d.capI),d.hpc,d.int,d.limo,d.mp,d.mv])]],
    ['Por turno',[['Fecha','Planta','Turno','Operador','m³','Meta del turno m³','% de la meta','Minutos de paro','Corte registrado'],...TT.map(x=>[x.r.f,x.p.n,x.t.t,x.r.op,x.m3,Math.round(x.cap),x.cap?Math.round(x.m3/x.cap*1000)/10:'',x.paro,x.r.ts||''])]],
    ['Carga a tolva',[['Fecha','Planta','Turno','Desde','Hasta','Minutos','Cubetas','m³ integral','Operador'],...X.alim.filter(a=>a.f>=desde&&a.f<=hasta&&enPlanta(a.pl,PL)).map(a=>[a.f,a.pl,a.t,a.i,a.fin,a.min,a.cub,a.m3,a.op])]],
    ['Paros',[['Fecha','Planta','Turno','Tipo','Causa','Equipo','Inicio','Fin','Minutos','Qué pasó','Estado'],...paros.map(x=>[x.f,x.pl,x.t,x.tp,x.c,x.e,x.i,x.fin,x.m,x.tx,x.est])]],
    ['Por producto',[['Producto','m³','Meta a la fecha m³','Meta del mes m³'],...pp,['Limo (integral − producto terminado)',Math.round(suma(conInt,'limo')*10)/10,'','']]]]);
}

let XLSXP=null;
function cargarXLSX(){return XLSXP||(XLSXP=new Promise((ok,ko)=>{if(window.XLSX)return ok();const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=()=>{XLSXP=null;ko(new Error('No se pudo cargar el generador de Excel'))};document.head.appendChild(s)}))}
async function excel(nombre,hojas){try{await cargarXLSX();const wb=XLSX.utils.book_new();hojas.forEach(([n,a])=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),n.slice(0,31)));XLSX.writeFile(wb,nombre)}catch(e){toast(e.message)}}

/* ===================== Bases de datos ===================== */
const BDH=[['Reportes','Un reporte por planta y turno: quién operó, horas de alimentación, paros, m³ y limo'],['Produccion','m³ por producto de cada reporte (y cubetas si se escribieron en cubetas)'],['Paros','Cada paro: planta, turno, tipo, causa, equipo, desde, hasta, minutos y qué pasó'],['Totales','Totales diarios por planta para el Resumen Duracreto'],['Plantas','Plantas, capacidad, tamaño de cubetas y estado'],['Turnos','Horario de los turnos con fecha de vigencia'],['Personal','Operadores y técnicos'],['Productos','Productos de trituración'],['Mezcla','Cómo se reparte la meta de cada planta entre sus productos (%)'],['Causas','Causas de paro y su tipo']];
let bdVer='';const BDC={};
async function renderBD(){
  $('#main').innerHTML=`<div class="grid"><section class="card s12"><h3>Bases de datos · BD_Control_Trituracion</h3><p class="cap">Solo lectura · vea cada hoja o descárguela en Excel</p><div class="tbl"><table><thead><tr><th>Hoja</th><th>Qué guarda</th><th></th></tr></thead><tbody>
   ${BDH.map(r=>`<tr><td><b>${r[0]}</b></td><td class="note">${r[1]}</td><td style="text-align:right;white-space:nowrap"><button class="btn small ghost" data-ver="${r[0]}">Ver</button> <button class="btn small ghost" data-xl="${r[0]}">Excel</button></td></tr>`).join('')}</tbody></table></div></section>
   <section class="card s12" id="bdv" ${bdVer?'':'hidden'}></section></div>`;
  const leer=async n=>{if(BDC[n])return BDC[n];const j=await api('trit_bd',{hoja:n});if(!j.ok)throw new Error(j.error);return BDC[n]=j.filas};
  document.querySelectorAll('[data-ver]').forEach(b=>b.onclick=async()=>{bdVer=b.dataset.ver;const v=$('#bdv');v.hidden=false;v.innerHTML='<p class="note">Cargando…</p>';
    try{const f=await leer(bdVer);const n=f.length-1;v.innerHTML=`<h3>${bdVer}</h3><p class="cap">${fmt(n)} filas${n>300?' · se muestran las últimas 300':''}</p><div class="tbl"><table><thead><tr>${f[0].map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${f.slice(1).slice(-300).reverse().map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;v.scrollIntoView({behavior:'smooth'})}
    catch(e){if(e.message!=='sesion')v.innerHTML=`<p class="note">${esc(e.message)}</p>`}});
  document.querySelectorAll('[data-xl]').forEach(b=>b.onclick=async()=>{try{const f=await leer(b.dataset.xl);excel(`BD_Trituracion_${b.dataset.xl}_${D.hoy}.xlsx`,[[b.dataset.xl,f]])}catch(e){if(e.message!=='sesion')toast(e.message)}});
}

/* ===================== Arranque ===================== */
/* Lo último cargado se guarda en este dispositivo (por usuario); al entrar se muestra al instante y se actualiza en segundo plano.
 * ⟳ y recargar la página siempre traen todo del servidor. Al cerrar sesión, index.html borra este dato (lista CACHES). */
const CK='dc_trit_cache_v1';
function guardarCache(j){try{localStorage.setItem(CK,JSON.stringify({u:S.u,t:Date.now(),d:j}))}catch(e){try{localStorage.removeItem(CK)}catch(_){}}}
function leerCache(){const c=store.get(CK);return c&&S&&c.u===S.u&&c.d&&c.d.ok?c:null}
function usarDatos(j){D=j;delete D._capM;D.alim=D.alim||[];D.dias=D.dias||[];aplicarCola();Object.keys(CACHE).forEach(k=>delete CACHE[k]);Object.keys(BDC).forEach(k=>delete BDC[k]);
  if(PL===null){const g=store.get(PLK);PL=g!==null&&(g===''||D.plantas.some(p=>p.n===g))?g:''}}
async function recargar(){const j=await api('trit_data');if(!j.ok)throw new Error(j.error||'No se pudo leer Trituración');guardarCache(j);usarDatos(j)}
async function refrescoFondo(){const b=$('#refb');b&&b.classList.add('spin');
  try{await recargar();const ae=document.activeElement,escribiendo=ae&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName);
    if(view==='home'&&!escribiendo){const y=scrollY;render();if(!menuAbierto)scrollTo(0,y)}}
  catch(e){}finally{const b2=$('#refb');b2&&b2.classList.remove('spin')}}
async function boot(){const c=cargaForzada()?null:leerCache();
  if(c){try{usarDatos(c.d);render();refrescoFondo();return}catch(e){D=null}}
  pantallaCarga('Cargando Trituración…');
  try{await recargar();render()}
  catch(e){if(e.message!=='sesion')$('#app').innerHTML=`<div class="wrap" style="min-height:100vh;display:grid;place-items:center;text-align:center"><div><img src="${temaActual()==='dark'?LOGO_D:LOGO_L}" alt="Duracreto" style="width:200px;max-width:60vw;margin:0 auto 18px;display:block"><p>${esc(e.message)}</p><button class="btn small ghost" onclick="location.reload()">Reintentar</button> <a class="btn small ghost" href="./" style="text-decoration:none">Volver a Duracreto 360</a></div></div>`}}
setInterval(()=>{if(D&&document.visibilityState==='visible'&&Date.now()-((leerCache()||{}).t||0)>300000)refrescoFondo()},60000);
if(S&&S.token&&ROL()){boot().then(()=>{pintarCola();procesarCola()})}
