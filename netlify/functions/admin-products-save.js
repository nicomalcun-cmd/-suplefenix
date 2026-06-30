// netlify/functions/admin-products-save.js
//
// Guarda el catálogo actualizado escribiendo directamente en /public/products.json
// del repositorio de GitHub conectado a Netlify. Esto dispara un nuevo deploy
// automático con los productos actualizados.
//
// Necesita estas variables de entorno en Netlify:
//   GITHUB_TOKEN  -> un Personal Access Token de GitHub con permiso "repo"
//   GITHUB_REPO   -> ej. "tu-usuario/suplefenix"
//   GITHUB_BRANCH -> ej. "main"
//
// Mientras no estén configuradas, la función no falla: solo avisa que el
// guardado quedó únicamente en el navegador (modo de prueba).

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };

  const { products } = JSON.parse(event.body || '{}');
  const { GITHUB_TOKEN, GITHUB_REPO, GITHUB_BRANCH } = process.env;

  if (!GITHUB_TOKEN || !GITHUB_REPO) {
    return {
      statusCode: 200,
      body: JSON.stringify({
        ok: false,
        message: 'Guardado solo local: falta conectar GITHUB_TOKEN y GITHUB_REPO para publicar en la tienda real.'
      })
    };
  }

  const branch = GITHUB_BRANCH || 'main';
  const path = 'public/products.json';
  const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}/contents/${path}`;

  // Necesita el sha actual del archivo para poder sobreescribirlo
  const current = await fetch(`${apiUrl}?ref=${branch}`, {
    headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, 'User-Agent': 'suplefenix-admin' }
  }).then(r => r.json());

  const content = Buffer.from(JSON.stringify(products, null, 2)).toString('base64');

  const res = await fetch(apiUrl, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, 'User-Agent': 'suplefenix-admin', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'Actualización de catálogo desde el panel de administración',
      content,
      sha: current.sha,
      branch
    })
  });

  if (!res.ok) {
    const err = await res.text();
    return { statusCode: 500, body: JSON.stringify({ ok: false, message: 'Error al guardar en GitHub: ' + err }) };
  }

  return { statusCode: 200, body: JSON.stringify({ ok: true, message: 'Catálogo publicado. Netlify va a redeployar en breve.' }) };
};
