// Minijuegos. Unos usan las figuras de la familia; los otros arreglan la casa. Al terminar, `D.alFin(puntos)` guarda y dice cuánto pagó.
import { JUEGOS } from './catalogo.js'; import { ico, TRAZOS } from './iconos.js'; import { efecto, musica, voz, calla } from './sonido.js'; import * as R from './retos.js';
const azar = n => Math.floor(Math.random() * n), revuelve = l => { for (let i = l.length - 1; i > 0; i--) { const j = azar(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const tinta = (c, w, h) => { const k = Math.min(devicePixelRatio || 1, 2); c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); return g; };
const COMO = { combina: 'Cambia dos piezas vecinas para juntar tres iguales. Cada vez que revientan, limpian la mugre de abajo. Con cuatro o cinco salen piezas especiales.', fuga: 'Toca un tubo para girarlo. El agua entra por arriba y tiene que salir por abajo.', arregla: 'Toca cuando la aguja esté en lo verde. Son tres tornillos.', ropa: 'Mueve tu figura con el dedo. Atrapa la ropa y esquiva el lodo: tienes tres vidas.', parejas: 'Voltea dos cartas. Si son iguales, se quedan. Gana quien use menos intentos.' };

const VOZ = { combina: 'costra', fuga: 'fuga', arregla: 'roto' }, PIEZAS = ['drop', 'heart', 'star', 'plant', 'sock', 'fire'], quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

/** D: { dlg, h, gente:[{nombre,img,tono}], yo:img, cosas:[{nombre,img}], record, nivel, cosa, sabe, tabla(), alFin(p) } */
export function abreJuego(cual, D) {
  const { dlg, h } = D, J = JUEGOS[cual]; let corta = null, vivo = true, nivel = D.nivel || 1, extra = 0;
  const pon = html => { dlg.innerHTML = html; };
  const sal = () => { vivo = false; corta?.(); calla(); dlg.close(); };
  dlg.oncancel = e => { e.preventDefault(); sal(); };
  dlg.onclick = e => { const a = e.target.closest('[data-j]')?.dataset.j; if (a === 'sal') sal(); if (a === 'va') { efecto('toca'); calla(); empieza(); } };
  const cab = medio => `<header class="j-cab"><button class="red" data-j="sal" aria-label="Salir del juego">${ico('x')}</button><div class="crece">${medio}</div><b class="j-pts" aria-live="polite"></b></header>`;
  const marca = t => { const x = dlg.querySelector('.j-pts'); if (x) x.textContent = t; };
  /** Reloj parejo: se detiene solo si la pantalla se apaga. */
  const ciclo = paso => { let antes = performance.now(), id, sigue = true; const f = t => { if (!sigue) return; const dt = Math.min(.05, (t - antes) / 1000); antes = t; paso(dt); id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => { sigue = false; cancelAnimationFrame(id); }; };

  function portada() {
    musica('juego');
    pon(`${cab('')}<div class="j-centro"><span class="j-dib">${ico(J.icono)}</span><h1>${J.nombre}</h1>${cual === 'combina' ? `<h2>Nivel ${nivel}</h2>` : ''}<p>${COMO[cual]}</p>${D.record !== undefined && !J.casa && cual !== 'combina' ? `<p class="ficha">Tu récord: ${D.record} ${J.unidad}</p>` : ''}<button class="btn grande ancho" data-j="va">Jugar</button></div>`);
    dlg.querySelector('[data-j=va]').focus({ preventScroll: true }); if (VOZ[cual]) voz(VOZ[cual]);
  }
  const empieza = () => { corta?.(); ({ combina, fuga, arregla, ropa, parejas })[cual](); };
  async function fin(p) {
    corta?.(); corta = null; if (!vivo) return;
    const r = await D.alFin(p); if (!vivo) return; efecto(r.record ? 'sube' : 'listo'); if (r.da) setTimeout(() => efecto('moneda'), 450);
    const paga = `<p class="j-paga">${r.da ? `${ico('coin')}+${r.da}` : ''}<span>${r.da ? r.queda ? `Hoy puedes ganar ${r.queda} más dentro del juego` : 'Con esto llegaste a lo máximo de hoy en el juego' : r.queda ? 'Esta vez no hubo monedas' : r.tope ? 'Ya ganaste lo máximo de hoy. Mañana se vuelve a llenar' : 'Termina una tarea de verdad y podrás ganar 5 más'}</span></p>`;
    if (J.casa || cual === 'combina') { voz('gano'); if (cual === 'combina') { nivel = p + 1; extra = 0; } return pon(`${cab('')}<div class="j-centro"><span class="j-dib j-bien">${ico('check')}</span><h1>${{ combina: `Nivel ${p} limpio`, fuga: 'Fuga tapada', arregla: 'Quedó como nuevo' }[cual]}</h1>${paga}<div class="pila ancho">${cual === 'combina' ? `<button class="btn grande" data-j="va">Nivel ${nivel}</button>` : ''}<button class="btn ${cual === 'combina' ? 'dos ' : ''}grande" data-j="sal">Volver a mi casa</button></div></div>`); }
    pon(`${cab('')}<div class="j-centro"><div><p class="enorme">${p}</p><h2>${J.unidad}</h2></div>${r.record ? `<p class="ficha">${ico('trophy')}Tu mejor marca</p>` : ''}
      ${paga}<div class="papel j-tabla">${D.tabla()}</div><div class="fila ancho"><button class="btn dos crece" data-j="sal">Terminar</button><button class="btn crece" data-j="va">Otra vez</button></div></div>`);
  }

  /* ---------- combina ---------- */
  function combina() {
    const T = R.creaTablero(nivel, Math.random, extra), W = R.ANCHO, H = R.ALTO, total = R.falta(T), hay = new Set(), porId = new Map(); let sel = null, ocupado = true, idea, cursor = 0;
    pon(`${cab(`<div class="fila c-meta">${ico('spray-bottle')}<div class="barra oro crece"><i style="width:0"></i></div></div>`)}<div class="j-campo"><div class="tablero" tabindex="0" role="application" aria-label="Tablero. Flechas para moverte, Enter para escoger y otra flecha para cambiar">${T.m.map((m, i) => `<i class="celda ${(i % W + (i / W | 0)) % 2 ? 'par' : ''}" data-m="${m}"></i>`).join('')}</div></div><p class="c-pie">Nivel ${nivel}<span></span></p>`);
    const tab = dlg.querySelector('.tablero'), celdas = [...tab.children], bar = dlg.querySelector('.barra i'), pie = dlg.querySelector('.c-pie span'), relojes = []; corta = () => { relojes.forEach(clearTimeout); clearTimeout(idea); };
    const espera = ms => new Promise(ok => relojes.push(setTimeout(ok, quieto() ? ms / 3 : ms))), lugar = (el, i, y = i / W | 0) => { el.style.translate = `${i % W * 100}% ${y * 100}%`; };
    const nueva = (q, i, y) => { const el = document.createElement('span'); el.className = `pz ${q.t < 0 ? 'cajita' : 'c' + q.t} ${q.e || ''}`; el.innerHTML = `<b>${ico(q.t < 0 ? 'package' : q.e === 'arco' ? 'star' : PIEZAS[q.t])}</b>`; lugar(el, i, y); tab.append(el); porId.set(q.id, el); return el; };
    const cuenta = () => { marca(T.mov); bar.style.width = (1 - R.falta(T) / total) * 100 + '%'; const f = T.m.filter(Boolean).length; pie.textContent = f ? `Te ${f === 1 ? 'falta 1 mancha' : `faltan ${f} manchas`}` : R.falta(T) ? 'Faltan las cajas' : ''; dlg.querySelector('.j-pts').classList.toggle('poco', T.mov < 5); };
    T.p.forEach((q, i) => nueva(q, i)); cuenta(); dlg.querySelector('.j-pts').setAttribute('aria-label', 'Movimientos');
    const sugiere = () => { clearTimeout(idea); idea = setTimeout(() => { if (ocupado) return; const j = R.jugadas(T)[0]; j?.forEach(i => porId.get(T.p[i].id).classList.add('idea')); }, 6500); };
    const limpiaSel = () => { sel = null; tab.querySelectorAll('.sel,.idea').forEach(x => x.classList.remove('sel', 'idea')); };
    async function intenta(a, b) {
      if (ocupado) return; ocupado = true; limpiaSel(); clearTimeout(idea); const A = porId.get(T.p[a].id), B = porId.get(T.p[b].id), r = R.mueve(T, a, b);
      if (T.p[a]?.t === -1 && !r) { ocupado = false; return sugiere(); } lugar(A, b); lugar(B, a); efecto('toca', 1.15); await espera(170); if (!vivo) return;
      if (!r) { lugar(A, a); lugar(B, b); await espera(170); ocupado = false; return sugiere(); }
      for (const [k, p] of r.pasos.entries()) {
        p.quita.forEach(q => porId.get(q.id)?.classList.add('pum')); p.rayos.forEach(({ i, e }) => { const x = document.createElement('i'); x.className = 'rayo ' + e; x.style.translate = `${i % W * 100}% ${(i / W | 0) * 100}%`; tab.append(x); relojes.push(setTimeout(() => x.remove(), 420)); });
        efecto('pop', 1 + Math.min(k, 8) * .09); if (p.rayos.length) { efecto('limpio', 1.1); navigator.vibrate?.(25); } for (const i of p.limpia) { celdas[i].dataset.m = Math.max(0, celdas[i].dataset.m - 1); celdas[i].classList.remove('brilla'); void celdas[i].offsetWidth; celdas[i].classList.add('brilla'); }
        if (k > 1) { const x = document.createElement('strong'); x.className = 'combo'; x.textContent = ['¡Eso!', '¡Reluciente!', '¡Qué limpieza!'][Math.min(2, k - 2)]; tab.append(x); relojes.push(setTimeout(() => x.remove(), 800)); }
        await espera(210); if (!vivo) return; p.quita.forEach(q => { porId.get(q.id)?.remove(); porId.delete(q.id); });
        p.nace.forEach(q => nueva(q, q.i).classList.add('nace')); const altas = p.nuevas.map(q => [nueva(q, q.i, q.de), q.i]); void tab.offsetWidth; p.caen.forEach(c => lugar(porId.get(c.id), c.i)); altas.forEach(([el, i]) => lugar(el, i)); await espera(270); if (!vivo) return;
      }
      if (r.baraja) { pie.textContent = 'No había jugadas: revolví las piezas'; tab.querySelectorAll('.pz').forEach(x => x.remove()); porId.clear(); T.p.forEach((q, i) => nueva(q, i).classList.add('nace')); await espera(400); } cuenta();
      if (!R.falta(T)) { efecto('listo'); await espera(700); return vivo && fin(nivel); } if (T.mov <= 0) { await espera(400); return vivo && casi(); } ocupado = false; sugiere();
    }
    const casi = () => { extra += 3; efecto('lodo'); voz('casi'); pon(`${cab('')}<div class="j-centro"><span class="j-dib">${ico('spray-bottle')}</span><h1>¡Casi!</h1><p>Te ${R.falta(T) === 1 ? 'faltó una mancha' : `faltaron ${R.falta(T)}`}. Va de nuevo con ${extra} movimientos más.</p><button class="btn grande ancho" data-j="va">Otra vez</button><button class="btn dos grande ancho" data-j="sal">Volver a mi casa</button></div>`); };
    const toca = i => { if (ocupado || T.p[i].t < 0) return; if (sel !== null && R.pegadas(sel, i)) return intenta(sel, i); const otra = sel !== i; limpiaSel(); if (otra) { sel = i; porId.get(T.p[i].id).classList.add('sel'); efecto('carta', 1.2); } };
    const donde = e => { const r = tab.getBoundingClientRect(), a = Math.floor((e.clientX - r.left) / r.width * W), b = Math.floor((e.clientY - r.top) / r.height * H); return a < 0 || b < 0 || a >= W || b >= H ? null : b * W + a; }; let ini = null;
    tab.onpointerdown = e => { ini = donde(e); if (ini === null) return; tab.setPointerCapture(e.pointerId); tab.dataset.x = e.clientX; tab.dataset.y = e.clientY; };
    tab.onpointermove = e => { if (ini === null) return; const dx = e.clientX - tab.dataset.x, dy = e.clientY - tab.dataset.y, m = tab.clientWidth / W * .45; if (Math.max(Math.abs(dx), Math.abs(dy)) < m) return; const a = ini, b = Math.abs(dx) > Math.abs(dy) ? a + Math.sign(dx) : a + Math.sign(dy) * W; ini = null; if (b >= 0 && b < R.N && R.pegadas(a, b) && T.p[a].t >= 0 && T.p[b].t >= 0) intenta(a, b); };
    tab.onpointerup = () => { if (ini !== null) toca(ini); ini = null; }; tab.onpointercancel = () => ini = null;
    const apunta = () => { tab.querySelector('.cursor')?.classList.remove('cursor'); celdas[cursor].classList.add('cursor'); };
    tab.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); const a = cursor % W + d[0], b = (cursor / W | 0) + d[1]; if (a < 0 || b < 0 || a >= W || b >= H) return; const n = b * W + a; if (sel === cursor) intenta(sel, n); cursor = n; apunta(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toca(cursor); apunta(); } };
    ocupado = false; sugiere();
  }

  /* ---------- fuga ---------- */
  function fuga() {
    let T = R.creaTubos(), listo = false; const giro = T.map(() => 0), reloj = [], base = [...T]; corta = () => reloj.forEach(clearTimeout);
    const dib = b => `<svg viewBox="0 0 100 100"><g class="t-fuera">${tubo(b)}</g><g class="t-agua">${tubo(b)}</g></svg>`, tubo = b => [[1, 'M50 50V0'], [2, 'M50 50H100'], [4, 'M50 50V100'], [8, 'M50 50H0']].filter(([k]) => b & k).map(([, d]) => `<path d="${d}"/>`).join('') + '<circle cx="50" cy="50" r="9"/>';
    pon(`${cab('')}<div class="j-campo"><div class="tubos"><span class="llave-t entra">${ico('drop')}</span>${T.map((b, i) => `<button class="tubo" data-t="${i}" aria-label="Tubo ${i + 1}">${dib(b)}</button>`).join('')}<span class="llave-t sale">${ico('bathtub')}</span></div></div>`);
    const bs = [...dlg.querySelectorAll('.tubo')], moja = () => { const a = R.agua(T); bs.forEach((b, i) => b.classList.toggle('moja', a.moja.has(i))); return a.llega; }; moja();
    dlg.querySelector('.tubos').onclick = e => { const b = e.target.closest('.tubo'); if (!b || listo) return; const i = +b.dataset.t; T[i] = R.gira(T[i]); b.firstChild.style.rotate = ++giro[i] * 90 + 'deg'; efecto('tornillo', 1.15); if (moja()) { listo = true; dlg.querySelector('.sale').classList.add('moja'); efecto('agua'); navigator.vibrate?.(40); reloj.push(setTimeout(() => fin(1), 1300)); } };
  }

  /* ---------- arregla ---------- */
  function arregla() {
    let van = 0, t = 0, zona = -20, para = 0; const ANCHOS = [44, 34, 26], VEL = [1.9, 2.4, 2.9];
    pon(`${cab('')}<div class="j-centro"><div class="taller-c">${D.cosa ? `<img src="${D.cosa.img}" alt="">` : ''}</div><div class="tornillos">${[0, 1, 2].map(() => `<span>${ico('gear-six')}</span>`).join('')}</div><svg class="reloj-a" viewBox="-110 -110 220 128" aria-hidden="true"><path d="M-90 0A90 90 0 0 1 90 0" class="r-fondo"/><path class="r-zona"/><g class="r-aguja"><path d="M0 4V-82"/><circle r="11"/></g></svg><button class="btn grande ancho" data-ap>Apretar</button><p class="suave r-dice">Primer tornillo</p></div>`);
    const z = dlg.querySelector('.r-zona'), ag = dlg.querySelector('.r-aguja'), txt = dlg.querySelector('.r-dice'), im = dlg.querySelector('.taller-c'), p = a => { a = (a - 90) * Math.PI / 180; return `${Math.cos(a) * 90} ${Math.sin(a) * 90}`; };
    const pinta = () => { const w = ANCHOS[van] / 2; zona = Math.random() * 100 - 50; z.setAttribute('d', `M${p(zona - w)}A90 90 0 0 1 ${p(zona + w)}`); }; pinta(); let ang = -80;
    corta = ciclo(dt => { if (para > 0) { para -= dt; return; } t += dt * VEL[Math.min(van, 2)]; ang = Math.sin(t) * 82; ag.setAttribute('transform', `rotate(${ang})`); });
    dlg.querySelector('[data-ap]').onclick = () => { if (para > 0 || van > 2) return; if (Math.abs(ang - zona) <= ANCHOS[van] / 2 + 2) { dlg.querySelectorAll('.tornillos span')[van].classList.add('ya'); van++; efecto('tornillo', .9 + van * .1); navigator.vibrate?.(30); im.style.setProperty('--ch', (3 - van) * 3 + 'deg'); txt.textContent = ['', 'Uno. Faltan dos', 'Dos. Falta el más difícil', '¡Listo!'][van]; para = .45; if (van > 2) { para = 9; setTimeout(() => fin(1), 750); } else pinta(); } else { efecto('lodo', 1.2); txt.textContent = 'Se resbaló. Otra vez'; para = .35; } };
  }

  /* ---------- ropa ---------- */
  function ropa() {
    pon(`${cab('<div class="vidas"></div>')}<div class="j-campo lleno"><canvas aria-label="Mueve tu figura para atrapar la ropa"></canvas></div>`);
    const lz = dlg.querySelector('canvas'), campo = lz.parentNode, W = campo.clientWidth, H = campo.clientHeight, g = tinta(lz, W, H), yo = new Image(); yo.src = D.yo;
    const TIPOS = ['t-shirt', 'sock', 'pants', 'hoodie', 'dress'].map(t => new Path2D(TRAZOS[t])), COL = ['#ff5d8f', '#ffd65a', '#59b9ff', '#8bd05e', '#a98bf5', '#ff9a4d'], S = Math.min(150, W * .36), piso = H - 14;
    let x = W / 2, meta = x, t = 0, sig = .5, n = 0, vidas = 3, golpe = 0, racha = 0, cosas = [], motas = [];
    const pintaVidas = () => { dlg.querySelector('.vidas').innerHTML = [1, 2, 3].map(i => `<span class="${i <= vidas ? '' : 'no'}">${ico('heart')}</span>`).join(''); }; pintaVidas(); marca('0');
    const mueve = e => { const r = lz.getBoundingClientRect(); meta = Math.max(S * .48, Math.min(W - S * .48, (e.clientX - r.left) * W / r.width)); }; lz.onpointerdown = e => { lz.setPointerCapture(e.pointerId); mueve(e); }; lz.onpointermove = mueve;
    const teclas = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); meta = Math.max(S * .48, Math.min(W - S * .48, meta + d * 55)); } }; dlg.addEventListener('keydown', teclas);
    const muestra = document.createElement('i'); muestra.style.color = 'var(--suelo)'; dlg.append(muestra); const bajo = getComputedStyle(muestra).color; muestra.remove(); // el lienzo no entiende light-dark()
    const pinta = () => {
      g.clearRect(0, 0, W, H); g.fillStyle = bajo; g.beginPath(); g.ellipse(W / 2, H + 40, W * .9, 96, 0, 0, 7); g.fill();
      // tendedero
      g.strokeStyle = '#3d0a1e55'; g.lineWidth = 3; g.beginPath(); g.moveTo(-10, 16); g.quadraticCurveTo(W / 2, 42, W + 10, 16); g.stroke();
      for (const c of cosas) { g.save(); g.translate(c.x, c.y); g.rotate(c.a);
        if (c.lodo) { g.fillStyle = '#6b4526'; g.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * 6.283, r = 23 * (1 + .16 * Math.sin(a * 6 + c.s)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.fillStyle = '#ffffff40'; g.beginPath(); g.ellipse(-8, -10, 7, 4, -.6, 0, 7); g.fill(); g.rotate(-c.a); g.fillStyle = '#fff'; for (const l of [-1, 1]) { g.beginPath(); g.arc(l * 7, 0, 5.4, 0, 7); g.fill(); } g.fillStyle = '#26100a'; for (const l of [-1, 1]) { g.beginPath(); g.arc(l * 7, 1.6, 2.7, 0, 7); g.fill(); } g.strokeStyle = '#26100a'; g.lineWidth = 2.6; for (const l of [-1, 1]) { g.beginPath(); g.moveTo(l * 13, -8.5); g.lineTo(l * 3.4, -4.6); g.stroke(); } }
        else { g.scale(.235, .235); g.translate(-128, -128); g.lineJoin = 'round'; g.lineWidth = 20; g.strokeStyle = '#fff'; g.stroke(TIPOS[c.k]); g.fillStyle = c.oro ? '#f7b500' : c.c; g.fill(TIPOS[c.k]); }
        g.restore(); }
      const sx = golpe > 0 ? Math.sin(golpe * 60) * 6 : 0; if (yo.complete && yo.naturalWidth) g.drawImage(yo, x - S * .62 + sx, piso - S * 1.2, S * 1.24, S * 1.24);
      // canasta
      const cy = piso - S * .34, a = S * .43, b = S * .33, al = S * .32; g.save(); g.translate(x + sx, cy); g.fillStyle = '#c98b4b'; g.beginPath(); g.moveTo(-a, 0); g.lineTo(a, 0); g.quadraticCurveTo(b + 4, al, b - 6, al); g.lineTo(-b + 6, al); g.quadraticCurveTo(-b - 4, al, -a, 0); g.fill(); g.strokeStyle = '#a56a30'; g.lineWidth = 2.5; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-a + i * 2.4, al * i / 4); g.lineTo(a - i * 2.4, al * i / 4); g.stroke(); } for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(i * a / 4, 2); g.lineTo(i * b / 4, al - 2); g.stroke(); } g.fillStyle = '#e2a864'; g.beginPath(); g.roundRect(-a - 5, -7, a * 2 + 10, 13, 7); g.fill(); g.restore();
      for (const m of motas) { g.globalAlpha = m.v; g.fillStyle = m.c; if (m.t) { g.font = '24px Bagel, sans-serif'; g.textAlign = 'center'; g.fillText(m.t, m.x, m.y); } else { g.beginPath(); g.arc(m.x, m.y, m.r, 0, 7); g.fill(); } } g.globalAlpha = 1;
    };
    const brinca = (px, py, c, txt) => { for (let i = 0; i < 8; i++) motas.push({ x: px, y: py, vx: (Math.random() - .5) * 260, vy: -Math.random() * 220, r: 2 + Math.random() * 4, c, v: 1 }); if (txt) motas.push({ x: px, y: py - 14, vx: 0, vy: -70, t: txt, c: getComputedStyle(dlg).color, v: 1.2 }); };
    const para = ciclo(dt => {
      t += dt; golpe = Math.max(0, golpe - dt); x += (meta - x) * Math.min(1, dt * 16); sig -= dt;
      if (sig <= 0 && t < 43) { const p = Math.min(1, t / 40), lodo = t > 2.5 && Math.random() < .2 + p * .16, oro = !lodo && Math.random() < .06; cosas.push({ x: 34 + Math.random() * (W - 68), y: -30, a: Math.random() * 1.2 - .6, va: (Math.random() - .5) * 2.4, vy: H * (.3 + p * .34) * (oro ? 1.35 : .9 + Math.random() * .25), k: oro ? 1 : azar(5), c: COL[azar(6)], lodo, oro, s: Math.random() * 6 }); sig = .82 - p * .42; }
      const cy = piso - S * .34;
      for (const c of cosas) { const y0 = c.y; c.y += c.vy * dt; c.a += c.va * dt; if (y0 < cy + 10 && c.y >= cy - 4 && Math.abs(c.x - x) < S * .43 + (c.lodo ? 4 : 18)) { c.ido = true;
        if (c.lodo) { vidas--; racha = 0; golpe = .5; efecto('lodo'); navigator.vibrate?.([40, 30, 40]); brinca(c.x, cy, '#6b4526'); pintaVidas(); } else { racha++; const v = c.oro ? 3 : 1; n += v; marca(n); efecto(c.oro ? 'moneda' : 'atrapa', 1 + Math.min(racha, 12) * .035); brinca(c.x, cy, c.oro ? '#f7b500' : c.c, '+' + v); } }
      else if (c.y > H + 40) { c.ido = true; if (!c.lodo) racha = 0; } }
      cosas = cosas.filter(c => !c.ido); for (const m of motas) { m.x += m.vx * dt; m.y += m.vy * dt; if (!m.t) m.vy += 620 * dt; m.v -= dt * 1.7; } motas = motas.filter(m => m.v > 0);
      pinta(); if (vidas <= 0 || (t > 43 && !cosas.length)) fin(n);
    });
    corta = () => { para(); dlg.removeEventListener('keydown', teclas); };
  }

  /* ---------- parejas ---------- */
  function parejas() {
    const seis = [...revuelve([...D.gente]), ...revuelve([...D.cosas])].slice(0, 6), mazo = revuelve([...seis, ...seis].map((c, i) => ({ ...c, i })));
    pon(`${cab('<span class="suave">Intentos</span>')}<div class="j-campo"><div class="mazo">${mazo.map((c, i) => `<button class="carta" data-c="${i}" aria-label="Carta ${i + 1}"><span class="dorso">${ico('sparkle')}</span><span class="frente" style="background:${c.tono || 'var(--papel)'}"><img src="${c.img}" alt=""></span></button>`).join('')}</div></div>`);
    let a = null, tr = false, n = 0, van = 0, relojes = []; marca('0'); corta = () => relojes.forEach(clearTimeout);
    dlg.querySelector('.mazo').onclick = ev => {
      const b = ev.target.closest('.carta'); if (!b || tr || b.classList.contains('ve')) return; b.classList.add('ve'); const c = mazo[b.dataset.c]; b.setAttribute('aria-label', c.nombre); efecto('carta', .95 + Math.random() * .1);
      if (!a) { a = b; return; } n++; marca(n); const o = a, igual = mazo[o.dataset.c].nombre === c.nombre && mazo[o.dataset.c].img === c.img; a = null;
      if (igual) { van++; relojes.push(setTimeout(() => { [o, b].forEach(q => q.classList.add('par')); efecto('atrapa', 1 + van * .06); }, 260)); if (van === 6) relojes.push(setTimeout(() => fin(n), 1100)); }
      else { tr = true; relojes.push(setTimeout(() => { [o, b].forEach(q => { q.classList.remove('ve'); q.setAttribute('aria-label', `Carta ${+q.dataset.c + 1}`); }); tr = false; }, 820)); }
    };
  }
  if (!dlg.open) dlg.showModal(); if (D.sabe) { musica('juego'); empieza(); } else portada();
}
