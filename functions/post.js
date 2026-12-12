// /post?id=... — 글 화면에 글마다 제목·요약·대표사진 미리보기 정보(og 태그)를 넣습니다.
// 페이스북·카카오톡·인스타그램에 링크를 올렸을 때 사진과 제목이 제대로 보이게 하기 위함입니다.
import { notion, pageToItem } from '../lib/notion.js';

const escAttr = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

async function lookup(env, request, id) {
  if (!id) return null;
  if (id.startsWith('cl-')) {
    const r = await env.ASSETS.fetch(new URL(`/data/archive/posts/${encodeURIComponent(id)}.json`, request.url));
    if (!r.ok) return null;
    const p = await r.json();
    const text = String(p.html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    return { title: p.title, summary: text.slice(0, 110), cover: p.cover };
  }
  const clean = id.replace(/[^0-9a-f-]/gi, '');
  const page = await notion(env, `pages/${clean}`);
  if (!page.properties?.['게시']?.checkbox) return null;
  return pageToItem(page);
}

export async function onRequestGet(context) {
  const { request, env, next } = context;
  const res = await next();
  const id = new URL(request.url).searchParams.get('id');
  let p = null;
  try { p = await lookup(env, request, id); } catch (e) { p = null; }
  if (!p || !(res.headers.get('content-type') || '').includes('text/html')) return res;
  const title = `${p.title} | 1318상상발전소`;
  const tags = [
    ['og:type', 'article'],
    ['og:site_name', '사단법인 1318상상발전소'],
    ['og:title', p.title],
    ['og:description', p.summary || '사단법인 1318상상발전소 소식'],
    ['og:url', request.url],
    // 노션 사진 주소는 1시간 뒤 만료되므로, 노션 글은 늘 살아 있는 /api/cover/글ID 주소를 씁니다.
    ...(p.cover ? [['og:image', id.startsWith('cl-') ? new URL(p.cover, request.url).href : new URL(`/api/cover/${id.replace(/[^0-9a-f-]/gi, '')}`, request.url).href],
                   ['og:image:width', '1200'], ['og:image:height', '630']] : [])
  ];
  const meta = tags.map(([k, v]) => `<meta property="${k}" content="${escAttr(v)}">`).join('') +
    `<meta name="description" content="${escAttr(p.summary || '')}">` +
    `<meta name="twitter:card" content="${p.cover ? 'summary_large_image' : 'summary'}">`;
  return new HTMLRewriter()
    .on('title', { element(el) { el.setInnerContent(title); } })
    .on('head', { element(el) { el.append(meta, { html: true }); } })
    .transform(res);
}
