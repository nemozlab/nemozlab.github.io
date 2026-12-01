// 이미지 확대 보기: 전체화면, 마우스 휠·핀치 확대축소, 드래그 이동, 바깥 클릭 닫기
function initZoomViewer(dialog, target, img) {
  let s = 1, x = 0, y = 0, moved = false, last = null;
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
    moved = false; last = null; target.classList.add('drag');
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
  const up = e => { pts.delete(e.pointerId); last = null; if (!pts.size) target.classList.remove('drag'); };
  dialog.addEventListener('pointerup', up);
  dialog.addEventListener('pointercancel', up);
  dialog.addEventListener('click', e => { if (!moved && !target.contains(e.target) && !e.target.closest('form, button')) dialog.close(); });
  return { open() { s = 1; x = 0; y = 0; apply(); if (img.complete) fit(); dialog.showModal(); } };
}
