// GET /api/cover/:id — 노션 글의 대표사진을 이미지 그대로 돌려줍니다.
// 페이스북 자동 게시(make.com)가 사진을 가져갈 때 씁니다.
// 노션에 직접 올린 사진은 주소가 1시간 뒤 만료되므로, 요청 때마다 새 주소로 받아 전달합니다.
import { notion, pageToItem } from '../../../lib/notion.js';

export async function onRequestGet({ env, params, request }) {
  const raw = String(params.id || '');
  const id = raw.replace(/\.jpg$/i, '').replace(/[^0-9a-f-]/gi, '');
  // 인스타그램은 JPG만 받으므로 /api/cover/글ID.jpg 로 부르면 JPG로 바꿔서 돌려줍니다.
  if (/\.jpg$/i.test(raw)) {
    const src = new URL(`/api/cover/${id}`, request.url).href;
    // 인스타그램 비율(세로 4:5 ~ 가로 1.91:1)을 벗어나면 가운데를 기준으로 잘라 맞춥니다.
    const base = `https://wsrv.nl/?url=${encodeURIComponent(src)}`;
    let fit = '&w=1440&we';
    try {
      const info = await (await fetch(`${base}&output=json`)).json();
      const ratio = info.width / info.height;
      if (ratio < 0.8) fit = '&w=1080&h=1350&fit=cover&a=attention';
      else if (ratio > 1.91) fit = '&w=1440&h=754&fit=cover&a=attention';
    } catch (e) {}
    const r = await fetch(`${base}&output=jpg&q=88${fit}`);
    if (!r.ok) return new Response('convert error ' + r.status + ' ' + (await r.text()).slice(0, 200), { status: 502 });
    return new Response(r.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=300' } });
  }
  if (!id) return new Response('no id', { status: 400 });
  try {
    const page = await notion(env, `pages/${id}`);
    const dbId = (page.parent?.database_id || '').replace(/-/g, '');
    if (!page.properties?.['게시']?.checkbox || dbId !== String(env.NOTION_DB || '').trim().replace(/-/g, '')) {
      return new Response('not found', { status: 404 });
    }
    const { cover } = pageToItem(page);
    if (!cover) return new Response('no cover', { status: 404 });
    const img = await fetch(cover);
    if (!img.ok) return new Response('image error', { status: 502 });
    return new Response(img.body, {
      headers: {
        'content-type': img.headers.get('content-type') || 'image/jpeg',
        'cache-control': 'public, max-age=300',
      },
    });
  } catch (e) {
    return new Response('not found', { status: 404 });
  }
}
