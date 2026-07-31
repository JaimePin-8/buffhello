import { useEffect, useMemo, useState, useCallback } from 'react'
import { api } from '../lib/api.js'

// Almacén de materia prima por sucursal: existencias, alertas de stock bajo y ajustes rápidos.
const STEP = (unit) => (unit === 'kg' || unit === 'L' ? 0.5 : 1)
const fmtQty = (n) => (Number.isInteger(n) ? n : Number(n).toFixed(1))

const nivel = (it) => {
  if (it.qty <= 0) return 'agotado'
  if (it.qty <= it.min) return 'bajo'
  if (it.qty <= it.min * 1.5) return 'medio'
  return 'ok'
}
const NIVEL_META = {
  agotado: { label: 'Agotado', chip: 'bg-brasa text-white', bar: 'bg-brasa', w: '4%' },
  bajo: { label: 'Stock bajo', chip: 'bg-amber-500 text-carbon', bar: 'bg-amber-500', w: '25%' },
  medio: { label: 'Por pedir', chip: 'bg-amber-200 text-amber-900', bar: 'bg-amber-400', w: '55%' },
  ok: { label: 'Suficiente', chip: 'bg-green-100 text-green-700', bar: 'bg-green-500', w: '100%' }
}

export default function Almacen({ branchId, branchName, socketRef, isAdmin }) {
  const [data, setData] = useState(null)
  const [cat, setCat] = useState('Todo')
  const [q, setQ] = useState('')
  const [soloAlertas, setSoloAlertas] = useState(false)
  const [drafts, setDrafts] = useState({}) // id -> valor en edición
  const [nuevo, setNuevo] = useState(null) // formulario de alta
  const [err, setErr] = useState('')

  const load = useCallback(() => {
    api(`/admin/inventory${isAdmin ? `?branch=${branchId}` : ''}`).then(setData).catch((e) => setErr(e.message))
  }, [branchId, isAdmin])

  useEffect(() => { load() }, [load])

  // Actualizaciones en vivo (si la otra sucursal o un compañero ajusta el stock)
  useEffect(() => {
    const s = socketRef?.current
    if (!s) return
    const onUpd = ({ branchId: b, item }) => {
      if (b !== branchId) return
      setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === item.id ? { ...item, qty: item.stock[b] ?? 0 } : x)) } : d))
    }
    const onAdd = () => load()
    s.on('inventory:update', onUpd); s.on('inventory:added', onAdd); s.on('inventory:removed', onAdd)
    return () => { s.off('inventory:update', onUpd); s.off('inventory:added', onAdd); s.off('inventory:removed', onAdd) }
  }, [branchId, socketRef, load])

  async function ajustar(item, patch) {
    setErr('')
    try {
      const upd = await api(`/admin/inventory/${item.id}`, { method: 'PATCH', body: { ...patch, branchId } })
      setData((d) => ({ ...d, items: d.items.map((x) => (x.id === item.id ? { ...x, ...upd } : x)) }))
      setDrafts((dr) => { const n = { ...dr }; delete n[item.id]; return n })
    } catch (e) { setErr(e.message) }
  }

  async function crear(e) {
    e.preventDefault()
    setErr('')
    try {
      await api('/admin/inventory', { method: 'POST', body: nuevo })
      setNuevo(null); load()
    } catch (e2) { setErr(e2.message) }
  }

  async function eliminar(item) {
    if (!confirm(`¿Eliminar "${item.name}" del almacén de las dos sucursales?`)) return
    try { await api(`/admin/inventory/${item.id}`, { method: 'DELETE' }); load() } catch (e) { setErr(e.message) }
  }

  const items = data?.items || []
  const alertas = items.filter((i) => nivel(i) === 'bajo' || nivel(i) === 'agotado')
  const agotados = items.filter((i) => i.qty <= 0)

  const visibles = useMemo(() => {
    let list = items
    if (cat !== 'Todo') list = list.filter((i) => i.cat === cat)
    if (soloAlertas) list = list.filter((i) => nivel(i) === 'bajo' || nivel(i) === 'agotado')
    if (q.trim()) list = list.filter((i) => i.name.toLowerCase().includes(q.toLowerCase().trim()))
    const orden = { agotado: 0, bajo: 1, medio: 2, ok: 3 }
    return [...list].sort((a, b) => orden[nivel(a)] - orden[nivel(b)] || a.name.localeCompare(b.name))
  }, [items, cat, q, soloAlertas])

  if (!data) return <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">{Array(9).fill(0).map((_, i) => <div key={i} className="h-24 rounded-lg skeleton" />)}</div>

  return (
    <div>
      {/* Resumen */}
      <div className="grid grid-cols-3 gap-2.5 mb-4">
        {[
          { n: items.length, label: 'Insumos', color: 'text-white' },
          { n: alertas.length, label: 'Por resurtir', color: alertas.length ? 'text-amber-400' : 'text-white/50' },
          { n: agotados.length, label: 'Agotados', color: agotados.length ? 'text-brasa' : 'text-white/50' }
        ].map((s) => (
          <div key={s.label} className="bg-white/10 rounded-lg px-4 py-3">
            <p className={`font-display text-3xl ${s.color}`}>{s.n}</p>
            <p className="text-[11px] uppercase tracking-wider text-white/50 font-bold">{s.label}</p>
          </div>
        ))}
      </div>

      <p className="text-sm text-white/50 mb-3">
        Existencias de <strong className="text-white">{branchName}</strong>. Ajusta con −/+ o escribe la cantidad del conteo físico.
      </p>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2 mb-3">
        <input
          value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar insumo…"
          className="bg-white/10 rounded px-3 py-2.5 text-sm min-w-40 flex-1 max-w-xs outline-none focus:ring-2 focus:ring-brand"
        />
        <button onClick={() => setSoloAlertas(!soloAlertas)}
          className={`px-3.5 py-2.5 rounded text-xs font-bold uppercase tracking-wider ${soloAlertas ? 'bg-amber-500 text-carbon' : 'bg-white/10 hover:bg-white/20'}`}>
          ⚠ Solo faltantes
        </button>
        <button onClick={() => setNuevo({ name: '', cat: data.categories[0] || 'Otros', unit: 'kg', emoji: '📦', min: 5 })}
          className="px-3.5 py-2.5 rounded text-xs font-bold uppercase tracking-wider bg-brand text-carbon">
          + Nuevo insumo
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-4">
        {['Todo', ...data.categories].map((c) => (
          <button key={c} onClick={() => setCat(c)}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${cat === c ? 'bg-white text-carbon' : 'bg-white/10 hover:bg-white/20'}`}>
            {c}
          </button>
        ))}
      </div>

      {err && <p className="text-xs font-semibold text-white bg-brasa rounded p-2.5 mb-3">{err}</p>}

      {/* Alta de insumo */}
      {nuevo && (
        <form onSubmit={crear} className="anim-pop bg-white text-grafito rounded-xl p-4 mb-4 grid sm:grid-cols-6 gap-2.5 items-end">
          <div className="field sm:col-span-2"><input required placeholder=" " value={nuevo.name} onChange={(e) => setNuevo({ ...nuevo, name: e.target.value })} id="n-name" /><label htmlFor="n-name">Nombre del insumo</label></div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-grafito/50 mb-1">Categoría</p>
            <input list="cats" value={nuevo.cat} onChange={(e) => setNuevo({ ...nuevo, cat: e.target.value })} className="w-full border-2 border-[#d9d2c2] rounded px-2.5 py-2.5 text-sm outline-none focus:border-brand" />
            <datalist id="cats">{data.categories.map((c) => <option key={c} value={c} />)}</datalist>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-grafito/50 mb-1">Unidad</p>
            <select value={nuevo.unit} onChange={(e) => setNuevo({ ...nuevo, unit: e.target.value })} className="w-full border-2 border-[#d9d2c2] rounded px-2.5 py-2.5 text-sm outline-none focus:border-brand">
              {['kg', 'L', 'pz', 'paq'].map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-grafito/50 mb-1">Mínimo</p>
            <input type="number" min="0" step="0.5" value={nuevo.min} onChange={(e) => setNuevo({ ...nuevo, min: e.target.value })} className="w-full border-2 border-[#d9d2c2] rounded px-2.5 py-2.5 text-sm outline-none focus:border-brand" />
          </div>
          <div className="flex gap-2">
            <button className="btn-press flex-1 bg-brand text-carbon font-bold uppercase text-xs py-3 rounded">Agregar</button>
            <button type="button" onClick={() => setNuevo(null)} className="px-3 text-grafito/50 hover:text-brasa font-bold">✕</button>
          </div>
        </form>
      )}

      {/* Lista */}
      {visibles.length === 0 ? (
        <div className="text-center py-16 text-white/40">
          <div className="text-5xl mb-2">📦</div>
          <p className="font-display text-xl">{soloAlertas ? '¡Todo bien surtido!' : 'Sin resultados'}</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {visibles.map((it) => {
            const nv = nivel(it)
            const meta = NIVEL_META[nv]
            const draft = drafts[it.id]
            const step = STEP(it.unit)
            return (
              <div key={it.id} className={`bg-white text-grafito rounded-xl p-3.5 ${nv === 'agotado' ? 'ring-2 ring-brasa' : nv === 'bajo' ? 'ring-2 ring-amber-400' : ''}`}>
                <div className="flex items-start gap-2.5">
                  <span className="text-2xl shrink-0">{it.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-carbon leading-tight">{it.name}</p>
                    <p className="text-[11px] text-grafito/50">{it.cat}</p>
                  </div>
                  <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded shrink-0 ${meta.chip}`}>{meta.label}</span>
                </div>

                <div className="flex items-end gap-1 mt-2.5">
                  <span className="font-display text-3xl text-carbon leading-none">{fmtQty(it.qty)}</span>
                  <span className="text-sm font-bold text-grafito/50 mb-0.5">{it.unit}</span>
                  <span className="ml-auto text-[10px] text-grafito/45 mb-1">mín. {fmtQty(it.min)} {it.unit}</span>
                </div>

                <div className="h-1.5 rounded-full bg-hueso overflow-hidden mt-1.5 mb-2.5">
                  <div className={`h-full rounded-full transition-all duration-500 ${meta.bar}`} style={{ width: meta.w }} />
                </div>

                <div className="flex items-center gap-1.5">
                  <button onClick={() => ajustar(it, { delta: -step })} aria-label={`Restar ${step} ${it.unit} de ${it.name}`}
                    className="w-11 h-11 rounded bg-hueso font-bold text-brasa hover:bg-brasa hover:text-white transition-colors">−</button>
                  <input
                    type="number" min="0" step={step}
                    value={draft ?? fmtQty(it.qty)}
                    onChange={(e) => setDrafts({ ...drafts, [it.id]: e.target.value })}
                    onBlur={() => { if (draft !== undefined && draft !== '' && Number(draft) !== it.qty) ajustar(it, { set: Number(draft) }); else setDrafts((d) => { const n = { ...d }; delete n[it.id]; return n }) }}
                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                    className="w-16 h-11 text-center border-2 border-[#e5ded0] rounded text-sm font-bold outline-none focus:border-brand"
                  />
                  <button onClick={() => ajustar(it, { delta: step })} aria-label={`Sumar ${step} ${it.unit} a ${it.name}`}
                    className="w-11 h-11 rounded bg-brand text-carbon font-bold hover:brightness-110 transition">+</button>
                  <button onClick={() => ajustar(it, { delta: step * 10 })} title="Entrada de mercancía"
                    className="px-2.5 h-11 rounded bg-carbon text-white text-[10px] font-bold uppercase tracking-wider hover:bg-carbon/80">+{step * 10}</button>
                  {isAdmin && (
                    <button onClick={() => eliminar(it)} title="Eliminar insumo" className="ml-auto text-grafito/30 hover:text-brasa text-sm">🗑</button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
