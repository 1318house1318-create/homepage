"""청카 · 딩가동2번지 · 딩가동4번지 기관별 페이지를 만듭니다. (예전 홈페이지·딩가동 사이트 내용 바탕)"""
import json, html
head_src = open('public/space.html', encoding='utf-8').read().split('<body>')[0]
E = html.escape

SPACES = {
 'chungka': dict(
  title='청카', file='chungka.html', tag='청카', kicker='1318상상발전소 청소년 커뮤니티공간',
  logo=None, mascots=[],
  lead='만 13세부터 18세 청소년이라면 누구나 무료로 이용하는 청소년 전용 공간이에요. 밴드·댄스 연습실과 노래방, 쉬어 가는 다락방까지, 청소년의 의견을 모아 청소년에게 필요한 모습으로 꾸몄어요.',
  rows=[('대상','만 13세–18세 청소년 · 무료'),('위치','서울 중랑구 중랑역로 142 지층<br>7호선 중화역 인근'),('운영','화–금 12:00–21:00 · 토–일 12:00–20:00<br>월요일·법정공휴일 휴무'),('문의','02-6212-7905')],
  promise=['오며 가며 인사하기','좋은 말 사용하기 (비속어 사용 X)','사용한 물품은 스스로 정리하기'],
  rooms=[('밴드 연습실','큰 방 · 이용대장 작성 후 무료','band'),('작은 밴드 연습실','소규모 합주 · 이용대장 작성 후 무료','band2'),('댄스 연습실','거울과 음향 · 이용대장 작성 후 무료','dance'),('청소년 전용 노래방','친구들과 마음껏 · 무료','karaoke'),('꿈꾸는 다락방','쉼과 편안함의 공간, 삼삼오오 놀기','attic'),('프로그램실','동아리·공부·과제, 노트북 대여 가능','program'),('카페 · 요리쿡쿡 주방','음료 만들기와 간단한 요리·베이킹','cafe'),('놀거리 · 화장대','웹툰·도서·보드게임·추억의 오락기·PC, 연습용 메이크업 화장대',None)],
  hero_img='media/space/chungka-hall.webp',
  council=('청소년운영위원회 MoA','중1–고3 청소년으로 구성된 청소년 자치기구로 2025년 11기가 활동했어요. 정기회의를 열어 청카 운영과 행사를 직접 기획해요.',['청소년 프로그램 기획 · 청소년 의견 듣기','청소년 봉사 기획','청소년 스스로캠프 기획 (8월)','공간 이용 규칙 건의와 결정','신학기 이벤트 · 상상날개 기획']),
  clubs=[('밴드','엠버스트 크레센도','매주 토 16:00–18:00','밴드대회 참가 · 지역축제 공연봉사 · 버스킹'),('밴드','엠버스트 커넥팅','매주 토 18:00–20:00','밴드대회 참가 · 지역축제 공연봉사 · 버스킹 · 밴드 영상 제작'),('댄스','Attention 어텐션','매주 수 16:30–18:00','댄스대회 참가 · 지역축제 공연봉사 · 댄스 영상 촬영'),('일러스트','펜 & 브러쉬','매주 금 18:00–20:00','웹툰 · 이모티콘 · 홍보물 제작 · 자원봉사'),('사진','뽀또','매주 화 18:00–20:00','출사 · 사진에세이북 제작 · 자원봉사'),('영상','선글라스시네마','매주 토 15:00–17:00','숏폼 영상 제작 · 행사 촬영')],
  club_join=True,
  clubs_note='새 동아리를 만들고 싶다면 언제든 문의하세요. 삼삼오오 청소년이 모이면 그것이 바로 청소년 문화예요.',
  videos=dict(title='청카 동아리 영상', q='엠버스트|어텐션|Attention|M-burst|M burst|펜앤브러쉬|선글라스|뽀또|신학기', x='딩가동|내일더하기|REVERSE|리벌스', list='chungka'),
  dingga=None, links=[],
  map='서울 중랑구 중랑역로 142'),
 'ding2': dict(
  title='딩가동2번지', file='ding2.html', tag='딩가동2번지', kicker='중랑구청소년커뮤니티공간 · 1318상상발전소 위탁운영',
  logo=('assets/logo-ding2.png','중랑구청소년커뮤니티공간 딩가동2번지 로고',900,279), mascots=['ding2-1.png','ding2-2.png'],
  lead='초5부터 고3까지 청소년이라면 누구나 무료로 이용하는 청소년 전용 공간이에요. 청소년들의 자율적인 활동으로 자유로운 쉼, 배움, 도전이 함께하는 곳이에요. 청소년 여러분을 언제나 환영해요.',
  rows=[('대상','12세(초5)–18세(고3) 청소년 · 무료'),('위치','서울 중랑구 면목천로 127 (면목동 1505-9)<br>7호선 면목역 3번 출구 도보 5분'),('운영','화–금 12:00–21:00 · 토 12:00–20:00<br>일·월·법정공휴일 휴무'),('문의','02-2207-7942 / 02-2207-7940 · 1318powerhouse@hanmail.net')],
  promise=['오며 가며 인사하기','좋은 말 사용하기 (비속어 사용 X)','사용한 물품은 스스로 정리하기'],
  rooms=[('중앙홀','함께 모이고 쉬는 넓은 공간','hall'),('중앙홀 2','프로그램과 행사가 열리는 곳','hall2'),('자유놀이공간','보드게임·놀이로 자유롭게','play'),('2층 다락방','아늑하게 쉬는 공간','attic'),('노래방','청소년 전용','karaoke'),('옥상테라스','바깥 바람 쐬는 곳','roof'),('밤의 옥상테라스','불이 켜진 저녁 풍경','night')],
  hero_img='media/space/ding2-front.webp',
  council=('청소년운영위원회 청아리아리','딩가동2번지 운영과 기획 프로그램을 주도하는 청소년운영위원회로, 2026년 5기가 활동하고 있어요.',['공간 운영에 청소년 의견 담기','기획 프로그램 (딩2 손끝 공방, 딩2 휴게소 등)','소식지 만들기','중랑 청소년 꿈축제 참여']),
  clubs=[('자기계발','나두해','정기모임','\'나를 찾아가면서 두려워도 함께 해\' — 해 보지 않은 새로운 영역에 용기 있게 도전해요'),('조립','똑딱스','정기모임','여러 도구로 작품을 완성하며 문제해결력과 창의력을 길러요')],
  clubs_note='',
  videos=dict(title='딩가동2번지 영상', q='딩가동2번지|딩2|재능나눔축제', x='내일더하기|딩가동4번지', list='ding2'),
  dingga='2', links=[('딩가동 사이트 · 청소년 활동','https://dingga.jungnang.go.kr/bbs/sub3_3'),('청아리아리 청소년운영위원회','https://dingga.jungnang.go.kr/page/sub2_2_1')],
  map='서울 중랑구 면목천로 127', prefer='축제|공연|생일|캠프|청아리아리'),
 'ding4': dict(
  title='딩가동4번지', file='ding4.html', tag='딩가동4번지', kicker='중랑구청소년커뮤니티공간 · 1318상상발전소 위탁운영',
  logo=('assets/logo-ding4.png','중랑구청소년커뮤니티공간 딩가동4번지 로고',900,265), mascots=['ding4-1.png','ding4-2.png'],
  lead='중랑구 네 번째 청소년커뮤니티공간이에요. 12세 이상 청소년이라면 누구나 무료로 자유롭게 쉬고, 배우고, 새로운 일에 도전할 수 있어요. 청소년운영위원회 \'딩동댕동\'과 함께 공간을 만들어 가요.',
  rows=[('대상','12세 이상 청소년 · 무료'),('위치','서울 중랑구 봉우재로6길 5 (면목동)<br>경의중앙선 중랑역 4번 출구 도보 10분'),('운영','화–금 12:00–21:00 · 토 12:00–20:00<br>일·월·법정공휴일 휴무'),('문의','02-6493-7942 / 7943 / 7979 · 1318house4@hanmail.net')],
  promise=[],
  rooms=[('1층 홀','자유놀이 공간','hall1'),('2층 전체홀','함께 모이는 넓은 공간','hall2'),('다락방 2곳','아늑하게 쉬는 공간','attic'),('노래방','청소년 전용','karaoke'),('댄스 연습실','거울과 음향','dance'),('주방','요리 활동','kitchen'),('옥상 테라스','바깥 바람 쐬는 곳','roof')],
  hero_img='media/space/ding4-front.webp',
  council=('청소년운영위원회 딩동댕동','\'청소년 의견을 완전히 환영하고, 어떤 활동이든 재미있게!\'라는 뜻을 담은 이름이에요. 13세 이상 청소년이 한 달 2–3번 정기·기획 회의를 하며 딩가동4번지를 함께 만들어요.',['공간 운영 모니터링과 개선 제안','청소년 프로그램 기획과 운영','딩가동4번지 홍보','공간 이용 규칙 만들기']),
  clubs=[('댄스','리벌스 REVERSE','정기 연습','청소년 댄스팀 · 지역축제와 행사 공연')],
  clubs_note='기획 프로그램과 청소년 스스로캠프도 함께 열려요.',
  videos=dict(title='딩가동4번지 영상', q='딩가동4번지|리벌스|REVERSE|Reverse', x='내일더하기', list='ding4'),
  dingga='4', links=[('딩가동 사이트 · 딩가동4번지 소식','https://dingga.jungnang.go.kr/bbs/sub2_7'),('청운위 딩동댕동','https://dingga.jungnang.go.kr/page/sub2_4_1'),('청소년 기획프로그램','https://dingga.jungnang.go.kr/page/sub2_4_2')],
  map='서울 중랑구 봉우재로6길 5', prefer='축제|공연|리벌스|캠프|딩동댕동'),
}

def room(r, pre=''):
    n, d = r[0], r[1]
    img = (pre + r[2]) if len(r) > 2 and r[2] else None
    pic = f'<img src="media/space/{img}.webp" alt="{E(n)}" loading="lazy">' if img else ''
    return f'<div class="room{" has-pic" if img else ""}">{pic}<div class="room-t"><strong>{E(n)}</strong><span>{E(d)}</span></div></div>'

def page(k, s):
    h = head_src.replace('<title>공간 | 1318상상발전소</title>', f'<title>{s["title"]} | 1318상상발전소</title>')
    h = h.replace('<meta property="og:title" content="공간 | 1318상상발전소">', f'<meta property="og:title" content="{s["title"]} | 1318상상발전소">')
    h = h.replace('content="청카, 딩가동2번지, 딩가동4번지 — 1318상상발전소가 운영하는 청소년 공간"', f'content="{E(s["lead"][:80])}"')
    b = ['<body>\n<main class="space-page">']
    # hero
    if s['logo']:
        src, alt, w, hh = s['logo']
        brand = f'<div class="brand-row"><img class="space-logo" src="{src}" alt="{alt}" width="{w}" height="{hh}"><div class="brand-mascots" aria-hidden="true">' + ''.join(f'<img src="assets/mascot/{m}" alt="">' for m in s['mascots']) + f'</div></div>\n      <h1 class="sr-only">{s["title"]}</h1>'
    else:
        brand = f'<h1 class="space-title">{s["title"]}</h1>'
    rows = ''.join(f'<div><strong>{a}</strong><span>{b_}</span></div>' for a, b_ in s['rows'])
    links = ''.join(f'<a class="btn btn-line" href="{u}" target="_blank" rel="noopener">{E(t)} ↗</a>' for t, u in s['links'])
    b.append(f'''
<section class="section space-hero">
  <div class="wrap space-hero-grid">
    <div class="space-hero-text">
      <span class="kicker tag">{s["kicker"]}</span>
      {brand}
      <p class="lead">{s["lead"]}</p>
      <div class="rows">{rows}</div>
      {f'<div class="ext-links">{links}</div>' if links else ''}
    </div>
    {f'<img class="space-hero-photo" src="{s["hero_img"]}" alt="{s["title"]} 전경" width="1400" height="934" style="aspect-ratio:4/3">' if s.get('hero_img') else f'<div class="space-hero-photo" data-cover-tag="{s["tag"]}" data-cover-prefer="{s.get("prefer","")}" role="img" aria-label="{s["title"]} 활동 사진"></div>'}
  </div>
  <nav class="wrap chips space-jump" aria-label="{s["title"]} 안내 바로가기">
    {'<a class="chip" href="#rooms">공간 둘러보기</a>' if s['rooms'] else ''}<a class="chip" href="#council">운영위원회</a><a class="chip" href="#clubs">동아리</a><a class="chip" href="#news">소식</a><a class="chip" href="#visit">오시는 길</a>
  </nav>
</section>''')
    if s['promise']:
        b.append('<section class="section white promise-sec"><div class="wrap"><h2>이용 약속</h2><ol class="promise">' + ''.join(f'<li><span>{i+1}</span>{E(p)}</li>' for i, p in enumerate(s['promise'])) + '</ol></div></section>')
    if s['rooms']:
        b.append('<section class="section" id="rooms"><div class="wrap"><h2>공간 둘러보기</h2><div class="room-grid">' + ''.join(room(r, k + '-') for r in s['rooms']) + '</div></div></section>')
    cn, cd, ci = s['council']
    b.append(f'<section class="section white" id="council"><div class="wrap council"><div><span class="kicker">청소년 자치</span><h2>{E(cn)}</h2><p class="lead">{E(cd)}</p></div><ul class="council-list">' + ''.join(f'<li>{E(x)}</li>' for x in ci) + '</ul></div></section>')
    join = f'<a class="btn btn-accent club-join" href="https://pf.kakao.com/_mPqCd/chat" target="_blank" rel="noopener">동아리 하고 싶어요 클릭!</a>' if s.get('club_join') else ''
    b.append(f'<section class="section" id="clubs"><div class="wrap"><div class="club-head"><h2>동아리</h2>{join}</div>' + (f'<p class="lead" style="margin:8px 0 20px">{E(s["clubs_note"])}</p>' if s['clubs_note'] else '<div style="height:20px"></div>') + '<div class="club-grid">' + ''.join(f'<div class="club"><span class="club-kind">{E(kd)}</span><strong>{E(n)}</strong><span class="club-time">{E(t)}</span>' + (f'<p>{E(a)}</p>' if a else '') + '</div>' for kd, n, t, a in s['clubs']) + '</div></div></section>')
    v = s['videos']
    b.append(f'''<section class="section white" id="news"><div class="wrap">
    <div class="head-row"><div><h2>{s["title"]} 소식</h2></div><a class="more" href="news.html?tag={s["tag"]}">소식 모두 보기 →</a></div>
    <div class="grid5 small" data-news data-tag="{s["tag"]}" data-limit="5" style="margin-top:20px"></div>
    <div class="prog-videos" data-hide-empty><h3>{v["title"]}</h3><div class="grid4" data-videos data-q="{v["q"]}" data-x="{v["x"]}" data-list="{v["list"]}" data-limit="4"></div></div>
    {f'<div style="margin-top:32px" data-dingga="{s["dingga"]}"></div>' if s['dingga'] else ''}
  </div></section>''')
    q = s['map'].replace(' ', '+')
    b.append(f'<section class="section" id="visit"><div class="wrap visit"><div><h2>오시는 길</h2><p class="lead">{E(s["map"])}</p></div><a class="btn btn-line" href="https://map.naver.com/p/search/{q}" target="_blank" rel="noopener">네이버 지도에서 보기 ↗</a></div></section>')
    b.append('\n</main>\n</body>\n</html>\n')
    open('public/' + s['file'], 'w', encoding='utf-8').write(h + '\n'.join(b))

for k, s in SPACES.items(): page(k, s)
print('ok')
