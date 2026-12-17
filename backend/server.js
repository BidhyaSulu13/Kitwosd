import { createServer } from 'node:http';
import { handleAuthRoute } from './routes/authRoutes.js';
import { handleContentRoute } from './routes/contentRoutes.js';
import {
  SECURITY_HEADERS,
  enforceRateLimits,
  verifyRequestOrigin,
} from './middleware/security.js';
import { initializeContentStore } from './services/contentStore.js';

const PORT = Number(process.env.PORT || 4000);
const allowedOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const MAX_BODY_BYTES = 12 * 1024 * 1024;
const secureCookies = process.env.NODE_ENV === 'production';

function send(response, result) {
  response.writeHead(result.status || 200, {
    ...SECURITY_HEADERS,
    ...result.headers,
  });
  response.end(JSON.stringify(result.body ?? {}));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body is too large.'), { status: 413 }));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Request body must be valid JSON.'), { status: 400 }));
      }
    });
    request.on('error', reject);
  });
}

const server = createServer(async (request, response) => {
  const origin = request.headers.origin;
  if (origin === allowedOrigin) {
    response.setHeader('Access-Control-Allow-Origin', origin);
    response.setHeader('Access-Control-Allow-Credentials', 'true');
    response.setHeader('Vary', 'Origin');
  }
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  if (url.pathname === '/api/health') {
    send(response, { status: 200, body: { ok: true, service: 'kitwosd-backend' } });
    return;
  }

  try {
    const originCheck = verifyRequestOrigin(request, allowedOrigin);
    if (originCheck) {
      send(response, originCheck);
      return;
    }

    const rateLimitResult = enforceRateLimits(request, url);
    if (rateLimitResult) {
      send(response, rateLimitResult);
      return;
    }

    const body = ['POST', 'PUT', 'PATCH'].includes(request.method) ? await readBody(request) : {};
    const result = await handleAuthRoute(request, url, body, secureCookies)
      || await handleContentRoute(request, url, body);
    send(response, result || { status: 404, body: { error: 'API route was not found.' } });
  } catch (error) {
    send(response, { status: error.status || 500, body: { error: error.status ? error.message : 'The server could not complete the request.' } });
    if (!error.status) console.error(error);
  }
});

const contentStore = await initializeContentStore();
server.listen(PORT, () => {
  console.log(`Kitwosd API listening on http://localhost:${PORT}`);
  console.log(`Content store: MySQL (${contentStore.databaseName})`);
  console.log(`Admin login: ${process.env.ADMIN_EMAIL || 'kitwosditcenter@gmail.com'}`);
});
