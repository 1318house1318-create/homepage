"""청카 · 딩가동2번지 · 딩가동4번지 기관별 페이지를 만듭니다. (예전 홈페이지·딩가동 사이트 내용 바탕)"""
import json, html
head_src = open('public/space.html', encoding='utf-8').read().split('<body>')[0]
E = html.escape

SPACES = {
 'chungka': dict(
  title='청카', file='chungka.html', tag='청카', kicker='1318상상발전소 청소년커뮤니티공간',
  logo=None, mascots=[],
  lead='만 13세~18세 청소년 누구나 무료로 이용할 수 있는 청소년 전용 공간입니다. 밴드·댄스 연습실, 노래방, 다락방, 프로그램실 등을 갖추고 있으며, 청소년 의견을 반영하여 공간을 조성하였습니다.',
  rows=[('대상','만 13세–18세 청소년 · 무료'),('위치','서울 중랑구 중랑역로 142 지층<br>7호선 중화역 인근'),('운영','화–금 12:00–21:00 · 토–일 12:00–20:00<br>월요일·법정공휴일 휴무'),('문의','02-6212-7905')],
  promise=['오며 가며 선생님과 인사하기','좋은 말 사용하기 (비속어 사용 X)','사용한 물품은 스스로 정리하기'],
  rooms=[('밴드 연습실','큰 방 · 이용대장 작성 후 무료','band-new'),('작은 밴드 연습실','소규모 합주 · 이용대장 작성 후 무료','band2'),('댄스 연습실','거울과 음향 · 이용대장 작성 후 무료','dance'),('청소년 전용 노래방','무료 이용','karaoke'),('꿈꾸는 다락방','휴식 공간','attic'),('프로그램실','동아리·학습 공간, 노트북 대여 가능','program'),('카페 · 요리쿡쿡 주방','음료 제조 및 요리·베이킹 활동','cafe'),('놀거리 · 화장대','웹툰·도서·보드게임·추억의 오락기·PC, 연습용 메이크업 화장대',None)],
  hero_img='media/space/chungka-hall2.webp',
  council_sub='(중랑구청소년자치활동기구연합회)', council_logo='media/space/jcjy-logo.webp', council=('청소년자치위원회 중청자연','중1~고3 청소년으로 구성된 청소년 자치기구입니다. 정기회의를 통해 청카 운영과 행사를 기획합니다.',['청소년 프로그램 기획 · 청소년 의견 듣기','청소년 봉사 기획','청소년 스스로캠프 기획 (8월)','공간 이용 규칙 건의와 결정','신학기 이벤트 · 상상날개 기획']),
  clubs=[('밴드','엠버스트 9기','매주 토 16:00–20:00','자작곡 연주 및 녹음 · 밴드대회 참가 · 지역축제 공연봉사 · 버스킹 · 밴드 영상 제작'),('댄스','Attention 어텐션','매주 수 16:30–18:00','댄스대회 참가 · 지역축제 공연봉사 · 댄스 영상 촬영'),('일러스트','펜 & 브러쉬','매주 금 18:00–20:00','웹툰 · 이모티콘 · 홍보물 제작 · 자원봉사'),('사진','뽀또','매주 화 18:00–20:00','출사 · 사진에세이북 제작 · 자원봉사'),('영상','선글라스시네마','매주 토 15:00–17:00','숏폼 영상 제작 · 행사 촬영')],
  club_join=True, club_subs={'엠버스트 9기':'(엠버스트 크레센도, 엠버스트 커넥팅)'}, club_imgs={'Attention 어텐션':'media/space/chungka-club-attention.webp', '엠버스트 9기':['media/space/chungka-club-amburst1.webp','media/space/chungka-club-amburst2.webp?v=2']},
  clubs_note='청카에서는 청소년 자치동아리 활동을 지원합니다. 동아리 참여 및 신규 동아리 결성은 문의해 주십시오.',
  videos=dict(title='청카 동아리 영상', q='엠버스트|어텐션|Attention|M-burst|M burst|펜앤브러쉬|선글라스|뽀또|신학기', x='딩가동|내일더하기|REVERSE|리벌스', list='chungka'),
  dingga=None, links=[],
  map='서울 중랑구 중랑역로 142'),
 'ding2': dict(
  title='딩가동2번지', file='ding2.html', tag='딩가동2번지', kicker='중랑구청소년커뮤니티공간 · 1318상상발전소 위탁운영',
  logo=('assets/logo-ding2.png','중랑구청소년커뮤니티공간 딩가동2번지 로고',900,279), mascots=['ding2-1.png','ding2-2.png'],
  lead='초5~고3 청소년 누구나 무료로 이용할 수 있는 중랑구 청소년커뮤니티공간입니다. 1318상상발전소가 위탁 운영하며, 청소년의 자율적인 쉼, 배움, 도전을 지원합니다.',
  rows=[('대상','12세(초5)–19세(고3) 청소년 · 무료'),('위치','서울 중랑구 면목천로 127 (면목동 1505-9)<br>7호선 면목역 3번 출구 도보 5분'),('운영','화–금 12:00–21:00 · 토 12:00–20:00<br>일·월·법정공휴일 휴무'),('문의','02-2207-7942 · 1318powerhouse@hanmail.net')],
  promise=['오며 가며 선생님과 인사하기','좋은 말 사용하기 (비속어 사용 X)','사용한 물품은 스스로 정리하기'],
  rooms=[('중앙홀','휴식 및 모임 공간','hall'),('중앙홀 2','프로그램·행사 공간','hall2'),('자유놀이공간','보드게임 및 놀이 공간','play'),('2층 다락방','휴식 공간','attic'),('노래방','청소년 전용','karaoke'),('옥상테라스','야외 휴식 공간','roof'),('밤의 옥상테라스','야간 전경','night')],
  hero_img='media/space/ding2-main.webp', hero_alt='딩가동2번지 5주년 생일파티 단체사진', council_img='media/space/ding2-council.webp', club_imgs={'나두해':'media/space/ding2-club-nadu.webp','똑딱스':'media/space/ding2-club-ttok.webp'},
  council=('청소년운영위원회 청아리아리','딩가동2번지의 공간 운영과 프로그램 기획에 참여하는 청소년운영위원회입니다. 2026년 현재 5기가 활동하고 있습니다.',['공간 운영에 청소년 의견 담기','기획 프로그램 (딩2 손끝 공방, 딩2 휴게소 등)','중랑 청소년 꿈축제 참여']),
  clubs=[('자기계발','나두해','정기모임','\'나를 찾아가면서 두려워도 함께 해\'라는 뜻으로, 새로운 분야에 도전하는 자기계발 동아리'),('조립','똑딱스','정기모임','다양한 도구로 작품을 만들며 문제해결력과 창의력을 기르는 조립 동아리')],
  clubs_note='',
  videos=dict(title='딩가동2번지 영상', q='딩가동2번지|딩2|재능나눔축제', x='내일더하기|딩가동4번지', list='ding2'),
  dingga='2', links=[('딩가동 사이트 · 청소년 활동','https://dingga.jungnang.go.kr/bbs/sub3_3'),('청아리아리 청소년운영위원회','https://dingga.jungnang.go.kr/page/sub2_2_1')],
  map='서울 중랑구 면목천로 127', prefer='축제|공연|생일|캠프|청아리아리'),
 'ding4': dict(
  title='딩가동4번지', file='ding4.html', tag='딩가동4번지', kicker='중랑구청소년커뮤니티공간 · 1318상상발전소 위탁운영',
  logo=('assets/logo-ding4.png','중랑구청소년커뮤니티공간 딩가동4번지 로고',900,265), mascots=['ding4-1.png','ding4-2.png'],
  lead='중랑구 네 번째 청소년커뮤니티공간으로, 1318상상발전소가 위탁 운영합니다. 12세(초5)~19세(고3) 청소년 누구나 무료로 이용할 수 있으며, 청소년운영위원회 \'딩동댕동\'과 함께 공간을 운영합니다.',
  rows=[('대상','12세(초5)–19세(고3) 청소년 · 무료'),('위치','서울 중랑구 봉우재로6길 5<br>중랑초등학교 정문 앞'),('운영','화–금 12:00–21:00 · 토 12:00–20:00<br>일·월·법정공휴일 휴무'),('문의','02-6493-7942 / 7943 / 7979 · 1318house4@hanmail.net')],
  promise=['오며 가며 선생님과 인사하기','좋은 말 사용하기 (비속어 사용 X)','사용한 물품은 스스로 정리하기'],
  rooms=[('1층 홀','자유놀이 공간','hall1'),('2층 전체홀','모임 및 프로그램 공간','hall2'),('다락방 2곳','휴식 공간','attic'),('노래방','청소년 전용','karaoke'),('댄스 연습실','거울과 음향','dance'),('주방','요리 활동 공간','kitchen'),('옥상 테라스','야외 휴식 공간','roof')],
  hero_img='media/space/ding4-front.webp',
  council=('청소년운영위원회 딩동댕동','\'청소년 의견을 완전히 환영하고, 어떤 활동이든 재미있게!\'라는 뜻을 담은 청소년운영위원회입니다. 13세 이상 청소년이 월 2~3회 정기·기획회의를 통해 공간 운영에 참여합니다.',['공간 운영 모니터링과 개선 제안','청소년 프로그램 기획과 운영']),
  clubs=[('댄스','리벌스 REVERSE','정기 모임 · 지역축제 · 대회 · 공연','무대마다 뒤집어 놓겠다는 당찬 포부를 가진 청소년 댄스동아리')],
  clubs_note='', club_imgs={'리벌스 REVERSE':'media/space/ding4-club-reverse.webp'},
  videos=dict(title='딩가동4번지 영상', q='딩가동4번지|리벌스|REVERSE|Reverse', x='내일더하기', list='ding4'),
  dingga='4', links=[('딩가동 사이트 · 딩가동4번지 소식','https://dingga.jungnang.go.kr/bbs/sub2_7'),('청운위 딩동댕동','https://dingga.jungnang.go.kr/page/sub2_4_1'),('청소년 기획프로그램','https://dingga.jungnang.go.kr/page/sub2_4_2')],
  map='서울 중랑구 봉우재로6길 5 (중랑초등학교 정문 앞)', mapq='서울 중랑구 봉우재로6길 5', prefer='축제|공연|리벌스|캠프|딩동댕동'),
}

def room(r, pre=''):
    n, d = r[0], r[1]
    img = (pre + r[2]) if len(r) > 2 and r[2] else None
    pic = f'<img src="media/space/{img}.webp" alt="{E(n)}" loading="lazy">' if img else ''
    return f'<div class="room{" has-pic" if img else ""}">{pic}<div class="room-t"><strong>{E(n)}</strong><span>{E(d)}</span></div></div>'

def club_pic(n, v):
    if not v: return ''
    if isinstance(v, list):
        return '<div class="club-imgs">' + ''.join(f'<img src="{x}" alt="{E(n)} 공연 사진 {i+1}" loading="lazy">' for i, x in enumerate(v)) + '</div>'
    return f'<img class="club-img" src="{v}" alt="{E(n)} 활동 사진" loading="lazy">'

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
    {f'<img class="space-hero-photo" src="{s["hero_img"]}" alt="{s.get("hero_alt", s["title"] + " 전경")}" width="1400" height="934" style="aspect-ratio:4/3">' if s.get('hero_img') else f'<div class="space-hero-photo" data-cover-tag="{s["tag"]}" data-cover-prefer="{s.get("prefer","")}" role="img" aria-label="{s["title"]} 활동 사진"></div>'}
  </div>
  <nav class="wrap chips space-jump" aria-label="{s["title"]} 안내 바로가기">
    <a class="chip" href="#news">소식</a><a class="chip" href="#council">운영위원회</a><a class="chip" href="#clubs">동아리</a>{'<a class="chip" href="#rooms">공간 둘러보기</a>' if s['rooms'] else ''}<a class="chip" href="#visit">오시는 길</a>
  </nav>
</section>''')
    if s['promise']:
        b.append('<section class="section white promise-sec"><div class="wrap"><h2>이용 약속</h2><ol class="promise">' + ''.join(f'<li><span>{i+1}</span>{E(p)}</li>' for i, p in enumerate(s['promise'])) + '</ol></div></section>')
    top_i = len(b)
    rooms_html = ''
    if s['rooms']:
        rooms_html = ('<section class="section white" id="rooms"><div class="wrap"><h2>공간 둘러보기</h2><div class="room-grid">' + ''.join(room(r, k + '-') for r in s['rooms']) + '</div></div></section>')
    cn, cd, ci = s['council']
    if s.get('council_img'):
        # 사진이 있으면: 제목·설명은 위에, 사진과 활동 목록은 아래 한 줄에 나란히
        b.append(f'<section class="section white" id="council"><div class="wrap"><span class="kicker council-kicker">청소년 자치</span><h2>{E(cn)}</h2>{f'<p class="council-sub">{E(s["council_sub"])}</p>' if s.get('council_sub') else ''}<p class="lead">{E(cd)}</p><div class="council council-row"><img class="council-img" src="{s["council_img"]}" alt="{E(cn)} 활동 사진" loading="lazy"><ul class="council-list">' + ''.join(f'<li>{E(x)}</li>' for x in ci) + '</ul></div></div></section>')
    else:
     b.append(f'<section class="section white" id="council"><div class="wrap council"><div><span class="kicker">청소년 자치</span><h2>{E(cn)}</h2>{f'<p class="council-sub">{E(s["council_sub"])}</p>' if s.get('council_sub') else ''}<p class="lead">{E(cd)}</p>' + (f'<img class="council-img" src="{s["council_img"]}" alt="{E(cn)} 활동 사진" loading="lazy">' if s.get('council_img') else '') + (f'<img class="council-logo" src="{s["council_logo"]}" alt="{E(cn)} 로고" loading="lazy">' if s.get('council_logo') else '') + '</div><ul class="council-list">' + ''.join(f'<li>{E(x)}</li>' for x in ci) + '</ul></div></section>')
    join = f'<a class="btn btn-accent club-join" href="https://docs.google.com/forms/d/e/1FAIpQLScqzLCX3X_GvyouEj5JWwWW7eXNz-Of9MhysiAIZ4YzjXO8FQ/viewform" target="_blank" rel="noopener">동아리 하고 싶어요 클릭!</a>' if s.get('club_join') else ''
    b.append(f'<section class="section" id="clubs"><div class="wrap"><div class="club-head"><h2>동아리</h2>{join}</div>' + (f'<p class="lead" style="margin:8px 0 20px">{E(s["clubs_note"])}' + (' <a class="kakao-link" href="https://pf.kakao.com/_mPqCd" target="_blank" rel="noopener">[카카오톡 채널 1318상상발전소]</a>' if s.get('club_join') else '') + '</p>' if s['clubs_note'] else '<div style="height:20px"></div>') + '<div class="club-grid">' + ''.join(club_pic(n, s.get('club_imgs', {}).get(n)).join(['<div class="club' + (' has-img' if n in s.get('club_imgs', {}) else '') + (' wide' if isinstance(s.get('club_imgs', {}).get(n), list) else '') + '">', '']) + f'<span class="club-kind">{E(kd)}</span><strong>{E(n)}' + (f' <small class="club-sub">{E(s["club_subs"][n])}</small>' if n in s.get('club_subs', {}) else '') + f'</strong><span class="club-time">{E(t)}</span>' + (f'<p>{E(a)}</p>' if a else '') + '</div>' for kd, n, t, a in s['clubs']) + '</div></div></section>')
    v = s['videos']
    b.append(f'''<section class="section" id="news"><div class="wrap">
    <div class="head-row"><div><h2>{s["title"]} 소식</h2></div><a class="more" href="news.html?tag={s["tag"]}">소식 모두 보기 →</a></div>
    {f'<div class="naeil-news space-news" style="margin-top:20px" data-space-news="{s["tag"]}" data-dingga="{s["dingga"]}"></div>' if s['dingga'] else f'<div class="grid5 small" data-news data-tag="{s["tag"]}" data-limit="5" style="margin-top:20px"></div>'}
    <div class="prog-videos" data-hide-empty><h3>{v["title"]}</h3><div class="grid4" data-videos data-q="{v["q"]}" data-x="{v["x"]}" data-list="{v["list"]}" data-limit="4"></div></div>
  </div></section>''')
    b.insert(top_i, b.pop())  # 소식을 이용 약속 바로 아래로
    if rooms_html: b.append(rooms_html)  # 공간 둘러보기는 오시는 길 위로
    q = s.get('mapq', s['map']).replace(' ', '+')
    b.append(f'<section class="section" id="visit"><div class="wrap visit"><div><h2>오시는 길</h2><p class="lead">{E(s["map"])}</p></div><a class="btn btn-line" href="https://map.naver.com/p/search/{q}" target="_blank" rel="noopener">네이버 지도에서 보기 ↗</a></div></section>')
    b.append('\n</main>\n</body>\n</html>\n')
    open('public/' + s['file'], 'w', encoding='utf-8').write(h + '\n'.join(b))

for k, s in SPACES.items(): page(k, s)
print('ok')
