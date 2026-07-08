import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../lib/api.js'

export default function AdminLogin() {
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const nav = useNavigate()

  async function submit(e) {
    e.preventDefault()
    setErr(''); setLoading(true)
    try {
      const { token, user: u } = await api('/admin/login', { method: 'POST', body: { user, pass } })
      sessionStorage.setItem('bh-token', token)
      sessionStorage.setItem('bh-user', JSON.stringify(u))
      nav('/admin/panel')
    } catch (e2) { setErr(e2.message) } finally { setLoading(false) }
  }

  return (
    <main className="min-h-screen bg-carbon flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">🍗</div>
          <h1 className="font-display text-4xl text-white">BUFF<span className="text-brand">HELLO</span></h1>
          <p className="text-white/50 text-sm mt-1 uppercase tracking-widest font-semibold">Acceso al personal</p>
        </div>
        <form onSubmit={submit} className="bg-white rounded-xl shadow-2xl p-6 space-y-3 anim-pop">
          <div className="field"><input required placeholder=" " value={user} onChange={(e) => setUser(e.target.value)} id="a-user" autoComplete="username" /><label htmlFor="a-user">Usuario</label></div>
          <div className="field"><input required type="password" placeholder=" " value={pass} onChange={(e) => setPass(e.target.value)} id="a-pass" autoComplete="current-password" /><label htmlFor="a-pass">Contraseña</label></div>
          {err && <p className="text-xs font-semibold text-white bg-brasa rounded p-2.5">{err}</p>}
          <button disabled={loading} className="btn-press w-full bg-brand text-carbon font-bold uppercase tracking-widest py-3.5 rounded text-sm disabled:opacity-60">
            {loading ? 'Entrando…' : 'Entrar al panel'}
          </button>
          <p className="text-[11px] text-grafito/50 text-center leading-relaxed">
            Cada sucursal tiene su propio acceso y solo ve sus pedidos.<br />
            <span className="text-grafito/35">Demo: oriente / ramos / admin · contraseña: buffhello2026</span>
          </p>
        </form>
        <Link to="/" className="block text-center text-white/40 hover:text-brand text-xs mt-4">← Volver al sitio</Link>
      </div>
    </main>
  )
}
