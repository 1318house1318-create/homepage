// /post?id=... — 글 화면에 글마다 제목·요약·대표사진 미리보기 정보(og 태그)와 본문을 미리 넣습니다.
// 카카오톡·페이스북 링크 미리보기와, 네이버·구글이 본문까지 읽게 하기 위함입니다.
import { excerpt } from '../lib/notion.js';
import { onRequestGet as getPost } from './api/post/[id].js';

const escAttr = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'" };
const toText = html => String(html || '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (m, k) => ENT[k]).replace(/\s+/g, ' ').trim();
// 미리 넣는 본문에서는 스크립트를 뺍니다.
const safe = html => String(html || '').replace(/<script\b[\s\S]*?(<\/script>|$)/gi, '').replace(/<!--[\s\S]*?(-->|$)/g, '');

async function lookup(env, request, id) {
  if (!id) return null;
  let r;
  if (id.startsWith('cl-')) r = await env.ASSETS.fetch(new URL(`/data/archive/posts/${encodeURIComponent(id)}.json`, request.url));
  else {
    // 글 화면과 같은 기능을 써서, 게시된 소식 글만 나오게 합니다.
    const clean = id.replace(/[^0-9a-f-]/gi, '');
    r = await getPost({ env, params: { id: clean }, request: new Request(new URL(`/api/post/${clean}`, request.url)) });
  }
  if (!r.ok) return null;
  const p = await r.json();
  if (!p || !p.title) return null;
  const space = (p.tags || []).find(t => /^(청카|딩가동|내일더하기)/.test(t));
  const summary = p.summary || excerpt(toText(p.html), 150) || `${p.title} · 중랑구 청소년공간 ${space || '1318상상발전소'} 소식`;
  return { ...p, summary };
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
    `<link rel="canonical" href="https://www.1318house.org/post?id=${encodeURIComponent(id)}">` +
    `<meta name="twitter:card" content="${p.cover ? 'summary_large_image' : 'summary'}">`;
  const info = JSON.stringify({ title: p.title, date: p.date, tags: p.tags || [] });
  const [y, m, d] = String(p.date || '').slice(0, 10).split('-').map(Number);
  const article = `<h1 style="margin-top:20px">${escAttr(p.title)}</h1><div class="meta">${d ? `${y}. ${m}. ${d}.` : ''}</div><div class="body">${safe(p.html)}</div>`;
  return new HTMLRewriter()
    .on('title', { element(el) { el.setInnerContent(title); } })
    .on('head', { element(el) { el.append(meta, { html: true }); } })
    .on('article[data-post]', { element(el) { el.setAttribute('data-ready', escAttr(info)); el.setInnerContent(article, { html: true }); } })
    .transform(res);
}
