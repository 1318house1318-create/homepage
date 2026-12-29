// GET /api/photos/사진첩ID/사진ID — 비밀번호를 넣은 브라우저에만 사진을 보냅니다. ?dl=1 이면 내려받기.
import { cleanId, getAlbum, getPhotos, hasPass, reply } from '../../../../lib/photos.js';

const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', heic: 'image/heic', heif: 'image/heif' };

export async function onRequestGet({ env, params, request }) {
  try {
    const id = cleanId(params.album);
    const a = id && await getAlbum(env, id);
    if (!a) return reply({ error: 'none' }, 404);
    if (!await hasPass(env, request, a)) return reply({ error: 'locked' }, 403);
    const list = await getPhotos(env, a);
    const i = list.findIndex(p => p.id === cleanId(params.photo));
    if (i < 0) return reply({ error: 'none' }, 404);
    const img = await fetch(list[i].url);
    if (!img.ok) return reply({ error: 'load' }, 502);
    const ext = (new URL(list[i].url).pathname.match(/\.(\w+)$/)?.[1] || '').toLowerCase();
    const sent = (img.headers.get('content-type') || '').split(';')[0];
    const type = TYPES[ext] || (Object.values(TYPES).includes(sent) ? sent : '');
    if (!type) return reply({ error: 'type' }, 415);
    const name = `${a.title.replace(/[\\/:*?"<>|\r\n]/g, ' ').trim()}_${String(i + 1).padStart(2, '0')}.${TYPES[ext] ? ext : type.slice(6).replace('jpeg', 'jpg')}`;
    const h = new Headers({
      'content-type': type, 'cache-control': 'private, max-age=1800', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex',
      'content-disposition': `${new URL(request.url).searchParams.has('dl') ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16))}`
    });
    if (img.headers.get('content-length')) h.set('content-length', img.headers.get('content-length'));
    return new Response(img.body, { headers: h });
  } catch (e) { return reply({ error: 'load' }, 502); }
}
