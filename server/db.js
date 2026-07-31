// Persistencia simple en JSON — misma filosofía que los otros proyectos (demo, sin DB externa).
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, 'data')
const DB_FILE = path.join(DATA_DIR, 'db.json')

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex')

// ── Seed con la información real del negocio ──────────────────────────────
const seed = () => ({
  branches: [
    {
      id: 'oriente',
      name: 'Buffhello Oriente',
      zone: 'Saltillo',
      address: 'Nubes 291, San Ángel, 25298 Saltillo, Coah.',
      phone: '844 681 9321',
      hours: 'Lun–Dom · 12:00 pm – 11:00 pm',
      rating: 3.9,
      reviews: 110,
      outdoor: false,
      accepting: true,
      lat: 25.4265,
      lng: -100.9426,
      maps: 'https://www.google.com/maps/search/?api=1&query=Buffhello+Oriente+Nubes+291+San+Angel+Saltillo'
    },
    {
      id: 'ramos',
      name: 'Buffhello Ramos Arizpe',
      zone: 'Ramos Arizpe',
      address: 'Carr. Monterrey–Saltillo km 9, Eulalio Gutiérrez, 25903 Ramos Arizpe, Coah.',
      phone: '844 431 7225',
      hours: 'Lun–Dom · 12:00 pm – 11:00 pm',
      rating: 3.9,
      reviews: 381,
      outdoor: true,
      accepting: true,
      lat: 25.5438,
      lng: -100.9553,
      maps: 'https://www.google.com/maps/search/?api=1&query=Buffhello+Carr+Monterrey+Saltillo+Ramos+Arizpe'
    }
  ],
  // unavailable: lista de ids de sucursal donde el producto está agotado/no se vende
  products: [
    { id: 'kilo-alitas',    cat: 'Alitas Bone-in', name: 'Kilo de Alitas',              desc: 'Doradas y jugosas, bañadas en la salsa que elijas. La leyenda de la casa.', price: 189, emoji: '🍗', popular: true, unavailable: [] },
    { id: 'media-alitas',   cat: 'Alitas Bone-in', name: 'Media Orden de Alitas',       desc: 'Para el antojo personal. Mismas alitas, mismo sabor, media culpa.',        price: 105, emoji: '🍗', unavailable: [] },
    { id: 'alitas-tama',    cat: 'Alitas Bone-in', name: 'Alitas Tamarindo',            desc: 'Agridulces con un toque de chile. Peligrosamente adictivas.',              price: 135, emoji: '🍯', popular: true, unavailable: [] },
    { id: 'alitas-bbq',     cat: 'Alitas Bone-in', name: 'Alitas BBQ',                  desc: 'Ahumadas, pegajosas y con ese dulzor que no falla.',                       price: 129, emoji: '🔥', unavailable: [] },
    { id: 'alitas-mango',   cat: 'Alitas Bone-in', name: 'Alitas Mango Habanero',       desc: 'Primero el mango, luego el golpe. Aguanta si puedes.',                     price: 135, emoji: '🥭', tag: 'HOT', unavailable: [] },
    { id: 'boneless',       cat: 'Alitas Boneless', name: 'Boneless Wings',             desc: 'Pura carne, cero hueso, todo el sabor buffalo.',                           price: 135, emoji: '🍿', popular: true, unavailable: [] },
    { id: 'kilo-boneless',  cat: 'Alitas Boneless', name: 'Kilo de Boneless',           desc: 'Un kilo de boneless para compartir… o no.',                                price: 199, emoji: '🍿', unavailable: [] },
    { id: 'boneless-lemon', cat: 'Alitas Boneless', name: 'Boneless Lemon Pepper',      desc: 'Cítricos, con pimienta y crujido perfecto.',                               price: 139, emoji: '🍋', unavailable: [] },
    { id: 'buffhello-burger', cat: 'Hamburguesas', name: 'Buffhello Burger',            desc: 'Carne artesanal, queso derretido y salsa secreta de la casa.',             price: 129, emoji: '🍔', popular: true, unavailable: [] },
    { id: 'doble-carne',    cat: 'Hamburguesas',   name: 'Doble Carne',                 desc: 'Doble carne, doble queso. Para hambres serias.',                           price: 159, emoji: '🍔', unavailable: [] },
    { id: 'buffalo-crunch', cat: 'Hamburguesas',   name: 'Burger Buffalo Crunch',       desc: 'Pollo crujiente bañado en buffalo dentro de un pan brioche.',              price: 145, emoji: '🍔', tag: 'NUEVA', unavailable: [] },
    { id: 'papas-buffalo',  cat: 'Papas y Extras', name: 'Papas Buffalo',               desc: 'Papas gajo con polvo buffalo y aderezo ranch.',                            price: 75,  emoji: '🍟', popular: true, unavailable: [] },
    { id: 'papas-fritas',   cat: 'Papas y Extras', name: 'Papas Fritas',                desc: 'Clásicas, doradas, imposibles de soltar.',                                 price: 55,  emoji: '🍟', unavailable: [] },
    { id: 'ensalada',       cat: 'Papas y Extras', name: 'Ensalada Buffalo',            desc: 'Fresca, con pollo buffalo y aderezo de la casa.',                          price: 95,  emoji: '🥗', unavailable: [] },
    { id: 'aros',           cat: 'Papas y Extras', name: 'Aros de Cebolla',             desc: 'Crujientes por fuera, dulces por dentro.',                                 price: 65,  emoji: '🧅', unavailable: [] },
    { id: 'dedos-queso',    cat: 'Papas y Extras', name: 'Dedos de Queso',              desc: 'Queso fundido con costra dorada. Se estiran solos.',                       price: 85,  emoji: '🧀', unavailable: [] },
    { id: 'michelada',      cat: 'Bebidas',        name: 'Michelada',                   desc: 'Preparada como debe ser: escarchada y con clamato.',                       price: 65,  emoji: '🍺', popular: true, unavailable: [] },
    { id: 'cerveza',        cat: 'Bebidas',        name: 'Cerveza',                     desc: 'Bien fría, como manda la ley.',                                            price: 45,  emoji: '🍺', unavailable: [] },
    { id: 'jarra-cerveza',  cat: 'Bebidas',        name: 'Jarra de Cerveza',            desc: 'Para la mesa completa. Gratis los fines de semana con combo familiar.',    price: 120, emoji: '🍻', unavailable: [] },
    { id: 'limonada',       cat: 'Bebidas',        name: 'Limonada Mineral',            desc: 'Recién exprimida, burbujeante y helada.',                                  price: 40,  emoji: '🍋', unavailable: [] },
    { id: 'refresco',       cat: 'Bebidas',        name: 'Refresco',                    desc: 'El acompañante de siempre.',                                               price: 35,  emoji: '🥤', unavailable: [] },
    { id: 'combo-buffalo',  cat: 'Combos',         name: 'Combo Alitas Buffalo + Papas', desc: 'Alitas buffalo con papas fritas. El combo que nunca falla.',              price: 159, emoji: '🍗', popular: true, unavailable: [] },
    { id: 'combo-burger',   cat: 'Combos',         name: 'Combo Burger + Papas + Refresco', desc: 'Todo lo que necesitas en una sola charola.',                           price: 169, emoji: '🍔', unavailable: [] },
    { id: 'combo-familiar', cat: 'Combos',         name: 'Combo Familiar',              desc: 'Kilo de alitas + papas buffalo + jarra de cerveza. Fin de semana: jarra gratis.', price: 299, discount: 15, emoji: '🎉', unavailable: [] }
  ],
  users: [
    { user: 'oriente', pass: sha('buffhello2026'), role: 'branch', branchId: 'oriente', label: 'Panel Sucursal Oriente' },
    { user: 'ramos',   pass: sha('buffhello2026'), role: 'branch', branchId: 'ramos',   label: 'Panel Sucursal Ramos Arizpe' },
    { user: 'admin',   pass: sha('buffhello2026'), role: 'admin',  branchId: null,      label: 'Admin General' }
  ],
  inventory: seedInventory(),
  orders: [],
  counter: 1000
})

// ── Almacén: materia prima por sucursal ───────────────────────────────────
// stock = existencias por sucursal · min = punto de reorden (alerta) · unit = unidad de medida
export function seedInventory() {
  const it = (id, name, cat, unit, emoji, oriente, ramos, min) =>
    ({ id, name, cat, unit, emoji, min, stock: { oriente, ramos }, updatedAt: new Date().toISOString() })
  return [
    // Pollo y carnes
    it('alitas',        'Alitas de pollo',        'Pollo y carnes', 'kg', '🍗', 45, 70, 20),
    it('boneless',      'Pechuga p/ boneless',    'Pollo y carnes', 'kg', '🍗', 22, 35, 10),
    it('carne-res',     'Carne para hamburguesa', 'Pollo y carnes', 'pz', '🥩', 60, 90, 30),
    it('tocino',        'Tocino',                 'Pollo y carnes', 'kg', '🥓', 8,  12, 4),
    it('jamon',         'Jamón',                  'Pollo y carnes', 'kg', '🍖', 6,  9,  3),

    // Salsas y aderezos
    it('salsa-buffalo', 'Salsa Buffalo',          'Salsas y aderezos', 'L', '🌶️', 14, 20, 6),
    it('salsa-bbq',     'Salsa BBQ',              'Salsas y aderezos', 'L', '🍯', 10, 15, 5),
    it('salsa-mango',   'Salsa Mango Habanero',   'Salsas y aderezos', 'L', '🥭', 7,  10, 4),
    it('salsa-tamarindo','Salsa Tamarindo',       'Salsas y aderezos', 'L', '🍯', 6,  9,  4),
    it('ranch',         'Aderezo Ranch',          'Salsas y aderezos', 'L', '🥛', 9,  13, 4),
    it('catsup',        'Cátsup y mostaza',       'Salsas y aderezos', 'L', '🍅', 8,  11, 3),

    // Vegetales
    it('tomate',        'Tomate',                 'Vegetales', 'kg', '🍅', 12, 18, 5),
    it('lechuga',       'Lechuga',                'Vegetales', 'pz', '🥬', 15, 24, 8),
    it('cebolla',       'Cebolla',                'Vegetales', 'kg', '🧅', 10, 14, 5),
    it('pepinillos',    'Pepinillos',             'Vegetales', 'kg', '🥒', 5,  8,  3),
    it('limon',         'Limón',                  'Vegetales', 'kg', '🍋', 9,  14, 4),
    it('apio',          'Apio',                   'Vegetales', 'kg', '🥬', 4,  6,  2),

    // Abarrotes
    it('papa',          'Papa a la francesa',     'Abarrotes', 'kg', '🥔', 35, 55, 15),
    it('pan-burger',    'Pan para hamburguesa',   'Abarrotes', 'pz', '🍞', 70, 110, 40),
    it('queso-amarillo','Queso amarillo',         'Abarrotes', 'kg', '🧀', 7,  11, 3),
    it('queso-mozza',   'Queso mozzarella',       'Abarrotes', 'kg', '🧀', 6,  9,  3),
    it('empanizador',   'Harina y empanizador',   'Abarrotes', 'kg', '🌾', 18, 26, 8),
    it('aceite',        'Aceite para freír',      'Abarrotes', 'L',  '🛢️', 40, 60, 20),

    // Bebidas
    it('cerveza',       'Cerveza',                'Bebidas', 'pz', '🍺', 120, 200, 60),
    it('refresco',      'Refresco',               'Bebidas', 'pz', '🥤', 90, 140, 40),
    it('agua',          'Agua embotellada',       'Bebidas', 'pz', '💧', 60, 95, 30),
    it('clamato',       'Clamato',                'Bebidas', 'L',  '🍹', 14, 22, 6),
    it('agua-mineral',  'Agua mineral',           'Bebidas', 'pz', '🫧', 40, 65, 20),

    // Desechables
    it('charolas',      'Charolas',               'Desechables', 'pz',  '🍽️', 200, 320, 100),
    it('servilletas',   'Servilletas',            'Desechables', 'paq', '🧻', 25, 40, 10),
    it('bolsas',        'Bolsas para llevar',     'Desechables', 'pz',  '🛍️', 150, 240, 80),
    it('vasos',         'Vasos',                  'Desechables', 'pz',  '🥤', 180, 260, 90)
  ]
}

let db
export function load() {
  if (!db) {
    if (fs.existsSync(DB_FILE)) {
      db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))
      // Migración: bases de datos creadas antes del almacén
      if (!db.inventory?.length) { db.inventory = seedInventory(); save() }
    } else { db = seed(); save() }
  }
  return db
}
export function save() {
  fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2))
}
export { sha }
