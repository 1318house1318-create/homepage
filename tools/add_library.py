# 연구소 '일반자료실'에 자료 하나를 넣습니다. 넣고 나서 커밋·배포하면 홈페이지와 네이버 카페 자료실에 올라갑니다.
# 사용법: python3 tools/add_library.py --title "제목" --source "출처(기관, 연도)" [--desc "설명"] [--url 원문주소] [--file 파일경로 ...] [--date 2026-12-24]
# 파일은 하나에 25MB까지 (Cloudflare Pages 한도). 재배포가 허용되지 않은 자료는 --file 없이 --url만 넣으세요.
import argparse, datetime, hashlib, html, json, os, shutil

MAX = 25 * 1024 * 1024
KST = datetime.timezone(datetime.timedelta(hours=9))
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
INDEX = os.path.join(ROOT, 'data/archive/index.json')

ap = argparse.ArgumentParser()
ap.add_argument('--title', required=True)
ap.add_argument('--source', required=True)
ap.add_argument('--desc', default='')
ap.add_argument('--url', default='')
ap.add_argument('--file', action='append', default=[])
ap.add_argument('--date', default=datetime.datetime.now(KST).date().isoformat())
a = ap.parse_args()
datetime.date.fromisoformat(a.date)
if a.url and not a.url.startswith(('https://', 'http://')): ap.error('--url 은 http(s) 주소여야 합니다')
if not a.file and not a.url: ap.error('--file 이나 --url 중 하나는 있어야 합니다')
for f in a.file:
    if os.path.getsize(f) > MAX: ap.error(f'{f}: 25MB를 넘습니다')

data = json.load(open(INDEX, encoding='utf-8'))
pid = 'cl-lib-' + hashlib.md5(f'{a.date}|{a.title}'.encode()).hexdigest()[:10]
if any(p['id'] == pid for p in data['items']): ap.error('같은 날짜와 제목의 자료가 이미 있습니다')

files = []
os.makedirs(os.path.join(ROOT, 'media/files/library'), exist_ok=True)
for f in a.file:
    raw = open(f, 'rb').read()
    name = hashlib.md5(raw).hexdigest() + os.path.splitext(f)[1].lower()
    shutil.copyfile(f, os.path.join(ROOT, 'media/files/library', name))
    size = f'{len(raw) / 1048576:.1f} MB' if len(raw) >= 1048576 else f'{len(raw) / 1024:.1f} KB'
    files.append({'name': os.path.basename(f), 'size': size, 'url': f'/media/files/library/{name}'})

e = html.escape
body = ''.join(f'<p>{e(x)}</p>' for x in a.desc.split('\n') if x.strip())
body += f'<p>출처: {e(a.source)}</p>'
if a.url: body += f'<p>원문: <a href="{e(a.url)}" target="_blank" rel="noopener">{e(a.url)}</a></p>'
body += ''.join(f'<p class="attach"><a href="{e(f["url"])}" download="{e(f["name"])}">📎 {e(f["name"])} ({f["size"]})</a></p>' for f in files)
item = {'id': pid, 'title': a.title, 'date': a.date, 'tags': ['자료실'], 'summary': (a.desc or f'출처: {a.source}')[:110], 'cover': '', 'board': '자료실', 'archive': True}
json.dump({**item, 'html': body, 'files': files}, open(os.path.join(ROOT, f'data/archive/posts/{pid}.json'), 'w', encoding='utf-8'), ensure_ascii=False)
data['items'].insert(0, item)
json.dump(data, open(INDEX, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(pid, a.title, [f['name'] for f in files])
