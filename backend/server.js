import { createServer } from 'node:http';
import { handleAuthRoute } from './routes/authRoutes.js';
import { handleContactRoute } from './routes/contactRoutes.js';
import { handleAdmissionRoute } from './routes/admissionRoutes.js';
import { handleNewsletterRoute } from './routes/newsletterRoutes.js';
import { handleContentRoute } from './routes/contentRoutes.js';
import {
  SECURITY_HEADERS,
  enforceRateLimits,
  verifyRequestOrigin,
} from './middleware/security.js';
import { initializeContentStore } from './services/contentStore.js';
import { startEventReminderScheduler } from './services/newsletterService.js';
import { readUploadedImage, uploadedImageType } from './services/imageStorage.js';
import { requireAdmin } from './middleware/requireAdmin.js';

const PORT = Number(process.env.PORT || 4000);
const allowedOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const MAX_BODY_BYTES = 70 * 1024 * 1024;
const secureCookies = process.env.NODE_ENV === 'production';

function send(response, result) {
  response.writeHead(result.status || 200, {
    ...SECURITY_HEADERS,
    ...result.headers,
  });
  response.end(typeof result.body === 'string' ? result.body : JSON.stringify(result.body ?? {}));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    let tooLarge = false;
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      if (!tooLarge) chunks.push(chunk);
    });
    request.on('end', () => {
      if (tooLarge) return reject(Object.assign(new Error('That file is too large. Please upload a file under 50 MB.'), { status: 413 }));
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Something went wrong with your request. Please refresh and try again.'), { status: 400 }));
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
  const uploadedImagePath = url.pathname.match(/^\/api\/uploads\/([^/]+)$/);
  if (request.method === 'GET' && uploadedImagePath) {
    try {
      const image = await readUploadedImage(uploadedImagePath[1]);
      if (!image) {
        send(response, { status: 404, body: { error: 'Image not found.' } });
        return;
      }
      response.writeHead(200, {
        ...SECURITY_HEADERS,
        'X-Frame-Options': 'SAMEORIGIN',
        'Content-Security-Policy': "frame-ancestors 'self'",
        'Content-Type': uploadedImageType(uploadedImagePath[1]),
        'Content-Length': String(image.length),
        'Cache-Control': 'public, max-age=31536000, immutable',
      });
      response.end(image);
    } catch (error) {
      send(response, { status: 500, body: { error: 'Could not read the uploaded image.' } });
      console.error(error);
    }
    return;
  }
  if (url.pathname === '/api/health') {
    send(response, { status: 200, body: { ok: true, service: 'kitwosd-backend' } });
    return;
  }
  if (request.method === 'GET' && url.pathname === '/api/image-proxy') {
    if (!requireAdmin(request)) {
      send(response, { status: 401, body: { error: 'Administrator login required.' } });
      return;
    }
    const target = url.searchParams.get('url') || '';
    try {
      const parsed = new URL(target);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        send(response, { status: 400, body: { error: 'Invalid image URL.' } });
        return;
      }
      const upstream = await fetch(parsed.toString(), { signal: AbortSignal.timeout(8000) });
      if (!upstream.ok) {
        send(response, { status: 502, body: { error: 'Could not load that image. Try uploading it directly instead.' } });
        return;
      }
      const contentType = upstream.headers.get('content-type') || 'image/png';
      const buffer = Buffer.from(await upstream.arrayBuffer());
      response.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': contentType,
        'Content-Length': String(buffer.length),
        'Cache-Control': 'private, max-age=300',
      });
      response.end(buffer);
    } catch {
      send(response, { status: 502, body: { error: 'Could not load that image. Try uploading it directly instead.' } });
    }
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
      || await handleContactRoute(request, url, body)
      || await handleAdmissionRoute(request, url, body)
      || await handleNewsletterRoute(request, url, body)
      || await handleContentRoute(request, url, body);
    send(response, result || { status: 404, body: { error: 'We could not find what you were looking for.' } });
  } catch (error) {
    send(response, { status: error.status || 500, body: { error: error.status ? error.message : 'Something went wrong on our end. Please try again in a moment.' } });
    if (!error.status) console.error(error);
  }
});

const contentStore = await initializeContentStore();
startEventReminderScheduler();
server.listen(PORT, () => {
  console.log(`Kitwosd API listening on http://localhost:${PORT}`);
  console.log(`Content store: MySQL (${contentStore.databaseName})`);
  console.log(`Admin login: ${process.env.ADMIN_EMAIL || 'kitwosditcenter@gmail.com'}`);
});
