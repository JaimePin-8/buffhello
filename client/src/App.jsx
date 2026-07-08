import { useEffect, useState, createContext, useContext } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { io } from 'socket.io-client'
import { api } from './lib/api.js'
import Home from './pages/Home.jsx'
import Checkout from './pages/Checkout.jsx'
import OrderConfirm from './pages/OrderConfirm.jsx'
import AdminLogin from './pages/AdminLogin.jsx'
import AdminPanel from './pages/AdminPanel.jsx'
import Navbar from './components/Navbar.jsx'
import CartDrawer from './components/CartDrawer.jsx'
import Preloader from './components/Preloader.jsx'

// Datos públicos (menú, sucursales) compartidos + actualizaciones en vivo
const DataCtx = createContext(null)
export const useData = () => useContext(DataCtx)

export default function App() {
  const [data, setData] = useState(null)
  const [ready, setReady] = useState(false)
  const loc = useLocation()
  const isAdmin = loc.pathname.startsWith('/admin')

  useEffect(() => {
    api('/bootstrap').then(setData).catch(() => setData({ branches: [], products: [], categories: [], offline: true }))
    const t = setTimeout(() => setReady(true), 1200) // preloader máx 1.2s
    // Socket público: si una sucursal se pausa o un producto se agota, se refleja al momento
    const s = io({ autoConnect: true })
    s.on('branches:update', (branches) => setData((d) => (d ? { ...d, branches } : d)))
    s.on('products:update', (products) => setData((d) => (d ? { ...d, products } : d)))
    return () => { clearTimeout(t); s.disconnect() }
  }, [])

  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])

  return (
    <DataCtx.Provider value={data}>
      {!isAdmin && <Preloader done={ready && !!data} />}
      {!isAdmin && <Navbar />}
      {!isAdmin && <CartDrawer />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/pedido/:id" element={<OrderConfirm />} />
        <Route path="/admin" element={<AdminLogin />} />
        <Route path="/admin/panel" element={<AdminPanel />} />
      </Routes>
    </DataCtx.Provider>
  )
}
