// netlify/functions/create-payment.js
//
// Recibe el pedido del checkout y crea el pago según el método elegido.
// Variables de entorno necesarias (Netlify → Site settings → Environment variables):
//
//   MERCADOPAGO_ACCESS_TOKEN   -> token de producción de MercadoPago
//   STRIPE_SECRET_KEY          -> clave secreta de Stripe
//   TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID -> para recibir el aviso instantáneo (ver _notify.js)
//
// Sin esas variables, la función responde en "modo prueba" (registra el pedido sin cobrar).

const { notify } = require('./_notify');

function orderSummary(orderId, cart, total, pais, cliente, metodo) {
  const lines = cart.map(i => `• ${i.name} ×${i.qty}`).join('\n');
  const destino = pais === 'AR' ? 'Argentina (despacho nacional)' : `${pais} (envío internacional)`;
  return `🔥 <b>Nuevo pedido #${orderId}</b>\n` +
    `Método: ${metodo}\n` +
    `Total: $${total.toLocaleString('es-AR')}\n` +
    `Destino: ${destino}\n` +
    `Cliente: ${cliente.nombre} (${cliente.email})\n` +
    `${cliente.direccion}, ${cliente.ciudad}\n\n` +
    `Productos:\n${lines}`;
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  let order;
  try {
    order = JSON.parse(event.body);
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ message: 'Pedido inválido' }) };
  }

  const { cart, metodo, pais, cliente } = order;

  if (!cart || cart.length === 0) {
    return { statusCode: 400, body: JSON.stringify({ message: 'El carrito está vacío' }) };
  }

  const orderId = Date.now().toString(36).toUpperCase();
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shipping = pais === 'AR' ? 3500 : 12000;
  const total = subtotal + shipping;

  // ---- MercadoPago ----
  if (metodo === 'mercadopago') {
    const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!token) {
      return {
        statusCode: 200,
        body: JSON.stringify({
          message: 'Pedido recibido. MercadoPago aún no está conectado (falta MERCADOPAGO_ACCESS_TOKEN).'
        })
      };
    }
    const items = cart.map(i => ({
      title: i.name,
      quantity: i.qty,
      unit_price: i.price,
      currency_id: 'ARS'
    }));
    const res = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items,
        external_reference: orderId,
        payer: { name: cliente.nombre, email: cliente.email },
        back_urls: {
          success: `${process.env.URL}/gracias.html`,
          failure: `${process.env.URL}/checkout.html`
        },
        auto_return: 'approved',
        notification_url: `${process.env.URL}/.netlify/functions/mp-webhook`
      })
    });
    const pref = await res.json();
    return { statusCode: 200, body: JSON.stringify({ redirectUrl: pref.init_point, orderId }) };
  }

  // ---- Stripe ----
  if (metodo === 'stripe') {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      return {
        statusCode: 200,
        body: JSON.stringify({
          message: 'Pedido recibido. Stripe aún no está conectado (falta STRIPE_SECRET_KEY).'
        })
      };
    }
    const params = new URLSearchParams();
    params.append('mode', 'payment');
    params.append('success_url', `${process.env.URL}/gracias.html`);
    params.append('cancel_url', `${process.env.URL}/checkout.html`);
    params.append('client_reference_id', orderId);
    cart.forEach((i, idx) => {
      params.append(`line_items[${idx}][price_data][currency]`, 'usd');
      params.append(`line_items[${idx}][price_data][product_data][name]`, i.name);
      params.append(`line_items[${idx}][price_data][unit_amount]`, Math.round(i.price * 100));
      params.append(`line_items[${idx}][quantity]`, i.qty);
    });
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params
    });
    const session = await res.json();
    return { statusCode: 200, body: JSON.stringify({ redirectUrl: session.url, orderId }) };
  }

  // ---- Transferencia bancaria ----
  // No hay confirmación automática (el cliente transfiere por fuera), así que avisamos
  // de una vez para que estés atento al comprobante y puedas verificar y despachar rápido.
  await notify(orderSummary(orderId, cart, total, pais, cliente, 'Transferencia bancaria (pendiente de comprobante)'));

  return {
    statusCode: 200,
    body: JSON.stringify({
      orderId,
      message: `Pedido #${orderId} registrado. Mandá el comprobante de la transferencia a hola@suplefenix.com para que despachemos al instante.`
    })
  };
};
