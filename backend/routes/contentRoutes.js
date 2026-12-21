import {
<<<<<<< HEAD
=======
  createContactInquiry,
  createAdmissionApplication,
  createEventParticipant,
>>>>>>> bidhya
  createItem,
  deleteItem,
  getCollection,
  getPublicContent,
  replaceCollection,
  updateItem,
} from '../controllers/contentController.js';

export async function handleContentRoute(request, url, body) {
  const { method } = request;
  if (url.pathname === '/api/content' && method === 'GET') return getPublicContent();
<<<<<<< HEAD
=======
  if (url.pathname === '/api/contact' && method === 'POST') return createContactInquiry(body);
  if (url.pathname === '/api/admissions' && method === 'POST') return createAdmissionApplication(body);
  if (url.pathname === '/api/event-participants' && method === 'POST') return createEventParticipant(body);
  if (url.pathname === '/api/newsletter/subscribe' && method === 'POST') return subscribeToNewsletter(body);
  if (url.pathname === '/api/newsletter/unsubscribe' && method === 'GET') return unsubscribeFromNewsletter(url.searchParams.get('token'));
>>>>>>> bidhya
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] !== 'api' || parts[1] !== 'content' || !parts[2]) return null;
  const collection = decodeURIComponent(parts[2]);
  const itemId = parts[3];
  if (!itemId && method === 'GET') return getCollection(request, collection);
  if (!itemId && method === 'PUT') return replaceCollection(request, collection, body);
  if (!itemId && method === 'POST') return createItem(request, collection, body);
  if (itemId && method === 'PUT') return updateItem(request, collection, itemId, body);
  if (itemId && method === 'DELETE') return deleteItem(request, collection, itemId);
  return { status: 405, body: { error: 'Method not allowed.' } };
}
