import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, money } from '../lib/api.js'
import { useData } from '../App.jsx'

const STATUS_META = {
  nuevo: { label: 'Recibido', emoji: '📥', pct: 25 },
  preparando: { label: 'En preparación', emoji: '🔥', pct: 55 },
  listo: { label: '¡Listo para recoger!', emoji: '✅', pct: 85 },
  entregado: { label: 'Entregado', emoji: '🎉', pct: 100 }
}

export default function OrderConfirm() {
  const { id } = useParams()
  const data = useData()
  const [order, setOrder] = useState(null)
  const [err, setErr] = useState('')

  // Estado en vivo del pedido (polling cada 10 s)
  useEffect(() => {
    let alive = true
    const fetchIt = () => api(`/orders/${id}`).then((o) => alive && setOrder(o)).catch((e) => alive && setErr(e.message))
    fetchIt()
    const t = setInterval(fetchIt, 10000)
    return () => { alive = false; clearInterval(t) }
  }, [id])

  if (err) return <main className="pt-36 text-center min-h-screen bg-hueso"><p className="font-display text-3xl text-carbon">{err}</p><Link className="text-brand underline" to="/">Volver al inicio</Link></main>
  if (!order) return <main className="pt-36 min-h-screen bg-hueso"><div className="max-w-lg mx-auto space-y-4 px-4"><div className="h-40 rounded-xl skeleton" /><div className="h-64 rounded-xl skeleton" /></div></main>

  const st = STATUS_META[order.status] || STATUS_META.nuevo
  const branch = data?.branches?.find((b) => b.id === order.branchId)

  return (
    <main className="pt-24 md:pt-28 pb-16 min-h-screen bg-hueso px-4">
      <div className="max-w-lg mx-auto">
        <div className="anim-pop bg-white rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.12)] overflow-hidden">
          <div className="bg-carbon text-white text-center px-6 py-8 relative overflow-hidden">
            <div className="absolute -right-6 -top-6 text-8xl opacity-15 rotate-12">🍗</div>
            <div className="text-5xl mb-2">{st.emoji}</div>
            <h1 className="font-display text-3xl">¡Pedido confirmado!</h1>
            <p className="text-brand font-display text-2xl mt-1">{order.code}</p>
            {order.customer.email && <p className="text-white/50 text-xs mt-2">Te enviamos el resumen a {order.customer.email} (demo)</p>}
          </div>

          <div className="px-6 py-5">
            {/* Barra de estado en vivo */}
            <div className="mb-5">
              <div className="flex justify-between text-xs font-bold uppercase tracking-wider mb-1.5">
                <span className="text-carbon">{st.label}</span>
                <span className="text-grafito/40">se actualiza solo</span>
              </div>
              <div className="h-2.5 rounded-full bg-hueso overflow-hidden">
                <div className="h-full bg-brand rounded-full transition-all duration-700" style={{ width: `${st.pct}%` }} />
              </div>
            </div>

            <div className="bg-hueso rounded-lg p-3.5 text-sm mb-4">
              <p><strong>📍 Recoge en:</strong> {branch?.name}</p>
              <p className="text-grafito/65 text-xs mt-0.5">{branch?.address}</p>
              <p className="mt-1.5"><strong>🕐 Hora:</strong> {order.pickupTime === 'Lo antes posible' ? 'Lo antes posible (~25 min)' : `${order.pickupTime} hrs`}</p>
              <p className="mt-1.5"><strong>💳 Pago:</strong> {order.payment.label} {order.payment.status === 'pagado' ? '· ✅ Pagado' : '· Pendiente (pagas al recoger)'}</p>
              {order.notes && <p className="mt-1.5"><strong>📝 Nota:</strong> {order.notes}</p>}
            </div>

            <ul className="space-y-1.5 mb-4">
              {order.items.map((it) => (
                <li key={it.id} className="flex justify-between text-sm">
                  <span>{it.emoji} {it.name} ×{it.qty}</span>
                  <span className="font-semibold">{money(it.price * it.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-carbon/10 pt-3 space-y-1">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span>{money(order.subtotal)}</span></div>
              <div className="flex justify-between text-sm text-grafito/60"><span>IVA</span><span>{money(order.iva)}</span></div>
              <div className="flex justify-between font-display text-2xl"><span>Total</span><span className="text-brand">{money(order.total)}</span></div>
            </div>

            <Link to="/" className="btn-press block text-center mt-5 bg-carbon text-white font-bold uppercase tracking-widest py-3.5 rounded text-xs">
              Volver al menú
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
