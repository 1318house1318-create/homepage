// /api/qna — 홈페이지 Q&A 게시판 (노션 'Q&A 문의' 데이터베이스)
// GET  : 공개된 글 목록 (비밀글은 제목·내용을 숨김)
// POST : {action:'write', title, author, question, password, secret, website(스팸 함정)}
//        {action:'view', id, password}  → 비밀번호가 맞으면 질문·답변을 돌려줌
import { notion } from '../../lib/notion.js';

const QNA_DB = '43742c37dfe58198b3d9ee3aedca38a4';
const plain = rt => (rt || []).map(t => t.plain_text).join('');
const rich = s => [{ type: 'text', text: { content: String(s).slice(0, 1990) } }];
const out = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mask = n => { n = String(n || '').trim(); return n ? n[0] + '*'.repeat(Math.max(1, Math.min(n.length - 1, 3))) : '익명'; };

async function hash(pw, salt) {
  const data = new TextEncoder().encode(`${salt}:${pw}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function item(p, full) {
  const pr = p.properties || {};
  const secret = !!pr['비밀글']?.checkbox;
  const answer = plain(pr['답변']?.rich_text);
  const base = {
    id: p.id,
    title: plain(pr['제목']?.title),
    author: mask(plain(pr['작성자']?.rich_text)),
    date: (p.created_time || '').slice(0, 10),
    secret,
    answered: !!answer.trim()
  };
  if (!secret || full) Object.assign(base, { question: plain(pr['질문']?.rich_text), answer, answerDate: pr['답변일']?.date?.start || '' });
  return base;
}

export async function onRequestGet({ env }) {
  try {
    const r = await notion(env, `databases/${QNA_DB}/query`, {
      filter: { property: '공개', checkbox: { equals: true } },
      sorts: [{ timestamp: 'created_time', direction: 'descending' }],
      page_size: 100
    });
    return out({ items: r.results.map(p => item(p, false)) });
  } catch (e) {
    return out({ items: [], error: '목록을 불러오지 못했습니다.' }, 503);
  }
}

export async function onRequestPost({ env, request }) {
  let b;
  try { b = await request.json(); } catch (e) { return out({ error: '잘못된 요청입니다.' }, 400); }

  if (b.action === 'view') {
    try {
      const p = await notion(env, `pages/${String(b.id || '').replace(/[^0-9a-f-]/gi, '')}`);
      if (p.parent?.database_id?.replace(/-/g, '') !== QNA_DB || !p.properties['공개']?.checkbox) return out({ error: '글을 찾을 수 없습니다.' }, 404);
      const [salt, h] = plain(p.properties['비밀번호']?.rich_text).split(':');
      if (!salt || (await hash(String(b.password || ''), salt)) !== h) return out({ error: '비밀번호가 맞지 않습니다.' }, 403);
      return out({ item: item(p, true) });
    } catch (e) {
      return out({ error: '글을 불러오지 못했습니다.' }, 503);
    }
  }

  if (b.action === 'write') {
    if (b.website) return out({ ok: true }); // 스팸 프로그램만 채우는 숨은 칸
    const title = String(b.title || '').trim(), author = String(b.author || '').trim();
    const question = String(b.question || '').trim(), pw = String(b.password || '');
    if (!title || !author || !question) return out({ error: '제목, 이름, 내용을 모두 적어 주세요.' }, 400);
    if (!/^\d{4}$/.test(pw)) return out({ error: '비밀번호는 숫자 4자리로 적어 주세요.' }, 400);
    if (title.length > 80 || question.length > 1900 || author.length > 20) return out({ error: '글이 너무 깁니다.' }, 400);
    // 같은 곳에서 1분 안에 연달아 쓰는 것을 막습니다
    const ip = request.headers.get('cf-connecting-ip') || 'x';
    const key = new Request(`https://1318house-cache.internal/qna-rate/${encodeURIComponent(ip)}`);
    if (await caches.default.match(key)) return out({ error: '잠시 후 다시 시도해 주세요.' }, 429);
    const salt = crypto.randomUUID().slice(0, 8);
    try {
      await notion(env, 'pages', {
        parent: { database_id: QNA_DB },
        properties: {
          '제목': { title: rich(title) },
          '작성자': { rich_text: rich(author) },
          '질문': { rich_text: rich(question) },
          '비밀글': { checkbox: b.secret !== false },
          '공개': { checkbox: true },
          '비밀번호': { rich_text: rich(`${salt}:${await hash(pw, salt)}`) }
        }
      });
      await caches.default.put(key, new Response('1', { headers: { 'cache-control': 'public, s-maxage=60' } }));
      return out({ ok: true });
    } catch (e) {
      return out({ error: '글을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.', detail: String(e.message || e).slice(0, 300) }, 503);
    }
  }
  return out({ error: '잘못된 요청입니다.' }, 400);
}
