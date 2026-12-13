/* ============================================================
   js/three/models.js — 原创 3D 建筑与四大近景精雕核心模型
   （码头系船柱、入口拱门、魔药操作台、锡镴坩埚、霍格沃茨城堡外观）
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
    ctx.font = 'bold 48px "Songti SC", Georgia, serif';
    ctx.fillText(title, 256, 86);
    if (subtitle) {
      ctx.fillStyle = border || '#d6b46e';
      ctx.font = '26px "PingFang SC", sans-serif';
      ctx.fillText(subtitle, 256, 138);
    }
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeBottleLabelTexture(THREE, text, sub) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#efe3c6';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#6f5228';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = '#2a1d0f';
    ctx.textAlign = 'center';
    ctx.font = 'bold 38px "Songti SC", Georgia, serif';
    ctx.fillText(text, 128, 62);
    ctx.fillStyle = '#5c4324';
    ctx.font = '20px sans-serif';
    ctx.fillText(sub || '', 128, 98);
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ---------------- 1. 码头系船柱（近景精雕资产 #1） ---------------- */
  function createMooringBollard(THREE, tex) {
    const group = new THREE.Group();
    const wetStoneMat = new THREE.MeshStandardMaterial({
      map: tex.wet_stone_albedo || null,
      bumpMap: tex.wet_stone_bump || null,
      bumpScale: 0.04,
      color: 0x5c6873,
      roughness: 0.52,
      metalness: 0.08
    });
    const darkIronMat = new THREE.MeshStandardMaterial({
      color: 0x262d34,
      roughness: 0.62,
      metalness: 0.78
    });
    const wornMetalMat = new THREE.MeshStandardMaterial({
      map: tex.worn_brass || null,
      color: 0x9aa4ad,
      roughness: 0.28,
      metalness: 0.9
    });
    const ropeMat = new THREE.MeshStandardMaterial({
      color: 0x7e6442,
      roughness: 0.92,
      metalness: 0.02
    });

    // 底部湿石墩（带倒角层级）
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.36, 12), wetStoneMat);
    plinth.position.y = 0.18;
    group.add(plinth);

    // 铁柱主体与蘑菇顶盖
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.72, 16), darkIronMat);
    post.position.y = 0.7;
    group.add(post);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.14, 16), darkIronMat);
    cap.position.y = 1.08;
    group.add(cap);

    // 缠绕的粗麻绳圈
    for (let i = 0; i < 4; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.032, 10, 24), ropeMat);
      coil.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.06 : -0.05);
      coil.position.y = 0.48 + i * 0.065;
      group.add(coil);
    }

    // 经常被手与船缆磨亮的铁系泊环
    const ringMount = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), darkIronMat);
    ringMount.position.set(0, 0.84, 0.17);
    group.add(ringMount);

    const mooringRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 20), wornMetalMat);
    mooringRing.position.set(0, 0.75, 0.24);
    mooringRing.rotation.x = 0.22;
    group.add(mooringRing);

    return group;
  }

  /* ---------------- 2. 入口拱门（近景精雕资产 #2） ---------------- */
  function createEntranceArch(THREE, tex) {
    const group = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({
      map: tex.wet_stone_albedo || null,
      bumpMap: tex.wet_stone_bump || null,
      bumpScale: 0.05,
      color: 0x6f7882,
      roughness: 0.76,
      metalness: 0.06
    });
    const wetBaseMat = new THREE.MeshStandardMaterial({
      map: tex.wet_stone_albedo || null,
      color: 0x3b454f,
      roughness: 0.34,
      metalness: 0.12
    });
    const oakMat = new THREE.MeshStandardMaterial({
      map: tex.aged_wood_bench || null,
      color: 0x4c3523,
      roughness: 0.74,
      metalness: 0.06
    });
    const wornBrassMat = new THREE.MeshStandardMaterial({
      map: tex.worn_brass || null,
      color: 0xd9b566,
      roughness: 0.24,
      metalness: 0.88
    });

    // 左右厚实石柱与扶壁（具备真实深度）
    [-2.4, 2.4].forEach(function (x) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.4, 1.35), stoneMat);
      pillar.position.set(x, 2.2, 0);
      group.add(pillar);

      // 扶壁斜撑
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.6, 1.85), wetBaseMat);
      buttress.position.set(x + (x > 0 ? 0.55 : -0.55), 1.3, 0.15);
      group.add(buttress);

      // 石制排水口（檐角滴水兽轮廓）
      const spout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.75), stoneMat);
      spout.position.set(x, 4.15, 0.92);
      group.add(spout);
    });

    // 拱券顶块（用厚实分段石块拼出真实拱券厚度）
    const archSegments = 11;
    for (let i = 0; i < archSegments; i++) {
      const t = i / (archSegments - 1);
      const angle = Math.PI * (1 - t);
      const ax = Math.cos(angle) * 2.05;
      const ay = 3.25 + Math.sin(angle) * 1.65;
      const voussoir = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 1.4), stoneMat);
      voussoir.position.set(ax, ay, 0);
      voussoir.rotation.z = angle - Math.PI / 2;
      group.add(voussoir);
    }

    // 门楣墙体填充
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.2, 1.25), stoneMat);
    lintel.position.set(0, 5.15, 0);
    group.add(lintel);

    // 敞开的双扇铁钉橡木门 + 被手磨亮的黄铜门环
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

    // 细节 #1：中央被踩磨低洼的门槛石 + 湿润雨水鞋印
    const thresholdLeft = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 1.45), stoneMat);
    thresholdLeft.position.set(-1.3, 0.08, 0);
    group.add(thresholdLeft);

    const thresholdRight = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 1.45), stoneMat);
    thresholdRight.position.set(1.3, 0.08, 0);
    group.add(thresholdRight);

    const wornCenter = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 1.45), wetBaseMat);
    wornCenter.position.set(0, 0.05, 0);
    group.add(wornCenter);

    // 雨水带进廊内的湿润鞋印反光贴片
    const printMat = new THREE.MeshStandardMaterial({
      color: 0x1e2c38,
      roughness: 0.12,
      metalness: 0.35
    });
    const footprints = [
      [-0.22, 0.55, 0.08], [0.18, 0.05, -0.05], [-0.18, -0.55, 0.06], [0.2, -1.15, -0.08]
    ];
    footprints.forEach(function (fp) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.015, 10), printMat);
      m.scale.set(0.8, 1, 1.8);
      m.position.set(fp[0], 0.11, fp[1]);
      m.rotation.y = fp[2];
      group.add(m);
    });

    return group;
  }

  /* ---------------- 3. 霍格沃茨远/中景真 3D 城堡 ---------------- */
  function createHogwartsCastle(THREE, tex) {
    const group = new THREE.Group();
    const cliffMat = new THREE.MeshStandardMaterial({
      color: 0x161f2b,
      roughness: 0.94,
      metalness: 0.04
    });
    const castleStoneMat = new THREE.MeshStandardMaterial({
      map: tex.wet_stone_albedo || null,
      color: 0x384556,
      roughness: 0.85,
      metalness: 0.05
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x1b2736,
      roughness: 0.72,
      metalness: 0.15
    });
    const warmWindowMat = new THREE.MeshBasicMaterial({ color: 0xf6cf7c });
    const dimWindowMat = new THREE.MeshBasicMaterial({ color: 0x263547 });

    // 山崖山脊基底
    const cliff = new THREE.Mesh(new THREE.ConeGeometry(34, 18, 9), cliffMat);
    cliff.scale.set(1.65, 1, 1.1);
    cliff.position.set(0, 5.5, 0);
    group.add(cliff);

    const cliffWest = new THREE.Mesh(new THREE.ConeGeometry(22, 13, 8), cliffMat);
    cliffWest.position.set(-28, 3.5, 6);
    group.add(cliffWest);

    // 塔楼构造器（真实立体圆柱/方柱 + 锥顶 + 窗洞）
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

      // 环形窗洞（部分点亮暖光）
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const wy = height * (0.35 + (i % 3) * 0.22);
        const win = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 1.3, 0.35),
          litWindows.indexOf(i) !== -1 ? warmWindowMat : dimWindowMat
        );
        win.position.set(Math.sin(angle) * (radius + 0.02), wy, Math.cos(angle) * (radius + 0.02));
        win.rotation.y = angle;
        tGroup.add(win);
      }
      group.add(tGroup);
    }

    // 主天文高塔、东西副塔与错落尖塔（不同角度均有独立剪影）
    addTower(-2, 11.5, -2, 3.4, 20, 10.5, [0, 2, 5]);
    addTower(-9.5, 11, 2.5, 2.3, 14.5, 7.5, [0, 3]);
    addTower(-18.5, 10, 5, 2.7, 13, 8.2, [0, 4]);
    addTower(14.5, 11, 1.5, 2.8, 15.5, 8.8, [0, 1, 5]);
    addTower(22.5, 9.5, 5.5, 2.1, 11.5, 6.2, [0, 5]);

    // 大礼堂长厅主体 + 尖顶 + 高耸暖光拱窗
    const hallBody = new THREE.Mesh(new THREE.BoxGeometry(16, 8.2, 8.6), castleStoneMat);
    hallBody.position.set(6.5, 14.5, 4.5);
    group.add(hallBody);

    const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 5.6, 4), roofMat);
    hallRoof.rotation.y = Math.PI / 4;
    hallRoof.scale.set(1.6, 1, 0.88);
    hallRoof.position.set(6.5, 21.2, 4.5);
    group.add(hallRoof);

    // 大礼堂高窗（带厚度的深凹窗框）
    for (let i = 0; i < 5; i++) {
      const wx = 0.2 + i * 3.1;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.4, 0.6), roofMat);
      frame.position.set(wx, 14.6, 8.7);
      group.add(frame);

      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 3.8, 0.25),
        i === 1 || i === 2 || i === 4 ? warmWindowMat : dimWindowMat
      );
      glass.position.set(wx, 14.6, 8.92);
      group.add(glass);
    }

    // 中景：跨谷石桥（实例化桥墩）与临水拱门
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(28, 1.2, 3.2), castleStoneMat);
    bridgeDeck.position.set(-14, 7.8, 14.5);
    bridgeDeck.rotation.y = 0.26;
    group.add(bridgeDeck);

    const pierGeo = new THREE.BoxGeometry(1.6, 9.5, 3.4);
    const pierInst = new THREE.InstancedMesh(pierGeo, castleStoneMat, 5);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 5; i++) {
      dummy.position.set(-24 + i * 5.2, 3.2, 17.2 - i * 1.35);
      dummy.rotation.set(0, 0.26, 0);
      dummy.updateMatrix();
      pierInst.setMatrixAt(i, dummy.matrix);
    }
    group.add(pierInst);

    // 临水拱门船坞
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

  /* ---------------- 4. 锡镴坩埚（近景精雕资产 #4） ---------------- */
  function createPewterCauldron(THREE, tex) {
    const group = new THREE.Group();

    const pewterMat = new THREE.MeshStandardMaterial({
      color: 0x3b444e,
      roughness: 0.36,
      metalness: 0.84
    });
    const rimMat = new THREE.MeshStandardMaterial({
      map: tex.worn_brass || null,
      color: 0x737e88,
      roughness: 0.24,
      metalness: 0.92
    });
    const ironStandMat = new THREE.MeshStandardMaterial({
      color: 0x1d2126,
      roughness: 0.72,
      metalness: 0.68
    });

    // 三脚铁架与底下微红炭火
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

    const emberMat = new THREE.MeshBasicMaterial({ color: 0xe66a2c });
    const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.05, 12), emberMat);
    embers.position.y = 0.03;
    group.add(embers);

    // 旋转车削出的厚壁锡镴坩埚本体
    const points = [
      new THREE.Vector2(0.0, 0.1),
      new THREE.Vector2(0.24, 0.11),
      new THREE.Vector2(0.38, 0.26),
      new THREE.Vector2(0.41, 0.44),
      new THREE.Vector2(0.35, 0.58),
      new THREE.Vector2(0.39, 0.63),
      new THREE.Vector2(0.34, 0.63),
      new THREE.Vector2(0.31, 0.56),
      new THREE.Vector2(0.34, 0.32),
      new THREE.Vector2(0.2, 0.16),
      new THREE.Vector2(0.0, 0.15)
    ];
    const bodyGeo = new THREE.LatheGeometry(points, 32);
    const body = new THREE.Mesh(bodyGeo, pewterMat);
    group.add(body);

    // 磨亮锅沿金属环
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.024, 10, 32), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.63;
    group.add(rim);

    // 左右铆接提耳
    [-0.41, 0.41].forEach(function (x) {
      const ear = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 8, 16), rimMat);
      ear.position.set(x, 0.48, 0);
      ear.rotation.y = Math.PI / 2;
      group.add(ear);
    });

    // 动态药液表面
    const liquidMat = new THREE.MeshStandardMaterial({
      color: 0x263a4d,
      emissive: 0x0d1b29,
      emissiveIntensity: 0.55,
      roughness: 0.16,
      metalness: 0.25,
      transparent: true,
      opacity: 0.94
    });
    const liquid = new THREE.Mesh(new THREE.CircleGeometry(0.325, 32), liquidMat);
    liquid.rotation.x = -Math.PI / 2;
    liquid.position.y = 0.52;
    group.add(liquid);

    // 扩散蓝色波纹环（月露草落下时触发）
    const rippleRings = [];
    for (let i = 0; i < 3; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0x8fd2ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide
      });
      const rMesh = new THREE.Mesh(new THREE.RingGeometry(0.04, 0.065, 32), rMat);
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.y = 0.528;
      group.add(rMesh);
      rippleRings.push(rMesh);
    }

    // 贴着锅沿沉降的冷雾环（银桦灰落下时触发）
    const coldMistMat = new THREE.MeshBasicMaterial({
      color: 0xdce6f0,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const coldMist = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.44, 0.18, 24, 1, true), coldMistMat);
    coldMist.position.y = 0.66;
    group.add(coldMist);

    // 锅底秘文层（萤火苔完成后逐笔显现，点击观察才记入手册）
    const runeMat = new THREE.MeshBasicMaterial({
      map: tex.cauldron_runes || null,
      color: 0xffe08a,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const runePlane = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), runeMat);
    runePlane.rotation.x = -Math.PI / 2;
    runePlane.position.y = 0.532;
    runePlane.userData = { interactable: 'cauldron_runes' };
    group.add(runePlane);

    // 锅内真实动态点光源（发蓝光/暖金光时照亮金属边缘与周围药瓶底）
    const glowLight = new THREE.PointLight(0x4a7599, 0.4, 4.2);
    glowLight.position.set(0, 0.78, 0);
    group.add(glowLight);

    group.userData = {
      liquid: liquid,
      liquidMat: liquidMat,
      rippleRings: rippleRings,
      coldMist: coldMist,
      coldMistMat: coldMistMat,
      runePlane: runePlane,
      runeMat: runeMat,
      glowLight: glowLight
    };

    return group;
  }

  /* ---------------- 5. 魔药操作台与五种独立药瓶（近景精雕资产 #3） ---------------- */
  function createPotionsBench(THREE, tex) {
    const group = new THREE.Group();

    const benchTopMat = new THREE.MeshStandardMaterial({
      map: tex.aged_wood_bench || null,
      color: 0x76553b,
      roughness: 0.62,
      metalness: 0.06
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
      color: 0x382518,
      roughness: 0.82,
      metalness: 0.04
    });
    const brassMat = new THREE.MeshStandardMaterial({
      map: tex.worn_brass || null,
      color: 0xc9a050,
      roughness: 0.3,
      metalness: 0.85
    });

    // 厚重旧橡木台面（带刮痕与圆形水印贴图）
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.25), benchTopMat);
    slab.position.y = 0.92;
    group.add(slab);

    // 桌腿与横梁
    [[-1.22, -0.48], [1.22, -0.48], [-1.22, 0.48], [1.22, 0.48]].forEach(function (pos) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.86, 0.14), darkWoodMat);
      leg.position.set(pos[0], 0.43, pos[1]);
      group.add(leg);
    });
    const stretcher = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.12), darkWoodMat);
    stretcher.position.set(0, 0.28, 0);
    group.add(stretcher);

    // 左侧黄铜天平与研钵（丰富真实实验室细节）
    const scalePole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.36, 10), brassMat);
    scalePole.position.set(-1.12, 1.17, -0.28);
    group.add(scalePole);
    const scaleBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.016, 0.016), brassMat);
    scaleBeam.position.set(-1.12, 1.33, -0.28);
    group.add(scaleBeam);

    // 五种外形各异的交互药材瓶（玻璃材质、软木塞、手写标签、可见内容物）
    const bottleSpecs = [
      { id: 'birch_ash', name: '银桦灰', sub: '定雾细灰', x: -0.96, z: 0.24, shape: 'jar', contentColor: 0xd9e1e8 },
      { id: 'moondew', name: '月露草', sub: '银叶夜露', x: -0.62, z: -0.18, shape: 'flask', contentColor: 0x5ea2f2 },
      { id: 'glowmoss', name: '萤火苔', sub: '暖黄微光', x: 0.66, z: -0.18, shape: 'bulb', contentColor: 0xf5c869 },
      { id: 'wormwood', name: '苦艾根', sub: '苦涩干根', x: 0.96, z: 0.12, shape: 'tall', contentColor: 0x7b567f },
      { id: 'lake_gravel', name: '黑湖砾石', sub: '潮湿细砂', x: 1.14, z: 0.36, shape: 'squat', contentColor: 0x4b5c69 }
    ];

    const corkMat = new THREE.MeshStandardMaterial({ color: 0x9c764c, roughness: 0.92 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbe9f2,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.42
    });

    const bottles = {};
    bottleSpecs.forEach(function (spec) {
      const bGroup = new THREE.Group();
      bGroup.position.set(spec.x, 0.99, spec.z);
      bGroup.userData = {
        ingredientId: spec.id,
        homePos: new THREE.Vector3(spec.x, 0.99, spec.z)
      };

      let bodyMesh, contentMesh, neckY = 0.24;
      const contentMat = new THREE.MeshStandardMaterial({
        color: spec.contentColor,
        emissive: spec.id === 'glowmoss' ? 0xc7922c : (spec.id === 'moondew' ? 0x204775 : 0x000000),
        emissiveIntensity: spec.id === 'glowmoss' ? 0.65 : 0.25,
        roughness: 0.65
      });

      if (spec.shape === 'jar') {
        bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.2, 16), glassMat);
        bodyMesh.position.y = 0.1;
        contentMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.13, 14), contentMat);
        contentMesh.position.y = 0.075;
        neckY = 0.21;
      } else if (spec.shape === 'flask') {
        bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.095, 0.24, 16), glassMat);
        bodyMesh.position.y = 0.12;
        contentMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.082, 0.12, 14), contentMat);
        contentMesh.position.y = 0.07;
        neckY = 0.25;
      } else if (spec.shape === 'bulb') {
        bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), glassMat);
        bodyMesh.position.y = 0.1;
        contentMesh = new THREE.Mesh(new THREE.SphereGeometry(0.076, 14, 12), contentMat);
        contentMesh.position.y = 0.09;
        neckY = 0.21;
      } else if (spec.shape === 'tall') {
        bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.28, 14), glassMat);
        bodyMesh.position.y = 0.14;
        contentMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.19, 12), contentMat);
        contentMesh.position.y = 0.105;
        neckY = 0.29;
      } else {
        bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.15, 14), glassMat);
        bodyMesh.position.y = 0.075;
        contentMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.09, 0.09, 12), contentMat);
        contentMesh.position.y = 0.055;
        neckY = 0.16;
      }

      bodyMesh.userData.ingredientId = spec.id;
      contentMesh.userData.ingredientId = spec.id;
      bGroup.add(contentMesh);
      bGroup.add(bodyMesh);

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.042, 0.06, 12), glassMat);
      neck.position.y = neckY;
      bGroup.add(neck);

      const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.055, 10), corkMat);
      cork.position.y = neckY + 0.04;
      bGroup.add(cork);

      // 手写羊皮纸标签
      const lblMat = new THREE.MeshStandardMaterial({
        map: makeBottleLabelTexture(THREE, spec.name, spec.sub),
        roughness: 0.85
      });
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.065), lblMat);
      lbl.position.set(0, 0.1, 0.092);
      lbl.userData.ingredientId = spec.id;
      bGroup.add(lbl);

      group.add(bGroup);
      bottles[spec.id] = bGroup;
    });

    group.userData = { bottles: bottles };
    return group;
  }

  function createSignPlaque(THREE, title, subtitle, accentColor) {
    const tex = makeLabelTexture(THREE, title, subtitle, '#181410', '#f5ebd6', accentColor || '#caa157');
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.3 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.56, 0.06), mat);
    return mesh;
  }

  /* ---------------- 6. 魔药教授讲台 ---------------- */
  function createLectern(THREE, tex) {
    const group = new THREE.Group();
    const darkWoodMat = new THREE.MeshStandardMaterial({
      map: tex.aged_wood_bench || null,
      color: 0x2d1e14,
      roughness: 0.78,
      metalness: 0.06
    });
    const brassMat = new THREE.MeshStandardMaterial({
      map: tex.worn_brass || null,
      color: 0xc2984c,
      roughness: 0.32,
      metalness: 0.84
    });
    const paperMat = new THREE.MeshStandardMaterial({
      color: 0xe9ddc2,
      roughness: 0.88
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.62), darkWoodMat);
    base.position.y = 0.07;
    group.add(base);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.96, 0.46), darkWoodMat);
    body.position.y = 0.62;
    group.add(body);

    const topSlope = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.58), darkWoodMat);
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

  /* ---------------- 7. 墙面 3D 配方黑板（支持步骤勾选实时重绘） ---------------- */
  function createRecipeBoard3D(THREE) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;

    function drawBoard(completedCount) {
      ctx.fillStyle = '#14191e';
      ctx.fillRect(0, 0, 512, 384);
      ctx.strokeStyle = '#9c7838';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 496, 368);

      ctx.fillStyle = '#e5c685';
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px "Songti SC", Georgia, serif';
      ctx.fillText('夜雾澄明剂 · 配方板', 256, 62);

      ctx.strokeStyle = 'rgba(229,198,133,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(46, 84);
      ctx.lineTo(466, 84);
      ctx.stroke();

      const steps = [
        { name: '1. 银桦灰', note: '灰白细粉 · 定雾沉底', color: '#d9e1e8' },
        { name: '2. 月露草', note: '幽蓝夜露 · 激起蓝纹', color: '#5ea2f2' },
        { name: '3. 萤火苔', note: '暖金微光 · 显露秘文', color: '#f5c869' }
      ];

      ctx.textAlign = 'left';
      steps.forEach(function (st, idx) {
        const y = 148 + idx * 72;
        const done = idx < completedCount;

        ctx.fillStyle = st.color;
        ctx.beginPath();
        ctx.arc(68, y - 10, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = done ? '#9ee0aa' : '#f3ead6';
        ctx.font = 'bold 28px "Songti SC", Georgia, serif';
        ctx.fillText((done ? '✓ ' : '○ ') + st.name, 94, y);

        ctx.fillStyle = done ? '#7cb989' : '#aeb9c4';
        ctx.font = '20px "PingFang SC", sans-serif';
        ctx.fillText(st.note, 94, y + 28);
      });

      ctx.fillStyle = '#c8a86b';
      ctx.textAlign = 'center';
      ctx.font = '19px "PingFang SC", sans-serif';
      ctx.fillText('先选药瓶，再对坩埚「倒入」；拿错可换', 256, 348);
      tex.needsUpdate = true;
    }

    drawBoard(0);

    const group = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x3b2718, roughness: 0.78 });
    const boardMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, metalness: 0.08 });

    const backing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.34, 0.08), frameMat);
    group.add(backing);

    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 1.24), boardMat);
    face.position.z = 0.044;
    face.userData = { interactable: 'recipe_board' };
    group.add(face);

    group.userData = { updateSteps: drawBoard };
    return group;
  }

  /* ---------------- 8. 魔药教授程序化兜底模型（GLB 离线/降级时自动启用） ---------------- */
  function createProfessorFallback(THREE) {
    const root = new THREE.Group();
    root.name = 'Professor_Root';

    const robeMat = new THREE.MeshStandardMaterial({ color: 0x101217, roughness: 0.84, metalness: 0.06 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x181c23, roughness: 0.74, metalness: 0.08 });
    const buttonMat = new THREE.MeshStandardMaterial({ color: 0x6f685c, roughness: 0.34, metalness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9c2ad, roughness: 0.56, metalness: 0.02 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x141315, roughness: 0.48, metalness: 0.08 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0b0a0c, roughness: 0.14, metalness: 0.1 });
    const scleraMat = new THREE.MeshStandardMaterial({ color: 0xe6e1d8, roughness: 0.28 });
    const lipMat = new THREE.MeshStandardMaterial({ color: 0x8f6b63, roughness: 0.58 });

    const spine = new THREE.Group();
    spine.name = 'Spine';
    spine.position.set(0, 1.0, 0);
    root.add(spine);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 1.04, 20), robeMat);
    skirt.position.set(0, -0.48, 0);
    spine.add(skirt);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.48, 18), innerMat);
    torso.position.set(0, 0.22, 0);
    spine.add(torso);

    const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.36, 0.56, 18, 1, true, Math.PI * 0.2, Math.PI * 1.6), robeMat);
    cape.position.set(0, 0.18, -0.02);
    spine.add(cape);

    [-0.29, 0.29].forEach(function (sx) {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), robeMat);
      shoulder.position.set(sx, 0.41, 0);
      spine.add(shoulder);

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.56, 12), robeMat);
      sleeve.position.set(sx, 0.1, 0.02);
      spine.add(sleeve);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), skinMat);
      hand.position.set(sx * 0.92, -0.2, 0.05);
      spine.add(hand);
    });

    // 高领仅包覆颈部后侧与两侧，绝不挡脸
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.135, 0.16, 18, 1, true, Math.PI * 0.28, Math.PI * 1.44), robeMat);
    collar.position.set(0, 0.5, -0.02);
    collar.rotation.y = Math.PI;
    spine.add(collar);

    for (let i = 0; i < 4; i++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), buttonMat);
      btn.position.set(0, 0.36 - i * 0.09, 0.22);
      spine.add(btn);
    }

    const head = new THREE.Group();
    head.name = 'Head';
    head.position.set(0, 0.56, 0.01);
    spine.add(head);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.11, 14), skinMat);
    neck.position.set(0, -0.02, 0);
    head.add(neck);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.128, 22, 18), skinMat);
    cranium.scale.set(0.88, 1.12, 0.96);
    cranium.position.set(0, 0.11, 0.01);
    head.add(cranium);

    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.09, 0.13), skinMat);
    jaw.position.set(0, 0.03, 0.045);
    head.add(jaw);

    [-0.042, 0.042].forEach(function (ex) {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), scleraMat);
      sclera.scale.set(1.1, 0.72, 0.6);
      sclera.position.set(ex, 0.13, 0.118);
      head.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), eyeMat);
      iris.position.set(ex, 0.13, 0.129);
      head.add(iris);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.012, 0.018), hairMat);
      brow.position.set(ex, 0.155, 0.122);
      brow.rotation.z = ex < 0 ? -0.18 : 0.18;
      head.add(brow);
    });

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.068, 6), skinMat);
    nose.position.set(0, 0.102, 0.138);
    nose.rotation.x = Math.PI * 0.42;
    head.add(nose);

    const lips = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.011, 0.014), lipMat);
    lips.position.set(0, 0.05, 0.124);
    head.add(lips);

    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.136, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hairTop.scale.set(0.92, 1.06, 1.0);
    hairTop.position.set(0, 0.13, -0.01);
    head.add(hairTop);

    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.1), hairMat);
    hairBack.position.set(0, 0.05, -0.09);
    head.add(hairBack);

    [-0.105, 0.105].forEach(function (hx) {
      const sideHair = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.26, 0.11), hairMat);
      sideHair.position.set(hx, 0.055, -0.01);
      head.add(sideHair);
    });

    root.userData = { spine: spine, head: head };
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
