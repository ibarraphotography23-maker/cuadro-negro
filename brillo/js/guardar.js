// Aplica operaciones sobre un objeto en memoria (lo usa la demo y las pruebas).
const lee = (o, ruta) => { const [c, id] = ruta.split('/'); return c ? o[c]?.[id] : o.familia; };
export function aplica(e, ops, espera) {
  for (const x of espera || []) if ((lee(e, x.ruta)?.[x.campo] ?? null) !== (x.vale ?? null)) throw Object.assign(new Error('Alguien se adelantó'), { code: 'cambio' });
  for (const [verbo, ruta, datos] of ops) {
    const [c, id] = ruta.split('/');
    if (verbo === 'del') { if (e[c]) delete e[c][id]; continue; }
    if (verbo === 'set') { (e[c] ??= {})[id] = structuredClone(datos); continue; }
    const doc = lee(e, ruta); if (!doc) throw new Error('No existe ' + ruta);
    for (const [k, v] of Object.entries(datos)) {
      const p = k.split('.'), u = p.pop(); let o = doc; for (const q of p) o = o[q] ??= {};
      if (v && typeof v === 'object' && '__inc' in v) o[u] = (o[u] || 0) + v.__inc; else o[u] = structuredClone(v);
    }
  }
  return e;
}
