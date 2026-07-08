import { useMemo, useRef, useState } from 'react'
import { useData } from '../App.jsx'
import { useCart } from '../store/useCart.js'
import { money, discounted } from '../lib/api.js'
import ProductCard from '../components/ProductCard.jsx'
import Reveal from '../components/Reveal.jsx'
import Wave from '../components/Wave.jsx'

const CAT_META = {
  'Hamburguesas': { emoji: '🍔', grad: 'from-yellow-700 to-amber-950' },
  'Alitas Bone-in': { emoji: '🍗', grad: 'from-orange-700 to-red-950' },
  'Alitas Boneless': { emoji: '🍿', grad: 'from-amber-600 to-orange-950' },
  'Papas y Extras': { emoji: '🍟', grad: 'from-yellow-600 to-yellow-950' },
  'Bebidas': { emoji: '🍺', grad: 'from-teal-700 to-cyan-950' },
  'Combos': { emoji: '🎉', grad: 'from-red-700 to-rose-950' }
}

const TESTIMONIALS = [
  { name: 'Carlos M.', stars: 5, text: 'Muy ricas alitas, doradas y jugosas, salsas muy ricas y precios muy accesibles.', avatar: '🧔' },
  { name: 'Fernanda R.', stars: 5, text: 'Muy buen lugar para disfrutar de unas alitas viendo el futbol, buen ambiente.', avatar: '👩' },
  { name: 'Luis G.', stars: 5, text: 'Buena comida, buena música y buenos precios, ¡100% recomendable!', avatar: '👨' },
  { name: 'Andrea T.', stars: 4, text: 'Muy rico y barato, y fines de semana jarra de cheve gratis. ¿Qué más quieres?', avatar: '👱‍♀️' }
]

export default function Home() {
  const data = useData()
  const add = useCart((s) => s.add)
  const [activeCat, setActiveCat] = useState('Todo')
  const [switching, setSwitching] = useState(false)
  const carruselRef = useRef(null)

  const products = data?.products || []
  const branches = data?.branches || []
  const cats = ['Todo', ...(data?.categories || [])]
  const populares = products.filter((p) => p.popular)
  const destacados = useMemo(() => products.filter((p) => ['kilo-alitas', 'combo-familiar', 'buffhello-burger'].includes(p.id)), [products])
  const visibles = activeCat === 'Todo' ? products : products.filter((p) => p.cat === activeCat)

  const pickCat = (c) => { setSwitching(true); setTimeout(() => { setActiveCat(c); setSwitching(false) }, 180) }
  const scrollMenu = () => document.querySelector('#menu')?.scrollIntoView({ behavior: 'smooth' })
  const scrollCarrusel = (dir) => carruselRef.current?.scrollBy({ left: dir * 300, behavior: 'smooth' })

  return (
    <main>
      {/* ── HERO ── */}
      <section className="relative bg-carbon text-white pt-32 pb-10 md:pt-44 md:pb-16 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.07] text-[13rem] leading-none font-display select-none pointer-events-none overflow-hidden whitespace-nowrap">
          ALITAS BURGERS ALITAS BURGERS ALITAS
        </div>
        <div className="absolute -right-10 top-24 text-[11rem] md:text-[16rem] opacity-20 rotate-12 select-none pointer-events-none">🍗</div>
        <div className="max-w-7xl mx-auto px-4 relative">
          <div className="max-w-2xl">
            <p className="anim-fade-up text-brand font-bold uppercase tracking-[0.25em] text-xs md:text-sm mb-3">Saltillo · Ramos Arizpe</p>
            <h1 className="anim-fade-up font-display text-5xl md:text-7xl lg:text-8xl leading-[0.95]" style={{ animationDelay: '80ms' }}>
              Alitas con<br />actitud.<br /><span className="text-brand">Sabor sin freno.</span>
            </h1>
            <p className="anim-fade-up text-white/70 text-base md:text-lg mt-4 max-w-md" style={{ animationDelay: '160ms' }}>
              Doradas, jugosas y bañadas en la salsa que tú mandes. Pide en línea y recoge en tu sucursal sin hacer fila.
            </p>
            <div className="anim-fade-up flex flex-wrap gap-3 mt-7" style={{ animationDelay: '240ms' }}>
              <button onClick={scrollMenu} className="btn-press bg-brand text-carbon font-bold uppercase tracking-widest px-8 py-4 rounded text-sm">
                Ver menú 🍗
              </button>
              <a href="#sucursales" className="btn-press border-2 border-white/30 text-white font-bold uppercase tracking-widest px-8 py-[14px] rounded text-sm hover:border-brand hover:text-brand transition-colors">
                Sucursales
              </a>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 inset-x-0"><Wave fill="#ff7a1a" /></div>
      </section>

      {/* ── FRANJA PROMO ── */}
      <section className="bg-brand text-carbon">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 text-center">
          <span className="text-3xl">🍻</span>
          <p className="font-display text-lg md:text-2xl">Fines de semana: jarra de cheve GRATIS con tu Combo Familiar</p>
          <button onClick={scrollMenu} className="btn-press bg-carbon text-white font-bold text-xs uppercase tracking-widest px-5 py-2.5 rounded shrink-0">
            Lo quiero
          </button>
        </div>
      </section>

      {/* ── LO MÁS PEDIDO ── */}
      <section className="py-14 md:py-20 bg-hueso overflow-hidden">
        <div className="max-w-7xl mx-auto px-4">
          <Reveal>
            <div className="flex items-end justify-between mb-6">
              <div>
                <p className="text-brand font-bold uppercase tracking-[0.2em] text-xs mb-1">Los favoritos de la banda</p>
                <h2 className="font-display text-4xl md:text-5xl text-carbon">Lo más pedido</h2>
              </div>
              <div className="hidden md:flex gap-2">
                <button onClick={() => scrollCarrusel(-1)} aria-label="Anterior" className="btn-press w-11 h-11 rounded-full bg-carbon text-white text-lg">←</button>
                <button onClick={() => scrollCarrusel(1)} aria-label="Siguiente" className="btn-press w-11 h-11 rounded-full bg-brand text-carbon text-lg">→</button>
              </div>
            </div>
          </Reveal>
          <div ref={carruselRef} className="no-scrollbar flex gap-4 overflow-x-auto pb-2 -mx-4 px-4 snap-x">
            {(populares.length ? populares : Array(5).fill(null)).map((p, i) =>
              p ? (
                <div key={p.id} className="w-60 shrink-0 snap-start">
                  <ProductCard p={p} />
                </div>
              ) : (
                <div key={i} className="w-60 h-72 shrink-0 rounded-lg skeleton" />
              )
            )}
          </div>
        </div>
      </section>

      {/* ── MENÚ POR CATEGORÍAS ── */}
      <section id="menu" className="py-14 md:py-20 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4">
          <Reveal>
            <div className="text-center mb-8">
              <p className="text-brand font-bold uppercase tracking-[0.2em] text-xs mb-1">Elige tu arma</p>
              <h2 className="font-display text-4xl md:text-5xl text-carbon">El Menú</h2>
            </div>
          </Reveal>

          {/* Grid de categorías */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-10">
            {(data?.categories || []).map((c, i) => {
              const m = CAT_META[c] || { emoji: '🍽', grad: 'from-gray-700 to-gray-900' }
              const n = products.filter((p) => p.cat === c).length
              return (
                <Reveal key={c} delay={i * 60}>
                  <button
                    onClick={() => pickCat(c)}
                    className={`group w-full rounded-lg overflow-hidden text-left relative bg-gradient-to-br ${m.grad} p-4 h-28 md:h-32 transition-all hover:-translate-y-1 hover:shadow-xl ${activeCat === c ? 'ring-4 ring-brand' : ''}`}
                  >
                    <span className="absolute right-1 bottom-1 text-5xl opacity-40 group-hover:scale-110 transition-transform">{m.emoji}</span>
                    <p className="font-display text-white text-sm md:text-base leading-tight relative">{c}</p>
                    <p className="text-white/60 text-[11px] relative mt-1">{n} opciones</p>
                    <p className="text-brand text-[11px] font-bold uppercase tracking-wider relative mt-2 opacity-0 group-hover:opacity-100 transition-opacity">Ordenar →</p>
                  </button>
                </Reveal>
              )
            })}
          </div>

          {/* Filtro por chips */}
          <div className="flex flex-wrap gap-2 justify-center mb-8">
            {cats.map((c) => (
              <button
                key={c}
                onClick={() => pickCat(c)}
                className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all min-h-9 ${activeCat === c ? 'bg-carbon text-white shadow-md' : 'bg-hueso text-grafito hover:bg-brand/20'}`}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Grid de productos con transición al filtrar */}
          <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 transition-all duration-300 ${switching ? 'opacity-0 translate-y-2' : 'opacity-100 translate-y-0'}`}>
            {visibles.map((p, i) => (
              <Reveal key={p.id} delay={(i % 4) * 70}>
                <ProductCard p={p} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── DESTACADOS ── */}
      <section className="relative bg-carbon py-14 md:py-20">
        <div className="absolute top-0 inset-x-0 rotate-180"><Wave fill="#ffffff" /></div>
        <div className="max-w-7xl mx-auto px-4 pt-8">
          <Reveal>
            <h2 className="font-display text-4xl md:text-5xl text-white text-center mb-10">
              Los <span className="text-brand">pesos pesados</span>
            </h2>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-5">
            {destacados.map((p, i) => (
              <Reveal key={p.id} delay={i * 100}>
                <div className="relative bg-white/5 border border-white/10 rounded-xl p-6 text-center hover:bg-white/10 transition-colors group">
                  {p.discount && (
                    <div className="anim-pulse-slow absolute -top-4 -right-2 w-16 h-16 rounded-full bg-brasa text-white flex items-center justify-center font-display text-lg shadow-xl z-10">
                      -{p.discount}%
                    </div>
                  )}
                  <div className="text-7xl mb-4 group-hover:scale-110 transition-transform duration-300">{p.emoji}</div>
                  <h3 className="font-display text-2xl text-white">{p.name}</h3>
                  <p className="text-white/60 text-sm mt-2 min-h-10">{p.desc}</p>
                  <p className="font-display text-3xl text-brand mt-3">
                    {money(discounted(p))}
                    {p.discount && <span className="text-base text-white/40 line-through ml-2">{money(p.price)}</span>}
                  </p>
                  <button onClick={() => add(p)} className="btn-press mt-4 bg-brand text-carbon font-bold uppercase tracking-widest text-xs px-6 py-3.5 rounded w-full">
                    Ordenar ahora
                  </button>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIOS ── */}
      <section className="py-14 md:py-20 bg-hueso">
        <div className="max-w-7xl mx-auto px-4">
          <Reveal>
            <div className="text-center mb-10">
              <p className="text-brand font-bold uppercase tracking-[0.2em] text-xs mb-1">★ 3.9 en Google · 491 opiniones</p>
              <h2 className="font-display text-4xl md:text-5xl text-carbon">La banda opina</h2>
            </div>
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TESTIMONIALS.map((t, i) => (
              <Reveal key={t.name} delay={i * 80}>
                <figure className="bg-white rounded-lg p-5 shadow-[0_4px_20px_rgba(0,0,0,0.08)] h-full">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="w-10 h-10 rounded-full bg-brand/15 flex items-center justify-center text-xl">{t.avatar}</span>
                    <div>
                      <figcaption className="font-bold text-sm text-carbon">{t.name}</figcaption>
                      <div className="text-brand text-xs" aria-label={`${t.stars} estrellas`}>{'★'.repeat(t.stars)}{'☆'.repeat(5 - t.stars)}</div>
                    </div>
                  </div>
                  <blockquote className="text-sm text-grafito/75 leading-relaxed">"{t.text}"</blockquote>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── SUCURSALES ── */}
      <section id="sucursales" className="py-14 md:py-20 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4">
          <Reveal>
            <div className="text-center mb-10">
              <p className="text-brand font-bold uppercase tracking-[0.2em] text-xs mb-1">Dos casas, un mismo sabor</p>
              <h2 className="font-display text-4xl md:text-5xl text-carbon">Sucursales</h2>
            </div>
          </Reveal>
          <div className="grid md:grid-cols-2 gap-6">
            {branches.map((b, i) => (
              <Reveal key={b.id} delay={i * 100}>
                <div className="rounded-xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.1)] bg-hueso">
                  <iframe
                    title={`Mapa de ${b.name}`}
                    src={`https://www.google.com/maps?q=${encodeURIComponent(b.address)}&output=embed`}
                    className="w-full h-48 border-0"
                    loading="lazy"
                  />
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-2xl text-carbon">{b.name}</h3>
                      <span className="bg-brand/15 text-brand font-bold text-xs px-2 py-1 rounded shrink-0">★ {b.rating} ({b.reviews})</span>
                    </div>
                    <p className="text-sm text-grafito/70 mt-1.5">{b.address}</p>
                    <p className="text-sm text-grafito/70 mt-0.5">🕐 {b.hours}</p>
                    {b.outdoor && <p className="text-xs text-brand font-semibold mt-1">☀️ Asientos al aire libre</p>}
                    {!b.accepting && <p className="text-xs font-bold text-brasa uppercase mt-1">Pedidos en línea pausados temporalmente</p>}
                    <div className="flex gap-2 mt-4">
                      <a href={b.maps} target="_blank" rel="noreferrer" className="btn-press flex-1 text-center bg-carbon text-white font-bold text-xs uppercase tracking-wider px-4 py-3 rounded">
                        Cómo llegar
                      </a>
                      <a href={`tel:${b.phone.replace(/\s/g, '')}`} className="btn-press flex-1 text-center bg-brand text-carbon font-bold text-xs uppercase tracking-wider px-4 py-3 rounded">
                        📞 {b.phone}
                      </a>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer id="contacto" className="bg-carbon text-white scroll-mt-24">
        <Wave fill="#ffffff" flip className="bg-carbon" />
        <div className="max-w-7xl mx-auto px-4 py-12 grid gap-8 md:grid-cols-4">
          <div>
            <p className="font-display text-3xl">BUFF<span className="text-brand">HELLO</span> 🍗</p>
            <p className="text-white/60 text-sm mt-3 leading-relaxed">
              Alitas doradas y jugosas, burgers con actitud y el mejor ambiente para ver el partido. Desde Saltillo para toda la región.
            </p>
            <div className="flex gap-3 mt-4 text-2xl">
              <a href="#" aria-label="Facebook" className="hover:scale-110 transition-transform">📘</a>
              <a href="#" aria-label="Instagram" className="hover:scale-110 transition-transform">📸</a>
              <a href="#" aria-label="TikTok" className="hover:scale-110 transition-transform">🎵</a>
            </div>
          </div>
          <div>
            <p className="font-bold uppercase tracking-widest text-xs text-brand mb-3">Links rápidos</p>
            <ul className="space-y-2 text-sm text-white/70">
              <li><a href="#menu" className="hover:text-brand">Menú</a></li>
              <li><a href="#sucursales" className="hover:text-brand">Sucursales</a></li>
              <li><a href="/admin" className="hover:text-brand">Acceso al personal</a></li>
            </ul>
          </div>
          {branches.map((b) => (
            <div key={b.id}>
              <p className="font-bold uppercase tracking-widest text-xs text-brand mb-3">{b.name}</p>
              <p className="text-sm text-white/70 leading-relaxed">{b.address}</p>
              <p className="text-sm text-white/70 mt-1">📞 {b.phone}</p>
              <p className="text-sm text-white/70">🕐 {b.hours}</p>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-white/40">
          © {new Date().getFullYear()} Buffhello · Todos los derechos reservados · Aviso de privacidad
        </div>
      </footer>
    </main>
  )
}
