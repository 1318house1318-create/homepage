/* 1318상상발전소 홈페이지 공통 스크립트
   - 머리글/바닥글을 모든 페이지에 넣고
   - 노션 '소식'과 유튜브 최신 영상을 불러와 화면에 그립니다.
   링크나 연락처를 바꾸려면 아래 SITE 값만 고치면 됩니다. */

const SITE = {
  logo: '/media/img/677cc3442f04b563.webp',
  name: '사단법인 1318상상발전소',
  address: '서울시 중랑구 중랑역로 142 지층 (묵동 250-13 B1)',
  phone: '법인 대표전화 02-424-7901 · FAX. 02-979-1997 · 대표 박상용',
  regno: '고유번호 122-82-33151 · tkdtkd1318@naver.com',
  youtube: 'https://www.youtube.com/@1318house',
  instagram: 'https://www.instagram.com/1318_house',
  facebook: 'https://www.facebook.com/1318house',
  kakao: 'https://pf.kakao.com/_mPqCd/chat', // 카카오톡 채널 1:1 채팅
  applyForm: 'https://docs.google.com/forms/d/e/1FAIpQLScqzLCX3X_GvyouEj5JWwWW7eXNz-Of9MhysiAIZ4YzjXO8FQ/viewform', // 청소년활동 참여신청 구글폼
  donate: 'support.html',
  donateRegular: 'https://link.donationbox.co.kr/donationBoxJoin.jsp?campaignuid=sGzUqy6LF0', // 정기 후원(도네이션박스)
  hometax: 'https://hometax.go.kr/websquare/websquare.html?w2xPath=/ui/pp/index_pp.xml&tmIdx=47&tm2lIdx=4710000000&tm3lIdx=4710010000', // 국세청 공익법인 결산서류 공시
  naeilConsult: 'https://pf.kakao.com/_mPqCd/chat' // 내일더하기 입학 상담 (카카오톡 채널)
};

// 묶음: [작은 글씨, [[주소, 이름], ...]]
const NAV = [
  ['about.html', '법인소개'],
  ['programs.html', '꿈지원사업'],
  ['청소년커뮤니티공간', [['chungka.html', '청카'], ['ding2.html', '딩가동2번지'], ['ding4.html', '딩가동4번지']]],
  ['학교밖청소년 대안교육기관', [['naeil.html', '내일더하기']]],
  ['news.html', '소식'],
  ['index.html#join', '참여하기']
];

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function fmtDate(d) {
  if (!d) return '';
  const [y, m, day] = d.slice(0, 10).split('-');
  return `${y}. ${Number(m)}. ${Number(day)}.`;
}
function qs(name) { return new URLSearchParams(location.search).get(name); }

function renderChrome() {
  const here = location.pathname.split('/').pop() || 'index.html';
  const hereF = here.includes('.') ? here : here + '.html';
  // PC에서 메뉴에 마우스를 올리면 나오는 하위 메뉴
  const SPACE_SUB = [['#news', '소식'], ['#council', '청소년운영위원회'], ['#clubs', '동아리'], ['#rooms', '공간 둘러보기'], ['#visit', '오시는 길']];
  const SUB = {
    'about.html': [['about.html', '법인소개'], ['history.html', '연혁'], ['org.html', '조직·투명경영'], ['research.html', '청소년미래공간연구소']],
    'programs.html': [['#arts', '문화예술'], ['#career', '진로·학업멘토링'], ['#camp', '캠프·체험'], ['#self', '자치·참여'], ['#festival', '상상날개를 펴다']],
    'chungka.html': SPACE_SUB, 'ding2.html': SPACE_SUB, 'ding4.html': SPACE_SUB,
    'naeil.html': [['#aims', '지향하는 것'], ['#curriculum', '교육과정'], ['#admission', '입학 안내'], ['#news', '소식']],
    // 참여하기: 신청서·안내로 바로 가는 목록 (http로 시작하면 새 창)
    'index.html#join': [[SITE.applyForm, '청소년활동·교육·멘토링 참여신청'], ['support.html#volunteer', '자원봉사 활동가 신청'], ['support.html', '후원 안내 · 기부금 영수증'], ['qna.html', 'Q&A 문의'], [SITE.kakao, '카카오톡 문의']],
    'news.html': [['', '전체 소식'], ['?tag=공지', '공지사항'], ['?tag=청소년활동', '청소년활동'], ['photos.html', '사진모음'], ['?tag=열린게시판', '열린게시판'], ['?tag=예산공개', '예산공개'], ['?tag=자료실', '일반자료실'], ['__QNA__', 'Q&A'], ['index.html#video', '영상']]
  };
  const subHref = (h, a) => a === '__QNA__' ? 'qna.html' : /^https?:|\.html/.test(a) ? a : h + a;
  const drop = h => SUB[h] ? `<span class="nav-drop">${SUB[h].map(([a, b]) => `<a href="${subHref(h, a)}"${/^https?:/.test(a) ? ' target="_blank" rel="noopener"' : ''}>${b}</a>`).join('')}</span>` : '';
  const hereG = { 'history.html': 'about.html', 'org.html': 'about.html', 'research.html': 'about.html' }[hereF] || hereF;
  const navLink0 = (h, t) => `<a href="${h}" class="${hereG === h.split('#')[0] && !h.includes('#') ? 'on' : ''}">${t}</a>`;
  const navLink = (h, t) => SUB[h] ? `<span class="nav-i">${navLink0(h, t)}${drop(h)}</span>` : navLink0(h, t);
  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `
    <div class="wrap">
      <a class="logo" href="index.html"><img src="${SITE.logo}" alt="사단법인 1318상상발전소" width="512" height="111"></a>
      <button class="menu-toggle" aria-label="메뉴 열기" aria-expanded="false">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
      <nav class="nav" aria-label="주 메뉴">
        ${NAV.map(([h, t]) => Array.isArray(t)
          ? `<span class="nav-g${t.length > 1 ? ' multi' : ''}"><small>${t.length ? h : ''}</small><span class="nav-gl">${t.map(([a, b]) => navLink(a, b)).join('')}</span></span>`
          : navLink(h, t)).join('')}
        <a class="btn btn-accent" href="support.html">꿈 후원하기</a>
      </nav>
    </div>`;
  document.body.prepend(header);
  const btn = header.querySelector('.menu-toggle');
  const nav = header.querySelector('.nav');
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
  });

  // 하단 로고 띠: img가 있으면 로고, 없으면 이름 글자로 표시 (로고 파일을 받으면 img만 채우면 됨)
  const LOGOS = [
    { name: '사단법인 1318상상발전소', img: SITE.logo, url: 'about.html' },
    { name: '딩가동2번지', img: 'assets/logo-ding2.png', url: 'ding2.html' },
    { name: '딩가동4번지', img: 'assets/logo-ding4.png', url: 'ding4.html' },
    { name: '내일더하기', img: 'assets/logo-naeil.png', url: 'naeil.html' },
    { name: '중청자연', img: 'assets/logo-jcjy.png', url: 'chungka.html#council' },
    { name: '중랑구청', img: 'assets/logo-p-jungnang.webp', url: 'https://www.jungnang.go.kr' },
    { name: '서울특별시교육청', img: 'assets/logo-p-sen.webp', url: 'https://www.sen.go.kr' },
    { name: '삼성꿈장학재단', img: 'assets/logo-p-samsung.webp', url: 'https://www.dreamfull.or.kr' },
    { name: '국세청', img: 'assets/logo-p-nts.webp', url: 'https://www.nts.go.kr' }
  ];
  const logoItem = (l, dup) => {
    const ext = /^https?:/.test(l.url || '');
    const inner = l.img ? `<img src="${esc(l.img)}" alt="${dup ? '' : esc(l.name)}" decoding="async">` : `<span class="lb-name">${esc(l.name)}</span>`;
    return `<a class="lb-item" href="${esc(l.url || '#')}"${ext ? ' target="_blank" rel="noopener"' : ''}${dup ? ' tabindex="-1" aria-hidden="true"' : ''}>${inner}</a>`;
  };
  const band = document.createElement('div');
  band.className = 'logo-band';
  band.setAttribute('aria-label', '함께하는 기관');
  // 넓은 화면에서도 빈칸 없이 이어지도록 같은 묶음을 6번 이어 붙이고 절반(3묶음)만큼 움직입니다.
  const set = dup => LOGOS.map(l => logoItem(l, dup)).join('');
  band.innerHTML = `<div class="lb-track">${set()}${set(true)}${set(true)}${set(true)}${set(true)}${set(true)}</div>`;

  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `
    <div class="wrap">
      <nav aria-label="하단 메뉴">
        <a href="org.html#budget">예산공개</a>
        <a href="${SITE.hometax}" target="_blank" rel="noopener">국세청 ↗</a>
        <a href="org.html#people">조직도 및 연락처</a>
        <a href="org.html#map">오시는 길</a>
        <a href="qna.html">Q&amp;A</a>
        <a href="${SITE.youtube}">유튜브</a>
        <a href="${SITE.instagram}">인스타그램</a>
        <a href="${SITE.facebook}">페이스북</a>
      </nav>
      <div><strong>${SITE.name}</strong><br>${SITE.address}<br>${SITE.phone}<br><span class="foot-bank">후원계좌 우리은행 1005-404-141166 (예금주 사단법인 1318상상발전소) · <a href="support.html">후원 안내</a></span><br>${SITE.regno}</div>
      <div class="foot-tel"><strong>기관별 연락처</strong>
        <span>청카 <a href="tel:0262127905">02-6212-7905</a></span>
        <span>내일더하기 <a href="tel:0262127906">02-6212-7906</a> · <a href="tel:0262127903">02-6212-7903</a></span>
        <span>딩가동2번지 <a href="tel:0222077942">02-2207-7942</a></span>
        <span>딩가동4번지 <a href="tel:0264937942">02-6493-7942</a></span>
      </div>
    </div>`;
  document.body.append(footer);
  document.body.append(band);

  // 오른쪽 아래 카카오톡 채널 상담 버튼 (모든 페이지)
  const kakao = document.createElement('a');
  kakao.className = 'kakao-fab';
  kakao.href = SITE.kakao;
  kakao.target = '_blank';
  kakao.rel = 'noopener';
  kakao.setAttribute('aria-label', '카카오톡 채널로 문의하기 (새 창)');
  kakao.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-.9 3.4c-.1.3.3.6.6.4l4-2.7c.5.1 1 .1 1.6.1 5.5 0 10-3.6 10-8S17.5 3 12 3z"/></svg><span>카톡 문의</span>';
  document.body.append(kakao);

  // 카톡 문의 아래 '후원' 버튼 → 도네이션박스 신청서 (PC는 가운데 창, 휴대폰은 새 탭)
  const don = document.createElement('a');
  don.className = 'donate-fab';
  don.dataset.donate = '';
  don.href = SITE.donateRegular;
  don.target = '_blank';
  don.rel = 'noopener';
  don.setAttribute('aria-label', '후원 신청하기 (새 창)');
  don.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.5 1.1 4.3 2.4.8-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg><span class="df-s">후원</span><span class="df-l">꿈 바로 후원하기</span>';
  document.body.append(don);

  // '꿈 후원하기'(data-donate)를 누르면 정기후원 신청서(도네이션박스)를 바로 띄웁니다.
  // PC는 가운데 작은 창으로, 휴대폰은 새 탭으로 엽니다.
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-donate]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || window.innerWidth <= 700) return;
    const w = 520, h = Math.min(860, screen.availHeight - 60);
    const win = window.open(SITE.donateRegular, 'donate', `width=${w},height=${h},left=${Math.round((screen.availWidth - w) / 2)},top=${Math.round((screen.availHeight - h) / 2)},scrollbars=yes,resizable=yes`);
    if (win) { e.preventDefault(); win.focus(); }
  });
}

/* ---------- 데이터 ---------- */
async function getJSON(primary, fallback) {
  try {
    const r = await fetch(primary, { headers: { accept: 'application/json' } });
    if (r.ok && (r.headers.get('content-type') || '').includes('json')) return await r.json();
  } catch (e) {}
  if (!fallback) return null;
  const r = await fetch(fallback);
  return r.ok ? r.json() : null;
}
let newsCache;
async function getNews() {
  if (!newsCache) newsCache = Promise.all([
    getJSON('/api/news', 'data/news.json'),
    getJSON('data/archive/index.json', null)
  ]).then(([live, old]) => {
    const items = [...((live && live.items) || []), ...((old && old.items) || [])];
    return items.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  });
  return newsCache;
}

/* ---------- 소식 카드 ---------- */
// 메인 화면에서 빼는 글: '메인제외' 꼬리표, 예전 딩가동2번지 게시판 글
function mainOk(p) {
  const t = p.tags || [];
  // 예전 글 중 딩가동2번지 글은 메인에서 뺌 (새 글은 '메인제외' 꼬리표로 조절)
  if (p.archive && t.includes('딩가동2번지')) return false;
  return !t.includes('메인제외') && !t.includes('보관') && !String(p.board || '').startsWith('딩2');
}

// 화면을 고르는 데만 쓰는 꼬리표라 방문자에게는 보이지 않게 합니다.
const HIDE_TAGS = ['보관', '메인', '메인제외', '팝업'];
const BOARD_TAGS = ['공지', '열린게시판', '예산공개', '자료실'];
const PLACE_TAGS = ['청카', '딩가동2번지', '딩가동4번지', '내일더하기'];
// 네 공간을 모두 고른 글은 공간 이름을 하나씩 늘어놓지 않고 '전체'로 묶습니다.
const joinPlaces = tags => PLACE_TAGS.every(t => tags.includes(t)) ? [...tags.filter(t => !PLACE_TAGS.includes(t)), '전체'] : tags;
function newsCard(p, only) {
  const img = p.cover ? `style="background-image:url('${esc(p.cover)}')"` : '';
  // 공간 페이지(청카·딩가동·내일더하기)에서는 그 공간 꼬리표만 보여 줍니다
  const tags = only ? [only] : joinPlaces(p.tags || []).filter(t => t !== '청소년활동' && !HIDE_TAGS.includes(t)).slice(0, 3);
  return `<a class="news-card" href="post.html?id=${encodeURIComponent(p.id)}">
    <div class="thumb" ${img} role="img" aria-label="${esc(p.title)} 대표 사진"></div>
    <div class="tags">${(tags.length ? tags : (p.tags || []).filter(t => !HIDE_TAGS.includes(t)).slice(0, 1)).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
    <span class="t">${esc(p.title)}</span>
    <span class="d">${fmtDate(p.date)}</span>
  </a>`;
}
async function renderNews(el) {
  const tag = el.dataset.tag;
  const limit = Number(el.dataset.limit || 0);
  let items = (await getNews()).filter(p => !(p.tags || []).includes('보관'));
  if (tag) items = items.filter(p => (p.tags || []).includes(tag));
  // data-any="학사일정|내일더하기+공지": 둘 중 하나라도 맞으면 (+는 '모두 포함')
  if (el.dataset.any) {
    const alts = el.dataset.any.split('|').map(a => a.split('+'));
    items = items.filter(p => alts.some(a => a.every(t => (p.tags || []).includes(t))));
  }
  // data-not="공지,학사일정": 이 꼬리표가 달린 글은 빼기
  if (el.dataset.not) {
    const nots = el.dataset.not.split(',');
    items = items.filter(p => !(p.tags || []).some(t => nots.includes(t)));
  }
  // data-q="정규식": 제목으로 고르기, data-also="글id,글id": 함께 넣을 글
  if (el.dataset.q) {
    const re = new RegExp(el.dataset.q);
    const also = (el.dataset.also || '').split(',').filter(Boolean);
    items = items.filter(p => re.test(p.title || '') || also.includes(p.id));
  }
  if ('main' in el.dataset) items = items.filter(mainOk);
  // data-pin="글id": 그 글을 맨 앞에 고정
  if (el.dataset.pin) {
    const pins = el.dataset.pin.split(',');
    const all = await getNews();
    const pinned = pins.map(id => all.find(p => p.id === id)).filter(Boolean);
    items = [...pinned, ...items.filter(p => !pins.includes(p.id))];
  }
  const total = items.length;
  if (limit) items = items.slice(0, limit);
  // 공지·열린게시판·예산공개는 게시판(목록) 모양으로
  const board = 'board' in el.dataset || BOARD_TAGS.includes(tag);
  el.classList.toggle('board', board);
  if (board) {
    el.innerHTML = items.length ? `<div class="board-head"><span class="bn">번호</span><span class="bt">제목</span><span class="bd">작성일</span></div>` +
      items.map((p, i) => `<a class="board-row" href="post.html?id=${encodeURIComponent(p.id)}"><span class="bn">${total - i}</span><span class="bt">${esc(p.title)}</span><span class="bd">${fmtDate(p.date)}</span></a>`).join('')
      : `<div class="empty">등록된 글이 없습니다.</div>`;
    return;
  }
  el.innerHTML = items.length ? items.map(p => newsCard(p, PLACE_TAGS.includes(tag) ? tag : '')).join('') : `<div class="empty">등록된 소식이 없습니다.</div>`;
}


/* ---------- 메인 슬라이드 ---------- */
// 노션에서 '메인' 꼬리표를 단 글이 있으면 그 글들을, 없으면 사진이 있는 최신 글 6개를 돌려 보여줍니다.
async function renderSlider(el) {
  const all = (await getNews()).filter(p => p.cover && mainOk(p) && !p.noSlide);
  const picked = all.filter(p => (p.tags || []).includes('메인'));
  // '메인' 꼬리표가 없으면 공지·학사일정은 빼고 청소년활동 글만 돌아갑니다.
  const acts = all.filter(p => { const t = p.tags || []; return t.includes('청소년활동') && !t.includes('공지') && !t.includes('학사일정'); });
  const items = (picked.length ? picked : acts).slice(0, 6);
  if (!items.length) { el.remove(); return; }
  const slides = el.querySelector('.slides');
  const dots = el.querySelector('.dots');
  slides.innerHTML = items.map((p, i) => `
    <div class="slide${i === 0 ? ' on' : ''}" style="background-image:url('${esc(p.cover)}')" role="group" aria-roledescription="슬라이드" aria-label="${i + 1} / ${items.length}">
      <div class="cap"><div class="wrap">
        <span class="tag-pill">${esc((p.tags || []).find(t => !HIDE_TAGS.includes(t)) || '소식')}</span>
        <h2>${esc(p.title)}</h2>
        <span class="d">${fmtDate(p.date)}</span>
        <a class="more" href="post.html?id=${encodeURIComponent(p.id)}">자세히 보기 →</a>
      </div></div>
    </div>`).join('');
  dots.innerHTML = items.map((p, i) => `<button type="button" role="tab" aria-selected="${i === 0}" aria-label="${i + 1}번째 소식"><span></span></button>`).join('');
  let cur = 0, timer = null, paused = false;
  const show = n => {
    cur = (n + items.length) % items.length;
    slides.querySelectorAll('.slide').forEach((s, i) => s.classList.toggle('on', i === cur));
    dots.querySelectorAll('button').forEach((d, i) => d.setAttribute('aria-selected', i === cur));
  };
  const start = () => { clearInterval(timer); if (!paused && items.length > 1) timer = setInterval(() => show(cur + 1), 5000); };
  dots.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; show([...dots.children].indexOf(b)); start(); });
  el.querySelector('.prev').addEventListener('click', () => { show(cur - 1); start(); });
  el.querySelector('.next').addEventListener('click', () => { show(cur + 1); start(); });
  const pb = el.querySelector('.pause');
  pb.addEventListener('click', () => {
    paused = !paused;
    pb.setAttribute('aria-label', paused ? '자동 넘김 다시 시작' : '자동 넘김 멈추기');
    pb.innerHTML = paused
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>';
    start();
  });
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) paused = true;
  start();
}

/* ---------- 공지 목록 ---------- */
async function renderNotices(el) {
  const tag = el.dataset.tag || '공지';
  const items = (await getNews()).filter(p => (p.tags || []).includes(tag) && !(p.tags || []).includes('보관')).slice(0, Number(el.dataset.limit || 5));
  const SPACES = ['딩가동2번지', '딩가동4번지', '청카', '내일더하기'];
  el.innerHTML = items.length ? items.map(p => {
    const sp = SPACES.filter(t => (p.tags || []).includes(t));
    // 공간을 하나만 고르면 그 이름, 넷 다 고르면 '전체', 둘이나 셋이면 '여러 공간'
    const name = sp.length === 4 ? '전체' : sp.length > 1 ? '여러 공간' : sp[0];
    const badge = name && !el.dataset.tag ? `<span class="sp sp-${sp.length > 1 ? 4 : SPACES.indexOf(name)}">${name}</span>` : '';
    return `<li><a href="post.html?id=${encodeURIComponent(p.id)}">${badge}<span class="nt">${esc(p.title)}</span><span class="nd">${fmtDate(p.date)}</span></a></li>`;
  }).join('') : '<li class="muted" style="padding:14px 4px">등록된 글이 없습니다.</li>';
}

/* ---------- 딩가동 사이트 글 ---------- */
async function renderDingga(el) {
  const data = await getJSON(`/api/dingga?space=${el.dataset.dingga}`, null);
  if (!data || (!(data.events || []).length && !(data.photos || []).length && !(data.notices || []).length)) { el.innerHTML = ''; return; }
  const notices = (data.notices || []).slice(0, 5).map(e => `<li><a href="${esc(e.url)}" target="_blank" rel="noopener"><span class="nt">${esc(e.title)}</span><span class="nd">${esc(e.date)}</span></a></li>`).join('');
  const photos = (data.photos || []).slice(0, 4).map(p => `<a class="news-card" href="${esc(p.url)}" target="_blank" rel="noopener">
      <div class="thumb" style="${p.thumb ? `background-image:url('${esc(p.thumb)}')` : ''}" role="img" aria-label="${esc(p.title)}"></div>
      <span class="t">${esc(p.title)}</span></a>`).join('');
  const events = (data.events || []).slice(0, 4).map(e => `<li><a href="${esc(e.url)}" target="_blank" rel="noopener"><span class="nt">${esc(e.title)}</span><span class="nd">${esc(e.date)}</span></a></li>`).join('');
  el.innerHTML = `<h3 style="margin-top:28px">딩가동 사이트 최신 글 <span class="muted" style="font-size:14px;font-weight:500">자동으로 가져와요</span></h3>
    ${notices ? `<div class="dingga-notice"><h4>공지사항</h4><ul class="notice-list">${notices}</ul></div>` : ''}
    ${photos ? `<div class="grid4 dingga-photos" style="margin-top:14px">${photos}</div>` : ''}
    ${events ? `<ul class="notice-list" style="margin-top:18px">${events}</ul>` : ''}`;
}

/* ---------- 딩가동 소식: 왼쪽 사진(한 줄 4개, 두 줄) + 오른쪽 게시판 ---------- */
async function renderSpaceNews(el) {
  const tag = el.dataset.spaceNews;
  const [data, news] = await Promise.all([getJSON(`/api/dingga?space=${el.dataset.dingga}&v=3`, null), getNews()]);
  const d = data || {};
  const ours = news.filter(p => (p.tags || []).includes(tag) && !(p.tags || []).includes('보관') && p.cover);
  const site = (d.photos || []).filter(p => p.thumb || p.image).map(p => ({ ...p, thumb: p.image || p.thumb }));
  // 최근 45일 안에 올라온 딩가동 공지 중 그림이 있는 글을 맨 앞에(최대 2개). 홈페이지에 같은 제목이 있으면 뺍니다.
  const plain = t => String(t || '').replace(/\[[^\]]*\]|\s/g, '');
  const since = Date.now() - 45 * 864e5;
  const fresh = (d.notices || []).filter(n => n.image && Date.parse(n.date) > since && !ours.some(p => plain(p.title) === plain(n.title))).slice(0, 2);
  const cards = [...fresh.map(n => ({ href: n.url, ext: true, img: n.image, t: n.title, sub: `공지 · ${fmtDate(n.date)}` })),
                 ...site.slice(0, 3).map(p => ({ href: p.url, ext: true, img: p.thumb, t: p.title, sub: '딩가동 사이트' })),
                 ...ours.slice(0, 3).map(p => ({ href: `post.html?id=${encodeURIComponent(p.id)}`, img: p.cover, t: p.title, sub: fmtDate(p.date) }))].slice(0, 8);
  const more = [...site.slice(3), ...ours.slice(3)];
  while (cards.length < 8 && more.length) { const p = more.shift(); cards.push(p.thumb ? { href: p.url, ext: true, img: p.thumb, t: p.title, sub: '딩가동 사이트' } : { href: `post.html?id=${encodeURIComponent(p.id)}`, img: p.cover, t: p.title, sub: fmtDate(p.date) }); }
  const rows = [...(d.notices || []).map(x => ({ ...x, k: '공지' })), ...(d.events || []).map(x => ({ ...x, k: '행사' }))]
    .sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 7);
  el.innerHTML = `
    <div class="nn-photos sn-photos">${cards.map(c => `<a class="news-card" href="${esc(c.href)}"${c.ext ? ' target="_blank" rel="noopener"' : ''}>
      <div class="thumb" style="background-image:url('${esc(c.img)}')" role="img" aria-label="${esc(c.t)}"></div>
      <span class="t">${esc(c.t)}</span><span class="d">${esc(c.sub)}</span></a>`).join('') || '<div class="empty">등록된 소식이 없습니다.</div>'}</div>
    <div class="nn-board">
      <h3>공지 · 행사</h3>
      ${rows.length ? `<div class="board">${rows.map(r => `<a class="board-row" href="${esc(r.url)}" target="_blank" rel="noopener"><span class="bt"><em class="sn-k ${r.k === '공지' ? 'n' : 'e'}">${r.k}</em>${esc(r.title)}</span><span class="bd">${esc((r.date || '').slice(2).replace(/-/g, '.'))}</span></a>`).join('')}</div>` : '<p class="muted">등록된 글이 없습니다.</p>'}
      <a class="more" href="https://dingga.jungnang.go.kr/bbs/sub5_1" target="_blank" rel="noopener">딩가동 사이트에서 보기 ↗</a>
    </div>`;
}

/* ---------- 연혁 ---------- */
// 연혁을 세 시기로 묶어 접고 펼칩니다(오래된 시기부터). 처음에는 모두 접어 둡니다.
const ERAS = [
  { from: 2005, to: 2012, range: '2005 ~ 2012', type: '임의단체', title: '첫 소절을 부르다', desc: '쉼터, 지역아동센터, 소년원 그리고 지역사회에서 토요음악교실을 통해 청소년들과 함께한 시작!' },
  { from: 2013, to: 2020, range: '2013 ~ 2020', type: '비영리 민간단체', title: '화음을 쌓다', desc: '가방공장이던 묵동 지하를 청소년들과 함께 꾸며 만들고, 지역사회 이웃과 목소리를 모아 지켜 온 공간!' },
  { from: 2021, to: 9999, range: '2021 ~ 현재', type: '비영리 사단법인', title: '합주는 계속된다', desc: '비영리 사단법인으로 청카·딩가동·내일더하기를 운영하며, 지역사회와 함께 계속되는 합주!' }
];
async function renderHistory(el) {
  const data = await getJSON('data/history.json', null) || [];
  // 설립·개소·수상·위탁 같은 큰 사건은 굵게 표시합니다.
  const big = /설립|비영리|등록|시작|발족|지정|공간상|수상|표창|우수상|S등급|이전|공익법인|1위/;
  const year = g => `
    <li class="hy" id="hy-${esc(g.y)}">
      <h3>${esc(g.y)}</h3>
      <div class="hy-body">
        <ul>${g.items.map(t => {
          const m = t.match(/^([\d.~ ]+)\s(.*)$/);
          const txt = m ? m[2] : t;
          return `<li${big.test(txt) ? ' class="big"' : ''}>${m ? `<span class="md">${esc(m[1].trim())}</span>` : ''}<span>${esc(txt).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}</span></li>`;
        }).join('')}</ul>
        ${(g.photos || []).length ? `<div class="hy-photos">${g.photos.map(p => `
          <${p.id ? 'a' : 'div'} class="hy-ph"${p.id ? ` href="post.html?id=${encodeURIComponent(p.id)}"` : ''} title="${esc(p.title)}">
            <img src="${esc(p.src)}" alt="" loading="lazy"><span>${esc(p.title)}</span>
          </${p.id ? 'a' : 'div'}>`).join('')}</div>` : ''}
      </div>
    </li>`;
  el.innerHTML = ERAS.map((e, n) => {
    const ys = data.filter(g => +g.y >= e.from && +g.y <= e.to);
    if (!ys.length) return '';
    const eraOpen = n === ERAS.length - 1 && matchMedia('(min-width: 901px)').matches && /history/.test(location.pathname);
    return `<details class="era"${eraOpen ? ' open' : ''}>
      <summary>
        <span class="era-range">${e.range}<span class="era-tog" aria-hidden="true"></span></span>
        <span class="era-main"><span class="era-type">${e.type}</span><strong>${e.title}</strong><span class="era-desc">${e.desc}</span></span>
      </summary>
      <ol class="hy-line">${ys.map(year).join('')}</ol>
    </details>`;
  }).join('');
  if (location.hash.startsWith('#hy-')) {
    const t = document.querySelector(location.hash);
    if (t) { t.closest('details').open = true; t.scrollIntoView(); }
  }
}

/* ---------- 유튜브 ---------- */
function videoCard(v) {
  return `<div class="video">
    <div class="frame">
      <img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy">
      <button class="play" data-id="${esc(v.id)}" aria-label="${esc(v.title || '영상')} 재생">
        <span><svg width="22" height="22" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span>
      </button>
    </div>
    <span class="vt">${esc(v.title || '')}</span>
  </div>`;
}
async function renderVideos(el) {
  // data-one="영상ID|제목": 정해 둔 영상 하나만
  if (el.dataset.one) {
    const [id, title] = el.dataset.one.split('|');
    el.innerHTML = videoCard({ id, title });
  }
  const q = el.dataset.q;
  if (el.dataset.one) { bindPlay(el); return; }
  let data = await getJSON(q ? `/api/videos?v=4&q=${encodeURIComponent(q)}${el.dataset.x ? `&x=${encodeURIComponent(el.dataset.x)}` : ''}${el.dataset.list ? `&list=${el.dataset.list}` : ''}` : '/api/videos?v=4', null);
  if (!q && (!data || !(data.items || []).length)) data = await getJSON('data/videos.json', null);
  const items = ((data && data.items) || []).slice(0, Number(el.dataset.limit || 3));
  if (!items.length && q) { (el.closest('[data-hide-empty]') || el).hidden = true; return; }
  el.innerHTML = items.map(videoCard).join('');
  bindPlay(el);
}
function bindPlay(el) {
  el.addEventListener('click', e => {
    const b = e.target.closest('.play');
    if (!b) return;
    const f = b.parentElement;
    f.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.id}?autoplay=1" title="유튜브 영상" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  });
}

/* ---------- 소식 목록 페이지 ---------- */
async function renderNewsPage(el) {
  const tags = ['전체', '청소년활동', '공지', '청카', '딩가동2번지', '딩가동4번지', '내일더하기', '문화예술', '진로', '캠프', '자치', '상상날개', '열린게시판', '예산공개', '자료실'];
  const bar = document.querySelector('[data-filters]');
  let current = qs('tag') || '전체';
  const draw = async () => {
    bar.innerHTML = tags.map(t => `<button type="button" class="${t === current ? 'on' : ''}" data-t="${t}">${t}</button>`).join('');
    el.dataset.tag = current === '전체' ? '' : current;
    // 일반자료실 글은 '전체' 목록에 섞지 않고 '자료실'을 눌렀을 때만 보여 줍니다
    el.dataset.not = current === '전체' ? '자료실' : '';
    el.dataset.limit = String(shown);
    await renderNews(el);
    const all = (await getNews()).filter(p => !(p.tags || []).includes('보관') && (current === '전체' ? !(p.tags || []).includes('자료실') : (p.tags || []).includes(current)));
    moreBtn.hidden = all.length <= shown;
    count.textContent = `${all.length}개의 글`;
  };
  const STEP = matchMedia('(max-width: 700px)').matches ? 12 : 24;
  let shown = STEP;
  const moreBtn = document.createElement('button');
  moreBtn.type = 'button'; moreBtn.className = 'btn btn-line more-btn'; moreBtn.textContent = '더 보기';
  moreBtn.addEventListener('click', () => { shown += STEP; draw(); });
  el.after(moreBtn);
  const count = document.createElement('p');
  count.className = 'muted count';
  bar.after(count);
  bar.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    current = b.dataset.t;
    shown = STEP;
    history.replaceState(null, '', current === '전체' ? 'news.html' : `news.html?tag=${encodeURIComponent(current)}`);
    draw();
  });
  draw();
}

/* ---------- 글 상세 ---------- */
async function renderPost(el) {
  const id = qs('id');
  let post = null;
  // 서버가 본문까지 넣어 보낸 화면이면 그대로 씁니다(functions/post.js). 다시 불러오지 않습니다.
  const ready = el.dataset.ready && el.querySelector('.body');
  if (ready) post = { ...JSON.parse(el.dataset.ready), html: ready.innerHTML };
  else if (id && id.startsWith('cl-')) post = await getJSON(`data/archive/posts/${encodeURIComponent(id)}.json`, null);
  else if (id) post = await getJSON(`/api/post/${encodeURIComponent(id)}`, null);
  if (!post) {
    const p = (await getNews()).find(x => x.id === id);
    if (p) post = { ...p, html: `<p>${esc(p.summary || '')}</p>${p.source ? `<p><a class="more" href="${esc(p.source)}">원문 전체 보기 →</a></p>` : ''}` };
  }
  if (!post) { el.innerHTML = '<div class="empty">글을 찾을 수 없습니다.</div>'; document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' })); return; }
  document.title = `${post.title} | 1318상상발전소`;
  { const c = document.querySelector('link[rel=canonical]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'canonical' })); c.href = 'https://www.1318house.org/post?id=' + encodeURIComponent(id); }
  el.innerHTML = `
    <a class="more" href="news.html">← 소식 목록</a>
    <h1 style="margin-top:20px">${esc(post.title)}</h1>
    <div class="meta">${fmtDate(post.date)} ${(post.tags || []).filter(t => !HIDE_TAGS.includes(t)).map(t => `<a class="tag" href="news.html?tag=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</div>
    <div class="body">${ready ? '' : post.html || ''}</div>
    <div class="share">
      <button type="button" class="btn btn-line" id="blog-copy">네이버 블로그용 복사</button>
      <button type="button" class="btn btn-line" id="link-copy">글 주소 복사</button>
      <span class="muted" id="copy-msg" role="status"></span>
    </div>`;
  if (ready) el.querySelector('.body').replaceWith(ready);
  const msg = el.querySelector('#copy-msg');
  const say = t => { msg.textContent = t; setTimeout(() => { msg.textContent = ''; }, 4000); };
  const pageUrl = location.href;
  el.querySelector('#link-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(pageUrl); say('주소가 복사되었습니다.'); } catch (e) { say('복사하지 못했습니다. 주소창의 주소를 직접 복사해 주십시오.'); }
  });
  el.querySelector('#blog-copy').addEventListener('click', async () => {
    const html = `<h2>${esc(post.title)}</h2>${post.html || ''}<p><br></p><p>원문: <a href="${esc(pageUrl)}">${esc(pageUrl)}</a></p><p>#1318상상발전소 #청소년 #중랑구</p>`;
    const text = el.querySelector('.body').innerText + `\n\n원문: ${pageUrl}`;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]);
      say('복사되었습니다. 네이버 블로그 글쓰기 화면 본문에 붙여넣기(Ctrl+V) 하십시오.');
    } catch (e) {
      const box = document.createElement('div'); box.contentEditable = 'true'; box.innerHTML = html;
      box.style.cssText = 'position:fixed;left:-9999px'; document.body.append(box);
      const r = document.createRange(); r.selectNodeContents(box); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      const ok = document.execCommand('copy'); box.remove(); sel.removeAllRanges();
      say(ok ? '복사되었습니다. 네이버 블로그 글쓰기 화면에 붙여넣기 하십시오.' : '복사하지 못했습니다.');
    }
  });
}


// 메인 팝업: 노션 '소식'에서 '팝업' 꼬리표를 단 글을 최근 순으로 최대 3개 띄웁니다.
// 여러 개면 한 창 안에서 넘겨 볼 수 있고, '오늘 하루 보지 않기'를 누르면 그날은 다시 뜨지 않습니다.
// 팝업 사진은 원본이 커서 늦게 뜨므로 줄인 사진을 씁니다 (실패하면 원본).
// 유튜브 주소에서 영상 ID만 꺼냅니다 (watch?v=, youtu.be/, shorts/, embed/ 모두)
function ytId(u) {
  const m = String(u || '').match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  return m ? m[1] : '';
}
// 쇼츠(세로 영상)인지: 주소에 /shorts/ 가 있으면 세로로 보여 줍니다
const isShort = u => /\/shorts\//.test(String(u || ''));
function popupImg(p) {
  const src = /^https:\/\/prod-files|amazonaws/.test(p.cover) ? location.origin + '/api/cover/' + p.id : new URL(p.cover, location.href).href;
  return 'https://wsrv.nl/?url=' + encodeURIComponent(src) + '&w=900&output=webp&q=85';
}
async function renderPopup() {
  const items = (await getNews()).filter(x => !x.archive && (x.tags || []).includes('팝업')).slice(0, 3);
  if (!items.length) return;
  const key = 'popup-hide-' + items.map(p => p.id).join(',');
  const today = new Date().toISOString().slice(0, 10);
  try { if (localStorage.getItem(key) === today) return; } catch (e) {}
  const box = document.createElement('div');
  box.className = 'popup-bg';
  box.innerHTML = `
    <div class="popup${items.some(p => ytId(p.video) && !isShort(p.video)) ? ' has-video' : ''}" role="dialog" aria-modal="true" aria-label="알림">
      ${items.map((p, i) => ytId(p.video) ? `
      <div class="popup-body popup-video"${i ? ' hidden' : ''} data-yt="${ytId(p.video)}">
        <div class="pv-frame${isShort(p.video) ? ' short' : ''}"><iframe title="${esc(p.title)} 영상" ${i ? 'data-src' : 'src'}="https://www.youtube-nocookie.com/embed/${ytId(p.video)}?rel=0&playsinline=1&autoplay=1&mute=1" allow="autoplay; accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
        ${(p.tags || []).includes('보관')
          ? `<a class="pv-link" href="https://www.youtube.com/watch?v=${ytId(p.video)}" target="_blank" rel="noopener">${esc(p.title)} <span>유튜브에서 보기 →</span></a>`
          : `<a class="pv-link" href="post.html?id=${encodeURIComponent(p.id)}">${esc(p.title)} <span>자세히 보기 →</span></a>`}
      </div>` : `
      <a href="post.html?id=${encodeURIComponent(p.id)}" class="popup-body"${i ? ' hidden' : ''}>
        ${p.cover ? `<img src="${esc(popupImg(p))}" onerror="this.onerror=null;this.src='${esc(p.cover)}'" alt="${esc(p.title)} (누르면 원글로 이동)">` : `<strong>${esc(p.title)}</strong>${p.summary ? `<span>${esc(p.summary)}</span>` : ''}`}
      </a>`).join('')}
      ${items.length > 1 ? `
      <div class="popup-nav">
        <button type="button" data-act="prev" aria-label="이전 알림">‹</button>
        <span class="popup-count" aria-live="polite">1 / ${items.length}</span>
        <button type="button" data-act="next" aria-label="다음 알림">›</button>
      </div>` : ''}
      <div class="popup-foot">
        <button type="button" data-act="today">오늘 하루 보지 않기</button>
        <button type="button" data-act="close">닫기</button>
      </div>
    </div>`;
  const pages = [...box.querySelectorAll('.popup-body')];
  let cur = 0;
  const show = n => {
    cur = (n + pages.length) % pages.length;
    pages.forEach((el, i) => {
      el.hidden = i !== cur;
      // 영상: 보이는 칸만 불러오고, 넘기면 멈추도록 다시 넣습니다
      const f = el.querySelector('iframe');
      if (f) { const u = f.getAttribute('src') || f.dataset.src; f.dataset.src = u; if (i === cur) f.src = u; else f.removeAttribute('src'); }
    });
    const c = box.querySelector('.popup-count'); if (c) c.textContent = `${cur + 1} / ${pages.length}`;
  };
  const close = () => { box.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => {
    if (e.key === 'Escape') close();
    else if (pages.length > 1 && e.key === 'ArrowRight') show(cur + 1);
    else if (pages.length > 1 && e.key === 'ArrowLeft') show(cur - 1);
  };
  box.addEventListener('click', e => {
    const act = e.target.closest('button')?.dataset.act;
    if (act === 'today') { try { localStorage.setItem(key, today); } catch (err) {} close(); }
    else if (act === 'close' || e.target === box) close();
    else if (act === 'next') show(cur + 1);
    else if (act === 'prev') show(cur - 1);
  });
  // 휴대폰에서 옆으로 밀어 넘기기
  let sx = null;
  box.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', e => {
    if (sx === null || pages.length < 2) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1));
  });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(box);
  box.querySelector('[data-act="close"]').focus();
}


// 꿈지원사업: 분야 꼬리표가 붙은 가장 최근 사진을 대표사진으로
async function renderCoverTag(el) {
  const all = (await getNews()).filter(x => x.cover && (x.tags || []).includes(el.dataset.coverTag));
  // data-cover-prefer: 대표로 보여줄 사업 이름(정규식). 맞는 글이 있으면 그 사진을 먼저 씁니다.
  const pref = el.dataset.coverPrefer ? new RegExp(el.dataset.coverPrefer) : null;
  const p = (pref && all.find(x => pref.test(x.title))) || all[0];
  if (p) el.style.backgroundImage = `url('${p.cover.replace(/'/g, "%27")}')`;
}


/* ---------- Q&A 게시판 ---------- */
async function renderQna(el) {
  const form = document.querySelector('[data-qna-form]');
  const msg = form.querySelector('[data-qna-msg]');
  const openBtn = document.querySelector('[data-qna-open]');
  openBtn.addEventListener('click', () => { form.hidden = false; form.querySelector('input').focus(); });
  form.querySelector('[data-qna-cancel]').addEventListener('click', () => { form.hidden = true; });
  const body = it => `<div class="qna-body"><p class="qna-q">${esc(it.question).replace(/\n/g, '<br>')}</p>${it.answer ? `<div class="qna-a"><strong>답변${it.answerDate ? ` · ${esc(it.answerDate)}` : ''}</strong><p>${esc(it.answer).replace(/\n/g, '<br>')}</p></div>` : '<p class="qna-wait">답변을 준비하고 있습니다.</p>'}</div>`;
  const load = async () => {
    el.innerHTML = '<p class="muted">불러오는 중…</p>';
    const r = await fetch('/api/qna').then(x => x.json()).catch(() => ({ items: [] }));
    const items = r.items || [];
    if (!items.length) { el.innerHTML = `<p class="empty">${r.error ? esc(r.error) : '아직 등록된 질문이 없습니다. 첫 질문을 남겨 주세요.'}</p>`; return; }
    el.innerHTML = '<div class="board-head"><span>번호</span><span>제목</span><span>작성일</span></div>' + items.map((it, i) => `
      <div class="qna-item" data-id="${esc(it.id)}">
        <button type="button" class="board-row">
          <span class="bn">${items.length - i}</span>
          <span class="bt">${it.secret ? '🔒 ' : ''}${esc(it.title)} <em class="qna-state ${it.answered ? 'done' : ''}">${it.answered ? '답변완료' : '답변대기'}</em><small class="qna-by">${esc(it.author)}</small></span>
          <span class="bd">${esc(it.date)}</span>
        </button>
        <div class="qna-open" hidden>${it.secret ? `<form class="qna-pw"><label>비밀번호 <input inputmode="numeric" maxlength="4" pattern="\\d{4}" required></label><button class="btn btn-line" type="submit">확인</button><span class="qna-err"></span></form>` : body(it)}</div>
      </div>`).join('');
    el.querySelectorAll('.qna-item').forEach(box => {
      const panel = box.querySelector('.qna-open');
      box.querySelector('.board-row').addEventListener('click', () => { panel.hidden = !panel.hidden; const i = panel.querySelector('input'); if (i && !panel.hidden) i.focus(); });
      const pw = panel.querySelector('.qna-pw');
      if (pw) pw.addEventListener('submit', async e => {
        e.preventDefault();
        const res = await fetch('/api/qna', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'view', id: box.dataset.id, password: pw.querySelector('input').value }) }).then(x => x.json()).catch(() => ({ error: '잠시 후 다시 시도해 주세요.' }));
        if (res.item) panel.innerHTML = body(res.item); else pw.querySelector('.qna-err').textContent = res.error || '확인하지 못했습니다.';
      });
    });
  };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(form);
    msg.textContent = '등록하는 중…';
    const res = await fetch('/api/qna', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'write', title: f.get('title'), author: f.get('author'), password: f.get('password'), question: f.get('question'), secret: !!f.get('secret'), website: f.get('website') }) }).then(x => x.json()).catch(() => ({ error: '잠시 후 다시 시도해 주세요.' }));
    if (res.ok) { form.reset(); form.hidden = true; msg.textContent = ''; await load(); alertBox('질문이 등록되었습니다. 답변은 이 게시판에서 확인하실 수 있습니다.'); }
    else msg.textContent = res.error || '등록하지 못했습니다.';
  });
  const alertBox = t => { const p = document.createElement('p'); p.className = 'qna-done'; p.textContent = t; el.before(p); setTimeout(() => p.remove(), 6000); };
  load();
}

document.addEventListener('DOMContentLoaded', () => {
  renderChrome();
  document.querySelectorAll('[data-slider]').forEach(renderSlider);
  document.querySelectorAll('[data-qna]').forEach(renderQna);
  document.querySelectorAll('[data-cover-tag]').forEach(renderCoverTag);
  if (document.querySelector('[data-slider]')) renderPopup();
  document.querySelectorAll('[data-history]').forEach(renderHistory);
  document.querySelectorAll('[data-notice]').forEach(renderNotices);
  document.querySelectorAll('[data-space-news]').forEach(renderSpaceNews);
  document.querySelectorAll('[data-dingga]:not([data-space-news])').forEach(renderDingga);
  document.querySelectorAll('[data-hometax]').forEach(a => a.href = SITE.hometax);
  document.querySelectorAll('[data-news]').forEach(renderNews);
  document.querySelectorAll('[data-videos]').forEach(renderVideos);
  document.querySelectorAll('[data-news-page]').forEach(renderNewsPage);
  document.querySelectorAll('[data-post]').forEach(renderPost);
  // 소식이 늦게 불러와져도 메뉴에서 고른 공간(#ding2 등) 위치로 정확히 이동
  if (location.hash) {
    const go = () => { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); };
    getNews().then(() => setTimeout(go, 300));
  }
});
window.addEventListener('hashchange', () => { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); });

// 꿈지원사업 작은 메뉴: 지금 보고 있는 분야 표시
document.addEventListener('DOMContentLoaded', () => {
  const links = [...document.querySelectorAll('.subnav a[href^="#"]')];
  if (!links.length) return;
  const fit = () => { const h = document.querySelector('.site-header'); const sn = document.querySelector('.subnav'); if (h && sn) sn.style.top = (h.offsetHeight - 1) + 'px'; };
  setTimeout(fit, 0); addEventListener('resize', fit);
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  links.forEach(a => { const t = document.querySelector(a.getAttribute('href')); if (t) io.observe(t); });
});


/* ---------- 일정: 달력 + 다가오는 일정 (노션 '일정' 데이터베이스) ---------- */
const CAL_SP = { '청카': '#C2491D', '딩가동2번지': '#2E8B57', '딩가동4번지': '#1F9BB0', '내일더하기': '#7A5BD6', '법인': '#3E6FD8', '공동활동': '#D9A400', '삼성배움터': '#D4508A' };
const CAL_W = ['일', '월', '화', '수', '목', '금', '토'];
const kstToday = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const ymd = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
// 여러 날 일정이면 시작~종료 날짜 모두에 점을 찍습니다
const onDay = (e, key) => e.d === key || (e.end && e.d <= key && key <= e.end);
async function renderSchedule(row) {
  const data = await getJSON('/api/events', null);
  const ev = (data && data.items) || [];
  const today = kstToday();
  const upcoming = ev.filter(e => (e.end || e.d) >= today);
  // 다가오는 일정이 없으면 이 줄을 통째로 숨깁니다
  if (!upcoming.length) { row.remove(); return; }
  const calEl = row.querySelector('[data-calendar]');
  const listEl = row.querySelector('[data-upcoming]');
  let y = +today.slice(0, 4), m = +today.slice(5, 7) - 1;
  const drawCal = () => {
    const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    let cells = '';
    for (let i = 0; i < first; i++) cells += '<span></span>';
    for (let d = 1; d <= days; d++) {
      const key = ymd(y, m, d);
      const es = ev.filter(e => onDay(e, key));
      const tip = es.map(e => e.t).join(', ');
      cells += `<span class="cal-d${es.length ? ' has' : ''}${(first + d - 1) % 7 === 0 ? ' sun' : ''}${key === today ? ' today' : ''}"${tip ? ` title="${esc(tip)}"` : ''}>${d}<em>${es.slice(0, 3).map(e => `<i style="background:${CAL_SP[e.sp] || '#888'}"></i>`).join('')}</em></span>`;
    }
    calEl.innerHTML = `<div class="cal-box">
      <div class="cal-top"><strong>${y}년 ${m + 1}월</strong><span><button type="button" data-m="-1" aria-label="이전 달">‹</button><button type="button" data-m="1" aria-label="다음 달">›</button></span></div>
      <div class="cal-grid cal-w">${CAL_W.map(w => `<span>${w}</span>`).join('')}</div>
      <div class="cal-grid">${cells}</div>
      <div class="cal-legend">${Object.entries(CAL_SP).map(([k, c]) => `<span><i style="background:${c}"></i>${k}</span>`).join('')}</div>
    </div>`;
  };
  calEl.addEventListener('click', e => {
    const b = e.target.closest('button[data-m]'); if (!b) return;
    m += +b.dataset.m; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; }
    drawCal();
  });
  drawCal();
  row.classList.toggle('few', upcoming.length <= 6);
  listEl.innerHTML = upcoming.slice(0, 12).map(e => {
    const dt = new Date(e.d + 'T00:00:00');
    const ed = e.end ? new Date(e.end + 'T00:00:00') : null;
    const date = `<b>${dt.getMonth() + 1}.${dt.getDate()}</b><span>${CAL_W[dt.getDay()]}${ed ? ` ~${ed.getMonth() + 1}.${ed.getDate()}` : ''}</span>`;
    const body = `<div class="up-date">${date}</div><div class="up-ev"><strong>${esc(e.t)}</strong><span>${esc(e.sp)}${e.time ? ' · ' + e.time : ''}</span></div>`;
    return `<li style="--c:${CAL_SP[e.sp] || '#888'}">${e.post ? `<a href="post.html?id=${encodeURIComponent(e.post)}">${body}</a>` : body}</li>`;
  }).join('');
}
document.querySelectorAll('[data-schedule]').forEach(renderSchedule);

// 넓은 화면(PC)에서는 임원 현황을 펼쳐 두고, 휴대폰에서는 접어 둡니다.
document.querySelectorAll('details[data-open-wide]').forEach(d => { if (matchMedia('(min-width: 901px)').matches) d.open = true; });

// 긴 글은 몇 줄만 보이고 '펼쳐보기'로 엽니다 (data-clamp="줄 수")
// PC(901px 이상)에서는 펼쳐보기 없이 전부 보여 주고, 휴대폰에서만 접습니다.
if (!matchMedia('(min-width: 901px)').matches) document.querySelectorAll('[data-clamp]').forEach(el => {
  el.style.setProperty('--lines', el.dataset.clamp);
  el.classList.add('clamp');
  if (el.scrollHeight <= el.clientHeight + 4) { el.classList.remove('clamp'); return; }
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'clamp-btn'; b.textContent = '펼쳐보기 +';
  b.addEventListener('click', () => { const open = el.classList.toggle('clamp'); b.textContent = open ? '펼쳐보기 +' : '접기 −'; });
  el.after(b);
});

// 법인소개 '숫자로 보는 1318': 노션 '활동 실적' 표에서 숫자를 읽어 바꿉니다 (못 읽으면 페이지에 적힌 숫자 그대로).
document.querySelectorAll('[data-stats]').forEach(async el => {
  const data = await getJSON('/api/stats', null);
  const items = (data && data.items) || [];
  if (!items.length) return;
  el.classList.toggle('five', items.length === 5);
  el.innerHTML = items.map(x => `<div class="nb"><b>${x.pre ? `<small class="pre">${esc(x.pre)}</small>` : ''}${esc(x.n)}${x.u ? `<small>${esc(x.u)}</small>` : ''}</b><strong>${esc(x.t)}</strong>${x.d ? `<span>${esc(x.d)}</span>` : ''}</div>`).join('');
});

// 카카오톡 문의: PC에서는 바로 대화창(작은 창)으로, 휴대폰에서는 카카오톡 앱으로 엽니다.
document.addEventListener('click', e => {
  const a = e.target.closest('a[href*="pf.kakao.com"]');
  if (!a || matchMedia('(max-width: 900px)').matches) return;
  e.preventDefault();
  const url = /\/chat$/.test(a.href) ? a.href : a.href.replace(/\/?$/, '/chat');
  const w = 420, h = 680;
  const kakaoChatWin = window.open(url, 'kakao', `width=${w},height=${h},left=${Math.round(screen.availWidth - w - 40)},top=${Math.round((screen.availHeight - h) / 2)},scrollbars=yes,resizable=yes`);
  if (!kakaoChatWin) location.href = url;
});

// 아직 열리지 않은 신청 버튼: 누르면 안내 창을 띄웁니다 (data-closed-msg)
document.addEventListener('click', e => {
  const a = e.target.closest('[data-closed-msg]');
  if (!a) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const box = document.createElement('div');
  box.className = 'cmsg';
  box.innerHTML = `<div class="cmsg-in" role="dialog" aria-modal="true"><p>${a.dataset.closedMsg}</p><div class="cmsg-act"><a class="btn btn-accent" href="${SITE.kakao}" target="_blank" rel="noopener">카카오톡 채널 문의</a><button type="button" class="btn btn-line" data-x>닫기</button></div></div>`;
  const close = () => box.remove();
  box.addEventListener('click', ev => { if (ev.target === box || ev.target.closest('[data-x]')) close(); });
  document.addEventListener('keydown', function k(ev) { if (ev.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
  document.body.append(box);
  box.querySelector('[data-x]').focus();
}, true);

// 정해진 날(data-before) 전까지는 이전 안내(data-before-html)를 보여 줍니다. 그날부터는 페이지에 적힌 새 안내가 그대로 보입니다.
document.querySelectorAll('[data-before]').forEach(el => { if (kstToday() < el.dataset.before) el.innerHTML = el.dataset.beforeHtml; });
