(() => {
  const photo = document.querySelector('.cube-photo');
  const image = photo.querySelector('img');
  const buttons = [...document.querySelectorAll('[data-cube-view]')];
  const descriptions = {
    front: '티니핑 큐브 전면 사선 이미지',
    back: '티니핑 큐브 뒷면 사선 이미지'
  };

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const view = button.dataset.cubeView;
      photo.dataset.view = view;
      image.alt = descriptions[view];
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
