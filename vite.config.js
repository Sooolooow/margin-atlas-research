import { defineConfig } from 'vite';
import { cronEndpoint, healthEndpoint, researchEndpoint, treasuryEndpoint } from './server/api.js';

const endpoints = new Map([
  ['/api/treasury', treasuryEndpoint],
  ['/api/health', healthEndpoint],
  ['/api/research', researchEndpoint],
  ['/api/cron/research', cronEndpoint],
]);

async function serveAtlasApi(incoming, outgoing, next) {
  let url;
  try {
    url = new URL(incoming.url, 'http://localhost');
  } catch {
    return next();
  }

  const endpoint = endpoints.get(url.pathname);
  if (!endpoint) return next();

  try {
    const headers = new Headers();
    if (typeof incoming.headers.authorization === 'string') {
      headers.set('authorization', incoming.headers.authorization);
    }
    const response = await endpoint({ method: incoming.method, url: url.href, headers });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    next(error);
  }
}

export default defineConfig({
  plugins: [{
    name: 'atlas-api',
    configureServer(server) {
      server.middlewares.use(serveAtlasApi);
    },
    configurePreviewServer(server) {
      server.middlewares.use(serveAtlasApi);
    },
  }],
});
