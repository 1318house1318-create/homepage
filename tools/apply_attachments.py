"""build_archive.py로 예전 글을 다시 만든 뒤 실행: 첨부파일 링크를 글 맨 위에 붙입니다."""
import json, re, html, sys, os
root = sys.argv[1] if len(sys.argv) > 1 else 'public/data/archive'
A = json.load(open(os.path.join(os.path.dirname(__file__), 'attachments.json')))
for pid, files in A.items():
    f = f'{root}/posts/cl-{pid}.json'
    p = json.load(open(f)); h = p['html']
    h = re.sub(r'<div>\s*\([\d.]+ (?:KB|MB)\)(?:</span>)*</div>', '', h)
    h = re.sub(r'<p class="attach">.*?</p>', '', h)
    block = ''.join(f'<p class="attach"><a href="https:{html.escape(u)}" target="_blank" rel="noopener">📎 {html.escape(n)} <span class="muted">({s})</span></a></p>' for n, s, u in files)
    p['html'] = block + h
    p['files'] = [{'name': n, 'size': s, 'url': 'https:' + u} for n, s, u in files]
    json.dump(p, open(f, 'w'), ensure_ascii=False)
print('ok', len(A))
