const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'",
};

// Embedding this small site's assets keeps deployment dependency-free and atomic,
// including the extension ZIP built from the same checkout as the landing page.
export function createSiteWorker(assets) {
  return {
    fetch(request) {
      const path = new URL(request.url).pathname;
      const asset = assets[path];
      const headers = new Headers(securityHeaders);
      if (!['GET', 'HEAD'].includes(request.method)) {
        headers.set('Allow', 'GET, HEAD');
        return new Response('Method not allowed', { status: 405, headers });
      }
      if (!asset) {
        headers.set('Content-Type', 'text/plain; charset=utf-8');
        return new Response(request.method === 'HEAD' ? null : 'Page not found. Head back to https://xstreak.megabyte.sh/', { status: 404, headers });
      }
      headers.set('Content-Type', asset.type);
      headers.set('Cache-Control', path === '/' ? 'public, max-age=0, must-revalidate' : 'public, max-age=300');
      if (path === '/index.md') {
        headers.set('Link', '<https://xstreak.megabyte.sh/>; rel="canonical"');
        headers.set('X-Robots-Tag', 'noindex');
      }
      if (path === '/') headers.set('Link', '</index.md>; rel="alternate"; type="text/markdown"');
      if (path.endsWith('.zip')) headers.set('Content-Disposition', 'attachment; filename="x-streak.zip"');
      const body = request.method === 'HEAD' ? null : asset.base64
        ? Uint8Array.from(atob(asset.body), char => char.charCodeAt(0))
        : asset.body;
      return new Response(body, { headers });
    },
  };
}
