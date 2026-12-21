import { createContactInquiry } from '../controllers/contactController.js';

export async function handleContactRoute(request, url, body) {
  if (url.pathname !== '/api/contact') return null;
  if (request.method === 'POST') return createContactInquiry(body);
  return { status: 405, body: { error: 'Method not allowed.' } };
}
