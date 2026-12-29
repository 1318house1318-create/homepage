// 예전 주소(homepage-a13.pages.dev)로 들어오면 새 주소(www.1318house.org)로 넘깁니다.
// 단, /api/ 와 /media/(예전 글이 사진을 이 주소로 불러옴)는 넘기지 않습니다 (Make 등 외부 자동화가 예전 주소로 부르는 경우 그대로 작동하도록).
const NEW_HOST = 'www.1318house.org';
export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  if (url.hostname === 'homepage-a13.pages.dev' && !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/media/')) {
    url.hostname = NEW_HOST;
    url.protocol = 'https:';
    url.port = '';
    return Response.redirect(url.toString(), 301);
  }
  // www 없는 주소(1318house.org)로 들어오면 www.1318house.org 로 넘깁니다.
  if (url.hostname === '1318house.org') {
    url.hostname = NEW_HOST;
    url.protocol = 'https:';
    url.port = '';
    return Response.redirect(url.toString(), 301);
  }
  // 미리보기 사이트에는 노션이 연결되어 있지 않으므로, 실제 홈페이지에 공개된 글·일정·사진을 읽기만 해서 보여 줍니다.
  if (url.hostname.endsWith('.homepage-a13.pages.dev') && !env.NOTION_TOKEN && request.method === 'GET'
      && /^\/api\/(news|events|post|cover|file)(\/|$)/.test(url.pathname)) {
    return fetch(`https://${NEW_HOST}${url.pathname}${url.search}`);
  }
  return next();
}
