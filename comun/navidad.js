/* ===================== Duracreto 360 · Temporada navideña =====================
 * Activa del 1 de diciembre al 6 de enero (hora del teléfono). Se apaga sola el 7 de enero, sin publicar nada.
 * Paleta de la temporada: rojo vino, cobre, dorado, naranja quemado y verde pino (no el amarillo/negro de obra).
 * - Guirnalda fina bajo el encabezado (fija, sin animación).
 * - Gorro de Santa sobre el avatar de iniciales y sobre el avatar de Diego («Próximamente"). El logotipo NO se toca (manual de marca).
 * - Barra de meta del Dashboard con rayas de bastón de caramelo.
 * - Copos de nieve SOLO en: inicio de sesión, pantallas de carga y Ranking de líderes. Nunca en Registro, Reporte ni Dashboard.
 *   Si el teléfono tiene «reducir movimiento», no hay nieve ni rayas animadas.
 * - «Felices fiestas» discreto en el inicio de sesión y en la pantalla de carga.
 * Para probar fuera de temporada: ?navidad=1 en la dirección. Para apagarla en un dispositivo: localStorage dc_navidad = "no". */
(function () {
  try {
    const q = new URLSearchParams(location.search).get('navidad');
    const pref = localStorage.getItem('dc_navidad');
    const d = new Date(), m = d.getMonth(), dia = d.getDate();
    const temporada = m === 11 || (m === 0 && dia <= 6);
    if (q === '0' || (pref === 'no' && q !== '1')) return;
    if (!temporada && q !== '1') return;
  } catch (e) { return; }

  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = s => 'url("data:image/svg+xml;utf8,' + encodeURIComponent(s) + '")';

  /* ---------- Guirnalda: cordón de pino casi recto sobre el borde del encabezado, con pocos adornos dispersos (azulejo de 360 px) ---------- */
  let AGUJAS = '', sem = 11; const rnd = () => (sem = (sem * 9301 + 49297) % 233280) / 233280;
  const VERDES = ['#183022', '#22402C', '#2E4B33', '#3A5E40', '#4C7752'];
  const yC = x => 13 + 1.6 * Math.sin(2 * Math.PI * x / 120);
  for (let x = -3; x <= 363; x += 1.9) {
    const y = yC(x);
    for (let k = 0; k < 3; k++) {
      const lado = k === 0 ? -1 : 1, an = (k === 2 ? 0 : lado * (0.55 + rnd() * 0.7)) + (rnd() - 0.5) * 0.9, L = 6.5 + rnd() * 5;
      AGUJAS += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.sin(an) * L * 0.7).toFixed(1)} ${(-Math.cos(an) * L * (k === 2 ? -1 : 1)).toFixed(1)}" stroke="${VERDES[Math.floor(rnd() * 5)]}" stroke-width="${(1.1 + rnd() * .8).toFixed(1)}"/>`;
    }
  }
  const GUIR = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="38" viewBox="0 0 360 38">
<defs>
<radialGradient id="o" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#FBE3A6"/><stop offset=".45" stop-color="#D9A441"/><stop offset="1" stop-color="#7A4E0E"/></radialGradient>
<radialGradient id="c" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#F6C9A0"/><stop offset=".45" stop-color="#B8662B"/><stop offset="1" stop-color="#5E2C0E"/></radialGradient>
<radialGradient id="r" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#F2A3A0"/><stop offset=".5" stop-color="#A3192B"/><stop offset="1" stop-color="#4E0710"/></radialGradient>
<radialGradient id="n" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#FFD2A1"/><stop offset=".5" stop-color="#D2691E"/><stop offset="1" stop-color="#6E2F06"/></radialGradient>
</defs>
<path d="M-3 ${yC(-3).toFixed(1)} ${Array.from({length: 37}, (_, k) => 'L' + (k * 10) + ' ' + yC(k * 10).toFixed(1)).join(' ')} L363 ${yC(363).toFixed(1)}" stroke="#152A1C" stroke-width="3.5" fill="none" stroke-linecap="round"/>
<g stroke-linecap="round" fill="none">${AGUJAS}</g>
<line x1="34" y1="14" x2="34" y2="17" stroke="#7A4E0E" stroke-width=".8"/><circle cx="34" cy="24" r="7.5" fill="url(#o)"/>
<g fill="#FFF3D1" opacity=".75"><circle cx="31" cy="21" r=".8"/><circle cx="37" cy="26" r=".55"/><circle cx="33" cy="28" r=".5"/><circle cx="38" cy="21.5" r=".5"/></g>
<g><circle cx="102" cy="17" r="2.2" fill="url(#r)"/><circle cx="106.5" cy="16" r="2" fill="url(#r)"/><circle cx="104.5" cy="20" r="2.1" fill="url(#r)"/></g>
<line x1="158" y1="14" x2="158" y2="16" stroke="#5E2C0E" stroke-width=".8"/><circle cx="158" cy="21.5" r="5.5" fill="url(#c)"/><ellipse cx="156.3" cy="19.4" rx="1.5" ry=".9" fill="#fff" opacity=".7"/>
<g transform="translate(222 13)"><ellipse cx="0" cy="7" rx="4" ry="6.3" fill="#6B4423"/><path d="M-3.4 3.5q3.4 2 6.8 0M-3.8 7q3.8 2.2 7.6 0M-3.4 10.5q3.4 2 6.8 0" stroke="#C2915E" stroke-width="1" fill="none"/></g>
<line x1="290" y1="14" x2="290" y2="16" stroke="#6E2F06" stroke-width=".8"/><circle cx="290" cy="22.5" r="6.4" fill="url(#n)"/><ellipse cx="288" cy="20" rx="1.7" ry="1" fill="#fff" opacity=".65"/>
<g><circle cx="332" cy="16.5" r="1.9" fill="url(#r)"/><circle cx="335.5" cy="18" r="1.7" fill="url(#r)"/></g>
</svg>`);

  /* ---------- Gorro de Santa ---------- */
  const GORRO = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 52">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C4243A"/><stop offset="1" stop-color="#7D0F1C"/></linearGradient>
<radialGradient id="p" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#E4DED3"/></radialGradient></defs>
<path d="M8 38 C10 20 22 6 38 6 C48 6 54 12 57 22 C52 17 46 16 42 18 C46 24 47 31 47 38 Z" fill="url(#g)"/>
<path d="M14 30 C22 14 34 10 44 12" stroke="#E8505F" stroke-width="2" fill="none" opacity=".45" stroke-linecap="round"/>
<rect x="3" y="35" width="49" height="11" rx="5.5" fill="url(#p)"/>
<circle cx="57" cy="24" r="6" fill="url(#p)"/>
</svg>`);

  const css = `
.dcn-guirnalda{position:absolute;left:0;right:0;bottom:-24px;height:38px;background:${GUIR} repeat-x left top/360px 38px;pointer-events:none;z-index:1;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}
header.top{border-bottom-color:#12130F!important}
.hdr{border-bottom-color:var(--neg,#12130F)!important}
.top .ini,.prox-dlg .av{position:relative;overflow:visible}
.top .ini::before{content:"";position:absolute;width:32px;height:26px;left:50%;top:-15px;background:${GORRO} no-repeat center/contain;transform:translateX(-46%) rotate(-8deg);transform-origin:50% 100%;pointer-events:none}
.prox-dlg .av::before{content:"";position:absolute;width:44%;height:36%;left:30%;top:-15%;background:${GORRO} no-repeat center/contain;transform:rotate(-10deg);pointer-events:none;z-index:2}
.prog .fill,.tprog .mbar>i{background-image:repeating-linear-gradient(-45deg,#B3122E 0 9px,#FBF5EA 9px 18px)!important;background-color:#B3122E!important;background-size:25.46px 25.46px;box-shadow:inset 0 2px 3px rgba(255,255,255,.45),inset 0 -2px 3px rgba(0,0,0,.18)}
@keyframes dcnCaramelo{to{background-position:25.46px 0}}
${quieto ? '' : '.prog .fill,.tprog .mbar>i{animation:dcnCaramelo 2.8s linear infinite}'}
.dcn-msg{margin:6px 0 0;text-align:center;font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:#B8662B}
.dcn-msg::before,.dcn-msg::after{content:"✦";margin:0 8px;color:#C9973A;font-size:10px;vertical-align:1px}
#dcn-nieve{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:90}
#dcn-nieve.fondo{z-index:16}
html.dcn-fondo main,html.dcn-fondo #main{position:relative;z-index:17}
`;
  const st = document.createElement('style'); st.id = 'dcn-estilo'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  /* ---------- Adornos que dependen de lo que la app dibuja ---------- */
  function adornar() {
    document.querySelectorAll('header.top, .hdr').forEach(h => {
      if (h.querySelector(':scope > .dcn-guirnalda')) return;
      if (getComputedStyle(h).position === 'static') h.style.position = 'relative';
      const g = document.createElement('div'); g.className = 'dcn-guirnalda'; g.setAttribute('aria-hidden', 'true'); h.appendChild(g);
    });
    const login = document.querySelector('.login .card h1');
    if (login && !login.parentNode.querySelector('.dcn-msg')) {
      const p = document.createElement('p'); p.className = 'dcn-msg'; p.textContent = 'Felices fiestas';
      (login.parentNode.querySelector('.eyebrow') || login).insertAdjacentElement('afterend', p);
    }
    const carga = pantallaCargaVisible();
    if (carga && carga.box && !carga.box.querySelector('.dcn-msg')) {
      const p = document.createElement('p'); p.className = 'dcn-msg'; p.textContent = 'Felices fiestas';
      carga.box.appendChild(p);
    }
  }
  function pantallaCargaVisible() {
    const a = document.querySelector('#app > .wrap[style*="z-index:70"]');
    if (a) return { box: a.querySelector('div') };
    const c = document.getElementById('carga');
    if (c && c.isConnected && getComputedStyle(c).display !== 'none' && c.offsetParent !== null) return { box: c.querySelector('div') };
    return null;
  }

  /* ---------- Nieve ---------- */
  /* «encima»: login, carga y Ranking (sobre todo). «fondo»: las demás secciones, solo en el fondo (detrás de las tarjetas, encima del menú).
   * Sin nieve en Bases de datos (secciones de análisis). */
  function quiereNieve() {
    if (quieto || document.hidden) return '';
    if (document.querySelector('.login .card')) return 'encima';
    if (pantallaCargaVisible()) return 'encima';
    let t = '';
    try { if (typeof tab !== 'undefined') t = String(tab); } catch (e) { }
    try { if (!t && typeof S !== 'undefined' && S && S.sec) t = String(S.sec); } catch (e) { }
    if (t === 'rank') return 'encima';
    if (!document.querySelector('#main, main')) return '';
    if (t === 'bd' || /^bd/.test(t)) return '';
    if (document.querySelector('#modal:not([hidden]), .mod.on')) return '';
    if (document.querySelector('.mnu:not([hidden])') && !document.documentElement.classList.contains('mnu-fijo') && getComputedStyle(document.querySelector('.mnu')).left !== '-320px') return '';
    return 'fondo';
  }
  let cv = null, cx = null, copos = [], raf = 0, W = 0, H = 0;
  function oscuro() {
    const t = document.documentElement.dataset.theme;
    return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function medir() {
    const r = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * r; cv.height = H * r; cx.setTransform(r, 0, 0, r, 0, 0);
    const n = Math.min(70, Math.round(W * H / 16000));
    while (copos.length < n) copos.push(nuevo(true));
    copos.length = n;
  }
  function nuevo(arriba) {
    const z = Math.random();
    return { x: Math.random() * W, y: arriba ? Math.random() * H : -10, r: 1 + z * 2.6, v: .25 + z * .7, f: Math.random() * 6.28, a: .35 + z * .55, e: z > .8 };
  }
  function dibujar() {
    cx.clearRect(0, 0, W, H);
    const col = oscuro() ? '255,255,255' : '150,172,196';
    copos.forEach(c => {
      c.y += c.v; c.f += .012; c.x += Math.sin(c.f) * .35;
      if (c.y > H + 10) Object.assign(c, nuevo(false));
      cx.globalAlpha = c.a;
      if (c.e) { // copo con forma de estrella de seis puntas
        cx.strokeStyle = 'rgba(' + col + ',1)'; cx.lineWidth = .9; cx.beginPath();
        for (let k = 0; k < 3; k++) { const an = c.f * .3 + k * Math.PI / 3, dx = Math.cos(an) * c.r * 1.9, dy = Math.sin(an) * c.r * 1.9; cx.moveTo(c.x - dx, c.y - dy); cx.lineTo(c.x + dx, c.y + dy); }
        cx.stroke();
      } else { cx.fillStyle = 'rgba(' + col + ',1)'; cx.beginPath(); cx.arc(c.x, c.y, c.r, 0, 6.283); cx.fill(); }
    });
    cx.globalAlpha = 1;
    raf = requestAnimationFrame(dibujar);
  }
  let modo = '';
  function nieve(m) {
    if (m && !cv) {
      cv = document.createElement('canvas'); cv.id = 'dcn-nieve'; cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv); cx = cv.getContext('2d'); copos = []; medir();
      addEventListener('resize', medir); raf = requestAnimationFrame(dibujar);
    } else if (!m && cv) {
      cancelAnimationFrame(raf); removeEventListener('resize', medir); cv.remove(); cv = null; cx = null;
    }
    if (cv && m !== modo) cv.classList.toggle('fondo', m === 'fondo');
    document.documentElement.classList.toggle('dcn-fondo', m === 'fondo');
    modo = m;
  }
  function revisar() { try { adornar(); nieve(quiereNieve()); } catch (e) { } }
  const iniciar = () => {
    revisar();
    new MutationObserver(() => { clearTimeout(iniciar._t); iniciar._t = setTimeout(revisar, 60); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    setInterval(revisar, 1500);
    document.addEventListener('visibilitychange', revisar);
  };
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
