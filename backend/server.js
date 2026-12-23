import express from 'express';
import cors from 'cors';

try {
  process.loadEnvFile?.();
} catch {
  // .env is optional when environment variables are provided by cPanel/host
}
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
import { requireAdmin } from './middleware/requireAdmin.js';
import { initializeContentStore } from './services/contentStore.js';
import { startEventReminderScheduler } from './services/newsletterService.js';
import { readUploadedImage, uploadedImageType } from './services/imageStorage.js';

const PORT = Number(process.env.PORT || 4000);
const secureCookies = process.env.NODE_ENV === 'production';

const envOrigins = String(process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((item) => item.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = [
  'https://kitwosd.com',
  'https://www.kitwosd.com',
  ...envOrigins,
];

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// CORS configuration
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

// Security headers on all responses
app.use((req, res, next) => {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(key, value);
  }
  next();
});

app.use(express.json({ limit: '70mb' }));

// JSON body parse / payload-too-large error handler
app.use((err, _req, res, next) => {
  if (!err) return next();
  if (err.type === 'entity.too.large' || err.status === 413) {
    return res.status(413).json({ error: 'That file is too large. Please upload a file under 50 MB.' });
  }
  if (err instanceof SyntaxError && err.status === 400) {
    return res.status(400).json({ error: 'Something went wrong with your request. Please refresh and try again.' });
  }
  return next(err);
});

function sendResult(res, result) {
  const status = result.status || 200;
  if (result.headers) {
    for (const [key, value] of Object.entries(result.headers)) {
      res.setHeader(key, value);
    }
  }
  if (typeof result.body === 'string') {
    res.status(status).send(result.body);
  } else {
    res.status(status).json(result.body ?? {});
  }
}

app.get('/api/health', (_req, res) => {
  res.status(200).json({ ok: true, service: 'kitwosd-backend' });
});

app.get('/api/uploads/:filename', async (req, res) => {
  try {
    const fileBuffer = await readUploadedImage(req.params.filename);
    if (!fileBuffer) {
      return res.status(404).json({ error: 'File not found.' });
    }
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
    res.setHeader('Content-Type', uploadedImageType(req.params.filename));
    res.setHeader('Content-Length', String(fileBuffer.length));
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.status(200).end(fileBuffer);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Could not read the uploaded file.' });
  }
});

app.get('/api/image-proxy', async (req, res) => {
  if (!requireAdmin(req)) {
    return res.status(401).json({ error: 'Please sign in as an administrator to continue.' });
  }
  const target = String(req.query.url || '');
  try {
    const parsed = new URL(target);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return res.status(400).json({ error: 'Invalid image URL.' });
    }
    const upstream = await fetch(parsed.toString(), { signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) {
      return res.status(502).json({ error: 'Could not load that image. Try uploading it directly instead.' });
    }
    const contentType = upstream.headers.get('content-type') || 'image/png';
    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Cache-Control', 'private, max-age=300');
    return res.status(200).end(buffer);
  } catch {
    return res.status(502).json({ error: 'Could not load that image. Try uploading it directly instead.' });
  }
});

// Existing API routes (auth, contact, admissions, newsletter, content)
app.use('/api', async (req, res) => {
  try {
    const url = new URL(req.originalUrl, `http://${req.headers.host || 'localhost'}`);
    const origin = String(req.headers.origin || '').replace(/\/+$/, '');
    const activeOrigin = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];

    const originCheck = verifyRequestOrigin(req, activeOrigin);
    if (originCheck) return sendResult(res, originCheck);

    const rateLimitResult = enforceRateLimits(req, url);
    if (rateLimitResult) return sendResult(res, rateLimitResult);

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const result =
      (await handleAuthRoute(req, url, body, secureCookies)) ||
      (await handleContactRoute(req, url, body)) ||
      (await handleAdmissionRoute(req, url, body)) ||
      (await handleNewsletterRoute(req, url, body)) ||
      (await handleContentRoute(req, url, body));

    return sendResult(res, result || { status: 404, body: { error: 'We could not find what you were looking for.' } });
  } catch (error) {
    if (!error.status) console.error(error);
    return res.status(error.status || 500).json({
      error: error.status ? error.message : 'Something went wrong on our end. Please try again in a moment.',
    });
  }
});

let server = null;

async function startServer() {
  const contentStore = await initializeContentStore();
  startEventReminderScheduler();

  server = app.listen(PORT, () => {
    console.log(`Kitwosd API listening on http://localhost:${PORT}`);
    console.log(`Content store: MySQL (${contentStore.databaseName})`);
    console.log(`Allowed origins: ${allowedOrigins.join(', ')}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start Kitwosd API:', error);
  process.exit(1);
});

const shutdown = () => {
  if (server) {
    server.close(() => process.exit(0));
  } else {
    process.exit(0);
  }
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
