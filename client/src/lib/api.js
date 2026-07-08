// Cliente API mínimo. En dev, Vite hace proxy de /api → :3002.
export async function api(path, opts = {}) {
  const token = sessionStorage.getItem('bh-token')
  const res = await fetch(`/api${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opts.headers
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error || 'Error de conexión'), { status: res.status, data })
  return data
}

export const money = (n) => `$${Number(n).toFixed(2)}`

export const discounted = (p) => (p.discount ? Math.round(p.price * (1 - p.discount / 100)) : p.price)

// Distancia haversine (km) para sugerir la sucursal más cercana
export function distKm(a, b) {
  const R = 6371, d = (x) => (x * Math.PI) / 180
  const dLat = d(b.lat - a.lat), dLng = d(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(d(a.lat)) * Math.cos(d(b.lat)) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}
