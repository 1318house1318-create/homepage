"""기존 크리에이터링크 게시글(JSON)을 새 홈페이지의 '보관 글' 데이터로 변환합니다."""
import json, re, html, os, sys, shutil

SRC = sys.argv[1]
OUT = sys.argv[2]  # .../public/data/archive
NOTION_SOURCES = {'369691', '363215','370111','369221','368404','368400','363406','363404','363280','362116'}  # 이미 노션으로 옮긴 글

BOARD_TAGS = {
    '공지사항': ['공지'],
    '청소년활동': ['청소년활동'],
    '열린게시판': ['열린게시판'],
    'FAQ': ['FAQ'],
    '내일더하기-이야기': ['내일더하기'],
    '입학문의-게시판': ['내일더하기', '입학안내'],
    '딩2-공지': ['딩가동2번지', '공지'],
    '딩2-청소년활동': ['딩가동2번지', '청소년활동'],
    '예산공개': ['예산공개'],
    '청소년-자치동아리활동': ['청소년활동', '자치동아리'],
}
KEYWORDS = [
    (r'청카', '청카'),
    (r'딩가동\s*2|딩2|딩가동 2번지', '딩가동2번지'),
    (r'딩가동\s*4|딩4', '딩가동4번지'),
    (r'내일더하기', '내일더하기'),
    (r'학사일정', '학사일정'),
]
OLD_COVID = re.compile(r'거리두기|방역|코로나|비대면|온라인으로 진행')

def clean_html(h):
    h = re.sub(r'(?is)<(script|style|iframe|object|embed|form)[^>]*>.*?</\1>', '', h)
    h = re.sub(r'(?i)\s(on\w+|style|class|contenteditable|data-[\w-]+)\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+)', '', h)
    h = re.sub(r'(?i)<span>(.*?)</span>', r'\1', h)
    h = re.sub(r'(?i)<span\s*>', '', h)
    h = h.replace('​', '')
    h = re.sub(r'(?i)<div>\s*(&nbsp;|\s)*\s*</div>', '<div><br></div>', h)
    h = re.sub(r'(?i)(<div><br></div>\s*){2,}', '<div><br></div>', h)
    # 이미지 크기 제한 없는 원본(s0)은 그대로, alt 기본값 보강
    h = re.sub(r'(?i)<img(?![^>]*\salt=)', '<img alt="활동 사진"', h)
    h = re.sub(r'(?i)<img', '<img loading="lazy"', h)
    # 링크는 새 창으로 열리지 않게 두되 javascript: 제거
    h = re.sub(r'(?i)href\s*=\s*"javascript:[^"]*"', 'href="#"', h)
    return h.strip()

def plain(h, n=110):
    t = re.sub(r'(?s)<[^>]+>', ' ', h)
    t = html.unescape(t).replace('​', '')
    t = re.sub(r'\s+', ' ', t).strip()
    return (t[:n] + '…') if len(t) > n else t

def first_img(h):
    m = re.search(r'(?i)<img[^>]+src="([^"]+)"', h)
    return m.group(1) if m else ''

def sized(url, w=800):
    if 'googleusercontent.com' in url:
        url = re.sub(r'=[swh]\d+.*$', '', url)
        return f'{url}=w{w}'
    return url

data = json.load(open(SRC))
if os.path.exists(OUT):
    shutil.rmtree(OUT)
os.makedirs(os.path.join(OUT, 'posts'))

index, seen = [], set()
for board, v in data['boards'].items():
    for p in v['posts']:
        if p.get('depth', '0') != '0' or p['id'] in NOTION_SOURCES or p['id'] in seen:
            continue
        seen.add(p['id'])
        title = html.unescape(p['title'] or '').strip()
        body = clean_html(p.get('content') or '')
        text = title + ' ' + plain(body, 400)
        tags = list(BOARD_TAGS.get(board, []))
        for pat, tag in KEYWORDS:
            if re.search(pat, text) and tag not in tags:
                tags.append(tag)
        if re.search(r'딩포|사이좋은', title) and '딩가동4번지' not in tags:
            tags.append('딩가동4번지')
        # 제목에 딩가동4번지가 명확히 없으면, 딩가동4번지 꼬리표 대신 청카로 (대표님 요청)
        if '딩가동4번지' in tags and not re.search(r'딩가동\s*4|딩4|딩포|사이좋은', title):
            tags.remove('딩가동4번지')
            if not board.startswith('딩2') and '청카' not in tags:
                tags.append('청카')
        # 청소년활동 게시판 정리 (대표님 요청): 딩가동2번지 관련 단어가 제목에 있으면 딩가동2번지, 아니면 청카
        D2 = r'딩가동\s*2|딩2|똑딱스|공간활동|나두해|재능나눔축제'
        if re.search(D2, title):
            for t in ('청카',):
                if t in tags: tags.remove(t)
            if '딩가동2번지' not in tags: tags.append('딩가동2번지')
        elif '딩가동2번지' in tags and not board.startswith('딩2'):
            tags.remove('딩가동2번지')
            if board == '청소년활동' and '청카' not in tags and '내일더하기' not in title:
                tags.append('청카')
        if board == '청소년활동' and not re.search(D2, title) and '내일더하기' not in title and '딩가동4번지' not in tags and '청카' not in tags:
            tags.append('청카')
        if board == '청소년활동' and ('딩가동2번지' in tags or '딩가동4번지' in tags) and '청카' in tags:
            tags.remove('청카')
        # 내일더하기 활동 글(학사일정·안내·결과 제외)은 청소년활동에도 표시 (대표님 요청)
        if board == '내일더하기-이야기' and not re.search(r'학사일정|Q&A|검정고시|안내|결과', title) and '청소년활동' not in tags:
            tags.insert(0, '청소년활동')
        if OLD_COVID.search(text) and p['datetime'] < '2022-07-01':
            tags.append('보관')
        cover_full = p.get('thumb') or first_img(body)
        pid = f'cl-{p["id"]}'
        date = (p.get('datetime') or '')[:10]
        index.append({
            'id': pid, 'title': title, 'date': date, 'tags': tags,
            'summary': plain(body), 'cover': sized(cover_full, 600) if cover_full else None,
            'board': board, 'archive': True
        })
        json.dump({'id': pid, 'title': title, 'date': date, 'tags': tags, 'board': board,
                   'cover': sized(cover_full, 1600) if cover_full else None,
                   'source': f'https://1318house.org/forum/view/{p["id"]}', 'html': body},
                  open(os.path.join(OUT, 'posts', f'{pid}.json'), 'w'), ensure_ascii=False)

index.sort(key=lambda x: x['date'], reverse=True)
json.dump({'items': index}, open(os.path.join(OUT, 'index.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
c = Counter(t for i in index for t in i['tags'])
print(len(index), 'posts;', dict(c))
print('index size', os.path.getsize(os.path.join(OUT, 'index.json')))


# 첨부파일: 크리에이터링크 목록 API에는 파일 링크가 빠져 있어서, 글을 직접 열어 모은 목록(tools/attachments.json)을
# 다시 만들 때마다 글 맨 위에 '📎 파일이름' 링크로 붙입니다.
# (이 작업은 2026-12-12에 공개 글 페이지에서 확인한 14건입니다. 다시 빌드한 뒤에는 tools/apply_attachments.py를 실행하세요.)
