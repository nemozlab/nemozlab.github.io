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

async function makeArtistPrints(THREE, renderer) {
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

  const sides = [0, 1, 2, 3].map(face => {
    const [canvas, ink] = printCanvas(960, 576);
    ink.fillStyle = '#1c2023';
    ink.fillRect(0, 0, canvas.width, canvas.height);

    if (face === 0) {
      // One paired front lockup. The surrounding shell is deliberately unprinted.
      draw(ink, wordmark, 407, 289, 568);
      ink.fillStyle = '#4b565b';
      ink.fillRect(717, 247, 2, 84);
      draw(ink, humanMark, 788, 289, 86);
    } else if (face === 2) {
      draw(ink, albumMark, 480, 287, 260);
    } else if (face === 3) {
      ink.globalAlpha = .56;
      draw(ink, humanMark, 480, 288, 155);
    }
    return makeMap(canvas);
  });

  const [deck, ink] = printCanvas(1024, 1024);
  ink.beginPath();
  ink.arc(512, 512, 390, 0, Math.PI * 2);
  ink.lineWidth = 2.5;
  ink.strokeStyle = '#617276';
  ink.stroke();
  ink.globalAlpha = .76;
  draw(ink, humanMark, 128, 167, 58);
  return {sides, deck: makeMap(deck)};
}

function applyArtistDiscFinish(material) {
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      // The original foil image contains warm/cool sectors and near-white Gothic lettering.
      vec3 originalPrint = diffuseColor.rgb;
      float artistLuma = dot(originalPrint, vec3(0.2126, 0.7152, 0.0722));
      vec3 smokedFoil = mix(vec3(0.064, 0.079, 0.098), vec3(0.23, 0.27, 0.31), artistLuma);
      smokedFoil = mix(smokedFoil, originalPrint * 0.53, 0.64);
      float printWhite = min(originalPrint.r, min(originalPrint.g, originalPrint.b));
      float lettering = smoothstep(0.87, 0.97, printWhite);
      diffuseColor.rgb = mix(smokedFoil, vec3(0.68, 0.72, 0.73), lettering * 0.92);
    `);
  };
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
