// 사진모음(행사별 비밀번호 사진첩) 공통 함수
// 노션 '홈페이지 관리 > 사진모음' 표를 읽습니다. 비밀번호는 이 서버 밖으로 절대 내보내지 않습니다.
import { notion } from './notion.js';

export const PHOTOS_DB = '44542c37dfe581a6a103fa3997dbdab0';
const MIN_PASSWORD = 6;
const HOURS = 6; // 한 번 비밀번호를 넣으면 볼 수 있는 시간
const IMAGE = /\.(jpe?g|png|gif|webp|avif|heic|heif)$/i;
const plain = rt => (rt || []).map(t => t.plain_text).join('');
const bare = id => String(id || '').replace(/-/g, '').toLowerCase();
export const cleanId = v => (/^[0-9a-f]{32}$/.test(bare(v)) ? bare(v) : '');
export const normalize = s => String(s || '').normalize('NFC').trim();

// 열려 있는 사진첩만 돌려줍니다. 게시 안 함, 비밀번호 없음·짧음, 닫는 날짜 지남이면 null.
export function readAlbum(page) {
  const pr = page.properties || {};
  const password = normalize(plain(pr['비밀번호']?.rich_text));
  if (page.archived || page.in_trash || bare(page.parent?.database_id) !== PHOTOS_DB) return null;
  if (!pr['게시']?.checkbox || [...password].length < MIN_PASSWORD) return null;
  const closes = pr['닫는 날짜']?.date?.end || pr['닫는 날짜']?.date?.start || '';
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  if (closes && closes.slice(0, 10) < today) return null;
  const f = pr['대표사진']?.files?.[0];
  return {
    id: bare(page.id), password, edited: page.last_edited_time,
    title: plain(pr['행사 이름']?.title) || '행사 사진',
    date: pr['날짜']?.date?.start || page.created_time?.slice(0, 10) || '',
    space: pr['공간']?.select?.name || '', closes: closes.slice(0, 10),
    cover: f ? f.file?.url || f.external?.url || '' : ''
  };
}

// 본문의 사진을 순서대로 모읍니다. 사진을 나란히 놓아 생긴 단이나 접은 글 안도 찾습니다.
async function readPhotos(env, id, budget = { n: 40 }, depth = 0) {
  const out = [];
  let cursor;
  do {
    if (budget.n-- <= 0) break;
    const r = await notion(env, `blocks/${id}/children?page_size=100${cursor ? `&start_cursor=${cursor}` : ''}`);
    for (const b of r.results) {
      const v = b[b.type] || {};
      const url = v.file?.url || '';
      if (url && (b.type === 'image' || (b.type === 'file' && IMAGE.test(new URL(url).pathname)))) out.push({ id: bare(b.id), url });
      else if (b.has_children && depth < 3 && !/^child_/.test(b.type)) out.push(...await readPhotos(env, b.id, budget, depth + 1));
    }
    cursor = r.has_more ? r.next_cursor : undefined;
  } while (cursor);
  return out;
}

const enc = new TextEncoder();
async function hmac(env, text) {
  const secret = String(env.NOTION_TOKEN || '').trim();
  if (!secret) throw new Error('no secret');
  const key = await crypto.subtle.importKey('raw', enc.encode(`photos-v1:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
  return [...sig].map(b => b.toString(16).padStart(2, '0')).join('');
}
// 두 값의 서명을 끝까지 비교해, 걸린 시간으로 비밀번호를 짐작하지 못하게 합니다.
export async function same(env, a, b) {
  const [x, y] = await Promise.all([hmac(env, `cmp:${a}`), hmac(env, `cmp:${b}`)]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}

// 서버 안에서만 쓰는 짧은 저장소. 주소에 비밀 서명을 넣어 밖에서 짐작해 열 수 없습니다.
async function memo(env, name, ttl, make) {
  const key = new Request(`https://www.1318house.org/__photos/${await hmac(env, `memo:${name}`)}`);
  const hit = await caches.default.match(key);
  if (hit) return hit.json();
  const v = await make();
  await caches.default.put(key, new Response(JSON.stringify(v), { headers: { 'cache-control': `public, s-maxage=${ttl}` } }));
  return v;
}

export async function getAlbum(env, id) {
  const page = await memo(env, `page:${id}`, 60, async () => {
    try { return await notion(env, `pages/${id}`); } catch (e) {
      if (/^Notion (400|404)/.test(e.message)) return {};
      throw e;
    }
  });
  return readAlbum(page);
}
export const getPhotos = (env, album) => memo(env, `photos:${album.id}:${album.edited}`, 240, () => readPhotos(env, album.id));
export const countPhotos = (env, album) => memo(env, `count:${album.id}:${album.edited}`, 3600, async () => (await getPhotos(env, album)).length);

// 비밀번호를 맞힌 브라우저에 주는 열람표. 사진첩·비밀번호·시간에 묶여 있어 비밀번호를 바꾸면 바로 무효가 됩니다.
export async function makePass(env, album) {
  const exp = Date.now() + HOURS * 3600e3;
  const v = `${exp}.${await hmac(env, `pass:${album.id}:${exp}:${album.password}`)}`;
  return `ph_${album.id}=${v}; Path=/api/photos/${album.id}; Max-Age=${HOURS * 3600}; HttpOnly; Secure; SameSite=Lax`;
}
export async function hasPass(env, request, album) {
  const m = (request.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)ph_${album.id}=(\\d+)\\.([0-9a-f]{64})(?:;|$)`));
  if (!m || Number(m[1]) < Date.now()) return false;
  return same(env, m[2], await hmac(env, `pass:${album.id}:${m[1]}:${album.password}`));
}

// 틀린 횟수 제한(10분): 한 사람이 한 사진첩에 10번, 주소를 바꿔 가며 시도해도 사진첩마다 모두 합쳐 100번까지
async function tryKeys(env, request, id) {
  const ip = request.headers.get('cf-connecting-ip') || '';
  return Promise.all([`try:${id}:${ip}`, `tryall:${id}`].map(async n => new Request(`https://www.1318house.org/__photos/${await hmac(env, n)}`)));
}
export async function tries(env, request, id) {
  const keys = await tryKeys(env, request, id);
  const [mine, all] = await Promise.all(keys.map(async k => { const r = await caches.default.match(k); return r ? Number(await r.text()) || 0 : 0; }));
  return { mine, all, blocked: mine >= 10 || all >= 100 };
}
export async function addTry(env, request, id, n) {
  const keys = await tryKeys(env, request, id);
  await Promise.all([n.mine + 1, n.all + 1].map((v, i) => caches.default.put(keys[i], new Response(String(v), { headers: { 'cache-control': 'public, s-maxage=600' } }))));
}
export const reply = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex', ...headers }
});
