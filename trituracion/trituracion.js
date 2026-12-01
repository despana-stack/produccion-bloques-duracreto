/* Trituración de agregados · lógica de la página (módulo de Duracreto 360)
   1-dic-2026, chat «Trituración». Decisiones: claude/decisiones-trituracion.md · Mapa: claude/mapa-codigo.md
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
const operando=()=>D.plantas.filter(p=>p.est==='Operando');
const corto=n=>{const m=String(n).match(/T-0\d/);return m?m[0]:n};
const enPlanta=(pl,sel)=>!sel||pl===sel;
const prodN=id=>(D.prods.find(p=>p.id===id)||{n:id}).n;
const PCOL={'T-02 Telsmith':['#eb6834','#d95926'],'T-03 Metso':['#2a78d6','#3987e5']};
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
 out:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"></path></svg>'};
const bz=(l,bg,c)=>`<span class="bz" style="background:${bg};color:${c}" aria-hidden="true">${l}</span>`;

/* ===================== Turnos (misma regla que Trituracion.gs) ===================== */
/* Turnos vigentes de una planta en una fecha: el grupo con la fecha «Desde» más reciente entre los de esa planta y los generales */
function turnosDe(planta,fecha){const c=D.turnos.filter(x=>(!x.pl||x.pl===planta)&&x.d<=fecha);if(!c.length)return[];
  const d=c.reduce((m,x)=>x.d>m?x.d:m,''),g=c.filter(x=>x.d===d),esp=g.filter(x=>x.pl===planta);return(esp.length?esp:g).slice().sort((a,b)=>minOf(a.i)-minOf(b.i))}
/* Turno al que pertenece la hora actual (un turno que cruza la medianoche pertenece al día en que empezó) */
function turnoAhora(planta){const f=D.hoy,m=minOf(D.ahora);
  for(const t of turnosDe(planta,f)){const r=(m-minOf(t.i)+1440)%1440;if(r<largo(t.i,t.f)&&!(minOf(t.i)>minOf(t.f)&&m<minOf(t.f)))return{fecha:f,t}}
  const ay=addD(f,-1);for(const t of turnosDe(planta,ay))if(minOf(t.i)>minOf(t.f)&&m<minOf(t.f))return{fecha:ay,t};
  return null}
/* El turno más reciente que ya terminó (para proponer qué reportar) */
function ultimoTurnoTerminado(planta){const ahora=D.hoy+' '+D.ahora,lista=[];
  for(let k=-3;k<=0;k++){const f=addD(D.hoy,k);turnosDe(planta,f).forEach(t=>{const fin=minOf(t.i)>minOf(t.f)?addD(f,1)+' '+t.f:f+' '+t.f;if(fin<=ahora)lista.push({fecha:f,t,fin})})}
  return lista.sort((a,b)=>a.fin<b.fin?-1:1).pop()||null}
const repDe=(f,pl,t)=>D.rep.find(r=>r.f===f&&r.pl===pl&&r.t===t);
const cubierto=(f,pl,t)=>D.rep.some(r=>r.f===f&&r.pl===pl&&r.t.split(' + ').includes(t)); // el histórico del sheet trae «Turno 1 + Turno 2» en un solo reporte
const paroAbierto=pl=>D.paros.find(p=>p.est==='Abierto'&&p.pl===pl);
const habil=f=>{const dw=dOf(f).getDay(),s=String(D.cfg.dias||'Lun-Sáb').toLowerCase();if(/lun-vie/.test(s))return dw>=1&&dw<=5;if(/lun-dom|todos/.test(s))return true;return dw>=1&&dw<=6};
function diasHabiles(f0,f1){let n=0;for(let d=f0;d<=f1;d=addD(d,1))if(habil(d))n++;return n}
const metaDia=f=>{const ym=f.slice(0,7);return D.cfg.meta/Math.max(1,diasHabiles(ym+'-01',finMes(ym)))};
const equilDia=f=>{const ym=f.slice(0,7);return D.cfg.equil/Math.max(1,diasHabiles(ym+'-01',finMes(ym)))};
const suma=(a,k)=>a.reduce((s,x)=>s+(Number(x[k])||0),0);
/* Rendimiento de un conjunto de reportes: m³ por hora de alimentación, solo de los reportes que tienen horas */
function rend(reps){const c=reps.filter(r=>r.ha!==null&&r.ha>0);const h=suma(c,'ha'),m=suma(c,'m3');
  const cap=c.reduce((s,r)=>s+r.ha*((plantaDe(r.pl)||{}).cap||0),0);return{h,m,mh:h?m/h:0,cap:h?cap/h:0,rel:cap?m/cap:0,n:c.length}}
const relPill=r=>`<span class="pill ${r>=.95?'ok':r>=.8?'warn':'bad'}">${Math.round(r*100)}% de la capacidad</span>`;
const tipoCorto=t=>t==='Mecánica · equipo de trituración'?'Mecánica · trituración':t==='Mecánica · equipo amarillo'?'Mecánica · equipo amarillo':t;

/* ===================== Armazón (igual que Bloques y Prefabricados) ===================== */
function tabs(){const t=[];if(can('prod')||can('paro'))t.push(['registro','Registro','reg']);if(can('rep'))t.push(['rep','Reporte del día','rep']);if(can('dash'))t.push(['dash','Dashboard','dash']);if(can('bd'))t.push(['bd','Bases de datos','bd']);return t}
function menuFijo(){return escritorio()&&store.get(MFIJO)!==false}
function negociosMenu(){const n=Object.assign({},S.negocios||{}),out=[];
  if(n.bloques||S.rol)out.push({id:'bloques',nom:'Bloques',l:'B',bg:'#F9D600',c:'#12130F',ir:()=>{store.set(MOD,'bloques');location.href='./'}});
  if(n.prefabricados)out.push({id:'prefabricados',nom:'Prefabricados',l:'P',bg:'#12130F',c:'#F9D600',ir:()=>{location.href='prefabricados.html'}});
  out.push({id:'trituracion',nom:'Trituración',l:'T',bg:'#F49A29',c:'#12130F',cur:true});
  if(n.concreto)out.push({id:'concreto',nom:'Concreto',l:'C',bg:'#A0A19F',c:'#12130F',prox:true});
  if(S.ruta)out.push({id:'ruta',nom:'Despachos',l:'D',bg:'#F49A29',c:'#12130F',ir:()=>{location.href='ruta.html'}});
  return out}
function render(){
  const T=tabs();if(!T.length){$('#app').innerHTML='<div class="empty">Su usuario no tiene secciones en Trituración.</div>';return}
  if(!T.find(x=>x[0]===tab))tab=T[0][0];store.set(TABK,tab);
  const secc=T.find(x=>x[0]===tab)[1],negs=negociosMenu(),fijo=menuFijo(),varios=negs.length>1;
  const chip=`<button class="mchip ${varios?'sel':''}" data-mchip style="--mc:#F49A29;--mci:#12130F" aria-label="Negocio actual: Trituración${varios?'. Cambiar de negocio':''}">${bz('T','#F49A29','#12130F')}Trituración${varios?' ▾':''}</button>`;
  const grupo=D.yo&&D.rol==='LIDER'?'Trituración · '+D.sitio:(ROLNOM[D.rol]||D.rol)+' · '+D.sitio;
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
  $('#refb').onclick=async()=>{if(view!=='home'&&!confirm('Se borrará lo que lleva escrito en el formulario. ¿Actualizar?'))return;$('#refb').classList.add('spin');try{await recargar()}catch(e){toast(e.message)}view='home';render()};
}
let _esc=escritorio();addEventListener('resize',()=>{clearTimeout(window._rt);window._rt=setTimeout(()=>{if(!D||escritorio()===_esc)return;_esc=escritorio();menuAbierto=false;if(view==='home')render();else document.documentElement.classList.toggle('mnu-fijo',menuFijo())},200)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&menuAbierto&&!escritorio())abrirMenu(false)});

const plantaSel=()=>`<div class="plsel" role="group" aria-label="Planta">${D.plantas.map(p=>`<button class="${PL===p.n?'on':''}" data-pl="${esc(p.n)}">${esc(p.n)}</button>`).join('')}<button class="${PL===''?'on':''}" data-pl="">Ambas</button></div>`;
function conectarPlanta(fn){document.querySelectorAll('[data-pl]').forEach(b=>b.onclick=()=>{PL=b.dataset.pl;store.set(PLK,PL);fn()})}
const plTxt=()=>PL||'Ambas plantas';
const estPlanta=p=>p.est==='Operando'?'<span class="pill ok">Operando</span>':`<span class="pill bad">${esc(p.est)}${p.estD?' desde '+dm(p.estD):''}</span>`;

/* ===================== Registro ===================== */
function renderRegistro(){
  if(view==='turno')return formTurno();if(view==='paro')return formParo();if(view==='cerrar')return formCerrar();
  const h=Number(D.ahora.slice(0,2)),abiertos=D.plantas.map(p=>paroAbierto(p.n)).filter(Boolean);
  const faltan=can('prod')?operando().map(p=>{const u=ultimoTurnoTerminado(p.n);return u&&!cubierto(u.fecha,p.n,u.t.t)&&!D.paros.some(x=>x.f===u.fecha&&x.pl===p.n&&x.t===u.t.t&&x.tp!=='Preventivo'&&x.est==='Cerrado'&&x.m>=largo(u.t.i,u.t.f))?{p,u}:null}).filter(Boolean):[];
  const reps=D.rep.slice().sort((a,b)=>(b.f+b.ti).localeCompare(a.f+a.ti)).slice(0,5);
  $('#main').innerHTML=`<div class="col"><div class="hello"><h2>${h<12?'Buenos días':h<18?'Buenas tardes':'Buenas noches'}, ${esc(String(S.nombre||'').split(/\s+/)[0])}</h2>
   <p>Trituración ${esc(D.sitio)} · ${diaN(D.hoy)} ${dmy(D.hoy)}</p></div>
   ${faltan.map(x=>`<div class="warnbox">Falta el reporte de ${esc(x.p.n)} · ${esc(x.u.t.t)} del ${diaN(x.u.fecha)} ${dmy(x.u.fecha)}.</div>`).join('')}
   <div class="pstate">${D.plantas.map(p=>{const a=paroAbierto(p.n),ta=p.est==='Operando'?turnoAhora(p.n):null;
     return`<div class="pst ${a?'bad':''}" style="--pc:${colPl(p.n)}"><div class="h"><b>${esc(p.n)}</b>${a?'<span class="pill bad">En paro</span>':estPlanta(p)}</div>
      <span class="note">${a?`${esc(a.c)}${a.e?' · '+esc(a.e):''} desde las ${h12(a.i)}${a.f!==D.hoy?' del '+dm(a.f):''} · avisó ${esc(a.n.split(' ')[0])}`:ta?`${esc(ta.t.t)} · ${h12(ta.t.i)} a ${h12(ta.t.f)}`:p.est==='Operando'?'Fuera de turno':'No se reporta mientras esté en reparación'}</span>
      ${a&&can('paro')?`<button class="btn small dark" data-cerrar="${a.id}">Terminar paro</button>`:''}</div>`}).join('')}</div>
   <div class="tiles">
    ${can('prod')?`<button class="tile t1" data-f="turno"><div class="ic">${IC.turno}</div><div><b>Reporte de turno</b><span>Producción por pila, horas de alimentación y paros del turno</span></div></button>`:''}
    ${can('paro')?`<button class="tile t4" data-f="paro"><div class="ic">${IC.paro}</div><div><b>Avisar paro</b><span>Avisa en el momento al jefe de planta y a la gerencia</span></div></button>`:''}
    <div class="tile t3 prox-t" aria-disabled="true"><div class="ic">${IC.diesel}</div><div><b>Diésel</b><span>Despachos del camión cisterna por equipo</span></div><span class="prox">Próximamente</span></div>
   </div>
   <div class="recent"><h3>Últimos reportes de turno</h3><ul>${reps.length?reps.map(r=>`<li><span>${dm(r.f)} · ${corto(r.pl)} · ${esc(r.t)}<br><span class="note">${esc(r.op)}</span></span><b class="num">${fmt(r.m3)} m³</b></li>`).join(''):'<li><span>Todavía no hay reportes.</span></li>'}</ul></div></div>`;
  document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{view=b.dataset.f;render()});
  document.querySelectorAll('[data-cerrar]').forEach(b=>b.onclick=()=>{PAROSEL=b.dataset.cerrar;view='cerrar';render()});
}
function formHead(t,s){return`<div class="formhead"><button id="back" type="button" aria-label="Volver">←</button><div><h2>${t}</h2><p>${s}</p></div></div>`}
function volver(){view='home';render()}
function marcarErr(k,msg){const f=document.querySelector(`[data-k="${k}"]`);if(f){f.classList.add('err');f.scrollIntoView({behavior:'smooth',block:'center'})}toast(msg)}
document.addEventListener('input',e=>{const f=e.target.closest&&e.target.closest('.field.err');if(f)f.classList.remove('err')});
async function enviar(btn,accion,rec,ok){btn.disabled=true;const t=btn.textContent;btn.textContent='Guardando…';
  try{const j=await api(accion,{rec});if(!j.ok)throw new Error(j.error||'No se pudo guardar');await recargar();view='home';render();toast(ok(j))}
  catch(e){if(e.message!=='sesion'){toast(e.message);btn.disabled=false;btn.textContent=t}}}
function choice(id,opts,sel){return`<div class="choice-grid" id="${id}">${opts.map(([v,t,s])=>`<button type="button" class="choice" data-v="${esc(v)}" aria-pressed="${v===sel}">${t}${s?`<small>${s}</small>`:''}</button>`).join('')}</div>`}
function conectarChoice(fn){document.querySelectorAll('.choice-grid').forEach(g=>g.querySelectorAll('.choice').forEach(c=>c.onclick=()=>{g.querySelectorAll('.choice').forEach(x=>x.setAttribute('aria-pressed','false'));c.setAttribute('aria-pressed','true');fn&&fn(g.id,c.dataset.v)}))}
const minFecha=()=>can('todas')?'':addD(D.hoy,-D.cfg.diasLider);
const causasOpts=sel=>{const g={};D.causas.filter(c=>c.act&&c.tp!=='Preventivo').forEach(c=>(g[c.tp]=g[c.tp]||[]).push(c));
  return`<option value="">Elija la causa…</option>`+Object.keys(g).map(tp=>`<optgroup label="${esc(tipoCorto(tp))}">${g[tp].map(c=>`<option value="${c.id}" ${c.id===sel?'selected':''}>${esc(c.n)}</option>`).join('')}</optgroup>`).join('')};
const equiposOpts=(pl,sel)=>`<option value="">Sin equipo específico</option>`+D.equipos.filter(e=>!e.pl||e.pl===pl).map(e=>`<option value="${esc(e.id)}" ${e.id===sel?'selected':''}>${esc(e.n)}</option>`).join('');

/* ---------- Reporte de turno ---------- */
let F=null;
function nuevoForm(){const pl=(operando()[0]||D.plantas[0]).n,u=ultimoTurnoTerminado(pl)||turnoAhora(pl)||{fecha:D.hoy,t:turnosDe(pl,D.hoy)[0]};
  const yo=D.personal.find(x=>x.u&&x.u.toLowerCase()===String(S.u).toLowerCase());
  F={fecha:u.fecha,planta:pl,turno:u.t?u.t.t:'',op:yo?yo.n:'',apoyo:[],ia:'',fa:'',cub:'',unidad:store.get(UNK)||'m3',items:{},paros:[],obs:'',prev:null};cargarExistente()}
function cargarExistente(){const r=repDe(F.fecha,F.planta,F.turno);F.prev=r||null;if(!r)return;
  F.op=r.op&&!/^Sin dato/.test(r.op)?r.op:F.op;F.apoyo=r.ap?r.ap.split(/,\s*/).filter(Boolean):[];F.ia=r.ia;F.fa=r.fa;F.cub=r.cub===null?'':r.cub;F.obs=/^Tomado|^Paro anotado/.test(r.obs)?'':r.obs;
  F.items={};D.prod.filter(x=>x.r===r.r).forEach(x=>F.items[x.id]=F.unidad==='cub'&&x.c!==null?x.c:x.q);if(Object.keys(F.items).length&&F.unidad==='cub'&&D.prod.some(x=>x.r===r.r&&x.c===null))F.unidad='m3'}
function turnoSel(){return turnosDe(F.planta,F.fecha).find(t=>t.t===F.turno)||null}
function formTurno(){
  if(!F)nuevoForm();
  const p=plantaDe(F.planta),ts=turnosDe(F.planta,F.fecha);if(!ts.find(t=>t.t===F.turno)){F.turno=ts.length?ts[0].t:'';cargarExistente()}
  const t=turnoSel(),ya=D.paros.filter(x=>x.f===F.fecha&&x.pl===F.planta&&x.t===F.turno&&x.o!=='Automático');
  const ops=D.personal.slice().sort((a,b)=>(a.p==='Operador de controles'?0:1)-(b.p==='Operador de controles'?0:1));
  $('#main').innerHTML=`<div class="col">${formHead(F.prev?'Corregir reporte de turno':'Reporte de turno','Planta de trituración '+esc(D.sitio)+(F.prev?' · reemplaza el reporte guardado':''))}
   ${F.prev?`<div class="warnbox">Ya hay un reporte de ${esc(F.planta)} · ${esc(F.turno)} del ${dmy(F.fecha)} (${fmt(F.prev.m3)} m³, ${esc(F.prev.n.split(' ')[0])}). Lo que guarde ahora lo reemplaza.</div>`:''}
   <div class="field" data-k="planta"><span class="lbl">Planta</span>${choice('cPlanta',D.plantas.map(x=>[x.n,esc(x.n),x.est==='Operando'?'Capacidad '+fmt(x.cap)+' m³/h':esc(x.est)]),F.planta)}</div>
   <div class="field" data-k="fecha"><label for="fFecha">Fecha en que empezó el turno</label><input class="in-ctl" type="date" id="fFecha" value="${F.fecha}" max="${D.hoy}" ${minFecha()?`min="${minFecha()}"`:''}></div>
   <div class="field" data-k="turno"><span class="lbl">Turno</span>${ts.length?choice('cTurno',ts.map(x=>[x.t,esc(x.t),h12(x.i)+' a '+h12(x.f)]),F.turno):'<p class="note">No hay turnos configurados para esta fecha.</p>'}</div>
   <div class="field" data-k="op"><label for="fOp">Operador de controles (quién reporta)</label><select class="in-ctl" id="fOp"><option value="">Elija…</option>${ops.map(x=>`<option ${x.n===F.op?'selected':''}>${esc(x.n)}</option>`).join('')}</select><span class="hint">Si rotaron, elija quién operó la planta en este turno.</span></div>
   <div class="field"><span class="lbl">Apoyaron en el turno <span class="note">(opcional)</span></span><div class="chips">${D.personal.filter(x=>x.n!==F.op).map(x=>`<button type="button" class="chipb" data-ap="${esc(x.n)}" aria-pressed="${F.apoyo.includes(x.n)}">${esc(x.n)}<small>${esc(x.p)}</small></button>`).join('')}</div></div>
   <div class="row2"><div class="field" data-k="ia"><label for="fIa">Inicio de alimentación</label><input class="in-ctl" type="time" id="fIa" value="${F.ia}"></div>
    <div class="field" data-k="fa"><label for="fFa">Fin de alimentación</label><input class="in-ctl" type="time" id="fFa" value="${F.fa}"></div></div>
   ${t&&t.prev?`<p class="note" style="margin:-6px 0 14px">Desde las ${h12(t.i)} hasta el inicio de la alimentación se marca solo el mantenimiento preventivo (hasta ${D.cfg.prevMax} min). Lo que pase de eso queda como paro.</p>`:''}
   <h3 class="lch">Paros del turno</h3>
   <div id="lParos">${ya.map(x=>`<div class="parow done"><div><b>${esc(x.c)}</b>${x.e?' · '+esc(x.e):''}<br><span class="note">${h12(x.i)} a ${x.fin?h12(x.fin):'…'}${x.m?' · '+durTxt(x.m):''}${x.tx?' · '+esc(x.tx):''}</span></div>${x.est==='Abierto'?'<span class="pill bad">Abierto</span>':'<span class="pill blue">Avisado</span>'}</div>`).join('')}
    ${F.paros.map((x,i)=>`<div class="parow" data-pi="${i}"><div class="row2"><div class="field"><label>Causa</label><select class="in-ctl" data-pk="causa">${causasOpts(x.causa)}</select></div><div class="field"><label>Equipo</label><select class="in-ctl" data-pk="equipo">${equiposOpts(F.planta,x.equipo)}</select></div></div>
     <div class="row2"><div class="field"><label>Desde</label><input class="in-ctl" type="time" data-pk="ini" value="${x.ini}"></div><div class="field"><label>Hasta</label><input class="in-ctl" type="time" data-pk="fin" value="${x.fin}"></div></div>
     <div class="field"><label>Qué pasó</label><input class="in-ctl" data-pk="texto" value="${esc(x.texto)}" placeholder="Ej.: se rompió la malla del piso 3/4"></div><button type="button" class="btn small ghost" data-pdel="${i}">Quitar este paro</button></div>`).join('')}
    ${!ya.length&&!F.paros.length?'<p class="note">Sin paros en este turno (aparte del preventivo).</p>':''}</div>
   <button type="button" class="btn ghost" id="addParo" style="width:100%;margin:4px 0 18px">+ Agregar un paro</button>
   <h3 class="lch">Producción por pila</h3>
   <div class="field"><span class="lbl">¿Cómo lo va a escribir?</span>${choice('cUni',[['m3','En m³',''],['cub','En cubetas de cargadora',(p?p.cubC:2.4)+' m³ cada una']],F.unidad)}</div>
   <div class="matgrid">${D.prods.map(x=>`<div class="field"><label for="q_${x.id}">${esc(x.n)}</label><div class="uw"><input class="in-ctl" type="number" inputmode="decimal" min="0" step="any" id="q_${x.id}" data-q="${x.id}" value="${F.items[x.id]!==undefined?F.items[x.id]:''}" placeholder="0"><span class="u">${F.unidad==='cub'?'cub.':'m³'}</span></div></div>`).join('')}</div>
   <div class="field"><label for="fCub">Cubetas descargadas en la tolva <span class="note">(opcional, para calcular el limo)</span></label><div class="uw"><input class="in-ctl" type="number" inputmode="numeric" min="0" id="fCub" value="${F.cub}" placeholder="0"><span class="u">cub.</span></div><span class="hint">${p?esc(p.alim)+' · '+p.cubA+' m³ por cubeta':''}</span></div>
   <div class="summary" id="sumT"></div>
   <div class="field"><label for="fObs">Observación <span class="note">(opcional)</span></label><textarea class="in-ctl" id="fObs" placeholder="Ej.: se cambió la malla para sacar solo arena">${esc(F.obs)}</textarea></div>
   <button class="btn primary" id="ok">${F.prev?'Guardar corrección':'Guardar reporte de turno'}</button></div>`;
  $('#back').onclick=()=>{F=null;volver()};
  conectarChoice((g,v)=>{guardarCampos();if(g==='cPlanta'){F.planta=v;F.turno='';const u=ultimoTurnoTerminado(v);if(u&&u.fecha>=F.fecha)F.turno=u.t.t;cargarExistente();formTurno()}else if(g==='cTurno'){F.turno=v;cargarExistente();formTurno()}else if(g==='cUni'){convertirUnidad(v);formTurno()}});
  $('#fFecha').onchange=()=>{guardarCampos();F.fecha=$('#fFecha').value||D.hoy;cargarExistente();formTurno()};
  $('#fOp').onchange=()=>{guardarCampos();formTurno()};
  document.querySelectorAll('[data-ap]').forEach(b=>b.onclick=()=>{const n=b.dataset.ap,on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));F.apoyo=on?F.apoyo.concat([n]):F.apoyo.filter(x=>x!==n)});
  $('#addParo').onclick=()=>{guardarCampos();F.paros.push({causa:'',equipo:'',ini:'',fin:'',texto:''});formTurno();const l=document.querySelectorAll('.parow[data-pi]');l.length&&l[l.length-1].scrollIntoView({behavior:'smooth',block:'center'})};
  document.querySelectorAll('[data-pdel]').forEach(b=>b.onclick=()=>{guardarCampos();F.paros.splice(Number(b.dataset.pdel),1);formTurno()});
  document.querySelectorAll('#main input,#main select,#main textarea').forEach(i=>i.addEventListener('input',()=>{guardarCampos();resumenTurno()}));
  resumenTurno();
  $('#ok').onclick=()=>guardarTurno($('#ok'));
}
function guardarCampos(){if(!F||!$('#fOp'))return;F.op=$('#fOp').value;F.ia=$('#fIa').value;F.fa=$('#fFa').value;F.cub=$('#fCub').value;F.obs=$('#fObs').value;
  D.prods.forEach(x=>{const v=$('#q_'+x.id);if(v){if(v.value==='')delete F.items[x.id];else F.items[x.id]=v.value}});
  document.querySelectorAll('.parow[data-pi]').forEach(r=>{const p=F.paros[Number(r.dataset.pi)];r.querySelectorAll('[data-pk]').forEach(i=>p[i.dataset.pk]=i.value)})}
function convertirUnidad(u){if(u===F.unidad)return;const c=(plantaDe(F.planta)||{cubC:2.4}).cubC;
  Object.keys(F.items).forEach(k=>{const v=Number(F.items[k]);if(!isFinite(v))return;F.items[k]=u==='cub'?Math.round(v/c*10)/10:Math.round(v*c*100)/100});F.unidad=u;store.set(UNK,u)}
/* Cálculo igual al del servidor: horas de alimentación = fin − inicio − paros del turno (sin el preventivo) */
function calcTurno(){const t=turnoSel(),p=plantaDe(F.planta);if(!t||!p)return null;
  const m3=Object.values(F.items).reduce((s,v)=>s+(Number(v)||0),0)*(F.unidad==='cub'?p.cubC:1);
  const ya=D.paros.filter(x=>x.f===F.fecha&&x.pl===F.planta&&x.t===F.turno&&x.o!=='Automático').map(x=>({ini:x.i,fin:x.fin}));
  const todos=ya.concat(F.paros.filter(x=>x.ini&&x.fin));
  let prev=0,exc=0,horas=null,paroM=0;
  if(t.prev&&F.ia){const tard=rel(F.ia,t.i);if(tard>0&&tard<largo(t.i,t.f)){prev=Math.min(tard,D.cfg.prevMax);const cub=todos.reduce((s,x)=>{const a=rel(x.ini,t.i),b=rel(x.fin,t.i);return s+Math.max(0,Math.min(tard,b)-Math.max(prev,a))},0);exc=Math.max(0,tard-prev-cub)}}
  todos.forEach(x=>{const a=rel(x.ini,t.i),b=rel(x.fin,t.i);if(b>a)paroM+=b-a});
  if(F.ia&&F.fa){const a=rel(F.ia,t.i),b=rel(F.fa,t.i)||largo(t.i,t.f);let m=(b>a?b:b+1440)-a;todos.forEach(x=>{const pa=rel(x.ini,t.i),pb=rel(x.fin,t.i);m-=Math.max(0,Math.min(b,pb)-Math.max(a,pa))});m-=0;horas=Math.max(0,m/60)}
  const integral=F.cub!==''?Number(F.cub)*p.cubA:null;
  return{t,p,m3,prev,exc,horas,paroM,integral}}
function resumenTurno(){const x=calcTurno(),el=$('#sumT');if(!el)return;if(!x){el.innerHTML='';return}
  const mh=x.horas?x.m3/x.horas:0,r=x.p.cap?mh/x.p.cap:0;
  el.innerHTML=`<div><span>Producto terminado</span><b class="num">${fmt1(x.m3)} m³</b></div>
   <div><span>Horas de alimentación</span><b class="num">${x.horas===null?'Escriba inicio y fin':fmt1(x.horas)+' h'}</b></div>
   ${x.horas?`<div><span>Rendimiento</span><b class="num">${fmt1(mh)} m³/h ${relPill(r)}</b></div>`:''}
   ${x.prev?`<div><span>Mantenimiento preventivo</span><b class="num">${durTxt(x.prev)}</b></div>`:''}
   ${x.exc?`<div><span>Preventivo excedido (cuenta como paro)</span><b class="num" style="color:var(--bad)">${durTxt(x.exc)}</b></div>`:''}
   ${x.paroM?`<div><span>Paros del turno</span><b class="num">${durTxt(x.paroM)}</b></div>`:''}
   ${x.integral!==null?`<div><span>Integral a tolva · limo</span><b class="num">${fmt1(x.integral)} m³ · ${fmt1(x.integral-x.m3)} m³ (${x.integral?Math.round(pct(x.integral-x.m3,x.integral)):0}%)</b></div>`:''}
   ${x.integral!==null&&x.m3>x.integral?'<div class="errmsg">El producto terminado es mayor que lo que entró a la tolva: revise las cubetas.</div>':''}`}
async function guardarTurno(btn){guardarCampos();
  if(!F.fecha)return marcarErr('fecha','Elija la fecha');if(!F.turno)return marcarErr('turno','Elija el turno');if(!F.op)return marcarErr('op','Elija quién operó la planta');
  if((F.ia&&!F.fa)||(!F.ia&&F.fa))return marcarErr(F.ia?'fa':'ia','Escriba el inicio y el fin de la alimentación');
  const malo=F.paros.findIndex(x=>!x.causa||!x.ini||!x.fin);if(malo>=0){const r=document.querySelector(`.parow[data-pi="${malo}"]`);r&&r.scrollIntoView({behavior:'smooth',block:'center'});return toast('Complete la causa, desde y hasta de cada paro')}
  const items=Object.keys(F.items).map(id=>F.unidad==='cub'?{id,cub:F.items[id]}:{id,m3:F.items[id]}).filter(x=>Number(x.cub||x.m3)>0);
  if(!items.length&&!F.paros.length&&!F.obs.trim()&&!confirm('No escribió producción ni paros. ¿Guardar el turno sin producción?'))return;
  const rec={fecha:F.fecha,planta:F.planta,turno:F.turno,operador:F.op,apoyo:F.apoyo,iniAlim:F.ia,finAlim:F.fa,cubetas:F.cub,items,paros:F.paros,obs:F.obs};
  await enviar(btn,'trit_turno',rec,j=>{F=null;return`Reporte guardado: ${fmt(j.m3)} m³${j.horas?` en ${fmt1(j.horas)} h`:''}${j.reemplaza&&j.reemplaza.length?' (corregido)':''}`})}

/* ---------- Avisar y terminar paro ---------- */
function formParo(){const ops=operando().length?operando():D.plantas;let pl=ops[0].n;
  const pinta=()=>{$('#main').innerHTML=`<div class="col">${formHead('Avisar paro','Llega en el momento al jefe de planta y a la gerencia de Trituración')}
   <div class="field"><span class="lbl">Planta</span>${choice('cPl',D.plantas.map(x=>[x.n,esc(x.n),paroAbierto(x.n)?'Ya tiene un paro abierto':x.est==='Operando'?'':esc(x.est)]),pl)}</div>
   <div class="field" data-k="causa"><label for="pCausa">Causa</label><select class="in-ctl" id="pCausa">${causasOpts('')}</select></div>
   <div class="field"><label for="pEq">Equipo</label><select class="in-ctl" id="pEq">${equiposOpts(pl,'')}</select></div>
   <div class="field"><label for="pIni">Hora en que paró</label><input class="in-ctl" type="time" id="pIni" value="${D.ahora}"></div>
   <div class="field"><label for="pTx">Qué pasó <span class="note">(opcional)</span></label><textarea class="in-ctl" id="pTx" placeholder="Ej.: banda central desalineada"></textarea></div>
   <button class="btn primary" id="ok" style="background:var(--bad);color:#fff">Avisar paro</button></div>`;
   $('#back').onclick=volver;conectarChoice((g,v)=>{pl=v;const c=$('#pCausa').value,tx=$('#pTx').value,i=$('#pIni').value;pinta();$('#pCausa').value=c;$('#pTx').value=tx;$('#pIni').value=i});
   $('#ok').onclick=()=>{if(paroAbierto(pl))return toast('Ya hay un paro abierto en '+pl+'. Termínelo primero.');if(!$('#pCausa').value)return marcarErr('causa','Elija la causa');
     enviar($('#ok'),'trit_paro',{planta:pl,causa:$('#pCausa').value,equipo:$('#pEq').value,ini:$('#pIni').value,texto:$('#pTx').value},()=>'Paro avisado. Recuerde terminarlo cuando la planta vuelva a arrancar.')}};
  pinta()}
function formCerrar(){const x=D.paros.find(p=>p.id===PAROSEL);if(!x){view='home';return render()}
  $('#main').innerHTML=`<div class="col">${formHead('Terminar paro',esc(x.pl)+' · '+esc(x.c)+' desde las '+h12(x.i)+(x.f!==D.hoy?' del '+dm(x.f):''))}
   <div class="field"><label for="cFin">Hora en que volvió a arrancar</label><input class="in-ctl" type="time" id="cFin" value="${D.ahora}"></div>
   <div class="field"><label for="cTx">Qué se hizo</label><textarea class="in-ctl" id="cTx">${esc(x.tx)}</textarea></div>
   <div class="summary"><div><span>Duración</span><b id="cDur">${durTxt((minOf(D.ahora)-minOf(x.i)+1440)%1440)}</b></div></div>
   <button class="btn primary" id="ok">Terminar paro</button></div>`;
  $('#back').onclick=volver;$('#cFin').oninput=()=>$('#cDur').textContent=durTxt((minOf($('#cFin').value)-minOf(x.i)+1440)%1440);
  $('#ok').onclick=()=>enviar($('#ok'),'trit_cerrar',{id:x.id,fin:$('#cFin').value,texto:$('#cTx').value},j=>'Paro terminado: '+durTxt(j.minutos))}

/* ===================== Reporte del día ===================== */
function renderRep(){
  const fechas=[...new Set(D.rep.concat(D.paros).filter(r=>enPlanta(r.pl,PL)).map(r=>r.f).concat([D.hoy]))].filter(f=>f>=D.desde).sort().reverse();
  if(!repF||!fechas.includes(repF))repF=fechas.find(f=>D.rep.some(r=>r.f===f&&enPlanta(r.pl,PL)))||D.hoy;
  const i=fechas.indexOf(repF),f=repF;
  const reps=D.rep.filter(r=>r.f===f&&enPlanta(r.pl,PL)).sort((a,b)=>(a.pl+a.ti).localeCompare(b.pl+b.ti));
  const paros=D.paros.filter(x=>x.f===f&&enPlanta(x.pl,PL)).sort((a,b)=>(a.pl+a.i).localeCompare(b.pl+b.i));
  const tot=suma(reps,'m3'),R=rend(reps),md=metaDia(f),eq=equilDia(f);
  const pM=paros.filter(x=>x.tp!=='Preventivo'||x.c==='Preventivo excedido'),prevM=suma(paros.filter(x=>x.c==='Mantenimiento preventivo'),'m');
  const conInt=reps.filter(r=>r.int!==null),intT=suma(conInt,'int'),limoT=suma(conInt,'limo');
  const ym=f.slice(0,7),acum=suma(D.rep.filter(r=>r.f>=ym+'-01'&&r.f<=f&&enPlanta(r.pl,PL)),'m3');
  const prods=D.prods.map(p=>({p,v:D.plantas.filter(x=>enPlanta(x.n,PL)).map(x=>suma(D.prod.filter(q=>q.f===f&&q.pl===x.n&&q.id===p.id),'q'))})).filter(x=>x.v.some(Boolean));
  const plsV=D.plantas.filter(x=>enPlanta(x.n,PL));
  $('#main').innerHTML=`<div class="rep">
   <div class="dnav"><button id="dprev" aria-label="Día anterior" ${i>=fechas.length-1?'disabled':''}>‹</button><select id="dsel" aria-label="Fecha del reporte">${fechas.map(x=>`<option value="${x}" ${x===f?'selected':''}>${cap1(diaN(x))} ${dmy(x)}</option>`).join('')}</select><button id="dnext" aria-label="Día siguiente" ${i<=0?'disabled':''}>›</button>
    <span style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;align-items:center" class="no-print">${plantaSel()}<button class="btn small ghost" id="pdf">PDF</button><button class="btn small ghost" id="wa">WhatsApp</button></span></div>
   <div class="grid">
    ${abiertosHTML()}
    <section class="card s12 kc" style="border-top-color:${tot>=md?'var(--ok)':tot>=eq?'var(--orange)':tot?'var(--bad)':'var(--line)'}"><div class="kt" style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3>Producción del día · ${dmy(f)} · ${esc(plTxt())}</h3>
     <span style="display:flex;gap:6px;flex-wrap:wrap">${habil(f)?`<span class="pill ${tot>=md?'ok':tot>=eq?'warn':'bad'}">${Math.round(pct(tot,md))}% de la meta del día</span>`:'<span class="pill blue">Día no hábil</span>'}${R.n?relPill(R.rel):''}${reps.length?'':'<span class="pill warn">Sin reporte</span>'}</span></div>
     <div style="display:flex;flex-wrap:wrap;gap:12px 32px;align-items:flex-end;margin-top:8px">
      <div><div class="num" style="font-size:44px;font-weight:800;line-height:1">${fmt(tot)}</div><span class="note">m³ de producto terminado · meta del día ${fmt(md)} m³</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${R.n?fmt1(R.mh):'–'}</span><span class="l">m³ por hora de alimentación${R.n?' · capacidad '+fmt(R.cap):''}</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt1(suma(reps,'ha'))} h</span><span class="l">Horas de alimentación · ${fmt(suma(reps,'hp'))} h programadas</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px;${suma(pM,'m')?'color:var(--bad)':''}">${durTxt(suma(pM,'m'))}</span><span class="l">Paros (sin preventivo) · preventivo ${durTxt(prevM)}</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${conInt.length?Math.round(pct(limoT,intT))+'%':'–'}</span><span class="l">${conInt.length?`Limo · ${fmt(intT)} m³ a tolva`:'Limo · sin cubetas a tolva'}</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt(acum)}</span><span class="l">Acumulado de ${MESES[Number(ym.slice(5))-1]} · meta ${fmt(D.cfg.meta)}</span></div></div></section>
    <section class="card s12"><h3>Turnos</h3><p class="cap">Un reporte por planta y turno</p>
     ${reps.length?`<div class="tbl"><table><thead><tr><th>Planta</th><th>Turno</th><th>Operó</th><th>Alimentación</th><th style="text-align:right">Horas</th><th style="text-align:right">m³</th><th style="text-align:right">m³/h</th><th style="text-align:right">Capacidad</th></tr></thead><tbody>
     ${reps.map(r=>{const p=plantaDe(r.pl)||{cap:0},mh=r.ha?r.m3/r.ha:0;return`<tr><td><span class="sw3" style="background:${colPl(r.pl)}"></span>${esc(corto(r.pl))}</td><td>${esc(r.t)}</td><td>${esc(r.op)}${r.ap?`<br><span class="note">Apoyo: ${esc(r.ap)}</span>`:''}</td><td>${r.ia?h12(r.ia)+' a '+(r.fa?h12(r.fa):'…'):'<span class="note">–</span>'}</td><td class="num" style="text-align:right">${r.ha===null?'–':fmt1(r.ha)}</td><td class="num" style="text-align:right"><b>${fmt(r.m3)}</b></td><td class="num" style="text-align:right">${r.ha?fmt1(mh):'–'}</td><td style="text-align:right">${r.ha&&p.cap?relPill(mh/p.cap).replace(' de la capacidad',''):'<span class="note">–</span>'}</td></tr>`}).join('')}
     </tbody></table></div>${reps.some(r=>r.obs)?`<p class="note" style="margin:10px 0 0">${reps.filter(r=>r.obs).map(r=>`<b>${corto(r.pl)}:</b> ${esc(r.obs)}`).join(' · ')}</p>`:''}`:'<p class="note">No hay reportes de turno para este día.</p>'}</section>
    <section class="card s6"><h3>Producción por producto</h3><p class="cap">m³ que se pasaron a cada pila</p>
     ${prods.length?`<div class="tbl"><table><thead><tr><th>Producto</th>${plsV.map(x=>`<th style="text-align:right">${esc(corto(x.n))}</th>`).join('')}${plsV.length>1?'<th style="text-align:right">Total</th>':''}</tr></thead><tbody>
     ${prods.map(x=>`<tr><td>${esc(x.p.n)}</td>${x.v.map(v=>`<td class="num" style="text-align:right">${v?fmt1(v):'–'}</td>`).join('')}${plsV.length>1?`<td class="num" style="text-align:right"><b>${fmt1(x.v.reduce((a,b)=>a+b,0))}</b></td>`:''}</tr>`).join('')}
     <tr><td><b>Total</b></td>${plsV.map(x=>`<td class="num" style="text-align:right"><b>${fmt1(suma(reps.filter(r=>r.pl===x.n),'m3'))}</b></td>`).join('')}${plsV.length>1?`<td class="num" style="text-align:right"><b>${fmt1(tot)}</b></td>`:''}</tr></tbody></table></div>`:'<p class="note">Sin producción este día.</p>'}</section>
    <section class="card s6"><h3>Paros del día</h3><p class="cap">${paros.length} registro${paros.length===1?'':'s'} · el preventivo se marca solo</p>
     ${paros.length?paros.map(x=>`<div class="inc"><div class="h"><b>${esc(x.c)}</b><span class="pill ${x.tp==='Preventivo'?(x.c==='Preventivo excedido'?'warn':'blue'):'bad'}">${esc(tipoCorto(x.tp))}</span></div><p>${PL?'':esc(corto(x.pl))+' · '}${esc(x.t)} · ${h12(x.i)} a ${x.fin?h12(x.fin):'…'}${x.m?' · <b>'+durTxt(x.m)+'</b>':''}${x.e?' · '+esc(x.e):''}</p>${x.tx?`<span class="note">${esc(x.tx)}${x.n&&!/^Sheet/.test(x.n)?' · '+esc(x.n.split(' ')[0]):''}</span>`:''}</div>`).join(''):'<p class="note">Sin paros registrados.</p>'}</section>
    <section class="card s12"><h3>Plantas</h3><p class="cap">${D.plantas.map(p=>`<span style="margin-right:16px"><span class="sw3" style="background:${colPl(p.n)}"></span>${esc(p.n)} ${estPlanta(p)}</span>`).join('')}</p></section>
   </div></div>`;
  $('#dsel').onchange=e=>{repF=e.target.value;renderRep()};
  $('#dprev').onclick=()=>{repF=fechas[i+1];renderRep()};$('#dnext').onclick=()=>{repF=fechas[i-1];renderRep()};
  conectarPlanta(renderRep);$('#pdf').onclick=()=>window.print();conectarAbiertos();
  $('#wa').onclick=()=>{const txt=`*Trituración ${D.sitio} · ${plTxt()}*\nProducción del ${cap1(diaN(f))} ${dmy(f)}: *${fmt(tot)} m³* (meta ${fmt(md)})\n`+reps.map(r=>`• ${corto(r.pl)} ${r.t} (${r.op}): ${fmt(r.m3)} m³${r.ha?` en ${fmt1(r.ha)} h`:''}`).join('\n')+`\n`+prods.map(x=>`  ${x.p.n}: ${fmt1(x.v.reduce((a,b)=>a+b,0))} m³`).join('\n')+(pM.length?`\nParos: ${durTxt(suma(pM,'m'))} (${pM.map(x=>x.c).join(', ')})`:'')+`\nAcumulado del mes: ${fmt(acum)} de ${fmt(D.cfg.meta)} m³`;open('https://wa.me/?text='+encodeURIComponent(txt),'_blank')};
}
function abiertosHTML(){const a=D.paros.filter(x=>x.est==='Abierto'&&enPlanta(x.pl,PL));if(!a.length)return'';
  return`<section class="card s12 kc" style="border-top-color:var(--bad)"><h3>Paro abierto</h3>${a.map(x=>`<div class="alrow"><div><b>${esc(x.pl)} · ${esc(x.c)}</b>${x.e?' · '+esc(x.e):''}<br><span class="note">Desde las ${h12(x.i)} del ${dm(x.f)} · avisó ${esc(x.n)}${x.tx?' · '+esc(x.tx):''}</span></div><div>${can('paro')?`<button class="btn small ghost" data-cerrar="${x.id}">Terminar paro</button>`:'<span class="pill bad">En paro</span>'}</div></div>`).join('')}</section>`}
function conectarAbiertos(){document.querySelectorAll('[data-cerrar]').forEach(b=>b.onclick=()=>{PAROSEL=b.dataset.cerrar;tab='registro';view='cerrar';render()})}

/* ===================== Dashboard ===================== */
async function datosPeriodo(desde,hasta){if(desde>=D.desde&&hasta<=D.hasta)return D;const k=desde+'|'+hasta;if(CACHE[k])return CACHE[k];
  const x=$('#main');if(x)x.innerHTML='<div class="empty">Cargando el periodo…</div>';
  const j=await api('trit_data',{desde,hasta});if(!j.ok)throw new Error(j.error||'No se pudo leer el periodo');return CACHE[k]=j}
function mesesDisp(){const out=[];let ym=String(D.cfg.inicio||D.hoy).slice(0,7);const fin=D.hoy.slice(0,7);while(ym<=fin){out.push(ym);const y=+ym.slice(0,4),m=+ym.slice(5,7);ym=m===12?(y+1)+'-01':y+'-'+String(m+1).padStart(2,'0')}return out.reverse()}
async function renderDash(){
  if(!DS.mes){const m=D.hoy.slice(0,7);DS.mes=D.rep.some(r=>r.f.slice(0,7)===m)||D.hoy.slice(8)>'05'?m:mesesDisp()[1]||m}
  const desde=DS.mes+'-01',fm=finMes(DS.mes),hasta=fm<D.hoy?fm:D.hoy;
  let X;try{X=await datosPeriodo(desde,hasta)}catch(e){if(e.message!=='sesion')$('#main').innerHTML=`<div class="empty">${esc(e.message)}<br><button class="btn small ghost" style="margin-top:10px" onclick="renderDash()">Reintentar</button></div>`;return}
  if(tab!=='dash')return;
  const reps=X.rep.filter(r=>r.f>=desde&&r.f<=hasta&&enPlanta(r.pl,PL)),paros=X.paros.filter(x=>x.f>=desde&&x.f<=hasta&&enPlanta(x.pl,PL)),prod=X.prod.filter(x=>x.f>=desde&&x.f<=hasta&&enPlanta(x.pl,PL));
  const tot=suma(reps,'m3'),R=rend(reps),dhM=diasHabiles(desde,fm),dhT=diasHabiles(desde,hasta<D.hoy?hasta:addD(D.hoy,-1)>=desde?addD(D.hoy,-1):desde);
  const meta=D.cfg.meta,eq=D.cfg.equil,esperado=fm<D.hoy?meta:meta*dhT/Math.max(1,dhM);
  const diasProd=new Set(reps.filter(r=>r.m3>0).map(r=>r.f)).size;
  const proy=fm<D.hoy?tot:(dhT?tot/dhT*dhM:0);
  const conH=reps.filter(r=>r.ha!==null),hp=suma(conH,'hp'),ha=suma(conH,'ha');
  const pTipo={};paros.forEach(x=>{const k=x.c==='Mantenimiento preventivo'?'Preventivo':x.c==='Preventivo excedido'?'Preventivo excedido':x.tp;pTipo[k]=(pTipo[k]||0)+(x.m||0)});
  const paroH=Object.entries(pTipo).filter(([k])=>k!=='Preventivo').reduce((s,[,v])=>s+v,0)/60,progH=suma(reps,'hp');
  const conInt=reps.filter(r=>r.int!==null);
  // diaria apilada por planta
  const serie=[];for(let d=desde;d<=fm;d=addD(d,1))serie.push([d,D.plantas.map(p=>suma(reps.filter(r=>r.f===d&&r.pl===p.n),'m3'))]);
  const mdia=meta/Math.max(1,dhM),smx=Math.max(mdia*1.15,...serie.map(s=>s[1].reduce((a,b)=>a+b,0)));
  const pp=D.prods.map(p=>[p.n,suma(prod.filter(x=>x.id===p.id),'q')]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),ppx=Math.max(1,...pp.map(x=>x[1]));
  const cz={};paros.filter(x=>x.tp!=='Preventivo'||x.c==='Preventivo excedido').forEach(x=>cz[x.c]=(cz[x.c]||0)+(x.m||0));const czs=Object.entries(cz).sort((a,b)=>b[1]-a[1]),czx=Math.max(1,...czs.map(x=>x[1]));
  const porPl=D.plantas.filter(p=>enPlanta(p.n,PL)).map(p=>{const rr=reps.filter(r=>r.pl===p.n),rn=rend(rr);return{p,m:suma(rr,'m3'),d:new Set(rr.filter(r=>r.m3>0).map(r=>r.f)).size,rn,par:suma(paros.filter(x=>x.pl===p.n&&(x.tp!=='Preventivo'||x.c==='Preventivo excedido')),'m')/60}});
  const ops={};reps.filter(r=>r.op&&!/^Sin dato/.test(r.op)).forEach(r=>{const o=ops[r.op]=ops[r.op]||{n:r.op,t:0,rr:[]};o.t++;o.rr.push(r)});
  const opsL=Object.values(ops).map(o=>Object.assign(o,{m:suma(o.rr,'m3'),rn:rend(o.rr)})).sort((a,b)=>b.m-a.m);
  const TC={'Preventivo':'var(--brandgray)','Preventivo excedido':'var(--orange)','Mecánica · equipo de trituración':'var(--bad)','Mecánica · equipo amarillo':'#8a5cd0','No mecánica':'var(--blue)'};
  const tiposOrd=['Mecánica · equipo de trituración','Mecánica · equipo amarillo','No mecánica','Preventivo excedido','Preventivo'].filter(k=>pTipo[k]);
  const tx=Math.max(1,...tiposOrd.map(k=>pTipo[k]));
  $('#main').innerHTML=`<div class="filters"><div class="f"><label for="fm">Mes</label><select id="fm">${mesesDisp().map(m=>`<option value="${m}" ${m===DS.mes?'selected':''}>${mesN(m)}</option>`).join('')}</select></div>
   <div class="f"><label for="fp">Planta</label><select id="fp">${D.plantas.map(p=>`<option ${PL===p.n?'selected':''}>${esc(p.n)}</option>`).join('')}<option value="" ${PL===''?'selected':''}>Ambas</option></select></div>
   <div class="sp"><button class="btn small ghost" id="xls">Descargar Excel</button></div></div>
  <div class="grid">
   ${abiertosHTML()}
   <section class="card hero s12" style="border-top-color:var(--orange)"><div><div class="hh"><h3>Producción · ${mesN(DS.mes)}</h3><span class="pill ${proy>=meta?'ok':proy>=eq?'warn':'bad'}">${fm<D.hoy?'Cierre':'Proyección'}: ${fmt(proy)} m³</span></div>
    <p class="cap" style="margin:2px 0 0">${esc(plTxt())} · m³ de producto terminado · del ${dmy(desde)} al ${dmy(hasta)}</p>
    <div class="kpi num">${fmt(tot)} <small>m³ de ${fmt(meta)} · ${diasProd} día${diasProd===1?'':'s'} con producción</small></div>
    <div class="tprog"><div class="mbar"><i style="width:${Math.min(100,pct(tot,meta))}%;background:${tot>=esperado?'var(--ok)':'var(--orange)'}"></i><em style="left:${Math.min(100,pct(eq,meta))}%" title="Punto de equilibrio"></em><em class="exp" style="left:${Math.min(100,pct(esperado,meta))}%" title="Esperado a la fecha"></em></div>
    <div class="mf"><span>${Math.round(pct(tot,meta))}% de la meta · esperado a la fecha ${fmt(esperado)} m³</span><span>Equilibrio ${fmt(eq)} m³</span></div></div></div>
    <div class="st num"><div><b>${diasProd?fmt(tot/diasProd):'–'}</b><span>m³ por día producido</span></div><div><b>${fmt(mdia)}</b><span>Meta por día hábil (${dhM} días)</span></div>
    <div><b style="color:${proy>=meta?'var(--ok)':proy>=eq?'var(--accent-ink)':'var(--bad)'}">${Math.round(pct(proy,meta))}%</b><span>${fm<D.hoy?'Cumplimiento del mes':'Proyección contra la meta'}</span></div><div><b>${fmt(Math.max(0,meta-tot))}</b><span>m³ que faltan para la meta</span></div></div></section>
   <div class="card s3 tile-k kc" style="border-top-color:${R.n?(R.rel>=.95?'var(--ok)':R.rel>=.8?'var(--warn)':'var(--bad)'):'var(--line)'}"><div class="kt"><span class="l">Rendimiento contra capacidad</span></div><span class="v num">${R.n?Math.round(R.rel*100)+'%':'–'}</span><span class="l">${R.n?`${fmt1(R.mh)} m³/h · capacidad ${fmt(R.cap)} m³/h · ${R.n} turnos con horas`:'Sin turnos con horas de alimentación'}</span></div>
   <div class="card s3 tile-k kc"><div class="kt"><span class="l">Disponibilidad</span></div><span class="v num">${hp?Math.round(pct(ha,hp))+'%':'–'}</span><span class="l">${fmt1(ha)} h de alimentación de ${fmt(hp)} h programadas</span></div>
   <div class="card s3 tile-k kc" style="border-top-color:${paroH?'var(--bad)':'var(--line)'}"><div class="kt"><span class="l">Horas de paro</span></div><span class="v num">${fmt1(paroH)} h</span><span class="l">${progH?Math.round(pct(paroH,progH))+'% del tiempo programado · ':''}sin preventivo (${fmt1((pTipo.Preventivo||0)/60)} h)</span></div>
   <div class="card s3 tile-k kc"><div class="kt"><span class="l">Limo</span></div><span class="v num">${conInt.length?Math.round(pct(suma(conInt,'limo'),suma(conInt,'int')))+'%':'–'}</span><span class="l">${conInt.length?`${fmt(suma(conInt,'limo'))} m³ de ${fmt(suma(conInt,'int'))} m³ a tolva`:'Se calcula cuando se reportan las cubetas a tolva'}</span></div>
   <section class="card s12"><h3>Producción diaria</h3><p class="cap">m³ de producto terminado por día y planta. La línea punteada es la meta por día hábil (${fmt(mdia)} m³).</p>
    <div class="legend">${D.plantas.filter(p=>enPlanta(p.n,PL)).map(p=>`<span><i style="background:${colPl(p.n)}"></i>${esc(p.n)}</span>`).join('')}<span><i class="ln"></i>Meta por día</span></div>
    <div class="scols"><em class="meta" style="bottom:${mdia/smx*200+22}px"></em>${serie.map(([d,v])=>{const t=v.reduce((a,b)=>a+b,0);return`<div class="c ${t?'':'z'} ${habil(d)?'':'nh'}" title="${dmy(d)}: ${fmt(t)} m³${v.length>1?' ('+D.plantas.map((p,k)=>corto(p.n)+' '+fmt(v[k])).join(' · ')+')':''}"><em class="num">${t?fmt(t):''}</em><div class="stk" style="height:${t?Math.max(3,t/smx*200):3}px">${D.plantas.map((p,k)=>v[k]&&enPlanta(p.n,PL)?`<i style="flex:${v[k]};background:${colPl(p.n)}"></i>`:'').join('')}</div><span>${+d.slice(8)}</span></div>`}).join('')}</div></section>
   <section class="card s6"><h3>Por planta</h3><p class="cap">Rendimiento = m³ ÷ horas de alimentación (solo turnos con horas)</p>
    <div class="tbl"><table><thead><tr><th>Planta</th><th style="text-align:right">m³</th><th style="text-align:right">Días</th><th style="text-align:right">m³/h</th><th style="text-align:right">Capacidad</th><th style="text-align:right">Paros</th></tr></thead><tbody>
    ${porPl.map(x=>`<tr><td><span class="sw3" style="background:${colPl(x.p.n)}"></span>${esc(x.p.n)}${x.p.est!=='Operando'?`<br><span class="note">${esc(x.p.est)}</span>`:''}</td><td class="num" style="text-align:right"><b>${fmt(x.m)}</b></td><td class="num" style="text-align:right">${x.d}</td><td class="num" style="text-align:right">${x.rn.n?fmt1(x.rn.mh):'–'}</td><td style="text-align:right">${x.rn.n?relPill(x.rn.rel).replace(' de la capacidad',''):'–'}</td><td class="num" style="text-align:right">${fmt1(x.par)} h</td></tr>`).join('')}</tbody></table></div></section>
   <section class="card s6"><h3>Por producto</h3><p class="cap">m³ pasados a pila en el mes</p>
    ${pp.length?`<div class="hbars">${pp.map(([n,v])=>`<div><span>${esc(n)}</span><i><b style="width:${v/ppx*100}%"></b></i><em class="num">${fmt(v)}</em></div>`).join('')}</div>`:'<p class="note">Sin producción.</p>'}</section>
   <section class="card s6"><h3>Horas de paro por tipo</h3><p class="cap">Como el KPI de causales de incumplimiento de la planta</p>
    ${tiposOrd.length?`<div class="hbars">${tiposOrd.map(k=>`<div><span>${esc(tipoCorto(k))}</span><i><b style="width:${pTipo[k]/tx*100}%;background:${TC[k]}"></b></i><em class="num">${fmt1(pTipo[k]/60)} h</em></div>`).join('')}</div>`:'<p class="note">Sin paros.</p>'}</section>
   <section class="card s6"><h3>Causas de paro</h3><p class="cap">Horas por causa, sin el preventivo</p>
    ${czs.length?`<div class="hbars">${czs.slice(0,8).map(([n,v])=>`<div><span>${esc(n)}</span><i><b style="width:${v/czx*100}%;background:var(--bad)"></b></i><em class="num">${fmt1(v/60)} h</em></div>`).join('')}</div>`:'<p class="note">Sin paros.</p>'}</section>
   <section class="card s12"><h3>Rendimiento por operador</h3><p class="cap">Turnos reportados en la app (el histórico del sheet no dice quién operó)</p>
    ${opsL.length?`<div class="tbl"><table><thead><tr><th>Operador</th><th style="text-align:right">Turnos</th><th style="text-align:right">m³</th><th style="text-align:right">Horas</th><th style="text-align:right">m³/h</th><th style="text-align:right">Capacidad</th></tr></thead><tbody>${opsL.map(o=>`<tr><td>${esc(o.n)}</td><td class="num" style="text-align:right">${o.t}</td><td class="num" style="text-align:right"><b>${fmt(o.m)}</b></td><td class="num" style="text-align:right">${fmt1(o.rn.h)}</td><td class="num" style="text-align:right">${o.rn.n?fmt1(o.rn.mh):'–'}</td><td style="text-align:right">${o.rn.n?relPill(o.rn.rel).replace(' de la capacidad',''):'–'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="note">Todavía no hay turnos reportados en la app en este mes.</p>'}</section>
  </div>`;
  $('#fm').onchange=e=>{DS.mes=e.target.value;renderDash()};
  $('#fp').onchange=e=>{PL=e.target.value;store.set(PLK,PL);renderDash()};conectarAbiertos();
  $('#xls').onclick=()=>excel(`Trituracion_${DS.mes}_${(PL||'Ambas').replace(/\s+/g,'_')}.xlsx`,[
    ['Por día',[['Fecha','Planta','m³'].concat([]),...serie.flatMap(([d,v])=>D.plantas.map((p,k)=>[d,p.n,v[k]]).filter(r=>r[2]))]],
    ['Turnos',[['Fecha','Planta','Turno','Operador','Apoyo','Inicio alimentación','Fin alimentación','Horas programadas','Horas de alimentación','m³','m³/h','Minutos de paro','Integral m³','Limo m³','Observación'],...reps.map(r=>[r.f,r.pl,r.t,r.op,r.ap,r.ia,r.fa,r.hp,r.ha,r.m3,r.ha?Math.round(r.m3/r.ha*10)/10:'',r.mp,r.int,r.limo,r.obs])]],
    ['Paros',[['Fecha','Planta','Turno','Tipo','Causa','Equipo','Inicio','Fin','Minutos','Qué pasó'],...paros.map(x=>[x.f,x.pl,x.t,x.tp,x.c,x.e,x.i,x.fin,x.m,x.tx])]],
    ['Por producto',[['Producto','m³'],...pp]]]);
}
let XLSXP=null;
function cargarXLSX(){return XLSXP||(XLSXP=new Promise((ok,ko)=>{if(window.XLSX)return ok();const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=()=>{XLSXP=null;ko(new Error('No se pudo cargar el generador de Excel'))};document.head.appendChild(s)}))}
async function excel(nombre,hojas){try{await cargarXLSX();const wb=XLSX.utils.book_new();hojas.forEach(([n,a])=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),n.slice(0,31)));XLSX.writeFile(wb,nombre)}catch(e){toast(e.message)}}

/* ===================== Bases de datos ===================== */
const BDH=[['Reportes','Un reporte por planta y turno: quién operó, horas de alimentación, paros, m³ y limo'],['Produccion','m³ por producto de cada reporte (y cubetas si se escribieron en cubetas)'],['Paros','Cada paro: planta, turno, tipo, causa, equipo, desde, hasta, minutos y qué pasó'],['Totales','Totales diarios por planta para el Resumen Duracreto'],['Plantas','Plantas, capacidad, tamaño de cubetas y estado'],['Turnos','Horario de los turnos con fecha de vigencia'],['Personal','Operadores y técnicos'],['Productos','Productos de trituración'],['Causas','Causas de paro y su tipo']];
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
function usarDatos(j){D=j;Object.keys(CACHE).forEach(k=>delete CACHE[k]);Object.keys(BDC).forEach(k=>delete BDC[k]);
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
if(S&&S.token&&ROL())boot();
