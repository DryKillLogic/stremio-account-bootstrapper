import { NUVIO_BASE_URL, NUVIO_PROXY_PREFIX } from './config/nuvio';

type AssetFetcher = {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
};

interface Env {
  NUVIO_API_KEY?: string;
  ASSETS: AssetFetcher;
}

/** The Nuvio endpoints the app calls; anything else is refused. */
const ALLOWED_NUVIO_ROUTES: Record<string, string[]> = {
  GET: ['/rest/v1/addons'],
  POST: [
    '/auth/v1/token',
    '/auth/v1/signup',
    '/rest/v1/rpc/sync_push_addons',
    '/rest/v1/rpc/sync_push_collections',
    '/rest/v1/rpc/sync_pull_profiles',
    '/rest/v1/rpc/sync_pull_profile_settings_blob',
    '/rest/v1/rpc/sync_push_profile_settings_blob'
  ]
};

/** Request headers passed on to Nuvio; the API key is added by the Worker. */
const FORWARDED_HEADERS = ['accept', 'authorization', 'content-type'];

const jsonError = (status: number, message: string): Response =>
  new Response(JSON.stringify({ error: { message } }), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });

const proxyNuvioRequest = async (
  request: Request,
  env: Env,
  url: URL
): Promise<Response> => {
  if (!env.NUVIO_API_KEY) {
    return jsonError(500, 'Missing NUVIO_API_KEY');
  }

  const upstreamPath = url.pathname.slice(NUVIO_PROXY_PREFIX.length) || '/';
  if (!ALLOWED_NUVIO_ROUTES[request.method]?.includes(upstreamPath)) {
    return jsonError(404, 'Not found');
  }

  const upstreamUrl = `${NUVIO_BASE_URL}${upstreamPath}${url.search}`;
  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set('apikey', env.NUVIO_API_KEY);

  const upstreamResponse = await fetch(upstreamUrl, {
    method: request.method,
    headers,
    body:
      request.method === 'GET' || request.method === 'HEAD'
        ? undefined
        : request.body
  });

  const responseHeaders = new Headers(upstreamResponse.headers);
  responseHeaders.delete('set-cookie');

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    headers: responseHeaders
  });
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith(`${NUVIO_PROXY_PREFIX}/`)) {
      return proxyNuvioRequest(request, env, url);
    }

    const response = await env.ASSETS.fetch(request);

    // SPA fallback: if an asset route is missing, serve index.html.
    if (response.status === 404 && request.method === 'GET') {
      const url = new URL(request.url);
      const acceptsHtml = request.headers.get('accept')?.includes('text/html');
      const isFilePath = /\.[a-zA-Z0-9]+$/.test(url.pathname);

      if (acceptsHtml && !isFilePath) {
        const indexRequest = new Request(new URL('/index.html', url), request);
        return env.ASSETS.fetch(indexRequest);
      }
    }

    return response;
  }
};
