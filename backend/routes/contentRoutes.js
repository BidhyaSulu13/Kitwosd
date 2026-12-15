import {
  createContactInquiry,
  createAdmissionApplication,
  createItem,
  deleteItem,
  getCollection,
  getPublicContent,
  replaceCollection,
  updateItem,
} from '../controllers/contentController.js';

export async function handleContentRoute(request, url, body) {
  const { method } = request;
  if (url.pathname === '/api/content' && method === 'GET') return getPublicContent();
  if (url.pathname === '/api/reels/facebook' && method === 'GET') {
    const pageUrl = 'https://www.facebook.com/edukittraining';
    const fbToken = process.env.FB_PAGE_ACCESS_TOKEN;
    if (!fbToken) return { status: 200, body: { ok: false, pageUrl, posts: [] } };
    try {
      const fbRes = await fetch(
        `https://graph.facebook.com/v19.0/edukittraining/posts?fields=id,message,full_picture,permalink_url,created_time&limit=6&access_token=${encodeURIComponent(fbToken)}`
      );
      if (!fbRes.ok) return { status: 200, body: { ok: false, pageUrl, posts: [] } };
      const fbJson = await fbRes.json();
      const posts = (fbJson?.data || []).map((p) => ({
        id: `fb-${p.id}`,
        title: p.message?.split('\n')?.[0]?.slice(0, 80) || 'Edu-Kit Training Center',
        image: p.full_picture || '',
        url: p.permalink_url || pageUrl,
      }));
      return { status: 200, body: { ok: true, pageUrl, posts } };
    } catch {
      return { status: 200, body: { ok: false, pageUrl, posts: [] } };
    }
  }
  if (url.pathname === '/api/reels/instagram' && method === 'GET') {
    const profileUrl = 'https://www.instagram.com/edukit.educationalhub/';
    const igToken = process.env.IG_ACCESS_TOKEN;
    try {
      if (igToken) {
        const graphRes = await fetch(
          `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink&access_token=${encodeURIComponent(igToken)}`
        );
        if (graphRes.ok) {
          const graphJson = await graphRes.json();
          const reels = (graphJson?.data || [])
            .filter((m) => m.media_type === 'VIDEO' || m.media_url)
            .slice(0, 15)
            .map((m) => ({
              id: `ig-${m.id}`,
              title: m.caption?.split('\n')?.[0]?.slice(0, 80) || 'Edukit Educational Hub Reel',
              description: m.caption || '',
              platform: 'Instagram · @edukit.educationalhub',
              cover: m.thumbnail_url || '',
              videoUrl: m.media_url || m.permalink || profileUrl,
            }));
          return { status: 200, body: { ok: true, profileUrl, reels } };
        }
      }
      const res = await fetch(
        'https://www.instagram.com/api/v1/users/web_profile_info/?username=edukit.educationalhub',
        {
          headers: {
            'x-ig-app-id': '936619743392459',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            Accept: 'application/json',
          },
        }
      );
      if (!res.ok) return { status: 200, body: { ok: false, profileUrl, reels: [] } };
      const json = await res.json();
      const edges = json?.data?.user?.edge_owner_to_timeline_media?.edges || [];
      const reels = edges
        .map((edge) => edge?.node)
        .filter(Boolean)
        .slice(0, 12)
        .map((node) => ({
          id: `ig-${node.id || node.shortcode}`,
          title:
            node.edge_media_to_caption?.edges?.[0]?.node?.text?.split('\n')?.[0]?.slice(0, 80) ||
            'Edukit Educational Hub Reel',
          description: node.edge_media_to_caption?.edges?.[0]?.node?.text || '',
          platform: 'Instagram · @edukit.educationalhub',
          cover: node.thumbnail_src || node.display_url || '',
          videoUrl: node.shortcode
            ? `https://www.instagram.com/reel/${node.shortcode}/`
            : profileUrl,
        }));
      return { status: 200, body: { ok: true, profileUrl, reels } };
    } catch {
      return { status: 200, body: { ok: false, profileUrl, reels: [] } };
    }
  }
  if (url.pathname === '/api/contact' && method === 'POST') return createContactInquiry(body);
  if (url.pathname === '/api/admissions' && method === 'POST') return createAdmissionApplication(body);
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] !== 'api' || parts[1] !== 'content' || !parts[2]) return null;
  const collection = decodeURIComponent(parts[2]);
  const itemId = parts[3];
  if (!itemId && method === 'GET') return getCollection(request, collection);
  if (!itemId && method === 'PUT') return replaceCollection(request, collection, body);
  if (!itemId && method === 'POST') return createItem(request, collection, body);
  if (itemId && method === 'PUT') return updateItem(request, collection, itemId, body);
  if (itemId && method === 'DELETE') return deleteItem(request, collection, itemId);
  return { status: 405, body: { error: 'Method not allowed.' } };
}
