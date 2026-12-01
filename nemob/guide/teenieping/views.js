(() => {
  const photos = document.querySelectorAll('[data-photo]');
  const buttons = [...document.querySelectorAll('[data-cube-view]')];

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const view = button.dataset.cubeView;
      for (const photo of photos) photo.hidden = photo.dataset.photo !== view;
      for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
    });
  }

  if (parent === window) return;
  const expand = document.querySelector('#cube-expand');
  const mobile = matchMedia('(max-width: 730px), (max-height: 560px) and (pointer: coarse)');
  const updateExpand = () => { expand.hidden = !mobile.matches; };
  updateExpand();
  mobile.addEventListener('change', updateExpand);
  expand.addEventListener('click', () => parent.postMessage('nemoz-artist-open', location.origin));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') parent.postMessage('nemoz-artist-close', location.origin);
  });
})();
