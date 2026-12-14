import { requireAdmin } from '../middleware/requireAdmin.js';
import { readAllContent, readCollection, saveCollection } from '../services/contentStore.js';

const slug = (value) => decodeURIComponent(value || '');

export async function getPublicContent() {
  const content = await readAllContent();
  const { inbox, admissions, ...publicContent } = content;
  return { status: 200, body: publicContent };
}

export async function getCollection(request, collection) {
  if (['inbox', 'admissions'].includes(collection) && !requireAdmin(request)) return { status: 401, body: { error: 'Administrator login required.' } };
  const content = await readCollection(collection);
  return content === undefined
    ? { status: 404, body: { error: 'Content collection was not found.' } }
    : { status: 200, body: content };
}

export async function replaceCollection(request, collection, body) {
  if (!requireAdmin(request)) return { status: 401, body: { error: 'Administrator login required.' } };
  if (await readCollection(collection) === undefined) return { status: 404, body: { error: 'Content collection was not found.' } };
  if (body === null || typeof body !== 'object') return { status: 400, body: { error: 'A JSON object or list is required.' } };
  await saveCollection(collection, body);
  return { status: 200, body };
}

export async function createItem(request, collection, body) {
  if (!requireAdmin(request)) return { status: 401, body: { error: 'Administrator login required.' } };
  const items = await readCollection(collection);
  if (!Array.isArray(items)) return { status: 400, body: { error: 'This collection does not support item creation.' } };
  if (!body || typeof body !== 'object' || Array.isArray(body) || !body.id) return { status: 400, body: { error: 'Each item needs a unique id.' } };
  if (items.some((item) => String(item.id) === String(body.id))) return { status: 409, body: { error: 'An item with this id already exists.' } };
  const next = [...items, body];
  await saveCollection(collection, next);
  return { status: 201, body };
}

export async function updateItem(request, collection, itemId, body) {
  if (!requireAdmin(request)) return { status: 401, body: { error: 'Administrator login required.' } };
  const items = await readCollection(collection);
  if (!Array.isArray(items)) return { status: 400, body: { error: 'This collection does not support item editing.' } };
  const index = items.findIndex((item) => String(item.id) === slug(itemId));
  if (index < 0) return { status: 404, body: { error: 'Content item was not found.' } };
  if (!body || typeof body !== 'object' || Array.isArray(body) || !body.id) return { status: 400, body: { error: 'A JSON content item with an id is required.' } };
  const next = items.map((item, itemIndex) => itemIndex === index ? body : item);
  await saveCollection(collection, next);
  return { status: 200, body };
}

export async function deleteItem(request, collection, itemId) {
  if (!requireAdmin(request)) return { status: 401, body: { error: 'Administrator login required.' } };
  const items = await readCollection(collection);
  if (!Array.isArray(items)) return { status: 400, body: { error: 'This collection does not support item deletion.' } };
  const next = items.filter((item) => String(item.id) !== slug(itemId));
  if (next.length === items.length) return { status: 404, body: { error: 'Content item was not found.' } };
  await saveCollection(collection, next);
  return { status: 200, body: { deleted: true } };
}

export async function createContactInquiry(body) {
  // Loaded lazily to keep request validation close to the route handler.
  const { appendInboxItem } = await import('../services/contentStore.js');
  const inquiry = {
    name: String(body?.name || '').trim(),
    email: String(body?.email || '').trim(),
    phone: String(body?.phone || '').trim(),
    service: String(body?.service || '').trim(),
    message: String(body?.message || '').trim(),
    attachmentName: String(body?.attachmentName || '').trim(),
  };
  if (!inquiry.name || !inquiry.email || !inquiry.message) return { status: 400, body: { error: 'Name, email, and message are required.' } };
  if (inquiry.message.length > 10000) return { status: 413, body: { error: 'Message is too long.' } };
  const saved = await appendInboxItem(inquiry);
  return { status: 201, body: { submitted: true, id: saved.id } };
}

export async function createAdmissionApplication(body) {
  const application = {
    name: String(body?.name || '').trim(),
    phone: String(body?.phone || '').trim(),
    email: String(body?.email || '').trim(),
    courses: Array.isArray(body?.courses) ? body.courses.map((item) => String(item)) : [],
    shift: String(body?.shift || '').trim(),
    mode: String(body?.mode || '').trim(),
    receiptFormat: String(body?.receiptFormat || '').trim(),
    receiptFileName: String(body?.receiptFileName || '').trim(),
    receiptFileSize: Number(body?.receiptFileSize || 0),
    submittedAt: String(body?.submittedAt || new Date().toISOString()),
  };
  if (!application.name || !application.phone || !application.courses.length || !application.shift || !application.mode) {
    return { status: 400, body: { error: 'Name, phone, course, shift, and mode are required.' } };
  }
  const { appendAdmission } = await import('../services/contentStore.js');
  const saved = await appendAdmission(application);
  return { status: 201, body: { submitted: true, id: saved.id } };
}
