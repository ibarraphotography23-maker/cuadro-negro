// Reglas de la casa: qué hay, qué se ensucia, qué se rompe y cuánto cuesta. Sin pantalla ni red.
import { PLANOS, CASAS, MUEBLES, MUGRE, TIPOS, VENDEDORES } from './catalogo.js';
import { entre } from './logica.js';

/** Azar repetible: la misma semilla da siempre lo mismo (así las ofertas del día no cambian al recargar). */
export function dado(texto) {
  let h = 1779033703; for (const c of String(texto)) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), h = h << 13 | h >>> 19;
  return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
export const planoDe = c => PLANOS[CASAS[c.nivel].id];
/** Todos los lugares para mueble: [{ k: 'sala_sofa', cuarto, tipo }] */
export const lugares = (c, cuarto) => Object.entries(planoDe(c)).filter(([id]) => !cuarto || id === cuarto).flatMap(([id, q]) => Object.keys(q.pon).map(tipo => ({ k: `${id}_${tipo}`, cuarto: id, tipo })));
export const puesto = (c, k) => c.pon?.[k];

/** El primer depa: una caja de cartón, un colchón, una fuga y mugre por todos lados. */
export const casaNueva = f => ({
  nivel: 0, dia: f, reto: 1, pon: { todo_cama: { m: 'cama0' }, todo_mesa: { m: 'mesa0' } }, tinta: {}, gastos: [], n: 9, fugas: ['todo'],
  mugre: [[1, 'basura', 0], [2, 'polvo', 1], [3, 'costra', 3], [4, 'platos', 4], [5, 'charco', 5], [6, 'ropa', 6], [7, 'polvo', 8]].map(([i, q, p]) => ({ i, q, c: 'todo', p })),
});

const topeMugre = c => Object.keys(planoDe(c)).length * 4 + 3;
/** Lo que pasa mientras nadie ve: cada día aparece mugre y a veces algo se descompone. Tres días sin entrar es lo peor que puede pasar. */
export function amanece(c, f, enferma = false, azar = dado(f + JSON.stringify(c.pon) + c.n)) {
  if (c.dia >= f) return null;
  const plano = planoDe(c), cuartos = Object.keys(plano), mugre = [...(c.mugre || [])], fugas = [...(c.fugas || [])], pon = { ...c.pon }, z = l => l[Math.floor(azar() * l.length)]; let n = c.n || 1;
  for (let d = Math.min(3, entre(c.dia, f)); d > 0; d--) {
    for (let i = 0; i < (enferma ? 5 : 3) + c.nivel && mugre.length < topeMugre(c); i++) {
      const q = z(cuartos), fuera = plano[q].fuera, libre = plano[q].sucio.map((_, p) => p).filter(p => !mugre.some(x => x.c === q && x.p === p)); if (!libre.length) continue;
      const tipos = Object.keys(MUGRE).filter(t => t !== 'costra' && ['hojas', 'lodo'].includes(t) === !!fuera);
      mugre.push({ i: ++n, q: i === 0 && !mugre.some(x => x.q === 'costra') ? 'costra' : z(tipos), c: q, p: z(libre) });
    }
    if (azar() < .4 && !fugas.length) fugas.push(z(cuartos));
    const fragil = Object.entries(pon).filter(([, x]) => !x.roto && MUEBLES[x.m].n < 3 && MUEBLES[x.m].n > 0 && !['tapete', 'planta', 'cuadro', 'arbol'].includes(MUEBLES[x.m].tipo));
    if (fragil.length && azar() < .3 && !Object.values(pon).some(x => x.roto)) { const [k, x] = z(fragil); pon[k] = { ...x, roto: true }; }
  }
  return { ...c, dia: f, n, mugre, fugas, pon };
}

/** Qué tan bonita está, de 0 a 100: los muebles suman y la mugre y lo descompuesto restan. */
export function encanto(c) {
  const l = lugares(c), suma = l.reduce((s, { k }) => { const x = c.pon?.[k]; return s + (x ? MUEBLES[x.m].encanto * (x.roto ? .3 : 1) : 0); }, 0);
  const pct = suma / (l.length * 7) * 100 - (c.mugre?.length || 0) * 1.5 - (c.fugas?.length || 0) * 5;
  return Math.round(Math.max(0, Math.min(100, pct)));
}

/** Lo que falta para poder mudarse, o null si ya no hay a dónde. */
export function mudanza(c, monedas) {
  const a = CASAS[c.nivel + 1]; if (!a) return null; const l = lugares(c), van = l.filter(({ k }) => c.pon?.[k]).length, malo = (c.fugas?.length || 0) + Object.values(c.pon || {}).filter(x => x.roto).length;
  return { ...a, van, de: l.length, malo, falta: Math.max(0, a.precio - monedas), lista: van === l.length && !malo && monedas >= a.precio };
}
/** Se lleva sus muebles: cada uno al primer lugar libre de su tipo en la casa nueva. */
export function empaca(c, f) {
  const n = { ...c, nivel: c.nivel + 1, dia: f, mugre: [], fugas: [], tinta: {}, pon: {} };
  for (const x of Object.values(c.pon)) { const l = lugares(n).find(({ k, tipo }) => tipo === MUEBLES[x.m].tipo && !n.pon[k]); if (l) n.pon[l.k] = x; }
  const primero = Object.keys(planoDe(n))[0]; n.mugre = [['polvo', 0], ['basura', 2], ['costra', 4]].map(([q, p], i) => ({ i: (c.n || 0) + i + 1, q, c: primero, p })); n.n = (c.n || 0) + 3;
  return n;
}

/** Al estrenar, el mueble viejo se toma a cuenta: 40 % de lo que valía, la mitad si está roto. */
export const aCuenta = x => x ? Math.floor(MUEBLES[x.m].precio * (x.roto ? .2 : .4)) : 0;
export const costo = (c, k, precio) => Math.max(0, precio - aCuenta(c.pon?.[k]));
/** Dónde va un mueble: el lugar vacío de su tipo; si no hay, donde está el más sencillo. */
export function donde(c, tipo) {
  const l = lugares(c).filter(x => x.tipo === tipo); if (!l.length) return null;
  return (l.find(x => !c.pon?.[x.k]) || l.sort((a, b) => MUEBLES[c.pon[a.k].m].n - MUEBLES[c.pon[b.k].m].n)[0]).k;
}

/** Cinco ventas de segunda mano que cambian cada día. Baratas, pero algunas llegan con un detalle. */
export function ofertas(c, f, yo) {
  const az = dado(f + yo), z = l => l[Math.floor(az() * l.length)], tipos = [...new Set(lugares(c).map(l => l.tipo))], r = [];
  for (let i = 0; i < 40 && r.length < 5; i++) {
    const tipo = z(tipos), n = az() < .5 ? 1 : az() < .75 ? 2 : 3, m = tipo + n; if (r.some(x => MUEBLES[x.m].tipo === tipo) && tipos.length > 5) continue;
    const roto = az() < .5 && !['tapete', 'planta', 'cuadro', 'arbol'].includes(tipo), v = z(VENDEDORES), precio = Math.max(5, Math.round(MUEBLES[m].precio * (roto ? .3 + az() * .12 : .5 + az() * .15) / 5) * 5);
    r.push({ i: r.length, m, roto, precio, vende: v[0], dice: v[1], cede: az() < .6 ? Math.max(1, Math.round(precio * (.1 + az() * .15))) : 0 }); // cede: lo que baja si regateas
  }
  return r;
}
export const nombreTipo = t => TIPOS[t][0];
