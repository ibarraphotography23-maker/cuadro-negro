// Modo real: los datos viven en Firestore y se sincronizan entre todos los teléfonos.
import { initializeApp } from '../lib/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged, connectAuthEmulator } from '../lib/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache, connectFirestoreEmulator, doc, collection, query, where, onSnapshot, getDoc, getDocs, writeBatch, runTransaction, increment, deleteDoc } from '../lib/firebase-firestore.js';
import * as L from './logica.js'; import { miembroNuevo, nuevoId } from './acciones.js'; import { aplica } from './guardar.js'; import { FIGURA_BASE } from './catalogo.js';

const COL = ['miembros', 'tareas', 'turnos', 'premios', 'canjes', 'jugadas', 'pagos', 'aportes'];
const claro = v => v && typeof v === 'object' && '__inc' in v ? increment(v.__inc) : v;
const traduce = d => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, claro(v)]));
const huella = async (cod, m, pin) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`brillo|${cod}|${m}|${pin}`))), b => b.toString(16).padStart(2, '0')).join('');
const recuerda = v => { try { return v === undefined ? JSON.parse(localStorage.getItem('brillo-casa')) : localStorage.setItem('brillo-casa', JSON.stringify(v)); } catch { return null; } };

export class Nube {
  tipo = 'nube'; e = null; yo = null; cortes = [];
  constructor(cfg, emulador) {
    const app = initializeApp(cfg); this.auth = getAuth(app);
    let cache; try { cache = emulador ? memoryLocalCache() : persistentLocalCache({ tabManager: persistentMultipleTabManager() }); } catch { cache = memoryLocalCache(); }
    this.db = initializeFirestore(app, { localCache: cache });
    if (emulador) { connectAuthEmulator(this.auth, `http://${emulador}:9099`, { disableWarnings: true }); connectFirestoreEmulator(this.db, emulador, 8080); }
  }
  async inicia(alCambiar) {
    this.avisa = alCambiar;
    this.uid = await new Promise(r => { const c = onAuthStateChanged(this.auth, u => { c(); r(u?.uid); }); });
    if (!this.uid) this.uid = (await signInAnonymously(this.auth)).user.uid;
    const g = recuerda(); if (g?.codigo && g.uid === this.uid) this.escucha(g.codigo, g.yo); else alCambiar();
  }
  ruta(r, c = this.codigo) { return r ? doc(this.db, 'familias', c, ...r.split('/')) : doc(this.db, 'familias', c); }
  escucha(codigo, yo) {
    this.cortes.forEach(f => f()); this.codigo = codigo; this.yo = yo; recuerda({ codigo, yo, uid: this.uid });
    const e = { familia: null, miembros: null, tareas: null, turnos: null, premios: null, canjes: null, jugadas: null, pagos: null, aportes: null }, ini = L.masDias(L.lunes(L.hoy()), -7);
    const listo = () => { if (Object.values(e).every(Boolean)) { this.e = e; this.avisa(); } };
    const falla = x => { console.warn(x); if (x.code === 'permission-denied') this.salir(); };
    this.cortes = [onSnapshot(this.ruta(''), s => { if (!s.exists()) { if (!s.metadata.fromCache) this.salir(); return; } e.familia = { ...s.data(), codigo }; listo(); }, falla),
      ...COL.map(c => { let q = collection(this.db, 'familias', codigo, c); if (c === 'turnos') q = query(q, where('fecha', '>=', ini)); if (c === 'canjes') q = query(q, where('fecha', '>=', L.masDias(ini, -60)));
        return onSnapshot(q, s => { e[c] = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); listo(); }, falla); })];
  }
  salir() { this.cortes.forEach(f => f()); this.cortes = []; this.e = null; this.yo = this.codigo = null; recuerda(null); this.avisa(); }

  async crea(familia, nombre, pin) {
    const codigo = nuevoId().slice(0, 8).toUpperCase(), yo = nuevoId(), b = writeBatch(this.db), pinH = await huella(codigo, yo, pin);
    b.set(doc(this.db, 'sistema', 'candado'), { codigo, uid: this.uid });
    b.set(this.ruta('', codigo), { nombre: familia, premio: '', meta: { pts: 500, premio: '' }, semanaCerrada: L.lunes(L.hoy()), ultimo: null, creador: this.uid });
    b.set(this.ruta('miembros/' + yo, codigo), { ...miembroNuevo(nombre, 0, true), conPin: true, figura: { ...FIGURA_BASE, especie: 'oso', color: 'mantequilla' } });
    b.set(this.ruta('llaves/' + yo, codigo), { pin: pinH }); b.set(this.ruta('aparatos/' + this.uid, codigo), { miembro: yo, pin: pinH });
    await b.commit(); this.escucha(codigo, yo);
  }
  async busca(codigo) {
    const s = await getDoc(this.ruta('', codigo)); if (!s.exists()) return null;
    const m = await getDocs(collection(this.db, 'familias', codigo, 'miembros'));
    return { codigo, nombre: s.data().nombre, miembros: Object.fromEntries(m.docs.map(d => [d.id, d.data()])) };
  }
  async entra(codigo, yo, pin, nuevo) {
    const pinH = await huella(codigo, yo, pin), con = llave => { const b = writeBatch(this.db); if (llave) b.set(this.ruta('llaves/' + yo, codigo), { pin: pinH }); b.set(this.ruta('aparatos/' + this.uid, codigo), { miembro: yo, pin: pinH }); return b.commit(); };
    if (nuevo) { try { await con(true); } catch (x) { if (x.code !== 'permission-denied') throw x; await con(false); } const b = writeBatch(this.db); b.update(this.ruta('miembros/' + yo, codigo), { conPin: true }); await b.commit(); }
    else await con(false);
    this.escucha(codigo, yo);
  }
  async borraPin(id) { const b = writeBatch(this.db); b.delete(this.ruta('llaves/' + id)); b.update(this.ruta('miembros/' + id), { conPin: false }); await b.commit(); }

  async guarda({ ops, espera }) {
    const pon = b => { for (const [v, r, d] of ops) v === 'del' ? b.delete(this.ruta(r)) : v === 'set' ? b.set(this.ruta(r), d) : b.update(this.ruta(r), traduce(d)); };
    // sin señal, Firestore lo deja en cola
    if (!espera) { const b = writeBatch(this.db); pon(b); const p = b.commit(); p.catch(x => this.error?.(x)); aplica(this.e, ops); return; } // se ve al instante; el aviso de Firestore lo confirma
    if (!navigator.onLine) throw Object.assign(new Error('Sin internet'), { code: 'unavailable' });
    await runTransaction(this.db, async tx => {
      for (const x of espera) { const s = await tx.get(this.ruta(x.ruta)); if ((s.data()?.[x.campo] ?? null) !== (x.vale ?? null)) throw Object.assign(new Error('Alguien se adelantó'), { code: 'cambio' }); }
      pon(tx);
    });
  }
  async foto(id) { return (await getDoc(this.ruta('fotos/' + id))).data()?.img; }
}
