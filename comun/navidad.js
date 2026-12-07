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

  /* ---------- Guirnalda (azulejo que se repite) ---------- */
  let AGUJAS = '', sem = 7; const rnd = () => (sem = (sem * 9301 + 49297) % 233280) / 233280;
  const VERDES = ['#1F3A26', '#2E4B33', '#3F6545', '#4C7752'];
  for (let x = 1; x < 168; x += 2.6) {
    const y = 7 + Math.sin(x / 168 * Math.PI) * 2.2;
    for (const lado of [-1, 1]) {
      const an = (lado < 0 ? -1 : 1) * (0.9 + rnd() * 0.9) + (rnd() - 0.5) * 0.6, L = 5 + rnd() * 4;
      AGUJAS += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.sin(an) * L * 0.55).toFixed(1)} ${(Math.cos(an) * L * lado).toFixed(1)}" stroke="${VERDES[Math.floor(rnd() * 4)]}" stroke-width="${(1 + rnd() * 0.8).toFixed(1)}"/>`;
    }
  }
  const GUIR = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="168" height="30" viewBox="0 0 168 30">
<defs>
<radialGradient id="o" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#FBE3A6"/><stop offset=".45" stop-color="#D9A441"/><stop offset="1" stop-color="#8A5A12"/></radialGradient>
<radialGradient id="c" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#F6C9A0"/><stop offset=".45" stop-color="#B8662B"/><stop offset="1" stop-color="#5E2C0E"/></radialGradient>
<radialGradient id="r" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#F2A3A0"/><stop offset=".5" stop-color="#A3192B"/><stop offset="1" stop-color="#4E0710"/></radialGradient>
<radialGradient id="n" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#FFD2A1"/><stop offset=".5" stop-color="#D2691E"/><stop offset="1" stop-color="#6E2F06"/></radialGradient>
</defs>
<g stroke-linecap="round" fill="none"><path d="M0 7 C40 10 128 10 168 7" stroke="#203A26" stroke-width="3"/>${AGUJAS}</g>
<line x1="22" y1="8" x2="22" y2="12" stroke="#8A5A12" stroke-width=".8"/><circle cx="22" cy="18" r="7" fill="url(#o)"/>
<g fill="#FFF3D1" opacity=".75"><circle cx="19" cy="15" r=".7"/><circle cx="24" cy="20" r=".5"/><circle cx="21" cy="21" r=".45"/><circle cx="26" cy="16" r=".45"/><circle cx="18" cy="19" r=".4"/></g>
<line x1="50" y1="9" x2="50" y2="11" stroke="#5E2C0E" stroke-width=".8"/><circle cx="50" cy="15.5" r="5" fill="url(#c)"/><ellipse cx="48.4" cy="13.6" rx="1.4" ry=".9" fill="#fff" opacity=".7"/>
<g><circle cx="73" cy="12" r="2.3" fill="url(#r)"/><circle cx="77.5" cy="11" r="2.1" fill="url(#r)"/><circle cx="75.5" cy="15" r="2.2" fill="url(#r)"/><circle cx="80" cy="14.5" r="1.8" fill="url(#r)"/></g>
<g transform="translate(98 9)"><ellipse cx="0" cy="7" rx="4.2" ry="6.5" fill="#6B4423"/><path d="M-3.6 3.5q3.6 2 7.2 0M-4 7q4 2.2 8 0M-3.6 10.5q3.6 2 7.2 0" stroke="#C2915E" stroke-width="1" fill="none"/></g>
<line x1="124" y1="9" x2="124" y2="11" stroke="#6E2F06" stroke-width=".8"/><circle cx="124" cy="17" r="6.2" fill="url(#n)"/><ellipse cx="122" cy="14.6" rx="1.7" ry="1" fill="#fff" opacity=".65"/>
<line x1="150" y1="8" x2="150" y2="10" stroke="#8A5A12" stroke-width=".8"/><circle cx="150" cy="13.5" r="4" fill="url(#o)"/>
<g><circle cx="140" cy="11" r="1.7" fill="url(#r)"/><circle cx="143" cy="12.5" r="1.5" fill="url(#r)"/></g>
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
.dcn-guirnalda{position:absolute;left:0;right:0;bottom:-24px;height:30px;background:${GUIR} repeat-x left top/168px 30px;pointer-events:none;z-index:1;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}
.top .ini,.prox-dlg .av{position:relative;overflow:visible}
.top .ini::before{content:"";position:absolute;width:34px;height:28px;left:-9px;top:-17px;background:${GORRO} no-repeat center/contain;transform:rotate(-16deg);pointer-events:none}
.prox-dlg .av::before{content:"";position:absolute;width:44%;height:36%;left:30%;top:-15%;background:${GORRO} no-repeat center/contain;transform:rotate(-10deg);pointer-events:none;z-index:2}
.prog .fill,.tprog .mbar>i{background-image:repeating-linear-gradient(-45deg,#B3122E 0 9px,#FBF5EA 9px 18px)!important;background-color:#B3122E!important;background-size:25.46px 25.46px;box-shadow:inset 0 2px 3px rgba(255,255,255,.45),inset 0 -2px 3px rgba(0,0,0,.18)}
@keyframes dcnCaramelo{to{background-position:25.46px 0}}
${quieto ? '' : '.prog .fill,.tprog .mbar>i{animation:dcnCaramelo 2.8s linear infinite}'}
.dcn-msg{margin:6px 0 0;text-align:center;font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:#B8662B}
.dcn-msg::before,.dcn-msg::after{content:"✦";margin:0 8px;color:#C9973A;font-size:10px;vertical-align:1px}
#dcn-nieve{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:90}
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
  function quiereNieve() {
    if (quieto || document.hidden) return false;
    if (document.querySelector('.login .card')) return true;
    if (pantallaCargaVisible()) return true;
    try { if (typeof tab !== 'undefined' && tab === 'rank' && typeof S !== 'undefined' && S && document.querySelector('#main')) return true; } catch (e) { }
    return false;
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
  function nieve(on) {
    if (on && !cv) {
      cv = document.createElement('canvas'); cv.id = 'dcn-nieve'; cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv); cx = cv.getContext('2d'); copos = []; medir();
      addEventListener('resize', medir); raf = requestAnimationFrame(dibujar);
    } else if (!on && cv) {
      cancelAnimationFrame(raf); removeEventListener('resize', medir); cv.remove(); cv = null; cx = null;
    }
  }

  function revisar() { try { adornar(); nieve(quiereNieve()); } catch (e) { } }
  const iniciar = () => {
    revisar();
    new MutationObserver(() => { clearTimeout(iniciar._t); iniciar._t = setTimeout(revisar, 60); }).observe(document.body, { childList: true, subtree: true });
    setInterval(revisar, 1500);
    document.addEventListener('visibilitychange', revisar);
  };
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
