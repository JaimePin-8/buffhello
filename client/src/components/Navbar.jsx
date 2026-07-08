import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../store/useCart.js'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { count, bump, setOpen } = useCart()
  const nav = useNavigate()
  const n = count()

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  const links = [
    { label: 'Menú', to: '/#menu' },
    { label: 'Sucursales', to: '/#sucursales' },
    { label: 'Contacto', to: '/#contacto' }
  ]
  const go = (to) => { setMenuOpen(false); nav(to.startsWith('/#') ? '/' : to); setTimeout(() => document.querySelector(to.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 60) }

  return (
    <>
      <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'bg-carbon shadow-xl py-2' : 'bg-carbon/80 backdrop-blur py-4'}`}>
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between gap-3">
          <Link to="/" className="font-display text-2xl md:text-3xl text-white shrink-0">
            BUFF<span className="text-brand">HELLO</span> <span className="text-xl">🍗</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7">
            {links.map((l) => (
              <button key={l.label} onClick={() => go(l.to)} className="text-white/85 hover:text-brand font-semibold text-sm tracking-wide uppercase transition-colors">
                {l.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button onClick={() => go('/#menu')} className="hidden sm:block btn-press bg-brand text-carbon font-bold text-xs md:text-sm uppercase tracking-wider px-4 py-2.5 rounded">
              Pickup
            </button>
            <button onClick={() => go('/#menu')} className="hidden sm:block btn-press border-2 border-brand text-brand font-bold text-xs md:text-sm uppercase tracking-wider px-4 py-2 rounded">
              Delivery
            </button>
            <button
              onClick={() => setOpen(true)}
              aria-label={`Carrito, ${n} productos`}
              className="relative min-w-11 min-h-11 flex items-center justify-center text-white text-2xl hover:text-brand transition-colors"
            >
              <span key={bump} className={bump ? 'anim-bounce-cart inline-block' : 'inline-block'}>🛒</span>
              {n > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-brasa text-white text-[11px] font-bold min-w-5 h-5 px-1 rounded-full flex items-center justify-center">
                  {n}
                </span>
              )}
            </button>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Abrir menú"
              className="md:hidden min-w-11 min-h-11 flex flex-col items-center justify-center gap-[5px]"
            >
              <span className={`block w-6 h-0.5 bg-white transition-all duration-300 ${menuOpen ? 'rotate-45 translate-y-[7px]' : ''}`} />
              <span className={`block w-6 h-0.5 bg-white transition-all duration-300 ${menuOpen ? 'opacity-0' : ''}`} />
              <span className={`block w-6 h-0.5 bg-white transition-all duration-300 ${menuOpen ? '-rotate-45 -translate-y-[7px]' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Overlay mobile a pantalla completa */}
      <div className={`fixed inset-0 z-40 bg-carbon/97 backdrop-blur flex flex-col items-center justify-center gap-8 transition-all duration-300 md:hidden ${menuOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
        {links.map((l, i) => (
          <button key={l.label} onClick={() => go(l.to)} className="font-display text-4xl text-white hover:text-brand transition-colors" style={{ transitionDelay: `${i * 50}ms` }}>
            {l.label}
          </button>
        ))}
        <div className="flex gap-3 mt-4">
          <button onClick={() => go('/#menu')} className="btn-press bg-brand text-carbon font-bold uppercase tracking-wider px-6 py-3 rounded">Pickup</button>
          <button onClick={() => go('/#menu')} className="btn-press border-2 border-brand text-brand font-bold uppercase tracking-wider px-6 py-3 rounded">Delivery</button>
        </div>
      </div>
    </>
  )
}
