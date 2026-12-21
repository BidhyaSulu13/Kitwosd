import { appendInboxItem } from '../services/contentStore.js';
import { sendAdminNotificationEmail } from '../services/newsletterMailer.js';

export async function createContactInquiry(body) {
  const inquiry = {
    name: String(body?.name || '').trim(),
    email: String(body?.email || '').trim(),
    phone: String(body?.phone || '').trim(),
    service: String(body?.service || '').trim(),
    message: String(body?.message || '').trim(),
    attachmentName: String(body?.attachmentName || '').trim(),
  };

  if (!inquiry.name || !inquiry.email || !inquiry.message) {
    return { status: 400, body: { error: 'Name, email, and message are required.' } };
  }
  if (inquiry.message.length > 10000) {
    return { status: 413, body: { error: 'Message is too long.' } };
  }

  const saved = await appendInboxItem(inquiry);
  const isCourseEnquiry = /^course\s*enquiry\b/i.test(inquiry.service || '');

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
