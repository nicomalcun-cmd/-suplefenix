// netlify/functions/admin-auth.js
//
// Valida la contraseña de administrador contra la variable de entorno ADMIN_PASSWORD
// (Netlify → Site settings → Environment variables). Mientras no la configures,
// usa "suplefenix2026" como contraseña temporal de prueba — cambiala antes de lanzar.

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };

  const { password } = JSON.parse(event.body || '{}');
  const correct = process.env.ADMIN_PASSWORD || 'suplefenix2026';

  if (password === correct) {
    return {
      statusCode: 200,
      body: JSON.stringify({ ok: true, token: Buffer.from(Date.now().toString()).toString('base64') })
    };
  }
  return { statusCode: 200, body: JSON.stringify({ ok: false, message: 'Contraseña incorrecta' }) };
};
