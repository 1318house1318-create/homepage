// 사진모음: 행사별 사진첩 목록, 비밀번호 입력, 크게 보기, 내려받기
(async () => {
  const box = document.querySelector('[data-photos]'); if (!box) return;
  const SP = ['전체', '청카', '딩가동2번지', '딩가동4번지', '내일더하기', '법인'];
  const COLOR = { '청카': '#FFDDBF', '딩가동2번지': '#DBEFBC', '딩가동4번지': '#C6EFE5', '내일더하기': '#FFF0AE', '법인': '#DFD7F7' };
  const pill = a => a.space ? `<em style="background:${COLOR[a.space] || '#eee'}">${esc(a.space)}</em>` : '';
  const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const back = '<a class="more" href="photos.html">← 사진모음 목록</a>';
  const closes = a => a.closes ? ` · ${fmtDate(a.closes)}까지 볼 수 있어요` : '';

  const list = all => {
    let sp = '전체', yr = '전체', q = '';
    const draw = () => {
      const years = ['전체', ...new Set(all.map(a => a.date.slice(0, 4)))];
      const items = all.filter(a => (sp === '전체' || a.space === sp) && (yr === '전체' || a.date.startsWith(yr)) && a.title.replace(/\s/g, '').includes(q.replace(/\s/g, '')));
      box.innerHTML = `<div class="ph-head"><h1>사진모음</h1><p class="sub">행사를 고르고 안내받은 비밀번호를 넣으면 사진을 보고 내려받을 수 있어요</p></div>
        ${all.length ? `<div class="ph-bar"><div class="filters">${SP.map(s => `<button type="button" data-sp="${s}" class="${s === sp ? 'on' : ''}" aria-pressed="${s === sp}">${s}</button>`).join('')}</div>
        <div class="ph-find"><label>연도 <select>${years.map(y => `<option${y === yr ? ' selected' : ''}>${y}</option>`).join('')}</select></label><input type="search" placeholder="행사 이름 찾기" aria-label="행사 이름 찾기" value="${esc(q)}"></div></div>
        <div class="ph-list">${items.map(a => `<a href="photos.html?id=${encodeURIComponent(a.id)}"><span class="ph-cover" style="background:${COLOR[a.space] || '#eee'}">${a.cover ? `<img src="${esc(a.cover)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<i>${LOCK}</i>${a.count ? `<b>사진 ${a.count}장</b>` : ''}</span><strong>${esc(a.title)}</strong><span class="ph-meta">${pill(a)}${fmtDate(a.date)}</span></a>`).join('') || '<p class="muted">찾는 행사가 없어요.</p>'}</div>`
        : `<div class="ph-empty">${LOCK}<strong>아직 올라온 사진이 없어요</strong><p>행사가 끝나면 이곳에 사진이 올라와요.</p></div>`}`;
      box.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { sp = b.dataset.sp; draw(); });
      const s = box.querySelector('select'), i = box.querySelector('input');
      if (s) s.onchange = e => { yr = e.target.value; draw(); };
      if (i) i.onchange = e => { q = e.target.value.trim(); draw(); };
    };
    draw();
  };

  const say = t => { box.innerHTML = `${back}<div class="ph-empty">${LOCK}<strong>${t}</strong></div>`; };

  const lock = a => {
    document.title = `${a.title} | 사진모음 | 1318상상발전소`;
    box.innerHTML = `${back}<div class="ph-head"><h1>${esc(a.title)}</h1><p class="ph-meta">${pill(a)}${fmtDate(a.date)}${closes(a)}</p></div>
      <form class="ph-lock">${LOCK}<label for="ph-pw">안내받은 비밀번호를 넣어 주세요</label>
      <div><input id="ph-pw" type="text" name="album-code" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100" required aria-describedby="ph-msg"><button type="submit">사진 보기</button></div><p id="ph-msg" role="alert"></p></form>`;
    const f = box.querySelector('form'), m = f.querySelector('#ph-msg'), b = f.querySelector('button'), i = f.querySelector('input');
    f.onsubmit = async e => {
      e.preventDefault(); b.disabled = true; m.textContent = '확인하고 있어요…';
      let d = null, st = 0;
      try { const r = await fetch(`/api/photos/${a.id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: i.value }) }); st = r.status; d = await r.json(); } catch (x) {}
      b.disabled = false;
      if (d && d.photos) return album(d);
      m.textContent = st === 403 ? '비밀번호가 달라요. 다시 확인해 주세요.' : st === 429 ? '여러 번 틀려서 잠시 멈췄어요. 10분 뒤에 다시 해 주세요.' : st === 404 ? '지금은 볼 수 없는 사진이에요.' : '연결이 잘 안 됐어요. 잠시 뒤 다시 해 주세요.';
      i.select();
    };
  };

  // 여러 장을 한 파일(ZIP)로 묶습니다. 사진은 이미 압축되어 있어 그대로 담습니다.
  const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
  const crc = u => { let c = ~0; for (let i = 0; i < u.length; i++) c = T[(c ^ u[i]) & 255] ^ c >>> 8; return ~c >>> 0; };
  const zip = async files => {
    const parts = [], dir = []; let at = 0, size = 0;
    for (const f of files) {
      const n = new TextEncoder().encode(f.name), c = crc(new Uint8Array(await f.arrayBuffer()));
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 33, true);
      h.setUint32(14, c, true); h.setUint32(18, f.size, true); h.setUint32(22, f.size, true); h.setUint16(26, n.length, true);
      const d = new DataView(new ArrayBuffer(46));
      d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x800, true); d.setUint16(14, 33, true);
      d.setUint32(16, c, true); d.setUint32(20, f.size, true); d.setUint32(24, f.size, true); d.setUint16(28, n.length, true); d.setUint32(42, at, true);
      parts.push(h, n, f); dir.push(d, n); at += 30 + n.length + f.size; size += 46 + n.length;
    }
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
    return new Blob([...parts, ...dir, e], { type: 'application/zip' });
  };
  const save = (blob, name) => { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  const phone = matchMedia('(pointer:coarse)').matches && !!navigator.canShare && navigator.canShare({ files: [new File(['a'], 'a.jpg', { type: 'image/jpeg' })] });

  const album = a => {
    document.title = `${a.title} | 사진모음 | 1318상상발전소`;
    const N = a.photos.length, url = i => `/api/photos/${a.id}/${a.photos[i]}`;
    const STEP = 24, picked = new Set(); let shown = 0, busy = false;
    box.innerHTML = `${back}<div class="ph-head"><h1>${esc(a.title)}</h1><p class="ph-meta">${pill(a)}${fmtDate(a.date)} · 사진 ${N}장${closes(a)}</p></div>
      ${N ? `<div class="ph-tools"><button type="button" data-all>전체 선택</button><button type="button" class="go" data-save disabled>사진을 골라 주세요</button><span role="status"></span></div>
      <div class="ph-ready" hidden></div><div class="ph-grid"></div><button type="button" class="ph-more" hidden>사진 더 보기</button>
      <p class="ph-note">가족과 친구의 얼굴이 담긴 사진이에요. 다른 사람이 나온 사진은 인터넷에 올리지 말아 주세요.</p>` : '<p class="muted">아직 사진을 올리는 중이에요. 조금 뒤에 다시 와 주세요.</p>'}`;
    if (!N) return;
    const grid = box.querySelector('.ph-grid'), more = box.querySelector('.ph-more'), all = box.querySelector('[data-all]'), go = box.querySelector('[data-save]'), msg = box.querySelector('.ph-tools span'), ready = box.querySelector('.ph-ready');
    const add = () => {
      const to = Math.min(N, shown + STEP); let h = '';
      for (let i = shown; i < to; i++) h += `<div class="ph-item"><button type="button" data-i="${i}" aria-label="${i + 1}번째 사진 크게 보기"><img src="${url(i)}" alt="${esc(a.title)} 사진 ${i + 1}" loading="lazy" decoding="async"></button><label><input type="checkbox" data-c="${i}"${picked.has(i) ? ' checked' : ''} aria-label="${i + 1}번째 사진 고르기"></label></div>`;
      grid.insertAdjacentHTML('beforeend', h); shown = to; more.hidden = shown >= N; more.textContent = `사진 더 보기 (${shown}/${N})`;
      // 아이폰 전용 형식(HEIC)처럼 화면에 못 그리는 사진도 내려받기는 되게 둡니다.
      grid.querySelectorAll('img').forEach(m => m.onerror = () => { m.replaceWith(Object.assign(document.createElement('span'), { className: 'ph-bad', textContent: '미리보기가 안 되는 사진이에요. 골라서 저장해 주세요.' })); });
    };
    const sync = () => {
      go.disabled = busy || !picked.size; all.disabled = busy;
      if (!busy) go.textContent = picked.size ? `고른 사진 ${picked.size}장 저장` : '사진을 골라 주세요';
      all.textContent = picked.size === N ? '선택 풀기' : '전체 선택';
    };
    more.onclick = add; add();
    grid.onchange = e => { const i = +e.target.dataset.c; e.target.checked ? picked.add(i) : picked.delete(i); ready.hidden = true; sync(); };
    all.onclick = () => { const on = picked.size !== N; picked.clear(); if (on) for (let i = 0; i < N; i++) picked.add(i); grid.querySelectorAll('[data-c]').forEach(c => { c.checked = on; }); ready.hidden = true; sync(); };

    const get = async i => {
      for (let t = 0; ; t++) {
        const r = await fetch(url(i)).catch(() => null);
        if (r && r.ok) {
          const m = (r.headers.get('content-disposition') || '').match(/filename\*=UTF-8''([^;]+)/), b = await r.blob();
          return new File([b], m ? decodeURIComponent(m[1]) : `사진_${i + 1}.jpg`, { type: b.type });
        }
        if (r && r.status === 403) throw new Error('locked');
        if (t >= 2) throw new Error('load');
        await new Promise(s => setTimeout(s, 800 * (t + 1)));
      }
    };
    const getMany = async ids => {
      const out = []; let k = 0, done = 0;
      await Promise.all(Array.from({ length: 4 }, async () => { while (k < ids.length) { const n = k++; out[n] = await get(ids[n]); go.textContent = `준비하고 있어요 ${++done}/${ids.length}`; } }));
      return out;
    };
    const run = async f => {
      busy = true; msg.textContent = ''; sync();
      try { await f(); } catch (e) {
        if (e.message === 'locked') { busy = false; return lock(a); }
        msg.textContent = '저장하지 못한 사진이 있어요. 다시 눌러 주세요.';
      }
      busy = false; sync();
    };
    // 휴대폰은 한 번에 10장까지만 사진첩으로 넘길 수 있어 10장씩 나눕니다.
    const onPhone = ids => {
      const groups = []; for (let i = 0; i < ids.length; i += 10) groups.push(ids.slice(i, i + 10));
      const step = async g => {
        const files = await getMany(groups[g]);
        ready.hidden = false;
        ready.innerHTML = `<strong>${groups.length > 1 ? `${g + 1}번째 묶음(전체 ${groups.length}묶음) ` : ''}${files.length}장이 준비됐어요</strong><p>아래 버튼을 누르고 '이미지 저장'이나 사진 앱을 골라 주세요.</p><button type="button">휴대폰에 저장하기</button>`;
        ready.scrollIntoView({ block: 'center', behavior: 'smooth' });
        ready.querySelector('button').onclick = async () => {
          try { await navigator.share({ files }); } catch (e) {
            if (e.name === 'AbortError') return;
            files.forEach((f, n) => setTimeout(() => save(f, f.name), n * 400));
          }
          if (g + 1 < groups.length) { ready.innerHTML = '<strong>다음 묶음을 준비하고 있어요</strong>'; run(() => step(g + 1)); }
          else { ready.innerHTML = '<strong>다 됐어요!</strong>'; }
        };
      };
      return step(0);
    };
    const onPc = async ids => {
      if (ids.length === 1) { const [f] = await getMany(ids); return save(f, f.name); }
      const base = a.title.replace(/[\\/:*?"<>|]/g, ' ').trim(), P = 60, n = Math.ceil(ids.length / P);
      for (let p = 0; p < n; p++) save(await zip(await getMany(ids.slice(p * P, p * P + P))), `${base}${n > 1 ? `_${p + 1}` : ''}.zip`);
      msg.textContent = '내려받기 폴더에 저장했어요. 압축을 풀면 사진이 나와요.';
    };
    go.onclick = () => { const ids = [...picked].sort((x, y) => x - y); run(() => (phone ? onPhone : onPc)(ids)); };

    const d = document.createElement('dialog'); d.className = 'ph-view'; d.setAttribute('aria-label', '사진 크게 보기');
    d.innerHTML = '<img alt=""><button type="button" class="x" aria-label="닫기">✕</button><button type="button" class="p" aria-label="이전 사진">‹</button><button type="button" class="n" aria-label="다음 사진">›</button><div class="ph-foot"><span aria-live="polite"></span><a download>이 사진 저장</a></div>';
    document.body.append(d);
    let i = 0; const im = d.querySelector('img');
    const show = k => { i = (k + N) % N; im.src = url(i); im.alt = `${a.title} 사진 ${i + 1}`; d.querySelector('span').textContent = `${i + 1} / ${N}`; d.querySelector('.ph-foot a').href = url(i) + '?dl=1'; };
    grid.onclick = e => { const b = e.target.closest('button'); if (b) { show(+b.dataset.i); d.showModal(); } };
    d.querySelector('.x').onclick = () => d.close(); d.querySelector('.p').onclick = () => show(i - 1); d.querySelector('.n').onclick = () => show(i + 1);
    d.onclick = e => { if (e.target === d) d.close(); };
    d.onkeydown = e => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); };
    let x0 = null; d.ontouchstart = e => { x0 = e.touches[0].clientX; }; d.ontouchend = e => { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1)); };
  };

  const id = (qs('id') || '').replace(/[^0-9a-f]/gi, '');
  box.innerHTML = '<p class="muted">불러오는 중이에요…</p>';
  try {
    const r = await fetch(id ? `/api/photos/${id}` : '/api/photos'), d = await r.json();
    if (id) return r.status === 404 ? say('지금은 볼 수 없는 사진이에요') : !r.ok ? say('연결이 잘 안 됐어요. 잠시 뒤 다시 와 주세요') : d.photos ? album(d) : lock(d);
    if (!r.ok) throw 0;
    list(d.items);
  } catch (e) { say('연결이 잘 안 됐어요. 잠시 뒤 다시 와 주세요'); }
})();
