(() => {
  const stage = document.querySelector('#cube-stage');
  const canvas = stage.querySelector('canvas');
  const error = stage.querySelector('.cube-error');
  const viewButtons = [...document.querySelectorAll('[data-view]')];
  const reset = document.querySelector('#demo-reset');
  const auto = document.querySelector('#demo-auto');
  const pieceToggle = document.querySelector('#demo-piece-toggle');
  const expand = document.querySelector('#cube-expand');
  const mobile = matchMedia('(max-width: 730px), (max-height: 560px) and (pointer: coarse)');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function initialize() {
    const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-70, 70, 68, -68, 1, 550);
    const target = new THREE.Vector3(0, 17, 0);
    const cube = new THREE.Group();
    scene.add(cube);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc9cec9, .76));
    const key = new THREE.DirectionalLight(0xfffcf7, .74);
    key.position.set(-105, 145, 105);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, {left: -90, right: 90, top: 100, bottom: -90, near: 10, far: 400});
    key.shadow.normalBias = .18;
    key.shadow.bias = -.0004;
    key.shadow.radius = 3;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xe9f0ff, .36);
    fill.position.set(80, 55, -85);
    scene.add(fill);

    const material = (color, roughness = .65) => new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).convertSRGBToLinear(), roughness
    });
    const white = material('#f2eee6');
    const panels = material('#eae6de');
    const bore = material('#bbb6ad');
    const dark = material('#515451');
    const red = material('#eb6f70');
    const pink = material('#ed9abe');
    const yellow = material('#ffcd29');
    const blue = material('#4d7bdd');
    const cyan = material('#6cc8da');
    const violet = material('#b6b0e4');
    const evergreen = material('#56983f');
    const lightGreen = material('#6fae4c');
    const sphere = new THREE.SphereGeometry(1, 32, 20);

    function mesh(parent, geometry, finish, x = 0, y = 0, z = 0) {
      const node = new THREE.Mesh(geometry, finish);
      node.position.set(x, y, z);
      node.castShadow = node.receiveShadow = true;
      parent.add(node);
      return node;
    }

    function oval(parent, finish, x, y, z, width, height, depth) {
      const node = mesh(parent, sphere, finish, x, y, z);
      node.scale.set(width, height, depth);
      return node;
    }

    function roundedBox(width, height, depth, radius) {
      const geometry = new THREE.BoxGeometry(width, height, depth, 24, 24, 24);
      const position = geometry.getAttribute('position');
      const normals = geometry.getAttribute('normal');
      const point = new THREE.Vector3();
      const corner = new THREE.Vector3();
      const outward = new THREE.Vector3();
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i);
        corner.set(
          THREE.MathUtils.clamp(point.x, -width / 2 + radius, width / 2 - radius),
          THREE.MathUtils.clamp(point.y, -height / 2 + radius, height / 2 - radius),
          THREE.MathUtils.clamp(point.z, -depth / 2 + radius, depth / 2 - radius)
        );
        outward.copy(point).sub(corner).normalize();
        point.copy(corner).addScaledVector(outward, radius);
        position.setXYZ(i, point.x, point.y, point.z);
        normals.setXYZ(i, outward.x, outward.y, outward.z);
      }
      return geometry;
    }

    function roundedRectangle(width, height, radius) {
      const x = width / 2, y = height / 2;
      const contour = new THREE.Shape();
      contour.moveTo(-x + radius, -y);
      contour.lineTo(x - radius, -y);
      contour.quadraticCurveTo(x, -y, x, -y + radius);
      contour.lineTo(x, y - radius);
      contour.quadraticCurveTo(x, y, x - radius, y);
      contour.lineTo(-x + radius, y);
      contour.quadraticCurveTo(-x, y, -x, y - radius);
      contour.lineTo(-x, -y + radius);
      contour.quadraticCurveTo(-x, -y, -x + radius, -y);
      return contour;
    }

    function relief(parent, shape, finish, x, y, z, depth = 1.55, bevel = .32) {
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth, bevelEnabled: true, bevelSegments: 3, bevelSize: bevel, bevelThickness: bevel, curveSegments: 20
      });
      return mesh(parent, geometry, finish, x, y, z);
    }

    function line(parent, points, finish, radius) {
      const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
      return mesh(parent, new THREE.TubeGeometry(curve, 18, radius, 8, false), finish);
    }

    mesh(cube, roundedBox(57, 52, 57, 3), dark, 0, -1, 0);
    mesh(cube, roundedBox(64, 11, 64, 5), white, 0, 26.5, 0);
    mesh(cube, roundedBox(64, 7, 64, 3.35), white, 0, -28.5, 0);

    const grid = (columns, rows, spacingX, spacingY) =>
      Array.from({length: columns * rows}, (_, index) => [
        (index % columns - (columns - 1) / 2) * spacingX, ((rows - 1) / 2 - Math.floor(index / columns)) * spacingY
      ]);
    const faces = [grid(3, 4, 12, 10), grid(5, 5, 8.7, 8.5), grid(4, 4, 11, 10), grid(3, 4, 12, 10)].map((holes, index) => {
      const face = new THREE.Group();
      face.rotation.y = index * Math.PI / 2;
      cube.add(face);
      const shape = roundedRectangle(60.1, 45.5, 1.8);
      for (const [x, y] of holes) {
        const rim = new THREE.Path();
        rim.absarc(x, y, 1.75, 0, Math.PI * 2, true);
        shape.holes.push(rim);
      }
      relief(face, shape, [panels, bore], 0, -1.9, 29.2, 2.25, .3);
      return face;
    });

    const heart = new THREE.Shape();
    heart.moveTo(0, -4);
    heart.bezierCurveTo(-1.6, -2.4, -4.5, -.2, -4.5, 2);
    heart.bezierCurveTo(-4.5, 4.8, -1.5, 5.1, 0, 2.7);
    heart.bezierCurveTo(1.5, 5.1, 4.5, 4.8, 4.5, 2);
    heart.bezierCurveTo(4.5, -.2, 1.6, -2.4, 0, -4);
    relief(faces[0], heart, pink, 13, 6, 31.55);
    const black = material('#252723');
    oval(faces[0], black, -12, -.5, 32.6, 3.9, 3.9, 1.5);
    const peaceRing = mesh(faces[0], new THREE.TorusGeometry(3, .22, 10, 48), white, -12, -.5, 33.85);
    peaceRing.receiveShadow = false;
    line(faces[0], [[-12, 2.4, 33.95], [-12, -3.45, 33.95]], white, .20);
    line(faces[0], [[-14.1, -2.6, 33.95], [-12, -.6, 33.95], [-9.9, -2.6, 33.95]], white, .20);
    for (const [index, finish] of [blue, white, red].entries()) {
      const stripe = new THREE.Shape();
      stripe.moveTo(-3.5, -.68);
      stripe.bezierCurveTo(-1.25, -2, 1.1, 1.1, 3.5, 0);
      stripe.lineTo(3.5, 1.35);
      stripe.bezierCurveTo(1.1, 2.45, -1.25, -.65, -3.5, .67);
      stripe.closePath();
      relief(faces[0], stripe, finish, 11, -17 + index * 1.35, 31.7, 1.2, .13);
    }

    const smile = new THREE.Group();
    smile.position.set(-16, 4.3, 31.7);
    faces[1].add(smile);
    oval(smile, yellow, 0, 0, .9, 4.5, 4.5, 1.6);
    for (const side of [-1, 1]) oval(smile, black, side * 1.25, 1.15, 2.34, .34, .82, .18);
    line(smile, [[-1.8, -.75, 2.37], [0, -1.75, 2.43], [1.8, -.75, 2.37]], black, .20);
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 ? 2.1 : 4.3;
      star[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    star.closePath();
    relief(faces[1], star, violet, 7.8, -9.4, 31.65);
    relief(faces[3], star, violet, -14, 3, 31.65);
    relief(faces[3], roundedRectangle(6, 6, 1), cyan, 5, -.5, 31.65);
    const ring = mesh(faces[1], new THREE.TorusGeometry(3.25, 1.15, 18, 48), red, 17, 15.8, 33);
    ring.scale.z = .75;
    for (const [index, finish] of [evergreen, yellow, material('#f79142'), pink].entries()) {
      mesh(faces[1], new THREE.TorusGeometry(8.3 + index * 1.28, .65, 10, 36, Math.PI * .47), finish, 17, -23, 32.35);
    }
    const port = relief(faces[3], roundedRectangle(7.2, 3.8, 1.55), red, 0, -26.7, 32.0, .8, .25);
    port.castShadow = false;
    relief(faces[3], roundedRectangle(4.6, 1.8, .82), dark, 0, -26.7, 32.87, .075, .13);

    const wood = material('#ad7844');
    function tree(x, z, width, height, finish, taperAmount) {
      mesh(cube, new THREE.CylinderGeometry(1.55, 1.8, 6.1, 24), wood, x, 34.7, z);
      const crown = oval(cube, finish, x, 38 + height * .43, z, width, height * .55, width * .88);
      const geometry = sphere.clone();
      const vertices = geometry.getAttribute('position');
      for (let i = 0; i < vertices.count; i++) {
        const taper = 1 - Math.max(0, vertices.getY(i)) * taperAmount;
        vertices.setX(i, vertices.getX(i) * taper);
        vertices.setZ(i, vertices.getZ(i) * taper);
      }
      geometry.computeVertexNormals();
      crown.geometry = geometry;
    }
    tree(-17, -8, 8.5, 23, evergreen, .31);
    tree(11, -16, 8.5, 17.8, lightGreen, 0);
    oval(cube, evergreen, 17, 34, 2, 5.6, 5.5, 4.3).rotation.z = -.3;
    oval(cube, lightGreen, 23, 34, .35, 4.5, 4.7, 3.5).rotation.z = .4;

    function daisy(x, z, radius) {
      for (let i = 0; i < 9; i++) {
        const angle = i * Math.PI * 2 / 9;
        const petal = oval(cube, white, x + Math.cos(angle) * radius, 32.7, z + Math.sin(angle) * radius, 2, .8, .97);
        petal.rotation.y = -angle;
      }
      oval(cube, yellow, x, 33.2, z, 1.35, .8, 1.35);
    }
    daisy(-15, 5.5, 2.45);
    daisy(-6, 13, 2.54);
    for (const [index, x] of [-14, -6, 2, 10, 18].entries()) {
      mesh(cube, new THREE.CylinderGeometry(1.8, 2, 1.12, 24), index === 0 ? red : white, x, 32.36, 19);
    }

    const doll = new THREE.Group();
    doll.position.set(0, 0, -2);
    doll.rotation.y = .28;
    cube.add(doll);
    const skin = material('#fff1d7');
    const hair = material('#7e9ddf');
    const hairLight = material('#9bb7ed');
    const beret = material('#284ea9');
    const iris = material('#57363a', .45);
    const blush = material('#efa09e');
    const pedestal = mesh(cube, new THREE.CylinderGeometry(6.3, 6.7, 1.9, 48), white, 0, 32.1, -2);
    pedestal.receiveShadow = true;
    for (const side of [-1, 1]) {
      oval(doll, skin, side * 1.62, 34.2, .7, 1.55, 1.8, 2.0);
      oval(doll, skin, side * 3.05, 39.5, .5, 1.05, 2.4, 1.13).rotation.z = side * .22;
    }
    oval(doll, white, 0, 38.45, 0, 3.35, 4.8, 2.7);
    oval(doll, evergreen, 0, 42.22, 1.9, 2.9, .64, .83);
    oval(doll, evergreen, .7, 40.72, 2.63, .55, 1.52, .47).rotation.z = .2;
    oval(doll, hair, 0, 50.63, -.95, 7.64, 8.25, 6.18);
    oval(doll, skin, 0, 49, 2.13, 6.37, 6.28, 5.18);
    for (const side of [-1, 1]) {
      const lock = oval(doll, side < 0 ? hairLight : hair, side * 5.62, 49.8, 1.2, 2.23, 6.61, 2.66);
      lock.rotation.z = side * -.22;
      oval(doll, hair, side * 4.63, 45.56, -1.7, 2.4, 3.3, 2.53).rotation.z = side * -.17;
      const x = side * 2.52;
      oval(doll, dark, x, 48.98, 6.58, 1.5, 1.66, .62);
      oval(doll, white, x, 48.98, 6.82, 1.33, 1.52, .52);
      oval(doll, iris, x + .19, 48.86, 7.18, .99, 1.25, .30);
      oval(doll, black, x + .24, 49.02, 7.39, .68, .79, .21);
      oval(doll, white, x - .09, 49.57, 7.55, .37, .39, .13);
      oval(doll, blush, side * 3.63, 47.09, 6.26, .87, .35, .30);
      line(doll, [[x - .75, 51.18, 6.62], [x, 51.45, 6.78], [x + .62, 51.29, 6.69]], beret, .16);
    }
    line(doll, [[-.62, 46.66, 6.95], [0, 46.45, 7.02], [.62, 46.67, 6.95]], iris, .12);
    const fringe = oval(doll, hairLight, -2.31, 54.55, 4.27, 3.58, 5.32, 2.55);
    fringe.rotation.z = -.59;
    oval(doll, hair, 3.55, 54.72, 2.58, 2.68, 4.23, 2.74).rotation.z = .43;
    oval(doll, beret, .15, 57.26, -.64, 6.25, 2.03, 5.08).rotation.z = -.16;
    mesh(doll, new THREE.CylinderGeometry(.27, .36, 1.1, 14), beret, 1.0, 59.57, -.96).rotation.z = .26;

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = shadowCanvas.height = 128;
    const ink = shadowCanvas.getContext('2d');
    const gradient = ink.createRadialGradient(64, 64, 8, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(72,82,78,.36)');
    gradient.addColorStop(.56, 'rgba(72,82,78,.17)');
    gradient.addColorStop(1, 'rgba(72,82,78,0)');
    ink.fillStyle = gradient;
    ink.fillRect(0, 0, 128, 128);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(115, 104), new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false
    }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(3, -32.06, 3);
    scene.add(ground);

    const views = {
      home: [.62, .40], right: [Math.PI / 2, .035], 'back-right': [Math.PI * .75, .40],
      back: [Math.PI, .035], 'back-left': [-Math.PI * .75, .40], left: [-Math.PI / 2, .035],
      'front-left': [-Math.PI / 4, .40], front: [0, .035], top: [0, Math.PI / 2 - .014]
    };
    let [yaw, pitch] = views.home;
    let animation = 0;
    let pointer;

    function render() {
      const distance = 230;
      const horizontal = distance * Math.cos(pitch);
      camera.position.set(Math.sin(yaw) * horizontal, Math.sin(pitch) * distance, Math.cos(yaw) * horizontal).add(target);
      camera.lookAt(target);
      renderer.render(scene, camera);
    }

    function resize() {
      const {clientWidth: width, clientHeight: height} = stage;
      if (!width || !height) return;
      const aspect = width / height;
      const visibleHeight = Math.max(132, 110 / aspect);
      camera.left = -visibleHeight * aspect / 2;
      camera.right = -camera.left;
      camera.top = visibleHeight / 2;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      render();
    }

    function activeView(name) {
      for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === name));
    }

    function stop() {
      cancelAnimationFrame(animation);
      auto.setAttribute('aria-pressed', 'false');
    }

    function selectView(name) {
      stop();
      activeView(name);
      const [targetYaw, targetPitch] = views[name];
      if (reduceMotion.matches) {
        [yaw, pitch] = views[name];
        render();
        return;
      }
      const startYaw = yaw, startPitch = pitch, start = performance.now();
      const angle = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw));
      function move(now) {
        const progress = Math.min(1, (now - start) / 360);
        const ease = progress * progress * (3 - 2 * progress);
        yaw = startYaw + angle * ease;
        pitch = startPitch + (targetPitch - startPitch) * ease;
        render();
        if (progress < 1) animation = requestAnimationFrame(move);
      }
      animation = requestAnimationFrame(move);
    }

    for (const button of viewButtons) button.addEventListener('click', () => selectView(button.dataset.view));
    reset.addEventListener('click', () => selectView('home'));
    pieceToggle.addEventListener('click', () => {
      doll.visible = !doll.visible;
      pieceToggle.setAttribute('aria-pressed', String(doll.visible));
      pieceToggle.querySelector('[aria-hidden]').textContent = doll.visible ? 'ON' : 'OFF';
      renderer.shadowMap.needsUpdate = true;
      render();
    });
    auto.addEventListener('click', () => {
      if (auto.getAttribute('aria-pressed') === 'true') {
        stop();
        return;
      }
      stop();
      activeView(null);
      auto.setAttribute('aria-pressed', 'true');
      pitch = views.home[1];
      let last = performance.now();
      function spin(now) {
        yaw += Math.min(50, now - last) * .00065;
        last = now;
        render();
        animation = requestAnimationFrame(spin);
      }
      animation = requestAnimationFrame(spin);
    });

    function rotate(x, y) {
      stop();
      yaw -= x;
      pitch = THREE.MathUtils.clamp(pitch + y, -.55, Math.PI / 2 - .014);
      activeView(null);
      render();
    }
    canvas.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      pointer = {id: event.pointerId, x: event.clientX, y: event.clientY};
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (pointer?.id !== event.pointerId) return;
      rotate((event.clientX - pointer.x) * .009, (event.clientY - pointer.y) * .009);
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    });
    canvas.addEventListener('lostpointercapture', () => { pointer = null; });
    canvas.addEventListener('keydown', event => {
      const movement = {ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15]};
      if (!movement[event.key]) return;
      event.preventDefault();
      rotate(...movement[event.key]);
    });

    new ResizeObserver(resize).observe(stage);
    resize();
    for (const button of [...viewButtons, reset, auto, pieceToggle]) button.disabled = false;
    canvas.addEventListener('webglcontextlost', () => {
      stop();
      error.hidden = false;
      for (const button of [...viewButtons, reset, auto, pieceToggle]) button.disabled = true;
    });
  }

  if (parent !== window) {
    const updateExpand = () => { expand.hidden = !mobile.matches; };
    updateExpand();
    mobile.addEventListener('change', updateExpand);
    expand.addEventListener('click', () => parent.postMessage('nemoz-artist-open', location.origin));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') parent.postMessage('nemoz-artist-close', location.origin);
    });
  }

  try {
    initialize();
  } catch (failure) {
    error.hidden = false;
    console.error(failure);
  }
})();
