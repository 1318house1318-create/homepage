// 사진모음: 행사별 사진첩 목록과 사진 크게 보기
(async () => {
  const box = document.querySelector('[data-photos]'); if (!box) return;
  const all = ((await getJSON('data/photos-sample.json', null)) || {}).items || [];
  const SP = ['전체', '청카', '딩가동2번지', '딩가동4번지', '내일더하기', '법인'];
  const COLOR = { '청카': '#FFDDBF', '딩가동2번지': '#DBEFBC', '딩가동4번지': '#C6EFE5', '내일더하기': '#FFF0AE', '법인': '#DFD7F7' };
  const pill = a => `<em style="background:${COLOR[a.space] || '#eee'}">${esc(a.space)}</em>`;
  let sp = '전체', yr = '전체', q = '';
  const list = () => {
    const years = ['전체', ...new Set(all.map(a => a.date.slice(0, 4)))];
    const items = all.filter(a => (sp === '전체' || a.space === sp) && (yr === '전체' || a.date.startsWith(yr)) && a.title.replace(/\s/g, '').includes(q.replace(/\s/g, '')));
    box.innerHTML = `<div class="ph-head"><h1>사진모음</h1><p class="sub">사진을 누르면 그날의 사진을 모두 볼 수 있어요</p></div>
      <div class="ph-bar"><div class="filters">${SP.map(s => `<button type="button" data-sp="${s}" class="${s === sp ? 'on' : ''}">${s}</button>`).join('')}</div>
      <div class="ph-find"><label>연도 <select>${years.map(y => `<option${y === yr ? ' selected' : ''}>${y}</option>`).join('')}</select></label><input type="search" placeholder="행사 이름 찾기" aria-label="행사 이름 찾기" value="${esc(q)}"></div></div>
      <div class="ph-list">${items.map(a => `<a href="?id=${encodeURIComponent(a.id)}"><span class="ph-cover"><img src="${esc(a.photos[0])}" alt="" loading="lazy"><b>사진 ${a.photos.length}장</b></span><strong>${esc(a.title)}</strong><span class="ph-meta">${pill(a)}${fmtDate(a.date)}</span></a>`).join('') || '<p class="muted">아직 사진이 없어요.</p>'}</div>`;
    box.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { sp = b.dataset.sp; list(); });
    box.querySelector('select').onchange = e => { yr = e.target.value; list(); };
    box.querySelector('input').onchange = e => { q = e.target.value.trim(); list(); };
  };
  const album = a => {
    document.title = `${a.title} | 사진모음 | 1318상상발전소`;
    box.innerHTML = `<a class="more" href="photos.html">← 사진모음 목록</a>
      <div class="ph-head"><h1>${esc(a.title)}</h1><p class="ph-meta">${pill(a)}${fmtDate(a.date)} · 사진 ${a.photos.length}장</p></div>
      <div class="ph-grid">${a.photos.map((s, i) => `<button type="button" data-i="${i}" aria-label="${i + 1}번째 사진 크게 보기"><img src="${esc(s)}" alt="${esc(a.title)} 사진 ${i + 1}" loading="lazy"></button>`).join('')}</div>`;
    const d = document.createElement('dialog'); d.className = 'ph-view'; d.setAttribute('aria-label', '사진 크게 보기');
    d.innerHTML = '<img alt=""><button type="button" class="x" aria-label="닫기">✕</button><button type="button" class="p" aria-label="이전 사진">‹</button><button type="button" class="n" aria-label="다음 사진">›</button><span aria-live="polite"></span>';
    document.body.append(d);
    let i = 0; const N = a.photos.length, im = d.querySelector('img');
    const show = k => { i = (k + N) % N; im.src = a.photos[i]; im.alt = `${a.title} 사진 ${i + 1}`; d.querySelector('span').textContent = `${i + 1} / ${N}`; };
    box.querySelector('.ph-grid').onclick = e => { const b = e.target.closest('button'); if (b) { show(+b.dataset.i); d.showModal(); } };
    d.querySelector('.x').onclick = () => d.close(); d.querySelector('.p').onclick = () => show(i - 1); d.querySelector('.n').onclick = () => show(i + 1);
    d.onclick = e => { if (e.target === d) d.close(); };
    d.onkeydown = e => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); };
    let x0 = null; d.ontouchstart = e => { x0 = e.touches[0].clientX; }; d.ontouchend = e => { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1)); };
  };
  const a = all.find(x => x.id === qs('id'));
  a ? album(a) : list();
})();
