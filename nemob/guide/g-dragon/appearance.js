function printCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')];
}

function applyPlatterFinish(THREE, deck, platterHeight) {
  // Color the raised CAD surface directly to avoid a second, overlapping platter.
  const positions = deck.geometry.getAttribute('position');
  const deckColor = deck.material.color.clone();
  const platterColor = new THREE.Color(0x39434a);
  const colors = new THREE.Float32BufferAttribute(new Float32Array(positions.count * 3), 3);
  for (let index = 0; index < positions.count; index++) {
    const onPlatter = Math.abs(positions.getZ(index) - platterHeight) < 0.01 &&
      Math.hypot(positions.getX(index), positions.getY(index)) < 20.01;
    const color = onPlatter ? platterColor : deckColor;
    colors.setXYZ(index, color.r, color.g, color.b);
  }
  deck.geometry.setAttribute('color', colors);
  deck.material.color.setHex(0xffffff);
  deck.material.vertexColors = true;
}

function colorTourWordmark(image) {
  const [canvas, ink] = printCanvas(image.width, image.height);
  // Letter boundaries in the existing 4096px wordmark. Colors follow the tour duct tape.
  const boundaries = [0, 595, 886, 1416, 1904, 2452, 2987, 3549, 4096];
  const palette = ['#d5a948', '#d5a948', '#c34a4f', '#439db5', '#a468a0', '#419b7a', '#d5a948', '#c34a4f'];
  palette.forEach((color, index) => {
    ink.fillStyle = color;
    ink.fillRect(boundaries[index], 0, boundaries[index + 1] - boundaries[index], canvas.height);
  });
  ink.globalCompositeOperation = 'destination-in';
  ink.drawImage(image, 0, 0);
  return canvas;
}

function humanTourMark(ticket) {
  const [canvas, ink] = printCanvas(115, 123);
  // Isolate the cyan human figures from the tour ticket, keeping their printed silhouette.
  ink.drawImage(ticket, 20, 56, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  const image = ink.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < image.data.length; i += 4) {
    const [red, green, blue] = image.data.subarray(i, i + 3);
    const cyan = Math.min(green, blue) - red;
    image.data.set([25, 182, 186, 255 * Math.max(0, Math.min(1, (cyan - 14) / 120))], i);
  }
  ink.putImageData(image, 0, 0);
  return canvas;
}

function albumTourMark(ticket) {
  const [canvas, ink] = printCanvas(119, 29);
  ink.drawImage(ticket, 137, 81, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  const image = ink.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < image.data.length; i += 4) {
    const light = Math.min(image.data[i], image.data[i + 1], image.data[i + 2]);
    image.data.set([169, 178, 179, 255 * Math.max(0, Math.min(1, (light - 35) / 186))], i);
  }
  ink.putImageData(image, 0, 0);
  return canvas;
}

async function makeArtistSidePrints(THREE, renderer) {
  const loader = new THREE.TextureLoader();
  const [wordmarkAsset, ticketAsset] = await Promise.all([
    loader.loadAsync('../../gd-wordmark-color.png'),
    loader.loadAsync('uber-human-mark-reference.png'),
  ]);
  const wordmark = colorTourWordmark(wordmarkAsset.image);
  const humanMark = humanTourMark(ticketAsset.image);
  const albumMark = albumTourMark(ticketAsset.image);
  function draw(ink, mark, centerX, centerY, width) {
    const height = width * mark.height / mark.width;
    ink.drawImage(mark, centerX - width / 2, centerY - height / 2, width, height);
  }
  function makeMap(canvas) {
    const map = new THREE.CanvasTexture(canvas);
    map.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return map;
  }

  // The print planes are ordered front, side, back, side.
  return [[wordmark, 568], [albumMark, 260], [humanMark, 155], [albumMark, 260]].map(([mark, width]) => {
    const [canvas, ink] = printCanvas(960, 576);
    ink.fillStyle = '#1c2023';
    ink.fillRect(0, 0, canvas.width, canvas.height);

    draw(ink, mark, canvas.width / 2, canvas.height / 2, width);
    return makeMap(canvas);
  });
}
