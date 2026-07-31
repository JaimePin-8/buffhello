import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { io } from 'socket.io-client'
import { api, money } from '../lib/api.js'
import Almacen from '../components/Almacen.jsx'

const STATUSES = [
  { id: 'nuevo', label: 'Nuevo', color: 'bg-brasa text-white', next: 'preparando', nextLabel: '🔥 A cocina' },
  { id: 'preparando', label: 'En preparación', color: 'bg-brand text-carbon', next: 'listo', nextLabel: '✅ Listo' },
  { id: 'listo', label: 'Listo p/ recoger', color: 'bg-green-600 text-white', next: 'entregado', nextLabel: '🎉 Entregado' },
  { id: 'entregado', label: 'Entregado', color: 'bg-carbon/70 text-white', next: null }
]
const CHANNEL = { online: '🌐 En línea', telefono: '📞 Teléfono', mostrador: '🧾 Mostrador' }
const today = () => new Date().toISOString().slice(0, 10)

// Beep de nuevo pedido con WebAudio (sin archivos)
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const play = (f, t0, dur) => {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.frequency.value = f; o.type = 'square'
      g.gain.setValueAtTime(0.12, ctx.currentTime + t0)
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t0 + dur)
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + t0); o.stop(ctx.currentTime + t0 + dur)
    }
    play(880, 0, 0.15); play(1174, 0.18, 0.22)
  } catch { /* sin audio */ }
}

export default function AdminPanel() {
  const nav = useNavigate()
  const user = useMemo(() => { try { return JSON.parse(sessionStorage.getItem('bh-user')) } catch { return null } }, [])
  const [boot, setBoot] = useState(null)
  const [orders, setOrders] = useState([])
  const [tab, setTab] = useState('activos') // activos | historial | almacen | nuevo
  const [subTab, setSubTab] = useState('insumos') // dentro de almacén: insumos | menu
  const [viewBranch, setViewBranch] = useState(user?.branchId || 'oriente') // admin general puede cambiar
  const [date, setDate] = useState(today())
  const [flash, setFlash] = useState('')
  const [detail, setDetail] = useState(null)
  const socketRef = useRef(null)

  const isAdmin = user?.role === 'admin'
  const branchId = isAdmin ? viewBranch : user?.branchId
  const branch = boot?.branches?.find((b) => b.id === branchId)

  const loadOrders = useCallback(() => {
    api(`/admin/orders${isAdmin ? `?branch=${branchId}` : ''}`).then(setOrders).catch((e) => { if (e.status === 401) nav('/admin') })
  }, [branchId]) // eslint-disable-line

  useEffect(() => {
    if (!user || !sessionStorage.getItem('bh-token')) { nav('/admin'); return }
    api('/bootstrap').then(setBoot)
    loadOrders()
    const s = io({ auth: { token: sessionStorage.getItem('bh-token') } })
    socketRef.current = s
    s.on('order:new', (o) => {
      setOrders((prev) => [o, ...prev.filter((x) => x.id !== o.id)])
      beep()
      setFlash(`🔔 Nuevo pedido ${o.code} — ${o.customer.name}`)
      setTimeout(() => setFlash(''), 6000)
    })
    s.on('order:update', (o) => setOrders((prev) => prev.map((x) => (x.id === o.id ? o : x))))
    s.on('branches:update', (branches) => setBoot((d) => (d ? { ...d, branches } : d)))
    s.on('products:update', (products) => setBoot((d) => (d ? { ...d, products } : d)))
    return () => s.disconnect()
  }, []) // eslint-disable-line

  useEffect(() => { loadOrders() }, [branchId]) // eslint-disable-line

  const visible = orders.filter((o) => o.branchId === branchId)
  const activos = visible.filter((o) => o.status !== 'entregado')
  const historial = visible.filter((o) => o.createdAt.slice(0, 10) === date)

  async function setStatus(o, status) {
    const upd = await api(`/admin/orders/${o.id}`, { method: 'PATCH', body: { status } })
    setOrders((prev) => prev.map((x) => (x.id === o.id ? upd : x)))
    if (detail?.id === o.id) setDetail(upd)
  }
  async function markPaid(o) {
    const upd = await api(`/admin/orders/${o.id}`, { method: 'PATCH', body: { payStatus: 'pagado' } })
    setOrders((prev) => prev.map((x) => (x.id === o.id ? upd : x)))
    if (detail?.id === o.id) setDetail(upd)
  }
  async function togglePause() {
    await api(`/admin/branches/${branchId}`, { method: 'PATCH', body: { accepting: !branch.accepting } })
  }
  async function toggleProduct(p) {
    await api(`/admin/products/${p.id}`, { method: 'PATCH', body: { branchId, available: p.unavailable?.includes(branchId) } })
  }
  function logout() { sessionStorage.removeItem('bh-token'); sessionStorage.removeItem('bh-user'); nav('/admin') }

  if (!user) return null

  return (
    <main className="min-h-screen bg-[#141414] text-white pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-carbon border-b border-white/10 px-4 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center gap-3">
          <p className="font-display text-xl">BUFF<span className="text-brand">HELLO</span> <span className="text-white/40 text-sm font-body font-normal normal-case tracking-normal">· {user.label}</span></p>
          <div className="flex-1" />
          {isAdmin && (
            <select value={viewBranch} onChange={(e) => setViewBranch(e.target.value)} className="bg-white/10 rounded px-3 py-2 text-sm font-semibold">
              {boot?.branches?.map((b) => <option key={b.id} value={b.id} className="text-carbon">{b.name}</option>)}
            </select>
          )}
          {branch && (
            <button
              onClick={togglePause}
              className={`btn-press text-xs font-bold uppercase tracking-wider px-4 py-2.5 rounded ${branch.accepting ? 'bg-green-600' : 'bg-brasa anim-pulse-slow'}`}
              title="Pausar o reactivar pedidos en línea de esta sucursal"
            >
              {branch.accepting ? '● Recibiendo pedidos' : '⏸ Pedidos pausados — reactivar'}
            </button>
          )}
          <button onClick={logout} className="text-white/50 hover:text-brasa text-sm font-semibold">Salir</button>
        </div>
      </header>

      {/* Aviso de nuevo pedido */}
      {flash && (
        <div className="fixed top-16 inset-x-0 z-50 flex justify-center px-4">
          <div className="anim-pop bg-brand text-carbon font-bold px-6 py-3 rounded-lg shadow-2xl">{flash}</div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 mt-5">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-5">
          {[
            ['activos', `Pedidos activos (${activos.length})`],
            ['historial', 'Historial'],
            ['almacen', '📦 Almacén'],
            ['nuevo', '+ Pedido manual']
          ].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`px-4 py-2.5 rounded font-bold text-xs uppercase tracking-wider min-h-11 transition-colors ${tab === id ? 'bg-brand text-carbon' : 'bg-white/10 hover:bg-white/20'}`}>
              {label}
            </button>
          ))}
        </div>

        {/* ── PEDIDOS ACTIVOS ── */}
        {tab === 'activos' && (
          activos.length === 0 ? (
            <div className="text-center py-20 text-white/40">
              <div className="text-6xl mb-3">😴</div>
              <p className="font-display text-2xl">Sin pedidos activos</p>
              <p className="text-sm mt-1">Cuando entre uno nuevo lo verás aquí al instante, con sonido.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {activos.map((o) => {
                const st = STATUSES.find((s) => s.id === o.status)
                return (
                  <div key={o.id} className="anim-pop bg-white text-grafito rounded-xl overflow-hidden shadow-lg">
                    <div className={`px-4 py-2 flex items-center justify-between ${st.color}`}>
                      <span className="font-display text-lg">{o.code}</span>
                      <span className="text-xs font-bold uppercase tracking-wider">{st.label}</span>
                    </div>
                    <div className="p-4">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-bold text-carbon">{o.customer.name}</p>
                          <p className="text-xs text-grafito/60">{CHANNEL[o.channel]} · {new Date(o.createdAt).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} · 🕐 {o.pickupTime}</p>
                        </div>
                        <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded shrink-0 ${o.payment.status === 'pagado' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                          {o.payment.status === 'pagado' ? '✓ Pagado' : 'Paga en caja'}
                        </span>
                      </div>
                      <ul className="mt-2.5 text-sm space-y-0.5 max-h-24 overflow-y-auto">
                        {o.items.map((it) => <li key={it.id}>{it.qty}× {it.name}</li>)}
                      </ul>
                      {o.notes && <p className="mt-2 text-xs bg-amber-50 text-amber-800 rounded p-2">📝 {o.notes}</p>}
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-carbon/10">
                        <button onClick={() => setDetail(o)} className="text-xs font-bold text-grafito/50 hover:text-brand uppercase">Ver detalle</button>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-xl text-carbon">{money(o.total)}</span>
                          {st.next && (
                            <button onClick={() => setStatus(o, st.next)} className="btn-press bg-carbon text-white text-xs font-bold uppercase tracking-wider px-3.5 py-2.5 rounded">
                              {st.nextLabel}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        )}

        {/* ── HISTORIAL ── */}
        {tab === 'historial' && (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <label className="text-sm font-semibold text-white/60">Fecha:</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-white/10 rounded px-3 py-2 text-sm" />
              <span className="text-sm text-white/40">{historial.length} pedidos · {money(historial.reduce((s, o) => s + o.total, 0))} vendidos</span>
            </div>
            <div className="bg-white text-grafito rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-hueso text-left text-xs uppercase tracking-wider text-grafito/60">
                  <tr><th className="p-3">Pedido</th><th className="p-3 hidden sm:table-cell">Cliente</th><th className="p-3 hidden md:table-cell">Canal</th><th className="p-3">Estado</th><th className="p-3 text-right">Total</th><th className="p-3"></th></tr>
                </thead>
                <tbody>
                  {historial.length === 0 && <tr><td colSpan="6" className="p-8 text-center text-grafito/40">Sin pedidos en esta fecha</td></tr>}
                  {historial.map((o) => {
                    const st = STATUSES.find((s) => s.id === o.status)
                    return (
                      <tr key={o.id} className="border-t border-carbon/5 hover:bg-hueso/50">
                        <td className="p-3 font-bold">{o.code}<div className="text-[11px] font-normal text-grafito/50">{new Date(o.createdAt).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</div></td>
                        <td className="p-3 hidden sm:table-cell">{o.customer.name}</td>
                        <td className="p-3 hidden md:table-cell text-xs">{CHANNEL[o.channel]}</td>
                        <td className="p-3"><span className={`text-[10px] font-bold uppercase px-2 py-1 rounded ${st.color}`}>{st.label}</span></td>
                        <td className="p-3 text-right font-bold">{money(o.total)}</td>
                        <td className="p-3 text-right"><button onClick={() => setDetail(o)} className="text-xs font-bold text-brand uppercase">Detalle</button></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── ALMACÉN ── */}
        {tab === 'almacen' && (
          <div>
            <div className="flex gap-2 mb-4">
              {[['insumos', '🥩 Materia prima'], ['menu', '🍽 Menú a la venta']].map(([id, label]) => (
                <button key={id} onClick={() => setSubTab(id)}
                  className={`px-4 py-2 rounded text-xs font-bold uppercase tracking-wider ${subTab === id ? 'bg-white text-carbon' : 'bg-white/10 hover:bg-white/20'}`}>
                  {label}
                </button>
              ))}
            </div>

            {subTab === 'insumos' ? (
              <Almacen branchId={branchId} branchName={branch?.name || ''} socketRef={socketRef} isAdmin={isAdmin} />
            ) : (
              <div>
                <p className="text-sm text-white/50 mb-4">Marca un platillo como agotado y desaparecerá del menú de <strong className="text-white">{branch?.name}</strong> al instante en el sitio público.</p>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {boot?.products?.map((p) => {
                    const off = p.unavailable?.includes(branchId)
                    return (
                      <button key={p.id} onClick={() => toggleProduct(p)}
                        className={`flex items-center gap-3 rounded-lg p-3 text-left transition-colors ${off ? 'bg-brasa/20 border border-brasa/50' : 'bg-white/10 hover:bg-white/15 border border-transparent'}`}>
                        <span className="text-2xl">{p.emoji}</span>
                        <span className="flex-1 min-w-0">
                          <span className="block font-semibold text-sm truncate">{p.name}</span>
                          <span className={`block text-[11px] font-bold uppercase ${off ? 'text-brasa' : 'text-green-400'}`}>{off ? '✕ Agotado aquí' : '✓ Disponible'}</span>
                        </span>
                        <span className="text-white/40 text-xs">{money(p.price)}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── PEDIDO MANUAL ── */}
        {tab === 'nuevo' && <ManualOrder boot={boot} branchId={branchId} isAdmin={isAdmin} onDone={() => { setTab('activos'); loadOrders() }} />}
      </div>

      {/* ── MODAL DETALLE ── */}
      {detail && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center px-4" role="dialog">
          <div className="absolute inset-0 bg-black/70" onClick={() => setDetail(null)} />
          <div className="anim-pop relative bg-white text-grafito rounded-xl w-full max-w-md max-h-[85vh] overflow-y-auto shadow-2xl">
            <div className="bg-carbon text-white px-5 py-4 flex justify-between items-center sticky top-0">
              <p className="font-display text-2xl">{detail.code}</p>
              <button onClick={() => setDetail(null)} className="text-2xl hover:text-brand min-w-11 min-h-11">✕</button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-hueso rounded p-2.5"><p className="text-[10px] uppercase font-bold text-grafito/50">Cliente</p><p className="font-bold">{detail.customer.name}</p></div>
                <div className="bg-hueso rounded p-2.5"><p className="text-[10px] uppercase font-bold text-grafito/50">Teléfono</p><p className="font-bold">{detail.customer.phone || '—'}</p></div>
                <div className="bg-hueso rounded p-2.5"><p className="text-[10px] uppercase font-bold text-grafito/50">Canal</p><p className="font-bold">{CHANNEL[detail.channel]}</p></div>
                <div className="bg-hueso rounded p-2.5"><p className="text-[10px] uppercase font-bold text-grafito/50">Recolección</p><p className="font-bold">{detail.pickupTime}</p></div>
              </div>
              {detail.customer.email && <p className="text-xs text-grafito/60">✉ {detail.customer.email}</p>}
              {detail.notes && <p className="bg-amber-50 text-amber-800 rounded p-2.5 text-xs">📝 {detail.notes}</p>}
              <ul className="border-y border-carbon/10 py-3 space-y-1">
                {detail.items.map((it) => <li key={it.id} className="flex justify-between"><span>{it.qty}× {it.name}</span><span className="font-semibold">{money(it.price * it.qty)}</span></li>)}
              </ul>
              <div className="flex justify-between font-display text-2xl"><span>Total</span><span className="text-brand">{money(detail.total)}</span></div>
              <p className="text-xs">
                {detail.payment.status === 'pagado'
                  ? <span className="text-green-700 font-bold">✓ Pagado · {detail.payment.label}</span>
                  : <span className="text-amber-700 font-bold">Pendiente · paga en caja al recoger</span>}
              </p>
              {detail.payment.status !== 'pagado' && (
                <button onClick={() => markPaid(detail)} className="btn-press w-full bg-green-600 text-white font-bold uppercase tracking-wider py-3 rounded text-xs">
                  💵 Marcar como pagado
                </button>
              )}
              <div className="flex gap-2">
                {STATUSES.filter((s) => s.id !== detail.status).map((s) => (
                  <button key={s.id} onClick={() => setStatus(detail, s.id)} className={`flex-1 text-[11px] font-bold uppercase py-2.5 rounded ${s.color} opacity-90 hover:opacity-100`}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

// ── Registro de pedidos por teléfono / mostrador ──────────────────────────
function ManualOrder({ boot, branchId, isAdmin, onDone }) {
  const [sel, setSel] = useState({}) // id -> qty
  const [customer, setCustomer] = useState({ name: '', phone: '' })
  const [channel, setChannel] = useState('telefono')
  const [pickupTime, setPickupTime] = useState('')
  const [notes, setNotes] = useState('')
  const [paid, setPaid] = useState(false)
  const [err, setErr] = useState('')
  const [ok, setOk] = useState(false)

  const products = (boot?.products || []).filter((p) => !p.unavailable?.includes(branchId))
  const items = Object.entries(sel).filter(([, q]) => q > 0).map(([id, qty]) => ({ id, qty }))
  const total = items.reduce((s, [/*id*/]) => s, 0) // solo para deshabilitar botón; el server calcula
  const count = items.reduce((s, it) => s + it.qty, 0)

  async function save() {
    setErr('')
    if (!items.length) return setErr('Agrega al menos un producto.')
    try {
      await api('/admin/orders', { method: 'POST', body: { branchId: isAdmin ? branchId : undefined, items, customer, channel, pickupTime, notes, paid } })
      setOk(true); setTimeout(onDone, 900)
    } catch (e) { setErr(e.message) }
  }

  if (ok) return <div className="text-center py-16 anim-pop"><div className="text-6xl mb-3">✅</div><p className="font-display text-2xl">Pedido registrado</p></div>

  return (
    <div className="grid lg:grid-cols-[1fr_340px] gap-5 items-start">
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
        {products.map((p) => {
          const q = sel[p.id] || 0
          return (
            <div key={p.id} className={`rounded-lg p-3 flex items-center gap-2.5 ${q ? 'bg-brand/20 border border-brand/60' : 'bg-white/10 border border-transparent'}`}>
              <span className="text-2xl">{p.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{p.name}</p>
                <p className="text-xs text-white/50">{money(p.price)}</p>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => setSel({ ...sel, [p.id]: Math.max(0, q - 1) })} className="w-8 h-8 rounded bg-white/10 font-bold hover:bg-white/20">−</button>
                <span className="w-6 text-center font-bold text-sm">{q}</span>
                <button onClick={() => setSel({ ...sel, [p.id]: q + 1 })} className="w-8 h-8 rounded bg-brand text-carbon font-bold">+</button>
              </div>
            </div>
          )
        })}
      </div>

      <aside className="bg-white text-grafito rounded-xl p-4 space-y-3 lg:sticky lg:top-20">
        <p className="font-display text-xl text-carbon">Pedido manual ({count})</p>
        <div className="flex gap-2">
          {[['telefono', '📞 Teléfono'], ['mostrador', '🧾 Mostrador']].map(([id, label]) => (
            <button key={id} onClick={() => setChannel(id)} className={`flex-1 text-xs font-bold uppercase py-2.5 rounded ${channel === id ? 'bg-carbon text-white' : 'bg-hueso'}`}>{label}</button>
          ))}
        </div>
        <div className="field"><input placeholder=" " value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} id="m-name" /><label htmlFor="m-name">Nombre del cliente</label></div>
        <div className="field"><input placeholder=" " value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} id="m-phone" /><label htmlFor="m-phone">Teléfono</label></div>
        <div className="field"><input placeholder=" " value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} id="m-time" /><label htmlFor="m-time">Hora de recolección (ej. 14:30)</label></div>
        <div className="field"><textarea rows="2" placeholder=" " value={notes} onChange={(e) => setNotes(e.target.value)} id="m-notes" /><label htmlFor="m-notes">Notas</label></div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="w-4 h-4 accent-[#ff7a1a]" /> Ya pagó
        </label>
        {err && <p className="text-xs font-semibold text-white bg-brasa rounded p-2.5">{err}</p>}
        <button onClick={save} className="btn-press w-full bg-brand text-carbon font-bold uppercase tracking-widest py-3.5 rounded text-sm" disabled={total < 0}>
          Registrar pedido
        </button>
      </aside>
    </div>
  )
}
