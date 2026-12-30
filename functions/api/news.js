// GET /api/news — 노션 '소식'에서 '게시'에 체크된 글을 최신순으로 돌려줍니다.
import { notion, pageToItem, findFirstImage, coverPath, json, cached } from '../../lib/notion.js';

export async function onRequestGet({ env, request }) {
  return cached(request, 60, async () => {
    try {
      const items = [];
      let cursor;
      do {
        const r = await notion(env, `databases/${String(env.NOTION_DB || '').trim()}/query`, {
          filter: { property: '게시', checkbox: { equals: true } },
          sorts: [{ property: '게시일', direction: 'descending' }],
          page_size: 100,
          start_cursor: cursor
        });
        items.push(...r.results.map(pageToItem));
        cursor = r.has_more ? r.next_cursor : undefined;
      } while (cursor && items.length < 1000);
      // 대표사진이 비어 있으면 본문 첫 사진을 씁니다 (최근 글 10개까지, 못 찾으면 비워 둠).
      await Promise.all(items.filter(p => !p.cover).slice(0, 10).map(async p => {
        try { if (await findFirstImage(env, p.id)) p.cover = coverPath(p.id); } catch (e) {}
      }));
      return json({ items });
    } catch (e) {
      return json({ items: [], error: String(e.message || e) }, 30);
    }
  });
}
