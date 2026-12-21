import { requireAdmin } from '../middleware/requireAdmin.js';
import { announceNewEvent } from '../services/newsletterService.js';
import {
  readAllContent,
  readCollection,
  saveCollection,
} from '../services/contentStore.js';

const slug = (value) => decodeURIComponent(value || '');

export async function getPublicContent() {
  const content = await readAllContent();
  const { inbox, admissions, subscribers, ...publicContent } = content;
  return { status: 200, body: publicContent };
}

export async function getCollection(request, collection) {
  if (['inbox', 'admissions', 'subscribers'].includes(collection) && !requireAdmin(request)) return { status: 401, body: { error: 'Administrator login required.' } };
  const content = await readCollection(collection);
  return content === undefined
    ? { status: 404, body: { error: 'Content collection was not found.' } }
    : { status: 200, body: content };
}

export async function replaceCollection(request, collection, body) {
  if (!requireAdmin(request)) return { status: 401, body: { error: 'Administrator login required.' } };
  if (await readCollection(collection) === undefined) return { status: 404, body: { error: 'Content collection was not found.' } };
  if (body === null || typeof body !== 'object') return { status: 400, body: { error: 'A JSON object or list is required.' } };
  let payload = body;
  if (collection === 'subscribers' && Array.isArray(body)) {
    const current = await readCollection(collection);
    const currentById = new Map(current.map((item) => [String(item.id), item]));
    payload = body.map((item) => {
      const previous = currentById.get(String(item.id));
      return previous ? { ...item, email: previous.email } : item;
    });
  }
  const saved = await saveCollection(collection, payload);
  return { status: 200, body: saved };
}

export async function createItem(request, collection, body) {
  if (!requireAdmin(request)) return { status: 401, body: { error: 'Administrator login required.' } };
  const items = await readCollection(collection);
  if (!Array.isArray(items)) return { status: 400, body: { error: 'This collection does not support item creation.' } };
  if (collection === 'homeRibbon' && items.length >= 12) return { status: 400, body: { error: 'Homepage showcase is capped at 12 items.' } };
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { status: 400, body: { error: 'A JSON content item is required.' } };
  const itemToCreate = body.id
    ? body
    : { id: `${collection}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, ...body };
  if (items.some((item) => String(item.id) === String(itemToCreate.id))) return { status: 409, body: { error: 'An item with this id already exists.' } };
  const next = [...items, itemToCreate];
  const savedItems = await saveCollection(collection, next);
  const savedItem = savedItems.find((item) => String(item.id) === String(itemToCreate.id));
  if (collection === 'events') {
    announceNewEvent(savedItem).catch((error) => console.error('Could not announce the new event:', error.message));
  }
  return { status: 201, body: savedItem };
}

export async function updateItem(request, collection, itemId, body) {
  if (!requireAdmin(request)) return { status: 401, body: { error: 'Administrator login required.' } };
  const items = await readCollection(collection);
  if (!Array.isArray(items)) return { status: 400, body: { error: 'This collection does not support item editing.' } };
  const index = items.findIndex((item) => String(item.id) === slug(itemId));
  if (index < 0) return { status: 404, body: { error: 'Content item was not found.' } };
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { status: 400, body: { error: 'A JSON content item is required.' } };
  const itemToSave = collection === 'subscribers'
    ? { ...items[index], ...body, id: items[index].id, email: items[index].email }
    : body.id ? body : { id: itemId, ...body };
  const next = items.map((item, itemIndex) => itemIndex === index ? itemToSave : item);
  const savedItems = await saveCollection(collection, next);
  if (collection === 'events') {
    announceNewEvent(savedItems[index]).catch((error) => console.error('Could not announce the updated event:', error.message));
  }
  return { status: 200, body: savedItems[index] };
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
