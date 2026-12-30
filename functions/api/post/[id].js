// GET /api/post/:id — 노션 글 하나의 본문을 HTML로 돌려줍니다.
import { notion, pageToItem, firstImage, coverPath, blocksToHtml, json, cached } from '../../../lib/notion.js';

export async function onRequestGet({ env, params, request }) {
  const id = String(params.id || '').replace(/[^0-9a-f-]/gi, '');
  if (!id) return json({ error: 'no id' }, 30);
  return cached(request, 300, async () => {
    try {
      const page = await notion(env, `pages/${id}`);
      const item = pageToItem(page);
      // 게시 체크가 안 된 글이나 다른 데이터베이스의 글은 보여주지 않습니다.
      const dbId = (page.parent?.database_id || '').replace(/-/g, '');
      if (!page.properties?.['게시']?.checkbox || dbId !== String(env.NOTION_DB).replace(/-/g, '')) {
        return new Response('not found', { status: 404 });
      }
      const blocks = [];
      let cursor;
      do {
        const r = await notion(env, `blocks/${id}/children?page_size=100${cursor ? `&start_cursor=${cursor}` : ''}`);
        blocks.push(...r.results);
        cursor = r.has_more ? r.next_cursor : undefined;
      } while (cursor);
      if (!item.cover && firstImage(blocks)) item.cover = coverPath(item.id);
      return json({ ...item, html: blocksToHtml(blocks) });
    } catch (e) {
      return new Response('not found', { status: 404 });
    }
  });
}
