// Música y efectos (hechos con ElevenLabs). Nada suena hasta que la persona toca la pantalla.
const lee = (k, si) => { try { const v = localStorage.getItem('brillo-' + k); return v === null ? si : v === '1'; } catch { return si; } };
const pon = (k, v) => { try { localStorage.setItem('brillo-' + k, v ? '1' : '0'); } catch {} };
export const gusto = { musica: lee('musica', true), efectos: lee('efectos', true), voz: lee('voz', true) };

// [inicio, duración]: el archivo trae un poco de vuelta repetida en cada orilla para que el corte no se note
const LAZOS = { casa: [.25, 52.17703], juego: [.25, 38.714286], talla: [.1, 2.72] };
const VOL = { casa: .2, juego: .26, talla: .5, toca: .35, abre: .4, listo: .7, moneda: .55, sube: .7, caja: .65, limpio: .6, atrapa: .6, lodo: .5, carta: .5, estornudo: .55, tornillo: .6, agua: .6, pop: .4 };
let ctx, quiero = null, suena = null, tallando = null; const guardado = {};

const listo = () => { // solo después de un toque
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
  try { ctx ??= new AudioContext(); if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return ctx; } catch { return null; }
};
const trae = n => guardado[n] ??= fetch(`sonido/${n}.mp3`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(x => { console.warn('Sin sonido', n, x); delete guardado[n]; return null; });
const toca = (buf, vol, lazo, tono = 1) => {
  const f = ctx.createBufferSource(), g = ctx.createGain(); f.buffer = buf; f.playbackRate.value = tono; g.gain.value = vol; f.connect(g).connect(ctx.destination);
  if (lazo) { f.loop = true; f.loopStart = lazo[0]; f.loopEnd = lazo[0] + lazo[1]; f.start(0, lazo[0]); } else f.start(); return { f, g };
};
const baja = (x, seg = .6) => { if (!x) return; const t = ctx.currentTime; x.g.gain.setTargetAtTime(0, t, seg / 4); x.f.stop(t + seg * 1.5); };

/** Un efecto. `tono` lo sube o lo baja un poco para que las repeticiones no cansen. */
export async function efecto(n, tono = 1) { if (!gusto.efectos || document.hidden || !listo()) return; const b = await trae(n); if (b) toca(b, VOL[n], null, tono); }

/** Música de fondo: 'casa', 'juego' o null para callarla. Pedir la misma dos veces no la reinicia. */
export async function musica(n) {
  quiero = n; const si = gusto.musica ? n : null;
  if (suena?.n === si) return; if (!si) { baja(suena?.x); suena = null; return; }
  if (!listo()) return; const b = await trae(si); if (!b || quiero !== n || !gusto.musica || suena?.n === si) return;
  baja(suena?.x); const x = toca(b, 0, LAZOS[si]); x.g.gain.setTargetAtTime(VOL[si], ctx.currentTime, .35); suena = { n: si, x };
}
/** La voz que guía. Una frase a la vez: la nueva calla a la anterior, y la música baja mientras habla. */
let habla = null, diria = null;
export const calla = () => { diria = null; if (habla) { try { baja(habla.x, .12); } catch {} habla = null; sube(); } };
const sube = (v = 1) => { if (suena) suena.x.g.gain.setTargetAtTime(VOL[suena.n] * v, ctx.currentTime, .15); };
export async function voz(n) {
  calla(); if (!gusto.voz) return; if (!listo()) { diria = n; return; } // antes del primer toque se queda formada
  const yo = habla = {}, b = await trae('voz/' + n); if (!b || habla !== yo || document.hidden) { if (habla === yo) habla = null; return; }
  sube(.35); yo.x = toca(b, .95); yo.x.f.onended = () => { if (habla === yo) { habla = null; sube(); } };
}
/** Roce de la esponja: suena mientras se talla. */
export async function talla(si) {
  if (si === !!tallando) return; if (!si) { baja(tallando?.f ? tallando : null, .15); tallando = null; return; }
  if (!gusto.efectos || !listo()) return; const yo = tallando = {}, b = await trae('talla'); if (b && tallando === yo) Object.assign(yo, toca(b, VOL.talla, LAZOS.talla));
}
export function cambia(k, v = !gusto[k]) { gusto[k] = v; pon(k, v); if (k === 'musica') musica(quiero); if (k === 'efectos' && !v) talla(false); if (k === 'voz' && !v) calla(); }

const despierta = () => { if (listo()) { if (quiero) musica(quiero); if (diria) voz(diria); trae('toca'); trae('abre'); } };
addEventListener('pointerup', despierta, { capture: true }); addEventListener('keydown', despierta, { capture: true });
document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume(); });
