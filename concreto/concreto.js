/* Concreto · lógica de la página (módulo de Duracreto 360) — 6-dic-2026, chat Núcleo. Decisiones: claude/decisiones-concreto.md
   Concreto no reporta producción en la app: lo producido es lo despachado con boleta de SAP (Concreto.gs › hoja «Diario»).
   Secciones: Reporte del día, Dashboard y Tipo de diseño (Calidad responde A, B o C por cliente). Paros: «Próximamente».
   11-dic: días hábiles con sábado = ½ y sin domingos ni feriados (D.feriados) · «Clientes» agrupa las boletas del día por cliente y concreto · columna Tipo.
   Armazón (menú, sesión, caché, tema) copiado de trituracion.js para que se vea y funcione igual. */

/* ===================== Conexión con Duracreto 360 (misma sesión, mismos usuarios) ===================== */
const SS='dc_bloques_sesion_v2',THM='dc_bloques_tema',MOD='dc_plataforma_modulo',MFIJO='dc_plataforma_menu_fijo',NEG='concreto',TABK='dc_conc_tab',PLK='dc_conc_planta';
const API_URL=String(window.API_URL||'').trim();
let S=store.get(SS);
const ROL=()=>String((S&&S.negocios&&S.negocios[NEG])||'');
if(!S||!S.token||!ROL())location.replace('./');
async function api(action,payload={}){let r;
  try{r=await fetch(API_URL,{method:'POST',body:JSON.stringify(Object.assign({action,token:S&&S.token},payload))})}catch(e){throw new Error('Sin conexión. Revise el internet e intente de nuevo.')}
  let j;try{j=await r.json()}catch(e){throw new Error('El servidor no respondió bien. Intente de nuevo.')}
  if(!j.ok&&j.error==='sesion'){store.del(SS);location.replace('./');throw new Error('sesion')}return j}
const ROLNOM={LIDER:'Coordinación de producción',CALIDAD:'Control de calidad',MANTENIMIENTO:'Mantenimiento',ALMACEN:'Almacén',SUPERVISOR:'Jefatura de planta',GERENCIA:'Gerencia',VISOR:'Consulta',ADMIN:'Administrador'};
const COLM='#A0A19F',INKM='#12130F';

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
const suma=(a,k)=>a.reduce((s,x)=>s+(Number(x[k])||0),0);
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(t._t);t._t=setTimeout(()=>t.hidden=true,3600)}
function temaActual(){return document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}
function aplicarTema(){const t=store.get(THM);if(t)document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme}
aplicarTema();
const escritorio=()=>matchMedia('(min-width:1024px)').matches;
function pantallaCarga(msg){$('#app').innerHTML=`<div class="wrap" style="position:fixed;inset:0;display:grid;place-items:center;z-index:70;background:var(--bg)"><div style="text-align:center"><img src="${temaActual()==='dark'?LOGO_D:LOGO_L}" alt="Duracreto" style="width:240px;max-width:60vw;margin:0 auto 20px;display:block"><p class="note" style="font-size:16px">${msg}</p></div></div>`}

/* ===================== Estado ===================== */
let D=null;                       // respuesta de conc_data
let tab=store.get(TABK)||'',view='home',PL=null,menuAbierto=false;
let DS={mes:''},repF='';const DIA={};   // boletas por fecha (conc_dia)
const can=p=>!!D&&D.perms.includes(p);
const colPl=n=>(D.plantas.find(p=>p.n===n)||{col:COLM}).col;
const enPlanta=(pl,sel)=>!sel||pl===sel;
const plTxt=()=>PL||'Todas las plantas';
const filas=(f0,f1,tp,sel)=>D.dias.filter(x=>x.f>=f0&&x.f<=f1&&(!tp||x.tp===tp)&&enPlanta(x.pl,sel));
/* Meta del mes: concreto por planta (o la suma); bombeo y temperatura son totales de toda la empresa */
function meta(ym,tp,sel){if(tp!=='Concreto')return sel?0:suma(D.metas.filter(m=>m.ym===ym&&m.tp===tp),'m');return sel?metaPl(ym,sel):suma(D.metas.filter(m=>m.ym===ym&&m.tp==='Concreto'),'m')}
const metaPl=(ym,pl)=>suma(D.metas.filter(m=>m.ym===ym&&m.tp==='Concreto'&&m.pl.replace(/\s*\(.*\)$/,'')===pl.replace(/\s*\(.*\)$/,'')),'m');
/* Días hábiles para la meta: lunes a viernes = 1, sábado = ½, domingo y feriados = 0 (diciembre 2026 = 24 días) */
const peso=f=>{const d=dOf(f).getDay();if(d===0||((D&&D.feriados)||[]).includes(f))return 0;return d===6?.5:1};
const habil=f=>peso(f)>0;
function diasDesp(f0,f1){let n=0;for(let d=f0;d<=f1;d=addD(d,1))n+=peso(d);return n}
const fdias=n=>Number.isInteger(n)?String(n):fmt1(n);
const noHabilTxt=f=>dOf(f).getDay()===0?'Domingo':'Feriado';
const nivel=r=>r>=.95?'ok':r>=.8?'warn':'bad';
const viajes=a=>suma(a.filter(x=>x.tp==='Concreto'),'n');

const IC={rep:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="2"></rect><path d="M8 8h8M8 12h8M8 16h5"></path></svg>',
 dash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V11M10 20V5M16 20v-7M21 20H3"></path></svg>',
 paro:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"></path><path d="M12 9v4M12 17h.01"></path></svg>',
 tipo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"></path><path d="M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9"></path></svg>',
 campana:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.7 21a2 2 0 01-3.4 0"></path></svg>',
 moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"></path></svg>',
 home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"></path><path d="M5 10v10h14V10"></path></svg>',
 out:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"></path></svg>'};
const bz=(l,bg,c)=>`<span class="bz" style="background:${bg};color:${c}" aria-hidden="true">${l}</span>`;

/* ===================== Armazón (igual que los demás módulos) ===================== */
function tabs(){const t=[];if(can('rep'))t.push(['rep','Reporte del día','rep']);if(can('dash'))t.push(['dash','Dashboard','dash']);if(can('tipo'))t.push(['tipo','Tipo de diseño','tipo']);return t}
const nPend=()=>can('tipo')?(D.pend||[]).length:0;
function menuFijo(){return escritorio()&&store.get(MFIJO)!==false}
function negociosMenu(){const n=Object.assign({},S.negocios||{}),out=[];
  if(n.bloques||S.rol)out.push({id:'bloques',nom:'Bloques',l:'B',bg:'#F9D600',c:'#12130F',ir:()=>{store.set(MOD,'bloques');location.href='./'}});
  if(n.prefabricados)out.push({id:'prefabricados',nom:'Prefabricados',l:'P',bg:'#12130F',c:'#F9D600',ir:()=>{location.href='prefabricados.html'}});
  if(n.trituracion)out.push({id:'trituracion',nom:'Trituración',l:'T',bg:'#F49A29',c:'#12130F',ir:()=>{location.href='trituracion.html'}});
  out.push({id:'concreto',nom:'Concreto',l:'C',bg:COLM,c:INKM,cur:true});
  if(S.ruta)out.push({id:'ruta',nom:'Despachos',l:'D',bg:'#F49A29',c:'#12130F',ir:()=>{location.href='ruta.html'}});
  return out}
function tic(){if(!D)return;try{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Tegucigalpa',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).reduce((o,x)=>(o[x.type]=x.value,o),{});
  const h=p.year+'-'+p.month+'-'+p.day,a=p.hour+':'+p.minute;if(h>=D.hoy){D.hoy=h;D.ahora=a}}catch(e){}}
function render(){tic();
  const T=tabs();if(!T.length){$('#app').innerHTML='<div class="empty">Su usuario no tiene secciones en Concreto.</div>';return}
  if(!T.find(x=>x[0]===tab))tab=T[0][0];store.set(TABK,tab);
  const secc=T.find(x=>x[0]===tab)[1],negs=negociosMenu(),fijo=menuFijo(),varios=negs.length>1;
  const chip=`<button class="mchip ${varios?'sel':''}" data-mchip style="--mc:${COLM};--mci:${INKM}" aria-label="Negocio actual: Concreto${varios?'. Cambiar de negocio':''}">${bz('C',COLM,INKM)}Concreto${varios?' ▾':''}</button>`;
  const grupo=(ROLNOM[D.rol]||D.rol)+(D.planta?' · '+D.planta:' · Concreto');
  document.documentElement.classList.toggle('mnu-fijo',fijo);
  $('#app').innerHTML=`<header class="top" style="--mc:${COLM}"><div class="in wrap"><button class="hb" id="hb" aria-label="Abrir menú" aria-controls="mnu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"></path></svg></button><img src="${LOGO_D}" alt="Duracreto"><div class="brand"><b>Duracreto 360</b><span>Plataforma de operaciones</span></div><div class="crumb-d">${chip}<span aria-hidden="true">›</span><b>${secc}</b></div><div class="who"><b>${esc(grupo)}</b>${esc(S.nombre||'')}</div><span class="ini" aria-hidden="true" style="background:${COLM}">${esc(String(S.nombre||'?').trim()[0]||'?')}</span>${pushBtn()}<button class="thm ref" id="refb" aria-label="Actualizar" title="Actualizar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 11-2.34-5.66"></path><path d="M20 4v5h-5"></path></svg></button></div>
  <div class="crumb"><div class="in2 wrap">${chip}<span aria-hidden="true">›</span><b>${secc}</b></div></div></header>
  <div class="mnu" id="mnu" ${fijo||menuAbierto?'':'hidden'}><div class="mnu-sh" data-mclose></div><nav class="mnu-p" aria-label="Menú">
   <div class="mnu-h" style="--mc:${COLM}"><div><b>${esc(S.nombre||'')}</b><span>${esc(S.cargo||ROLNOM[D.rol]||'')}</span></div><button class="mnu-x" data-mclose aria-label="Cerrar menú" title="Cerrar menú">×</button></div>
   <div class="mnu-b">${varios?`<div class="mnu-lb">Negocio</div><button class="neg-cur" id="negCur" aria-expanded="false" aria-controls="negList">${bz('C',COLM,INKM)}<span><b>Concreto</b><small>Cambiar de negocio</small></span><span class="chev" aria-hidden="true">▾</span></button>
   <div class="neg-list" id="negList" hidden>${negs.map((m,i)=>`<button class="neg-opt ${m.cur?'on':''}" data-neg="${i}" ${m.cur?'aria-current="true"':''}>${bz(m.l,m.bg,m.c)}<span><b>${m.nom}</b><small>${m.cur?'Está aquí':'Abrir'}</small></span>${m.cur?'<span class="chk">✓</span>':''}</button>`).join('')}</div>`:''}
   <div class="mnu-lb">Secciones de Concreto</div>
   ${T.map(([id,n,ic])=>`<button class="mi" data-tab="${id}" ${id===tab?'aria-current="page"':''}>${IC[ic]}<span>${n}</span>${id==='tipo'&&nPend()?`<span class="badge">${nPend()}</span>`:''}</button>`).join('')}
   <button class="mi" id="mParos">${IC.paro}<span>Paros</span><span class="prox" style="position:static;margin-left:auto;animation:none">Próximamente</span></button>
   <div class="mnu-sep"></div>
   <button class="mi" id="mThm" role="switch" aria-checked="${temaActual()==='dark'}">${IC.moon}<span>Modo oscuro</span><span class="sw ${temaActual()==='dark'?'on':''}" aria-hidden="true"></span></button>
   <button class="mi" id="mHome">${IC.home}<span>Inicio de Duracreto 360</span></button>
   <button class="mi out" id="mOut">${IC.out}<span>Cerrar sesión</span></button><div class="mnu-f">Duracreto 360 · Concreto</div></div></nav></div>
  <main class="wrap" id="main"></main>`;
  document.documentElement.style.setProperty('--hh',$('header.top').offsetHeight+'px');
  conectarMenu();
  ({rep:renderRep,dash:renderDash,tipo:renderTipo})[tab]();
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
    document.querySelectorAll('[data-neg]').forEach(b=>b.onclick=()=>{const m=negs[Number(b.dataset.neg)];if(m.cur){$('#negList').hidden=true;return}m.ir()});
  }
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{menuAbierto=false;tab=b.dataset.tab;view='home';render()});
  $('#mParos').onclick=()=>toast('Los paros de Concreto vienen pronto. Por ahora la producción se toma de las boletas de SAP.');
  $('#mThm').onclick=()=>{store.set(THM,temaActual()==='dark'?'light':'dark');aplicarTema();render()};
  $('#mHome').onclick=()=>{location.href='./'};
  $('#mOut').onclick=()=>{api('logout').catch(()=>{});store.del(SS);store.del(CK);location.replace('./')};
  if($('#pushb'))$('#pushb').onclick=panelPush;
  $('#refb').onclick=async()=>{$('#refb').classList.add('spin');try{await recargar();Object.keys(DIA).forEach(k=>delete DIA[k])}catch(e){toast(e.message)}render()};
}
let _esc=escritorio();addEventListener('resize',()=>{clearTimeout(window._rt);window._rt=setTimeout(()=>{if(!D||escritorio()===_esc)return;_esc=escritorio();menuAbierto=false;render()},200)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&menuAbierto&&!escritorio())abrirMenu(false)});
const plantaSel=()=>`<div class="plsel" role="group" aria-label="Planta">${D.plantas.map(p=>`<button class="${PL===p.n?'on':''}" data-pl="${esc(p.n)}">${esc(p.n.replace(/\s*\(.*\)$/,''))}</button>`).join('')}<button class="${PL===''?'on':''}" data-pl="">Todas</button></div>`;
function conectarPlanta(fn){document.querySelectorAll('[data-pl]').forEach(b=>b.onclick=()=>{PL=b.dataset.pl;store.set(PLK,PL);fn()})}

/* ===================== Reporte del día ===================== */
async function boletasDia(f){if(DIA[f])return DIA[f];const j=await api('conc_dia',{fecha:f});if(!j.ok)throw new Error(j.error||'No se pudieron leer las boletas');return DIA[f]=j.bol}
function renderRep(){
  const fechas=[...new Set(D.dias.map(x=>x.f).concat([D.hoy]))].filter(f=>f>=D.desde).sort().reverse();
  if(!repF||!fechas.includes(repF))repF=fechas.find(f=>filas(f,f,'Concreto',PL).length)||D.hoy;
  const i=fechas.indexOf(repF),f=repF,ym=f.slice(0,7);
  const fc=filas(f,f,'Concreto',PL),tot=suma(fc,'q'),vj=viajes(fc),bom=suma(filas(f,f,'Bombeo',PL),'q'),tem=suma(filas(f,f,'Control de temperatura',PL),'q');
  const acum=suma(filas(ym+'-01',f,'Concreto',PL),'q'),mm=meta(ym,'Concreto',PL),dT=diasDesp(ym+'-01',f),dM=diasDesp(ym+'-01',finMes(ym));
  const mDiaB=mm&&dM?mm/dM:0,mDia=mDiaB*peso(f),espA=mDiaB*dT;
  const pls=D.plantas.filter(p=>enPlanta(p.n,PL)).map(p=>{const a=filas(f,f,null,p.n),mp=metaPl(ym,p.n);return{p,q:suma(a.filter(x=>x.tp==='Concreto'),'q'),v:viajes(a),b:suma(a.filter(x=>x.tp==='Bombeo'),'q'),t:suma(a.filter(x=>x.tp==='Control de temperatura'),'q'),mp,md:mp/(dM||1)*peso(f)}}).filter(x=>x.q||x.b||x.t||x.mp);
  const prods={};fc.forEach(x=>prods[x.p]=(prods[x.p]||0)+x.q);const pp=Object.entries(prods).sort((a,b)=>b[1]-a[1]),ppx=Math.max(1,...pp.map(x=>x[1]));
  $('#main').innerHTML=`<div class="rep">
   <div class="dnav"><button id="dprev" aria-label="Día anterior" ${i>=fechas.length-1?'disabled':''}>‹</button><select id="dsel" aria-label="Fecha del reporte">${fechas.map(x=>`<option value="${x}" ${x===f?'selected':''}>${cap1(diaN(x))} ${dmy(x)}</option>`).join('')}</select><button id="dnext" aria-label="Día siguiente" ${i<=0?'disabled':''}>›</button>
    <span style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;align-items:center" class="no-print">${plantaSel()}<button class="btn small ghost" id="pdf">PDF</button><button class="btn small ghost" id="wa">WhatsApp</button></span></div>
   <div class="grid">
    <section class="card s12 kc" style="border-top-color:${mDia?'var(--'+nivel(tot/mDia)+')':'var(--line)'}"><div class="kt" style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3>Producción del día · ${dmy(f)} · ${esc(plTxt())}</h3>
     <span style="display:flex;gap:6px;flex-wrap:wrap">${mDia?`<span class="pill ${nivel(tot/mDia)}">${Math.round(tot/mDia*100)}% del ritmo de la meta</span>`:''}${habil(f)?(peso(f)<1?'<span class="pill blue">Sábado · ½ día hábil</span>':''):`<span class="pill blue">${noHabilTxt(f)} · no hábil</span>`}${tot?'':'<span class="pill warn">Sin despachos</span>'}</span></div>
     <div style="display:flex;flex-wrap:wrap;gap:12px 32px;align-items:flex-end;margin-top:8px">
      <div><div class="num" style="font-size:44px;font-weight:800;line-height:1">${fmt1(tot)}</div><span class="note">m³ de concreto despachado · ${mDia?`ritmo de la meta ${fmt(mDia)} m³ ${peso(f)<1?'(medio día)':'por día'}`:mm?'día no hábil para la meta':'sin meta'}</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt(vj)}</span><span class="l">Viajes (boletas)${vj?' · '+fmt1(tot/vj)+' m³ por viaje':''}</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt1(bom)}</span><span class="l">m³ bombeados</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt1(tem)}</span><span class="l">m³ con control de temperatura</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt(acum)}</span><span class="l">Acumulado de ${MESES[Number(ym.slice(5))-1]}${mm?` · ${Math.round(pct(acum,mm))}% de la meta (${fmt(mm)} m³) · a la fecha se esperaba ${fmt(espA)}`:''}</span></div></div></section>
    <section class="card s12"><h3>Por planta</h3><p class="cap">Avance de cada planta contra la meta del día (meta del mes ÷ días hábiles; el sábado, medio día). Barra completa = meta del día · color fuerte = real</p>
     ${pls.length?`<div class="tbl"><table class="avt"><thead><tr><th>Planta</th><th class="avc">Avance</th><th style="text-align:right">Meta del día (m³)</th><th style="text-align:right">Real (m³)</th><th style="text-align:right">Cumpl.</th><th style="text-align:right">Viajes</th><th style="text-align:right">Bombeo (m³)</th><th style="text-align:right" title="Control de temperatura">Temp. (m³)</th></tr></thead><tbody>
     ${pls.map(x=>`<tr class="${x.q?'':'cero'}"><td><span class="sw3" style="background:${colPl(x.p.n)}"></span>${esc(x.p.n)}</td><td class="avc">${x.md?avBarra(x.q,x.md,0,0,colPl(x.p.n)):`<span class="note">${x.mp?'Día no hábil':'Sin meta'}</span>`}</td><td class="num" style="text-align:right">${x.md?fmt(x.md):x.mp?'–':'<span class="note">Sin meta</span>'}</td><td class="num" style="text-align:right"><b>${fmt1(x.q)}</b></td><td style="text-align:right">${x.md?`<span class="pill ${nivel(x.q/x.md)}">${Math.round(x.q/x.md*100)}%</span>`:'–'}</td><td class="num" style="text-align:right">${fmt(x.v)}</td><td class="num" style="text-align:right">${x.b?fmt1(x.b):'–'}</td><td class="num" style="text-align:right">${x.t?fmt1(x.t):'–'}</td></tr>`).join('')}
     ${pls.length>1?`<tr class="tot"><td><b>Total</b></td><td class="avc">${mDia?avBarra(tot,mDia,0,0,COLM):''}</td><td class="num" style="text-align:right"><b>${mDia?fmt(mDia):'–'}</b></td><td class="num" style="text-align:right"><b>${fmt1(tot)}</b></td><td style="text-align:right">${mDia?`<span class="pill ${nivel(tot/mDia)}">${Math.round(tot/mDia*100)}%</span>`:'–'}</td><td class="num" style="text-align:right"><b>${fmt(vj)}</b></td><td class="num" style="text-align:right"><b>${bom?fmt1(bom):'–'}</b></td><td class="num" style="text-align:right"><b>${tem?fmt1(tem):'–'}</b></td></tr>`:''}</tbody></table></div>`:'<p class="note">Sin despachos este día.</p>'}</section>
    <section class="card s6"><h3>Por tipo de concreto</h3><p class="cap">m³ despachados del día</p>
     ${pp.length?`<div class="hbars">${pp.map(([n,v])=>`<div><span title="${esc(n)}">${esc(n.replace(/^Concreto /,''))}</span><i><b style="width:${v/ppx*100}%;background:${COLM}"></b></i><em class="num">${fmt1(v)}</em></div>`).join('')}</div>`:'<p class="note">Sin despachos.</p>'}</section>
    <section class="card s6"><h3>Paros</h3><p class="cap">Registro de paros de las plantas de concreto</p><p class="note"><span class="prox" style="position:static;animation:none">Próximamente</span>&nbsp; Por ahora la producción se toma directo de las boletas de SAP.</p></section>
    <section class="card s12"><h3>Clientes</h3><p class="cap" id="bcap">Cargando boletas de SAP…</p><div id="bols"></div></section>
   </div></div>`;
  $('#dsel').onchange=e=>{repF=e.target.value;renderRep()};
  $('#dprev').onclick=()=>{repF=fechas[i+1];renderRep()};$('#dnext').onclick=()=>{repF=fechas[i-1];renderRep()};
  conectarPlanta(renderRep);$('#pdf').onclick=()=>window.print();
  $('#wa').onclick=()=>{const txt=`*Concreto · ${plTxt()}*\nDespachado el ${cap1(diaN(f))} ${dmy(f)}: *${fmt1(tot)} m³* en ${fmt(vj)} viajes\n`+
    pls.filter(x=>x.q).map(x=>`• ${x.p.n}: ${fmt1(x.q)} m³${x.md?' ('+Math.round(x.q/x.md*100)+'% del ritmo)':''}`).join('\n')+(bom||tem?`\nBombeo ${fmt1(bom)} m³ · Control de temperatura ${fmt1(tem)} m³`:'')+`\nAcumulado del mes: ${fmt(acum)} m³${mm?' de '+fmt(mm)+' ('+Math.round(pct(acum,mm))+'%)':''}`;open('https://wa.me/?text='+encodeURIComponent(txt),'_blank')};
  boletasDia(f).then(b=>{if(tab!=='rep'||repF!==f)return;const L=b.filter(x=>enPlanta(x.pl,PL));
    /* Un renglón por cliente y concreto (y planta): los viajes de la misma entrega se suman */
    const G={};L.forEach(x=>{const k=(x.cc||x.cli)+'|'+(x.p||'')+'|'+x.pl;const o=G[k]||(G[k]={cc:x.cc,cli:x.cli,pl:x.pl,p:x.p,q:0,n:0,bom:0,tem:0,h0:x.h,h1:x.h});
      o.q+=x.q;if(x.q)o.n++;o.bom+=x.bom;o.tem+=x.tem;if(x.h<o.h0)o.h0=x.h;if(x.h>o.h1)o.h1=x.h});
    const R=Object.values(G).sort((a,b)=>b.q-a.q||a.cli.localeCompare(b.cli)),RC=R.filter(x=>x.q);
    const nCli=new Set(R.map(x=>x.cc||x.cli)).size,porT={};RC.forEach(x=>{const t=tipoDe(x.cc,x.p)||'P',o=porT[t]||(porT[t]={c:new Set(),q:0});o.c.add(x.cc||x.cli);o.q+=x.q});
    const resT=['A','B','C','P'].filter(t=>porT[t]).map(t=>`${t==='P'?'Pendiente':'Tipo '+t}: ${porT[t].c.size} cliente${porT[t].c.size===1?'':'s'} · ${fmt1(porT[t].q)} m³`).join(' · ');
    $('#bcap').textContent=L.length?`${nCli} cliente${nCli===1?'':'s'} · ${L.length} boleta${L.length===1?'':'s'} de SAP${resT?' · '+resT:''}`:'Sin boletas de concreto este día.';
    $('#bols').innerHTML=R.length?`<div class="tbl"><table><thead><tr><th>Cliente</th><th>Planta</th><th>Concreto</th><th style="text-align:center">Tipo</th><th style="text-align:right">m³</th><th style="text-align:right">Viajes</th><th style="text-align:right">Servicios</th><th>Horario</th></tr></thead><tbody>${R.map(x=>`<tr><td>${esc(x.cli)}</td><td><span class="sw3" style="background:${colPl(x.pl)}"></span>${esc(x.pl.replace(/\s*\(.*\)$/,''))}</td><td>${esc(x.p||'–')}</td><td style="text-align:center">${x.q?tipoChip(x.cc,x.p):'–'}</td><td class="num" style="text-align:right"><b>${x.q?fmt1(x.q):'–'}</b></td><td class="num" style="text-align:right">${x.n||'–'}</td><td class="note" style="text-align:right">${[x.bom?'Bomba '+fmt1(x.bom):'',x.tem?'Temp. '+fmt1(x.tem):''].filter(Boolean).join(' · ')||'–'}</td><td class="note num" style="white-space:nowrap">${h12(x.h0)}${x.h1!==x.h0?' – '+h12(x.h1):''}</td></tr>`).join('')}</tbody></table></div>`:''})
   .catch(e=>{if(e.message!=='sesion'&&$('#bcap'))$('#bcap').textContent=e.message});
}

/* ===================== Dashboard ===================== */
/* Barra de avance: ancho total = meta · fuerte = real · claro = proyección al cierre · marca negra = esperado a la fecha */
function avBarra(real,meta,esp,proy,col){if(!meta)return'<span class="note">Sin meta</span>';const w=v=>Math.max(0,Math.min(100,v/meta*100));
  return`<div class="avb" title="Real ${fmt(real)}${esp?' · esperado '+fmt(esp):''}${proy?' · proyección '+fmt(proy):''} · meta ${fmt(meta)} m³">${proy?`<i class="pr" style="width:${w(proy)}%;background:${col}"></i>`:''}<i class="re" style="width:${w(real)}%;background:${col}"></i>${esp?`<em style="left:${w(esp)}%"></em>`:''}</div>`}
function mesesDisp(){const out=[];let ym=D.desde.slice(0,7);const fin=D.hoy.slice(0,7);while(ym<=fin){out.push(ym);const y=+ym.slice(0,4),m=+ym.slice(5,7);ym=m===12?(y+1)+'-01':y+'-'+String(m+1).padStart(2,'0')}return out.reverse()}
function renderDash(){
  if(!DS.mes)DS.mes=D.hoy.slice(0,7);
  const desde=DS.mes+'-01',fm=finMes(DS.mes),hasta=fm<D.hoy?fm:D.hoy,cerrado=fm<D.hoy;
  const fc=filas(desde,hasta,'Concreto',PL),tot=suma(fc,'q'),vj=viajes(fc);
  const mm=meta(DS.mes,'Concreto',PL),dM=diasDesp(desde,fm),dT=diasDesp(desde,hasta),hoyHabilAbierto=!cerrado&&habil(D.hoy)&&!fc.some(x=>x.f===D.hoy),pHoy=hoyHabilAbierto?peso(D.hoy):0;
  const dTc=Math.max(.5,dT-pHoy),ritmo=tot/dTc,proy=cerrado?tot:ritmo*dM,esp=mm*Math.min(1,dT/dM);
  const falta=Math.max(0,mm-tot),dRest=Math.max(0,dM-dT+pHoy),req=dRest?falta/dRest:0;
  const sv=[['Bombeo','Bombeo','#2a78d6'],['Control de temperatura','Control de temperatura','#1baf7a']].map(([tp,n,c])=>{const q=suma(filas(desde,hasta,tp,PL),'q'),m=meta(DS.mes,tp,PL);return{tp,n,c,q,m}});
  const plsV=D.plantas.filter(p=>enPlanta(p.n,PL));
  const serie=[];for(let d=desde;d<=fm;d=addD(d,1))serie.push([d,plsV.map(p=>suma(D.dias.filter(x=>x.f===d&&x.pl===p.n&&x.tp==='Concreto'),'q'))]);
  const mDia=mm&&dM?mm/dM:0,smx=Math.max(1,mDia,...serie.map(s=>s[1].reduce((a,b)=>a+b,0)));
  const porPl=D.plantas.filter(p=>enPlanta(p.n,PL)).map(p=>{const a=filas(desde,hasta,null,p.n),q=suma(a.filter(x=>x.tp==='Concreto'),'q'),m=metaPl(DS.mes,p.n);
    return{p,q,m,v:viajes(a),e:m*Math.min(1,dT/dM),pr:cerrado?q:q/dTc*dM,b:suma(a.filter(x=>x.tp==='Bombeo'),'q'),t:suma(a.filter(x=>x.tp==='Control de temperatura'),'q')}}).filter(x=>x.q||x.m);
  const prods={};fc.forEach(x=>prods[x.p]=(prods[x.p]||0)+x.q);const pp=Object.entries(prods).sort((a,b)=>b[1]-a[1]),ppx=Math.max(1,...pp.map(x=>x[1]));
  const top=pp.slice(0,10),otros=pp.slice(10).reduce((s,x)=>s+x[1],0);
  const resist={};fc.forEach(x=>{const m=x.p.match(/MR-?\s?\d+|\b\d{4}\b/);const k=m?(/MR/.test(m[0])?'MR (pavimento)':m[0]+' PSI'):'Otros';resist[k]=(resist[k]||0)+x.q});
  const rs=Object.entries(resist).sort((a,b)=>b[1]-a[1]),rsx=Math.max(1,...rs.map(x=>x[1]));
  const mixPl=plsV.map(p=>[p.n,suma(fc.filter(x=>x.pl===p.n),'q')]).filter(x=>x[1]);
  $('#main').innerHTML=`<div class="filters"><div class="f"><label for="fm">Mes</label><select id="fm">${mesesDisp().map(m=>`<option value="${m}" ${m===DS.mes?'selected':''}>${mesN(m)}</option>`).join('')}</select></div>
   <div class="f"><label for="fp">Planta</label><select id="fp">${D.plantas.map(p=>`<option ${PL===p.n?'selected':''}>${esc(p.n)}</option>`).join('')}<option value="" ${PL===''?'selected':''}>Todas</option></select></div>
   <div class="sp"><span class="note" style="margin-right:10px">${D.sinc?'SAP al '+esc(D.sinc.slice(8,10)+'/'+D.sinc.slice(5,7)+' '+h12(D.sinc.slice(11,16))):''}</span><button class="btn small ghost" id="xls">Descargar Excel</button></div></div>
  <div class="grid">
   <section class="card hero s12" style="border-top-color:${COLM}"><div><div class="hh"><h3>Producción de concreto · ${mesN(DS.mes)}</h3>${mm?`<span class="pill ${nivel(esp?tot/esp:1)}">${cerrado?'Cierre':'Proyección'}: ${fmt(proy)} m³</span>`:''}</div>
    <p class="cap" style="margin:2px 0 0">${esc(plTxt())} · m³ despachados con boleta de SAP · del ${dmy(desde)} al ${dmy(hasta)}</p>
    <div class="kpi num">${fmt(tot)} <small>${mm?'m³ de '+fmt(mm)+' · meta del mes':'m³ · sin meta para esta planta'}</small></div>
    ${mm?`<div class="tprog"><div class="mbar"><i style="width:${Math.min(100,pct(tot,mm))}%;background:${tot>=esp*.95?'var(--ok)':'var(--orange)'}"></i><em class="exp" style="left:${Math.min(100,pct(esp,mm))}%" title="Esperado a la fecha"></em></div>
    <div class="mf"><span>${Math.round(pct(tot,mm))}% de la meta · a la fecha se esperaba ${fmt(esp)} m³</span><span>${cerrado?'Mes cerrado':`Faltan ${fmt(falta)} m³`}</span></div></div>`:''}</div>
    <div class="st num"><div><b style="color:var(--${mm?nivel(esp?tot/esp:1):'fg'})">${mm?Math.round(pct(tot,esp))+'%':'–'}</b><span>De lo esperado a la fecha</span></div><div><b>${fmt(ritmo)}</b><span>m³ por día hábil (${fdias(dTc)} días)</span></div>
    <div><b>${cerrado||!mm?'–':fmt(req)}</b><span>${cerrado?'Mes cerrado':mm?`m³ por día hábil para llegar a la meta (${fdias(dRest)} días)`:'Sin meta'}</span></div><div><b>${fdias(dT)} de ${fdias(dM)}</b><span title="Lunes a viernes = 1 día · sábado = ½ · sin domingos ni feriados">Días hábiles (sábado = ½ día)</span></div></div></section>
   <div class="card s3 tile-k kc"><div class="kt"><span class="l">Viajes</span></div><span class="v num">${fmt(vj)}</span><span class="l">Boletas de concreto · ${vj?fmt1(tot/vj)+' m³ por viaje':'–'}</span></div>
   ${sv.map(s=>`<div class="card s3 tile-k kc" style="border-top-color:${s.m?'var(--'+nivel(s.m*Math.min(1,dT/dM)?s.q/(s.m*Math.min(1,dT/dM)):1)+')':'var(--line)'}"><div class="kt"><span class="l">${s.n}</span></div><span class="v num">${fmt(s.q)} m³</span><span class="l">${s.m?Math.round(pct(s.q,s.m))+'% de la meta ('+fmt(s.m)+' m³)':PL?'Meta solo para toda la empresa':'Sin meta'}</span>${s.m?`<div class="bar" style="margin-top:8px"><i style="width:${Math.min(100,pct(s.q,s.m))}%;background:${s.c}"></i></div>`:''}</div>`).join('')}
   <div class="card s3 tile-k kc"><div class="kt"><span class="l">Tipo más vendido</span></div><span class="v" style="font-size:18px;line-height:1.25">${pp.length?esc(pp[0][0].replace(/^Concreto /,'')):'–'}</span><span class="l">${pp.length?fmt(pp[0][1])+' m³ · '+Math.round(pct(pp[0][1],tot))+'% del volumen':'Sin despachos'}</span></div>
   <section class="card s12"><h3>Producción diaria</h3><p class="cap">m³ despachados por día y planta. La marca negra es el ritmo que pide la meta (${fmt(mDia)} m³ por día hábil; la mitad el sábado; nada domingos y feriados).</p>
    <div class="legend">${plsV.map(p=>`<span><i style="background:${colPl(p.n)}"></i>${esc(p.n.replace(/\s*\(.*\)$/,''))}</span>`).join('')}${mDia?'<span><i class="ln"></i>Ritmo de la meta</span>':''}</div>
    <div class="scols">${serie.map(([d,v])=>{const t=v.reduce((a,b)=>a+b,0),c=mDia*peso(d);return`<div class="c ${t?'':'z'} ${habil(d)?'':'nh'}" title="${dmy(d)}: ${fmt1(t)} m³${c?' · ritmo '+fmt(c):''}${v.length>1?' · '+plsV.map((p,k)=>p.n.replace(/\s*\(.*\)$/,'')+' '+fmt1(v[k])).join(' · '):''}"><em class="num">${t?fmt(t):''}</em><div class="cbox" style="height:${Math.max(t,c)/smx*200}px">${c?`<b class="capm" style="bottom:${c/smx*200}px"></b>`:''}<div class="stk" style="height:${t?Math.max(3,t/smx*200):3}px">${plsV.map((p,k)=>v[k]?`<i style="flex:${v[k]};background:${colPl(p.n)}"></i>`:'').join('')}</div></div><span>${+d.slice(8)}</span></div>`}).join('')}</div></section>
   <section class="card s12"><h3>Por planta</h3><p class="cap">Avance de cada planta contra su meta del mes. Barra completa = meta · color fuerte = real · color claro = proyección al cierre · marca negra = lo esperado a la fecha</p>
    <div class="tbl"><table class="avt"><thead><tr><th>Planta</th><th class="avc">Avance</th><th style="text-align:right">Meta (m³)</th><th style="text-align:right">Real (m³)</th><th style="text-align:right">Cumpl.</th><th style="text-align:right">Vs. esperado</th><th style="text-align:right">Viajes</th><th style="text-align:right">Bombeo (m³)</th><th style="text-align:right" title="Control de temperatura">Temp. (m³)</th></tr></thead><tbody>
    ${porPl.map(x=>`<tr><td><span class="sw3" style="background:${colPl(x.p.n)}"></span>${esc(x.p.n)}</td><td class="avc">${avBarra(x.q,x.m,x.e,x.pr,colPl(x.p.n))}</td><td class="num" style="text-align:right">${x.m?fmt(x.m):'<span class="note">Sin meta</span>'}</td><td class="num" style="text-align:right"><b>${fmt(x.q)}</b></td><td class="num" style="text-align:right">${x.m?fmt1(pct(x.q,x.m))+' %':'–'}</td><td style="text-align:right">${x.e?`<span class="pill ${nivel(x.q/x.e)}">${Math.round(x.q/x.e*100)}%</span>`:'–'}</td><td class="num" style="text-align:right">${fmt(x.v)}</td><td class="num" style="text-align:right">${x.b?fmt(x.b):'–'}</td><td class="num" style="text-align:right">${x.t?fmt(x.t):'–'}</td></tr>`).join('')}
    ${porPl.length>1?`<tr class="tot"><td><b>Total</b></td><td class="avc">${avBarra(tot,mm,esp,proy,COLM)}</td><td class="num" style="text-align:right"><b>${fmt(mm)}</b></td><td class="num" style="text-align:right"><b>${fmt(tot)}</b></td><td class="num" style="text-align:right"><b>${mm?fmt1(pct(tot,mm))+' %':'–'}</b></td><td style="text-align:right">${esp?`<span class="pill ${nivel(tot/esp)}">${Math.round(tot/esp*100)}%</span>`:'–'}</td><td class="num" style="text-align:right"><b>${fmt(vj)}</b></td><td class="num" style="text-align:right"><b>${fmt(sv[0].q)}</b></td><td class="num" style="text-align:right"><b>${fmt(sv[1].q)}</b></td></tr>`:''}</tbody></table></div></section>
   <section class="card s6"><h3>Concretos más vendidos</h3><p class="cap">Los 10 tipos con más m³ en el mes${otros?' · otros '+fmt(otros)+' m³':''}</p>
    ${top.length?`<div class="hbars">${top.map(([n,v],k)=>`<div><span title="${esc(n)}">${esc(n.replace(/^Concreto /,''))}</span><i><b style="width:${v/ppx*100}%;background:${k===0?'var(--orange)':COLM}"></b></i><em class="num">${fmt(v)}</em></div>`).join('')}</div>`:'<p class="note">Sin despachos.</p>'}</section>
   <section class="card s6"><h3>Por resistencia</h3><p class="cap">m³ agrupados por resistencia (PSI) y MR de pavimento</p>
    ${rs.length?`<div class="hbars">${rs.map(([n,v])=>`<div><span>${esc(n)}</span><i><b style="width:${v/rsx*100}%;background:#2a78d6"></b></i><em class="num">${fmt(v)} · ${Math.round(pct(v,tot))}%</em></div>`).join('')}</div>`:'<p class="note">Sin despachos.</p>'}
    ${mixPl.length>1?`<h3 style="margin-top:18px">Participación por planta</h3><div class="mixbar">${mixPl.map(([n,v])=>`<i style="flex:${v};background:${colPl(n)}" title="${esc(n)}: ${fmt(v)} m³ (${Math.round(pct(v,tot))}%)"></i>`).join('')}</div><div class="legend" style="margin-top:8px">${mixPl.map(([n,v])=>`<span><i style="background:${colPl(n)}"></i>${esc(n.replace(/\s*\(.*\)$/,''))} ${Math.round(pct(v,tot))}%</span>`).join('')}</div>`:''}</section>
   ${cajaTipos(desde,hasta)}
  </div>`;
  $('#fm').onchange=e=>{DS.mes=e.target.value;renderDash()};
  $('#fp').onchange=e=>{PL=e.target.value;store.set(PLK,PL);renderDash()};
  $('#xls').onclick=()=>excel(`Concreto_${DS.mes}_${(PL||'Todas').replace(/\s+/g,'_')}.xlsx`,[
    ['Por día',[['Fecha','Planta','Tipo','Producto','m³','Boletas'],...filas(desde,hasta,null,PL).map(x=>[x.f,x.pl,x.tp,x.p,x.q,x.n])]],
    ['Por planta',[['Planta','m³ concreto','Meta','% meta','Viajes','Bombeo m³','Temperatura m³'],...porPl.map(x=>[x.p.n,x.q,x.m,x.m?Math.round(x.q/x.m*1000)/10:'',x.v,x.b,x.t])]],
    ['Por tipo',[['Tipo de concreto','m³'],...pp]],['Metas',[['Mes','Tipo','Planta','Meta m³'],...D.metas.filter(m=>m.ym===DS.mes).map(m=>[m.ym,m.tp,m.pl,m.m])]]]);
}
/* ===================== Tipo de diseño (Calidad) ===================== */
/* 12-dic: el tipo es por cliente + concreto. Clave = código|concreto normalizado (igual que cnClaveTipo en Concreto.gs) */
const normProd=p=>String(p||'').toUpperCase().replace(/["'”″]/g,'').replace(/\s+/g,' ').trim();
const claveTipo=(cc,p)=>String(cc||'').trim()+'|'+normProd(p);
const tipoDe=(cc,p)=>(D.tipos||{})[claveTipo(cc,p)]||'';
const tipoChip=(cc,p)=>{const t=tipoDe(cc,p);return t?`<span class="tpo tpo${t}" title="Diseño tipo ${t}">${t}</span>`:'<span class="tpo tpoP" title="Calidad aún no confirma el tipo de diseño">Pendiente</span>'};
function renderTipo(){
  const P=(D.pend||[]).slice().sort((a,b)=>String(b.f1).localeCompare(String(a.f1))||a.cli.localeCompare(b.cli)||String(a.p).localeCompare(String(b.p))),R=D.resp||[];
  const rango=x=>x.f0===x.f1?dm(x.f1):dm(x.f0)+' al '+dm(x.f1);
  $('#main').innerHTML=`<div class="grid">
   <section class="card s12"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><h3>Tipo de diseño por cliente y concreto</h3>${P.length?`<span class="pill warn">${P.length} pendiente${P.length===1?'':'s'}</span>`:'<span class="pill ok">Al día</span>'}</div>
    <p class="cap">Elija el diseño de concreto que se entregó a cada cliente según su exigencia estructural: <b>A</b>, <b>B</b> o <b>C</b>. Si un cliente recibió varios concretos, aparece una vez por cada uno. Se responde una sola vez por cliente y concreto: las boletas siguientes recuerdan la respuesta. Cuando alguien de Calidad responde, desaparece de la lista de los demás.</p>
    ${P.length?`<div class="tpl">${P.map(x=>`<div class="tpc" data-k="${esc(x.k)}"><div class="tpi"><b>${esc(x.cli)}</b><span class="tpp">${esc(String(x.p||'').replace(/^Concreto /,''))}</span><span class="note">${esc(String(x.pl||'').replace(/\s*\([^)]*\)/g,''))} · ${fmt1(x.q)} m³ en ${fmt(x.n)} viaje${x.n===1?'':'s'} · ${rango(x)}</span></div>
      <div class="tpb" role="group" aria-label="Tipo de diseño para ${esc(x.cli)}, ${esc(x.p)}">${['A','B','C'].map(t=>`<button class="tpo${t}" data-t="${t}" aria-label="Tipo ${t}">${t}</button>`).join('')}</div></div>`).join('')}</div>`
    :'<p class="note" style="font-size:15px">No hay clientes pendientes. ¡Gracias por mantenerlo al día!</p>'}</section>
   ${R.length?`<section class="card s12"><h3>Respondidos recientemente</h3><p class="cap">Si algún tipo quedó mal, avise a Diego para corregirlo.</p><div class="tbl"><table><thead><tr><th>Cliente y concreto</th><th style="text-align:center">Tipo</th><th>Respondió</th><th>Fecha</th></tr></thead><tbody>${R.map(x=>`<tr><td>${esc(x.cli)}<br><small class="note">${esc(String(x.p||'').replace(/Concreto /g,''))}</small></td><td style="text-align:center"><span class="tpo tpo${esc(x.t)}">${esc(x.t)}</span></td><td>${esc(x.quien||'')}</td><td class="note num" style="white-space:nowrap">${x.fr==='ahora'?'Ahora':x.fr?dmy(x.fr.slice(0,10))+' '+h12(x.fr.slice(11,16)):''}</td></tr>`).join('')}</tbody></table></div></section>`:''}
  </div>`;
  document.querySelectorAll('.tpc .tpb button').forEach(b=>b.onclick=()=>responderTipo(b.closest('.tpc').dataset.k,b.dataset.t,b.closest('.tpc')));
}
async function responderTipo(k,t,card){card.querySelectorAll('button').forEach(b=>b.disabled=true);card.classList.add('env');
  try{const j=await api('conc_tipo',{k,tipo:t});if(!j.ok)throw new Error(j.error||'No se pudo guardar');
    const it=(D.pend||[]).find(x=>x.k===k)||{cli:k};D.tipos=D.tipos||{};D.tipos[k]=j.tipo;D.pend=(D.pend||[]).filter(x=>x.k!==k);
    D.resp=[{k,cc:it.cc,cli:it.cli,t:j.tipo,quien:j.quien,fr:j.ya?'':'ahora',p:it.p,pl:it.pl}].concat((D.resp||[]).filter(x=>x.k!==k));guardarCache(D);
    const nom=it.cli+(it.p?' · '+String(it.p).replace(/^Concreto /,''):'');
    toast(j.ya?`${j.quien} ya lo había respondido: tipo ${j.tipo}`:`${nom}: tipo ${j.tipo}. ¡Gracias!`);
    const y=scrollY;render();scrollTo(0,y)}
  catch(e){card.classList.remove('env');card.querySelectorAll('button').forEach(b=>b.disabled=false);if(e.message!=='sesion')toast(e.message)}}

/* Notificaciones push (mismo registro que Bloques: hoja Dispositivos). Solo para quien responde el tipo de diseño. */
const PTK='dc_bloques_push_token';let fbMsg=null;
const esIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const instalada=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const pushSoportado=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const pushPosible=()=>can('tipo')&&D.rol!=='ADMIN'&&!!window.FIREBASE&&!!window.FIREBASE_VAPID;
const pushActivo=()=>pushSoportado()&&Notification.permission==='granted'&&!!store.get(PTK);
function pushBtn(){if(!pushPosible())return'';const on=pushActivo();return`<button class="thm ${on?'on':''}" id="pushb" aria-label="${on?'Notificaciones activadas':'Activar notificaciones'}" title="${on?'Avisos activados':'Activar avisos'}">${IC.campana}${on?'':'<span class="dot"></span>'}</button>`}
function cargarScript(src){return new Promise((ok,no)=>{if(document.querySelector(`script[src="${src}"]`))return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('No se pudo cargar Firebase'));document.head.appendChild(s)})}
async function firebaseMsg(){if(fbMsg)return fbMsg;const v='10.12.5';
  await cargarScript(`https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js`);await cargarScript(`https://www.gstatic.com/firebasejs/${v}/firebase-messaging-compat.js`);
  if(!firebase.apps.length)firebase.initializeApp(window.FIREBASE);fbMsg=firebase.messaging();return fbMsg}
async function obtenerTokenPush(){const reg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;const m=await firebaseMsg();return m.getToken({vapidKey:window.FIREBASE_VAPID,serviceWorkerRegistration:reg})}
const nombreDisp=()=>{const u=navigator.userAgent;return(esIOS?'iPhone/iPad':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac/.test(u)?'Mac':'Otro')+(instalada()?' · app instalada':' · navegador')};
async function activarPush(){if(esIOS&&!instalada())throw new Error('ios');if(!pushSoportado())throw new Error('nosoporta');
  const p=await Notification.requestPermission();if(p!=='granted')throw new Error('denegado');
  const tk=await obtenerTokenPush();if(!tk)throw new Error('sintoken');
  const j=await api('suscribir',{pushToken:tk,disp:nombreDisp()});if(!j.ok)throw new Error(j.error||'error');store.set(PTK,tk);try{await api('probarPush')}catch(e){}}
async function desactivarPush(){const tk=store.get(PTK);store.del(PTK);try{if(tk)await api('desuscribir',{pushToken:tk})}catch(e){}try{const m=await firebaseMsg();await m.deleteToken()}catch(e){}}
async function refrescarPush(){if(!pushPosible()||!pushActivo())return;try{const tk=await obtenerTokenPush();if(tk){if(tk!==store.get(PTK))store.set(PTK,tk);await api('suscribir',{pushToken:tk,disp:nombreDisp()})}}catch(e){}}
function panelPush(){const md=$('#modal'),on=pushActivo(),den=pushSoportado()&&Notification.permission==='denied';
  const cuerpo=on?'<p>Este dispositivo recibe un aviso cada vez que hay concretos de clientes esperando su tipo de diseño (A, B o C), y un recordatorio a las 7:00 am si quedan pendientes.</p><button class="btn ghost" id="pPrueba">Enviar una prueba</button><button class="btn ghost" id="pOff" style="margin-top:8px">Desactivar en este dispositivo</button>'
   :esIOS&&!instalada()?'<p>En iPhone, los avisos solo funcionan con la app <b>instalada</b>: abra el enlace en Safari › Compartir › <b>Agregar a pantalla de inicio</b>. Luego abra la app desde el ícono y toque esta campana otra vez.</p>'
   :den?'<p>Las notificaciones están bloqueadas para esta app. Actívelas en la configuración del navegador o del teléfono (Notificaciones › Duracreto 360) y vuelva a tocar la campana.</p>'
   :!pushSoportado()?'<p>Este navegador no permite notificaciones. En Android use Chrome; en iPhone, instale la app en la pantalla de inicio (iOS 16.4 o más reciente).</p>'
   :'<p>Reciba un aviso cuando haya clientes de concreto esperando su tipo de diseño, aunque la app esté cerrada. Solo hay que aceptarlo una vez.</p><button class="btn" id="pOn" style="background:var(--yellow);color:#12130F">Activar avisos</button>';
  md.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="pT"><div class="ic" style="background:var(--warn-bg);color:var(--warn)">${IC.campana}</div><h2 id="pT">${on?'Notificaciones activadas':'Avisos de tipo de diseño'}</h2>${cuerpo}<button class="btn ghost" id="pX" style="margin-top:8px">Cerrar</button></div>`;
  md.hidden=false;md.onclick=e=>{if(e.target===md)md.hidden=true};$('#pX').onclick=()=>md.hidden=true;
  if($('#pOn'))$('#pOn').onclick=async()=>{const b=$('#pOn');b.disabled=true;b.textContent='Activando…';
    try{await activarPush();md.hidden=true;toast('Notificaciones activadas. Le enviamos una de prueba.');render()}
    catch(e){b.disabled=false;b.textContent='Activar avisos';toast({ios:'Primero instale la app en la pantalla de inicio.',denegado:'No se dio permiso para notificaciones.',nosoporta:'Este navegador no admite notificaciones.'}[e.message]||'No se pudo activar: '+e.message)}};
  if($('#pPrueba'))$('#pPrueba').onclick=async()=>{try{const j=await api('probarPush');toast(j.ok&&j.enviados?'Prueba enviada. Debe llegar en unos segundos.':'No se pudo enviar: '+(j.error||'sin dispositivos registrados'))}catch(e){toast('Sin conexión.')}};
  if($('#pOff'))$('#pOff').onclick=async()=>{await desactivarPush();md.hidden=true;toast('Notificaciones desactivadas en este dispositivo.');render()}}

/* Dashboard · Por tipo de diseño (14-dic): clientes y m³ del mes por tipo A, B, C o sin definir (respuestas de Calidad por cliente + concreto) */
const TIPOS_DEF=[['A','Tipo A','#1F6FD1'],['B','Tipo B','#7A52C7'],['C','Tipo C','#C2692B'],['P','Sin definir','#A0A19F']];
function cajaTipos(desde,hasta){
  const td=D.tiposDesde||'2026-12-01';
  if(hasta<td)return`<section class="card s12"><h3>Por tipo de diseño</h3><p class="note">Calidad empezó a registrar el tipo de diseño (A, B o C) en ${mesN(td.slice(0,7)).toLowerCase()}. Elija ese mes o uno posterior.</p></section>`;
  const L=(D.cli||[]).filter(x=>x.f>=desde&&x.f<=hasta&&enPlanta(x.pl,PL));
  if(!L.length)return`<section class="card s12"><h3>Por tipo de diseño</h3><p class="note">Sin despachos de concreto en este periodo.</p></section>`;
  const g={};TIPOS_DEF.forEach(([t])=>g[t]={cli:new Set(),q:0,n:0});const todos=new Set();
  L.forEach(x=>{const t=(D.tipos||{})[x.k]||'P',cc=x.k.split('|')[0];g[t].cli.add(cc);g[t].q+=x.q;g[t].n+=x.n;todos.add(cc)});
  const qT=suma(L,'q'),nT=todos.size,R=TIPOS_DEF.map(([t,nom,col])=>({t,nom,col,c:g[t].cli.size,q:g[t].q,n:g[t].n})).filter(x=>x.c||x.t!=='P');
  return`<section class="card s12"><h3>Por tipo de diseño</h3><p class="cap">${esc(plTxt())} · clientes y m³ del periodo según el tipo de diseño que confirmó Calidad para cada cliente y concreto. Un cliente con concretos de distinto tipo cuenta en cada tipo.</p>
   <div class="mixbar" style="height:18px;margin:6px 0 8px">${R.filter(x=>x.q).map(x=>`<i style="flex:${x.q};background:${x.col}" title="${x.nom}: ${fmt(x.q)} m³ (${Math.round(pct(x.q,qT))}%)"></i>`).join('')}</div>
   <div class="legend" style="margin-bottom:10px">${R.filter(x=>x.q).map(x=>`<span><i style="background:${x.col}"></i>${x.nom} ${Math.round(pct(x.q,qT))}% del volumen</span>`).join('')}</div>
   <div class="tbl"><table><thead><tr><th>Tipo</th><th style="text-align:right">Clientes</th><th style="text-align:right">% de clientes</th><th style="text-align:right">Volumen (m³)</th><th style="text-align:right">% del volumen</th><th style="text-align:right">Viajes</th><th style="text-align:right">m³ por viaje</th></tr></thead><tbody>
   ${R.map(x=>`<tr class="${x.q?'':'cero'}"><td>${x.t==='P'?`<span class="tpo tpoP">Sin definir</span>`:`<span class="tpo tpo${x.t}">${x.t}</span>`}</td><td class="num" style="text-align:right">${fmt(x.c)}</td><td class="num" style="text-align:right">${fmt1(pct(x.c,nT))} %</td><td class="num" style="text-align:right"><b>${fmt(x.q)}</b></td><td class="num" style="text-align:right">${fmt1(pct(x.q,qT))} %</td><td class="num" style="text-align:right">${fmt(x.n)}</td><td class="num" style="text-align:right">${x.n?fmt1(x.q/x.n):'–'}</td></tr>`).join('')}
   <tr class="tot"><td><b>Total</b></td><td class="num" style="text-align:right"><b>${fmt(nT)}</b></td><td></td><td class="num" style="text-align:right"><b>${fmt(qT)}</b></td><td></td><td class="num" style="text-align:right"><b>${fmt(suma(L,'n'))}</b></td><td></td></tr></tbody></table></div>
   ${desde<td?`<p class="note" style="margin-top:8px">Cuenta desde el ${dmy(td)}, cuando empezó el registro.</p>`:''}</section>`}

let XLSXP=null;
function cargarXLSX(){return XLSXP||(XLSXP=new Promise((ok,ko)=>{if(window.XLSX)return ok();const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=()=>{XLSXP=null;ko(new Error('No se pudo cargar el generador de Excel'))};document.head.appendChild(s)}))}
async function excel(nombre,hojas){try{await cargarXLSX();const wb=XLSX.utils.book_new();hojas.forEach(([n,a])=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),n.slice(0,31)));XLSX.writeFile(wb,nombre)}catch(e){toast(e.message)}}

/* ===================== Arranque ===================== */
/* Lo último cargado se guarda en este dispositivo (por usuario); al entrar se muestra al instante y se actualiza en segundo plano.
 * ⟳ y recargar la página siempre traen todo del servidor. Al cerrar sesión, index.html borra este dato (lista CACHES). */
const CK='dc_conc_cache_v1';
function guardarCache(j){try{localStorage.setItem(CK,JSON.stringify({u:S.u,t:Date.now(),d:j}))}catch(e){try{localStorage.removeItem(CK)}catch(_){}}}
function leerCache(){const c=store.get(CK);return c&&S&&c.u===S.u&&c.d&&c.d.ok?c:null}
function usarDatos(j){D=j;if(!D.tipos)D.tipos={};if(!D.pend)D.pend=[];if(!D.resp)D.resp=[];
  if(location.hash==='#tipo'&&can('tipo')){tab='tipo';history.replaceState(null,'',location.pathname+location.search)}
  else if(!store.get(TABK)&&can('tipo')&&D.pend.length&&D.rol==='CALIDAD')tab='tipo';if(PL===null){const g=store.get(PLK);PL=g!==null&&(g===''||D.plantas.some(p=>p.n===g))?g:(D.planta||'')}}
async function recargar(){const j=await api('conc_data');if(!j.ok)throw new Error(j.error||'No se pudo leer Concreto');guardarCache(j);usarDatos(j)}
async function refrescoFondo(){const b=$('#refb');b&&b.classList.add('spin');
  try{await recargar();const ae=document.activeElement,escribiendo=ae&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName);
    if(!escribiendo){const y=scrollY;render();if(!menuAbierto)scrollTo(0,y)}}
  catch(e){}finally{const b2=$('#refb');b2&&b2.classList.remove('spin')}}
async function boot(){const c=cargaForzada()?null:leerCache();
  if(c){try{usarDatos(c.d);render();refrescoFondo();return}catch(e){D=null}}
  pantallaCarga('Cargando Concreto…');
  try{await recargar();render()}
  catch(e){if(e.message!=='sesion')$('#app').innerHTML=`<div class="wrap" style="min-height:100vh;display:grid;place-items:center;text-align:center"><div><img src="${temaActual()==='dark'?LOGO_D:LOGO_L}" alt="Duracreto" style="width:200px;max-width:60vw;margin:0 auto 18px;display:block"><p>${esc(e.message)}</p><button class="btn small ghost" onclick="location.reload()">Reintentar</button> <a class="btn small ghost" href="./" style="text-decoration:none">Volver a Duracreto 360</a></div></div>`}}
setInterval(()=>{if(D&&document.visibilityState==='visible'&&Date.now()-((leerCache()||{}).t||0)>300000)refrescoFondo()},60000);
if(S&&S.token&&ROL())boot().then(()=>{if(D)refrescarPush()});
