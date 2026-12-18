// GET /sitemap.xml — 검색엔진(네이버·구글)이 홈페이지 글을 찾을 수 있게 목록을 만들어 줍니다.
import { notion, pageToItem } from '../lib/notion.js';

const PAGES = ['', 'about.html', 'history.html', 'org.html', 'naeil.html', 'chungka.html', 'ding2.html', 'ding4.html', 'programs.html', 'research.html', 'news.html', 'support.html', 'qna.html'];

export async function onRequestGet({ env, request }) {
  const base = new URL(request.url).origin;
  const urls = PAGES.map(p => ({ loc: `${base}/${p}` }));
  try {
    let cursor;
    do {
      const r = await notion(env, `databases/${String(env.NOTION_DB || '').trim()}/query`, {
        filter: { property: '게시', checkbox: { equals: true } }, page_size: 100, ...(cursor ? { start_cursor: cursor } : {})
      });
      for (const pg of r.results) { const it = pageToItem(pg); urls.push({ loc: `${base}/post?id=${it.id}`, lastmod: it.date }); }
      cursor = r.has_more ? r.next_cursor : undefined;
    } while (cursor);
  } catch (e) {}
  try {
    const res = await env.ASSETS.fetch(new URL('/data/archive/index.json', request.url));
    const d = await res.json();
    for (const p of (Array.isArray(d) ? d : d.items || [])) {
      if ((p.tags || []).includes('보관')) continue;
      urls.push({ loc: `${base}/post?id=${p.id}`, lastmod: p.date });
    }
  } catch (e) {}
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${esc(String(u.lastmod).slice(0, 10))}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
