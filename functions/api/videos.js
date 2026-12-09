// GET /api/videos — 유튜브 채널의 최신 영상 목록 (공개 RSS 사용, 별도 키 필요 없음)
// 환경변수 YT_CHANNEL_ID 가 있으면 그것을 쓰고, 없으면 @1318house 채널 페이지에서 찾아냅니다.
import { json, cached } from '../../lib/notion.js';

const HANDLE = '@1318house';

async function channelId(env) {
  if (env.YT_CHANNEL_ID) return env.YT_CHANNEL_ID;
  const html = await (await fetch(`https://www.youtube.com/${HANDLE}`, { headers: { 'accept-language': 'ko' } })).text();
  const m = html.match(/"channelId":"(UC[\w-]{22})"/) || html.match(/channel_id=(UC[\w-]{22})/);
  if (!m) throw new Error('channel id not found');
  return m[1];
}

const decode = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

export async function onRequestGet({ env, request }) {
  return cached(request, 900, async () => {
    try {
      const id = await channelId(env);
      const xml = await (await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`)).text();
      const items = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
        id: (e.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/) || [])[1],
        title: decode((e.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || ''),
        date: ((e.match(/<published>([^<]+)<\/published>/) || [])[1] || '').slice(0, 10)
      })).filter(v => v.id);
      return json({ items }, 900);
    } catch (e) {
      return json({ items: [], error: String(e.message || e) }, 60);
    }
  });
}
