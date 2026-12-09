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

async function page(code) {
  const r = await fetch(`${BASE}/bbs/${code}`, { headers: { 'user-agent': 'Mozilla/5.0 (1318house.org homepage)', 'accept-language': 'ko' } });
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
      const [ev, ph] = await Promise.all([page(b.events), page(b.photos)]);
      let photos = parsePhotos(ph);
      let events = parseEvents(ev);
      // 갤러리가 사진형이 아니라 목록형으로 나오는 경우(딩가동4번지 등) 행사 목록에 합칩니다.
      if (!photos.length) events = [...parseEvents(ph), ...events].sort((a, c) => String(c.date).localeCompare(String(a.date)));
      return json({ events: events.slice(0, 6), photos: photos.slice(0, 8), site: `${BASE}/bbs/${b.photos}` }, 1800);
    } catch (e) {
      return json({ events: [], photos: [], error: String(e.message || e) }, 120);
    }
  });
}
