import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../store/useCart.js'
import { useData } from '../App.jsx'
import { api, money, distKm } from '../lib/api.js'

const fmtCard = (v) => v.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')
const fmtExp = (v) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d }

export default function Checkout() {
  const data = useData()
  const nav = useNavigate()
  const { items, branchId, setBranch, subtotal, clear } = useCart()
  const [form, setForm] = useState({ name: '', phone: '', email: '', pickupTime: '', notes: '' })
  const [payMethod, setPayMethod] = useState('card')
  const [card, setCard] = useState({ number: '', holder: '', exp: '', cvv: '' })
  const [nearest, setNearest] = useState(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const branches = data?.branches || []
  const products = data?.products || []
  const sub = subtotal()
  const iva = sub * 0.16
  const total = sub + iva
  const branch = branches.find((b) => b.id === branchId)

  // Productos del carrito no disponibles en la sucursal elegida
  const conflicts = useMemo(() => {
    if (!branchId) return []
    return items.filter((it) => products.find((p) => p.id === it.id)?.unavailable?.includes(branchId))
  }, [items, branchId, products])

  // Si la sucursal elegida se pausó en vivo, deseleccionar
  useEffect(() => {
    if (branch && !branch.accepting) setBranch(null)
  }, [branch?.accepting]) // eslint-disable-line

  // Sugerir la sucursal más cercana
  useEffect(() => {
    if (!navigator.geolocation || !branches.length) return
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const me = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        const closest = [...branches].sort((a, b) => distKm(me, a) - distKm(me, b))[0]
        setNearest(closest?.id || null)
      },
      () => {}, { timeout: 4000 }
    )
  }, [branches.length]) // eslint-disable-line

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!branchId) return setError('Elige la sucursal donde recogerás tu pedido.')
    if (conflicts.length) return setError(`Hay productos no disponibles en ${branch?.name}. Quítalos o cambia de sucursal.`)
    if (payMethod === 'card' && card.number.replace(/\s/g, '').length < 15) return setError('Completa los datos de tu tarjeta.')
    setSending(true)
    try {
      await new Promise((r) => setTimeout(r, 1200)) // procesando pago (demo)
      const order = await api('/orders', {
        method: 'POST',
        body: {
          branchId,
          items: items.map((i) => ({ id: i.id, qty: i.qty })),
          customer: { name: form.name, phone: form.phone, email: form.email },
          pickupTime: form.pickupTime, notes: form.notes,
          payment: payMethod === 'card' ? { method: 'card', card: { number: card.number, holder: card.holder } } : { method: 'caja' }
        }
      })
      clear()
      nav(`/pedido/${order.id}`)
    } catch (err) {
      setError(err.message)
    } finally { setSending(false) }
  }

  if (!items.length) {
    return (
      <main className="pt-32 pb-20 min-h-screen bg-hueso text-center px-4">
        <div className="text-6xl mb-4">🛒</div>
        <h1 className="font-display text-4xl text-carbon">Tu carrito está vacío</h1>
        <p className="text-grafito/60 mt-2">Regresa al menú y arma tu pedido.</p>
        <Link to="/" className="btn-press inline-block mt-6 bg-brand text-carbon font-bold uppercase tracking-widest px-8 py-4 rounded text-sm">Ir al menú</Link>
      </main>
    )
  }

  return (
    <main className="pt-24 md:pt-28 pb-16 min-h-screen bg-hueso">
      <div className="max-w-6xl mx-auto px-4">
        {/* Stepper */}
        <div className="flex items-center justify-center gap-2 md:gap-4 mb-6 text-[11px] md:text-xs font-bold uppercase tracking-widest">
          {['Carrito', 'Datos', 'Pago'].map((s, i) => (
            <div key={s} className="flex items-center gap-2 md:gap-4">
              <span className={`flex items-center gap-1.5 ${i < 2 ? 'text-grafito/50' : 'text-brand'}`}>
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${i < 2 ? 'bg-carbon text-white' : 'bg-brand text-carbon'}`}>{i < 2 ? '✓' : '3'}</span>
                {s}
              </span>
              {i < 2 && <span className="w-6 md:w-12 h-0.5 bg-carbon/20" />}
            </div>
          ))}
        </div>

        <h1 className="font-display text-4xl md:text-5xl text-carbon text-center mb-8">Finaliza tu pedido</h1>

        <form onSubmit={submit} className="grid lg:grid-cols-[1fr_380px] gap-6 items-start">
          <div className="space-y-5">
            {/* Sucursal */}
            <section className="bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.07)] p-5">
              <h2 className="font-display text-xl text-carbon mb-1">1 · ¿Dónde recoges? <span className="text-brasa">*</span></h2>
              <p className="text-xs text-grafito/60 mb-4">Obligatorio: tu pedido se prepara en la sucursal que elijas.</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {branches.map((b) => {
                  const sel = branchId === b.id
                  return (
                    <button
                      type="button"
                      key={b.id}
                      onClick={() => b.accepting && setBranch(b.id)}
                      disabled={!b.accepting}
                      className={`relative text-left rounded-lg border-2 p-4 transition-all ${sel ? 'border-brand bg-brand/5 shadow-md' : 'border-carbon/10 bg-white hover:border-brand/40'} ${!b.accepting ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {sel && <span className="anim-pop absolute top-3 right-3 w-6 h-6 rounded-full bg-brand text-carbon flex items-center justify-center text-sm font-bold">✓</span>}
                      {nearest === b.id && b.accepting && (
                        <span className="absolute -top-2.5 left-3 bg-carbon text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">📍 Más cercana</span>
                      )}
                      <p className="font-display text-lg text-carbon">{b.name}</p>
                      <p className="text-xs text-grafito/65 mt-1 leading-snug">{b.address}</p>
                      <p className="text-xs text-grafito/50 mt-1">🕐 {b.hours}</p>
                      {!b.accepting && <p className="text-[11px] font-bold text-brasa uppercase mt-2">⏸ Pedidos pausados temporalmente</p>}
                    </button>
                  )
                })}
              </div>
              {conflicts.length > 0 && (
                <p className="mt-3 text-xs font-semibold text-brasa bg-brasa/10 rounded p-2.5">
                  ⚠ No disponible en {branch?.name}: {conflicts.map((c) => c.name).join(', ')}. Quítalos del carrito o elige la otra sucursal.
                </p>
              )}
            </section>

            {/* Datos */}
            <section className="bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.07)] p-5">
              <h2 className="font-display text-xl text-carbon mb-4">2 · Tus datos</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="field sm:col-span-2"><input required placeholder=" " value={form.name} onChange={set('name')} id="f-name" /><label htmlFor="f-name">Nombre completo *</label></div>
                <div className="field"><input required type="tel" placeholder=" " value={form.phone} onChange={set('phone')} id="f-phone" /><label htmlFor="f-phone">Teléfono (844…) *</label></div>
                <div className="field"><input type="email" placeholder=" " value={form.email} onChange={set('email')} id="f-email" /><label htmlFor="f-email">Correo (para tu confirmación)</label></div>
                <div className="field sm:col-span-2">
                  <select value={form.pickupTime} onChange={set('pickupTime')} id="f-time" className="pt-5">
                    <option value="">Lo antes posible (~25 min)</option>
                    {['12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'].map((h) => <option key={h} value={h}>{h} hrs</option>)}
                  </select>
                  <label htmlFor="f-time" className="!top-1 !text-[10px] !font-bold !uppercase !tracking-widest !text-brand">Hora de recolección</label>
                </div>
                <div className="field sm:col-span-2"><textarea rows="2" placeholder=" " value={form.notes} onChange={set('notes')} id="f-notes" /><label htmlFor="f-notes">¿Comentarios para la cocina? (nivel de picante, sin cebolla…)</label></div>
              </div>
            </section>

            {/* Pago */}
            <section className="bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.07)] p-5">
              <h2 className="font-display text-xl text-carbon mb-4">3 · Método de pago</h2>
              <div className="grid sm:grid-cols-2 gap-3 mb-4">
                <button type="button" onClick={() => setPayMethod('card')}
                  className={`relative text-left rounded-lg border-2 p-4 transition-all ${payMethod === 'card' ? 'border-brand bg-brand/5' : 'border-carbon/10 hover:border-brand/40'}`}>
                  {payMethod === 'card' && <span className="anim-pop absolute top-3 right-3 w-6 h-6 rounded-full bg-brand text-carbon flex items-center justify-center text-sm font-bold">✓</span>}
                  <p className="font-display text-lg text-carbon">💳 Pagar en línea</p>
                  <p className="text-xs text-grafito/60 mt-1">Visa · Mastercard — tu pedido entra directo a cocina.</p>
                </button>
                <button type="button" onClick={() => setPayMethod('caja')}
                  className={`relative text-left rounded-lg border-2 p-4 transition-all ${payMethod === 'caja' ? 'border-brand bg-brand/5' : 'border-carbon/10 hover:border-brand/40'}`}>
                  {payMethod === 'caja' && <span className="anim-pop absolute top-3 right-3 w-6 h-6 rounded-full bg-brand text-carbon flex items-center justify-center text-sm font-bold">✓</span>}
                  <p className="font-display text-lg text-carbon">💵 Pagar en caja</p>
                  <p className="text-xs text-grafito/60 mt-1">Efectivo o tarjeta al recoger tu pedido en sucursal.</p>
                </button>
              </div>

              {payMethod === 'card' && (
                <div className="anim-fade-up grid sm:grid-cols-2 gap-3">
                  <div className="field sm:col-span-2 relative">
                    <input required={payMethod === 'card'} inputMode="numeric" placeholder=" " value={card.number} onChange={(e) => setCard({ ...card, number: fmtCard(e.target.value) })} id="c-num" className="pr-16" />
                    <label htmlFor="c-num">Número de tarjeta</label>
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 font-black italic text-blue-800 text-sm select-none">VISA</span>
                  </div>
                  <div className="field sm:col-span-2"><input required={payMethod === 'card'} placeholder=" " value={card.holder} onChange={(e) => setCard({ ...card, holder: e.target.value })} id="c-holder" /><label htmlFor="c-holder">Nombre del titular</label></div>
                  <div className="field"><input required={payMethod === 'card'} inputMode="numeric" placeholder=" " value={card.exp} onChange={(e) => setCard({ ...card, exp: fmtExp(e.target.value) })} id="c-exp" /><label htmlFor="c-exp">Vencimiento MM/AA</label></div>
                  <div className="field"><input required={payMethod === 'card'} inputMode="numeric" type="password" maxLength="4" placeholder=" " value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '') })} id="c-cvv" /><label htmlFor="c-cvv">CVV</label></div>
                  <p className="sm:col-span-2 text-[11px] text-grafito/55 flex items-center gap-1.5">
                    🔒 Pago seguro y encriptado. <strong>Modo demo:</strong> usa cualquier número de 16 dígitos (los que empiezan con 0000 se rechazan).
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* Resumen sticky */}
          <aside className="lg:sticky lg:top-24 bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.1)] p-5">
            <h2 className="font-display text-xl text-carbon mb-3">Resumen del pedido</h2>
            <ul className="space-y-2 mb-4 max-h-56 overflow-y-auto">
              {items.map((it) => (
                <li key={it.id} className="flex justify-between text-sm gap-2">
                  <span className="text-grafito/80">{it.emoji} {it.name} <span className="text-grafito/50">×{it.qty}</span></span>
                  <span className="font-semibold shrink-0">{money(it.price * it.qty)}</span>
                </li>
              ))}
            </ul>
            {branch && <p className="text-xs bg-hueso rounded p-2.5 mb-3">📍 Recoges en <strong>{branch.name}</strong> · {form.pickupTime ? `${form.pickupTime} hrs` : 'lo antes posible'}</p>}
            <div className="space-y-1.5 border-t border-carbon/10 pt-3">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span>{money(sub)}</span></div>
              <div className="flex justify-between text-sm text-grafito/60"><span>IVA (16%)</span><span>{money(iva)}</span></div>
              <div className="flex justify-between items-baseline font-display text-2xl text-carbon pt-1"><span>Total</span><span className="text-brand text-3xl">{money(total)}</span></div>
            </div>

            {error && <p className="mt-3 text-xs font-semibold text-white bg-brasa rounded p-2.5">{error}</p>}

            <button
              type="submit"
              disabled={sending}
              className="btn-press w-full mt-4 bg-brand text-carbon font-bold uppercase tracking-widest py-4 rounded text-sm disabled:opacity-60 disabled:pointer-events-none"
            >
              {sending ? 'Procesando…' : payMethod === 'card' ? `Pagar ${money(total)}` : 'Confirmar pedido'}
            </button>
            <div className="flex items-center justify-center gap-3 mt-3 text-[11px] text-grafito/50">
              <span>🔒 SSL</span><span className="font-black italic text-blue-800">VISA</span><span className="font-bold text-red-600">●●<span className="text-orange-500">●</span> Mastercard</span>
            </div>
            <Link to="/" className="block text-center text-xs font-semibold text-grafito/60 hover:text-brand mt-3">← Seguir pidiendo</Link>
          </aside>
        </form>
      </div>
    </main>
  )
}
