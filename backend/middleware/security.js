const rateBuckets = new Map();

const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
let lastCleanup = Date.now();

function cleanupBuckets(now) {
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;
  for (const [key, entry] of rateBuckets.entries()) {
    if (entry.resetAt <= now) {
      rateBuckets.delete(key);
    }
  }
}

export function getClientIp(request) {
  const forwarded = request.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return request.socket?.remoteAddress || 'unknown';
}

export function checkRateLimit(request, { keyPrefix, maxRequests, windowMs }) {
  const now = Date.now();
  cleanupBuckets(now);

  const ip = getClientIp(request);
  const key = `${keyPrefix}:${ip}`;
  const current = rateBuckets.get(key);

  if (!current || current.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  current.count += 1;
  if (current.count > maxRequests) {
    const retryAfter = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    return {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
      body: { error: 'Too many requests. Please try again later.' },
    };
  }

  return null;
}

export function enforceRateLimits(request, url) {
  if (request.method === 'POST' && url.pathname === '/api/auth/login') {
    return checkRateLimit(request, {
      keyPrefix: 'login',
      maxRequests: 10,
      windowMs: 15 * 60 * 1000,
    });
  }

  if (
    request.method === 'POST' &&
    (url.pathname === '/api/contact' || url.pathname === '/api/admissions' || url.pathname === '/api/newsletter/subscribe')
  ) {
    return checkRateLimit(request, {
      keyPrefix: 'public-form',
      maxRequests: 20,
      windowMs: 15 * 60 * 1000,
    });
  }

  return checkRateLimit(request, {
    keyPrefix: 'api',
    maxRequests: 200,
    windowMs: 60 * 1000,
  });
}

export function verifyRequestOrigin(request, allowedOrigin) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
    return null;
  }
  const origin = request.headers.origin;
  if (origin && origin !== allowedOrigin) {
    return {
      status: 403,
      body: { error: 'This request was blocked for security reasons. Please refresh the page and try again.' },
    };
  }
  return null;
}

export const SECURITY_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Resource-Policy': 'same-site',
};
