// GET /api/photos — 열려 있는 사진첩 목록(행사 이름·날짜·공간·사진 수). 비밀번호와 사진 주소는 넣지 않습니다.
import { notion, json, cached } from '../../../lib/notion.js';
import { PHOTOS_DB, readAlbum, countPhotos } from '../../../lib/photos.js';

export async function onRequestGet({ env, request }) {
  // 뒤에 붙은 값이 달라도 같은 저장본을 쓰게 주소를 정리합니다.
  return cached(new Request(new URL('/api/photos', request.url)), 60, async () => {
    try {
      const albums = [];
      let cursor;
      do {
        const r = await notion(env, `databases/${PHOTOS_DB}/query`, {
          filter: { property: '게시', checkbox: { equals: true } },
          sorts: [{ property: '날짜', direction: 'descending' }], page_size: 100, ...(cursor ? { start_cursor: cursor } : {})
        });
        albums.push(...r.results.map(readAlbum).filter(Boolean));
        cursor = r.has_more ? r.next_cursor : undefined;
      } while (cursor);
      const items = [];
      for (const [i, a] of albums.entries()) {
        let count = null;
        if (i < 12) try { count = await countPhotos(env, a); } catch (e) {}
        items.push({ id: a.id, title: a.title, date: a.date.slice(0, 10), space: a.space, closes: a.closes, cover: a.cover, count });
      }
      return json({ items }, 60);
    } catch (e) {
      return new Response('{"error":"load"}', { status: 502, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }
  });
}
