/* ============================================================
   js/three/scenePotions.js — 场景三：哥特式魔药教室、多层物理光照、GLSL魔药与《雾里的蓝光》教授演出
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  function sampleLipSync(timeline, t) {
    if (!Array.isArray(timeline) || timeline.length === 0) {
      return { jaw: 0, lipSpread: 0, lipPucker: 0, lipPress: 0.3, brow: 0.7 };
    }
    if (t <= timeline[0].t) return timeline[0];
    const last = timeline[timeline.length - 1];
    if (t >= last.t) return last;

    for (let i = 0; i < timeline.length - 1; i++) {
      const a = timeline[i];
      const b = timeline[i + 1];
      if (t >= a.t && t <= b.t) {
        const span = Math.max(0.0001, b.t - a.t);
        const u = (t - a.t) / span;
        const s = u * u * (3 - 2 * u);
        return {
          syl: a.syl,
          jaw: a.jaw + (b.jaw - a.jaw) * s,
          lipSpread: a.lipSpread + (b.lipSpread - a.lipSpread) * s,
          lipPucker: a.lipPucker + (b.lipPucker - a.lipPucker) * s,
          lipPress: a.lipPress + (b.lipPress - a.lipPress) * s,
          brow: a.brow + (b.brow - a.brow) * s
        };
      }
    }
    return last;
  }

  function createFlagstoneMaterial(THREE, lowDetail) {
    // Bake the joints, deposits and wear once into room-sized textures. The floor
    // still uses the original, flat geometry for both walking and picking.
    const size = lowDetail ? 512 : 1024;
    const color = new Uint8Array(size * size * 4);
    const relief = lowDetail ? null : new Uint8Array(color.length);

    function grain(x, y) {
      const n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
      return ((Math.imul(n ^ (n >>> 13), 1274126177) >>> 12) & 1023) / 1023;
    }

    function noise(x, y) {
      const i = Math.floor(x), j = Math.floor(y);
      const dx = x - i, dy = y - j;
      const u = dx * dx * (3 - 2 * dx), v = dy * dy * (3 - 2 * dy);
      const top = THREE.MathUtils.lerp(grain(i, j), grain(i + 1, j), u);
      const bottom = THREE.MathUtils.lerp(grain(i, j + 1), grain(i + 1, j + 1), u);
      return THREE.MathUtils.lerp(top, bottom, v) - 0.5;
    }

    for (let y = 0; y < size; y++) {
      const z = 4.8 - y * 9.6 / size;
      const row = Math.floor((z + 4.86) * 1.22);
      const rowEdge = (z + 4.86) * 1.22 - row;
      for (let x = 0; x < size; x++) {
        const worldX = x * 9.6 / size - 4.8;
        const broad = noise(worldX * 2.1, z * 2.1);
        const chip = noise(worldX * 14 + 11, z * 14 + 11);
        const speck = grain(x + 83, y + 47) - 0.5;
        const slabX = (worldX + 5.15 + (row % 2) * 0.53) * 0.95;
        const column = Math.floor(slabX);
        const across = slabX - column;
        const edge = Math.min(across, 1 - across, rowEdge, 1 - rowEdge) + chip * 0.022;
        const bevel = THREE.MathUtils.smoothstep(edge, 0.014, 0.038);
        const slab = (grain(column + 31, row + 11) - 0.5) * 18;
        const traffic = Math.exp(-worldX * worldX * 0.75) * 5;
        const damp = Math.max(0, Math.abs(worldX) + broad * 0.5 - 3.92) * 15;
        const legDist = Math.hypot(Math.abs(worldX) - 1.22, Math.abs(z + 0.4) - 0.48);
        const contact = Math.max(0, 1 - legDist / 0.28) * 25;
        const spill = Math.max(0, 1 - Math.hypot(worldX - 0.65, z - 0.31) * 1.85 + chip * 0.28);
        const stone = 88 + slab + broad * 24 + chip * 13 + speck * 11 + traffic - damp - contact - spill * 9;
        const tone = Math.round(THREE.MathUtils.lerp(40 + chip * 12, stone, bevel));
        const i = (y * size + x) * 4;
        color[i] = tone;
        color[i + 1] = tone + 4 + Math.round(spill * 2);
        color[i + 2] = tone + 8;
        color[i + 3] = 255;
        if (relief) {
          const height = Math.round(THREE.MathUtils.lerp(52, 156 + broad * 26 + chip * 20 + speck * 9, bevel));
          relief[i] = relief[i + 1] = relief[i + 2] = height;
          relief[i + 3] = 255;
        }
      }
    }

    function makeTexture(bytes) {
      const texture = new THREE.DataTexture(bytes, size, size);
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps = true;
      texture.anisotropy = 4;
      texture.needsUpdate = true;
      return texture;
    }

    const map = makeTexture(color);
    map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap: relief ? makeTexture(relief) : null,
      bumpScale: 0.025,
      roughness: 0.94,
      metalness: 0,
      envMapIntensity: 0.24
    });
  }

  function createPotionsScene(THREE, textures, options) {
    const isMobile = Boolean(options && options.isMobile);
    const quality = (options && options.quality) || (isMobile ? 'low' : 'high');
    const cfg = window.HogwartsApp.PROFESSOR_CONFIG || {};
    const questData = (window.HogwartsApp.DATA && window.HogwartsApp.DATA.MIST_QUEST_DATA) || {};
    Object.entries(cfg.clips).forEach(([id,clip])=>{
      clip.url='./assets/audio/'+id+'.wav';
      clip.timeline=clip.frames.map(([t,syl,jaw,lipSpread=0,lipPucker=0,lipPress=0])=>
        ({t,syl,jaw,lipSpread,lipPucker,lipPress,brow:.69}));
    });
    const lines = cfg.lines || {
      approach: '先看配方，再碰药瓶。',
      questBrief: '林中小屋的巡林簿受了潮。配一剂显影药水，把还能读出来的那一页带回来。',
      wrongPour: '你刚才倒了什么？',
      success: '至少这次，你看了配方。',
      retryPrompt: '本轮配药已清空，请先重新看清配方顺序再选瓶。'
    };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x161f2b);
    scene.fog = new THREE.FogExp2(0x161f2b, quality === 'low' ? 0.022 : 0.026);
    if (options && options.envMap) {
      scene.environment = options.envMap;
    }

    /* ---------- 1. Three.js r160 多层物理光照系统（彻底消除大面积纯黑） ---------- */
    const hemi = new THREE.HemisphereLight(0xc4d8ff, 0x8a6548, 1.25);
    scene.add(hemi);

    const ambient = new THREE.AmbientLight(0xffe8d0, 0.45);
    scene.add(ambient);

    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      bumpMap: quality === 'low' ? null : (textures.wet_stone_bump || null),
      bumpScale: 0.055,
      color: 0x76828e,
      roughness: 0.72,
      metalness: 0.07
    });
    const archStoneMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      color: 0x626e7a,
      roughness: 0.78,
      metalness: 0.08
    });
    const flagstoneMat = createFlagstoneMaterial(THREE, isMobile || quality === 'low');
    const shelfWoodMat = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 0.78 });
    const doorWoodMat = new THREE.MeshStandardMaterial({
      map: textures.aged_wood_bench || null,
      color: 0x523724,
      roughness: 0.74
    });
    const brassMat = new THREE.MeshStandardMaterial({
      map: textures.worn_brass || null,
      color: 0xd4aa5c,
      roughness: 0.28,
      metalness: 0.86
    });

    // 2. 哥特式地下教室空间、拱柱与南墙敞开门洞
    const floor = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.2, 9.6), flagstoneMat);
    floor.position.set(0, -0.1, 0);
    floor.receiveShadow = true;
    floor.userData = { walkable: true };
    scene.add(floor);
    const walkableMeshes = [floor];

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.3, 9.8), stoneMat);
    ceiling.position.set(0, 4.35, 0);
    scene.add(ceiling);

    // 哥特式横向拱肋与壁柱，赋予古老魔法教室体量感
    [-2.4, 0.4, 3.0].forEach(function (az) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.36, 0.42), archStoneMat);
      beam.position.set(0, 4.08, az);
      scene.add(beam);
      [-4.32, 4.32].forEach(function (px) {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.2, 0.46), archStoneMat);
        pilaster.position.set(px, 2.1, az);
        scene.add(pilaster);
      });
    });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.8, 4.5, 0.4), stoneMat);
    backWall.position.set(0, 2.15, -4.6);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const frontWallLeft = new THREE.Mesh(new THREE.BoxGeometry(3.9, 4.5, 0.4), stoneMat);
    frontWallLeft.position.set(-2.95, 2.15, 4.6);
    scene.add(frontWallLeft);

    const frontWallRight = new THREE.Mesh(new THREE.BoxGeometry(3.9, 4.5, 0.4), stoneMat);
    frontWallRight.position.set(2.95, 2.15, 4.6);
    scene.add(frontWallRight);

    const frontWallTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 0.44), stoneMat);
    frontWallTop.position.set(0, 3.75, 4.6);
    scene.add(frontWallTop);

    const openDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.7, 3.05, 0.12), doorWoodMat);
    openDoorLeaf.position.set(1.65, 1.52, 4.18);
    openDoorLeaf.rotation.y = -1.25;
    scene.add(openDoorLeaf);

    const exitPlaque = window.HogwartsApp.Models.createSignPlaque(THREE, '返回城堡走廊', '地窖石门 · 出口', '#82b5a2');
    exitPlaque.position.set(0, 3.35, 4.34);
    exitPlaque.rotation.y = Math.PI;
    scene.add(exitPlaque);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.5, 9.8), stoneMat);
    leftWall.position.set(-4.6, 2.15, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.5, 9.8), stoneMat);
    rightWall.position.set(4.6, 2.15, 0);
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    // 高窗冷色月光 + 轻量级体积光柱（西墙高处，形成冷暖反差）
    const moonWindow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.8),
      new THREE.MeshBasicMaterial({ color: 0x8bb6e0 })
    );
    moonWindow.position.set(-4.36, 3.1, -0.5);
    moonWindow.rotation.y = Math.PI / 2;
    scene.add(moonWindow);

    const moonShaft = new THREE.Mesh(
      new THREE.ConeGeometry(1.6, 5.2, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x9ac2eb, transparent: true, opacity: 0.065, depthWrite: false, side: THREE.DoubleSide })
    );
    moonShaft.position.set(-2.3, 2.1, -0.5);
    moonShaft.rotation.z = -0.78;
    scene.add(moonShaft);

    const moonSpot = new THREE.SpotLight(0x9ec4f0, 26, 14, Math.PI / 4, 0.55, 2);
    moonSpot.position.set(-4.2, 3.3, -0.5);
    moonSpot.target.position.set(0.2, 0.3, -0.4);
    scene.add(moonSpot);
    scene.add(moonSpot.target);

    // 东墙壁炉与暖色炭火（2000K 暖光跳动）
    const hearthFrame = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.9, 1.85), archStoneMat);
    hearthFrame.position.set(4.2, 0.95, 1.0);
    scene.add(hearthFrame);
    const hearthFire = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.55, 1.05),
      new THREE.MeshBasicMaterial({ color: 0xff8b3d })
    );
    hearthFire.position.set(3.92, 0.42, 1.0);
    scene.add(hearthFire);
    const fireplaceLight = new THREE.PointLight(0xff9442, 26, 12, 2);
    fireplaceLight.position.set(3.45, 0.95, 1.0);
    scene.add(fireplaceLight);

    // 两侧壁灯烛火（Three.js r160 物理强度 + 独立相位闪烁）
    const sconceLeft = new THREE.PointLight(0xffb862, 19, 13, 2);
    sconceLeft.position.set(-3.75, 2.85, -1.8);
    scene.add(sconceLeft);

    const sconceRight = new THREE.PointLight(0xffb862, 19, 13, 2);
    sconceRight.position.set(3.75, 2.85, -1.8);
    scene.add(sconceRight);

    const backSconce = new THREE.PointLight(0xf6c982, 16, 12, 2);
    backSconce.position.set(0, 3.1, 2.8);
    scene.add(backSconce);

    // 操作台正上方实体黄铜吊灯（重点照亮托盘三瓶主材、标签、坩埚与配方板）
    const lampChain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.45, 8), brassMat);
    lampChain.position.set(0, 3.62, -0.35);
    scene.add(lampChain);
    const lampRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.025, 10, 24), brassMat);
    lampRing.rotation.x = Math.PI / 2;
    lampRing.position.set(0, 2.92, -0.35);
    scene.add(lampRing);

    const overheadWarm = new THREE.PointLight(0xffe0ad, 30, 12, 2);
    overheadWarm.position.set(0, 2.82, -0.25);
    if (quality !== 'low') {
      overheadWarm.castShadow = true;
      overheadWarm.shadow.mapSize.set(1024, 1024);
      overheadWarm.shadow.bias = -0.001;
    }
    scene.add(overheadWarm);

    // 3. 背景药材架与高辨识度装饰药瓶
    [-2.85, 2.85].forEach(function (sx) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.9, 0.45), shelfWoodMat);
      shelf.position.set(sx, 1.45, -4.15);
      scene.add(shelf);
    });

    const decorCount = quality === 'low' ? 14 : (isMobile ? 18 : 32);
    const decorInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.055, 0.065, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: 0x89aec4, roughness: 0.2, transparent: true, opacity: 0.78 }),
      decorCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < decorCount; i++) {
      const side = i % 2 === 0 ? -2.85 : 2.85;
      const col = (i % 8) - 3.5;
      const row = Math.floor(i / 8);
      dummy.position.set(side + col * 0.24, 0.85 + row * 0.62, -3.95);
      dummy.scale.set(1, 0.8 + (i % 3) * 0.22, 1);
      dummy.updateMatrix();
      decorInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(decorInst);

    // 4. 配方板、魔药操作台与 GLSL 铜铁坩埚
    const recipeBoard = window.HogwartsApp.Models.createRecipeBoard3D(THREE);
    recipeBoard.position.set(0, 2.38, -4.32);
    scene.add(recipeBoard);

    const bench = window.HogwartsApp.Models.createPotionsBench(THREE, textures, quality);
    bench.position.set(0, 0, -0.4);
    scene.add(bench);

    // 第一章线索道具：操作台右前角旧实验单（首次倒错溅上药液或首轮无错试纸后显字）
    const labSheetGroup = new THREE.Group();
    const labSheetPaper = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.008, 0.21),
      new THREE.MeshStandardMaterial({ color: 0xeadcc0, roughness: 0.88 })
    );
    labSheetGroup.add(labSheetPaper);
    const labSplashMat = new THREE.MeshStandardMaterial({
      color: 0x3b6fa8,
      emissive: 0x2a568a,
      emissiveIntensity: 0.35,
      roughness: 0.55,
      transparent: true,
      opacity: 0.0
    });
    const labSplash = new THREE.Mesh(new THREE.CircleGeometry(0.068, 16), labSplashMat);
    labSplash.rotation.x = -Math.PI / 2;
    labSplash.position.set(0.02, 0.006, 0.01);
    labSheetGroup.add(labSplash);
    labSheetGroup.position.set(0.52, 0.995, -0.16);
    labSheetGroup.rotation.y = -0.18;
    scene.add(labSheetGroup);

    const cauldron = window.HogwartsApp.Models.createPewterCauldron(THREE, textures);
    cauldron.position.set(0, 0.99, -0.42);
    scene.add(cauldron);

    // 5. 讲台与写实魔药教授 NPC（独立电影级三点布光 Key + Fill + Rim）
    const placement = cfg.placement || { x: -2.28, y: 0, z: -2.08, rotationY: 0.48 };
    const lectern = window.HogwartsApp.Models.createLectern(THREE, textures);
    lectern.position.set(-1.98, 0, -1.52);
    lectern.rotation.y = .48;
    scene.add(lectern);

    const professorRig = new THREE.Group();
    professorRig.name = 'ProfessorRig';
    professorRig.position.set(placement.x, placement.y, placement.z);
    professorRig.rotation.y = placement.rotationY;
    scene.add(professorRig);

    const professorFaceKey = new THREE.PointLight(0xffead0, 2.4, 5.5, 2);
    professorFaceKey.position.set(0.32, 1.88, 0.98);
    professorRig.add(professorFaceKey);

    const professorFaceFill = new THREE.PointLight(0xa8c6e8, 1.25, 4.8, 2);
    professorFaceFill.position.set(-0.55, 1.65, 0.75);
    professorRig.add(professorFaceFill);

    const professorRimLight = new THREE.PointLight(0x9bc4ee, 3, 4.5, 2);
    professorRimLight.position.set(-0.35, 1.98, -0.52);
    professorRig.add(professorRimLight);

    const professorModel = window.HogwartsApp.Models.createProfessorFallback(THREE);
    professorRig.add(professorModel);
    const spineNode = professorModel.userData.spine;
    const headNode = professorModel.userData.head;
    const applyFace = professorModel.userData.applyFace;
    const setRightArm = professorModel.userData.setRightArm;

    let glbLoaded = false;
    let glbProbeState = cfg.modelUrl ? 'probing' : 'unconfigured';
    if (window.HogwartsApp.GLBLoader && cfg.modelUrl) {
      window.HogwartsApp.GLBLoader.load(THREE, cfg.modelUrl).then(function () {
        glbLoaded = true;
        glbProbeState = 'loaded_static_unused_for_rig';
      }).catch(function () {
        glbLoaded = false;
        glbProbeState = 'not_found_or_failed';
      });
    }

    // 6. 粒子系统（魔药反应粒子 + 空气浮尘）
    const pCount = quality === 'low' ? 24 : (isMobile ? 32 : 60);
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(pCount * 3);
    const pVelocities = [];
    for (let i = 0; i < pCount; i++) {
      pPositions[i * 3] = 0;
      pPositions[i * 3 + 1] = -10;
      pPositions[i * 3 + 2] = 0;
      pVelocities.push({ vx: 0, vy: 0, vz: 0, life: 0 });
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xdce6f0, size: 0.045, transparent: true, opacity: 0.92, depthWrite: false });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    function spawnParticles(mode) {
      if (mode === 'silver_dew') {
        pMat.color.setHex(0xdaf0ff);
        pMat.size = 0.04;
        for (let i = 0; i < pCount; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * 0.25;
          pPositions[i * 3] = Math.cos(a) * r;
          pPositions[i * 3 + 1] = 1.56 + Math.random() * 0.14;
          pPositions[i * 3 + 2] = -0.42 + Math.sin(a) * r;
          pVelocities[i] = { vx: Math.cos(a) * 0.16, vy: 0.18 + Math.random() * 0.16, vz: Math.sin(a) * 0.16, life: 1.4 };
        }
      } else if (mode === 'grey_moss') {
        pMat.color.setHex(0x63d68f);
        pMat.size = 0.044;
        for (let i = 0; i < pCount; i++) {
          pPositions[i * 3] = (Math.random() - 0.5) * 0.22;
          pPositions[i * 3 + 1] = 1.88 + Math.random() * 0.2;
          pPositions[i * 3 + 2] = -0.42 + (Math.random() - 0.5) * 0.22;
          pVelocities[i] = { vx: (Math.random() - 0.5) * 0.06, vy: -0.32 - Math.random() * 0.22, vz: (Math.random() - 0.5) * 0.06, life: 1.6 };
        }
      } else if (mode === 'moon_salt') {
        pMat.color.setHex(0x7ac8ff);
        pMat.size = 0.056;
        for (let i = 0; i < pCount; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * 0.28;
          pPositions[i * 3] = Math.cos(a) * r;
          pPositions[i * 3 + 1] = 1.52 + Math.random() * 0.1;
          pPositions[i * 3 + 2] = -0.42 + Math.sin(a) * r;
          pVelocities[i] = { vx: (Math.random() - 0.5) * 0.1, vy: 0.34 + Math.random() * 0.38, vz: (Math.random() - 0.5) * 0.1, life: 2.3 };
        }
      } else if (mode === 'smoke') {
        pMat.color.setHex(0xa8b4be);
        pMat.size = 0.11;
        for (let i = 0; i < pCount; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * 0.24;
          pPositions[i * 3] = Math.cos(a) * r;
          pPositions[i * 3 + 1] = 1.54 + Math.random() * 0.16;
          pPositions[i * 3 + 2] = -0.42 + Math.sin(a) * r;
          pVelocities[i] = { vx: Math.cos(a) * 0.16, vy: 0.52 + Math.random() * 0.32, vz: Math.sin(a) * 0.16, life: 1.05 };
        }
      }
      pGeo.attributes.position.needsUpdate = true;
    }

    // 7. 玩家实体、跳跃与碰撞（门洞贯通、讲台与操作台不阻挡路线）
    const player = {
      pos: new THREE.Vector3(0, 1.65, 3.35),
      yaw: 0,
      pitch: -0.05,
      velY: 0,
      target: null,
      radius: 0.32
    };

    const colliders = [
      { name: 'bench', minX: -1.46, maxX: 1.46, minZ: -1.06, maxZ: 0.28 },
      { name: 'lectern_professor', minX: -2.72, maxX: -1.62, minZ: -2.52, maxZ: -1.20 }
    ];

    const colliderDebugGroup = new THREE.Group();
    colliderDebugGroup.visible = false;
    scene.add(colliderDebugGroup);
    colliders.forEach(function (c) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(c.maxX - c.minX, 1.4, c.maxZ - c.minZ),
        new THREE.MeshBasicMaterial({ color: 0xff5a5a, wireframe: true })
      );
      m.position.set((c.minX + c.maxX) * 0.5, 0.7, (c.minZ + c.maxZ) * 0.5);
      colliderDebugGroup.add(m);
    });
    const doorDebug = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 3.0, 0.5),
      new THREE.MeshBasicMaterial({ color: 0x4be38a, wireframe: true })
    );
    doorDebug.position.set(0, 1.5, 4.35);
    colliderDebugGroup.add(doorDebug);

    function canStandAt(x, z) {
      const r = player.radius;
      if (Math.hypot(x-placement.x,z-placement.z)<r+.38) return false;
      const inDoorway = Math.abs(x) <= 0.78;
      const maxZ = inDoorway ? 4.22 : 4.02;
      if (x < -4.02 || x > 4.02 || z < -3.72 || z > maxZ) return false;
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) return false;
      }
      return true;
    }

    // 8. 镜头、演出、口型同步与支线状态
    let cameraMode = 'explore';
    const queue = [];
    let brewStep = 0;
    let selectedIngredientId = null;
    let wrongCountInRound = 0;
    let runeRevealProgress = 0;
    let runeReadyToInspect = false;
    let runeInspected = false;
    let rippleTimer = 0;
    let coldMistTarget = 0;
    let activePour = null;
    let bottleRattleTimer = 0;

    let hasGreetedPlayer = false;
    let currentHeadYaw = 0;
    let prevHeadYaw = 0;
    let currentGazeX = 0;
    let blinkTimer = 2.4;

    const scareState = {
      active: false,
      elapsed: 0,
      reducedMotion: false,
      shakeScale: 1.0,
      speechStarted: false,
      voiceEl: null,
      shakeOffsetY: 0,
      lastPalmContactAt: null,
      lastShakeStartAt: null,
      lastSlamSoundAt: null,
      lastSyllable: '',
      onSpeechStart: null
    };

    function setLiquidReaction(mode, baseHex, accentHex, glowHex, glowIntensity) {
      const u = cauldron.userData.liquidUniforms;
      if (u) {
        u.uReactionMode.value = mode;
        u.uBaseColor.value.setHex(baseHex);
        u.uAccentColor.value.setHex(accentHex);
        u.uRippleStrength.value = mode === 1 ? 0.95 : (mode === 4 ? 1.1 : 0.45);
      } else {
        cauldron.userData.liquidMat.color.setHex(baseHex);
        cauldron.userData.liquidMat.emissive.setHex(accentHex);
      }
      cauldron.userData.glowLight.color.setHex(glowHex);
      cauldron.userData.glowLight.intensity = glowIntensity;
    }

    function syncFromSavedState() {
      const st = window.HogwartsApp.State && window.HogwartsApp.State.get();
      if (st && st.mistQuest && st.mistQuest.hasPotion) {
        brewStep = 3;
        runeRevealProgress = 1;
        runeReadyToInspect = true;
        setLiquidReaction(3, 0x26629e, 0x7ac8ff, 0x7ac8ff, 18);
        cauldron.userData.runeMat.opacity = 0.92;
        if (recipeBoard.userData.updateSteps) recipeBoard.userData.updateSteps(3);
      }
      if (st && st.chapter1 && st.chapter1.labNoteSeen) {
        labSplashMat.opacity = 0.72;
      }
    }

    function resetBottlePositions() {
      const bottles = bench.userData.bottles || {};
      Object.keys(bottles).forEach(function (id) {
        const b = bottles[id];
        if (b && b.userData && b.userData.homePos) {
          b.position.copy(b.userData.homePos);
          b.rotation.set(0, 0, 0);
        }
      });
    }

    function resetProfessorPose() {
      professorRig.position.set(placement.x, placement.y, placement.z);
      professorRig.rotation.y = placement.rotationY;
      spineNode.position.set(0, 1.0, 0);
      spineNode.rotation.set(0, 0, 0);
      headNode.rotation.set(0, 0, 0);
      setRightArm(0, 0, 0, 0);
      applyFace({ jaw: 0, lipSpread: 0, lipPucker: 0, lipPress: 0.2, brow: 0.15, blink: 0, gazeX: 0, gazeY: 0, hairSwayX: 0, hairSwayZ: 0 });
      professorFaceKey.intensity = 2.4;
    }

    function resetBrewing() {
      brewStep = 0;
      selectedIngredientId = null;
      activePour = null;
      bottleRattleTimer = 0;
      runeRevealProgress = 0;
      runeReadyToInspect = false;
      runeInspected = false;
      coldMistTarget = 0;
      rippleTimer = 0;
      resetBottlePositions();
      setLiquidReaction(0, 0x274056, 0x5ea2d8, 0x5fa6dc, 5.0);
      cauldron.userData.coldMistMat.opacity = 0;
      cauldron.userData.runeMat.opacity = 0;
      if (recipeBoard.userData.updateSteps) recipeBoard.userData.updateSteps(0);
    }

    function selectIngredient(ingId) {
      if (cameraMode !== 'workbench' || activePour) {
        return { blocked: true, selectedId: selectedIngredientId };
      }
      const list = (questData.ingredients) || [];
      const found = list.find(function (item) { return item.id === ingId; });
      if (!found) return { blocked: false, selectedId: selectedIngredientId };

      selectedIngredientId = ingId;
      resetBottlePositions();
      if (window.HogwartsApp.Sound && window.HogwartsApp.Sound.playCorkPop) {
        window.HogwartsApp.Sound.playCorkPop();
      }
      return {
        blocked: false,
        selectedId: ingId,
        ingredient: found,
        message: '已拿起「' + found.name + '」。确认无误后点击「倒入坩埚」，或随时改选其他药瓶。'
      };
    }

    function cancelScare() {
      if (!scareState.active) return false;
      scareState.active = false;
      scareState.elapsed = 0;
      scareState.speechStarted = false;
      scareState.shakeOffsetY = 0;
      scareState.onSpeechStart = null;
      scareState.voiceEl = null;
      if (window.HogwartsApp.Sound) {
        if (window.HogwartsApp.Sound.stopVoiceClip) window.HogwartsApp.Sound.stopVoiceClip();
        if (window.HogwartsApp.Sound.duckAmbient) window.HogwartsApp.Sound.duckAmbient(false);
      }
      window.HogwartsApp.Sound?.stopImpact();
      activePour=null;
      resetBottlePositions();
      queue.length=0;
      bottleRattleTimer=0;
      resetProfessorPose();
      if (scareState.onEnd) scareState.onEnd();
      return true;
    }

    function pourSelected(callbacks) {
      const cb = callbacks || {};
      if (cameraMode !== 'workbench' || activePour) {
        return { blocked: true, message: '请等待当前动作结束。' };
      }
      if (brewStep >= 3) {
        return { ok: true, step: 3, message: '显影药水已配成。可前往禁林林中小屋，或点击「再次挑战」。' };
      }
      if (!selectedIngredientId) {
        return { ok: false, noSelection: true, step: brewStep, message: '请先选择一瓶药材，再执行「倒入」。' };
      }

      const ingId = selectedIngredientId;
      selectedIngredientId = null;
      const order = questData.correctOrder || ['silver_dew', 'grey_moss', 'moon_salt'];
      const bottle = bench.userData.bottles[ingId];
      if (bottle) {
        activePour = {
          bottle: bottle,
          elapsed: 0,
          duration: 0.58,
          homePos: bottle.userData.homePos.clone()
        };
      }

      const expected = order[brewStep];
      if (ingId === expected) {
        brewStep += 1;
        if (recipeBoard.userData.updateSteps) recipeBoard.userData.updateSteps(brewStep);

        if (brewStep === 1) {
          spawnParticles('silver_dew');
          rippleTimer = 2.6;
          coldMistTarget = 0.25;
          setLiquidReaction(1, 0x3b6787, 0xbfe6ff, 0x9cd8ff, 15);
          if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playLiquidRipple();
          return { ok: true, step: 1, message: '银露入锅，液面荡开一圈清亮波纹。请继续对照配方选瓶。' };
        }
        if (brewStep === 2) {
          spawnParticles('grey_moss');
          coldMistTarget = 0.35;
          setLiquidReaction(2, 0x265947, 0x57d68d, 0x4cc47e, 17);
          if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playPourPowder();
          return { ok: true, step: 2, message: '灰苔液缓缓沉降，液面铺开细密绿色纹路。请完成最后一步。' };
        }
        if (brewStep === 3) {
          spawnParticles('moon_salt');
          coldMistTarget = 0.1;
          setLiquidReaction(3, 0x215896, 0x7ac8ff, 0x7cc8ff, 24);
          runeRevealProgress = 0.08;
          runeReadyToInspect = true;
          wrongCountInRound = 0;
          if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playRuneReveal();
          const pool = lines.successPool || [lines.success];
          const winLine = pool[0];
          return {
            ok: true,
            step: 3,
            completed: true,
            potionCrafted: true,
            runeReady: true,
            professorLine: winLine,
            message: '月盐溶解，细小蓝色光点浮起——你得到了「显影药水」！任务更新：前往林中小屋。'
          };
        }
      }

      // One committed mismatch, one queued response. Clear only the failed recipe.
      wrongCountInRound++;
      const clip = order.includes(ingId) ? cfg.clips.order : cfg.clips.recipe;
      brewStep=0;
      recipeBoard.userData.updateSteps(0);
      spawnParticles('smoke');
      setLiquidReaction(4,0x4b2a54,0x7db348,0x9d74b0,14);
      window.HogwartsApp.Sound?.playPotionErr();
      queue.push({clip,cb});
      if (!scareState.active) startReaction();
      return {ok:false,scareTriggered:true,step:0,message:lines.retryPrompt};
    }

    function startReaction(){
      const {clip,cb}=queue.shift();
      Object.assign(scareState,{active:true,clip,close:0,dismissed:cameraMode!=='workbench',elapsed:0,impact:null,release:null,
        voiceEl:null,speechStarted:false,caption:false,onEnd:cb.onSpeechEnd,onReactionComplete:cb.onReactionComplete,
        onSpeechStart:cb.onSpeechStart,reducedMotion:cb.reducedMotion||cb.scareEnabled===false,
        shakeScale:cb.shakeIntensity??1,shakeOffsetY:0,initialYaw:headNode.rotation.y});
    }

    function inspectRunes() {
      if (!runeReadyToInspect) return false;
      runeInspected = true;
      const P = window.HogwartsApp.DATA.POTION_DATA;
      const isNew = window.HogwartsApp.State.setClue('potions', P.clueText);
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playChime();
      if (isNew) window.HogwartsApp.pulseHandbook('锅底秘文已记入入学手册！');
      return true;
    }

    const clamp=x=>Math.max(0,Math.min(1,x));
    function smooth(x){const u=clamp(x);return u*u*(3-2*u);}
    // Solve the two sleeve segments in the shoulder plane. Wrist stays horizontal.
    function strike(lean,weight,height){
      const dz=.425-.20*Math.sin(weight*Math.PI)-.41*Math.sin(lean)-.01*Math.cos(lean);
      const down=1+.41*Math.cos(lean)-.01*Math.sin(lean)-cfg.benchTopY-.0225-height;
      const bend=Math.acos(THREE.MathUtils.clamp((down*down+dz*dz-.32**2-.29**2)/(.64*.29),-1,1));
      const shoulder=-lean-Math.atan2(dz,down)+Math.atan2(.29*Math.sin(bend),.32+.29*Math.cos(bend));
      setRightArm(shoulder*weight,0,-bend*weight,(bend-shoulder-lean)*weight);
    }

    // Use a separate rendering camera. Navigation always owns the gameplay camera.
    const closeCamera = new THREE.PerspectiveCamera();
    const faceTarget = new THREE.Vector3(), closePosition = new THREE.Vector3();
    function closeUp(camera) {
      const w = scareState.close;
      if (!w || !scareState.active || cameraMode !== 'workbench') return camera;
      const portrait = camera.aspect < .85;
      const distance = Math.max(.39, .25 / camera.aspect);
      headNode.localToWorld(faceTarget.set(0, portrait ? .096 : .086, .09));
      headNode.localToWorld(closePosition.set(0, .128, distance));
      closeCamera.copy(camera);
      closeCamera.position.copy(closePosition);
      closeCamera.lookAt(faceTarget);
      closeCamera.quaternion.slerp(camera.quaternion, 1-w);
      closeCamera.position.lerp(camera.position, 1-w);
      closeCamera.fov = THREE.MathUtils.lerp(camera.fov, portrait ? 63 : 62, w);
      closeCamera.near = .025;
      closeCamera.updateProjectionMatrix();
      return closeCamera;
    }

    function react(dt,camera){
      const r=scareState, sound=window.HogwartsApp.Sound;
      const t=r.elapsed+=dt, speech=t-cfg.speechStart;
      let vis={jaw:0,lipPress:.6};
      if(speech>=0 && r.release===null){
        if(!r.speechStarted){
          r.speechStarted=true;
          r.voiceEl=sound?.playVoiceClip(r.clip.url);
        }
        const el=r.voiceEl;
        const failed=!el||el.error||el.playFailed||speech>3.5;
        const clock=failed?speech:el.currentTime;
        if(!r.caption && (failed||clock>0)){
          r.caption=true;
          r.onSpeechStart?.(r.clip.text,4000);
        }
        vis=sampleLipSync(r.clip.timeline,clock);
        r.lastSyllable=vis.syl;
        if(failed?speech>=1.55:el.ended){
          sound?.stopVoiceClip();
          r.onEnd?.();
          r.release=t;
        }
      }
      const a=r.release===null?0:t-r.release;
      const out=smooth((a-.72)/.48), hold=1-out;
      const lift=smooth(a/.38), hit=clamp((a-.38)/.14);
      // Sudden approach, brief overshoot, then clear the shot before contact.
      const rush=smooth((t-.13)/.215);
      r.close=r.reducedMotion || r.dismissed ? 0 : rush*(1-smooth(a/.32));
      const lunge=r.close*(.13+.095*(1-smooth((t-.345)/.22)));
      const lean=lunge+(r.reducedMotion ? .035 : .09)*smooth((t-.22)/.45)*hold+.045*hit*hold;
      const yaw=THREE.MathUtils.clamp(Math.atan2(camera.position.x-placement.x,camera.position.z-placement.z),-.85,.85);
      spineNode.position.y=1;
      spineNode.rotation.set(lean,yaw*.23*smooth((t-.24)/.36)*(1-lift),0);
      headNode.rotation.set(-lean*.8-lunge*.2+.11*(1-smooth(t/.32)),THREE.MathUtils.lerp(r.initialYaw,yaw,smooth((t-.12)/.36))-spineNode.rotation.y,0);
      applyFace({...vis,brow:.18+.56*smooth((t-.23)/.32)*hold,gazeX:(yaw-headNode.rotation.y)*.29,
        gazeY:.21*(1-smooth(t/.16))-.035,hairSwayX:.04*hit*hold});
      strike(lean,lift*hold,(r.reducedMotion ? .115 : .29)*(1-hit*hit)+.26*out);
      // The contact marker fires after the solved pose, before this frame renders.
      if(hit===1 && r.impact===null){
        r.impact=t;
        r.lastPalmContactAt=r.lastSlamSoundAt=r.lastShakeStartAt=t;
        bottleRattleTimer=.28;
        sound?.playTableSlam();sound?.playBottleRattle();
      }
      const u=r.impact===null?1:(t-r.impact)/.18;
      r.shakeOffsetY=r.reducedMotion||u>=1?0:-(isMobile ? .012 : .024)*r.shakeScale*Math.cos(10*u)*(1-u)**3;
      if(out===1){
        r.active=false;
        resetProfessorPose();
        if (queue.length) startReaction();
        else r.onReactionComplete?.();
      }
    }

    function update(dt, elapsed, camera, keys, reducedMotion, joyVec) {
      let promptItem = null;
      let approachLine = null;

      if (cauldron.userData.liquidUniforms) {
        cauldron.userData.liquidUniforms.uTime.value = elapsed;
      }

        if (cameraMode === 'explore') {
          const sprint = keys && (keys.ShiftLeft || keys.ShiftRight) ? 1.45 : 1.0;
          const speed = 2.9 * sprint;
          const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
          const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
          const moveVec = new THREE.Vector3();

          if (keys && (keys.KeyW || keys.ArrowUp)) moveVec.add(forward);
          if (keys && (keys.KeyS || keys.ArrowDown)) moveVec.sub(forward);
          if (keys && (keys.KeyD || keys.ArrowRight)) moveVec.add(right);
          if (keys && (keys.KeyA || keys.ArrowLeft)) moveVec.sub(right);

          if (joyVec && (Math.abs(joyVec.x) > 0.04 || Math.abs(joyVec.y) > 0.04)) {
            moveVec.add(right.clone().multiplyScalar(joyVec.x));
            moveVec.add(forward.clone().multiplyScalar(-joyVec.y));
          }

          if (moveVec.lengthSq() > 0.001) {
            player.target = null;
            if (moveVec.length() > 1) moveVec.normalize();
            moveVec.multiplyScalar(speed * dt);
            const nx = player.pos.x + moveVec.x;
            const nz = player.pos.z + moveVec.z;
            if (canStandAt(nx, player.pos.z)) player.pos.x = nx;
            if (canStandAt(player.pos.x, nz)) player.pos.z = nz;
          } else if (player.target) {
            const toT = new THREE.Vector3(player.target.x - player.pos.x, 0, player.target.z - player.pos.z);
            const dist = toT.length();
            if (dist < 0.2) {
              player.target = null;
            } else {
              toT.normalize().multiplyScalar(Math.min(dist, speed * dt));
              const nx = player.pos.x + toT.x;
              const nz = player.pos.z + toT.z;
              let moved = false;
              if (canStandAt(nx, player.pos.z)) { player.pos.x = nx; moved = true; }
              if (canStandAt(player.pos.x, nz)) { player.pos.z = nz; moved = true; }
              if (!moved) player.target = null;
            }
          }

          // 轻量跳跃物理（Space 或手机跳跃键）
          if (player.pos.y > 1.65 || player.velY > 0) {
            player.velY -= 12.5 * dt;
            player.pos.y += player.velY * dt;
            if (player.pos.y <= 1.65) {
              player.pos.y = 1.65;
              player.velY = 0;
            }
          }

          camera.position.lerp(player.pos, Math.min(1, dt * 10));
          camera.rotation.order = 'YXZ';
          camera.rotation.y = player.yaw;
          camera.rotation.x = player.pitch;

          const distBench = Math.hypot(player.pos.x - 0, player.pos.z - 0.55);
          const distDoor = Math.hypot(player.pos.x - 0, player.pos.z - 4.15);
          const distProf = Math.hypot(player.pos.x - professorRig.position.x, player.pos.z - professorRig.position.z);
          if (distDoor < 1.35) {
            promptItem = { action: 'exit_corridor', label: '走出地窖门' };
          } else if (distProf < 2.25 && !scareState.active) {
            promptItem = { action: 'talk_professor', label: '与斯内普教授交谈' };
          } else if (distBench < 1.9) {
            promptItem = { action: 'enter_workbench', label: '靠近操作台配药' };
          }
        } else {
          const targetPos = isMobile ? new THREE.Vector3(-.62, 2.14, 1.38) : new THREE.Vector3(-.56, 2.12, 1.06);
          camera.position.lerp(targetPos, Math.min(1, dt * 6));
          camera.lookAt(isMobile ? -.55 : -.32, 1.49, -.42);
        }

      if(scareState.active) react(dt,camera);
      else {
        // 教授常态呼吸、随机眨眼与智能视线追踪（选瓶看瓶、倾倒看锅、靠近先转眼再转头）
        const refX = cameraMode === 'workbench' ? (selectedIngredientId ? -0.78 : 0) : player.pos.x;
        const refZ = cameraMode === 'workbench' ? (selectedIngredientId ? -0.26 : 1.05) : player.pos.z;
        const distToProf = Math.hypot(refX - professorRig.position.x, refZ - professorRig.position.z);

        let targetHeadYaw = 0;
        let targetGazeX = 0;
        if (distToProf <= (cfg.approachDistance || 4.5)) {
          const angleWorld = Math.atan2(refX - professorRig.position.x, refZ - professorRig.position.z);
          let rel = angleWorld - professorRig.rotation.y;
          while (rel > Math.PI) rel -= Math.PI * 2;
          while (rel < -Math.PI) rel += Math.PI * 2;
          targetHeadYaw = Math.max(-0.62, Math.min(0.62, rel));
          targetGazeX = Math.max(-0.30, Math.min(0.30, rel * 0.48));

          if (!hasGreetedPlayer) {
            hasGreetedPlayer = true;
            approachLine = lines.approach;
          }
        }

        // 眼睛先于头部转向：眼球快速锁定目标，头部再平滑跟进
        currentGazeX += (targetGazeX - currentGazeX) * Math.min(1, dt * 11.5);
        prevHeadYaw = currentHeadYaw;
        currentHeadYaw += (targetHeadYaw - currentHeadYaw) * Math.min(1, dt * 4.2);
        headNode.rotation.y = currentHeadYaw;
        const hairLagZ = (prevHeadYaw - currentHeadYaw) * 2.5;
        if (!reducedMotion) {
          spineNode.position.y = 1.0 + Math.sin(elapsed * 1.85) * 0.008;
        }

        blinkTimer -= dt;
        let blinkVal = 0;
        if (blinkTimer <= 0) {
          const bp = -blinkTimer / 0.14;
          if (bp >= 1) {
            blinkTimer = 3.0 + ((elapsed * 1.7) % 1.8);
          } else {
            blinkVal = Math.sin(bp * Math.PI);
          }
        }
        applyFace({ jaw: 0, lipPress: 0.2, brow: 0.18, blink: blinkVal, gazeX: currentGazeX+.038*Math.sin(elapsed*1.3), gazeY: activePour ? 0.18 : .025*Math.sin(elapsed*1.8), hairSwayZ: hairLagZ });
      }

      // 桌面药瓶受拍桌震动轻颤
      if (bottleRattleTimer > 0) {
        bottleRattleTimer = Math.max(0, bottleRattleTimer - dt);
        const bottles = bench.userData.bottles || {};
        const rattleAmp = (bottleRattleTimer / 0.28) * 0.012;
        Object.keys(bottles).forEach(function (id, idx) {
          const b = bottles[id];
          if (!b || (activePour && activePour.bottle === b)) return;
          if (bottleRattleTimer === 0) {
            b.position.copy(b.userData.homePos);
            b.rotation.set(0, 0, 0);
          } else {
            const ph = elapsed * 58 + idx * 1.7;
            b.position.x = b.userData.homePos.x + Math.sin(ph) * rattleAmp * 0.5;
            b.position.y = b.userData.homePos.y + Math.abs(Math.cos(ph)) * rattleAmp;
            b.rotation.z = Math.sin(ph) * 0.06 * (bottleRattleTimer / 0.28);
          }
        });
      }

      // 选中药瓶微浮
      if (!activePour && selectedIngredientId && bench.userData.bottles[selectedIngredientId]) {
        const sb = bench.userData.bottles[selectedIngredientId];
        const bob = reducedMotion ? 0 : Math.sin(elapsed * 4.5) * 0.014;
        sb.position.y = sb.userData.homePos.y + 0.13 + bob;
      }

      // 药瓶倾倒弧线
      if (activePour) {
        activePour.elapsed += dt;
        const p = Math.min(1, activePour.elapsed / activePour.duration);
        const arc = Math.sin(p * Math.PI);
        const pourTarget = new THREE.Vector3(0.05, 1.92, -0.35);
        activePour.bottle.position.lerpVectors(activePour.homePos, pourTarget, arc);
        activePour.bottle.rotation.z = arc * (activePour.homePos.x < 0 ? -1.25 : 1.25);
        if (p >= 1) {
          activePour.bottle.position.copy(activePour.homePos);
          activePour.bottle.rotation.set(0, 0, 0);
          activePour = null;
        }
      }

      // 冷雾 / 波纹 / 秘文 / 粒子
      const cm = cauldron.userData.coldMistMat;
      cm.opacity += (coldMistTarget - cm.opacity) * Math.min(1, dt * 2.5);
      cauldron.userData.coldMist.position.y = 0.68 - cm.opacity * 0.12;

      if (rippleTimer > 0) {
        rippleTimer = Math.max(0, rippleTimer - dt);
        cauldron.userData.rippleRings.forEach(function (ring, idx) {
          const cycle = ((elapsed * 0.9 + idx * 0.33) % 1);
          const scale = 0.8 + cycle * 4.2;
          ring.scale.set(scale, scale, 1);
          ring.material.opacity = (1 - cycle) * 0.88 * Math.min(1, rippleTimer);
        });
      } else {
        cauldron.userData.rippleRings.forEach(function (r) { r.material.opacity = 0; });
      }

      if (runeReadyToInspect && runeRevealProgress < 1) {
        runeRevealProgress = Math.min(1, runeRevealProgress + dt * (reducedMotion ? 1.5 : 0.45));
        cauldron.userData.runeMat.opacity = runeRevealProgress * 0.94;
        const s = 0.72 + runeRevealProgress * 0.28;
        cauldron.userData.runePlane.scale.set(s, s, 1);
      }

      const posAttr = pGeo.attributes.position;
      let anyAlive = false;
      for (let i = 0; i < pCount; i++) {
        const v = pVelocities[i];
        if (v.life > 0) {
          v.life -= dt;
          posAttr.setXYZ(i, posAttr.getX(i) + v.vx * dt, posAttr.getY(i) + v.vy * dt, posAttr.getZ(i) + v.vz * dt);
          anyAlive = true;
        } else {
          posAttr.setY(i, -10);
        }
      }
      if (anyAlive) posAttr.needsUpdate = true;

      // 多光源非同步自然摇曳
      if (!reducedMotion) {
        sconceLeft.intensity = 18.5 + Math.sin(elapsed * 3.1) * 1.4 + Math.cos(elapsed * 7.3) * 0.6;
        sconceRight.intensity = 18.5 + Math.cos(elapsed * 2.6 + 1.1) * 1.4 + Math.sin(elapsed * 6.4) * 0.6;
        fireplaceLight.intensity = 25.0 + Math.sin(elapsed * 5.2) * 2.8 + Math.sin(elapsed * 11.3) * 1.2;
      }

      return {
        promptItem: promptItem,
        approachLine: approachLine,
        view: closeUp(camera),
        shake: scareState.shakeOffsetY,
        scareActive: scareState.active,
        scareDebug: {
          palmContactAt: scareState.lastPalmContactAt,
          slamSoundAt: scareState.lastSlamSoundAt,
          shakeStartAt: scareState.lastShakeStartAt,
          shakeOffsetY: scareState.shakeOffsetY,
          syllable: scareState.lastSyllable,
          glbLoaded: glbLoaded
        }
      };
    }

    syncFromSavedState();

    return {
      scene: scene,
      bench: bench,
      cauldron: cauldron,
      markLabNoteSplashed: function () { labSplashMat.opacity = 0.72; },
      walkableMeshes: walkableMeshes,
      player: player,
      jump: function () {
        if (cameraMode === 'explore' && player.pos.y <= 1.66) {
          player.velY = 4.2;
        }
      },
      setMoveTarget: function (pt) {

        const clampedX = Math.max(-3.95, Math.min(3.95, pt.x));
        const clampedZ = Math.max(-3.65, Math.min(4.18, pt.z));
        if (canStandAt(clampedX, clampedZ)) {
          player.target = new THREE.Vector3(clampedX, 1.65, clampedZ);
        }
      },
      resetEntryPosition: function () {
        cancelScare();
        player.pos.set(0, 1.65, 3.35);
        player.yaw = 0;
        player.pitch = -0.05;
        player.velY = 0;
        player.target = null;
        hasGreetedPlayer = false;
      },
      setCameraMode: function (m) {
        if(m!=="workbench") selectedIngredientId=null;
        if (m !== "workbench") scareState.dismissed=true;
        cameraMode = m === 'workbench' ? 'workbench' : 'explore';
        player.target = null;
      },
      getCameraMode: function () { return cameraMode; },
      adjustExploreLook: function (dyaw, dpitch) {

        player.yaw += dyaw;
        player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch + dpitch));
      },
      setColliderDebugVisible: function (flag) {
        colliderDebugGroup.visible = Boolean(flag);
      },
      getModelDiagnostics: function () {
        return {
          configuredPath: cfg.modelUrl || 'none',
          glbProbeState: glbProbeState,
          glbLoaded: glbLoaded,
          activeRig: 'procedural_sculpted_65x74_rig',
          summary: '当前渲染：连续曲面雕塑教授骨架 (65×74 头部+26束长发+口型绑定) | GLB 探测(' + (cfg.modelUrl || '无') + ')：' + glbProbeState
        };
      },
      setAmbientBoost: function (mult) {
        const m = Math.max(0.6, Math.min(1.8, Number(mult) || 1.0));
        hemi.intensity = 1.25 * m;
        ambient.intensity = 0.45 * m;
      },
      selectIngredient: selectIngredient,
      pourSelected: pourSelected,
      cancelScare: cancelScare,
      inspectRunes: inspectRunes,
      resetBrewing(){ cancelScare(); resetBrewing(); wrongCountInRound=0; },
      canStandAt: canStandAt,
      getBrewStatus: function () {
        return {
          step: brewStep,
          selectedId: selectedIngredientId,
          runeReady: runeReadyToInspect,
          runeInspected: runeInspected,
          scareActive: scareState.active,
          pouring: !!activePour, queued: queue.length, wrongCountInRound: wrongCountInRound,
          glbLoaded: glbLoaded
        };
      },
      update: update
    };
  }

  window.HogwartsApp.ScenePotions = {
    create: createPotionsScene,
    sampleLipSync: sampleLipSync
  };
})();
