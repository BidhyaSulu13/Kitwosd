import nodemailer from 'nodemailer';

let cachedTransport;

function getTransport() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  if (!host || !user || !password) return null;
  if (!cachedTransport) {
    cachedTransport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass: password },
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 30_000,
    });
  }
  return cachedTransport;
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export async function sendEventEmail(subscriber, event, kind) {
  const transport = getTransport();
  if (!transport) return false;

  const sender = process.env.SMTP_FROM || process.env.SMTP_USER;
  const siteUrl = (process.env.PUBLIC_SITE_URL || process.env.FRONTEND_ORIGIN || 'http://localhost:5173').replace(/\/$/, '');
  const unsubscribeUrl = `${siteUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(subscriber.unsubscribeToken)}`;
  const title = String(event.title || 'Kitwosd event');
  const startDate = String(event.startDate || event.date || '');
  const reminder = kind === 'event_reminder';
  const subject = reminder ? `Tomorrow: ${title}` : `New Kitwosd event: ${title}`;
  const text = [
    reminder ? `A reminder that ${title} starts tomorrow.` : `A new event has been added: ${title}.`,
    event.summary || event.description || '',
    startDate ? `Start date: ${startDate}` : '',
    event.time ? `Time: ${event.time}` : '',
    event.location ? `Location: ${event.location}` : '',
    `View events: ${siteUrl}/events`,
    `Unsubscribe: ${unsubscribeUrl}`,
  ].filter(Boolean).join('\n\n');
  const html = `<main style="font:16px Arial,sans-serif;color:#172554;line-height:1.6"><h1>${reminder ? 'Event reminder' : 'New event from Kitwosd'}</h1><h2>${escapeHtml(title)}</h2><p>${escapeHtml(event.summary || event.description || '')}</p><p>${startDate ? `Start date: ${escapeHtml(startDate)}<br>` : ''}${event.time ? `Time: ${escapeHtml(event.time)}<br>` : ''}${event.location ? `Location: ${escapeHtml(event.location)}` : ''}</p><p><a href="${escapeHtml(siteUrl)}/events">View events</a></p><hr><p style="font-size:12px;color:#64748b"><a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe from event updates</a></p></main>`;

  const result = await transport.sendMail({
    from: sender,
    to: subscriber.email,
    subject,
    text,
    html,
    headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>` },
  });
  const recipient = String(subscriber.email || '').toLowerCase();
  const accepted = (result.accepted || []).some((address) => {
    const value = typeof address === 'string' ? address : address?.address;
    return String(value || '').toLowerCase() === recipient;
  });
  if (!accepted) throw new Error('SMTP did not accept the subscriber address.');
  return true;
}
