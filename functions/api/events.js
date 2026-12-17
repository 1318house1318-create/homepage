// GET /api/events — 노션 '일정' 데이터베이스에서 '게시'에 체크된 일정을 돌려줍니다.
// 지난 두 달 ~ 앞으로의 일정 (달력에서 앞뒤 달로 넘겨 볼 수 있게)
import { notion } from '../../lib/notion.js';

const EVENTS_DB = '43942c37dfe581509f5afc221b05f343';
const plain = rt => (rt || []).map(t => t.plain_text).join('');


export async function onRequest({ env, request }) {
  const from = new Date(Date.now() + 9 * 3600e3 - 62 * 86400e3).toISOString().slice(0, 10);
  try {
    const items = [];
    let cursor;
    do {
      const r = await notion(env, `databases/${EVENTS_DB}/query`, {
        filter: { and: [{ property: '게시', checkbox: { equals: true } }, { property: '날짜', date: { on_or_after: from } }] },
        sorts: [{ property: '날짜', direction: 'ascending' }],
        page_size: 100,
        ...(cursor ? { start_cursor: cursor } : {})
      });
      for (const p of r.results) {
        const pr = p.properties || {};
        const dt = pr['날짜']?.date;
        if (!dt?.start) continue;
        const time = dt.start.length > 10 ? dt.start.slice(11, 16) : '';
        items.push({
          d: dt.start.slice(0, 10),
          end: dt.end ? dt.end.slice(0, 10) : '',
          time,
          t: plain(pr['일정']?.title),
          sp: pr['공간']?.select?.name || '',
          post: (pr['관련 글']?.relation || [])[0]?.id || ''
        });
      }
      cursor = r.has_more ? r.next_cursor : undefined;
    } while (cursor && items.length < 500);
    return new Response(JSON.stringify({ items }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' } });
  } catch (e) {
    return new Response(JSON.stringify({ items: [], error: String(e.message || e) }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=30' } });
  }
}
