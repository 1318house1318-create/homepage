# 모든 html의 assets/app.js, assets/style.css 뒤에 ?v=버전 을 붙여서
# 고친 내용이 브라우저에 바로 반영되게 합니다. 배포 전에 한 번 실행하세요.
import glob, re, time, hashlib
ver = hashlib.md5((open('public/assets/app.js','rb').read() + open('public/assets/style.css','rb').read())).hexdigest()[:8]
for f in glob.glob('public/*.html'):
    s = open(f, encoding='utf-8').read()
    n = re.sub(r'assets/(app\.js|style\.css)(\?v=[0-9a-f]+)?"', lambda m: f'assets/{m.group(1)}?v={ver}"', s)
    if n != s: open(f, 'w', encoding='utf-8').write(n)
print(ver)
