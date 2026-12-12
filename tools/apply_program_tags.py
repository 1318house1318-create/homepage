"""예전 글 제목을 보고 꿈지원사업 분야 꼬리표(문화예술·진로·캠프·자치)를 붙입니다.
딩가동2·4번지, 내일더하기, '보관' 글과 외부 기관 홍보글은 건너뜁니다. 다시 돌리면 처음부터 새로 붙입니다."""
import json, re, sys
f = sys.argv[1] if len(sys.argv) > 1 else 'public/data/archive/index.json'
PROG = ['문화예술', '진로', '캠프', '자치', '상상날개']
KW = {
  '문화예술': r'행복추구|문화예술단|YAY|배움터|게릴라|레슨',
  '상상날개': r'상상날개',
  '진로': r'진로|토크콘서트|소통콘서트|선배와|멘토|상담|학업',
  '캠프': r'캠프|탐방|오사카|제주|체험활동|문화체험',
  '자치': r'자치|운영위원회|세대공감|이음|주민총회|청소년의회',
}
SKIP_TITLE = r'한국문화예술교육진흥원|인문캠프|채용|면접|합격'
SKIP_TAG = {'보관', '딩가동2번지', '딩가동4번지', '내일더하기'}
d = json.load(open(f)); L = d if isinstance(d, list) else d['items']
n = 0
for p in L:
    t = [x for x in p.get('tags', []) if x not in PROG]
    if not (SKIP_TAG & set(t)) and not re.search(SKIP_TITLE, p['title']):
        for k, r in KW.items():
            if re.search(r, p['title']):
                t.append(k); n += 1
    p['tags'] = t
json.dump(d, open(f, 'w'), ensure_ascii=False)
print('tagged', n)
