// /api/photos/사진첩ID
// GET  — 이미 비밀번호를 넣은 브라우저면 사진 목록, 아니면 잠김 표시
// POST {password} — 비밀번호 확인 후 6시간짜리 열람표를 줍니다.
import { cleanId, getAlbum, getPhotos, hasPass, makePass, normalize, same, tries, addTry, reply } from '../../../../lib/photos.js';

const LIMIT = 10;
const info = a => ({ id: a.id, title: a.title, date: a.date.slice(0, 10), space: a.space, closes: a.closes });
const open = async (env, a, headers) => reply({ ...info(a), photos: (await getPhotos(env, a)).map(p => p.id) }, 200, headers);

export async function onRequestGet({ env, params, request }) {
  try {
    const id = cleanId(params.album);
    const a = id && await getAlbum(env, id);
    if (!a) return reply({ error: 'none' }, 404);
    return await hasPass(env, request, a) ? await open(env, a) : reply({ ...info(a), locked: true });
  } catch (e) { return reply({ error: 'load' }, 502); }
}

export async function onRequestPost({ env, params, request }) {
  try {
    const id = cleanId(params.album);
    if (!id) return reply({ error: 'none' }, 404);
    const n = await tries(env, request, id);
    if (n >= LIMIT) return reply({ error: 'wait' }, 429);
    const a = await getAlbum(env, id);
    if (!a) return reply({ error: 'none' }, 404);
    const body = await request.json().catch(() => ({}));
    const given = normalize(body?.password).slice(0, 100);
    if (!given || !await same(env, given, a.password)) {
      await addTry(env, request, id, n + 1);
      return reply({ error: 'wrong' }, 403);
    }
    return await open(env, a, { 'set-cookie': await makePass(env, a) });
  } catch (e) { return reply({ error: 'load' }, 502); }
}
