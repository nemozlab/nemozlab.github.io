function printCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')];
}

function colorTourWordmark(image) {
  const [canvas, ink] = printCanvas(image.width, image.height);
  // Letter boundaries in the existing 4096px wordmark. Colors follow the tour duct tape.
  const boundaries = [0, 595, 886, 1416, 1904, 2452, 2987, 3549, 4096];
  const palette = ['#ffca2b', '#ffca2b', '#f23639', '#27bade', '#a64f9e', '#14ab6b', '#ffca2b', '#f23639'];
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
    image.data.set([5, 222, 223, 255 * Math.max(0, Math.min(1, (cyan - 14) / 120))], i);
  }
  ink.putImageData(image, 0, 0);
  return canvas;
}

async function makeArtistPrints(THREE, renderer) {
  const loader = new THREE.TextureLoader();
  const [wordmarkAsset, ticketAsset] = await Promise.all([
    loader.loadAsync('../../gd-wordmark-color.png'),
    loader.loadAsync('uber-human-mark-reference.png'),
  ]);
  const wordmark = colorTourWordmark(wordmarkAsset.image);
  const humanMark = humanTourMark(ticketAsset.image);
  function draw(ink, mark, centerX, centerY, width) {
    const height = width * mark.height / mark.width;
    ink.drawImage(mark, centerX - width / 2, centerY - height / 2, width, height);
  }
  function makeMap(canvas) {
    const map = new THREE.CanvasTexture(canvas);
    map.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return map;
  }

  const sides = [0, 1, 2, 3].map(face => {
    const [canvas, ink] = printCanvas(960, 576);
    ink.fillStyle = '#17191b';
    ink.fillRect(0, 0, canvas.width, canvas.height);

    if (face === 0) {
      draw(ink, wordmark, 480, 212, 825);
      draw(ink, humanMark, 480, 360, 142);
    } else if (face === 2) {
      draw(ink, humanMark, 480, 224, 236);
      draw(ink, wordmark, 480, 423, 432);
    } else {
      draw(ink, humanMark, 480, 262, 222);
    }
    return makeMap(canvas);
  });

  const [deck, ink] = printCanvas(1024, 1024);
  // The front strip is clear of the disc and the two control housings.
  draw(ink, wordmark, 512, 943, 588);
  draw(ink, humanMark, 127, 151, 96);
  draw(ink, humanMark, 897, 151, 96);
  return {sides, deck: makeMap(deck)};
}

function applyArtistDeckPrint(material, map) {
  material.onBeforeCompile = shader => {
    shader.uniforms.artistDeckPrint = {value: map};
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 deckPoint; varying vec3 deckNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ndeckPoint = position; deckNormal = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D artistDeckPrint; varying vec3 deckPoint; varying vec3 deckNormal;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (deckPoint.z >= 39.5 && deckNormal.z > 0.75) {
          vec4 printColor = texture2D(artistDeckPrint, deckPoint.xy / 70.0 + 0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, printColor.rgb, printColor.a);
        }`);
  };
}
