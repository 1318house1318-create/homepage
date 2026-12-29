// GET /api/dingga?space=2 (또는 4)
// 중랑구 딩가동 사이트(dingga.jungnang.go.kr)의 행사 게시판과 사진 갤러리 최신 글을 가져옵니다.
// 직원은 딩가동 사이트에만 글을 올리면 우리 홈페이지에도 자동으로 보입니다.
import { json, cached } from '../../lib/notion.js';

const BASE = 'https://dingga.jungnang.go.kr';
const BOARDS = {
  '2': { events: 'sub2_4', photos: 'sub3_3' },
  '4': { events: 'sub2_7', photos: 'sub3_5' }
};

const clean = s => String(s || '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/\s+/g, ' ').trim();

async function page(code, pg = 1) {
  const url = pg > 1 ? `${BASE}/bbs_shop/list.htm?page=${pg}&board_code=${code}` : `${BASE}/bbs/${code}`;
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (1318house.org homepage)', 'accept-language': 'ko' } });
  if (!r.ok) throw new Error(`dingga ${code} ${r.status}`);
  return r.text();
}

function parseEvents(html) {
  const body = html.split('<!-- // notice -->').pop();
  const rows = [...body.matchAll(/<tr(?![^>]*class="notice")[^>]*>([\s\S]*?)<\/tr>/g)];
  return rows.map(([, row]) => {
    const a = row.match(/href="([^"]*read\.htm[^"]*)"[^>]*>([\s\S]*?)<\/a>/);
    const d = row.match(/(\d{4}-\d{2}-\d{2})/);
    if (!a) return null;
    return { title: clean(a[2]).replace(/\bphoto\b/g, '').trim(), date: d ? d[1] : '', url: BASE + a[1].replace(/&amp;/g, '&') };
  }).filter(Boolean);
}

// 공지사항(sub5_1)은 1~6번지가 함께 쓰는 게시판이라 제목 앞 [2번지]·[딩가동2번지]로 골라냅니다.
function parseNotices(html, space) {
  const mine = new RegExp(`^\\[\\s*(딩가동\\s*)?${space}\\s*번지\\s*\\]`);
  const seen = new Set();
  return [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(([, row]) => {
    const a = row.match(/href="([^"]*read\.htm[^"]*idx=(\d+)[^"]*)"[^>]*>([\s\S]*?)<\/a>/);
    const d = row.match(/(\d{4}-\d{2}-\d{2})/);
    if (!a || seen.has(a[2])) return null;
    seen.add(a[2]);
    const title = clean(a[3]).replace(/\s*\b(new|photo)\b/g, '').trim();
    if (!mine.test(title)) return null;
    return { title: title.replace(mine, '').trim(), date: d ? d[1] : '', url: BASE + a[1].replace(/&amp;/g, '&') };
  }).filter(Boolean).sort((x, y) => y.date.localeCompare(x.date));
}

function parsePhotos(html) {
  const list = (html.match(/<ul[^>]*class="(?:list_photo|lst-photo)"[^>]*>([\s\S]*?)<\/ul>/) || [])[1] || '';
  return [...list.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, li]) => {
    const a = li.match(/href="([^"]*read\.htm[^"]*)"/);
    const img = li.match(/<img[^>]+src="([^"]+)"/);
    const t = li.match(/<p class="subject">([\s\S]*?)<\/p>/) || li.match(/<div class="title">([\s\S]*?)<\/div>/) || li.match(/<img[^>]+alt="([^"]*)"/);
    if (!a) return null;
    return { title: clean(t ? t[1] : ''), thumb: img ? BASE + img[1] : null, url: BASE + a[1].replace(/&amp;/g, '&') };
  }).filter(Boolean);
}

export async function onRequestGet({ request }) {
  const space = new URL(request.url).searchParams.get('space');
  const b = BOARDS[space];
  if (!b) return json({ error: 'space must be 2 or 4' }, 60);
  return cached(request, 1800, async () => {
    try {
      const [ev, ph, n1, n2] = await Promise.all([page(b.events), page(b.photos), page('sub5_1').catch(() => ''), page('sub5_1', 2).catch(() => '')]);
      const notices = parseNotices(n1 + n2, space);
      let photos = parsePhotos(ph);
      let events = parseEvents(ev);
      // 갤러리가 사진형이 아니라 목록형으로 나오는 경우(딩가동4번지 등) 행사 목록에 합칩니다.
      if (!photos.length) events = [...parseEvents(ph), ...events].sort((a, c) => String(c.date).localeCompare(String(a.date)));
      // 목록의 작은 미리보기(250×200)는 흐리므로, 글을 열어 원본 사진을 찾아 적당한 크기로 줄여 씁니다.
      photos = photos.slice(0, 8);
      await Promise.all(photos.slice(0, 6).map(async p => {
        try {
          const html = await (await fetch(p.url, { headers: { 'user-agent': 'Mozilla/5.0' } })).text();
          const m = html.match(/src="(\/img_up\/shop_pds\/[^"]+?\/bbs\/[^"]+?\.(?:jpe?g|png|gif|webp))"/i);
          if (m) p.image = `https://wsrv.nl/?url=${encodeURIComponent(BASE + m[1])}&w=640&h=480&fit=cover&output=webp&q=80`;
        } catch (e) {}
      }));
      // 최근 공지(운영안내 포스터 등)도 글 속 첫 그림을 찾아 왼쪽 소식 칸에 보여 줍니다.
      // 딩가동 사이트가 한꺼번에 여러 글을 열면 가끔 실패해서, 하나씩 차례로 최대 3번 시도합니다.
      let missed = false;
      for (const n of notices.slice(0, 3)) {
        let html = '';
        for (let i = 0; i < 3 && !html; i++) {
          try {
            const r = await fetch(n.url, { headers: { 'user-agent': 'Mozilla/5.0 (1318house.org homepage)', 'accept-language': 'ko' } });
            const t = r.ok ? await r.text() : '';
            if (t.includes('/bbs_shop/')) html = t;
          } catch (e) {}
          if (!html) await new Promise(ok => setTimeout(ok, 300));
        }
        if (!html) missed = true;
        const m = html.match(/src="(\/img_up\/shop_pds\/[^"]+?\/bbs\/[^"]+?\.(?:jpe?g|png|gif|webp))"/i);
        if (m) n.image = `https://wsrv.nl/?url=${encodeURIComponent(BASE + m[1])}&w=640&h=480&fit=cover&a=top&output=webp&q=80`;
      }
      const res = json({ notices: notices.slice(0, 5), events: events.slice(0, 6), photos, site: `${BASE}/bbs/${b.photos}` }, 1800);
      if (missed) res.headers.set('x-short-cache', '1'); // 못 가져온 그림이 있으면 2분 뒤 다시 시도
      return res;
    } catch (e) {
      return json({ notices: [], events: [], photos: [], error: String(e.message || e) }, 120);
    }
  });
}
