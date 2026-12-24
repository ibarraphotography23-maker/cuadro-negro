// Pantallas de Brillo. El estado viene del almacén (demo o nube) y cada cambio vuelve a dibujar la vista.
import * as L from './logica.js'; import * as A from './acciones.js'; import * as K from './catalogo.js'; import * as C from './casa.js';
import { ico } from './iconos.js'; import { FIREBASE } from './config.js'; import { efecto as suelta, musica, voz, calla, talla, gusto, cambia as cambiaGusto } from './sonido.js'; import { abreJuego } from './juegos.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const vista = $('#vista'), juego = $('#juego'), guia = $('#guia'), hoja = $('#hoja'), fiesta = $('#fiesta'), aviso = $('#aviso');
const guardado = { lee(k) { try { return localStorage.getItem('brillo-' + k); } catch { return null; } }, pon(k, v) { try { v === null ? localStorage.removeItem('brillo-' + k) : localStorage.setItem('brillo-' + k, v); } catch {} } };
const MAESTRO = guardado.lee('maestro') === '1', PRE = MAESTRO ? 'm-' : ''; if (MAESTRO) L.brinca(guardado.lee('m-salto')); // lo del modo maestro no se revuelve con lo real
const local = { lee: k => guardado.lee(PRE + k), pon: (k, v) => guardado.pon(PRE + k, v) };
const parte = (o, ...k) => Object.fromEntries(Object.entries(o).filter(([x]) => k.includes(x)));

let F3 = null, vit = null, HG = null, hogar = null, S = null, ui = { app: '', mando: 'revisar', lugar: 'cabeza' }, boceto = null, casaHallada = null, ocupado = false;
const e = () => S?.e, yo = () => S?.yo, mio = () => e()?.miembros[yo()], admin = () => !!mio()?.admin;

/* ---------- utilidades de pantalla ---------- */
const figDe = m => m.figura || K.FIGURA_BASE, etapa = m => L.etapaDe(L.nivelDe(m.xp).n);
let males = {}; // se vuelve a calcular en cada pintada
const idDe = m => m.id || Object.keys(e()?.miembros || {}).find(k => e().miembros[k] === m), malDe = m => { const id = idDe(m); return e() && e().miembros[id] ? males[id] ??= L.salud(id, e()).n : 0; };
const usaDe = m => { const mal = malDe(m); return mal ? { ...m.usa, mal } : m.usa; };
const img = (m, cls = '', cerca = true) => { const u = F3?.retrato(figDe(m), etapa(m), usaDe(m), cerca); return u ? `<img class="${cls}" src="${u}" alt="">` : `<span class="${cls}" style="display:grid;place-items:center">${ico('sparkle')}</span>`; };
const tonoDe = c => K.TONOS[c] || K.COLORES[c] || K.COLORES.rosa, tono = m => tonoDe(figDe(m).color);
const cara = (m, g = '') => { const u = F3?.retrato(figDe(m), etapa(m), usaDe(m)); return `<img class="cara ${g}" style="background:${tono(m)}" src="${u || 'data:,'}" alt="">`; };
const pinta3D = (hueco, f, et, usa) => { if (!hueco) return; if (vit && !vit.muerta) { hueco.replaceChildren(vit.lienzo); vit.pon(f, et, usa); requestAnimationFrame(() => vit.mide()); } };
const mueb = id => HG?.retratoMueble(id) || 'data:,';
const nombreDe = id => e().miembros[id]?.nombre || 'Alguien';
const fechaLarga = f => { const d = new Date(f + 'T12:00'); return d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }); };
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const ops = (lista, sel, acc, extra = '') => lista.map(([id, t]) => `<button class="op" data-a="${acc}" data-id="${id}" ${extra} aria-pressed="${id === sel}">${h(t)}</button>`).join('');

let tAviso; function di(texto, accion, fn) { aviso.replaceChildren(document.createTextNode(texto)); if (accion) { const b = document.createElement('button'); b.textContent = accion; b.onclick = () => { aviso.className = ''; fn(); }; aviso.append(b); } (hoja.open ? hoja : fiesta.open ? fiesta : juego.open ? juego : document.body).append(aviso); aviso.className = 'si'; clearTimeout(tAviso); tAviso = setTimeout(() => aviso.className = '', accion ? 6000 : 3200); }
const FALLAS = { cambio: 'Alguien se adelantó con eso. Ya está actualizado.', unavailable: 'Sin internet. Inténtalo cuando vuelva la señal.', 'permission-denied': 'No tienes permiso para hacer eso.' };
async function guarda(a, bien) {
  if (ocupado) return false; ocupado = !!a.espera;
  try { await S.guarda(a); bien?.(); return true; } catch (x) { console.warn(x); di(FALLAS[x.code] || 'No se pudo guardar. Inténtalo de nuevo.'); return false; } finally { ocupado = false; }
}
function abre(html) { hoja.innerHTML = `<button class="red plana cierra" data-a="cierra" aria-label="Cerrar">${ico('x')}</button>${html}`; if (!hoja.open) hoja.showModal(); hoja.scrollTop = 0; }
const cierra = () => { if (hoja.open) hoja.close(); };
hoja.addEventListener('click', ev => { if (ev.target === hoja) { const r = hoja.getBoundingClientRect(); if (ev.clientY < r.top || ev.clientX < r.left || ev.clientX > r.right || ev.clientY > r.bottom) cierra(); } });
for (const d of [hoja, fiesta, juego]) d.addEventListener('close', () => { if (d.contains(aviso)) document.body.append(aviso); if (d === juego) d.innerHTML = ''; if (d !== hoja) { pinta(); setTimeout(revisaNivel, 350); } setTimeout(empiezaGuia, 700); });

/* sonido y confeti */
let sono = 0; const efecto = (...a) => { sono++; suelta(...a); };
const lc = $('#confeti'); let papelitos = [], corre = false;
function confeti(n = 90, y = .45) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  (fiesta.open ? fiesta : document.body).append(lc);
  const W = lc.width = innerWidth, H = lc.height = innerHeight, c = ['#d9133f', '#ffd65a', '#ff9cc2', '#74bdf2', '#9ccb6b', '#fff'];
  for (let i = 0; i < n; i++) papelitos.push({ x: W / 2, y: H * y, vx: (Math.random() - .5) * 19, vy: -Math.random() * 17 - 4, r: Math.random() * 6 + 4, a: Math.random() * 6, c: c[i % 6], o: i % 3 });
  if (corre) return; corre = true; const g = lc.getContext('2d');
  (function paso() { g.clearRect(0, 0, lc.width, lc.height); papelitos = papelitos.filter(p => p.y < lc.height + 20); for (const p of papelitos) { p.vy += .5; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.a += .16; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.beginPath(); if (p.o) g.rect(-p.r, -p.r / 2 * Math.cos(p.a * 2), p.r * 2, p.r * Math.cos(p.a * 2)); else g.arc(0, 0, p.r * .6, 0, 7); g.fill(); g.restore(); } papelitos.length ? requestAnimationFrame(paso) : corre = false; })();
}

/* ---------- pintar ---------- */
// La casa es el juego y el teléfono es el menú. Cada app: [nombre, icono, vista].
const APPS = { tareas: ['Actividades', 'list-checks', () => vTareas()], mercado: ['Mercado', 'storefront', () => vMercado()], hogar: ['Mi casa', 'house', () => vHogar()], juegos: ['Juegos', 'game-controller', () => vJuegos()], pagos: ['Pagos', 'hand-heart', () => vPagos()], banco: ['Banco', 'piggy-bank', () => vBanco()], closet: ['Clóset', 'coat-hanger', () => vCloset()], familia: ['Familia', 'users-three', () => vFamilia()], logros: ['Logros', 'trophy', () => vLogros()], ajustes: ['Ajustes', 'gear-six', () => vAjustes()], mando: ['Administrar', 'crown', () => vMando()] };
const simple = () => mio()?.sencillo ?? !!mio()?.admin; // quien administra empieza con la vista sencilla
const porRevisar = () => Object.entries(e().turnos).filter(([, t]) => t.estado === 'hecha').map(([id, t]) => ({ id, ...t })).sort((a, b) => a.hecha - b.hecha);
const pedidos = () => Object.entries(e().canjes).filter(([, c]) => c.estado === 'pedido');
const porConfirmar = () => Object.entries(e().aportes || {}).filter(([, a]) => a.estado === 'dicho').map(([id, a]) => ({ id, ...a })).sort((a, b) => a.fecha < b.fecha ? -1 : 1);
const pesos = n => '$' + Number(n).toLocaleString('es-MX', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }), esteMes = () => L.mesDe(L.hoy()), nombreMes = (m, corto) => new Date(m + '-15T12:00').toLocaleDateString('es-MX', corto ? { month: 'long' } : { month: 'long', year: 'numeric' });
const abiertos = id => L.misTurnos(id, e()).filter(t => t.estado === 'pendiente' || t.estado === 'corregir');
const hayRecap = () => e().familia.ultimo && mio().recapVisto !== L.lunes(L.hoy());
let pantalla = '';
function pinta() {
  let html, cual;
  if (!S) return; males = {};
  document.body.classList.toggle('grande', !!mio()?.figura && simple());
  if (!e() || !mio()) { cual = 'puerta'; if (pantalla === 'puerta' && vista.contains(document.activeElement) && document.activeElement.matches('input')) return; document.documentElement.style.setProperty('--tono', K.COLORES.rosa); html = puerta(); }
  else if (!mio().figura || boceto?.nuevo) { cual = 'taller'; if (pantalla === cual) return; boceto = { ...K.FIGURA_BASE, nuevo: true, seccion: 'especie' }; html = taller(); }
  else {
    if (!APPS[ui.app] || (ui.app === 'mando' && !admin())) ui.app = ''; if (!e().miembros[ui.visita]?.casa) ui.visita = null; cual = ui.app || (simple() ? 'sencilla' : 'inicio'); document.documentElement.style.setProperty('--tono', tono(mio()));
    html = (S.tipo === 'demo' ? barraDemo() : '') + (cual === 'sencilla' ? vSencilla() : cual === 'inicio' ? vInicio() : vApp(cual));
  }
  const cambia = cual !== pantalla, tiras = cambia ? [] : $$('.tira', vista).map(t => t.scrollLeft), baja = cambia ? 0 : $('.t-cont', vista)?.scrollTop, foco = !cambia && vista.contains(document.activeElement) ? parte(document.activeElement.dataset, 'a', 'id') : null;
  pantalla = cual; vista.className = 'v-' + cual; vista.innerHTML = html; if (cambia) scrollTo(0, 0); else { $$('.tira', vista).forEach((t, i) => t.scrollLeft = tiras[i] || 0); if (baja) $('.t-cont', vista).scrollTop = baja; }
  for (const t of $$('.tira', vista)) { const b = $('[aria-pressed=true]', t)?.getBoundingClientRect(), a = t.getBoundingClientRect(); if (b) t.scrollLeft += Math.max(0, b.right - a.right + 28) || Math.min(0, b.left - a.left - 28); } // lo elegido siempre a la vista
  if (foco?.a) $$(`[data-a="${foco.a}"]`, vista).find(b => b.dataset.id === foco.id)?.focus({ preventScroll: true });
  const hueco = $('.hueco', vista); if (boceto) pinta3D(hueco, boceto, 0, {}); else if (cual === 'puerta') pinta3D(hueco, { ...K.FIGURA_BASE, color: 'cereza' }, 2, { tel: true }); else if (hueco) pinta3D(hueco, figDe(mio()), etapa(mio()), usaDe(mio()));
  ponHogar($('.hueco-h', vista));
  if ($('[data-foto]', vista)) fotos();
  if (!juego.open) musica(mio()?.figura && simple() && !vJefa() && !PRIMEROS() ? null : 'casa'); // quien usa la vista sencilla solo oye música mientras arma la casa
}
const calma = matchMedia('(prefers-reduced-motion:reduce)');
/** Cambia de pantalla haciendo crecer el teléfono, si el navegador puede. */
function muda() { if (!document.startViewTransition || calma.matches || !$('.tel', vista) || (hogar && innerWidth < 860 && !ui.app)) return pinta(); const t = document.startViewTransition(() => pinta()); for (const p of [t.ready, t.finished, t.updateCallbackDone]) p.catch(() => {}); }
const barraDemo = () => `<div class="demo ${MAESTRO ? 'maestra' : ''}"><span>${MAESTRO ? '' : 'Ver como'}</span><div class="tira">${gente().map(([id, m]) => `<button class="op" data-a="soy" data-id="${id}" aria-pressed="${id === yo()}">${h(m.nombre)}</button>`).join('')}</div>${MAESTRO ? botonPoder() : `<button class="red" data-a="reinicia" aria-label="Reiniciar la demo">${ico('arrows-clockwise')}</button>`}</div>`;
const botonPoder = () => `<button class="poder" data-a="poderes">${ico('lightning')}Poderes</button>`;

const escena = (m, dentro = '') => `<div class="escena f-${h(m.usa?.fondo || 'liso')}"><div class="hueco">${vit && !vit.muerta ? '' : img(m, '', false)}</div>${dentro}</div>`;
const barra = (pct, que, c = '') => `<div class="barra ${c}" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="${que}"><i style="width:${pct}%"></i></div>`;
const mon = n => `${ico('coin')}${n}`;

/* ---------- inicio: la figura y su teléfono ---------- */
const hora = () => new Date().toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit', hour12: false });
const FRASES = { cero: ['Hoy no te toca nada. Disfrútalo.', 'Día libre. Te lo mereces.'], falta: n => [`${plural(n, 'tarea y quedamos', 'tareas y quedamos')} relucientes.`, `Vamos por ${n === 1 ? 'esa última' : 'esas ' + n}.`], listo: ['Todo listo. Qué brillo.', 'Misión cumplida. A descansar.'] };
const nombres = (l, max = 2) => l.slice(0, max).map(t => t.nombre).join(', ') + (l.length > max ? ` y ${l.length - max} más` : '');
const encantoDe = c => `<span class="ficha encanto" aria-label="Encanto de la casa: ${C.encanto(c)} de 100">${ico('sparkle')}${C.encanto(c)}</span>`;
const cuartos = (c, sel, acc) => { const p = Object.entries(C.planoDe(c)); return p.length < 2 ? '' : `<div class="tira cuartos">${p.map(([id, q]) => { const n = c.mugre.filter(x => x.c === id).length + c.fugas.filter(x => x === id).length; return `<button class="op" data-a="${acc}" data-id="${id}" aria-pressed="${id === sel}">${q.nombre}${n ? `<b class="cuenta">${n}</b>` : ''}</button>`; }).join('')}</div>`; };
function escenaCasa() {
  const m = mio(), v = ui.visita && e().miembros[ui.visita], c = (v || m).casa, n = L.nivelDe(m.xp), cajas = L.cajasDe(m), mal = v ? 0 : L.salud(yo(), e()); if (c && !C.planoDe(c)[ui.cuarto]) ui.cuarto = (mal.n > 1 && Object.keys(C.planoDe(c)).find(q => c.pon?.[q + '_cama'])) || Object.keys(C.planoDe(c))[0]; // en cama se abre en su recámara
  return `<div class="escena escena-h"><div class="hueco-h">${HG && !hogar?.muerta ? '' : img(m, 'sin3d', false)}</div>
  <div class="hud">${v ? `<b class="ficha">Casa de ${h(v.nombre)}</b>${encantoDe(c)}` : `<button class="ficha" data-a="ir" data-id="logros" aria-label="Nivel ${n.n}, ver logros"><span>Nivel ${n.n}</span>${barra(n.pct, 'Avance de nivel')}</button>${c ? encantoDe(c) : ''}<button class="ficha oro" data-a="ir" data-id="banco" aria-label="${m.monedas} monedas, ir al banco">${mon(m.monedas)}</button>`}</div>
  ${c ? cuartos(c, ui.cuarto, 'cuarto') : ''}<p class="globo" hidden></p>
  ${mal.n ? `<button class="mal m${mal.n}" data-a="ir" data-id="tareas">${ico(mal.n > 1 ? 'bed' : 'hourglass')}<span class="crece"><b>${L.MALES[mal.n]}</b>${mal.n > 1 ? 'Por no hacer tus tareas. Cumple hoy y se levanta' : 'Dejaste tareas sin hacer. Ponte al corriente'}</span>${ico('caret-right')}</button>` : ''}
  ${cajas && !v ? `<button class="regalo" data-a="caja" aria-label="Abrir caja sorpresa"><span>?</span></button>` : ''}</div>`;
}
function ponHogar(hueco) {
  if (!hueco || !hogar || hogar.muerta) return; const v = ui.visita && e().miembros[ui.visita], m = v || mio(); if (!m.casa) return;
  hueco.replaceChildren(hogar.lienzo); hogar.pon({ casa: m.casa, cuarto: ui.cuarto, figura: figDe(m), etapa: etapa(m), usa: m.usa || {}, mal: malDe(m), visita: v ? ui.visita : null }); requestAnimationFrame(() => hogar.mide());
}
function vInicio() {
  const m = mio(), ts = L.misTurnos(yo(), e()), f = abiertos(yo()), cajas = L.cajasDe(m), rev = admin() ? porRevisar().length + pedidos().length + porConfirmar().length : 0, c = m.casa;
  const app = (id, n) => `<button class="app a-${id}" data-a="ir" data-id="${id}"><span class="app-i">${ico(APPS[id][1])}${n ? `<b class="cuenta">${n}</b>` : ''}</span>${APPS[id][0]}</button>`;
  const act = `<button class="w w-tareas" data-a="ir" data-id="tareas"><span class="app-i">${ico('list-checks')}${f.length ? `<b class="cuenta">${f.length}</b>` : ''}</span><span class="crece"><b>Actividades</b><span>${f.length ? h(nombres(f)) : ts.length ? 'Todo listo por hoy' : 'Hoy no te toca nada'}</span></span>${f.length ? `<b class="pts">${mon('+' + f.reduce((s, t) => s + L.valor(t), 0))}</b>` : ico('caret-right')}</button>`;
  const d = (cls, a, id, i, t, n) => `<button class="app ${cls}" data-a="${a}" data-id="${id}"><span class="app-i">${ico(i)}${n ? `<b class="cuenta">${n}</b>` : ''}</span>${t}</button>`;
  return `<div class="mundo casa ${ui.tel ? 'con-tel' : ''} ${ui.visita ? 'visita' : ''}">${escenaCasa()}
  <div class="dock">${ui.visita ? `<button class="btn grande" data-a="micasa">${ico('house')}Volver a mi casa</button>` : `${act}<div class="dock-b">${d('d-mercado a-mercado', 'ir', 'mercado', 'storefront', 'Mercado')}${d('d-hogar a-hogar', 'ir', 'hogar', 'house', 'Mi casa', c && C.mudanza(c, m.monedas)?.lista ? '!' : 0)}${d('d-reto a-juegos', 'juega', 'combina', 'sparkle', `Reto ${c?.reto || 1}`)}${d('d-tel a-tel', 'tel', '', 'device-mobile', 'Teléfono', cajas + (hayRecap() ? 1 : 0) + rev)}</div>`}</div>
  <button class="velo" data-a="tel" aria-label="Guardar el teléfono"></button>
  <div class="tel"><div class="t-barra"><b class="reloj">${hora()}</b><i></i><button data-a="silencio" aria-label="${suenaAlgo() ? 'Silenciar' : 'Activar sonido'}">${ico(suenaAlgo() ? 'speaker-high' : 'speaker-slash')}</button></div>
  <div class="t-apps">${act}
    ${admin() ? `<button class="w w-mando" data-a="ir" data-id="mando"><span class="app-i">${ico('crown')}${rev ? `<b class="cuenta">${rev}</b>` : ''}</span><span class="crece"><b>Administrar</b><span>${rev ? plural(rev, 'cosa por revisar', 'cosas por revisar') : 'Todo revisado'}</span></span>${ico('caret-right')}</button>` : ''}
    ${app('mercado')}${app('hogar')}${app('juegos')}${app('pagos', L.deboDe(yo(), esteMes(), e()).length)}${app('banco')}${app('closet', cajas)}${app('familia', hayRecap() ? 1 : 0)}${app('logros')}${app('ajustes')}
  </div>${ui.visita ? `<button class="btn dos ancho t-regreso" data-a="micasa">Volver a mi casa</button>` : ''}</div></div>`;
}
const suenaAlgo = () => gusto.musica || gusto.efectos || gusto.voz;
const PISTAS = { tareas: 'Toca el círculo cuando termines una tarea. Las monedas caen cuando la aprueban.', juegos: 'Jugar da unas cuantas monedas al día. Cada tarea de verdad que terminas te deja ganar más.', mercado: 'Lo de segunda mano cambia cada día y se puede regatear. Tu mueble viejo se toma a cuenta.', pagos: 'Aportar tu parte es lo que más monedas da en todo el juego. Caen cuando te confirman que llegó.', hogar: 'Junta muebles en todos los lugares y podrás mudarte a algo más grande.', banco: 'Aquí están tus monedas. Cámbialas por premios de verdad o guárdalas para algo grande.', closet: 'Toca algo tuyo para ponértelo. Lo que tiene precio se compra con monedas.', familia: 'Las tareas de la semana deciden quién gana. Los juegos no cuentan aquí.', logros: 'Con cada tarea subes de nivel y tu figura cambia de acabado.' };
function vApp(id) {
  const m = mio(), pista = !simple() && PISTAS[id] && ui.pista === id;
  return `<div class="mundo abierta a-${id}">${id === 'closet' ? escena(m) : escenaCasa()}<div class="tel"><header class="t-cab"><button class="red" data-a="inicio" aria-label="Volver al inicio">${ico('caret-left')}</button><h1>${APPS[id][0]}</h1>${['banco', 'closet', 'juegos', 'mercado', 'hogar', 'pagos'].includes(id) ? `<span class="ficha oro">${mon(m.monedas)}</span>` : ''}</header>
  <div class="t-cont">${pista ? `<p class="pista">${ico('sparkle')}<span>${PISTAS[id]}</span></p>` : ''}${APPS[id][2]()}</div><button class="t-casa" data-a="inicio" aria-label="Volver al inicio"><i></i></button></div></div>`;
}

/* ---------- Actividades ---------- */
function fila(t) {
  const pend = t.estado === 'pendiente' || t.estado === 'corregir', v = L.valor(t);
  const sub = t.estado === 'aprobada' ? 'Ya te cayeron' : t.estado === 'hecha' ? 'Esperando que la aprueben' : t.estado === 'corregir' ? `<span class="nota">Falta un detalle: ${h(t.nota)}</span>` : t.ofrecida ? 'Pediste cambio' : t.tarde ? `De ${L.DIAS[L.diaSem(t.fecha)]}, vale la mitad` : t.foto ? 'Lleva foto' : '';
  return `<div class="tarea ${t.estado}"><button class="fila crece" style="text-align:left" data-a="detalle" data-id="${t.id}"><span class="dib">${ico(t.icono)}</span><span class="cuerpo"><b>${h(t.nombre)}</b><span class="chico"><span class="pts">${mon('+' + (t.gano && !pend ? t.gano : v))}</span> <span class="suave">${sub}</span></span></span></button>
  <button class="tic" data-a="${pend ? 'haz' : t.estado === 'hecha' ? 'deshaz' : 'detalle'}" data-id="${t.id}" aria-label="${pend ? 'Marcar como hecha' : t.estado === 'hecha' ? 'Deshacer' : 'Ver'}: ${h(t.nombre)}">${ico('check')}</button></div>`;
}
function vTareas() {
  const ts = L.misTurnos(yo(), e()), sueltas = L.libres(yo(), e()), r = L.rachaViva(yo(), e()), man = [1, 2, 3].map(i => L.masDias(L.hoy(), i)).map(f => [f, L.turnosDe(f, e()).filter(t => t.miembro === yo())]);
  return `<section><header><h2>Te toca hoy</h2>${r > 1 ? `<span class="ficha">${ico('fire')}${r} días seguidos</span>` : ''}</header>
  <div class="tareas">${ts.map(fila).join('') || `<div class="papel vacio"><h3>Nada pendiente</h3><p class="suave">${sueltas.length ? 'Si quieres más monedas, toma una de abajo.' : 'Vuelve mañana.'}</p></div>`}</div></section>
  ${sueltas.length ? `<section><header><h2>Para quien quiera</h2></header><div class="tareas">${sueltas.map(t => `<div class="tarea"><span class="dib">${ico(t.icono)}</span><div class="cuerpo"><b>${h(t.nombre)}</b><span class="chico"><span class="pts">${mon('+' + t.pts)}</span> <span class="suave">${t.miembro ? h(nombreDe(t.miembro)) + ' pide cambio' : ''}</span></span></div><button class="btn mini" data-a="toma" data-id="${t.id}">La hago</button></div>`).join('')}</div></section>` : ''}
  <section><header><h2>Lo que viene</h2></header><div class="papel pila">${man.map(([f, x], i) => `<div class="fila"><b style="width:92px;text-transform:capitalize">${i ? L.DIAS[L.diaSem(f)] : 'Mañana'}</b><span class="crece suave">${x.map(t => h(t.nombre)).join(', ') || 'Libre'}</span></div>`).join('')}</div></section>`;
}
const busca = id => { const f = id.slice(0, 10); return { ...L.turnosDe(f, e()).find(t => t.id === id), ...(f < L.hoy() ? { tarde: true } : {}) }; };

/* ---------- Juegos ---------- */
const marcas = j => gente().map(([id, m]) => ({ id, ...m, r: e().jugadas?.[id]?.records?.[j] })).filter(x => x.r !== undefined).sort((a, b) => K.JUEGOS[j].menos ? a.r - b.r : b.r - a.r);
function vJuegos() {
  const tope = L.topeJuego(yo(), e()), ya = L.ganadoJuego(yo(), e()), q = Math.max(0, tope - ya), reto = mio().casa?.reto || 1;
  return `<section><div class="papel"><b>${!tope ? 'En cama no se juega por monedas' : q ? `Hoy puedes ganar ${plural(q, 'moneda', 'monedas')} dentro del juego` : 'Ya ganaste lo máximo de hoy'}</b><p class="chico suave">${!tope ? 'Haz tus tareas de hoy para curar a tu personaje.' : tope < L.TOPE_JUEGO ? 'Limpiar tu casa también cuenta aquí. Cada tarea de verdad que terminas te deja ganar 5 más.' : 'Mañana se vuelve a llenar.'}</p>${barra(tope ? Math.min(100, ya / tope * 100) : 0, 'Monedas del juego de hoy', 'oro')}</div></section>
  <div class="arcade">${Object.entries(K.JUEGOS).filter(([, j]) => !j.casa).map(([id, j]) => { const l = marcas(id)[0], mia = e().jugadas?.[yo()]?.records?.[id], n = id === 'combina' ? 'nivel ' : ''; return `<button class="juego g-${id}" data-a="juega" data-id="${id}"><span class="juego-d">${ico(j.icono)}</span><span class="crece"><b class="gordo">${j.nombre}</b><span>${id === 'combina' ? `Vas en el nivel ${reto}` : j.dice}</span><span class="chico">${l ? l.id === yo() ? `Llevas la delantera con ${n}${l.r}` : `${h(l.nombre)} va ganando con ${n}${l.r}${mia !== undefined ? `, tú ${mia}` : ''}` : 'Nadie ha jugado todavía'}</span></span>${ico('play')}</button>`; }).join('')}</div>`;
}

/* ---------- Mercado: segunda mano que cambia cada día y catálogo nuevo ---------- */
const llaveHoy = k => `${k}-${yo()}-${L.hoy()}`, leeHoy = k => JSON.parse(local.lee(llaveHoy(k)) || '{}'), ponHoy = (k, i, v) => local.pon(llaveHoy(k), JSON.stringify({ ...leeHoy(k), [i]: v }));
const precioDe = (o, reg = leeHoy('regateo')) => o.precio - (reg[o.i] ? o.cede : 0);
const tiposDe = c => [...new Set(C.lugares(c).map(l => l.tipo))];
function vMercado() {
  const m = mio(), c = m.casa; if (!c) return ''; const reg = leeHoy('regateo'), ya = leeHoy('compre'), of = C.ofertas(c, L.hoy(), yo()).filter(o => !ya[o.i]), ts = tiposDe(c); if (!ts.includes(ui.tipo)) ui.tipo = ts.find(t => C.lugares(c).some(l => l.tipo === t && !c.pon[l.k])) || ts[0];
  return `<section class="m-usado"><header><h2>Segunda mano</h2><span class="suave chico">Cambia mañana</span></header><div class="tareas">${of.map(o => { const x = K.MUEBLES[o.m], n = precioDe(o, reg); return `<article class="papel oferta"><img src="${mueb(o.m)}" alt=""><div class="crece"><b>${h(x.nombre)}</b><p class="chico suave">${h(o.vende)}: “${h(o.dice)}”</p>${o.roto ? '<p class="chico nota">Está roto, lo reparas en casa</p>' : ''}<div class="fila"><span class="pts">${mon(n)}</span>${reg[o.i] ? `<span class="chico suave">${o.cede ? `Te bajó ${o.cede}` : 'No se dejó'}</span>` : `<button class="btn dos mini" data-a="regatea" data-id="${o.i}">Regatear</button>`}<button class="btn mini" data-a="verusado" data-id="${o.i}">Ver</button></div></div></article>`; }).join('') || '<div class="papel vacio"><p class="suave">Te llevaste todo. Mañana llegan más cosas.</p></div>'}</div></section>
  <section class="m-nuevo"><header><h2>Nuevo</h2></header><div class="tira" style="margin-bottom:12px">${ops(ts.map(t => [t, C.nombreTipo(t)]), ui.tipo, 'tipo')}</div><div class="cosas muebles">${[1, 2, 3].map(n => { const id = ui.tipo + n, x = K.MUEBLES[id], si = Object.values(c.pon).some(y => y.m === id); return `<button class="cosa" data-a="mueble" data-id="${id}" ${si ? 'aria-pressed="true"' : ''}><img src="${mueb(id)}" alt=""><span>${h(x.nombre)}</span><span class="${si ? 'suave' : 'pts'}">${si ? 'Lo tienes' : mon(x.precio)}</span></button>`; }).join('')}</div></section>`;
}
function hojaMueble(id, precio, roto, usado) {
  const m = mio(), c = m.casa, x = K.MUEBLES[id], k = ui.para && ui.para.endsWith('_' + x.tipo) && C.planoDe(c)[ui.para.split('_')[0]] ? ui.para : C.donde(c, x.tipo), viejo = c.pon[k], n = C.costo(c, k, precio), falta = n - m.monedas, q = C.planoDe(c)[k.split('_')[0]].nombre;
  ui.compra = { id, precio, roto, usado, k };
  abre(`<h2>${h(x.nombre)}</h2><img class="mueble-g" src="${mueb(id)}" alt=""><div class="papel pila" style="background:var(--hueco)"><div class="fila sep"><span>${roto ? 'Roto, de segunda mano' : usado ? 'De segunda mano' : K.GAMA[x.n]}</span><b>${precio}</b></div>${viejo && C.aCuenta(viejo) ? `<div class="fila sep"><span>Tu ${h(K.MUEBLES[viejo.m].nombre.toLowerCase())} a cuenta</span><b>−${Math.min(precio, C.aCuenta(viejo))}</b></div>` : ''}<div class="fila sep"><span>Va en ${h(q)}</span><span class="ficha encanto">${ico('sparkle')}+${x.encanto - (viejo ? K.MUEBLES[viejo.m].encanto : 0)}</span></div></div>
  <button class="btn grande" data-a="llevar" ${falta > 0 ? 'disabled' : ''}>${falta > 0 ? `Te faltan ${falta} monedas` : `${ico('coin')}Comprar por ${n}`}</button>${falta > 0 ? `<p class="suave chico">Las monedas buenas salen de tus tareas de verdad.</p>${usado || m.ahorro === 'm:' + id ? '' : `<button class="btn dos" data-a="ahorra" data-id="m:${id}">${ico('piggy-bank')}Ahorrar para esto</button>`}` : ''}`);
}

/* ---------- Mi casa: encanto, mudanza, pintura y pisos ---------- */
function vHogar() {
  const m = mio(), c = m.casa; if (!c) return ''; const a = C.mudanza(c, m.monedas), q = ui.cuarto, fuera = C.planoDe(c)[q]?.fuera, li = (si, t) => `<div class="fila"><span class="punto ${si ? 'aprobada' : ''}">${si ? ico('check') : ''}</span><span class="crece">${t}</span></div>`;
  const tono = (que, l, sel) => `<div class="tintes">${Object.entries(l).map(([id, [n, col, p]]) => `<button data-a="pinta" data-id="${id}" data-k="${que}" aria-pressed="${id === sel}"><i class="${que === 'piso' ? 'p-' + id : ''}" style="background-color:${col}"></i><b>${n}</b><span class="pts">${id === sel ? 'Puesto' : p ? mon(p) : 'Gratis'}</span></button>`).join('')}</div>`;
  return `<section><div class="papel"><div class="fila sep"><b class="gordo" style="font-size:24px">${K.CASAS[c.nivel].nombre}</b><span class="ficha encanto" style="background:var(--hueco)">${ico('sparkle')}${C.encanto(c)} de 100</span></div>${barra(C.encanto(c), 'Encanto', 'oro')}<p class="chico suave" style="margin-top:8px">El encanto sube con muebles y baja con mugre y cosas rotas.</p></div></section>
  ${a ? `<section><header><h2>Mudarte a ${a.nombre === 'Casa' ? 'una casa' : 'una mansión'}</h2></header><div class="papel pila"><p>${a.dice}. Te llevas tus muebles.</p>${li(a.van === a.de, `Amueblar todo: ${a.van} de ${a.de}`)}${li(!a.malo, a.malo ? `Arreglar ${plural(a.malo, 'cosa', 'cosas')}` : 'Nada descompuesto')}${li(!a.falta, a.falta ? `Juntar ${a.precio} monedas, te faltan ${a.falta}` : `Tienes las ${a.precio} monedas`)}<button class="btn grande" data-a="mudate" ${a.lista ? '' : 'disabled'}>${ico('house')}Mudarme por ${a.precio}</button>${a.falta && m.ahorro !== 'h:' + (c.nivel + 1) ? `<button class="btn dos" data-a="ahorra" data-id="h:${c.nivel + 1}">Ahorrar para esto</button>` : ''}</div></section>` : `<section><div class="cinta">${ico('crown')}<span class="crece"><b>Llegaste a lo más alto</b>Ahora a dejarla en 100 de encanto</span></div></section>`}
  ${cuartos(c, q, 'cuarto') ? `<section>${cuartos(c, q, 'cuarto')}</section>` : ''}
  ${fuera ? '<section><div class="papel vacio"><p class="suave">El jardín no se pinta. Ponle árboles y alberca en el Mercado.</p></div></section>' : `<section><header><h2>Paredes</h2></header>${tono('pared', K.PAREDES, c.tinta?.[q + '_pared'] || 'crema')}</section><section><header><h2>Piso</h2></header>${tono('piso', K.PISOS, c.tinta?.[q + '_piso'] || 'cemento')}</section>`}`;
}

/* ---------- Pagos de la casa: a quién le toca, quién ya aportó y cuánto lleva cada quien ---------- */
function vPagos() {
  const E = e(), hoyM = esteMes(), mes = ui.mes || hoyM, ps = L.pagosDe(mes, E), debo = L.deboDe(yo(), mes, E), con = admin() ? porConfirmar() : [], total = ps.reduce((s, p) => s + p.monto, 0), puesto = ps.reduce((s, p) => s + p.puesto, 0), tab = L.aportado(E, ui.siempre ? null : mes), mx = Math.max(1, ...tab.map(x => x.total)), suma = tab.reduce((s, x) => s + x.total, 0);
  const vence = p => { const n = L.entre(L.hoy(), p.vence); return p.listo ? 'Completo' : mes !== hoyM || n < 0 ? `Venció el ${+p.vence.slice(8)}` : n === 0 ? 'Vence hoy' : n < 8 ? `Vence en ${plural(n, 'día', 'días')}` : `Vence el ${+p.vence.slice(8)}`; };
  const dicho = Object.entries(E.aportes || {}).filter(([, a]) => a.miembro === yo() && a.estado === 'dicho');
  return `${con.length ? `<section class="pila">${con.map(a => `<article class="papel pila"><div class="fila">${cara(E.miembros[a.miembro] || {}, 'g')}<div class="crece"><b>${h(nombreDe(a.miembro))} dice que aportó ${pesos(a.monto)}</b><div class="suave">${h(a.nombre)}, ${nombreMes(a.mes, true)}</div></div></div><div class="fila"><button class="btn dos mini crece" data-a="nollego" data-id="${a.id}">No me llegó</button><button class="btn mini crece" data-a="llego" data-id="${a.id}">Sí, confirmar</button></div></article>`).join('')}</section>` : ''}
  <section><div class="fila sep mes"><button class="red" data-a="mes" data-n="-1" aria-label="Mes anterior">${ico('caret-left')}</button><h2>${nombreMes(mes)}</h2><button class="red" data-a="mes" data-n="1" aria-label="Mes siguiente" ${mes >= L.masMeses(hoyM, 1) ? 'disabled' : ''}>${ico('caret-right')}</button></div>
  ${debo.length ? `<div class="papel pila debo"><div class="fila sep"><b>Te toca aportar</b><strong class="gordo">${pesos(debo.reduce((s, p) => s + p.falta, 0))}</strong></div>${debo.map(p => `<div class="fila"><span class="dib">${ico(p.icono)}</span><span class="crece"><b>${h(p.nombre)}</b>${pesos(p.falta)}<span class="chico suave">${vence(p)}</span></span><button class="btn mini" data-a="aporta" data-id="${p.id}">Ya aporté<span class="premia">${ico('coin')}+${L.monedasAporte(p.id, yo(), mes, p.falta, E)}</span></button></div>`).join('')}</div>` : ps.some(p => p.partes[yo()]) && !dicho.length ? `<div class="papel fila bien"><span class="punto aprobada">${ico('check')}</span><b class="crece">Ya pusiste tu parte de este mes</b></div>` : ''}
  ${dicho.length ? `<div class="cinta" style="margin-top:12px">${ico('hourglass')}<span class="crece"><b>Falta que te confirmen</b>${dicho.map(([id, a]) => `${h(a.nombre)}, ${pesos(a.monto)} <button class="enlace-m" data-a="borraaporte" data-id="${id}">Quitar</button>`).join('<br>')}</span></div>` : ''}</section>
  <section><header><h2>Pagos del mes</h2>${admin() ? `<button class="btn mini" data-a="pago">${ico('plus')}Nuevo</button>` : ''}</header>${ps.length ? `<div class="papel pila" style="margin-bottom:12px"><div class="fila sep"><span>Entre todos llevan</span><b>${pesos(puesto)} de ${pesos(total)}</b></div>${barra(Math.min(100, puesto / Math.max(1, total) * 100), 'Pagos cubiertos del mes', 'oro')}</div>` : ''}
  <div class="tareas">${ps.map(p => `<button class="papel pago" data-a="verpago" data-id="${p.id}"><span class="fila"><span class="dib">${ico(p.listo ? 'check' : p.icono)}</span><span class="crece"><b>${h(p.nombre)}</b><span class="chico suave">${vence(p)}</span></span><b>${pesos(p.monto)}</b></span>${barra(Math.min(100, p.puesto / p.monto * 100), 'Lo que se ha juntado')}<span class="quienes">${p.quien.map(q => `<span class="${q.puesto >= q.parte ? 'ya' : ''}">${cara(E.miembros[q.id])}<span>${h(E.miembros[q.id].nombre)}</span><b>${q.puesto >= q.parte ? ico('check') : q.dicho ? ico('hourglass') : ''}${pesos(q.puesto || q.parte)}</b></span>`).join('') || '<span class="suave">Sin asignar</span>'}</span></button>`).join('') || `<div class="papel vacio"><h3>No hay pagos este mes</h3><p class="suave">${admin() ? 'Agrega el primero y di cuánto le toca a cada quien.' : 'Quien administra los agrega aquí.'}</p></div>`}</div></section>
  <section><header><h2>Quién ha aportado</h2></header><div class="tira" style="margin-bottom:12px">${ops([['', nombreMes(mes, true).replace(/^./, c => c.toUpperCase())], ['1', 'Desde siempre']], ui.siempre ? '1' : '', 'siempre')}</div><div class="papel">${tab.map(x => `<button class="puesto aporta" data-a="veraporta" data-id="${x.id}">${cara(E.miembros[x.id])}<span class="crece"><span class="fila sep"><b>${h(x.nombre)}</b><b>${pesos(x.total)}</b></span>${barra(x.total / mx * 100, `Aportes de ${h(x.nombre)}`)}</span></button>`).join('')}<div class="fila sep total"><span>Entre todos</span><b>${pesos(suma)}</b></div></div></section>`;
}
const mesUi = () => ui.mes || esteMes();
function hojaPago(id) { // detalle: lo ve toda la familia
  const p = L.pagosDe(mesUi(), e()).find(x => x.id === id), as = Object.entries(e().aportes).filter(([, a]) => a.pago === id && a.mes === mesUi()); if (!p) return cierra();
  abre(`<h2>${h(p.nombre)}, ${nombreMes(mesUi(), true)}</h2><div class="fila sep"><span>${pesos(p.puesto)} de ${pesos(p.monto)}</span><span class="ficha oro" style="background:var(--hueco)">${mon('+' + p.monedas)} por tu parte</span></div>${barra(Math.min(100, p.puesto / p.monto * 100), 'Lo que se ha juntado')}
  <div>${p.quien.map(q => `<div class="puesto">${cara(e().miembros[q.id])}<div class="crece"><b>${h(nombreDe(q.id))}</b><div class="chico suave">${q.parte ? `Le toca ${pesos(q.parte)}` : 'Ayudó sin que le tocara'}${q.dicho ? `, ${pesos(q.dicho)} por confirmar` : ''}</div></div><b>${pesos(q.puesto)}</b></div>`).join('')}</div>
  ${as.length ? `<div><h3 style="margin-bottom:6px">Aportes</h3>${as.map(([k, a]) => `<div class="mov"><span class="crece"><b>${h(nombreDe(a.miembro))}, ${pesos(a.monto)}</b><span class="chico suave">${fechaLarga(a.fecha)}${a.estado === 'dicho' ? ', por confirmar' : ''}</span></span>${admin() || (a.miembro === yo() && a.estado === 'dicho') ? `<button class="red plana" data-a="borraaporte" data-id="${k}" aria-label="Quitar aporte de ${h(nombreDe(a.miembro))}">${ico('trash')}</button>` : ''}</div>`).join('')}</div>` : ''}
  <button class="btn grande" data-a="aporta" data-id="${id}">${ico('hand-heart')}${admin() ? 'Anotar un aporte' : 'Ya aporté'}</button>${admin() ? `<button class="btn dos" data-a="pago" data-id="${id}">${ico('pencil-simple')}Cambiar monto o a quién le toca</button>` : ''}`);
}
function hojaAporta(id) {
  const p = L.pagosDe(mesUi(), e()).find(x => x.id === id), falta = L.deboDe(yo(), mesUi(), e()).find(x => x.id === id)?.falta;
  abre(`<h2>${h(p.nombre)}, ${nombreMes(mesUi(), true)}</h2><form class="pila" style="gap:20px" data-f="aporta" data-id="${id}">${admin() ? `<fieldset><legend>¿Quién aportó?</legend>${radios('quien', gente().map(([g, m]) => [g, h(m.nombre)]), yo())}</fieldset>` : ''}<label>¿Cuánto? (pesos)<input id="ap-monto" class="dinero" name="monto" type="number" inputmode="decimal" min="1" max="1000000" step="0.01" required value="${falta || ''}"></label><p class="suave">${admin() ? 'Queda confirmado y las monedas caen de una vez.' : 'La app solo lleva la cuenta, no mueve dinero. Entrégalo como siempre y quien administra lo confirma.'}</p><button class="btn grande">${admin() ? 'Anotar' : 'Avisar que ya aporté'}</button></form>`);
}
function hojaPagoEdita(id) {
  const v = id && e().pagos[id], p = v ? L.pagosDe(esteMes(), e()).find(x => x.id === id) || L.pagosDe(mesUi(), e()).find(x => x.id === id) : null, ya = new Set(Object.values(e().pagos || {}).filter(x => L.tocaPago(x, esteMes())).map(x => x.nombre));
  abre(`<h2>${v ? 'Cambiar pago' : 'Pago nuevo'}</h2><form class="pila" style="gap:20px" data-f="pago" data-id="${id || ''}">${v ? '' : `<div class="elige">${K.PAGOS_SUGERIDOS.filter(x => !ya.has(x[0])).map(([n, i, d]) => `<button type="button" class="op" data-a="pagoidea" data-id="${n}" data-k="${i}" data-n="${d}">${ico(i)} ${n}</button>`).join('')}</div>`}
  <label>¿Qué se paga?<input id="pg-nombre" name="nombre" required maxlength="30" value="${h(v?.nombre)}" placeholder="Luz"></label><input type="hidden" name="icono" value="${v?.icono || 'coin'}">
  <label>¿Cuánto es en total? (pesos)<input id="pg-monto" class="dinero" name="monto" type="number" inputmode="decimal" min="1" max="1000000" step="0.01" required value="${p?.monto || ''}"></label>
  <fieldset><legend>¿A quién le toca?</legend>${gente().map(([g, m]) => `<div class="marca-f">${marca('quien', g, cara(m), m.nombre, '', !!p?.partes[g])}<input class="precio" type="number" inputmode="decimal" name="parte-${g}" min="0" max="1000000" step="0.01" value="${p?.partes[g] || ''}" placeholder="$" aria-label="Cuánto le toca a ${h(m.nombre)}"></div>`).join('')}<div class="fila sep"><span class="reparto suave" role="status"></span><button type="button" class="btn dos mini" data-a="parejo">Partes iguales</button></div></fieldset>
  <fieldset><legend>¿Cada cuándo?</legend>${radios('cada', [['mes', 'Cada mes'], ['una', 'Solo este mes']], v?.cada || 'mes')}</fieldset><label>Día en que vence<input id="pg-dia" name="dia" type="number" inputmode="numeric" min="1" max="31" required value="${v?.dia || 15}"></label>
  <fieldset><legend>Monedas por cumplir su parte</legend>${radios('monedas', K.MONEDAS_PAGO.map(([n, t]) => [n, `${n} <small>${t}</small>`]), p?.monedas || 250)}<p class="chico suave">Una tarea normal da 20. Cada quien gana lo mismo por cumplir su parte, aunque sean cantidades distintas.</p></fieldset>
  ${v ? `<p class="chico suave">El cambio vale desde ${nombreMes(esteMes(), true)}. Los meses anteriores no se tocan.</p>` : ''}<button class="btn grande">Guardar</button>${v ? `<button type="button" class="btn dos" data-a="quitapago" data-id="${id}">${ico('trash')}Quitar pago</button>` : ''}</form>`); reparto();
}
/** Dice si las partes suman el total del recibo. */
function reparto() {
  const s = $('.reparto', hoja); if (!s) return; const t = +$('#pg-monto').value || 0, x = $$('[name=quien]:checked', hoja).reduce((a, c) => a + (+$(`[name="parte-${c.value}"]`, hoja).value || 0), 0), d = Math.round((t - x) * 100) / 100;
  s.textContent = !t ? '' : !x ? 'Marca a quién le toca' : Math.abs(d) < .05 ? 'Cuadra con el total' : d > 0 ? `Faltan ${pesos(d)} por asignar` : `Se pasa por ${pesos(-d)}`; s.classList.toggle('nota', !!t && !!x && Math.abs(d) >= .05);
}
function parejo() { const c = $$('[name=quien]:checked', hoja), t = +$('#pg-monto').value || 0; if (!c.length || !t) return di(t ? 'Marca a quién le toca' : 'Primero escribe el total'); const u = Math.floor(t / c.length * 100) / 100; c.forEach((x, i) => $(`[name="parte-${x.value}"]`, hoja).value = i ? u : Math.round((t - u * (c.length - 1)) * 100) / 100); reparto(); }

/* ---------- Banco ---------- */
const meta = m => { const [t, id] = (m.ahorro || '').split(':'), x = t === 'p' ? e().premios[id] : t === 'c' && !m.tiene?.[id] ? K.COSAS[id] : t === 'm' && !Object.values(m.casa?.pon || {}).some(y => y.m === id) ? K.MUEBLES[id] : t === 'h' && m.casa?.nivel < +id ? K.CASAS[id] : null; return x && { ...x, t, id }; };
function vBanco() {
  const m = mio(), a = meta(m), ps = Object.entries(e().premios).sort((x, y) => x[1].precio - y[1].precio), mis = Object.entries(e().canjes).filter(([, c]) => c.miembro === yo() && c.estado === 'pedido'), mv = L.movimientos(yo(), e()).slice(0, 8);
  const dia = f => f === L.hoy() ? 'Hoy' : f === L.masDias(L.hoy(), -1) ? 'Ayer' : new Date(f + 'T12:00').toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' });
  return `${a ? `<section><div class="papel meta"><span>Ahorras para</span><h2>${h(a.nombre)}</h2>${barra(Math.min(100, m.monedas / a.precio * 100), 'Avance del ahorro', 'oro')}<div class="fila sep"><b>${m.monedas >= a.precio ? '¡Ya te alcanza!' : `Te faltan ${a.precio - m.monedas}`}</b>${m.monedas >= a.precio ? `<button class="btn mini" data-a="${{ p: 'canje', c: 'mira', m: 'mueble', h: 'ir' }[a.t]}" data-id="${a.t === 'h' ? 'hogar' : a.id}">Lo quiero</button>` : `<button class="btn dos mini" data-a="ahorra" data-id="">Quitar</button>`}</div></div></section>` : ''}
  ${mis.length ? `<section><div class="cinta">${ico('hourglass')}<span class="crece"><b>Te deben</b>${mis.map(([, c]) => h(c.nombre)).join(', ')}</span></div></section>` : ''}
  <section><header><h2>Premios</h2></header><div class="tareas">${ps.map(([id, p]) => `<div class="papel premio"><span class="dib">${ico(p.icono)}</span><div class="crece"><b>${h(p.nombre)}</b><div class="pts">${mon(p.precio)}</div></div>${m.monedas >= p.precio ? `<button class="btn mini" data-a="canje" data-id="${id}">Lo quiero</button>` : a?.id === id ? '' : `<button class="btn dos mini" data-a="ahorra" data-id="p:${id}">Ahorrar</button>`}</div>`).join('') || `<div class="papel vacio"><h3>Todavía no hay premios</h3><p class="suave">${admin() ? 'Agrégalos en Administrar, Premios.' : 'Propón uno en la cena.'}</p></div>`}</div></section>
  <section><header><h2>Movimientos</h2></header><div class="papel">${mv.map(x => `<div class="mov"><span class="punto">${ico(x.icono)}</span><span class="crece"><b>${h(x.cosa ? K.COSAS[x.cosa]?.nombre : x.que)}</b><span class="chico suave">${dia(x.fecha)}</span></span><b class="${x.n > 0 ? 'mas' : ''}">${x.n > 0 ? '+' : '−'}${Math.abs(x.n)}</b></div>`).join('') || '<p class="suave">Tu primera tarea aprobada aparecerá aquí.</p>'}</div></section>`;
}

/* ---------- Clóset: lo que tienes y lo que puedes comprar, junto ---------- */
const mini = (id, c) => c.lugar === 'fondo' ? `<span class="muestra escena f-${id}" style="border-radius:16px"></span>` : `<img src="${F3?.retratoCosa(id) || 'data:,'}" alt="">`;
function vCloset() {
  const m = mio(), cajas = L.cajasDe(m), cs = Object.entries(K.COSAS).filter(([, c]) => c.lugar === ui.lugar).sort((a, b) => !!m.tiene?.[b[0]] - !!m.tiene?.[a[0]] || a[1].precio - b[1].precio);
  return `${cajas ? `<button class="cinta" data-a="caja">${ico('gift')}<span class="crece"><b>Abrir caja sorpresa</b>Te ${cajas === 1 ? 'queda' : 'quedan'} ${cajas}</span>${ico('caret-right')}</button>` : ''}
  <div class="fila" style="margin:14px 0"><div class="tira crece">${ops(K.LUGARES, ui.lugar, 'lugar')}</div></div>
  <div class="cosas">${cs.map(([id, c]) => { const t = m.tiene?.[id]; return `<button class="cosa" data-a="${t ? 'usa' : 'mira'}" data-id="${id}" ${t ? `aria-pressed="${m.usa?.[c.lugar] === id}"` : ''}>${mini(id, c)}<span>${h(c.nombre)}</span>${t ? `<span class="suave">${m.usa?.[c.lugar] === id ? 'Puesto' : 'Tuyo'}</span>` : `<span class="pts">${mon(c.precio)}</span>`}</button>`; }).join('')}</div>
  <p style="margin-top:18px"><button class="btn dos ancho" data-a="edita">${ico('pencil-simple')}Cambiar cara, pelo y color</button></p>`;
}

/* ---------- Familia ---------- */
function vFamilia() {
  const E = e(), tab = L.tabla(E), junto = tab.reduce((s, x) => s + x.pts, 0), mt = E.familia.meta || { pts: 500 }, pct = Math.min(100, junto / mt.pts * 100), quedan = 6 - L.diaSem(L.hoy());
  const orden = tab.length > 2 ? [tab[1], tab[0], tab[2]] : tab, hoyT = L.turnosDe(L.hoy(), E);
  const feed = Object.entries(E.turnos).map(([id, t]) => ({ id, ...t })).filter(t => t.estado === 'aprobada' && E.miembros[t.miembro]).sort((a, b) => (b.aprobada || 0) - (a.aprobada || 0)).slice(0, 4);
  return `${hayRecap() ? `<button class="cinta" data-a="recap">${ico('trophy')}<span class="crece"><b>El resumen de la semana</b>¿Quién ganó?</span>${ico('caret-right')}</button>` : ''}
  <section><header><h2>Esta semana</h2><span class="suave chico">${quedan ? `${quedan === 1 ? 'Queda' : 'Quedan'} ${plural(quedan, 'día', 'días')}` : 'Último día'}</span></header>
  <div class="podio">${orden.map(x => { const g = tab.indexOf(x) + 1; return `<div class="g${g}">${img(x)}<div class="base"><b>${g}</b><strong>${h(x.nombre)}</strong><div class="chico">${mon(x.pts)}</div></div></div>`; }).join('')}</div>
  <div class="papel" style="border-radius:0 0 24px 24px">${tab.slice(3).map((x, i) => `<div class="puesto"><b>${i + 4}</b>${cara(x)}<strong class="crece">${h(x.nombre)}</strong><span>${mon(x.pts)}</span></div>`).join('')}
  <p class="fila" style="padding:10px 4px 2px">${ico('crown')}<span>Quien gane se lleva ${E.familia.premio ? `<b>${h(E.familia.premio)}</b> y ` : ''}${A.BONO} monedas</span></p></div></section>
  <section><header><h2>Sus casas</h2></header><div class="tira casas">${tab.filter(x => x.casa).sort((a, b) => b.casa.nivel - a.casa.nivel || C.encanto(b.casa) - C.encanto(a.casa)).map(x => `<button class="papel" data-a="${x.id === yo() ? 'micasa' : 'visita'}" data-id="${x.id}">${cara(x, 'g')}<b>${h(x.nombre)}</b><span class="chico suave">${malDe(x) ? L.MALES[malDe(x)] : K.CASAS[x.casa.nivel].nombre}</span><span class="chico fila">${ico('sparkle')}${C.encanto(x.casa)}</span></button>`).join('')}</div></section>
  <section><header><h2>Meta entre todos</h2><b>${junto} de ${mt.pts}</b></header><div class="papel"><p>${pct >= 100 ? '<b>¡Lo lograron!</b> ' : ''}${mt.premio ? `Si juntan ${mt.pts} antes del domingo: <b>${h(mt.premio)}</b>` : `Junten ${mt.pts} antes del domingo.`}</p>${barra(pct, 'Meta de la familia', 'oro')}</div></section>
  <section><header><h2>Hoy en la casa</h2></header><div class="papel">${tab.map(x => { const ts = hoyT.filter(t => t.miembro === x.id), l = ts.filter(t => t.estado === 'hecha' || t.estado === 'aprobada').length; return `<div class="puesto">${cara(x)}<div class="crece"><strong>${h(x.nombre)}</strong><div class="chico suave">${x.pausa ? 'En pausa' : ts.length ? `${l} de ${ts.length}` : 'Sin tareas'}</div></div><div class="puntos">${ts.map(t => `<button class="punto ${t.estado}" data-a="detalle" data-id="${t.id}" aria-label="${h(t.nombre)}">${ico(t.icono)}</button>`).join('')}</div></div>`; }).join('')}</div></section>
  <section><header><h2>Échales porras</h2></header><div class="vida">${feed.map(t => { const p = Object.values(t.porras || {}); return `<article class="papel"><div class="fila">${cara(E.miembros[t.miembro])}<div class="crece"><b>${h(nombreDe(t.miembro))}</b><div class="chico suave">${h(t.nombre)}</div></div></div><div class="porras">${K.PORRAS.map(([k, n]) => { const c = p.filter(x => x === k).length; return `<button class="porra" data-a="porra" data-id="${t.id}" data-k="${k}" aria-label="${n}" aria-pressed="${t.porras?.[yo()] === k}">${ico(k)}${c || ''}</button>`; }).join('')}</div></article>`; }).join('') || '<div class="papel vacio"><p class="suave">En cuanto se apruebe la primera tarea.</p></div>'}</div></section>`;
}

/* ---------- Logros ---------- */
function vLogros() {
  const m = mio(), n = L.nivelDe(m.xp), et = etapa(m), ls = L.LOGROS.map(l => ({ ...l, va: l.v(m) || 0 })).sort((a, b) => (b.va >= b.meta) - (a.va >= a.meta) || b.va / b.meta - a.va / a.meta);
  return `<section><div class="papel"><div class="fila sep"><b class="gordo" style="font-size:24px">Nivel ${n.n}</b><span class="chico suave">Te faltan ${n.pide - n.lleva} para el ${n.n + 1}</span></div>${barra(n.pct, 'Avance de nivel')}</div></section>
  <section><header><h2>Así cambia tu figura</h2></header><div class="papel etapas">${L.ETAPAS.map((x, i) => `<div class="${i > et ? 'no' : ''}"><img src="${F3?.retrato(figDe(m), i, {}) || 'data:,'}" alt=""><div>${x.nombre}</div><div class="suave">${i <= et ? (i === et ? 'Ahora' : 'Listo') : 'Nivel ' + x.desde}</div></div>`).join('')}</div></section>
  <section><header><h2>Medallas</h2><span class="suave">${ls.filter(l => l.va >= l.meta).length} de ${ls.length}</span></header><div class="tareas">${ls.map(l => { const si = l.va >= l.meta; return `<div class="papel logro premio ${si ? '' : 'no'}"><span class="dib" ${si ? 'style="background:var(--mant);color:#3d0a1e"' : ''}>${ico(l.icono)}</span><div class="crece"><b>${l.nombre}</b><div class="chico suave">${l.dice}</div>${si ? '' : barra(l.va / l.meta * 100, l.nombre)}</div></div>`; }).join('')}</div></section>`;
}

/* ---------- Ajustes ---------- */
const llave = (a, id, i, t, s, si) => `<button class="ajuste" role="switch" aria-checked="${si}" data-a="${a}" data-id="${id}"><span class="punto">${ico(i)}</span><span class="crece"><b>${t}</b>${s ? `<span class="chico suave">${s}</span>` : ''}</span><i class="llave"></i></button>`;
function vAjustes() {
  return `<section><div class="papel">${llave('gusto', 'voz', 'hand-heart', 'Voz que guía', 'Te explica cada cosa', gusto.voz)}${llave('gusto', 'musica', 'music-notes', 'Música', '', gusto.musica)}${llave('gusto', 'efectos', 'speaker-high', 'Efectos de sonido', '', gusto.efectos)}${llave('sencillo', '', 'device-mobile', 'Vista sencilla', 'Letra grande y solo lo necesario, sin juego', simple())}
  <button class="ajuste" data-a="tutor"><span class="punto">${ico('question')}</span><b class="crece">Ver la explicación otra vez</b>${ico('caret-right')}</button>${S.tipo === 'nube' ? `<button class="ajuste" data-a="salir"><span class="punto">${ico('sign-out')}</span><b class="crece">Salir de este teléfono</b>${ico('caret-right')}</button>` : ''}</div></section>`;
}

/* ---------- vista sencilla ---------- */
const PRIMEROS = () => { // solo mientras se arma la casa; una cosa a la vez
  if (!admin()) return 0; const otros = gente().filter(g => g[0] !== yo()); if (!vivas().length) return otros.length && ui.todos ? 2 : 1;
  if (!Object.keys(e().premios).length && !local.lee('premios')) return 3;
  return otros.some(([, m]) => m.conPin) || local.lee('invito') ? 0 : 4;
};
/* ---------- presentación para quien administra ---------- */
const JEFA = [['Tú eres quien manda', 'Esto convierte las tareas de la casa en un juego para toda la familia.', () => img(mio(), '', false)],
  ['Tú decides qué se hace', 'Escoges las tareas y a quién le tocan. Cuando alguien termina, te aviso, y tú dices si quedó bien.', () => `<span class="j-dib j-bien">${ico('check')}</span>`],
  ['Tú eliges los premios', 'Cada tarea aprobada paga monedas. Con ellas consiguen premios de verdad: los que tú quieras y al precio que tú pongas.', () => `<div class="fila j-tres">${['film-slate', 'pizza', 'ice-cream'].map(i => `<span class="dib">${ico(i)}</span>`).join('')}</div>`],
  ['Los pagos de la casa', 'Anota la luz, el internet o la comida, y a quién le toca cada parte. Todos ven cuánto ha aportado cada quien, y es lo que más monedas da.', () => `<div class="fila j-tres">${['lightning', 'share-network', 'shopping-cart'].map(i => `<span class="dib">${ico(i)}</span>`).join('')}</div>`, 'jefap'],
  ['Su casa crece con ellos', 'También gastan sus monedas en su casa del juego. Empiezan en un depa chiquito y sucio, y pueden llegar a una mansión.', () => `<div class="fila j-tres">${['mesa0', 'sofa2', 'piano3'].map(i => `<img src="${mueb(i)}" alt="">`).join('')}</div>`],
  ['La flojera enferma', 'Si alguien no hace sus tareas, a su personaje le da huevonitis y cae en cama. Se cura cumpliendo.', () => `<img src="${F3?.retrato({ ...K.FIGURA_BASE, especie: 'oso', color: 'cielo' }, 0, { mal: 2 }) || 'data:,'}" alt="">`]];
const vozJefa = i => JEFA[i][3] || 'jefa' + (i < 3 ? i + 1 : i);
const vJefa = () => admin() && !mio().tutor?.jefa;
function presenta() { const i = ui.jefa || 0, [t, d, x] = JEFA[i]; return `<div class="sencilla jefa"><div class="pasos">${JEFA.map((_, j) => `<i class="${j <= i ? 'si' : ''}"></i>`).join('')}</div><div class="jefa-d">${x()}</div><div class="pila"><h1>${t}</h1><p>${d}</p></div><button class="btn grande" data-a="jefasig">${i === JEFA.length - 1 ? 'Empezar' : 'Siguiente'}</button><button class="enlace" data-a="${i ? 'jefaatras' : 'jefafin'}">${i ? 'Regresar' : 'Saltar'}</button></div>`; }
/** Dice una frase la primera vez que se ve algo, no cada vez que se vuelve a pintar. */
const dijo = {}; const dice = (n, k = n) => { if (!dijo[k]) { dijo[k] = 1; voz(n); } };

function vSencilla() {
  if (vJefa()) { const i = ui.jefa || 0; dice(vozJefa(i)); return presenta(); }
  const E = e(), m = mio(), paso = PRIMEROS(), rev = admin() ? porRevisar().filter(t => !ui.luego?.[t.id]) : [], ped = admin() ? pedidos().filter(([id]) => !ui.luego?.[id]) : [], mias = abiertos(yo()), t = rev[0], c = ped[0], ap = admin() ? porConfirmar().filter(a => !ui.luego?.[a.id])[0] : null, debo = L.deboDe(yo(), esteMes(), E), otros = gente().filter(g => g[0] !== yo());
  const cab = `<header class="s-cab">${cara(m, 'g')}<div class="crece"><h1>Hola, ${h(m.nombre)}</h1><p class="suave">${fechaLarga(L.hoy())}</p></div></header>`;
  if (paso) dice('paso' + paso); if (paso) return `<div class="sencilla">${cab}<div class="papel s-pide"><p class="suave">Paso ${paso} de 4</p>${paso === 1 ? `<h2>¿Quiénes viven en tu casa?</h2>${otros.length ? `<div class="fila" style="flex-wrap:wrap">${otros.map(([id, x]) => `<button class="ficha" data-a="persona" data-id="${id}">${h(x.nombre)}${ico('pencil-simple')}</button>`).join('')}</div>` : ''}<form class="pila" data-f="alguien"><label>Nombre<input id="al-nombre" name="nombre" required maxlength="20" autocomplete="off" placeholder="Escribe un nombre"></label><button class="btn ${otros.length ? 'dos' : ''} grande">Agregar</button></form>${otros.length ? '<button class="btn grande" data-a="todos">Ya están todos</button>' : ''}`
    : paso === 2 ? '<h2>¿Qué se hace en tu casa?</h2><p>Tú marcas las que quieras y la app las reparte parejo entre todos.</p><button class="btn grande" data-a="sugiere">Escoger tareas</button><button class="btn dos grande" data-a="noson">Me faltó alguien</button>'
    : paso === 3 ? '<h2>¿Qué se pueden ganar?</h2><p>Tú escoges los premios y cuánto cuestan. Una tarea normal da 20 monedas.</p><button class="btn grande" data-a="premiosug">Escoger premios</button><button class="btn dos grande" data-a="sinpremios">Después</button>'
    : `<h2>Invita a tu familia</h2><p>Mándales el enlace por WhatsApp para que entren desde su teléfono.</p><button class="btn grande" data-a="invita">${ico('whatsapp-logo')}Invitar</button><button class="btn dos grande" data-a="yainvite">Ya los invité</button>`}</div></div>`;
  if (!t && !c && ap) dice('llego', 'llego-' + ap.id);
  const pide = t ? `<article class="papel s-pide">${rev.length > 1 ? `<p class="suave">${rev.length} por revisar</p>` : ''}<div class="fila">${cara(E.miembros[t.miembro] || {}, 'g')}<h2>${h(nombreDe(t.miembro))} ya terminó: ${h(t.nombre.toLowerCase())}</h2></div>${t.prueba ? `<img class="fotazo" data-foto="${t.id}" alt="Foto de ${h(t.nombre)}">` : ''}<h3>¿Quedó bien?</h3><button class="btn grande" data-a="aprueba" data-id="${t.id}">${ico('check')}Sí, quedó bien</button><button class="btn dos grande" data-a="falta" data-id="${t.id}">Le faltó algo</button>${rev.length > 1 ? `<button class="enlace" data-a="todas">Todas quedaron bien</button>` : ''}</article>`
    : c ? `<article class="papel s-pide"><div class="fila">${cara(E.miembros[c[1].miembro] || {}, 'g')}<h2>${h(nombreDe(c[1].miembro))} ganó un premio: ${h(c[1].nombre.toLowerCase())}</h2></div><h3>¿Ya se lo diste?</h3><button class="btn grande" data-a="entrega" data-id="${c[0]}">${ico('check')}Sí, ya se lo di</button><button class="btn dos grande" data-a="luego" data-id="${c[0]}">Todavía no</button></article>`
    : ap ? `<article class="papel s-pide"><div class="fila">${cara(E.miembros[ap.miembro] || {}, 'g')}<h2>${h(nombreDe(ap.miembro))} dice que aportó ${pesos(ap.monto)} para ${h(ap.nombre.toLowerCase())}</h2></div><h3>¿Te llegó el dinero?</h3><button class="btn grande" data-a="llego" data-id="${ap.id}">${ico('check')}Sí, me llegó</button><button class="btn dos grande" data-a="nollego" data-id="${ap.id}">No me ha llegado</button><button class="enlace" data-a="luego" data-id="${ap.id}">Preguntarme después</button></article>`
    : admin() ? `<article class="papel s-pide s-bien">${ico('check')}<h2>No hay nada por revisar</h2></article>` : '';
  const sueltas = L.libres(yo(), E);
  return `<div class="sencilla">${cab}${pide}
  ${mias.length || !admin() ? `<section class="s-mias"><h2>${mias.length ? 'Te toca hoy' : 'Hoy ya no te toca nada'}</h2><div class="tareas">${mias.map(t => `<div class="papel s-tarea"><div class="fila"><span class="dib">${ico(t.icono)}</span><b class="crece">${h(t.nombre)}</b></div>${t.estado === 'corregir' ? `<p class="nota">${h(t.nota)}</p>` : ''}<button class="btn grande" data-a="haz" data-id="${t.id}">${ico(t.foto ? 'camera' : 'check')}Ya la hice</button></div>`).join('')}</div></section>` : ''}
  ${admin() || Object.keys(E.pagos || {}).length ? `<section class="s-pagos"><h2>Pagos de la casa</h2><button class="papel fila" data-a="ir" data-id="pagos"><span class="dib">${ico('hand-heart')}</span><span class="crece"><b>${Object.keys(E.pagos || {}).length ? debo.length ? `Te toca aportar ${pesos(debo.reduce((s, p) => s + p.falta, 0))}` : `Van ${pesos(L.pagosDe(esteMes(), E).reduce((s, p) => s + p.puesto, 0))} de ${pesos(L.pagosDe(esteMes(), E).reduce((s, p) => s + p.monto, 0))}` : 'Anota la luz, el internet, la comida'}</b><span class="suave">${Object.keys(E.pagos || {}).length ? 'Ver quién ha aportado' : 'Y a quién le toca cada parte'}</span></span>${ico('caret-right')}</button></section>` : ''}
  <section class="s-hoy"><h2>Así va la casa hoy</h2><div class="papel">${otros.map(([id, x]) => { const f = abiertos(id), hay = L.misTurnos(id, E).length; return `<div class="puesto">${cara(x)}<div class="crece"><b>${h(x.nombre)}</b><div class="${f.length ? '' : 'suave'}">${x.pausa ? 'En pausa' : f.length ? `Le falta ${h(f.map(t => t.nombre.toLowerCase()).join(', '))}` : hay ? 'Ya terminó' : 'Hoy no le toca nada'}</div></div>${!f.length && hay ? `<span class="punto aprobada">${ico('check')}</span>` : ''}</div>`; }).join('') || '<p>Todavía no hay nadie más.</p>'}</div></section>
  ${!admin() && sueltas.length ? `<section><h2>Para quien quiera</h2><div class="tareas">${sueltas.map(t => `<div class="papel s-tarea"><div class="fila"><span class="dib">${ico(t.icono)}</span><b class="crece">${h(t.nombre)}</b></div><button class="btn dos grande" data-a="toma" data-id="${t.id}">Yo la hago</button></div>`).join('')}</div></section>` : ''}
  ${admin() ? `<section class="pila s-manda"><button class="btn grande tinta" data-a="poner">${ico('plus')}Poner una tarea</button><button class="btn dos grande" data-a="recuerda">${ico('whatsapp-logo')}Recordarles por WhatsApp</button></section>` : ''}
  <footer class="s-pie">${admin() ? '<button class="enlace" data-a="ir" data-id="mando">Cambiar tareas, premios y personas</button><button class="enlace" data-a="ir" data-id="ajustes">Ajustes</button>' : ''}<button class="enlace" data-a="verjuego">Ver el juego</button></footer></div>`;
}

/* ---------- poner una tarea: ¿qué?, ¿quién?, ¿cuándo? ---------- */
function hojaPoner() {
  const p = ui.pt, atras = p.paso > 1 && p.paso < 4 ? `<button class="enlace" data-a="ptatras">Regresar</button>` : '', caja = (t, b) => abre(`<h2>${t}</h2><div class="pila pt">${b}</div>${atras}`);
  if (p.paso === 1) { const ya = vivas().map(([, t]) => t), l = [...ya, ...K.SUGERIDAS.filter(s => !ya.some(t => t.nombre === s.nombre))]; caja('¿Qué hay que hacer?', `<form class="fila" data-f="ptotra"><input id="pt-otra" name="nombre" maxlength="50" required placeholder="Escríbelo" aria-label="Escribe la tarea"><button class="btn">Seguir</button></form><p class="suave">O escoge una:</p>${l.map(t => `<button class="fila pt-op" data-a="ptque" data-id="${h(t.nombre)}" data-k="${h(t.icono)}" data-n="${t.pts}"><span class="dib">${ico(t.icono)}</span><b>${h(t.nombre)}</b></button>`).join('')}`); }
  if (p.paso === 2) caja('¿A quién le toca?', `${gente().map(([id, m]) => `<button class="fila pt-op" data-a="ptquien" data-id="${id}">${cara(m)}<b>${h(m.nombre)}</b></button>`).join('')}<button class="fila pt-op" data-a="ptquien" data-id="*"><span class="dib">${ico('arrows-clockwise')}</span><b>Que se turnen</b></button><button class="fila pt-op" data-a="ptquien" data-id=""><span class="dib">${ico('hands-clapping')}</span><b>Quien quiera hacerla</b></button>`);
  if (p.paso === 3) caja('¿Cuándo?', [['hoy', 'Solo hoy'], ['manana', 'Solo mañana'], ['diario', 'Todos los días']].map(([id, t]) => `<button class="fila pt-op" data-a="ptcuando" data-id="${id}"><span class="dib">${ico('calendar-dots')}</span><b>${t}</b></button>`).join('') + `<form class="pila papel" data-f="ptdias" style="background:var(--hueco)"><b>Cada semana, estos días:</b>${radios('dias', ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => [i, d, `aria-label="${L.DIAS[i]}"`]), [], 'checkbox')}<button class="btn dos">Esos días</button></form>`);
  if (p.paso === 4) abre(`<div class="s-bien">${ico('check')}<h2>Listo</h2><p>${h(p.resumen)}</p></div><button class="btn grande" data-a="cierra">Terminar</button><button class="btn dos grande" data-a="poner">Poner otra</button>`);
}
function guardaPoner(dias, fecha) {
  const p = ui.pt, todos = p.quien === '*', t = { nombre: p.nombre, icono: p.icono, pts: p.pts, foto: false, tipo: fecha ? 'una' : 'semana', dias: dias || [], desde: fecha || L.hoy(), desfase: vivas().length, modo: todos ? 'dia' : p.quien ? 'fija' : 'libre', quien: todos ? gente().map(g => g[0]) : p.quien ? [p.quien] : [] };
  const cuando = fecha ? (fecha === L.hoy() ? 'hoy' : 'mañana') : dias.length === 7 ? 'todos los días' : 'cada ' + dias.map(d => L.DIAS[d]).join(', ');
  guarda({ ops: [['set', 'tareas/' + A.nuevoId(), t]] }, () => { efecto('listo'); p.paso = 4; p.resumen = `${t.nombre}, ${cuando}. ${todos ? 'Se van a ir turnando.' : p.quien ? `Le toca a ${nombreDe(p.quien)}.` : 'La hace quien quiera.'}`; hojaPoner(); });
}

/* ---------- Mando (administración) ---------- */
const cuandoTxt = t => t.tipo === 'una' ? `Solo el ${fechaLarga(t.desde)}` : t.dias.length === 7 ? 'Todos los días' : t.dias.map(d => L.DIAS[d].slice(0, 3)).join(', ');
const quienTxt = t => t.modo === 'libre' ? 'Libre, quien la tome' : t.modo === 'fija' ? nombreDe(t.quien[0]) : `${t.quien.filter(q => e().miembros[q]).map(nombreDe).join(', ')}, ${t.modo === 'dia' ? 'se turnan cada vez' : 'se turnan por semana'}`;
const vivas = () => Object.entries(e().tareas).filter(([, t]) => !t.archivada && !(t.tipo === 'una' && t.desde < L.masDias(L.hoy(), -7)));
function vMando() {
  const E = e(), rev = porRevisar(), ped = pedidos(), T = vivas();
  const guia = T.length && Object.keys(E.miembros).length > 1 ? '' : `<div class="papel pila" style="margin-bottom:18px"><h2>Tres pasos y arrancan</h2>${[[Object.keys(E.miembros).length > 1, 'Agrega a tu familia', 'familia'], [T.length, 'Elige las tareas de la casa', 'tareas'], [false, 'Manda la invitación por WhatsApp', 'familia']].map(([si, t, a]) => `<button class="fila" style="min-height:44px;text-align:left" data-a="mando" data-id="${a}"><span class="punto ${si ? 'aprobada' : ''}">${si ? ico('check') : ''}</span><b class="crece">${t}</b>${ico('caret-right')}</button>`).join('')}</div>`;
  const cont = { revisar: () => `${porConfirmar().length ? `<button class="cinta" data-a="mando" data-id="pagos">${ico('hand-heart')}<span class="crece"><b>${plural(porConfirmar().length, 'aporte por confirmar', 'aportes por confirmar')}</b>Dicen que ya pusieron su parte</span>${ico('caret-right')}</button>` : ''}<section style="margin-top:18px"><header><h2>${rev.length ? `${rev.length} por revisar` : 'Todo revisado'}</h2>${rev.length > 1 ? `<button class="btn mini" data-a="todas">${ico('check')}Aprobar todas</button>` : ''}</header><div class="logros">${rev.map(t => `<article class="papel pila"><div class="fila">${cara(E.miembros[t.miembro] || {}, 'g')}<div class="crece"><b>${h(t.nombre)}</b><div class="chico suave">${h(nombreDe(t.miembro))}, ${new Date(t.hecha).toLocaleString('es-MX', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</div></div><span class="pts">${mon('+' + t.gano)}</span></div>${t.prueba ? `<img class="fotazo" data-foto="${t.id}" alt="Foto de ${h(t.nombre)}">` : ''}<div class="fila"><button class="btn dos mini crece" data-a="falta" data-id="${t.id}">Le falta algo</button><button class="btn mini crece" data-a="aprueba" data-id="${t.id}">Aprobar</button></div></article>`).join('') || '<div class="papel vacio"><p class="suave">Cuando alguien termine una tarea, aparece aquí para que la apruebes.</p></div>'}</div></section>
    ${ped.length ? `<section><header><h2>Premios por entregar</h2></header><div class="logros">${ped.map(([id, c]) => `<div class="papel pila"><div class="premio">${cara(E.miembros[c.miembro] || {})}<div class="crece"><b>${h(c.nombre)}</b><div class="chico suave">${h(nombreDe(c.miembro))}, ${c.precio} monedas</div></div></div><div class="fila"><button class="btn dos mini crece" data-a="devuelve" data-id="${id}">Devolver monedas</button><button class="btn mini crece" data-a="entrega" data-id="${id}">Entregado</button></div></div>`).join('')}</div></section>` : ''}
    <section><button class="btn tinta ancho" data-a="recuerda">${ico('whatsapp-logo')}Mandar pendientes de hoy por WhatsApp</button></section>`,
  tareas: () => { const c = L.carga(E), mx = Math.max(1, ...Object.values(c)); return `<section style="margin-top:18px"><header><h2>Tareas</h2><button class="btn mini" data-a="tarea">${ico('plus')}Nueva</button></header>${T.length < 4 ? `<button class="cinta" style="margin-bottom:12px" data-a="sugiere">${ico('sparkle')}<span class="crece"><b>Elegir de la lista</b>Tareas comunes, repartidas parejo</span>${ico('caret-right')}</button>` : ''}<div class="logros">${T.map(([id, t]) => `<button class="papel premio" style="text-align:left" data-a="tarea" data-id="${id}"><span class="dib">${ico(t.icono)}</span><span class="crece"><b>${h(t.nombre)}</b><span class="chico suave" style="display:block">${cuandoTxt(t)}<br>${h(quienTxt(t))}</span></span><span class="pts">${mon(t.pts)}</span></button>`).join('')}</div>${T.length >= 4 ? '<p style="margin-top:12px"><button class="btn dos" data-a="sugiere">Agregar más de la lista</button></p>' : ''}</section>
    ${T.length ? `<section><header><h2>¿Está parejo?</h2><span class="suave chico">Monedas repartidas esta semana</span></header><div class="papel pila">${Object.entries(E.miembros).map(([id, m]) => `<div class="carga"><span>${h(m.nombre)}</span><div class="barra"><i style="width:${c[id] / mx * 100}%"></i></div><span>${c[id]}</span></div>`).join('')}</div></section>` : ''}`; },
  pagos: () => vPagos(),
  premios: () => `<section style="margin-top:18px"><header><h2>Premios</h2><button class="btn mini" data-a="premio">${ico('plus')}Nuevo</button></header><div class="logros">${Object.entries(E.premios).map(([id, p]) => `<button class="papel premio" style="text-align:left" data-a="premio" data-id="${id}"><span class="dib">${ico(p.icono)}</span><b class="crece">${h(p.nombre)}</b><span class="pts">${mon(p.precio)}</span></button>`).join('') || `<button class="cinta" data-a="premiosug">${ico('gift')}<span class="crece"><b>Elegir de la lista</b>Marca los que quieras y ponles precio</span></button>`}</div>${Object.keys(E.premios).length ? '<p style="margin-top:12px"><button class="btn dos" data-a="premiosug">Agregar más de la lista</button></p>' : ''}</section>
    <section><header><h2>La semana</h2></header><form class="papel pila" data-f="semana"><label>Premio para quien gane<input id="premio-semana" name="premio" maxlength="60" value="${h(E.familia.premio)}" placeholder="Elegir la cena del viernes"></label><label>Meta entre todos (monedas)<input id="meta-pts" name="pts" type="number" inputmode="numeric" min="50" max="20000" value="${E.familia.meta?.pts || 500}"></label><p class="chico suave">Esta semana las tareas suman ${Object.values(L.carga(E)).reduce((a, b) => a + b, 0)}.</p><label>Si la logran<input id="meta-premio" name="logro" maxlength="60" value="${h(E.familia.meta?.premio)}" placeholder="Tarde de cine"></label><button class="btn">Guardar</button></form></section>`,
  familia: () => `<section style="margin-top:18px"><header><h2>Familia</h2><button class="btn mini" data-a="persona">${ico('plus')}Agregar</button></header><div class="logros">${Object.entries(E.miembros).sort((a, b) => a[1].orden - b[1].orden).map(([id, m]) => `<button class="papel premio" style="text-align:left" data-a="persona" data-id="${id}">${cara(m)}<span class="crece"><b>${h(m.nombre)}</b><span class="chico suave" style="display:block">${m.admin ? 'Administra' : m.conPin ? 'Ya entró' : 'Falta que entre'}${m.pausa ? ', en pausa' : ''}</span></span>${ico('pencil-simple')}</button>`).join('')}</div></section>
    <section><div class="papel pila" style="text-align:center"><h3>Código de la casa</h3><p class="gordo" style="font-size:36px;letter-spacing:.06em">${h(E.familia.codigo)}</p><button class="btn" data-a="invita">${ico('whatsapp-logo')}Invitar por WhatsApp</button></div></section>` };
  return `<div class="tira" style="margin:0 -3px 14px">${ops([['revisar', 'Revisar'], ['tareas', 'Tareas'], ['pagos', 'Pagos'], ['premios', 'Premios'], ['familia', 'Familia']], ui.mando, 'mando')}</div>${guia}${cont[ui.mando]()}`;
}

/* ---------- entrar ---------- */
const enlace = c => location.href.split('#')[0] + '#casa-' + c;
const esIOS = /iPhone|iPad/.test(navigator.userAgent), instalada = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
function puerta() {
  const callar = `${MAESTRO ? botonPoder() : ''}<button class="red callar" data-a="silencio" aria-label="${suenaAlgo() ? 'Silenciar' : 'Activar sonido'}">${ico(suenaAlgo() ? 'speaker-high' : 'speaker-slash')}</button>`;
  if (!ui.toco) return `<button class="lleva entrada" data-a="empieza"><span class="logo">Brillo</span><span class="escena"><span class="hueco">${vit && !vit.muerta ? '' : ico('sparkle')}</span></span><span class="btn grande">Toca para empezar</span></button>`;
  const cod = /^#casa-([A-Z0-9]{8})$/.exec(location.hash)?.[1];
  if (ui.puerta === 'crear') return `${callar}<form class="lleva" data-f="crea"><h1>Tu casa</h1><p>Quien crea la casa la administra: reparte tareas, las aprueba y elige los premios.</p><label>Nombre de la casa<input id="c-casa" name="casa" required maxlength="40" placeholder="La casa"></label><label>¿Cómo te dicen?<input id="c-nombre" name="nombre" required maxlength="20" placeholder="Mamá"></label><label>PIN de 4 a 6 números<input id="c-pin" class="pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,6}" required autocomplete="new-password"></label><button class="btn">Crear la casa</button><button type="button" class="btn dos" data-a="puerta">Volver</button></form>`;
  if (casaHallada) return `${callar}<div class="lleva"><h1>${h(casaHallada.nombre)}</h1><h2>¿Quién eres?</h2><div class="pila">${Object.entries(casaHallada.miembros).sort((a, b) => a[1].orden - b[1].orden).map(([id, m]) => `<button class="papel premio" data-a="perfil" data-id="${id}">${cara(m, 'g')}<b class="crece" style="text-align:left;font-size:20px">${h(m.nombre)}</b>${ico('caret-right')}</button>`).join('')}</div><button class="btn dos" data-a="puerta">Es otra casa</button></div>`;
  return `${callar}<div class="lleva"><div class="escena" style="height:min(42vh,340px)"><div class="hueco">${vit && !vit.muerta ? '' : ico('sparkle')}</div></div><h1>Tu casa, en modo juego</h1>
  ${cod && esIOS && !instalada ? `<p class="papel">En iPhone, primero toca Compartir y “Agregar a inicio”. Abre Brillo desde ahí y escribe el código <b>${cod}</b>.</p>` : ''}
  <form class="pila" data-f="codigo"><label>Código de tu casa<input id="codigo" name="codigo" required maxlength="8" minlength="8" autocapitalize="characters" autocomplete="off" value="${cod || ''}" placeholder="8 letras y números"></label><button class="btn">Entrar</button></form><button class="btn dos" data-a="puerta" data-id="crear">Crear la casa</button></div>`;
}

/* ---------- taller: armar la figura ---------- */
const SECC = [['especie', 'Personaje'], ['color', 'Color'], ['piel', 'Piel'], ['peinado', 'Fleco'], ['pelo', 'Pelo'], ['ojos', 'Ojos'], ['boca', 'Boca']];
const opciones = () => { const s = boceto.seccion, punto = (id, c, n) => `<button class="color" style="background:${c}" data-a="pon" data-id="${id}" aria-label="${n}" aria-pressed="${String(boceto[s]) === String(id)}"></button>`; return { color: () => Object.entries(K.COLORES).map(([k, c]) => punto(k, c, k)), pelo: () => Object.entries(K.PELOS).map(([k, c]) => punto(k, c, k)), piel: () => K.PIELES.map((c, i) => punto(i, c, 'Tono ' + (i + 1))), especie: () => [ops(K.ESPECIES, boceto.especie, 'pon')], peinado: () => [ops(K.PEINADOS, boceto.peinado, 'pon')], ojos: () => [ops(K.OJOS, boceto.ojos, 'pon')], boca: () => [ops(K.BOCAS, boceto.boca, 'pon')] }[s]().join(''); };
const controles = () => `<div class="tira">${ops(SECC, boceto.seccion, 'secc')}</div><div class="fila" style="flex-wrap:wrap;min-height:104px;align-content:start">${opciones()}</div>`;
const taller = () => { if (boceto.nuevo) dice('figura'); return `<div class="lleva" style="padding-top:0;gap:16px"><h1>Arma tu figura</h1><div class="escena" style="height:min(46vh,400px)"><div class="hueco"></div></div><div id="controles" class="pila">${controles()}</div><div class="fila"><button class="btn dos" data-a="azar">${ico('dice-five')}Al azar</button><button class="btn crece" data-a="figlista">${boceto.nuevo ? 'Quiero esta' : 'Guardar'}</button></div></div>`; };
const refresca = () => { document.documentElement.style.setProperty('--tono', tonoDe(boceto.color)); const t = $('#controles .tira'), x = t?.scrollLeft; $('#controles').innerHTML = controles(); $('#controles .tira').scrollLeft = x || 0; if (vit && !vit.muerta) { vit.pon(boceto, boceto.nuevo ? 0 : etapa(mio()), {}); vit.festeja(.5); } };

/* ---------- celebraciones ---------- */
function celebra(html, foto = true) { cierra(); fiesta.innerHTML = `<div class="fiesta">${html}</div>`; if (!fiesta.open) fiesta.showModal(); if (foto) pinta3D($('.hueco', fiesta), figDe(mio()), etapa(mio()), usaDe(mio())); }
function revisaNivel() {
  if (!e() || !mio()?.figura || fiesta.open || hoja.open || juego.open || boceto || !guia.hidden) return;
  const m = mio(), n = L.nivelDe(m.xp).n; if (n <= (m.visto || 1)) return;
  const a = L.etapaDe(m.visto || 1), b = L.etapaDe(n);
  S.guarda({ ops: [['update', 'miembros/' + yo(), { visto: n }]] }); if (simple()) return; // sin interrupciones en la vista sencilla
  celebra(`<div><h1>${b > a ? `Acabado ${L.ETAPAS[b].nombre.toLowerCase()}` : 'Subiste de nivel'}</h1><p>${b > a ? L.ETAPAS[b].dice : 'Y te toca una caja'}</p></div><div class="hueco"></div><div class="pila"><p class="enorme" style="font-size:64px">Nivel ${n}</p><button class="btn ancho" data-a="caja">${ico('gift')}Abrir mi caja sorpresa</button><button class="btn dos" data-a="finfiesta">Después</button></div>`);
  vit?.festeja?.(2.4); efecto('sube'); voz('nivel'); confeti(150);
}
function recap(i = 0) {
  const pas = L.masDias(L.lunes(L.hoy()), -7), r = L.resumen(e(), pas), g = r.pos[0], yoP = r.pos.findIndex(x => x.id === yo()), m = r.pos[yoP];
  const S4 = [`<div><h1>La semana de ${h(e().familia.nombre)}</h1></div><div style="align-self:center"><p class="enorme">${r.total}</p><h2>tareas completadas entre todos</h2></div>`,
    ...(r.top ? [`<div><h1>La más repetida</h1></div><div style="align-self:center;display:grid;justify-items:center;gap:18px"><span class="dib" style="width:170px;height:170px;border-radius:50px;background:var(--mant);color:#3d0a1e">${ico(r.top.icono).replace('class="ico ', 'style="width:100px;height:100px" class="ico ')}</span><h2>${h(r.top.nombre)}</h2><p>${plural(r.top.n, 'vez', 'veces')} en siete días</p></div>`] : []),
    `<div><h1>${yoP === 0 && m.pts ? 'Y ganaste tú' : 'Tu semana'}</h1></div><div style="align-self:center"><p class="enorme">${m.pts}</p><h2>monedas en ${plural(m.n, 'tarea', 'tareas')}</h2><p style="margin-top:10px">Quedaste en el lugar ${yoP + 1} de ${r.pos.length}</p></div>`,
    ...(g?.pts ? [`<div><h1>${h(g.nombre)} se lleva la corona</h1><p>${g.pts} monedas</p></div><div class="foto">${img({ ...g, usa: { ...g.usa, cabeza: 'corona' } }, '', false)}</div>`] : [])];
  const fin = i >= S4.length - 1;
  celebra(`<div><div class="pasos">${S4.map((_, j) => `<i class="${j <= i ? 'si' : ''}"></i>`).join('')}</div></div><div class="fiesta" style="min-height:0;width:100%;grid-template-rows:auto 1fr">${S4[i]}</div><button class="btn ancho" data-a="${fin ? 'finrecap' : 'recap'}" data-id="${i + 1}">${fin ? 'Empezar la semana' : 'Siguiente'}</button>`, false);
  if (fin) { confeti(120); efecto('sube'); } else efecto('toca');
}

/* ---------- foto comprimida ---------- */
async function reduce(archivo) {
  const u = URL.createObjectURL(archivo); try { const im = new Image(); im.src = u; await im.decode(); let k = Math.min(1, 1000 / Math.max(im.width, im.height)), q = .7, s;
    do { const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); s = c.toDataURL('image/jpeg', q); k *= .8; q -= .06; } while (s.length > 260000 && k > .1); return s; } finally { URL.revokeObjectURL(u); }
}
async function completa(t, foto) {
  const jefa = admin();
  if (await guarda(A.hacer(t, e(), yo(), foto))) {
    cierra(); vit?.festeja?.(1.8); hogar?.festeja?.(1.8); efecto('listo'); if (!abiertos(yo()).length && !simple()) voz('listo'); confeti(70, .35); navigator.vibrate?.(30);
    if (jefa) { di('¡Hecha!'); setTimeout(revisaNivel, 900); } else di('¡Hecha! Las monedas caen cuando la aprueben.', 'Deshacer', () => e().turnos[t.id]?.estado === 'hecha' ? guarda(A.deshacer({ id: t.id, prueba: !!foto })) : di('Ya la aprobaron'));
  }
}
function comparte(titulo, txt) { abre(`<h2>${titulo}</h2><p style="white-space:pre-wrap;overflow-wrap:anywhere" class="papel" id="texto">${h(txt)}</p><div class="fila"><button class="btn dos crece" data-a="copia">${ico('copy')}Copiar</button><a class="btn crece" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">${ico('whatsapp-logo')}WhatsApp</a></div>`); }

/* ---------- formularios de administración ---------- */
const radios = (n, lista, sel, tipo = 'radio') => `<div class="elige">${lista.map(([v, t, x]) => `<label><input type="${tipo}" name="${n}" value="${h(v)}" ${(Array.isArray(sel) ? sel.map(String).includes(String(v)) : String(sel) === String(v)) ? 'checked' : ''} ${x || ''}><span>${t}</span></label>`).join('')}</div>`;
/** Renglón con casilla: vacía o con palomita, para que no quede duda de qué está elegido. */
const marca = (n, v, i, t, sub = '', si = false) => `<label class="marca"><input type="checkbox" name="${n}" value="${h(v)}" ${si ? 'checked' : ''}><span class="m-caja">${ico('check')}</span>${i}<span class="crece"><b>${h(t)}</b>${sub ? `<span class="chico suave">${sub}</span>` : ''}</span></label>`;
/** El botón dice cuántas van; sin nada elegido no se puede tocar. */
const cuenta = () => { for (const b of $$('[data-cuenta]', hoja)) { const [n, una, varias] = b.dataset.cuenta.split('|'), x = $$(`[name=${n}]:checked`, hoja).length; b.disabled = !x; b.textContent = x === 1 ? una : x ? varias.replace('#', x) : 'Marca al menos una'; } };
const gente = () => Object.entries(e().miembros).sort((a, b) => a[1].orden - b[1].orden);
function hojaTarea(id) {
  const t = e().tareas[id] || { nombre: '', icono: 'sparkle', pts: 20, dias: [0, 1, 2, 3, 4, 5, 6], tipo: 'semana', modo: 'dia', quien: gente().map(g => g[0]), foto: false };
  abre(`<h2>${id ? 'Editar tarea' : 'Tarea nueva'}</h2><form class="pila" style="gap:20px" data-f="tarea" data-id="${id || ''}"><label>¿Qué hay que hacer?<input id="t-nombre" name="nombre" required maxlength="50" value="${h(t.nombre)}" placeholder="Lavar los platos"></label>
  <fieldset><legend>Dibujo</legend>${radios('icono', K.ICONOS_TAREA.map(i => [i, ico(i)]), t.icono)}</fieldset>
  <fieldset><legend>¿Qué tan pesada es?</legend>${radios('pts', K.ESFUERZO.map(([p, n, s]) => [p, `<b>${n}</b> <small>${p} monedas</small>`]), t.pts)}</fieldset>
  <fieldset><legend>¿A quién le toca?</legend>${radios('modo', [['dia', 'Se turnan cada vez'], ['semana', 'Se turnan por semana'], ['fija', 'Siempre la misma persona'], ['libre', 'Libre']], t.modo)}<div data-si="modo:dia,semana,fija">${radios('quien', gente().map(([g, m]) => [g, h(m.nombre)]), t.quien, 'checkbox')}</div></fieldset>
  <fieldset><legend>¿Cuándo?</legend>${radios('tipo', [['semana', 'Cada semana'], ['una', 'Una sola vez']], t.tipo)}<div data-si="tipo:semana">${radios('dias', ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => [i, d, `aria-label="${L.DIAS[i]}"`]), t.dias, 'checkbox')}</div><div data-si="tipo:una"><input id="t-fecha" type="date" name="fecha" aria-label="Fecha" min="${L.hoy()}" value="${t.tipo === 'una' ? t.desde : L.hoy()}"></div></fieldset>
  <div class="elige"><label><input type="checkbox" name="foto" ${t.foto ? 'checked' : ''}><span>${ico('camera')}Pedir foto al terminar</span></label></div>
  <button class="btn">Guardar</button>${id ? `<button type="button" class="btn dos" data-a="archiva" data-id="${id}">${ico('trash')}Quitar tarea</button>` : ''}</form>`); condiciona();
}
const condiciona = () => $$('[data-si]', hoja).forEach(d => { const [n, v] = d.dataset.si.split(':'); d.hidden = !v.split(',').includes($(`[name=${n}]:checked`, hoja)?.value); });
hoja.addEventListener('input', ev => { if (ev.target.name?.startsWith('parte-')) { const c = $(`[name=quien][value="${ev.target.name.slice(6)}"]`, hoja); if (c) c.checked = +ev.target.value > 0; } reparto(); });
hoja.addEventListener('change', ev => { if (ev.target.type === 'checkbox') efecto('carta', ev.target.checked ? 1.2 : .9); condiciona(); cuenta(); reparto(); if (ev.target.name === 'modo' && ev.target.value === 'fija') $$('[name=quien]:checked', hoja).slice(1).forEach(x => x.checked = false); if (ev.target.name === 'quien' && $('[name=modo]:checked', hoja)?.value === 'fija' && ev.target.checked) $$('[name=quien]', hoja).forEach(x => x.checked = x === ev.target); });

/* ---------- lo que pasa al tocar la casa ---------- */
const FLOJO = ['Me siento mal. Es huevonitis.', 'No me puedo parar. Ayúdame cumpliendo.', 'Achú. Ya no quiero faltar.'];
function habla(txt) { const g = $('.globo', vista); if (!g) return; g.textContent = txt; g.hidden = false; clearTimeout(tGlobo); tGlobo = setTimeout(() => g.hidden = true, 3400); }
const aMercado = k => { ui.para = k; ui.tipo = k.split('_')[1]; efecto('abre'); location.hash = 'mercado'; setTimeout(() => $('.m-nuevo', vista)?.scrollIntoView({ block: 'start' }), 420); };
function flota(t, x, z) { const [a, b] = hogar.pixel(x, .7, z), el = document.createElement('b'); el.className = 'flota'; el.innerHTML = t; el.style.left = a + 'px'; el.style.top = b + 'px'; hogar.lienzo.parentNode?.append(el); setTimeout(() => el.remove(), 1000); }
function tocaCasa(t) {
  if (!guia.hidden) return; const c = mio().casa, mal = malDe(mio()), v = ui.visita;
  if (t.q === 'yo') { efecto(mal && !v ? 'estornudo' : 'toca', 1.2); const n = abiertos(yo()).length, x = v ? ['Pásale, estás en tu casa.', '¿A poco no quedó bonita?'] : mal ? FLOJO : L.misTurnos(yo(), e()).length ? n ? FRASES.falta(n) : FRASES.listo : FRASES.cero; if (!mal) hogar.festeja(1); return habla(x[Math.floor(Math.random() * x.length)]); }
  if (v) return; if (t.q === 'hueco') return aMercado(t.k);
  if (t.q === 'mueble') { const x = K.MUEBLES[c.pon[t.k].m]; efecto('toca'); return abre(`<h2>${h(x.nombre)}</h2><img class="mueble-g" src="${mueb(c.pon[t.k].m)}" alt=""><p class="suave">${K.GAMA[x.n]}. Da ${x.encanto} de encanto.</p>${x.n < 3 ? `<button class="btn grande" data-a="cambialo" data-id="${t.k}">Cambiarlo por algo mejor</button>` : ''}`); }
  if (mal > 1) { efecto('estornudo'); voz('cama'); return habla('Primero me tengo que curar. Haz tus tareas de hoy.'); }
  if (t.q === 'mugre') return hogar.limpia(t, () => { const m = c0().mugre.find(x => x.i === t.i); if (!m) return; const r = A.limpiar(t.i, e(), yo()); recuerdaMonedas(r.da); guarda(r); efecto('limpio', 1 + Math.random() * .15); if (r.da) setTimeout(() => efecto('moneda'), 130); flota(r.da ? mon('+' + r.da) : 'Limpio', t.x, t.z); if (!r.da && !ui.avisado) { ui.avisado = 1; di('Por hoy ya no hay más monedas aquí. Las tareas de verdad pagan más.'); } });
  if (t.q === 'costra') return juegaCasa('combina', { mugre: t.i }); if (t.q === 'fuga') return juegaCasa('fuga', { cuarto: ui.cuarto });
  if (t.q === 'roto') { const x = K.MUEBLES[c.pon[t.k].m]; efecto('toca'); abre(`<h2>Se descompuso: ${h(x.nombre.toLowerCase())}</h2><img class="mueble-g" src="${mueb(c.pon[t.k].m)}" alt=""><button class="btn grande" data-a="arreglo" data-id="${t.k}">Repararlo</button><button class="btn dos grande" data-a="cambialo" data-id="${t.k}">Comprar otro</button>`); }
}
const c0 = () => mio().casa;
/** Abre un juego. Los que salen de la casa llevan qué se limpia o se arregla al ganar. */
function juegaCasa(id, x = {}) {
  const cosas = Object.keys(K.COSAS).filter(k => K.COSAS[k].lugar !== 'fondo').map(k => ({ nombre: K.COSAS[k].nombre, img: F3?.retratoCosa(k) })), lleno = () => L.ganadoJuego(yo(), e()) >= L.topeJuego(yo(), e()), visto = local.lee('vio-' + id); if (hogar) hogar.cola.length = 0; talla(false);
  abreJuego(id, { dlg: juego, h, cosas, sabe: !!visto && (K.JUEGOS[id].casa || id === 'combina'), nivel: c0()?.reto || 1, cosa: x.k && { img: mueb(c0().pon[x.k].m) }, gente: gente().map(([, m]) => ({ nombre: m.nombre, img: F3?.retrato(figDe(m), etapa(m), usaDe(m)), tono: tono(m) })), yo: F3?.retrato(figDe(mio()), etapa(mio()), { ...usaDe(mio()), mano: null }, false), record: e().jugadas?.[yo()]?.records?.[id],
    tabla: () => marcas(id).slice(0, 5).map((x, i) => `<div class="puesto"><b>${i + 1}</b>${cara(x)}<strong class="crece">${h(x.nombre)}</strong><span>${x.r}</span></div>`).join(''),
    async alFin(p) { const antes = lleno(), r = id === 'combina' ? A.pasarReto(p, x.mugre, e(), yo()) : id === 'fuga' ? A.taparFuga(x.cuarto, e(), yo()) : id === 'arregla' ? A.arreglar(x.k, e(), yo()) : A.jugar(id, p, p ? K.JUEGOS[id].premio(p) : 0, e(), yo()); x.mugre = null; recuerdaMonedas(r.da); await guarda(r); if (r.record || K.JUEGOS[id].casa || id === 'combina') confeti(90); hogar?.festeja?.(2.5); const tope = L.topeJuego(yo(), e()); return { ...r, tope: antes && tope >= L.TOPE_JUEGO, queda: Math.max(0, tope - L.ganadoJuego(yo(), e())) }; } });
  local.pon('vio-' + id, 1);
}
/** Una vez al día cuenta cómo sigue el personaje: si cayó, si empeoró o si ya se curó. */
function avisaSalud() {
  if (simple() || ui.app || fiesta.open || juego.open || !guia.hidden) return; const n = L.salud(yo(), e()).n, k = 'salud-' + yo(), [f, a] = (local.lee(k) || '-|0').split('|'); if (f === L.hoy() && +a === n) return; local.pon(k, `${L.hoy()}|${n}`);
  if (n) { efecto('estornudo'); setTimeout(() => voz(n > 1 ? 'cama' : 'enferma'), 700); } else if (+a) { voz('sana'); hogar?.festeja?.(3); confeti(80); habla('¡Ya me siento mejor!'); }
}

/* ---------- botones ---------- */
const H = {
  cierra, finfiesta: () => fiesta.close(),
  soy: d => { boceto = null; document.activeElement?.blur(); ui = { ...ui, app: '', luego: {}, pista: '', visita: null, tel: false }; if (location.hash) history.replaceState(null, '', location.pathname + location.search); S.soy(d.id); setTimeout(revisaNivel, 500); }, reinicia: () => { S.reinicia(); di('Demo reiniciada'); },
  ir: d => { efecto('abre'); calla(); if (d.id === 'pagos' && !local.lee('oyo-pagos')) { local.pon('oyo-pagos', 1); voz('pagos'); } ui.para = null; location.hash = d.id; }, inicio: () => { efecto('toca', .85); ui.tel = false; location.hash = 'inicio'; },
  empieza: () => { ui.toco = true; efecto('abre'); voz('hola'); pantalla = ''; document.activeElement?.blur(); pinta(); },
  jefasig: () => { if ((ui.jefa || 0) >= JEFA.length - 1) return H.jefafin(); ui.jefa = (ui.jefa || 0) + 1; efecto('abre'); pinta(); }, jefaatras: () => { ui.jefa--; delete dijo[vozJefa(ui.jefa)]; pinta(); }, jefafin: () => { calla(); guarda({ ops: [['update', 'miembros/' + yo(), { 'tutor.jefa': true }]] }, () => efecto('listo')); },
  tel: () => { ui.tel = !ui.tel; efecto('abre', ui.tel ? 1 : .85); pinta(); }, cuarto: d => { ui.cuarto = d.id; efecto('toca', 1.1); pinta(); },
  visita: d => { ui.visita = d.id; ui.cuarto = null; ui.tel = false; efecto('abre'); location.hash = 'inicio'; pinta(); }, micasa: () => { ui.visita = null; ui.cuarto = null; ui.tel = false; if (ui.app) location.hash = 'inicio'; else pinta(); },
  tipo: d => { ui.tipo = d.id; pinta(); }, mueble: d => hojaMueble(d.id, K.MUEBLES[d.id].precio, false, null), verusado: d => { const o = C.ofertas(mio().casa, L.hoy(), yo())[d.id]; hojaMueble(o.m, precioDe(o), o.roto, o.i); },
  regatea(d) { const o = C.ofertas(mio().casa, L.hoy(), yo())[d.id]; ponHoy('regateo', o.i, 1); efecto(o.cede ? 'moneda' : 'lodo'); di(o.cede ? `${o.vende}: “Ándale pues, te bajo ${o.cede}”` : `${o.vende}: “Uy no, ya está muy barato”`); pinta(); },
  llevar() { const { id, precio, roto, usado, k } = ui.compra, q = k.split('_')[0]; guarda(A.amueblar(id, k, precio, roto, e(), yo()), () => { if (usado !== null) ponHoy('compre', usado, 1); cierra(); ui.para = null; ui.cuarto = q; ui.tel = false; efecto('moneda'); setTimeout(() => efecto('caja'), 250); location.hash = 'inicio'; hogar?.festeja?.(1.8); di(roto ? 'Llegó roto. Tócalo para repararlo' : `${K.MUEBLES[id].nombre}, en su lugar`); }); },
  pinta(d) { const c = mio().casa, l = d.k === 'pared' ? K.PAREDES : K.PISOS, sel = c.tinta?.[`${ui.cuarto}_${d.k}`] || (d.k === 'pared' ? 'crema' : 'cemento'), p = l[d.id][2]; if (sel === d.id) return; if (p > mio().monedas) return di(`Te faltan ${p - mio().monedas} monedas`); abre(`<h2>${d.k === 'pared' ? 'Pintar de' : 'Poner piso'} ${l[d.id][0].toLowerCase()}</h2><p>En ${h(C.planoDe(c)[ui.cuarto].nombre)}. ${p ? `Cuesta ${p} monedas y te quedan ${mio().monedas - p}.` : 'Es gratis.'}</p><button class="btn grande" data-a="pintaya" data-id="${d.id}" data-k="${d.k}">${p ? `Pagar ${p}` : 'Cambiarlo'}</button>`); },
  pintaya(d) { guarda(A.pintar(ui.cuarto, d.k, d.id, e(), yo()), () => { cierra(); efecto('limpio'); if (innerWidth < 860) { ui.tel = false; location.hash = 'inicio'; } }); },
  mudate() { const a = C.mudanza(mio().casa, mio().monedas); guarda(A.mudar(e(), yo()), () => { ui.cuarto = null; ui.tel = false; location.hash = 'inicio'; efecto('sube'); voz('mudanza'); confeti(200); hogar?.festeja?.(4); di(`${a.nombre} nueva. ¡Felicidades!`); }); },
  arreglo: d => { cierra(); juegaCasa('arregla', { k: d.id }); }, cambialo: d => { cierra(); aMercado(d.id); },
  gusto: d => { cambiaGusto(d.id); efecto('toca'); pinta(); }, silencio: () => { const si = suenaAlgo(); for (const k of ['musica', 'efectos', 'voz']) cambiaGusto(k, !si); efecto('toca'); pantalla = pantalla === 'puerta' ? '' : pantalla; pinta(); },
  sencillo: () => guarda({ ops: [['update', 'miembros/' + yo(), { sencillo: !simple() }]] }, () => { pinta(); di(simple() ? 'Vista sencilla activada' : 'Vista de juego activada'); }),
  verjuego: () => guarda({ ops: [['update', 'miembros/' + yo(), { sencillo: false }]] }, () => { efecto('abre'); pinta(); di('Para volver: Ajustes, Vista sencilla'); setTimeout(empiezaGuia, 900); }),
  tutor: () => { if (admin() && simple()) { ui.jefa = 0; for (const k in dijo) delete dijo[k]; return guarda({ ops: [['update', 'miembros/' + yo(), { 'tutor.jefa': false }]] }, () => { if (ui.app) location.hash = 'inicio'; }); } ui.tel = false; if (ui.app) location.hash = 'inicio'; setTimeout(() => empiezaGuia(true), 450); }, guiasig: () => pasoGuia(1), guiafin: () => finGuia(),
  luego: d => { (ui.luego ??= {})[d.id] = 1; pinta(); }, todos: () => { ui.todos = true; pinta(); }, noson: () => { ui.todos = false; pinta(); }, yainvite: () => { local.pon('invito', 1); pinta(); setTimeout(empiezaGuia, 600); },
  ahorra: d => guarda({ ops: [['update', 'miembros/' + yo(), { ahorro: d.id || null }]] }, () => { cierra(); efecto('moneda'); di(d.id ? 'Listo, tu Banco te dirá cuánto te falta' : 'Meta quitada'); }),
  poner: () => { ui.pt = { paso: 1 }; hojaPoner(); }, ptatras: () => { ui.pt.paso--; hojaPoner(); },
  ptque: d => { Object.assign(ui.pt, { paso: 2, nombre: d.id, icono: d.k, pts: +d.n }); hojaPoner(); }, ptquien: d => { Object.assign(ui.pt, { paso: 3, quien: d.id }); hojaPoner(); },
  ptcuando: d => d.id === 'diario' ? guardaPoner([0, 1, 2, 3, 4, 5, 6]) : guardaPoner(null, L.masDias(L.hoy(), d.id === 'hoy' ? 0 : 1)),
  juega: d => juegaCasa(d.id),
  haz(d) { const t = busca(d.id); if (!t.foto) return completa(t); H.detalle(d); },
  deshaz(d) { guarda(A.deshacer(busca(d.id)), () => di('Regresó a pendientes')); },
  detalle(d) {
    const t = busca(d.id), m = t.miembro && e().miembros[t.miembro], pend = t.estado === 'pendiente' || t.estado === 'corregir', mia = t.miembro === yo();
    abre(`<h2>${h(t.nombre)}</h2><div class="premio"><span class="dib">${ico(t.icono)}</span><div class="crece"><b class="pts">${mon('+' + (t.gano && !pend ? t.gano : L.valor(t)))}</b><div class="suave">${m ? h(m.nombre) : 'Libre'}, ${{ pendiente: 'pendiente', corregir: 'falta un detalle', hecha: 'esperando revisión', aprobada: 'aprobada' }[t.estado]}</div></div></div>${t.estado === 'corregir' ? `<p class="nota">${h(t.nota)}</p>` : ''}
    ${mia && pend ? `<label class="btn ${t.foto ? '' : 'dos'}">${ico('camera')}${t.foto ? 'Tomar foto y terminar' : 'Terminar con foto'}<input type="file" id="foto" accept="image/*" capture="environment" data-foto-de="${t.id}" hidden></label>${t.foto ? '' : `<button class="btn" data-a="haz" data-id="${t.id}">${ico('check')}Ya la hice</button>`}${t.tarde ? '' : `<button class="btn dos" data-a="ofrece" data-id="${t.id}">${ico('arrows-clockwise')}${t.ofrecida ? 'Ya no quiero cambiarla' : 'Pedir cambio'}</button>`}` : ''}
    ${mia && t.estado === 'hecha' ? `<button class="btn dos" data-a="deshaz2" data-id="${t.id}">Deshacer</button>` : ''}
    ${admin() && pend ? `<fieldset><legend>Pasársela a</legend><div class="elige">${gente().filter(g => g[0] !== t.miembro).map(([g, x]) => `<button class="op" data-a="pasa" data-id="${t.id}" data-k="${g}">${h(x.nombre)}</button>`).join('')}</div></fieldset>` : ''}`);
  },
  deshaz2(d) { cierra(); H.deshaz(d); },
  ofrece(d) { const t = busca(d.id); guarda(A.ofrecer(t, !t.ofrecida), () => { cierra(); di(t.ofrecida ? 'Sigue siendo tuya' : 'Listo, los demás ya la pueden tomar'); }); },
  toma(d) { guarda(A.tomar(busca(d.id), e(), yo()), () => { efecto('toca'); di('Ahora es tuya'); }); },
  pasa(d) { guarda(A.pasarA(busca(d.id), d.k), () => { cierra(); di(`Ahora le toca a ${nombreDe(d.k)}`); }); },
  porra(d) { const t = e().turnos[d.id]; guarda(A.porra({ id: d.id }, yo(), t.porras?.[yo()] === d.k ? null : d.k), () => efecto('toca')); },
  poderes: () => hojaPoderes(), saledemaestro: () => { guardado.pon('maestro', null); location.href = location.pathname + location.search; },
  borramaestro() { for (const k of Object.keys(localStorage)) if (k.startsWith('brillo-m-')) localStorage.removeItem(k); location.href = location.pathname + location.search; },
  poder(d) {
    const v = d.v, m = mio(); altoPoder = hoja.scrollTop; cierra();
    if (d.id === 'dia') { local.pon('salto', +v ? (+local.lee('salto') || 0) + +v : 0); L.brinca(local.lee('salto')); dia = L.hoy(); if (e() && !+v) { for (const x of Object.values(e().miembros)) if (x.casa?.dia > dia) x.casa.dia = dia; S.graba(); } di(fechaLarga(dia)); efecto('abre'); return alCambiar(); }
    if (d.id === 'ver' && v === 'portada') { for (const k of ['premios', 'invito']) local.pon(k, null); ui = { ...ui, app: '', visita: null, tel: false, toco: false, puerta: '', todos: false, jefa: 0 }; for (const k in dijo) delete dijo[k]; if (location.hash) history.replaceState(null, '', location.pathname + location.search); return S.portada(); }
    if (!m) return S.inicia(alCambiar);
    if (d.id === 'ver') { if (v === 'semana') { const c = A.cerrarSemana(e(), L.masDias(L.hoy(), 7)); return e().familia.ultimo || c ? (c && !e().familia.ultimo && S.guarda(c), recap(0)) : di('Todavía no hay semanas terminadas'); }
      if (v === 'jefa') { const j = gente().find(([, x]) => x.admin)?.[0]; e().miembros[j].sencillo = true; H.soy({ id: j }); ui.jefa = 0; for (const k in dijo) delete dijo[k]; return guarda({ ops: [['update', 'miembros/' + j, { 'tutor.jefa': false }]] }); }
      if (simple()) { const o = gente().find(([, x]) => !x.admin)?.[0]; if (!o) return di('Primero agrega a alguien más'); H.soy({ id: o }); } location.hash = 'inicio'; return void setTimeout(() => empiezaGuia(true), 600); }
    if (!m.figura) m.figura = { ...K.FIGURA_BASE }; if (!m.casa) m.casa = C.casaNueva(L.hoy()); if (simple()) m.sencillo = false;
    if (d.id === 'juega') { ui.visita = null; if (v === 'fuga') { ui.cuarto = Object.keys(C.planoDe(m.casa))[0]; if (!m.casa.fugas.includes(ui.cuarto)) m.casa.fugas.push(ui.cuarto); return juegaCasa('fuga', { cuarto: ui.cuarto }); }
      if (v === 'arregla') { if (!Object.keys(m.casa.pon).length) MA.PODERES.gama(S, m, 1); const k = Object.keys(m.casa.pon).find(q => m.casa.pon[q].roto) || Object.keys(m.casa.pon)[0]; m.casa.pon[k].roto = true; return juegaCasa('arregla', { k }); } return juegaCasa(v); }
    ui.visita = null; recuerdaMonedas(d.id === 'oro' ? +v || 0 : 0); const t = MA.PODERES[d.id](S, m, v); if (['casa', 'gama', 'nueva', 'ensucia', 'fuga', 'rompe', 'limpia', 'salud'].includes(d.id)) { ui.tel = false; ui.cuarto = null; if (ui.app) location.hash = 'inicio'; }
    efecto(d.id === 'oro' ? 'moneda' : 'sube'); S.graba(); di(t);
  },
  recap: d => recap(+d.id || 0), finrecap() { S.guarda({ ops: [['update', 'miembros/' + yo(), { recapVisto: L.lunes(L.hoy()) }]] }); fiesta.close(); },

  lugar: d => { ui.lugar = d.id; pinta(); },
  usa(d) { const l = K.COSAS[d.id].lugar, m = mio(); guarda({ ops: [['update', 'miembros/' + yo(), { ['usa.' + l]: m.usa?.[l] === d.id ? null : d.id }]] }, () => { vit?.festeja?.(.6); efecto('toca'); }); },
  edita() { boceto = { ...figDe(mio()), seccion: 'especie' }; pantalla = 'taller'; vista.className = 'v-taller'; vista.innerHTML = taller(); scrollTo(0, 0); pinta3D($('.hueco', vista), boceto, etapa(mio()), {}); },
  secc: d => { boceto.seccion = d.id; refresca(); }, pon: d => { boceto[boceto.seccion] = boceto.seccion === 'piel' ? +d.id : d.id; efecto('toca'); refresca(); },
  azar() { const z = l => l[Math.floor(Math.random() * l.length)]; Object.assign(boceto, { especie: z(K.ESPECIES)[0], color: z(Object.keys(K.COLORES)), pelo: z(Object.keys(K.PELOS)), peinado: z(K.PEINADOS)[0], ojos: z(K.OJOS)[0], boca: z(K.BOCAS)[0] }); efecto('toca'); refresca(); },
  async figlista() { const { nuevo, seccion, ...figura } = boceto; boceto = null; pantalla = ''; await S.guarda({ ops: [['update', 'miembros/' + yo(), { figura }]] }); pinta(); if (nuevo) H.caja(); },
  caja() { if (!L.cajasDe(mio())) return; const m = mio(), n = L.nivelDe(m.xp).n; if (n > m.visto) S.guarda({ ops: [['update', 'miembros/' + yo(), { visto: n }]] }); celebra(`<div><h1>Caja sorpresa</h1><p>¿Qué te tocará?</p></div><button class="caja" data-a="abrecaja" aria-label="Abrir la caja"><span>?</span></button><button class="btn ancho" data-a="abrecaja">Abrir</button>`, false); },
  async abrecaja() { const r = A.abrirCaja(e(), yo()); if (!await guarda(r)) return; if (!r.cosa) { fiesta.close(); return di('Ya tienes toda la colección'); } efecto('caja'); const c = K.COSAS[r.cosa], q = L.cajasDe(mio()); celebra(`<div><p class="ficha" style="margin-bottom:8px">${K.RAREZA[c.rareza]}</p><h1>${h(c.nombre)}</h1></div>${c.lugar === 'fondo' ? `<div class="escena f-${r.cosa}"><div class="hueco"></div></div>` : '<div class="hueco"></div>'}<div class="pila">${q > 0 ? `<button class="btn ancho" data-a="caja">Abrir otra, quedan ${q}</button>` : ''}<button class="btn ${q > 0 ? 'dos' : ''} ancho" data-a="finfiesta">Me la llevo puesta</button></div>`); vit?.festeja?.(2.2); setTimeout(() => confeti(130), 500); },
  salir() { abre(`<h2>¿Salir de este teléfono?</h2><p>Tu figura y tu avance se quedan guardados. Para volver necesitas el código <b>${h(e().familia.codigo)}</b> y tu PIN.</p><button class="btn" data-a="salirya">Salir</button>`); }, salirya() { cierra(); ui.app = ''; history.replaceState(null, '', location.pathname + location.search); S.salir(); },

  mira(d) { const c = K.COSAS[d.id], m = mio(), falta = c.precio - m.monedas, u = { ...m.usa, [c.lugar]: d.id }; abre(`<h2>${h(c.nombre)}</h2><div class="escena f-${h(u.fondo || 'liso')}" style="height:min(40vh,320px)"><div class="hueco"><img src="${F3?.retrato(figDe(m), etapa(m), u, false) || 'data:,'}" alt="Así se te vería"></div></div><p class="suave">${K.RAREZA[c.rareza]}. También puede salirte en una caja sorpresa.</p><button class="btn" data-a="compra" data-id="${d.id}" ${falta > 0 ? 'disabled' : ''}>${falta > 0 ? `Te faltan ${falta} monedas` : `${ico('coin')}Comprar por ${c.precio}`}</button>${falta > 0 && m.ahorro !== 'c:' + d.id ? `<button class="btn dos" data-a="ahorra" data-id="c:${d.id}">${ico('piggy-bank')}Ahorrar para esto</button>` : ''}`); },
  compra(d) { guarda(A.comprar(d.id, e(), yo()), () => { cierra(); efecto('moneda'); vit?.festeja?.(1.4); confeti(60); di('Ya la traes puesta'); }); },
  canje(d) { const p = e().premios[d.id]; abre(`<h2>${h(p.nombre)}</h2><p>Cuesta ${p.precio} monedas y te quedan ${mio().monedas - p.precio}. Le avisamos a quien administra para que te lo entregue.</p><button class="btn" data-a="canjeya" data-id="${d.id}">Canjear</button>`); },
  canjeya(d) { guarda(A.canjear(d.id, e(), yo()), () => { cierra(); efecto('sube'); confeti(100); di('¡Canjeado! Aparece como por entregar'); }); },

  mes: d => { ui.mes = L.masMeses(mesUi(), +d.n); efecto('toca', 1.1); pinta(); }, siempre: d => { ui.siempre = d.id; pinta(); }, verpago: d => hojaPago(d.id), aporta: d => hojaAporta(d.id), pago: d => hojaPagoEdita(d.id), parejo,
  veraporta(d) { const x = L.aportado(e(), ui.siempre ? null : mesUi()).find(q => q.id === d.id), l = Object.values(x.por).sort((a, b) => b.total - a.total); abre(`<div class="fila">${cara(e().miembros[x.id], 'g')}<div><h2 style="padding:0">${h(x.nombre)}</h2><span class="suave">${ui.siempre ? 'Desde siempre' : nombreMes(mesUi())}</span></div></div><p class="gordo" style="font-size:44px">${pesos(x.total)}</p><div>${l.map(y => `<div class="mov"><span class="punto">${ico(y.icono)}</span><b class="crece">${h(y.nombre)}</b><b>${pesos(y.total)}</b></div>`).join('') || '<p class="suave">Todavía no hay aportes confirmados.</p>'}</div>`); },
  pagoidea(d, b) { $('#pg-nombre').value = d.id; $('[name=icono]', hoja).value = d.k; $('#pg-dia').value = d.n; $$('[data-a=pagoidea]', hoja).forEach(x => x.setAttribute('aria-pressed', x === b)); efecto('carta', 1.2); $('#pg-monto').focus(); },
  llego(d) { const a = e().aportes[d.id], r = A.confirmarAporte(d.id, e()); guarda(r, () => { efecto('moneda'); confeti(50); di(`Confirmado. ${nombreDe(a.miembro)} ganó ${r.da} monedas`); }); },
  nollego(d) { const a = e().aportes[d.id]; abre(`<h2>¿No te llegó?</h2><p>Se quita el aviso de ${h(nombreDe(a.miembro))} por ${pesos(a.monto)} y su parte vuelve a quedar pendiente.</p><button class="btn" data-a="nollegoya" data-id="${d.id}">Quitar el aviso</button>`); },
  nollegoya(d) { guarda(A.borrarAporte(d.id, e()), () => { cierra(); di('Quedó pendiente otra vez'); }); },
  borraaporte(d) { const a = e().aportes[d.id]; abre(`<h2>¿Quitar este aporte?</h2><p>${h(nombreDe(a.miembro))}, ${pesos(a.monto)} para ${h(a.nombre.toLowerCase())}.${a.gano ? ` También se le quitan las ${a.gano} monedas que ganó.` : ''}</p><button class="btn" data-a="nollegoya" data-id="${d.id}">Quitar</button>`); },
  quitapago(d) { const p = e().pagos[d.id]; abre(`<h2>¿Quitar ${h(p.nombre.toLowerCase())}?</h2><p>Ya no aparecerá desde este mes. Lo que cada quien aportó se conserva.</p><button class="btn" data-a="quitapagoya" data-id="${d.id}">Quitar</button>`); },
  quitapagoya(d) { guarda(A.quitarPago(d.id, e()), () => { cierra(); di('Pago quitado'); }); },
  mando: d => { ui.mando = d.id; pinta(); },
  aprueba(d) { const t = porRevisar().filter(x => x.id === d.id); guarda(A.aprobar(t, e()), () => { efecto('moneda'); di('Aprobada'); }); },
  todas() { const t = porRevisar().slice(0, 40); guarda(A.aprobar(t, e()), () => { efecto('listo'); confeti(60); di(`${t.length} aprobadas`); }); },
  falta(d) { const t = porRevisar().find(x => x.id === d.id); abre(`<h2>¿Qué le faltó?</h2><form class="pila" data-f="falta" data-id="${d.id}"><div class="elige">${['Faltó una parte', 'Hay que repasarla', 'Falta guardar las cosas', 'Manda una foto'].map(x => `<button type="button" class="op" data-a="frase">${x}</button>`).join('')}</div><label>Mensaje para ${h(nombreDe(t.miembro))}<input id="nota" name="nota" required maxlength="80"></label><button class="btn">Regresar la tarea</button></form>`); },
  frase: (d, b) => { $('#nota').value = b.textContent; },
  entrega(d) { guarda(A.entregar(d.id, e().canjes[d.id], true), () => di('Entregado')); }, devuelve(d) { guarda(A.entregar(d.id, e().canjes[d.id], false), () => di('Monedas devueltas')); },
  recuerda() { const f = L.hoy(), l = gente().map(([id, m]) => [m.nombre, L.misTurnos(id, e()).filter(t => t.estado === 'pendiente' || t.estado === 'corregir')]).filter(x => x[1].length); comparte('Pendientes de hoy', l.length ? `Pendientes del ${fechaLarga(f)}:\n\n${l.map(([n, t]) => `*${n}*\n${t.map(x => '• ' + x.nombre).join('\n')}`).join('\n\n')}\n\n${location.href.split('#')[0]}` : 'Todo listo por hoy. ¡Qué casa tan reluciente!'); },
  invita() { local.pon('invito', 1); const f = e().familia; comparte('Invitación', `Ya tenemos app para las tareas de ${f.nombre}. Entra aquí y arma tu figura:\n${enlace(f.codigo)}\n\nCódigo: ${f.codigo}\n\nEn iPhone: abre el enlace en Safari, toca Compartir y “Agregar a inicio”; luego abre Brillo desde ahí y escribe el código.`); },
  async copia() { try { await navigator.clipboard.writeText($('#texto').textContent); di('Copiado'); } catch { di('Mantén presionado el texto para copiarlo'); } },
  tarea: d => hojaTarea(d.id),
  archiva(d) { const t = e().tareas[d.id]; guarda({ ops: [['update', 'tareas/' + d.id, { archivada: L.hoy() }]] }, () => { cierra(); di(`Quité “${t.nombre}”`, 'Deshacer', () => guarda({ ops: [['update', 'tareas/' + d.id, { archivada: null }]] })); }); },
  sugiere() {
    const ya = new Set(vivas().map(([, t]) => t.nombre)), l = K.SUGERIDAS.map((s, i) => [s, i]).filter(([s]) => !ya.has(s.nombre)), dias = s => s.dias.length === 7 ? 'Todos los días' : s.dias.map(d => L.DIAS[d].slice(0, 3)).join(', ');
    abre(`<h2>¿Qué se hace en tu casa?</h2><p class="suave">Marca las que sí. Se reparten por turnos y luego puedes cambiar días y personas.</p><form class="pila" data-f="sugiere"><button type="button" class="btn dos" data-a="comunes">Marcar las 6 más comunes</button>${l.map(([s, i]) => marca('cual', i, `<span class="dib">${ico(s.icono)}</span>`, s.nombre, `${dias(s)}, ${s.pts} monedas`)).join('')}<fieldset><legend>¿Entre quiénes?</legend>${gente().map(([g, m]) => marca('quien', g, cara(m), m.nombre, '', true)).join('')}</fieldset><div class="pega"><button class="btn grande" data-cuenta="cual|Repartir 1 tarea|Repartir # tareas"></button></div></form>`); cuenta();
  },
  comunes() { $$('[name=cual]', hoja).slice(0, 6).forEach(x => x.checked = true); cuenta(); efecto('atrapa'); },
  premio(d) { const p = e().premios[d.id] || { nombre: '', icono: 'gift', precio: 150 }; abre(`<h2>${d.id ? 'Editar premio' : 'Premio nuevo'}</h2><form class="pila" style="gap:20px" data-f="premio" data-id="${d.id || ''}"><label>Premio<input id="p-nombre" name="nombre" required maxlength="50" value="${h(p.nombre)}" placeholder="Salir por un helado"></label><fieldset><legend>Dibujo</legend>${radios('icono', K.ICONOS_PREMIO.map(i => [i, ico(i)]), p.icono)}</fieldset><label>Cuesta (monedas)<input id="p-precio" name="precio" type="number" inputmode="numeric" min="10" max="5000" required value="${p.precio}"></label><p class="chico suave">Una tarea normal da 20 monedas.</p><button class="btn">Guardar</button>${d.id ? `<button type="button" class="btn dos" data-a="borrapremio" data-id="${d.id}">${ico('trash')}Quitar premio</button>` : ''}</form>`); },
  borrapremio(d) { const p = e().premios[d.id]; guarda({ ops: [['del', 'premios/' + d.id]] }, () => { cierra(); di('Premio quitado', 'Deshacer', () => guarda({ ops: [['set', 'premios/' + d.id, p]] })); }); },
  premiosug() {
    const ya = new Set(Object.values(e().premios).map(p => p.nombre)); abre(`<h2>¿Qué se pueden ganar?</h2><p class="suave">Marca los premios que sí darías y cambia el precio si quieres. Haciendo todo, una persona junta unas ${Math.max(100, Math.round(Object.values(L.carga(e())).reduce((a, b) => a + b, 0) / gente().length / 10) * 10)} monedas por semana.</p><form class="pila" data-f="premiosel">${K.PREMIOS_SUGERIDOS.map((p, i) => ya.has(p.nombre) ? '' : `<div class="marca-f">${marca('cual', i, `<span class="dib">${ico(p.icono)}</span>`, p.nombre)}<input class="precio" type="number" inputmode="numeric" name="precio${i}" min="10" max="5000" value="${p.precio}" aria-label="Precio de ${h(p.nombre)}"></div>`).join('')}<label>¿Otro que se te ocurra?<input id="ps-otro" name="otro" maxlength="50" placeholder="Escríbelo aquí"></label><div class="pega"><button class="btn grande" data-cuenta="cual|Dar 1 premio|Dar # premios"></button></div></form>`); cuenta();
  },
  sinpremios() { local.pon('premios', 1); pinta(); },
  persona(d) { const m = e().miembros[d.id]; abre(`<h2>${m ? h(m.nombre) : 'Agregar a alguien'}</h2><form class="pila" data-f="persona" data-id="${d.id || ''}"><label>Nombre o apodo<input id="m-nombre" name="nombre" required maxlength="20" value="${h(m?.nombre)}"></label><div class="elige">${d.id === yo() ? '' : `<label><input type="checkbox" name="admin" ${m?.admin ? 'checked' : ''}><span>${ico('crown')}También administra</span></label>`}${m ? `<label><input type="checkbox" name="pausa" ${m.pausa ? 'checked' : ''}><span>${ico('pause')}En pausa</span></label>` : ''}</div>${m ? '<p class="chico suave">En pausa (viaje, exámenes), sus tareas quedan libres y no pierde la racha.</p>' : ''}<button class="btn">Guardar</button>${m && d.id !== yo() ? `${S.tipo === 'nube' && m.conPin ? `<button type="button" class="btn dos" data-a="sinpin" data-id="${d.id}">Olvidó su PIN, borrarlo</button>` : ''}<button type="button" class="btn dos" data-a="saca" data-id="${d.id}">Quitar de la casa</button>` : ''}</form>`); },
  async sinpin(d) { try { await S.borraPin(d.id); cierra(); di('Que entre de nuevo y elija otro PIN'); } catch (x) { di(FALLAS[x.code] || 'No se pudo'); } },
  saca(d) { abre(`<h2>¿Quitar a ${h(nombreDe(d.id))}?</h2><p>Se borran su figura, su nivel y sus monedas. No se puede deshacer.</p><button class="btn" data-a="sacaya" data-id="${d.id}">Quitar</button>`); },
  sacaya(d) { guarda({ ops: [['del', 'miembros/' + d.id]] }, cierra); },

  puerta(d) { ui.puerta = d.id; if (d.id === 'crear') voz('crear'); else calla(); casaHallada = null; pantalla = ''; document.activeElement?.blur(); pinta(); },
  perfil(d) { const m = casaHallada.miembros[d.id]; abre(`<h2>Hola, ${h(m.nombre)}</h2><form class="pila" data-f="entra" data-id="${d.id}"><label>${m.conPin ? 'Tu PIN' : 'Inventa un PIN de 4 a 6 números'}<input id="e-pin" class="pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,6}" required autocomplete="${m.conPin ? 'current' : 'new'}-password"></label><button class="btn">Entrar</button>${m.conPin ? '<p class="chico suave">¿Lo olvidaste? Pide a quien administra que lo borre en Administrar, Familia.</p>' : ''}</form>`); $('#e-pin').focus(); },
};

const espera = async (b, fn) => { b.disabled = true; try { await fn(); } catch (x) { console.warn(x); return x; } finally { b.disabled = false; } };
const F = {
  alguien(d) { const n = d.get('nombre').trim(); if (repetido(n)) return di(`Ya agregaste a ${repetido(n)}`); guarda({ ops: [['set', 'miembros/' + A.nuevoId(), A.miembroNuevo(n, Date.now())]] }, () => { document.activeElement?.blur(); pinta(); $('#al-nombre')?.focus(); }); },
  ptotra(d) { Object.assign(ui.pt, { paso: 2, nombre: d.get('nombre').trim(), icono: 'sparkle', pts: 20 }); hojaPoner(); }, ptdias(d) { const x = d.getAll('dias').map(Number); x.length ? guardaPoner(x) : di('Toca al menos un día'); },
  falta(d, o) { const t = porRevisar().find(x => x.id === o.id); if (t) guarda(A.corregir(t, d.get('nota').trim()), () => { cierra(); di('Se la regresé'); }); },
  tarea(d, o) {
    const modo = d.get('modo'), tipo = d.get('tipo'), quien = modo === 'libre' ? [] : d.getAll('quien'), dias = d.getAll('dias').map(Number), viejo = e().tareas[o.id];
    if (modo !== 'libre' && !quien.length) return di('Elige al menos a una persona'); if (tipo === 'semana' && !dias.length) return di('Elige al menos un día'); if (tipo === 'una' && !d.get('fecha')) return di('Elige la fecha');
    const t = { nombre: d.get('nombre').trim(), icono: d.get('icono'), pts: +d.get('pts'), modo, quien: modo === 'fija' ? quien.slice(0, 1) : quien, tipo, dias, foto: d.has('foto') }, turno = x => JSON.stringify([x.modo, x.quien, x.tipo, x.dias]);
    t.desde = tipo === 'una' ? d.get('fecha') : viejo && turno(viejo) === turno(t) ? viejo.desde : L.hoy(); t.desfase = viejo?.desfase ?? vivas().length;
    guarda({ ops: [['set', 'tareas/' + (o.id || A.nuevoId()), t]] }, () => { cierra(); di('Guardada'); });
  },
  sugiere(d) { const c = d.getAll('cual').map(Number), q = d.getAll('quien'); if (!c.length || !q.length) return di('Elige tareas y personas'); const n = vivas().length; guarda({ ops: c.map((i, j) => ['set', 'tareas/' + A.nuevoId(), A.tareaDe(K.SUGERIDAS[i], n + j, q)]) }, () => { cierra(); efecto('sube'); confeti(60); di(plural(c.length, 'tarea repartida', 'tareas repartidas')); }); },
  aporta(d, o) { const n = Math.round(+d.get('monto') * 100) / 100, r = A.aportar(o.id, d.get('quien') || yo(), n, mesUi(), e(), yo()); if (!(n > 0)) return di('Escribe cuánto fue'); guarda(r, () => { cierra(); efecto(r.da ? 'sube' : 'listo'); hogar?.festeja?.(2); if (r.da) { confeti(120); voz('aporto'); di(`Anotado, +${r.da} monedas`); } else di('Avisado. Cuando te confirmen caen tus monedas'); }); },
  pago(d, o) { const partes = {}; for (const g of d.getAll('quien')) { const n = Math.round(+d.get('parte-' + g) * 100) / 100; if (n > 0) partes[g] = n; } if (!Object.keys(partes).length) return di('Marca a quién le toca y cuánto'); guarda(A.anotarPago(o.id, { nombre: d.get('nombre').trim(), icono: d.get('icono'), monto: Math.round(+d.get('monto') * 100) / 100, partes, cada: d.get('cada'), dia: Math.round(+d.get('dia')), monedas: +d.get('monedas') }, e()), () => { ui.mes = null; cierra(); efecto('listo'); di('Pago guardado'); }); },
  premiosel(d) { const l = d.getAll('cual').map(i => ({ ...K.PREMIOS_SUGERIDOS[i], precio: Math.min(5000, Math.max(10, Math.round(+d.get('precio' + i)) || K.PREMIOS_SUGERIDOS[i].precio)) })), o = d.get('otro').trim(); if (o) l.push({ nombre: o, icono: 'gift', precio: 200 }); guarda({ ops: l.map(p => ['set', 'premios/' + A.nuevoId(), p]) }, () => { cierra(); efecto('sube'); confeti(60); di(`${plural(l.length, 'premio listo', 'premios listos')}${o ? `. “${o}” quedó en 200, cámbialo cuando quieras` : ''}`); }); },
  premio(d, o) { guarda({ ops: [['set', 'premios/' + (o.id || A.nuevoId()), { nombre: d.get('nombre').trim(), icono: d.get('icono'), precio: Math.round(+d.get('precio')) }]] }, cierra); },
  semana(d) { guarda({ ops: [['update', '', { premio: d.get('premio').trim(), meta: { pts: Math.round(+d.get('pts')) || 500, premio: d.get('logro').trim() } }]] }, () => di('Guardado')); },
  persona(d, o) { const n = d.get('nombre').trim(), m = e().miembros[o.id]; if (repetido(n, o.id)) return di(`Ya hay alguien que se llama ${repetido(n, o.id)}`); guarda({ ops: [m ? ['update', 'miembros/' + o.id, { nombre: n, pausa: d.has('pausa'), ...(o.id === yo() ? {} : { admin: d.has('admin') }) }] : ['set', 'miembros/' + A.nuevoId(), A.miembroNuevo(n, Date.now(), d.has('admin'))]] }, () => { cierra(); di('Guardado'); }); },
  async clave(d) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('brillo:' + d.get('clave').trim().toLowerCase())), x = [...new Uint8Array(b)].map(n => n.toString(16).padStart(2, '0')).join(''); if (x !== HUELLA) { efecto('lodo'); return di('Esa no es la clave'); } guardado.pon('maestro', '1'); location.href = location.pathname + location.search; },
  async crea(d, o, b) { const x = await espera(b, () => S.crea(d.get('casa').trim(), d.get('nombre').trim(), d.get('pin'))); if (x) di(x.code === 'permission-denied' ? 'Este proyecto ya tiene una casa. Entra con su código.' : 'No se pudo crear. Revisa tu internet.'); else { efecto('sube'); confeti(120); } },
  async codigo(d, o, b) { const x = await espera(b, async () => { casaHallada = await S.busca(d.get('codigo').trim().toUpperCase()); }); if (x || !casaHallada) return di(x ? 'No hay conexión. Inténtalo de nuevo.' : 'No encuentro esa casa. Revisa el código.'); pantalla = ''; document.activeElement?.blur(); pinta(); },
  async entra(d, o, b) { const m = casaHallada.miembros[o.id], x = await espera(b, () => S.entra(casaHallada.codigo, o.id, d.get('pin'), !m.conPin)); if (x) return di(x.code === 'permission-denied' ? 'Ese PIN no es. Inténtalo otra vez.' : 'No se pudo entrar. Revisa tu internet.'); casaHallada = null; cierra(); },
};
document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; sono = 0; H[b.dataset.a]?.(b.dataset, b); if (!sono) efecto('toca'); });
document.addEventListener('submit', ev => { ev.preventDefault(); const f = ev.target; F[f.dataset.f]?.(new FormData(f), f.dataset, $('button:not([type=button])', f)); });
document.addEventListener('change', async ev => { const id = ev.target.dataset?.fotoDe, a = ev.target.files?.[0]; if (!id || !a) return; di('Guardando la foto'); try { completa(busca(id), await reduce(a)); } catch { di('No pude leer esa foto. Prueba con otra.'); } });
/* ---------- modo maestro ---------- */
// La clave no está aquí, solo su huella. Y aunque alguien la adivinara, solo abre una familia inventada en su propio teléfono.
const HUELLA = '799b00cd08e85fd2b2f8638d862b5a68fd3088dc0a5ce9359b7c6ff3a51bfd52'; let MA = null, altoPoder = 0, golpes = [];
function pideClave() { if (MAESTRO) return hojaPoderes(); abre(`<h2>Modo maestro</h2><form class="pila" data-f="clave"><label>Clave<input id="clave" name="clave" type="password" required autocomplete="off" autocapitalize="none"></label><button class="btn">Abrir</button></form>`); $('#clave')?.focus(); }
function hojaPoderes() {
  if (!MA) return; efecto('abre'); abre(`<h2>Poderes</h2><p class="suave">Todo esto pasa en una familia inventada, solo en este teléfono. ${+local.lee('salto') ? `Estás en el ${fechaLarga(L.hoy())}.` : ''}</p>${MA.PANEL.map(([t, l]) => `<section class="poderes"><h3>${t}</h3><div class="fila">${l.map(([p, v, x]) => `<button class="op" data-a="poder" data-id="${p}" data-v="${v}">${x}</button>`).join('')}</div></section>`).join('')}<div class="pila"><button class="btn" data-a="saledemaestro">Salir del modo maestro</button><button class="btn dos" data-a="borramaestro">Empezar otra vez con la familia inventada</button></div>`); hoja.scrollTop = altoPoder;
}
document.addEventListener('click', ev => { if (!ev.target.closest('h1')) { golpes = []; return; } const t = Date.now(); golpes = [...golpes.filter(x => t - x < 2500), t]; if (golpes.length >= 5) { golpes = []; if (!fiesta.open && !juego.open) pideClave(); } });
addEventListener('hashchange', () => { if (location.hash === '#maestro') { history.replaceState(null, '', location.pathname + location.search); return pideClave(); } if (juego.open) juego.dispatchEvent(new Event('cancel', { cancelable: true })); cierra(); ruta(); }); // el botón Atrás del teléfono también cierra lo que esté encima
 function ruta() { const a = location.hash.slice(1); if (!e() || !mio()) { if (S) pinta(); return; } boceto = boceto?.nuevo ? boceto : null; const antes = ui.app; ui.app = APPS[a] ? a : ''; if (ui.app) ui.visita = null;
  if (ui.app && ui.app !== antes) { ui.pista = local.lee('pista-' + a) ? '' : a; if (!simple()) local.pon('pista-' + a, 1); } muda(); }
const llano = s => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), repetido = (n, menos) => gente().find(([id, m]) => id !== menos && llano(m.nombre) === llano(n))?.[1].nombre;
const cacheFoto = {}; function fotos() { $$('[data-foto]', vista).forEach(async i => { const id = i.dataset.foto; try { i.src = cacheFoto[id] ??= await S.foto(id) || ''; } catch {} }); }

/* ---------- explicación de la primera vez ---------- */
// Alumbra una cosa a la vez. Con `toca`, la persona avanza tocando lo alumbrado, como en la app de verdad.
// `tutor` recuerda cuál ya vio: la vista sencilla y la de juego tienen cada una la suya.
let pasos = [], iG = 0; const cualGuia = () => simple() ? 'sencilla' : 'juego';
const PASOS = () => simple() ? [
  ...(admin() ? [{ q: '.s-pide', v: 's1', t: 'Aquí te pregunto', d: 'Cuando alguien termina, te aviso aquí. Tú solo contestas si quedó bien.' }] : [{ q: '.s-mias', v: 's4', t: 'Lo que te toca', d: 'Aquí salen tus tareas de hoy. Cuando termines una, toca “Ya la hice”.' }]),
  { q: '.s-hoy', v: 's2', t: 'Así va la casa', d: 'De un vistazo ves quién ya terminó y qué le falta a cada quien.' },
  ...(admin() ? [{ q: '.s-manda', v: 's3', t: 'Pon tareas y recuérdalas', d: 'Con estos dos botones pones una tarea nueva o mandas la lista por WhatsApp. Es todo.' }] : [])] : [
  { q: '.hueco-h', t: 'Este es tu depa', d: 'Está chiquito y sucio, pero es tuyo. De ti depende que un día sea una mansión.', v: 'depa' },
  { q: '.hueco-h', t: 'Toca la mugre', d: 'Tu personaje va y la limpia. Te da poquitas monedas, pero algo es algo.', v: 'limpia' },
  { q: '.w-tareas', t: 'Las monedas buenas', d: 'Salen de la vida real. Toca Actividades para ver lo que te toca hoy en tu casa de verdad.', v: 'tareas', toca: () => H.ir({ id: 'tareas' }) },
  { q: '.tareas .tarea:first-child .tic', t: 'Termina y márcala', d: 'Cuando la hagas, toca el círculo. En cuanto la aprueben te caen las monedas.', antes: 'tareas' },
  { q: '.d-mercado, .t-apps .a-mercado', t: 'Compra muebles', d: 'En el Mercado hay cosas nuevas y de segunda mano. Regatea, a veces se dejan.', v: 'mercado', antes: '' },
  { q: '.d-tel, .casa .tel', t: 'Tu teléfono', d: 'Ahí está todo lo demás: el banco, los premios, tu ropa y tu familia.', v: 'telefono', antes: '' }];
function empiezaGuia(si) {
  if (!e() || !mio()?.figura || !guia.hidden || hoja.open || fiesta.open || juego.open || boceto || ui.app || ui.tel || ui.visita || vJefa() && simple() || (!si && (mio().tutor?.[cualGuia()] || PRIMEROS()))) return;
  pasos = PASOS(); iG = 0; muestraGuia();
}
const irA = a => { if (a !== undefined && ui.app !== a) { ui.pista = ''; location.hash = a || 'inicio'; return true; } };
function pasoGuia(n) { iG += n; efecto('toca'); if (iG >= pasos.length) return finGuia(true); setTimeout(muestraGuia, irA(pasos[iG].antes) ? 480 : 0); }
function finGuia(bien) { calla(); for (const k in dijo) if (k[0] === 'g') delete dijo[k]; guia.hidden = true; guia.innerHTML = ''; irA(''); if (!mio().tutor?.[cualGuia()]) S.guarda({ ops: [['update', 'miembros/' + yo(), { ['tutor.' + cualGuia()]: true }]] }); if (bien && !simple()) { efecto('listo'); confeti(70); } setTimeout(revisaNivel, 900); setTimeout(avisaSalud, 1500); }
function muestraGuia() {
  const p = pasos[iG], els = $$(p.q, vista).filter(x => x.checkVisibility({ visibilityProperty: true })); if (!els.length) return pasoGuia(1);
  const mide = () => { const r = els.map(x => x.getBoundingClientRect()); return { x: Math.min(...r.map(q => q.left)), y: Math.min(...r.map(q => q.top)), X: Math.max(...r.map(q => q.right)), Y: Math.max(...r.map(q => q.bottom)) }; };
  let r = mide(); if (r.y < 60 || r.Y > innerHeight - 60) { const alto = r.Y - r.y; if (alto > innerHeight * .8) scrollTo(0, 0); else if (alto > innerHeight * .35) { els[0].scrollIntoView({ block: 'start' }); scrollBy(0, -20); } else els[0].scrollIntoView({ block: 'center' }); r = mide(); }
  const m = 8, x = Math.max(4, r.x - m), y = Math.max(4, r.y - m), w = Math.min(innerWidth - 4, r.X + m) - x, a = Math.min(innerHeight - 4, r.Y + m) - y, abajo = innerHeight - (y + a) > y;
  if (p.v) dice(p.v, 'g' + p.v); else calla(); guia.hidden = false; guia.innerHTML = `<div class="luz ${p.toca ? 'toca' : ''}" style="left:${x}px;top:${y}px;width:${w}px;height:${a}px"></div><div class="dice" style="${abajo ? `top:${Math.min(y + a + (simple() ? 14 : 64), innerHeight - 250)}px` : `bottom:${Math.min(innerHeight - y + 14, innerHeight - 250)}px`}">${simple() ? '' : img(mio(), 'dice-f')}<h2 id="guia-t">${h(p.t)}</h2><p>${p.d}</p><div class="fila sep"><button class="enlace" data-a="guiafin">${iG === pasos.length - 1 ? '' : 'Saltar'}</button><span class="puntitos">${pasos.map((_, i) => `<i class="${i === iG ? 'si' : ''}"></i>`).join('')}</span>${p.toca ? `<span class="toca-ya">${ico('hand-pointing')}Tócalo</span>` : `<button class="btn mini" data-a="guiasig">${iG === pasos.length - 1 ? 'Empezar' : 'Siguiente'}</button>`}</div></div>`;
  $('.btn', guia)?.focus({ preventScroll: true });
}
guia.addEventListener('click', ev => { const l = $('.luz.toca', guia)?.getBoundingClientRect(); if (l && ev.clientX > l.left && ev.clientX < l.right && ev.clientY > l.top && ev.clientY < l.bottom) { const p = pasos[iG]; p.toca(); iG++; setTimeout(muestraGuia, 480); } });
addEventListener('keydown', ev => { if (guia.hidden) return; if (ev.key === 'Escape') finGuia(); if (ev.key === 'Enter' && $('.luz.toca', guia)) { ev.preventDefault(); pasos[iG].toca(); iG++; setTimeout(muestraGuia, 480); } });
addEventListener('resize', () => { if (!guia.hidden) muestraGuia(); });

/* ---------- monedas que cayeron mientras no veías ---------- */
const recuerdaMonedas = (mas = 0) => local.pon('mon-' + yo(), mio().monedas + mas);
function avisaMonedas() { const k = 'mon-' + yo(), antes = local.lee(k), n = mio().monedas - antes; recuerdaMonedas(); if (antes !== null && n > 0 && !simple()) { di(`Te cayeron ${n} monedas`); efecto('moneda'); if (n >= 10 && !ui.dijomon) { ui.dijomon = 1; voz('monedas'); } hogar?.festeja?.(1.2); const x = $('.ficha.oro', vista); if (x) { x.classList.remove('salta'); void x.offsetWidth; x.classList.add('salta'); } } }

/* ---------- arranque ---------- */
let tGlobo, cerrando = false, dia = L.hoy();
async function alCambiar() {
  if (pantalla === 'taller' && boceto) return; // no interrumpir a quien está armando su figura
  if (vista.contains(document.activeElement) && document.activeElement.matches('input')) return document.activeElement.addEventListener('blur', () => setTimeout(alCambiar, 200), { once: true });
  pinta(); if (!e() || !mio()) return; if (mio().figura) avisaMonedas();
  if (admin() && !cerrando) { const c = A.cerrarSemana(e()); if (c) { cerrando = true; try { await S.guarda(c); } catch {} cerrando = false; } }
  if (mio().figura && !simple() && !abriendo) { const a = !mio().casa ? A.estrenar(yo()) : A.amanecer(e(), yo()); if (a) { abriendo = true; try { await S.guarda(a); } catch (x) { console.warn(x); } abriendo = false; } }
  setTimeout(revisaNivel, 700); setTimeout(empiezaGuia, 900); setTimeout(avisaSalud, 1600);
}
let abriendo = false;
setInterval(() => { const r = $('.reloj', vista); if (r) r.textContent = hora(); if (dia !== L.hoy()) { dia = L.hoy(); location.reload(); } if (pantalla === 'inicio' && !ui.visita && !document.hidden && guia.hidden && mio() && L.salud(yo(), e()).n && Math.random() < .5) { suelta('estornudo'); } }, 15000);
(async () => {
  const p = new URLSearchParams(location.search), emu = p.get('emulador');
  if (MAESTRO) { MA = await import('./maestro.js'); S = new MA.Maestro(); } else if (FIREBASE || (emu && location.hostname === 'localhost')) { const { Nube } = await import('./nube.js'); S = new Nube(FIREBASE || { apiKey: 'x', projectId: 'demo-brillo', appId: 'x' }, emu); } else { const { Demo } = await import('./demo.js'); S = new Demo(); }
  S.error = x => di(FALLAS[x.code] || 'No se pudo guardar.');
  const t = location.hash.slice(1); if (APPS[t]) ui.app = t;
  const modelo = Promise.all([import('./figura.js'), import('./hogar.js')]).then(([m, g]) => { F3 = m; HG = g; vit = new m.Vitrina(); vit.alTocar = () => efecto('toca', 1.2); hogar = new g.Hogar(); hogar.alTocar = tocaCasa; hogar.alBarrer = talla; }).catch(x => console.warn('Sin figuras 3D', x));
  try { await modelo; await S.inicia(alCambiar); } catch (x) { console.error(x); vista.innerHTML = '<div class="lleva"><h1>No pude conectar</h1><p>Revisa tu internet y vuelve a abrir la app.</p><button class="btn" onclick="location.reload()">Reintentar</button></div>'; }
  if (location.hash === '#maestro') { history.replaceState(null, '', location.pathname + location.search); pideClave(); }
  // las miniaturas del Clóset se dibujan en ratos libres, para que abra sin trabarse
  const libre = window.requestIdleCallback || (f => setTimeout(f, 80)), cosas = Object.keys(K.COSAS).filter(k => K.COSAS[k].lugar !== 'fondo');
  const muebles = Object.keys(K.MUEBLES).map(k => 'm:' + k); cosas.push(...muebles);
  const adelanta = () => { const k = cosas.shift(); if (k && F3 && e() && !simple()) libre(() => { k.startsWith('m:') ? HG?.retratoMueble(k.slice(2)) : F3.retratoCosa(k); adelanta(); }); }; setTimeout(adelanta, 2500);
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
