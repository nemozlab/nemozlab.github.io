async function makeArtistPrints(THREE, renderer) {
  const loader = new THREE.TextureLoader();
  const [brush, wordmark] = await Promise.all([
    loader.loadAsync('../images/artist-g-dragon.webp'),
    loader.loadAsync('../../gd-wordmark-color.png'),
  ]);
  const width = 960, height = 576;
  return [0, 1, 2, 3].map(face => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ink = canvas.getContext('2d');
    ink.fillStyle = '#19171b';
    ink.fillRect(0, 0, width, height);

    const image = brush.image;
    const scale = Math.max(width / image.width, height / image.height);
    const drawnWidth = image.width * scale, drawnHeight = image.height * scale;
    ink.drawImage(image, (width - drawnWidth) / 2, (height - drawnHeight) * (face % 2 ? .82 : .48), drawnWidth, drawnHeight);

    // The existing daisy print stays visible on the side and behind the lettering.
    if (face === 0 || face === 2) {
      const fade = ink.createLinearGradient(0, 0, width, height / 4);
      fade.addColorStop(0, 'rgba(18,16,19,.95)');
      fade.addColorStop(.58, 'rgba(18,16,19,.38)');
      fade.addColorStop(1, 'rgba(18,16,19,0)');
      ink.fillStyle = fade;
      ink.fillRect(0, 0, width, height);
      const wordmarkWidth = face === 0 ? 578 : 328;
      ink.drawImage(wordmark.image, 72, face === 0 ? 232 : 440, wordmarkWidth, wordmarkWidth / 8);
    }

    const map = new THREE.CanvasTexture(canvas);
    map.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return map;
  });
}
