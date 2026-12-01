(() => {
  const css = document.createElement('style');
  css.textContent = '.top-button{position:fixed;right:max(16px,env(safe-area-inset-right),calc((100vw - 960px) / 2 - 64px));bottom:max(16px,env(safe-area-inset-bottom));z-index:20;display:grid;place-items:center;width:44px;height:44px;border:1px solid #08777a;border-radius:50%;background:#fff;color:#08777a;font:600 20px/1 Pretendard,system-ui,sans-serif;box-shadow:0 4px 12px #172e281f;cursor:pointer;opacity:0;visibility:hidden;transition:opacity .2s,visibility .2s}.top-button.is-visible{opacity:1;visibility:visible}.top-button:hover{background:#e8f9f9}.top-button:focus-visible{outline:2px solid #08777a;outline-offset:3px}';
  document.head.append(css);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'top-button';
  const lang = (document.documentElement.lang || 'ko').slice(0, 2);
  const label = {ja: 'ページの先頭へ', zh: '回到顶部'}[lang] || '맨 위로';
  button.setAttribute('aria-label', label);
  button.title = label;
  button.textContent = '↑';
  button.addEventListener('click', () => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  document.body.append(button);
  const update = () => button.classList.toggle('is-visible', window.scrollY > 400);
  window.addEventListener('scroll', update, { passive: true });
  update();
})();
