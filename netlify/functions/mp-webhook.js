// netlify/functions/mp-webhook.js
//
// MercadoPago llama acá automáticamente apenas un pago se aprueba.
// En cuanto detecta "approved", te manda el aviso instantáneo por Telegram
// para que puedas despachar al toque.

const { notify } = require('./_notify');

exports.handler = async (event) => {
  try {
    const params = new URLSearchParams(event.queryStringParameters);
    const body = event.body ? JSON.parse(event.body) : {};
    const paymentId = params.get('data.id') || body?.data?.id;

    if (!paymentId) return { statusCode: 200, body: 'ok' };

    const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!token) return { statusCode: 200, body: 'ok' };

    const res = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const payment = await res.json();

    if (payment.status === 'approved') {
      const orderId = payment.external_reference || paymentId;
      await notify(
        `✅ <b>¡Pago confirmado! Pedido #${orderId}</b>\n` +
        `Monto: $${payment.transaction_amount?.toLocaleString('es-AR')}\n` +
        `Pagador: ${payment.payer?.email || 'sin email'}\n\n` +
        `Despachá este pedido ahora.`
      );
    }

    return { statusCode: 200, body: 'ok' };
  } catch (e) {
    return { statusCode: 200, body: 'ok' };
  }
};
