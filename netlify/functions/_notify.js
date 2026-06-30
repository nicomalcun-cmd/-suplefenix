// netlify/functions/_notify.js
//
// Envía una notificación instantánea por Telegram cuando entra un pedido o se confirma un pago.
// Telegram es gratis e inmediato (push a tu celular), por eso lo usamos como notificación principal.
//
// CÓMO CONFIGURARLO (5 minutos):
// 1. En Telegram, buscá el bot "@BotFather" y enviale: /newbot
//    Te va a dar un token tipo "123456789:ABCdefGhIJKlmNoPQRstuVWXyz" → eso es TELEGRAM_BOT_TOKEN
// 2. Buscá el bot "@userinfobot" y enviale cualquier mensaje, te devuelve tu Chat ID (un número) → eso es TELEGRAM_CHAT_ID
// 3. Buscá el bot que creaste en el paso 1 y enviale cualquier mensaje (para "activarlo")
// 4. Cargá TELEGRAM_BOT_TOKEN y TELEGRAM_CHAT_ID en Netlify → Site settings → Environment variables
//
// Sin estas variables, la notificación simplemente no se envía (no rompe nada).

async function notify(message) {
  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return false;

  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: message,
        parse_mode: 'HTML'
      })
    });
    return true;
  } catch (e) {
    return false;
  }
}

module.exports = { notify };
