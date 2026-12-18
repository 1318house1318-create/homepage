// GET /api/stats — 노션 '활동 실적' 데이터베이스(홈페이지 관리 안)의 숫자를 돌려줍니다.
// 법인소개 '숫자로 보는 1318상상발전소' 칸이 이 값을 읽어 그립니다. '게시'에 체크한 것만, '순서' 순으로.
import { notion } from '../../lib/notion.js';

const STATS_DB = '43a42c37dfe581259abff5229c17141d';
const plain = rt => (rt || []).map(t => t.plain_text).join('').trim();

export async function onRequest({ env }) {
  try {
    const r = await notion(env, `databases/${STATS_DB}/query`, {
      filter: { property: '게시', checkbox: { equals: true } },
      sorts: [{ property: '순서', direction: 'ascending' }],
      page_size: 20
    });
    const items = r.results.map(p => {
      const pr = p.properties || {};
      return { t: plain(pr['항목']?.title), n: plain(pr['숫자']?.rich_text), u: plain(pr['단위']?.rich_text), pre: plain(pr['앞말']?.rich_text), d: plain(pr['설명']?.rich_text) };
    }).filter(x => x.t && x.n);
    return new Response(JSON.stringify({ items }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60' } });
  } catch (e) {
    return new Response(JSON.stringify({ items: [], error: String(e.message || e) }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=30' } });
  }
}
