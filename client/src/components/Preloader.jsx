import { useEffect, useState } from 'react'

export default function Preloader({ done }) {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (done) { const t = setTimeout(() => setGone(true), 450); return () => clearTimeout(t) }
  }, [done])
  if (gone) return null
  return (
    <div className={`fixed inset-0 z-[100] flex items-center justify-center bg-carbon transition-opacity duration-500 ${done ? 'opacity-0' : 'opacity-100'}`}>
      <div className="text-center" style={{ animation: 'logoIn .6s ease-out both' }}>
        <div className="text-6xl mb-3">🍗</div>
        <div className="font-display text-4xl text-white tracking-widest">
          BUFF<span className="text-brand">HELLO</span>
        </div>
        <div className="mt-4 h-1 w-40 mx-auto rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-1/2 bg-brand rounded-full" style={{ animation: 'shimmer 1s infinite linear', backgroundSize: '200px 100%' }} />
        </div>
      </div>
    </div>
  )
}
