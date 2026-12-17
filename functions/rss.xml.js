// GET /rss.xml — 네이버 서치어드바이저 등에 제출하는 새 글 목록(RSS). 최근 글 30개.
import { notion, pageToItem } from '../lib/notion.js';

export async function onRequestGet({ env, request }) {
  const base = 'https://www.1318house.org';
  let items = [];
  try {
    const r = await notion(env, `databases/${String(env.NOTION_DB || '').trim()}/query`, {
      filter: { property: '게시', checkbox: { equals: true } },
      sorts: [{ property: '게시일', direction: 'descending' }],
      page_size: 30
    });
    items = r.results.map(pageToItem);
  } catch (e) {}
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const day = d => { try { return new Date(d).toUTCString(); } catch (e) { return ''; } };
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>사단법인 1318상상발전소 소식</title>
<link>${base}/</link>
<description>청소년의 꿈, 성장, 행복에 함께하는 사단법인 1318상상발전소의 소식</description>
<language>ko</language>
${items.map(it => `<item><title>${esc(it.title)}</title><link>${base}/post?id=${it.id}</link><guid>${base}/post?id=${it.id}</guid>${it.date ? `<pubDate>${day(it.date)}</pubDate>` : ''}<description>${esc(it.summary)}</description></item>`).join('\n')}
</channel></rss>`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=1800' } });
}
