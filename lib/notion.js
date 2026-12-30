// 노션 API 공통 함수 (Cloudflare Pages Functions)
// 필요한 환경변수: NOTION_TOKEN (노션 연결 토큰), NOTION_DB (소식 데이터베이스 ID)

const NOTION_VERSION = '2022-06-28';

export async function notion(env, path, body) {
  const r = await fetch(`https://api.notion.com/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${String(env.NOTION_TOKEN || "").trim()}`,
      'Notion-Version': NOTION_VERSION,
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!r.ok) throw new Error(`Notion ${r.status}: ${await r.text()}`);
  return r.json();
}

const plain = rt => (rt || []).map(t => t.plain_text).join('');

export function pageToItem(p) {
  const pr = p.properties || {};
  const files = pr['대표사진']?.files || [];
  const f = files[0];
  const fileUrl = f ? (f.file?.url || f.external?.url) : null;
  const cover = fileUrl || p.cover?.external?.url || p.cover?.file?.url || null;
  return {
    id: p.id,
    title: plain(pr['제목']?.title),
    date: pr['게시일']?.date?.start || p.created_time?.slice(0, 10),
    tags: (pr['꼬리표']?.multi_select || []).map(o => o.name),
    noSlide: !!pr['슬라이드 제외']?.checkbox,
    video: pr['영상 링크']?.url || '',
    summary: plain(pr['요약']?.rich_text),
    cover,
    source: pr['원본 주소']?.url || null
  };
}

// 대표사진이 비어 있을 때 쓸 본문 첫 사진의 주소. 노션에 올린 사진 주소는 1시간 뒤 만료되므로 화면에는 /api/cover/글ID 로 내보냅니다.
export function firstImage(blocks) {
  for (const b of blocks || []) {
    const url = b.type === 'image' && (b.image?.file?.url || b.image?.external?.url);
    if (url) return url;
  }
  return null;
}
export const coverPath = id => `/api/cover/${id}`;
export async function findFirstImage(env, id) {
  return firstImage((await notion(env, `blocks/${id}/children?page_size=50`)).results);
}

const escapeHtml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function richText(rt) {
  return (rt || []).map(t => {
    let s = escapeHtml(t.plain_text).replace(/\n/g, '<br>');
    const a = t.annotations || {};
    if (a.bold) s = `<strong>${s}</strong>`;
    if (a.italic) s = `<em>${s}</em>`;
    if (a.strikethrough) s = `<s>${s}</s>`;
    if (a.underline) s = `<u>${s}</u>`;
    const href = t.href;
    if (href && /^https?:/.test(href)) s = `<a href="${escapeHtml(href)}">${s}</a>`;
    return s;
  }).join('');
}

function youtubeId(url) {
  const m = String(url || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export function blocksToHtml(blocks) {
  let html = '';
  let list = null;
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const b of blocks) {
    const t = b.type;
    const v = b[t] || {};
    if (t === 'bulleted_list_item' || t === 'numbered_list_item') {
      const tag = t === 'bulleted_list_item' ? 'ul' : 'ol';
      if (list !== tag) { close(); html += `<${tag}>`; list = tag; }
      html += `<li>${richText(v.rich_text)}</li>`;
      continue;
    }
    close();
    switch (t) {
      case 'paragraph': {
        const inner = richText(v.rich_text);
        if (inner) html += `<p>${inner}</p>`;
        break;
      }
      case 'heading_1':
      case 'heading_2': html += `<h2>${richText(v.rich_text)}</h2>`; break;
      case 'heading_3': html += `<h3>${richText(v.rich_text)}</h3>`; break;
      case 'quote':
      case 'callout': html += `<blockquote>${richText(v.rich_text)}</blockquote>`; break;
      case 'divider': html += '<hr>'; break;
      case 'image': {
        // 노션에 올린 사진 주소는 1시간 뒤 만료되므로, 다른 곳에 복사해도 계속 보이도록 /api/file/블록ID 고정 주소를 씁니다.
        const src = v.external?.url || (v.file?.url ? `/api/file/${b.id}` : null);
        if (src) html += `<img src="${escapeHtml(src)}" alt="${escapeHtml(plain(v.caption) || '활동 사진')}" loading="lazy">`;
        break;
      }
      case 'video':
      case 'embed':
      case 'bookmark': {
        const url = v.external?.url || v.url;
        const id = youtubeId(url);
        if (id) html += `<div class="video"><div class="frame"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="유튜브 영상" allowfullscreen></iframe></div></div>`;
        else if (url) html += `<p><a href="${escapeHtml(url)}">${escapeHtml(url)}</a></p>`;
        break;
      }
      case 'file':
      case 'pdf':
      case 'audio': {
        // 노션에 올린 파일은 주소가 1시간 뒤 만료되므로 /api/file/블록ID 를 거쳐 새 주소로 내려받게 합니다.
        const ext = v.external?.url;
        let name = v.name || plain(v.caption) || '';
        if (!name) { try { name = decodeURIComponent(new URL(ext || v.file?.url).pathname.split('/').pop()); } catch (e) { name = '첨부파일'; } }
        const href = ext || `/api/file/${b.id}`;
        html += `<p class="attach"><a href="${escapeHtml(href)}" target="_blank" rel="noopener">📎 ${escapeHtml(name)}</a></p>`;
        break;
      }
      default: break;
    }
  }
  close();
  return html;
}

// 본문에서 글자만 뽑습니다 (사진·영상·파일은 빼고, 문단마다 줄을 바꿈). 페이스북 글에 넣을 때 씁니다.
export function blocksToText(blocks) {
  const lines = [];
  let num = 0;
  for (const b of blocks) {
    const text = plain(b[b.type]?.rich_text).trim();
    num = b.type === 'numbered_list_item' ? num + 1 : 0;
    if (!text) continue;
    if (b.type === 'bulleted_list_item') lines.push(`- ${text}`);
    else if (b.type === 'numbered_list_item') lines.push(`${num}. ${text}`);
    else lines.push(text);
  }
  return lines.join('\n');
}

// 글자 수에 맞춰 자르되, 되도록 줄이나 문장이 끝나는 곳에서 자릅니다.
export function excerpt(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf('\n'), ...['. ', '! ', '? ', '.\n', '!\n', '?\n'].map(m => cut.lastIndexOf(m) + 1));
  return `${(end > max * 0.5 ? cut.slice(0, end) : cut).trim()}…`;
}

export function json(data, maxAge = 300) {
  return new Response(JSON.stringify(data), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': `public, max-age=60, s-maxage=${maxAge}`
    }
  });
}

// 짧은 시간 동안 결과를 저장해 노션 호출을 줄입니다.
export async function cached(request, ttl, make) {
  const cache = caches.default;
  const key = new Request(new URL(request.url).toString(), { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = await make();
  if (res.ok) {
    const copy = new Response(res.clone().body, res);
    copy.headers.set('cache-control', `public, max-age=60, s-maxage=${res.headers.get('x-short-cache') ? 120 : ttl}`);
    await cache.put(key, copy);
  }
  return res;
}
