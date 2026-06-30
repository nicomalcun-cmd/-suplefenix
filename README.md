# SupleFenix — Tienda online

Sitio liviano (HTML/CSS/JS puro, sin frameworks pesados) + funciones serverless de Netlify para pagos y panel de administración.

## 1. Subir a Netlify

**Opción rápida (arrastrar y soltar):**
1. Andá a https://app.netlify.com/drop
2. Arrastrá la carpeta `suplefenix` completa
3. Listo, te da una URL tipo `random-name.netlify.app`

**Opción recomendada (con GitHub, para poder usar el panel de admin):**
1. Subí esta carpeta a un repositorio nuevo en GitHub
2. En Netlify: "Add new site" → "Import an existing project" → conectá el repo
3. Build settings: dejalas como están (ya configuradas en `netlify.toml`)
4. Deploy

## 2. Conectar el dominio

En Netlify: Site settings → Domain management → Add domain → `suplefenix.com` (o el que hayas comprado).
Te da los registros DNS para apuntar desde donde compraste el dominio.

## 3. Activar pagos reales

En Netlify: Site settings → Environment variables, agregá:

| Variable | De dónde sacarla |
|---|---|
| `MERCADOPAGO_ACCESS_TOKEN` | Panel de desarrolladores de MercadoPago → Credenciales de producción |
| `STRIPE_SECRET_KEY` | Dashboard de Stripe → Developers → API keys |
| `STRIPE_WEBHOOK_SECRET` | Stripe → Developers → Webhooks → al crear el endpoint (ver abajo) |

Sin estas variables, el checkout sigue funcionando pero en "modo prueba" (registra el pedido sin cobrar).

La transferencia bancaria (Brubank) ya está cargada directamente en `checkout.html` con tus datos (CBU, alias ARS y USD) — el cliente la ve y copia con un toque al elegir esa opción.

## 4. Notificación instantánea de pago (para despachar al toque)

Cuando entra un pago real (MercadoPago o Stripe), o se registra un pedido por transferencia, te llega un aviso instantáneo por **Telegram** a tu celular. Configuración (5 minutos, una sola vez):

1. En Telegram, buscá **@BotFather** y enviale `/newbot`, seguí los pasos. Te da un token tipo `123456:ABC...` → eso es `TELEGRAM_BOT_TOKEN`
2. Buscá **@userinfobot**, enviale cualquier mensaje, te devuelve tu Chat ID (un número) → eso es `TELEGRAM_CHAT_ID`
3. Buscá el bot que creaste en el paso 1 y enviale un mensaje cualquiera (para activarlo)
4. Cargá `TELEGRAM_BOT_TOKEN` y `TELEGRAM_CHAT_ID` en Netlify → Environment variables

Para que MercadoPago te avise apenas se aprueba el pago, no hace falta nada extra (ya está conectado en `create-payment.js`).
Para Stripe, además tenés que crear el webhook manualmente: Stripe Dashboard → Developers → Webhooks → Add endpoint → URL `https://tu-sitio.netlify.app/.netlify/functions/stripe-webhook` → evento `checkout.session.completed`.

## 4. Activar el panel de administración

| Variable | Para qué |
|---|---|
| `ADMIN_PASSWORD` | Contraseña para entrar a `/admin` (por defecto: `suplefenix2026`, cambiala) |
| `GITHUB_TOKEN` | Personal Access Token de GitHub (permiso `repo`) para que el panel pueda publicar cambios reales en el catálogo |
| `GITHUB_REPO` | Ej: `tu-usuario/suplefenix` |
| `GITHUB_BRANCH` | Ej: `main` |

Sin `GITHUB_TOKEN`/`GITHUB_REPO`, el panel funciona pero los cambios solo quedan guardados en tu navegador (para que puedas probarlo antes de conectar todo).

Entrá al panel en: `tustienda.com/admin`

## 5. Envíos (nacional vs internacional)

El checkout ya diferencia automáticamente:
- **Argentina**: envío nacional, despacho desde Buenos Aires (tu proveedor)
- **Otros países de Sudamérica**: marcado como envío internacional gestionado por vos

Los costos de envío están como valores fijos de ejemplo en `public/checkout.html` (`shipping = pais === 'AR' ? 3500 : 12000`). Cuando definas tarifas reales con tu transportista, los actualizamos ahí, o conectamos una API de cotización en tiempo real (Andreani, OCA, Correo Argentino, o un courier internacional) si la necesitás.

## 6. Estructura del proyecto

```
suplefenix/
├── netlify.toml
├── public/
│   ├── index.html        → tienda / catálogo
│   ├── product.html      → ficha de producto (foto/video/descripción)
│   ├── checkout.html     → pago y envío
│   ├── gracias.html      → confirmación
│   ├── products.json     → catálogo (lo edita el panel admin)
│   ├── admin/index.html  → panel de administración
│   ├── css/style.css
│   ├── js/main.js
│   └── img/
└── netlify/functions/
    ├── create-payment.js   → crea la preferencia de pago y arma el número de pedido
    ├── mp-webhook.js       → confirma pago de MercadoPago y notifica al instante
    ├── stripe-webhook.js   → confirma pago de Stripe y notifica al instante
    ├── _notify.js          → envío de notificaciones por Telegram
    ├── admin-auth.js
    └── admin-products-save.js
```

## Qué falta de tu parte para estar 100% en producción

- Crear cuentas reales de MercadoPago y Stripe, y cargar las claves arriba
- Comprar el dominio `suplefenix.com` / `.com.ar`
- Definir tarifas de envío reales con tu transportista
- Cambiar la contraseña de admin
