/* ============================================================
   js/three/sceneCorridor.js — 无缝外景+室内探索：城堡码头、石拱桥、镂空英雄大门、主走廊、地窖分支与禁林入口
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  function createCorridorScene(THREE, textures, options) {
    const isMobile = Boolean(options && options.isMobile);
    const quality = (options && options.quality) || (isMobile ? 'low' : 'high');
    const lowSpec = quality === 'low' || isMobile;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f1a28);
    // 兼顾远景层次与近处路径/大门清晰可读的夜雾
    scene.fog = new THREE.FogExp2(0x132131, lowSpec ? 0.0115 : 0.0105);
    if (options && options.envMap) scene.environment = options.envMap;

    const hemi = new THREE.HemisphereLight(0x9fc0e8, 0x5c4a38, 1.12);
    scene.add(hemi);
    const amb = new THREE.AmbientLight(0xdbe8f8, 0.34);
    scene.add(amb);

    // 冷月光主方向光，与门廊/室内暖火把形成清晰冷暖对比
    const moonDir = new THREE.DirectionalLight(0xa3c7f0, 1.25);
    moonDir.position.set(-28, 38, 26);
    scene.add(moonDir);

    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      bumpMap: lowSpec ? null : (textures.wet_stone_bump || null),
      bumpScale: 0.045,
      color: 0x6b7783,
      roughness: 0.76,
      metalness: 0.06
    });
    const trimStoneMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      color: 0x556270,
      roughness: 0.68,
      metalness: 0.08
    });
    const wetFloorMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      color: 0x485460,
      roughness: 0.36,
      metalness: 0.14
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      color: 0x56606a,
      roughness: 0.62,
      metalness: 0.08
    });
    const dockPlankMatA = new THREE.MeshStandardMaterial({
      map: textures.aged_wood_bench || null,
      color: 0x59402b,
      roughness: 0.74,
      metalness: 0.05
    });
    const dockPlankMatB = new THREE.MeshStandardMaterial({
      map: textures.aged_wood_bench || null,
      color: 0x463221,
      roughness: 0.80,
      metalness: 0.04
    });
    const oakMat = new THREE.MeshStandardMaterial({
      map: textures.aged_wood_bench || null,
      color: 0x4b3320,
      roughness: 0.74,
      metalness: 0.08
    });
    const ironDoorMat = new THREE.MeshStandardMaterial({
      color: 0x262e36,
      roughness: 0.56,
      metalness: 0.76
    });
    const brassMat = new THREE.MeshStandardMaterial({
      map: textures.worn_brass || null,
      color: 0xdab564,
      roughness: 0.25,
      metalness: 0.88
    });

    const walkableMeshes = [];

    /* ==================== 1. 远景与中景：黑湖水面、层叠远山、岸线松林、流云、薄雾与城堡群 ==================== */
    const castleBackdrop = window.HogwartsApp.Models.createHogwartsCastle(THREE, textures);
    // 置于室内走廊正北后方（z=-48），宏伟塔群与飞扶壁耸立于大门与庭院之上，绝不穿插室内空间
    castleBackdrop.position.set(0, 1.5, -48);
    scene.add(castleBackdrop);

    // 黑湖动态水面（柔和波纹 + 克制高光，避免过曝反光）
    const waterGeo = new THREE.PlaneGeometry(240, 210, lowSpec ? 20 : 38, lowSpec ? 20 : 38);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0d1b2a,
      roughness: 0.24,
      metalness: 0.52
    });
    const lakeWater = new THREE.Mesh(waterGeo, waterMat);
    lakeWater.rotation.x = -Math.PI / 2;
    lakeWater.position.set(0, -0.85, 22);
    scene.add(lakeWater);

    // 随水波断开的城堡窗火倒影（柔和低饱和，不刺眼）
    const lakeReflections = [];
    [-14, -6, 3, 11, 18].forEach(function (rx, idx) {
      for (let s = 0; s < (lowSpec ? 3 : 5); s++) {
        const seg = new THREE.Mesh(
          new THREE.PlaneGeometry(1.1 + (s % 2) * 0.45, 1.5),
          new THREE.MeshBasicMaterial({
            color: 0xe6b562,
            transparent: true,
            opacity: 0.20 - s * 0.025,
            depthWrite: false
          })
        );
        seg.rotation.x = -Math.PI / 2;
        seg.position.set(rx, -0.81, 25 + s * 6.2);
        seg.userData = { baseX: rx, phase: idx * 1.1 + s * 0.7 };
        scene.add(seg);
        lakeReflections.push(seg);
      }
    });

    // 多层远景山脊（冷蓝灰深浅分层）
    const ridgeMatFar = new THREE.MeshStandardMaterial({ color: 0x162436, roughness: 0.96, metalness: 0.02 });
    const ridgeMatMid = new THREE.MeshStandardMaterial({ color: 0x1c2c3f, roughness: 0.94, metalness: 0.03 });
    const mountainSpecs = [
      { x: -68, y: 12, z: -56, r: 34, h: 32, mat: ridgeMatFar },
      { x: -24, y: 14, z: -86, r: 42, h: 38, mat: ridgeMatFar },
      { x: 32,  y: 13, z: -82, r: 40, h: 35, mat: ridgeMatFar },
      { x: 74,  y: 11, z: -48, r: 32, h: 29, mat: ridgeMatFar },
      { x: -58, y: 8,  z: 18,  r: 26, h: 22, mat: ridgeMatMid },
      { x: 60,  y: 9,  z: 24,  r: 28, h: 24, mat: ridgeMatMid },
      { x: -46, y: 10, z: 72,  r: 36, h: 26, mat: ridgeMatFar },
      { x: 42,  y: 11, z: 78,  r: 38, h: 28, mat: ridgeMatFar }
    ];
    mountainSpecs.forEach(function (m) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(m.r, m.h, 7), m.mat);
      cone.position.set(m.x, m.y, m.z);
      cone.scale.set(1.4, 1, 0.95);
      scene.add(cone);
    });

    // 远岸线低成本 InstancedMesh 松林群
    const pineCount = lowSpec ? 26 : 56;
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x162926, roughness: 0.9 });
    const pineInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.5, 5.2, 6), pineMat, pineCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < pineCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const px = side * (17 + (i % 7) * 5.2) + Math.sin(i * 1.9) * 2.5;
      const pz = -14 + Math.floor(i / 2) * 2.8 - 10;
      const ps = 0.85 + (i % 4) * 0.25;
      dummy.position.set(px, 1.8 * ps, pz);
      dummy.scale.set(ps, ps, ps);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.updateMatrix();
      pineInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(pineInst);

    // 缓慢漂移的高空夜云与低空湖面薄雾
    const clouds = [];
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0x5c7898, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
    for (let c = 0; c < (lowSpec ? 3 : 6); c++) {
      const cl = new THREE.Mesh(new THREE.PlaneGeometry(36, 9), cloudMat);
      cl.position.set(-48 + c * 22, 30 + (c % 3) * 4.5, -52 + (c % 2) * 18);
      cl.userData = { baseX: cl.position.x, speed: 0.4 + (c % 3) * 0.15 };
      scene.add(cl);
      clouds.push(cl);
    }

    const mistBands = [];
    const mistMat = new THREE.MeshBasicMaterial({ color: 0x86a4c2, transparent: true, opacity: 0.095, depthWrite: false, side: THREE.DoubleSide });
    for (let m = 0; m < (lowSpec ? 3 : 5); m++) {
      const mb = new THREE.Mesh(new THREE.PlaneGeometry(28, 3.2), mistMat);
      mb.position.set(-24 + m * 12, 0.35 + (m % 2) * 0.5, 22 + (m % 3) * 7.5);
      mb.userData = { baseX: mb.position.x, speed: 0.25 + (m % 2) * 0.12 };
      scene.add(mb);
      mistBands.push(mb);
    }

    /* ==================== 2. 近景：精细城堡木石码头、系船柱、摇晃木船与石拱桥 ==================== */
    // 码头石基座 + 14 块带木缝的独立甲板木板（z = 16.4 .. 22.0, y = 0）
    const dockBase = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.9, 5.8), wetFloorMat);
    dockBase.position.set(0, -0.52, 19.2);
    dockBase.userData.walkable = true;
    scene.add(dockBase);
    walkableMeshes.push(dockBase);

    for (let p = 0; p < 14; p++) {
      const pz = 16.5 + p * 0.40;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.08, 0.36), p % 2 === 0 ? dockPlankMatA : dockPlankMatB);
      plank.position.set(0, -0.02, pz);
      plank.receiveShadow = true;
      plank.userData.walkable = true;
      scene.add(plank);
      walkableMeshes.push(plank);
    }
    // 码头入水木桩
    [-3.7, -1.8, 1.8, 3.7].forEach(function (px) {
      [16.8, 21.8].forEach(function (pz) {
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.7, 10), dockPlankMatB);
        pile.position.set(px, -0.55, pz);
        scene.add(pile);
      });
    });

    // 两个近景系船柱与盘绕缆绳
    const bollardL = window.HogwartsApp.Models.createMooringBollard(THREE, textures);
    bollardL.position.set(-2.95, 0, 20.6);
    scene.add(bollardL);
    const bollardR = window.HogwartsApp.Models.createMooringBollard(THREE, textures);
    bollardR.position.set(2.95, 0, 20.6);
    scene.add(bollardR);

    // 码头暖光柱灯
    const dockPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.7, 8), ironDoorMat);
    dockPost.position.set(3.2, 1.35, 18.2);
    scene.add(dockPost);
    const dockLampGlass = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.24), new THREE.MeshBasicMaterial({ color: 0xffd27d }));
    dockLampGlass.position.set(2.95, 2.55, 18.2);
    scene.add(dockLampGlass);
    const dockLight = new THREE.PointLight(0xffbe63, 24, 18, 2);
    dockLight.position.set(2.95, 2.55, 18.2);
    scene.add(dockLight);

    // 停泊在码头西侧的摇晃木船
    const mooredBoat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.42, 3.6), dockPlankMatA);
    hull.position.set(0, 0.16, 0);
    mooredBoat.add(hull);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.86, 1.15, 4), dockPlankMatA);
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.z = Math.PI / 4;
    bow.scale.set(1, 1, 0.45);
    bow.position.set(0, 0.22, -2.2);
    mooredBoat.add(bow);
    mooredBoat.position.set(-5.4, -0.78, 21.8);
    mooredBoat.rotation.y = 0.22;
    scene.add(mooredBoat);

    // 2B. 石拱桥（连接码头 z=16.4 到城堡庭院 z=10.4，带桥墩、拱券石、护墙与壁灯）
    for (let i = 0; i < 8; i++) {
      const bz = 16.0 - i * 0.72;
      const by = getFloorY(0, bz);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.38, 0.78), i % 2 === 0 ? wetFloorMat : stoneMat);
      slab.position.set(0, by - 0.19, bz);
      slab.receiveShadow = true;
      slab.userData.walkable = true;
      scene.add(slab);
      walkableMeshes.push(slab);
    }
    // 桥墩与拱券石
    [-1.95, 1.95].forEach(function (bx) {
      [15.4, 11.4].forEach(function (bz) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.2, 1.1), trimStoneMat);
        pier.position.set(bx, -0.55, bz);
        scene.add(pier);
      });
      // 石桥两侧护墙 + 压顶石 + 壁灯
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.92, 6.0), stoneMat);
      parapet.position.set(bx * 1.16, 0.78, 13.4);
      scene.add(parapet);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 6.1), trimStoneMat);
      cap.position.set(bx * 1.16, 1.28, 13.4);
      scene.add(cap);
    });
    const bridgeLight = new THREE.PointLight(0xffbc62, 18, 13, 2);
    bridgeLight.position.set(-2.1, 2.1, 13.2);
    scene.add(bridgeLight);

    // 2C. 城堡前庭石台（z = 10.6 .. 7.8, y = 0.80）与东侧通往禁林的可见入口
    const courtyard = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.6, 3.4), wetFloorMat);
    courtyard.position.set(0, 0.0, 9.2);
    courtyard.receiveShadow = true;
    courtyard.userData.walkable = true;
    scene.add(courtyard);
    walkableMeshes.push(courtyard);

    // 东侧禁林入口石径 + 倾斜路牌 + 低挂暖灯（无需前置剧情即可直接进入）
    const forestBranchPath = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 2.6), wetFloorMat);
    forestBranchPath.position.set(4.1, 0.70, 9.6);
    forestBranchPath.userData.walkable = true;
    scene.add(forestBranchPath);
    walkableMeshes.push(forestBranchPath);

    const forestSignPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 8), oakMat);
    forestSignPost.position.set(3.45, 1.88, 8.65);
    forestSignPost.rotation.z = -0.1;
    scene.add(forestSignPost);

    const forestEntrySign = window.HogwartsApp.Models.createSignPlaque(THREE, '禁林入口 →', '自由通行 · 林缘提灯', '#e2b768');
    forestEntrySign.position.set(3.38, 2.72, 8.72);
    forestEntrySign.rotation.y = -0.55;
    forestEntrySign.rotation.z = -0.06;
    scene.add(forestEntrySign);

    const forestLowLantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 0.24, 8),
      new THREE.MeshBasicMaterial({ color: 0xffc978 })
    );
    forestLowLantern.position.set(3.22, 2.04, 8.8);
    scene.add(forestLowLantern);

    const forestEntryGlow = new THREE.PointLight(0xffa94d, 18, 11, 2);
    forestEntryGlow.position.set(3.22, 2.08, 8.95);
    scene.add(forestEntryGlow);

    /* ==================== 3. 英雄资产：镂空哥特式城堡正大门（开门后直接透视暖光室内走廊） ==================== */
    const arch = window.HogwartsApp.Models.createEntranceArch(THREE, textures);
    arch.position.set(0, 0.8, 7.6);
    scene.add(arch);

    const gatePorchLight = new THREE.PointLight(0xffc36c, 22, 14, 2);
    gatePorchLight.position.set(0, 4.1, 9.1);
    scene.add(gatePorchLight);

    /* ==================== 4. 室内主走廊、大礼堂正门与地下一层魔药教室分支 ==================== */
    const mainFloor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.2, 16.8), floorMat);
    mainFloor.position.set(0, 0.7, -0.4);
    mainFloor.receiveShadow = true;
    mainFloor.userData.walkable = true;
    scene.add(mainFloor);
    walkableMeshes.push(mainFloor);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.35, 16.8), stoneMat);
    ceiling.position.set(0, 5.35, -0.4);
    scene.add(ceiling);

    // 室内走廊哥特横梁（透过大门可直接看到室内暖光进深）
    [4.6, 1.2, -2.4, -5.6].forEach(function (bz) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.32, 0.38), trimStoneMat);
      rib.position.set(0, 5.05, bz);
      scene.add(rib);
    });

    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.7, 16.8), stoneMat);
    eastWall.position.set(3.55, 3.05, -0.4);
    scene.add(eastWall);

    const westWallSouth = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.7, 7.6), stoneMat);
    westWallSouth.position.set(-3.55, 3.05, 4.1);
    scene.add(westWallSouth);

    const westWallNorth = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.7, 5.4), stoneMat);
    westWallNorth.position.set(-3.55, 3.05, -6.1);
    scene.add(westWallNorth);

    const northWall = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.7, 0.6), stoneMat);
    northWall.position.set(0, 3.05, -8.7);
    scene.add(northWall);

    // 地窖分支走廊
    const cellarFloor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 3.9), wetFloorMat);
    cellarFloor.position.set(-6.1, 0.7, -1.5);
    cellarFloor.userData.walkable = true;
    scene.add(cellarFloor);
    walkableMeshes.push(cellarFloor);

    const cellarCeiling = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 4.2), stoneMat);
    cellarCeiling.position.set(-6.1, 4.45, -1.5);
    scene.add(cellarCeiling);

    const cellarWallN = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 0.5), stoneMat);
    cellarWallN.position.set(-6.1, 2.6, -3.55);
    scene.add(cellarWallN);
    const cellarWallS = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 0.5), stoneMat);
    cellarWallS.position.set(-6.1, 2.6, 0.55);
    scene.add(cellarWallS);
    const cellarWallEnd = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.8, 4.4), stoneMat);
    cellarWallEnd.position.set(-8.8, 2.6, -1.5);
    scene.add(cellarWallEnd);

    // 大礼堂正门
    const ghDoor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.8, 0.22), oakMat);
    ghDoor.position.set(0, 2.7, -8.35);
    scene.add(ghDoor);

    const ghSign = window.HogwartsApp.Models.createSignPlaque(THREE, '大礼堂', '暖光高厅 · 分院仪式', '#e5be6c');
    ghSign.position.set(0, 4.65, -8.15);
    scene.add(ghSign);

    const ghLight = new THREE.PointLight(0xffd07a, 34, 17, 2);
    ghLight.position.set(0, 4.2, -6.5);
    scene.add(ghLight);

    // 主走廊东墙：通往 3D 图书馆（UW Suzzallo & Allen Libraries）的橡木拱门
    const libFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.45, 2.35), trimStoneMat);
    libFrame.position.set(3.26, 2.52, -4.8);
    scene.add(libFrame);

    const libDoor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.15, 1.95), oakMat);
    libDoor.position.set(3.20, 2.38, -4.8);
    scene.add(libDoor);

    const libHandle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 16), brassMat);
    libHandle.position.set(3.06, 2.05, -4.25);
    libHandle.rotation.y = Math.PI / 2;
    scene.add(libHandle);

    const libSign = window.HogwartsApp.Models.createSignPlaque(THREE, '图书馆 · Suzzallo & Allen', '西雅图哥特阅览室 · 按 E 进入', '#e5be6c');
    libSign.rotation.y = -Math.PI / 2;
    libSign.position.set(3.14, 4.32, -4.8);
    scene.add(libSign);

    const libSconceLight = new THREE.PointLight(0xffcf82, 22, 11, 2);
    libSconceLight.position.set(2.55, 3.55, -4.8);
    scene.add(libSconceLight);

    // 地窖铁木门（通往 3D 魔药教室）
    const cellarDoor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.9, 1.9), ironDoorMat);
    cellarDoor.position.set(-8.42, 2.25, -1.5);
    scene.add(cellarDoor);

    const cellarHandle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 16), brassMat);
    cellarHandle.position.set(-8.28, 1.95, -1.0);
    cellarHandle.rotation.y = Math.PI / 2;
    scene.add(cellarHandle);

    const cellarSign = window.HogwartsApp.Models.createSignPlaque(THREE, '地下一层 · 魔药教室', '潮湿石阶 · 隐约气泡声', '#73c2ad');
    cellarSign.rotation.y = Math.PI / 2;
    cellarSign.position.set(-8.32, 3.92, -1.5);
    scene.add(cellarSign);

    const branchSign = window.HogwartsApp.Models.createSignPlaque(THREE, '← 地窖 · 魔药教室', '↑ 大礼堂正门', '#92d1be');
    branchSign.position.set(-2.3, 4.25, -3.35);
    scene.add(branchSign);

    const cellarLight = new THREE.PointLight(0x73d4bc, 24, 13, 2);
    cellarLight.position.set(-6.8, 3.5, -1.5);
    scene.add(cellarLight);

    // 室内前廊与中段暖光（推开城堡大门后形成极具纵深感的室内暖光）
    const entryHallLight = new THREE.PointLight(0xffc974, 28, 15, 2);
    entryHallLight.position.set(0, 3.8, 4.4);
    scene.add(entryHallLight);

    const hallTorch = new THREE.PointLight(0xffbe66, 22, 14, 2);
    hallTorch.position.set(2.4, 3.5, 1.4);
    scene.add(hallTorch);

    // 会转眼的走廊肖像
    const portraitGroup = new THREE.Group();
    portraitGroup.position.set(3.2, 2.55, 1.4);
    portraitGroup.rotation.y = -Math.PI / 2;
    const canvasMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.45),
      new THREE.MeshStandardMaterial({ map: textures.portrait_corridor || null, roughness: 0.65 })
    );
    portraitGroup.add(canvasMesh);

    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xe8dfd0 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x12151a });
    const pupils = [];
    [-0.1, 0.1].forEach(function (ex) {
      const ew = new THREE.Mesh(new THREE.CircleGeometry(0.036, 12), eyeWhiteMat);
      ew.position.set(ex, 0.21, 0.012);
      portraitGroup.add(ew);
      const pu = new THREE.Mesh(new THREE.CircleGeometry(0.019, 10), pupilMat);
      pu.position.set(ex, 0.21, 0.02);
      pu.userData = { baseX: ex };
      portraitGroup.add(pu);
      pupils.push(pu);
    });
    scene.add(portraitGroup);

    const rosterBoard = window.HogwartsApp.Models.createSignPlaque(THREE, '巡夜名单', '点击查看今晚值夜记录', '#caa157');
    rosterBoard.scale.set(0.75, 0.9, 1);
    rosterBoard.position.set(-3.2, 2.4, 1.1);
    rosterBoard.rotation.y = Math.PI / 2;
    scene.add(rosterBoard);

    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.3, 24),
      new THREE.MeshBasicMaterial({ color: 0xe5c685, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.y = 0.84;
    scene.add(targetRing);

    /* ==================== 5. 精确拆分的碰撞体与开发模式线框可视化 ==================== */
    let grandGateOpen = false;
    let grandGateProgress = 0;

    // 静态实心阻挡盒（严格对应实体门框、墙体、系船柱，门洞内部彻底镂空）
    const solidBoxes = [
      { name: 'gate_left_jamb', minX: -3.25, maxX: -1.68, minZ: 6.82, maxZ: 8.38, y: 0.8, h: 4.5 },
      { name: 'gate_right_jamb', minX: 1.68, maxX: 3.25, minZ: 6.82, maxZ: 8.38, y: 0.8, h: 4.5 },
      { name: 'bollard_left', minX: -3.45, maxX: -2.45, minZ: 20.1, maxZ: 21.1, y: 0, h: 1.2 },
      { name: 'bollard_right', minX: 2.45, maxX: 3.45, minZ: 20.1, maxZ: 21.1, y: 0, h: 1.2 }
    ];

    const colliderDebugGroup = new THREE.Group();
    colliderDebugGroup.visible = false;
    scene.add(colliderDebugGroup);

    function addDebugBox(minX, maxX, minZ, maxZ, y, h, colorHex) {
      const w = maxX - minX;
      const d = maxZ - minZ;
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshBasicMaterial({ color: colorHex, wireframe: true })
      );
      m.position.set((minX + maxX) * 0.5, y + h * 0.5, (minZ + maxZ) * 0.5);
      colliderDebugGroup.add(m);
      return m;
    }

    solidBoxes.forEach(function (b) {
      addDebugBox(b.minX, b.maxX, b.minZ, b.maxZ, b.y, b.h, 0xff5a5a);
    });
    // 大门门洞通行区（绿框）与动态门扇碰撞体（黄框，开门后自动隐藏）
    addDebugBox(-1.62, 1.62, 6.95, 8.25, 0.8, 3.7, 0x4be38a);
    const dynamicGateDebugMesh = addDebugBox(-1.68, 1.68, 7.22, 7.56, 0.8, 3.7, 0xffc857);
    // 桥两侧护栏线框
    addDebugBox(-2.45, -2.05, 10.4, 16.4, 0.2, 1.2, 0xff5a5a);
    addDebugBox(2.05, 2.45, 10.4, 16.4, 0.2, 1.2, 0xff5a5a);

    function getFloorY(x, z) {
      if (z >= 16.2) return 0;
      if (z <= 10.4) return 0.8;
      // 沿石拱桥与石阶平滑爬坡（带轻微桥拱弧度，行走与跳跃零卡顿）
      const t = (16.2 - z) / 5.8;
      return t * 0.8 + Math.sin(t * Math.PI) * 0.14;
    }

    function isInsideWalkableBounds(x, z) {
      const r = 0.28;
      // 1. 城堡码头（z: 16.2 .. 21.6, x: -3.6 .. 3.6）
      let inRegion = false;
      if (z >= 16.1 && z <= 21.6 && x >= -3.55 && x <= 3.55) inRegion = true;
      // 2. 石拱桥（z: 10.3 .. 16.2, x: -1.85 .. 1.85）
      else if (z >= 10.3 && z <= 16.2 && x >= -1.82 && x <= 1.82) inRegion = true;
      // 3. 城堡前庭与东侧禁林入口石径（z: 7.9 .. 10.5）
      else if (z >= 7.85 && z <= 10.5 && x >= -3.65 && x <= 4.75) inRegion = true;
      // 4. 镂空正大门门洞通道（z: 6.9 .. 8.1，允许从门洞正中与左右两侧自由进出）
      else if (z >= 6.85 && z <= 8.15 && x >= -1.56 && x <= 1.56) inRegion = true;
      // 5. 室内主走廊（z: -7.7 .. 7.1, x: -2.85 .. 2.85）
      else if (z >= -7.75 && z <= 7.15 && x >= -2.85 && x <= 2.85) inRegion = true;
      // 6. 地窖魔药教室分支走廊
      else if (x >= -7.85 && x <= -2.4 && z >= -2.95 && z <= -0.05) inRegion = true;

      if (!inRegion) return false;

      // 静态门框与系船柱碰撞
      for (let i = 0; i < solidBoxes.length; i++) {
        const b = solidBoxes[i];
        if (x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r) return false;
      }

      // 动态城堡大门门扇碰撞：关门时阻挡穿过，开门过程过半后完全放行
      if (grandGateProgress < 0.55) {
        if (x > -1.68 - r && x < 1.68 + r && z > 7.20 - r && z < 7.58 + r) {
          return false;
        }
      }

      return true;
    }

    function toggleGrandGate() {
      grandGateOpen = !grandGateOpen;
      if (window.HogwartsApp.Sound) {
        if (window.HogwartsApp.Sound.playGrandGate) window.HogwartsApp.Sound.playGrandGate(grandGateOpen);
        else window.HogwartsApp.Sound.playDoor();
      }
      return grandGateOpen;
    }

    /* ==================== 6. 交互热点与玩家状态 ==================== */
    const interactables = [
      {
        id: 'grand_castle_gate',
        pos: new THREE.Vector3(0, 1.4, 7.6),
        radius: 3.1,
        label: '推开城堡正大门（E）',
        type: 'action',
        action: 'toggle_grand_gate'
      },
      {
        id: 'portrait_detail',
        pos: new THREE.Vector3(2.4, 2.1, 1.4),
        radius: 2.7,
        label: '端详转眼的走廊肖像',
        type: 'inspect',
        title: '会转眼的走廊肖像',
        text: '画中穿深蓝长袍的老学者轻轻眨了眨眼，视线缓缓偏过你的肩头，稳稳停在左侧通往地窖魔药教室的石廊方向。'
      },
      {
        id: 'patrol_roster',
        pos: new THREE.Vector3(-2.4, 2.0, 1.1),
        radius: 2.6,
        label: '查看巡夜名单',
        type: 'inspect',
        title: '今夜巡夜名单',
        text: '羊皮纸批注写着：「大礼堂今晚举行新生分院；地下一层魔药教室已提前生火备锅；旧巡查日志已归还至二层图书馆北翼。」'
      },
      {
        id: 'great_hall_door',
        pos: new THREE.Vector3(0, 2.0, -7.2),
        radius: 2.8,
        label: '推开大礼堂正门 · 进入 3D 大礼堂（E）',
        type: 'action',
        action: 'open_great_hall'
      },
      {
        id: 'cellar_door',
        pos: new THREE.Vector3(-7.6, 2.0, -1.5),
        radius: 2.6,
        label: '打开地窖门 · 进入魔药教室',
        type: 'action',
        action: 'enter_potions'
      },
      {
        id: 'library_door',
        pos: new THREE.Vector3(2.5, 2.0, -4.8),
        radius: 2.5,
        label: '推开橡木拱门 · 进入图书馆（Suzzallo & Allen）',
        type: 'action',
        action: 'enter_library'
      },
      {
        id: 'forest_gate',
        pos: new THREE.Vector3(3.6, 1.1, 9.6),
        radius: 2.6,
        label: '沿城堡外石路前往禁林（自由探索）',
        type: 'action',
        action: 'enter_forest'
      }
    ];

    // 初始站在城堡码头（直接望见石拱桥、城堡正大门与远处的霍格沃茨塔群）
    const player = {
      pos: new THREE.Vector3(0, 0, 19.2),
      yaw: 0,
      pitch: 0.08,
      velY: 0,
      moveTarget: null,
      eyeHeight: 1.65
    };

    // 4 个外景对比机位预设（开发模式一键核对近/中/远景与大门细节）
    let activeCameraPreset = null;
    const CAMERA_PRESETS = {
      dock:    { pos: new THREE.Vector3(-1.4, 1.9, 21.4), look: new THREE.Vector3(0.4, 3.6, 6.5) },
      bridge:  { pos: new THREE.Vector3(0.6, 2.5, 15.2),  look: new THREE.Vector3(0, 4.2, -4.0) },
      gate:    { pos: new THREE.Vector3(0.2, 2.5, 11.2),  look: new THREE.Vector3(0, 2.8, 6.2) },
      distant: { pos: new THREE.Vector3(-14.5, 9.8, 34.0), look: new THREE.Vector3(0, 11.5, -28.0) }
    };

    function setCameraPreset(name) {
      if (!name || name === 'free' || !CAMERA_PRESETS[name]) {
        activeCameraPreset = null;
        return false;
      }
      activeCameraPreset = name;
      return true;
    }

    function setMoveTarget(point) {
      if (!point) return;
      if (!isInsideWalkableBounds(point.x, point.z)) return;
      player.moveTarget = new THREE.Vector3(point.x, getFloorY(point.x, point.z), point.z);
      targetRing.position.set(point.x, player.moveTarget.y + 0.04, point.z);
      targetRing.material.opacity = 0.85;
    }

    function resolveZoneInfo(x, z) {
      if (z >= 15.8) return { zoneKey: 'dock', zoneLabel: '城堡码头 · 黑湖畔', mapLocationId: 'black_lake_dock' };
      if (z >= 10.3) return { zoneKey: 'bridge', zoneLabel: '城堡石拱桥', mapLocationId: 'black_lake_dock' };
      if (z >= 7.6) return { zoneKey: 'courtyard', zoneLabel: '城堡入口前庭', mapLocationId: 'great_hall' };
      if (x <= -3.3) return { zoneKey: 'cellar_corridor', zoneLabel: '地下石廊 · 通往魔药教室', mapLocationId: 'potions' };
      return { zoneKey: 'main_corridor', zoneLabel: '城堡入口主走廊', mapLocationId: 'great_hall' };
    }

    let stepTimer = 0;

    function update(dt, elapsed, camera, keys, reducedMotion, joyVec) {
      // 1. 城堡正大门平滑铰链开关 + 动态碰撞线框同步
      const targetGate = grandGateOpen ? 1 : 0;
      grandGateProgress += (targetGate - grandGateProgress) * Math.min(1, dt * 4.5);
      if (arch.userData && arch.userData.setGateOpenProgress) {
        arch.userData.setGateOpenProgress(grandGateProgress);
      }
      dynamicGateDebugMesh.visible = grandGateProgress < 0.55;

      // 更新大门交互按钮文案
      interactables[0].label = grandGateOpen ? '掩上城堡正大门（E）' : '推开城堡正大门（E）';

      // 2. 湖面波纹、倒影、木船摇晃、夜云与薄雾动画
      const waterPos = lakeWater.geometry.attributes.position;
      if (!reducedMotion && waterPos) {
        for (let i = 0; i < waterPos.count; i++) {
          const wx = waterPos.getX(i);
          const wy = waterPos.getY(i);
          waterPos.setZ(i, Math.sin(wx * 0.18 + elapsed * 1.15) * 0.055 + Math.cos(wy * 0.16 + elapsed * 0.95) * 0.045);
        }
        waterPos.needsUpdate = true;
      }
      lakeReflections.forEach(function (seg) {
        seg.position.x = seg.userData.baseX + Math.sin(elapsed * 1.3 + seg.userData.phase) * (reducedMotion ? 0.02 : 0.20);
      });
      if (!reducedMotion) {
        mooredBoat.rotation.z = Math.sin(elapsed * 1.2) * 0.035;
        mooredBoat.position.y = -0.78 + Math.sin(elapsed * 1.6) * 0.035;
        clouds.forEach(function (cl) {
          cl.position.x = cl.userData.baseX + Math.sin(elapsed * 0.05 * cl.userData.speed) * 10;
        });
        mistBands.forEach(function (mb) {
          mb.position.x = mb.userData.baseX + Math.sin(elapsed * 0.12 * mb.userData.speed) * 4.5;
        });
      }

      // 3. WASD / 虚拟摇杆 / Shift 冲刺移动（严格沿水平 yaw，抬头低头不漂移不穿地）
      let moveX = 0;
      let moveZ = 0;
      if (keys.KeyW || keys.ArrowUp) moveZ -= 1;
      if (keys.KeyS || keys.ArrowDown) moveZ += 1;
      if (keys.KeyA || keys.ArrowLeft) moveX -= 1;
      if (keys.KeyD || keys.ArrowRight) moveX += 1;

      if (joyVec && (Math.abs(joyVec.x) > 0.04 || Math.abs(joyVec.y) > 0.04)) {
        moveX += joyVec.x;
        moveZ += joyVec.y;
      }

      const sprint = (keys.ShiftLeft || keys.ShiftRight) ? 1.48 : 1.0;
      const speed = 3.8 * sprint;
      let moved = false;

      if (Math.abs(moveX) > 0.01 || Math.abs(moveZ) > 0.01) {
        activeCameraPreset = null;
        player.moveTarget = null;
        targetRing.material.opacity = 0;
        const len = Math.hypot(moveX, moveZ);
        if (len > 1) {
          moveX /= len;
          moveZ /= len;
        }
        const sin = Math.sin(player.yaw);
        const cos = Math.cos(player.yaw);
        const dx = (moveX * cos + moveZ * sin) * speed * dt;
        const dz = (-moveX * sin + moveZ * cos) * speed * dt;

        // 独立轴贴墙滑动
        if (isInsideWalkableBounds(player.pos.x + dx, player.pos.z)) {
          player.pos.x += dx;
          moved = true;
        }
        if (isInsideWalkableBounds(player.pos.x, player.pos.z + dz)) {
          player.pos.z += dz;
          moved = true;
        }
      } else if (player.moveTarget) {
        const dx = player.moveTarget.x - player.pos.x;
        const dz = player.moveTarget.z - player.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.18) {
          player.moveTarget = null;
          targetRing.material.opacity = 0;
        } else {
          const stepDist = Math.min(dist, speed * dt);
          const nx = player.pos.x + (dx / dist) * stepDist;
          const nz = player.pos.z + (dz / dist) * stepDist;
          let stepMoved = false;
          if (isInsideWalkableBounds(nx, player.pos.z)) { player.pos.x = nx; stepMoved = true; }
          if (isInsideWalkableBounds(player.pos.x, nz)) { player.pos.z = nz; stepMoved = true; }
          if (stepMoved) {
            moved = true;
          } else {
            player.moveTarget = null;
            targetRing.material.opacity = 0;
          }
        }
      }

      if (moved) {
        stepTimer += dt;
        if (stepTimer > (sprint > 1.1 ? 0.34 : 0.46)) {
          stepTimer = 0;
          if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playStep();
        }
      }

      // 连续地坪高度 + Space 跳跃物理
      const floorY = getFloorY(player.pos.x, player.pos.z);
      if (player.pos.y > floorY + 0.01 || player.velY > 0) {
        player.velY -= 12.8 * dt;
        player.pos.y += player.velY * dt;
        if (player.pos.y <= floorY) {
          player.pos.y = floorY;
          player.velY = 0;
        }
      } else {
        player.pos.y += (floorY - player.pos.y) * Math.min(1, dt * 14);
      }

      // 4. 更新相机（外景对比机位预设 vs 第一人称漫游）
      if (activeCameraPreset && CAMERA_PRESETS[activeCameraPreset]) {
        const pr = CAMERA_PRESETS[activeCameraPreset];
        camera.position.lerp(pr.pos, Math.min(1, dt * 8));
        camera.lookAt(pr.look);
      } else {
        const bob = (moved && !reducedMotion && player.velY === 0) ? Math.sin(elapsed * 9) * 0.032 : 0;
        camera.position.set(player.pos.x, player.pos.y + player.eyeHeight + bob, player.pos.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = player.yaw;
        camera.rotation.x = player.pitch;
      }

      // 5. 肖像瞳孔动画与地窖气泡声渐近
      const lookDir = Math.sin(elapsed * 0.85) > -0.25 ? -0.015 : 0.004;
      pupils.forEach(function (pu) {
        pu.position.x = pu.userData.baseX + lookDir;
      });

      const distToCellar = Math.hypot(player.pos.x - (-7.8), player.pos.z - (-1.5));
      const prox = Math.max(0, Math.min(1, 1 - (distToCellar - 1.2) / 7.5));
      if (window.HogwartsApp.Sound) {
        window.HogwartsApp.Sound.setBubbleProximity(prox);
      }

      // 6. 最近可交互热点
      let nearest = null;
      let minDist = Infinity;
      interactables.forEach(function (item) {
        const d = Math.hypot(player.pos.x - item.pos.x, player.pos.z - item.pos.z);
        if (d <= item.radius && d < minDist) {
          minDist = d;
          nearest = item;
        }
      });

      const zInfo = resolveZoneInfo(player.pos.x, player.pos.z);
      return {
        nearestInteractable: nearest,
        bubbleProximity: prox,
        zoneKey: zInfo.zoneKey,
        zoneLabel: zInfo.zoneLabel,
        mapLocationId: zInfo.mapLocationId,
        grandGateOpen: grandGateOpen
      };
    }

    function getSnapshot() {
      return {
        x: player.pos.x,
        y: player.pos.y,
        z: player.pos.z,
        yaw: player.yaw,
        pitch: player.pitch,
        grandGateOpen: grandGateOpen
      };
    }

    function restoreSnapshot(snap) {
      if (!snap) return;
      player.pos.set(snap.x, snap.y, snap.z);
      player.yaw = snap.yaw;
      player.pitch = snap.pitch;
      player.velY = 0;
      player.moveTarget = null;
      if (typeof snap.grandGateOpen === 'boolean') {
        grandGateOpen = snap.grandGateOpen;
        grandGateProgress = grandGateOpen ? 1 : 0;
        if (arch.userData && arch.userData.setGateOpenProgress) {
          arch.userData.setGateOpenProgress(grandGateProgress);
        }
      }
      targetRing.material.opacity = 0;
    }

    function setReturnPoint(source) {
      activeCameraPreset = null;
      player.velY = 0;
      player.moveTarget = null;
      targetRing.material.opacity = 0;
      if (source === 'great_hall') {
        // 落点位于大礼堂门(0,2,-7.2)外 3.15m 的室内主走廊地面(y=0.8)，距图书馆门(2.5,2,-4.8) 2.61m，均大于触发半径
        player.pos.set(0, 0.8, -4.05);
        player.yaw = Math.PI;
        player.pitch = 0.02;
        grandGateOpen = true;
        grandGateProgress = 1;
        if (arch.userData && arch.userData.setGateOpenProgress) {
          arch.userData.setGateOpenProgress(1);
        }
      } else if (source === 'library') {
        // 返回走廊中轴安全点（距图书馆门 2.85m > 2.5m 触发半径），面向西侧走廊，不会落地即重复触发进门
        player.pos.set(-0.35, 0.8, -4.8);
        player.yaw = Math.PI / 2;
        player.pitch = 0.04;
        grandGateOpen = true;
        grandGateProgress = 1;
        if (arch.userData && arch.userData.setGateOpenProgress) {
          arch.userData.setGateOpenProgress(1);
        }
      }
    }

    return {
      scene: scene,
      player: player,
      walkableMeshes: walkableMeshes,
      setMoveTarget: setMoveTarget,
      setReturnPoint: setReturnPoint,
      getFloorY: getFloorY,
      isInsideWalkableBounds: isInsideWalkableBounds,
      toggleGrandGate: toggleGrandGate,
      isGrandGateOpen: function () { return grandGateOpen; },
      setGrandGateOpen: function (flag) {
        grandGateOpen = Boolean(flag);
        grandGateProgress = grandGateOpen ? 1 : 0;
        if (arch.userData && arch.userData.setGateOpenProgress) {
          arch.userData.setGateOpenProgress(grandGateProgress);
        }
      },
      jump: function () {
        const fy = getFloorY(player.pos.x, player.pos.z);
        if (player.velY === 0 && player.pos.y <= fy + 0.08) {
          player.velY = 4.35;
        }
      },
      adjustLook: function (dyaw, dpitch) {
        activeCameraPreset = null;
        player.yaw += dyaw;
        player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch + dpitch));
      },
      setCameraPreset: setCameraPreset,
      getCameraPreset: function () { return activeCameraPreset; },
      setColliderDebugVisible: function (flag) {
        colliderDebugGroup.visible = Boolean(flag);
      },
      update: update,
      getSnapshot: getSnapshot,
      restoreSnapshot: restoreSnapshot
    };
  }

  window.HogwartsApp.SceneCorridor = {
    create: createCorridorScene
  };
})();
