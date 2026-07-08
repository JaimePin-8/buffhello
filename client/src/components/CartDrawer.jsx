import { useNavigate } from 'react-router-dom'
import { useCart } from '../store/useCart.js'
import { useData } from '../App.jsx'
import { money } from '../lib/api.js'

export default function CartDrawer() {
  const { items, open, setOpen, setQty, remove, subtotal, branchId, setBranch } = useCart()
  const data = useData()
  const nav = useNavigate()
  if (!open) return null

  const sub = subtotal()
  const iva = sub * 0.16
  const branches = data?.branches || []

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-label="Tu pedido">
      <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
      <aside className="absolute right-0 top-0 h-full w-full max-w-md bg-hueso shadow-2xl flex flex-col anim-slide-in">
        <header className="bg-carbon text-white px-5 py-4 flex items-center justify-between">
          <h2 className="font-display text-2xl">Tu Pedido 🍗</h2>
          <button onClick={() => setOpen(false)} aria-label="Cerrar carrito" className="min-w-11 min-h-11 text-2xl hover:text-brand">✕</button>
        </header>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center px-8">
            <div className="text-6xl">🛒</div>
            <p className="font-display text-2xl text-carbon">Tu carrito está vacío</p>
            <p className="text-sm text-grafito/70">Las alitas no se van a pedir solas. ¡Échale un ojo al menú!</p>
            <button onClick={() => { setOpen(false); document.querySelector('#menu')?.scrollIntoView({ behavior: 'smooth' }) }} className="btn-press bg-brand text-carbon font-bold uppercase tracking-wider px-6 py-3 rounded mt-2">
              Ver menú
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {items.map((it) => (
                <div key={it.id} className="bg-white rounded-lg shadow-sm p-3 flex items-center gap-3">
                  <div className="w-12 h-12 rounded bg-hueso flex items-center justify-center text-2xl shrink-0">{it.emoji}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-carbon truncate">{it.name}</p>
                    <p className="text-brand font-bold text-sm">{money(it.price)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setQty(it.id, it.qty - 1)} aria-label="Quitar uno" className="w-8 h-8 rounded bg-hueso font-bold text-brand hover:bg-brand hover:text-white transition-colors">−</button>
                    <span className="w-7 text-center font-bold text-sm">{it.qty}</span>
                    <button onClick={() => setQty(it.id, it.qty + 1)} aria-label="Agregar uno" className="w-8 h-8 rounded bg-brand text-carbon font-bold hover:brightness-110 transition">+</button>
                  </div>
                  <button onClick={() => remove(it.id)} aria-label={`Eliminar ${it.name}`} className="text-grafito/40 hover:text-brasa min-w-8 min-h-8">🗑</button>
                </div>
              ))}

              <div className="pt-2">
                <p className="text-xs font-bold uppercase tracking-widest text-grafito/60 mb-2">¿Dónde recoges?</p>
                <div className="grid grid-cols-2 gap-2">
                  {branches.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => b.accepting && setBranch(b.id)}
                      disabled={!b.accepting}
                      className={`text-left rounded-lg border-2 p-2.5 transition-all ${branchId === b.id ? 'border-brand bg-brand/10' : 'border-transparent bg-white'} ${!b.accepting ? 'opacity-45 cursor-not-allowed' : 'hover:border-brand/50'}`}
                    >
                      <p className="font-bold text-xs text-carbon">{b.name} {branchId === b.id && <span className="text-brand">✓</span>}</p>
                      <p className="text-[11px] text-grafito/60 leading-tight mt-0.5">{b.zone}</p>
                      {!b.accepting && <p className="text-[10px] font-bold text-brasa mt-1 uppercase">Pausada temporalmente</p>}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <footer className="border-t border-carbon/10 bg-white px-5 py-4 space-y-2">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-semibold">{money(sub)}</span></div>
              <div className="flex justify-between text-sm text-grafito/60"><span>IVA (16%)</span><span>{money(iva)}</span></div>
              <div className="flex justify-between font-display text-2xl text-carbon"><span>Total</span><span className="text-brand">{money(sub + iva)}</span></div>
              <button
                onClick={() => { setOpen(false); nav('/checkout') }}
                className="btn-press w-full bg-brand text-carbon font-bold uppercase tracking-widest py-4 rounded text-sm"
              >
                Ir a pagar →
              </button>
              <button onClick={() => setOpen(false)} className="w-full text-center text-sm font-semibold text-grafito/60 hover:text-brand py-1">
                Seguir pidiendo
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  )
}
