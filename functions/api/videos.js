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

export async function onRequestGet({ env, request }) {
  const q = new URL(request.url).searchParams.get('q');
  return cached(request, 900, async () => {
    try {
      const id = await channelId(env);
      const xml = await (await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`)).text();
      let items = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
        id: (e.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/) || [])[1],
        title: decode((e.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || ''),
        desc: decode((e.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || ''),
        date: ((e.match(/<published>([^<]+)<\/published>/) || [])[1] || '').slice(0, 10)
      })).filter(v => v.id);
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
