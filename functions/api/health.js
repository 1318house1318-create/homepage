// GET /api/health — 설정 점검용. 토큰 값은 보여주지 않고, 들어 있는지만 알려 줍니다.
export async function onRequestGet({ env }) {
  const t = String(env.NOTION_TOKEN || '').trim();
  const body = {
    notionToken: t ? `설정됨 (${t.slice(0, 4)}…, ${t.length}자)` : '없음',
    notionDb: String(env.NOTION_DB || '').trim() || '없음'
  };
  return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
