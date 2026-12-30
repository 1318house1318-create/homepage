// GET /api/cover/:id — 노션 글의 대표사진을 이미지 그대로 돌려줍니다.
// 페이스북 자동 게시(make.com)가 사진을 가져갈 때 씁니다.
// 노션에 직접 올린 사진은 주소가 1시간 뒤 만료되므로, 요청 때마다 새 주소로 받아 전달합니다.
import { notion, pageToItem, findFirstImage } from '../../../lib/notion.js';

export async function onRequestGet({ env, params, request }) {
  const raw = String(params.id || '');
  const id = raw.replace(/\.jpg$/i, '').replace(/[^0-9a-f-]/gi, '');
  // 인스타그램은 JPG만 받으므로 /api/cover/글ID.jpg 로 부르면 JPG로 바꿔서 돌려줍니다.
  if (/\.jpg$/i.test(raw)) {
    // wsrv.nl 이 Cloudflare 서버에서 오는 요청을 막으므로(오류 1106), 크기만 여기서 읽고
    // 변환은 wsrv.nl 주소로 넘겨서(302) 받는 쪽(인스타그램)이 직접 가져가게 합니다.
    const src = new URL(`/api/cover/${id}`, request.url).href;
    let fit = '&w=1440&we';
    try {
      const r = await fetch(src, { headers: { Range: 'bytes=0-131071' } });
      const buf = new Uint8Array(await r.arrayBuffer());
      const size = imageSize(buf);
      if (size) {
        const ratio = size.w / size.h;
        if (ratio < 0.8) fit = '&w=1080&h=1350&fit=cover&a=attention';
        else if (ratio > 1.91) fit = '&w=1440&h=754&fit=cover&a=attention';
      }
    } catch (e) {}
    return Response.redirect(`https://wsrv.nl/?url=${encodeURIComponent(src)}&output=jpg&q=88${fit}`, 302);
  }
  if (!id) return new Response('no id', { status: 400 });
  try {
    const page = await notion(env, `pages/${id}`);
    const dbId = (page.parent?.database_id || '').replace(/-/g, '');
    if (!page.properties?.['게시']?.checkbox || dbId !== String(env.NOTION_DB || '').trim().replace(/-/g, '')) {
      return new Response('not found', { status: 404 });
    }
    const cover = pageToItem(page).cover || await findFirstImage(env, id);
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

// 그림 파일 앞부분만 보고 가로·세로 크기를 읽습니다 (JPEG, PNG, GIF, WebP).
function imageSize(b) {
  const u16 = i => (b[i] << 8) | b[i + 1];
  const u32 = i => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
  if (b[0] === 0x89 && b[1] === 0x50) return { w: u32(16), h: u32(20) };
  if (b[0] === 0x47 && b[1] === 0x49) return { w: b[6] | (b[7] << 8), h: b[8] | (b[9] << 8) };
  if (b[0] === 0x52 && b[8] === 0x57) {
    const t = String.fromCharCode(b[12], b[13], b[14], b[15]);
    if (t === 'VP8X') return { w: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), h: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
    if (t === 'VP8 ') return { w: (b[26] | (b[27] << 8)) & 0x3fff, h: (b[28] | (b[29] << 8)) & 0x3fff };
    if (t === 'VP8L') { const v = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2, rot = false;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xe1 && b[i + 4] === 0x45 && b[i + 5] === 0x78) rot = exifRotated(b, i + 10);
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
        // 휴대폰 사진이 EXIF로 90도 돌려져 있으면 가로·세로를 바꿔서 봅니다.
        const w = u16(i + 7), h = u16(i + 5);
        return rot ? { w: h, h: w } : { w, h };
      }
      i += 2 + u16(i + 2);
    }
  }
  return null;
}

function exifRotated(b, t) {
  const le = b[t] === 0x49;
  const r16 = i => le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1];
  const r32 = i => le ? (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0 : ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
  const ifd = t + r32(t + 4), n = r16(ifd);
  for (let k = 0; k < n; k++) {
    const e = ifd + 2 + k * 12;
    if (r16(e) === 0x0112) return r16(e + 8) >= 5;
  }
  return false;
}
