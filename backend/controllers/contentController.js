import { requireAdmin } from '../middleware/requireAdmin.js';
import { announceNewEvent } from '../services/newsletterService.js';
import {
  appendEventParticipant,
  readAllContent,
  readCollection,
  saveCollection,
} from '../services/contentStore.js';

const slug = (value) => decodeURIComponent(value || '');

export async function getPublicContent() {
  const content = await readAllContent();
  const { inbox, admissions, subscribers, eventParticipants, ...publicContent } = content;
  return { status: 200, body: publicContent };
}

export async function getCollection(request, collection) {
  if (['inbox', 'admissions', 'subscribers', 'eventParticipants'].includes(collection) && !requireAdmin(request)) return { status: 401, body: { error: 'Please sign in as an administrator to continue.' } };
  const content = await readCollection(collection);
  return content === undefined
    ? { status: 404, body: { error: 'This section could not be found.' } }
    : { status: 200, body: content };
}

export async function replaceCollection(request, collection, body) {
  if (!requireAdmin(request)) return { status: 401, body: { error: 'Please sign in as an administrator to continue.' } };
  if (await readCollection(collection) === undefined) return { status: 404, body: { error: 'This section could not be found.' } };
  if (body === null || typeof body !== 'object') return { status: 400, body: { error: 'Please fill in the form details and try again.' } };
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
  if (!requireAdmin(request)) return { status: 401, body: { error: 'Please sign in as an administrator to continue.' } };
  const items = await readCollection(collection);
  if (!Array.isArray(items)) return { status: 400, body: { error: 'New items cannot be added to this section.' } };
  if (collection === 'homeRibbon' && items.length >= 12) return { status: 400, body: { error: 'Homepage showcase can hold at most 12 items.' } };
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { status: 400, body: { error: 'Please fill in the item details and try again.' } };
  const itemToCreate = body.id
    ? body
    : { id: `${collection}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, ...body };
  if (items.some((item) => String(item.id) === String(itemToCreate.id))) return { status: 409, body: { error: 'An item with that ID already exists. Please use a different ID.' } };
  const next = [...items, itemToCreate];
  const savedItems = await saveCollection(collection, next);
  const savedItem = savedItems.find((item) => String(item.id) === String(itemToCreate.id));
  if (collection === 'events') {
    announceNewEvent(savedItem).catch((error) => console.error('Could not announce the new event:', error.message));
  }
  return { status: 201, body: savedItem };
}

export async function updateItem(request, collection, itemId, body) {
  if (!requireAdmin(request)) return { status: 401, body: { error: 'Please sign in as an administrator to continue.' } };
  const items = await readCollection(collection);
  if (!Array.isArray(items)) return { status: 400, body: { error: 'Items in this section cannot be edited individually.' } };
  const index = items.findIndex((item) => String(item.id) === slug(itemId));
  if (index < 0) return { status: 404, body: { error: 'That item could not be found — it may have already been removed.' } };
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { status: 400, body: { error: 'Please fill in the item details and try again.' } };
  const itemToSave = collection === 'eventParticipants'
    ? { ...items[index], status: ['pending', 'accepted', 'rejected'].includes(body.status) ? body.status : items[index].status }
    : collection === 'subscribers'
    ? { ...items[index], ...body, id: items[index].id, email: items[index].email }
    : body.id ? body : { id: itemId, ...body };
  const next = items.map((item, itemIndex) => itemIndex === index ? itemToSave : item);
  const savedItems = await saveCollection(collection, next);
  if (collection === 'events') {
    announceNewEvent(savedItems[index]).catch((error) => console.error('Could not announce the updated event:', error.message));
  }
  if (collection === 'eventParticipants' && ['accepted', 'rejected'].includes(body.status)) {
    const participant = savedItems[index];
    const { sendParticipantDecisionEmail } = await import('../services/newsletterMailer.js');
    await sendParticipantDecisionEmail(participant);
  }
  return { status: 200, body: savedItems[index] };
}

export async function createEventParticipant(body) {
  const participant = {
    name: String(body?.name || '').trim(),
    email: String(body?.email || '').trim().toLowerCase(),
    phone: String(body?.phone || '').trim(),
    eventId: String(body?.eventId || '').trim(),
    participantCount: Number(body?.participantCount || 1),
    message: String(body?.message || '').trim(),
  };
  if (!participant.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(participant.email) || !/^\+977(?:97|98)\d{8}$/.test(participant.phone) || !participant.eventId || !Number.isInteger(participant.participantCount) || participant.participantCount < 1 || participant.participantCount > 100) {
    return { status: 400, body: { error: 'Enter your name, a valid email, a Nepal mobile number (+977 followed by 10 digits starting with 97 or 98), event, and participant count from 1 to 100.' } };
  }
  if (participant.message.length > 3000) return { status: 413, body: { error: 'Your message is too long.' } };
  const events = await readCollection('events');
  const event = (events || []).find((item) => String(item.id) === participant.eventId);
  if (!event) return { status: 400, body: { error: 'Please select a current event.' } };
  participant.eventTitle = String(event.title || 'Event');
  participant.eventDate = String(event.date || event.startDate || '');
  participant.eventTime = String(event.time || '');
  const saved = await appendEventParticipant(participant);
  const { sendAdminNotificationEmail } = await import('../services/newsletterMailer.js');
  sendAdminNotificationEmail({
    subject: `New Event Participation Request: ${saved.eventTitle}`,
    heading: 'New Event Participation Request',
    rows: [['Name', saved.name], ['Email', saved.email], ['Phone', saved.phone], ['Event', saved.eventTitle], ['Participants', saved.participantCount], ['Message', saved.message]],
  }).catch((error) => console.error('Could not send event participation notification:', error.message));
  return { status: 201, body: { submitted: true, id: saved.id } };
}

export async function deleteItem(request, collection, itemId) {
  if (!requireAdmin(request)) return { status: 401, body: { error: 'Please sign in as an administrator to continue.' } };
  const items = await readCollection(collection);
  if (!Array.isArray(items)) return { status: 400, body: { error: 'Items in this section cannot be deleted.' } };
  const next = items.filter((item) => String(item.id) !== slug(itemId));
  if (next.length === items.length) return { status: 404, body: { error: 'That item could not be found — it may have already been removed.' } };
  await saveCollection(collection, next);
  return { status: 200, body: { deleted: true } };
}
