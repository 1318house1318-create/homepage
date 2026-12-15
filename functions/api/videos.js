// GET /api/videos — 유튜브 채널의 최신 영상 목록 (공개 RSS 사용, 별도 키 필요 없음)
// 환경변수 YT_CHANNEL_ID 가 있으면 그것을 쓰고, 없으면 @1318house 채널 페이지에서 찾아냅니다.
import { json, cached } from '../../lib/notion.js';

const HANDLE = '@1318house';
const CHANNEL_ID = 'UCF7ZD5UBcfdpkBry1v50nBA'; // @1318house 채널 고유번호

async function channelId(env) {
  if (env.YT_CHANNEL_ID) return env.YT_CHANNEL_ID;
  return CHANNEL_ID;
  const html = await (await fetch(`https://www.youtube.com/${HANDLE}`, { headers: { 'accept-language': 'ko' } })).text();
  const m = html.match(/"channelId":"(UC[\w-]{22})"/) || html.match(/channel_id=(UC[\w-]{22})/);
  if (!m) throw new Error('channel id not found');
  return m[1];
}

const decode = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'accept-language': 'ko-KR,ko;q=0.9' };

function parseFeed(xml) {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
    id: (e.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/) || [])[1],
    title: decode((e.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || ''),
    desc: decode((e.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || ''),
    date: ((e.match(/<published>([^<]+)<\/published>/) || [])[1] || '').slice(0, 10)
  })).filter(v => v.id);
}

// 채널 '동영상' 탭 화면에서 영상 번호와 제목을 뽑습니다 (RSS가 막혔을 때 쓰는 예비 방법)
function parseVideosPage(html) {
  const out = [], seen = new Set();
  for (const seg of html.split('"lockupViewModel":{').slice(1)) {
    const id = (seg.match(/\/vi\/([\w-]{11})\//) || seg.match(/"contentId":"([\w-]{11})"/) || [])[1];
    const t = (seg.match(/"title":\{"content":"((?:[^"\\]|\\.)*)"/) || [])[1];
    if (!id || seen.has(id)) continue;
    seen.add(id);
    let title = t || '';
    try { title = JSON.parse(`"${title}"`); } catch (e) {}
    out.push({ id, title, desc: '', date: '' });
  }
  return out;
}

// 유튜브가 가끔 RSS를 비워서 돌려주므로 세 가지 길을 차례로 시도합니다.
async function fetchVideos(id) {
  const tries = [
    async () => parseFeed(await (await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`, { headers: UA })).text()),
    async () => parseFeed(await (await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=UU${id.slice(2)}`, { headers: UA })).text()),
    async () => parseVideosPage(await (await fetch(`https://www.youtube.com/channel/${id}/videos`, { headers: UA })).text())
  ];
  for (const t of tries) {
    try { const items = await t(); if (items.length) return items; } catch (e) {}
  }
  return [];
}

// 마지막으로 성공한 목록을 30일 보관해 두었다가, 유튜브가 응답하지 않을 때 대신 보여줍니다.
const LAST_GOOD = new Request('https://1318house-cache.internal/videos-last-good');

export async function onRequestGet({ env, request }) {
  if (new URL(request.url).searchParams.get('debug') === '1318') {
    const out = {};
    for (const [k, u] of [['rss', `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`], ['page', `https://www.youtube.com/channel/${CHANNEL_ID}/videos`]]) {
      try { const r = await fetch(u, { headers: UA }); const t = await r.text(); out[k] = { status: r.status, len: t.length, lockups: t.split('"lockupViewModel":{').length - 1, vids: (t.match(/"videoId":"/g) || []).length, head: t.slice(0, 200), sample: t.slice(t.indexOf('"videoId"'), t.indexOf('"videoId"') + 1200) }; } catch (e) { out[k] = String(e); }
    }
    return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  const q = new URL(request.url).searchParams.get('q');
  return cached(request, 900, async () => {
    try {
      const id = await channelId(env);
      let items = await fetchVideos(id);
      const store = caches.default;
      if (items.length) {
        await store.put(LAST_GOOD, new Response(JSON.stringify(items), { headers: { 'content-type': 'application/json', 'cache-control': 'public, s-maxage=2592000' } }));
      } else {
        const hit = await store.match(LAST_GOOD);
        if (hit) items = await hit.json();
      }
      if (!items.length) throw new Error('empty feed');
      if (q) {
        // ?q=캠프|체험 : 제목이나 설명(태그 포함)에 그 말이 들어간 영상만
        let re; try { re = new RegExp(q); } catch (e) { re = null; }
        const x = new URL(request.url).searchParams.get('x');
        let rx = null; try { rx = x ? new RegExp(x) : null; } catch (e) {}
        items = re ? items.filter(v => re.test(v.title) || re.test(v.desc || '')) : [];
        // 예전 영상 목록(data/videos-*.json)도 함께: ?list=camp
        const list = (new URL(request.url).searchParams.get('list') || '').replace(/[^a-z0-9]/g, '');
        if (list) {
          try {
            const r = await env.ASSETS.fetch(new URL(`/data/videos-${list}.json`, request.url));
            const extra = (await r.json()).items || [];
            const seen = new Set(items.map(v => v.id));
            for (const [id, title] of extra) if (!seen.has(id)) { seen.add(id); items.push({ id, title, date: '' }); }
          } catch (e) {}
        }
        if (rx) items = items.filter(v => !rx.test(v.title));
      }
      items = items.map(({ desc, ...v }) => v);
      return json({ items }, 900);
    } catch (e) {
      const r = json({ items: [], error: String(e.message || e) }, 0);
      return new Response(r.body, { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    }
  });
}
