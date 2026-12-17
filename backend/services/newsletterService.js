import {
  hasNewsletterNotification,
  readActiveNewsletterSubscribers,
  readCollection,
  recordNewsletterNotification,
} from './contentStore.js';
import { sendEventEmail } from './newsletterMailer.js';

const REMINDER_TIMEZONE = process.env.EVENT_REMINDER_TIMEZONE || 'Asia/Kathmandu';

function localDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: REMINDER_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function tomorrowDateKey() {
  const [year, month, day] = localDateKey().split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

async function notifySubscribers(event, notificationType) {
  if (!event?.id) return;
  const subscribers = await readActiveNewsletterSubscribers();
  let sentCount = 0;
  let failedCount = 0;
  for (const subscriber of subscribers) {
    if (await hasNewsletterNotification(subscriber.id, event.id, notificationType)) continue;
    try {
      const sent = await sendEventEmail(subscriber, event, notificationType);
      if (sent) {
        await recordNewsletterNotification(subscriber.id, event.id, notificationType);
        sentCount += 1;
      } else {
        failedCount += 1;
      }
    } catch (error) {
      failedCount += 1;
      console.error(`Newsletter email failed for event ${event.id} and subscriber ${subscriber.id}:`, error.message);
    }
  }
  if (sentCount || failedCount) {
    console.info(`Newsletter ${notificationType} for event ${event.id}: ${sentCount} sent, ${failedCount} failed.`);
  }
}

export async function announceNewEvent(event) {
  if (!isUpcoming(event)) return;
  await notifySubscribers(event, 'new_event');
}

function eventDateKey(event) {
  const value = String(event?.startDate || event?.date || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
}

function isUpcoming(event) {
  const date = eventDateKey(event);
  return date && date > localDateKey();
}

export async function announcePendingUpcomingEvents() {
  const events = await readCollection('events');
  const today = localDateKey();
  for (const event of events || []) {
    if (isUpcoming(event) && eventDateKey(event) > today) await notifySubscribers(event, 'new_event');
  }
}

export async function sendTomorrowEventReminders() {
  const events = await readCollection('events');
  const tomorrow = tomorrowDateKey();
  for (const event of events || []) {
    if (eventDateKey(event) === tomorrow) await notifySubscribers(event, 'event_reminder');
  }
}

export function startEventReminderScheduler() {
  const run = async () => {
    try {
      await announcePendingUpcomingEvents();
      await sendTomorrowEventReminders();
    } catch (error) {
      console.error('Could not send newsletter event emails:', error.message);
    }
  };
  const initialRun = setTimeout(run, 20_000);
  const interval = setInterval(run, 5 * 60 * 1000);
  initialRun.unref?.();
  interval.unref?.();
}
