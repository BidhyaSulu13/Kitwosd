import { requireAdmin } from '../middleware/requireAdmin.js';
import { announceNewEvent, announcePendingUpcomingEvents } from '../services/newsletterService.js';
import {
  appendNewsletterSubscriber,
  appendEventParticipant,
  readAllContent,
  readCollection,
  saveCollection,
  unsubscribeNewsletterSubscriber,
} from '../services/contentStore.js';

const slug = (value) => decodeURIComponent(value || '');

export async function getPublicContent() {
  const content = await readAllContent();
  const { inbox, admissions, subscribers, eventParticipants, ...publicContent } = content;
  return { status: 200, body: publicContent };
}

export async function getCollection(request, collection) {
  if (['inbox', 'admissions', 'subscribers', 'eventParticipants'].includes(collection) && !requireAdmin(request)) return { status: 401, body: { error: 'Administrator login required.' } };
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
  if (!requireAdmin(request)) return { status: 401, body: { error: 'Administrator login required.' } };
  const items = await readCollection(collection);
  if (!Array.isArray(items)) return { status: 400, body: { error: 'This collection does not support item deletion.' } };
  const next = items.filter((item) => String(item.id) !== slug(itemId));
  if (next.length === items.length) return { status: 404, body: { error: 'Content item was not found.' } };
  await saveCollection(collection, next);
  return { status: 200, body: { deleted: true } };
}

export async function createContactInquiry(body) {
  // Import here to keep the store lookup scoped to this handler.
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
  const { sendAdminNotificationEmail } = await import('../services/newsletterMailer.js');
  const isCourseEnquiry = /course|training|edu-kit|syllabus|mern|flutter|python|django|graphics|marketing/i.test(inquiry.service || '');
  sendAdminNotificationEmail({
    subject: isCourseEnquiry
      ? `New Course Enquiry: ${inquiry.service || inquiry.name}`
      : `New Contact Inquiry from ${inquiry.name}`,
    heading: isCourseEnquiry ? 'New Course Enquiry Received' : 'New Contact Inquiry Received',
    rows: [
      ['Name', inquiry.name],
      ['Email', inquiry.email],
      ['Phone', inquiry.phone],
      ['Topic / Course', inquiry.service],
      ['Message', inquiry.message],
      ['Attachment', inquiry.attachmentName],
    ],
  }).catch((error) => console.error('Could not send admin contact notification:', error.message));
  return { status: 201, body: { submitted: true, id: saved.id } };
}

export async function subscribeToNewsletter(body) {
  const email = String(body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320) {
    return { status: 400, body: { error: 'Enter a valid email address.' } };
  }
  await appendNewsletterSubscriber(email);
  try {
    // Catch up this new subscriber on events that are already upcoming.
    // Existing subscribers are skipped by the per-subscriber delivery log.
    await announcePendingUpcomingEvents();
  } catch (error) {
    console.error('Could not send upcoming event emails after newsletter signup:', error.message);
  }
  return { status: 201, body: { subscribed: true } };
}

export async function unsubscribeFromNewsletter(token) {
  const unsubscribed = await unsubscribeNewsletterSubscriber(token);
  const message = unsubscribed ? 'You have been unsubscribed from Kitwosd event updates.' : 'This unsubscribe link is invalid or has already been used.';
  return {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
    body: `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Newsletter preferences</title><body style="font:16px Arial,sans-serif;background:#f8fafc;color:#172554;padding:48px 20px"><main style="max-width:560px;margin:auto;background:white;border:1px solid #dbeafe;border-radius:20px;padding:32px"><h1 style="font-size:24px">Kitwosd newsletter</h1><p>${message}</p></main></body></html>`,
  };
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
    receiptImage: String(body?.receiptImage || '').trim(),
    submittedAt: String(body?.submittedAt || new Date().toISOString()),
  };
  if (!application.name || !application.phone || !application.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(application.email) || !application.courses.length || !application.shift || !application.mode) {
    return { status: 400, body: { error: 'Name, valid email, phone, course, shift, and mode are required.' } };
  }
  const { appendAdmission } = await import('../services/contentStore.js');
  const saved = await appendAdmission(application);
  const { sendAdminNotificationEmail } = await import('../services/newsletterMailer.js');
  sendAdminNotificationEmail({
    subject: `New Admission Application: ${application.name}`,
    heading: 'New Admission Application Submitted',
    rows: [
      ['Applicant Name', application.name],
      ['Phone', application.phone],
      ['Email', application.email],
      ['Courses', application.courses.join(', ')],
      ['Shift', application.shift],
      ['Mode', application.mode],
      ['Receipt File', application.receiptFileName],
    ],
  }).catch((error) => console.error('Could not send admin admission notification:', error.message));
  return { status: 201, body: { submitted: true, id: saved.id } };
}
