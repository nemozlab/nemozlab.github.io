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
