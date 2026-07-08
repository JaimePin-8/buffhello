import { useState } from 'react'
import { useCart } from '../store/useCart.js'
import { money, discounted } from '../lib/api.js'

// Tarjeta de producto: imagen (placeholder con gradiente + emoji hasta tener fotos reales),
// badge circular de descuento, hover con elevación y zoom.
const GRADS = {
  'Alitas Bone-in': 'from-orange-700 via-red-800 to-carbon',
  'Alitas Boneless': 'from-amber-600 via-orange-800 to-carbon',
  Hamburguesas: 'from-yellow-700 via-amber-900 to-carbon',
  'Papas y Extras': 'from-yellow-600 via-yellow-800 to-carbon',
  Bebidas: 'from-teal-700 via-cyan-900 to-carbon',
  Combos: 'from-red-700 via-rose-900 to-carbon'
}

export default function ProductCard({ p, unavailableHere = false }) {
  const add = useCart((s) => s.add)
  const [loaded] = useState(true)

  return (
    <article className={`group bg-white rounded-lg overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.08)] hover:shadow-[0_14px_36px_rgba(0,0,0,0.18)] transition-all duration-300 hover:-translate-y-1 relative ${unavailableHere ? 'opacity-55' : ''}`}>
      {p.discount && (
        <div className="anim-pulse-slow absolute top-2 right-2 z-10 w-14 h-14 rounded-full bg-brasa text-white flex flex-col items-center justify-center font-display leading-none shadow-lg">
          <span className="text-base">-{p.discount}%</span>
        </div>
      )}
      {p.tag && (
        <div className="absolute top-3 -left-1 z-10 bg-brasa text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 -skew-x-6 shadow">
          {p.tag}
        </div>
      )}

      <div className={`relative h-36 md:h-44 overflow-hidden bg-gradient-to-br ${GRADS[p.cat] || 'from-orange-700 to-carbon'}`}>
        {!loaded && <div className="absolute inset-0 skeleton" />}
        <div className="absolute inset-0 flex items-center justify-center text-6xl md:text-7xl drop-shadow-2xl transition-transform duration-500 group-hover:scale-115 select-none">
          {p.emoji}
        </div>
      </div>

      <div className="p-3.5">
        <h3 className="font-display text-lg text-carbon leading-tight">{p.name}</h3>
        <p className="text-xs text-grafito/65 leading-snug mt-1 min-h-8 line-clamp-2">{p.desc}</p>
        <div className="flex items-center justify-between mt-2.5">
          <div>
            {p.discount ? (
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-xl text-brasa">{money(discounted(p))}</span>
                <span className="text-xs line-through text-grafito/40">{money(p.price)}</span>
              </div>
            ) : (
              <span className="font-display text-xl text-carbon">{money(p.price)}</span>
            )}
          </div>
          {unavailableHere ? (
            <span className="text-[10px] font-bold uppercase text-brasa">Agotado aquí</span>
          ) : (
            <button
              onClick={() => add(p)}
              aria-label={`Agregar ${p.name} al carrito`}
              className="btn-press bg-brand text-carbon font-bold text-xs uppercase tracking-wider px-3.5 py-2.5 rounded min-h-10"
            >
              + Agregar
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
