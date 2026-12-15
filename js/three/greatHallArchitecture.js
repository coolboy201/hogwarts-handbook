/* ============================================================
   js/three/greatHallArchitecture.js — 大礼堂 72×32×29m 哥特建筑、四张学院长桌、宴会食物、教师席与碰撞体
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  const HOUSES = [
    { id: 'crimson_gold',   name: '绯金学院', x: -10.4, primary: 0x7b1820, accent: 0xd4a442, motto: '「以赤诚与勇气直面长夜，炉火不熄，信念长明。」' },
    { id: 'emerald_silver', name: '翡银学院', x: -4.2,  primary: 0x164a38, accent: 0xc2ccd4, motto: '「于静水深流间洞察真知，沉着谋远，步步成章。」' },
    { id: 'sapphire_bronze',name: '渊铜学院', x: 4.2,   primary: 0x1a3366, accent: 0xb87e42, motto: '「以星图与典籍丈量世界，好奇不竭，思辨无疆。」' },
    { id: 'amber_black',    name: '琥墨学院', x: 10.4,  primary: 0xb8841c, accent: 0x1e1d1c, motto: '「以恒心与善意守护同行者，微光聚火，耕耘不辍。」' }
  ];

  function makeBannerTexture(THREE, primaryHex, accentHex, symbolIdx) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');
    const pCol = '#' + primaryHex.toString(16).padStart(6, '0');
    const aCol = '#' + accentHex.toString(16).padStart(6, '0');
    ctx.fillStyle = pCol;
    ctx.fillRect(0, 0, 256, 512);
    // Woven fabric grain
    for (let y = 0; y < 512; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, y, 256, 2);
    }
    // Ornate trim border
    ctx.strokeStyle = aCol;
    ctx.lineWidth = 10;
    ctx.strokeRect(16, 16, 224, 460);
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, 200, 436);
    // Heraldic shield & emblem
    ctx.fillStyle = 'rgba(12,12,16,0.34)';
    ctx.beginPath();
    ctx.moveTo(68, 128);
    ctx.lineTo(188, 128);
    ctx.lineTo(188, 252);
    ctx.quadraticCurveTo(128, 326, 68, 252);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = aCol;
    ctx.lineWidth = 6;
    ctx.stroke();

    // Distinct original geometric crest per house
    ctx.fillStyle = aCol;
    ctx.beginPath();
    if (symbolIdx === 0) {
      // Sunburst star
      for (let i = 0; i < 16; i++) {
        const r = i % 2 === 0 ? 44 : 18;
        const a = (i * Math.PI) / 8;
        const x = 128 + Math.cos(a) * r;
        const y = 212 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
    } else if (symbolIdx === 1) {
      // Twin crescent & diamond
      ctx.arc(128, 212, 38, 0.4, Math.PI * 1.6);
      ctx.arc(140, 212, 28, Math.PI * 1.5, 0.5, true);
    } else if (symbolIdx === 2) {
      // Compass rose / astrolabe
      ctx.moveTo(128, 164); ctx.lineTo(146, 204); ctx.lineTo(176, 212); ctx.lineTo(146, 220);
      ctx.lineTo(128, 260); ctx.lineTo(110, 220); ctx.lineTo(80, 212); ctx.lineTo(110, 204);
    } else {
      // Wheat / laurel diamond crest
      ctx.moveTo(128, 166); ctx.lineTo(166, 212); ctx.lineTo(128, 258); ctx.lineTo(90, 212);
    }
    ctx.closePath();
    ctx.fill();

    // Bottom swallowtail shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 470, 256, 42);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createGreatHallArchitecture(THREE, textures, options) {
    const isMobile = Boolean(options && options.isMobile);
    const envMap = options && options.envMap ? options.envMap : null;

    const group = new THREE.Group();
    group.name = 'GreatHall_Architecture';
    const walkableMeshes = [];
    const colliders = [];
    const colliderDebugGroup = new THREE.Group();
    colliderDebugGroup.visible = false;
    group.add(colliderDebugGroup);

    const debugMat = new THREE.MeshBasicMaterial({ color: 0x38f2a2, wireframe: true, transparent: true, opacity: 0.65 });

    function addCollider(minX, maxX, minZ, maxZ, maxY, label, dynamic) {
      const box = { minX: minX, maxX: maxX, minZ: minZ, maxZ: maxZ, maxY: maxY || 6.0, label: label || '', active: true };
      colliders.push(box);
      const w = Math.max(0.08, maxX - minX);
      const d = Math.max(0.08, maxZ - minZ);
      const h = Math.min(4.2, box.maxY);
      const dbg = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), debugMat);
      dbg.position.set((minX + maxX) * 0.5, h * 0.5, (minZ + maxZ) * 0.5);
      colliderDebugGroup.add(dbg);
      box.debugMesh = dbg;
      return box;
    }

    // ==================== 1. Shared PBR Materials ====================
    const flagstoneMat = new THREE.MeshStandardMaterial({
      color: 0xd8d4cc,
      map: textures.gh_flagstone_albedo || textures.wet_stone_albedo || null,
      normalMap: textures.gh_flagstone_normal || null,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.gh_flagstone_roughness || null,
      aoMap: textures.gh_flagstone_ao || null,
      aoMapIntensity: 0.72,
      roughness: 1.0,
      metalness: 0.03,
      envMap: envMap,
      envMapIntensity: 0.22
    });

    const carpetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.gh_carpet_albedo || null,
      normalMap: textures.gh_carpet_normal || null,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.92,
      metalness: 0.04,
      envMap: envMap,
      envMapIntensity: 0.16
    });

    const gothicStoneMat = new THREE.MeshStandardMaterial({
      color: 0xc2bbb0,
      map: textures.gh_stone_albedo || textures.wet_stone_albedo || null,
      normalMap: textures.gh_stone_normal || null,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.90,
      metalness: 0.03,
      envMap: envMap,
      envMapIntensity: 0.24
    });

    const darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0x7b756d,
      map: textures.gh_stone_albedo || null,
      roughness: 0.92,
      metalness: 0.04,
      envMap: envMap,
      envMapIntensity: 0.20
    });

    const oakMat = new THREE.MeshStandardMaterial({
      color: 0xc8b29c,
      map: textures.gh_oak_albedo || textures.aged_wood_bench || null,
      normalMap: textures.gh_oak_normal || null,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: textures.gh_oak_roughness || null,
      roughness: 0.82,
      metalness: 0.04,
      envMap: envMap,
      envMapIntensity: 0.28
    });

    const darkOakMat = new THREE.MeshStandardMaterial({
      color: 0x5c3e28,
      map: textures.gh_oak_albedo || textures.aged_wood_bench || null,
      normalMap: textures.gh_oak_normal || null,
      roughness: 0.80,
      metalness: 0.05,
      envMap: envMap,
      envMapIntensity: 0.25
    });

    const forgedIronMat = new THREE.MeshStandardMaterial({
      color: 0x26282b,
      roughness: 0.56,
      metalness: 0.78,
      envMap: envMap,
      envMapIntensity: 0.55
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd5aa58,
      map: textures.worn_brass || null,
      roughness: 0.34,
      metalness: 0.86,
      envMap: envMap,
      envMapIntensity: 0.75
    });

    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xd8dfe6,
      roughness: 0.26,
      metalness: 0.90,
      envMap: envMap,
      envMapIntensity: 0.80
    });

    const stainedGlassMat = new THREE.MeshStandardMaterial({
      color: 0x9ec0f2,
      map: textures.gh_stained_glass || null,
      emissive: new THREE.Color(0x3a64a8),
      emissiveMap: textures.gh_stained_glass || null,
      emissiveIntensity: 0.92,
      roughness: 0.28,
      metalness: 0.08,
      side: THREE.DoubleSide
    });

    // ==================== 2. Flagstone Floor & Central Embroidered Carpet ====================
    const floorGeo = new THREE.PlaneGeometry(32.8, 74.0);
    floorGeo.setAttribute('uv2', new THREE.BufferAttribute(floorGeo.attributes.uv.array, 2));
    const floorMesh = new THREE.Mesh(floorGeo, flagstoneMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, 0, 0.5);
    floorMesh.receiveShadow = !isMobile;
    floorMesh.name = 'GreatHall_FlagstoneFloor';
    group.add(floorMesh);
    walkableMeshes.push(floorMesh);

    const carpetMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 58.6), carpetMat);
    carpetMesh.rotation.x = -Math.PI / 2;
    carpetMesh.position.set(0, 0.014, 5.4);
    carpetMesh.receiveShadow = !isMobile;
    carpetMesh.name = 'GreatHall_CentralCarpet';
    group.add(carpetMesh);
    walkableMeshes.push(carpetMesh);

    // Outer perimeter wall colliders
    addCollider(-16.8, -15.35, -36.5, 36.5, 22, 'west_wall');
    addCollider(15.35, 16.8, -36.5, 36.5, 22, 'east_wall');
    addCollider(-16.5, 16.5, -36.5, -35.1, 22, 'north_wall');
    addCollider(-16.5, -2.55, 35.3, 37.2, 22, 'south_wall_west');
    addCollider(2.55, 16.5, 35.3, 37.2, 22, 'south_wall_east');

    // ==================== 3. Thick Masonry Perimeter Walls & Gothic Cornice ====================
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 22.8, 73.6), gothicStoneMat);
    westWall.position.set(-16.6, 11.4, 0);
    group.add(westWall);

    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 22.8, 73.6), gothicStoneMat);
    eastWall.position.set(16.6, 11.4, 0);
    group.add(eastWall);

    const northWall = new THREE.Mesh(new THREE.BoxGeometry(34.6, 26.5, 1.6), gothicStoneMat);
    northWall.position.set(0, 13.25, -36.4);
    group.add(northWall);

    // South wall split around real recessed 5.4m × 7.4m main doorway
    const sWallLeft = new THREE.Mesh(new THREE.BoxGeometry(14.5, 25.5, 1.8), gothicStoneMat);
    sWallLeft.position.set(-9.95, 12.75, 36.4);
    group.add(sWallLeft);
    const sWallRight = new THREE.Mesh(new THREE.BoxGeometry(14.5, 25.5, 1.8), gothicStoneMat);
    sWallRight.position.set(9.95, 12.75, 36.4);
    group.add(sWallRight);
    const sWallAbove = new THREE.Mesh(new THREE.BoxGeometry(6.2, 18.2, 1.8), gothicStoneMat);
    sWallAbove.position.set(0, 16.5, 36.4);
    group.add(sWallAbove);

    // Outer dark roof shell above the sky dome so enchanted sky never bleeds outside
    const roofShell = new THREE.Mesh(
      new THREE.BoxGeometry(36.0, 1.2, 76.0),
      new THREE.MeshBasicMaterial({ color: 0x05060a })
    );
    roofShell.position.set(0, 34.0, 0);
    group.add(roofShell);

    // Horizontal molded stone stringcourses along side walls
    [-15.75, 15.75].forEach(function (wx) {
      [0.9, 5.2, 19.8, 22.0].forEach(function (sy) {
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 72.4), darkStoneMat);
        ledge.position.set(wx, sy, 0);
        group.add(ledge);
      });
    });

    // ==================== 4. Monumental 6.8m Main Entrance Double Oak Doors (z = +36.0) ====================
    const doorFrameGroup = new THREE.Group();
    doorFrameGroup.name = 'GreatHall_MainEntranceDoorway';
    doorFrameGroup.position.set(0, 0, 36.0);

    // Multi-order Gothic jamb piers & nested pointed arch header
    [-2.78, 2.78].forEach(function (jx) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.88, 7.6, 2.2), darkStoneMat);
      pier.position.set(jx, 3.8, 0);
      doorFrameGroup.add(pier);
      const innerJamb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 7.2, 1.8), gothicStoneMat);
      innerJamb.position.set(jx > 0 ? jx - 0.36 : jx + 0.36, 3.6, 0);
      doorFrameGroup.add(innerJamb);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.42, 2.45), gothicStoneMat);
      cap.position.set(jx, 7.6, 0);
      doorFrameGroup.add(cap);
    });
    const archHeader = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.92, 2.2), darkStoneMat);
    archHeader.position.set(0, 7.55, 0);
    doorFrameGroup.add(archHeader);
    // Pointed Gothic gable pediment above main doorway
    const gableL = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.48, 2.0), gothicStoneMat);
    gableL.position.set(-1.35, 8.85, 0);
    gableL.rotation.z = 0.54;
    doorFrameGroup.add(gableL);
    const gableR = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.48, 2.0), gothicStoneMat);
    gableR.position.set(1.35, 8.85, 0);
    gableR.rotation.z = -0.54;
    doorFrameGroup.add(gableR);

    // Warm corridor vestibule visible behind open doors
    const vestibule = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 7.8, 4.8),
      new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.92, side: THREE.BackSide })
    );
    vestibule.position.set(0, 3.9, 2.9);
    doorFrameGroup.add(vestibule);
    const vestibuleGlow = new THREE.PointLight(0xffb454, 14, 12, 2);
    vestibuleGlow.position.set(0, 4.6, 2.8);
    doorFrameGroup.add(vestibuleGlow);

    // Two hinged heavy oak door leaves (each 2.32m wide × 6.8m high × 0.24m thick)
    function buildDoorLeaf(isLeft) {
      const pivot = new THREE.Group();
      pivot.position.set(isLeft ? -2.36 : 2.36, 0, -0.15);
      const sign = isLeft ? 1 : -1;
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.32, 6.8, 0.22), darkOakMat);
      body.position.set(sign * 1.16, 3.4, 0);
      pivot.add(body);
      // Recessed carved oak panels & vertical plank battens
      for (let p = 0; p < 4; p++) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.25, 0.28), oakMat);
        panel.position.set(sign * 1.16, 1.05 + p * 1.56, 0);
        pivot.add(panel);
      }
      // Forged iron strap hinges + rivets on both faces
      [1.1, 3.4, 5.7].forEach(function (hy) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.16, 0.30), forgedIronMat);
        strap.position.set(sign * 0.98, hy, 0);
        pivot.add(strap);
        for (let r = 0; r < 4; r++) {
          const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), forgedIronMat);
          rivet.position.set(sign * (0.28 + r * 0.48), hy, -0.16);
          pivot.add(rivet);
        }
      });
      // Ornate brass ring handle on both sides
      [-0.18, 0.18].forEach(function (hz) {
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 10), brassMat);
        plate.rotation.x = Math.PI / 2;
        plate.position.set(sign * 2.02, 1.65, hz);
        pivot.add(plate);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 16), brassMat);
        ring.position.set(sign * 2.02, 1.48, hz + (hz < 0 ? -0.04 : 0.04));
        pivot.add(ring);
      });
      return pivot;
    }

    const leftDoorPivot = buildDoorLeaf(true);
    const rightDoorPivot = buildDoorLeaf(false);
    doorFrameGroup.add(leftDoorPivot, rightDoorPivot);
    group.add(doorFrameGroup);

    const mainDoorCollider = addCollider(-2.45, 2.45, 35.4, 36.5, 7.0, 'main_entrance_door', true);
    let mainDoorOpen = false;
    let mainDoorProgress = 0;

    // ==================== 5. Gothic Columns, Arches, Hammerbeam Roof Trusses & Stained Glass ====================
    const bayZs = [-28, -21, -14, -7, 0, 7, 14, 21, 28];
    const torchFlames = [];
    const moonlightBeams = [];

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x6ea0eb,
      transparent: true,
      opacity: 0.065,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    bayZs.forEach(function (bz, bayIdx) {
      [-1, 1].forEach(function (side) {
        const colX = side * 15.15;
        // Column plinth, molded base, clustered shaft, foliate capital
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.15, 1.38), darkStoneMat);
        plinth.position.set(colX, 0.575, bz);
        group.add(plinth);

        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 18.6, 10), gothicStoneMat);
        shaft.position.set(colX, 10.4, bz);
        group.add(shaft);

        // Attached colonnette ribs for authentic Gothic compound pier silhouette
        [-0.36, 0.36].forEach(function (rz) {
          const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 18.6, 6), darkStoneMat);
          rib.position.set(colX - side * 0.22, 10.4, bz + rz);
          group.add(rib);
        });

        const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.48, 0.92, 10), gothicStoneMat);
        capital.position.set(colX, 19.95, bz);
        group.add(capital);

        // Column collider (keeps outer aisle cleanly walkable!)
        addCollider(colX - 0.72, colX + 0.72, bz - 0.72, bz + 0.72, 6.0, 'col_' + bayIdx);

        // Wall torch sconce on every second column
        if (bayIdx % 2 === 0) {
          const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.10, 0.75, 6), forgedIronMat);
          bracket.position.set(colX - side * 0.62, 3.85, bz);
          bracket.rotation.z = side * 0.32;
          group.add(bracket);
          const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.10, 0.24, 8), forgedIronMat);
          bowl.position.set(colX - side * 0.78, 4.22, bz);
          group.add(bowl);
          const flame = new THREE.Mesh(
            new THREE.ConeGeometry(0.13, 0.42, 7),
            new THREE.MeshBasicMaterial({ color: 0xffb848, transparent: true, opacity: 0.92 })
          );
          flame.position.set(colX - side * 0.78, 4.52, bz);
          group.add(flame);
          torchFlames.push({ mesh: flame, phase: bayIdx * 1.1 + side });
        }

        // Wall niches & ancient hooded scholar statues at alternating bays
        if (bayIdx % 2 === 1 && bz > -26 && bz < 26) {
          const nicheBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.1, 1.35), darkStoneMat);
          nicheBack.position.set(side * 15.82, 2.75, bz);
          group.add(nicheBack);
          const plinthS = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.75, 0.8), gothicStoneMat);
          plinthS.position.set(side * 15.45, 1.55, bz);
          group.add(plinthS);
          const statueBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 1.55, 8), gothicStoneMat);
          statueBody.position.set(side * 15.42, 2.70, bz);
          group.add(statueBody);
          const statueHead = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 8), gothicStoneMat);
          statueHead.position.set(side * 15.40, 3.64, bz);
          group.add(statueHead);
        }
      });

      // Hammerbeam Gothic Timber Roof Truss spanning from West column capital to East column capital
      const trussGroup = new THREE.Group();
      trussGroup.position.set(0, 20.3, bz);
      // Curved arched timber ribs meeting at apex (y = +6.8 relative -> 27.1m world)
      [-1, 1].forEach(function (side) {
        const hammerBeam = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.44, 0.48), darkOakMat);
        hammerBeam.position.set(side * 13.4, 0.15, 0);
        trussGroup.add(hammerBeam);
        const brace = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.30, 0.34), darkOakMat);
        brace.position.set(side * 13.7, -1.35, 0);
        brace.rotation.z = side * 0.72;
        trussGroup.add(brace);
        const hammerPost = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.2, 0.42), darkOakMat);
        hammerPost.position.set(side * 11.6, 1.75, 0);
        trussGroup.add(hammerPost);
        // Principal rafter rising to ridge
        const rafter = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.42, 0.46), darkOakMat);
        rafter.position.set(side * 7.6, 3.85, 0);
        rafter.rotation.z = -side * 0.44;
        trussGroup.add(rafter);
        // Carved oak pendant finial
        const pendant = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 6), brassMat);
        pendant.rotation.x = Math.PI;
        pendant.position.set(side * 11.6, -0.35, 0);
        trussGroup.add(pendant);
      });
      // Collar tie beam across upper nave
      const collar = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.34, 0.38), darkOakMat);
      collar.position.set(0, 4.95, 0);
      trussGroup.add(collar);
      group.add(trussGroup);

      // Tall Gothic Stained-Glass Lancet Windows between columns (8 per side = 16 total)
      if (bayIdx < bayZs.length - 1) {
        const winZ = (bz + bayZs[bayIdx + 1]) * 0.5;
        [-1, 1].forEach(function (side) {
          const wx = side * 15.82;
          // Recessed stone window surround
          const sill = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.36, 4.4), darkStoneMat);
          sill.position.set(wx, 5.25, winZ);
          group.add(sill);
          // Stained-glass panel (3.7m wide × 13.2m tall)
          const pane = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 13.2), stainedGlassMat);
          pane.position.set(wx - side * 0.08, 12.1, winZ);
          pane.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          group.add(pane);
          // Stone Gothic mullions & transom bars
          [-1.22, 0, 1.22].forEach(function (mz) {
            const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.28, 13.2, 0.16), darkStoneMat);
            mullion.position.set(wx - side * 0.18, 12.1, winZ + mz);
            group.add(mullion);
          });
          // Volumetric cold-blue moonlight shaft slanting down into the hall (every second bay for crisp clarity)
          if (bayIdx % 2 === 0 && !isMobile) {
            const shaftPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 15.5), beamMat);
            shaftPlane.position.set(side * 10.6, 8.6, winZ);
            shaftPlane.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
            shaftPlane.rotation.x = side * 0.42;
            group.add(shaftPlane);
            moonlightBeams.push(shaftPlane);
          }
        });
      }
    });

    // ==================== 6. Four Hanging House Banners (Interactive) ====================
    const bannerInteractables = [];
    HOUSES.forEach(function (h, idx) {
      const bTex = makeBannerTexture(THREE, h.primary, h.accent, idx);
      const bMat = new THREE.MeshStandardMaterial({
        map: bTex,
        roughness: 0.84,
        metalness: 0.06,
        side: THREE.DoubleSide
      });
      // Hang twin banners on West/East piers and near entrance
      const side = idx < 2 ? -1 : 1;
      const bz = idx % 2 === 0 ? 17.5 : -10.5;
      const bx = side * 14.3;
      const bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 4.8), bMat);
      bannerMesh.position.set(bx, 11.2, bz);
      bannerMesh.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      group.add(bannerMesh);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), brassMat);
      rod.rotation.x = Math.PI / 2;
      rod.position.set(bx, 13.65, bz);
      group.add(rod);

      // Lower inspectable house heraldry plaque on adjacent column
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.86), bMat);
      plaque.position.set(side * 14.52, 2.05, bz);
      group.add(plaque);
      bannerInteractables.push({
        id: 'banner_' + h.id,
        house: h,
        pos: new THREE.Vector3(side * 13.6, 1.6, bz)
      });
    });

    // ==================== 7. Raised Staff Dais, 4 Walkable Stone Steps, High Table & Lectern ====================
    const DAIS_Y = 0.88;
    const daisMesh = new THREE.Mesh(new THREE.BoxGeometry(30.4, DAIS_Y, 10.6), darkStoneMat);
    daisMesh.position.set(0, DAIS_Y * 0.5, -30.5);
    daisMesh.receiveShadow = !isMobile;
    group.add(daisMesh);
    walkableMeshes.push(daisMesh);

    // 4 real stone steps leading smoothly from z = -23.4 (y = 0) up to z = -25.2 (y = 0.88)
    for (let s = 0; s < 4; s++) {
      const sh = DAIS_Y * ((s + 1) / 4);
      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(22.0, sh, 0.46), gothicStoneMat);
      stepMesh.position.set(0, sh * 0.5, -23.62 - s * 0.45);
      stepMesh.receiveShadow = !isMobile;
      group.add(stepMesh);
      walkableMeshes.push(stepMesh);
    }

    // Grand North Stained-Glass Rose & Lancet Window behind Staff Dais
    const northWin = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 16.5), stainedGlassMat);
    northWin.position.set(0, 12.2, -35.52);
    group.add(northWin);
    [-3.8, 0, 3.8].forEach(function (nx) {
      const nm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 16.6, 0.38), darkStoneMat);
      nm.position.set(nx, 12.2, -35.38);
      group.add(nm);
    });

    // 18.5m Staff High Table (z = -29.8, on dais y = 0.88)
    const staffTableTop = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.14, 1.55), oakMat);
    staffTableTop.position.set(0, DAIS_Y + 0.86, -29.8);
    group.add(staffTableTop);
    const staffCloth = new THREE.Mesh(
      new THREE.BoxGeometry(18.7, 0.78, 1.62),
      new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.90, metalness: 0.02 })
    );
    staffCloth.position.set(0, DAIS_Y + 0.44, -29.8);
    group.add(staffCloth);
    // Gold Academy Crest draped on center front of High Table
    const crestPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.65, 0.72, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x6b1a22, roughness: 0.82 })
    );
    crestPanel.position.set(0, DAIS_Y + 0.48, -28.97);
    group.add(crestPanel);
    const crestRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 18), brassMat);
    crestRing.position.set(0, DAIS_Y + 0.50, -28.92);
    group.add(crestRing);
    addCollider(-9.5, 9.5, -30.7, -28.9, DAIS_Y + 1.4, 'staff_high_table');

    // Central High-Backed Headmaster Throne + 10 Carved Professor Chairs behind High Table
    for (let p = -5; p <= 5; p++) {
      const cx = p * 1.68;
      const isHead = p === 0;
      const ch = new THREE.Group();
      ch.position.set(cx, DAIS_Y, -31.15);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(isHead ? 0.92 : 0.68, 0.12, 0.66), darkOakMat);
      seat.position.y = 0.52;
      ch.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(isHead ? 0.96 : 0.66, isHead ? 1.88 : 1.32, 0.12), darkOakMat);
      back.position.set(0, isHead ? 1.44 : 1.15, -0.28);
      ch.add(back);
      // Carved armrests & brass finials
      [-1, 1].forEach(function (as) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.34, 0.62), oakMat);
        arm.position.set(as * (isHead ? 0.44 : 0.32), 0.72, 0);
        ch.add(arm);
        const fin = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), brassMat);
        fin.position.set(as * (isHead ? 0.44 : 0.30), isHead ? 2.40 : 1.84, -0.28);
        ch.add(fin);
      });
      if (isHead) {
        const crown = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 6), brassMat);
        crown.position.set(0, 2.58, -0.28);
        ch.add(crown);
      }
      group.add(ch);
    }

    // High Table tableware (goblets, books, brass candelabras)
    for (let k = -7; k <= 7; k += 2) {
      const gob = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.045, 0.22, 8), brassMat);
      gob.position.set(k * 1.1, DAIS_Y + 1.04, -29.65);
      group.add(gob);
    }
    // Old Banquet Roster parchment lying near the west end of Staff Table (Quest P3 Step 5)
    const rosterMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.025, 0.30),
      new THREE.MeshStandardMaterial({ color: 0xe6d6b0, roughness: 0.88, emissive: new THREE.Color(0x3a2a12), emissiveIntensity: 0.25 })
    );
    rosterMesh.position.set(-7.6, DAIS_Y + 0.94, -29.35);
    rosterMesh.rotation.y = 0.22;
    rosterMesh.name = 'GreatHall_OldBanquetRoster';
    group.add(rosterMesh);

    // Owl-Winged Brass Lectern at center front of Dais (0, DAIS_Y, -26.8)
    const lectern = new THREE.Group();
    lectern.position.set(0, DAIS_Y, -26.8);
    const lecBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.24, 10), brassMat);
    lecBase.position.y = 0.12;
    lectern.add(lecBase);
    const lecStem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.12, 10), brassMat);
    lecStem.position.y = 0.72;
    lectern.add(lecStem);
    const lecDesk = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.52), darkOakMat);
    lecDesk.position.set(0, 1.32, 0.04);
    lecDesk.rotation.x = 0.32;
    lectern.add(lecDesk);
    [-1, 1].forEach(function (ws) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.28, 0.05), brassMat);
      wing.position.set(ws * 0.46, 1.18, 0.08);
      wing.rotation.z = -ws * 0.26;
      lectern.add(wing);
    });
    group.add(lectern);
    addCollider(-0.55, 0.55, -27.35, -26.25, DAIS_Y + 1.6, 'staff_lectern');

    // Grand Stone Hearth / Fireplace on East Dais Wall (x = +15.1, z = -29.6)
    const hearthGroup = new THREE.Group();
    hearthGroup.position.set(15.0, DAIS_Y, -29.6);
    const hMantel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.8, 4.4), darkStoneMat);
    hMantel.position.set(0.2, 1.9, 0);
    hearthGroup.add(hMantel);
    const hFirebox = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 2.2, 2.8),
      new THREE.MeshStandardMaterial({ color: 0x16100e, roughness: 0.96 })
    );
    hFirebox.position.set(-0.22, 1.1, 0);
    hearthGroup.add(hFirebox);
    const hearthFire = new THREE.Mesh(
      new THREE.ConeGeometry(0.62, 1.25, 8),
      new THREE.MeshBasicMaterial({ color: 0xff8c28, transparent: true, opacity: 0.88 })
    );
    hearthFire.position.set(-0.25, 0.65, 0);
    hearthGroup.add(hearthFire);
    const hearthLight = new THREE.PointLight(0xff842a, 18, 16, 2);
    hearthLight.position.set(-1.1, 1.6, 0);
    hearthGroup.add(hearthLight);
    group.add(hearthGroup);
    addCollider(14.1, 15.8, -32.0, -27.2, DAIS_Y + 4.0, 'hearth_fireplace');

    // ==================== 8. Four Distinct House Long Tables (41m each) + InstancedMesh Feast ====================
    const TABLE_LEN = 41.0;
    const TABLE_Z0 = 2.0; // spans z = -18.5 .. +22.5
    const interactiveCandelabras = [];
    const magicPlatters = [];

    // Collect InstancedMesh transform arrays for feast dishes (fast & varied!)
    const plattersM = [];
    const gobletsM = [];
    const chickensM = [];
    const breadsM = [];
    const applesM = [];
    const pumpkinsM = [];
    const cakesM = [];
    const pitchersM = [];
    const bowlsM = [];
    const dummy = new THREE.Object3D();

    // Seeded pseudo-random so each table has a unique, organic feast arrangement (never copy-pasted!)
    let seed = 1337;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    HOUSES.forEach(function (house, hIdx) {
      const tx = house.x;
      const runnerMat = new THREE.MeshStandardMaterial({
        color: house.primary,
        roughness: 0.88,
        metalness: 0.04
      });
      const runnerTrimMat = new THREE.MeshStandardMaterial({
        color: house.accent,
        roughness: 0.55,
        metalness: 0.45
      });

      // Multi-plank beveled oak tabletop (3 distinct long planks + mitered edge aprons)
      [-0.44, 0, 0.44].forEach(function (px) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.095, TABLE_LEN), oakMat);
        plank.position.set(tx + px, 0.80, TABLE_Z0);
        plank.receiveShadow = !isMobile;
        group.add(plank);
      });
      const apron = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, TABLE_LEN - 0.16), darkOakMat);
      apron.position.set(tx, 0.70, TABLE_Z0);
      group.add(apron);

      // House embroidered table runner down center
      const runner = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.014, TABLE_LEN - 0.8), runnerMat);
      runner.position.set(tx, 0.855, TABLE_Z0);
      group.add(runner);
      [-0.21, 0.21].forEach(function (rx) {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.016, TABLE_LEN - 0.8), runnerTrimMat);
        trim.position.set(tx + rx, 0.856, TABLE_Z0);
        group.add(trim);
      });

      // Carved oak trestle supports + horizontal stretcher beam + forged iron brackets
      const stretcher = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, TABLE_LEN - 1.6), darkOakMat);
      stretcher.position.set(tx, 0.28, TABLE_Z0);
      group.add(stretcher);

      for (let tz = -17.5; tz <= 21.5; tz += 3.9) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.72, 0.18), darkOakMat);
        leg.position.set(tx, 0.36, tz);
        group.add(leg);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.10, 0.28), darkOakMat);
        foot.position.set(tx, 0.05, tz);
        group.add(foot);
        const ironBracket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.24), forgedIronMat);
        ironBracket.position.set(tx, 0.28, tz);
        group.add(ironBracket);
      }

      // Dual oak benches along both sides of each house table
      [-1.12, 1.12].forEach(function (bxOff) {
        const benchTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, TABLE_LEN - 0.6), oakMat);
        benchTop.position.set(tx + bxOff, 0.46, TABLE_Z0);
        group.add(benchTop);
        for (let bz = -17.0; bz <= 21.0; bz += 4.75) {
          const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.12), darkOakMat);
          bLeg.position.set(tx + bxOff, 0.22, bz);
          group.add(bLeg);
        }
      });

      // Exact table + benches collider (leaves clean 2.4m~4.8m walkable aisles between every table!)
      addCollider(tx - 1.38, tx + 1.38, -18.7, 22.7, 1.35, 'house_table_' + house.id);

      // Populate varied banquet feast dishes along each 41m table
      for (let fz = -17.4; fz <= 21.6; fz += 1.55) {
        // Leave one special magic empty platter per table for the "Magic Feast Summon" interaction
        const isMagicSlot = Math.abs(fz - (hIdx % 2 === 0 ? 11.5 : -6.5)) < 0.8;
        if (isMagicSlot) {
          const mGroup = new THREE.Group();
          mGroup.position.set(tx, 0.86, fz);
          const mPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.04, 14), silverMat);
          mGroup.add(mPlate);
          const summonedFood = new THREE.Group();
          summonedFood.visible = false;
          const roast = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 10, 8),
            new THREE.MeshStandardMaterial({ color: 0xa65c28, roughness: 0.45 })
          );
          roast.scale.set(1.35, 0.85, 1.0);
          roast.position.y = 0.14;
          summonedFood.add(roast);
          const garnish = new THREE.Mesh(
            new THREE.TorusGeometry(0.22, 0.035, 6, 12),
            new THREE.MeshStandardMaterial({ color: 0x3b7a38, roughness: 0.78 })
          );
          garnish.rotation.x = Math.PI / 2;
          garnish.position.y = 0.05;
          summonedFood.add(garnish);
          mGroup.add(summonedFood);
          group.add(mGroup);
          magicPlatters.push({
            id: 'magic_platter_' + hIdx,
            group: mGroup,
            food: summonedFood,
            summoned: false,
            pos: new THREE.Vector3(tx, 0.9, fz),
            houseName: house.name
          });
          continue;
        }

        // Silver platter
        dummy.position.set(tx + (rand() - 0.5) * 0.24, 0.87, fz + (rand() - 0.5) * 0.25);
        dummy.rotation.set(0, rand() * Math.PI * 2, 0);
        const ps = 0.82 + rand() * 0.42;
        dummy.scale.set(ps, 1, ps * (0.85 + rand() * 0.3));
        dummy.updateMatrix();
        plattersM.push(dummy.matrix.clone());

        // Goblets on left and right sides
        [-0.46, 0.46].forEach(function (gx) {
          if (rand() > 0.18) {
            dummy.position.set(tx + gx + (rand() - 0.5) * 0.10, 0.95, fz + (rand() - 0.5) * 0.35);
            dummy.rotation.set(0, rand() * Math.PI * 2, 0);
            const gs = 0.85 + rand() * 0.3;
            dummy.scale.set(gs, gs, gs);
            dummy.updateMatrix();
            gobletsM.push(dummy.matrix.clone());
          }
        });

        // Varied main dish / fruit / bakery per slot
        const dishRoll = (Math.floor(rand() * 7) + hIdx) % 7;
        dummy.position.set(tx + (rand() - 0.5) * 0.22, 0.96, fz + (rand() - 0.5) * 0.22);
        dummy.rotation.set(0, rand() * Math.PI * 2, 0);
        const ds = 0.82 + rand() * 0.38;
        dummy.scale.set(ds, ds, ds);
        dummy.updateMatrix();
        if (dishRoll === 0) chickensM.push(dummy.matrix.clone());
        else if (dishRoll === 1) breadsM.push(dummy.matrix.clone());
        else if (dishRoll === 2) applesM.push(dummy.matrix.clone());
        else if (dishRoll === 3) pumpkinsM.push(dummy.matrix.clone());
        else if (dishRoll === 4) cakesM.push(dummy.matrix.clone());
        else if (dishRoll === 5) pitchersM.push(dummy.matrix.clone());
        else bowlsM.push(dummy.matrix.clone());
      }

      // Interactive brass table candelabra (2 per inner table = 4 total)
      if (hIdx === 1 || hIdx === 2) {
        [15.0, -9.5].forEach(function (cz, ci) {
          const cGrp = new THREE.Group();
          cGrp.position.set(tx, 0.85, cz);
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 0.52, 8), brassMat);
          stem.position.y = 0.26;
          cGrp.add(stem);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.03), brassMat);
          arm.position.y = 0.46;
          cGrp.add(arm);
          const flames = [];
          [-0.16, 0, 0.16].forEach(function (fx) {
            const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.16, 6), new THREE.MeshStandardMaterial({ color: 0xf4ebd6, roughness: 0.75 }));
            stick.position.set(fx, 0.56, 0);
            cGrp.add(stick);
            const fl = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 6), new THREE.MeshBasicMaterial({ color: 0xffe48a }));
            fl.position.set(fx, 0.68, 0);
            cGrp.add(fl);
            flames.push(fl);
          });
          group.add(cGrp);
          interactiveCandelabras.push({
            id: 'candelabra_' + hIdx + '_' + ci,
            group: cGrp,
            flames: flames,
            lit: true,
            pos: new THREE.Vector3(tx, 1.2, cz)
          });
        });
      }
    });

    // Helper to build InstancedMesh from matrix list
    function buildInst(geo, mat, matrices) {
      if (!matrices.length) return null;
      const im = new THREE.InstancedMesh(geo, mat, matrices.length);
      for (let i = 0; i < matrices.length; i++) im.setMatrixAt(i, matrices[i]);
      im.instanceMatrix.needsUpdate = true;
      group.add(im);
      return im;
    }

    buildInst(new THREE.CylinderGeometry(0.24, 0.20, 0.035, 10), silverMat, plattersM);
    buildInst(new THREE.CylinderGeometry(0.055, 0.038, 0.18, 7), brassMat, gobletsM);
    const chickenGeo = new THREE.SphereGeometry(0.14, 8, 6);
    chickenGeo.scale(1.35, 0.82, 0.95);
    buildInst(chickenGeo, new THREE.MeshStandardMaterial({ color: 0xa45622, roughness: 0.46 }), chickensM);
    const breadGeo = new THREE.SphereGeometry(0.13, 8, 6);
    breadGeo.scale(1.45, 0.68, 0.85);
    buildInst(breadGeo, new THREE.MeshStandardMaterial({ color: 0xb98242, roughness: 0.86 }), breadsM);
    buildInst(new THREE.SphereGeometry(0.075, 7, 6), new THREE.MeshStandardMaterial({ color: 0xa82424, roughness: 0.42 }), applesM);
    const pumpkinGeo = new THREE.SphereGeometry(0.14, 9, 7);
    pumpkinGeo.scale(1.15, 0.82, 1.15);
    buildInst(pumpkinGeo, new THREE.MeshStandardMaterial({ color: 0xc9681e, roughness: 0.72 }), pumpkinsM);
    buildInst(new THREE.CylinderGeometry(0.15, 0.16, 0.13, 10), new THREE.MeshStandardMaterial({ color: 0xe6cda6, roughness: 0.78 }), cakesM);
    buildInst(new THREE.CylinderGeometry(0.06, 0.09, 0.26, 8), silverMat, pitchersM);
    buildInst(new THREE.CylinderGeometry(0.13, 0.08, 0.09, 9), new THREE.MeshStandardMaterial({ color: 0xc4a97d, roughness: 0.65 }), bowlsM);

    // Carved Old Seat Mark under the 13th Candle (Table 1, x = -4.2, z = -4.5)
    const carvedMark = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.22),
      new THREE.MeshBasicMaterial({ color: 0xaed4ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    carvedMark.rotation.x = -Math.PI / 2;
    carvedMark.position.set(-4.2, 0.862, -4.5);
    carvedMark.name = 'GreatHall_CarvedSeatMark';
    group.add(carvedMark);

    // ==================== 9. Walkable Floor Height Function (Smooth 4-Step Dais Stairs) ====================
    function getFloorY(x, z) {
      if (z <= -25.2) return DAIS_Y;
      if (z < -23.4 && Math.abs(x) <= 11.2) {
        const t = Math.max(0, Math.min(1, (-23.4 - z) / 1.8));
        return t * DAIS_Y;
      }
      return 0;
    }

    function setMainDoorOpen(flag) {
      mainDoorOpen = Boolean(flag);
      return mainDoorOpen;
    }

    function update(dt, elapsed, reducedMotion) {
      const target = mainDoorOpen ? 1 : 0;
      mainDoorProgress += (target - mainDoorProgress) * Math.min(1, dt * 3.8);
      const swingAngle = mainDoorProgress * (Math.PI * 0.46);
      leftDoorPivot.rotation.y = -swingAngle;
      rightDoorPivot.rotation.y = swingAngle;
      mainDoorCollider.active = mainDoorProgress < 0.55;
      if (mainDoorCollider.debugMesh) mainDoorCollider.debugMesh.visible = mainDoorCollider.active;

      if (!reducedMotion) {
        for (let i = 0; i < torchFlames.length; i++) {
          const tf = torchFlames[i];
          const s = 0.88 + Math.sin(elapsed * 9.5 + tf.phase) * 0.16;
          tf.mesh.scale.set(1, s, 1);
        }
        hearthFire.scale.set(1, 0.88 + Math.sin(elapsed * 8.2) * 0.18, 1);
        hearthLight.intensity = 16 + Math.sin(elapsed * 7.4) * 3.5;
      }
    }

    return {
      group: group,
      HOUSES: HOUSES,
      DAIS_Y: DAIS_Y,
      walkableMeshes: walkableMeshes,
      colliders: colliders,
      colliderDebugGroup: colliderDebugGroup,
      bannerInteractables: bannerInteractables,
      interactiveCandelabras: interactiveCandelabras,
      magicPlatters: magicPlatters,
      moonlightBeams: moonlightBeams,
      carvedMark: carvedMark,
      rosterMesh: rosterMesh,
      getFloorY: getFloorY,
      setMainDoorOpen: setMainDoorOpen,
      isMainDoorOpen: function () { return mainDoorOpen; },
      update: update
    };
  }

  window.HogwartsApp.GreatHallArchitecture = {
    create: createGreatHallArchitecture,
    HOUSES: HOUSES
  };
})();
