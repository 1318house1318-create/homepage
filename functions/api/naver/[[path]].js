// 네이버 카페 연동
//  /api/naver/login?key=...      → 카페 운영 계정으로 네이버 로그인(동의) 시작
//  /api/naver/callback           → 로그인 후 돌아오는 곳: 토큰을 KV에 보관
//  /api/naver/status?key=...     → 연결 상태·설정·올린 글 수 확인
//  /api/naver/config?key=...&clubid=...&menus=청카:12,딩가동2번지:13,...  → 카페 번호·게시판 번호 저장
//  /api/naver/sync?key=...&limit=5&dry=1  → 홈페이지 글을 카페에 올림 (dry=1이면 올리지 않고 목록만 보여줌)
// 필요한 Cloudflare 설정: 환경변수 NAVER_CLIENT_ID, NAVER_CLIENT_SECRET, CAFE_SYNC_KEY / KV 바인딩 NAVER_KV
import { notion, pageToItem } from '../../../lib/notion.js';

const SITE = 'https://www.1318house.org';
const CALLBACK = SITE + '/api/naver/callback';
const DAILY_MAX = 20;
// 카페(cafe.naver.com/1318house) 번호와 게시판 번호 — 확인되면 채움
const CAFE = { clubid: '25157664', menus: { '공지': '35', '청카': '38', '딩가동2번지': '39', '딩가동4번지': '41', '내일더하기': '43', '자료실': '45' } };

const page = (title, body, status = 200) => new Response(
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>` +
  `<body style="font-family:sans-serif;max-width:640px;margin:40px auto;padding:0 20px;line-height:1.7"><h2>${title}</h2>${body}</body>`,
  { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
const out = (data, status = 200) => new Response(JSON.stringify(data, null, 2), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

function ready(env) {
  const miss = ['NAVER_CLIENT_ID', 'NAVER_CLIENT_SECRET', 'CAFE_SYNC_KEY'].filter(k => !env[k]);
  if (!env.NAVER_KV) miss.push('NAVER_KV(KV 바인딩)');
  return miss;
}
const okKey = (env, url) => env.CAFE_SYNC_KEY && url.searchParams.get('key') === String(env.CAFE_SYNC_KEY).trim();

async function tokenRequest(env, params) {
  const q = new URLSearchParams({ client_id: env.NAVER_CLIENT_ID.trim(), client_secret: env.NAVER_CLIENT_SECRET.trim(), ...params });
  const r = await fetch('https://nid.naver.com/oauth2.0/token?' + q);
  return r.json();
}

async function accessToken(env) {
  const t = JSON.parse(await env.NAVER_KV.get('token') || 'null');
  if (!t) throw new Error('아직 네이버 로그인이 연결되지 않았습니다 (/api/naver/login).');
  if (t.access_token && t.expires_at > Date.now() + 60000) return t.access_token;
  const r = await tokenRequest(env, { grant_type: 'refresh_token', refresh_token: t.refresh_token });
  if (!r.access_token) throw new Error('토큰 갱신 실패: ' + (r.error_description || r.error || JSON.stringify(r)));
  const nt = { ...t, access_token: r.access_token, expires_at: Date.now() + (Number(r.expires_in) || 3600) * 1000 };
  if (r.refresh_token) nt.refresh_token = r.refresh_token;
  await env.NAVER_KV.put('token', JSON.stringify(nt));
  return nt.access_token;
}

// 꼬리표 → 카페 게시판 이름 (config.menus의 키)
function boardFor(tags) {
  const t = new Set(tags || []);
  if (t.has('보관') || t.has('예산공개') || t.has('열린게시판')) return null;
  if (t.has('자료실')) return '자료실';
  for (const k of ['딩가동2번지', '딩가동4번지', '청카']) if (t.has(k)) return k;
  if (t.has('내일더하기') || t.has('학사일정') || t.has('입학안내')) return '내일더하기';
  if (['문화예술', '진로', '캠프', '자치', '상상날개'].some(k => t.has(k))) return '청카'; // 꿈지원사업 글은 청카활동 게시판에 올림
  if (t.has('공지') || t.has('청소년활동')) return '공지';
  return null;
}

async function allPosts(env, origin, since) {
  const recent = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  const list = [];
  try {
    const res = await env.ASSETS.fetch(new URL('/data/archive/index.json', origin));
    const d = await res.json();
    for (const p of (Array.isArray(d) ? d : d.items || [])) list.push({ id: p.id, title: p.title, date: p.date, tags: p.tags || [] });
  } catch (e) {}
  try {
    let cursor;
    do {
      const r = await notion(env, `databases/${String(env.NOTION_DB || '').trim()}/query`, {
        filter: { property: '게시', checkbox: { equals: true } }, page_size: 100, ...(cursor ? { start_cursor: cursor } : {})
      });
      for (const pg of r.results) { const it = pageToItem(pg); list.push({ id: it.id, title: it.title, date: it.date, tags: it.tags || [], cover: it.cover }); }
      cursor = r.has_more ? r.next_cursor : undefined;
    } while (cursor);
  } catch (e) {}
  return list.filter(p => p.date && String(p.date).slice(0, 10) >= since)
    .map(p => ({ ...p, board: boardFor(p.tags) }))
    .filter(p => p.board && !/(면접|합격|결과\s*발표|명단|선발\s*결과)/.test(p.title || ''))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    // 최근 7일 안의 새 글은 지난 글보다 먼저 올림
    .sort((a, b) => (String(b.date) >= recent) - (String(a.date) >= recent));
}

async function postBody(env, origin, id) {
  if (String(id).startsWith('cl-')) {
    const r = await env.ASSETS.fetch(new URL(`/data/archive/posts/${encodeURIComponent(id)}.json`, origin));
    return r.ok ? r.json() : null;
  }
  const r = await fetch(new URL(`/api/post/${encodeURIComponent(id)}`, origin));
  return r.ok ? r.json() : null;
}

// 카페 본문용으로 HTML 정리: 사진은 파일로 따로 붙이고 본문에서는 뺌
function cafeHtml(html, origin) {
  const imgs = [];
  let h = String(html || '').replace(/<img[^>]*src="([^"]+)"[^>]*>/gi, (_, src) => { imgs.push(new URL(src.replace(/&amp;/g, '&'), origin).href); return ''; });
  h = h.replace(/<(script|style|iframe)[\s\S]*?<\/\1>/gi, '')
    .replace(/<(\/?)(h[1-6])[^>]*>/gi, (_, c) => c ? '</b></p>' : '<p><b>')
    .replace(/<(?!\/?(p|br|b|strong|i|em|u|a|ul|ol|li)\b)[^>]+>/gi, '')
    .replace(/\s(class|style|id|download|data-[\w-]+)="[^"]*"/gi, '')
    // 홈페이지 안 주소(/media/... 등)는 카페에서도 열리게 전체 주소로 바꿈
    .replace(/(<a\s[^>]*href=")\/(?!\/)/gi, `$1${SITE}/`);
  return { html: h.trim(), imgs };
}

// 본문을 글자 수 기준으로 자르기 (네이버가 긴 본문을 거절하는 경우 대비)
function cutHtml(html, max) {
  let n = 0, outp = '';
  for (const part of String(html).split(/(<[^>]+>)/)) {
    if (part.startsWith('<')) { outp += part; continue; }
    if (n >= max) continue;
    const take = part.slice(0, max - n); n += take.length; outp += take;
    if (n >= max) outp += '…';
  }
  return outp.replace(/<(p|b|strong|i|em|u|a|li|ul|ol)\b[^>]*>\s*<\/\1>/gi, '');
}

async function writeArticle(env, clubid, menuid, subject, content, images) {
  const token = await accessToken(env);
  const send = async withImages => {
    let body, headers = { Authorization: 'Bearer ' + token };
    if (withImages) {
      body = new FormData();
      body.append('subject', encodeURIComponent(subject));
      body.append('content', encodeURIComponent(content));
      images.forEach((b, i) => body.append(`image[${i}]`, new File([b.buf], b.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })));
    } else {
      // 사진이 없을 때: form-urlencoded, 값은 두 번 인코딩해야 한글이 안 깨짐(네이버가 한 번 더 풀어 읽음)
      body = 'subject=' + encodeURIComponent(encodeURIComponent(subject)) + '&content=' + encodeURIComponent(encodeURIComponent(content));
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
    }
    const r = await fetch(`https://openapi.naver.com/v1/cafe/${clubid}/menu/${menuid}/articles`, { method: 'POST', headers, body });
    const text = await r.text();
    let j; try { j = JSON.parse(text); } catch (e) { j = { raw: text.slice(0, 300) }; }
    return { ok: r.ok, status: r.status, body: j };
  };
  let res = await send(images.length > 0);
  if (!res.ok && images.length) res = { ...(await send(false)), note: '사진 없이 다시 올림' };
  return res;
}

export async function onRequest({ request, env, params }) {
  const url = new URL(request.url);
  const action = (params.path || [])[0] || '';
  const miss = ready(env);
  if (miss.length) return page('카페 연동 준비 중', `<p>Cloudflare 설정이 아직 필요합니다: <b>${miss.join(', ')}</b></p>`, 503);

  if (action === 'callback') {
    const code = url.searchParams.get('code'), state = url.searchParams.get('state');
    if (!code || !state || !(await env.NAVER_KV.get('state:' + state))) return page('연결 실패', '<p>요청이 올바르지 않거나 시간이 지났습니다. 처음부터 다시 시도해 주세요.</p>', 400);
    await env.NAVER_KV.delete('state:' + state);
    const r = await tokenRequest(env, { grant_type: 'authorization_code', code, state });
    if (!r.refresh_token) return page('연결 실패', `<p>네이버가 토큰을 주지 않았습니다: ${String(r.error_description || r.error || '')}</p>`, 400);
    await env.NAVER_KV.put('token', JSON.stringify({ access_token: r.access_token, refresh_token: r.refresh_token, expires_at: Date.now() + (Number(r.expires_in) || 3600) * 1000, at: new Date().toISOString() }));
    return page('네이버 카페 연결 완료 ✅', '<p>이제 이 창을 닫고 Claude에게 "연결 완료"라고 알려 주세요.</p>');
  }

  // 상태 보기와 미리보기(dry)는 누구나 볼 수 있음(비밀 정보 없음). 나머지는 관리 키 필요.
  const isPublic = action === 'status' || (action === 'sync' && url.searchParams.get('dry') === '1');
  if (!isPublic && !okKey(env, url)) return page('접근할 수 없습니다', '<p>관리용 주소입니다.</p>', 403);

  if (action === 'login') {
    const state = crypto.randomUUID();
    await env.NAVER_KV.put('state:' + state, '1', { expirationTtl: 900 });
    const q = new URLSearchParams({ response_type: 'code', client_id: env.NAVER_CLIENT_ID.trim(), redirect_uri: CALLBACK, state, auth_type: 'reprompt' });
    return Response.redirect('https://nid.naver.com/oauth2.0/authorize?' + q, 302);
  }

  // 카페 번호·게시판 번호: 아래 기본값을 쓰고, KV에 저장된 값이 있으면 그 값을 씀
  const saved = JSON.parse(await env.NAVER_KV.get('config') || '{}');
  const config = { ...CAFE, ...saved, menus: { ...CAFE.menus, ...saved.menus } };

  if (action === 'config') {
    const clubid = url.searchParams.get('clubid'), menus = url.searchParams.get('menus');
    if (clubid) config.clubid = clubid.replace(/\D/g, '');
    if (menus) config.menus = Object.fromEntries(menus.split(',').map(s => s.split(':').map(x => x.trim())).filter(([k, v]) => k && /^\d+$/.test(v || '')));
    if (url.searchParams.get('since')) config.since = url.searchParams.get('since');
    await env.NAVER_KV.put('config', JSON.stringify(config));
    return out({ saved: config });
  }

  const since = url.searchParams.get('since') || config.since || new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
  const posted = JSON.parse(await env.NAVER_KV.get('posted') || '{}');

  if (action === 'test') {
    // 짧은 시험 글 1개 (mode=double|single|multi) — 한글·전송 방식 확인용
    const mode = url.searchParams.get('mode') || 'double';
    const token = await accessToken(env);
    const subject = '[시험] 한글 확인 ' + mode, content = '<p>홈페이지 연동 시험 글입니다. 확인 후 지워 주세요.</p>';
    let body, headers = { Authorization: 'Bearer ' + token };
    const testImg = 'https://www.1318house.org/media/cafe/0153a4f8a39e1499.jpg';
    if (mode === 'multi' || mode === 'multiimg') {
      body = new FormData(); body.append('subject', encodeURIComponent(subject)); body.append('content', encodeURIComponent(content));
      if (mode === 'multiimg') { const ir = await fetch(testImg); body.append('image[0]', new File([await ir.arrayBuffer()], 'photo.jpg', { type: 'image/jpeg' })); }
    }
    else if (mode === 'imgtag') { const e = x => encodeURIComponent(encodeURIComponent(x)); body = 'subject=' + e(subject) + '&content=' + e(content + '<p><img src="' + testImg + '"></p>'); headers['Content-Type'] = 'application/x-www-form-urlencoded'; }
    else { const e = mode === 'double' ? (x => encodeURIComponent(encodeURIComponent(x))) : encodeURIComponent; body = 'subject=' + e(subject) + '&content=' + e(content); headers['Content-Type'] = 'application/x-www-form-urlencoded'; }
    const menu = url.searchParams.get('menu') || config.menus['청카'];
    const r = await fetch(`https://openapi.naver.com/v1/cafe/${config.clubid}/menu/${menu}/articles`, { method: 'POST', headers, body });
    return out({ mode, status: r.status, body: await r.text() });
  }

  if (action === 'unmark') {
    const id = url.searchParams.get('id');
    if (id && posted[id]) { delete posted[id]; await env.NAVER_KV.put('posted', JSON.stringify(posted)); }
    return out({ unmarked: id, postedCount: Object.keys(posted).length });
  }

  if (action === 'status') {
    const t = JSON.parse(await env.NAVER_KV.get('token') || 'null');
    const posts = await allPosts(env, url.origin, since);
    const left = posts.filter(p => !posted[p.id]);
    const byBoard = {};
    for (const p of left) byBoard[p.board] = (byBoard[p.board] || 0) + 1;
    return out({ connected: !!t, connectedAt: t?.at, config, since, postedCount: Object.keys(posted).length, waiting: left.length, waitingByBoard: byBoard });
  }

  if (action === 'sync') {
    const dry = url.searchParams.get('dry') === '1';
    const limit = Math.min(Number(url.searchParams.get('limit')) || 4, 4);
    const only = url.searchParams.get('id');
    if (!config.clubid || !Object.keys(config.menus || {}).length) return out({ error: '카페 번호(clubid)와 게시판 번호(menus)를 먼저 config로 저장하세요.' }, 400);
    const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const day = JSON.parse(await env.NAVER_KV.get('day:' + today) || '0');
    const room = dry ? limit : Math.min(limit, DAILY_MAX - day);
    if (room <= 0) return out({ done: 0, note: `오늘 한도(${DAILY_MAX}개)를 다 올렸습니다. 내일 이어서 올립니다.` });
    const fails = JSON.parse(await env.NAVER_KV.get('fails') || '{}');
    const posts = (await allPosts(env, url.origin, since)).filter(p => !posted[p.id] && (fails[p.id] || 0) < 3 && config.menus[p.board] && (!only || p.id === only)).slice(0, room);
    if (dry) return out({ wouldPost: posts.map(p => ({ id: p.id, date: p.date, board: p.board, menuid: config.menus[p.board], title: p.title })) });
    const results = [];
    let count = day;
    for (const p of posts) {
      try {
        const full = await postBody(env, url.origin, p.id);
        if (!full) { results.push({ id: p.id, skipped: '본문 없음' }); continue; }
        const { html, imgs } = cafeHtml(full.html, url.origin);
        if (!imgs.length && (full.cover || p.cover)) imgs.push(new URL(full.cover || p.cover, url.origin).href);
        const images = [];
        const jpg = u => /\/media\/(img|space)\/[^/]+\.webp$/.test(new URL(u).pathname) ? new URL('/media/cafe/' + new URL(u).pathname.split('/').pop().replace(/\.webp$/, '.jpg'), url.origin).href : u;
        for (const src0 of imgs.slice(0, 3)) {
          const src = jpg(src0);
          try { const r = await fetch(src); const ct = r.headers.get('content-type') || ''; if (r.ok && /jpe?g/.test(ct)) { const buf = await r.arrayBuffer(); if (buf.byteLength < 9e6) images.push({ buf, name: (src.split('/').pop().split('?')[0] || 'photo.jpg') }); } } catch (e) {}
        }
        const d = String(p.date).slice(0, 10).replace(/-/g, '.');
        const link = `${SITE}/post?id=${encodeURIComponent(p.id)}`;
        const make = max => `<p>원래 게시일 ${d} · 1318상상발전소 홈페이지</p>${cutHtml(html, max)}<p><br></p><p>전체 내용은 홈페이지에서 볼 수 있어요: ${link}</p>`;
        let res;
        for (const max of [1500, 600, 200]) {
          res = await writeArticle(env, config.clubid, config.menus[p.board], full.title || p.title, make(max), images);
          if (res.ok) { if (max < 1500) res.note = (res.note ? res.note + ', ' : '') + `본문 ${max}자로 줄여 올림`; break; }
        }
        if (res.ok) {
          posted[p.id] = { at: new Date().toISOString(), board: p.board, article: res.body?.message?.result?.articleId };
          count++;
          await env.NAVER_KV.put('posted', JSON.stringify(posted));
          await env.NAVER_KV.put('day:' + today, JSON.stringify(count), { expirationTtl: 3 * 86400 });
        }
        results.push({ id: p.id, title: p.title, board: p.board, ok: res.ok, status: res.status, note: res.note, error: res.ok ? undefined : res.body });
        if (!res.ok) { fails[p.id] = (fails[p.id] || 0) + 1; await env.NAVER_KV.put('fails', JSON.stringify(fails)); break; }
      } catch (e) {
        results.push({ id: p.id, error: String(e.message || e) });
        break;
      }
    }
    return out({ results, todayTotal: count });
  }

  return out({ error: '알 수 없는 요청' }, 404);
}
