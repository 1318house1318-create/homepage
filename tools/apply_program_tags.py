"""예전 글 제목을 보고 꿈지원사업 분야 꼬리표(문화예술·진로·캠프·자치)를 붙입니다.
딩가동2·4번지 글과 '보관' 글은 건너뜁니다. build_archive.py 실행 뒤 다시 돌리면 됩니다."""
import json, re, sys
f = sys.argv[1] if len(sys.argv) > 1 else 'public/data/archive/index.json'
KW = {
  '문화예술': r'문화예술단|YAY|상상날개|레슨|일러스트|밴드|엠버스트|어텐션|댄스|공연|전시|예술|음악',
  '진로': r'진로|멘토링|토크콘서트|선배|멘토|직업체험|인턴',
  '캠프': r'캠프|탐방|오사카|제주|문화체험|체험활동|여행',
  '자치': r'자치|운영위원회|세대공감|이음|주민총회|청소년의회|동아리',
}
d = json.load(open(f)); L = d if isinstance(d, list) else d['items']
n = 0
for p in L:
    t = p.get('tags', [])
    if '보관' in t or '딩가동2번지' in t or '딩가동4번지' in t: continue
    for k, r in KW.items():
        if re.search(r, p['title']) and k not in t:
            t.append(k); n += 1
    p['tags'] = t
json.dump(d, open(f, 'w'), ensure_ascii=False)
print('tagged', n)
