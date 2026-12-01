// 이미지 확대 보기: 전체화면, 마우스 휠·핀치 확대축소, 드래그 이동, 바깥 클릭 닫기, 같은 묶음 안에서 이전·다음 넘기기
function initZoomViewer(dialog, target, img) {
  let s = 1, x = 0, y = 0, moved = false, last = null, sx = 0, sy = 0, group = [], idx = -1;
  if (!document.getElementById('zoom-nav-css')) {
    const st = document.createElement('style'); st.id = 'zoom-nav-css';
    st.textContent = '.zoom .znav{position:absolute;top:50%;z-index:1;width:48px;height:64px;margin-top:-32px;padding:0;font:300 40px/64px sans-serif;color:#fff;text-shadow:0 0 6px #000;background:transparent;border:0;cursor:pointer}.zoom .znav[hidden]{display:none}.zoom .zprev{left:8px}.zoom .znext{right:8px}.zoom .zcount{position:absolute;left:50%;bottom:14px;z-index:1;transform:translateX(-50%);font:14px/1 sans-serif;color:#fff;text-shadow:0 0 6px #000}';
    document.head.appendChild(st);
  }
  const ko = (document.documentElement.lang || 'ko').slice(0, 2);
  const L = { ko: ['이전 사진', '다음 사진'], ja: ['前の写真', '次の写真'], zh: ['上一张', '下一张'] }[ko] || ['Previous', 'Next'];
  const mk = (c, t, lab) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'znav ' + c; b.textContent = t; b.setAttribute('aria-label', lab); b.title = lab; dialog.appendChild(b); return b; };
  const prev = mk('zprev', '‹', L[0]), next = mk('znext', '›', L[1]);
  const count = document.createElement('div'); count.className = 'zcount'; dialog.appendChild(count);
  // 페이지의 클릭 처리(설명, 표시 상태 등)를 그대로 쓰도록 해당 썸네일 링크를 눌러 넘긴다
  const show = i => { if (group.length) group[(i + group.length) % group.length].click(); };
  const sync = () => {
    const cur = [...document.querySelectorAll('a[data-zoom]')].find(a => a.href === img.src);
    const box = cur && cur.closest('[data-zoom-group], .gallery, .hero, .steps, .item, section');
    group = cur ? [...(box || document).querySelectorAll('a[data-zoom]')] : [];
    idx = group.indexOf(cur);
    const many = group.length > 1;
    prev.hidden = next.hidden = count.hidden = !many;
  };
  const upd = () => { if (group.length > 1) count.textContent = (idx + 1) + ' / ' + group.length; };
  prev.addEventListener('click', () => { show(idx - 1); });
  next.addEventListener('click', () => { show(idx + 1); });
  dialog.addEventListener('keydown', e => {
    if (group.length < 2) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
  });
  const pts = new Map();
  const apply = () => { target.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) scale(${s})`; };
  const fit = () => {
    if (!img.naturalWidth) return;
    // 이미지 옆에 붙는 설명(예: 전원 버튼)이 있으면 그만큼 양쪽 여백을 남긴다
    const aside = [...target.children].reduce((m, c) => c !== img && !c.hidden ? Math.max(m, c.offsetWidth + 12) : m, 0);
    const k = Math.min((innerWidth * .94 - aside * 2) / img.naturalWidth, innerHeight * .88 / img.naturalHeight);
    img.style.width = img.naturalWidth * k + 'px';
  };
  const zoomAt = (k, cx, cy) => {
    const n = Math.min(8, Math.max(1, s * k)), r = n / s;
    const ox = cx - innerWidth / 2, oy = cy - innerHeight / 2;
    x = ox - (ox - x) * r; y = oy - (oy - y) * r; s = n;
    if (s === 1) { x = 0; y = 0; }
    apply();
  };
  img.addEventListener('load', fit);
  addEventListener('resize', fit);
  dialog.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
  dialog.addEventListener('dblclick', e => { if (target.contains(e.target)) zoomAt(s > 1 ? 1 / s : 2.5, e.clientX, e.clientY); });
  dialog.addEventListener('pointerdown', e => {
    if (e.target.closest('form, button')) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    dialog.setPointerCapture(e.pointerId);
    moved = false; last = null; sx = e.clientX; sy = e.clientY; target.classList.add('drag');
  });
  dialog.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    const p = pts.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1];
    if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (last) zoomAt(d / last, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      last = d;
    } else if (s > 1) { x += dx; y += dy; apply(); }
  });
  const up = e => {
    if (e.type === 'pointerup' && pts.size === 1 && s === 1 && group.length > 1) {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { moved = true; show(idx + (dx < 0 ? 1 : -1)); }
    }
    pts.delete(e.pointerId); last = null; if (!pts.size) target.classList.remove('drag'); };
  dialog.addEventListener('pointerup', up);
  dialog.addEventListener('pointercancel', up);
  dialog.addEventListener('click', e => { if (!moved && !target.contains(e.target) && !e.target.closest('form, button')) dialog.close(); });
  return { open() { s = 1; x = 0; y = 0; apply(); sync(); upd(); if (img.complete) fit(); if (!dialog.open) dialog.showModal(); } };
}
