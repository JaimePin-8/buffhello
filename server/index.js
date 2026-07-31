// Buffhello — API + tiempo real (Socket.IO). Puerto 3002.
import express from 'express'
import http from 'node:http'
import path from 'node:path'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'
import { load, save, sha } from './db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = process.env.PORT || 3002
const app = express()
const server = http.createServer(app)
const io = new Server(server, { cors: { origin: true } })

app.use(express.json())
app.use((_, res, next) => { res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization'); res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS'); next() })
app.options(/.*/, (_, res) => res.sendStatus(204))

const db = load()
const tokens = new Map() // token -> user (sesiones en memoria)

// ── Helpers ───────────────────────────────────────────────────────────────
const publicUser = (u) => ({ user: u.user, role: u.role, branchId: u.branchId, label: u.label })
const auth = (req, res, next) => {
  const t = (req.headers.authorization || '').replace('Bearer ', '')
  const u = tokens.get(t)
  if (!u) return res.status(401).json({ error: 'Sesión inválida. Vuelve a iniciar sesión.' })
  req.user = u
  next()
}
const canSee = (user, branchId) => user.role === 'admin' || user.branchId === branchId
const orderCode = () => `BH-${++db.counter}`
const IVA = 0.16

function computeTotals(items) {
  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0)
  const iva = Math.round(subtotal * IVA * 100) / 100
  return { subtotal, iva, total: Math.round((subtotal + iva) * 100) / 100 }
}

function buildItems(reqItems) {
  const items = []
  for (const it of reqItems || []) {
    const p = db.products.find((x) => x.id === it.id)
    if (!p) throw new Error(`Producto no encontrado: ${it.id}`)
    const qty = Math.max(1, Math.min(50, parseInt(it.qty) || 1))
    const price = p.discount ? Math.round(p.price * (1 - p.discount / 100)) : p.price
    items.push({ id: p.id, name: p.name, emoji: p.emoji, price, qty })
  }
  if (!items.length) throw new Error('El carrito está vacío.')
  return items
}

// ── API pública ───────────────────────────────────────────────────────────
app.get('/api/bootstrap', (_, res) => {
  res.json({ branches: db.branches, products: db.products, categories: [...new Set(db.products.map((p) => p.cat))] })
})

app.post('/api/orders', (req, res) => {
  try {
    const { branchId, items: reqItems, customer, pickupTime, notes, payment } = req.body
    const branch = db.branches.find((b) => b.id === branchId)
    if (!branch) return res.status(400).json({ error: 'Elige una sucursal para recoger tu pedido.' })
    if (!branch.accepting) return res.status(409).json({ error: `${branch.name} tiene pausados los pedidos en línea por ahora. Elige la otra sucursal.` })
    if (!customer?.name || !customer?.phone) return res.status(400).json({ error: 'Necesitamos tu nombre y teléfono para el pedido.' })

    const items = buildItems(reqItems)
    const off = items.filter((it) => { const p = db.products.find((x) => x.id === it.id); return p.unavailable?.includes(branchId) })
    if (off.length) return res.status(409).json({ error: `No disponible en ${branch.name}: ${off.map((o) => o.name).join(', ')}. Quítalo del carrito o cambia de sucursal.`, unavailable: off.map((o) => o.id) })

    const { subtotal, iva, total } = computeTotals(items)

    // Pago demo: tarjeta simulada (nunca guardamos el número completo)
    let pay = { method: 'caja', status: 'pendiente', label: 'Pagar en caja al recoger' }
    if (payment?.method === 'card') {
      const num = String(payment.card?.number || '').replace(/\s/g, '')
      if (num.length < 15) return res.status(400).json({ error: 'Número de tarjeta incompleto.' })
      if (num.startsWith('0000')) return res.status(402).json({ error: 'Tarjeta rechazada por el banco (demo). Prueba con otra.' })
      pay = { method: 'card', status: 'pagado', label: `Visa •••• ${num.slice(-4)}`, last4: num.slice(-4) }
    }

    const order = {
      id: crypto.randomUUID(), code: orderCode(), branchId, items,
      customer: { name: customer.name, phone: customer.phone, email: customer.email || '' },
      pickupTime: pickupTime || 'Lo antes posible', notes: notes || '',
      subtotal, iva, total, payment: pay,
      status: 'nuevo', channel: 'online', createdAt: new Date().toISOString()
    }
    db.orders.unshift(order); save()
    io.to(`branch:${branchId}`).emit('order:new', order)
    if (order.customer.email) console.log(`[correo demo] Confirmación de ${order.code} enviada a ${order.customer.email}`)
    res.status(201).json(order)
  } catch (e) { res.status(400).json({ error: e.message }) }
})

app.get('/api/orders/:id', (req, res) => {
  const o = db.orders.find((x) => x.id === req.params.id)
  if (!o) return res.status(404).json({ error: 'Pedido no encontrado' })
  res.json(o)
})

// ── Autenticación admin ───────────────────────────────────────────────────
app.post('/api/admin/login', (req, res) => {
  const { user, pass } = req.body
  const u = db.users.find((x) => x.user === String(user || '').toLowerCase().trim() && x.pass === sha(String(pass || '')))
  if (!u) return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' })
  const token = crypto.randomBytes(24).toString('hex')
  tokens.set(token, u)
  res.json({ token, user: publicUser(u) })
})

// ── API admin (protegida) ─────────────────────────────────────────────────
app.get('/api/admin/orders', auth, (req, res) => {
  const branchId = req.user.role === 'admin' ? req.query.branch || null : req.user.branchId
  let list = db.orders.filter((o) => (branchId ? o.branchId === branchId : true))
  if (req.user.role !== 'admin') list = list.filter((o) => o.branchId === req.user.branchId)
  if (req.query.date) list = list.filter((o) => o.createdAt.slice(0, 10) === req.query.date)
  res.json(list)
})

app.post('/api/admin/orders', auth, (req, res) => {
  try {
    const branchId = req.user.role === 'admin' ? req.body.branchId : req.user.branchId
    if (!canSee(req.user, branchId)) return res.status(403).json({ error: 'Sin permiso para esa sucursal.' })
    const items = buildItems(req.body.items)
    const { subtotal, iva, total } = computeTotals(items)
    const order = {
      id: crypto.randomUUID(), code: orderCode(), branchId, items,
      customer: { name: req.body.customer?.name || 'Cliente en mostrador', phone: req.body.customer?.phone || '', email: '' },
      pickupTime: req.body.pickupTime || 'Lo antes posible', notes: req.body.notes || '',
      subtotal, iva, total,
      payment: { method: 'caja', status: req.body.paid ? 'pagado' : 'pendiente', label: req.body.paid ? 'Pagado en caja' : 'Pagar en caja' },
      status: 'nuevo', channel: req.body.channel === 'telefono' ? 'telefono' : 'mostrador', createdAt: new Date().toISOString()
    }
    db.orders.unshift(order); save()
    io.to(`branch:${branchId}`).emit('order:new', order)
    res.status(201).json(order)
  } catch (e) { res.status(400).json({ error: e.message }) }
})

const STATUSES = ['nuevo', 'preparando', 'listo', 'entregado']
app.patch('/api/admin/orders/:id', auth, (req, res) => {
  const o = db.orders.find((x) => x.id === req.params.id)
  if (!o) return res.status(404).json({ error: 'Pedido no encontrado' })
  if (!canSee(req.user, o.branchId)) return res.status(403).json({ error: 'Este pedido es de otra sucursal.' })
  if (req.body.status) {
    if (!STATUSES.includes(req.body.status)) return res.status(400).json({ error: 'Estado inválido' })
    o.status = req.body.status
  }
  if (req.body.payStatus === 'pagado') o.payment.status = 'pagado'
  save()
  io.to(`branch:${o.branchId}`).emit('order:update', o)
  res.json(o)
})

app.patch('/api/admin/branches/:id', auth, (req, res) => {
  const b = db.branches.find((x) => x.id === req.params.id)
  if (!b) return res.status(404).json({ error: 'Sucursal no encontrada' })
  if (!canSee(req.user, b.id)) return res.status(403).json({ error: 'Sin permiso para esa sucursal.' })
  b.accepting = !!req.body.accepting; save()
  io.emit('branches:update', db.branches) // público + paneles, al instante
  res.json(b)
})

app.patch('/api/admin/products/:id', auth, (req, res) => {
  const p = db.products.find((x) => x.id === req.params.id)
  if (!p) return res.status(404).json({ error: 'Producto no encontrado' })
  const branchId = req.user.role === 'admin' ? req.body.branchId : req.user.branchId
  if (!canSee(req.user, branchId)) return res.status(403).json({ error: 'Sin permiso.' })
  p.unavailable = p.unavailable || []
  if (req.body.available) p.unavailable = p.unavailable.filter((b) => b !== branchId)
  else if (!p.unavailable.includes(branchId)) p.unavailable.push(branchId)
  save()
  io.emit('products:update', db.products)
  res.json(p)
})

// ── Almacén: materia prima por sucursal ───────────────────────────────────
app.get('/api/admin/inventory', auth, (req, res) => {
  const branchId = req.user.role === 'admin' ? req.query.branch || 'oriente' : req.user.branchId
  res.json({
    branchId,
    categories: [...new Set(db.inventory.map((i) => i.cat))],
    items: db.inventory.map((i) => ({ ...i, qty: i.stock?.[branchId] ?? 0 }))
  })
})

// Ajuste de existencias: { delta: -3 } (entrada/salida) o { set: 20 } (conteo físico)
app.patch('/api/admin/inventory/:id', auth, (req, res) => {
  const item = db.inventory.find((x) => x.id === req.params.id)
  if (!item) return res.status(404).json({ error: 'Insumo no encontrado' })
  const branchId = req.user.role === 'admin' ? req.body.branchId || 'oriente' : req.user.branchId
  if (!canSee(req.user, branchId)) return res.status(403).json({ error: 'Sin permiso para esa sucursal.' })

  item.stock = item.stock || {}
  const current = item.stock[branchId] ?? 0
  let next = current
  if (req.body.set !== undefined) next = Number(req.body.set)
  else if (req.body.delta !== undefined) next = current + Number(req.body.delta)
  if (!Number.isFinite(next)) return res.status(400).json({ error: 'Cantidad inválida' })

  item.stock[branchId] = Math.max(0, Math.round(next * 100) / 100)
  if (req.body.min !== undefined && Number.isFinite(Number(req.body.min))) item.min = Math.max(0, Number(req.body.min))
  item.updatedAt = new Date().toISOString()
  save()
  io.to(`branch:${branchId}`).emit('inventory:update', { branchId, item })
  res.json({ ...item, qty: item.stock[branchId] })
})

// Alta de insumo (para cuando lleguen los tipos de carne, cerveza, refrescos, etc.)
app.post('/api/admin/inventory', auth, (req, res) => {
  const { name, cat, unit, emoji, min } = req.body
  if (!name?.trim()) return res.status(400).json({ error: 'Ponle nombre al insumo.' })
  const id = name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  if (db.inventory.some((x) => x.id === id)) return res.status(409).json({ error: 'Ya existe un insumo con ese nombre.' })
  const item = {
    id, name: name.trim(), cat: cat?.trim() || 'Otros', unit: unit || 'pz', emoji: emoji || '📦',
    min: Number(min) || 0, stock: { oriente: 0, ramos: 0 }, updatedAt: new Date().toISOString()
  }
  db.inventory.push(item); save()
  io.emit('inventory:added', item)
  res.status(201).json(item)
})

app.delete('/api/admin/inventory/:id', auth, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Solo el admin general puede eliminar insumos.' })
  const i = db.inventory.findIndex((x) => x.id === req.params.id)
  if (i === -1) return res.status(404).json({ error: 'Insumo no encontrado' })
  const [removed] = db.inventory.splice(i, 1); save()
  io.emit('inventory:removed', { id: removed.id })
  res.json({ ok: true })
})

// ── Socket.IO: paneles se unen a la sala de su sucursal ───────────────────
io.on('connection', (socket) => {
  const { token } = socket.handshake.auth || {}
  const u = tokens.get(token)
  if (u) {
    if (u.role === 'admin') { socket.join('branch:oriente'); socket.join('branch:ramos') }
    else socket.join(`branch:${u.branchId}`)
  }
})

// ── Frontend build (producción) ───────────────────────────────────────────
const dist = path.join(__dirname, '..', 'client', 'dist')
if (fs.existsSync(dist)) {
  app.use(express.static(dist))
  app.get(/^(?!\/api).*/, (_, res) => res.sendFile(path.join(dist, 'index.html')))
}

server.listen(PORT, () => console.log(`🍗 Buffhello API en http://localhost:${PORT}`))
