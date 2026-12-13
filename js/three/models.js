/* ============================================================
   js/three/models.js — 高精度 3D 建筑、GLSL 动态魔药坩埚、5 种物理玻璃药瓶与写实教授模型
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  function makeLabelTexture(THREE, title, subtitle, bg, fg, border) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg || '#1b140d';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = border || '#c8a052';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.fillStyle = fg || '#f4ead2';
    ctx.textAlign = 'center';
    ctx.font = 'bold 46px "Songti SC", Georgia, serif';
    ctx.fillText(title, 256, 86);
    if (subtitle) {
      ctx.fillStyle = border || '#d6b46e';
      ctx.font = '25px "PingFang SC", sans-serif';
      ctx.fillText(subtitle, 256, 138);
    }
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeBottleLabelTexture(THREE, text, sub, accent) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f3e7cb';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = accent || '#6f5228';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = '#1f150a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 42px "Songti SC", Georgia, serif';
    ctx.fillText(text, 128, 64);
    ctx.fillStyle = '#533c1f';
    ctx.font = '21px "PingFang SC", sans-serif';
    ctx.fillText(sub || '', 128, 100);
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ---------------- 1. 码头系船柱 ---------------- */
  function createMooringBollard(THREE, tex) {
    const group = new THREE.Group();
    const wetStoneMat = new THREE.MeshStandardMaterial({
      map: tex.wet_stone_albedo || null,
      bumpMap: tex.wet_stone_bump || null,
      bumpScale: 0.04,
      color: 0x677582,
      roughness: 0.5,
      metalness: 0.08
    });
    const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x2c343c, roughness: 0.56, metalness: 0.8 });
    const wornMetalMat = new THREE.MeshStandardMaterial({ map: tex.worn_brass || null, color: 0xaab4bd, roughness: 0.26, metalness: 0.9 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x8a6d49, roughness: 0.9, metalness: 0.02 });

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.36, 12), wetStoneMat);
    plinth.position.y = 0.18;
    group.add(plinth);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.72, 16), darkIronMat);
    post.position.y = 0.7;
    group.add(post);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.14, 16), darkIronMat);
    cap.position.y = 1.08;
    group.add(cap);
    for (let i = 0; i < 4; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.032, 10, 24), ropeMat);
      coil.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.06 : -0.05);
      coil.position.y = 0.48 + i * 0.065;
      group.add(coil);
    }
    const ringMount = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), darkIronMat);
    ringMount.position.set(0, 0.84, 0.17);
    group.add(ringMount);
    const mooringRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 20), wornMetalMat);
    mooringRing.position.set(0, 0.75, 0.24);
    mooringRing.rotation.x = 0.22;
    group.add(mooringRing);
    return group;
  }

  /* ---------------- 2. 入口拱门 ---------------- */
  function createEntranceArch(THREE, tex) {
    const group = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({
      map: tex.wet_stone_albedo || null,
      bumpMap: tex.wet_stone_bump || null,
      bumpScale: 0.05,
      color: 0x7a8590,
      roughness: 0.74,
      metalness: 0.06
    });
    const wetBaseMat = new THREE.MeshStandardMaterial({
      map: tex.wet_stone_albedo || null,
      color: 0x46525e,
      roughness: 0.34,
      metalness: 0.12
    });
    const oakMat = new THREE.MeshStandardMaterial({
      map: tex.aged_wood_bench || null,
      color: 0x5c402a,
      roughness: 0.72,
      metalness: 0.06
    });
    const wornBrassMat = new THREE.MeshStandardMaterial({
      map: tex.worn_brass || null,
      color: 0xe0bc6e,
      roughness: 0.24,
      metalness: 0.88
    });

    [-2.4, 2.4].forEach(function (x) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.4, 1.35), stoneMat);
      pillar.position.set(x, 2.2, 0);
      group.add(pillar);
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.6, 1.85), wetBaseMat);
      buttress.position.set(x + (x > 0 ? 0.55 : -0.55), 1.3, 0.15);
      group.add(buttress);
      const spout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.75), stoneMat);
      spout.position.set(x, 4.15, 0.92);
      group.add(spout);
    });

    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const angle = Math.PI * (1 - t);
      const voussoir = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 1.4), stoneMat);
      voussoir.position.set(Math.cos(angle) * 2.05, 3.25 + Math.sin(angle) * 1.65, 0);
      voussoir.rotation.z = angle - Math.PI / 2;
      group.add(voussoir);
    }

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.2, 1.25), stoneMat);
    lintel.position.set(0, 5.15, 0);
    group.add(lintel);

    [-1.65, 1.65].forEach(function (side) {
      const doorPivot = new THREE.Group();
      doorPivot.position.set(side, 0, -0.35);
      doorPivot.rotation.y = side < 0 ? 1.15 : -1.15;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.55, 3.65, 0.14), oakMat);
      leaf.position.set(side < 0 ? 0.78 : -0.78, 1.82, 0);
      doorPivot.add(leaf);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 18), wornBrassMat);
      handle.position.set(side < 0 ? 1.32 : -1.32, 1.35, 0.1);
      doorPivot.add(handle);
      group.add(doorPivot);
    });

    const thresholdLeft = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 1.45), stoneMat);
    thresholdLeft.position.set(-1.3, 0.08, 0);
    group.add(thresholdLeft);
    const thresholdRight = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 1.45), stoneMat);
    thresholdRight.position.set(1.3, 0.08, 0);
    group.add(thresholdRight);
    const wornCenter = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 1.45), wetBaseMat);
    wornCenter.position.set(0, 0.05, 0);
    group.add(wornCenter);

    const printMat = new THREE.MeshStandardMaterial({ color: 0x263847, roughness: 0.12, metalness: 0.35 });
    [[-0.22, 0.55, 0.08], [0.18, 0.05, -0.05], [-0.18, -0.55, 0.06], [0.2, -1.15, -0.08]].forEach(function (fp) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.015, 10), printMat);
      m.scale.set(0.8, 1, 1.8);
      m.position.set(fp[0], 0.11, fp[1]);
      m.rotation.y = fp[2];
      group.add(m);
    });

    return group;
  }

  /* ---------------- 3. 霍格沃茨城堡外观 ---------------- */
  function createHogwartsCastle(THREE, tex) {
    const group = new THREE.Group();
    const cliffMat = new THREE.MeshStandardMaterial({ color: 0x1e2938, roughness: 0.92, metalness: 0.04 });
    const castleStoneMat = new THREE.MeshStandardMaterial({ map: tex.wet_stone_albedo || null, color: 0x4b5b70, roughness: 0.82, metalness: 0.06 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x243347, roughness: 0.68, metalness: 0.15 });
    const warmWindowMat = new THREE.MeshBasicMaterial({ color: 0xf7d384 });
    const dimWindowMat = new THREE.MeshBasicMaterial({ color: 0x33465e });

    const cliff = new THREE.Mesh(new THREE.ConeGeometry(34, 18, 9), cliffMat);
    cliff.scale.set(1.65, 1, 1.1);
    cliff.position.set(0, 5.5, 0);
    group.add(cliff);
    const cliffWest = new THREE.Mesh(new THREE.ConeGeometry(22, 13, 8), cliffMat);
    cliffWest.position.set(-28, 3.5, 6);
    group.add(cliffWest);

    function addTower(x, y, z, radius, height, spireH, litWindows) {
      const tGroup = new THREE.Group();
      tGroup.position.set(x, y, z);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.08, height, 14), castleStoneMat);
      body.position.y = height / 2;
      tGroup.add(body);
      const cornice = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.15, radius * 1.05, 0.7, 14), castleStoneMat);
      cornice.position.y = height;
      tGroup.add(cornice);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.12, spireH, 14), roofMat);
      spire.position.y = height + spireH / 2 + 0.3;
      tGroup.add(spire);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const wy = height * (0.35 + (i % 3) * 0.22);
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.3, 0.35), litWindows.indexOf(i) !== -1 ? warmWindowMat : dimWindowMat);
        win.position.set(Math.sin(angle) * (radius + 0.02), wy, Math.cos(angle) * (radius + 0.02));
        win.rotation.y = angle;
        tGroup.add(win);
      }
      group.add(tGroup);
    }

    addTower(-2, 11.5, -2, 3.4, 20, 10.5, [0, 2, 5]);
    addTower(-9.5, 11, 2.5, 2.3, 14.5, 7.5, [0, 3]);
    addTower(-18.5, 10, 5, 2.7, 13, 8.2, [0, 4]);
    addTower(14.5, 11, 1.5, 2.8, 15.5, 8.8, [0, 1, 5]);
    addTower(22.5, 9.5, 5.5, 2.1, 11.5, 6.2, [0, 5]);

    const hallBody = new THREE.Mesh(new THREE.BoxGeometry(16, 8.2, 8.6), castleStoneMat);
    hallBody.position.set(6.5, 14.5, 4.5);
    group.add(hallBody);
    const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 5.6, 4), roofMat);
    hallRoof.rotation.y = Math.PI / 4;
    hallRoof.scale.set(1.6, 1, 0.88);
    hallRoof.position.set(6.5, 21.2, 4.5);
    group.add(hallRoof);

    for (let i = 0; i < 5; i++) {
      const wx = 0.2 + i * 3.1;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.4, 0.6), roofMat);
      frame.position.set(wx, 14.6, 8.7);
      group.add(frame);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.8, 0.25), i === 1 || i === 2 || i === 4 ? warmWindowMat : dimWindowMat);
      glass.position.set(wx, 14.6, 8.92);
      group.add(glass);
    }

    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(28, 1.2, 3.2), castleStoneMat);
    bridgeDeck.position.set(-14, 7.8, 14.5);
    bridgeDeck.rotation.y = 0.26;
    group.add(bridgeDeck);
    const pierInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 9.5, 3.4), castleStoneMat, 5);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 5; i++) {
      dummy.position.set(-24 + i * 5.2, 3.2, 17.2 - i * 1.35);
      dummy.rotation.set(0, 0.26, 0);
      dummy.updateMatrix();
      pierInst.setMatrixAt(i, dummy.matrix);
    }
    group.add(pierInst);

    const waterGateLeft = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.2, 4.4), castleStoneMat);
    waterGateLeft.position.set(-4.5, 3.2, 16.5);
    group.add(waterGateLeft);
    const waterGateRight = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.2, 4.4), castleStoneMat);
    waterGateRight.position.set(4.5, 3.2, 16.5);
    group.add(waterGateRight);
    const waterGateTop = new THREE.Mesh(new THREE.BoxGeometry(11.8, 2.2, 4.6), castleStoneMat);
    waterGateTop.position.set(0, 7.4, 16.5);
    group.add(waterGateTop);

    return group;
  }

  /* ---------------- 4. 精雕铜铁坩埚 + GLSL 动态魔药液面 Shader ---------------- */
  function createPewterCauldron(THREE, tex) {
    const group = new THREE.Group();

    const pewterMat = new THREE.MeshStandardMaterial({
      color: 0x4d565e,
      roughness: 0.44,
      metalness: 0.78
    });
    const copperRimMat = new THREE.MeshStandardMaterial({
      map: tex.worn_brass || null,
      color: 0xc29864,
      roughness: 0.24,
      metalness: 0.92
    });
    const ironStandMat = new THREE.MeshStandardMaterial({ color: 0x2a2f35, roughness: 0.68, metalness: 0.72 });

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 24), ironStandMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.14;
    group.add(ring);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.2, 8), ironStandMat);
      leg.position.set(Math.cos(a) * 0.31, 0.09, Math.sin(a) * 0.31);
      group.add(leg);
    }

    const embers = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 0.05, 14),
      new THREE.MeshBasicMaterial({ color: 0xf07830 })
    );
    embers.position.y = 0.03;
    group.add(embers);

    const points = [
      new THREE.Vector2(0.0, 0.1),
      new THREE.Vector2(0.24, 0.11),
      new THREE.Vector2(0.38, 0.26),
      new THREE.Vector2(0.415, 0.44),
      new THREE.Vector2(0.355, 0.58),
      new THREE.Vector2(0.395, 0.635),
      new THREE.Vector2(0.34, 0.635),
      new THREE.Vector2(0.31, 0.56),
      new THREE.Vector2(0.34, 0.32),
      new THREE.Vector2(0.2, 0.16),
      new THREE.Vector2(0.0, 0.15)
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(points, 36), pewterMat);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.368, 0.024, 12, 36), copperRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.635;
    group.add(rim);

    // 锅身做旧铜箍与铆钉
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.408, 0.012, 8, 32), copperRimMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.44;
    group.add(band);

    [-0.415, 0.415].forEach(function (x) {
      const ear = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.017, 10, 18), copperRimMat);
      ear.position.set(x, 0.48, 0);
      ear.rotation.y = Math.PI / 2;
      group.add(ear);
    });

    // GLSL 动态魔药液面 Shader（支持清亮银波 / 绿色沉降纹路 / 蓝色星光点 / 异常紫绿紊流）
    let liquidMat;
    const liquidUniforms = {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(0x274056) },
      uAccentColor: { value: new THREE.Color(0x7ac4ff) },
      uReactionMode: { value: 0 }, // 0=idle, 1=银露清亮波纹, 2=灰苔液绿色沉降纹, 3=月盐蓝光星点, 4=错误紊流
      uRippleStrength: { value: 0.15 }
    };

    if (THREE.ShaderMaterial) {
      liquidMat = new THREE.ShaderMaterial({
        uniforms: liquidUniforms,
        transparent: true,
        vertexShader: [
          'varying vec2 vUv;',
          'uniform float uTime;',
          'uniform float uRippleStrength;',
          'void main() {',
          '  vUv = uv;',
          '  vec3 pos = position;',
          '  float d = length(uv - 0.5) * 2.0;',
          '  float wave = sin(d * 18.0 - uTime * 4.5) * 0.008 * uRippleStrength;',
          '  pos.z += wave;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'varying vec2 vUv;',
          'uniform float uTime;',
          'uniform vec3 uBaseColor;',
          'uniform vec3 uAccentColor;',
          'uniform float uReactionMode;',
          'uniform float uRippleStrength;',
          'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'void main() {',
          '  vec2 c = vUv - 0.5;',
          '  float r = length(c) * 2.0;',
          '  float ang = atan(c.y, c.x);',
          '  float swirl = sin(ang * 3.0 + r * 6.0 - uTime * 1.4) * 0.5 + 0.5;',
          '  vec3 col = mix(uBaseColor * 0.72, uBaseColor * 1.18, swirl * 0.55);',
          '  float rim = smoothstep(0.65, 1.0, r);',
          '  col += uAccentColor * rim * 0.35;',
          '  if (uReactionMode > 0.5 && uReactionMode < 1.5) {',
          '    float ring = sin(r * 22.0 - uTime * 6.0) * 0.5 + 0.5;',
          '    col = mix(col, vec3(0.82, 0.94, 1.0), ring * 0.55 * (1.0 - r * 0.4));',
          '  } else if (uReactionMode >= 1.5 && uReactionMode < 2.5) {',
          '    float vein = sin(c.x * 16.0 + sin(c.y * 14.0 + uTime * 1.2)) * cos(c.y * 15.0 - uTime * 0.9);',
          '    float mask = smoothstep(0.15, 0.72, vein * 0.5 + 0.5);',
          '    col = mix(col, vec3(0.28, 0.78, 0.46), mask * 0.62);',
          '  } else if (uReactionMode >= 2.5 && uReactionMode < 3.5) {',
          '    vec2 grid = floor((vUv + vec2(0.0, -uTime * 0.04)) * 18.0);',
          '    float sp = step(0.91, hash(grid)) * (0.5 + 0.5 * sin(uTime * 6.0 + hash(grid) * 12.0));',
          '    col = mix(col, vec3(0.45, 0.78, 1.0), 0.32) + vec3(0.55, 0.88, 1.0) * sp * 1.1;',
          '  } else if (uReactionMode >= 3.5) {',
          '    float turb = sin(r * 24.0 + uTime * 8.0) * cos(ang * 5.0 - uTime * 4.0);',
          '    col = mix(vec3(0.32, 0.16, 0.38), vec3(0.48, 0.72, 0.24), turb * 0.5 + 0.5);',
          '  }',
          '  gl_FragColor = vec4(col, 0.95);',
          '}'
        ].join('\n')
      });
      // 兼容外部旧字段访问（color / emissive）
      liquidMat.color = liquidUniforms.uBaseColor.value;
      liquidMat.emissive = liquidUniforms.uAccentColor.value;
    } else {
      liquidMat = new THREE.MeshStandardMaterial({
        color: 0x274056,
        emissive: 0x163858,
        emissiveIntensity: 0.7,
        roughness: 0.15,
        metalness: 0.22,
        transparent: true,
        opacity: 0.94
      });
    }

    const liquid = new THREE.Mesh(new THREE.CircleGeometry(0.326, 36), liquidMat);
    liquid.rotation.x = -Math.PI / 2;
    liquid.position.y = 0.525;
    group.add(liquid);

    const rippleRings = [];
    for (let i = 0; i < 3; i++) {
      const rMat = new THREE.MeshBasicMaterial({ color: 0xa0dcff, transparent: true, opacity: 0, side: THREE.DoubleSide });
      const rMesh = new THREE.Mesh(new THREE.RingGeometry(0.04, 0.068, 32), rMat);
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.y = 0.532;
      group.add(rMesh);
      rippleRings.push(rMesh);
    }

    const coldMistMat = new THREE.MeshBasicMaterial({ color: 0xdce8f2, transparent: true, opacity: 0, depthWrite: false });
    const coldMist = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.44, 0.18, 24, 1, true), coldMistMat);
    coldMist.position.y = 0.66;
    group.add(coldMist);

    const runeMat = new THREE.MeshBasicMaterial({
      map: tex.cauldron_runes || null,
      color: 0xffe494,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const runePlane = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), runeMat);
    runePlane.rotation.x = -Math.PI / 2;
    runePlane.position.y = 0.538;
    runePlane.userData = { interactable: 'cauldron_runes' };
    group.add(runePlane);

    // Three.js r160 物理强度点光源（decay=2，足以照亮坩埚铜沿、玻璃瓶与桌沿）
    const glowLight = new THREE.PointLight(0x5fa6dc, 4.5, 5.5, 2);
    glowLight.position.set(0, 0.85, 0);
    group.add(glowLight);

    group.userData = {
      liquid: liquid,
      liquidMat: liquidMat,
      liquidUniforms: liquidUniforms,
      rippleRings: rippleRings,
      coldMist: coldMist,
      coldMistMat: coldMistMat,
      runePlane: runePlane,
      runeMat: runeMat,
      glowLight: glowLight
    };

    return group;
  }

  /* ---------------- 5. 魔药操作台、照明托盘与五种物理玻璃药瓶 ---------------- */
  function createPotionsBench(THREE, tex, quality) {
    const group = new THREE.Group();
    const isLow = quality === 'low';

    const benchTopMat = new THREE.MeshStandardMaterial({
      map: tex.aged_wood_bench || null,
      color: 0x8a6445,
      roughness: 0.56,
      metalness: 0.06
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x452f1f, roughness: 0.78, metalness: 0.05 });
    const brassMat = new THREE.MeshStandardMaterial({ map: tex.worn_brass || null, color: 0xd6ae5e, roughness: 0.28, metalness: 0.86 });
    const parchmentMat = new THREE.MeshStandardMaterial({ color: 0xe9dbc0, roughness: 0.86 });

    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.14, 1.28), benchTopMat);
    slab.position.y = 0.92;
    slab.receiveShadow = true;
    slab.castShadow = true;
    group.add(slab);

    // 黄铜包角装饰
    [[-1.4, -0.61], [1.4, -0.61], [-1.4, 0.61], [1.4, 0.61]].forEach(function (c) {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.1), brassMat);
      corner.position.set(c[0], 0.92, c[1]);
      group.add(corner);
    });

    [[-1.22, -0.48], [1.22, -0.48], [-1.22, 0.48], [1.22, 0.48]].forEach(function (pos) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.86, 0.14), darkWoodMat);
      leg.position.set(pos[0], 0.43, pos[1]);
      leg.castShadow = true;
      group.add(leg);
    });
    const stretcher = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.12), darkWoodMat);
    stretcher.position.set(0, 0.28, 0);
    group.add(stretcher);

    // 干净的黄铜边橡木托盘：承放《雾里的蓝光》三瓶主材（便于手机小屏辨认）
    const tray = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.025, 0.52), darkWoodMat);
    tray.position.set(-0.78, 1.002, 0.12);
    tray.receiveShadow = true;
    group.add(tray);
    const trayRim = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.018, 0.56), brassMat);
    trayRim.position.set(-0.78, 0.996, 0.12);
    group.add(trayRim);

    // 实验室小道具：黄铜天平、摊开的魔药书、羊皮纸与墨水瓶、研钵与小沙漏
    const scalePole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.36, 10), brassMat);
    scalePole.position.set(-1.24, 1.17, -0.34);
    group.add(scalePole);
    const scaleBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.016, 0.016), brassMat);
    scaleBeam.position.set(-1.24, 1.33, -0.34);
    group.add(scaleBeam);

    const openBook = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.032, 0.24), parchmentMat);
    openBook.position.set(0.86, 1.006, -0.34);
    openBook.rotation.y = -0.22;
    group.add(openBook);

    const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.09, 12), new THREE.MeshStandardMaterial({ color: 0x626b73, roughness: 0.78 }));
    mortar.position.set(1.24, 1.035, -0.24);
    group.add(mortar);

    // 五种独立瓶形（3 瓶主线显影药水材料在托盘上 + 2 瓶干扰材料）
    const bottleSpecs = [
      { id: 'silver_dew',  name: '银露',   sub: '清亮银露', x: -1.14, z: 0.14, y: 1.015, shape: 'round_neck', contentColor: 0xd4edff, emissive: 0x4580b5, accent: '#5a8ab8' },
      { id: 'grey_moss',   name: '灰苔液', sub: '幽绿苔汁', x: -0.78, z: 0.10, y: 1.015, shape: 'conical',    contentColor: 0x52b878, emissive: 0x1e5c36, accent: '#3e8558' },
      { id: 'moon_salt',   name: '月盐',   sub: '细白晶盐', x: -0.44, z: 0.16, y: 1.015, shape: 'square',     contentColor: 0x8cc8ff, emissive: 0x2c68b8, accent: '#4d7dc0' },
      { id: 'wormwood',    name: '苦艾根', sub: '苦涩干根', x: 0.78,  z: 0.14, y: 0.99,  shape: 'vial',       contentColor: 0x865d8c, emissive: 0x241229, accent: '#754e7a' },
      { id: 'lake_gravel', name: '黑湖砾石', sub: '潮湿细砂', x: 1.10, z: 0.24, y: 0.99,  shape: 'ancient',    contentColor: 0x556878, emissive: 0x111a22, accent: '#4d5d6b' }
    ];

    const corkMat = new THREE.MeshStandardMaterial({ color: 0xa87f52, roughness: 0.9 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6f2fa,
      roughness: 0.1,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      ior: 1.48,
      transmission: isLow ? 0 : 0.42,
      thickness: 0.08,
      transparent: true,
      opacity: isLow ? 0.46 : 0.62
    });

    const bottles = {};
    bottleSpecs.forEach(function (spec) {
      const bGroup = new THREE.Group();
      bGroup.position.set(spec.x, spec.y, spec.z);
      bGroup.userData = {
        ingredientId: spec.id,
        name: spec.name,
        homePos: new THREE.Vector3(spec.x, spec.y, spec.z)
      };

      const contentMat = new THREE.MeshStandardMaterial({
        color: spec.contentColor,
        emissive: spec.emissive,
        emissiveIntensity: 0.45,
        roughness: 0.42
      });

      let bodyMesh, contentMesh, neckY = 0.23, labelZ = 0.092;
      if (spec.shape === 'round_neck') {
        bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 14), glassMat);
        bodyMesh.position.y = 0.095;
        contentMesh = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), contentMat);
        contentMesh.position.y = 0.086;
        neckY = 0.21;
        labelZ = 0.091;
      } else if (spec.shape === 'conical') {
        bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.096, 0.23, 18), glassMat);
        bodyMesh.position.y = 0.115;
        contentMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.084, 0.125, 16), contentMat);
        contentMesh.position.y = 0.068;
        neckY = 0.245;
        labelZ = 0.082;
      } else if (spec.shape === 'square') {
        bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.19, 0.135), glassMat);
        bodyMesh.position.y = 0.095;
        contentMesh = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.13, 0.112), contentMat);
        contentMesh.position.y = 0.072;
        neckY = 0.21;
        labelZ = 0.072;
      } else if (spec.shape === 'vial') {
        bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.27, 16), glassMat);
        bodyMesh.position.y = 0.135;
        contentMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.18, 14), contentMat);
        contentMesh.position.y = 0.095;
        neckY = 0.285;
        labelZ = 0.058;
      } else {
        bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.105, 0.16, 10), glassMat);
        bodyMesh.position.y = 0.08;
        contentMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.088, 0.10, 10), contentMat);
        contentMesh.position.y = 0.056;
        neckY = 0.175;
        labelZ = 0.098;
      }

      bodyMesh.userData.ingredientId = spec.id;
      contentMesh.userData.ingredientId = spec.id;
      bodyMesh.castShadow = true;
      bGroup.add(contentMesh);
      bGroup.add(bodyMesh);

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.06, 12), glassMat);
      neck.position.y = neckY;
      bGroup.add(neck);

      const brassCollar = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.007, 8, 16), brassMat);
      brassCollar.rotation.x = Math.PI / 2;
      brassCollar.position.y = neckY - 0.012;
      bGroup.add(brassCollar);

      const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.023, 0.052, 10), corkMat);
      cork.position.y = neckY + 0.04;
      bGroup.add(cork);

      const lblMat = new THREE.MeshStandardMaterial({
        map: makeBottleLabelTexture(THREE, spec.name, spec.sub, spec.accent),
        roughness: 0.82
      });
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.118, 0.062), lblMat);
      lbl.position.set(0, 0.1, labelZ);
      lbl.userData.ingredientId = spec.id;
      bGroup.add(lbl);

      group.add(bGroup);
      bottles[spec.id] = bGroup;
    });

    group.userData = { bottles: bottles };
    return group;
  }

  function createSignPlaque(THREE, title, subtitle, accentColor) {
    const tex = makeLabelTexture(THREE, title, subtitle, '#1e1812', '#f7eedc', accentColor || '#d4aa5e');
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.44, metalness: 0.28 });
    return new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.56, 0.06), mat);
  }

  /* ---------------- 6. 旧木掉漆讲台 ---------------- */
  function createLectern(THREE, tex) {
    const group = new THREE.Group();
    const darkWoodMat = new THREE.MeshStandardMaterial({
      map: tex.aged_wood_bench || null,
      color: 0x422d1e,
      roughness: 0.74,
      metalness: 0.06
    });
    const wornEdgeMat = new THREE.MeshStandardMaterial({ color: 0x6b4d34, roughness: 0.64, metalness: 0.08 });
    const brassMat = new THREE.MeshStandardMaterial({ map: tex.worn_brass || null, color: 0xcfa455, roughness: 0.3, metalness: 0.85 });
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xeee2c6, roughness: 0.86 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.62), darkWoodMat);
    base.position.y = 0.07;
    base.castShadow = true;
    group.add(base);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.96, 0.46), darkWoodMat);
    body.position.y = 0.62;
    body.castShadow = true;
    group.add(body);
    const topSlope = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.58), wornEdgeMat);
    topSlope.position.set(0, 1.14, 0.02);
    topSlope.rotation.x = 0.22;
    group.add(topSlope);
    const ledger = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.3), paperMat);
    ledger.position.set(0, 1.19, 0.02);
    ledger.rotation.x = 0.22;
    group.add(ledger);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.48), brassMat);
    trim.position.set(0, 1.04, 0);
    group.add(trim);
    return group;
  }

  /* ---------------- 7. 墙面 3D 配方黑板（支持《雾里的蓝光》显影药水步骤勾选） ---------------- */
  function createRecipeBoard3D(THREE) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;

    function drawBoard(completedCount) {
      ctx.fillStyle = '#181f26';
      ctx.fillRect(0, 0, 512, 384);
      ctx.strokeStyle = '#b48c45';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 496, 368);

      ctx.fillStyle = '#f0d394';
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px "Songti SC", Georgia, serif';
      ctx.fillText('显影药水 · 配方板', 256, 60);

      ctx.strokeStyle = 'rgba(240,211,148,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(46, 82);
      ctx.lineTo(466, 82);
      ctx.stroke();

      const steps = [
        { name: '1. 银露',   note: '圆腹细颈瓶 · 激起清亮波纹', color: '#d4edff' },
        { name: '2. 灰苔液', note: '锥形药剂瓶 · 绿色纹路下沉', color: '#52b878' },
        { name: '3. 月盐',   note: '方形玻璃瓶 · 细小蓝光浮起', color: '#8cc8ff' }
      ];

      ctx.textAlign = 'left';
      steps.forEach(function (st, idx) {
        const y = 148 + idx * 72;
        const done = idx < completedCount;
        ctx.fillStyle = st.color;
        ctx.beginPath();
        ctx.arc(68, y - 10, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = done ? '#a5eab2' : '#f7efe0';
        ctx.font = 'bold 28px "Songti SC", Georgia, serif';
        ctx.fillText((done ? '✓ ' : '○ ') + st.name, 94, y);

        ctx.fillStyle = done ? '#82c792' : '#c0ccd8';
        ctx.font = '20px "PingFang SC", sans-serif';
        ctx.fillText(st.note, 94, y + 28);
      });

      ctx.fillStyle = '#dec082';
      ctx.textAlign = 'center';
      ctx.font = '19px "PingFang SC", sans-serif';
      ctx.fillText('先选托盘药瓶，再对坩埚「倒入」；拿错可换', 256, 348);
      tex.needsUpdate = true;
    }

    drawBoard(0);

    const group = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x47301e, roughness: 0.74 });
    const boardMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.06 });
    const backing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.34, 0.08), frameMat);
    group.add(backing);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 1.24), boardMat);
    face.position.z = 0.044;
    face.userData = { interactable: 'recipe_board' };
    group.add(face);
    group.userData = { updateSteps: drawBoard };
    return group;
  }

  /* ---------------- 8. 写实连续曲面魔药教授（雕塑级面部、多层长发摆动、5指手掌与完整面部绑定） ---------------- */
  function makeProfessorSkinTextures(THREE) {
    const size = 512;
    const aCanvas = document.createElement('canvas');
    aCanvas.width = size;
    aCanvas.height = size;
    const actx = aCanvas.getContext('2d');
    const grad = actx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#d8beaa');
    grad.addColorStop(0.45, '#d5b7a2');
    grad.addColorStop(0.78, '#c9ab98');
    grad.addColorStop(1, '#bfa290');
    actx.fillStyle = grad;
    actx.fillRect(0, 0, size, size);

    // 眼下阴影、法令纹与微妙血色变化
    actx.fillStyle = 'rgba(116, 86, 82, 0.16)';
    actx.fillRect(150, 210, 74, 24);
    actx.fillRect(288, 210, 74, 24);
    actx.fillStyle = 'rgba(165, 108, 96, 0.09)';
    actx.fillRect(130, 245, 92, 60);
    actx.fillRect(290, 245, 92, 60);

    // 细微皮肤毛孔与胡茬颗粒
    for (let i = 0; i < 2400; i++) {
      const x = (i * 97) % size;
      const y = (i * 193) % size;
      actx.fillStyle = i % 3 === 0 ? 'rgba(118,86,74,0.065)' : 'rgba(236,216,198,0.055)';
      actx.fillRect(x, y, 2, 2);
    }

    const rCanvas = document.createElement('canvas');
    rCanvas.width = size;
    rCanvas.height = size;
    const rctx = rCanvas.getContext('2d');
    rctx.fillStyle = '#b4b4b4'; // 脸颊与下颌偏哑光
    rctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#868686'; // 额头与鼻梁轻微自然油脂高光（拒绝塑料反光）
    rctx.fillRect(195, 76, 122, 185);
    for (let i = 0; i < 1800; i++) {
      const x = (i * 131) % size;
      const y = (i * 71) % size;
      rctx.fillStyle = i % 2 === 0 ? 'rgba(205,205,205,0.12)' : 'rgba(130,130,130,0.10)';
      rctx.fillRect(x, y, 2, 2);
    }

    const albedo = new THREE.CanvasTexture(aCanvas);
    if (THREE.SRGBColorSpace) albedo.colorSpace = THREE.SRGBColorSpace;
    const rough = new THREE.CanvasTexture(rCanvas);
    return { albedo: albedo, rough: rough };
  }

  function makeRadialIrisTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 60);
    g.addColorStop(0, '#0a0706');
    g.addColorStop(0.32, '#2d1c14');
    g.addColorStop(0.75, '#4b3122');
    g.addColorStop(1, '#1a110c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(110, 76, 52, 0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(64 + Math.cos(a) * 18, 64 + Math.sin(a) * 18);
      ctx.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function buildSculptedHeadGeometry(THREE) {
    const geo = new THREE.SphereGeometry(0.126, 34, 26);
    const pos = geo.attributes.position;
    if (pos && pos.array && pos.count) {
      for (let i = 0; i < pos.count; i++) {
        let x = pos.array[i * 3];
        let y = pos.array[i * 3 + 1];
        let z = pos.array[i * 3 + 2];

        // 成年男性略显消瘦的长脸比例
        x *= 0.84;
        y *= 1.14;
        z *= 0.96;

        // 下颌线收窄与自然下巴轮廓
        if (y < -0.02) {
          const j = Math.min(1, (-0.02 - y) / 0.13);
          x *= (1.0 - j * 0.24);
          if (z > 0.02) z += j * 0.012;
        }
        // 眉骨前突 + 眼窝微凹
        if (z > 0.04) {
          const browDist = Math.abs(y - 0.036);
          if (browDist < 0.022 && Math.abs(x) < 0.072) {
            z += (1 - browDist / 0.022) * 0.014;
          }
          const eyeDistL = Math.hypot(x + 0.038, y - 0.014);
          const eyeDistR = Math.hypot(x - 0.039, y - 0.015);
          if (eyeDistL < 0.024) z -= (1 - eyeDistL / 0.024) * 0.016;
          if (eyeDistR < 0.024) z -= (1 - eyeDistR / 0.024) * 0.016;

          // 颧骨立体感
          const cheekL = Math.hypot(x + 0.056, y + 0.018);
          const cheekR = Math.hypot(x - 0.058, y + 0.016);
          if (cheekL < 0.032) { z += (1 - cheekL / 0.032) * 0.012; x -= (1 - cheekL / 0.032) * 0.008; }
          if (cheekR < 0.032) { z += (1 - cheekR / 0.032) * 0.012; x += (1 - cheekR / 0.032) * 0.008; }

          // 连续雕塑鼻梁、鼻尖与鼻翼
          if (Math.abs(x) < 0.024 && y < 0.034 && y > -0.038) {
            const nx = 1 - Math.abs(x) / 0.024;
            const ny = 1 - Math.abs(y + 0.006) / 0.042;
            if (ny > 0) z += nx * ny * 0.036;
          }

          // 微妙的左右面部不对称
          if (x > 0) y += 0.0018;
        }

        pos.array[i * 3] = x;
        pos.array[i * 3 + 1] = y;
        pos.array[i * 3 + 2] = z;
      }
      pos.needsUpdate = true;
      if (geo.computeVertexNormals) geo.computeVertexNormals();
    }
    return geo;
  }

  function createProfessorFallback(THREE) {
    const root = new THREE.Group();
    root.name = 'Professor_Root';

    const skinTex = makeProfessorSkinTextures(THREE);
    const irisTex = makeRadialIrisTexture(THREE);

    // 即使同为深色长袍，通过明度与粗糙度差分离黑袍、内衬、衣领与背景
    const robeMat = new THREE.MeshStandardMaterial({ color: 0x1a1f27, roughness: 0.84, metalness: 0.06 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x242a34, roughness: 0.68, metalness: 0.1 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.72, metalness: 0.08 });
    const buttonMat = new THREE.MeshStandardMaterial({ color: 0x8a7d68, roughness: 0.3, metalness: 0.88 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x181513, roughness: 0.42, metalness: 0.12 });
    const skinMat = new THREE.MeshStandardMaterial({
      map: skinTex.albedo,
      roughnessMap: skinTex.rough,
      color: 0xe2cbb7,
      roughness: 0.66,
      metalness: 0.02
    });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x17161a, roughness: 0.38, metalness: 0.14 });
    const scleraMat = new THREE.MeshStandardMaterial({ color: 0xeee9df, roughness: 0.18, metalness: 0.02 });
    const irisMat = new THREE.MeshStandardMaterial({ map: irisTex, color: 0xffffff, roughness: 0.06, metalness: 0.12 });
    const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xfff5e4 });
    const lipMat = new THREE.MeshStandardMaterial({ color: 0x996d64, roughness: 0.48, metalness: 0.02 });
    const teethMat = new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 0.25, metalness: 0.04 });
    const cavityMat = new THREE.MeshStandardMaterial({ color: 0x290e12, roughness: 0.86 });

    const spine = new THREE.Group();
    spine.name = 'Spine';
    spine.position.set(0, 1.0, 0);
    root.add(spine);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.43, 1.04, 24), robeMat);
    skirt.position.set(0, -0.48, 0);
    skirt.castShadow = true;
    spine.add(skirt);

    [-0.1, 0.1].forEach(function (bx) {
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.24), bootMat);
      boot.position.set(bx, -0.95, 0.04);
      spine.add(boot);
    });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.48, 22), innerMat);
    torso.position.set(0, 0.22, 0);
    torso.castShadow = true;
    spine.add(torso);

    const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.37, 0.58, 22, 1, true, Math.PI * 0.18, Math.PI * 1.64), robeMat);
    cape.position.set(0, 0.18, -0.02);
    spine.add(cape);

    // 左侧垂臂与五指手
    const leftShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), robeMat);
    leftShoulder.position.set(-0.28, 0.41, 0);
    spine.add(leftShoulder);
    const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.56, 12), robeMat);
    leftSleeve.position.set(-0.29, 0.1, 0.02);
    spine.add(leftSleeve);
    const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.04), skinMat);
    leftHand.position.set(-0.27, -0.2, 0.05);
    spine.add(leftHand);

    // 右侧（靠近坩埚侧）拍桌手臂链：Shoulder -> Forearm -> 5-Finger Hand
    const rightShoulder = new THREE.Group();
    rightShoulder.name = 'RightShoulder';
    rightShoulder.position.set(0.28, 0.41, 0.01);
    spine.add(rightShoulder);
    rightShoulder.add(new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), robeMat));
    const rUpperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.068, 0.32, 12), robeMat);
    rUpperArm.position.set(0, -0.16, 0);
    rightShoulder.add(rUpperArm);

    const rightForearm = new THREE.Group();
    rightForearm.name = 'RightForearm';
    rightForearm.position.set(0, -0.32, 0);
    rightShoulder.add(rightForearm);
    const rForearmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.054, 0.28, 12), robeMat);
    rForearmMesh.position.set(0, -0.14, 0);
    rightForearm.add(rForearmMesh);

    const rightHand = new THREE.Group();
    rightHand.name = 'RightHand';
    rightHand.position.set(0, -0.29, 0.01);
    rightForearm.add(rightHand);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.025, 0.095), skinMat);
    palm.position.set(0, -0.01, 0.025);
    rightHand.add(palm);
    [-0.032, -0.011, 0.011, 0.032].forEach(function (fx, idx) {
      const len = idx === 1 || idx === 2 ? 0.074 : 0.064;
      const finger = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.017, len), skinMat);
      finger.position.set(fx, -0.01, 0.065 + len * 0.5);
      rightHand.add(finger);
    });
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.017, 0.052), skinMat);
    thumb.position.set(-0.052, -0.01, 0.045);
    thumb.rotation.y = 0.45;
    rightHand.add(thumb);

    // 独立高领 + 竖排 8 枚细密纽扣
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.135, 0.165, 20, 1, true, Math.PI * 0.28, Math.PI * 1.44), collarMat);
    collar.position.set(0, 0.5, -0.02);
    collar.rotation.y = Math.PI;
    spine.add(collar);
    for (let i = 0; i < 8; i++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), buttonMat);
      btn.position.set(0, 0.40 - i * 0.058, 0.224);
      spine.add(btn);
    }

    const head = new THREE.Group();
    head.name = 'Head';
    head.position.set(0, 0.56, 0.01);
    spine.add(head);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.076, 0.12, 16), skinMat);
    neck.position.set(0, -0.02, 0);
    head.add(neck);

    // 连续雕塑头部网格 + 解剖双耳
    const cranium = new THREE.Mesh(buildSculptedHeadGeometry(THREE), skinMat);
    cranium.position.set(0, 0.115, 0.006);
    cranium.castShadow = true;
    head.add(cranium);

    [-0.105, 0.105].forEach(function (ex) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), skinMat);
      ear.scale.set(0.42, 1.25, 0.72);
      ear.position.set(ex, 0.112, -0.012);
      head.add(ear);
    });

    // 独立真实眼球（放射状虹膜 + 湿润高光 + 上下眼睑 + 眉毛）
    const eyes = [];
    const upperLids = [];
    const brows = [];
    [-0.039, 0.040].forEach(function (ex, idx) {
      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(ex, 0.129, 0.106);
      head.add(eyeSocket);

      const eyeball = new THREE.Group();
      eyeSocket.add(eyeball);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), scleraMat);
      sclera.scale.set(1.06, 0.80, 0.88);
      eyeball.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0112, 14, 12), irisMat);
      iris.position.set(0, 0, 0.0118);
      eyeball.add(iris);

      const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 6, 6), catchlightMat);
      catchlight.position.set(0.0036, 0.0036, 0.0218);
      eyeball.add(catchlight);
      eyes.push(eyeball);

      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0198, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.54), skinMat);
      lid.scale.set(1.12, 0.86, 0.94);
      lid.rotation.x = -0.35;
      eyeSocket.add(lid);
      upperLids.push(lid);

      const lowerLid = new THREE.Mesh(new THREE.BoxGeometry(0.033, 0.0055, 0.012), skinMat);
      lowerLid.position.set(0, -0.0125, 0.011);
      eyeSocket.add(lowerLid);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.047, 0.010, 0.015), hairMat);
      const baseY = 0.154 + (idx === 0 ? -0.0022 : 0.0012);
      const baseRotZ = idx === 0 ? -0.17 : 0.14;
      brow.position.set(ex, baseY, 0.118);
      brow.rotation.z = baseRotZ;
      brow.userData = { baseY: baseY, baseRotZ: baseRotZ, side: idx === 0 ? -1 : 1 };
      head.add(brow);
      brows.push(brow);
    });

    // 口腔内侧、上牙列与可动下颌/下牙列
    const oralCavity = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), cavityMat);
    oralCavity.scale.set(1.0, 0.72, 0.95);
    oralCavity.position.set(0, 0.047, 0.088);
    head.add(oralCavity);

    const upperTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.043, 0.010, 0.015), teethMat);
    upperTeeth.position.set(0, 0.055, 0.108);
    head.add(upperTeeth);

    const upperLip = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.0085, 0.014), lipMat);
    upperLip.position.set(0, 0.057, 0.120);
    head.add(upperLip);

    const jawPivot = new THREE.Group();
    jawPivot.name = 'Jaw';
    jawPivot.position.set(0, 0.056, 0.048);
    head.add(jawPivot);

    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), skinMat);
    chin.scale.set(1.02, 0.68, 0.92);
    chin.position.set(0, -0.036, 0.028);
    jawPivot.add(chin);

    const lowerTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.039, 0.0095, 0.014), teethMat);
    lowerTeeth.position.set(0, -0.013, 0.058);
    jawPivot.add(lowerTeeth);

    const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.0085, 0.014), lipMat);
    lowerLip.position.set(0, -0.010, 0.071);
    jawPivot.add(lowerLip);

    const mouthCorners = [-0.027, 0.028].map(function (mx) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.0058, 6, 6), lipMat);
      c.position.set(mx, 0.052, 0.117);
      c.userData = { baseX: mx };
      head.add(c);
      return c;
    });

    // 分束乌黑及肩长发（中分发际线 + 14 条层次发束 + 轻量级惯性摆动组）
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.133, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hairTop.scale.set(0.90, 1.07, 0.99);
    hairTop.position.set(0, 0.136, -0.008);
    head.add(hairTop);

    const hairSwayGroup = new THREE.Group();
    hairSwayGroup.position.set(0, 0.145, -0.01);
    head.add(hairSwayGroup);

    for (let i = 0; i < 14; i++) {
      const angle = (i / 13) * Math.PI * 1.42 + Math.PI * 0.29; // 包覆双鬓与后脑，留出正面人脸
      const r = 0.114 + (i % 2) * 0.008;
      const len = 0.24 + (i % 3) * 0.035;
      const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, len, 7), hairMat);
      strand.position.set(Math.cos(angle) * r, -len * 0.48, -Math.sin(angle) * r * 0.96);
      strand.rotation.z = Math.cos(angle) * 0.08;
      hairSwayGroup.add(strand);
    }

    function applyFace(p) {
      const jaw = Math.max(0, Math.min(1, p.jaw || 0));
      const spread = Math.max(0, Math.min(1, p.lipSpread || 0));
      const pucker = Math.max(0, Math.min(1, p.lipPucker || 0));
      const press = Math.max(0, Math.min(1, p.lipPress || 0));
      const browAmt = Math.max(0, Math.min(1, p.brow || 0));
      const blink = Math.max(0, Math.min(1, p.blink || 0));
      const gazeX = p.gazeX || 0;
      const gazeY = p.gazeY || 0;

      jawPivot.rotation.x = jaw * 0.34 * (1 - press * 0.9);
      const widthScale = 1 + spread * 0.22 - pucker * 0.26;
      const zPush = pucker * 0.011;
      upperLip.scale.set(widthScale, 1 - press * 0.28, 1 + pucker * 0.25);
      upperLip.position.set(0, 0.057 - press * 0.0035, 0.120 + zPush);
      lowerLip.scale.set(widthScale, 1 - press * 0.28, 1 + pucker * 0.25);
      lowerLip.position.set(0, -0.010 + press * 0.004, 0.071 + zPush);

      mouthCorners.forEach(function (mc) {
        mc.position.x = mc.userData.baseX * widthScale;
        mc.position.z = 0.117 + zPush * 0.5;
      });

      brows.forEach(function (b) {
        b.position.y = b.userData.baseY - browAmt * 0.0085;
        b.rotation.z = b.userData.baseRotZ + b.userData.side * browAmt * 0.14;
      });

      upperLids.forEach(function (lid) {
        lid.rotation.x = -0.35 + blink * 0.95 + browAmt * 0.16;
      });
      eyes.forEach(function (eye) {
        eye.rotation.y = Math.max(-0.32, Math.min(0.32, gazeX));
        eye.rotation.x = Math.max(-0.22, Math.min(0.24, gazeY));
      });

      if (typeof p.hairSwayX === 'number' || typeof p.hairSwayZ === 'number') {
        hairSwayGroup.rotation.x = Math.max(-0.22, Math.min(0.28, p.hairSwayX || 0));
        hairSwayGroup.rotation.z = Math.max(-0.18, Math.min(0.18, p.hairSwayZ || 0));
      }
    }

    function setRightArm(shoulderX, shoulderZ, elbowX, wristX) {
      rightShoulder.rotation.set(shoulderX || 0, 0, shoulderZ || 0);
      rightForearm.rotation.set(elbowX || 0, 0, 0);
      rightHand.rotation.set(wristX || 0, 0, 0);
    }

    root.userData = {
      spine: spine,
      head: head,
      jawPivot: jawPivot,
      rightShoulder: rightShoulder,
      rightForearm: rightForearm,
      rightHand: rightHand,
      hairSwayGroup: hairSwayGroup,
      applyFace: applyFace,
      setRightArm: setRightArm
    };
    return root;
  }

  window.HogwartsApp.Models = {
    createMooringBollard: createMooringBollard,
    createEntranceArch: createEntranceArch,
    createHogwartsCastle: createHogwartsCastle,
    createPewterCauldron: createPewterCauldron,
    createPotionsBench: createPotionsBench,
    createSignPlaque: createSignPlaque,
    createLectern: createLectern,
    createRecipeBoard3D: createRecipeBoard3D,
    createProfessorFallback: createProfessorFallback
  };
})();
