// Todo lo que se puede elegir, ganar, comprar o jugar.
export const ESPECIES = [['conejo', 'Conejo'], ['gato', 'Gato'], ['oso', 'Oso'], ['rana', 'Rana'], ['ajolote', 'Ajolote'], ['zorro', 'Zorro'], ['capibara', 'Capibara'], ['pollito', 'Pollito'], ['dragon', 'Dragón']];
export const COLORES = { rosa: '#ff9cc2', cereza: '#d81e46', mantequilla: '#ffd65a', matcha: '#9ccb6b', cielo: '#74bdf2', lila: '#b99bf0', mandarina: '#ff8f4d', leche: '#fff3e6', cacao: '#8a5a44', noche: '#3a3f5c' };
// para el fondo de la pantalla: los colores oscuros se aclaran y el texto se sigue leyendo
export const TONOS = { cereza: '#ff8fa3', cacao: '#cfa088', noche: '#98a0d6' };
export const PIELES = ['#ffe3d3', '#f6c6a4', '#d99a6c', '#a86a43', '#6d4230'];
export const PELOS = { cafe: '#4a2c20', negro: '#1f1a1e', rubio: '#e3b468', rojo: '#b1452a', rosa: '#ff7fb0', azul: '#4b7be0', cana: '#c9c6cc' };
export const PEINADOS = [['nada', 'Sin fleco'], ['recto', 'Fleco'], ['cortina', 'Cortina'], ['lado', 'De lado'], ['rizos', 'Rizos']];
export const OJOS = [['punto', 'Botón'], ['brillo', 'Brillantes'], ['dormilon', 'Con sueño'], ['pestanas', 'Pestañas'], ['feliz', 'Felices']];
export const BOCAS = [['sonrisa', 'Sonrisa'], ['gatito', 'Gatito'], ['dientes', 'Dientitos'], ['plana', 'Seria']];

// lugar: cabeza | cara | mano | espalda | fondo · rareza: 1 común, 2 rara, 3 secreta
export const COSAS = {
  mono: { nombre: 'Moño gigante', lugar: 'cabeza', rareza: 1, precio: 80 },
  flor: { nombre: 'Margarita', lugar: 'cabeza', rareza: 1, precio: 80 },
  boina: { nombre: 'Boina', lugar: 'cabeza', rareza: 1, precio: 110 },
  cubeta: { nombre: 'Cubeta de sombrero', lugar: 'cabeza', rareza: 2, precio: 160 },
  audifonos: { nombre: 'Audífonos', lugar: 'cabeza', rareza: 2, precio: 200 },
  vaquero: { nombre: 'Sombrero vaquero', lugar: 'cabeza', rareza: 2, precio: 220 },
  corona: { nombre: 'Corona', lugar: 'cabeza', rareza: 3, precio: 420 },
  redondos: { nombre: 'Lentes redondos', lugar: 'cara', rareza: 1, precio: 90 },
  corazones: { nombre: 'Lentes de corazón', lugar: 'cara', rareza: 2, precio: 180 },
  futuro: { nombre: 'Visor Y2K', lugar: 'cara', rareza: 3, precio: 320 },
  matcha: { nombre: 'Matcha con hielo', lugar: 'mano', rareza: 1, precio: 100 },
  plumero: { nombre: 'Plumero', lugar: 'mano', rareza: 1, precio: 90 },
  trapeador: { nombre: 'Trapeador', lugar: 'mano', rareza: 1, precio: 90 },
  globo: { nombre: 'Globo', lugar: 'mano', rareza: 2, precio: 170 },
  varita: { nombre: 'Varita de estrella', lugar: 'mano', rareza: 3, precio: 340 },
  mochila: { nombre: 'Mochila', lugar: 'espalda', rareza: 1, precio: 120 },
  capa: { nombre: 'Capa', lugar: 'espalda', rareza: 2, precio: 210 },
  alas: { nombre: 'Alas de mariposa', lugar: 'espalda', rareza: 3, precio: 400 },
  vichy: { nombre: 'Mantel de cuadros', lugar: 'fondo', rareza: 1, precio: 100 },
  burbujas: { nombre: 'Burbujas', lugar: 'fondo', rareza: 1, precio: 100 },
  estrellas: { nombre: 'Lluvia de estrellas', lugar: 'fondo', rareza: 2, precio: 180 },
  atardecer: { nombre: 'Atardecer', lugar: 'fondo', rareza: 2, precio: 200 },
  disco: { nombre: 'Pista de disco', lugar: 'fondo', rareza: 3, precio: 360 },
};
export const LUGARES = [['cabeza', 'Cabeza'], ['cara', 'Cara'], ['mano', 'Mano'], ['espalda', 'Espalda'], ['fondo', 'Fondo']];
export const RAREZA = ['', 'Común', 'Rara', 'Secreta'];

export const PORRAS = [['hands-clapping', 'Aplauso'], ['heart', 'Corazón'], ['fire', 'Fuego'], ['crown', 'Corona']];

// Sugerencias para empezar: dias 0 = lunes
const T = [0, 1, 2, 3, 4, 5, 6];
export const SUGERIDAS = [
  { nombre: 'Lavar los platos', icono: 'fork-knife', pts: 20, dias: T },
  { nombre: 'Sacar la basura', icono: 'trash', pts: 10, dias: [0, 2, 4] },
  { nombre: 'Lavar el piso', icono: 'broom', pts: 35, dias: [2, 5] },
  { nombre: 'Lavar el patio', icono: 'drop', pts: 50, dias: [5] },
  { nombre: 'Recoger los cuartos', icono: 'bed', pts: 20, dias: [1, 3, 5] },
  { nombre: 'Limpiar los baños', icono: 'toilet', pts: 50, dias: [2, 5] },
  { nombre: 'Limpiar la cocina', icono: 'cooking-pot', pts: 35, dias: [0, 3, 6] },
  { nombre: 'Barrer', icono: 'broom', pts: 20, dias: [0, 2, 4] },
  { nombre: 'Lavar la ropa', icono: 'washing-machine', pts: 35, dias: [5] },
  { nombre: 'Doblar la ropa', icono: 't-shirt', pts: 20, dias: [6] },
  { nombre: 'Sacudir la sala', icono: 'couch', pts: 20, dias: [1, 4] },
  { nombre: 'Regar las plantas', icono: 'plant', pts: 10, dias: [1, 4] },
  { nombre: 'Atender a la mascota', icono: 'dog', pts: 10, dias: T },
  { nombre: 'Hacer el súper', icono: 'shopping-cart', pts: 35, dias: [6] },
  { nombre: 'Lavar el carro', icono: 'car', pts: 50, dias: [6] },
];
export const ICONOS_TAREA = ['fork-knife', 'trash', 'broom', 'drop', 'bed', 'toilet', 'cooking-pot', 'washing-machine', 't-shirt', 'couch', 'plant', 'dog', 'cat', 'shopping-cart', 'car', 'shower', 'dresser', 'books', 'baby', 'paint-brush', 'sparkle'];
export const ESFUERZO = [[10, 'Rápida', '5 min'], [20, 'Normal', '15 min'], [35, 'Pesada', '30 min'], [50, 'Épica', '1 hora']];
export const PREMIOS_SUGERIDOS = [
  { nombre: 'Elegir la película', icono: 'film-slate', precio: 120 },
  { nombre: 'Postre a elección', icono: 'ice-cream', precio: 150 },
  { nombre: 'Un día sin platos', icono: 'fork-knife', precio: 250 },
  { nombre: 'Noche de pizza', icono: 'pizza', precio: 400 },
  { nombre: 'Escoger la música del carro', icono: 'music-notes', precio: 80 },
  { nombre: 'Dormir hasta tarde', icono: 'bed', precio: 200 },
  { nombre: 'Un café o matcha', icono: 'heart', precio: 220 },
  { nombre: 'Un día sin tareas', icono: 'star', precio: 450 },
  { nombre: 'Salida al cine', icono: 'film-slate', precio: 700 },
  { nombre: 'Permiso para una salida', icono: 'car', precio: 600 },
  { nombre: 'Ropa nueva', icono: 't-shirt', precio: 1200 },
  { nombre: 'Dinero para gastar', icono: 'coin', precio: 1000 },
];
// Pagos de la casa: nombre, dibujo y día en que suele vencer.
export const PAGOS_SUGERIDOS = [['Luz', 'lightning', 15], ['Agua', 'drop', 20], ['Gas', 'fire', 10], ['Internet', 'share-network', 5], ['Comida', 'shopping-cart', 1], ['Renta', 'house', 1], ['Teléfono', 'device-mobile', 10], ['Películas y series', 'film-slate', 12], ['Mascotas', 'dog', 5], ['Carro', 'car', 15]];
export const MONEDAS_PAGO = [[150, 'Normal'], [250, 'Importante'], [400, 'La grande']];
export const ICONOS_PREMIO = ['gift', 'film-slate', 'ice-cream', 'pizza', 'fork-knife', 'bed', 'car', 'heart', 'star', 'coin', 't-shirt', 'shopping-cart'];
// premio(p): monedas por partida, de 0 a 6. En «parejas» gana quien usa menos intentos.
// Los que dicen `casa` no salen en la lista de juegos: se abren al tocar algo de la casa.
export const JUEGOS = {
  combina: { nombre: 'Combina y limpia', dice: 'Junta tres iguales y quita la mugre', icono: 'sparkle', unidad: 'nivel', premio: p => p > 0 ? Math.min(6, 3 + Math.floor(p / 6)) : 0 },
  ropa: { nombre: 'Ropa al vuelo', dice: 'Atrapa la ropa limpia y esquiva el lodo', icono: 't-shirt', unidad: 'prendas', premio: p => Math.min(6, Math.floor(p / 5)) },
  parejas: { nombre: 'Parejas', dice: 'Encuentra las figuras iguales', icono: 'cards', unidad: 'intentos', menos: true, premio: p => p <= 9 ? 6 : p <= 11 ? 5 : p <= 14 ? 4 : p <= 18 ? 3 : 2 },
  fuga: { nombre: 'Tapa la fuga', dice: 'Gira los tubos', icono: 'drop', casa: true, premio: p => p > 0 ? 3 : 0 },
  arregla: { nombre: 'Aprieta los tornillos', dice: 'Detén la aguja en lo verde', icono: 'gear-six', casa: true, premio: p => p > 0 ? 3 : 0 },
};
export const FIGURA_BASE = { especie: 'conejo', color: 'rosa', piel: 0, pelo: 'cafe', peinado: 'recto', ojos: 'brillo', boca: 'sonrisa' };

/* ---------- la casa ---------- */
// Cada cuarto mide 6.4 de lado y se ve de frente, como casa de muñecas: x a la derecha, z hacia quien mira.
// Cada mueble tiene su lugar fijo, así que nada queda encima de otra cosa. `sucio`: puntos libres donde aparece mugre.
export const PLANOS = {
  depa: { todo: { nombre: 'El depa', pon: { cama: [-2.12, -1.85], cocina: [1.85, -2.68], lampara: [-.72, -2.8], cuadro: [-2.12, 2.55], sofa: [-2.6, 1.25, 1], mesa: [2.1, 1.2], tapete: [-.45, 1.3], planta: [2.75, -1.55] }, ventana: 1.85, fuga: [.2, -2.72], sucio: [[-.3, -.9], [.6, .1], [-.6, 2.7], [.9, 2.7], [.2, -1.7], [-1.35, 0], [1.1, -.8], [2.6, 2.75], [-2.6, 2.85]] } },
  casa: {
    sala: { nombre: 'Sala', pon: { sofa: [-2.6, .2, 1], tele: [2.8, .2, -1], librero: [0, -2.85], tapete: [0, .3], lampara: [-2.75, -2.75], planta: [2.72, -2.7], cuadro: [-1.75, 2.35] }, ventana: 1.75, fuga: [1.6, -2.72], sucio: [[0, -1.5], [1.2, -1], [-1.2, -1.3], [.2, 1.9], [1.7, 2.4], [-1.6, 2.6], [2.6, 2.4], [0, .4]] },
    cocina: { nombre: 'Cocina', pon: { cocina: [-1.85, -2.68], refri: [.35, -2.68], mesa: [.5, .7], cuadro: [1.75, 2.35], planta: [2.72, -2.7] }, ventana: -1.85, fuga: [1.5, -2.72], sucio: [[-1.7, -1.2], [.3, -1.3], [2.2, -1.2], [-2.3, .5], [-1.6, 2], [.4, 2.5], [2.4, 2.2], [2.5, .4]] },
    recamara: { nombre: 'Recámara', pon: { cama: [0, -1.85], ropero: [-2.2, -2.78], lampara: [1.45, -2.8], escritorio: [2.6, .8, -1], tapete: [-.7, 1.2], cuadro: [0, 2.6] }, ventana: 2.2, fuga: [2.6, -2.72], sucio: [[-2, -1.2], [1.6, -1.4], [-2.4, .4], [-.7, 2.7], [1.3, 2.5], [-2.4, 2.2], [.7, .1], [2.6, 2.8]] },
  },
  mansion: {
    sala: { nombre: 'Salón', pon: { sofa: [-2.6, .2, 1], tele: [2.8, .2, -1], chimenea: [0, -2.8], tapete: [0, .3], lampara: [-2.75, -2.75], planta: [2.72, -2.7], cuadro: [-1.75, 2.35] }, ventana: 1.75, fuga: [1.6, -2.72], sucio: [[0, -1.5], [1.2, -1], [-1.2, -1.3], [.2, 1.9], [1.7, 2.4], [-1.6, 2.6], [2.6, 2.4], [0, .4]] },
    cocina: { nombre: 'Cocina', pon: { cocina: [-1.85, -2.68], refri: [.35, -2.68], mesa: [.5, .7], cuadro: [1.75, 2.35], planta: [2.72, -2.7] }, ventana: -1.85, fuga: [1.5, -2.72], sucio: [[-1.7, -1.2], [.3, -1.3], [2.2, -1.2], [-2.3, .5], [-1.6, 2], [.4, 2.5], [2.4, 2.2], [2.5, .4]] },
    recamara: { nombre: 'Recámara', pon: { cama: [0, -1.85], ropero: [-2.2, -2.78], lampara: [1.45, -2.8], tapete: [-.7, 1.2], planta: [2.7, .6], cuadro: [0, 2.6] }, ventana: 2.2, fuga: [2.6, -2.72], sucio: [[-2, -1.2], [1.6, -1.4], [-2.4, .4], [-.7, 2.7], [1.3, 2.5], [-2.4, 2.2], [.7, .1], [2.6, 2.4]] },
    estudio: { nombre: 'Estudio', pon: { librero: [-1.95, -2.85], piano: [1.7, -2.3], escritorio: [-2.55, 1, 1], tapete: [.4, .9], lampara: [-.45, -2.8], cuadro: [1.7, 2.45] }, ventana: 0, fuga: [.3, -2.72], sucio: [[-1.6, -1.6], [.2, -1.6], [1.6, -.5], [-.6, 2.6], [2.5, .8], [1.6, 2.6], [-2.5, 2.7], [.4, .9]] },
    bano: { nombre: 'Baño', pon: { tina: [-1.7, -2.4], lavabo: [1.1, -2.8], planta: [2.72, -2.7], tapete: [0, .3], cuadro: [2.35, 2.35] }, ventana: -1.7, fuga: [2, -2.72], sucio: [[-1.8, -1], [.2, -1.5], [1.7, -1.4], [-2.2, .8], [2.2, .7], [-.8, 2.3], [1, 2.6], [2.5, 2.4]] },
    jardin: { nombre: 'Jardín', fuera: true, pon: { alberca: [-1, -.2], arbol: [2.3, -2.3], asador: [2.45, -.4], camastro: [2.4, 1.7], fuente: [-2.2, 2.35] }, fuga: [1.1, -2.6], sucio: [[-1.8, -2.4], [.3, -2.3], [1.4, -1.2], [1.3, .5], [.2, 1.9], [1.1, 2.6], [-.7, 2.7], [-2.9, .4]] },
  },
};
export const CASAS = [
  { id: 'depa', nombre: 'Depa', dice: 'Chiquito, sucio y tuyo', precio: 0 },
  { id: 'casa', nombre: 'Casa', dice: 'Sala, cocina y recámara', precio: 900 },
  { id: 'mansion', nombre: 'Mansión', dice: 'Seis espacios, con alberca', precio: 3200 },
];
// tipo: [nombre, precio base, [sencillo, bueno, de lujo], sobrante de regalo]. El bueno cuesta 2.2 veces y el de lujo 5.
export const TIPOS = {
  cama: ['Cama', 70, ['Cama de resortes', 'Cama nube', 'Cama con dosel'], 'Colchón en el piso'],
  cocina: ['Cocina', 80, ['Parrilla y tarja', 'Cocina integral', 'Cocina de chef']],
  sofa: ['Sofá', 60, ['Sofá de la tía', 'Sofá modular', 'Sofá de terciopelo']],
  mesa: ['Comedor', 45, ['Mesa de plástico', 'Comedor redondo', 'Comedor de mármol'], 'Caja de cartón'],
  tapete: ['Tapete', 25, ['Tapete trenzado', 'Tapete de margarita', 'Tapete persa']],
  planta: ['Planta', 15, ['Suculenta', 'Monstera', 'Palmera dorada']],
  cuadro: ['Cuadro', 15, ['Póster', 'Cuadro de flores', 'Obra de arte']],
  lampara: ['Lámpara', 20, ['Lámpara de pie', 'Lámpara hongo', 'Lámpara de cristal']],
  tele: ['Tele', 90, ['Tele de cajón', 'Pantalla plana', 'Cine en casa']],
  refri: ['Refri', 90, ['Refri ruidoso', 'Refri retro', 'Refri de dos puertas']],
  ropero: ['Ropero', 60, ['Ropero de la abuela', 'Clóset blanco', 'Vestidor con espejo']],
  librero: ['Librero', 45, ['Librero de tablas', 'Librero de colores', 'Biblioteca']],
  escritorio: ['Escritorio', 50, ['Escritorio escolar', 'Escritorio con setup', 'Escritorio de dirección']],
  chimenea: ['Chimenea', 140, ['Chimenea de ladrillo', 'Chimenea blanca', 'Chimenea de mármol']],
  piano: ['Piano', 180, ['Piano desafinado', 'Piano de pared', 'Piano de cola']],
  tina: ['Tina', 120, ['Tina despostillada', 'Tina con patas', 'Jacuzzi']],
  lavabo: ['Lavabo', 60, ['Lavabo sencillo', 'Lavabo con mueble', 'Lavabo doble tono']],
  alberca: ['Alberca', 300, ['Alberca inflable', 'Alberca de azulejo', 'Alberca infinita']],
  arbol: ['Árbol', 40, ['Limonero', 'Jacaranda', 'Cerezo en flor']],
  asador: ['Asador', 60, ['Anafre', 'Asador de gas', 'Barra de parrilla']],
  camastro: ['Camastro', 45, ['Silla de playa', 'Camastro', 'Camastro con sombrilla']],
  fuente: ['Fuente', 150, ['Bebedero', 'Fuente de piedra', 'Fuente de tres pisos']],
};
const VECES = [0, 1, 2.2, 5], ENCANTO = [0, 2, 4, 7];
export const MUEBLES = Object.fromEntries(Object.entries(TIPOS).flatMap(([tipo, [, base, ns, regalo]]) => [...(regalo ? [[0, regalo]] : []), ...ns.map((n, i) => [i + 1, n])].map(([n, nombre]) => [tipo + n, { tipo, n, nombre, precio: Math.round(base * VECES[n] / 5) * 5, encanto: ENCANTO[n] }])));
export const GAMA = ['De regalo', 'Sencillo', 'Bueno', 'De lujo'];
export const PAREDES = { crema: ['Crema', '#f7e6cf', 0], rosa: ['Rosa', '#ffc2d8', 30], menta: ['Menta', '#bfe8cf', 30], cielo: ['Cielo', '#bfe0fb', 30], lila: ['Lila', '#d9c8fb', 30], durazno: ['Durazno', '#ffcfae', 30], cereza: ['Cereza', '#c93a58', 60], noche: ['Noche', '#454b75', 60] };
export const PISOS = { cemento: ['Cemento', '#b9b1a8', 0], madera: ['Madera', '#d09a63', 50], ajedrez: ['Ajedrez', '#fff3f7', 70], mosaico: ['Mosaico', '#8fcfd0', 70], nogal: ['Nogal', '#85543a', 90], marmol: ['Mármol', '#f1ece8', 140] };
export const MUGRE = { polvo: 'Polvo', charco: 'Charco', basura: 'Basura', ropa: 'Ropa tirada', platos: 'Platos sucios', hojas: 'Hojas secas', lodo: 'Lodo', costra: 'Mugre pegada' };
export const VENDEDORES = [['Doña Chelo', 'Se lo doy barato, ya no me cabe.'], ['El Güero', 'Está casi nuevo. Casi.'], ['Tía Lupita', 'Era de mi suegra. Llévatelo.'], ['Mudanzas Beto', 'Se nos quedó en la camioneta.'], ['Vecina del 4', 'Me urge que se lo lleven hoy.'], ['Primo Neto', 'Le falta tantito, pero jala.'], ['Señora Martha', 'Limpio y sin olor, lo juro.']];
