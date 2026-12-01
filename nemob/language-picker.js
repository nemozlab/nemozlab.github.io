const PLAYER_LANGUAGE_CODES = {ko: 'KO', zh: 'ZH', ja: 'JA'};


function initPlayerLanguagePicker(initialLanguage, onChange) {
  const picker = document.querySelector('.language-picker');
  const trigger = picker.querySelector('summary');
  const code = picker.querySelector('.language-code');
  const options = picker.querySelectorAll('[data-language]');

  function select(language) {
    code.textContent = PLAYER_LANGUAGE_CODES[language] || 'KO';
    for (const option of options) {
      option.setAttribute('aria-pressed', String(option.dataset.language === language));
    }
  }

  select(initialLanguage);
  for (const option of options) {
    option.addEventListener('click', () => {
      const language = option.dataset.language;
      if (option.dataset.href) {
        try { localStorage.setItem('nemo-lang', language); } catch {}
        location.href = option.dataset.href + location.search + location.hash;
        return;
      }
      if (onChange) onChange(language);
      try { localStorage.setItem('nemo-lang', language); } catch {}
      select(language);
      picker.open = false;
      trigger.focus();
    });
  }
  document.addEventListener('click', event => {
    if (picker.open && !picker.contains(event.target)) picker.open = false;
  });
  picker.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !picker.open) return;
    picker.open = false;
    trigger.focus();
  });
}

(function () {
  function mark() {
    document.querySelectorAll('.section-tabs').forEach(function (t) {
      var more = t.scrollWidth > t.clientWidth + 2 && t.scrollLeft + t.clientWidth < t.scrollWidth - 2;
      t.classList.toggle('has-more', more);
    });
  }
  addEventListener('load', mark);
  addEventListener('resize', mark);
  document.addEventListener('scroll', function (e) { if (e.target.classList && e.target.classList.contains('section-tabs')) mark(); }, true);
})();

/* 목차 탭: 스크롤 위치에 맞춰 현재 탭 표시, 모바일에서는 탭 줄만 상단 고정 */
(function () {
  var head, tabs, links, targets, raf = 0;
  function headBottom() { return tabs ? tabs.getBoundingClientRect().bottom : 0; }
  function spy() {
    raf = 0;
    if (!links.length) return;
    var vis = targets.filter(function (t) { return t.el && t.el.offsetParent !== null; });
    if (vis.length < 2) return;
    var line = headBottom() + 64, cur = vis[0];
    vis.forEach(function (t) { if (t.el.getBoundingClientRect().top <= line) cur = t; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = vis[vis.length - 1];
    links.forEach(function (a) {
      if (a === cur.a) { if (!a.hasAttribute('aria-current')) { a.setAttribute('aria-current', 'location'); center(a); } }
      else a.removeAttribute('aria-current');
    });
  }
  function center(a) {
    if (tabs.scrollWidth <= tabs.clientWidth) return;
    tabs.scrollTo({ left: a.offsetLeft - (tabs.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' });
  }
  function stick() {
    if (!head || !tabs) return;
    var mobile = matchMedia('(max-width: 730px)').matches;
    if (mobile) {
      head.style.position = 'sticky';
      head.style.top = -(head.offsetHeight - tabs.offsetHeight - 1) + 'px';
      head.style.zIndex = '30';
    } else { head.style.position = ''; head.style.top = ''; head.style.zIndex = ''; }
    document.documentElement.style.setProperty('--tabs-offset', (mobile ? tabs.offsetHeight + 8 : head.offsetHeight + 8) + 'px');
  }
  function init() {
    head = document.querySelector('.site-head');
    tabs = document.querySelector('.site-head .section-tabs');
    if (!tabs) return;
    links = [].slice.call(tabs.querySelectorAll('a[href^="#"]'));
    targets = links.map(function (a) { return { a: a, el: document.getElementById(a.getAttribute('href').slice(1)) }; });
    stick(); spy();
    addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(spy); }, { passive: true });
    addEventListener('resize', function () { stick(); spy(); });
    addEventListener('hashchange', function () { setTimeout(spy, 60); });
    var active = tabs.querySelector('[aria-current]'); if (active) center(active);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  addEventListener('load', function () { stick(); spy(); });
})();
