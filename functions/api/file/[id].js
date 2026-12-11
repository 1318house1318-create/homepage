// GET /api/file/:blockId — 노션 글에 붙인 첨부파일을 내려받습니다.
// 게시된 글의 파일만 열어 주고, 매번 새로 받은 주소로 보냅니다.
import { notion } from '../../../lib/notion.js';

export async function onRequestGet({ env, params }) {
  const id = String(params.id || '').replace(/[^0-9a-f-]/gi, '');
  if (!id) return new Response('no id', { status: 400 });
  try {
    const block = await notion(env, `blocks/${id}`);
    const v = block[block.type] || {};
    const url = v.file?.url || v.external?.url;
    const pageId = block.parent?.page_id;
    if (!url || !pageId) return new Response('not found', { status: 404 });
    const page = await notion(env, `pages/${pageId}`);
    const dbId = (page.parent?.database_id || '').replace(/-/g, '');
    if (!page.properties?.['게시']?.checkbox || dbId !== String(env.NOTION_DB || '').trim().replace(/-/g, '')) {
      return new Response('not found', { status: 404 });
    }
    return Response.redirect(url, 302);
  } catch (e) {
    return new Response('not found', { status: 404 });
  }
}
