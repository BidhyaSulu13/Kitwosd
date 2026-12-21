import {
  subscribeToNewsletter,
  unsubscribeFromNewsletter,
} from '../controllers/newsletterController.js';

export async function handleNewsletterRoute(request, url, body) {
  if (url.pathname === '/api/newsletter/subscribe') {
    return request.method === 'POST'
      ? subscribeToNewsletter(body)
      : { status: 405, body: { error: 'Method not allowed.' } };
  }
  if (url.pathname === '/api/newsletter/unsubscribe') {
    return request.method === 'GET'
      ? unsubscribeFromNewsletter(url.searchParams.get('token'))
      : { status: 405, body: { error: 'Method not allowed.' } };
  }
  return null;
}
