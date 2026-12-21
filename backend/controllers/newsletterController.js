import {
  appendNewsletterSubscriber,
  unsubscribeNewsletterSubscriber,
} from '../services/contentStore.js';
import { announcePendingUpcomingEvents } from '../services/newsletterService.js';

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
  const message = unsubscribed
    ? 'You have been unsubscribed from Kitwosd event updates.'
    : 'This unsubscribe link is invalid or has already been used.';

  return {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
    body: `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Newsletter preferences</title><body style="font:16px Arial,sans-serif;background:#f8fafc;color:#172554;padding:48px 20px"><main style="max-width:560px;margin:auto;background:white;border:1px solid #dbeafe;border-radius:20px;padding:32px"><h1 style="font-size:24px">Kitwosd newsletter</h1><p>${message}</p></main></body></html>`,
  };
}
