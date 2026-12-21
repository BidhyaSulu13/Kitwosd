import nodemailer from 'nodemailer';
import { fileURLToPath } from 'node:url';

let cachedTransport;
let localEnvLoaded = false;

function loadLocalEnv() {
  if (localEnvLoaded) return;
  localEnvLoaded = true;
  try {
    process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)));
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
}

function getTransport() {
  loadLocalEnv();
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER;
  // Google displays app passwords in groups separated by spaces; SMTP expects
  // the same 16 characters without those display separators.
  const password = String(process.env.SMTP_PASSWORD || '').replace(/\s+/g, '');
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

function renderEmailShell({ badge, heading, bodyHtml, ctaLabel, ctaHref, footerHtml = '' }) {
  return `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0f172a">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9;padding:32px 16px">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:18px;overflow:hidden">
          <tr>
            <td style="background:linear-gradient(135deg,#22409A 0%,#1B347F 100%);padding:26px 32px;color:#ffffff">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#bae6fd">${escapeHtml(badge)}</div>
              <div style="margin-top:6px;font-size:22px;font-weight:800;letter-spacing:-0.02em;line-height:1.25;color:#ffffff">${escapeHtml(heading)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px">
              ${bodyHtml}
              ${ctaLabel && ctaHref ? `<div style="margin-top:26px"><a href="${escapeHtml(ctaHref)}" style="display:inline-block;background:#22409A;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px">${escapeHtml(ctaLabel)}</a></div>` : ''}
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 32px;font-size:12px;color:#64748b;line-height:1.6">
              <div style="font-weight:700;color:#334155">Kitwosd IT Support Center &amp; Edu-Kit Hub</div>
              <div>Gwarko, Lalitpur, Nepal &middot; +977-9801095004</div>
              ${footerHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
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
  const summary = String(event.summary || event.description || '');
  const text = [
    reminder ? `A reminder that ${title} starts tomorrow.` : `A new event has been added: ${title}.`,
    summary,
    startDate ? `Start date: ${startDate}` : '',
    event.time ? `Time: ${event.time}` : '',
    event.location ? `Location: ${event.location}` : '',
    `View events: ${siteUrl}/events`,
    `Unsubscribe: ${unsubscribeUrl}`,
  ].filter(Boolean).join('\n\n');

  const metaRows = [
    ['Start Date', startDate],
    ['Time', event.time],
    ['Location', event.location],
  ]
    .filter(([, v]) => v && String(v).trim())
    .map(
      ([label, val]) =>
        `<tr><td style="padding:6px 14px 6px 0;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;white-space:nowrap">${escapeHtml(label)}</td><td style="padding:6px 0;font-size:14px;font-weight:600;color:#0f172a">${escapeHtml(val)}</td></tr>`
    )
    .join('');

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#334155">${reminder ? 'Friendly reminder that this upcoming Kitwosd event starts tomorrow:' : 'We just announced a new upcoming event at Kitwosd:'}</p>
    <div style="margin:16px 0;padding:18px 20px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px">
      <div style="font-size:18px;font-weight:800;color:#0f172a;margin-bottom:8px">${escapeHtml(title)}</div>
      ${summary ? `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569">${escapeHtml(summary)}</p>` : ''}
      ${metaRows ? `<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;border-top:1px solid #e2e8f0;padding-top:8px">${metaRows}</table>` : ''}
    </div>
  `;

  const html = renderEmailShell({
    badge: reminder ? 'Kitwosd · Event Reminder' : 'Kitwosd · New Event',
    heading: title,
    bodyHtml,
    ctaLabel: 'View Event Details',
    ctaHref: `${siteUrl}/events`,
    footerHtml: `<div style="margin-top:8px"><a href="${escapeHtml(unsubscribeUrl)}" style="color:#64748b;text-decoration:underline">Unsubscribe from event updates</a></div>`,
  });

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


export async function sendAdminNotificationEmail({ subject, heading, rows = [] }) {
  const transport = getTransport();
  if (!transport) return false;

  const recipient = process.env.ADMIN_NOTIFY_EMAIL || process.env.SMTP_USER || process.env.ADMIN_EMAIL;
  if (!recipient) return false;

  const sender = process.env.SMTP_FROM || process.env.SMTP_USER;
  const siteUrl = (process.env.PUBLIC_SITE_URL || process.env.FRONTEND_ORIGIN || 'http://localhost:5173').replace(/\/$/, '');
  const cleanRows = rows.filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '');

  const text = [
    heading,
    ...cleanRows.map(([label, val]) => `${label}: ${val}`),
    `Open Admin Panel: ${siteUrl}/admin`,
  ].join('\n\n');

  const tableRows = cleanRows
    .map(
      ([label, val]) =>
        `<tr><th style="text-align:left;padding:10px 14px 10px 0;color:#64748b;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;vertical-align:top;border-bottom:1px solid #e2e8f0;white-space:nowrap">${escapeHtml(label)}</th><td style="padding:10px 0;color:#0f172a;font-size:14px;line-height:1.55;border-bottom:1px solid #e2e8f0;white-space:pre-wrap">${escapeHtml(val)}</td></tr>`
    )
    .join('');

  const html = renderEmailShell({
    badge: 'Kitwosd · Admin Notification',
    heading,
    bodyHtml: `<table role="presentation" style="width:100%;border-collapse:collapse">${tableRows}</table>`,
    ctaLabel: 'Open Admin Panel',
    ctaHref: `${siteUrl}/admin`,
  });

  await transport.sendMail({
    from: sender,
    to: recipient,
    subject,
    text,
    html,
  });
  return true;
}

export async function sendParticipantDecisionEmail(participant) {
  const transport = getTransport();
  if (!transport) throw new Error('SMTP is not configured.');
  const accepted = participant.status === 'accepted';
  const heading = accepted ? 'Your event request is accepted' : 'Update on your event request';
  const message = accepted
    ? `Hello ${participant.name}, your request to attend ${participant.eventTitle} has been accepted. We look forward to welcoming you and your group of ${participant.participantCount} participant${participant.participantCount === 1 ? '' : 's'}. Please come to attend the event${participant.eventDate ? ` on ${participant.eventDate}` : ''}${participant.eventTime ? ` at ${participant.eventTime}` : ''}.`
    : `Hello ${participant.name}, we are sorry, but we cannot accept your request to attend ${participant.eventTitle} at this time.`;
  const sender = process.env.SMTP_FROM || process.env.SMTP_USER;
  const siteUrl = (process.env.PUBLIC_SITE_URL || process.env.FRONTEND_ORIGIN || 'http://localhost:5173').replace(/\/$/, '');
  try {
    await transport.sendMail({
      from: sender,
      to: participant.email,
      subject: `${participant.status === 'accepted' ? 'Accepted' : 'Not accepted'}: ${participant.eventTitle}`,
      text: `${heading}\n\n${message}\n\nKitwosd IT Support Center & Edu-Kit Hub`,
      html: renderEmailShell({ badge: 'Kitwosd Events', heading, bodyHtml: `<p style="margin:0;color:#334155;font-size:15px;line-height:1.7">${escapeHtml(message)}</p>`, ctaLabel: 'View Events', ctaHref: `${siteUrl}/events` }),
    });
  } catch (error) {
    if (error?.code === 'EAUTH' || error?.responseCode === 535) {
      throw Object.assign(new Error('Gmail rejected the SMTP login. Set SMTP_USER to the Gmail account and SMTP_PASSWORD to its current Google App Password in backend/.env, then restart the backend.'), { status: 503 });
    }
    throw error;
  }
}
