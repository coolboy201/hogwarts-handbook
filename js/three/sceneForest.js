/* ============================================================
   js/three/sceneForest.js — 场景四：3D 禁林（林缘、空心树、溪桥岔路与林中小屋）
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  function createForestScene(THREE, textures, options) {
    const isMobile = Boolean(options && options.isMobile);
    const quality = (options && options.quality) || (isMobile ? 'low' : 'high');

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101c28);
    scene.fog = new THREE.FogExp2(0x12202d, quality === 'low' ? 0.018 : 0.021);
    if (options && options.envMap) {
      scene.environment = options.envMap;
    }

    // 冷色月光 + 柔和天空/地面漫反射（保留神秘冷雾，路面与岔路全程清晰可读）
    const hemi = new THREE.HemisphereLight(0x94bce6, 0x3b483d, 1.15);
    scene.add(hemi);
    const ambient = new THREE.AmbientLight(0xcbe0f5, 0.36);
    scene.add(ambient);

    const moonDir = new THREE.DirectionalLight(0xa8ccf4, 1.35);
    moonDir.position.set(-14, 24, 10);
    if (quality !== 'low') {
      moonDir.castShadow = true;
      moonDir.shadow.mapSize.set(1024, 1024);
    }
    scene.add(moonDir);

    // 材质
    const earthMat = new THREE.MeshStandardMaterial({ color: 0x2c362c, roughness: 0.92, metalness: 0.02 });
    const pathMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      color: 0x555c58,
      roughness: 0.72,
      metalness: 0.06
    });
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x382e26, roughness: 0.9, metalness: 0.02 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x233b30, roughness: 0.74, metalness: 0.05 });
    const dampWoodMat = new THREE.MeshStandardMaterial({
      map: textures.aged_wood_bench || null,
      color: 0x563f2c,
      roughness: 0.78,
      metalness: 0.05
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      color: 0x6c7782,
      roughness: 0.76,
      metalness: 0.08
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x1e425c,
      emissive: 0x0e2336,
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.35,
      transparent: true,
      opacity: 0.86
    });

    // 1. 地形基底与主路/岔路
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(76, 84), earthMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -2);
    ground.receiveShadow = true;
    ground.userData = { walkable: true };
    scene.add(ground);
    const walkableMeshes = [ground];

    // 林缘石路逐渐过渡为林间湿土路
    const stoneRoad = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 11), pathMat);
    stoneRoad.position.set(0, 0.03, 19.5);
    stoneRoad.receiveShadow = true;
    stoneRoad.userData = { walkable: true };
    scene.add(stoneRoad);
    walkableMeshes.push(stoneRoad);

    const dirtTrail = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.04, 29), new THREE.MeshStandardMaterial({ color: 0x453b31, roughness: 0.88 }));
    dirtTrail.position.set(0, 0.02, 0.5);
    dirtTrail.receiveShadow = true;
    dirtTrail.userData = { walkable: true };
    scene.add(dirtTrail);
    walkableMeshes.push(dirtTrail);

    // 桥边东侧短岔路（沿溪流行走十几步至湿石，再自然接回主路）
    const forkTrail = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.04, 2.2), new THREE.MeshStandardMaterial({ color: 0x463d33, roughness: 0.86 }));
    forkTrail.position.set(6.0, 0.02, -1.7);
    forkTrail.userData = { walkable: true };
    scene.add(forkTrail);
    walkableMeshes.push(forkTrail);

    // 2. 林缘：远景城堡灯影、歪斜木牌与低挂暖光提灯（照出泥地脚印）
    const castleBeacon = new THREE.PointLight(0xffca7a, 24, 18, 2);
    castleBeacon.position.set(0, 4.2, 26.5);
    scene.add(castleBeacon);
    const returnSign = window.HogwartsApp.Models.createSignPlaque(THREE, '返回城堡石路', '魔药教室 · 主廊方向', '#d9b566');
    returnSign.position.set(0, 2.2, 23.6);
    returnSign.rotation.y = Math.PI;
    scene.add(returnSign);

    const edgePost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 8), dampWoodMat);
    edgePost.position.set(1.9, 1.2, 14.2);
    edgePost.rotation.z = -0.09;
    scene.add(edgePost);
    const edgeLanternBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd185 }));
    edgeLanternBulb.position.set(1.65, 1.65, 14.2);
    scene.add(edgeLanternBulb);
    const edgeLanternLight = new THREE.PointLight(0xffb95c, 22, 13, 2);
    edgeLanternLight.position.set(1.65, 1.65, 14.2);
    scene.add(edgeLanternLight);

    // 3. 密林古树（实例化重复树木，移动端自动降低密度保帧率）
    const treeCoords = [
      [-6.5, 14], [6.8, 13], [-5.2, 9.5], [5.4, 9.0], [-7.8, 5.5], [6.2, 4.2],
      [-5.6, 0.8], [5.6, 1.4], [-7.4, -2.0], [12.8, -1.5], [12.0, -5.8],
      [-6.8, -8.5], [6.4, -8.8], [-8.2, -13.5], [7.8, -13.2], [-7.5, -19.5], [7.5, -19.0],
      [-11.5, 6.5], [11.2, 7.5], [-11.8, -6.5], [11.5, -9.8], [-3.2, -23.0], [3.6, -23.2]
    ];
    const usedTrees = quality === 'low' ? treeCoords.slice(0, 15) : treeCoords;
    const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.36, 0.54, 7.8, 10), barkMat, usedTrees.length);
    const canopyInst = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 5.6, 9), leafMat, usedTrees.length);
    const dummy = new THREE.Object3D();
    usedTrees.forEach(function (tc, i) {
      const s = 0.85 + (i % 3) * 0.24;
      dummy.position.set(tc[0], 3.8 * s, tc[1]);
      dummy.scale.set(s, s, s);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tc[0], 7.4 * s, tc[1]);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(i, dummy.matrix);
    });
    scene.add(trunkInst);
    scene.add(canopyInst);

    // 4. 空心树（根部形成一眼可辨的拱形；显影巡林簿后树根缝隙渗出微弱蓝光，露出巡林徽记）
    const hollowGroup = new THREE.Group();
    hollowGroup.position.set(-3.1, 0, 4.8);
    scene.add(hollowGroup);

    const hTrunkL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 5.8, 10), barkMat);
    hTrunkL.position.set(-0.62, 2.9, 0);
    hTrunkL.rotation.z = -0.14;
    hollowGroup.add(hTrunkL);

    const hTrunkR = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 5.8, 10), barkMat);
    hTrunkR.position.set(0.62, 2.9, 0);
    hTrunkR.rotation.z = 0.14;
    hollowGroup.add(hTrunkR);

    const hArchTop = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.95, 3.6, 12), barkMat);
    hArchTop.position.set(0, 4.6, 0);
    hollowGroup.add(hArchTop);

    const hCanopy = new THREE.Mesh(new THREE.ConeGeometry(3.1, 4.6, 10), leafMat);
    hCanopy.position.set(0, 7.6, 0);
    hollowGroup.add(hCanopy);

    const blueCrestGlow = new THREE.PointLight(0x52b8ff, 0, 7.5, 2);
    blueCrestGlow.position.set(0.15, 0.55, 0.35);
    hollowGroup.add(blueCrestGlow);

    const crestMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16),
      new THREE.MeshStandardMaterial({ color: 0xd9b566, emissive: 0x3b96e8, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.85 })
    );
    crestMesh.position.set(0.25, 0.16, 0.42);
    crestMesh.rotation.x = 0.35;
    crestMesh.visible = false;
    hollowGroup.add(crestMesh);

    // 5. 溪水、浅色河石与磨损木桥（桥中央正对远处的暖光林中小屋）
    const creek = new THREE.Mesh(new THREE.PlaneGeometry(42, 3.6), waterMat);
    creek.rotation.x = -Math.PI / 2;
    creek.position.set(2, 0.04, -4.5);
    scene.add(creek);

    const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x8ea0ab, roughness: 0.45 });
    for (let i = 0; i < 10; i++) {
      const stone = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (i % 3) * 0.06, 8, 6), pebbleMat);
      stone.scale.set(1.3, 0.35, 1.0);
      stone.position.set(-4.5 + i * 1.4, 0.02, -4.5 + Math.sin(i) * 0.8);
      scene.add(stone);
    }

    // 磨损木桥（可顺利通行，宽度 2.4m）
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(0, 0.16, -4.5);
    scene.add(bridgeGroup);
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 4.4), dampWoodMat);
    bridgeDeck.receiveShadow = true;
    bridgeDeck.userData = { walkable: true };
    bridgeGroup.add(bridgeDeck);
    walkableMeshes.push(bridgeDeck);

    [-1.18, 1.18].forEach(function (rx) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 4.3), dampWoodMat);
      rail.position.set(rx, 0.78, 0);
      bridgeGroup.add(rail);
      [-1.9, 0, 1.9].forEach(function (pz) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), dampWoodMat);
        post.position.set(rx, 0.42, pz);
        bridgeGroup.add(post);
      });
    });

    // 东侧溪畔湿石与可选道具「脱落的巡林记录」
    const dampRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), stoneMat);
    dampRock.scale.set(1.2, 0.55, 1.0);
    dampRock.position.set(9.8, 0.24, -2.1);
    scene.add(dampRock);

    const loosePageMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.02, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf1e3c4, emissive: 0x5c4c2a, emissiveIntensity: 0.35, roughness: 0.85 })
    );
    loosePageMesh.position.set(9.72, 0.52, -2.02);
    loosePageMesh.rotation.y = 0.42;
    scene.add(loosePageMesh);

    const loosePageLight = new THREE.PointLight(0xffe0a3, 5.5, 4.5, 2);
    loosePageLight.position.set(9.72, 1.1, -2.02);
    scene.add(loosePageLight);

    // 6. 林中小屋（湿木板、石砌基脚、旧玻璃窗、可推开同步更新碰撞的木门、室内提灯与受潮巡林簿）
    const cabin = new THREE.Group();
    cabin.position.set(0, 0, -17.0);
    scene.add(cabin);

    const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 5.6), dampWoodMat);
    cabinFloor.position.set(0, 0.09, 0);
    cabinFloor.receiveShadow = true;
    cabinFloor.userData = { walkable: true };
    cabin.add(cabinFloor);
    walkableMeshes.push(cabinFloor);

    // 石砌基脚与湿木四墙（南墙留宽敞门洞 x in [-0.95, +0.95]）
    const cBackWall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.2, 0.24), dampWoodMat);
    cBackWall.position.set(0, 1.68, -2.7);
    cabin.add(cBackWall);

    const cLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 5.6), dampWoodMat);
    cLeftWall.position.set(-3.1, 1.68, 0);
    cabin.add(cLeftWall);

    const cRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 5.6), dampWoodMat);
    cRightWall.position.set(3.1, 1.68, 0);
    cabin.add(cRightWall);

    const cFrontL = new THREE.Mesh(new THREE.BoxGeometry(2.25, 3.2, 0.24), dampWoodMat);
    cFrontL.position.set(-2.08, 1.68, 2.7);
    cabin.add(cFrontL);

    const cFrontR = new THREE.Mesh(new THREE.BoxGeometry(2.25, 3.2, 0.24), dampWoodMat);
    cFrontR.position.set(2.08, 1.68, 2.7);
    cabin.add(cFrontR);

    const cFrontTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 0.26), dampWoodMat);
    cFrontTop.position.set(0, 2.84, 2.7);
    cabin.add(cFrontTop);

    // 尖顶屋面（在木桥上能清楚看见剪影）
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.5, 4), new THREE.MeshStandardMaterial({ color: 0x26221e, roughness: 0.88 }));
    roof.position.set(0, 4.45, 0);
    roof.rotation.y = Math.PI / 4;
    cabin.add(roof);

    // 前窗玻璃（点亮室内提灯后从屋外与木桥都能看到温暖窗光）
    const windowGlowMat = new THREE.MeshBasicMaterial({ color: 0x4b3f2f });
    [-2.05, 2.05].forEach(function (wx) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.95), windowGlowMat);
      win.position.set(wx, 1.75, 2.84);
      cabin.add(win);
    });

    // 屋外门廊微弱指引灯（确保桥上就能认出小屋位置）
    const porchLight = new THREE.PointLight(0xf6b868, 14, 14, 2);
    porchLight.position.set(0, 2.55, 3.35);
    cabin.add(porchLight);

    // 可推开木门（铰链在右侧，开门时同步放开碰撞）
    const doorPivot = new THREE.Group();
    doorPivot.position.set(0.95, 0.18, 2.7);
    cabin.add(doorPivot);
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.25, 0.12), new THREE.MeshStandardMaterial({ color: 0x442f1e, roughness: 0.74 }));
    doorLeaf.position.set(-0.95, 1.12, 0);
    doorPivot.add(doorLeaf);

    // 室内木桌、提灯、旧外套、粗略林区地图与受潮巡林簿
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.88, 0.95), dampWoodMat);
    desk.position.set(0, 0.62, -1.1);
    cabin.add(desk);

    const wallMap = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.85), new THREE.MeshStandardMaterial({ color: 0xdccaa4, roughness: 0.88 }));
    wallMap.position.set(-1.35, 1.85, -2.54);
    cabin.add(wallMap);

    const lanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.28, 10), new THREE.MeshStandardMaterial({ color: 0x3a3228, metalness: 0.75, roughness: 0.35 }));
    lanternBody.position.set(-0.55, 1.2, -1.05);
    cabin.add(lanternBody);

    const lanternGlassMat = new THREE.MeshBasicMaterial({ color: 0x554938 });
    const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.16, 10), lanternGlassMat);
    lanternGlass.position.set(-0.55, 1.2, -1.05);
    cabin.add(lanternGlass);

    const cabinLanternLight = new THREE.PointLight(0xffc36e, 3.5, 12, 2);
    cabinLanternLight.position.set(-0.55, 1.55, -0.95);
    cabin.add(cabinLanternLight);

    const patrolLogMat = new THREE.MeshStandardMaterial({ color: 0xd9ccb0, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.88 });
    const patrolLogMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.34), patrolLogMat);
    patrolLogMesh.position.set(0.22, 1.08, -1.02);
    cabin.add(patrolLogMesh);

    // 7. 玩家、状态与动态门碰撞
    const player = {
      pos: new THREE.Vector3(0, 1.65, 20.5),
      yaw: 0,
      pitch: -0.04,
      velY: 0,
      target: null,
      radius: 0.34
    };

    let doorOpen = false;
    let doorAngle = 0;
    let lanternLit = false;
    let bushRustled = false;
    let stepAccum = 0;

    function getQuestState() {
      const st = window.HogwartsApp.State && window.HogwartsApp.State.get();
      return (st && st.mistQuest) || {
        hasPotion: false,
        logDeveloped: false,
        hasLoosePage: false,
        hasCrest: false,
        completed: false
      };
    }

    function canStandAt(x, z) {
      // 整体林区边界
      if (z > 23.2 || z < -19.2) return false;

      // 溪流区 (z in [-6.1, -2.9])：只允许走木桥 (|x| <= 1.05) 或东侧岔路未下水区
      if (z > -6.1 && z < -2.9) {
        if (Math.abs(x) > 1.05) return false;
      }

      // 常规可行走横向走廊（含桥边东侧岔路 x up to +10.6）
      const inForkZ = z >= -2.9 && z <= 0.2;
      const maxX = inForkZ ? 10.6 : 4.6;
      const minX = -4.6;
      if (x < minX || x > maxX) return false;

      // 小屋墙壁与门洞碰撞（小屋范围 x: -3.2..3.2, z: -19.7..-14.1）
      const inCabinX = Math.abs(x) <= 3.3;
      if (inCabinX && z < -13.95 && z > -14.65) {
        const inDoorway = Math.abs(x) <= 0.78;
        if (!inDoorway || !doorOpen) return false;
      }
      if (z <= -14.65) {
        if (Math.abs(x) > 2.68 || z < -19.1) return false;
        // 室内木桌碰撞
        if (Math.abs(x) < 1.15 && z > -18.75 && z < -17.35) return false;
      }
      return true;
    }

    function toggleDoor() {
      doorOpen = !doorOpen;
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playDoor();
      return doorOpen;
    }

    function lightLantern() {
      if (lanternLit) return false;
      lanternLit = true;
      lanternGlassMat.color.setHex(0xffe09a);
      windowGlowMat.color.setHex(0xffc975);
      cabinLanternLight.intensity = 28;
      if (window.HogwartsApp.Sound && window.HogwartsApp.Sound.playLanternClick) {
        window.HogwartsApp.Sound.playLanternClick();
      }
      return true;
    }

    function syncVisuals() {
      const q = getQuestState();
      loosePageMesh.visible = !q.hasLoosePage;
      loosePageLight.intensity = q.hasLoosePage ? 0 : 5.5;
      const showCrest = q.logDeveloped && !q.hasCrest;
      crestMesh.visible = showCrest;
      blueCrestGlow.intensity = showCrest ? 14 : 0;
      if (q.logDeveloped) {
        patrolLogMat.emissive.setHex(0x3a8de0);
        patrolLogMat.emissiveIntensity = 0.55;
      }
    }

    function update(dt, elapsed, camera, keys, reducedMotion, joyVec) {
      syncVisuals();

      // 门扇平滑开合
      const targetDoorAngle = doorOpen ? -1.45 : 0;
      doorAngle += (targetDoorAngle - doorAngle) * Math.min(1, dt * 6);
      doorPivot.rotation.y = doorAngle;

      // 空心树蓝光微弱脉冲
      const q = getQuestState();
      if (q.logDeveloped && !q.hasCrest && !reducedMotion) {
        blueCrestGlow.intensity = 12 + Math.sin(elapsed * 3.2) * 3.5;
      }

      // 移动与跳跃
      const sprint = keys && (keys.ShiftLeft || keys.ShiftRight) ? 1.45 : 1.0;
      const speed = 3.4 * sprint;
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

      let movedDist = 0;
      if (moveVec.lengthSq() > 0.001) {
        player.target = null;
        if (moveVec.length() > 1) moveVec.normalize();
        moveVec.multiplyScalar(speed * dt);
        const nx = player.pos.x + moveVec.x;
        const nz = player.pos.z + moveVec.z;
        const ox = player.pos.x;
        const oz = player.pos.z;
        if (canStandAt(nx, player.pos.z)) player.pos.x = nx;
        if (canStandAt(player.pos.x, nz)) player.pos.z = nz;
        movedDist = Math.hypot(player.pos.x - ox, player.pos.z - oz);
      } else if (player.target) {
        const toT = new THREE.Vector3(player.target.x - player.pos.x, 0, player.target.z - player.pos.z);
        const dist = toT.length();
        if (dist < 0.25) {
          player.target = null;
        } else {
          toT.normalize().multiplyScalar(Math.min(dist, speed * dt));
          const ox = player.pos.x;
          const oz = player.pos.z;
          if (canStandAt(player.pos.x + toT.x, player.pos.z)) player.pos.x += toT.x;
          if (canStandAt(player.pos.x, player.pos.z + toT.z)) player.pos.z += toT.z;
          movedDist = Math.hypot(player.pos.x - ox, player.pos.z - oz);
          if (movedDist < 0.001) player.target = null;
        }
      }

      // 跳跃物理
      const baseGroundY = (player.pos.z > -6.6 && player.pos.z < -2.4 && Math.abs(player.pos.x) < 1.3) ? 1.80 : 1.65;
      if (player.pos.y > baseGroundY || player.velY > 0) {
        player.velY -= 12.5 * dt;
        player.pos.y += player.velY * dt;
        if (player.pos.y <= baseGroundY) {
          player.pos.y = baseGroundY;
          player.velY = 0;
        }
      } else {
        player.pos.y += (baseGroundY - player.pos.y) * Math.min(1, dt * 10);
      }

      // 脚步声与地点空间声景
      const onBridge = player.pos.z > -6.6 && player.pos.z < -2.4 && Math.abs(player.pos.x) < 1.3;
      const inCabin = player.pos.z < -14.3 && Math.abs(player.pos.x) < 3.1;
      const streamProx = Math.max(0, 1 - Math.abs(player.pos.z + 4.5) / 10.5);
      if (window.HogwartsApp.Sound && window.HogwartsApp.Sound.setForestZone) {
        window.HogwartsApp.Sound.setForestZone(inCabin ? 'cabin' : (onBridge ? 'bridge' : 'edge'), streamProx);
      }

      stepAccum += movedDist;
      if (stepAccum > 1.35) {
        stepAccum = 0;
        if (window.HogwartsApp.Sound) {
          if (onBridge && window.HogwartsApp.Sound.playWoodStep) window.HogwartsApp.Sound.playWoodStep(true);
          else if (inCabin && window.HogwartsApp.Sound.playWoodStep) window.HogwartsApp.Sound.playWoodStep(false);
          else if (window.HogwartsApp.Sound.playStep) window.HogwartsApp.Sound.playStep();
        }
      }

      // 远处灌木晃动氛围音效（单次触发）
      if (!bushRustled && player.pos.z < 1.5 && player.pos.z > -2.5) {
        bushRustled = true;
        if (window.HogwartsApp.Sound && window.HogwartsApp.Sound.playBushRustle) {
          window.HogwartsApp.Sound.playBushRustle();
        }
      }

      camera.position.lerp(player.pos, Math.min(1, dt * 10));
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;

      // 交互提示判定
      let promptItem = null;
      if (player.pos.z > 21.0) {
        promptItem = { action: 'exit_to_castle', label: '沿石路返回城堡走廊' };
      } else if (!q.hasLoosePage && Math.hypot(player.pos.x - 9.72, player.pos.z + 2.02) < 2.2) {
        promptItem = { action: 'pickup_loose_page', label: '拾取「脱落的巡林记录」' };
      } else if (q.logDeveloped && !q.hasCrest && Math.hypot(player.pos.x + 2.85, player.pos.z - 5.1) < 2.4) {
        promptItem = { action: 'pickup_crest', label: '拾取空心树下的「巡林徽记」' };
      } else if (Math.hypot(player.pos.x, player.pos.z + 14.3) < 2.0) {
        promptItem = { action: 'toggle_cabin_door', label: doorOpen ? '掩上小屋木门' : '推开小屋木门' };
      } else if (inCabin && Math.hypot(player.pos.x + 0.55, player.pos.z + 18.05) < 1.9 && !lanternLit) {
        promptItem = { action: 'light_cabin_lantern', label: '点亮桌上的提灯' };
      } else if (inCabin && Math.hypot(player.pos.x - 0.22, player.pos.z + 18.02) < 2.1) {
        promptItem = {
          action: 'inspect_patrol_log',
          label: q.logDeveloped ? '再次查看已显影的巡林簿' : (q.hasPotion ? '对巡林簿使用「显影药水」' : '查看受潮的巡林簿')
        };
      }

      return {
        promptItem: promptItem,
        doorOpen: doorOpen,
        lanternLit: lanternLit,
        zone: inCabin ? 'cabin' : (onBridge ? 'bridge' : 'forest')
      };
    }

    return {
      scene: scene,
      walkableMeshes: walkableMeshes,
      player: player,
      canStandAt: canStandAt,
      toggleDoor: toggleDoor,
      lightLantern: lightLantern,
      isDoorOpen: function () { return doorOpen; },
      isLanternLit: function () { return lanternLit; },
      jump: function () {
        if (player.velY === 0) player.velY = 4.2;
      },
      resetEntryPosition: function () {
        player.pos.set(0, 1.65, 20.5);
        player.yaw = 0;
        player.pitch = -0.04;
        player.velY = 0;
        player.target = null;
      },
      setMoveTarget: function (pt) {
        if (canStandAt(pt.x, pt.z)) {
          player.target = new THREE.Vector3(pt.x, 1.65, pt.z);
        }
      },
      adjustLook: function (dyaw, dpitch) {
        player.yaw += dyaw;
        player.pitch = Math.max(-0.55, Math.min(0.45, player.pitch + dpitch));
      },
      update: update
    };
  }

  window.HogwartsApp.SceneForest = {
    create: createForestScene
  };
})();
