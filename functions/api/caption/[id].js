// GET /api/caption/:id — 노션 글의 본문 앞부분을 글자만 돌려줍니다.
// 페이스북 자동 게시(make.com)가 사진 설명에 본문을 넣을 때 씁니다.
// 받은 글자가 그대로 페이스북에 올라가므로, 문제가 있으면 오류 문구 대신 빈 글을 돌려줍니다.
import { notion, pageToItem, blocksToText, excerpt } from '../../../lib/notion.js';

const MAX = 500;
const text = s => new Response(s, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

export async function onRequestGet({ env, params }) {
  const id = String(params.id || '').replace(/[^0-9a-f-]/gi, '');
  if (!id) return text('');
  try {
    const page = await notion(env, `pages/${id}`);
    const dbId = (page.parent?.database_id || '').replace(/-/g, '');
    if (!page.properties?.['게시']?.checkbox || dbId !== String(env.NOTION_DB || '').trim().replace(/-/g, '')) return text('');
    const { summary } = pageToItem(page);
    let body = '';
    try { body = blocksToText((await notion(env, `blocks/${id}/children?page_size=100`)).results); } catch (e) {}
    return text(excerpt(body || summary || '', MAX));
  } catch (e) {
    return text('');
  }
}
