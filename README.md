# 🍗 Buffhello — Sitio web + pedidos en línea

Wing bar urbano con **dos sucursales** (Saltillo Oriente y Ramos Arizpe), pedidos en línea con pickup por sucursal, pago con tarjeta (demo) o en caja, y **panel de administración independiente por sucursal** con pedidos en tiempo real.

## Arranque

```bash
# Terminal 1 — API + tiempo real (puerto 3002)
npm run server

# Terminal 2 — Sitio web (puerto 5174)
npm run client
```

Abrir **http://localhost:5174**

> Producción: `npm run build` y luego `npm start` — Express sirve el build en el puerto 3002.

## Accesos a los paneles (`/admin`)

| Usuario  | Contraseña      | Alcance |
|----------|-----------------|---------|
| `oriente`| `buffhello2026` | Solo pedidos de Buffhello Oriente |
| `ramos`  | `buffhello2026` | Solo pedidos de Buffhello Ramos Arizpe |
| `admin`  | `buffhello2026` | Admin general: ambas sucursales |

Cambia las contraseñas en `server/data/db.json` (campo `pass` = SHA-256 del texto).

## Qué incluye

**Sitio público** — hero bold urbano, franja promo, carrusel "Lo más pedido", menú por categorías con filtro animado, destacados con badge de descuento, testimonios reales de Google, sucursales con mapa/cómo llegar/llamar, footer. Preloader, skeletons, scroll-reveal, micro-interacciones (bounce del carrito, press de botones, labels flotantes). Mobile-first.

**Pedidos** — carrito persistente (localStorage) con selector de sucursal; checkout con sucursal obligatoria, sugerencia de la más cercana (geolocalización), hora de recolección, notas a cocina; pago **Visa/Mastercard (demo)** o **pagar en caja**; página de confirmación con estado en vivo.

**Paneles por sucursal** — pedidos entrantes en tiempo real (Socket.IO) con sonido, estados (nuevo → preparando → listo → entregado), detalle completo, pedidos manuales (teléfono/mostrador), **pausar/reactivar pedidos en línea**, **marcar productos agotados** (se refleja al instante en el sitio), historial con filtro por fecha y total vendido. Usable desde celular.

**Reglas del servidor** — cada sucursal solo ve/toca sus pedidos (verificado con 403 cross-branch); sucursal pausada rechaza pedidos (409); producto agotado en la sucursal elegida bloquea el checkout (409); totales e IVA se calculan en el servidor; del pago demo solo se guardan los últimos 4 dígitos.

## Modo demo → producción

- **Pagos:** el formulario de tarjeta es una simulación (tarjetas que empiezan con `0000` se rechazan). Para cobrar de verdad, integrar **Stripe / Conekta / Mercado Pago** en `server/index.js` (`POST /api/orders`, bloque `payment.method === 'card'`).
- **Correos:** la confirmación por correo se registra en la consola del servidor. Integrar Nodemailer/Resend cuando haya dominio.
- **Fotos:** las tarjetas usan gradientes + emoji como placeholder. Sustituir con fotografía real del producto en `ProductCard.jsx` cuando esté disponible (WebP + lazy loading).

## Estructura

```
buffhello/
├─ server/            Express + Socket.IO (puerto 3002)
│  ├─ index.js        API REST, auth, tiempo real, validaciones
│  ├─ db.js           Persistencia JSON + seed (menú, sucursales, usuarios)
│  └─ data/db.json    Base de datos (se genera sola)
└─ client/            React 19 + Vite + Tailwind v4 (puerto 5174)
   └─ src/
      ├─ pages/       Home · Checkout · OrderConfirm · AdminLogin · AdminPanel
      ├─ components/  Navbar · CartDrawer · ProductCard · Preloader · Reveal · Wave
      ├─ store/       useCart (Zustand persistente)
      └─ lib/         api.js (fetch + helpers)
```
