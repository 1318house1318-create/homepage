"""크리에이터링크 저장소(lh3, storage.googleapis) 주소를 새 홈페이지 저장소(/media/...) 주소로 바꿉니다.
사용: python3 tools/localize_media.py  (public/media/img, public/media/files 에 파일이 있어야 함)"""
import json, re, glob, hashlib, os
ROOT = 'public'
have_img = {os.path.splitext(f)[0] for f in os.listdir(f'{ROOT}/media/img')}
have_files = set(os.listdir(f'{ROOT}/media/files'))
LH3 = re.compile(r'https://lh3\.googleusercontent\.com/([A-Za-z0-9_\-]+)(=[A-Za-z0-9\-]*)?')
GCS = re.compile(r'https://storage\.googleapis\.com/cr-resource/[A-Za-z0-9_./\-]+')
def sub_lh3(m):
    base = 'https://lh3.googleusercontent.com/' + m.group(1)
    h = hashlib.sha1(base.encode()).hexdigest()[:16]
    return f'/media/img/{h}.webp' if h in have_img else m.group(0)
def sub_gcs(m):
    n = m.group(0).rsplit('/', 1)[-1]
    return f'/media/files/{n}' if n in have_files else m.group(0)
changed = 0
targets = [f for f in glob.glob(f'{ROOT}/**/*', recursive=True) if f.endswith(('.html', '.json', '.js', '.css')) and '/media/' not in f]
targets += glob.glob('functions/**/*.js', recursive=True)
for f in targets:
    s = open(f, encoding='utf-8').read()
    t = GCS.sub(sub_gcs, LH3.sub(sub_lh3, s))
    if t != s:
        open(f, 'w', encoding='utf-8').write(t); changed += 1
print('files changed', changed)
