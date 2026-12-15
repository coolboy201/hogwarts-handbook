/* ============================================================
   js/three/sceneLibrary.js — UW Seattle Suzzallo & Allen Libraries 正式 3D 图书馆场景
   直接加载 assets/models/UW_Libraries_Web.glb，保留 Suzzallo 正立面、三楼阅览室、
   宏伟楼梯厅、Allen 拱廊与 Allen North 一层公共大厅，提供完整碰撞体、交互与原图书馆任务迁移
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  function makeProceduralTexture(THREE, kind) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (kind === 'oak') {
      ctx.fillStyle = '#6d4121';
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? 'rgba(42,22,10,0.22)' : 'rgba(148,96,52,0.14)';
        ctx.fillRect(0, y, 256, 2);
      }
    } else if (kind === 'sandstone') {
      ctx.fillStyle = '#b4a186';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(72,62,48,0.24)';
      ctx.lineWidth = 2;
      for (let r = 0; r < 8; r++) {
        const y = r * 32;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
        const off = (r % 2) * 32;
        for (let c = 0; c < 5; c++) {
          ctx.beginPath(); ctx.moveTo(c * 64 + off, y); ctx.lineTo(c * 64 + off, y + 32); ctx.stroke();
        }
      }
    } else if (kind === 'brick') {
      ctx.fillStyle = '#6f3222';
      ctx.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 16; r++) {
        const y = r * 16;
        const off = (r % 2) * 16;
        for (let c = -1; c < 9; c++) {
          ctx.fillStyle = ((r + c) % 3 === 0) ? '#5a2519' : (((r + c) % 2 === 0) ? '#7d3a27' : '#682e1f');
          ctx.fillRect(c * 32 + off + 1, y + 1, 30, 14);
        }
      }
    } else if (kind === 'books') {
      const palette = ['#6a221d', '#1f3b58', '#2a4a33', '#7a5824', '#4d3048', '#5e3b22'];
      let x = 0;
      let idx = 0;
      while (x < 256) {
        const w = 10 + ((idx * 7) % 10);
        ctx.fillStyle = palette[idx % palette.length];
        ctx.fillRect(x, 0, w - 1, 256);
        ctx.fillStyle = 'rgba(220,185,110,0.45)';
        ctx.fillRect(x + 1, 28, w - 3, 6);
        ctx.fillRect(x + 1, 210, w - 3, 5);
        x += w;
        idx++;
      }
    } else {
      return null;
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  function enhanceUWMaterials(THREE, rootObj) {
    const texOak = makeProceduralTexture(THREE, 'oak');
    const texStone = makeProceduralTexture(THREE, 'sandstone');
    const texBrick = makeProceduralTexture(THREE, 'brick');
    const texBooks = makeProceduralTexture(THREE, 'books');

    // Blender 程序化节点材质在 GLB 导出时不含 baseColorFactor，这里按原材质名还原真实色相与质感
    const overrides = {
      Mat_Suzzallo_Brick:       { color: 0x763726, roughness: 0.84, metalness: 0.04, map: texBrick },
      Mat_Suzzallo_Sandstone:   { color: 0xb7a589, roughness: 0.78, metalness: 0.04, map: texStone },
      Mat_Suzzallo_Roof_Slate:  { color: 0x456b5d, roughness: 0.62, metalness: 0.16 },
      Mat_Red_Square_Brick:     { color: 0x72392d, roughness: 0.72, metalness: 0.04, map: texBrick },
      Mat_ReadingRoom_Oak:      { color: 0x7b4a25, roughness: 0.38, metalness: 0.05, map: texOak },
      Mat_Book_Spines:          { color: 0x784431, roughness: 0.66, metalness: 0.05, map: texBooks },
      Mat_Painted_Globe:        { color: 0x4f8384, roughness: 0.34, metalness: 0.12 },
      Mat_Allen_Brick:          { color: 0x924d38, roughness: 0.78, metalness: 0.04, map: texBrick },
      Mat_Leaded_Glass:         { color: 0xd0deec, roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.56, depthWrite: false, emissive: 0x8ea9c6, emissiveIntensity: 0.52 },
      Mat_Allen_Curtain_Glass:  { color: 0xcbe4f0, roughness: 0.06, metalness: 0.08, transparent: true, opacity: 0.24, depthWrite: false },
      Mat_Warm_Lamp_Glow:       { color: 0xffe0a0, roughness: 0.22, metalness: 0.0, emissive: 0xffc86d, emissiveIntensity: 1.55 },
      Mat_ReadingRoom_Floor:    { color: 0x4b5c69, roughness: 0.86, metalness: 0.04 },
      Mat_ReadingRoom_Vault_Timber: { color: 0x4b2f1d, roughness: 0.58, metalness: 0.05 },
      Mat_ReadingRoom_Gold_Gilt:    { color: 0xd4a446, roughness: 0.30, metalness: 0.78 }
    };

    const visited = new Set();
    rootObj.traverse(function (child) {
      if (!child.isMesh || !child.material) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach(function (mat) {
        if (!mat || visited.has(mat)) return;
        visited.add(mat);
        const spec = overrides[mat.name];
        if (!spec) return;
        if (typeof spec.color === 'number') mat.color.setHex(spec.color);
        if (typeof spec.roughness === 'number') mat.roughness = spec.roughness;
        if (typeof spec.metalness === 'number') mat.metalness = spec.metalness;
        if (spec.map && !mat.map) mat.map = spec.map;
        if (typeof spec.transparent === 'boolean') mat.transparent = spec.transparent;
        if (typeof spec.opacity === 'number') mat.opacity = spec.opacity;
        if (typeof spec.depthWrite === 'boolean') mat.depthWrite = spec.depthWrite;
        if (typeof spec.emissive === 'number' && mat.emissive) mat.emissive.setHex(spec.emissive);
        if (typeof spec.emissiveIntensity === 'number') mat.emissiveIntensity = spec.emissiveIntensity;
        mat.needsUpdate = true;
      });
    });
  }

  function openSuzzalloArchitecture(THREE, scene, modelRoot) {
    // The exported GLB has solid boxes where the doorway and stairwell should be.
    function replaceBox(meshName, firstTriangle, sections) {
      const group = modelRoot.getObjectByName(meshName);
      const mesh = group && group.children[0];
      if (!mesh || !mesh.isMesh || !mesh.geometry.index) return;
      const geometry = mesh.geometry.clone();
      const indices = Array.from(geometry.index.array);
      indices.splice(firstTriangle * 3, 12 * 3);
      geometry.setIndex(indices);
      mesh.geometry = geometry;

      sections.forEach(function (section) {
        const [x0, x1, y0, y1, z0, z1] = section;
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0),
          mesh.material
        );
        box.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
        box.receiveShadow = true;
        scene.add(box);
      });
    }

    // Open the center bay in the exterior recess, leaving the original pointed arch in place.
    replaceBox('Suzzallo_West_Facade_Stone_Mesh', 3276, [
      [-0.215, 0.525, 1.60, 7.20, -3.23, -1.64],
      [-0.215, 0.525, 1.60, 7.20, 1.64, 3.23],
      [-0.215, 0.525, 4.86, 7.20, -1.64, 1.64]
    ]);
    replaceBox('Suzzallo_MainWing_Shell_Stone_Mesh', 24, [
      [17.05, 18.15, 0, 25.4, -39.6, -1.64],
      [17.05, 18.15, 0, 25.4, 1.64, 39.6],
      [17.05, 18.15, 9.04, 12.32, -1.64, -1.58],
      [17.05, 18.15, 9.04, 12.32, 1.58, 1.64],
      [17.05, 18.15, 0, 1.60, -1.64, 1.64],
      [17.05, 18.15, 4.86, 9.04, -1.64, 1.64],
      [17.05, 18.15, 12.32, 25.4, -1.64, 1.64]
    ]);
    replaceBox('Conn_GrandStairHall_Shell_Mesh', 12, [
      [18.1, 20.0, 8.8, 9.2, -11, 11],
      [20.0, 22.8, 8.8, 9.2, -3.5, 3.5],
      [16.95, 18.1, 9.04, 9.2, -1.58, 1.58]
    ]);
  }

  function makeWestDoor(THREE, x, oak, stone, hardware, registerDoor, prefix) {
    const door = new THREE.Group();
    door.position.set(x, 1.60, 0);

    function piece(parent, material, width, height, depth, x, y, z) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }

    [-1, 1].forEach(function (side) {
      piece(door, stone, 0.46, 3.25, 0.22, 0, 1.625, side * 1.65);
      const hinge = new THREE.Group();
      hinge.position.z = side * 1.56;
      door.add(hinge);
      const center = -side * 0.77;
      piece(hinge, oak, 0.16, 3.10, 1.54, 0, 1.57, center);

      [-1, 1].forEach(function (face) {
        [0.25, 1.55, 2.95].forEach(function (height) {
          piece(hinge, oak, 0.045, 0.13, 1.47, face * 0.09, height, center);
        });
        [0.13, 1.40].forEach(function (offset) {
          piece(hinge, oak, 0.045, 2.64, 0.11, face * 0.09, 1.59, -side * offset);
        });
        [0.65, 2.47].forEach(function (height) {
          piece(hinge, hardware, 0.035, 0.075, 0.56, face * 0.10, height, -side * 0.32);
        });
        const pull = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.017, 8, 16), hardware);
        pull.rotation.y = Math.PI / 2;
        pull.position.set(face * 0.12, 1.37, -side * 1.28);
        hinge.add(pull);
      });

      registerDoor(prefix + (side === -1 ? '_L' : '_R'), hinge);
    });
    piece(door, stone, 0.46, 0.22, 3.52, 0, 3.22, 0);
    piece(door, stone, 0.60, 0.10, 3.48, 0, -0.05, 0);
    return door;
  }

  function createLibrarySceneFromGLB(THREE, glbResult, textures, options) {
    const isMobile = Boolean(options && options.isMobile);
    const quality = (options && options.quality) || (isMobile ? 'low' : 'high');
    const lowSpec = quality === 'low' || isMobile;

    const scene = new THREE.Scene();
    // 西雅图清朗午后微带学院暮蓝的天空与柔和远景雾
    scene.background = new THREE.Color(0x88a2bd);
    scene.fog = new THREE.FogExp2(0x8ea6be, lowSpec ? 0.0042 : 0.0034);
    if (options && options.envMap) scene.environment = options.envMap;

    // 1. 室外自然天光 + 室内阅览室与 Allen 大厅分层布光
    const hemi = new THREE.HemisphereLight(0xcde2f8, 0x76624d, 1.05);
    scene.add(hemi);

    const amb = new THREE.AmbientLight(0xf3eee6, 0.36);
    scene.add(amb);

    const sunDir = new THREE.DirectionalLight(0xfff1d6, 1.38);
    sunDir.position.set(-48, 42, 24);
    scene.add(sunDir);

    // Suzzallo 三楼阅览室暖色吊灯补光（兼顾橡木长桌与穹顶镀金拱肋曝光）
    const rrLightZs = lowSpec ? [-20, 0, 20] : [-28, -10, 10, 28];
    rrLightZs.forEach(function (lz) {
      const l = new THREE.PointLight(0xffcf84, 34, 28, 1.5);
      l.position.set(9.07, 16.4, lz);
      scene.add(l);
    });
    // 阅览室拱顶柔光上照
    const rrVaultFill = new THREE.PointLight(0xffdca0, 26, 48, 1.3);
    rrVaultFill.position.set(9.07, 23.2, 0);
    scene.add(rrVaultFill);

    // 宏伟楼梯厅暖石光
    const stairHallLight = new THREE.PointLight(0xffe0ad, 28, 24, 1.5);
    stairHallLight.position.set(24.5, 13.8, 0);
    scene.add(stairHallLight);

    // Allen North 一层公共大厅画廊筒灯（清晰照亮圆形咨询台、展柜与 40 只乌鸦装置）
    const allenLightA = new THREE.PointLight(0xfff4e2, 30, 22, 1.5);
    allenLightA.position.set(64.5, 6.8, -13.5);
    scene.add(allenLightA);
    const allenLightB = new THREE.PointLight(0xfff4e2, 26, 22, 1.5);
    allenLightB.position.set(71.5, 6.8, -19.0);
    scene.add(allenLightB);

    // 2. 挂载 UW_Libraries_Web.glb 完整建筑模型并增强材质
    const modelRoot = glbResult && glbResult.scene ? glbResult.scene : new THREE.Group();
    modelRoot.name = 'UW_Suzzallo_Allen_Root';
    enhanceUWMaterials(THREE, modelRoot);
    scene.add(modelRoot);
    openSuzzalloArchitecture(THREE, scene, modelRoot);

    // 收集可交互门节点用于开门平滑摆动动画
    const interactiveDoors = {};
    function registerDoor(name, obj) {
      interactiveDoors[name] = { obj, baseRotY: obj.rotation.y, openTarget: 0, openProgress: 0 };
    }
    const westExterior = 'Suzzallo_West_Entrance_Door_Center';
    const westInterior = 'Suzzallo_Hall_West_Door';
    ['_L', '_R'].forEach(function (side) {
      const leaf = modelRoot.getObjectByName(westExterior + side);
      if (leaf) leaf.removeFromParent();
    });
    modelRoot.traverse(function (obj) {
      if (obj.userData.gltfExtras?.interaction_type === 'door') registerDoor(obj.name, obj);
    });
    const doorOak = new THREE.MeshStandardMaterial({
      color: 0x8a6040, map: makeProceduralTexture(THREE, 'oak'), roughness: 0.83
    });
    const doorStone = new THREE.MeshStandardMaterial({
      color: 0xc4ac87, map: makeProceduralTexture(THREE, 'sandstone'), roughness: 0.87
    });
    const doorIron = new THREE.MeshStandardMaterial({ color: 0x625344, roughness: 0.49, metalness: 0.55 });
    const outdoorDoor = makeWestDoor(THREE, 0.25, doorOak, doorStone, doorIron, registerDoor, westExterior);
    const hallDoor = makeWestDoor(THREE, 17.9, doorOak, doorStone, doorIron, registerDoor, westInterior);
    outdoorDoor.name = westExterior;
    hallDoor.name = westInterior;
    scene.add(outdoorDoor, hallDoor);

    // Paired E portals. Keep the leaves closed against the solid building shells.
    const returnZ = -19.65;
    function passageDoor(name, x, y, z, facing, title) {
      const entry = makeWestDoor(THREE, x, doorOak, doorStone, doorIron, registerDoor, name);
      entry.name = name;
      entry.position.set(x, y, z);
      scene.add(entry);
      if (typeof document === 'undefined') return;
      const canvas = document.createElement('canvas');
      canvas.width = 768;
      canvas.height = 144;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#182b2b';
      ctx.fillRect(0, 0, 768, 144);
      ctx.strokeStyle = ctx.fillStyle = '#ffdf9c';
      ctx.lineWidth = 5;
      ctx.strokeRect(6, 6, 756, 132);
      ctx.textAlign = 'center';
      ctx.font = 'bold 65px Georgia, serif';
      ctx.fillText(title, 384, 94, 710);
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 0.48),
        new THREE.MeshBasicMaterial({ map, toneMapped: false }));
      sign.rotation.y = facing * Math.PI / 2;
      sign.position.set(facing * 0.25, 3.21, 0);
      entry.add(sign);
    }
    passageDoor('ToAllen', 32.82, 1.60, 0, -1, 'ALLEN NORTH');
    passageDoor('ToSuzzallo', 57.32, 0.12, returnZ, 1, 'SUZZALLO');

    // 3. 场景内功能性引导物：
    // (a) Red Square 城堡返回传送拱门标志（x=-15.2, z=0，面向东，落地在 x=-11.5 时位于身后，不会误触发）
    const portalGroup = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({
      map: (textures && textures.worn_brass) || null,
      color: 0xd9b363,
      roughness: 0.28,
      metalness: 0.85
    });
    const portalRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 10, 28, Math.PI), brassMat);
    portalRing.position.set(0, 1.45, 0);
    portalRing.rotation.y = Math.PI / 2;
    portalGroup.add(portalRing);
    [-1.15, 1.15].forEach(function (pz) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.45, 10), brassMat);
      post.position.set(0, 0.725, pz);
      portalGroup.add(post);
    });
    const portalGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.5),
      new THREE.MeshBasicMaterial({ color: 0xffd584, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
    );
    portalGlow.position.set(0, 1.3, 0);
    portalGlow.rotation.y = Math.PI / 2;
    portalGroup.add(portalGlow);
    if (window.HogwartsApp.Models && window.HogwartsApp.Models.createSignPlaque) {
      const backSign = window.HogwartsApp.Models.createSignPlaque(THREE, '返回霍格沃茨主走廊', '按 E 离开图书馆', '#e6c274');
      backSign.position.set(0.12, 2.85, 0);
      backSign.rotation.y = Math.PI / 2;
      portalGroup.add(backSign);
    }
    portalGroup.position.set(-15.5, 0.0, 0.0);
    scene.add(portalGroup);

    // (b) 迁移原图书馆核心任务道具：摊开在 Suzzallo 三楼阅览室长桌上的《1987年旧巡查日志》
    const logGroup = new THREE.Group();
    const bookCoverMat = new THREE.MeshStandardMaterial({ color: 0x4d2318, roughness: 0.65 });
    const pageMat = new THREE.MeshStandardMaterial({ color: 0xf4e8cb, roughness: 0.85, emissive: 0x5c441e, emissiveIntensity: 0.25 });
    const bookBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.38), bookCoverMat);
    logGroup.add(bookBase);
    const pageL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.03, 0.34), pageMat);
    pageL.position.set(-0.13, 0.025, 0);
    pageL.rotation.z = 0.05;
    logGroup.add(pageL);
    const pageR = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.03, 0.34), pageMat);
    pageR.position.set(0.13, 0.025, 0);
    pageR.rotation.z = -0.05;
    logGroup.add(pageR);
    const logHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.40, 24),
      new THREE.MeshBasicMaterial({ color: 0xf3cc76, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    logHalo.rotation.x = -Math.PI / 2;
    logHalo.position.y = 0.05;
    logGroup.add(logHalo);
    // 放置在三楼阅览室东侧中央通道旁第一张长桌西端（桌面 y = 9.20 + 0.77 = 9.97）
    logGroup.position.set(11.15, 9.98, 2.40);
    scene.add(logGroup);

    // 点击地面行走反馈光环
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.34, 24),
      new THREE.MeshBasicMaterial({ color: 0xe6c684, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.y = 0.05;
    scene.add(targetRing);

    // 4. 简化碰撞系统与多层楼板标高（严格对齐 UW_Libraries_Web.glb 实测坐标）
    const readingTableBoxes = [];
    for (let r = 0; r < 14; r++) {
      const tz = -31.2 + r * 4.80;
      // 西列与东列橡木阅览桌（含内收椅背缓冲，保留中央 3.1m 主通道与 1.4m 两侧书架走道、2.8m 桌间横道）
      readingTableBoxes.push({ minX: 3.15, maxX: 7.48, minZ: tz - 0.96, maxZ: tz + 0.96, y: 9.20, h: 1.30 });
      readingTableBoxes.push({ minX: 10.66, maxX: 14.98, minZ: tz - 0.96, maxZ: tz + 0.96, y: 9.20, h: 1.30 });
    }

    const allenSolidBoxes = [
      // 3 座玻璃展柜
      { minX: 60.72, maxX: 61.68, minZ: -18.42, maxZ: -10.00, y: 0.12, h: 1.15 },
      // 雪松木“知识之桌”
      { minX: 63.52, maxX: 66.08, minZ: -11.88, maxZ: -10.52, y: 0.12, h: 0.92 },
      // 北墙公共检索电脑桌
      { minX: 59.95, maxX: 71.05, minZ: -22.38, maxZ: -21.22, y: 0.12, h: 1.25 }
    ];

    const allenColumns = [
      [59.0, -8.0], [65.0, -8.0], [71.0, -8.0],
      [59.0, -15.5], [65.0, -15.5], [71.0, -15.5],
      [59.0, -23.0], [65.0, -23.0], [71.0, -23.0]
    ];

    const stairHallBoxes = [
      // 三楼宏伟楼梯厅中央不丹巨书展柜
      { minX: 20.52, maxX: 22.48, minZ: -1.26, maxZ: 1.26, y: 9.20, h: 1.65 }
    ];

    // 开发模式（F3）碰撞体线框可视化组
    const colliderDebugGroup = new THREE.Group();
    colliderDebugGroup.visible = false;
    scene.add(colliderDebugGroup);

    function addDebugBox(minX, maxX, minZ, maxZ, y, h, colorHex) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(maxX - minX, h, maxZ - minZ),
        new THREE.MeshBasicMaterial({ color: colorHex, wireframe: true })
      );
      m.position.set((minX + maxX) * 0.5, y + h * 0.5, (minZ + maxZ) * 0.5);
      colliderDebugGroup.add(m);
    }
    readingTableBoxes.forEach(function (b) { addDebugBox(b.minX, b.maxX, b.minZ, b.maxZ, b.y, b.h, 0xff6b6b); });
    allenSolidBoxes.forEach(function (b) { addDebugBox(b.minX, b.maxX, b.minZ, b.maxZ, b.y, b.h, 0xff6b6b); });
    stairHallBoxes.forEach(function (b) { addDebugBox(b.minX, b.maxX, b.minZ, b.maxZ, b.y, b.h, 0xffc857); });
    // Allen 圆形咨询台碰撞线框
    const infoDeskDebug = new THREE.Mesh(
      new THREE.CylinderGeometry(2.42, 2.42, 1.15, 18),
      new THREE.MeshBasicMaterial({ color: 0xff6b6b, wireframe: true })
    );
    infoDeskDebug.position.set(68.2, 0.70, -16.5);
    colliderDebugGroup.add(infoDeskDebug);

    // ================= 6. 第一章《闭馆前的最后一页》场景布置与 NPC =================
    const oakDarkMat = new THREE.MeshStandardMaterial({ color: 0x472c1a, roughness: 0.72, metalness: 0.05 });
    const paperNoteMat = new THREE.MeshStandardMaterial({ color: 0xf3e7cb, roughness: 0.86, emissive: 0x4d3a1a, emissiveIntensity: 0.22 });

    // (a) 阅览室西侧中后段：虚掩漏出暖光的「抄写室」壁龛 + 旧桌 + 摊开的借阅册
    const scriptoriumGroup = new THREE.Group();
    scriptoriumGroup.position.set(1.38, 9.20, -14.4);
    const scrFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.75, 1.52), oakDarkMat);
    scrFrame.position.set(0.05, 1.375, 0);
    scriptoriumGroup.add(scrFrame);
    // 半掩门扇，留出一道漏暖光的门缝
    const scrDoor = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.55, 1.18), new THREE.MeshStandardMaterial({ color: 0x5c3921, roughness: 0.68 }));
    scrDoor.position.set(0.36, 1.28, -0.32);
    scrDoor.rotation.y = 0.42;
    scriptoriumGroup.add(scrDoor);
    // 门缝里漏出的暖琥珀色光幕与地面光带
    const scrLightSpill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 1.85),
      new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    scrLightSpill.rotation.x = -Math.PI / 2;
    scrLightSpill.position.set(0.95, 0.025, 0.12);
    scriptoriumGroup.add(scrLightSpill);
    const scrAmberLight = new THREE.PointLight(0xffb454, 15, 8.5, 1.7);
    scrAmberLight.position.set(0.55, 2.15, 0.15);
    scriptoriumGroup.add(scrAmberLight);
    // 门口旧抄写桌与摊开的借阅册
    const scrDesk = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 1.05), oakDarkMat);
    scrDesk.position.set(0.56, 0.39, 0.36);
    scriptoriumGroup.add(scrDesk);
    const scrRegister = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.50), paperNoteMat);
    scrRegister.position.set(0.58, 0.80, 0.36);
    scrRegister.rotation.y = 0.14;
    scriptoriumGroup.add(scrRegister);
    const scrLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.10, 0.18, 10), new THREE.MeshBasicMaterial({ color: 0xffe09a }));
    scrLamp.position.set(0.42, 0.88, 0.68);
    scriptoriumGroup.add(scrLamp);
    scene.add(scriptoriumGroup);

    // (b) 阅览室长桌远端：艾琳留下的座位便条 + 3D 艾琳 NPC（可与玩家并肩走一段）
    const savedSeatNote = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 0.18), paperNoteMat);
    savedSeatNote.position.set(10.82, 9.985, -26.4);
    savedSeatNote.rotation.y = -0.22;
    scene.add(savedSeatNote);

    const aileenState = {
      mesh: null,
      pos: new THREE.Vector3(9.48, 9.20, -25.4),
      yaw: 0.0,
      walking: false,
      walkProgress: 0,
      startZ: -25.4,
      endZ: -17.4
    };
    if (window.HogwartsApp.Models && window.HogwartsApp.Models.createAileenNPC) {
      aileenState.mesh = window.HogwartsApp.Models.createAileenNPC(THREE);
      aileenState.mesh.position.copy(aileenState.pos);
      scene.add(aileenState.mesh);
    }

    // (c) 阅览室北端观景位：自然拉出的一把橡木扶手椅（正对高大铅条花窗与穹顶中轴，无需交互）
    const scenicChair = new THREE.Group();
    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.50), oakDarkMat);
    chairSeat.position.y = 0.46;
    scenicChair.add(chairSeat);
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.58, 0.07), oakDarkMat);
    chairBack.position.set(0, 0.78, 0.22);
    scenicChair.add(chairBack);
    [[-0.22, -0.21], [0.22, -0.21], [-0.22, 0.21], [0.22, 0.21]].forEach(function (c) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.06), oakDarkMat);
      leg.position.set(c[0], 0.23, c[1]);
      scenicChair.add(leg);
    });
    scenicChair.position.set(9.07, 9.20, -33.6);
    scenicChair.rotation.y = 0.24;
    scene.add(scenicChair);

    // (d) 阅览室长桌尽头靠窗书架上的「缺了一页的旧书」
    const missingBookGroup = new THREE.Group();
    const missingBookMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.36, 0.075),
      new THREE.MeshStandardMaterial({ color: 0x6b2820, roughness: 0.58, emissive: 0x3b1a10, emissiveIntensity: 0.32 })
    );
    missingBookGroup.add(missingBookMesh);
    const bookRibbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.14, 0.015),
      new THREE.MeshBasicMaterial({ color: 0xe8c474 })
    );
    bookRibbon.position.set(0.14, -0.20, 0);
    missingBookGroup.add(bookRibbon);
    missingBookGroup.position.set(1.94, 10.38, -31.2);
    missingBookGroup.rotation.y = 0.16;
    scene.add(missingBookGroup);

    // (e) Allen North 一层公共大厅：旧目录柜（柜顶新擦过的灰痕 + 微微拉开的抽屉与露出的纸条）
    const catalogCabinet = new THREE.Group();
    catalogCabinet.position.set(58.45, 0.12, -11.5);
    const cabBody = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.38, 1.36), oakDarkMat);
    cabBody.position.y = 0.69;
    catalogCabinet.add(cabBody);
    // 柜顶刚擦过的一道清晰灰痕
    const dustBase = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 1.32),
      new THREE.MeshStandardMaterial({ color: 0x6f685f, roughness: 0.94, transparent: true, opacity: 0.55 })
    );
    dustBase.rotation.x = -Math.PI / 2;
    dustBase.position.set(0, 1.384, 0);
    catalogCabinet.add(dustBase);
    const wipedStreak = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x3f2414, roughness: 0.48 })
    );
    wipedStreak.rotation.x = -Math.PI / 2;
    wipedStreak.position.set(0.06, 1.387, -0.10);
    wipedStreak.rotation.z = 0.18;
    catalogCabinet.add(wipedStreak);
    // 多格小抽屉与黄铜拉手（其中一格微微拉开并露出艾琳留下的便条）
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        const isOpenDrawer = (r === 2 && c === 1);
        const pullX = isOpenDrawer ? 0.22 : 0.0;
        const dr = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.36), new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.70 }));
        dr.position.set(0.36 + pullX, 0.34 + r * 0.28, -0.42 + c * 0.42);
        catalogCabinet.add(dr);
        const pull = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.10), brassMat);
        pull.position.set(0.43 + pullX, 0.34 + r * 0.28, -0.42 + c * 0.42);
        catalogCabinet.add(pull);
        if (isOpenDrawer) {
          const noteSlip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.01, 0.22), paperNoteMat);
          noteSlip.position.set(0.39 + pullX, 0.46 + r * 0.28, -0.42 + c * 0.42);
          noteSlip.rotation.y = 0.18;
          catalogCabinet.add(noteSlip);
        }
      }
    }
    scene.add(catalogCabinet);

    // (f) Allen North 一层圆形咨询台：图书管理员维尔（Will）NPC
    let willMesh = null;
    if (window.HogwartsApp.Models && window.HogwartsApp.Models.createWillNPC) {
      willMesh = window.HogwartsApp.Models.createWillNPC(THREE);
      willMesh.position.set(65.08, 0.12, -16.1);
      willMesh.rotation.y = -Math.PI * 0.62;
      scene.add(willMesh);
    }

    // 简化不可见步行面用于桌面/触屏点击地面移动的射线检测
    const walkableMeshes = [];
    const clickFloorMat = new THREE.MeshBasicMaterial({ visible: false });
    function addWalkablePlane(cx, cy, cz, w, d) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), clickFloorMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(cx, cy + 0.02, cz);
      m.userData.walkable = true;
      scene.add(m);
      walkableMeshes.push(m);
    }
    addWalkablePlane(-25, 0.0, 0, 44, 74);       // Red Square
    addWalkablePlane(9.07, 9.20, 0, 15.0, 75.5); // Suzzallo Reading Room
    addWalkablePlane(25.8, 1.60, 0, 14.5, 20.8); // Grand Stair Hall F1
    addWalkablePlane(19.05, 9.20, 0, 1.9, 20.8);  // Grand Stair Hall F3
    addWalkablePlane(76.0, 0.0, 0, 50.0, 12.6);  // Allen Covered Arcade
    addWalkablePlane(67.0, 0.12, -15.5, 19.2, 17.4); // Allen North Lobby

    // 当前楼层状态（防止楼梯多层重叠区域瞬间跳层）
    const player = {
      pos: new THREE.Vector3(-11.5, 0.0, 0.0),
      yaw: -Math.PI / 2, // 面向东 (+X)，正对 Suzzallo 哥特西立面与三组拱门
      pitch: 0.08,
      velY: 0,
      moveTarget: null,
      eyeHeight: 1.65
    };

    function onThirdFloorLanding(x, z) {
      return x <= 20.04 || (x <= 22.62 && Math.abs(z) <= 3.32);
    }

    function getFloorY(x, z, curY) {
      const refY = typeof curY === 'number' ? curY : player.pos.y;

      // 1. Suzzallo 三楼阅览室（室内主厅）
      if (x >= 1.15 && x <= 17.05 && z >= -38.1 && z <= 38.1 && refY >= 6.5) {
        return 9.20;
      }

      // 2. Suzzallo 宏伟楼梯厅（1F=1.60 <-> 中平台=5.40 <-> 3F=9.20 连续双跑折返楼梯）
      if (x >= 18.2 && x <= 33.4 && z >= -10.8 && z <= 10.8) {
        // 中间折返平台（x: 27.6..31.4, z: -7.5..7.5, y = 5.40）
        if (x >= 27.4 && x <= 31.5 && Math.abs(z) <= 7.5 && refY >= 3.2 && refY <= 7.4) {
          return 5.40;
        }
        // 上跑双侧折返楼梯（南北两跑 z = ±5.2, x: 27.6 -> 20.0 爬升 5.40 -> 9.20）
        if (x >= 19.8 && x <= 27.8 && Math.abs(z) >= 3.7 && Math.abs(z) <= 6.7 && refY >= 4.2) {
          const u = Math.max(0, Math.min(1, (27.6 - x) / 7.6));
          return 5.40 + u * 3.80;
        }
        // 三楼宏伟楼梯厅前廊（x: 18.2..26.8, y = 9.20）
        if (refY >= 7.5 && onThirdFloorLanding(x, z)) {
          return 9.20;
        }
        // 下跑中央大楼梯（z: -2.2..2.2, x: 20.0 -> 27.6 爬升 1.60 -> 5.40）
        if (x >= 19.8 && x <= 27.8 && Math.abs(z) <= 2.25 && refY <= 6.2) {
          const u = Math.max(0, Math.min(1, (x - 20.0) / 7.6));
          return 1.60 + u * 3.80;
        }
        // 一楼大厅地面
        return 1.60;
      }

      // 3. Allen North 一层公共大厅（y = 0.12）
      if (x >= 57.0 && x <= 77.0 && z >= -24.5 && z <= -6.45) {
        return 0.12;
      }

      // 4. Suzzallo 西立面入口十级大台阶（x: -4.6 -> -0.8 爬升 0.0 -> 1.60）与入口平台
      if (x >= -4.7 && x <= 0.3 && Math.abs(z) <= 9.6) {
        const u = Math.max(0, Math.min(1, (x - (-4.6)) / 3.8));
        return u * 1.60;
      }
      if (x >= -2.6 && x <= 0.3 && Math.abs(z) <= 38.0 && refY >= 0.9) {
        return 1.60;
      }

      // 5. Red Square 广场、环绕步行道与 Allen 挑高采光拱廊
      return 0.0;
    }

    function canStandAt(x, z, curY) {
      const r = 0.32;
      const refY = typeof curY === 'number' ? curY : player.pos.y;

      // A. Suzzallo 三楼阅览室内部（y = 9.20）
      if (refY >= 7.2 && x >= 1.65 && x <= 16.45 && z >= -37.55 && z <= 37.55) {
        // 避开 28 张长桌与椅背
        for (let i = 0; i < readingTableBoxes.length; i++) {
          const b = readingTableBoxes[i];
          if (x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r) return false;
        }
        return true;
      }

      // B. Suzzallo 宏伟楼梯厅（含一楼、折返楼梯、中平台、三楼前厅与防坠护栏）
      if (x >= 18.45 && x <= 33.15 && z >= -10.45 && z <= 10.45) {
        // 处于三楼高度时：仅允许站在三楼楼板（x <= 26.6）或南北上跑楼梯口，防止从挑空边缘坠落
        if (refY >= 7.6) {
          const onUpperFloor = onThirdFloorLanding(x, z);
          const onUpperStair = x <= 27.7 && Math.abs(z) >= 3.85 && Math.abs(z) <= 6.55;
          if (!onUpperFloor && !onUpperStair) return false;
          // 避开不丹巨书展柜
          for (let i = 0; i < stairHallBoxes.length; i++) {
            const b = stairHallBoxes[i];
            if (x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r) return false;
          }
          return true;
        }
        // 处于楼梯中段或中平台（3.3 .. 7.6）：严格约束在踏步与中平台栏杆范围内
        if (refY >= 3.3 && refY < 7.6) {
          const onMidLanding = x >= 27.4 && x <= 31.2 && Math.abs(z) <= 7.25;
          const onLowerStair = x >= 19.9 && x <= 27.7 && Math.abs(z) <= 2.05;
          const onUpperStair = x >= 19.9 && x <= 27.7 && Math.abs(z) >= 3.85 && Math.abs(z) <= 6.55;
          return onMidLanding || onLowerStair || onUpperStair;
        }
        // 一楼楼梯厅地面
        return x <= 32.28;
      }

      // C. Allen North 一层公共大厅（y = 0.12）
      if (x >= 57.35 && x <= 76.45 && z >= -23.95 && z <= -6.78) {
        if (x < 57.88 && Math.abs(z - returnZ) < 2.05) return false;
        // 圆形咨询台碰撞
        if (Math.hypot(x - 68.2, z - (-16.5)) < 2.42 + r) return false;
        // 3 座玻璃展柜、知识之桌与电脑桌
        for (let i = 0; i < allenSolidBoxes.length; i++) {
          const b = allenSolidBoxes[i];
          if (x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r) return false;
        }
        // 结构圆柱碰撞
        for (let i = 0; i < allenColumns.length; i++) {
          if (Math.hypot(x - allenColumns[i][0], z - allenColumns[i][1]) < 0.36 + r) return false;
        }
        return true;
      }

      // D. Allen North 南侧双开入口门洞通道（连接拱廊与 Allen 大厅，x: 61.7..64.3）
      if (x >= 61.65 && x <= 64.35 && z >= -7.1 && z <= -6.0) {
        return true;
      }

      // E. Allen 80英尺挑高采光拱廊（Covered Pedestrian Arcade）
      if (x >= 50.6 && x <= 101.5 && z >= -6.18 && z <= 6.18) {
        return true;
      }

      // F. Red Square 广场、Suzzallo 西入口台阶与环绕建筑外围通往 Allen 拱廊的室外通道
      if (x >= -46.0 && x <= -4.65 && z >= -44.2 && z <= 44.2) {
        return true;
      }
      // 西入口十级大台阶
      if (x >= -4.75 && x <= -0.15 && Math.abs(z) <= 9.25) {
        return true;
      }
      // 西立面抬高露台（仅当玩家已上台阶）
      if (refY >= 1.1 && x >= -2.45 && x <= -0.15 && Math.abs(z) <= 37.5) {
        return true;
      }
      // 绕行 Suzzallo 南/北外围广场直达 Allen 拱廊
      if (x >= -4.8 && x <= 57.2 && ((z >= -44.2 && z <= -40.2) || (z >= 40.2 && z <= 44.2))) {
        return true;
      }
      // Suzzallo 与 Allen 之间的南北户外广场连廊（x: 50.6..56.7）
      if (x >= 50.6 && x <= 56.7 && z >= -44.2 && z <= 44.2) {
        return true;
      }

      return false;
    }

    // 5. 场景交互点（进出各建筑分区、原图书馆旧巡查日志任务、展柜与返回霍格沃茨）
    const interactables = [
      {
        id: 'exit_redsquare_to_castle',
        pos: new THREE.Vector3(-15.5, 0.0, 0.0),
        radius: 2.8,
        yTol: 2.2,
        label: '返回霍格沃茨主走廊（E）',
        action: 'exit_to_corridor'
      },
      {
        id: 'suzzallo_west_portal_in',
        pos: new THREE.Vector3(-0.55, 1.60, 0.0),
        zone: 'red_square',
        radius: 2.65,
        yTol: 2.0,
        label: '推开 Suzzallo 正门 · 进入宏伟楼梯厅与三楼阅览室（E）',
        action: 'enter_suzzallo_hall'
      },
      {
        id: 'suzzallo_hall_to_redsquare',
        pos: new THREE.Vector3(18.55, 1.60, 0.0),
        zone: 'suzzallo_hall_lower',
        radius: 2.3,
        yTol: 1.8,
        label: '走出 Suzzallo 正门 · 返回 Red Square 广场（E）',
        action: 'exit_to_redsquare'
      },
      {
        id: 'suzzallo_hall_to_allen',
        pos: new THREE.Vector3(32.4, 1.60, 0.0),
        zone: 'suzzallo_hall_lower',
        radius: 2.8,
        yTol: 1.8,
        label: '穿过连廊 · 前往 Allen North 公共大厅（E）',
        action: 'cross_to_allen'
      },
      {
        id: 'suzzallo_3f_enter_rr',
        pos: new THREE.Vector3(18.7, 9.20, 0.0),
        zone: 'suzzallo_hall_upper',
        radius: 2.6,
        yTol: 1.8,
        label: '推开橡木双门 · 步入 Suzzallo 三楼阅览室（E）',
        action: 'enter_reading_room'
      },
      {
        id: 'rr_exit_to_hall',
        pos: new THREE.Vector3(16.2, 9.20, 0.0),
        zone: 'suzzallo_rr',
        radius: 2.6,
        yTol: 1.8,
        label: '走出阅览室 · 回到三楼宏伟楼梯厅（E）',
        action: 'exit_reading_room'
      },
      {
        id: 'rr_old_patrol_log',
        pos: new THREE.Vector3(10.2, 9.20, 2.40),
        radius: 2.6,
        yTol: 1.8,
        label: '翻阅长桌上的《1987年旧巡查日志》（E）',
        action: 'read_library_log'
      },
      {
        id: 'rr_scriptorium_register',
        pos: new THREE.Vector3(2.65, 9.20, -14.2),
        radius: 2.6,
        minY: 7.8,
        maxY: 11.2,
        label: '推开抄写室门缝 · 查看旧桌上的借阅册（E）',
        action: 'read_loan_register'
      },
      {
        id: 'rr_aileen_seat',
        pos: new THREE.Vector3(9.95, 9.20, -26.4),
        radius: 2.2,
        minY: 7.8,
        maxY: 11.2,
        label: '查看艾琳留在座位上的便条（E）',
        action: 'read_saved_seat'
      },
      {
        id: 'rr_talk_aileen',
        pos: aileenState.pos,
        radius: 2.6,
        minY: 7.8,
        maxY: 11.2,
        label: '与同学艾琳交谈（E）',
        action: 'talk_aileen_library'
      },
      {
        id: 'rr_missing_book',
        pos: new THREE.Vector3(2.55, 9.20, -31.2),
        radius: 2.5,
        minY: 7.8,
        maxY: 11.2,
        label: '取下靠窗书架上少了一页的旧书（E）',
        action: 'inspect_missing_book'
      },
      {
        id: 'bhutan_book_case',
        pos: new THREE.Vector3(21.5, 9.20, 0.0),
        radius: 2.7,
        yTol: 1.8,
        label: '端详三楼楼梯厅「不丹巨书」展柜（E）',
        action: 'inspect_bhutan_book'
      },
      {
        id: 'allen_west_to_suzzallo',
        pos: new THREE.Vector3(57.8, 0.12, returnZ),
        radius: 2.6,
        yTol: 1.8,
        label: '穿过连廊 · 返回 Suzzallo 宏伟楼梯厅（E）',
        action: 'cross_to_suzzallo'
      },
      {
        id: 'allen_q13_archive',
        pos: new THREE.Vector3(58.5, 1.1, -9.0),
        radius: 2.5,
        minY: -0.5,
        maxY: 2.5,
        label: '查阅 Allen 旧档案柜（大礼堂 1998 卷宗 · E）',
        action: 'inspect_allen_q13_archive'
      },
      {
        id: 'allen_catalog_cabinet',
        pos: new THREE.Vector3(59.45, 0.12, -11.5),
        radius: 2.5,
        minY: -0.6,
        maxY: 2.4,
        label: '查看 Allen 旧目录柜半拉开的抽屉（E）',
        action: 'inspect_catalog_cabinet'
      },
      {
        id: 'allen_talk_will',
        pos: new THREE.Vector3(64.22, 0.12, -16.1),
        radius: 3.1,
        minY: -0.6,
        maxY: 2.4,
        label: '在圆形咨询台与图书管理员维尔交谈（E）',
        action: 'talk_will_allen'
      },
      {
        id: 'allen_exit_to_castle',
        pos: new THREE.Vector3(75.6, 0.12, -15.5),
        radius: 2.6,
        yTol: 1.8,
        label: '经学院秘门返回霍格沃茨主走廊（E）',
        action: 'exit_to_corridor'
      }
    ];

    function swingDoorPair(prefix, openFlag) {
      Object.keys(interactiveDoors).forEach(function (name) {
        if (name.indexOf(prefix) === 0) {
          const d = interactiveDoors[name];
          d.openTarget = openFlag ? (name.endsWith('_L') || name.endsWith('_N') ? 1.15 : -1.15) : 0;
        }
      });
    }

    function teleportTo(x, y, z, yaw, pitch) {
      player.pos.set(x, y, z);
      player.yaw = yaw;
      player.pitch = typeof pitch === 'number' ? pitch : 0.04;
      player.velY = 0;
      player.moveTarget = null;
      targetRing.material.opacity = 0;
    }

    let westDoorOpenUntil = 0;
    let sceneTime = 0;

    function performTransition(action) {
      if (action === 'enter_suzzallo_hall' || action === 'exit_to_redsquare') {
        swingDoorPair(westExterior, true);
        swingDoorPair(westInterior, true);
        westDoorOpenUntil = sceneTime + 2.2;
      }
      if (action === 'enter_suzzallo_hall') {
        teleportTo(19.6, 1.60, 0.0, -Math.PI / 2, 0.10);
        return { label: 'Suzzallo 宏伟楼梯厅 · 一层' };
      }
      if (action === 'exit_to_redsquare') {
        teleportTo(-3.3, getFloorY(-3.3, 0.0, 1.60), 0.0, Math.PI / 2, 0.02);
        return { label: 'Red Square · Suzzallo 正立面' };
      }
      if (action === 'enter_reading_room') {
        swingDoorPair('RR_East_Entry_Door', true);
        teleportTo(15.85, 9.20, 0.0, Math.PI / 2, 0.02);
        return { label: 'Suzzallo 三楼阅览室' };
      }
      if (action === 'exit_reading_room') {
        swingDoorPair('RR_East_Entry_Door', true);
        teleportTo(19.4, 9.20, 0.0, -Math.PI / 2, 0.02);
        return { label: 'Suzzallo 宏伟楼梯厅 · 三层' };
      }
      if (action === 'cross_to_allen') {
        teleportTo(60.7, 0.12, returnZ, -Math.PI / 2, 0.06);
        return { label: 'Allen Library North · 一层公共大厅' };
      }
      if (action === 'cross_to_suzzallo') {
        teleportTo(30.6, 1.60, 0.0, Math.PI / 2, 0.04);
        return { label: 'Suzzallo 宏伟楼梯厅 · 一层' };
      }
      return null;
    }

    function startAileenWalk() {
      if (aileenState.walkProgress < 1) aileenState.walking = true;
    }

    // 开发模式检视机位（对应正立面、阅览室长轴、桌边 1.65m 近景与 Allen 大厅）
    let activeCameraPreset = null;
    let facePresetAngle = 0;
    const facePresetPosition = new THREE.Vector3();
    const facePresetLook = new THREE.Vector3();
    const CAMERA_PRESETS = {
      facade:       { pos: new THREE.Vector3(-42.0, 2.2, 1.5),   look: new THREE.Vector3(0.0, 12.5, 0.0) },
      reading_room: { pos: new THREE.Vector3(9.07, 11.35, 34.0), look: new THREE.Vector3(9.07, 15.8, -32.0) },
      reading_desk: { pos: new THREE.Vector3(7.8, 10.85, 6.2),   look: new THREE.Vector3(12.2, 10.4, 1.5) },
      door_1f_inside: { pos: new THREE.Vector3(21.4, 3.3, 0.15), look: new THREE.Vector3(17.9, 3.25, 0) },
      door_3f_rr: { pos: new THREE.Vector3(19.7, 10.85, 0.2), look: new THREE.Vector3(17.15, 10.85, 0) },
      allen_lobby:  { pos: new THREE.Vector3(61.8, 1.75, -8.4),  look: new THREE.Vector3(69.5, 3.1, -17.5) }
    };

    function setCameraPreset(name) {
      if (!name || name === 'free' || (!CAMERA_PRESETS[name] && name !== 'aileen_face' && name !== 'will_face')) {
        activeCameraPreset = null;
        return false;
      }
      facePresetAngle = activeCameraPreset === name ? (facePresetAngle + 1) % 3 : 0;
      activeCameraPreset = name;
      return true;
    }

    function resetEntryPosition() {
      activeCameraPreset = null;
      // 进门落地在 Red Square 平整红砖广场，正对 Suzzallo 哥特西立面与大门，身后为霍格沃茨返程拱门
      teleportTo(-11.5, 0.0, 0.0, -Math.PI / 2, 0.08);
    }

    function resolveSubZone(x, y, z) {
      if (y >= 7.2 && x >= 1.15 && x <= 17.1) return { key: 'suzzallo_rr', label: 'Suzzallo 三楼阅览室' };
      if (x >= 18.2 && x <= 33.5 && Math.abs(z) <= 11.0) {
        const floor = getFloorY(x, z, y);
        if (floor >= 9.15) return { key: 'suzzallo_hall_upper', label: 'Suzzallo 宏伟楼梯厅 · 三层' };
        if (floor > 1.85) return { key: 'suzzallo_hall_stairs', label: 'Suzzallo 宏伟楼梯厅 · 楼梯' };
        return { key: 'suzzallo_hall_lower', label: 'Suzzallo 宏伟楼梯厅 · 一层' };
      }
      if (x >= 57.0 && x <= 77.0 && z >= -24.5 && z <= -6.4) return { key: 'allen_lobby', label: 'Allen Library North · 一层公共大厅' };
      if (x >= 50.6 && Math.abs(z) <= 6.5) return { key: 'allen_arcade', label: 'Allen 80英尺采光拱廊' };
      return { key: 'red_square', label: 'Red Square · Suzzallo 正立面' };
    }

    let stepTimer = 0;
    let rustleCooldown = 0;

    function update(dt, elapsed, camera, keys, reducedMotion, joyVec) {
      sceneTime += dt;
      swingDoorPair(westExterior, sceneTime < westDoorOpenUntil);
      swingDoorPair(westInterior, sceneTime < westDoorOpenUntil);
      // 1. 门扇平滑开合 & 巡查日志光环微脉动
      Object.keys(interactiveDoors).forEach(function (name) {
        const d = interactiveDoors[name];
        d.openProgress += (d.openTarget - d.openProgress) * Math.min(1, dt * 4.5);
        d.obj.rotation.y = d.baseRotY + d.openProgress;
      });
      if (!reducedMotion) {
        logHalo.rotation.z = elapsed * 0.7;
        logHalo.material.opacity = 0.55 + Math.sin(elapsed * 2.4) * 0.2;
      }

      // 靠近抄写室暖光门缝时响起极轻的翻纸声
      if (rustleCooldown > 0) rustleCooldown = Math.max(0, rustleCooldown - dt);
      if (player.pos.y >= 7.8 && rustleCooldown === 0) {
        const distScr = Math.hypot(player.pos.x - 2.65, player.pos.z - (-14.2));
        if (distScr < 5.2) {
          rustleCooldown = 9.5;
          if (window.HogwartsApp.Sound && window.HogwartsApp.Sound.playPaperRustle) {
            window.HogwartsApp.Sound.playPaperRustle();
          }
        }
      }

      const characterCamera = activeCameraPreset === 'aileen_face' ? aileenState.mesh
        : activeCameraPreset === 'will_face' ? willMesh : null;

      // 艾琳 NPC 伴行与视线动画
      if (aileenState.mesh) {
        let isMoving = false;
        if (aileenState.walking && aileenState.walkProgress < 1) {
          aileenState.walkProgress = Math.min(1, aileenState.walkProgress + dt * 0.16);
          aileenState.pos.z = aileenState.startZ + (aileenState.endZ - aileenState.startZ) * aileenState.walkProgress;
          aileenState.mesh.position.copy(aileenState.pos);
          aileenState.mesh.rotation.y = 0; // 朝 +Z 方向沿中轴前行
          isMoving = true;
          if (aileenState.walkProgress >= 1) aileenState.walking = false;
        } else {
          const toPlayerYaw = characterCamera === aileenState.mesh ? 0 :
            Math.atan2(player.pos.x - aileenState.pos.x, player.pos.z - aileenState.pos.z);
          const delta = toPlayerYaw - aileenState.mesh.rotation.y;
          const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
          aileenState.mesh.rotation.y += turn * Math.min(1, dt * 3.5);
        }
        if (aileenState.mesh.userData && aileenState.mesh.userData.animate) {
          const nearby = player.pos.distanceTo(aileenState.pos) < 2.25;
          aileenState.mesh.userData.animate(elapsed, isMoving, 0, reducedMotion, nearby ? 0.26 : 0);
        }
      }

      // 维尔 NPC 咨询台呼吸与视线微转
      if (willMesh && willMesh.userData && willMesh.userData.animate) {
        const distance = player.pos.distanceTo(willMesh.position);
        const rel = Math.atan2(player.pos.x - willMesh.position.x, player.pos.z - willMesh.position.z) - willMesh.rotation.y;
        const facing = characterCamera === willMesh ? 0 : Math.sin(rel) * 0.45;
        willMesh.userData.animate(elapsed, facing, reducedMotion, distance < 2.5 ? 0.34 : 0);
      }

      // 接近 Allen 南门时自动推开玻璃门，步行无缝进出
      const nearAllenDoor = Math.hypot(player.pos.x - 63.0, player.pos.z - (-6.45)) < 3.4;
      swingDoorPair('Allen_NorthLobby_EntryDoor', nearAllenDoor);

      // 2. 第一人称移动（WASD / Shift / 虚拟摇杆 / 点击地面）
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

      const sprint = (keys.ShiftLeft || keys.ShiftRight) ? 1.55 : 1.0;
      const speed = 4.6 * sprint;
      let moved = false;

      if (Math.abs(moveX) > 0.01 || Math.abs(moveZ) > 0.01) {
        activeCameraPreset = null;
        player.moveTarget = null;
        targetRing.material.opacity = 0;
        const len = Math.hypot(moveX, moveZ);
        if (len > 1) { moveX /= len; moveZ /= len; }
        const sin = Math.sin(player.yaw);
        const cos = Math.cos(player.yaw);
        const dx = (moveX * cos + moveZ * sin) * speed * dt;
        const dz = (-moveX * sin + moveZ * cos) * speed * dt;

        // 独立轴贴墙滑动
        if (canStandAt(player.pos.x + dx, player.pos.z, player.pos.y)) {
          player.pos.x += dx;
          moved = true;
        }
        if (canStandAt(player.pos.x, player.pos.z + dz, player.pos.y)) {
          player.pos.z += dz;
          moved = true;
        }
      } else if (player.moveTarget) {
        const dx = player.moveTarget.x - player.pos.x;
        const dz = player.moveTarget.z - player.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.22) {
          player.moveTarget = null;
          targetRing.material.opacity = 0;
        } else {
          const stepDist = Math.min(dist, speed * dt);
          const nx = player.pos.x + (dx / dist) * stepDist;
          const nz = player.pos.z + (dz / dist) * stepDist;
          let ok = false;
          if (canStandAt(nx, player.pos.z, player.pos.y)) { player.pos.x = nx; ok = true; }
          if (canStandAt(player.pos.x, nz, player.pos.y)) { player.pos.z = nz; ok = true; }
          if (ok) moved = true;
          else {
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

      // 3. 连续地板与楼梯高度 + Space 跳跃落地
      const floorY = getFloorY(player.pos.x, player.pos.z, player.pos.y);
      if (player.pos.y > floorY + 0.02 || player.velY > 0) {
        player.velY -= 12.8 * dt;
        player.pos.y += player.velY * dt;
        if (player.pos.y <= floorY) {
          player.pos.y = floorY;
          player.velY = 0;
        }
      } else {
        player.pos.y += (floorY - player.pos.y) * Math.min(1, dt * 15);
      }

      // 4. 更新相机
      if (characterCamera && activeCameraPreset) {
        const isAileen = characterCamera === aileenState.mesh;
        const facing = isAileen ? 0 : willMesh.rotation.y;
        const y = isAileen ? 1.54 : 1.59;
        const offset = facing + (isAileen ? 1 : -1) * facePresetAngle * Math.PI / 4;
        facePresetPosition.set(
          characterCamera.position.x + 0.93 * Math.sin(offset),
          characterCamera.position.y + y + 0.025,
          characterCamera.position.z + 0.93 * Math.cos(offset)
        );
        facePresetLook.copy(characterCamera.position);
        facePresetLook.y += y;
        camera.position.copy(facePresetPosition);
        camera.lookAt(facePresetLook);
      } else if (activeCameraPreset && CAMERA_PRESETS[activeCameraPreset]) {
        const pr = CAMERA_PRESETS[activeCameraPreset];
        camera.position.lerp(pr.pos, Math.min(1, dt * 8));
        camera.lookAt(pr.look);
      } else {
        const bob = (moved && !reducedMotion && player.velY === 0) ? Math.sin(elapsed * 9) * 0.028 : 0;
        camera.position.set(player.pos.x, player.pos.y + player.eyeHeight + bob, player.pos.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = player.yaw;
        camera.rotation.x = player.pitch;
      }

      // 5. 查找当前楼层最近交互点
      const zInfo = resolveSubZone(player.pos.x, player.pos.y, player.pos.z);
      let nearest = null;
      let minDist = Infinity;
      for (let i = 0; i < interactables.length; i++) {
        const item = interactables[i];
        if (item.zone && item.zone !== zInfo.key) continue;
        if (player.pos.y < (item.minY ?? -Infinity) || player.pos.y > (item.maxY ?? Infinity)) continue;
        if (Math.abs(player.pos.y - item.pos.y) > (item.yTol || 2.0)) continue;
        const d = Math.hypot(player.pos.x - item.pos.x, player.pos.z - item.pos.z);
        if (d <= item.radius && d < minDist) {
          minDist = d;
          nearest = item;
        }
      }

      return {
        promptItem: nearest,
        zoneKey: zInfo.key,
        zoneLabel: zInfo.label
      };
    }

    return {
      scene: scene,
      player: player,
      walkableMeshes: walkableMeshes,
      interactables: interactables,
      getFloorY: getFloorY,
      canStandAt: canStandAt,
      resetEntryPosition: resetEntryPosition,
      performTransition: performTransition,
      startAileenWalk: startAileenWalk,
      setMoveTarget: function (point) {
        if (!point) return;
        if (!canStandAt(point.x, point.z, player.pos.y)) return;
        player.moveTarget = new THREE.Vector3(point.x, getFloorY(point.x, point.z, player.pos.y), point.z);
        targetRing.position.set(point.x, player.moveTarget.y + 0.05, point.z);
        targetRing.material.opacity = 0.85;
      },
      jump: function () {
        const fy = getFloorY(player.pos.x, player.pos.z, player.pos.y);
        if (player.velY === 0 && player.pos.y <= fy + 0.08) {
          player.velY = 4.35;
        }
      },
      adjustLook: function (dyaw, dpitch) {
        activeCameraPreset = null;
        player.yaw += dyaw;
        player.pitch = Math.max(-1.15, Math.min(1.15, player.pitch + dpitch));
      },
      setCameraPreset: setCameraPreset,
      setColliderDebugVisible: function (flag) {
        colliderDebugGroup.visible = Boolean(flag);
      },
      update: update
    };
  }

  function createAsync(THREE, textures, options, onProgress) {
    if (onProgress) onProgress(35, '正在加载 UW Suzzallo & Allen 图书馆 3D 模型……');
    return window.HogwartsApp.GLBLoader.load(THREE, 'assets/models/UW_Libraries_Web.glb').then(function (glb) {
      if (onProgress) onProgress(85, '正在构建图书馆碰撞体与室内布光……');
      return createLibrarySceneFromGLB(THREE, glb, textures, options);
    });
  }

  window.HogwartsApp.SceneLibrary = {
    createAsync: createAsync,
    createFromGLB: createLibrarySceneFromGLB
  };
})();
