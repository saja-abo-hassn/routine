import app from '../apps/api/dist/index.js';

function normalizeRequestUrl(rawUrl = '/') {
  const url = new URL(rawUrl, 'http://localhost');
  const rewrittenParts = url.searchParams
    .getAll('__path')
    .map((segment) => segment.replace(/^\/+|\/+$/g, ''))
    .filter((segment) => segment.length > 0);

  if (url.searchParams.has('__path')) {
    url.searchParams.delete('__path');
    if (url.pathname === '/api/index' || url.pathname === '/api') {
      url.pathname = rewrittenParts.length > 0 ? `/api/${rewrittenParts.join('/')}` : '/api';
    }
  }

  const search = url.searchParams.toString();
  return search ? `${url.pathname}?${search}` : url.pathname;
}

export default function handler(request, response) {
  request.url = normalizeRequestUrl(request.url);
  return app(request, response);
}
