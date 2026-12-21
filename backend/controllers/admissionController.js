import { appendAdmission } from '../services/contentStore.js';
import { sendAdminNotificationEmail } from '../services/newsletterMailer.js';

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

  const saved = await appendAdmission(application);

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
