/* Prefabricados · lógica de la página
   Movido sin cambios desde el HTML original (28-nov-2026). Ver claude/mapa-codigo.md */

/* ===================== Conexión con Duracreto 360 (misma sesión, mismos usuarios) ===================== */
const SS='dc_bloques_sesion_v2',THM='dc_bloques_tema',MOD='dc_plataforma_modulo',MFIJO='dc_plataforma_menu_fijo',NEG='prefabricados',TABK='dc_pref_tab',PLK='dc_pref_planta';
const API_URL=String(window.API_URL||'').trim();
let S=store.get(SS);
const ROL=()=>String((S&&S.negocios&&S.negocios[NEG])||'');
if(!S||!S.token||!ROL())location.replace('./');
async function api(action,payload={}){let r;
  try{r=await fetch(API_URL,{method:'POST',body:JSON.stringify(Object.assign({action,token:S&&S.token},payload))})}catch(e){throw new Error('Sin conexión. Revise el internet e intente de nuevo.')}
  let j;try{j=await r.json()}catch(e){throw new Error('El servidor no respondió bien. Intente de nuevo.')}
  if(!j.ok&&j.error==='sesion'){store.del(SS);location.replace('./');throw new Error('sesion')}return j}
const ROLNOM={LIDER:'Coordinación de producción',CALIDAD:'Control de calidad',MANTENIMIENTO:'Mantenimiento',SUPERVISOR:'Jefatura de planta',GERENCIA:'Gerencia',VISOR:'Consulta',ADMIN:'Administrador'};

/* ===================== Utilidades ===================== */
const fmt=n=>Math.round(Number(n)||0).toLocaleString('en-US');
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
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(t._t);t._t=setTimeout(()=>t.hidden=true,3600)}
function temaActual(){return document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}
function aplicarTema(){const t=store.get(THM);if(t)document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme}
aplicarTema();
const escritorio=()=>matchMedia('(min-width:1024px)').matches;
function pantallaCarga(msg){$('#app').innerHTML=`<div class="wrap" style="position:fixed;inset:0;display:grid;place-items:center;z-index:70;background:var(--bg)"><div style="text-align:center"><img src="${temaActual()==='dark'?LOGO_D:LOGO_L}" alt="Duracreto" style="width:240px;max-width:60vw;margin:0 auto 20px;display:block"><p class="note" style="font-size:16px">${msg}</p></div></div>`}

/* ===================== Estado ===================== */
let D=null;              // respuesta de pref_data
let tab=store.get(TABK)||'',view='home',PL=null,menuAbierto=false;
let DS={mes:'',desde:'',hasta:'',fam:''};const CACHE={};  // dashboard
let repF='';let INCPRE=null; // INCPRE: incidencia precargada desde una alerta {pl, ids}
            // fecha del Reporte del día
const can=p=>!!D&&D.perms.includes(p);
const CAT=()=>D.cat;const CATM=()=>{const m={};D.cat.forEach(c=>m[c.id]=c);return m};
const plantaUsr=()=>D.planta||'';
const corto=pl=>pl==='San Pedro Sula'?'SPS':pl==='Tegucigalpa'?'TGU':pl;
const enPlanta=(pl,sel)=>!sel||pl===sel;

const IC={reg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="2.5"></rect><path d="M12 8v8M8 12h8"></path></svg>',
 rep:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="2"></rect><path d="M8 8h8M8 12h8M8 16h5"></path></svg>',
 dash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V11M10 20V5M16 20v-7M21 20H3"></path></svg>',
 plan:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="5"></circle><circle cx="12" cy="12" r="1.5" fill="currentColor"></circle></svg>',
 bd:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="8" ry="3"></ellipse><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"></path></svg>',
 prod:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="8" height="6" rx="1"></rect><rect x="13" y="4" width="8" height="6" rx="1"></rect><rect x="8" y="14" width="8" height="6" rx="1"></rect><path d="M3 20h3M18 20h3"></path></svg>',
 inc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"></path><path d="M12 9v4M12 17h.01"></path></svg>',
 nc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 4.5v9L12 21l-9-4.5v-9z"></path><path d="M9 10l6 6M15 10l-6 6"></path></svg>',
 moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"></path></svg>',
 home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"></path><path d="M5 10v10h14V10"></path></svg>',
 out:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"></path></svg>'};
const bz=(l,bg,c)=>`<span class="bz" style="background:${bg};color:${c}" aria-hidden="true">${l}</span>`;

/* ===================== Datos derivados ===================== */
function prodDe(f0,f1,pl,{ins=false,fam=''}={}){const M=CATM();return D.prod.filter(r=>r.f>=f0&&r.f<=f1&&enPlanta(r.pl,pl)&&M[r.id]&&!!M[r.id].ins===ins&&(!fam||M[r.id].f===fam))}
const suma=(a,k='q')=>a.reduce((s,x)=>s+(Number(x[k])||0),0);
function enCurado(dia,pl){const M=CATM();return D.prod.filter(r=>M[r.id]&&!M[r.id].ins&&enPlanta(r.pl,pl)&&r.f<=dia&&r.lib>dia)}
function liberadoEl(dia,pl){const M=CATM();return D.prod.filter(r=>M[r.id]&&!M[r.id].ins&&enPlanta(r.pl,pl)&&r.lib===dia)}
function agrupar(arr,k='id'){const o={};arr.forEach(r=>o[r[k]]=(o[r[k]]||0)+r.q);return o}
function ultimoDiaHabil(hoy){let d=addD(hoy,-1);while(dOf(d).getDay()===0)d=addD(d,-1);return d}

/* ===================== Armazón (igual que Bloques) ===================== */
function tabs(){const t=[];if(can('prod')||can('nc')||can('inc'))t.push(['registro','Registro','reg']);if(can('rep'))t.push(['rep','Reporte del día','rep']);if(can('dash'))t.push(['dash','Dashboard','dash']);if(can('plan')||can('seg'))t.push(['plan','Plan correctivo','plan']);if(can('bd'))t.push(['bd','Bases de datos','bd']);return t}
function menuFijo(){return escritorio()&&store.get(MFIJO)!==false}
function negociosMenu(){const n=Object.assign({},S.negocios||{}),out=[];
  if(n.bloques||S.rol)out.push({id:'bloques',nom:'Bloques',l:'B',bg:'#F9D600',c:'#12130F',ir:()=>{store.set(MOD,'bloques');location.href='./'}});
  out.push({id:'prefabricados',nom:'Prefabricados',l:'P',bg:'#12130F',c:'#F9D600',cur:true});
  if(n.trituracion)out.push({id:'trituracion',nom:'Trituración',l:'T',bg:'#F49A29',c:'#12130F',ir:()=>{location.href='trituracion.html'}});
  if(n.concreto)out.push({id:'concreto',nom:'Concreto',l:'C',bg:'#A0A19F',c:'#12130F',ir:()=>{location.href='concreto.html'}});
  if(S.ruta)out.push({id:'ruta',nom:'Despachos',l:'D',bg:'#F49A29',c:'#12130F',ir:()=>{location.href='ruta.html'}});
  return out}
function render(){
  const T=tabs();if(!T.find(x=>x[0]===tab))tab=T[0][0];store.set(TABK,tab);
  const secc=T.find(x=>x[0]===tab)[1],negs=negociosMenu(),fijo=menuFijo();
  const chip=`<button class="mchip sel" data-mchip style="--mc:#12130F;--mci:#F9D600;box-shadow:0 0 0 1px #F9D600 inset" aria-label="Negocio actual: Prefabricados. Cambiar de negocio">${bz('P','#12130F','#F9D600')}Prefabricados ▾</button>`;
  const grupo=(ROLNOM[D.rol]||D.rol)+(plantaUsr()?' · '+corto(plantaUsr()):'');
  document.documentElement.classList.toggle('mnu-fijo',fijo);
  $('#app').innerHTML=`<header class="top"><div class="in wrap"><button class="hb" id="hb" aria-label="Abrir menú" aria-controls="mnu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"></path></svg></button><img src="${LOGO_D}" alt="Duracreto"><div class="brand"><b>Duracreto 360</b><span>Plataforma de operaciones</span></div><div class="crumb-d">${chip}<span aria-hidden="true">›</span><b>${secc}</b></div><div class="who"><b>${esc(grupo)}</b>${esc(S.nombre||'')}</div><span class="ini" aria-hidden="true" style="background:#F9D600">${esc(String(S.nombre||'?').trim()[0]||'?')}</span><button class="thm ref" id="refb" aria-label="Actualizar" title="Actualizar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 11-2.34-5.66"></path><path d="M20 4v5h-5"></path></svg></button></div>
  <div class="crumb"><div class="in2 wrap">${chip}<span aria-hidden="true">›</span><b>${secc}</b></div></div></header>
  <div class="mnu" id="mnu" ${fijo||menuAbierto?'':'hidden'}><div class="mnu-sh" data-mclose></div><nav class="mnu-p" aria-label="Menú">
   <div class="mnu-h" style="--mc:#12130F"><div><b>${esc(S.nombre||'')}</b><span>${esc(S.cargo||ROLNOM[D.rol]||'')}${plantaUsr()?' · '+esc(plantaUsr()):''}</span></div><button class="mnu-x" data-mclose aria-label="Cerrar menú" title="Cerrar menú">×</button></div>
   <div class="mnu-b"><div class="mnu-lb">Negocio</div><button class="neg-cur" id="negCur" aria-expanded="false" aria-controls="negList">${bz('P','#12130F','#F9D600')}<span><b>Prefabricados</b><small>Cambiar de negocio</small></span><span class="chev" aria-hidden="true">▾</span></button>
   <div class="neg-list" id="negList" hidden>${negs.map((m,i)=>`<button class="neg-opt ${m.cur?'on':''} ${m.prox?'px':''}" data-neg="${i}" ${m.cur?'aria-current="true"':''}>${bz(m.l,m.bg,m.c)}<span><b>${m.nom}</b><small>${m.cur?'Está aquí':m.prox?'En construcción':'Abrir'}</small></span>${m.cur?'<span class="chk">✓</span>':m.prox?'<span class="prox">Próximamente</span>':''}</button>`).join('')}</div>
   <div class="mnu-lb">Secciones de Prefabricados</div>
   ${T.map(([id,n,ic])=>`<button class="mi" data-tab="${id}" ${id===tab?'aria-current="page"':''}>${IC[ic]}<span>${n}</span></button>`).join('')}
   <div class="mnu-sep"></div>
   <button class="mi" id="mThm" role="switch" aria-checked="${temaActual()==='dark'}">${IC.moon}<span>Modo oscuro</span><span class="sw ${temaActual()==='dark'?'on':''}" aria-hidden="true"></span></button>
   <button class="mi" id="mHome">${IC.home}<span>Inicio de Duracreto 360</span></button>
   <button class="mi out" id="mOut">${IC.out}<span>Cerrar sesión</span></button><div class="mnu-f">Duracreto 360 · Prefabricados</div></div></nav></div>
  <main class="wrap" id="main"></main>`;
  document.documentElement.style.setProperty('--hh',$('header.top').offsetHeight+'px');
  conectarMenu();
  ({registro:renderRegistro,rep:renderRep,dash:renderDash,plan:renderPlan,bd:renderBD})[tab]();
  if(menuAbierto&&!escritorio())document.body.style.overflow='hidden';else{document.body.style.overflow='';window.scrollTo(0,0)}
}
function abrirMenu(si){if(escritorio()){store.set(MFIJO,si);menuAbierto=false;render();return}menuAbierto=si;$('#mnu').hidden=!si;document.body.style.overflow=si?'hidden':''}
function conectarMenu(){
  $('#hb').onclick=()=>abrirMenu(escritorio()?!menuFijo():true);
  document.querySelectorAll('[data-mclose]').forEach(b=>b.onclick=()=>abrirMenu(false));
  document.querySelectorAll('[data-mchip]').forEach(c=>c.onclick=()=>{if(escritorio()&&!menuFijo())store.set(MFIJO,true);menuAbierto=!escritorio();render();$('#negList').hidden=false;$('#negCur').setAttribute('aria-expanded','true')});
  $('#negCur').onclick=()=>{const l=$('#negList');l.hidden=!l.hidden;$('#negCur').setAttribute('aria-expanded',String(!l.hidden))};
  const negs=negociosMenu();document.querySelectorAll('[data-neg]').forEach(b=>b.onclick=()=>{const m=negs[Number(b.dataset.neg)];if(m.cur){$('#negList').hidden=true;return}if(m.prox){toast(m.nom+' está en construcción.');return}m.ir()});
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{menuAbierto=false;tab=b.dataset.tab;view='home';render()});
  $('#mThm').onclick=()=>{store.set(THM,temaActual()==='dark'?'light':'dark');aplicarTema();render()};
  $('#mHome').onclick=()=>{location.href='./'};
  $('#mOut').onclick=()=>{api('logout').catch(()=>{});store.del(SS);location.replace('./')};
  $('#refb').onclick=async()=>{if(view!=='home'&&!confirm('Se borrará lo que lleva escrito en el formulario. ¿Actualizar?'))return;$('#refb').classList.add('spin');await recargar();render()};
}
let _esc=escritorio();addEventListener('resize',()=>{clearTimeout(window._rt);window._rt=setTimeout(()=>{if(!D||escritorio()===_esc)return;_esc=escritorio();menuAbierto=false;if(view==='home')render();else document.documentElement.classList.toggle('mnu-fijo',menuFijo())},200)});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#modal').hidden)cerrarModal();else if(menuAbierto&&!escritorio())abrirMenu(false)}});

const plantaSel=(fn,todas=true)=>`<div class="plsel" role="group" aria-label="Planta">${D.plantas.map(p=>`<button class="${PL===p?'on':''}" data-pl="${esc(p)}">${esc(p)}</button>`).join('')}${todas?`<button class="${PL===''?'on':''}" data-pl="">Ambas</button>`:''}</div>`;
function conectarPlanta(fn){document.querySelectorAll('[data-pl]').forEach(b=>b.onclick=()=>{PL=b.dataset.pl;store.set(PLK,PL);fn()})}
const plTxt=()=>PL||'Ambas plantas';
/* Rendimiento por día de un producto en una planta ('' = suma de las plantas). 0 = sin dato */
const rendDe=(c,pl)=>!c||!c.rend?0:pl?(c.rend[pl]||0):Object.values(c.rend).reduce((s,v)=>s+v,0);
/* Capacidad con fecha de vigencia (hoja «Capacidades», 30-nov): la última fila con «Desde» ≤ fecha; si no hay, la del catálogo. pl '' = suma de plantas */
const capFila=(c,pl,f)=>{const h=(c.rh||[]).filter(x=>x.pl===pl&&(!f||x.d<=f));return h.length?h[h.length-1]:null};
/* 11-dic: los sábados se usa «Capacidad sábado» de la fila vigente si tiene valor */
const capDe=(c,pl,f)=>{if(!c)return 0;if(!pl)return(D.plantas||[]).reduce((s,p)=>s+capDe(c,p,f),0);const x=capFila(c,pl,f);if(!x)return(c.rend||{})[pl]||0;return f&&x.s>0&&dOf(f).getDay()===6?x.s:x.v};
const capSabTxt=(c,pl,f)=>{const x=pl&&c?capFila(c,pl,f):null;return x&&x.s>0&&x.s!==x.v?` · sábados ${fmt(x.s)}`:''};
/* Inventario cubierto (stock mínimo de Despachos, 30-nov): foto guardada de ese día; si no hay, el inventario de hoy */
const cubInfo=(id,pl)=>((D.inv||{})[pl]||{})[id]||null;
function cubEn(id,pl,f,src){src=src||D;const M=CATM();if(!pl){const ps=D.plantas.filter(p=>capDe(M[id],p,f)>0);return ps.length>0&&ps.every(p=>cubEn(id,p,f,src))}
  const h=(src.cub||{})[f+'|'+pl];if(h)return h.includes(id);const x=cubInfo(id,pl);return!!(x&&x.cub)}
const pillCub=(id,pl)=>{const x=pl?cubInfo(id,pl):null;return`<br><span class="note" style="color:var(--ok);font-weight:600" title="${x?`Libre ${fmt(x.libre)} · mínimo ${fmt(x.min)} (Despachos)`:'Según el stock mínimo de Despachos'}">inventario cubierto</span>`};
/* Alertas: productos obligatorios con más de 3 días hábiles sin fabricarse (30-nov) */
function alertasHTML(pl){const M=CATM(),al=(D.alertas||[]).filter(a=>enPlanta(a.pl,pl)&&M[a.id]);if(!al.length)return'';
  const pend=al.filter(a=>!a.causa).length,mio=a=>can('inc')&&(can('todas')||!plantaUsr()||plantaUsr()===a.pl);
  return`<section class="card s12 kc" id="alertas" style="border-top-color:var(--${pend?'bad':'warn'})"><div class="kt" style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:flex-start"><div><h3>Sin fabricar hace más de 3 días</h3><p class="cap">Productos obligatorios sin producción en más de 3 días hábiles${pl?' · '+esc(pl):''}. ${pend?'Reporte la causa para que quede en el plan correctivo.':'Todos tienen la causa reportada.'}</p></div>${pend?`<span class="pill bad">${pend} sin causa</span>`:'<span class="pill ok">Con causa</span>'}</div>
   <div class="alist">${al.map(a=>`<div class="alrow"><div><b>${esc(M[a.id].n)}</b>${pl?'':` <span class="note">· ${corto(a.pl)}</span>`}<br><span class="note">${a.ult?`Última vez: ${diaN(a.ult)} ${dm(a.ult)}`:'Sin producción registrada'} · ${a.dias} días hábiles</span></div>
    <div>${a.causa?`<span class="pill blue" title="${esc(a.causa.t)}">${esc(a.causa.n)} · ${dm(a.causa.f)}</span>`:mio(a)?`<button class="btn small ghost" data-alc="${esc(a.pl)}|${a.id}">Reportar causa</button>`:'<span class="pill bad">Sin causa</span>'}</div></div>`).join('')}</div></section>`}
function conectarAlertas(){document.querySelectorAll('[data-alc]').forEach(b=>b.onclick=()=>{const[pl,id]=b.dataset.alc.split('|');INCPRE={pl,ids:[id]};tab='registro';view='inc';render();scrollTo(0,0)})}
/* Orden fijo de las tablas (Diego, 25-nov): menores, tubos, pretensados, mallas; dentro de cada familia, el orden del catálogo */
const FAMR={'Prefabricados menores':0,'Tubería TCR':1,'Pretensados':2,'Armado de mallas':3};
const famR=f=>FAMR[f]===undefined?9:FAMR[f];
const ordId=M=>(a,b)=>(famR((M[a]||{}).f)-famR((M[b]||{}).f))||(((M[a]||{}).o||0)-((M[b]||{}).o||0));
const usoPill=u=>`<span class="pill ${u>=80?'ok':u>=65?'warn':'bad'}">${Math.round(u)}%</span>`;

/* ===================== Registro ===================== */
function renderRegistro(){
  if(view==='prod')return formProd();if(view==='nc')return formNC();if(view==='inc')return formInc();
  const h=new Date().getHours(),pl=plantaUsr(),hoy=D.hoy;
  const reps=D.rep.filter(r=>enPlanta(r.pl,pl)).sort((a,b)=>b.f.localeCompare(a.f)).slice(0,3);
  const ult=ultimoDiaHabil(hoy),falta=can('prod')&&pl&&!D.rep.some(r=>r.pl===pl&&r.f===ult);
  const libHoy=suma(liberadoEl(hoy,pl)),libMan=suma(liberadoEl(addD(hoy,1),pl)),cur=suma(enCurado(hoy,pl));
  $('#main').innerHTML=`<div class="col"><div class="hello"><h2>${h<12?'Buenos días':h<18?'Buenas tardes':'Buenas noches'}, ${esc(String(S.nombre||'').split(/\s+/)[0])}</h2>
   <p>Prefabricados · ${esc(pl||'todas las plantas')} · ${diaN(hoy)} ${dmy(hoy)}</p></div>
   ${falta?`<div class="warnbox">Falta el reporte de producción del ${diaN(ult)} ${dmy(ult)}.</div>`:''}
   <div class="tiles">
    ${can('prod')?`<button class="tile t1" data-f="prod"><div class="ic">${IC.prod}</div><div><b>Reporte de producción</b><span>Totales del día por producto, según la hoja del personal</span></div></button>`:''}
    ${can('inc')?`<button class="tile t4" data-f="inc"><div class="ic">${IC.inc}</div><div><b>Registrar incidencia</b><span>Clima, contratista, concreto, moldes, equipo… o un producto que no se fabricó</span></div></button>`:''}
    ${can('nc')?`<button class="tile t3" data-f="nc"><div class="ic">${IC.nc}</div><div><b>Producto no conforme</b><span>Mandar a segunda o desechar piezas</span></div></button>`:''}
   </div>
   ${can('inc')&&alertasHTML(pl)?`<div class="grid" style="margin-top:16px">${alertasHTML(pl)}</div>`:''}
   <div class="recent"><h3>Producción · últimos reportes</h3><ul>${reps.length?reps.map(r=>`<li><span>${dmy(r.f)} · ${diaN(r.f)}${pl?'':' · '+corto(r.pl)}</span><b class="num">${fmt(r.q)} piezas</b></li>`).join(''):'<li><span>Todavía no hay reportes.</span></li>'}</ul>
   <h3 style="margin-top:18px">Liberación para despacho</h3><ul><li><span>Hoy ${dm(hoy)}</span><b class="num">${fmt(libHoy)} piezas</b></li><li><span>Mañana ${dm(addD(hoy,1))}</span><b class="num">${fmt(libMan)} piezas</b></li><li><span>Quedan en curado</span><b class="num">${fmt(cur)} piezas</b></li></ul></div></div>`;
  document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{view=b.dataset.f;INCPRE=null;render()});conectarAlertas();
}
function formHead(t,s){return`<div class="formhead"><button id="back" type="button" aria-label="Volver">←</button><div><h2>${t}</h2><p>${s}</p></div></div>`}
function campoPlanta(id){const pl=plantaUsr();if(pl&&!can('todas'))return`<div class="field"><span class="lbl">Planta</span><div class="fixedteam"><span class="chip"><span class="dot" style="background:#12130F;box-shadow:0 0 0 2px #F9D600"></span>Prefabricados ${esc(pl)}</span><span class="note">Reporta: ${esc(S.nombre||'')}</span></div></div>`;
  return`<div class="field" data-k="planta"><label for="${id}">Planta</label><select class="in-ctl" id="${id}">${D.plantas.map(p=>`<option ${p===(pl||PL)?'selected':''}>${esc(p)}</option>`).join('')}</select></div>`}
const plantaForm=id=>{const e=$('#'+id);return e?e.value:plantaUsr()};
const minFecha=()=>can('todas')||D.rol==='SUPERVISOR'?'':addD(D.hoy,-D.diasLider);
function volver(){view='home';render()}
function marcarErr(k,msg){const f=document.querySelector(`[data-k="${k}"]`);if(f){f.classList.add('err');f.scrollIntoView({behavior:'smooth',block:'center'})}toast(msg)}
document.addEventListener('input',e=>{const f=e.target.closest&&e.target.closest('.field.err');if(f)f.classList.remove('err')});
async function enviar(btn,accion,rec,ok){btn.disabled=true;const t=btn.textContent;btn.textContent='Cargando…';
  try{const j=await api(accion,{rec});if(!j.ok)throw new Error(j.error||'No se pudo cargar');await recargar();view='home';render();toast(ok(j))}
  catch(e){if(e.message!=='sesion'){toast(e.message);btn.disabled=false;btn.textContent=t}}}

function formProd(){
  const pl0=plantaUsr()||PL||D.plantas[0];
  $('#main').innerHTML=`<div class="col">${formHead('Reporte de producción','Totales del día')}<form id="ff" novalidate>
   <div class="field" data-k="fecha"><label for="fecha">Fecha de producción</label><input class="in-ctl" type="date" id="fecha" value="${D.hoy}" max="${D.hoy}" ${minFecha()?`min="${minFecha()}"`:''}><span class="hint">Cada producto queda «en curado» y pasa a disponible en Despachos cuando cumple sus días de curado.</span></div>
   ${campoPlanta('planta')}<div id="aviso"></div>
   <div class="field" style="margin-bottom:8px"><span class="lbl">Piezas producidas</span><span class="hint">Escriba solo lo que se produjo; lo demás se deja vacío.</span></div>
   <div id="fams"></div>
   <div class="field" style="margin-top:6px"><span class="lbl">Foto de la hoja de producción (opcional)</span>${fotoHTML('La hoja que entrega el personal, como respaldo.')}</div>
   <div class="field"><label for="obs">Observación (opcional)</label><textarea class="in-ctl" id="obs" placeholder="Ej. se armaron mallas para el tubo de 30&quot; de mañana"></textarea></div>
   <div class="totbar"><div class="tt"><span id="totk">Total del día</span><b class="num" id="tot">0 piezas</b></div><button class="btn primary" type="submit" id="send">Cargar</button></div></form></div>`;
  $('#back').onclick=volver;conectarFoto();
  const pintar=()=>{const f=$('#fecha').value,pl=plantaForm('planta');
    const prev=D.rep.find(r=>r.f===f&&r.pl===pl),vals=prev?agrupar(D.prod.filter(r=>r.r===prev.r)):{};
    $('#aviso').innerHTML=prev?`<div class="warnbox">Ya hay un reporte del ${dmy(f)} (${fmt(prev.q)} piezas, cargado por ${esc(prev.n)} el ${dmy(prev.ts.slice(0,10))} ${prev.ts.slice(11)}). Abajo están sus cantidades: si carga de nuevo, <b>lo reemplaza</b>.</div>`:'';
    if(prev&&prev.obs&&!$('#obs').value)$('#obs').value=prev.obs;
    const fams=[];CAT().forEach(c=>{let g=fams.find(x=>x.f===c.f);if(!g)fams.push(g={f:c.f,ins:c.ins,it:[]});g.it.push(c)});
    fams.sort((a,b)=>a.ins-b.ins);
    $('#fams').innerHTML=fams.map(g=>{const t=suma(g.it.map(c=>({q:vals[c.id]||0})));
      return`<details class="fam" ${t?'open':''}><summary>${esc(g.f)}<span class="n">${g.ins?'insumo · no suma':t?fmt(t)+' piezas':'—'}</span><span class="chev">▾</span></summary>
      ${g.it.map(c=>`<div class="prow ${vals[c.id]?'has':''}"><div><b>${esc(c.n)}</b>${capDe(c,pl,D.hoy)?`<small>Capacidad: ${fmt(capDe(c,pl,addD(D.hoy,dOf(D.hoy).getDay()===6?-1:0)))} por día${capSabTxt(c,pl,D.hoy)}</small>`:''}</div><input class="in-ctl num" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="0" value="${vals[c.id]||''}" data-p="${c.id}" data-ins="${c.ins?1:0}" aria-label="${esc(c.n)}"></div>`).join('')}</details>`}).join('');
    document.querySelectorAll('[data-p]').forEach(i=>i.oninput=()=>{i.value=i.value.replace(/[^0-9]/g,'');rec()});rec()};
  const rec=()=>{let t=0,k=0;document.querySelectorAll('[data-p]').forEach(i=>{const v=+i.value||0;i.closest('.prow').classList.toggle('has',v>0);if(i.dataset.ins==='0'){t+=v;if(v)k++}});
    $('#tot').textContent=fmt(t)+' piezas';$('#totk').textContent=`Total del día · ${k} producto${k===1?'':'s'}`};
  $('#fecha').onchange=()=>{$('#obs').value='';pintar()};if($('#planta'))$('#planta').onchange=pintar;pintar();
  $('#ff').onsubmit=e=>{e.preventDefault();const f=$('#fecha').value;
    if(!f||f>D.hoy||(minFecha()&&f<minFecha()))return marcarErr('fecha',minFecha()?`Puede cargar del ${dmy(minFecha())} a hoy. Para fechas anteriores pídaselo a la jefa de planta.`:'Revise la fecha');
    const items=[...document.querySelectorAll('[data-p]')].map(i=>({id:i.dataset.p,q:+i.value||0})).filter(i=>i.q>0);
    if(!items.length)return toast('Escriba al menos un producto con piezas');
    const big=items.find(i=>i.q>5000);if(big&&!confirm(`¿Seguro? ${fmt(big.q)} piezas de ${CATM()[big.id].n} en un día.`))return;
    enviar($('#send'),'pref_prod',{fecha:f,planta:plantaForm('planta'),items,obs:$('#obs').value.trim(),foto:FOTO},j=>`Listo: ${fmt(j.piezas)} piezas del ${dmy(f)}${j.reemplaza&&j.reemplaza.length?' (reemplazó el reporte anterior)':''}${j.sheet==='ok'?' · también en el sheet':''}.`)};
}
let FOTO='';
function fotoHTML(hint){FOTO='';return`<div class="photo" id="photo"><div class="btns"><label class="btn ghost small" for="fcam">Tomar foto</label><label class="btn ghost small" for="fgal">Elegir de galería</label></div>
  <input type="file" id="fcam" accept="image/*" capture="environment" hidden><input type="file" id="fgal" accept="image/*" hidden><img id="fprev" alt="Foto cargada" hidden style="margin-top:10px;border-radius:10px;max-height:240px"><span class="hint" id="fhint">${hint}</span></div>`}
function conectarFoto(){['fcam','fgal'].forEach(id=>{const i=$('#'+id);if(i)i.onchange=()=>{const f=i.files&&i.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{const img=new Image();img.onload=()=>{const s=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);FOTO=c.toDataURL('image/jpeg',.72);const p=$('#fprev');p.src=FOTO;p.hidden=false;$('#fhint').textContent='Foto lista. Puede cambiarla con los botones.';const ph=$('#photo').closest('.field');if(ph)ph.classList.remove('err')};img.src=rd.result};rd.readAsDataURL(f)}})}
const prodOpts=()=>{const fams=[];CAT().filter(c=>!c.ins).forEach(c=>{let g=fams.find(x=>x.f===c.f);if(!g)fams.push(g={f:c.f,it:[]});g.it.push(c)});return fams.map(g=>`<optgroup label="${esc(g.f)}">${g.it.map(c=>`<option value="${c.id}">${esc(c.n)}</option>`).join('')}</optgroup>`).join('')};
function choice(id,opts){return`<div class="choice-grid" id="${id}">${opts.map(([v,t,s])=>`<button type="button" class="choice" data-v="${esc(v)}" aria-pressed="false">${esc(t)}<small>${esc(s)}</small></button>`).join('')}</div>`}
function conectarChoice(){document.querySelectorAll('.choice-grid').forEach(g=>g.querySelectorAll('.choice').forEach(c=>c.onclick=()=>{g.querySelectorAll('.choice').forEach(x=>x.setAttribute('aria-pressed','false'));c.setAttribute('aria-pressed','true');const f=g.closest('.field');if(f)f.classList.remove('err');if(g.onpick)g.onpick(c.dataset.v)}))}
const elegido=id=>{const c=document.querySelector(`#${id} .choice[aria-pressed="true"]`);return c?c.dataset.v:''};
function formNC(){
  $('#main').innerHTML=`<div class="col">${formHead('Producto no conforme','Durante la producción o el curado')}<form id="ff" novalidate>
   <div class="field" data-k="fecha"><label for="fecha">Fecha de registro</label><input class="in-ctl" type="date" id="fecha" value="${D.hoy}" max="${D.hoy}" ${minFecha()?`min="${minFecha()}"`:''}><span class="hint">Hoy por defecto.</span></div>
   <div class="field" data-k="fechaProd"><label for="fechaProd">Fecha de producción del producto</label><input class="in-ctl" type="date" id="fechaProd" value="${addD(D.hoy,-1)}" max="${D.hoy}"><span class="hint">¿Qué día se coló la pieza?</span></div>
   ${campoPlanta('planta')}
   <div class="field" data-k="producto"><label for="producto">Producto</label><select class="in-ctl" id="producto"><option value="">Seleccione el producto</option>${prodOpts()}</select></div>
   <div class="field" data-k="cantidad"><label for="cantidad">Cantidad de piezas</label><input class="in-ctl bigNum num" id="cantidad" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="0"></div>
   <div class="field" data-k="clase"><span class="lbl">Clasificación</span>${choice('clase',[['Segunda','Segunda calidad','Pasa al inventario de segunda'],['Desecho','Desecho','Se descarta, no se vende']])}</div>
   <div class="field" data-k="foto"><span class="lbl">Foto del producto no conforme</span>${fotoHTML('Tome la foto de las piezas defectuosas.')}</div>
   <div class="field"><label for="obs">Observación (opcional)</label><textarea class="in-ctl" id="obs" placeholder="Ej. fisura en la campana, mal desmoldado, hormigueo"></textarea></div>
   <button class="btn primary" type="submit" id="send">Cargar</button></form></div>`;
  $('#back').onclick=volver;conectarChoice();conectarFoto();
  $('#cantidad').oninput=e=>e.target.value=e.target.value.replace(/[^0-9]/g,'');
  $('#ff').onsubmit=e=>{e.preventDefault();const r={fecha:$('#fecha').value,fechaProd:$('#fechaProd').value,planta:plantaForm('planta'),producto:$('#producto').value,cantidad:+$('#cantidad').value||0,clase:elegido('clase'),obs:$('#obs').value.trim(),foto:FOTO};
    if(!r.fecha||r.fecha>D.hoy||(minFecha()&&r.fecha<minFecha()))return marcarErr('fecha','Revise la fecha de registro');
    if(!r.fechaProd||r.fechaProd>r.fecha)return marcarErr('fechaProd','La fecha de producción no puede ser después del registro');
    if(!r.producto)return marcarErr('producto','Seleccione el producto');if(!r.cantidad)return marcarErr('cantidad','Escriba la cantidad');
    if(!r.clase)return marcarErr('clase','Elija Segunda o Desecho');if(!r.foto)return marcarErr('foto','Falta la foto');
    enviar($('#send'),'pref_nc',r,()=>`Listo: ${r.cantidad} ${CATM()[r.producto].n} a ${r.clase.toLowerCase()}.`)};
}
const incProds=()=>{const pre=INCPRE||{ids:[]};return CAT().filter(c=>!c.ins&&(c.dia||pre.ids.includes(c.id))).sort((a,b)=>ordId(CATM())(a.id,b.id))};
function formInc(){
  const pre=INCPRE||{ids:[]};
  $('#main').innerHTML=`<div class="col">${formHead('Registrar incidencia','No detiene una máquina, pero afecta la producción')}<form id="ff" novalidate>
   <div class="field" data-k="fecha"><label for="fecha">Fecha</label><input class="in-ctl" type="date" id="fecha" value="${D.hoy}" max="${D.hoy}" ${minFecha()?`min="${minFecha()}"`:''}></div>${campoPlanta('planta')}
   ${pre.ids.length?`<div class="warnbox">Causa de por qué no se ha fabricado: <b>${pre.ids.map(id=>esc((CATM()[id]||{n:id}).n)).join(', ')}</b>${pre.pl?' · '+esc(pre.pl):''}.</div>`:''}
   <div class="field" data-k="texto"><label for="texto">Explique qué pasó</label><textarea class="in-ctl" id="texto" placeholder="${pre.ids.length?'Ej. no se fabricó porque llovió toda la semana / el contratista no mandó cuadrilla':'Ej. se rajó un molde de caja domiciliaria; se colaron 18 en vez de 30'}"></textarea></div>
   <div class="field" data-k="causa"><span class="lbl">Causa principal</span><span class="hint" style="margin-top:-2px">Causas de Prefabricados, para armar el plan correctivo.</span>${choice('causa',D.causas.map(c=>[c.id,c.n,c.d]))}</div>
   <div class="field"><span class="lbl">Productos afectados (opcional)</span><span class="hint" style="margin-top:-2px">Marque los que no se fabricaron o salieron de menos por esta causa. Así se quita su alerta de «sin fabricar».</span>
    <div class="multi-grid" id="prods">${incProds().map(c=>`<button type="button" class="choice" data-v="${c.id}" aria-pressed="${pre.ids.includes(c.id)}">${esc(c.n)}</button>`).join('')}</div></div>
   <div class="field" data-k="afecta"><span class="lbl">¿Afectó la producción del día?</span>${choice('afecta',[['No','No','Se produjo lo planeado'],['Si','Sí','Se produjo menos o hubo que repetir piezas']])}</div>
   <div class="row2" id="afx" hidden><div class="field"><label for="piezas">Piezas que se dejaron de hacer</label><input class="in-ctl num" id="piezas" inputmode="numeric" placeholder="opcional"></div><div class="field"><label for="horas">Horas afectadas</label><input class="in-ctl num" id="horas" inputmode="decimal" placeholder="opcional"></div></div>
   <div class="field"><span class="lbl">Foto (opcional)</span>${fotoHTML('Del molde, equipo o lo que ayude a entender.')}</div>
   <button class="btn primary" type="submit" id="send">Cargar</button></form></div>`;
  $('#back').onclick=()=>{INCPRE=null;volver()};conectarChoice();conectarFoto();
  if(pre.pl&&$('#planta'))$('#planta').value=pre.pl;
  document.querySelectorAll('#prods .choice').forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true'));
  $('#afecta').onpick=v=>{$('#afx').hidden=v!=='Si'};
  $('#ff').onsubmit=e=>{e.preventDefault();const r={fecha:$('#fecha').value,planta:plantaForm('planta'),texto:$('#texto').value.trim(),causa:elegido('causa'),afecta:elegido('afecta')==='Si',piezas:$('#piezas').value,horas:$('#horas').value,foto:FOTO,productos:[...document.querySelectorAll('#prods .choice[aria-pressed="true"]')].map(b=>b.dataset.v)};
    if(!r.fecha||r.fecha>D.hoy||(minFecha()&&r.fecha<minFecha()))return marcarErr('fecha','Revise la fecha');
    if(r.texto.length<5)return marcarErr('texto','Explique qué pasó');if(!r.causa)return marcarErr('causa','Elija la causa');if(!elegido('afecta'))return marcarErr('afecta','¿Afectó la producción?');
    INCPRE=null;enviar($('#send'),'pref_inc',r,()=>'Incidencia registrada. Gracias.')};
}

/* ===================== Reporte del día ===================== */
function renderRep(){
  const fechas=[...new Set(D.rep.filter(r=>enPlanta(r.pl,PL)).map(r=>r.f).concat([D.hoy]))].sort().reverse();
  if(!repF||!fechas.includes(repF))repF=fechas.find(f=>f<=D.hoy&&D.rep.some(r=>r.f===f&&enPlanta(r.pl,PL)))||D.hoy;
  const i=fechas.indexOf(repF),f=repF,M=CATM();
  const reps=D.rep.filter(r=>r.f===f&&enPlanta(r.pl,PL));
  const dia=prodDe(f,f,PL),mallas=suma(prodDe(f,f,PL,{ins:true})),tot=suma(dia),porP=agrupar(dia);
  const prevF=fechas[i+1],prevT=prevF?suma(prodDe(prevF,prevF,PL)):0;
  const ym=f.slice(0,7),acum=suma(prodDe(ym+'-01',f,PL)),diasMes=new Set(prodDe(ym+'-01',f,PL).map(r=>r.f)).size;
  const lib=liberadoEl(f,PL),libP=agrupar(lib),cur=suma(enCurado(f,PL));
  const nc=D.nc.filter(r=>r.fp===f&&enPlanta(r.pl,PL)),inc=D.inc.filter(r=>r.f===f&&enPlanta(r.pl,PL));
  const delta=prevT?Math.round(pct(tot-prevT,prevT)):null;
  // Sheet de producción de Claudia (solo plantas enlazadas, hoy San Pedro Sula)
  const SI=D.sheetInfo,plSh=SI&&SI.activo?SI.plantas.filter(p=>!PL||p===PL):[],est=plSh.length?(D.sheet||[]).find(x=>x.f===f&&plSh.includes(x.pl)):null;
  const estPill=!plSh.length||!est?'':est.e==='Igual'?'<span class="pill ok">✓ Igual al sheet</span>':`<span class="pill bad">≠ Diferente al sheet</span>`;
  const siempre=D.cat.filter(c=>c.dia&&!c.ins&&capDe(c,PL,f)>0).map(c=>c.id);
  const cubF=id=>!porP[id]&&M[id].dia&&cubEn(id,PL,f); // no se fabricó porque el inventario ya alcanza: no cuenta en el %
  const filasP=[...new Set(Object.keys(porP).concat(siempre))].filter(id=>M[id]).sort(ordId(M)),nProd=Object.keys(porP).length;
  const rDia=filasP.reduce((o,id)=>{const r=capDe(M[id],PL,f);if(r&&!cubF(id)){o.r+=r;o.p+=porP[id]||0}return o},{r:0,p:0});
  const cur0=dia.length?dia[0].lib:'';
  $('#main').innerHTML=`<div class="rep">
   <div class="dnav"><button id="dprev" aria-label="Día anterior" ${i>=fechas.length-1?'disabled':''}>‹</button><select id="dsel" aria-label="Fecha del reporte">${fechas.map(x=>`<option value="${x}" ${x===f?'selected':''}>${cap1(diaN(x))} ${dmy(x)}</option>`).join('')}</select><button id="dnext" aria-label="Día siguiente" ${i<=0?'disabled':''}>›</button>
    <span style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;align-items:center" class="no-print">${plantaSel()}<button class="btn small ghost" id="pdf">PDF</button><button class="btn small ghost" id="wa">WhatsApp</button></span></div>
   <div class="grid">
    ${f>=ultimoDiaHabil(D.hoy)?alertasHTML(PL):''}
    <section class="card s12 kc" style="border-top-color:${tot?'var(--yellow)':'var(--line)'}"><div class="kt" style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3>Producción del día · ${dmy(f)} · ${esc(plTxt())}</h3><span style="display:flex;gap:6px;flex-wrap:wrap">${reps.map(r=>`<span class="pill ${/^historico/.test(r.u)?'blue':'ok'}">${/^historico/.test(r.u)?esc(r.n):`${PL?'':corto(r.pl)+' · '}Reportado ${dm(r.ts.slice(0,10))} ${r.ts.slice(11)} · ${esc(r.n.split(' ')[0])}`}</span>`).join('')||'<span class="pill warn">Sin reporte</span>'}${rDia.r?`<span class="pill ${pct(rDia.p,rDia.r)>=80?'ok':pct(rDia.p,rDia.r)>=65?'warn':'bad'}">${Math.round(pct(rDia.p,rDia.r))}% de la capacidad</span>`:''}${estPill}<span class="pill blue">Meta por definir</span></span></div>
     <div style="display:flex;flex-wrap:wrap;gap:12px 32px;align-items:flex-end;margin-top:8px">
      <div><div class="num" style="font-size:44px;font-weight:800;line-height:1">${fmt(tot)}</div><span class="note">piezas · ${nProd} producto${nProd===1?'':'s'}</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px;${delta===null?'':`color:var(--${delta>=0?'ok':'bad'})`}">${delta===null?'–':(delta>=0?'+':'')+delta+'%'}</span><span class="l">${prevF?`vs ${diaN(prevF)} ${dm(prevF)} (${fmt(prevT)})`:'sin día anterior'}</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt(acum)}</span><span class="l">Acumulado de ${MESES[Number(ym.slice(5))-1]} · ${diasMes} días</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt(suma(lib))}</span><span class="l">Liberado este día</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt(cur)}</span><span class="l">En curado al cierre</span></div>
      <div class="tile-k"><span class="v num" style="font-size:22px">${fmt(suma(nc))}</span><span class="l">Segunda y desecho</span></div></div></section>
    <section class="card s7"><h3>Producción por producto</h3><p class="cap">Lo producido este día contra la capacidad por día, y cuándo se libera para despacho</p>
     ${tot||filasP.length?`<div class="tbl"><table><thead><tr><th>Producto</th><th style="text-align:right">Producido</th><th style="text-align:right" class="hm">Capacidad</th><th style="text-align:right">%</th><th style="text-align:right">Libera</th></tr></thead><tbody>
     ${filasP.map(id=>{const q=porP[id]||0,cb=cubF(id),rc=cb?0:capDe(M[id],PL,f);return`<tr${q?'':' style="color:var(--muted)"'}><td>${esc(M[id].n)}${cb?pillCub(id,PL):''}</td><td class="num" style="text-align:right"><b>${fmt(q)}</b></td><td class="num hm" style="text-align:right">${rc?fmt(rc):'–'}</td><td style="text-align:right">${rc?usoPill(pct(q,rc)):'<span class="note">–</span>'}</td><td style="text-align:right">${q?dm(addD(f,M[id].cur)):'–'}</td></tr>`}).join('')}
     <tr><td><b>Total</b></td><td class="num" style="text-align:right"><b>${fmt(tot)}</b></td><td class="hm"></td><td style="text-align:right">${rDia.r?usoPill(pct(rDia.p,rDia.r)):''}</td><td></td></tr></tbody></table></div>`:'<p class="note">No hay producción reportada para este día.</p>'}
     ${mallas||reps.some(r=>r.obs&&!/^historico/.test(r.u))?`<p class="note" style="margin:10px 0 0">${mallas?`Mallas armadas (insumo): <b>${fmt(mallas)}</b>. `:''}${reps.filter(r=>r.obs&&!/^historico/.test(r.u)).map(r=>`«${esc(r.obs)}»`).join(' ')}</p>`:''}
     ${reps.some(r=>r.foto)?`<p class="note" style="margin:6px 0 0">${reps.filter(r=>r.foto).map(r=>`<a class="lnk" href="${esc(r.foto)}" target="_blank" rel="noopener">Ver foto de la hoja${PL?'':' ('+corto(r.pl)+')'}</a>`).join(' · ')}</p>`:''}</section>
    <section class="card s5"><h3>Liberado este día</h3><p class="cap">Pasa a disponible en Despachos</p>${Object.keys(libP).length?`<div class="tbl"><table><tbody>${Object.keys(libP).sort(ordId(M)).map(id=>`<tr><td>${esc(M[id].n)}</td><td class="num" style="text-align:right"><b>${fmt(libP[id])}</b></td></tr>`).join('')}</tbody></table></div>`:'<p class="note">Nada se liberó este día.</p>'}</section>
    <section class="card s6"><h3>Incidencias del día</h3><p class="cap">${inc.length} incidencia${inc.length===1?'':'s'}</p>${inc.length?inc.map(x=>`<div class="inc"><div class="h"><b>${esc(causaN(x.c))}</b><span class="pill ${x.a?'bad':'blue'}">${x.a?'Afectó la producción':'No afectó'}</span></div><p>${esc(x.t)}</p><span class="note">${esc(x.n)}${PL?'':' · '+corto(x.pl)}${x.ps&&x.ps.length?' · '+x.ps.map(id=>esc((M[id]||{n:id}).n)).join(', '):''}${x.pz?` · ${fmt(x.pz)} piezas no hechas`:''}${x.h?` · ${x.h} h`:''}${x.foto?` · <a class="lnk" href="${esc(x.foto)}" target="_blank" rel="noopener">foto</a>`:''}</span></div>`).join(''):'<p class="note">Sin incidencias reportadas.</p>'}</section>
    <section class="card s6"><h3>No conformes de este día</h3><p class="cap">Producto colado el ${dmy(f)} que se mandó a segunda o desecho</p>${nc.length?`<div class="tbl"><table><tbody>${nc.map(x=>`<tr><td>${esc((M[x.p]||{n:x.p}).n)}</td><td><span class="pill ${x.c==='Segunda'?'warn':'bad'}">${x.c}</span></td><td class="num" style="text-align:right"><b>${fmt(x.q)}</b></td><td class="note">${esc(x.n.split(' ')[0])}${x.foto?` · <a class="lnk" href="${esc(x.foto)}" target="_blank" rel="noopener">foto</a>`:''}</td></tr>`).join('')}</tbody></table></div>`:'<p class="note">Sin no conformes reportados para esta fecha.</p>'}</section>
    ${plSh.length?`<section class="card s12 no-print kc" style="border-top-color:${est&&est.e!=='Igual'?'var(--bad)':'var(--line)'}"><div class="kt" style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><div><h3>Sheet de producción (${esc(plSh.join(', '))})</h3><p class="cap">Lo que se carga en la app se escribe en el sheet, y lo que se llena en el sheet entra a la app (revisión cada 10 minutos).</p></div>
     <span style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn small ghost" href="${esc(SI.url)}" target="_blank" rel="noopener" style="text-decoration:none">Abrir sheet</a>${can('seg')?'<button class="btn small ghost" id="shsync">Sincronizar ahora</button>':''}</span></div>
     ${!est?'<p class="note" style="margin:0">Este día todavía no se ha comparado.</p>':est.e==='Igual'?`<p class="note" style="margin:0">✓ La app y el sheet tienen lo mismo este día.${est.d?' '+esc(est.d)+'.':''}</p>`:`<div class="warnbox" style="margin:0 0 10px">La app y el sheet no coinciden este día: ${esc(est.d)}</div>${can('seg')?'<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn small ghost" data-shu="app">Dejar lo de la app (corrige el sheet)</button><button class="btn small ghost" data-shu="sheet">Dejar lo del sheet (corrige la app)</button></div>':'<p class="note" style="margin:0">La jefa de planta debe elegir cuál queda.</p>'}`}</section>`:''}
   </div></div>`;
  $('#dsel').onchange=e=>{repF=e.target.value;renderRep()};
  $('#dprev').onclick=()=>{repF=fechas[i+1];renderRep()};$('#dnext').onclick=()=>{repF=fechas[i-1];renderRep()};
  conectarPlanta(renderRep);conectarAlertas();$('#pdf').onclick=()=>window.print();
  const shAcc=async(btn,rec,ok)=>{btn.disabled=true;const tx=btn.textContent;btn.textContent='Un momento…';try{const j=await api('pref_sheet',{rec});if(!j.ok)throw new Error(j.error||'No se pudo');await recargar();renderRep();toast(ok(j))}catch(e){if(e.message!=='sesion'){toast(e.message);btn.disabled=false;btn.textContent=tx}}};
  if($('#shsync'))$('#shsync').onclick=e=>shAcc(e.target,{},j=>j.resumen||'Sincronizado');
  document.querySelectorAll('[data-shu]').forEach(b=>b.onclick=()=>shAcc(b,{fecha:f,usar:b.dataset.shu},()=>b.dataset.shu==='app'?'Listo: el sheet quedó igual a la app':'Listo: la app quedó igual al sheet'));
  $('#wa').onclick=()=>{const txt=`*Prefabricados · ${plTxt()}*\nProducción del ${cap1(diaN(f))} ${dmy(f)}: *${fmt(tot)} piezas*\n`+filasP.map(id=>`• ${M[id].n}: ${fmt(porP[id])}`).join('\n')+`\nAcumulado del mes: ${fmt(acum)} · En curado: ${fmt(cur)}`+(inc.length?`\nIncidencias: ${inc.length}`:'')+(nc.length?`\nSegunda/desecho: ${fmt(suma(nc))}`:'');open('https://wa.me/?text='+encodeURIComponent(txt),'_blank')};
}
const causaN=id=>(D.causas.find(c=>c.id===id)||{n:id}).n;

/* ===================== Dashboard ===================== */
async function datosPeriodo(desde,hasta){
  if(desde>=D.desde&&hasta<=D.hasta)return D;
  const k=desde+'|'+hasta;if(CACHE[k])return CACHE[k];
  pantallaCargaMain('Cargando el periodo…');
  const j=await api('pref_data',{desde,hasta});if(!j.ok)throw new Error(j.error||'No se pudo leer el periodo');
  return CACHE[k]=j}
function pantallaCargaMain(m){const x=$('#main');if(x)x.innerHTML=`<div class="empty">${m}</div>`}
function mesesDisp(){const out=[];let ym=D.inicio.slice(0,7);const fin=D.hoy.slice(0,7);while(ym<=fin){out.push(ym);const y=+ym.slice(0,4),m=+ym.slice(5,7);ym=m===12?(y+1)+'-01':y+'-'+String(m+1).padStart(2,'0')}return out.reverse()}
async function renderDash(){
  if(!DS.mes){DS.mes=D.hoy.slice(0,7);DS.desde=DS.mes+'-01';DS.hasta=D.hoy}
  let X;try{X=await datosPeriodo(DS.desde,DS.hasta)}catch(e){if(e.message!=='sesion')$('#main').innerHTML=`<div class="empty">${esc(e.message)}<br><button class="btn small ghost" style="margin-top:10px" onclick="renderDash()">Reintentar</button></div>`;return}
  if(tab!=='dash')return;
  const M={};X.cat.forEach(c=>M[c.id]=c);
  const enF=c=>!DS.fam||(M[c]&&M[c].f===DS.fam);
  const P=X.prod.filter(r=>r.f>=DS.desde&&r.f<=DS.hasta&&enPlanta(r.pl,PL)&&M[r.id]&&enF(r.id));
  const piezas=P.filter(r=>!M[r.id].ins),mallas=P.filter(r=>M[r.id].ins);
  const tot=suma(piezas),dias=[...new Set(piezas.map(r=>r.f))].sort(),nd=dias.length;
  const verDesp=true,desp=X.desp.filter(r=>r.f>=DS.desde&&r.f<=DS.hasta&&enPlanta(r.pl||'San Pedro Sula',PL)&&enF(r.id)),totD=suma(desp);
  const nc=X.nc.filter(r=>r.fp>=DS.desde&&r.fp<=DS.hasta&&enPlanta(r.pl,PL)&&enF(r.p)),seg=suma(nc.filter(r=>r.c==='Segunda')),des=suma(nc.filter(r=>r.c!=='Segunda'));
  const inc=X.inc.filter(r=>r.f>=DS.desde&&r.f<=DS.hasta&&enPlanta(r.pl,PL));
  const cur=suma(enCurado(D.hoy,PL));
  // diaria
  const serie=[];for(let d=DS.desde;d<=DS.hasta;d=addD(d,1))serie.push([d,suma(piezas.filter(r=>r.f===d))]);
  const smx=Math.max(1,...serie.map(s=>s[1]));
  // por familia y producto
  const famT={};piezas.forEach(r=>{const f=M[r.id].f;(famT[f]=famT[f]||[0,0])[0]+=r.q});desp.forEach(r=>{if(!M[r.id])return;const f=M[r.id].f;(famT[f]=famT[f]||[0,0])[1]+=r.q});
  const fx=Math.max(1,...Object.values(famT).flat());
  const pp=agrupar(piezas),pd=agrupar(desp),ids=[...new Set(Object.keys(pp).concat(Object.keys(pd)))].filter(id=>M[id]).sort(ordId(M));
  const px=Math.max(1,...ids.map(id=>Math.max(pp[id]||0,pd[id]||0)));
  // causas
  const cz={};inc.forEach(x=>cz[x.c]=(cz[x.c]||0)+1);const czs=Object.entries(cz).sort((a,b)=>b[1]-a[1]),czT=inc.length;let acc=0;
  // liberación próximos 7 días
  const cal=[];for(let k=-1;k<7;k++){const d=addD(D.hoy,k);if(dOf(d).getDay()===0&&k!==0)continue;cal.push([d,suma(liberadoEl(d,PL))])}
  const meses=mesesDisp(),fams=[...new Set(X.cat.map(c=>c.f))];
  // Resumen de producción: acumulado del periodo contra capacidad (capacidad por día × días con producción)
  // 30-nov: los obligatorios cuentan todos los días con producción (menos los días con inventario cubierto en que no se fabricaron);
  // los demás (tubos grandes, tope corto, poste L=4 m, NJ 2.00 m…) solo los días en que se fabricaron. Capacidad de cada día según su fecha.
  const acIds=[...new Set(X.cat.filter(c=>!c.ins&&enF(c.id)&&c.dia&&capDe(c,PL,DS.hasta)).map(c=>c.id).concat(Object.keys(pp)))].filter(id=>M[id]).sort(ordId(M));
  const acRows=acIds.map(id=>{const dp=new Set(piezas.filter(r=>r.id===id).map(x=>x.f));let c=0,cb=0;
    dias.forEach(d=>{const hizo=dp.has(d);if(!hizo&&!M[id].dia)return;if(!hizo&&cubEn(id,PL,d,X)){cb++;return}c+=capDe(M[id],PL,d)});
    return{id,n:M[id].n,p:pp[id]||0,c,cb,d:dp.size}});
  const acT=acRows.reduce((o,x)=>{o.p+=x.p;if(x.c){o.c+=x.c;o.pc+=x.p}return o},{p:0,c:0,pc:0});
  $('#main').innerHTML=`<div class="filters"><div class="f"><label for="fm">Mes</label><select id="fm">${meses.map(m=>`<option value="${m}" ${m===DS.mes?'selected':''}>${mesN(m)}</option>`).join('')}${DS.mes?'':'<option selected>Personalizado</option>'}</select></div>
   <div class="f"><label for="fd">Desde</label><input type="date" id="fd" value="${DS.desde}" min="${D.inicio}" max="${D.hoy}"></div><div class="f"><label for="fh">Hasta</label><input type="date" id="fh" value="${DS.hasta}" min="${D.inicio}" max="${D.hoy}"></div>
   <div class="f"><label for="fp">Planta</label><select id="fp">${D.plantas.map(p=>`<option ${PL===p?'selected':''}>${esc(p)}</option>`).join('')}<option value="" ${PL===''?'selected':''}>Ambas</option></select></div>
   <div class="f"><label for="ff2">Familia</label><select id="ff2"><option value="">Todas</option>${fams.map(f=>`<option ${DS.fam===f?'selected':''}>${esc(f)}</option>`).join('')}</select></div>
   <div class="sp"><button class="btn small ghost" id="fclr" ${DS.mes===D.hoy.slice(0,7)&&!DS.fam&&DS.desde===DS.mes+'-01'?'disabled style="opacity:.5"':''}>Limpiar filtros</button><button class="btn small ghost" id="xls">Descargar Excel</button></div></div>
  <div class="grid">
   ${alertasHTML(PL)}
   <section class="card hero s12"><div><div class="hh"><h3>Producción · ${DS.mes?mesN(DS.mes):dmy(DS.desde)+' al '+dmy(DS.hasta)}</h3><span class="pill blue">Meta por definir</span></div>
    <p class="cap" style="margin:2px 0 0">${esc(plTxt())}${DS.fam?' · '+esc(DS.fam):''} · piezas terminadas, sin mallas · del ${dmy(DS.desde)} al ${dmy(DS.hasta)}</p>
    <div class="kpi num">${fmt(tot)} <small>piezas en ${nd} día${nd===1?'':'s'} de producción</small></div></div>
    <div class="st num"><div><b>${nd?fmt(tot/nd):'–'}</b><span>Promedio por día producido</span></div><div><b>${verDesp?fmt(totD):'–'}</b><span>Despachado según Despachos</span></div>
    <div><b style="color:${!verDesp||!totD?'inherit':tot<totD?'var(--accent-ink)':'var(--ok)'}">${verDesp&&totD?Math.round(pct(tot,totD))+'%':'–'}</b><span>Producido ÷ despachado</span></div><div><b>${fmt(cur)}</b><span>En curado hoy</span></div></div></section>
   <div class="card s3 tile-k kc"><div class="kt"><span class="l">Piezas producidas</span></div><span class="v num">${fmt(tot)}</span><span class="l">${nd} días · ${Object.keys(pp).length} productos</span></div>
   <div class="card s3 tile-k kc" style="border-top-color:${seg+des?'var(--warn)':'var(--line)'}"><div class="kt"><span class="l">Segunda y desecho</span></div><span class="v num">${tot?pct(seg+des,tot).toFixed(1):'0.0'}%</span><span class="l">${fmt(seg)} a segunda · ${fmt(des)} desecho</span></div>
   <div class="card s3 tile-k kc" style="border-top-color:${inc.length?'var(--bad)':'var(--line)'}"><div class="kt"><span class="l">Incidencias</span></div><span class="v num">${inc.length}</span><span class="l">${fmt(suma(inc,'h'))} h afectadas · ${fmt(suma(inc,'pz'))} piezas no hechas</span></div>
   <div class="card s3 tile-k kc"><div class="kt"><span class="l">Mallas armadas</span></div><span class="v num">${fmt(suma(mallas))}</span><span class="l">Insumo de tubería · no suma</span></div>
   <section class="card s7"><h3>Producción diaria</h3><p class="cap">Piezas terminadas por día. Domingos en gris.</p>
    <div class="dcols">${serie.map(([d,v])=>`<div class="c ${v?'':'z'}" title="${dmy(d)}: ${fmt(v)}"><em class="num">${v?fmt(v):''}</em><i style="height:${v?Math.max(3,v/smx*190):3}px;${dOf(d).getDay()===0?'opacity:.35':''}"></i><span>${+d.slice(8)}</span></div>`).join('')}</div></section>
   <section class="card s5"><h3>Por familia</h3><p class="cap">Piezas en el periodo · producido / despachado</p>
    <div class="legend"><span><i style="background:var(--fg);height:10px;width:10px"></i>Producido</span>${verDesp?'<span><i style="background:var(--orange);height:10px;width:10px"></i>Despachado</span>':''}</div>
    ${Object.keys(famT).length?Object.entries(famT).sort((a,b)=>famR(a[0])-famR(b[0])).map(([f,[p,d]])=>`<div class="gb"><div class="gt"><b>${esc(f.replace('Prefabricados menores','Menores'))}</b><span class="num"><b>${fmt(p)}</b>${verDesp?' / '+fmt(d):''}</span></div>
     <div class="gbar"><i style="width:${p/fx*100}%;background:var(--fg)"></i></div>${verDesp?`<div class="gbar" style="height:8px"><i style="width:${d/fx*100}%;background:var(--orange)"></i></div>`:''}</div>`).join(''):'<p class="note">Sin producción en el periodo.</p>'}</section>
   <section class="card s12"><div class="kt" style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap"><div><h3>Resumen de producción · acumulado a la fecha</h3><p class="cap">${esc(plTxt())} · del ${dmy(DS.desde)} al ${dmy(DS.hasta)} · capacidad acumulada = capacidad por día × ${nd} día${nd===1?'':'s'} con producción. Los no obligatorios solo cuentan los días que se fabricaron, y no cuentan los días con inventario cubierto.</p></div>${acT.c?`<span class="pill ${pct(acT.pc,acT.c)>=80?'ok':pct(acT.pc,acT.c)>=65?'warn':'bad'}">${Math.round(pct(acT.pc,acT.c))}% de la capacidad</span>`:''}</div>
    ${acRows.length?`<div class="tbl"><table><thead><tr><th>Producto</th><th style="text-align:right">Producido</th><th style="text-align:right">Capacidad acumulada</th><th style="text-align:right">%</th><th style="text-align:right" class="hm">Días producido</th></tr></thead><tbody>${acRows.map(x=>`<tr${x.p?'':' style="color:var(--muted)"'}><td>${esc(x.n)}${x.cb?` <span class="note">· ${x.cb} día${x.cb===1?'':'s'} con inventario cubierto</span>`:''}</td><td class="num" style="text-align:right"><b>${fmt(x.p)}</b></td><td class="num" style="text-align:right">${x.c?fmt(x.c):'–'}</td><td style="text-align:right">${x.c?usoPill(pct(x.p,x.c)):'<span class="note">–</span>'}</td><td class="num hm" style="text-align:right">${x.d} de ${nd}</td></tr>`).join('')}
    <tr><td><b>Total</b></td><td class="num" style="text-align:right"><b>${fmt(acT.p)}</b></td><td class="num" style="text-align:right"><b>${acT.c?fmt(acT.c):'–'}</b></td><td style="text-align:right">${acT.c?usoPill(pct(acT.pc,acT.c)):''}</td><td class="hm"></td></tr></tbody></table></div>`:'<p class="note">Sin producción en el periodo.</p>'}</section>
   <section class="card s7"><h3>Producido vs despachado por producto</h3><p class="cap">Despachado según Despachos. Lo despachado de más sale del inventario que ya había.</p>
    <div class="legend"><span><i style="background:var(--fg);height:10px;width:10px"></i>Producido</span>${verDesp?'<span><i style="background:var(--orange);height:10px;width:10px"></i>Despachado</span>':''}</div>
    ${ids.length?`<div class="pbars">${ids.map(id=>`<div class="r"><span>${esc(M[id].n)}</span><div class="tr"><i style="width:${(pp[id]||0)/px*100}%;background:var(--fg)"></i>${verDesp?`<i style="width:${(pd[id]||0)/px*100}%;background:var(--orange)"></i>`:''}</div><span class="num note" style="text-align:right">${fmt(pp[id]||0)}${verDesp?' / '+fmt(pd[id]||0):''}</span></div>`).join('')}</div>`:'<p class="note">Sin datos en el periodo.</p>'}</section>
   <section class="card s5"><div class="kt" style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><h3>Principales causas de incidencia</h3><p class="cap">Veces por causa, de mayor a menor</p></div><span class="pill bad">Rojo = 80 %</span></div>
    ${czs.length?`<div class="tbl"><table class="pareto"><tbody>${czs.map(([c,n])=>{const ini=acc;acc+=n;const roja=ini/czT<0.8;return`<tr><td>${esc(causaN(c))}</td><td class="pb"><div class="bar" style="height:10px"><i style="width:${n/czs[0][1]*100}%;background:${roja?'var(--bad)':'var(--brandgray)'}"></i></div></td><td class="num" style="text-align:right"><b>${n}</b></td></tr>`}).join('')}</tbody></table></div>`:'<p class="note">Sin incidencias en el periodo.</p>'}</section>
   <section class="card s12"><h3>Calendario de liberación</h3><p class="cap">Piezas que pasan a disponible en Despachos cada día · ${esc(plTxt())}</p>
    <div class="lib">${cal.map(([d,v])=>`<div class="${d===D.hoy?'hoy':''}"><span>${diaN(d).slice(0,3)} ${dm(d)}</span><b class="num">${fmt(v)}</b><span>${d<D.hoy?'liberado':d===D.hoy?'hoy':'en curado'}</span></div>`).join('')}</div></section>
  </div>`;
  conectarAlertas();
  const ir=()=>{CACHE.x=0;renderDash()};
  $('#fm').onchange=e=>{DS.mes=e.target.value;DS.desde=DS.mes+'-01';const fm=finMes(DS.mes);DS.hasta=fm>D.hoy?D.hoy:fm;ir()};
  $('#fd').onchange=e=>{if(e.target.value){DS.desde=e.target.value;if(DS.hasta<DS.desde)DS.hasta=DS.desde;DS.mes=DS.desde.slice(0,7)===DS.hasta.slice(0,7)&&DS.desde.endsWith('-01')?DS.desde.slice(0,7):'';ir()}};
  $('#fh').onchange=e=>{if(e.target.value){DS.hasta=e.target.value;if(DS.desde>DS.hasta)DS.desde=DS.hasta;DS.mes=DS.desde.slice(0,7)===DS.hasta.slice(0,7)&&DS.desde.endsWith('-01')?DS.desde.slice(0,7):'';ir()}};
  $('#fp').onchange=e=>{PL=e.target.value;store.set(PLK,PL);ir()};$('#ff2').onchange=e=>{DS.fam=e.target.value;ir()};
  $('#fclr').onclick=()=>{DS={mes:'',desde:'',hasta:'',fam:''};ir()};
  $('#xls').onclick=()=>excel(`Prefabricados_${corto(PL||'Ambas')}_${DS.desde}_${DS.hasta}.xlsx`,[
    ['Produccion',[['Fecha','Planta','Familia','Producto','Código SAP','Piezas','Insumo','Fecha de liberación']].concat(P.sort((a,b)=>a.f.localeCompare(b.f)||ordId(M)(a.id,b.id)).map(r=>[r.f,r.pl,M[r.id].f,M[r.id].n,M[r.id].sap,r.q,M[r.id].ins?'Sí':'No',r.lib]))],
    ['Por producto',[['Producto','Familia','Producido','Capacidad acumulada','%','Despachado']].concat(acIds.concat(ids.filter(id=>!acIds.includes(id))).sort(ordId(M)).map(id=>{const x=acRows.find(r=>r.id===id);return[M[id].n,M[id].f,pp[id]||0,x&&x.c?x.c:'',x&&x.c?Math.round(pct(x.p,x.c)):'',pd[id]||0]}))],
    ['NoConformes',[['Fecha registro','Fecha producción','Planta','Producto','Cantidad','Clasificación','Registró','Observación']].concat(nc.map(r=>[r.f,r.fp,r.pl,(M[r.p]||{n:r.p}).n,r.q,r.c,r.n,r.obs]))],
    ['Incidencias',[['Fecha','Planta','Causa','Qué pasó','Productos','Afectó','Piezas no hechas','Horas','Estado','Registró']].concat(inc.map(r=>[r.f,r.pl,causaN(r.c),r.t,(r.ps||[]).map(id=>(M[id]||{n:id}).n).join(', '),r.a?'Sí':'No',r.pz||'',r.h||'',r.e,r.n]))]]);
}
let XLSXP=null;
function cargarXLSX(){return XLSXP||(XLSXP=new Promise((ok,ko)=>{if(window.XLSX)return ok();const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=()=>{XLSXP=null;ko(new Error('No se pudo cargar el generador de Excel'))};document.head.appendChild(s)}))}
async function excel(nombre,hojas){try{await cargarXLSX();const wb=XLSX.utils.book_new();hojas.forEach(([n,a])=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),n.slice(0,31)));XLSX.writeFile(wb,nombre);toast('Excel descargado')}catch(e){toast(e.message)}}

/* ===================== Plan correctivo ===================== */
let planF='abiertas';
function renderPlan(){
  const inc=D.inc.filter(x=>enPlanta(x.pl,PL)),M={};
  const lista=inc.filter(x=>planF==='todas'||(planF==='abiertas'?x.e!=='Cerrada':x.e==='Cerrada')).sort((a,b)=>b.f.localeCompare(a.f));
  const g={};inc.forEach(x=>{const k=x.c;(g[k]=g[k]||{n:0,h:0,pz:0,ab:0});g[k].n++;g[k].h+=x.h;g[k].pz+=x.pz;if(x.e!=='Cerrada')g[k].ab++});
  const gs=Object.entries(g).sort((a,b)=>b[1].n-a[1].n||b[1].h-a[1].h);
  const pillE=e=>`<span class="pill ${e==='Cerrada'?'ok':e==='En seguimiento'?'warn':'bad'}">${e}</span>`;
  $('#main').innerHTML=`<div class="dnav no-print">${plantaSel()}</div><div class="grid">
   <section class="card s12"><h3>Fallas que más se repiten</h3><p class="cap">Incidencias por causa, de mayor a menor · ${esc(plTxt())} · desde que se usa el registro</p>
    ${gs.length?`<div class="tbl"><table><thead><tr><th>Causa</th><th style="text-align:right">Veces</th><th style="text-align:right">Abiertas</th><th style="text-align:right">Horas</th><th style="text-align:right">Piezas no hechas</th></tr></thead><tbody>${gs.map(([c,v])=>`<tr><td><b>${esc(causaN(c))}</b></td><td class="num" style="text-align:right">${v.n}</td><td class="num" style="text-align:right">${v.ab}</td><td class="num" style="text-align:right">${fmt(v.h)}</td><td class="num" style="text-align:right">${fmt(v.pz)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="note">Todavía no hay incidencias. Cuando se registren, aquí se agrupan por causa para armar el plan correctivo, igual que en Bloques.</p>'}</section>
   <section class="card s12"><div class="kt" style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><h3>Incidencias</h3><div class="plsel">${[['abiertas','Abiertas'],['cerradas','Cerradas'],['todas','Todas']].map(([v,t])=>`<button class="${planF===v?'on':''}" data-pf="${v}">${t}</button>`).join('')}</div></div>
    <div style="margin-top:12px">${lista.length?lista.map(x=>`<div class="inc"><div class="h"><span><b>${esc(causaN(x.c))}</b> <span class="note">· ${dmy(x.f)} · ${esc(corto(x.pl))} · ${esc(x.n)}</span></span><span style="display:flex;gap:6px;align-items:center">${x.a?'<span class="pill bad">Afectó</span>':''}${pillE(x.e)}${can('seg')?`<button class="btn small ghost" data-seg="${x.id}">Seguimiento</button>`:''}</span></div>
     <p>${esc(x.t)}</p>${x.ps&&x.ps.length?`<span class="note">Productos: ${x.ps.map(id=>esc((CATM()[id]||{n:id}).n)).join(', ')}</span><br>`:''}${x.pz||x.h||x.foto?`<span class="note">${x.pz?fmt(x.pz)+' piezas no hechas':''}${x.pz&&x.h?' · ':''}${x.h?x.h+' h':''}${x.foto?` · <a class="lnk" href="${esc(x.foto)}" target="_blank" rel="noopener">foto</a>`:''}</span>`:''}${x.s?`<div class="segt">${esc(x.s)}</div>`:''}</div>`).join(''):`<p class="note">No hay incidencias ${planF==='todas'?'':planF}.</p>`}</div></section></div>`;
  conectarPlanta(renderPlan);document.querySelectorAll('[data-pf]').forEach(b=>b.onclick=()=>{planF=b.dataset.pf;renderPlan()});
  document.querySelectorAll('[data-seg]').forEach(b=>b.onclick=()=>dlgSeg(D.inc.find(x=>x.id===b.dataset.seg)));
}
function cerrarModal(){$('#modal').hidden=true;$('#modal').innerHTML=''}
function dlgSeg(x){const m=$('#modal');
  m.innerHTML=`<div class="dlg form" role="dialog" aria-modal="true"><h2>Seguimiento</h2><p>${esc(causaN(x.c))} · ${dmy(x.f)} · ${esc(corto(x.pl))}<br>${esc(x.t)}</p>
   <div class="field"><span class="lbl">Estado</span>${choice('est',[['Abierta','Abierta','Sin acción todavía'],['En seguimiento','En seguimiento','Hay una acción en curso'],['Cerrada','Cerrada','Resuelta de forma definitiva']])}</div>
   <div class="field"><label for="segt">Acción o comentario</label><textarea class="in-ctl" id="segt" placeholder="Ej. se mandó a soldar el molde; queda listo el jueves"></textarea></div>
   <button class="btn primary" id="segok">Guardar</button><button class="btn ghost" id="segx" style="margin-top:8px">Cancelar</button></div>`;
  m.hidden=false;conectarChoice();const b=document.querySelector(`#est .choice[data-v="${x.e}"]`);if(b)b.setAttribute('aria-pressed','true');
  $('#segx').onclick=cerrarModal;m.onclick=e=>{if(e.target===m)cerrarModal()};
  $('#segok').onclick=async()=>{const btn=$('#segok');btn.disabled=true;btn.textContent='Guardando…';
    try{const j=await api('pref_seg',{rec:{id:x.id,estado:elegido('est'),texto:$('#segt').value}});if(!j.ok)throw new Error(j.error);cerrarModal();await recargar();render();toast('Seguimiento guardado')}
    catch(e){if(e.message!=='sesion'){toast(e.message);btn.disabled=false;btn.textContent='Guardar'}}};
}

/* ===================== Bases de datos ===================== */
const BDH=[['Produccion','Una fila por producto y día: fecha, planta, producto, código SAP, piezas, fecha de liberación, quién reportó'],['Reportes','Un reporte por día y planta: total, foto de la hoja y observación'],['NoConformes','Piezas a segunda o desecho, con fecha de producción, foto y quién clasificó'],['Incidencias','Fecha, planta, causa, qué pasó, piezas y horas afectadas, foto y seguimiento'],['Productos','Catálogo: nombre de planta ↔ código SAP, familia, días de curado y capacidad'],['Totales','Totales diarios por planta para el Resumen Duracreto']];
let bdVer='';const BDC={};
async function renderBD(){
  $('#main').innerHTML=`<div class="grid"><section class="card s12"><h3>Bases de datos · BD_Control_Prefabricados</h3><p class="cap">Solo lectura · vea cada hoja o descárguela en Excel</p><div class="tbl"><table><thead><tr><th>Hoja</th><th>Qué guarda</th><th></th></tr></thead><tbody>
   ${BDH.map(r=>`<tr><td><b>${r[0]}</b></td><td class="note">${r[1]}</td><td style="text-align:right;white-space:nowrap"><button class="btn small ghost" data-ver="${r[0]}">Ver</button> <button class="btn small ghost" data-xl="${r[0]}">Excel</button></td></tr>`).join('')}</tbody></table></div></section>
   <section class="card s12" id="bdv" ${bdVer?'':'hidden'}></section></div>`;
  const leer=async n=>{if(BDC[n])return BDC[n];const j=await api('pref_bd',{hoja:n});if(!j.ok)throw new Error(j.error);return BDC[n]=j.filas};
  document.querySelectorAll('[data-ver]').forEach(b=>b.onclick=async()=>{bdVer=b.dataset.ver;const v=$('#bdv');v.hidden=false;v.innerHTML='<p class="note">Cargando…</p>';
    try{const f=await leer(bdVer);const n=f.length-1;v.innerHTML=`<h3>${bdVer}</h3><p class="cap">${fmt(n)} filas${n>300?' · se muestran las últimas 300':''}</p><div class="tbl"><table><thead><tr>${f[0].map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${f.slice(1).slice(-300).reverse().map(r=>`<tr>${r.map(c=>`<td>${/^https?:/.test(c)?`<a class="lnk" href="${esc(c)}" target="_blank" rel="noopener">abrir</a>`:esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;v.scrollIntoView({behavior:'smooth'})}
    catch(e){if(e.message!=='sesion')v.innerHTML=`<p class="note">${esc(e.message)}</p>`}});
  document.querySelectorAll('[data-xl]').forEach(b=>b.onclick=async()=>{try{const f=await leer(b.dataset.xl);excel(`BD_Prefabricados_${b.dataset.xl}_${D.hoy}.xlsx`,[[b.dataset.xl,f]])}catch(e){if(e.message!=='sesion')toast(e.message)}});
}

/* ===================== Arranque ===================== */
/* Rendimiento (23-nov, chat Núcleo): lo último cargado se guarda en este dispositivo (por usuario); al entrar se muestra al instante y se
 * actualiza en segundo plano. ⟳ y recargar la página siempre traen todo del servidor. Al cerrar sesión, index.html borra este dato. */
const PCK='dc_pref_cache_v1';
function guardarCachePref(j){try{localStorage.setItem(PCK,JSON.stringify({u:S.u,t:Date.now(),d:j}))}catch(e){try{localStorage.removeItem(PCK)}catch(_){}}}
function leerCachePref(){const c=store.get(PCK);return c&&S&&c.u===S.u&&c.d&&c.d.ok?c:null}
async function recargar(){const j=await api('pref_data');if(!j.ok)throw new Error(j.error||'No se pudo leer Prefabricados');guardarCachePref(j);D=j;Object.keys(CACHE).forEach(k=>delete CACHE[k]);Object.keys(BDC).forEach(k=>delete BDC[k]);
  if(PL===null){const g=store.get(PLK);PL=D.planta||(g!==null&&(g===''||D.plantas.includes(g))?g:D.plantas[0])}}
function usarDatos(j){D=j;Object.keys(CACHE).forEach(k=>delete CACHE[k]);Object.keys(BDC).forEach(k=>delete BDC[k]);
  if(PL===null){const g=store.get(PLK);PL=D.planta||(g!==null&&(g===''||D.plantas.includes(g))?g:D.plantas[0])}}
async function refrescoFondo(){const b=$('#refb');b&&b.classList.add('spin');
  try{await recargar();const md=$('#modal'),ae=document.activeElement,escribiendo=ae&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName);
    if(view==='home'&&(!md||md.hidden)&&!escribiendo){const y=scrollY;render();if(!menuAbierto)scrollTo(0,y)}}
  catch(e){}finally{const b2=$('#refb');b2&&b2.classList.remove('spin')}}
async function boot(){const c=cargaForzada()?null:leerCachePref();
  if(c){try{usarDatos(c.d);render();refrescoFondo();return}catch(e){D=null}}
  pantallaCarga('Cargando Prefabricados…');
  try{await recargar();render()}
  catch(e){if(e.message!=='sesion')$('#app').innerHTML=`<div class="wrap" style="min-height:100vh;display:grid;place-items:center;text-align:center"><div><img src="${temaActual()==='dark'?LOGO_D:LOGO_L}" alt="Duracreto" style="width:200px;max-width:60vw;margin:0 auto 18px;display:block"><p>${esc(e.message)}</p><button class="btn small ghost" onclick="location.reload()">Reintentar</button> <a class="btn small ghost" href="./" style="text-decoration:none">Volver a Duracreto 360</a></div></div>`}}
if(S&&S.token&&ROL())boot();
