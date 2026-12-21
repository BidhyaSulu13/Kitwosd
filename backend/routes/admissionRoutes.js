import { createAdmissionApplication } from '../controllers/admissionController.js';

export async function handleAdmissionRoute(request, url, body) {
  if (url.pathname !== '/api/admissions') return null;
  if (request.method === 'POST') return createAdmissionApplication(body);
  return { status: 405, body: { error: 'Method not allowed.' } };
}
