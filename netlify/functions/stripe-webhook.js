// netlify/functions/stripe-webhook.js
//
// Stripe llama acá automáticamente cuando se completa un pago internacional.
// Necesita STRIPE_WEBHOOK_SECRET (lo generás al crear el webhook en el dashboard
// de Stripe → Developers → Webhooks → Add endpoint:
//   URL: https://tu-sitio.netlify.app/.netlify/functions/stripe-webhook
//   Evento: checkout.session.completed

const { notify } = require('./_notify');

exports.handler = async (event) => {
  try {
    const body = JSON.parse(event.body);

    if (body.type === 'checkout.session.completed') {
      const session = body.data.object;
      const orderId = session.client_reference_id || session.id;
      await notify(
        `✅ <b>¡Pago confirmado (Stripe)! Pedido #${orderId}</b>\n` +
        `Monto: $${(session.amount_total / 100).toLocaleString('en-US')} USD\n` +
        `Cliente: ${session.customer_details?.email || 'sin email'}\n\n` +
        `Despachá este pedido ahora.`
      );
    }

    return { statusCode: 200, body: 'ok' };
  } catch (e) {
    return { statusCode: 200, body: 'ok' };
  }
};
