/* Despachos (Ruta 360) · lógica de la página (antes en ruta.html)
   Movido sin cambios desde el HTML original (28-nov-2026). Ver claude/mapa-codigo.md */

const _now=new Date();const TODAY=_now.getDate()+'/'+(_now.getMonth()+1)+'/'+_now.getFullYear();
const asesAct=()=>ASES.filter(a=>a.act).map(a=>a.n);
const fechaLarga=()=>{const d=new Date();return DIAS[d.getDay()]+' '+d.getDate()+' de '+MES[d.getMonth()]+' de '+d.getFullYear()};
const fmt=n=>n===Infinity?'sin límite':Math.round(n||0).toLocaleString('es-HN');
const pct=x=>isFinite(x)?Math.round(x*100)+' %':'—';
const pd=s=>{const[d,m,y]=s.split('/').map(Number);return new Date(y,m-1,d)};
const fd=d=>d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear();
const iso=s=>{const d=pd(s);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fromIso=v=>{const[y,m,d]=v.split('-').map(Number);return d+'/'+m+'/'+y};
const DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const largo=s=>{const d=pd(s);return DIAS[d.getDay()]+' '+d.getDate()+' de '+MES[d.getMonth()]};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return fd(d)};
const nowHM=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
/* ===================== Conexión con Duracreto 360 (misma sesión, mismos usuarios) ===================== */
const SS='dc_bloques_sesion_v2',THM='dc_bloques_tema',RBIZ='dc_ruta_negocio',RSEC='dc_ruta_seccion';
const API_URL=String(window.API_URL||'').trim();
let SES=store.get(SS);
if(!SES||!SES.token||!SES.ruta){location.replace('./')}
async function api(action,payload={}){let r;
 try{r=await fetch(API_URL,{method:'POST',body:JSON.stringify(Object.assign({action,token:SES&&SES.token},payload))})}catch(e){throw new Error('Sin conexión. Revise el internet e intente de nuevo.')}
 const j=await r.json();if(!j.ok&&j.error==='sesion'){store.del(SS);location.replace('./');throw new Error('sesion')}return j}
const D={B:[],P:[],cli:[],eqs:[],capB:[],capP:[],prodB:[],prodP:[],invB:[],invP:[],prodD:[],conteo:{B:'',P:''},cau:[],bit:[]};
const AUT={B:[],P:[]};let ASES=[],CFG={tolerancia:.1,capB:28000,capP:6},CARGADO=0;
const ST={Programado:'prog',Parcial:'par',Entregado:'ent','No realizado':'no','Saldo cerrado':'ent'};
const RQ={Pendiente:'pend',Aprobada:'ok',Rechazada:'rech'};
const isoDMY=v=>v?fromIso(String(v).slice(0,10)):'';
function conv(x){const o=Object.assign({},x);o.f=isoDMY(x.f);o.cerr=x.st==='Saldo cerrado';o.st=ST[x.st]||'prog';o.req=RQ[x.req]||'';
 o.entregas=(x.entregas||[]).map(e=>Object.assign({},e,{fe:isoDMY(e.fe)}));o.sol=o.st==='par'&&o.cant>o.ent;
 if(o.cal)o.cal=Object.assign({},o.cal,{fe:isoDMY(o.cal.fe)});return o}
const letras=t=>(/bloq/i.test(t)?'B':'')+(/prefa/i.test(t)?'P':'')||'B';
/* Rendimiento (24-nov), mismo patrón del núcleo: lo último traído se guarda en el dispositivo (por usuario) y se muestra al instante;
   luego se actualiza en segundo plano (solo gira ⟳). ⟳, deslizar y recargar la página (F5) traen todo del servidor con pantalla de carga. */
const CKR='dc_ruta_cache_v1';
let CACHE_R=null;
function leerCacheR(){const c=store.get(CKR);return c&&SES&&c.u===SES.u&&c.neg?c:null}
function guardarCacheR(b,j){try{const c=leerCacheR()||{u:SES.u,neg:{}};c.neg[b]=j;c.t=Date.now();localStorage.setItem(CKR,JSON.stringify(c))}catch(e){store.del(CKR)}}
/* Vendido llega compacto: {c:[clientes],p:[productos],v:[vendedores],r:[[fecha,ic,ip,iv,planta,cant,L,docs]],desde} */
const PLV=['','San Pedro Sula','Tegucigalpa'];
const vendDe=V=>V&&V.r?V.r.map(x=>({f:x[0],c:V.c[x[1]],p:V.p[x[2]],v:V.v[x[3]],pl:PLV[x[4]]||'',q:x[5],l:x[6],n:x[7]})):(Array.isArray(V)?V:[]);
async function cargarNeg(b){const j=await api('ruta_data',{neg:b});if(!j.ok)throw new Error(j.error||'No se pudo leer '+BIZ[b].n);
 aplicarNeg(b,j);guardarCacheR(b,j);COLA.forEach(t=>{if(t.neg===b&&t.local)try{t.local()}catch(e){}})}
function aplicarNeg(b,j){
 D[b]=j.despachos.map(conv);AUT[b]=j.autorizaciones||[];CFG=Object.assign(CFG,j.cfg||{});
 const c=j.cat;D['cap'+b]=c.capacidades;D['prod'+b]=c.productos.map(p=>p.p);D['inv'+b]=j.inventario.items;D['capPatio'+b]=+j.inventario.capPatio||0;D['mov'+b]=j.movimientos||[];D.conteo[b]=j.inventario.conteo||'';
 if(b==='P'){D.conteosP=j.inventario.conteos||{};D.miPl=j.planta||'';D.P.forEach(x=>{if(!x.pl)x.pl='San Pedro Sula'});D.avisoMin=!!j.avisoMin}
 D['ped'+b]=(j.pedidos||[]).map(x=>Object.assign(x,{fd:isoDMY(x.f)}));D['vend'+b]=vendDe(j.vendido);D['vendDesde'+b]=(j.vendido&&j.vendido.desde)||'';if(j.sapHora)D.sapHora=j.sapHora;if(j.sapDesde)D.sapDesde=j.sapDesde;D['rev'+b]=j.revisar||[];D.bolDesde=j.bolDesde||'';if(j.destinos)D.destinos=j.destinos;D.bolHora=j.bolHora||'';D.sapExacto=!!j.sapExacto;(D.pedPuede=D.pedPuede||{})[b]=!!j.puedePedido;
 if(b==='B')D.prodD=(j.inventario.produccion||[]).map(p=>({f:isoDMY(p.f),p:p.p,u:p.u}));D['prodDia'+b]=(j.inventario.produccion||[]).map(p=>({f:p.f,p:p.p,u:+p.u||0,pl:p.pl||''}));
 D.cli=c.clientes.map(k=>Object.assign({},k,{b:letras(k.b),k:0}));D.eqs=c.equipos;D.cau=c.causas;D.bit=c.bitacora||[];
 ASES=c.asesores.map(a=>({n:a.n,act:a.act}));
 if(SES.ruta.rol!==j.rol||String(SES.ruta.negocios)!==String(j.negocios)){SES.ruta={rol:j.rol,negocios:j.negocios};store.set(SS,SES)}}
/* Mientras Fernando no cargue sus catálogos: asesores y clientes salen también del historial de despachos */
const NO_ASES=['','sin asesor','kenneth romero'];
function completarCatalogos(){const todos=D.B.concat(D.P).slice().sort((a,b)=>pd(a.f)-pd(b.f));
 const ya=new Set(ASES.map(a=>nz(a.n)));
 todos.concat(D.cli.map(c=>({ase:c.a}))).forEach(x=>{const n=String(x.ase||'').trim();if(!NO_ASES.includes(nz(n))&&!ya.has(nz(n))){ya.add(nz(n));ASES.push({n,act:true})}});
 ASES.sort((a,b)=>a.n.localeCompare(b.n,'es'));
 const cli=new Map(D.cli.map(c=>[nz(c.n),c]));
 todos.forEach(x=>{const n=String(x.cli||'').trim();if(!n)return;const k=nz(n);const b=D.B.includes(x)?'B':'P';let c=cli.get(k);
  if(!c){c={n,alias:'',t:x.tipo||'Distribuidor',a:'',tr:x.tr||'C',b:'',k:0,hist:1};cli.set(k,c);D.cli.push(c)}
  if(c.hist){if(x.ase&&!NO_ASES.includes(nz(x.ase)))c.a=x.ase;if(x.tipo)c.t=x.tipo;c.tr=x.tr||c.tr}
  if(!c.b.includes(b))c.b+=b});
 D.cli.sort((a,b)=>a.n.localeCompare(b.n,'es'))}
function trasCargar(){completarCatalogos();
 const k={};D.B.concat(D.P).forEach(x=>{const n=nz(x.cli);k[n]=(k[n]||0)+1});D.cli.forEach(c=>c.k=k[nz(c.n)]||0)}
/* Primero el negocio que el usuario está viendo; el otro después (en segundo plano si «otros» no se espera) */
const bizOrden=()=>[S.biz].concat(S.user.biz.filter(b=>b!==S.biz));
async function cargarTodo(soloActual){const [a,...otros]=bizOrden();await cargarNeg(a);trasCargar();CARGADO=Date.now();
 const resto=Promise.all(otros.map(cargarNeg)).then(()=>{trasCargar();return true});
 if(soloActual){resto.catch(()=>{});return {resto}}await resto}
async function guardar(action,payload,okMsg){const b=$('#mbox button.dk,#mbox button.ok,#mbox button.no');
 document.body.classList.add('busy');try{const j=await api(action,Object.assign({neg:S.biz},payload));
  if(!j.ok){if(j.pendiente){espera(j.error)}else toast('✖ '+esc(j.error||'No se pudo guardar'));return null}
  const {resto}=await cargarTodo(true);resto.then(()=>{if(!$('#mod').classList.contains('on'))refrescarVista()}).catch(()=>{});if(okMsg)toast(okMsg);return j}
 catch(e){toast('✖ '+esc(e.message));return null}finally{document.body.classList.remove('busy')}}
/* Guardado en segundo plano (25-nov): la acción se ve al instante en pantalla y se envía en orden al servidor.
   Mientras haya algo en cola gira ⟳ y se muestra «Guardando…». Si el servidor rechaza algo, se avisa y la pantalla vuelve a lo que diga el servidor. */
const enRec=(b,id,f)=>{const x=recs(b).find(z=>z.id===id);if(x)f(x)};
const COLA=[];let colaOn=false,refPend=false,tmpN=0;
const esTmp=id=>String(id||'').startsWith('⏳');
function enCurso(id){if(!esTmp(id))return false;toast('Aún se está guardando; en unos segundos ya se puede abrir.');return true}
function estadoCola(){const n=COLA.length,e=$('#cola');if(e){e.style.display=n?'':'none';e.textContent='Guardando…'+(n>1?' ('+n+')':'')}
 $('#bReload').classList.toggle('spin',!!n||refrescando)}
/* 14-dic (caso Yobellssy, PF-00152): lo que se guarda en segundo plano queda también en el teléfono hasta que el servidor confirma.
   Si se cierra la app antes, al volver a abrirla se reenvía solo. Cada guardado lleva una clave única (_k) y el servidor no lo repite. */
const COLA_K=()=>'dc_ruta_cola_'+(S.user.u||S.user.n||'');
function guardarCola(){const L=COLA.map(t=>({action:t.action,payload:t.payload,okMsg:t.okMsg,neg:t.neg}));if(!L.length){store.del(COLA_K());return}
 if(!store.set(COLA_K(),L))store.set(COLA_K(),L.map(t=>Object.assign({},t,{payload:Object.assign({},t.payload,{rec:t.payload.rec&&t.payload.rec.foto?Object.assign({},t.payload.rec,{foto:''}):t.payload.rec})})))}
function reanudarCola(){const L=store.get(COLA_K());if(!Array.isArray(L)||!L.length)return;store.del(COLA_K());
 L.forEach(t=>COLA.push(Object.assign({},t,{reenvio:1})));toast(`Enviando ${L.length} registro${L.length>1?'s':''} que no alcanzó a guardarse la última vez…`);guardarCola();estadoCola();colaCorre()}
function enFondo(action,payload,okMsg,local,after){const t={action,payload:Object.assign({neg:S.biz,_k:Date.now().toString(36)+Math.random().toString(36).slice(2,9)},payload),okMsg,local,after,neg:S.biz};
 if(local){try{local()}catch(e){console.error(e)}}
 COLA.push(t);guardarCola();estadoCola();colaCorre();return true}
function toastErr(t){toast(t);clearTimeout($('#toast')._t);$('#toast')._t=setTimeout(()=>$('#toast').style.display='none',9000)}
async function colaCorre(){if(colaOn)return;colaOn=true;let err=false;
 while(COLA.length){const t=COLA[0];
  try{const j=await api(t.action,t.payload);
   /* 1-dic: si el servidor está ocupado (candado), se reintenta solo hasta 4 veces antes de avisar */
   if(!j.ok&&(j.ocupado||/candado/i.test(j.error||''))&&(t.intentos=(t.intentos||0)+1)<=4){toast('Guardando… el sistema está ocupado, reintentando ('+t.intentos+')');await new Promise(r=>setTimeout(r,4000*t.intentos));continue}
   if(!j.ok){err=true;if(j.pendiente)espera(j.error);else toastErr('✖ No se guardó: '+esc(j.error||'error del servidor'))}
   else{if(t.after)try{t.after(j)}catch(e){console.error(e)}if(t.okMsg&&!COLA[1])toast('✔ '+t.okMsg)}}
  catch(e){/* 14-dic: sin señal no se pierde: queda en el teléfono y se reintenta solo cada 20 s (y al volver a abrir la app) */
   toastErr('Sin conexión: lo registrado queda guardado en este teléfono y se enviará solo cuando vuelva la señal.');colaOn=false;estadoCola();setTimeout(colaCorre,20000);return}
  COLA.shift();guardarCola();estadoCola()}
 colaOn=false;
 if(refrescando)refPend=true;else refrescoFondo()}
addEventListener('beforeunload',e=>{if(COLA.length){e.preventDefault();e.returnValue=''}});
function espera(msg){render();modal('Debe esperar autorización',`<div class="check wa" style="font-size:13px">⏳ <b>${esc(msg)}</b></div><p class="muted" style="font-size:12px">Fernando Murillo recibió el aviso. Cuando lo apruebe le llegará una notificación: vuelva a abrir este despacho y registre la misma cantidad. Si lo rechaza, despache como máximo el saldo.</p><button class="btn dk" style="width:100%" onclick="closeModal()">Entendido</button>`)}
const autDe=id=>AUT[S.biz].find(a=>a.desp===id);
/* Foto: se reduce en el teléfono antes de enviarla (máx. 1280 px) */
function reducirFoto(dataUrl){return new Promise(ok=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1280/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.72))};im.onerror=()=>ok(dataUrl);im.src=dataUrl})}
/* Notificaciones push (mismo proyecto Firebase que Duracreto 360) */
const PTK='dc_bloques_push_token';let fbMsg=null;
const esIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const instalada=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const pushSoportado=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const pushActivo=()=>pushSoportado()&&Notification.permission==='granted'&&!!store.get(PTK);
function cargarScript(src){return new Promise((ok,no)=>{if(document.querySelector(`script[src="${src}"]`))return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('No se pudo cargar Firebase'));document.head.appendChild(s)})}
async function firebaseMsg(){if(fbMsg)return fbMsg;const v='10.12.5';await cargarScript(`https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js`);await cargarScript(`https://www.gstatic.com/firebasejs/${v}/firebase-messaging-compat.js`);if(!firebase.apps.length)firebase.initializeApp(window.FIREBASE);fbMsg=firebase.messaging();return fbMsg}
async function tokenPush(){const reg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;const m=await firebaseMsg();return m.getToken({vapidKey:window.FIREBASE_VAPID,serviceWorkerRegistration:reg})}
const nombreDisp=()=>{const u=navigator.userAgent;return (esIOS?'iPhone/iPad':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac/.test(u)?'Mac':'Otro')+(instalada()?' · app instalada':' · navegador')};
async function panelPush(){if(pushActivo()){toast('Los avisos ya están activados en este dispositivo.');return}
 if(esIOS&&!instalada()){modal('Activar avisos',`<p style="margin-top:0">En iPhone los avisos llegan solo con la app instalada: toque <b>Compartir</b> › <b>Agregar a pantalla de inicio</b>, ábrala desde el ícono y vuelva a tocar la campana.</p>`);return}
 if(!pushSoportado()){toast('Este navegador no permite avisos');return}
 try{const p=await Notification.requestPermission();if(p!=='granted'){toast('No se dio permiso para los avisos');return}
  const tk=await tokenPush();const j=await api('suscribir',{pushToken:tk,disp:nombreDisp()});if(!j.ok)throw new Error(j.error);store.set(PTK,tk);try{await api('probarPush')}catch(e){}
  toast('Avisos activados en este dispositivo');renderShell()}catch(e){toast('No se pudieron activar los avisos: '+esc(e.message))}}

function toast(t){const e=$('#toast');e.innerHTML=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>e.style.display='none',3200)}

/* ---------- usuarios y permisos (demo) ---------- */
const ROLN={ADMIN:'Administrador',PROGRAMADOR:'Programador de despachos',DESPACHO:'Despachador',CALIDAD:'Control de Calidad',CONSULTA:'Consulta'};
const BIZ={B:{n:'Bloques',c:'#F9D600',u:'unid.',cap:28000,capL:'28,000 unid./día'},P:{n:'Prefabricados',c:'#F2F2EE',u:'piezas',cap:6,capL:'6 viajes/día'}};
/* ========== RESUMEN: comprometido, entregado y pendiente por cliente o por producto ========== */
function rangoRes(k){const h=pd(TODAY);
 if(k==='hoy')return [h,h];
 if(k==='sem'){const d=new Date(h);d.setDate(h.getDate()-((h.getDay()+6)%7));const f=new Date(d);f.setDate(d.getDate()+6);return [d,f]}
 if(k==='mesant')return [new Date(h.getFullYear(),h.getMonth()-1,1),new Date(h.getFullYear(),h.getMonth(),0)];
 if(k==='pers'){const a=S.resD1?pd(fromIso(S.resD1)):new Date(h.getFullYear(),h.getMonth(),1),b=S.resD2?pd(fromIso(S.resD2)):h;return a<=b?[a,b]:[b,a]}
 return [new Date(h.getFullYear(),h.getMonth(),1),new Date(h.getFullYear(),h.getMonth()+1,0)]}
const RESP={hoy:'Hoy',sem:'Esta semana',mes:'Este mes',mesant:'Mes anterior',pers:'Elegir fechas…'};
const ESTO=['Atrasado','Esta semana','Programado','Completo','Cerrado'];
function estadoDesp(x){if(x.st==='ent'&&!x.cerr)return 'Completo';if(x.st==='no'||x.cerr)return 'Cerrado';const d=pd(x.f),h=pd(TODAY);
 if(d<h)return 'Atrasado';if(d<=pd(addD(TODAY,6)))return 'Esta semana';return 'Programado'}
const abierto=x=>x.st==='prog'||x.st==='par';
const pillEst=e=>`<span class="rpill r-${{'Atrasado':'a','Esta semana':'s','Programado':'p','Completo':'c','Cerrado':'x'}[e]}">${e}</span>`;
function resDatos(){const k=S.resP||'mes',[d1,d2]=rangoRes(k),b=S.biz,q=nz(S.resQ||'');
 return (b==='B'?D.B:D.P).filter(x=>{const t=pd(x.f);return t>=d1&&t<=d2&&x.req!=='pend'&&x.req!=='rech'&&(!q||nz(x.cli).includes(q)||nz(x.prod).includes(q)||nz(x.ase).includes(q))})}
/* Vendido (24-nov): facturado en SAP en el período (facturas − notas de crédito válidas), con el mismo buscador */
const VPID={};
function pedirVendido(b,desde){const hasta=D['vendDesde'+b];if(!hasta||desde>=hasta||VPID[b+desde])return;VPID[b+desde]=1;
 const h=fromIso(hasta),y=pd(h);y.setDate(y.getDate()-1);
 api('ruta_vendido',{neg:b,desde,hasta:iso(fd(y))}).then(j=>{if(!j.ok)return;D['vend'+b]=vendDe(j.vendido).concat(D['vend'+b]);D['vendDesde'+b]=desde;if(S.sec==='res'&&S.biz===b)refrescarVista()}).catch(()=>{delete VPID[b+desde]})}
/* 30-nov: detalle de «Unidades vendidas» (toque en la cajita). SAP llega agrupado por día, cliente y producto (facturas menos notas de crédito). */
const pu2=n=>(Math.round(n*100)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
function vendDetalle(V,d1,d2,plF){const b=S.biz,P=b==='P';let modo=S.vdModo==='prd'?'prd':'tot',q='';
 const plS=z=>z==='Tegucigalpa'?'TGU':'SPS';
 const pinta=()=>{const L=V.filter(v=>!q||nz(v.c).includes(q)||nz(v.p).includes(q)||nz(v.v).includes(q)),T=modo==='tot';
  /* 2-dic: «Por cliente» = una fila por cliente con todas sus compras del período. 8-dic (Diego): «Por producto» = todas las ventas de un mismo producto sumadas */
  const g={};L.forEach(v=>{const k=T?v.c:v.p+'|'+(P?v.pl:'');const o=g[k]||(g[k]={c:v.c,p:v.p,v:v.v,pl:v.pl,q:0,l:0,n:0,ps:new Set(),pls:new Set(),cs:new Set()});o.q+=v.q;o.l+=v.l;o.n+=v.n||0;o.ps.add(v.p);o.pls.add(v.pl);o.cs.add(v.c)});
  const R=Object.values(g).sort(T?(a,z)=>z.l-a.l:(a,z)=>z.q-a.q),tq=R.reduce((s,x)=>s+x.q,0),tl=R.reduce((s,x)=>s+x.l,0),tn=R.reduce((s,x)=>s+x.n,0),nc=new Set(L.map(x=>x.c)).size,np=R.length;
  const plT=x=>[...x.pls].map(plS).filter((z,i,a)=>a.indexOf(z)===i).join(' y ');
  const head=T?`<th>Cliente</th><th>Productos</th>${P?'<th>Planta</th>':''}<th class="num" title="Facturas y notas de crédito del período">Compras</th><th class="num">Cantidad</th><th class="num">P.U. (L)</th><th class="num">Total L</th><th>Asesor SAP</th>`
   :`<th>Producto</th>${P?'<th>Planta</th>':''}<th class="num">Clientes</th><th class="num">Cantidad</th><th class="num">P.U. prom. (L)</th><th class="num">Total L</th>`;
  const row=x=>T?`<td><b>${esc(x.c)}</b></td><td class="muted" style="font-size:11.5px">${esc([...x.ps].join(', '))}</td>${P?`<td>${plT(x)}</td>`:''}<td class="num">${fmt(x.n)}</td><td class="num">${fmt(x.q)}</td><td class="num">${x.q?pu2(x.l/x.q):'—'}</td><td class="num"><b>${fmt(Math.round(x.l))}</b></td><td class="muted">${esc(x.v)}</td>`
   :`<td><b>${esc(x.p)}</b></td>${P?`<td>${plT(x)}</td>`:''}<td class="num">${fmt(x.cs.size)}</td><td class="num"><b>${fmt(x.q)}</b></td><td class="num">${x.q?pu2(x.l/x.q):'—'}</td><td class="num">${fmt(Math.round(x.l))}</td>`;
  const foot=T?`<td colspan="${2+(P?1:0)}"><b>Total · ${nc} cliente${nc!==1?'s':''}</b></td><td class="num"><b>${fmt(tn)}</b></td><td class="num"><b>${fmt(tq)}</b></td><td class="num">${tq?pu2(tl/tq):'—'}</td><td class="num"><b>${fmt(Math.round(tl))}</b></td><td></td>`
   :`<td colspan="${1+(P?1:0)}"><b>Total · ${np} producto${np!==1?'s':''}</b></td><td class="num"><b>${fmt(nc)}</b></td><td class="num"><b>${fmt(tq)}</b></td><td class="num">${tq?pu2(tl/tq):'—'}</td><td class="num"><b>${fmt(Math.round(tl))}</b></td>`;
  $('#vdT').innerHTML=`<thead><tr>${head}</tr></thead><tbody>${R.map(x=>`<tr${x.q<0?' class="nc"':''}>${row(x)}</tr>`).join('')||`<tr><td colspan="9" class="empty">Sin ventas${q?' con ese filtro':' en el período'}.</td></tr>`}</tbody><tfoot><tr>${foot}</tr></tfoot>`;
  $('#vdX').onclick=()=>{if(!window.XLSX){toast('No se pudo cargar el generador de Excel');return}const wb=XLSX.utils.book_new(),pu=x=>x.q?Math.round(x.l/x.q*100)/100:0;
   XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(R.map(x=>T?Object.assign({Cliente:x.c,Productos:[...x.ps].join(', ')},P?{Planta:plT(x)}:{},{Compras:x.n,Cantidad:x.q,'P.U. (L)':pu(x),'Total L sin ISV':Math.round(x.l*100)/100,'Asesor SAP':x.v})
    :Object.assign({Producto:x.p},P?{Planta:plT(x)}:{},{Clientes:x.cs.size,Cantidad:x.q,'P.U. promedio (L)':pu(x),'Total L sin ISV':Math.round(x.l*100)/100}))),T?'Vendido por cliente':'Vendido por producto');
   XLSX.writeFile(wb,'Despachos_Vendido_'+BIZ[b].n+(plF?'_'+plS(plF):'')+'_'+iso(fd(d1))+'_'+iso(fd(d2))+'.xlsx')}};
 modal('Unidades vendidas · '+BIZ[b].n+(plF?' · '+plF:''),`<div class="rper" style="margin:-4px 0 10px">Facturado en SAP del <b>${fd(d1)}</b> al <b>${fd(d2)}</b> · facturas menos notas de crédito · sin ISV</div>
  <div class="tools" style="margin:0 0 10px"><div class="seg" id="vdM" style="white-space:nowrap"><button data-m="tot" class="${modo==='tot'?'on':''}">Por cliente</button><button data-m="prd" class="${modo==='prd'?'on':''}">Por producto</button></div><input id="vdQ" placeholder="Buscar cliente, producto o asesor…" style="flex:1;min-width:180px"><button class="btn sec sm" id="vdX">Excel</button></div>
  <div class="tsc" style="max-height:60vh"><table class="rtab vdt" id="vdT"></table></div><p class="muted" style="font-size:11px;margin:8px 0 0">P.U. = total ÷ cantidad (promedio si hubo varias facturas o precios). Las filas en rojo son devoluciones netas (notas de crédito mayores que lo facturado).</p>`,1);
 document.querySelectorAll('#vdM [data-m]').forEach(x=>x.onclick=()=>{modo=S.vdModo=x.dataset.m;document.querySelectorAll('#vdM button').forEach(z=>z.classList.toggle('on',z===x));pinta()});
 let t;$('#vdQ').oninput=e=>{clearTimeout(t);t=setTimeout(()=>{q=nz(e.target.value);pinta()},250)};pinta()}
/* 8-dic (Diego): detalle de lo ENTREGADO en el período, igual que el de unidades vendidas: «Por cliente» y «Por producto». Fuente: las entregas de los despachos (boletas de SAP). */
function entDetalle(d1,d2,plF){const b=S.biz,P=b==='P';let modo=S.edModo==='prd'?'prd':'tot',q='';
 const E=[];recs().forEach(x=>{if((plF&&x.pl!==plF)||x.tipo==='Traslado')return;(x.entregas||[]).forEach(e=>{if(!(e.c>0))return;const t=pd(e.fe);if(t<d1||t>d2)return;
  E.push({f:iso(e.fe),fe:e.fe,c:x.cli,p:x.prod,pl:x.pl||'',q:e.c,bol:e.bol||'',placa:e.placa||'',mot:e.mot||'',id:x.id,a:x.ase||''})})});
 const plS=z=>z==='Tegucigalpa'?'TGU':'SPS';
 const pinta=()=>{const L=E.filter(v=>!q||nz(v.c+' '+v.p+' '+v.bol+' '+v.placa+' '+v.mot+' '+v.id).includes(q)),T=modo==='tot';
  const tq=L.reduce((s,x)=>s+x.q,0),nc=new Set(L.map(x=>x.c)).size,nb=new Set(L.map(x=>x.bol).filter(String)).size;
  const g={};L.forEach(v=>{const k=T?v.c:v.p+'|'+(P?v.pl:'');const o=g[k]||(g[k]={c:v.c,p:v.p,pl:v.pl,a:v.a,q:0,bols:new Set(),ps:new Set(),pls:new Set(),cs:new Set(),u:''});o.q+=v.q;if(v.bol)o.bols.add(v.bol);o.ps.add(v.p);o.pls.add(v.pl);o.cs.add(v.c);if(!o.u||v.f>o.u)o.u=v.f});
  const R=Object.values(g).sort((a,z)=>z.q-a.q),np=R.length,plT=x=>[...x.pls].map(plS).filter((z,i,a)=>a.indexOf(z)===i).join(' y ');
  const head=T?`<th>Cliente</th><th>Productos</th>${P?'<th>Planta</th>':''}<th class="num">Boletas</th><th class="num">Cantidad</th><th>Última entrega</th><th>Asesor</th>`
   :`<th>Producto</th>${P?'<th>Planta</th>':''}<th class="num">Clientes</th><th class="num">Boletas</th><th class="num">Cantidad</th><th>Última entrega</th>`;
  const row=x=>T?`<td><b>${esc(x.c)}</b></td><td class="muted" style="font-size:11.5px">${esc([...x.ps].join(', '))}</td>${P?`<td>${plT(x)}</td>`:''}<td class="num">${fmt(x.bols.size)}</td><td class="num"><b>${fmt(x.q)}</b></td><td>${isoDMY(x.u)}</td><td class="muted">${esc(x.a)}</td>`
   :`<td><b>${esc(x.p)}</b></td>${P?`<td>${plT(x)}</td>`:''}<td class="num">${fmt(x.cs.size)}</td><td class="num">${fmt(x.bols.size)}</td><td class="num"><b>${fmt(x.q)}</b></td><td>${isoDMY(x.u)}</td>`;
  const foot=T?`<td colspan="${2+(P?1:0)}"><b>Total · ${nc} cliente${nc!==1?'s':''}</b></td><td class="num"><b>${fmt(nb)}</b></td><td class="num"><b>${fmt(tq)}</b></td><td colspan="2"></td>`
   :`<td colspan="${1+(P?1:0)}"><b>Total · ${np} producto${np!==1?'s':''}</b></td><td class="num"><b>${fmt(nc)}</b></td><td class="num"><b>${fmt(nb)}</b></td><td class="num"><b>${fmt(tq)}</b></td><td></td>`;
  $('#edT').innerHTML=`<thead><tr>${head}</tr></thead><tbody>${R.map(x=>`<tr>${row(x)}</tr>`).join('')||`<tr><td colspan="9" class="empty">Sin entregas${q?' con ese filtro':' en el período'}.</td></tr>`}</tbody><tfoot><tr>${foot}</tr></tfoot>`;
  $('#edX').onclick=()=>{if(!window.XLSX){toast('No se pudo cargar el generador de Excel');return}const wb=XLSX.utils.book_new();
   XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(R.map(x=>T?Object.assign({Cliente:x.c,Productos:[...x.ps].join(', ')},P?{Planta:plT(x)}:{},{Boletas:x.bols.size,Cantidad:x.q,'Última entrega':isoDMY(x.u),Asesor:x.a})
    :Object.assign({Producto:x.p},P?{Planta:plT(x)}:{},{Clientes:x.cs.size,Boletas:x.bols.size,Cantidad:x.q,'Última entrega':isoDMY(x.u)}))),T?'Entregado por cliente':'Entregado por producto');
   XLSX.writeFile(wb,'Despachos_Entregado_'+BIZ[b].n+(plF?'_'+plS(plF):'')+'_'+iso(fd(d1))+'_'+iso(fd(d2))+'.xlsx')}};
 modal('Unidades entregadas · '+BIZ[b].n+(plF?' · '+plF:''),`<div class="rper" style="margin:-4px 0 10px">Salidas con boleta de SAP del <b>${fd(d1)}</b> al <b>${fd(d2)}</b> · las mismas de Despachos › Ejecutados</div>
  <div class="tools" style="margin:0 0 10px"><div class="seg" id="edM" style="white-space:nowrap"><button data-m="tot" class="${modo==='tot'?'on':''}">Por cliente</button><button data-m="prd" class="${modo==='prd'?'on':''}">Por producto</button></div><input id="edQ" placeholder="Buscar cliente, producto, boleta, placa…" style="flex:1;min-width:180px"><button class="btn sec sm" id="edX">Excel</button></div>
  <div class="tsc" style="max-height:60vh"><table class="rtab vdt" id="edT"></table></div><p class="muted" style="font-size:11px;margin:8px 0 0">La app tiene cargados los despachos de los últimos 45 días: en períodos más largos solo se cuentan esos días.</p>`,1);
 document.querySelectorAll('#edM [data-m]').forEach(x=>x.onclick=()=>{modo=S.edModo=x.dataset.m;document.querySelectorAll('#edM button').forEach(z=>z.classList.toggle('on',z===x));pinta()});
 let t;$('#edQ').oninput=e=>{clearTimeout(t);t=setTimeout(()=>{q=nz(e.target.value);pinta()},250)};pinta()}
/* 8-dic (Diego): Rendimiento = promedio por día de lo producido vs lo vendido vs lo entregado en el período, por producto, para ver el déficit.
   Días = lunes a sábado transcurridos; si el período incluye hoy se cuenta hasta ayer (hoy aún no termina). Lo de segunda se suma a su producto de primera. */
function rendDatos(d1,d2,plF,V){const b=S.biz,h=pd(TODAY);let fin=new Date(+d2>+h?h:d2);if(+fin>=+h&&+d1<+h){fin=new Date(h);fin.setDate(fin.getDate()-1)}
 let dias=0;for(const t=new Date(d1);t<=fin;t.setDate(t.getDate()+1))if(t.getDay()!==0)dias++;dias=dias||1;
 const i2=iso(fd(fin)),i1=iso(fd(d1)),g={},o=p=>{p=baseDe(p);return g[p]||(g[p]={p,pr:0,v:0,e:0})};
 (D['prodDia'+b]||[]).forEach(x=>{if(x.f<i1||x.f>i2||(plF&&x.pl!==plF))return;o(x.p).pr+=x.u});
 V.forEach(v=>{if(v.f>i2)return;o(v.p).v+=v.q});
 recs().forEach(x=>{if((plF&&x.pl!==plF)||x.tipo==='Traslado')return;(x.entregas||[]).forEach(e=>{if(!(e.c>0))return;const t=pd(e.fe);if(t<d1||t>fin)return;o(x.prod).e+=e.c})});
 const L=Object.values(g).filter(x=>x.pr||x.v||x.e).sort((a,z)=>z.v-a.v||z.pr-a.pr),T=L.reduce((s,x)=>({pr:s.pr+x.pr,v:s.v+x.v,e:s.e+x.e}),{pr:0,v:0,e:0});
 const viejo=n=>{const y=pd(TODAY);y.setDate(y.getDate()-n);return +d1<+y};
 return {L,T,dias,d1,fin,hoyFuera:+fin<+h&&+d2>=+h,sinProd:viejo(60),sinEnt:viejo(45)}}
function rendHtml(R,u){const {L,T,dias}=R,pdia=n=>fmt(Math.round(n/dias));
 const dv=(a,z)=>{const n=Math.round((a-z)/dias);return n<0?`<b class="dn">${fmt(n)}</b>`:n>0?`<span class="up">+${fmt(n)}</span>`:'0'};
 const cb=(a,z)=>{if(!(z>0))return '—';const n=Math.round(a/z*100);return n<100?`<b class="dn">${n} %</b>`:`<span class="up">${n} %</span>`};
 const dV=Math.round((T.pr-T.v)/dias),dE=Math.round((T.pr-T.e)/dias),kp=(l,v,s,c)=>`<div class="rk ${c||''}"><span>${l}</span><b>${v}</b><small>${s}</small></div>`,sg=n=>n>0?'+'+fmt(n):fmt(n);
 return `<div class="card rnd" style="margin-top:14px"><div class="tools" style="margin:0 0 8px"><h3 style="margin:0">Rendimiento diario <small>promedio por día (lunes a sábado) · ${dias} día${dias!==1?'s':''} del ${fd(R.d1)} al ${fd(R.fin)}</small></h3></div>
  <div class="rks dsh" style="--n:5">${kp('Producción / día',pdia(T.pr),fmt(T.pr)+' '+u+' producidas','ok')}${kp('Venta / día',pdia(T.v),fmt(T.v)+' '+u+' facturadas en SAP','vd')}${kp('Entrega / día',pdia(T.e),fmt(T.e)+' '+u+' entregadas','pe')}
  ${kp('Producción − venta',sg(dV)+' / día',dV<0?`déficit ≈ ${fmt(-dV*6)} ${u} por semana`:dV>0?`superávit ≈ ${fmt(dV*6)} ${u} por semana`:'equilibrado',dV<0?'al':'ok')}${kp('Producción − entrega',sg(dE)+' / día',dE<0?`déficit ≈ ${fmt(-dE*6)} ${u} por semana`:dE>0?`superávit ≈ ${fmt(dE*6)} ${u} por semana`:'equilibrado',dE<0?'al':'ok')}</div>
  <div class="tsc"><table class="rtab vdt rndt"><thead><tr><th>Producto</th><th class="num">Producción / día</th><th class="num">Venta / día</th><th class="num">Entrega / día</th><th class="num">Producción − venta</th><th class="num">Producción − entrega</th><th class="num" title="Producción ÷ venta">Producción cubre la venta</th></tr></thead>
  <tbody>${L.map(x=>`<tr><td><b>${esc(x.p)}</b></td><td class="num">${pdia(x.pr)}</td><td class="num">${pdia(x.v)}</td><td class="num">${pdia(x.e)}</td><td class="num">${dv(x.pr,x.v)}</td><td class="num">${dv(x.pr,x.e)}</td><td class="num">${cb(x.pr,x.v)}</td></tr>`).join('')||'<tr><td colspan="7" class="empty">Sin producción, ventas ni entregas en el período.</td></tr>'}</tbody>
  <tfoot><tr><td><b>Total</b></td><td class="num"><b>${pdia(T.pr)}</b></td><td class="num"><b>${pdia(T.v)}</b></td><td class="num"><b>${pdia(T.e)}</b></td><td class="num">${dv(T.pr,T.v)}</td><td class="num">${dv(T.pr,T.e)}</td><td class="num">${cb(T.pr,T.v)}</td></tr></tfoot></table></div>
  <p class="muted" style="font-size:11px;margin:8px 0 0">Cifras en ${u} por día. <b>Producción</b> = unidades reales reportadas en Duracreto 360; <b>Venta</b> = facturado en SAP (facturas − notas de crédito); <b>Entrega</b> = salidas con boleta de SAP. En rojo, donde se produce menos de lo que se vende o entrega. Lo vendido y entregado de segunda se suma a su producto.${R.hoyFuera?' Hoy no se cuenta porque el día aún no termina.':''}${R.sinProd?' <b>Ojo:</b> la producción solo está cargada de los últimos 60 días.':''}${R.sinEnt?' <b>Ojo:</b> las entregas solo están cargadas de los últimos 45 días.':''}</p></div>`}
function rendFilas(R){const d=R.dias,r=n=>Math.round(n/d),f=x=>({Producto:x.p,'Días (lun–sáb)':d,Producido:x.pr,Vendido:x.v,Entregado:x.e,'Producción / día':r(x.pr),'Venta / día':r(x.v),'Entrega / día':r(x.e),'Producción − venta / día':r(x.pr-x.v),'Producción − entrega / día':r(x.pr-x.e),'Producción cubre la venta %':x.v>0?Math.round(x.pr/x.v*100):''});
 return R.L.map(f).concat([f(Object.assign({p:'TOTAL'},R.T))])}
function resVend(){const k=S.resP||'mes',[d1,d2]=rangoRes(k),b=S.biz,q=nz(S.resQ||'');pedirVendido(b,iso(fd(d1)));
 return (D['vend'+b]||[]).filter(v=>{const t=pd(fromIso(v.f));return t>=d1&&t<=d2&&(!q||nz(v.c).includes(q)||nz(v.p).includes(q)||nz(v.v).includes(q))})}
/* Pendientes que quedaron de antes del período (para avisar que existen) */
function pendAntes(){const [d1]=rangoRes(S.resP||'mes'),b=S.biz;return (b==='B'?D.B:D.P).filter(x=>pd(x.f)<d1&&abierto(x)&&saldo(x)>0&&x.req!=='pend'&&x.req!=='rech')}
/* Programado (24-nov): solo lo que sigue vigente = lo entregado + el saldo abierto. Lo «No realizado» y el resto de un saldo cerrado no cuentan
   (muchos se volvieron a programar en otro despacho y se contarían dos veces). Así Programado − Entregado = Pendiente. */
const progEf=x=>abierto(x)?Math.max(x.cant,x.ent):x.ent;
function agrupar(r,clave){const g={};r.forEach(x=>{const k=clave(x);const o=g[k]=g[k]||{k,x,comp:0,ent:0,pend:0,atr:0,sem:0,n:0,abiertos:0,dias:0,prox:null,est:'Cerrado',clientes:new Set(),hijos:[]};
  const e=estadoDesp(x),s=abierto(x)?saldo(x):0;o.comp+=progEf(x);o.ent+=x.ent;o.pend+=s;o.n++;o.clientes.add(x.cli);o.hijos.push(x);
  if(abierto(x)){o.abiertos++;if(e==='Atrasado'){o.atr+=s;o.dias=Math.max(o.dias,Math.round((pd(TODAY)-pd(x.f))/864e5))}if(e==='Esta semana')o.sem+=s;if(e!=='Atrasado'&&(!o.prox||pd(x.f)<pd(o.prox)))o.prox=x.f}
  if(ESTO.indexOf(e)<ESTO.indexOf(o.est))o.est=e});
 return Object.values(g)}
function resTablaCliente(r){const cl=agrupar(r,x=>x.cli).filter(c=>S.resL==='todos'||c.pend>0).sort((a,b)=>ESTO.indexOf(a.est)-ESTO.indexOf(b.est)||b.pend-a.pend);
 const AB=S.resOpen||(S.resOpen=new Set());
 return {n:cl.length,html:cl.map((c,ci)=>{const pr=agrupar(c.hijos,x=>x.prod).sort((a,b)=>b.pend-a.pend),multi=pr.length>1,ab=multi&&AB.has(c.k);
  return `<tbody class="rgrp"><tr class="rcli ${multi?'rexp':''} ${ab?'abierto':''}" ${multi?`data-c="${ci}" data-k="${esc(c.k)}" title="Ver el detalle por producto"`:''}><td><b>${esc(c.k)}</b><small>${esc(c.x.ase)} · ${c.n} despacho${c.n>1?'s':''}</small></td><td>${!multi?esc(pr[0].k):`<span class="rver"><span class="rcar">▸</span>${pr.length} productos</span>`}</td>
   <td class="num">${fmt(c.comp)}</td><td class="num">${fmt(c.ent)}</td><td class="num"><b>${fmt(c.pend)}</b></td><td>${barraAv(c.ent,c.comp)}</td><td>${c.dias?`<b class="dn">${c.dias} d</b>`:c.prox?esc(c.prox):'—'}</td><td>${pillEst(c.est)}</td></tr>
   ${multi?pr.map(p=>`<tr class="rsub" data-p="${ci}" ${ab?'':'hidden'}><td></td><td>${esc(p.k)}</td><td class="num">${fmt(p.comp)}</td><td class="num">${fmt(p.ent)}</td><td class="num">${fmt(p.pend)}</td><td>${barraAv(p.ent,p.comp)}</td><td>${p.dias?`<span class="dn">${p.dias} d</span>`:p.prox?esc(p.prox):'—'}</td><td>${pillEst(p.est)}</td></tr>`).join(''):''}</tbody>`}).join(''),
  filas:cl.flatMap(c=>agrupar(c.hijos,x=>x.prod).map(p=>({Cliente:c.k,Asesor:c.x.ase,Producto:p.k,Programado:p.comp,Entregado:p.ent,Pendiente:p.pend,'% entregado':p.comp?Math.round(p.ent/p.comp*1000)/10:0,'Días de atraso':p.dias,'Próxima entrega':p.prox||'',Estado:p.est})))}}
function resTablaProducto(r){const b=S.biz,inv=b==='B'?(D.invB||[]):invItems('Ambas','P'),cont=!!D.conteo[b];
 const vp={};resVend().forEach(v=>vp[v.p]=(vp[v.p]||0)+v.q);
 const pr=agrupar(r,x=>x.prod).filter(c=>S.resL==='todos'||c.pend>0).sort((a,b)=>b.pend-a.pend);
 const fila=p=>{const i=inv.find(z=>z.p===p.k),disp=cont&&i?i.disp:null;return {p,disp,falta:disp==null?null:Math.max(0,p.pend-disp)}};
 const L=pr.map(fila);
 return {n:pr.length,html:`<tbody>${L.map(({p,disp,falta})=>`<tr class="rcli"><td><b>${esc(p.k)}</b><small>${p.clientes.size} cliente${p.clientes.size>1?'s':''} · ${p.abiertos} despacho${p.abiertos!==1?'s':''} abierto${p.abiertos!==1?'s':''}</small></td>
  <td class="num">${vp[p.k]?fmt(vp[p.k]):'—'}</td><td class="num">${fmt(p.comp)}</td><td class="num">${fmt(p.ent)}</td><td class="num"><b>${fmt(p.pend)}</b></td><td class="num ${p.atr?'dn':''}">${p.atr?fmt(p.atr):'—'}</td><td class="num">${p.sem?fmt(p.sem):'—'}</td>
  <td class="num">${disp==null?'<span class="muted">sin conteo</span>':fmt(disp)}</td><td class="num">${falta==null?'—':falta?`<b class="dn">${fmt(falta)}</b>`:'<span class="up">cubierto</span>'}</td></tr>`).join('')}</tbody>`,
  filas:L.map(({p,disp,falta})=>({Producto:p.k,Clientes:p.clientes.size,'Despachos abiertos':p.abiertos,'Vendido (SAP)':vp[p.k]||0,Programado:p.comp,Entregado:p.ent,Pendiente:p.pend,'Pendiente atrasado':p.atr,'Vence esta semana':p.sem,'Inventario disponible':disp==null?'':disp,'Por producir':falta==null?'':falta}))}}
const barraAv=(e,p)=>`<div class="rav"><div class="gtrack sm"><i style="width:${Math.min(100,p?e/p*100:0)}%"></i></div><span>${p?Math.round(e/p*100):0} %</span></div>`;
function vRes(){const k=S.resP||'mes',[d1,d2]=rangoRes(k),b=S.biz,plF=b==='P'&&S.invPl&&S.invPl!=='Ambas'?S.invPl:'',ant=pendAntes().filter(x=>!plF||x.pl===plF),r=resDatos(),u=BIZ[b].u;
 /* 25-nov: Dashboard sencillo. Indicadores del período + tabla de stock (corte actual), con los mismos títulos y orden que Inventario */
 const pl=b==='P'?(S.invPl||(S.invPl=D.miPl||'Ambas')):'',inv=invItems(),pri=inv.filter(i=>!i.seg),seg=segVisibles(inv.filter(i=>i.seg)),st=stockTot(inv);
/* 30-nov: el filtro de planta (SPS / TGU / Ambas) aplica a todo el Dashboard: vendido, detalle, indicadores, tabla y pendientes */
 const V=resVend().filter(v=>!plF||v.pl===plF),vq=V.reduce((s,v)=>s+v.q,0),vl=V.reduce((s,v)=>s+v.l,0);
 /* 6-dic (Diego): entregado en el período = lo que salió con boleta (las entregas de los despachos), con el mismo filtro de planta */
 let eq=0,eb=new Set();recs().forEach(x=>{if((plF&&x.pl!==plF)||x.tipo==='Traslado')return;(x.entregas||[]).forEach(e=>{if(!(e.c>0))return;const t=pd(e.fe);if(t>=d1&&t<=d2){eq+=e.c;if(e.bol)eb.add(e.bol)}})});
 const REND=rendDatos(d1,d2,plF,V);
 const kp=(l,v,s,c,x)=>`<div class="rk ${c||''}"><span>${l}</span><b>${v}</b><small>${s}</small>${x||''}</div>`;
 /* 30-nov (gerencia): indicadores = la tabla de stock totalizada + lo vendido + mínimo cubierto + ocupación del patio */
 const conMin=pri.filter(i=>i.min>0),cub=conMin.filter(i=>cubierto(i,compProx(i.p))),noCub=conMin.filter(i=>!cubierto(i,compProx(i.p)));
 const cap=b==='B'?(D.capPatioB||0):0,ocu=cap?st.tot/cap:0,ocuC=ocu>=.95?'al':ocu>=.8?'wa':'ok';
 const kMin=conMin.length?kp('Stock mínimo cubierto',`${cub.length} de ${conMin.length}`,noCub.length?'Falta: '+noCub.slice(0,3).map(i=>esc(i.p).replace(/-/g,'\u2011')).join(', ')+(noCub.length>3?` y ${noCub.length-3} más`:''):'Todos los productos cubren su mínimo',noCub.length>conMin.length/2?'al':noCub.length?'wa':'ok'):kp('Stock mínimo cubierto','—','Sin stock mínimo cargado');
 const kOcu=cap?kp('Ocupación del patio',Math.round(ocu*100)+' %',ocu<1?`caben ${fmt(cap-st.tot)} más de ${fmt(cap)}`:'patio lleno',ocuC,`<div class="okbar"><i style="width:${Math.min(100,ocu*100)}%"></i></div>`):'';
 $('#main').innerHTML=`<div class="rhead"><div><h2 style="margin:0">Dashboard</h2><div class="rper">${BIZ[b].n}${b==='P'?' · <b>'+(pl==='Ambas'?'ambas plantas':esc(pl))+'</b>':''} · ${+d1===+d2?'<b>'+largo(fd(d1))+'</b>':'del <b>'+fd(d1)+'</b> al <b>'+fd(d2)+'</b>'} · cifras en ${u}</div></div><span class="sp"></span>
  <div class="tools" style="margin:0">
  ${b==='P'?`<div class="seg plsel">${['San Pedro Sula','Tegucigalpa','Ambas'].map(z=>`<button class="${z===pl?'on':''}" onclick="S.invPl='${z}';render()">${z==='San Pedro Sula'?'SPS':z==='Tegucigalpa'?'TGU':'Ambas'}</button>`).join('')}</div>`:''}
  <div class="seg rperb">${Object.entries(RESP).map(([kk,v])=>`<button class="${kk===k?'on':''}" data-p="${kk}">${v}</button>`).join('')}</div>
  ${k==='pers'?`<input type="date" id="zD1" value="${iso(fd(d1))}"><input type="date" id="zD2" value="${iso(fd(d2))}">`:''}
  <button class="btn sec sm" id="zX">Excel</button><button class="btn dk sm" id="zF">PDF</button></div></div>
 <div class="rks dsh" style="--n:${cap?7:6}">${kp('Unidades vendidas',fmt(vq),`L ${fmt(Math.round(vl))} sin ISV (SAP) · <u>ver detalle</u>`,'vd clic')}${kp('Entregado',fmt(eq),`${fmt(eb.size)} boleta${eb.size===1?'':'s'} de SAP · <u>ver detalle</u>`,'ok ed clic')}${kp('Stock total',fmt(st.tot),'en patio + en curado')}${kp('Comprometido sin entregar',fmt(st.comp),'vendido y programado por entregar','pe')}${kp('Stock disponible',fmt(st.lib),'stock total − comprometido',st.lib<0?'al':'ok')}${kMin}${kOcu}</div>
 <div class="card"><div class="tools" style="margin:0 0 8px"><h3 style="margin:0">Stock por producto <small>corte actual · no depende del período${b==='P'?' · '+(pl==='Ambas'?'ambas plantas':esc(pl)):''}</small></h3></div>
  <div class="tsc"><table class="invt stk dsh">${COLG(6)}<thead><tr><th>Producto</th>${STK_COLS}</tr></thead><tbody>
  ${pri.map(i=>`<tr><td><b>${esc(i.p)}</b></td>${celdasStock(i)}</tr>`).join('')||'<tr><td colspan="7" class="empty">Sin productos.</td></tr>'}
  ${seg.length?`<tr class="sep"><td colspan="7">Segunda · vendible a menor precio</td></tr>`+seg.map(i=>`<tr><td><b>${esc(i.p)}</b></td>${celdasStock(i,1)}</tr>`).join(''):''}</tbody></table></div></div>
 ${rendHtml(REND,u)}
 ${ant.length?`<div class="rant">⚠ Además hay <b>${fmt(ant.reduce((s,x)=>s+saldo(x),0))} ${u}</b> pendientes de <b>${ant.length} despacho${ant.length>1?'s':''}</b> programados antes del ${fd(d1)} que no se han entregado. <a href="#" id="zAnt">Verlos</a></div>`:''}
 <p class="muted" style="font-size:11px">Vendido = lo facturado en SAP en el período (facturas menos notas de crédito)${D.sapHora?' · SAP actualizado '+esc(D.sapHora.split(' · ')[0]):''}. Los demás indicadores son el corte actual (no dependen del período) y suman la tabla de abajo.${cap?` <b>Ocupación del patio</b> = stock total ÷ ${fmt(cap)} ${u} que caben en el patio (verde hasta 80 %, ámbar hasta 95 %, rojo desde 95 %).`:''} <b>Stock total</b> = en patio + en curado; <b>Stock disponible</b> = stock total − comprometido (vendido y programado pendiente de entregar). El detalle de movimientos está en Inventario.</p>`;
 document.querySelectorAll('.rperb [data-p]').forEach(x=>x.onclick=()=>{S.resP=x.dataset.p;if(x.dataset.p==='pers'&&!S.resD1){S.resD1=iso(fd(d1));S.resD2=iso(fd(d2))}render()});
 ['#zD1','#zD2'].forEach((id,n)=>{if($(id))$(id).onchange=e=>{S[n?'resD2':'resD1']=e.target.value;render()}});
 if($('#zAnt'))$('#zAnt').onclick=e=>{e.preventDefault();const f=ant.map(x=>pd(x.f)).sort((a,b)=>a-b)[0];S.resP='pers';S.resD1=iso(fd(f));const y=new Date(d1);y.setDate(y.getDate()-1);S.resD2=iso(fd(y));render()};
 const kv=$('.rk.vd.clic');if(kv){kv.title='Ver cómo se compone lo facturado en SAP';kv.onclick=()=>vendDetalle(V,d1,d2,plF)}
 const ke=$('.rk.ed.clic');if(ke){ke.title='Ver qué se entregó: cliente, producto, boleta';ke.onclick=()=>entDetalle(d1,d2,plF)}
 const tit='Dashboard de despachos · '+BIZ[b].n+(b==='P'?' · '+pl:'');
 $('#zX').onclick=()=>{if(!window.XLSX){toast('No se pudo cargar el generador de Excel');return}const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet([{Indicador:'Unidades vendidas (período)',Valor:vq},{Indicador:'Entregado (período)',Valor:eq},{Indicador:'Stock total',Valor:st.tot},{Indicador:'Comprometido sin entregar',Valor:st.comp},{Indicador:'Stock disponible',Valor:st.lib},{Indicador:'Stock mínimo cubierto',Valor:conMin.length?cub.length+' de '+conMin.length:'—'}].concat(cap?[{Indicador:'Ocupación del patio',Valor:Math.round(ocu*100)+' % ('+st.tot+' de '+cap+')'}]:[])),'Indicadores');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.table_to_sheet($('.stk'),{raw:false}),'Stock');XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rendFilas(REND)),'Rendimiento');XLSX.writeFile(wb,'Despachos_Dashboard_'+BIZ[b].n+'_'+iso(TODAY)+'.xlsx')};
 $('#zF').onclick=()=>printDoc(tit,'Indicadores del '+fd(d1)+' al '+fd(d2)+' · stock al '+fechaLarga(),`<style>${GCSS}${RCSS}.dn{color:#D64534}.muted{color:#6b6c68}</style>${$('.rks').outerHTML}<table class="invt stk">${$('.stk').innerHTML}</table>${$('.rnd')?$('.rnd').outerHTML:''}`,1)}
const RCSS=`.rks{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin:0 0 12px}.rk{background:var(--card,#fff);border:1px solid var(--bd,#ddd);border-radius:12px;padding:10px 12px;border-left:5px solid var(--gris,#A0A19F)}
.rk span{font-size:11.5px;color:var(--mut,#6b6c68);display:block}.rk b{font-size:21px;display:block;margin:2px 0}.rk small{font-size:11px;color:var(--mut,#6b6c68)}.rk.ok{border-left-color:#2E9B57}.rk.vd{border-left-color:#F9D600}.rk.pe{border-left-color:#2F6FB5}.rk.al{border-left-color:#D64534}.rk.wa{border-left-color:#F49A29}.rk.al b{color:#D64534}.rk.wa b{color:#c46a00}.okbar{height:6px;border-radius:4px;background:var(--bd,#ddd);margin-top:6px;overflow:hidden}.okbar i{display:block;height:100%;background:#2E9B57}.rk.wa .okbar i{background:#F49A29}.rk.al .okbar i{background:#D64534}.rks.dsh .rk{padding:12px 14px}.rk.clic{cursor:pointer;transition:box-shadow .15s,transform .15s}.rk.clic:hover{box-shadow:0 4px 14px #0002;transform:translateY(-1px)}.rk.clic u{color:var(--info,#3A6EA5);text-decoration:none;font-weight:600}.vdt td,.vdt th{padding:7px 9px}.plsel button{font-weight:700}#vdM button{white-space:nowrap}.vdt tfoot td{border-top:2px solid var(--bd,#ddd);background:var(--soft,#F4F4F1);position:sticky;bottom:0}.vdt tr.nc td{color:#D64534}.vdt tbody tr:hover td{background:#FFF6C2}body.dark .vdt tbody tr:hover td{background:#4a4320}.rks.dsh .rk span{font-size:12.5px;font-weight:700;color:var(--tx,#1d1e1a);text-transform:uppercase;letter-spacing:.3px}.rks.dsh .rk b{font-size:24px;margin:4px 0 3px}.rks.dsh .rk small{display:block;font-size:12.5px;line-height:1.35;color:var(--tx,#1d1e1a);opacity:.75;white-space:normal}
.tsc{overflow:auto;max-height:calc(100vh - 150px)}.tsc th{position:sticky;top:0;z-index:3;background:var(--card,#fff);box-shadow:inset 0 -1px 0 var(--bd,#ddd)}
.invt td small{display:block;font-size:10.5px;color:var(--mut,#6b6c68)}.stk{table-layout:fixed;width:100%;min-width:760px}.stk th{white-space:normal;vertical-align:bottom;line-height:1.25}.stk .pill{white-space:nowrap}.stk th:first-child,.stk th:last-child,.stk.pri th:nth-last-child(2){width:auto}.stk th:not(.num):not(:first-child),.stk td:not(.num):not(:first-child){padding-left:14px}.stk.det th:first-child{width:14%}
.stk thead th{font-size:11.5px;font-weight:700;color:var(--tx,#1d1e1a);text-transform:uppercase;letter-spacing:.4px;background:var(--soft,#F4F4F1)!important;box-shadow:inset 0 -2px 0 var(--biz,#F9D600)!important;padding-top:10px;padding-bottom:10px}
.stk tbody tr:not(.sep){transition:background .12s}.stk tbody tr:not(.sep):hover td{background:#FFF6C2}body.dark .stk tbody tr:not(.sep):hover td{background:#4a4320}.stk tbody tr:not(.sep):hover td:first-child{box-shadow:inset 4px 0 0 var(--biz,#F9D600)}
.stk.dsh small{display:none!important}.stk.dsh .pill{line-height:1.3}.stk.dsh td{height:40px;padding-top:4px;padding-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}.stk.dsh td:first-child{white-space:normal}.stk td,.stk th{padding:7px 10px}.stk tr.sep td{background:var(--soft,#F4F4F1);font-weight:700;font-size:11px;letter-spacing:.5px;text-transform:uppercase;color:var(--mut,#6b6c68);padding:6px 10px}
.invt{table-layout:fixed;width:100%;min-width:820px}.invt th{white-space:normal;vertical-align:bottom;line-height:1.25}.invt .pill{white-space:nowrap}.invt th:last-child{width:12%}.invt.pri th:nth-last-child(2){width:9%}.invt th:first-child{width:24%}.invt th:not(.num):not(:first-child),.invt td:not(.num):not(:first-child){padding-left:22px}.invt .num{padding-right:10px}.invt.det{min-width:1250px}.invt.det th:first-child{width:16%}.invt.det th{font-size:10px;overflow-wrap:anywhere}
.rtab{width:100%;border-collapse:collapse;font-size:12px}.card .rtab th{position:sticky;top:0;background:var(--card,#fff)}.rtab .num{text-align:right}.rtab tr.rcli td{border-top:1px solid var(--bd,#ddd);padding-top:9px;padding-bottom:9px}.rtab tr.rcli td small{display:block;color:var(--mut,#6b6c68);font-size:10.5px}
.rtab tr.rsub td{border-bottom:0;padding-top:3px;padding-bottom:3px;font-size:11.5px;color:var(--mut,#6b6c68)}.rtab tbody.rgrp{break-inside:avoid;page-break-inside:avoid}
.rav{display:flex;align-items:center;gap:6px;min-width:110px}.rav .gtrack{flex:1}.rav span{font-size:11px;min-width:34px;text-align:right}
.rpill{font-size:10.5px;font-weight:600;padding:2px 8px;border-radius:10px;white-space:nowrap}.r-a{background:#FBDCD8;color:#a3271a}.r-s{background:#FFE9C7;color:#8a5600}.r-p{background:#E3ECF7;color:#2f5d8f}.r-c{background:#DDF2E4;color:#237a44}.r-x{background:#E9E9E4;color:#555}
.rtab tr.rexp{cursor:pointer}.rtab tr.rexp:hover td{background:var(--hov,#fafaf6)}.rver{color:var(--info,#3A6EA5);font-weight:600;white-space:nowrap}.rcar{display:inline-block;width:14px;transition:transform .15s}tr.abierto .rcar{transform:rotate(90deg)}
.rtab tr.rsub td{background:var(--soft,#F4F4F1)}.rtab tr.rsub[hidden]{display:none}
.rper{font-size:12.5px;color:var(--mut,#6b6c68);margin-top:2px}.rper b{color:var(--tx,#1d1e1a)}.rperb button{padding:7px 10px;font-size:12px;white-space:nowrap}
.rant{background:#FFF4E2;border:1px solid #F4D7A6;color:#7a4b00;border-radius:10px;padding:9px 12px;font-size:12.5px;margin:12px 0}.rant a{font-weight:600}
.rhead{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}
.rhead .tools{max-width:100%;flex-wrap:wrap}.rperb{max-width:100%;overflow-x:auto}.rks.dsh{grid-template-columns:repeat(var(--n,5),minmax(0,1fr))}.rks.dsh .rk{min-width:0}.rks.dsh .rk span{white-space:normal}
@media(max-width:900px){.rks,.rks.dsh{grid-template-columns:1fr 1fr}}`;

const SECS=[
 {k:'res',n:'Dashboard',i:'◎',r:['ADMIN','PROGRAMADOR','CONSULTA','DESPACHO','CALIDAD']}, /* 30-nov: todos los roles ven el Dashboard */
 {k:'tab',n:'Tablero',i:'▦',r:['ADMIN','PROGRAMADOR','CONSULTA','DESPACHO','CALIDAD']},
 {k:'prog',n:'Programación',i:'🗓',r:['ADMIN','PROGRAMADOR']},
 {k:'sal',n:'Solicitudes',i:'↺',r:['ADMIN','PROGRAMADOR'],badge:()=>pendSol().length+pendReq().length+AUT[S.biz].length},
 {k:'cal',n:'Calidad',i:'✔',r:['ADMIN','CALIDAD'],only:'P',badge:()=>recs().filter(x=>miPlCal(x)&&pd(x.f)<=pd(TODAY)&&(x.st==='prog'||x.st==='par')&&x.req!=='pend'&&x.req!=='rech'&&needsCal(x)).length+calPost().length},
 {k:'eje',n:'Despachos',i:'🚚',r:['ADMIN','PROGRAMADOR','DESPACHO','CONSULTA'],badge:()=>S.user.rol==='CONSULTA'?0:recs().filter(x=>x.f===TODAY&&saldo(x)>0&&x.st!=='no'&&x.req!=='pend').length},
 {k:'rev',n:'Revisar SAP',i:'⚑',r:['ADMIN','PROGRAMADOR'],cond:()=>!!D.bolDesde||revPend().length>0,badge:()=>revPendAcc().length}, /* 5-dic: diferencias con las boletas de SAP, ya corregidas */
 {k:'ped',n:'Pedidos',i:'⧉',r:['ADMIN','PROGRAMADOR','CONSULTA','DESPACHO'],cond:()=>S.user.rol!=='DESPACHO'||!!(D.pedPuede||{})[S.biz]},
 {k:'inv',n:'Inventario',i:'▤',r:['ADMIN','PROGRAMADOR','CONSULTA','DESPACHO'],cond:()=>(S.user.rol!=='CONSULTA'||verInventario())&&(S.user.rol!=='DESPACHO'||S.biz==='P')},
 {k:'ncq',n:'Salidas de Calidad',i:'⇄',r:['ADMIN','PROGRAMADOR','DESPACHO'],only:'B',menu:1},
 {k:'rep',n:'Reportes',i:'⬇',r:['ADMIN','PROGRAMADOR','CONSULTA'],menu:1},
 {k:'bd',n:'Bases de datos',i:'🔒',r:['ADMIN','PROGRAMADOR'],menu:1}];
let S={user:{u:SES&&SES.u,n:SES&&SES.nombre,rol:SES&&SES.ruta&&SES.ruta.rol,biz:(SES&&SES.ruta&&SES.ruta.negocios)||['B']},biz:'B',sec:'tab',date:TODAY,ejeTab:'hoy',bdTab:'cli',repT:'cumF'};
{const b=store.get(RBIZ);S.biz=S.user.biz.includes(b)?b:S.user.biz[0];S.sec=store.get(RSEC)||({DESPACHO:'eje',CALIDAD:'cal',CONSULTA:'res'}[S.user.rol]||'tab')}

/* ---------- datos ---------- */
const recs=(b=S.biz)=>b==='B'?D.B:D.P;
const saldo=x=>Math.max(0,x.cant-x.ent);
const needsCal=x=>S.biz==='P'&&!x.cal&&x.st!=='no'&&saldo(x)>0;
const pendSol=()=>recs().filter(x=>x.sol&&saldo(x)>0);
const pendReq=()=>recs().filter(x=>x.req==='pend');
const caps=()=>S.biz==='B'?D.capB:D.capP;
const prods=()=>{const p=S.biz==='B'?D.prodB:D.prodP;return p.length?p:caps().map(c=>c.p)};
const EQT=()=>S.biz==='B'?['Camión plataforma','Rastra 2 ejes','Rastra 3 ejes']:['Camión plataforma','Rastra'];
function capOf(prod,eqT){const c=caps().find(c=>c.p===prod);if(!c)return null;return {'Camión plataforma':c.cam,'Rastra':c.ras,'Rastra 2 ejes':c.r2,'Rastra 3 ejes':c.r3}[eqT]||null}
function viajes(x){const c=capOf(x.prod,x.eqT||'Camión plataforma')||capOf(x.prod,S.biz==='B'?'Rastra 2 ejes':'Rastra')||10;return Math.ceil(x.cant/c)}
function cap(){return S.biz==='B'?(+CFG.capB||28000):(+CFG.capP||6)}
function carga(f,pl){const r=recs().filter(x=>x.f===f&&(!pl||S.biz!=='P'||x.pl===pl));return S.biz==='B'?r.reduce((s,x)=>s+x.cant,0):r.reduce((s,x)=>s+viajes(x),0)}
const satCol=r=>r===0?'var(--soft)':r>1?'#D64534':r>.85?'#F49A29':'#2E9B57';
function stInfo(x){
 if(x.st==='ent')return[x.cerr?'Saldo cerrado':'Entregado','s-ent','ent'];
 if(x.st==='no')return['No realizado','s-no','no'];
 if(x.cal&&!x.cal.ok)return['Rechazado por calidad','s-rech','no'];
 if(x.st==='par')return['Parcial · saldo '+fmt(saldo(x)),'s-par','par'];
 if(S.biz==='P'&&!x.cal)return['Espera calidad','s-cal','cal'];
 if(S.biz==='P')return['Liberado por calidad','s-lib','lib'];
 return['Pendiente','s-prog','prog']}
const st=x=>{const i=stInfo(x);return `<span class="st ${i[1]}">${i[0]}</span>`};
/* 8-dic: en Prefabricados cada despacho muestra de qué planta sale (SPS / TGU) */
const plTag=x=>S.biz==='P'?`<span class="tag" style="font-weight:700;${x.pl==='Tegucigalpa'?'background:#3A6EA51A;color:#3A6EA5;border-color:#3A6EA555':''}">${x.pl==='Tegucigalpa'?'TGU':'SPS'}</span> `:'';
const trTxt=x=>plTag(x)+(x.tr==='P'?`<span class="tag pl">Platino${x.eqT?' · '+x.eqT:''}</span>`:'<span class="tag">Transporte del cliente</span>');
/* Libre para entregar en «hasta»: disponible + lo que termina de curar hasta esa fecha − todo lo comprometido. En Prefabricados, por planta. */
function invLibre(prod,hasta,pl){if(S.biz==='P'){pl=pl||D.miPl||'San Pedro Sula';if(!(D.conteosP||{})[pl])return Infinity}else if(!D.conteo[S.biz])return Infinity;
 const i=invDe(prod,pl);if(!i)return Infinity;const h=iso(hasta);let cura=0;Object.entries(i.curLib||{}).forEach(([d,q])=>{if(d<=h)cura+=q});
 return i.disp+cura-compProx(prod,pl)}


/* ---------- selector de producto agrupado + interruptor «De segunda» (17-nov) ---------- */
const TAPA_DE={'Caja domiciliaria':'Tapadera para caja domiciliaria','Caja de registro':'Tapadera para caja de registro','Casquete':'Tapadera para casquete'};
function grupoProd(p){if(S.biz==='B')return /^adoqu/i.test(p)?'Adoquines':'Bloques';
 return /^tuber/i.test(p)?'Tubería TCR':/^(caja|casquete|tapadera)/i.test(p)?'Cajas, casquetes y tapas':/^(barrera|quiebra)/i.test(p)?'Barreras y quiebrapatas':'Postes, topes y losetas'}
function prodSel(id,sel){const ps=prods(),bases=[...new Set(ps.map(baseDe))],b0=baseDe(sel||''),g={};
 bases.forEach(p=>{const k=grupoProd(p);(g[k]=g[k]||[]).push(p)});
 return `<select id="${id}">${Object.entries(g).map(([k,l])=>`<optgroup label="${esc(k)}">${l.map(p=>`<option ${p===b0?'selected':''}>${esc(p)}</option>`).join('')}</optgroup>`).join('')}</select>
 <label class="segsw" id="${id}SegL"><input type="checkbox" id="${id}Seg" ${esSeg(sel||'')?'checked':''}> <span>De segunda</span></label>`}
function prodVal(id){const b=$('#'+id).value,seg=$('#'+id+'Seg');return seg&&seg.checked&&prods().includes(b+SEGS)?b+SEGS:b}
function prodSegSync(id){const b=$('#'+id).value,ok=prods().includes(b+SEGS),c=$('#'+id+'Seg');if(!c)return;c.disabled=!ok;if(!ok)c.checked=false;$('#'+id+'SegL').style.opacity=ok?1:.45}
function tapaBox(id){return `<div id="${id}TapaB" style="display:none"><label class="segsw" style="margin-top:6px"><input type="checkbox" id="${id}Tapa" checked> <span id="${id}TapaT"></span></label></div>`}
function tapaSync(id){const b=baseDe(prodVal(id)),t=TAPA_DE[b];$('#'+id+'TapaB').style.display=t&&S.biz==='P'?'':'none';if(t)$('#'+id+'TapaT').innerHTML=`Con su tapa <span class="muted">(${esc(t)}, misma cantidad)</span>`}
const tapaDe=id=>{const t=TAPA_DE[baseDe(prodVal(id))];return S.biz==='P'&&t&&$('#'+id+'Tapa')&&$('#'+id+'Tapa').checked?t:''};
const plantaSel=(id,sel)=>S.biz!=='P'?'':`<div class="fld"><label>Planta</label><select id="${id}">${PLANTAS.map(k=>`<option ${k===(sel||D.miPl||'San Pedro Sula')?'selected':''}>${k}</option>`).join('')}</select></div>`;
const plantaVal=id=>S.biz==='P'?($('#'+id)?$('#'+id).value:(D.miPl||'San Pedro Sula')):'';
document.head.insertAdjacentHTML('beforeend','<style>.segsw,.fld label.segsw{display:inline-flex;align-items:center;gap:6px;margin:6px 14px 0 0;font-size:12.5px;font-weight:500;cursor:pointer;user-select:none;text-transform:none;letter-spacing:0}.segsw input{width:18px;height:18px;accent-color:#12130F}</style>');
/* ---------- equipos en taller ---------- */
const enTaller=e=>/taller/i.test(e.e||'');
const BIT=[];
const eqTipo=e=>e.t==='Rastra'&&S.biz==='B'?'Rastra '+(e.ejes||2)+' ejes':e.t;
function eqOpts(tipo,sel){const base=tipo?tipo.split(' ')[0]:'';return D.eqs.filter(e=>!base||e.t.split(' ')[0]===base).sort((a,b)=>(eqTipo(b)===tipo)-(eqTipo(a)===tipo)).map(e=>`<option value="${e.c}" ${e.c===sel?'selected':''}>${e.c} · ${eqTipo(e)} · ${e.m||'sin motorista'}${enTaller(e)?' · ⚠ en taller':''}</option>`).join('')}
function wireEq(selId,warnId,onOk){const s=$('#'+selId);s.dataset.ok='1';
 const chk=()=>{const e=D.eqs.find(q=>q.c===s.value);const w=$('#'+warnId);
  if(e&&enTaller(e)){s.dataset.ok='';w.innerHTML=`<div class="check wa">⚠ <b>${e.c} figura «${e.e}» en el configurador.</b> ¿Ya está habilitado?<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm" id="${warnId}Y">Sí, ya está habilitado · usarlo</button><button type="button" class="btn sec sm" id="${warnId}N">Elegir otro equipo</button></div></div>`;
   $('#'+warnId+'Y').onclick=()=>{e.e='Activa';s.dataset.ok='1';s.dataset.hab='1';
    w.innerHTML=`<div class="check ok">✔ <b>${e.c}</b> quedará habilitado en el configurador al guardar${S.user.rol==='DESPACHO'?' y se avisará a Fernando Murillo':''}.</div>`;
    s.innerHTML='<option value="">— Selecciona —</option>'+eqOpts(s.dataset.tipo,e.c);onOk&&onOk(e)};
   $('#'+warnId+'N').onclick=()=>{s.value='';w.innerHTML='';s.dataset.ok='1';s.focus()}}
  else{w.innerHTML='';s.dataset.ok='1';if(e&&onOk)onOk(e)}};
 s.onchange=chk;if(s.value)chk()}
async function togAse(i){const a=ASES[i];if(await guardar('ruta_catalogo',{tabla:'asesor',rec:{n:a.n,act:!a.act}},a.n+(a.act?' desactivado':' activado')))render()}
async function nuevoAsesor(){const n=(prompt('Nombre del asesor')||'').trim();if(n&&await guardar('ruta_catalogo',{tabla:'asesor',rec:{n,act:true}},'Asesor agregado: '+esc(n)))render()}
async function setEjes(c,v){if(await guardar('ruta_catalogo',{tabla:'equipo',rec:{c,ejes:+v}},c+': rastra de '+v+' ejes'))render()}
async function setDni(c,v){if(await guardar('ruta_catalogo',{tabla:'equipo',rec:{c,dni:v.trim()}},c+': DNI guardado'))render()}
async function toggleTaller(c){const e=D.eqs.find(q=>q.c===c);const n=enTaller(e)?'Activa':'Activa/Taller';if(await guardar('ruta_catalogo',{tabla:'equipo',rec:{c,e:n}},`${c}: ${n==='Activa'?'habilitado':'marcado en taller'}`))render()}

/* ---------- shell ---------- */
/* Inventario para usuarios de consulta: solo gerencia (William Hall y Samuel Hall). Para agregar a alguien, sumar su usuario aquí. */
const INV_CONSULTA=['whall','shall'];
const verInventario=()=>INV_CONSULTA.includes(String(SES&&SES.u||'').toLowerCase());
function allowed(){return SECS.filter(s=>s.r.includes(S.user.rol)&&(!s.only||s.only===S.biz)&&(!s.cond||s.cond()))}
function renderShell(){
 document.documentElement.style.setProperty('--biz',BIZ[S.biz].c==='#F2F2EE'?'#A0A19F':BIZ[S.biz].c);
 const multi=S.user.biz.length>1;
 $('#sBiz').className='bchip '+S.biz;$('#sBiz').innerHTML='● '+BIZ[S.biz].n+(multi?' ▾':'');
 $('#bizdd').innerHTML=[['B','Bloques','#F9D600',S.user.biz.includes('B')],['P','Prefabricados','#12130F',S.user.biz.includes('P')],['T','Trituración','#F49A29',0],['C','Concreto','#A0A19F',0]].filter(b=>b[3]||b[0]==='T'||b[0]==='C').map(b=>`<div class="${b[3]?'':'dis'} ${S.biz===b[0]?'on':''}" ${b[3]?`data-biz="${b[0]}"`:''}><span class="dot" style="background:${b[2]}"></span>${b[1]}${b[3]?(S.biz===b[0]?' ✓':''):'<span class="pro">Próximamente</span>'}</div>`).join('');
 $('#sBiz').onclick=e=>{e.stopPropagation();if(multi)$('#bizdd').classList.toggle('on')};
 document.querySelectorAll('#bizdd [data-biz]').forEach(e=>e.onclick=()=>{S.biz=e.dataset.biz;store.set(RBIZ,S.biz);$('#bizdd').classList.remove('on');if(!allowed().find(s=>s.k===S.sec))S.sec=allowed()[0].k;render()});
 $('#nav').innerHTML=allowed().filter(s=>!enMenu(s)).map(s=>{const b=s.badge?s.badge():0;return `<button class="${S.sec===s.k?'on':''}" data-sec="${s.k}">${s.n}${b?`<span class="bd">${b}</span>`:''}</button>`}).join('');
 document.querySelectorAll('#nav [data-sec]').forEach(e=>e.onclick=()=>{S.sec=e.dataset.sec;store.set(RSEC,S.sec);render()});
 const on=$('#nav .on');if(on)on.scrollIntoView({block:'nearest',inline:'nearest'});
 menuShell();
}
/* 25-nov: «DESPACHOS ▾» cambia de módulo (como en Bloques) y ☰ reúne Reportes, Bases de datos, avisos, tema y cerrar sesión */
const MODS=()=>[{id:'bloques',n:'Bloques',d:'Producción',c:'#F9D600',ok:!!(SES&&SES.rol),go:()=>{store.set('dc_plataforma_modulo','bloques');location.href='./'}},
 {id:'ruta',n:'Despachos',d:'Está aquí',c:'#F49A29',ok:true,on:true},
 {id:'prefabricados',n:'Prefabricados',d:'Producción',c:'#12130F',ok:!!(SES&&SES.negocios&&SES.negocios.prefabricados),go:()=>{location.href='prefabricados.html'}},
 {id:'trituracion',n:'Trituración',d:'Producción',c:'#F49A29',ok:!!(SES&&SES.negocios&&SES.negocios.trituracion),go:()=>{location.href='trituracion.html'}},{id:'concreto',n:'Concreto',d:'Producción',c:'#A0A19F',ok:!!(SES&&SES.negocios&&SES.negocios.concreto),go:()=>{location.href='concreto.html'}}].filter(m=>m.ok||m.px);
/* Salidas de Calidad queda en la barra para el despachador (Jordi), que la usa a diario */
const enMenu=s=>!!s.menu&&!(s.k==='ncq'&&S.user.rol==='DESPACHO');
function menuShell(){const M=MODS();
 $('#moddd').innerHTML=M.map((m,i)=>`<div class="${m.px?'dis':''} ${m.on?'on':''}" data-m="${i}"><span class="dot" style="background:${m.c}"></span>${m.n}${m.px?'<span class="pro">Próximamente</span>':m.d?`<small>${m.d}</small>`:''}</div>`).join('');
 $('#bMod').onclick=e=>{e.stopPropagation();$('#bizdd').classList.remove('on');$('#moddd').classList.toggle('on')};
 document.querySelectorAll('#moddd [data-m]').forEach(e=>e.onclick=()=>{const m=M[+e.dataset.m];$('#moddd').classList.remove('on');if(m.go){if(COLA.length&&!confirm('Aún se está guardando. ¿Salir de todas formas?'))return;m.go()}});
 const dark=document.body.classList.contains('dark'),pOn=pushActivo(),mn=allowed().filter(enMenu);
 $('#mnu').innerHTML=`<div class="who" style="display:flex;align-items:flex-start;gap:10px"><div><b>${esc(S.user.n)}</b><span>${esc(ROLN[S.user.rol]||S.user.rol||'')}</span></div><button class="mx" onclick="menu(0)" aria-label="Cerrar menú">×</button></div>
 ${mn.length?'<h6>Más secciones</h6>'+mn.map(s=>{const b=s.badge?s.badge():0;return `<button class="mi ${S.sec===s.k?'on':''}" data-sec="${s.k}"><span>${s.i}</span><span>${s.n}</span>${b?`<span class="st">${b}</span>`:''}</button>`}).join(''):''}
 <h6>Ajustes</h6>
 <button class="mi" id="mPush"><span>🔔</span><span>Notificaciones</span><span class="st">${pOn?'Activadas':'Activar'}</span></button>
 <button class="mi" id="mThm" role="switch" aria-checked="${dark}"><span>☾</span><span>Modo oscuro</span><span class="sw ${dark?'on':''}"></span></button>
 <div class="sep"></div>
 <button class="mi out" id="mOut"><span>⎋</span><span>Cerrar sesión</span></button>
 <div class="mf">Duracreto 360 · Despachos</div>`;
 document.querySelectorAll('#mnu [data-sec]').forEach(e=>e.onclick=()=>{S.sec=e.dataset.sec;store.set(RSEC,S.sec);menu(0);render()});
 $('#mPush').onclick=()=>{menu(0);panelPush()};
 $('#mThm').onclick=()=>{theme();menuShell()};
 $('#mOut').onclick=salir;
 $('#pdot').style.display=pOn?'none':'block'}
function menu(si){$('#mnu').classList.toggle('on',!!si);$('#ovl').classList.toggle('on',!!si)}
$('#bMenu').onclick=()=>menu(1);$('#ovl').onclick=()=>menu(0);
addEventListener('keydown',e=>{if(e.key==='Escape')menu(0)});
async function salir(){if(COLA.length&&!confirm('Aún se está guardando. Si cierra sesión ahora puede perderse. ¿Cerrar de todas formas?'))return;
 try{await api('logout')}catch(e){}store.del(SS);store.del(CKR);location.href='./'}
document.addEventListener('click',()=>{$('#bizdd').classList.remove('on');$('#moddd').classList.remove('on')});
function closeMenu(){}
function theme(x){if(x===undefined){x=!document.body.classList.contains('dark');store.set(THM,x?'dark':'light')}document.body.classList.toggle('dark',x);document.documentElement.dataset.theme=x?'dark':'light'}
{const t=store.get(THM);theme(t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches)}

/* Actualización automática (cada 2 min): trae datos nuevos sin perder filtros, fechas ni búsquedas de la pantalla.
   Si la persona está escribiendo o eligiendo algo, espera a la siguiente vuelta. */
/* Redibuja la sección actual conservando lo escrito en filtros y la posición (refresco en segundo plano) */
function refrescarVista(){const ae=document.activeElement;if(ae&&$('#main').contains(ae)&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName))return;
 const snap=[...document.querySelectorAll('#main input[id],#main select[id]')].map(e=>[e.id,e.value]),y=window.scrollY,sec=S.sec;render();
 if(S.sec===sec){snap.forEach(([id,v])=>{const e=document.getElementById(id);if(e&&e.value!==v&&e.type!=='file'){e.value=v;e.dispatchEvent(new Event('change'));e.dispatchEvent(new Event('input'))}});window.scrollTo(0,y)}}
let refrescando=false;
async function refrescoFondo(){if(refrescando)return;refrescando=true;refPend=false;$('#bReload').classList.add('spin');
 try{const {resto}=await cargarTodo(true);if(!$('#mod').classList.contains('on'))refrescarVista();await resto;if(!$('#mod').classList.contains('on'))refrescarVista()}
 catch(e){}finally{refrescando=false;estadoCola();if(refPend&&!COLA.length)refrescoFondo()}}
async function reload(silencio){if(silencio)return refrescoFondo();
 const ae=document.activeElement;if(silencio&&ae&&$('#main').contains(ae)&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName))return;
 const snap=[...document.querySelectorAll('#main input[id],#main select[id]')].map(e=>[e.id,e.value]),y=window.scrollY,sec=S.sec;
 if(!silencio)$('#main').style.opacity=.3;
 try{await cargarTodo();if(!$('#mod').classList.contains('on')){render();
   if(S.sec===sec){snap.forEach(([id,v])=>{const e=document.getElementById(id);if(e&&e.value!==v&&e.type!=='file'){e.value=v;e.dispatchEvent(new Event('change'));e.dispatchEvent(new Event('input'))}});window.scrollTo(0,y)}}
  if(!silencio)toast('Datos actualizados · '+nowHM())}
 catch(e){if(!silencio)toast('✖ '+esc(e.message))}finally{$('#main').style.opacity=1}}
/* Botón ⟳: recarga la app completa (datos y versión nueva), como en Duracreto 360. Antes recibía el evento como «silencio» y no se notaba. */
let refAviso=0;
$('#bReload').onclick=()=>{if($('#mod').classList.contains('on')&&Date.now()-refAviso>4000){refAviso=Date.now();toast('Toque otra vez para actualizar. Se perderá lo que lleva escrito en la ventana abierta.');return}
 $('#bReload').classList.add('spin');$('#main').style.opacity=.3;setTimeout(()=>location.reload(),150)};
function render(){if(!allowed().find(s=>s.k===S.sec))S.sec=allowed()[0].k;renderShell();const f={res:vRes,tab:vTab,prog:vProg,sal:vSal,cal:vCal,eje:vEje,inv:vInv,ped:vPed,rev:vRev,ncq:vNcq,rep:vRep,bd:vBd}[S.sec];$('#main').innerHTML='';f();window.scrollTo(0,0)}

/* ---------- modal ---------- */
function modal(title,body,wide){$('#mbox').className='mbox'+(wide?' w':'');$('#mbox').innerHTML=`<div class="mhd"><b>${title}</b><button class="x" onclick="closeModal()">✕</button></div><div class="mbd">${body}</div>`;$('#mod').classList.add('on')}
function closeModal(){$('#mod').classList.remove('on')}
$('#mod').onclick=e=>{if(e.target.id==='mod')closeModal()};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});

/* ========== TABLERO ========== */
/* 14-dic (Diego): cumplimiento del programa de un día = entregado ÷ programado de los despachos de ese día (lo entregado de más no suma).
   No cuentan las solicitudes pendientes o rechazadas ni lo que SAP registró sin programar. Verde ≥ 95 %, ámbar ≥ 80 %, rojo < 80 %. */
function cumpDia(k){const r=recs().filter(x=>x.f===k&&x.req!=='pend'&&x.req!=='rech'&&x.org!=='Sin programar · SAP'),p=r.reduce((s,x)=>s+x.cant,0);
 if(!p)return null;const e=r.reduce((s,x)=>s+Math.min(x.ent,x.cant),0),v=e/p;return {p,e,v,col:v>=.95?'#2E9B57':v>=.8?'#E08A00':'#D64534'}}
function calendarHTML(sel,onclickFn){
 const d=pd(sel),first=new Date(d.getFullYear(),d.getMonth(),1);let start=new Date(first);start.setDate(1-((first.getDay()+6)%7));
 let h=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(x=>`<div class="h">${x}</div>`).join('');
 for(let i=0;i<42;i++){const c=new Date(start);c.setDate(start.getDate()+i);const k=fd(c);const r=recs().filter(x=>x.f===k);const q=carga(k),rt=q/cap();
  const cu=pd(k)<=pd(TODAY)?cumpDia(k):null;
  h+=`<div class="cell ${c.getMonth()!==d.getMonth()?'out':''} ${k===sel?'sel':''} ${k===TODAY?'today':''}" onclick="${onclickFn}('${k}')"><span class="n">${c.getDate()}</span>${cu?`<span class="cpd" style="color:${cu.col}" title="Cumplimiento del programa: ${fmt(cu.e)} de ${fmt(cu.p)}${k===TODAY?' (el día sigue en curso)':''}">${Math.round(cu.v*100)} %</span>`:''}${r.length?`<div class="q">${S.biz==='B'?fmt(q):q+' viajes'}</div><div class="m"><i style="width:${Math.min(rt,1)*100}%;background:${satCol(rt)}"></i></div>`:''}</div>`}
 return h}
function vTab(){
 const avMin=S.biz==='P'&&D.avisoMin?avisoMinHTML(D.miPl||'Ambas'):'';
 const f=S.date,r=recs().filter(x=>x.f===f).sort((a,b)=>a.h.localeCompare(b.h)),p=r.reduce((s,x)=>s+x.cant,0),e=r.reduce((s,x)=>s+x.ent,0);
 const done=r.filter(x=>x.st==='ent').length;const d=pd(f);
 $('#main').innerHTML=`${avMin}
 <div class="tools"><div class="datebar"><button class="btn sec sm" onclick="goDay(-1)">◀</button><input type="date" value="${iso(f)}" onchange="S.date=fromIso(this.value);render()"><button class="btn sec sm" onclick="goDay(1)">▶</button>${f!==TODAY?'<button class="btn sm" onclick="S.date=TODAY;render()">Hoy</button>':''}</div>
 <b style="font-size:15px;text-transform:capitalize">${largo(f)}</b><span class="sp"></span>${['ADMIN','PROGRAMADOR'].includes(S.user.rol)?'<button class="btn" onclick="formProg()">+ Nueva programación</button>':''}</div>
 <div class="grid g4" style="margin-bottom:14px">
  <div class="card kpi"><div class="l">Programado</div><div class="v">${fmt(p)}</div><div class="s">${r.length} despachos${S.biz==='P'?' · '+r.reduce((s,x)=>s+viajes(x),0)+' viajes':''}</div></div>
  <div class="card kpi"><div class="l">Entregado</div><div class="v">${fmt(e)}</div>${(c=>c?`<div class="s" style="color:${c.col};font-weight:600">${Math.round(c.v*100)} % de cumplimiento del programa</div>`:'<div class="s">Sin programa</div>')(cumpDia(f))}</div>
  <div class="card kpi"><div class="l">Pendiente del día</div><div class="v">${fmt(p-e)}</div><div class="s">${r.filter(x=>saldo(x)>0&&x.st!=='no').length} por completar</div></div>
  <div class="card kpi"><div class="l">Solicitudes de saldo</div><div class="v">${pendSol().length}</div><div class="s">${allowed().some(s=>s.k==='sal')?`<a href="#" onclick="S.sec='sal';render();return false">Definir próxima entrega ›</a>`:'Los define Fernando'}</div></div>
 </div>
 <div class="grid g2">
  <div class="card"><h3>Calendario de despachos <small>${MES[d.getMonth()]} ${d.getFullYear()} · saturación vs. capacidad (${BIZ[S.biz].capL})</small></h3>
   <div class="calg">${calendarHTML(f,'pickDay')}</div>
   <div class="legend"><span><i style="background:#2E9B57"></i>Holgado (≤ 85 %)</span><span><i style="background:#F49A29"></i>Ajustado (85–100 %)</span><span><i style="background:#D64534"></i>Saturado (> 100 %)</span><span><b style="color:#2E9B57">%</b> = cumplimiento del programa (entregado ÷ programado)</span><span>Toca un día para verlo</span></div></div>
  <div class="card"><h3>Pendientes del día <small>${done} de ${r.length} completos</small></h3>
   <div class="pbar"><i style="width:${r.length?done/r.length*100:0}%"></i></div>
   <div style="max-height:470px;overflow:auto">${r.length?r.map(x=>{const i=stInfo(x)[2];const cls=i==='ent'?'done':i==='par'?'half':i==='no'?'no':'';return `<div class="chk ${cls}" onclick="detalle('${x.id}')" style="cursor:pointer"><div class="bx">${cls==='done'?'✓':cls==='half'?'½':cls==='no'?'✕':''}</div><div class="t"><b>${x.h} · ${esc(x.cli)}</b><small>${x.prod} · ${fmt(x.cant)} ${BIZ[S.biz].u} · ${x.tr==='P'?'Platino':'Cliente'} · ${esc(x.ase)}</small></div><div style="margin-left:auto">${st(x)}</div></div>`}).join(''):'<div class="empty">Sin despachos programados.</div>'}</div></div>
 </div>
 <div class="grid g3" style="margin-top:14px">
  <div class="card"><h3>Atención <small>del día</small></h3>${alertas(f)}</div>
  <div class="card"><h3>Cumplimiento por asesor <small>del día</small></h3>${asesorBars(f)}</div>
  <div class="card"><h3>Causas de incumplimiento <small>del día</small></h3>${causas(f)}</div>
 </div>`}
function goDay(n){S.date=addD(S.date,n);render()}
function pickDay(k){S.date=k;render()}
function alertas(f){const a=[];const r=recs().filter(x=>x.f===f);
 const sol=pendSol();if(sol.length)a.push(['#D64534','↺',`${sol.length} saldo${sol.length>1?'s esperan':' espera'} nueva fecha`,'Despachos parciales: el cliente retiró una parte']);
 if(S.biz==='P'){const c=r.filter(needsCal);if(c.length)a.push(['#8a63c7','✔',`${c.length} despachos esperan validación de Calidad`,'Sin validación no se pueden despachar'])}
 const rt=carga(addD(f,1))/cap();if(rt>.85)a.push(['#F49A29','▲',`Mañana está al ${pct(rt)} de la capacidad`,'Considera mover programaciones a otro día']);
 const nr=recs().filter(x=>x.st==='no'&&pd(x.f)<pd(f)&&pd(x.f)>=pd(addD(f,-7))&&!x.rep);if(nr.length)a.push(['#D64534','✕',`${nr.length} no realizados en los últimos 7 días`,'Reprogramar o cerrar con el asesor']);
 if(!D.conteo[S.biz])a.push(['#A0A19F','▤','Inventario sin conteo inicial','Mientras no se cargue el conteo físico, la programación no se bloquea por inventario']);
 if(S.biz==='B'&&D.conteo.B){const lo=D.invB.filter(i=>i.disp<10000&&i.disp>0&&recs().some(x=>x.prod===i.p&&pd(x.f)>=pd(addD(f,-30))));lo.forEach(i=>a.push(['#F49A29','▼',`${i.p}: quedan ${fmt(i.disp)} en patio`,'Coordinar producción con planta']))}
 if(AUT[S.biz].length)a.unshift(['#F49A29','!',`${AUT[S.biz].length} despacho${AUT[S.biz].length>1?'s':''} por encima del saldo esperan autorización`,'Hasta 10 % más · ve a Solicitudes']);
 const rq=pendReq();if(rq.length)a.unshift(['#3A6EA5','＋',`${rq.length} despacho${rq.length>1?'s':''} sin programar por aprobar`,'Clientes que llegaron por pocas unidades · ve a Solicitudes']);
 return a.length?a.map(x=>`<div class="alert"><div class="ic" style="background:${x[0]}">${x[1]}</div><div><b>${x[2]}</b><span>${x[3]}</span></div></div>`).join(''):'<div class="empty">Sin alertas.</div>'}
function asesorBars(f){const r=recs().filter(x=>x.f===f);const g={};
 r.forEach(x=>{g[x.ase]=g[x.ase]||[0,0];g[x.ase][0]+=x.cant;g[x.ase][1]+=x.ent});
 const a=Object.entries(g).sort((a,b)=>b[1][0]-a[1][0]).slice(0,9);if(!a.length)return '<div class="empty">Sin datos.</div>';
 return a.map(([n,[p,e]])=>{const v=p?e/p:0;return `<div class="hbar"><span>${n}</span><div class="bar"><i style="width:${v*100}%;background:${v>=.85?'#2E9B57':v>=.7?'#F49A29':'#D64534'}"></i></div><span class="num">${pct(v)}</span></div>`}).join('')}
function causas(f){const g={};recs().filter(x=>x.f===f&&x.causa).forEach(x=>g[x.causa]=(g[x.causa]||0)+1);
 const a=Object.entries(g).sort((a,b)=>b[1]-a[1]);if(!a.length)return '<div class="empty">Sin incumplimientos.</div>';const m=a[0][1];
 return a.map(([c,n])=>`<div class="hbar" style="grid-template-columns:150px 1fr 26px"><span>${c}</span><div class="bar"><i style="width:${n/m*100}%;background:var(--tx)"></i></div><span class="num">${n}</span></div>`).join('')}
function detalle(id){if(enCurso(id))return;const x=recs().find(x=>x.id===id);
 modal(`${x.id} · ${esc(x.cli)}`,`${S.user.rol==='CALIDAD'&&x.cal?`<p><button class="btn sec sm" onclick="reciboCal('${x.id}')">Comprobante de calidad</button></p>`:''}<div class="info"><span>Fecha: <b>${x.f} ${x.h}</b></span><span>Estatus: ${st(x)}</span><span>Asesor: <b>${esc(x.ase)}</b></span><span>Producto: <b>${x.prod}</b></span><span>Programado: <b>${fmt(x.cant)}</b></span><span>Entregado: <b>${fmt(x.ent)}</b> · saldo <b>${fmt(saldo(x))}</b></span><span>Transporte: ${trTxt(x)}</span>${x.causa?`<span>Causa: <b>${esc(x.causa)}</b>${respCausa(x.causa)?` <span class="muted">(${esc(respCausa(x.causa))})</span>`:''}</span>`:''}</div>
 ${['ADMIN','PROGRAMADOR'].includes(S.user.rol)&&abierto(x)&&!esTmp(x.id)?`<p style="margin:8px 0"><button class="btn sec sm" onclick="closeModal();editarProg('${x.id}')">✎ Editar programación</button></p>`:''}
 ${['ADMIN','PROGRAMADOR'].includes(S.user.rol)&&x.ent<x.cant&&pd(x.f)<=pd(TODAY)?`<div class="fld" style="display:flex;gap:8px;align-items:end;flex-wrap:wrap"><div style="flex:1;min-width:220px"><label>Causa del incumplimiento</label><select id="dCau"><option value="">— Sin causa —</option>${(D.cau||[]).map(c=>`<option value="${esc(c.c)}" ${c.c===x.causa?'selected':''}>${esc(c.c)} · ${esc(c.r)}</option>`).join('')}${x.causa&&!(D.cau||[]).some(c=>c.c===x.causa)?`<option selected value="${esc(x.causa)}">${esc(x.causa)}</option>`:''}</select></div><button class="btn dk sm" onclick="guardarCausa('${x.id}')">Guardar causa</button></div>`:''}
 ${x.cal?`<p style="font-size:12px"><b>Calidad:</b> ${x.cal.ok?'✔ Conforme':'✕ No conforme'} · ${x.cal.u} · ${x.cal.h} · ${esc(x.cal.nota)}</p>`:''}
 ${x.entregas.length?'<table><tr><th>Hora</th><th class="num">Cant.</th><th>Equipo</th><th>Motorista</th><th>Boleta SAP</th><th>Registró</th><th></th></tr>'+x.entregas.map((e,i)=>`<tr><td>${e.h}</td><td class="num">${fmt(e.c)}</td><td>${e.eq||e.placa||'—'}</td><td>${esc(e.mot)}</td><td>${e.bol||'—'}</td><td>${esc(e.u)}</td><td style="white-space:nowrap"><button class="btn sec sm" onclick="${x.tipo==='Traslado'?'boletaTras':'recibo'}('${x.id}',${i})">${x.tipo==='Traslado'?'Boleta PDF':'Comprobante'}</button>${e.foto&&/^http/.test(e.foto)?` <a class="btn sec sm" target="_blank" href="${esc(e.foto)}">Foto</a>`:''}</td></tr>`).join('')+'</table>':'<p class="muted">Aún sin entregas registradas.</p>'}`)}

/* ========== PROGRAMACIÓN (Fernando) ========== */
function vProg(){
 $('#main').innerHTML=`<div class="tools"><button class="btn" onclick="formProg()">+ Nueva programación</button><button class="btn sec" onclick="formProg({tras:true})" title="Envío a otra planta o sucursal de Duracreto">⇄ Programar traslado</button>
 <div class="datebar"><button class="btn sec sm" onclick="goDay(-1)">◀</button><input type="date" id="pDate" value="${iso(S.date)}" onchange="S.date=fromIso(this.value);render()"><button class="btn sec sm" onclick="goDay(1)">▶</button></div>
 <select id="pAse"><option value="">Todos los asesores</option>${ASES.map(a=>`<option>${esc(a.n)}</option>`).join('')}</select>
 <input id="pTxt" placeholder="Buscar cliente…"><span class="sp"></span><button class="btn sec" onclick="reporteProg(S.date)">⬇ Reporte del día (PDF)</button></div>
 <div class="card"><h3 style="text-transform:capitalize">${largo(S.date)}<small>${BIZ[S.biz].n}</small></h3><div id="pT"></div></div>
 <p class="muted" style="font-size:11.5px">Fernando programa (cliente, asesor, producto, cantidad, fecha, hora y tipo de transporte). Motorista, equipo, boleta, notas y foto los llenan los despachadores al <b>ejecutar</b> el despacho.</p>`;
 const draw=()=>{const a=$('#pAse').value,t=$('#pTxt').value.toLowerCase();const r=recs().filter(x=>x.f===S.date&&(!a||x.ase===a)&&(!t||x.cli.toLowerCase().includes(t))).sort((a,b)=>a.h.localeCompare(b.h));
  $('#pT').innerHTML=r.length?'<div class="tsc"><table><tr><th>ID</th><th>Hora</th><th>Cliente</th><th>Asesor</th><th>Producto</th><th class="num">Programado</th><th class="num">Entregado</th><th class="num">Saldo</th><th>Transporte</th><th>Estatus</th><th></th></tr>'+r.map(x=>`<tr class="cl" onclick="detalle('${x.id}')"><td class="muted">${x.id}${x.grp?'<br><span class="tag">viaje '+x.grp+'</span>':''}</td><td>${x.h}</td><td><b>${esc(x.cli)}</b></td><td>${esc(x.ase)}</td><td>${x.prod}</td><td class="num">${fmt(x.cant)}</td><td class="num">${x.ent?fmt(x.ent):'—'}</td><td class="num">${saldo(x)?fmt(saldo(x)):'—'}</td><td>${trTxt(x)}</td><td>${st(x)}</td><td style="white-space:nowrap">${abierto(x)&&!esTmp(x.id)?`<button class="btn sec sm" title="Editar programación" onclick="event.stopPropagation();editarProg('${x.id}')">✎ Editar</button> `:''}${x.entregas.length?'':`<button class="btn sec sm" title="Eliminar programación" onclick="event.stopPropagation();eliminar('${x.id}')">🗑 Eliminar</button>`}</td></tr>`).join('')+`<tr><td colspan="5"><b>Total</b></td><td class="num"><b>${fmt(r.reduce((s,x)=>s+x.cant,0))}</b></td><td class="num"><b>${fmt(r.reduce((s,x)=>s+x.ent,0))}</b></td><td colspan="4"></td></tr></table></div>`:'<div class="empty">Nada programado este día.</div>'};
 $('#pAse').onchange=draw;$('#pTxt').oninput=draw;draw()}
const nz=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]/g,'');
/* Varios productos en una misma programación (23-nov, Fernando): cada línea es un producto con su cantidad (y su tapa); comparten cliente, fecha, hora y transporte. */
function lineaProg(idP,idC,prod,cant,n){return `<div class="pline" id="${idP}Ln">${n?`<div class="plhd"><b>Otro producto</b><button type="button" class="btn sec sm" data-del="${idP}">Quitar</button></div>`:''}<div class="two"><div class="fld"><label>Producto</label>${prodSel(idP,prod)}${tapaBox(idP)}</div><div class="fld"><label>Cantidad total (${BIZ[S.biz].u})</label><input type="number" id="${idC}" value="${cant}" min="1"></div></div></div>`}
document.head.insertAdjacentHTML('beforeend','<style>.pline+.pline{border-top:1px dashed #cfd2c8;padding-top:10px}.plhd{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin-bottom:4px}</style>');
function formProg(pre){
 const prods_=prods();const F=Object.assign({f:addD(TODAY,1),h:'07:00',tr:'P',eqT:S.biz==='B'?'Rastra 2 ejes':'Rastra',prod:prods_.includes('Bloque 6"')?'Bloque 6"':prods_[0],cant:S.biz==='B'?3400:16,cli:'',ase:'',tipo:''},pre||{});
 modal((F.reprogDe?'Reprogramar saldo de '+F.reprogDe:F.tras?'Programar traslado':'Nueva programación')+' · '+BIZ[S.biz].n,`
 ${!F.reprogDe&&!F.tras&&pedActivos().length?`<div class="fld auto"><label>Programar desde un pedido <span class="muted" style="font-weight:400">(opcional · usa lo que ya está apartado)</span></label>${F.pedido&&pedidos().find(z=>z.id===F.pedido)?`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--soft);border-radius:8px;padding:7px 10px"><span style="flex:1;min-width:200px">${pedTxt(pedidos().find(z=>z.id===F.pedido))}</span><button type="button" class="btn sec sm" id="fPedX">✕ Quitar pedido</button></div>`:`<input id="fPedQ" autocomplete="off" placeholder="Escribe el cliente, n.º de pedido o factura, o el producto…"><div class="sug" id="fPedSug"></div><div class="h">${fmt(pedActivos().length)} pedidos activos. Déjalo vacío para una programación normal.</div>`}</div>`:''}
 ${S.biz==='P'?`<div class="fld"><label>Planta de donde sale <span class="muted" style="font-weight:400">(el inventario y el calendario son de esa planta)</span></label><div class="seg" id="fPlSeg">${PLANTAS.map(k=>`<button type="button" data-pl="${k}" class="${k===(F.planta||D.miPl||'San Pedro Sula')?'on':''}">${k==='Tegucigalpa'?'Tegucigalpa (TGU)':'San Pedro Sula (SPS)'}</button>`).join('')}</div><select id="fPl" style="display:none">${PLANTAS.map(k=>`<option ${k===(F.planta||D.miPl||'San Pedro Sula')?'selected':''}>${k}</option>`).join('')}</select></div>`:''}
 ${F.tras?`<div class="fld"><label>Destino del traslado</label><select id="fDest">${destOpts(F.planta||D.miPl||'San Pedro Sula',F.dest)}</select><input id="fDestO" placeholder="Escriba el destino (lugar y ciudad)" style="display:none;margin-top:6px"><div class="h">Sale del inventario de esta planta y se ejecuta igual que un despacho, con el número de documento de SAP.${S.biz==='P'?' Si va a la otra planta de Prefabricados, al ejecutarse entra a su inventario.':''}</div></div><input type="hidden" id="fCli" value=""><select id="fAse" style="display:none"><option selected>Traslado interno</option></select><select id="fTipo" style="display:none"><option selected>Traslado</option></select>`:`<div class="fld auto"><label>Cliente</label><input id="fCli" autocomplete="off" placeholder="Escribe 2–3 letras del cliente…" value="${esc(F.cli)}"><div class="sug" id="fSug"></div><div class="h">Busca sin importar mayúsculas, tildes ni errores menores.</div></div>
 <div class="two"><div class="fld"><label>Asesor <span class="muted" style="font-weight:400">(se llena solo, puedes cambiarlo)</span></label><select id="fAse"><option value="">— Selecciona —</option>${asesAct().map(a=>`<option ${a===F.ase?'selected':''}>${a}</option>`).join('')}</select></div>
 <div class="fld"><label>Tipo de cliente</label><select id="fTipo">${['Distribuidor','Proyecto','Consumidor final'].map(t=>`<option ${t===F.tipo?'selected':''}>${t}</option>`).join('')}</select></div></div>`}
 <div id="fLines">${lineaProg('fProd','fCant',F.prod,F.cant,0)}</div>
 ${F.reprogDe?'':'<button type="button" class="btn sec sm" id="fAdd" style="margin:0 0 12px">＋ Agregar otro producto para este cliente</button>'}
 <div class="fld"><label>Fecha de entrega · disponibilidad de los próximos 14 días</label><div class="mini" id="fMini"></div><div class="legend" style="margin-top:4px"><span><i style="background:#2E9B57"></i>Holgado</span><span><i style="background:#F49A29"></i>Ajustado</span><span><i style="background:#D64534"></i>Saturado</span></div></div>
 <div class="two"><div class="fld"><label>Fecha</label><input type="date" id="fFec" value="${iso(F.f)}"></div><div class="fld"><label>Hora</label><input type="time" id="fHora" value="${F.h}"></div></div>
 <div id="fChk" class="check ok"></div><div id="fCurBox"></div>
 <div class="fld"><label>Transporte</label><div class="seg" id="fTr"><button data-t="P" class="${F.tr==='P'?'on':''}">Transportes Platino</button><button data-t="C" class="${F.tr==='C'?'on':''}">Transporte del cliente</button></div></div>
 <div id="fEqBox"><div class="fld"><label>Tipo de equipo Platino <span class="muted" style="font-weight:400">(para calcular viajes)</span></label><select id="fEqT">${EQT().map(o=>`<option ${o===F.eqT?'selected':''}>${o}</option>`).join('')}</select></div>
 <div class="fld"><label>Equipo Platino asignado <span class="muted" style="font-weight:400">(opcional · si no, lo elige el despachador)</span></label><select id="fEqC" data-tipo="${F.eqT}"><option value="">— Lo define el despachador —</option>${eqOpts(F.eqT,'')}</select></div><div id="fEqW"></div>
 <div class="trips" id="fTrips"></div></div>
 <button class="btn dk" style="width:100%" id="fSave">Programar</button>`);
 let tr=F.tr,nL=0;const lines=[{p:'fProd',c:'fCant',trips:[]}],resetTrips=()=>lines.forEach(L=>L.trips=[]);
 const pedDe=(i,prod,cli,pl)=>{if(F.reprogDe||F.tras)return null;if(i===0&&F.pedido){const x=pedidos().find(z=>z.id===F.pedido);if(x&&x.prod===prod)return x}
  return pedActivos().find(z=>z.prod===prod&&nz(z.cli)===nz(cli)&&(S.biz!=='P'||z.pl===pl))||null};
 /* 11-dic (Diego): el pedido se busca escribiendo (cliente, número o producto), ya no en una lista de cientos */
 if($('#fPedX'))$('#fPedX').onclick=()=>{closeModal();formProg({})};
 if($('#fPedQ')){const pq=$('#fPedQ'),ps=$('#fPedSug');pq.oninput=()=>{const ws=nz(pq.value).split(' ').filter(String);if(!ws.length){ps.style.display='none';return}
  const r=pedActivos().filter(x=>{const t=nz([x.cli,x.cliSap||'',x.id,x.doc||'',x.prod].join(' '));return ws.every(w=>t.includes(w))}).slice(0,15);
  ps.innerHTML=r.length?r.map(x=>`<div data-id="${esc(x.id)}"><span><b>${esc(x.cli)}</b> · ${esc(x.prod)}</span><small style="white-space:nowrap">${pedLbl(x)} · por programar ${fmt(x.porProg)}${S.biz==='P'?' · '+(x.pl==='Tegucigalpa'?'TGU':'SPS'):''}</small></div>`).join(''):'<div style="cursor:default;color:var(--mut)">Ningún pedido activo con ese texto</div>';ps.style.display='block';
  ps.querySelectorAll('[data-id]').forEach(e=>e.onclick=()=>programarPedido(e.dataset.id))};pq.onblur=()=>setTimeout(()=>{ps.style.display='none'},200);pq.onfocus=()=>{if(pq.value)pq.oninput()}}
 const sd=()=>{if(!F.tras)return;$('#fDestO').style.display=$('#fDest').value==='__otro'?'':'none';const v=destVal('#fDest','#fDestO');$('#fCli').value=v?'Traslado → '+v:''};
 if(F.tras){sd();$('#fDest').onchange=()=>{sd();upd();if($('#fDest').value==='__otro')$('#fDestO').focus()};$('#fDestO').oninput=()=>{sd();upd()}}
 const fec=()=>fromIso($('#fFec').value);
 const mini=()=>{let h='';const plM=S.biz==='P'?plantaVal('fPl'):'';for(let i=0;i<14;i++){const k=addD(TODAY,i);const rt=carga(k,plM)/cap();const d=pd(k);h+=`<div class="${k===fec()?'sel':''}" style="background:${rt?satCol(rt):'#9aa39b'}" data-k="${k}">${DIAS[d.getDay()].slice(0,2)}<small>${d.getDate()}</small><small>${pct(rt).replace(' ','')}</small></div>`}
  $('#fMini').innerHTML=h;$('#fMini').querySelectorAll('div').forEach(e=>e.onclick=()=>{$('#fFec').value=iso(e.dataset.k);upd()})};
 const upd=()=>{mini();const f=fec(),pl=plantaVal('fPl'),cli=$('#fCli').value,eqT=$('#fEqT').value,need={},usoPed={},msgs=[];let ok=true,okQ=true,sinConteo=false,curOk=true,necCur=[];
  lines.forEach((L,i)=>{prodSegSync(L.p);tapaSync(L.p);L.prod=prodVal(L.p);L.q=+$('#'+L.c).value||0;L.tapa=tapaDe(L.p);if(L.q<=0)okQ=false;
   L.ped=pedDe(i,L.prod,cli,pl);L.tPed=L.tapa?pedDe(-1,L.tapa,cli,pl):null;
   const add=(pr,ped)=>{const n=need[pr]||(need[pr]={q:0,cubre:0,peds:[]});n.q+=L.q;if(ped&&pedFormal(ped)){const u=usoPed[ped.id]||0,cb=Math.max(0,Math.min(L.q,ped.porProg-u));usoPed[ped.id]=u+cb;n.cubre+=cb;if(cb&&!n.peds.includes(ped.id))n.peds.push(ped.id)}};
   add(L.prod,L.ped);if(L.tapa)add(L.tapa,L.tPed)});
  Object.entries(need).forEach(([pr,n])=>{const lib0=invLibre(pr,f,pl);if(lib0===Infinity){sinConteo=true;return}/* 2-dic: desde un pedido formal: su parte apartada + lo libre, sin pasar del stock físico menos lo ya programado */const fis=lib0+((invDe(pr,pl)||{}).compPed||0),lib=n.cubre?Math.min(fis,n.cubre+Math.max(0,lib0)):lib0,cur=(invDe(pr,pl)||{}).cur||0,ap=n.peds.length?` (incluye lo vendido o apartado en ${n.peds.map(i=>{const z=pedidos().find(y=>y.id===i);return z?pedLbl(z):i}).join(', ')})`:'';
   if(n.q<=lib)msgs.push(`✔ <b>${esc(pr)}</b>: libre para entregar el ${f}: ${fmt(lib)}${ap}${cur?'; cuenta solo lo que ya terminó de curar para esa fecha':''}. Después de programar quedan ${fmt(lib-n.q)}.`);
   else{/* 6-dic: en Prefabricados, si contando lo que está en curado sí alcanza, se puede programar como «Entrega en curado» con visto bueno de Calidad */
    const libC0=S.biz==='P'?invLibre(pr,'31/12/2099',pl):-Infinity,fisC=libC0+((invDe(pr,pl)||{}).compPed||0),libC=n.cubre?Math.min(fisC,n.cubre+Math.max(0,libC0)):libC0;
    if(S.biz==='P'&&n.q<=libC){curOk=false;necCur.push(pr);msgs.push(`⚠ <b>${esc(pr)}: lo ya curado no alcanza.</b> Libre el ${f}: ${fmt(Math.max(lib,0))}${ap}; se piden ${fmt(n.q)}. <b>La única forma es entregar producto que todavía está en curado</b> (hay ${fmt(cur)} en curado).`)}
    else{ok=false;msgs.push(`✖ <b>${esc(pr)}: falta inventario.</b> Libre para entregar el ${f}: ${fmt(Math.max(lib,0))}${ap}${cur?' (ni contando lo que sigue en curado alcanza)':''}; se piden ${fmt(n.q)}.`)}}});
  const cb=$('#fCurBox'),prevCur=$('#fCur')&&$('#fCur').checked;
  cb.innerHTML=ok&&necCur.length?`<label class="segsw" style="display:flex;align-items:flex-start;gap:8px;background:#FFF6E8;border:1px solid #F49A2966;border-radius:10px;padding:10px 12px;margin:0 0 12px;font-size:12.5px"><input type="checkbox" id="fCur" ${prevCur?'checked':''} style="margin-top:2px"><span><b>Entregar desde curado</b> (autorizado por gerencia). Se programa marcado como «Entrega en curado» y se envía la solicitud a Calidad: <b>no puede salir sin su visto bueno</b>.</span></label>`:'';
  if($('#fCur'))$('#fCur').onchange=upd;
  if(necCur.length&&$('#fCur')&&$('#fCur').checked)curOk=true;
  const c=$('#fChk');
  if(!msgs.length){c.className='check wa';c.innerHTML='▤ <b>Inventario sin conteo inicial.</b> Todavía no se valida el inventario al programar.'}
  else{c.className='check '+(!ok?'no':necCur.length?'wa':'ok');c.innerHTML=(ok?'':'<b>No se puede programar:</b> baja la cantidad o elige otra fecha.<br>')+msgs.join('<br>')+(sinConteo?'<br>▤ Algún producto todavía no tiene conteo inicial: ese no se valida.':'')}
  $('#fSave').disabled=!ok||!curOk||!okQ||!cli||!$('#fAse').value;$('#fSave').textContent=ok&&necCur.length?'Programar entrega en curado y pedir visto bueno a Calidad':'Programar';
  $('#fEqBox').style.display=tr==='P'?'':'none';
  lines.forEach(L=>{const cap=tr==='P'?capOf(L.prod,eqT):null,q=L.q,n=cap?Math.ceil(q/cap):1;L.cap=cap;
   if(L.trips.length!==n||L.trips._q!==q||L.trips._cap!==cap){L.trips=[];let rest=q;for(let i=0;i<n;i++){const c2=Math.min(cap||q,rest);rest-=c2;L.trips.push({c:c2,f,h:i===0?$('#fHora').value:addH($('#fHora').value,i*2)})}L.trips._q=q;L.trips._cap=cap}});
  const multi=lines.length>1;
  $('#fTrips').innerHTML=lines.map((L,li)=>{const cap=L.cap,n=L.trips.length,hd=multi?`<div style="font-size:13px;margin:${li?'12px':'0'} 0 4px"><b>${esc(L.prod)}</b>${L.tapa?' <span class="muted">· con su tapa, en los mismos viajes</span>':''}</div>`:'';
   return hd+(cap?`<b style="font-size:12.5px">Sugerencia: ${n} viaje${n>1?'s':''} de ${eqT.toLowerCase()} (capacidad ${fmt(cap)} ${BIZ[S.biz].u} por viaje)</b>
   <table><tr><th>Viaje</th><th>Cantidad</th><th>Fecha</th><th>Hora</th></tr>${L.trips.map((t,i)=>`<tr><td>${i+1}</td><td><input type="number" value="${t.c}" data-l="${li}" data-i="${i}" data-k="c"></td><td><input type="date" value="${iso(t.f)}" data-l="${li}" data-i="${i}" data-k="f"></td><td><input type="time" value="${t.h}" data-l="${li}" data-i="${i}" data-k="h"></td></tr>`).join('')}</table>`:`<span class="muted">Sin capacidad cargada para ${esc(L.prod)} en ${eqT}. Se programa como un solo viaje.</span>`)}).join('')
   +`<div class="h muted" style="font-size:10.5px;margin-top:4px">Cada viaje queda como un despacho propio${multi?' por producto':''}, enlazado a esta programación. Puedes repartirlos en varios días u horas.</div>`;
  $('#fTrips').querySelectorAll('input').forEach(e=>e.onchange=()=>{const t=lines[+e.dataset.l].trips[+e.dataset.i];t[e.dataset.k]=e.dataset.k==='f'?fromIso(e.value):e.dataset.k==='c'?+e.value:e.value})};
 const wireLine=L=>[L.p,L.p+'Seg',L.p+'Tapa',L.c].forEach(k=>{const e=$('#'+k);if(e)e.oninput=e.onchange=()=>{resetTrips();upd()}});
 if($('#fAdd'))$('#fAdd').onclick=()=>{nL++;const L={p:'fProd'+nL,c:'fCant'+nL,trips:[]};lines.push(L);
  $('#fLines').insertAdjacentHTML('beforeend',lineaProg(L.p,L.c,'',S.biz==='B'?3400:16,1));wireLine(L);
  $('#fLines').querySelector(`[data-del="${L.p}"]`).onclick=()=>{$('#'+L.p+'Ln').remove();lines.splice(lines.indexOf(L),1);upd()};upd()};
 $('#fCli').oninput=()=>{const q=nz($('#fCli').value);if(q.length<2){$('#fSug').style.display='none';return}
  const r=D.cli.filter(c=>c.b.includes(S.biz)||true).filter(c=>nz(c.n).includes(q)||(c.alias&&nz(c.alias).includes(q))).slice(0,8);
  $('#fSug').innerHTML=r.map(c=>`<div data-n="${esc(c.n)}"><span>${esc(c.n)}</span><small>${esc(c.a)} · ${esc(c.t)}</small></div>`).join('')+'<div style="color:#3A6EA5">+ Agregar cliente nuevo</div>';$('#fSug').style.display='block';
  const nv=$('#fSug').lastElementChild;nv.onclick=()=>{$('#fSug').style.display='none';toast('Cliente nuevo: elige el asesor. Se agrega solo al catálogo al programar.');upd()};
  $('#fSug').querySelectorAll('div[data-n]').forEach(e=>e.onclick=()=>{const c=D.cli.find(c=>c.n===e.dataset.n);$('#fCli').value=c.n;$('#fAse').value=asesAct().includes(c.a)?c.a:'';if(!asesAct().includes(c.a))toast('El asesor de este cliente está inactivo: elige uno');$('#fTipo').value=c.t;$('#fSug').style.display='none';
   if(c.nota)toast('Asesor actualizado: '+c.a+' ('+c.nota+')');tr=c.tr;document.querySelectorAll('#fTr button').forEach(b=>b.classList.toggle('on',b.dataset.t===tr));resetTrips();upd()})};
 document.querySelectorAll('#fTr button').forEach(b=>b.onclick=()=>{tr=b.dataset.t;document.querySelectorAll('#fTr button').forEach(x=>x.classList.toggle('on',x===b));resetTrips();upd()});
 if($('#fPlSeg'))$('#fPlSeg').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('#fPl').value=b.dataset.pl;if(F.tras){$('#fDest').innerHTML=destOpts(b.dataset.pl,$('#fDest').value);sd()}$('#fPlSeg').querySelectorAll('button').forEach(z=>z.classList.toggle('on',z===b));resetTrips();upd()});
 wireLine(lines[0]);['#fEqT','#fFec','#fHora','#fAse'].concat(S.biz==='P'?['#fPl']:[]).forEach(s=>$(s).oninput=$(s).onchange=()=>{resetTrips();upd()});$('#fCli').addEventListener('change',upd);$('#fCli').addEventListener('input',()=>{$('#fSave').disabled=!$('#fCli').value||!$('#fAse').value});
 const eqT0=$('#fEqT').onchange;$('#fEqT').onchange=()=>{$('#fEqC').dataset.tipo=$('#fEqT').value;$('#fEqC').innerHTML='<option value="">— Lo define el despachador —</option>'+eqOpts($('#fEqT').value,'');$('#fEqW').innerHTML='';$('#fEqC').dataset.ok='1';eqT0()};
 wireEq('fEqC','fEqW');
 $('#fSave').onclick=async()=>{if(tr==='P'&&$('#fEqC').value&&$('#fEqC').dataset.ok!=='1'){toast('Confirma si el equipo ya salió del taller o elige otro');return}
  if(lines.some(L=>L.trips.some(t=>!(t.c>0)||!t.f||!t.h))){toast('Revisa cantidad, fecha y hora de cada viaje');return}
  const cli=$('#fCli').value.trim(),eqC=tr==='P'?$('#fEqC').value:'';
  const enCur=!!($('#fCur')&&$('#fCur').checked);
  const b0={cli,ase:$('#fAse').value,tipo:$('#fTipo').value,tr,eqT:tr==='P'?$('#fEqT').value:'',eqC,planta:plantaVal('fPl'),curado:enCur},lineas=[];
  lines.forEach((L,i)=>{const b=Object.assign({},b0,{prod:L.prod,reprogDe:i===0?(F.reprogDe||''):'',pedido:L.ped?L.ped.id:'',habilitar:i===0&&$('#fEqC').dataset.hab==='1'});
   lineas.push({viajes:L.trips.map(t=>Object.assign({},b,{c:t.c,f:iso(t.f),h:t.h}))});
   if(L.tapa)lineas.push({viajes:L.trips.map(t=>Object.assign({},b,{prod:L.tapa,reprogDe:'',habilitar:false,pedido:L.tPed?L.tPed.id:'',c:t.c,f:iso(t.f),h:t.h}))})});
  const nv=lineas.reduce((s,l)=>s+l.viajes.length,0);
  const neg=S.biz,tmp=[];lineas.forEach(l=>l.viajes.forEach(v=>tmp.push({id:'⏳'+(++tmpN),f:v.f,h:v.h,cli:v.cli,ase:v.ase,tipo:v.tipo,prod:v.prod,cant:v.c,tr:v.tr,eqT:v.eqT,eqC:v.eqC,ent:0,entregas:[],causa:'',st:'Programado',cal:null,req:'',reqBy:'',reqNota:'',grp:'',cur:enCur?'Sí':'',pl:neg==='P'?(v.planta||D.miPl||'San Pedro Sula'):''})));
  enFondo('ruta_programarVarios',{lineas},`Programado${enCur?' (entrega en curado · se avisó a Calidad)':''}: ${lineas.length>1?lineas.length+' productos · ':''}${nv} despacho${nv>1?'s':''} · ${esc(cli)}`,
   ()=>{const R=recs(neg);tmp.forEach(t=>{if(!R.some(z=>z.id===t.id))R.push(conv(t))})});
  closeModal();S.date=lines[0].trips[0].f;render()};
 upd()}
/* 11-dic (Diego): traslados a otras plantas de Duracreto o al Plantel Comercial de Platino. Lista en Config «Destinos de traslado» (separados por |). */
const DEST_DEF=['Plantel Comercial de Platino (San Pedro Sula)','Planta de Bloques · San Pedro Sula','Prefabricados · San Pedro Sula','Prefabricados · Tegucigalpa','Concreto · Tegucigalpa','Concreto · Zona norte','Concreto · Puerto Cortés','Trituración · San Jorge','Trituración · Santa Elena'];
const destinosPara=pl=>(D.destinos&&D.destinos.length?D.destinos:DEST_DEF).filter(d=>S.biz==='B'?!/bloques/i.test(d):!(/prefabricados/i.test(d)&&(/teguc|tgu/i.test(d)?'Tegucigalpa':'San Pedro Sula')===pl));
const destOpts=(pl,sel)=>destinosPara(pl).map(d=>`<option ${d===sel?'selected':''}>${esc(d)}</option>`).join('')+`<option value="__otro" ${sel==='__otro'?'selected':''}>Otro destino… (escribirlo)</option>`;
/* 12-dic (Diego): «Otro destino…» deja escribir un destino que no está en la lista */
const destVal=(s,o)=>$(s).value==='__otro'?($(o).value||'').trim():$(s).value;
const pedTxt=x=>`<b>${pedLbl(x)}</b> · ${esc(x.cli)} · ${esc(x.prod)} · por programar ${fmt(x.porProg)}${S.biz==='P'?' · '+(x.pl==='Tegucigalpa'?'TGU':'SPS'):''}`;
/* 11-dic (Diego): editar una programación sin eliminarla. Fecha, hora, cantidad, cliente (o destino), asesor, tipo, transporte y equipo.
   El producto y la planta no se cambian aquí. El servidor vuelve a validar el inventario y deja el cambio en la Bitácora. */
function editarProg(id){if(enCurso(id))return;const x=recs().find(z=>z.id===id);if(!x)return;const tras=x.tipo==='Traslado',P=S.biz==='P',u=BIZ[S.biz].u,dest0=tras?x.cli.replace(/^Traslado → /,''):'';
 const eqT0=x.eqT||(S.biz==='B'?'Rastra 2 ejes':'Rastra');
 modal(`Editar ${x.id}`,`<div class="info"><span>Producto: <b>${esc(x.prod)}</b></span>${P?`<span>Planta: <b>${esc(x.pl||'San Pedro Sula')}</b></span>`:''}<span>Estatus: ${st(x)}</span>${x.ent?`<span>Ya entregado: <b>${fmt(x.ent)}</b></span>`:''}</div>
 ${tras?`<div class="fld"><label>Destino del traslado</label><select id="eDest">${destOpts(x.pl||'San Pedro Sula',destinosPara(x.pl||'San Pedro Sula').includes(dest0)?dest0:'__otro')}</select><input id="eDestO" placeholder="Escriba el destino" value="${destinosPara(x.pl||'San Pedro Sula').includes(dest0)?'':esc(dest0)}" style="margin-top:6px;display:${destinosPara(x.pl||'San Pedro Sula').includes(dest0)?'none':''}"></div>`
 :`<div class="fld auto"><label>Cliente</label><input id="eCli" autocomplete="off" value="${esc(x.cli)}"><div class="sug" id="eSug"></div></div>
 <div class="two"><div class="fld"><label>Asesor</label><select id="eAse">${[...new Set(asesAct().concat(x.ase?[x.ase]:[]))].map(a=>`<option ${a===x.ase?'selected':''}>${esc(a)}</option>`).join('')}</select></div><div class="fld"><label>Tipo de cliente</label><select id="eTipo">${['Distribuidor','Proyecto','Consumidor final'].concat(x.tipo&&!['Distribuidor','Proyecto','Consumidor final'].includes(x.tipo)?[x.tipo]:[]).map(t=>`<option ${t===x.tipo?'selected':''}>${esc(t)}</option>`).join('')}</select></div></div>`}
 <div class="two"><div class="fld"><label>Cantidad (${u})</label><input type="number" id="eCant" min="${Math.max(1,x.ent)}" value="${x.cant}"></div><div class="fld"><label>Fecha</label><input type="date" id="eFec" value="${iso(x.f)}"></div></div>
 <div class="two"><div class="fld"><label>Hora</label><input type="time" id="eHora" value="${x.h}"></div><div class="fld"><label>Transporte</label><select id="eTr"><option value="P" ${x.tr==='P'?'selected':''}>Transportes Platino</option><option value="C" ${x.tr!=='P'?'selected':''}>${tras?'Otro transporte':'Transporte del cliente'}</option></select></div></div>
 <div class="two" id="eEqBox"><div class="fld"><label>Tipo de equipo</label><select id="eEqT">${EQT().map(o=>`<option ${o===eqT0?'selected':''}>${o}</option>`).join('')}</select></div><div class="fld"><label>Equipo asignado</label><select id="eEqC"><option value="">— Lo define el despachador —</option>${eqOpts(eqT0,x.eqC)}</select></div></div>
 <div id="eChk" class="check ok"></div><div id="eCurBox"></div>
 <button class="btn dk" style="width:100%" id="eSave">Guardar cambios</button>
 <p class="muted" style="font-size:11.5px;margin-bottom:0">El producto${P?' y la planta':''} no se cambian aquí: para eso elimina la programación y vuelve a programar. El cambio queda en la Bitácora${x.f===TODAY?' y se avisa a los despachadores':''}.</p>`);
 if(!tras){const ec=$('#eCli'),es=$('#eSug');ec.oninput=()=>{const q=nz(ec.value);if(q.length<2){es.style.display='none';return}
  const r=D.cli.filter(c=>nz(c.n).includes(q)||(c.alias&&nz(c.alias).includes(q))).slice(0,8);
  es.innerHTML=r.map(c=>`<div data-n="${esc(c.n)}"><span>${esc(c.n)}</span><small>${esc(c.a)} · ${esc(c.t)}</small></div>`).join('');es.style.display=r.length?'block':'none';
  es.querySelectorAll('div[data-n]').forEach(e=>e.onclick=()=>{const c=D.cli.find(k=>k.n===e.dataset.n);ec.value=c.n;if(asesAct().includes(c.a))$('#eAse').value=c.a;if(c.t)$('#eTipo').value=c.t;es.style.display='none'})};ec.onblur=()=>setTimeout(()=>{es.style.display='none'},200)}
 $('#eEqT').onchange=()=>{$('#eEqC').innerHTML='<option value="">— Lo define el despachador —</option>'+eqOpts($('#eEqT').value,'');chk()};
 const chk=()=>{const q=+$('#eCant').value||0,fv=$('#eFec').value,f=fv?fromIso(fv):x.f,sN=q-x.ent,sV=Math.max(0,x.cant-x.ent);if(tras)$('#eDestO').style.display=$('#eDest').value==='__otro'?'':'none';
  let ok=q>0&&!!fv&&!!$('#eHora').value&&(tras?!!destVal('#eDest','#eDestO'):!!$('#eCli').value.trim()),cur=false,msg='';
  $('#eEqBox').style.display=$('#eTr').value==='P'?'':'none';
  if(q<x.ent){ok=false;msg=`✖ Ya se entregaron ${fmt(x.ent)}: la cantidad no puede ser menor.`}
  else if(sN>sV||f!==x.f){const l0=invLibre(x.prod,f,x.pl);
   if(l0!==Infinity){const lib=l0+sV;/* lo que ya tenía este despacho cuenta como suyo */
    if(sN<=lib)msg=`✔ Libre para el ${f}: ${fmt(lib)} contando lo de este despacho. Después del cambio quedan ${fmt(lib-sN)}.`;
    else{const lc=P?invLibre(x.prod,'31/12/2099',x.pl)+sV:-Infinity;
     if(P&&sN<=lc){cur=true;msg=`⚠ Lo ya curado no alcanza para el ${f} (libre ${fmt(Math.max(lib,0))}). Solo alcanza entregando producto que sigue en curado.`}
     else{ok=false;msg=`✖ Falta inventario: libre para el ${f}: ${fmt(Math.max(lib,0))} contando lo de este despacho; quedarían ${fmt(sN)} por entregar.`}}}}
  const prev=$('#eCur')&&$('#eCur').checked;
  $('#eCurBox').innerHTML=cur&&!x.cur?`<label style="display:flex;align-items:flex-start;gap:8px;background:#FFF6E8;border:1px solid #F49A2966;border-radius:10px;padding:10px 12px;margin:0 0 12px;font-size:12.5px"><input type="checkbox" id="eCur" ${prev?'checked':''} style="margin-top:2px"><span><b>Entregar desde curado</b> (autorizado por gerencia). Se avisa a Calidad: <b>no puede salir sin su visto bueno</b>.</span></label>`:'';
  if($('#eCur'))$('#eCur').onchange=chk;
  if(cur&&!x.cur&&!($('#eCur')&&$('#eCur').checked))ok=false;
  const c=$('#eChk');c.style.display=msg?'':'none';c.className='check '+(msg.startsWith('✖')?'no':msg.startsWith('⚠')?'wa':'ok');c.innerHTML=msg;$('#eSave').disabled=!ok};
 ['#eCant','#eFec','#eHora','#eTr'].concat(tras?['#eDest','#eDestO']:['#eCli']).forEach(k=>{$(k).addEventListener('input',chk);$(k).addEventListener('change',chk)});
 $('#eSave').onclick=()=>{const tr=$('#eTr').value,rec={f:$('#eFec').value,h:$('#eHora').value,c:+$('#eCant').value,cli:tras?'Traslado → '+destVal('#eDest','#eDestO'):$('#eCli').value.trim(),ase:tras?(x.ase||'Traslado interno'):$('#eAse').value,tipo:tras?'Traslado':$('#eTipo').value,tr,eqT:tr==='P'?$('#eEqT').value:'',eqC:tr==='P'?$('#eEqC').value:'',curado:!!($('#eCur')&&$('#eCur').checked)};
  if(!rec.ase){toast('Elige el asesor');return}
  const neg=S.biz,nf=fromIso(rec.f);
  enFondo('ruta_editar',{id,rec},`${id} actualizado`,()=>enRec(neg,id,y=>{Object.assign(y,{f:nf,h:rec.h,cant:rec.c,cli:rec.cli,ase:rec.ase,tipo:rec.tipo,tr:rec.tr,eqT:rec.eqT,eqC:rec.eqC});if(rec.curado)y.cur='Sí';if(y.ent>0&&y.ent>=y.cant)y.st='ent'}));
  closeModal();if(S.sec==='prog')S.date=nf;render()};
 chk()}
function eliminar(id){if(enCurso(id))return;const x=recs().find(x=>x.id===id);
 modal('Eliminar programación',`<p style="margin-top:0">¿Eliminar la programación <b>${x.id}</b> de <b>${esc(x.cli)}</b> (${fmt(x.cant)} ${x.prod}, ${x.f} ${x.h})?</p><p class="muted" style="font-size:12px">Libera el inventario comprometido y desaparece de la lista de los despachadores. Queda registrado en la bitácora quién la eliminó.</p>
 <div style="display:flex;gap:8px"><button class="btn no" id="dOk" style="flex:1">Sí, eliminar</button><button class="btn sec" onclick="closeModal()" style="flex:1">Cancelar</button></div>`);
 $('#dOk').onclick=()=>{const neg=S.biz;enFondo('ruta_eliminar',{id},'Programación eliminada',()=>{const R=recs(neg),k=R.findIndex(z=>z.id===id);if(k>=0)R.splice(k,1)});closeModal();render()}}
const PDFCSS=`body{font-family:Poppins,sans-serif;font-size:11px;margin:24px;color:#1d1e1a}table{font-size:10px}th{font-size:9.5px}h1{font-size:17px;margin:2px 0 0}h2{font-size:13px;margin:18px 0 6px;padding:5px 8px;background:#F4F4F1;border-left:5px solid #F9D600}.h{border-bottom:4px solid #F9D600;padding-bottom:8px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:end;gap:12px}table{width:100%;border-collapse:collapse}th{background:#12130F;color:#fff;text-align:left;padding:5px 6px}td{padding:5px 6px;border-bottom:1px solid #ddd}td.n,th.n{text-align:right}tr.t td{font-weight:700;background:#fafaf6}.k{display:flex;gap:10px;margin:8px 0}.k div{flex:1;border:1px solid #ddd;border-top:4px solid #F9D600;border-radius:8px;padding:6px 10px}.k b{display:block;font-size:16px}@page{margin:12mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}.gwrap{display:block}.gks{display:flex;gap:8px;margin:8px 0}.gk{flex:1;border:1px solid #ddd;border-top:4px solid #F9D600;border-radius:8px;padding:6px 10px}.gk .l{color:#6b6c68}.gk .v{font-size:16px;font-weight:700}.gk .s{color:#6b6c68}.gcard{border:1px solid #ddd;border-radius:8px;padding:8px 12px;margin:8px 0;page-break-inside:avoid}.gcard h4{margin:0 0 4px;font-size:12px}.glg{display:flex;gap:12px;color:#6b6c68;margin-bottom:6px}.glg i{display:inline-block;width:12px;height:10px;border-radius:3px;margin-right:4px}`;
function printDoc(title,sub,body,land){const w=window.open('','_blank');w.document.write(`<html><head><meta charset="utf-8"><title>${title}</title><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet"><style>${PDFCSS}${land?'@page{size:landscape}':''}</style></head><body><div class="h"><div><b style="font-size:18px">DESPACHOS</b> <span style="color:#6b6c68">· Duracreto</span><h1>${title}</h1><div style="color:#6b6c68">${sub}</div></div><div style="text-align:right;color:#6b6c68">Generado ${new Date().toLocaleString('es-HN')}<br>por ${S.user.n}</div></div>${body}<script>setTimeout(()=>print(),700)<\/script></body></html>`);w.document.close()}
function tablaTr(rows,titulo){if(!rows.length)return `<h2>${titulo}</h2><p style="color:#6b6c68">Sin despachos.</p>`;
 return `<h2>${titulo} · ${rows.length} despacho${rows.length>1?'s':''}</h2><table><tr><th>Hora</th><th>Cliente</th><th>Asesor</th><th>Producto</th><th class="n">Cantidad programada</th></tr>${rows.map(x=>`<tr><td>${x.h}</td><td>${esc(x.cli)}</td><td>${esc(x.ase)}</td><td>${x.prod}</td><td class="n">${fmt(x.cant)}</td></tr>`).join('')}<tr class="t"><td colspan="4">Total</td><td class="n">${fmt(rows.reduce((s,x)=>s+x.cant,0))}</td></tr></table>`}
function reporteProg(f){const r=recs().filter(x=>x.f===f&&x.req!=='pend').sort((a,b)=>a.h.localeCompare(b.h));
 printDoc('Programación de despachos · '+BIZ[S.biz].n,largo(f)+' de '+pd(f).getFullYear(),`<div class="k"><div>Total programado<b>${fmt(r.reduce((s,x)=>s+x.cant,0))} ${BIZ[S.biz].u}</b></div><div>Despachos<b>${r.length}</b></div><div>Transportes Platino<b>${r.filter(x=>x.tr==='P').length}</b></div><div>Flete propio del cliente<b>${r.filter(x=>x.tr!=='P').length}</b></div></div>`+tablaTr(r.filter(x=>x.tr!=='P'),'Flete propio del cliente')+tablaTr(r.filter(x=>x.tr==='P'),'Transportes Platino'))}
function addH(h,n){let[a,b]=h.split(':').map(Number);a=Math.min(a+n,20);return String(a).padStart(2,'0')+':'+String(b).padStart(2,'0')}

/* ========== SALDOS Y SOLICITUDES ========== */
function vSal(){const r=pendSol(),q=pendReq();
 const au=AUT[S.biz];
 $('#main').innerHTML=`<h2>Solicitudes y saldos</h2>
 <div class="card" style="margin-bottom:14px;border-left:5px solid var(--nar)"><h3>Autorizaciones para despachar de más <small>hasta ${Math.round((CFG.tolerancia||.1)*100)} % sobre lo programado · el despachador espera su respuesta</small></h3>${au.length?'<table><tr><th>Pedido</th><th>Despacho</th><th>Cliente · producto</th><th class="num">Saldo</th><th class="num">Quiere despachar</th><th class="num">Exceso</th><th></th></tr>'+au.map(a=>`<tr><td>${esc(a.f)} · ${esc(a.por)}</td><td>${esc(a.desp)}</td><td>${esc(a.det)}</td><td class="num">${fmt(a.saldo)}</td><td class="num"><b>${fmt(a.cant)}</b></td><td class="num">${a.pct} %</td><td style="white-space:nowrap"><button class="btn ok sm" onclick="autorizar('${a.id}',1)">Autorizar</button> <button class="btn sec sm" onclick="autorizar('${a.id}',0)">No autorizar</button></td></tr>`).join('')+'</table>':'<div class="empty">No hay pedidos de exceso.</div>'}</div>
 <div class="card" style="margin-bottom:14px"><h3>Despachos sin programar por aprobar <small>clientes que llegaron por pocas unidades</small></h3>${q.length?'<table><tr><th>Solicitado</th><th>Cliente</th><th>Producto</th><th class="num">Cantidad</th><th>Transporte</th><th>Inventario</th><th>Nota</th><th></th></tr>'+q.map(x=>{const lib=invLibre(x.prod,TODAY);return `<tr><td>${x.h} · ${esc(x.reqBy)}</td><td><b>${esc(x.cli)}</b><br><span class="muted" style="font-size:10.5px">${esc(x.ase)}</span></td><td>${x.prod}</td><td class="num"><b>${fmt(x.cant)}</b></td><td>${trTxt(x)}</td><td>${lib===Infinity?'<span class="pill o">Sin conteo</span>':lib>=x.cant?'<span class="pill g">Hay '+fmt(lib)+'</span>':'<span class="pill">Solo '+fmt(Math.max(lib,0))+'</span>'}</td><td class="muted">${esc(x.reqNota||'')}</td><td style="white-space:nowrap"><button class="btn ok sm" ${lib>=x.cant?'':'disabled'} onclick="aprobarReq('${x.id}',1)">Aprobar</button> <button class="btn sec sm" onclick="aprobarReq('${x.id}',0)">Rechazar</button></td></tr>`}).join('')+'</table>':'<div class="empty">No hay solicitudes de despachadores.</div>'}</div>
 <h3 style="font-size:14px;margin:0 0 8px">Saldos de despachos parciales</h3><p class="muted" style="font-size:12px;margin-top:-6px">Cuando un despacho se entrega por menos de lo programado, el saldo llega aquí para que Fernando defina la próxima entrega.</p>
 <div class="card">${r.length?'<table><tr><th>Programado</th><th>Cliente</th><th>Producto</th><th class="num">Programado</th><th class="num">Entregado</th><th class="num">Saldo</th><th>Motivo</th><th></th></tr>'+r.map(x=>`<tr><td>${x.f} ${x.h}</td><td><b>${esc(x.cli)}</b><br><span class="muted" style="font-size:10.5px">${x.ase}</span></td><td>${x.prod}</td><td class="num">${fmt(x.cant)}</td><td class="num">${fmt(x.ent)}</td><td class="num"><b>${fmt(saldo(x))}</b></td><td>${x.causa||'—'}${x.entregas.at(-1)?.nota?`<br><span class="muted" style="font-size:10.5px">«${esc(x.entregas.at(-1).nota)}»</span>`:''}</td>
 <td style="white-space:nowrap"><button class="btn sm" onclick="reprog('${x.id}',0)">Hoy más tarde</button> <button class="btn sec sm" onclick="reprog('${x.id}',1)">Otra fecha</button> <button class="btn sec sm" onclick="cerrarSaldo('${x.id}')">Cerrar saldo</button></td></tr>`).join('')+'</table>':'<div class="empty">No hay saldos pendientes.</div>'}</div>`}
function aprobarReq(id,ok){if(enCurso(id))return;const x=recs().find(x=>x.id===id),neg=S.biz;enFondo('ruta_resolverSolicitud',{id,aprobar:!!ok},ok?'Aprobado: ya aparece en la lista de '+esc(x.reqBy):'Solicitud rechazada; se avisó a '+esc(x.reqBy),()=>enRec(neg,id,y=>{y.req=ok?'ok':'rech'}));render()}
function autorizar(id,ok){const neg=S.biz;enFondo('ruta_autorizar',{id,aprobar:!!ok},ok?'Autorizado: se avisó al despachador':'No autorizado: se avisó al despachador',()=>{AUT[neg]=AUT[neg].filter(a=>a.id!==id)});render()}
function reprog(id,otra){const x=recs().find(x=>x.id===id);const o={planta:x.pl,cli:x.cli,ase:x.ase,tipo:x.tipo,prod:x.prod,cant:saldo(x),tr:x.tr,eqT:x.eqT||(S.biz==='B'?'Rastra 2 ejes':'Rastra'),f:otra?addD(TODAY,1):TODAY,h:otra?'07:00':addH(nowHM(),2),reprogDe:x.id};formProg(o)}
function cerrarSaldo(id){if(!confirm('¿Cerrar el saldo? El cliente ya no retirará el resto.'))return;const neg=S.biz;enFondo('ruta_cerrarSaldo',{id},'Saldo cerrado: el cliente ya no retirará el resto',()=>enRec(neg,id,y=>{y.cerr=true;y.st='ent';y.sol=false}));render()}

/* ========== EJECUTAR DESPACHOS (Jordi / Heidi / Claudia) ========== */
function vEje(){
 /* 17-dic (Diego): CONSULTA (gerencia) solo ve la lista de Ejecutados, de solo lectura */
 if(S.user.rol==='CONSULTA'){S.ejeTab='ejec';$('#main').innerHTML=`<div class="tools"><div><b style="font-size:16px">Despachos ejecutados</b><div class="muted" style="font-size:11.5px">${BIZ[S.biz].n} · lo que salió con boleta de SAP · toca un despacho para ver su detalle</div></div></div>`+ejecHtml();ejecWire();return}
 const all=recs().filter(x=>S.biz!=='P'||!D.miPl||x.pl===D.miPl),hoy=all.filter(x=>x.f===TODAY);
 const T={hoy:['Pendientes de hoy',hoy.filter(x=>saldo(x)>0&&x.st!=='no'&&x.req!=='rech')],
  ant:['Pendientes de días anteriores',all.filter(x=>pd(x.f)<pd(TODAY)&&saldo(x)>0&&(x.st==='par'||x.st==='prog')&&x.req!=='pend'&&x.req!=='rech')],
  prox:['Próximos días',all.filter(x=>pd(x.f)>pd(TODAY)&&pd(x.f)<=pd(addD(TODAY,7)))],
  reg:['Registrados hoy',all.filter(x=>x.entregas.some(e=>e.fe===TODAY))],
  ejec:['Ejecutados',[]]};
 if(!T[S.ejeTab])S.ejeTab='hoy';const r=T[S.ejeTab][1].sort((a,b)=>pd(a.f)-pd(b.f)||a.h.localeCompare(b.h));
 $('#main').innerHTML=`<div class="tools"><div><b style="font-size:16px;text-transform:capitalize">${largo(TODAY)}</b><div class="muted" style="font-size:11.5px">${BIZ[S.biz].n} · toca un despacho para ejecutarlo</div></div><span class="sp"></span>${puedeSalida()&&S.biz==='B'?'<button class="btn sec" onclick="formSalida()">− Salida de inventario</button>':''}<button class="btn" onclick="solicitar()">＋ Cliente sin programar</button><button class="btn sec" onclick="reporteDia()">⬇ Reporte del día</button><span class="clock" id="clk">${nowHM()}</span></div>
 <div class="tabs">${Object.entries(T).map(([k,v])=>`<button class="${S.ejeTab===k?'on':''}" onclick="S.ejeTab='${k}';render()">${v[0]}${k==='ejec'?'':k!=='reg'&&k!=='prox'&&v[1].length?`<b>${v[1].length}</b>`:` (${v[1].length})`}</button>`).join('')}</div>
 ${D.bolDesde?'<p class="muted" style="font-size:11.5px;margin:-4px 0 10px">Las salidas se registran solas con las boletas de SAP (cada 15 minutos). Lo programado se cierra al llegar su boleta.</p>':''}
 ${S.ejeTab==='ejec'?ejecHtml():`<div class="dl">${r.length?r.map(x=>{const i=stInfo(x);if(x.req==='pend')return `<div class="di" style="border-left-color:#3A6EA5;opacity:.85;cursor:default"><div class="top"><span>Hoy · ${x.h}</span><span>${x.id}</span></div><div class="c">${esc(x.cli)}</div><div class="p">${x.prod} · <b>${fmt(x.cant)}</b> ${BIZ[S.biz].u}</div><div class="ft"><span class="st s-lib">⏳ Esperando aprobación de Fernando</span> <span class="tag">sin programar</span></div></div>`;
  return `<div class="di ${i[2]}" onclick="${S.ejeTab==='reg'?`detalle('${x.id}')`:`ejecutar('${x.id}')`}"><div class="top"><span>${x.f===TODAY?'Hoy':x.f} · ${x.h}</span><span>${x.id}</span></div><div class="c">${esc(x.cli)}</div><div class="p">${x.prod} · <b>${fmt(saldo(x)||x.cant)}</b> ${BIZ[S.biz].u}${x.ent&&saldo(x)?` <span class="muted">(de ${fmt(x.cant)})</span>`:''}</div><div class="ft">${st(x)} ${trTxt(x)} <span class="tag">${esc(x.ase)}</span>${x.cur?' <span class="st s-par">⚠ En curado</span>':''}${autDe(x.id)?' <span class="st s-par">⏳ Esperando autorización de Fernando</span>':''}</div></div>`}).join(''):'<div class="card empty">No hay despachos en esta lista.</div>'}</div>`}`;
 if(S.ejeTab==='ejec')ejecWire();
 clearInterval(window._clk);window._clk=setInterval(()=>{const c=$('#clk');if(c)c.textContent=nowHM()},10000)}
let FOTO=null;
function fotoInput(id){return `<div class="photo"><div id="${id}P" class="muted">Aún sin foto</div>
 <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn sm" onclick="$('#${id}C').click()">📷 Tomar foto</button><button type="button" class="btn sec sm" onclick="$('#${id}').click()">🖼 Elegir de la galería</button></div>
 <input type="file" id="${id}C" accept="image/*" capture="environment" style="display:none" onchange="leerFoto(this,'${id}P')"><input type="file" id="${id}" accept="image/*" style="display:none" onchange="leerFoto(this,'${id}P')"></div>`}
function leerFoto(inp,pid){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=async()=>{FOTO=await reducirFoto(r.result);$('#'+pid).innerHTML=`<img src="${FOTO}">✔ Foto lista · si quiere cambiarla, use los botones`;inp.value=''};r.readAsDataURL(f)}
function ejecutar(id){if(enCurso(id))return;const x=recs().find(x=>x.id===id);FOTO=null;const tras=x.tipo==='Traslado',eqA=D.eqs.find(e=>e.c===x.eqC)||{};
 if(x.f!==TODAY&&pd(x.f)>pd(TODAY)){detalle(id);return}
 const bloq=S.biz==='P'&&(!x.cal||!x.cal.ok);
 const eqs=D.eqs.filter(e=>x.eqT?e.t===x.eqT:true);
 modal('Ejecutar despacho · '+x.id,`
 <div class="info"><span>Cliente: <b>${esc(x.cli)}</b></span><span>Asesor: <b>${esc(x.ase)}</b></span><span>Producto: <b>${x.prod}</b></span><span>Programado: <b>${fmt(x.cant)}</b> · saldo <b>${fmt(saldo(x))}</b></span><span>Fecha: <b>${x.f} ${x.h}</b></span><span>${trTxt(x)}</span></div>
 ${S.biz==='P'?(x.cal?`<div class="check ${x.cal.ok?'ok':'no'}">${x.cal.ok?'✔ <b>Liberado por Calidad</b>':'✕ <b>Rechazado por Calidad</b>'} · ${x.cal.u} a las ${x.cal.h} — ${esc(x.cal.nota)}</div>`:`<div class="check wa">⏳ <b>Esperando validación de Calidad.</b> Yobellssy Guardado o Cindy Peralta deben validar el producto antes de registrar la entrega.</div>`):''}
 <fieldset ${bloq?'disabled style="opacity:.45;border:0;padding:0;margin:0"':'style="border:0;padding:0;margin:0"'}>
 ${autDe(x.id)?`<div class="check wa">⏳ <b>Pidió despachar ${fmt(autDe(x.id).cant)}</b> (más que el saldo). Espere la autorización de Fernando; cuando llegue, registre esa cantidad.</div>`:''}
 <div class="two"><div class="fld"><label>Cantidad despachada</label><input type="number" id="eCant" value="${saldo(x)}" min="1"><div class="h">Normalmente igual o menor al saldo (${fmt(saldo(x))}); si es menor, el resto queda como saldo y se avisa a Fernando. Hasta ${Math.round((CFG.tolerancia||.1)*100)} % más solo con autorización de Fernando.</div></div>
 <div class="fld"><label>Fecha y hora del registro</label><input class="ro" readonly value="${fechaLarga()} · ${nowHM()}"><div class="h">Se toman solas del dispositivo al guardar.</div></div></div>
 ${tras?`<div class="check ok" style="margin-top:0">⇄ <b>Traslado a ${esc(x.cli.replace(/^Traslado → /,''))}.</b> Llene los datos de la boleta de remisión: al guardar se genera el PDF.</div>
 <div class="two"><div class="fld"><label>Motorista</label><input id="tMot" value="${esc(eqA.m||'')}" placeholder="Nombre completo"></div><div class="fld"><label>DNI o licencia del motorista</label><input id="tDni" value="${esc(eqA.dni||'')}"></div></div>
 <div class="two"><div class="fld"><label>Placa</label><input id="tPla" style="text-transform:uppercase"></div><div class="fld"><label>Vehículo <span class="muted" style="font-weight:400">(tipo, marca y color)</span></label><input id="tVeh" value="${esc(x.eqT||'')}"></div></div>
 <div class="two"><div class="fld"><label>Transportista</label><input id="tTra" value="${x.tr==='P'?'Transportes Platino':''}" placeholder="Empresa o persona que transporta"></div><div class="fld"><label>RTN del transportista <span class="muted" style="font-weight:400">(opcional)</span></label><input id="tRtn" inputmode="numeric"></div></div>
 <div class="two"><div class="fld"><label>N.º de documento SAP del traslado</label><input id="eBol" placeholder="Obligatorio"></div><div class="fld"><label>Foto de la carga <span class="muted" style="font-weight:400">(obligatoria)</span></label>${fotoInput('eFoto')}</div></div>`:` ${x.tr==='P'?`<div class="check ok" style="margin-top:0">🚚 <b>Transportes Platino:</b> el equipo y el motorista quedan en la boleta de SAP.</div>`:
 `<div class="check ok" style="margin-top:0">🚚 <b>Transporte del cliente:</b> los datos del motorista y del vehículo quedan en la boleta de SAP.</div>`}
 <div class="two"><div class="fld"><label>N.º de boleta SAP</label><input id="eBol" inputmode="numeric" placeholder="Obligatorio"><div class="h">Es la referencia para ver en SAP todo lo del despacho.</div></div><div class="fld"><label>Foto de la carga</label>${fotoInput('eFoto')}</div></div>`}
 ${tras?'':`<div class="two"><div class="fld"><label>Unidades de reposición <span class="muted" style="font-weight:400">(opcional)</span></label><input type="number" id="eRep" min="0" value="${x.repo||''}" placeholder="0"><div class="h">Producto que se repone al cliente (${esc(x.prod)}). Sale del inventario como «Reposición a cliente» con la misma boleta; no cuenta como despacho.</div></div>
 `}<div class="fld"><label>Notas <span class="muted" style="font-weight:400">(opcional)</span></label><textarea id="eNot" rows="2"></textarea></div>${tras?'':'</div>'}
 <button class="btn dk" style="width:100%" id="eSave">${tras?'Registrar traslado y generar boleta PDF':'Registrar despacho'}</button></fieldset>
 ${x.st==='prog'&&!x.ent&&pd(x.f)<=pd(TODAY)?`<button class="btn sec" style="width:100%;margin-top:8px" onclick="noVino('${x.id}')">✕ El cliente no vino · quitar de pendientes</button>`:''}`);
 if(!bloq)$('#eSave').onclick=async()=>{const c=+$('#eCant').value||0;if(c<=0){toast('Escribe la cantidad');return}
  const tope=saldo(x)+Math.floor(x.cant*(CFG.tolerancia||.1));if(c>tope){toast(`No se permite: el máximo con autorización es ${fmt(tope)} (${Math.round((CFG.tolerancia||.1)*100)} % sobre lo programado)`);return}
  const eq=x.tr==='P'?(x.eqC||''):'';
  const dni='';if(!$('#eBol').value.trim()){toast('Escribe el número de boleta SAP');$('#eBol').focus();return}
  const repo=$('#eRep')?Math.max(0,Math.round(+$('#eRep').value||0)):0;
  const foto=FOTO,rec={c,eq,dni,mot:'',placa:$('#ePla')?$('#ePla').value.trim():'',bol:$('#eBol').value.trim(),nota:$('#eNot').value.trim(),foto,habilitar:false,repo};
  if(tras){const v=k=>($('#'+k).value||'').trim(),falta=[['tMot','el motorista'],['tDni','el DNI o licencia'],['tPla','la placa'],['tVeh','el vehículo'],['tTra','el transportista']].find(([k])=>!v(k));
   if(falta){toast('Falta '+falta[1]);$('#'+falta[0]).focus();return}if(!FOTO){toast('La foto de la carga es obligatoria en los traslados');return}
   Object.assign(rec,{mot:v('tMot'),dni:v('tDni'),placa:v('tPla').toUpperCase(),rem:{veh:v('tVeh'),tra:v('tTra'),rtn:v('tRtn')}})}
  if(c>saldo(x)&&!confirm(`Va a despachar ${fmt(c)}, más que el saldo (${fmt(saldo(x))}). Se pedirá autorización a Fernando y deberá esperar su respuesta. ¿Continuar?`))return;
  if(c>saldo(x)){/* exceso: espera la respuesta del servidor (puede quedar pendiente de autorización) */
   const j=await guardar('ruta_despachar',{id,rec});if(!j)return;
   render();const y=recs().find(z=>z.id===id);if(y){const k=y.entregas.findIndex(e=>e.id===j.entrega.id);if(k>=0){y.entregas[k].fotoLocal=foto;(tras?boletaTras:recibo)(id,k)}}
   toast('Despacho registrado');return}
  /* 25-nov: en segundo plano. El comprobante sale al instante con lo registrado en el teléfono. */
  const neg=S.biz,eid='⏳'+(++tmpN),ent={id:eid,fe:TODAY,h:nowHM(),c,eq,placa:rec.placa,mot:rec.mot,dni:rec.dni,rem:rec.rem||null,bol:rec.bol,nota:rec.nota,u:S.user.n,fotoLocal:foto,repo:rec.repo||0};
  const loc=()=>enRec(neg,id,y=>{if(y.entregas.some(e=>e.id===eid))return;y.entregas.push(Object.assign({},ent));y.ent+=c;const sl=Math.max(0,y.cant-y.ent);y.st=sl>0?'par':'ent';y.sol=sl>0;if(sl>0&&!y.causa)y.causa='Cliente retira una parte'});
  const quedan=Math.max(0,saldo(x)-c);
  enFondo('ruta_despachar',{id,rec},quedan>0?`Despacho guardado. Quedó un saldo de ${fmt(quedan)}; se avisó a Fernando Murillo.`:'Despacho guardado'+(rec.repo?` · reposición ${fmt(rec.repo)}`:''),loc,
   j=>{enRec(neg,id,y=>{const e=y.entregas.find(e=>e.id===eid);if(e&&j.entrega)e.id=j.entrega.id})});
  render();const y=recs().find(z=>z.id===id);if(y){const k=y.entregas.findIndex(e=>e.id===eid);if(k>=0)(tras?boletaTras:recibo)(id,k)}}}

/* 12-dic (Diego): boleta de remisión en PDF de los traslados (jsPDF desde cdnjs). Se genera sola al registrar el traslado y se puede volver a bajar desde el detalle. */
let JSPDFP=null;
function cargarJsPDF(){return JSPDFP||(JSPDFP=new Promise((ok,ko)=>{if(window.jspdf)return ok();const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';sc.onload=ok;sc.onerror=()=>{JSPDFP=null;ko(new Error('No se pudo cargar el generador de PDF. Revise la conexión.'))};document.head.appendChild(sc)}))}
function pdfTraslado(x,e,i){const {jsPDF}=window.jspdf,d=new jsPDF({unit:'mm',format:'letter'}),W=215.9,M=14,R=e.rem||{},u=BIZ[S.biz].u;
 const ori=S.biz==='B'?'Planta de Bloques · San Pedro Sula':'Prefabricados · '+(x.pl||'San Pedro Sula'),dest=x.cli.replace(/^Traslado → /,''),fol=x.id+'-'+(i+1);
 const t=(txt,xx,yy,o)=>d.text(String(txt==null||txt===''?'—':txt),xx,yy,o||{});
 d.setFillColor(249,214,0);d.rect(0,0,W,4,'F');
 if(window.LOGO_L){try{const pr=d.getImageProperties(LOGO_L),h=17;d.addImage(LOGO_L,'PNG',M,8,pr.width*h/pr.height,h)}catch(er){}}
 d.setTextColor(18,19,15);d.setFont('helvetica','bold');d.setFontSize(16);t('BOLETA DE REMISIÓN',W-M,14,{align:'right'});
 d.setFont('helvetica','normal');d.setFontSize(10);t('Traslado entre establecimientos · '+BIZ[S.biz].n,W-M,20,{align:'right'});
 d.setFont('helvetica','bold');d.setFontSize(12);t('N.º '+fol,W-M,27,{align:'right'});
 let y=33;d.setDrawColor(249,214,0);d.setLineWidth(1);d.line(M,y,W-M,y);y+=8;
 const sec=(titulo,rows)=>{d.setFillColor(244,244,241);d.rect(M,y-5,W-2*M,7,'F');d.setFont('helvetica','bold');d.setFontSize(10);d.setTextColor(18,19,15);t(titulo,M+2,y);y+=7;
  const cw=(W-2*M)/2;rows.forEach((r,k)=>{const cx=M+2+(k%2)*cw;d.setFont('helvetica','normal');d.setFontSize(8);d.setTextColor(107,108,104);t(r[0],cx,y);
   d.setFont('helvetica','bold');d.setFontSize(10.5);d.setTextColor(29,30,26);t(d.splitTextToSize(String(r[1]||'—'),cw-6)[0],cx,y+5);if(k%2===1||k===rows.length-1)y+=12});y+=2};
 sec('Datos del traslado',[['Fecha de emisión',e.fe+' · '+e.h],['Fecha y hora de inicio del traslado',e.fe+' · '+e.h],['Punto de partida',ori],['Punto de llegada',dest],['Documento SAP',e.bol],['Despacho',x.id+(x.f?' · programado el '+x.f:'')]]);
 d.setFillColor(18,19,15);d.rect(M,y-5,W-2*M,7,'F');d.setTextColor(255,255,255);d.setFont('helvetica','bold');d.setFontSize(9.5);
 t('Cantidad',M+2,y);t('Unidad',M+32,y);t('Descripción',M+62,y);y+=8;d.setTextColor(29,30,26);d.setFont('helvetica','normal');d.setFontSize(11);
 t(fmt(e.c),M+2,y);t(u,M+32,y);t(x.prod,M+62,y);y+=3;d.setDrawColor(221,221,221);d.setLineWidth(.3);d.line(M,y,W-M,y);y+=9;
 sec('Transporte',[['Transportista',R.tra],['RTN del transportista',R.rtn||'—'],['Motorista',e.mot],['DNI o licencia',e.dni],['Vehículo',R.veh],['Placa',e.placa]].concat(e.eq?[['Equipo Platino',e.eq]]:[]));
 if(e.nota){d.setFont('helvetica','normal');d.setFontSize(8);d.setTextColor(107,108,104);t('Notas',M+2,y);d.setFontSize(10);d.setTextColor(29,30,26);const ln=d.splitTextToSize(e.nota,W-2*M-4).slice(0,3);d.text(ln,M+2,y+5);y+=6+ln.length*5}
 const fy=242,disp=fy-y-8;
 if(e.fotoLocal&&disp>25){try{const pr=d.getImageProperties(e.fotoLocal);let h=Math.min(disp,80),w=pr.width*h/pr.height;if(w>W-2*M){w=W-2*M;h=pr.height*w/pr.width}
   d.setFont('helvetica','normal');d.setFontSize(8);d.setTextColor(107,108,104);t('Foto de la carga',M+2,y);d.addImage(e.fotoLocal,/png/i.test(e.fotoLocal.slice(0,20))?'PNG':'JPEG',M+2,y+2,w,h)}catch(er){}}
 else if(e.foto&&/^http/.test(e.foto)){d.setFont('helvetica','normal');d.setFontSize(9);d.setTextColor(58,110,165);d.textWithLink('Ver la foto de la carga',M+2,y+2,{url:e.foto})}
 d.setDrawColor(29,30,26);d.setLineWidth(.3);const cw=(W-2*M-20)/3;
 [['Entregado por',e.u],['Motorista',e.mot],['Recibido por','Nombre, firma y fecha']].forEach((f,k)=>{const cx=M+k*(cw+10);d.line(cx,fy+14,cx+cw,fy+14);d.setFont('helvetica','bold');d.setFontSize(9);d.setTextColor(29,30,26);t(f[0],cx+cw/2,fy+19,{align:'center'});d.setFont('helvetica','normal');d.setFontSize(8);d.setTextColor(107,108,104);t(f[1],cx+cw/2,fy+23,{align:'center'})});
 d.setFontSize(7.5);d.setTextColor(150,150,145);t('Generado en Duracreto 360 el '+new Date().toLocaleString('es-HN')+' por '+S.user.n,W/2,273,{align:'center'});
 return d.output('blob')}
async function boletaTras(id,i){const x=recs().find(z=>z.id===id),e=x&&x.entregas[i];if(!e)return;
 modal('Boleta de remisión · '+x.id,`<p id="bpM" style="margin-top:0">Generando la boleta en PDF…</p><div class="share" id="bpB" style="display:none"><button class="btn dk" id="bpD">⬇ Descargar PDF</button><button class="btn wa" id="bpS">Compartir</button></div>
 <p class="muted" style="font-size:11px">Imprímala o compártala con el motorista; quien recibe firma en el destino.${e.foto&&/^http/.test(e.foto)?` La foto queda en Drive: <a target="_blank" href="${esc(e.foto)}">ver foto</a>.`:''}</p>`);
 try{await cargarJsPDF();const blob=pdfTraslado(x,e,i),name=`Boleta_remision_${x.id}-${i+1}.pdf`,url=URL.createObjectURL(blob);
  $('#bpM').innerHTML=`✔ Boleta <b>${x.id}-${i+1}</b> lista · ${esc(x.cli)} · ${fmt(e.c)} ${esc(x.prod)}`;$('#bpB').style.display='';
  const bajarPdf=()=>{const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove()};$('#bpD').onclick=bajarPdf;
  const f=new File([blob],name,{type:'application/pdf'});
  if(navigator.canShare&&navigator.canShare({files:[f]}))$('#bpS').onclick=()=>navigator.share({files:[f],title:'Boleta de remisión '+x.id}).catch(()=>{});else $('#bpS').style.display='none';
  bajarPdf()}
 catch(err){$('#bpM').textContent='✖ '+err.message}}
/* El cliente no vino (17-nov): el despachador lo quita de pendientes con su causa. Si vuelve, Fernando lo programa de nuevo. Los parciales siguen yendo a Fernando. */
function noVino(id){const x=recs().find(z=>z.id===id);const cs=(D.cau||[]).map(c=>c.c).filter(c=>!/reprogram/i.test(c));
 modal('El cliente no vino · '+x.id,`<p style="margin-top:0"><b>${esc(x.cli)}</b> · ${fmt(x.cant)} ${esc(x.prod)} · programado el ${x.f}</p>
 <div class="fld"><label>¿Por qué no se entregó?</label><select id="nvC"><option value="">— Seleccione —</option>${(cs.length?cs:['Cliente no se presentó','Cliente canceló','Falta de pago','Falla de montacargas','Sin causa conocida']).map(c=>`<option>${esc(c)}</option>`).join('')}</select></div>
 <p class="muted" style="font-size:12px">Sale de pendientes y libera el inventario comprometido. Se avisa a Fernando; si el cliente vuelve, él lo programa de nuevo.</p>
 <button class="btn dk" style="width:100%" id="nvOk">Quitar de pendientes</button>`);
 $('#nvOk').onclick=async()=>{const c=$('#nvC').value;if(!c){toast('Elija la causa');return}const neg=S.biz;enFondo('ruta_noVino',{id,causa:c},'Quitado de pendientes: '+esc(c),()=>enRec(neg,id,y=>{y.st='no';y.causa=c}));closeModal();render()}}
function solicitar(){
 modal('Cliente sin programar · solicitud a Fernando',`<p class="muted" style="font-size:12px;margin-top:0">Para clientes que llegan sin programación a retirar pocas unidades. Fernando la aprueba (si hay inventario) y aparece en tu lista para despacharla.</p>
 <div class="fld auto"><label>Cliente</label><input id="sCli" autocomplete="off" placeholder="Escribe 2–3 letras, o el nombre si es nuevo"><div class="sug" id="sSug"></div></div>
 <div class="fld"><label>Producto</label>${prodSel('sProd')}${tapaBox('sProd')}</div>
 <div class="two"><div class="fld"><label>Cantidad</label><input type="number" id="sCant" value="${S.biz==='B'?200:2}" min="1"></div><div class="fld"><label>Unidades de reposición <span class="muted" style="font-weight:400">(opcional)</span></label><input type="number" id="sRep" min="0" placeholder="0"><div class="h">Se descuentan del inventario como «Reposición a cliente» al despachar.</div></div></div>
 ${S.biz==='P'&&!D.miPl?plantaSel('sPl'):''}
 <div class="fld"><label>Transporte</label><div class="seg" id="sTr"><button data-t="C" class="on">Transporte del cliente</button><button data-t="P">Transportes Platino</button></div></div>
 <div class="fld"><label>Nota <span class="muted" style="font-weight:400">(opcional)</span></label><input id="sNot" placeholder="Ej. viene en pick-up, paga en caja"></div>
 <div id="sChk"></div><button class="btn dk" style="width:100%" id="sSave">Enviar solicitud a Fernando</button>`);
 let tr='C',ase='Sin asesor',tipo='Consumidor final';
 document.querySelectorAll('#sTr button').forEach(b=>b.onclick=()=>{tr=b.dataset.t;document.querySelectorAll('#sTr button').forEach(z=>z.classList.toggle('on',z===b))});
 $('#sCli').oninput=()=>{const q=nz($('#sCli').value);ase='Sin asesor';if(q.length<2){$('#sSug').style.display='none';return}const r=D.cli.filter(c=>nz(c.n).includes(q)).slice(0,6);
  $('#sSug').innerHTML=r.map(c=>`<div data-n="${esc(c.n)}"><span>${esc(c.n)}</span><small>${esc(c.a)}</small></div>`).join('')+`<div style="color:#3A6EA5">+ Cliente nuevo: «${esc($('#sCli').value)}»</div>`;$('#sSug').style.display='block';
  $('#sSug').querySelectorAll('div').forEach(e=>e.onclick=()=>{if(e.dataset.n){const c=D.cli.find(c=>c.n===e.dataset.n);$('#sCli').value=c.n;ase=c.a;tipo=c.t}$('#sSug').style.display='none'})};
 const chk=()=>{prodSegSync('sProd');tapaSync('sProd');const pr=prodVal('sProd'),pl=plantaVal('sPl'),tapa=tapaDe('sProd'),lib=invLibre(pr,TODAY,pl),libT=tapa?invLibre(tapa,TODAY,pl):Infinity,q0=+$('#sCant').value||0,q=q0+Math.max(0,+$('#sRep').value||0);
  $('#sChk').innerHTML=(lib===Infinity?'':`<div class="check ${q<=lib?'ok':'no'}">${q<=lib?'✔ Hay inventario':'✖ No alcanza el inventario'}: libre hoy ${fmt(Math.max(lib,0))} ${esc(pr)}.</div>`)+(tapa&&libT!==Infinity?`<div class="check ${q0<=libT?'ok':'no'}">${q0<=libT?'✔':'✖'} Tapa: libre hoy ${fmt(Math.max(libT,0))} ${esc(tapa)}.</div>`:'');$('#sSave').disabled=q>lib||q0>libT||q0<=0};
 ['#sProd','#sProdSeg','#sProdTapa','#sCant','#sRep'].concat($('#sPl')?['#sPl']:[]).forEach(s=>$(s).oninput=$(s).onchange=chk);chk();
 $('#sSave').onclick=async()=>{const cli=$('#sCli').value.trim();if(!cli){toast('Escribe el cliente');return}
  const tapa=tapaDe('sProd'),rec={cli,prod:prodVal('sProd'),cant:+$('#sCant').value,tr,nota:$('#sNot').value.trim(),planta:plantaVal('sPl'),repo:Math.max(0,Math.round(+$('#sRep').value||0))};
  const neg=S.biz,mk=r=>{const t={id:'⏳'+(++tmpN),f:iso(TODAY),h:nowHM(),cli:r.cli,ase:'',tipo:'',prod:r.prod,cant:r.cant,tr:r.tr,eqT:'',eqC:'',ent:0,entregas:[],causa:'',st:'Programado',cal:null,req:'Pendiente',reqBy:S.user.n,reqNota:r.nota,grp:'',pl:neg==='P'?(r.planta||D.miPl||'San Pedro Sula'):'',repo:r.repo||0};return ()=>{const R=recs(neg);if(!R.some(z=>z.id===t.id))R.push(conv(t))}};
  enFondo('ruta_solicitar',{rec},'Solicitud enviada a Fernando Murillo. Le llegará un aviso cuando la apruebe.',mk(rec));
  if(tapa){const r2=Object.assign({},rec,{prod:tapa,repo:0,nota:(rec.nota?rec.nota+' · ':'')+'tapa'});enFondo('ruta_solicitar',{rec:r2},'Solicitud de la tapa enviada',mk(r2))}
  closeModal();render()}}
function reporteDia(){const r=recs().filter(x=>x.f===TODAY&&x.req!=='pend'&&x.req!=='rech'&&(S.user.rol!=='DESPACHO'||true));const ent=[];r.forEach(x=>x.entregas.forEach(e=>ent.push([x,e])));
 const no=r.filter(x=>saldo(x)>0);const tp=r.reduce((s,x)=>s+x.cant,0),te=r.reduce((s,x)=>s+x.ent,0);
 const txt=`*Despachos · Reporte de despachos ${BIZ[S.biz].n}*\n${fechaLarga()}\nProgramado: ${fmt(tp)} · Despachado: ${fmt(te)} (${pct(tp?te/tp:NaN)})\n\n*Despachado (${ent.length})*\n${ent.map(([x,e])=>`• ${e.h} ${x.cli} — ${fmt(e.c)} ${x.prod}`).join('\n')||'—'}\n\n*No despachado (${no.length})*\n${no.map(x=>`• ${x.cli} — ${fmt(saldo(x))} ${x.prod}${x.causa?' ('+x.causa+')':''}`).join('\n')||'—'}\n\nRegistró: ${S.user.n}`;
 modal('Reporte del día · '+BIZ[S.biz].n,`<div class="grid g3" style="gap:8px;margin-bottom:12px"><div class="card kpi"><div class="l">Programado</div><div class="v">${fmt(tp)}</div></div><div class="card kpi"><div class="l">Despachado</div><div class="v">${fmt(te)}</div><div class="s">${pct(tp?te/tp:NaN)}</div></div><div class="card kpi"><div class="l">No despachado</div><div class="v">${fmt(tp-te)}</div><div class="s">${no.length} despachos</div></div></div>
 <b style="font-size:13px">Despachado</b><table><tr><th>Hora</th><th>Cliente</th><th>Producto</th><th class="num">Cant.</th><th>Equipo / placa</th></tr>${ent.map(([x,e])=>`<tr><td>${e.h}</td><td>${esc(x.cli)}</td><td>${x.prod}</td><td class="num">${fmt(e.c)}</td><td>${e.eq||e.placa||'—'}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">Nada despachado aún.</td></tr>'}</table>
 <b style="font-size:13px;display:block;margin-top:12px">No despachado</b><table><tr><th>Hora</th><th>Cliente</th><th>Producto</th><th class="num">Saldo</th><th>Estatus</th></tr>${no.map(x=>`<tr><td>${x.h}</td><td>${esc(x.cli)}</td><td>${x.prod}</td><td class="num">${fmt(saldo(x))}</td><td>${st(x)}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">Todo despachado.</td></tr>'}</table>
 <div class="share"><button class="btn dk" id="rdPdf">PDF</button><a class="btn wa" target="_blank" href="https://wa.me/?text=${encodeURIComponent(txt)}">WhatsApp</a><a class="btn ml" href="mailto:?subject=${encodeURIComponent('Reporte de despachos '+BIZ[S.biz].n+' · '+TODAY)}&body=${encodeURIComponent(txt.replace(/\*/g,''))}">Correo</a></div>`,1);
 $('#rdPdf').onclick=()=>printDoc('Reporte de despachos del día · '+BIZ[S.biz].n,fechaLarga(),`<div class="k"><div>Programado<b>${fmt(tp)}</b></div><div>Despachado<b>${fmt(te)}</b></div><div>No despachado<b>${fmt(tp-te)}</b></div><div>Cumplimiento<b>${pct(tp?te/tp:NaN)}</b></div></div>
 <h2>Despachado · ${ent.length}</h2><table><tr><th>Hora</th><th>Cliente</th><th>Asesor</th><th>Producto</th><th class="n">Cantidad</th><th>Equipo / placa</th><th>Motorista</th><th>DNI</th><th>Boleta SAP</th></tr>${ent.map(([x,e])=>`<tr><td>${e.h}</td><td>${esc(x.cli)}</td><td>${esc(x.ase)}</td><td>${x.prod}</td><td class="n">${fmt(e.c)}</td><td>${e.eq||e.placa||'—'}</td><td>${esc(e.mot)}</td><td>${e.dni||'—'}</td><td>${e.bol||'—'}</td></tr>`).join('')}</table>
 <h2>No despachado · ${no.length}</h2><table><tr><th>Hora</th><th>Cliente</th><th>Asesor</th><th>Producto</th><th class="n">Pendiente</th><th>Motivo</th></tr>${no.map(x=>`<tr><td>${x.h}</td><td>${esc(x.cli)}</td><td>${esc(x.ase)}</td><td>${x.prod}</td><td class="n">${fmt(saldo(x))}</td><td>${x.causa||stInfo(x)[0]}</td></tr>`).join('')}</table>`,1)}

/* ========== VALIDACIÓN DE CALIDAD (Prefabricados) ========== */
/* 7-dic (Diego): desde que las salidas se toman de las boletas de SAP (5-dic), un despacho puede salir antes de que Calidad lo valide.
   Esos quedan pendientes para Calidad como «Ya se entregó · ¿fue validado?» hasta que registren su validación (respaldo). */
const CAL_POST_DESDE='5/12/2026';
/* 8-dic: Calidad de cada planta ve solo su planta (Javier Rodríguez = TGU; Yobellssy y Cindy = SPS); ADMIN ve todo */
const miPlCal=x=>!(D.miPl&&S.user.rol!=='ADMIN')||x.pl===D.miPl;
const calPost=()=>S.biz!=='P'?[]:recs().filter(x=>miPlCal(x)&&!x.cal&&x.ent>0&&(x.entregas||[]).some(e=>e.c>0&&pd(e.fe)>=pd(CAL_POST_DESDE)));
const entInfo=x=>{const e=(x.entregas||[]).filter(e=>e.c>0).slice(-1)[0];return e?{fe:e.fe,h:e.h||'',bol:e.bol||'',c:(x.entregas||[]).reduce((s,z)=>s+(z.c>0?z.c:0),0)}:null};
function vCal(){if(S.biz!=='P'){S.biz='P'}
 /* 30-nov: también los atrasados (antes solo hoy a +2 días: una solicitud aprobada con fecha pasada nunca le aparecía a Calidad) */
 const r=recs().filter(x=>miPlCal(x)&&pd(x.f)<=pd(addD(TODAY,2))&&(x.st==='prog'||x.st==='par')&&!x.cerr&&saldo(x)>0).sort((a,b)=>pd(a.f)-pd(b.f)||a.h.localeCompare(b.h));
 const pend=r.filter(x=>!x.cal&&x.req!=='pend'&&x.req!=='rech'),hechas=recs().filter(x=>miPlCal(x)&&x.cal&&x.cal.fe===TODAY);
 $('#main').innerHTML=`<div class="tools"><div><b style="font-size:16px;text-transform:capitalize">${largo(TODAY)}</b><div class="muted" style="font-size:11.5px">Prefabricados${D.miPl&&S.user.rol!=='ADMIN'?' · planta '+esc(D.miPl):''} · valida el producto antes de que se despache</div></div></div>
 <h3 style="font-size:14px">Por validar (${pend.length})</h3>
 <div class="dl">${pend.length?pend.map(x=>`<div class="di cal" onclick="validar('${x.id}')"><div class="top"><span>${x.f===TODAY?'Hoy':x.f} · ${x.h}${pd(x.f)<pd(TODAY)?' <b style="color:#D64534">· atrasado</b>':''}</span><span>${x.id}</span></div><div class="c">${esc(x.cli)}</div><div class="p">${x.prod} · <b>${fmt(saldo(x))}</b> piezas</div><div class="ft">${st(x)} ${trTxt(x)}${x.cur?' <span class="st s-par">⚠ Entrega en curado</span>':''}</div></div>`).join(''):'<div class="card empty">Nada pendiente por validar.</div>'}</div>
 ${(()=>{const L=calPost().sort((a,b)=>pd(b.entregas.slice(-1)[0].fe)-pd(a.entregas.slice(-1)[0].fe));return L.length?`<h3 style="font-size:14px;margin-top:18px">Ya se entregaron sin validación de Calidad (${L.length})</h3>
 <p class="muted" style="font-size:11.5px;margin:-4px 0 8px">Salieron con boleta de SAP antes de que Calidad los validara. Regístrenlos para que quede el respaldo.</p>
 <div class="dl">${L.map(x=>{const e=entInfo(x);return `<div class="di no" onclick="validar('${x.id}')"><div class="top"><span>Entregado ${e.fe}${e.h?' · '+esc(e.h):''}</span><span>${x.id}</span></div><div class="c">${esc(x.cli)}</div><div class="p">${x.prod} · <b>${fmt(e.c)}</b> piezas${e.bol?' · boleta '+esc(e.bol):''}</div><div class="ft"><span class="st s-rech">⚠ Ya se entregó · ¿fue validado por Calidad?</span>${x.cur?' <span class="st s-par">Entrega en curado</span>':''}</div></div>`}).join('')}</div>`:''})()}
 <h3 style="font-size:14px;margin-top:18px">Validadas hoy (${hechas.length})</h3>
 <div class="dl">${hechas.map(x=>`<div class="di ${x.cal.ok?'lib':'no'}" onclick="reciboCal('${x.id}')"><div class="top"><span>${x.cal.h} · ${esc(x.cal.u)}</span><span>${x.id}</span></div><div class="c">${esc(x.cli)}</div><div class="p">${x.prod} · ${fmt(x.cant)} piezas</div><div class="ft"><span class="st ${x.cal.ok?'s-lib':'s-rech'}">${x.cal.ok?'Cumple · autorizado':'No cumple'}</span> <span class="tag">ver comprobante</span></div></div>`).join('')}</div>`}
function validar(id){const x=recs().find(x=>x.id===id);FOTO=null;let ok=1;const post=x.ent>0&&!x.cal?entInfo(x):null,txtOk=post?'Registrar: cumplía':'Autorizar despacho',txtNo=post?'Registrar: no cumplía':'Registrar rechazo';
 modal('Validación de calidad · '+x.id,`<div class="info"><span>Cliente: <b>${esc(x.cli)}</b></span><span>Fecha: <b>${x.f} ${x.h}</b></span><span>Producto: <b>${x.prod}</b></span><span>Cantidad: <b>${fmt(post?post.c:saldo(x))}</b> piezas</span></div>
 ${post?`<div class="check no">⚠ <b>Este producto ya se entregó</b> el ${post.fe}${post.bol?' con la boleta '+esc(post.bol):''}, sin validación de Calidad en la app. ¿Fue validado por Calidad? Registra si cumplía o no; queda como respaldo.</div>`:''}
 ${x.cur?'<div class="check wa">⚠ <b>Entrega en curado.</b> El producto todavía no termina su curado; gerencia autorizó entregarlo. Con «Cumple» das el visto bueno para que salga así y queda registrado.</div>':''}
 <div class="fld"><label>${post?'¿El producto entregado cumplía?':'¿El producto cumple?'}</label><div class="seg" id="qOk"><button class="on" data-v="1">✔ ${post?'Cumplía':'Cumple'}</button><button data-v="0">✕ ${post?'No cumplía':'No cumple'}</button></div></div>
 <div class="fld"><label>Nota</label><textarea id="qNot" rows="2" placeholder="Ej. sin fisuras, curado completo, dimensiones correctas"></textarea></div>
 <div class="fld"><label>Fotografía <span class="muted" style="font-weight:400">(obligatoria)</span></label>${fotoInput('qFoto')}</div>
 <button class="btn ok" style="width:100%" id="qSave">${txtOk}</button>`);
 document.querySelectorAll('#qOk button').forEach(b=>b.onclick=()=>{ok=+b.dataset.v;document.querySelectorAll('#qOk button').forEach(z=>z.classList.toggle('on',z===b));$('#qSave').textContent=ok?txtOk:txtNo;$('#qSave').className='btn '+(ok?'ok':'no');$('#qSave').style.width='100%'});
 $('#qSave').onclick=async()=>{if(!FOTO){toast('La fotografía es obligatoria');return}const foto=FOTO;
  const neg=S.biz,nota=(post?`Validación posterior a la entrega (salió el ${post.fe}${post.bol?' con boleta '+post.bol:''}). `:'')+($('#qNot').value.trim()||(ok?'Conforme':'No conforme')),cal={ok:!!ok,nota,u:S.user.n,h:nowHM(),fe:TODAY,fotoLocal:foto};
  enFondo('ruta_calidad',{id,rec:{ok:!!ok,nota,foto}},post?'Validación registrada como respaldo':ok?'Despacho autorizado: ya aparece liberado para Heidi y Claudia':'Rechazo registrado: se avisó a Fernando',()=>enRec(neg,id,y=>{y.cal=Object.assign({},cal)}));
  render();reciboCal(id)}}

/* ========== COMPROBANTES ========== */
function demoFoto(txt){const c=document.createElement('canvas');c.width=600;c.height=380;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,600,380);gr.addColorStop(0,'#8d8f88');gr.addColorStop(1,'#5f615b');g.fillStyle=gr;g.fillRect(0,0,600,380);
 g.fillStyle='#c9cbc4';for(let i=0;i<5;i++)g.fillRect(40+i*110,200-i%2*30,90,140+i%2*30);g.fillStyle='#fff';g.font='600 22px Poppins';g.textAlign='center';g.fillText(txt,300,60);return c.toDataURL()}
function drawRecibo(cv,o,cb){const W=720,img=new Image();img.onload=()=>{const ph=Math.round(img.height*(W-60)/img.width);const lines=o.rows.length;const H=150+ph+40+lines*34+90;cv.width=W;cv.height=H;const g=cv.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#12130F';g.fillRect(0,0,W,110);g.fillStyle=o.col;g.fillRect(0,110,W,8);
 g.fillStyle='#fff';g.font='700 30px Poppins';g.textAlign='left';g.fillText('DURACRETO',30,52);g.fillStyle='#F9D600';g.fillText('360',222,52);
 g.fillStyle='#cfcfc9';g.font='400 17px Poppins';g.fillText(o.sub,30,84);g.fillStyle='#fff';g.font='600 20px Poppins';g.textAlign='right';g.fillText(o.title,W-30,52);g.font='400 16px Poppins';g.fillStyle='#cfcfc9';g.fillText(o.folio,W-30,84);
 g.drawImage(img,30,140,W-60,ph);let y=140+ph+44;g.textAlign='left';
 o.rows.forEach(([k,v])=>{g.fillStyle='#6b6c68';g.font='400 17px Poppins';g.fillText(k,30,y);g.fillStyle='#1d1e1a';g.font='600 18px Poppins';g.fillText(String(v).slice(0,46),250,y);y+=34});
 g.fillStyle=o.okCol;g.fillRect(30,y,W-60,52);g.fillStyle='#fff';g.font='700 20px Poppins';g.textAlign='center';g.fillText(o.banner,W/2,y+34);cb&&cb()};img.src=o.foto}
function recibo(id,i){const x=recs().find(x=>x.id===id),e=x.entregas[i];const foto=e.fotoLocal||demoFoto(e.foto?'Foto guardada en Drive':'Sin foto');
 const rows=[['Fecha y hora',(e.fe||x.f)+' · '+e.h],['Cliente',x.cli],['Asesor',x.ase],['Producto',x.prod],['Despachado',fmt(e.c)+' '+BIZ[S.biz].u],['Saldo pendiente',fmt(saldo(x))],['Transporte',x.tr==='P'?'Transportes Platino · '+(e.eq||''):'Del cliente'+(e.placa?' · '+e.placa:'')],['Boleta SAP',e.bol||'—']];if(e.mot)rows.push(['Motorista',e.mot]);if(e.dni)rows.push(['DNI motorista',e.dni]);rows.push(['Registró',e.u]);if(e.nota)rows.push(['Notas',e.nota]);
 const txt=`*Duracreto · Comprobante de despacho ${x.id}*\n${BIZ[S.biz].n}\nFecha: ${e.fe||x.f} ${e.h}\nCliente: ${x.cli}\nAsesor: ${x.ase}\nProducto: ${x.prod}\nDespachado: ${fmt(e.c)} ${BIZ[S.biz].u}\nSaldo pendiente: ${fmt(saldo(x))}\nTransporte: ${x.tr==='P'?'Transportes Platino '+e.eq:'Del cliente'+(e.placa?' '+e.placa:'')}\nBoleta SAP: ${e.bol||'—'}${e.mot?'\nMotorista: '+e.mot:''}${e.dni?'\nDNI: '+e.dni:''}${e.nota?'\nNotas: '+e.nota:''}\nRegistró: ${e.u}`;
 modal('Comprobante de despacho',`<div class="rc"><canvas id="rcv"></canvas></div>
 <div class="share"><a class="btn wa" target="_blank" href="https://wa.me/?text=${encodeURIComponent(txt)}">WhatsApp</a><a class="btn ml" href="mailto:?subject=${encodeURIComponent('Comprobante de despacho '+x.id+' · '+x.cli)}&body=${encodeURIComponent(txt.replace(/\*/g,''))}">Correo</a><button class="btn sec" onclick="bajar('${x.id}')">Descargar imagen</button></div>
 <p class="muted" style="font-size:11px;text-align:center">El despachador comparte un <b>mensaje con los detalles</b>.${e.foto&&/^http/.test(e.foto)?` La foto queda en Drive: <a target="_blank" href="${esc(e.foto)}">ver foto</a>.`:''}</p>`);
 drawRecibo($('#rcv'),{title:'COMPROBANTE DE DESPACHO',sub:BIZ[S.biz].n+' · '+(x.tr==='P'?'Transportes Platino':'Transporte del cliente'),folio:x.id+'-'+(i+1),col:BIZ[S.biz].c==='#F2F2EE'?'#A0A19F':BIZ[S.biz].c,foto,rows,okCol:saldo(x)?'#E08A00':'#2E9B57',banner:saldo(x)?'DESPACHO PARCIAL · SALDO '+fmt(saldo(x)):'DESPACHO COMPLETO'})}
function reciboCal(id){const x=recs().find(x=>x.id===id),q=x.cal;const foto=q.fotoLocal||demoFoto(q.foto?'Foto guardada en Drive':'Sin foto');
 const rows=[['Fecha y hora',(q.fe||TODAY)+' · '+q.h],['Cliente',x.cli],['Programado',x.f+' · '+x.h],['Producto',x.prod],['Cantidad',fmt(saldo(x)||x.cant)+' piezas'],['Resultado',q.ok?'Cumple':'No cumple'],['Nota',q.nota],['Validó',q.u]];
 modal('Comprobante de validación de calidad',`<div class="rc"><canvas id="rcv"></canvas></div>
 <div class="share"><button class="btn wa" onclick="compartirImg('${x.id}')">Compartir imagen (WhatsApp)</button><button class="btn ml" onclick="compartirImg('${x.id}',1)">Correo</button><button class="btn sec" onclick="bajar('${x.id}')">Descargar imagen</button></div>
 <p class="muted" style="font-size:11px;text-align:center">Calidad comparte <b>solo la imagen</b>. En el teléfono se abre el menú de compartir (WhatsApp, correo…) con la imagen adjunta.</p>`);
 drawRecibo($('#rcv'),{title:'VALIDACIÓN DE CALIDAD',sub:'Prefabricados · Control de Calidad',folio:x.id+'-QC',col:'#8a63c7',foto,rows,okCol:q.ok?'#2E9B57':'#D64534',banner:q.ok?'CUMPLE · DESPACHO AUTORIZADO':'NO CUMPLE · DESPACHO RETENIDO'})}
function bajar(id){const a=document.createElement('a');a.href=$('#rcv').toDataURL('image/png');a.download='Comprobante_'+id+'.png';a.click()}
async function compartirImg(id,mail){const b=await new Promise(r=>$('#rcv').toBlob(r,'image/png'));const f=new File([b],'Validacion_'+id+'.png',{type:'image/png'});
 if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Validación de calidad '+id})}catch(e){}}else{bajar(id);toast('En la computadora se descarga la imagen para adjuntarla'+(mail?' al correo':' en WhatsApp Web'))}}

/* ========== INVENTARIO ========== */
/* ========== INVENTARIO (primera y segunda) ========== */
const SEGS=' (segunda)',esSeg=p=>String(p||'').endsWith(SEGS),baseDe=p=>esSeg(p)?String(p).slice(0,-SEGS.length):String(p||'');
const MOTIVOS=[['Reposición a cliente',1],['Reclamo de cliente',1],['Daño (pinza / manipulación)',0],['Pruebas de laboratorio (Calidad)',0],['Traslado a sucursal',1],['A ripio (desecho)',0],['Reclasificado de segunda a primera',0]];
const puedeSalida=()=>['ADMIN','PROGRAMADOR'].includes(S.user.rol)||(S.user.rol==='DESPACHO'&&S.user.biz.includes('B'));
const puedeConteo=()=>['ADMIN','PROGRAMADOR'].includes(S.user.rol);
/* Comprometido (17-nov): TODO lo pendiente de entregar — programado, parcial o solicitado, de cualquier fecha (incluye atrasados). Lo calcula el servidor sobre toda la base. */
const PLANTAS=['San Pedro Sula','Tegucigalpa'];
/* Inventario del negocio; en Prefabricados suma las plantas elegidas (pl = una planta o 'Ambas') */
function invItems(pl,b){if((b||S.biz)!=='P')return D.invB||[];pl=pl||S.invPl||'Ambas';const g={};
 (D.invP||[]).filter(i=>pl==='Ambas'||i.pl===pl).forEach(i=>{const o=g[i.p]||(g[i.p]={p:i.p,base:i.base,seg:i.seg,curLib:{}});
  ['ini','prod','cur','des','aSeg','segIn','dsp','sal','aj','rip','disp','comp','compAtr','compPed','compInf','min','max','ren','renIdeal'].forEach(k=>o[k]=(o[k]||0)+(+i[k]||0));o.renDias=Math.max(o.renDias||0,+i.renDias||0);Object.entries(i.curLib||{}).forEach(([d,q])=>o.curLib[d]=(o.curLib[d]||0)+q)});
 return Object.values(g)}
const invDe=(p,pl)=>invItems(pl).find(i=>i.p===p);
function compProx(p,pl){const i=invDe(p,pl);if(i&&i.comp!=null)return i.comp;return recs().filter(x=>x.prod===p&&(x.st==='prog'||x.st==='par')&&x.req!=='rech').reduce((s,x)=>s+saldo(x),0)}
const compCell=(i,c)=>`<td class="num" title="Todo lo pendiente de entregar: programado, parcial o solicitado (cualquier fecha) y lo vendido o apartado formalmente sin programar. Los apartados sin documento (sin pago) no se cuentan.">${fmt(c)}${i.compInf?`<small class="muted" style="display:block;font-size:10.5px">+ ${fmt(i.compInf)} apartado sin pago (no bloquea)</small>`:''}${i.compAtr?`<small class="muted" style="display:block;font-size:10.5px">${fmt(i.compAtr)} atrasado</small>`:''}${i.compPed?`<small class="muted" style="display:block;font-size:10.5px">${fmt(i.compPed)} vendido o apartado sin programar</small>`:''}</td>`;
const estInv=(lib,i)=>lib<0?'<span class="pill">Faltante</span>':i&&i.min>0&&i.disp<=i.min?'<span class="pill min">Stock mínimo</span>':lib===0?'<span class="pill o">Sin existencia</span>':'<span class="pill g">OK</span>';
/* Días de producción (23-nov): cuántos días de producción faltan para llegar al stock mínimo o, si lo comprometido es mayor, para cubrir lo comprometido.
   Meta = el mayor entre mínimo y comprometido; falta = meta − (stock + en curado). Rendimiento: el de las secciones de producción (Prefabricados › Productos; Bloques › unidades por ciclo × ciclos por turno × turnos). */
/* 30-nov (gerencia): el ritmo es el REAL — promedio por día de los últimos 30 días, contando solo los días en que se fabricó el producto.
   Si no se fabricó en 30 días se usa la capacidad instalada y se indica. */
const cubierto=(i,c)=>{const meta=Math.max(i.min||0,c||0);return !meta||meta-(i.disp+i.cur)<=0};
const ritmoTxt=i=>i.renDias?`ritmo real ${fmt(i.ren)}/día (${i.renDias} día${i.renDias>1?'s':''} con producción en 30)`:`sin producción en 30 días: capacidad instalada ${fmt(i.ren)}/día`;
function diasProd(i,c){const meta=Math.max(i.min||0,c||0),falta=meta-(i.disp+i.cur);
 if(!meta||falta<=0)return '<td class="num"><span class="muted">Cubierto</span></td>';
 const para=(c||0)>(i.min||0)?'lo comprometido':'el mínimo';
 if(!(i.ren>0))return `<td class="num" title="No se fabricó en los últimos 30 días y no hay capacidad cargada"><span class="pill o">Sin producción</span><small class="muted" style="display:block;font-size:10.5px">faltan ${fmt(falta)} para ${para}</small></td>`;
 const d=Math.ceil(falta/i.ren);return `<td class="num" title="${ritmoTxt(i)}"><b>${d} día${d>1?'s':''}</b>${i.renDias?'':' <span class="pill o" title="Capacidad instalada">ideal</span>'}<small class="muted" style="display:block;font-size:10.5px">${fmt(falta)} para ${para} · ${i.renDias?fmt(i.ren)+'/día real':'capacidad '+fmt(i.ren)+'/día'}</small></td>`}
/* 25-nov: tabla de stock común al Dashboard y a Inventario (mismos títulos, mismo orden de productos: el del catálogo, columna «Orden») */
const STK_COLS=`<th class="num" title="Stock en patio (ya curado) + en curado">Stock total</th><th class="num" title="Todo lo vendido y programado pendiente de entregar (cualquier fecha) y lo apartado en pedidos. Al entregar se rebaja solo.">Comprometido</th><th class="num" title="Stock total − comprometido: lo libre para vender">Stock disponible</th><th class="num">Stock mínimo</th><th>Estado</th><th class="num" title="Días de producción para llegar al mínimo o, si lo comprometido es mayor, para cubrirlo">Días de producción</th>`;
function celdasStock(i,seg){const c=compProx(i.p),cur=seg?0:(i.cur||0),tot=i.disp+cur,lib=tot-c;
 return `<td class="num"><b>${fmt(tot)}</b>${cur?`<small class="muted">${fmt(cur)} en curado</small>`:''}</td>${compCell(i,c)}<td class="num"><b class="${lib<0?'dn':''}">${fmt(lib)}</b></td><td class="num">${i.min?fmt(i.min):'<span class="muted">—</span>'}</td><td>${estInv(lib,seg?null:i)}</td>${seg?'<td class="num"><span class="muted">—</span></td>':diasProd(i,c)}`}
const segVisibles=(seg,todos)=>seg.filter(i=>todos||i.disp||compProx(i.p));
/* Totales para el KPI «Stock disponible» (primera y segunda) */
/* Totales de la tabla de stock (30-nov: indicadores = la tabla totalizada; primera y segunda) */
function stockTot(inv){let tot=0,comp=0;inv.forEach(i=>{tot+=i.disp+(i.seg?0:(i.cur||0));comp+=compProx(i.p)});return {tot,comp,lib:tot-comp}}
const COLG=n=>`<colgroup><col style="width:26%">${'<col>'.repeat(n)}</colgroup>`;
/* Stock mínimo (20-nov, Prefabricados): aviso moderado, no de urgencia */
const enMinimo=pl=>invItems(pl).filter(i=>!i.seg&&i.min>0&&i.disp<=i.min);
function avisoMinHTML(pl){const L=enMinimo(pl);if(!L.length)return '';
 return `<div class="avmin"><b>Stock mínimo${pl&&pl!=='Ambas'?' · '+esc(pl):''}:</b> ${L.length} producto${L.length>1?'s':''} en su mínimo o por debajo. ${L.map(i=>`${esc(i.p)} <span class="muted">${fmt(i.disp)} de ${fmt(i.min)}</span>`).join(' · ')}</div>`}
document.head.insertAdjacentHTML('beforeend','<style>.pill.sap{background:#E3ECF7;color:#2f5d8f;font-size:10px;padding:1px 6px}.pill.min{background:#FFF4E2;color:#8a5600;border:1px solid #F4D7A6}.avmin{background:#FFF8EC;border:1px solid #F4D7A6;border-left:5px solid #F49A29;color:#5c4210;border-radius:10px;padding:9px 12px;font-size:12.5px;margin:0 0 12px;line-height:1.55}body.dark .avmin{background:#3a2f1c;color:#f3dfb7;border-color:#6b5428}body.dark .pill.min{background:#3a2f1c;color:#f3dfb7;border-color:#6b5428}</style>');
function vInv(){const b=S.biz,inv=invItems(),cont=D.conteo[b],movs=D['mov'+b]||[];
 const conteoTxt=cont?`Conteo físico inicial: <b>${esc(cont)}</b>.`:'<b>Falta cargar el conteo físico inicial:</b> hasta entonces las cifras no son definitivas y la programación no se bloquea por inventario.';
 const herr=`<div class="tools" style="margin:0">${puedeSalida()&&b==='B'?'<button class="btn" onclick="formSalida()">− Salida de inventario</button>':''}${puedeConteo()?'<button class="btn sec" onclick="formConteo()">Cargar conteo inicial</button>':''}</div>`;
 let h;

 if(b==='P'){const pl=S.invPl||(S.invPl=D.miPl||'Ambas'),cs=D.conteosP||{};
  h=`<div class="rhead"><div><h2 style="margin:0">Inventario · Prefabricados</h2><div class="rper">Piezas · cada planta desde su conteo físico</div></div><span class="sp"></span><div class="subtabs" style="margin:0">${['San Pedro Sula','Tegucigalpa','Ambas'].map(k=>`<button class="${k===pl?'on':''}" onclick="S.invPl='${k}';render()">${k==='San Pedro Sula'?'SPS':k==='Tegucigalpa'?'TGU':'Ambas'}</button>`).join('')}</div>${herr}</div>
  <div class="demo">Primera se alimenta de la producción liberada del módulo Prefabricados (pasa a disponible en su fecha de liberación). Lo que Calidad clasifica como <b>Segunda</b> pasa a segunda; <b>Desecho</b> se pierde. <b>Stock disponible</b> = stock total (en patio + en curado) − <b>todo lo comprometido</b>. ${PLANTAS.map(k=>cs[k]?`${k}: conteo del <b>${esc(cs[k])}</b>.`:`<b>${k}: falta el conteo físico</b> (no bloquea la programación).`).join(' ')}</div>${avisoMinHTML(pl)}`}

 {const pri=inv.filter(i=>!i.seg),seg=inv.filter(i=>i.seg),rip=seg.reduce((s,i)=>s+i.rip,0)+pri.reduce((s,i)=>s+i.rip,0);
  const mes=iso(TODAY).slice(0,7),ripMes=movs.filter(m=>m.m==='A ripio (desecho)'&&m.f.slice(0,7)===mes).reduce((s,m)=>s-m.q,0);
  const tP=pri.reduce((s,i)=>s+i.disp,0),tS=seg.reduce((s,i)=>s+i.disp,0);
  const kp=(l,v,s,c)=>`<div class="rk ${c||''}"><span>${l}</span><b>${v}</b><small>${s}</small></div>`;
  if(b==='B')h=`<div class="rhead"><div><h2 style="margin:0">Inventario · Bloques</h2><div class="rper">Unidades · desde el conteo físico inicial</div></div><span class="sp"></span>${herr}</div>
  <div class="demo">Primera se alimenta de la producción de Duracreto 360 (pasa a disponible a los 3 días). Lo que Calidad clasifica como <b>Segunda</b> pasa de primera a segunda (vendible a menor precio); <b>Desecho</b> y <b>Daño</b> se pierden. Lo que sale <b>a ripio</b> es desecho definitivo. <b>Stock disponible</b> = stock total (en patio + en curado) − <b>todo lo comprometido</b> (programado, parcial o solicitado, de cualquier fecha, incluidos los atrasados). ${conteoTxt}</div>`;
  h+=`  <div class="rks" style="grid-template-columns:repeat(4,1fr)">${kp('Stock de primera',fmt(tP),pri.reduce((s,i)=>s+i.cur,0)?fmt(pri.reduce((s,i)=>s+i.cur,0))+' más en curado':'en patio','ok')}${kp('Stock de segunda',fmt(tS),'vendible a menor precio','pe')}
   ${kp('A ripio (desecho)',fmt(rip),'desde el conteo · '+fmt(ripMes)+' este mes','al')}${kp('Pasó a segunda (Calidad)',fmt(pri.reduce((s,i)=>s+i.aSeg,0)),'desde el conteo')}</div>
  <div class="card" style="margin-bottom:14px"><div class="tools" style="margin:0 0 8px"><h3 style="margin:0">Stock de primera</h3><span class="sp"></span><label class="segsw" style="margin:0"><input type="checkbox" id="invDet" ${S.invDet?'checked':''} onchange="S.invDet=this.checked;render()"> <span>Ver detalle de movimientos</span></label></div><div class="tsc"><table class="invt stk pri ${S.invDet?'det':''}">${S.invDet?'':COLG(6)}<thead><tr><th>Producto</th>${S.invDet?`<th class="num">Inicial</th><th class="num">${b==='B'?'+ Producción (D360)':'+ Producción liberada'}</th><th class="num">− Desecho y daño</th><th class="num">− Pasa a segunda</th><th class="num">− Despachado</th><th class="num">± Salidas y ajustes</th><th class="num">= Stock en patio</th><th class="num">En curado</th>`:''}${STK_COLS}</tr></thead><tbody>
  ${pri.map(i=>`<tr><td><b>${esc(i.p)}</b></td>${S.invDet?`<td class="num muted">${fmt(i.ini)}</td><td class="num">${fmt(i.prod)}</td><td class="num">${fmt(i.des)}</td><td class="num">${fmt(i.aSeg)}</td><td class="num">${fmt(i.dsp)}</td><td class="num">${fmt(i.sal+i.aj)}</td><td class="num">${fmt(i.disp)}</td><td class="num">${i.cur?fmt(i.cur):'<span class="muted">—</span>'}</td>`:''}${celdasStock(i)}</tr>`).join('')}</tbody></table></div>
  <p class="muted" style="font-size:11px;margin:6px 0 0"><b>Stock total</b> = lo que hay en patio ya curado + lo que está en curado. <b>Stock disponible</b> = stock total − comprometido (lo libre para vender). <b>Comprometido</b> se rebaja solo cuando se registra la entrega. <b>Días de producción</b>: para llegar al mínimo o, si lo comprometido es mayor, para cubrirlo (cuenta lo que está en curado), al <b>ritmo real</b>: promedio por día de los últimos 30 días, contando solo los días en que se fabricó el producto${b==='P'?' en cada planta':''}. Si no se fabricó en 30 días se usa la capacidad instalada (marca «ideal»).</p></div>
  <div class="card" style="margin-bottom:14px"><h3>Stock de segunda <small>vendible a menor precio · se programa y despacha como cualquier producto</small></h3><div class="tsc"><table class="invt stk ${S.invDet?'det':''}">${S.invDet?'':COLG(6)}<thead><tr><th>Producto</th>${S.invDet?'<th class="num">Inicial</th><th class="num">+ Entra de Calidad</th><th class="num">− Despachado</th><th class="num">− A ripio</th><th class="num">± Otros movimientos</th>':''}${STK_COLS}</tr></thead><tbody>
  ${segVisibles(seg,S.invDet).map(i=>`<tr><td><b>${esc(i.p)}</b></td>${S.invDet?`<td class="num muted">${fmt(i.ini)}</td><td class="num">${fmt(i.segIn)}</td><td class="num">${fmt(i.dsp)}</td><td class="num ${i.rip?'dn':''}">${fmt(i.rip)}</td><td class="num">${fmt(i.sal+i.aj+i.rip)}</td>`:''}${celdasStock(i,1)}</tr>`).join('')}</tbody></table></div>${!S.invDet&&seg.some(i=>!i.disp&&!compProx(i.p))?`<p class="muted" style="font-size:11px;margin:6px 0 0">Se ocultan ${seg.filter(i=>!i.disp&&!compProx(i.p)).length} productos de segunda sin existencia; «Ver detalle de movimientos» los muestra todos.</p>`:''}</div>`;
  if(b==='B'){const dias=[...new Set(D.prodD.map(p=>p.f))].sort((a,z)=>pd(a)-pd(z)).slice(-7),pr=[...new Set(D.prodD.filter(p=>dias.includes(p.f)).map(p=>p.p))];
  h+=`<div class="card" style="margin-bottom:14px"><h3>Producción reportada en Duracreto 360 <small>últimos días con producción · unidades</small></h3><div style="overflow-x:auto"><table><tr><th>Producto</th>${dias.map(d=>`<th class="num">${d.slice(0,-5)}</th>`).join('')}<th class="num">Total</th></tr>${pr.map(p=>{const v=dias.map(d=>D.prodD.filter(x=>x.f===d&&x.p===p).reduce((s,x)=>s+x.u,0));return `<tr><td><b>${esc(p)}</b></td>${v.map(n=>`<td class="num">${n?fmt(n):'—'}</td>`).join('')}<td class="num"><b>${fmt(v.reduce((a,b)=>a+b,0))}</b></td></tr>`}).join('')}</table></div></div>`}}
 h+=`<div class="card" id="movCard"></div>`;
 $('#main').innerHTML=h;listaMovs()}
/* Lista «Salidas y traslados» con filtros, totales por motivo y Excel */
function filtMovs(){const F=S.movF||(S.movF={d1:iso(fd(new Date(pd(TODAY).getFullYear(),pd(TODAY).getMonth(),1))),d2:iso(TODAY),p:'',c:'',m:''});
 return {F,L:(D['mov'+S.biz]||[]).filter(m=>m.f>=F.d1&&m.f<=F.d2&&(!F.p||baseDe(m.p)===F.p)&&(!F.c||(F.c==='seg')===esSeg(m.p))&&(!F.m||(m.m||'Ajuste sin motivo')===F.m)).sort((a,b)=>b.f.localeCompare(a.f))}}
function listaMovs(){const {F,L}=filtMovs(),todos=D['mov'+S.biz]||[],bases=[...new Set(todos.map(m=>baseDe(m.p)))].sort(),mots=[...new Set(todos.map(m=>m.m||'Ajuste sin motivo'))].sort();
 const tot={};L.forEach(m=>{const k=m.m||'Ajuste sin motivo';tot[k]=tot[k]||{n:0,q:0,o:0};tot[k].n++;tot[k].q+=m.q;if(m.q<0)tot[k].o-=m.q});
 $('#movCard').innerHTML=`<h3>Salidas y traslados <small>${L.length} movimientos</small></h3>
 <div class="tools"><input type="date" id="mD1" value="${F.d1}"><input type="date" id="mD2" value="${F.d2}">
  <select id="mP"><option value="">Todos los productos</option>${bases.map(p=>`<option ${p===F.p?'selected':''}>${esc(p)}</option>`).join('')}</select>
  <select id="mC"><option value="">Primera y segunda</option><option value="pri" ${F.c==='pri'?'selected':''}>Primera</option><option value="seg" ${F.c==='seg'?'selected':''}>Segunda</option></select>
  <select id="mM"><option value="">Todos los motivos</option>${mots.map(m=>`<option ${m===F.m?'selected':''}>${esc(m)}</option>`).join('')}</select><span class="sp"></span><button class="btn sec sm" id="mX">Excel</button></div>
 <div class="mtot">${Object.entries(tot).sort((a,b)=>a[1].q-b[1].q).map(([k,v])=>`<div class="${k==='A ripio (desecho)'?'rip':''}"><span>${esc(k)}</span><b>${fmt(v.o||Math.abs(v.q))}</b><small>${v.n} mov.${v.q>0&&!v.o?' · entra':''}</small></div>`).join('')||'<span class="muted">Sin movimientos en el filtro.</span>'}</div>
 ${L.length?`<div style="overflow-x:auto;max-height:460px"><table><tr><th>Fecha</th><th>Producto</th><th>Motivo</th><th class="num">Cantidad</th><th>Documento SAP</th><th>Cliente / sucursal · nota</th><th>Registró</th></tr>${L.slice(0,400).map(m=>`<tr><td>${isoDMY(m.f)}</td><td>${esc(m.p)}${esSeg(m.p)?'':''}</td><td>${esc(m.m||m.t)}</td><td class="num ${m.q<0?'':'up'}">${m.q>0?'+':''}${fmt(m.q)}</td><td>${esc(m.doc)||'—'}</td><td class="muted">${esc(m.nota)}</td><td class="muted">${esc(m.u)}</td></tr>`).join('')}</table></div>`:''}`;
 const set=(id,k)=>$(id).onchange=e=>{F[k]=e.target.value;listaMovs()};set('#mD1','d1');set('#mD2','d2');set('#mP','p');set('#mC','c');set('#mM','m');
 $('#mX').onclick=()=>{if(!window.XLSX){toast('No se pudo cargar el generador de Excel');return}const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(L.map(m=>({Fecha:isoDMY(m.f),Producto:m.p,Calidad:esSeg(m.p)?'Segunda':'Primera',Tipo:m.t,Motivo:m.m,Cantidad:m.q,'Documento SAP':m.doc,'Cliente / sucursal · nota':m.nota,'Registró':m.u}))),'Movimientos');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(Object.entries(tot).map(([k,v])=>({Motivo:k,Movimientos:v.n,Cantidad:v.q}))),'Totales por motivo');
  XLSX.writeFile(wb,'Despachos_Salidas_'+BIZ[S.biz].n+'_'+F.d1+'_'+F.d2+'.xlsx')}}
/* Formulario «Salida de inventario» (Jordi, Fernando, ADMIN) */
function formSalida(){const neg='B',ps=(D.prodB||[]);const lista=[...new Set(ps.map(baseDe))];
 modal('Salida de inventario · Bloques',`
 <div class="two"><div class="fld"><label>Producto</label><select id="sP">${lista.map(b=>`<option>${esc(b)}</option>${ps.includes(b+SEGS)?`<option>${esc(b+SEGS)}</option>`:''}`).join('')}</select><div class="h" id="sPh"></div></div>
 <div class="fld"><label>Cantidad</label><input type="number" id="sQ" min="1" inputmode="numeric"></div></div>
 <div class="fld"><label>Motivo</label><select id="sM"><option value="">— Seleccione —</option>${MOTIVOS.map(m=>`<option>${m[0]}</option>`).join('')}</select><div class="h" id="sMh"></div></div>
 <div class="two"><div class="fld"><label>Documento SAP <span id="sDreq" class="muted" style="font-weight:400">(opcional)</span></label><input id="sD" placeholder="000-028-08-…"></div>
 <div class="fld"><label>Fecha</label><input type="date" id="sF" value="${iso(TODAY)}"></div></div>
 <div class="fld"><label>Cliente o sucursal destino <span class="muted" style="font-weight:400">(opcional)</span></label><input id="sC"></div>
 <div class="fld"><label>Nota <span class="muted" style="font-weight:400">(opcional)</span></label><input id="sN"></div>
 <div class="check wa" style="font-size:11.5px">El paso de primera a segunda lo registra Calidad en Duracreto 360; aquí no se registra.</div>
 <button class="btn dk" style="width:100%" id="sOk">Registrar salida</button>`);
 const disp=p=>{const i=(D.invB||[]).find(z=>z.p===p);return i?i.disp:null};
 const upd=()=>{const m=MOTIVOS.find(x=>x[0]===$('#sM').value),p=$('#sP').value;$('#sDreq').textContent=m&&m[1]?'(obligatorio)':'(opcional)';$('#sDreq').style.color=m&&m[1]?'var(--bad)':'';
  const d=disp(p);$('#sPh').textContent=D.conteo.B&&d!=null?'Disponible: '+fmt(d):'';
  $('#sMh').innerHTML=m&&m[0]==='Reclasificado de segunda a primera'?`Resta de <b>${esc(baseDe(p)+SEGS)}</b> y suma a <b>${esc(baseDe(p))}</b>.`:m&&m[0]==='Traslado a sucursal'?'Se guarda como traslado.':m?'Se descuenta del producto elegido.':''};
 ['#sP','#sM'].forEach(id=>$(id).onchange=upd);upd();
 $('#sOk').onclick=async()=>{const m=MOTIVOS.find(x=>x[0]===$('#sM').value),q=+$('#sQ').value;
  if(!(q>0)){toast('Escriba la cantidad');return}if(!m){toast('Elija el motivo');return}if(m[1]&&!$('#sD').value.trim()){toast('El documento SAP es obligatorio para este motivo');return}
  if(m[0]==='Reclasificado de segunda a primera'&&!(D.prodB||[]).includes(baseDe($('#sP').value)+SEGS)){toast('Este producto no tiene equivalente de segunda');return}
  enFondo('ruta_inventario',{neg,rec:{producto:$('#sP').value,cantidad:q,motivo:m[0],doc:$('#sD').value.trim(),fecha:$('#sF').value,destino:$('#sC').value.trim(),nota:$('#sN').value.trim()}},'Salida registrada');
  closeModal();render()}}
/* Conteo físico inicial: primera y segunda por separado */
function formConteo(){const b=S.biz,ps=b==='B'?(D.prodB||[]):(D.prodP||[]),pl0=b==='P'?(S.invPl&&S.invPl!=='Ambas'?S.invPl:(D.miPl||'San Pedro Sula')):'',inv=b==='P'?invItems(pl0):(D.invB||[]),bases=[...new Set(ps.map(baseDe))];
 const ini=p=>{const i=inv.find(z=>z.p===p);return i&&i.ini?i.ini:''};
 modal('Conteo físico inicial · '+BIZ[b].n,`<p class="muted" style="font-size:12px;margin-top:0">Escriba lo contado en patio. Desde esa fecha y hora el inventario se calcula solo. Si ya había un conteo${b==='P'?' de esa planta':''}, se reemplaza.</p>
 ${b==='P'?plantaSel('cPl',pl0):''}
 <div class="two"><div class="fld"><label>Fecha del conteo</label><input type="date" id="cF" value="${iso(TODAY)}"></div><div class="fld"><label>Hora</label><input type="time" id="cH" value="06:00"></div></div>
 <div style="max-height:52vh;overflow:auto"><table><tr><th>Producto</th><th class="num">Primera</th><th class="num">Segunda</th></tr>${bases.map((p,k)=>`<tr><td>${esc(p)}</td><td><input type="number" min="0" data-p="${esc(p)}" value="${ini(p)}" style="width:110px;text-align:right"></td><td>${ps.includes(p+SEGS)?`<input type="number" min="0" data-p="${esc(p+SEGS)}" value="${ini(p+SEGS)}" style="width:110px;text-align:right">`:'—'}</td></tr>`).join('')}</table></div>
 <div class="fld" style="margin-top:10px"><label>Nota</label><input id="cN" placeholder="Ej. conteo con Calidad y despacho"></div>
 <button class="btn dk" style="width:100%" id="cOk">Guardar conteo</button>`,1);
 $('#cOk').onclick=async()=>{const items=[...document.querySelectorAll('#mbox input[data-p]')].filter(i=>i.value!=='').map(i=>({p:i.dataset.p,q:+i.value}));
  if(!items.length){toast('Escriba al menos una cantidad');return}
  const pl=b==='P'?$('#cPl').value:'';
  if(!confirm('¿Guardar el conteo del '+$('#cF').value.split('-').reverse().join('/')+' '+$('#cH').value+(pl?' de '+pl:'')+'? Reemplaza el conteo anterior'+(pl?' de esa planta':'')+'.'))return;
  if(await guardar('ruta_conteo',{neg:b,rec:{fecha:$('#cF').value,hora:$('#cH').value,nota:$('#cN').value.trim(),items,planta:pl}},'Conteo guardado')){closeModal();render()}}
 if(b==='P')$('#cPl').onchange=()=>{const inv2=invItems($('#cPl').value);document.querySelectorAll('#mbox input[data-p]').forEach(e=>{const i=inv2.find(z=>z.p===e.dataset.p);e.value=i&&i.ini?i.ini:''})}}
const ICSS=`.mtot{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}.mtot div{background:var(--soft);border-radius:10px;padding:7px 11px;min-width:120px}.mtot span{display:block;font-size:11px;color:var(--mut)}.mtot b{font-size:16px}.mtot small{display:block;font-size:10.5px;color:var(--mut)}.mtot .rip{background:#FBDCD8}.mtot .rip b{color:#a3271a}`;
document.head.insertAdjacentHTML('beforeend','<style>'+ICSS+'</style>');

/* ========== REPORTES ========== */
/* ========== GRÁFICOS DE CUMPLIMIENTO (Reportes) ==========
   Barras en HTML (se adaptan al ancho y se imprimen igual en PDF). Programado = pista clara; despachado = relleno sólido. */
const GC={app:{},pdf:{}};
const pctTxt=(e,p)=>p?Math.round(e/p*1000)/10+' %':'—';
const pctN=(e,p)=>p?Math.min(1.1,e/p):0;
function repFilas(){const d1=pd(fromIso($('#rD1').value)),d2=S.repT==='dia'?d1:pd(fromIso($('#rD2').value)),bz=$('#rBiz').value,ase=$('#rAse').value;
 let r=[];['B','P'].filter(b=>bz==='T'||b===bz).forEach(b=>(b==='B'?D.B:D.P).forEach(x=>{const t2=pd(x.f);if(t2>=d1&&t2<=d2&&(!ase||x.ase===ase))r.push(Object.assign({neg:BIZ[b].n},x))}));
 return r.filter(x=>x.req!=='pend'&&x.req!=='rech')}
function sumas(r){const o={p:0,e:0,n:r.length,c:0};r.forEach(x=>{o.p+=x.cant;o.e+=x.ent;if(x.st==='ent'&&!x.cerr)o.c++});return o}
const leyenda=()=>`<div class="glg"><span><i class="kp"></i>Programado</span><span><i class="ke"></i>Despachado</span></div>`;
/* Medidor: % grande + barra + cifras */
function medidor(t,s,sub){const p=pctN(s.e,s.p);return `<div class="gm"><div class="gm-h"><span>${t}</span><b>${pctTxt(s.e,s.p)}</b></div><div class="gtrack"><i style="width:${Math.min(100,p*100)}%"></i></div><div class="gm-s">${fmt(s.e)} de ${fmt(s.p)} · ${sub}</div></div>`}
/* Filas horizontales: [{lbl,sub,p,e}] — pista = programado, relleno = despachado */
function filasBarras(filas){const max=Math.max(1,...filas.map(f=>Math.max(f.p,f.e)));
 return `<div class="gh">${filas.map(f=>`<div class="gh-r" title="${esc(f.lbl)} · programado ${fmt(f.p)} · despachado ${fmt(f.e)} · ${pctTxt(f.e,f.p)}"><div class="gh-l"><b>${esc(f.lbl)}</b>${f.sub?`<small>${esc(f.sub)}</small>`:''}</div>
  <div class="gh-b"><div class="gtrack sm" style="width:${Math.max(2,f.p/max*100)}%"><i style="width:${Math.min(100,pctN(f.e,f.p)*100)}%"></i></div></div><div class="gh-v"><b>${pctTxt(f.e,f.p)}</b><small>${fmt(f.e)} / ${fmt(f.p)}</small></div></div>`).join('')}</div>`}
/* Columnas por día: programado (pista) con despachado dentro; % debajo */
function columnasDia(filas){const max=Math.max(1,...filas.map(f=>Math.max(f.p,f.e))),paso=Math.ceil(filas.length/20);
 const tope=(()=>{const m=Math.pow(10,Math.floor(Math.log10(max)));return Math.ceil(max/m)*m})();
 return `<div class="gc"><div class="gc-y">${[1,.5,0].map(k=>`<span>${tope*k>=1000?Math.round(tope*k/100)/10+'k':Math.round(tope*k)}</span>`).join('')}</div><div class="gc-a">
  ${filas.map((f,i)=>`<div class="gc-c" title="${esc(f.lbl)} · programado ${fmt(f.p)} · despachado ${fmt(f.e)} · ${pctTxt(f.e,f.p)}"><div class="gc-t"><div class="gc-p" style="height:${f.p/tope*100}%"></div><div class="gc-e" style="height:${f.e/tope*100}%"></div></div>
  <div class="gc-x">${i%paso===0?esc(f.lbl.split('/').slice(0,2).join('/')):''}</div><div class="gc-pc ${f.p&&f.e/f.p<.7?'bajo':''}">${f.p?Math.round(f.e/f.p*100):'–'}</div></div>`).join('')}</div></div>
  <div class="gnote">Barra clara = programado · barra sólida = despachado · número = % de cumplimiento del día</div>`}
function graficosCumpl(){const r=repFilas();if(!r.length)return '';
 const t=sumas(r),pl=sumas(r.filter(x=>x.tr==='P')),cl=sumas(r.filter(x=>x.tr!=='P'));
 let h=`<div class="gcard"><div class="gms">${medidor('Cumplimiento total',t,t.n+' despachos')}${medidor('Transportes Platino',pl,pl.n+' despachos')}${medidor('Cliente recoge',cl,cl.n+' despachos')}</div></div>`;
 if(S.repT==='cumF'){const g={};r.forEach(x=>{g[x.f]=g[x.f]||{lbl:x.f,_d:pd(x.f),p:0,e:0};g[x.f].p+=x.cant;g[x.f].e+=x.ent});
  h+=`<div class="gcard"><h4>Programado contra despachado por día</h4>${columnasDia(Object.values(g).sort((a,b)=>a._d-b._d))}</div>`}
 else{const orden=r.slice().sort((a,b)=>a.h.localeCompare(b.h));
  [['P','Transportes Platino'],['C','Cliente recoge']].forEach(([tp,n])=>{const f=orden.filter(x=>(x.tr==='P')===(tp==='P'));if(!f.length)return;
   h+=`<div class="gcard"><h4>${n} · ${f.length} despacho${f.length>1?'s':''}</h4>${leyenda()}${filasBarras(f.map(x=>({lbl:x.cli,sub:x.h+' · '+x.prod,p:x.cant,e:x.ent})))}</div>`})}
 return h}
const GCSS=`.gwrap{display:grid;gap:12px;margin-bottom:14px}.gcard{background:var(--card,#fff);border:1px solid var(--bd,#ddd);border-radius:14px;padding:14px 16px;break-inside:avoid;page-break-inside:avoid}.gcard h4{margin:0 0 10px;font-size:13.5px}
.gms{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}.gm-h{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;color:var(--mut,#6b6c68)}.gm-h b{font-size:22px;color:var(--tx,#1d1e1a)}.gm-s{font-size:11px;color:var(--mut,#6b6c68);margin-top:5px}
.gtrack{background:var(--cProgT,#D5E1EF);border-radius:6px;height:12px;overflow:hidden;margin-top:6px}.gtrack i{display:block;height:100%;background:var(--cEnt2,#2F6FB5);border-radius:6px}.gtrack.sm{height:10px;margin:0}
.glg{display:flex;gap:14px;font-size:11.5px;color:var(--mut,#6b6c68);margin:-4px 0 10px}.glg i{display:inline-block;width:12px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}.glg .kp{background:var(--cProgT,#D5E1EF)}.glg .ke{background:var(--cEnt2,#2F6FB5)}
.gh-r{display:grid;grid-template-columns:minmax(120px,28%) 1fr 92px;gap:12px;align-items:center;padding:5px 0;border-bottom:1px solid var(--bd,#eee)}.gh-r:last-child{border-bottom:0}
.gh-l b{display:block;font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gh-l small,.gh-v small{display:block;font-size:10.5px;color:var(--mut,#6b6c68)}.gh-v{text-align:right;font-size:12px}
.gc{display:flex;gap:6px}.gc-y{display:flex;flex-direction:column;justify-content:space-between;height:170px;font-size:10px;color:var(--mut,#6b6c68);text-align:right;min-width:30px;padding-bottom:0}
.gc-a{flex:1;display:flex;gap:3px;align-items:flex-end;border-bottom:1px solid var(--bd,#ccc);background:linear-gradient(var(--bd,#e5e5e2) 1px,transparent 1px) 0 0/100% 85px}
.gc-c{flex:1;min-width:0;display:flex;flex-direction:column;align-items:stretch}.gc-t{position:relative;height:170px}
.gc-p{position:absolute;bottom:0;left:8%;right:8%;background:var(--cProgT,#D5E1EF);border-radius:4px 4px 0 0}.gc-e{position:absolute;bottom:0;left:24%;right:24%;background:var(--cEnt2,#2F6FB5);border-radius:3px 3px 0 0}
.gc-c:hover .gc-p{outline:2px solid var(--cEnt2,#2F6FB5)}.gc-x{font-size:9.5px;color:var(--mut,#6b6c68);text-align:center;height:14px;margin-top:3px;white-space:nowrap}.gc-pc{font-size:9.5px;text-align:center;font-weight:600;color:var(--tx,#1d1e1a)}.gc-pc.bajo{color:var(--bad,#D64534)}
.gnote{font-size:10.5px;color:var(--mut,#6b6c68);margin-top:8px}
@media(max-width:700px){.gms{grid-template-columns:1fr}.gh-r{grid-template-columns:1fr 70px}.gh-b{grid-column:1/-1;order:3}}`;

document.head.insertAdjacentHTML('beforeend','<style>'+GCSS+RCSS+'</style>');
/* ========== INCUMPLIMIENTO DE TRANSPORTES PLATINO ========== */
const RX_PLAT=/platino|transporte|equipo|rastra|cami[oó]n|motorista|flete|cabezal/i;
function respCausa(c){const z=(D.cau||[]).find(k=>k.c===c);return z&&z.r?z.r:(RX_PLAT.test(c||'')?'Transportes Platino':'')}
const esCausaPlat=c=>!!c&&/platino/i.test(respCausa(c));
const noEnt=x=>Math.max(0,x.cant-x.ent);
/* Despachos Platino con fecha ya cumplida (hasta hoy) */
const platFilas=()=>repFilas().filter(x=>x.tr==='P'&&pd(x.f)<=pd(TODAY));
const incumplido=x=>noEnt(x)>0;
function semanaDe(f){const d=pd(f),l=new Date(d);l.setDate(d.getDate()-((d.getDay()+6)%7));return l}
function graficosPlat(){const r=platFilas();if(!r.length)return '<div class="gcard"><div class="empty">No hay despachos de Transportes Platino en el período.</div></div>';
 const t=sumas(r),inc=r.filter(incumplido),pl=inc.filter(x=>esCausaPlat(x.causa)),sinC=inc.filter(x=>!x.causa);
 const uInc=inc.reduce((s,x)=>s+noEnt(x),0),uPl=pl.reduce((s,x)=>s+noEnt(x),0);
 const kp=(l,v,s,c)=>`<div class="rk ${c||''}"><span>${l}</span><b>${v}</b><small>${s}</small></div>`;
 let h=`<div class="rks">${kp('Despachos con Platino',fmt(t.n),fmt(t.p)+' programado')}${kp('Cumplimiento',pctTxt(t.e,t.p),fmt(t.e)+' entregado','ok')}${kp('Despachos completos',pctTxt(t.c,t.n),t.c+' de '+t.n,'pe')}
  ${kp('Incumplidos por causa de Platino',fmt(pl.length),fmt(uPl)+' no entregado','al')}${kp('Peso de Platino en el incumplimiento',pctTxt(uPl,uInc),'del total no entregado ('+fmt(uInc)+')')}</div>`;
 // por causa
 const g={};inc.forEach(x=>{const c=x.causa||'Sin causa registrada';g[c]=g[c]||{c,n:0,u:0};g[c].n++;g[c].u+=noEnt(x)});
 const cs=Object.values(g).sort((a,b)=>b.u-a.u),mx=Math.max(1,...cs.map(c=>c.u));
 h+=`<div class="gcard"><h4>¿Por qué no se entregó? · despachos con Platino incumplidos</h4><div class="pc">${cs.map(c=>{const pt=esCausaPlat(c.c);return `<div class="pc-r ${pt?'pt':''}"><div class="pc-l"><b>${esc(c.c)}</b><small>${esc(c.c==='Sin causa registrada'?'Falta registrar la causa':respCausa(c.c)||'—')}</small></div>
  <div class="pc-b"><i style="width:${Math.max(2,c.u/mx*100)}%"></i></div><div class="pc-v"><b>${fmt(c.u)}</b><small>${c.n} desp. · ${pctTxt(c.u,uInc)}</small></div></div>`}).join('')}</div>
  <div class="gnote">Barra oscura = causa atribuible a Transportes Platino · cifras = unidades no entregadas${sinC.length?` · <b>${sinC.length}</b> incumplidos sin causa registrada`:''}</div></div>`;
 // por semana
 const w={};r.forEach(x=>{const s=semanaDe(x.f),k=+s;w[k]=w[k]||{s,n:0,p:0,e:0,pi:0,pu:0};const o=w[k];o.n++;o.p+=x.cant;o.e+=x.ent;if(incumplido(x)&&esCausaPlat(x.causa)){o.pi++;o.pu+=noEnt(x)}});
 const ws=Object.values(w).sort((a,b)=>a.s-b.s);
 h+=`<div class="gcard"><h4>Evolución por semana</h4><table class="rtab"><thead><tr><th>Semana</th><th class="num">Despachos</th><th class="num">Programado</th><th class="num">Entregado</th><th>Cumplimiento</th><th class="num">Incumplidos por Platino</th><th class="num">No entregado por Platino</th></tr></thead><tbody>
  ${ws.map(o=>{const f=new Date(o.s);f.setDate(f.getDate()+6);return `<tr class="rcli"><td><b>${fd(o.s).slice(0,-5)} al ${fd(f).slice(0,-5)}</b></td><td class="num">${o.n}</td><td class="num">${fmt(o.p)}</td><td class="num">${fmt(o.e)}</td><td>${barraAv(o.e,o.p)}</td><td class="num ${o.pi?'dn':''}">${o.pi||'—'}</td><td class="num ${o.pu?'dn':''}">${o.pu?fmt(o.pu):'—'}</td></tr>`}).join('')}</tbody></table></div>`;
 // por tipo de equipo
 const q={};r.forEach(x=>{const k=x.eqT||'Sin tipo de equipo';q[k]=q[k]||{k,n:0,p:0,e:0,pi:0};q[k].n++;q[k].p+=x.cant;q[k].e+=x.ent;if(incumplido(x)&&esCausaPlat(x.causa))q[k].pi++});
 h+=`<div class="gcard"><h4>Por tipo de equipo</h4><table class="rtab"><thead><tr><th>Tipo de equipo</th><th class="num">Despachos</th><th>Cumplimiento</th><th class="num">Incumplidos por Platino</th><th class="num">% de sus despachos</th></tr></thead><tbody>
  ${Object.values(q).sort((a,b)=>b.n-a.n).map(o=>`<tr class="rcli"><td><b>${esc(o.k)}</b></td><td class="num">${o.n}</td><td>${barraAv(o.e,o.p)}</td><td class="num ${o.pi?'dn':''}">${o.pi||'—'}</td><td class="num">${pctTxt(o.pi,o.n)}</td></tr>`).join('')}</tbody></table></div>`;
 return h}
function datosPlat(){return platFilas().filter(incumplido).sort((a,b)=>esCausaPlat(b.causa)-esCausaPlat(a.causa)||pd(a.f)-pd(b.f)).map(x=>({Fecha:x.f,Hora:x.h,Cliente:x.cli,Asesor:x.ase,Producto:x.prod,'Tipo de equipo':x.eqT||'',Equipo:x.eqC||x.entregas.map(e=>e.eq).filter(Boolean).join(', '),Programado:x.cant,Entregado:x.ent,'No entregado':noEnt(x),Causa:x.causa||'Sin causa registrada','Responsable':x.causa?respCausa(x.causa)||'':'','Atribuible a Platino':esCausaPlat(x.causa)?'Sí':'No'}))}
const PCSS=`.pc-r{display:grid;grid-template-columns:minmax(150px,30%) 1fr 120px;gap:12px;align-items:center;padding:6px 0;border-bottom:1px solid var(--bd,#eee)}.pc-r:last-child{border-bottom:0}
.pc-l b{display:block;font-size:12.5px}.pc-l small,.pc-v small{display:block;font-size:10.5px;color:var(--mut,#6b6c68)}.pc-v{text-align:right;font-size:12.5px}
.pc-b{background:var(--soft,#F4F4F1);border-radius:6px;height:14px;overflow:hidden}.pc-b i{display:block;height:100%;border-radius:6px;background:#B9BAB5}.pc-r.pt .pc-b i{background:#12130F}body.dark .pc-r.pt .pc-b i{background:#F9D600}.pc-r.pt .pc-l b::after{content:" · Platino";font-weight:600;font-size:10.5px;color:#a3271a}
@media(max-width:700px){.pc-r{grid-template-columns:1fr 90px}.pc-b{grid-column:1/-1;order:3}}`;
/* Causa de incumplimiento (Fernando) */
function guardarCausa(id){const c=$('#dCau').value,neg=S.biz;enFondo('ruta_causa',{id,causa:c},'Causa guardada',()=>enRec(neg,id,y=>{y.causa=c}));closeModal();render()}

document.head.insertAdjacentHTML('beforeend','<style>'+PCSS+'</style>');
const REPS={cumF:'Cumplimiento por fecha',dia:'Cumplimiento del día (detalle por despacho)',plat:'Incumplimiento de Transportes Platino (por causa)',desp:'Despachos programados y entregados',ase:'Cumplimiento por asesor',sal:'Saldos pendientes',cau:'Causas de incumplimiento',cal:'Validaciones de calidad (Prefabricados)',ent:'Detalle de entregas (motorista, equipo, boleta)'};
function repData(){const t=S.repT;if(t==='plat')return datosPlat();let r=repFilas();
 if(t==='dia')return r.slice().sort((a,b)=>(b.tr==='P')-(a.tr==='P')||a.h.localeCompare(b.h)).map(x=>({Negocio:x.neg,Hora:x.h,Cliente:x.cli,Asesor:x.ase,Producto:x.prod,Transporte:x.tr==='P'?'Transportes Platino':'Cliente recoge',Programado:x.cant,Despachado:x.ent,'Cumplimiento %':x.cant?Math.round(x.ent/x.cant*1000)/10:0,Estatus:stInfo(x)[0],Causa:x.ent<x.cant?(x.causa||''):'','Boleta SAP':x.entregas.map(e=>e.bol).filter(Boolean).join(', ')}));
 if(t==='cumF'){const g={};r.forEach(x=>{const k=x.neg+'|'+x.f;g[k]=g[k]||{_d:pd(x.f),Negocio:x.neg,Fecha:x.f,Despachos:0,Programado:0,Entregado:0,Completos:0,Parciales:0,'No realizados':0,'Prog. Platino':0,'Desp. Platino':0,'Prog. Cliente':0,'Desp. Cliente':0};const o=g[k];o.Despachos++;o.Programado+=x.cant;o.Entregado+=x.ent;if(x.tr==='P'){o['Prog. Platino']+=x.cant;o['Desp. Platino']+=x.ent}else{o['Prog. Cliente']+=x.cant;o['Desp. Cliente']+=x.ent}if(x.st==='ent')o.Completos++;else if(x.st==='par')o.Parciales++;else if(x.st==='no')o['No realizados']++});
  const a=Object.values(g).sort((a,b)=>a._d-b._d).map(o=>{delete o._d;o['Cumplimiento %']=o.Programado?Math.round(o.Entregado/o.Programado*1000)/10:0;o['OTIF %']=o.Despachos?Math.round(o.Completos/o.Despachos*1000)/10:0;o['% Platino']=o['Prog. Platino']?Math.round(o['Desp. Platino']/o['Prog. Platino']*1000)/10:0;o['% Cliente']=o['Prog. Cliente']?Math.round(o['Desp. Cliente']/o['Prog. Cliente']*1000)/10:0;return o});
  if(a.length){const T={Negocio:'TOTAL',Fecha:'',Despachos:0,Programado:0,Entregado:0,Completos:0,Parciales:0,'No realizados':0,'Prog. Platino':0,'Desp. Platino':0,'Prog. Cliente':0,'Desp. Cliente':0};a.forEach(o=>['Despachos','Programado','Entregado','Completos','Parciales','No realizados','Prog. Platino','Desp. Platino','Prog. Cliente','Desp. Cliente'].forEach(k=>T[k]+=o[k]));T['Cumplimiento %']=T.Programado?Math.round(T.Entregado/T.Programado*1000)/10:0;T['OTIF %']=T.Despachos?Math.round(T.Completos/T.Despachos*1000)/10:0;T['% Platino']=T['Prog. Platino']?Math.round(T['Desp. Platino']/T['Prog. Platino']*1000)/10:0;T['% Cliente']=T['Prog. Cliente']?Math.round(T['Desp. Cliente']/T['Prog. Cliente']*1000)/10:0;a.push(T)}return a}
 if(t==='desp')return r.map(x=>({Negocio:x.neg,ID:x.id,Fecha:x.f,Hora:x.h,Cliente:x.cli,Asesor:x.ase,Tipo:x.tipo,Producto:x.prod,Programado:x.cant,Entregado:x.ent,Saldo:Math.max(0,x.cant-x.ent),Transporte:x.tr==='P'?'Transportes Platino':'Cliente',Estatus:x.st==='ent'?'Entregado':x.st==='par'?'Parcial':x.st==='no'?'No realizado':'Pendiente',Causa:x.causa}));
 if(t==='ase'){const g={};r.forEach(x=>{const k=x.neg+'|'+x.ase;g[k]=g[k]||{Negocio:x.neg,Asesor:x.ase,Despachos:0,Programado:0,Entregado:0};g[k].Despachos++;g[k].Programado+=x.cant;g[k].Entregado+=x.ent});return Object.values(g).map(o=>Object.assign(o,{Cumplimiento:o.Programado?Math.round(o.Entregado/o.Programado*1000)/10+' %':'—'})).sort((a,b)=>b.Programado-a.Programado)}
 if(t==='sal')return r.filter(x=>x.cant>x.ent&&x.st!=='no').map(x=>({Negocio:x.neg,ID:x.id,Fecha:x.f,Cliente:x.cli,Asesor:x.ase,Producto:x.prod,Programado:x.cant,Entregado:x.ent,Saldo:x.cant-x.ent}));
 if(t==='cau'){const g={};r.filter(x=>x.causa).forEach(x=>{g[x.causa]=(g[x.causa]||0)+1});return Object.entries(g).sort((a,b)=>b[1]-a[1]).map(([c,n])=>({Causa:c,Despachos:n}))}
 if(t==='cal')return r.filter(x=>x.cal).map(x=>({ID:x.id,Fecha:x.f,Cliente:x.cli,Producto:x.prod,Cantidad:x.cant,Resultado:x.cal.ok?'Cumple':'No cumple',Validó:x.cal.u,Hora:x.cal.h,Nota:x.cal.nota}));
 if(t==='ent'){const o=[];r.forEach(x=>x.entregas.forEach(e=>o.push({Negocio:x.neg,ID:x.id,Fecha:x.f,Hora:e.h,Cliente:x.cli,Producto:x.prod,Despachado:e.c,Equipo:e.eq||e.placa,Motorista:e.mot,'Boleta SAP':e.bol,Registró:e.u,Notas:e.nota})));return o}}
function vRep(){
 $('#main').innerHTML=`<h2>Reportes</h2><div class="card" style="margin-bottom:14px"><div class="three">
 <div class="fld"><label>Reporte</label><select id="rT">${Object.entries(REPS).map(([k,v])=>`<option value="${k}" ${k===S.repT?'selected':''}>${v}</option>`).join('')}</select></div>
 <div class="fld"><label id="rL1">Desde</label><input type="date" id="rD1" value="${iso(S.repT==='dia'?TODAY:addD(TODAY,-30))}"></div><div class="fld" id="rF2"><label>Hasta</label><input type="date" id="rD2" value="${iso(TODAY)}"></div>
 <div class="fld"><label>Negocio</label><select id="rBiz">${S.user.biz.length>1?'<option value="T">Bloques y Prefabricados</option>':''}${S.user.biz.map(b=>`<option value="${b}" ${S.biz===b?'selected':''}>${BIZ[b].n}</option>`).join('')}</select></div>
 <div class="fld"><label>Asesor</label><select id="rAse"><option value="">Todos</option>${ASES.map(a=>`<option>${esc(a.n)}</option>`).join('')}</select></div>
 <div class="fld"><label>Descargar</label><div style="display:flex;gap:8px"><button class="btn" id="rX" style="flex:1">Excel</button><button class="btn dk" id="rP" style="flex:1">PDF</button></div></div></div></div>
 <div id="rG" class="gwrap"></div><div class="card"><h3 id="rH"></h3><div id="rV" style="max-height:520px;overflow:auto"></div></div>`;
 let antT=S.repT;
 const draw=()=>{S.repT=$('#rT').value;const dia=S.repT==='dia';
  if(dia&&antT!=='dia')$('#rD1').value=iso(TODAY);if(!dia&&antT==='dia')$('#rD1').value=iso(addD(TODAY,-30));antT=S.repT;
  $('#rF2').style.display=dia?'none':'';$('#rL1').textContent=dia?'Día':'Desde';
  $('#rG').innerHTML=S.repT==='plat'?graficosPlat():(S.repT==='cumF'||dia)?graficosCumpl():'';const d=repData();$('#rH').innerHTML=REPS[S.repT]+` <small>${d.length} filas</small>`;
  $('#rV').innerHTML=d.length?'<table><tr>'+Object.keys(d[0]).map(k=>`<th>${k}</th>`).join('')+'</tr>'+d.slice(0,200).map(o=>'<tr>'+Object.values(o).map(v=>`<td class="${typeof v==='number'?'num':''}">${typeof v==='number'?fmt(v):esc(v)}</td>`).join('')+'</tr>').join('')+'</table>':'<div class="empty">Sin datos para ese filtro.</div>'};
 ['#rT','#rD1','#rD2','#rBiz','#rAse'].forEach(s=>$(s).onchange=draw);draw();
 $('#rX').onclick=()=>{const d=repData();if(!window.XLSX){toast('No se pudo cargar el generador de Excel');return}const ws=XLSX.utils.json_to_sheet(d),wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Reporte');XLSX.writeFile(wb,'Duracreto_'+S.repT+'_'+$('#rD1').value+'_'+$('#rD2').value+'.xlsx')};
 $('#rP').onclick=()=>{const d=repData();if(true){printDoc(REPS[S.repT],$('#rD1').value.split('-').reverse().join('/')+(S.repT==='dia'?'':' al '+$('#rD2').value.split('-').reverse().join('/'))+' · '+$('#rBiz').selectedOptions[0].text+($('#rAse').value?' · '+$('#rAse').value:''),((S.repT==='cumF'||S.repT==='dia'||S.repT==='plat')?'<style>'+GCSS+RCSS+PCSS+'.dn{color:#D64534}.muted{color:#6b6c68}.rks{grid-template-columns:repeat(5,1fr)}</style><div class="gwrap">'+(S.repT==='plat'?graficosPlat():graficosCumpl())+'</div><h2>'+(S.repT==='plat'?'Despachos incumplidos':'Detalle')+'</h2>':'')+'<table><tr>'+(d.length?Object.keys(d[0]).map(k=>`<th>${k}</th>`).join(''):'')+'</tr>'+d.map(o=>'<tr'+(o.Negocio==='TOTAL'?' class="t"':'')+'>'+Object.values(o).map(v=>`<td class="${typeof v==='number'?'n':''}">${typeof v==='number'?fmt(v):esc(v)}</td>`).join('')+'</tr>').join('')+'</table>',1);return}const w=window.open('','_blank');w.document.write(`<html><head><title>${REPS[S.repT]}</title><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet"><style>body{font-family:Poppins,sans-serif;font-size:10px;margin:24px}h1{font-size:16px;margin:0}.h{border-bottom:4px solid #F9D600;padding-bottom:8px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:end}table{width:100%;border-collapse:collapse}th{background:#12130F;color:#fff;text-align:left;padding:5px}td{padding:4px 5px;border-bottom:1px solid #ddd}@page{size:landscape;margin:12mm}</style></head><body><div class="h"><div><b style="font-size:18px">DURACRETO <span style="color:#c9a800">360</span></b><h1>${REPS[S.repT]}</h1></div><div>${$('#rD1').value} a ${$('#rD2').value} · generado ${new Date().toLocaleString('es-HN')} por ${S.user.n}</div></div><table><tr>${d.length?Object.keys(d[0]).map(k=>`<th>${k}</th>`).join(''):''}</tr>${d.map(o=>'<tr>'+Object.values(o).map(v=>`<td>${typeof v==='number'?fmt(v):esc(v)}</td>`).join('')+'</tr>').join('')}</table><script>setTimeout(()=>print(),600)<\/script></body></html>`);w.document.close()}}



/* ========== PEDIDOS / APARTADOS (20-nov) ==========
   Reservan inventario para un cliente aunque no esté programado (pagado, orden de compra o solo apartado).
   Lo que falta por programar cuenta como comprometido. Fernando programa desde el pedido; lo programado sale del pedido. */
const RESPALDOS=['Apartado sin documento','Pagado por anticipado','Orden de compra (crédito)','Facturado'];
const pedidos=()=>D['ped'+S.biz]||[];
const puedePedido=()=>!!(D.pedPuede||{})[S.biz];
/* 1-dic: apartado sin documento (sin pago) = informal: se ve aquí pero no bloquea el inventario para clientes formales */
const pedFormal=x=>x.org==='SAP'||x.resp!=='Apartado sin documento';
const pedActivos=()=>pedidos().filter(x=>x.st==='Activo'&&x.porProg>0);
const pedLbl=x=>x.org==='SAP'?esc(x.doc):x.id;
/* ========== EJECUTADOS (5-dic): todo lo que salió, con su boleta de SAP ========== */
function ejecF(){if(!S.ejF){const t=pd(TODAY);S.ejF={d1:iso(fd(new Date(t.getFullYear(),t.getMonth(),1))),d2:iso(TODAY),q:'',pl:''}}return S.ejF}
function ejecFilas(){const F=ejecF(),q=nz(F.q),o=[];
 recs().forEach(x=>(x.entregas||[]).forEach(e=>{if(!(e.c>0))return;const f=iso(e.fe);if(f<F.d1||f>F.d2)return;if(S.biz==='P'&&F.pl&&x.pl!==F.pl)return;
  const r={f,fe:e.fe,h:e.h||'',id:x.id,cli:x.cli,prod:x.prod,c:e.c,bol:e.bol||'',placa:e.placa||'',mot:e.mot||'',pl:x.pl||'',ase:x.ase||'',sap:e.u==='SAP'};
  if(q&&!nz(r.cli+' '+r.prod+' '+r.bol+' '+r.id+' '+r.placa+' '+r.mot).includes(q))return;o.push(r)}));
 return o.sort((a,b)=>b.f.localeCompare(a.f)||b.h.localeCompare(a.h))}
function ejecHtml(){const F=ejecF(),L=ejecFilas(),u=BIZ[S.biz].u,tot=L.reduce((s,r)=>s+r.c,0),bol=new Set(L.map(r=>r.bol).filter(String)).size,cli=new Set(L.map(r=>r.cli)).size;
 const kp=(l,v,s2)=>`<div class="rk"><span>${l}</span><b>${v}</b><small>${s2}</small></div>`;
 return `<div class="rks" style="grid-template-columns:repeat(3,1fr)">${kp('Despachado',fmt(tot),u)}${kp('Boletas',fmt(bol),fmt(L.length)+' entregas')}${kp('Clientes',fmt(cli),'')}</div>
 <div class="card"><div class="tools" style="margin:0 0 8px;flex-wrap:wrap;gap:8px"><label class="muted" style="font-size:12px">Desde <input type="date" id="ejD1" value="${F.d1}"></label><label class="muted" style="font-size:12px">Hasta <input type="date" id="ejD2" value="${F.d2}"></label>${S.biz==='P'?`<select id="ejPl" style="max-width:150px"><option value="">SPS y TGU</option>${PLANTAS.map(k=>`<option ${F.pl===k?'selected':''}>${k}</option>`).join('')}</select>`:''}<input id="ejQ" placeholder="Buscar cliente, producto, boleta, placa…" value="${esc(F.q)}" style="max-width:280px"><span class="sp"></span><button class="btn sec sm" id="ejX">Excel</button></div>
 ${L.length?`<div class="tsc"><table><tr><th>Fecha</th><th>Despacho</th><th>Cliente</th><th>Producto</th>${S.biz==='P'?'<th>Planta</th>':''}<th class="num">Cantidad</th><th>Boleta SAP</th><th>Placa · motorista</th></tr>
 ${L.map(r=>`<tr onclick="detalle('${r.id}')" style="cursor:pointer"><td>${r.fe}${r.h?` <span class="muted">${esc(r.h)}</span>`:''}</td><td><b>${r.id}</b>${r.sap?'<br><span class="pill sap" title="Tomado de la boleta de SAP">SAP</span>':''}</td><td>${esc(r.cli)}<br><span class="muted" style="font-size:10.5px">${esc(r.ase)}</span></td><td>${esc(r.prod)}</td>${S.biz==='P'?`<td>${r.pl==='Tegucigalpa'?'TGU':'SPS'}</td>`:''}<td class="num"><b>${fmt(r.c)}</b></td><td>${esc(r.bol)}</td><td>${esc(r.placa)}${r.mot?`<br><span class="muted" style="font-size:10.5px">${esc(r.mot)}</span>`:''}</td></tr>`).join('')}</table></div>`:'<div class="empty">No hay despachos ejecutados en ese período.</div>'}
 <p class="muted" style="font-size:11px;margin:8px 0 0">Muestra lo cargado en la app (45 días hacia atrás). Toca una fila para ver el despacho.</p></div>`}
function ejecWire(){const F=ejecF();$('#ejD1').onchange=e=>{F.d1=e.target.value||F.d1;render()};$('#ejD2').onchange=e=>{F.d2=e.target.value||F.d2;render()};if($('#ejPl'))$('#ejPl').onchange=e=>{F.pl=e.target.value;render()};
 $('#ejQ').oninput=e=>{F.q=e.target.value;clearTimeout(window._ejq);window._ejq=setTimeout(()=>{render();const i=$('#ejQ');i.focus();i.setSelectionRange(i.value.length,i.value.length)},350)};
 $('#ejX').onclick=()=>{if(!window.XLSX){toast('No se pudo cargar el generador de Excel');return}const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(ejecFilas().map(r=>({Fecha:r.fe,Hora:r.h,Despacho:r.id,Cliente:r.cli,Asesor:r.ase,Producto:r.prod,Planta:r.pl,Cantidad:r.c,'Boleta SAP':r.bol,Placa:r.placa,Motorista:r.mot,Origen:r.sap?'SAP (automático)':'Registrado en la app'}))),'Ejecutados');
  XLSX.writeFile(wb,'Despachos_Ejecutados_'+BIZ[S.biz].n+'_'+F.d1+'_'+F.d2+'.xlsx')}}
/* ========== REVISAR SAP (5-dic): lo que la app corrigió sola con las boletas de SAP, para que Fernando lo vea ========== */
const revs=()=>D['rev'+S.biz]||[];
const revPend=()=>revs().filter(x=>x.st==='Pendiente');
/* 6-dic: qué tiene que hacer Fernando con cada tipo. La app ya corrigió todo con SAP; solo estos piden una decisión suya. */
const REV_QUE={'Programado y no salió':'Decidir: reprogramar si el cliente aún lo quiere, o dejarlo así.','Saldo que no salió':'Decidir: reprogramar el saldo o dejarlo cerrado.','Salió menos de lo programado':'Decidir: reprogramar lo que faltó o cerrar el saldo.','Salió otro producto':'Revisar el programado original (quedó pendiente o «No realizado») y corregir la programación.',
 'Registrado en la app y no está en SAP':'Confirmar con el despachador: si el producto sí salió, falta la boleta en SAP (avisar a Diego).','Salió sin liberación de Calidad':'Avisar a Calidad: salió sin liberación en la app.','Artículo de SAP sin enlazar':'Lo resuelve administración (Diego).'};
const revAccion=x=>!!REV_QUE[x.t];
const revPendAcc=()=>revPend().filter(revAccion);
const REV_C={'Programado y no salió':'#D64534','Saldo que no salió':'#F49A29','Salió otro producto':'#D64534','Registrado en la app y no está en SAP':'#D64534','Salió sin liberación de Calidad':'#D64534','Boleta anulada en SAP':'#F49A29','Artículo de SAP sin enlazar':'#F49A29'};
function vRev(){const v=S.revV||'p',L0=v==='p'?revPend():revs().filter(x=>x.st!=='Pendiente'),A=L0.filter(revAccion),I=L0.filter(x=>!revAccion(x));
 const fila=x=>`<tr><td><span class="st" style="background:${REV_C[x.t]||'#3A6EA5'}1A;color:${REV_C[x.t]||'#3A6EA5'};border-color:${REV_C[x.t]||'#3A6EA5'}55">${esc(x.t)}</span><br><span class="muted" style="font-size:10.5px">${esc(x.f)}</span></td><td>${x.d?`<a href="#" onclick="detalle('${x.d}');return false"><b>${esc(x.d)}</b></a>`:'—'}</td><td><b>${esc(x.cli)}</b><br>${esc(x.p)}${x.pl&&S.biz==='P'?` · ${x.pl==='Tegucigalpa'?'TGU':'SPS'}`:''}</td><td class="num">${esc(x.app)}</td><td class="num"><b>${esc(x.sap)}</b></td><td>${esc(x.bol)}</td><td class="muted" style="max-width:280px">${esc(x.det)}${REV_QUE[x.t]?`<br><b style="color:var(--ink,#12130F)">${esc(REV_QUE[x.t])}</b>`:''}</td><td>${x.st==='Pendiente'?`<button class="btn sec sm" onclick="revisado(['${x.id}'])">${revAccion(x)?'Listo':'Visto'}</button>`:`<span class="muted" style="font-size:11px">${esc(x.por)}</span>`}</td></tr>`;
 const tabla=(L)=>`<div class="tsc"><table><tr><th>Qué pasó</th><th>Despacho</th><th>Cliente · producto</th><th class="num">App</th><th class="num">SAP</th><th>Boleta</th><th>Detalle · qué hacer</th><th></th></tr>${L.map(fila).join('')}</table></div>`;
 $('#main').innerHTML=`<div class="rhead"><div><h2 style="margin:0">Revisar SAP · ${BIZ[S.biz].n}</h2><div class="rper">La app ya corrigió todo con las boletas de SAP (lo de SAP es lo correcto). <b>Solo lo de «Para decidir» necesita una acción</b>; lo demás es informativo.${D.bolHora?` <span class="muted">· Boletas leídas ${esc(D.bolHora)}</span>`:''}</div></div></div>
 <div class="card"><div class="tools" style="margin:0 0 8px"><div class="subtabs" style="margin:0"><button class="${v==='p'?'on':''}" onclick="S.revV='p';render()">Pendientes (${revPend().length})</button><button class="${v==='r'?'on':''}" onclick="S.revV='r';render()">Revisados</button></div></div>
 ${v==='p'?`<h3 style="margin:6px 0 8px">Para decidir <span class="muted" style="font-weight:400;font-size:13px">(${A.length})</span></h3>${A.length?tabla(A):'<div class="empty">Nada por decidir.</div>'}
 <div class="tools" style="margin:18px 0 8px"><h3 style="margin:0">Solo para información <span class="muted" style="font-weight:400;font-size:13px">(${I.length}) · ya corregido, no hay que hacer nada</span></h3><span class="sp"></span>${I.length?'<button class="btn sec sm" id="rvInfo">✔ Marcar todo como visto</button>':''}</div>${I.length?tabla(I):'<div class="empty">Sin avisos.</div>'}`
 :(L0.length?tabla(L0):'<div class="empty">Sin revisados en los últimos 30 días.</div>')}</div>`;
 if($('#rvInfo'))$('#rvInfo').onclick=()=>revisado(I.map(x=>x.id))}
function revisado(ids){const b=S.biz;enFondo('ruta_revisado',{ids},ids.length>1?ids.length+' diferencias marcadas como revisadas':'Marcado como revisado',()=>{(D['rev'+b]||[]).forEach(x=>{if(ids.includes(x.id)){x.st='Revisado';x.por=S.user.n||''}})});render()}
function vPed(){const F=S.pedF||(S.pedF={v:'act',q:'',o:''}),q=nz(F.q);
 let L=pedidos().filter(x=>F.v==='todos'||x.st==='Activo').filter(x=>!F.o||(F.o==='SAP')===(x.org==='SAP')).filter(x=>!q||nz(x.cli+' '+(x.cliSap||'')+' '+x.proy+' '+x.prod+' '+x.id).includes(q)).sort((a,b)=>(a.st==='Activo'?0:1)-(b.st==='Activo'?0:1)||a.f.localeCompare(b.f));
 if(S.biz==='P'&&D.miPl&&S.user.rol==='DESPACHO')L=L.filter(x=>x.pl===D.miPl);
 const act=pedidos().filter(x=>x.st==='Activo'),uPend=act.filter(pedFormal).reduce((s,x)=>s+x.porProg,0),uInf=act.filter(x=>!pedFormal(x)).reduce((s,x)=>s+x.porProg,0),uProg=act.reduce((s,x)=>s+x.prog,0);
 const kp=(l,v,s2,c)=>`<div class="rk ${c||''}"><span>${l}</span><b>${v}</b><small>${s2}</small></div>`;
 const prog=['ADMIN','PROGRAMADOR'].includes(S.user.rol);
 $('#main').innerHTML=`<div class="rhead"><div><h2 style="margin:0">Pedidos · ${BIZ[S.biz].n}</h2><div class="rper">${D.sapExacto?'Lo pendiente de entregar según SAP (pedidos de cliente abiertos y facturas con saldo sin boleta)':`Lo vendido en SAP (facturas desde el ${D.sapDesde?isoDMY(D.sapDesde):'—'})`} y lo apartado a mano, que todavía no está programado. Lo que falta por programar queda comprometido.${D.sapHora?` <span class="muted">· SAP actualizado ${esc(D.sapHora.split(' · ')[0])}</span>`:''}</div></div><span class="sp"></span>${puedePedido()?'<button class="btn" onclick="formPedido()">＋ Nuevo pedido</button>':''}</div>
 <div class="rks" style="grid-template-columns:repeat(3,1fr)">${kp('Pedidos activos',fmt(act.length),new Set(act.map(x=>x.cli)).size+' clientes')}${kp('Por programar',fmt(uPend),BIZ[S.biz].u+' vendidas o apartadas con respaldo (comprometidas)'+(uInf?' · además '+fmt(uInf)+' apartadas sin pago (no bloquean)':''),'pe')}${kp('Ya programado',fmt(uProg),'pendiente de despacho','ok')}</div>
 <div class="card"><div class="tools" style="margin:0 0 8px"><div class="subtabs" style="margin:0"><button class="${F.v==='act'?'on':''}" onclick="S.pedF.v='act';render()">Activos</button><button class="${F.v==='todos'?'on':''}" onclick="S.pedF.v='todos';render()">Todos</button></div><select id="pO" style="max-width:170px"><option value="">SAP y manuales</option><option value="SAP" ${F.o==='SAP'?'selected':''}>De SAP</option><option value="M" ${F.o==='M'?'selected':''}>Apartados manuales</option></select><input id="pQ" placeholder="Buscar cliente, proyecto, producto…" value="${esc(F.q)}" style="max-width:280px"><span class="sp"></span><button class="btn sec sm" id="pX">Excel</button></div>
 ${L.length?`<div class="tsc"><table><tr><th>Pedido</th><th>Cliente · proyecto</th><th>Producto</th>${S.biz==='P'?'<th>Planta</th>':''}<th class="num">Pedido</th><th class="num">Entregado</th><th class="num">Programado</th><th class="num">Por programar</th><th>Respaldo</th><th>Entrega estimada</th><th>Comentario</th><th></th></tr>
 ${L.map(x=>`<tr style="${x.st!=='Activo'?'opacity:.55':''}"><td>${x.org==='SAP'?`<span class="pill sap">SAP</span> <b>${esc(x.doc.replace(/^(Factura|Pedido) /,''))}</b><br><span class="muted" style="font-size:10.5px">${x.fd} · ${/^Pedido/.test(x.doc)?'pedido de cliente':'factura'}</span>`:`<b>${x.id}</b><br><span class="muted" style="font-size:10.5px">${x.fd} · ${esc(x.por)}</span>`}</td><td><b>${esc(x.cli)}</b>${x.cliSap&&nz(x.cliSap)!==nz(x.cli)?`<br><span class="muted" style="font-size:10.5px">SAP: ${esc(x.cliSap)}</span>`:''}${x.proy?`<br><span class="muted" style="font-size:11px">${esc(x.proy)}</span>`:''}<br><span class="muted" style="font-size:10.5px">${esc(x.ase)}</span></td><td>${esc(x.prod)}</td>${S.biz==='P'?`<td>${x.pl==='Tegucigalpa'?'TGU':'SPS'}</td>`:''}
  <td class="num">${fmt(x.cant)}</td><td class="num" ${x.org==='SAP'?(x.exacto?'title="Según las boletas de SAP de este documento"':'title="Estimado: lo entregado al cliente de este producto desde la fecha de inicio, descontado de sus facturas en orden"'):''}>${fmt(x.ent)}${x.fact?`<small class="muted" style="display:block;font-size:10.5px">${fmt(x.fact)} ya facturado</small>`:''}</td><td class="num">${fmt(x.prog)}</td><td class="num"><b>${fmt(x.porProg)}</b></td><td>${esc(x.resp)}${!pedFormal(x)&&x.st==='Activo'?'<br><span class="pill o" title="Sin pago ni orden de compra: no bloquea el inventario; Fernando puede programar ese stock a clientes formales">No bloquea inventario</span>':''}${x.doc&&x.org!=='SAP'?`<br><span class="muted" style="font-size:10.5px">${esc(x.doc)}</span>`:''}</td><td>${x.fe?isoDMY(x.fe):'—'}</td><td class="muted" style="max-width:220px">${esc(x.com)}${x.st!=='Activo'?`<br><b>${esc(x.st)}</b>${x.nota?' · '+esc(x.nota):''}`:''}</td>
  <td style="white-space:nowrap">${x.st==='Activo'?`${prog&&x.porProg>0?`<button class="btn sm" onclick="programarPedido('${x.id}')">Programar</button> `:''}${puedePedido()?`${x.org==='SAP'?'':`<button class="btn sec sm" onclick="formPedido('${x.id}')">Editar</button> `}<button class="btn sec sm" onclick="cerrarPedido('${x.id}')">Cerrar</button>`:''}`:''}</td></tr>`).join('')}</table></div>`:'<div class="empty">No hay pedidos en esta lista.</div>'}</div>
 <p class="muted" style="font-size:11.5px">${D.sapExacto?'Los pedidos de SAP llegan solos y se cierran solos cuando sale su última boleta. El registro manual queda solo para apartados sin documento en SAP.':'Más adelante los pedidos facturados en SAP podrán llegar solos; este registro manual queda para apartados sin documento formal.'}</p>`;
 $('#pO').onchange=e=>{S.pedF.o=e.target.value;render()};
 $('#pQ').oninput=e=>{S.pedF.q=e.target.value;clearTimeout(window._pq);window._pq=setTimeout(()=>{render();const i=$('#pQ');i.focus();i.setSelectionRange(i.value.length,i.value.length)},350)};
 $('#pX').onclick=()=>{if(!window.XLSX){toast('No se pudo cargar el generador de Excel');return}const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(L.map(x=>({Origen:x.org==='SAP'?'SAP':'Manual','Cliente SAP':x.cliSap||'',Pedido:x.org==='SAP'?x.doc:x.id,Fecha:x.fd,Cliente:x.cli,Proyecto:x.proy,Asesor:x.ase,Producto:x.prod,Planta:x.pl,Cantidad:x.cant,Entregado:x.ent,Programado:x.prog,'Por programar':x.porProg,Respaldo:x.resp,Documento:x.doc,'Entrega estimada':x.fe?isoDMY(x.fe):'',Comentario:x.com,Estado:x.st,'Ingresó':x.por}))),'Pedidos');
  XLSX.writeFile(wb,'Despachos_Pedidos_'+BIZ[S.biz].n+'_'+iso(TODAY)+'.xlsx')}}
function formPedido(id){const x=id?pedidos().find(z=>z.id===id):null;
 modal((x?'Editar pedido '+x.id:'Nuevo pedido · apartar inventario')+' · '+BIZ[S.biz].n,`
 <p class="muted" style="font-size:12px;margin-top:0">El inventario queda apartado (comprometido) para este cliente aunque todavía no esté programado. Fernando lo programa después desde el pedido.</p>
 <div class="fld auto"><label>Cliente</label><input id="pCli" autocomplete="off" value="${esc(x?x.cli:'')}" placeholder="Escribe 2–3 letras, o el nombre si es nuevo"><div class="sug" id="pSug"></div></div>
 <div class="two"><div class="fld"><label>Proyecto <span class="muted" style="font-weight:400">(opcional)</span></label><input id="pProy" value="${esc(x?x.proy:'')}"></div>
 <div class="fld"><label>Asesor</label><select id="pAse"><option value="">— Selecciona —</option>${asesAct().map(a=>`<option ${x&&a===x.ase?'selected':''}>${a}</option>`).join('')}</select></div></div>
 <div id="pLines"><div class="pline" id="pProdLn"><div class="two"><div class="fld"><label>Producto</label>${prodSel('pProd',x?x.prod:'')}${x?'':tapaBox('pProd')}</div><div class="fld"><label>Cantidad (${BIZ[S.biz].u})</label><input type="number" id="pCant" min="1" value="${x?x.cant:''}"></div></div></div></div>
 ${x?'':'<button type="button" class="btn sec sm" id="pAdd" style="margin:0 0 12px">＋ Agregar otro producto a este pedido</button>'}
 ${plantaSel('pPl',x?x.pl:'')}
 <div class="two"><div class="fld"><label>Respaldo</label><select id="pResp">${RESPALDOS.map(r=>`<option ${x&&x.resp===r?'selected':''}>${r}</option>`).join('')}</select></div>
 <div class="fld"><label>Documento <span class="muted" style="font-weight:400">(OC, recibo, factura · opcional)</span></label><input id="pDoc" value="${esc(x?x.doc:'')}"></div></div>
 <div class="fld"><label>Entrega estimada <span class="muted" style="font-weight:400">(opcional)</span></label><input type="date" id="pFe" value="${x&&x.fe?x.fe:''}"></div>
 <div class="fld"><label>Comentario</label><textarea id="pCom" rows="2">${esc(x?x.com:'')}</textarea></div>
 <div id="pChk"></div><button class="btn dk" style="width:100%" id="pOk">${x?'Guardar cambios':'Apartar inventario'}</button>`);
 $('#pCli').oninput=()=>{const q=nz($('#pCli').value);if(q.length<2){$('#pSug').style.display='none';return}const r=D.cli.filter(c=>nz(c.n).includes(q)||(c.alias&&nz(c.alias).includes(q))).slice(0,8);
  $('#pSug').innerHTML=r.map(c=>`<div data-n="${esc(c.n)}"><span>${esc(c.n)}</span><small>${esc(c.a)}</small></div>`).join('')+`<div style="color:#3A6EA5">+ Cliente nuevo: «${esc($('#pCli').value)}»</div>`;$('#pSug').style.display='block';
  $('#pSug').querySelectorAll('div').forEach(e=>e.onclick=()=>{if(e.dataset.n){const c=D.cli.find(c=>c.n===e.dataset.n);$('#pCli').value=c.n;if(asesAct().includes(c.a))$('#pAse').value=c.a}$('#pSug').style.display='none'})};
 const lines=[{p:'pProd',c:'pCant'}];let nL=0;
 const chk=()=>{const pl=plantaVal('pPl'),need={};
  lines.forEach(L=>{prodSegSync(L.p);if(!x)tapaSync(L.p);L.prod=prodVal(L.p);L.q=+$('#'+L.c).value||0;L.tapa=x?'':tapaDe(L.p);
   [L.prod].concat(L.tapa?[L.tapa]:[]).forEach(pr=>need[pr]=(need[pr]||0)+L.q)});
  const lin=(n,q,l)=>l===Infinity?'':q<=l?`<div class="check ok">✔ ${esc(n)}: hay ${fmt(l)} libres; quedan ${fmt(l-q)} después de apartar.</div>`:`<div class="check wa">⚠ ${esc(n)}: solo hay ${fmt(Math.max(l,0))} libres. Se puede apartar igual, pero quedarán ${fmt(q-Math.max(l,0))} por producir.</div>`;
  $('#pChk').innerHTML=Object.entries(need).map(([pr,q])=>lin(pr,q,invLibre(pr,addD(TODAY,365),pl)+(x&&x.prod===pr&&pedFormal(x)?x.porProg:0))).join('')};
 const wire=L=>[L.p,L.p+'Seg',L.p+'Tapa',L.c].forEach(k=>{const e=$('#'+k);if(e)e.oninput=e.onchange=chk});
 wire(lines[0]);if($('#pPl'))$('#pPl').onchange=chk;chk();
 if($('#pAdd'))$('#pAdd').onclick=()=>{nL++;const L={p:'pProd'+nL,c:'pCant'+nL};lines.push(L);
  $('#pLines').insertAdjacentHTML('beforeend',`<div class="pline" id="${L.p}Ln"><div class="plhd"><b>Otro producto</b><button type="button" class="btn sec sm" data-del="${L.p}">Quitar</button></div><div class="two"><div class="fld"><label>Producto</label>${prodSel(L.p,'')}${tapaBox(L.p)}</div><div class="fld"><label>Cantidad (${BIZ[S.biz].u})</label><input type="number" id="${L.c}" min="1"></div></div></div>`);
  wire(L);$('#pLines').querySelector(`[data-del="${L.p}"]`).onclick=()=>{$('#'+L.p+'Ln').remove();lines.splice(lines.indexOf(L),1);chk()};chk()};
 $('#pOk').onclick=async()=>{chk();const rec={id:x?x.id:'',cli:$('#pCli').value.trim(),proy:$('#pProy').value.trim(),ase:$('#pAse').value||'Sin asesor',planta:plantaVal('pPl'),resp:$('#pResp').value,doc:$('#pDoc').value.trim(),fe:$('#pFe').value,com:$('#pCom').value.trim()};
  if(!rec.cli){toast('Escriba el cliente');return}if(lines.some(L=>!(L.q>0))){toast('Escriba la cantidad de cada producto');return}
  if(x){enFondo('ruta_pedido',{rec:Object.assign(rec,{prod:lines[0].prod,cant:lines[0].q})},'Pedido actualizado');closeModal();render();return}
  const recs=[];lines.forEach(L=>{recs.push(Object.assign({},rec,{prod:L.prod,cant:L.q}));if(L.tapa)recs.push(Object.assign({},rec,{prod:L.tapa,cant:L.q}))});
  enFondo('ruta_pedidoVarios',{recs},'Inventario apartado: '+esc(rec.cli)+(recs.length>1?' · '+recs.length+' productos':''));closeModal();render()}}
function cerrarPedido(id){const x=pedidos().find(z=>z.id===id);
 modal('Cerrar pedido '+(x.org==='SAP'?x.doc:x.id),`<p style="margin-top:0"><b>${esc(x.cli)}</b> · ${esc(x.prod)} · por programar <b>${fmt(x.porProg)}</b></p>
 <div class="fld"><label>¿Qué pasó?</label><select id="cE"><option value="Cerrado">Cerrado: el cliente ya no llevará el resto</option><option value="Cancelado">Cancelado: el pedido se anuló</option></select></div>
 <div class="fld"><label>Nota</label><input id="cNo" placeholder="Opcional"></div>
 <p class="muted" style="font-size:12px">Lo que faltaba por programar deja de estar comprometido. Los despachos que ya se programaron desde este pedido siguen igual.</p>
 <button class="btn dk" style="width:100%" id="cOk2">Cerrar pedido</button>`);
 $('#cOk2').onclick=()=>{enFondo('ruta_pedidoCerrar',{id,estado:$('#cE').value,nota:$('#cNo').value.trim()},'Pedido '+$('#cE').value.toLowerCase());closeModal();render()}}
function programarPedido(id){const x=pedidos().find(z=>z.id===id),c=D.cli.find(k=>nz(k.n)===nz(x.cli));
 formProg({pedido:x.id,cli:x.cli,ase:c&&c.a&&!/sin asesor/i.test(c.a)?c.a:x.ase,tipo:c?c.t:'Proyecto',prod:x.prod,cant:x.porProg,planta:x.pl,tr:c?c.tr:'C',f:x.fe&&pd(isoDMY(x.fe))>pd(TODAY)?isoDMY(x.fe):addD(TODAY,1)})}
/* ========== SALIDAS DE CALIDAD (Duracreto 360 › Bloques › No conformes) — para que Jordi las cargue en SAP ========== */
const NC_SAP=c=>/segunda/i.test(c)?'Traslado de primera a segunda (BLQPT → BLQPT2)':/desecho/i.test(c)?'Salida a ripio / desecho':/da[ñn]o/i.test(c)?'Salida por daño / avería':'Salida';
function filtNc(){return S.ncF||(S.ncF={d1:iso(fd(new Date(pd(TODAY).getFullYear(),pd(TODAY).getMonth(),1))),d2:iso(TODAY),c:'',p:''})}
async function vNcq(){const F=filtNc(),k=F.d1+'|'+F.d2;
 if(!S.ncD||S.ncD.k!==k){$('#main').innerHTML='<div class="card"><div class="empty">Leyendo lo registrado por Calidad en Duracreto 360…</div></div>';
  try{const j=await api('ruta_noconf',{neg:'B',desde:F.d1,hasta:F.d2});if(!j.ok)throw new Error(j.error||'No se pudo leer');S.ncD={k,L:j.filas}}
  catch(e){$('#main').innerHTML=`<div class="card"><div class="empty">${esc(e.message)}${/desconocida/i.test(e.message)?' · falta publicar la nueva versión de Apps Script':''}</div></div>`;return}
  if(S.sec!=='ncq')return}
 const T=S.ncD.L,cls=[...new Set(T.map(r=>r.c))].sort(),prs=[...new Set(T.map(r=>r.p))].sort();
 const L=T.filter(r=>(!F.c||r.c===F.c)&&(!F.p||r.p===F.p)).sort((a,b)=>b.reg.localeCompare(a.reg));
 const tc={};L.forEach(r=>{tc[r.c]=tc[r.c]||{n:0,q:0};tc[r.c].n++;tc[r.c].q+=r.q});
 const mx={};L.forEach(r=>{mx[r.p]=mx[r.p]||{};mx[r.p][r.c]=(mx[r.p][r.c]||0)+r.q});const cs=Object.keys(tc).sort();
 const sub=`Registrado del ${isoDMY(F.d1)} al ${isoDMY(F.d2)}${F.c?' · '+F.c:''}${F.p?' · '+F.p:''}`;
 const tabTot=`<table class="nctot"><tr><th>Producto</th>${cs.map(c=>`<th class="num">${esc(c)}</th>`).join('')}<th class="num">Total</th></tr>${Object.keys(mx).sort().map(p=>`<tr><td><b>${esc(p)}</b></td>${cs.map(c=>`<td class="num">${mx[p][c]?fmt(mx[p][c]):'—'}</td>`).join('')}<td class="num"><b>${fmt(Object.values(mx[p]).reduce((a,b)=>a+b,0))}</b></td></tr>`).join('')}</table>`;
 const tabDet=`<table class="ncdet"><tr><th>Registrado</th><th>Producción del lote</th><th>Producto</th><th>Clasificación</th><th class="num">Cantidad</th><th>Movimiento en SAP</th><th>Grupo</th><th>Registró</th><th>Observación</th><th>Foto</th></tr>${L.map(r=>`<tr><td>${esc(isoDMY(r.f))} ${esc(r.reg.slice(11,16))}</td><td>${esc(isoDMY(r.fp))}</td><td><b>${esc(r.p)}</b></td><td>${esc(r.c)}</td><td class="num"><b>${fmt(r.q)}</b></td><td>${esc(NC_SAP(r.c))}</td><td class="muted">${esc(r.g)}</td><td class="muted">${esc(r.u)}</td><td class="muted">${esc(r.obs)}</td><td>${/^https?:/.test(r.foto)?`<a href="${esc(r.foto)}" target="_blank" rel="noopener">Ver</a>`:'—'}</td></tr>`).join('')}</table>`;
 $('#main').innerHTML=`<div class="rhead"><div><h2 style="margin:0">Salidas de Calidad · Bloques</h2><div class="rper">Lo que Calidad registra en Duracreto 360 (No conformes) para cargarlo en SAP · por fecha de registro</div></div></div>
 <div class="card" style="margin-bottom:14px"><div class="tools" style="margin:0"><input type="date" id="nD1" value="${F.d1}"><input type="date" id="nD2" value="${F.d2}">
  <select id="nC"><option value="">Todas las categorías</option>${cls.map(c=>`<option ${c===F.c?'selected':''}>${esc(c)}</option>`).join('')}</select>
  <select id="nP"><option value="">Todos los productos</option>${prs.map(p=>`<option ${p===F.p?'selected':''}>${esc(p)}</option>`).join('')}</select>
  <span class="sp"></span><button class="btn sec sm" id="nX">Excel</button><button class="btn sec sm" id="nF">PDF</button></div></div>
 <div class="mtot" style="margin-bottom:14px">${cs.map(c=>`<div class="${/desecho|da[ñn]o/i.test(c)?'rip':''}"><span>${esc(c)}</span><b>${fmt(tc[c].q)}</b><small>${tc[c].n} registros · ${esc(NC_SAP(c))}</small></div>`).join('')||'<span class="muted">Sin registros de Calidad en el filtro.</span>'}</div>
 ${L.length?`<div class="card" style="margin-bottom:14px"><h3>Totales por producto</h3><div style="overflow-x:auto">${tabTot}</div></div>
 <div class="card"><h3>Detalle <small>${L.length} registros</small></h3><div style="overflow-x:auto;max-height:520px">${tabDet}</div></div>`:''}`;
 const set=(id,k)=>$(id).onchange=e=>{F[k]=e.target.value;vNcq()};set('#nD1','d1');set('#nD2','d2');set('#nC','c');set('#nP','p');
 $('#nX').onclick=()=>{if(!window.XLSX){toast('No se pudo cargar el generador de Excel');return}const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(L.map(r=>({'Fecha de registro':isoDMY(r.f),Hora:r.reg.slice(11,16),'Producción del lote':isoDMY(r.fp),Producto:r.p,'Producto en Duracreto 360':r.pd,'Clasificación':r.c,Cantidad:r.q,'Movimiento en SAP':NC_SAP(r.c),Grupo:r.g,'Registró':r.u,'Observación':r.obs,Foto:r.foto,ID:r.id}))),'Detalle');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(Object.keys(mx).sort().map(p=>Object.assign({Producto:p},...cs.map(c=>({[c]:mx[p][c]||0})),{Total:Object.values(mx[p]).reduce((a,b)=>a+b,0)}))),'Totales');
  XLSX.writeFile(wb,'Despachos_Salidas_Calidad_'+F.d1+'_'+F.d2+'.xlsx')};
 $('#nF').onclick=()=>printDoc('Salidas de Calidad · Bloques',sub+' · para cargar en SAP',`<style>.muted{color:#6b6c68}.num{text-align:right}</style><h2>Totales por producto</h2>${tabTot}<h2>Detalle</h2>${tabDet.replace(/<a [^>]*>Ver<\/a>/g,'Sí')}`,1)}
/* ========== BASES DE DATOS ========== */
function vBd(){const T={cli:'Clientes',ase:'Asesores',eq:'Equipos Transportes Platino',cap:'Capacidades por equipo',prod:'Productos',cau:'Causas',bit:'Bitácora'};if(!T[S.bdTab])S.bdTab='cli';
 $('#main').innerHTML=`<div class="demo" style="background:#12130F;color:#fff;border:0">🔒 Solo <b>Fernando Murillo</b> (programador de despachos) y los administradores ven y editan esta sección. Cada cambio queda en la bitácora: quién, cuándo y valor anterior. Los usuarios y sus permisos se manejan en Duracreto 360 › Usuarios.</div>
 <div class="subtabs">${Object.entries(T).map(([k,v])=>`<button class="${S.bdTab===k?'on':''}" onclick="S.bdTab='${k}';render()">${v}</button>`).join('')}</div><div class="card" id="bdB"></div>`;
 const b=$('#bdB'),t=S.bdTab;
 if(t==='cli'){b.innerHTML=`<div class="tools"><input id="bq" placeholder="Buscar entre ${D.cli.length} clientes…" style="min-width:260px"><span class="sp"></span><span class="muted" style="font-size:11.5px">Los clientes nuevos se agregan solos al programar. Toca ✎ para cambiar el asesor.</span></div><div id="bcl"></div>`;
  const dr=()=>{const q=nz($('#bq').value);$('#bcl').innerHTML='<table><tr><th>Cliente</th><th>Negocios</th><th>Tipo</th><th>Asesor asignado</th><th>Transporte habitual</th><th class="num">Despachos</th><th></th></tr>'+D.cli.filter(c=>!q||nz(c.n).includes(q)).slice(0,60).map(c=>`<tr><td><b>${esc(c.n)}</b>${c.alias?`<br><span class="muted" style="font-size:10px">también escrito: ${esc(c.alias)}</span>`:''}</td><td>${c.b.split('').map(z=>`<span class="tag">${BIZ[z].n}</span>`).join(' ')}</td><td>${esc(c.t)}</td><td>${esc(c.a)}</td><td>${c.tr==='P'?'Platino':'Cliente'}</td><td class="num">${c.k}</td><td><button class="btn sec sm" onclick="editCli('${encodeURIComponent(c.n)}')">✎</button></td></tr>`).join('')+'</table>'};$('#bq').oninput=dr;dr()}
 if(t==='ase')b.innerHTML=`<div class="tools"><span class="muted">Solo los asesores <b>activos</b> aparecen al programar. Los inactivos se conservan en el histórico.</span><span class="sp"></span><button class="btn sec" onclick="S.sec='rep';S.repT='cumF';render()">⬇ Reporte de cumplimiento por fechas</button><button class="btn" onclick="nuevoAsesor()">+ Asesor</button></div><table><tr><th>Asesor</th><th class="num">Clientes asignados</th><th>Estado</th><th></th></tr>`+ASES.map((a,i)=>`<tr><td><b>${esc(a.n)}</b></td><td class="num">${D.cli.filter(c=>c.a===a.n).length}</td><td>${a.act?'<span class="pill g">Activo</span>':'<span class="pill">Inactivo</span>'}</td><td><button class="btn sec sm" onclick="togAse(${i})">${a.act?'Desactivar':'Activar'}</button></td></tr>`).join('')+'</table>';
 if(t==='eq')b.innerHTML='<div class="tools"><span class="muted">Equipos de Transportes Platino. Los CF son camiones plataforma.</span><span class="sp"></span><button class="btn" onclick="nuevoEquipo()">+ Equipo</button></div><table><tr><th>Código</th><th>Tipo</th><th>Ejes</th><th>Motorista</th><th>DNI motorista</th><th>Estado</th><th></th></tr>'+D.eqs.map(e=>`<tr><td><b>${e.c}</b></td><td>${e.t}</td><td>${e.t==='Rastra'?`<select onchange="setEjes('${e.c}',this.value)" style="padding:4px"><option ${e.ejes!=3?'selected':''} value="2">2 ejes</option><option ${e.ejes==3?'selected':''} value="3">3 ejes</option></select>`:'—'}</td><td>${e.m?esc(e.m):'<span class="pill o">Sin asignación</span>'}</td><td><input value="${esc(e.dni||'')}" placeholder="por cargar" style="padding:4px 6px;width:140px" onchange="setDni('${e.c}',this.value)"></td><td>${enTaller(e)?`<span class="pill o">${e.e}</span>`:`<span class="pill g">${e.e}</span>`}</td><td><button class="btn sec sm" onclick="toggleTaller('${e.c}')">${enTaller(e)?'Habilitar':'Marcar en taller'}</button></td></tr>`).join('')+'</table><p class="muted" style="font-size:11.5px">Un equipo en taller se puede elegir igual: la app avisa y, si se confirma que ya está habilitado, lo cambia aquí automáticamente.</p>';
 if(t==='cap')b.innerHTML=S.biz==='B'?`<p style="font-size:12px;margin-top:0">Capacidad máxima de carga por viaje, tabla de Transportes Platino (unidades).</p><table><tr><th>Producto</th><th class="num">Camión plataforma</th><th class="num">Rastra 2 ejes</th><th class="num">Rastra 3 ejes</th></tr>${caps().map(c=>`<tr><td>${c.p}</td><td class="num">${fmt(c.cam)}</td><td class="num">${fmt(c.r2)}</td><td class="num">${fmt(c.r3)}</td></tr>`).join('')}</table>`:`<p style="font-size:12px;margin-top:0">Tomado de la hoja «Capacidad por Unidad» de Plan de entregas Prefabricados. Las celdas vacías no aplican o faltan por definir.</p><table><tr><th>Producto</th><th class="num">Camión plataforma</th><th class="num">Rastra</th><th>Por tarima</th><th class="num">Peso (lb)</th></tr>${caps().map(c=>`<tr><td>${c.p}</td><td class="num">${c.cam?fmt(c.cam):'—'}</td><td class="num">${c.ras?fmt(c.ras):'—'}</td><td>${c.tar||'—'}</td><td class="num">${c.lb?fmt(c.lb):'—'}</td></tr>`).join('')}</table>`;
 if(t==='prod')b.innerHTML='<table><tr><th>Producto</th><th>Negocio</th><th>Unidad</th><th>Requiere validación de Calidad</th></tr>'+prods().map(p=>({p})).map(c=>`<tr><td>${esc(c.p)}</td><td>${BIZ[S.biz].n}</td><td>${BIZ[S.biz].u}</td><td>${S.biz==='P'?'Sí':'No'}</td></tr>`).join('')+'</table>';
 if(t==='cau')b.innerHTML='<table><tr><th>Causa</th><th>Responsable</th></tr>'+D.cau.map(c=>[c.c,c.r]).map(c=>`<tr><td>${c[0]}</td><td>${c[1]}</td></tr>`).join('')+'</table>';
 if(t==='bit')b.innerHTML=D.bit.length?'<table><tr><th>Fecha y hora</th><th>Registro</th><th>Antes</th><th>Ahora</th><th>Quién</th><th>Detalle</th></tr>'+D.bit.map(b=>`<tr><td>${esc(b.h)}</td><td>${esc(b.c)}</td><td>${esc(b.a)}</td><td>${esc(b.n)}</td><td>${esc(b.u)}</td><td>${esc(b.m)}</td></tr>`).join('')+'</table>':'<div class="empty">Sin cambios registrados.</div>'}
async function editCli(n){n=decodeURIComponent(n);const c=D.cli.find(c=>c.n===n);if(!c)return;
 modal('Cliente · '+esc(c.n),`<div class="fld"><label>Nombre</label><input id="kN" value="${esc(c.n)}"></div><div class="two"><div class="fld"><label>Asesor</label><select id="kA">${ASES.filter(a=>a.act||a.n===c.a).map(a=>`<option ${a.n===c.a?'selected':''}>${esc(a.n)}</option>`).join('')}</select></div><div class="fld"><label>Tipo</label><select id="kT">${['Distribuidor','Proyecto','Consumidor final'].map(t=>`<option ${t===c.t?'selected':''}>${t}</option>`).join('')}</select></div></div>
 <div class="fld"><label>Transporte habitual</label><select id="kR"><option value="P" ${c.tr==='P'?'selected':''}>Transportes Platino</option><option value="C" ${c.tr!=='P'?'selected':''}>Transporte del cliente</option></select></div><button class="btn dk" style="width:100%" id="kS">Guardar</button>`);
 $('#kS').onclick=async()=>{if(await guardar('ruta_catalogo',{tabla:'cliente',rec:{antes:c.n,n:$('#kN').value.trim(),a:$('#kA').value,t:$('#kT').value,tr:$('#kR').value}},'Cliente actualizado')){closeModal();render()}}}
async function nuevoEquipo(){const c=(prompt('Código del equipo (ej. R-12)')||'').trim().toUpperCase();if(!c)return;const t=/^CF/.test(c)?'Camión plataforma':'Rastra';
 if(await guardar('ruta_catalogo',{tabla:'equipo',rec:{c,t,e:'Activa',ejes:t==='Rastra'?2:''}},'Equipo agregado: '+esc(c)))render()}

(async function boot(){
 const c=cargaForzada()?null:leerCacheR();
 if(c&&c.neg[S.biz]){try{S.user.biz.forEach(b=>{if(c.neg[b])aplicarNeg(b,c.neg[b])});trasCargar();CARGADO=c.t||1;$('#carga').remove();render();refrescoFondo();reanudarCola();return}catch(e){console.error(e)}}
 try{const {resto}=await cargarTodo(true);$('#carga').remove();render();reanudarCola();await resto;if(!$('#mod').classList.contains('on'))refrescarVista()}
 catch(e){if(e.message!=='sesion'&&$('#carga'))$('#cargaT').innerHTML=esc(e.message)+'<br><button class="btn" style="margin-top:12px" onclick="location.reload()">Reintentar</button>'}})();
setInterval(()=>{if(document.visibilityState==='visible'&&CARGADO&&Date.now()-CARGADO>300000&&!$('#mod').classList.contains('on'))refrescoFondo()},30000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&CARGADO&&Date.now()-CARGADO>300000&&!$('#mod').classList.contains('on'))refrescoFondo()});
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
