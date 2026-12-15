/* ============================================================
   js/three/sceneForest.js — 场景四：3D 禁林（林缘石转泥径、弯道起伏密林、空心老树、溪桥与护林人小屋）
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  function createForestScene(THREE, textures, options) {
    const isMobile = Boolean(options && options.isMobile);
    const quality = (options && options.quality) || (isMobile ? 'low' : 'high');
    const lowSpec = quality === 'low' || isMobile;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f1a26);
    scene.fog = new THREE.FogExp2(0x111f2d, lowSpec ? 0.017 : 0.020);
    if (options && options.envMap) {
      scene.environment = options.envMap;
    }

    /* ---------- 1. 冷蓝灰月光 + 局部暖橙提灯多层布光 ---------- */
    const hemi = new THREE.HemisphereLight(0x8eb8e5, 0x354238, 1.15);
    scene.add(hemi);
    const ambient = new THREE.AmbientLight(0xc2daf2, 0.34);
    scene.add(ambient);

    const moonDir = new THREE.DirectionalLight(0xa4c8f2, 1.38);
    moonDir.position.set(-16, 26, 12);
    if (!lowSpec) {
      moonDir.castShadow = true;
      moonDir.shadow.mapSize.set(1024, 1024);
    }
    scene.add(moonDir);

    /* ---------- 2. 弯道中心线与连续地形高度函数 ---------- */
    const CABIN_X = 0.8;
    const CABIN_Z = -17.2;
    const BRIDGE_Z = -5.5;

    function getTrailCenterX(z) {
      if (z >= 15.5) return 0;
      if (z <= -3.1) return CABIN_X;
      // S 形林间弯道：先向西绕过空心老树坡脊，再向东折出溪桥视野
      const u = (15.5 - z) / (15.5 - (-3.1)); // 0 at forest edge -> 1 at bridgehead
      const base = CABIN_X * u;
      const bend = -1.75 * Math.sin(u * Math.PI * 1.85) * Math.sin(u * Math.PI);
      return base + bend;
    }

    function getGroundY(x, z) {
      // 1) 磨损木桥拱形桥面与两端平缓桥头（z: -7.9 .. -3.1, x 围绕 0.8）
      if (z >= -7.9 && z <= -3.1 && Math.abs(x - CABIN_X) <= 1.6) {
        const bu = (z - (-7.9)) / 4.8; // 0..1
        return 0.14 + Math.sin(bu * Math.PI) * 0.30;
      }
      // 2) 护林人小屋室内地板与两级木台阶
      if (z <= -14.65 && Math.abs(x - CABIN_X) <= 3.3) {
        return 0.36;
      }
      if (z <= -14.05 && z > -14.65 && Math.abs(x - CABIN_X) <= 1.35) {
        return 0.36;
      }
      if (z <= -13.55 && z > -14.05 && Math.abs(x - CABIN_X) <= 1.35) {
        return 0.25;
      }
      // 3) 林间空地（溪北至小屋前）
      if (z < -7.9) {
        return 0.14;
      }
      // 4) 林缘至密林起伏地形：入口缓坡 + 空心树根坡脊 + 弯道下坡至溪桥
      if (z >= 15.5) {
        const eu = Math.min(1, (z - 15.5) / 7.5);
        return 0.18 + eu * 0.32;
      }
      // z in [-3.1, 15.5]: 坡脊顶点在 z = 7.4 (y ≈ 0.72)，两端平滑衔接 0.18 与 0.14
      const ridge = Math.exp(-Math.pow((z - 7.4) / 4.8, 2)) * 0.56;
      const baseSlope = 0.14 + ((z + 3.1) / 18.6) * 0.04;
      return baseSlope + ridge;
    }

    /* ---------- 3. 材质库 ---------- */
    const earthMat = new THREE.MeshStandardMaterial({ color: 0x263128, roughness: 0.94, metalness: 0.02 });
    const mudMat = new THREE.MeshStandardMaterial({ color: 0x3f362c, roughness: 0.86, metalness: 0.06 });
    const wetStoneMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      color: 0x5c666e,
      roughness: 0.68,
      metalness: 0.08
    });
    const darkBarkMat = new THREE.MeshStandardMaterial({ color: 0x2f2721, roughness: 0.88, metalness: 0.04 });
    const dampBarkMat = new THREE.MeshStandardMaterial({ color: 0x3b3129, roughness: 0.82, metalness: 0.05 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e352b, roughness: 0.78, metalness: 0.04 });
    const fernMat = new THREE.MeshStandardMaterial({ color: 0x2a4a34, roughness: 0.84, side: THREE.DoubleSide });
    const fallenLeafMat = new THREE.MeshStandardMaterial({ color: 0x58422b, roughness: 0.9 });
    const dampWoodMat = new THREE.MeshStandardMaterial({
      map: textures.aged_wood_bench || null,
      color: 0x523c2a,
      roughness: 0.78,
      metalness: 0.05
    });
    const rockMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      color: 0x5f6b74,
      roughness: 0.78,
      metalness: 0.06
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x1d435e,
      emissive: 0x0d2438,
      emissiveIntensity: 0.48,
      roughness: 0.14,
      metalness: 0.36,
      transparent: true,
      opacity: 0.86
    });

    const walkableMeshes = [];
    const obstacleColliders = []; // 仅用于实体树干与巨石，绝不包含蕨类/落叶/低矮树根

    /* ---------- 4. 地形网格（真实高低起伏 + 弯道泥路 + 林缘石转泥过渡） ---------- */
    const terrainGeo = new THREE.PlaneGeometry(78, 86, lowSpec ? 28 : 44, lowSpec ? 32 : 52);
    const tPos = terrainGeo.attributes.position;
    if (tPos && tPos.count) {
      for (let i = 0; i < tPos.count; i++) {
        const vx = tPos.getX(i);
        const vy = tPos.getY(i); // 旋转 -PI/2 后对应 -z
        const wz = -vy - 2;
        let h = getGroundY(vx, wz);
        // 溪床下凹
        if (wz > -7.2 && wz < -3.8) {
          h = -0.22;
        } else {
          // 道路两侧自然隆起土坡，让林区边界呈现肉眼可见的地形起伏
          const tc = getTrailCenterX(wz);
          const inClearing = wz < -7.8 && wz > -20.5 && Math.abs(vx - CABIN_X) < 6.0;
          const inFork = wz >= -2.7 && wz <= 0.3 && vx >= tc && vx <= 11.2;
          if (!inClearing && !inFork) {
            const distFromPath = Math.abs(vx - tc);
            if (distFromPath > 3.6) {
              h += Math.min(2.2, (distFromPath - 3.6) * 0.34);
            }
          }
        }
        tPos.setXYZ(i, vx, vy, h);
      }
      terrainGeo.computeVertexNormals();
    }
    const ground = new THREE.Mesh(terrainGeo, earthMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -2);
    ground.receiveShadow = true;
    ground.userData = { walkable: true };
    scene.add(ground);
    walkableMeshes.push(ground);

    // 沿弯道分段铺设路面贴片（近景路面清晰可辨：石板逐渐碎裂过渡到深色泥径）
    for (let z = 22.0; z >= -13.0; z -= 1.25) {
      if (z > -7.6 && z < -3.3) continue; // 桥区由桥面承接
      const cx = getTrailCenterX(z);
      const nextX = getTrailCenterX(z - 1.25);
      const gy = getGroundY(cx, z);
      const isStoneZone = z > 17.5;
      const isTransition = z <= 17.5 && z > 13.8;
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(isStoneZone ? 3.1 : 2.55, 0.05, 1.45),
        isStoneZone ? wetStoneMat : mudMat
      );
      seg.position.set(cx, gy + 0.015, z);
      seg.rotation.y = Math.atan2(nextX - cx, -1.25);
      seg.receiveShadow = true;
      seg.userData = { walkable: true };
      scene.add(seg);
      walkableMeshes.push(seg);

      // 过渡段零星湿石板，体现石路逐渐变成泥路
      if (isTransition) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 0.72), wetStoneMat);
        slab.position.set(cx + ((Math.round(z) % 2 === 0) ? -0.45 : 0.45), gy + 0.025, z + 0.15);
        slab.rotation.y = z * 0.4;
        scene.add(slab);
      }
    }

    // 桥边东侧短岔路（通往湿石旁可选「脱落的巡林记录」，并自然接回主路）
    const forkStart = getTrailCenterX(-1.6);
    const forkTrail = new THREE.Mesh(new THREE.BoxGeometry(10.0 - forkStart, 0.05, 2.0), mudMat);
    forkTrail.position.set((forkStart + 10.0) * 0.5, getGroundY(5.5, -1.6) + 0.02, -1.6);
    forkTrail.userData = { walkable: true };
    scene.add(forkTrail);
    walkableMeshes.push(forkTrail);

    /* ---------- 5. 视角 1：林缘入口（城堡灯影、倾斜旧警示牌、低挂暖色提灯、泥地脚印） ---------- */
    const castleBeacon = new THREE.PointLight(0xffca7a, 24, 18, 2);
    castleBeacon.position.set(0, 4.4, 26.2);
    scene.add(castleBeacon);

    const returnSign = window.HogwartsApp.Models.createSignPlaque(THREE, '返回城堡石路', '北坡码头 · 魔药教室方向', '#d9b566');
    returnSign.position.set(0, getGroundY(0, 23.0) + 2.0, 23.2);
    returnSign.rotation.y = Math.PI;
    scene.add(returnSign);

    // 倾斜旧警示牌与低挂暖橙提灯（照亮泥地湿脚印与入口曲线）
    const entrySignY = getGroundY(2.15, 16.4);
    const warningPost = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 2.35, 8), dampWoodMat);
    warningPost.position.set(2.15, entrySignY + 1.15, 16.4);
    warningPost.rotation.z = -0.14;
    warningPost.rotation.x = 0.05;
    scene.add(warningPost);
    obstacleColliders.push({ x: 2.15, z: 16.4, r: 0.22 });

    const warningBoard = window.HogwartsApp.Models.createSignPlaque(THREE, '禁林 · 切勿离路', '沿提灯主路前行', '#e0b363');
    warningBoard.position.set(2.02, entrySignY + 1.98, 16.35);
    warningBoard.rotation.y = -0.35;
    warningBoard.rotation.z = -0.11;
    scene.add(warningBoard);

    const lanternArm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.06), dampWoodMat);
    lanternArm.position.set(1.85, entrySignY + 1.45, 16.4);
    scene.add(lanternArm);

    const lowLanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.1, 0.24, 8),
      new THREE.MeshBasicMaterial({ color: 0xffc670 })
    );
    lowLanternGlass.position.set(1.62, entrySignY + 1.24, 16.4);
    scene.add(lowLanternGlass);

    const entryLanternLight = new THREE.PointLight(0xff9e44, 24, 14, 2);
    entryLanternLight.position.set(1.62, entrySignY + 1.25, 16.4);
    scene.add(entryLanternLight);

    // 泥地湿脚印（纯视觉装饰，无碰撞）
    for (let f = 0; f < 6; f++) {
      const fz = 16.2 - f * 0.72;
      const fx = getTrailCenterX(fz) + (f % 2 === 0 ? -0.22 : 0.22);
      const print = new THREE.Mesh(
        new THREE.CircleGeometry(0.11, 8),
        new THREE.MeshStandardMaterial({ color: 0x221d18, roughness: 0.32, metalness: 0.18 })
      );
      print.rotation.x = -Math.PI / 2;
      print.position.set(fx, getGroundY(fx, fz) + 0.045, fz);
      scene.add(print);
    }

    /* ---------- 6. 密林深处：断续提灯、裸露可通行树根、岩石、多样化古树与低空薄雾 ---------- */
    // 沿弯道与桥头的断续暖色提灯（引导前进并辅助返程定位）
    const pathLanternCoords = [
      { x: -3.05, z: 9.8, h: 1.55 },
      { x: 2.55, z: 1.2, h: 1.48 },
      { x: -0.95, z: -2.9, h: 1.50 }, // 桥南端返程岔口提灯
      { x: 2.75, z: -8.6, h: 1.52 }   // 桥北端空地入口提灯
    ];
    pathLanternCoords.forEach(function (lc) {
      const ly = getGroundY(lc.x, lc.z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, lc.h + 0.35, 8), dampWoodMat);
      post.position.set(lc.x, ly + (lc.h + 0.35) * 0.5, lc.z);
      post.rotation.z = lc.x < 0 ? 0.08 : -0.08;
      scene.add(post);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffc66e }));
      bulb.position.set(lc.x + (lc.x < 0 ? 0.22 : -0.22), ly + lc.h, lc.z);
      scene.add(bulb);
      const pl = new THREE.PointLight(0xffa64a, 18, 12, 2);
      pl.position.copy(bulb.position);
      scene.add(pl);
    });

    // 穿过路面的裸露低矮树根（完全可通行，绝不形成隐形障碍）
    [11.4, 8.6, 5.2, 1.9].forEach(function (rz, idx) {
      const rx = getTrailCenterX(rz);
      const ry = getGroundY(rx, rz);
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 3.4, 8), dampBarkMat);
      root.rotation.z = Math.PI / 2;
      root.rotation.y = (idx % 2 === 0 ? 0.35 : -0.32);
      root.position.set(rx, ry + 0.03, rz);
      scene.add(root);
    });

    // 实体苔岩（兼作视觉构图与自然边界，带精确圆形碰撞）
    const rockSpecs = [
      { x: -4.2, z: 13.5, r: 1.05, h: 0.9 },
      { x: 3.9, z: 11.2, r: 1.15, h: 1.1 },
      { x: 2.9, z: 6.4, r: 0.95, h: 0.85 },
      { x: -3.2, z: 1.8, r: 1.1, h: 1.0 },
      { x: -4.8, z: -10.4, r: 1.25, h: 1.15 },
      { x: 5.8, z: -11.6, r: 1.2, h: 1.05 }
    ];
    rockSpecs.forEach(function (rk, idx) {
      const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(rk.r, 0), rockMat);
      mesh.scale.set(1.15, rk.h / rk.r, 0.95);
      mesh.position.set(rk.x, getGroundY(rk.x, rk.z) + rk.h * 0.42, rk.z);
      mesh.rotation.set(idx * 0.5, idx * 1.1, 0.15);
      scene.add(mesh);
      obstacleColliders.push({ x: rk.x, z: rk.z, r: rk.r * 0.88 });
    });

    // 可见边界倒木（明确标出道路边缘，替代空气墙）
    const borderLogs = [
      { x: -4.3, z: 17.5, ry: 0.15, len: 5.2 },
      { x: 4.1, z: 14.0, ry: -0.22, len: 4.8 },
      { x: 4.3, z: 4.2, ry: 0.18, len: 4.6 },
      { x: -5.4, z: -14.8, ry: 0.12, len: 6.4 },
      { x: 6.6, z: -15.2, ry: -0.15, len: 6.2 }
    ];
    borderLogs.forEach(function (lg) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, lg.len, 8), darkBarkMat);
      log.rotation.x = Math.PI / 2;
      log.rotation.z = lg.ry;
      log.position.set(lg.x, getGroundY(lg.x, lg.z) + 0.25, lg.z);
      scene.add(log);
    });

    // 多样化密林树群（体量、倾斜方向与间距有明显变化；近景树干加碰撞，手机端减少远景树数）
    const treeSpecs = [
      // 近景沿路两侧（带精确树干碰撞）
      { x: -4.8, z: 19.2, s: 1.15, tiltX: 0.06, tiltZ: -0.08, near: true },
      { x: 4.6, z: 18.5, s: 0.92, tiltX: -0.05, tiltZ: 0.07, near: true },
      { x: -5.2, z: 11.8, s: 1.28, tiltX: 0.08, tiltZ: -0.05, near: true },
      { x: 4.2, z: 8.6, s: 1.05, tiltX: -0.06, tiltZ: 0.09, near: true },
      { x: -4.5, z: 3.1, s: 1.22, tiltX: 0.04, tiltZ: -0.10, near: true },
      { x: 4.8, z: 0.4, s: 0.96, tiltX: -0.07, tiltZ: 0.06, near: true },
      { x: -4.4, z: -8.6, s: 1.18, tiltX: 0.05, tiltZ: -0.07, near: true },
      { x: 5.4, z: -9.2, s: 1.08, tiltX: -0.04, tiltZ: 0.08, near: true },
      { x: -5.6, z: -16.8, s: 1.25, tiltX: 0.07, tiltZ: -0.06, near: true },
      { x: 6.4, z: -17.4, s: 1.12, tiltX: -0.05, tiltZ: 0.05, near: true },
      // 中远景纵深林墙（手机端裁剪部分远景保帧率）
      { x: -8.2, z: 15.0, s: 1.35, tiltX: 0.04, tiltZ: -0.04, near: false },
      { x: 8.0, z: 14.5, s: 1.18, tiltX: -0.05, tiltZ: 0.06, near: false },
      { x: -8.8, z: 7.2, s: 1.42, tiltX: 0.06, tiltZ: -0.07, near: false },
      { x: 8.6, z: 5.8, s: 1.10, tiltX: -0.04, tiltZ: 0.05, near: false },
      { x: -7.9, z: -1.8, s: 1.28, tiltX: 0.05, tiltZ: -0.06, near: false },
      { x: 13.0, z: -1.4, s: 1.20, tiltX: -0.06, tiltZ: 0.04, near: false },
      { x: 12.2, z: -6.2, s: 1.15, tiltX: 0.03, tiltZ: 0.07, near: false },
      { x: -9.5, z: -12.0, s: 1.38, tiltX: 0.05, tiltZ: -0.05, near: false },
      { x: 9.8, z: -12.8, s: 1.26, tiltX: -0.05, tiltZ: 0.06, near: false },
      { x: -3.4, z: -22.8, s: 1.32, tiltX: 0.04, tiltZ: -0.04, near: false },
      { x: 1.2, z: -23.6, s: 1.44, tiltX: -0.03, tiltZ: 0.03, near: false },
      { x: 5.6, z: -22.5, s: 1.24, tiltX: -0.06, tiltZ: 0.05, near: false },
      { x: -12.4, z: 2.0, s: 1.48, tiltX: 0.04, tiltZ: -0.05, near: false },
      { x: 12.6, z: 9.5, s: 1.30, tiltX: -0.04, tiltZ: 0.04, near: false }
    ];
    const usedTrees = lowSpec ? treeSpecs.slice(0, 16) : treeSpecs;
    const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.56, 8.2, 9), darkBarkMat, usedTrees.length);
    const canopyInst = new THREE.InstancedMesh(new THREE.ConeGeometry(2.65, 5.8, 9), leafMat, usedTrees.length);
    const dummy = new THREE.Object3D();
    usedTrees.forEach(function (t, i) {
      const gy = getGroundY(t.x, t.z);
      dummy.position.set(t.x, gy + 3.9 * t.s, t.z);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.rotation.set(t.tiltX, i * 0.8, t.tiltZ);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x + t.tiltZ * -2.2, gy + 7.5 * t.s, t.z + t.tiltX * 2.2);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(i, dummy.matrix);

      if (t.near) {
        obstacleColliders.push({ x: t.x, z: t.z, r: 0.52 * t.s });
      }
    });
    scene.add(trunkInst);
    scene.add(canopyInst);

    // 近景蕨类、落叶与低垂树枝（纯装饰，零碰撞；手机端减半）
    const fernCount = lowSpec ? 14 : 30;
    const fernInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.45, 0.55, 5), fernMat, fernCount);
    for (let i = 0; i < fernCount; i++) {
      const fz = 19.5 - (i / fernCount) * 34;
      const side = (i % 2 === 0 ? -1 : 1);
      const fx = getTrailCenterX(fz) + side * (1.7 + (i % 4) * 0.55);
      dummy.position.set(fx, getGroundY(fx, fz) + 0.2, fz);
      dummy.scale.set(0.9 + (i % 3) * 0.25, 0.7 + (i % 2) * 0.3, 0.9 + (i % 3) * 0.25);
      dummy.rotation.set(0.2 * side, i * 1.3, 0.18 * side);
      dummy.updateMatrix();
      fernInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(fernInst);

    const leafCount = lowSpec ? 18 : 42;
    const leafInst = new THREE.InstancedMesh(new THREE.CircleGeometry(0.16, 6), fallenLeafMat, leafCount);
    for (let i = 0; i < leafCount; i++) {
      const lz = 20.0 - (i / leafCount) * 35;
      const lx = getTrailCenterX(lz) + Math.sin(i * 2.7) * 2.1;
      dummy.position.set(lx, getGroundY(lx, lz) + 0.04, lz);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(-Math.PI / 2, i * 0.9, 0);
      dummy.updateMatrix();
      leafInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(leafInst);

    // 低垂横枝（位于头顶上方 2.8m+，营造林冠压迫与层次感但不挡路）
    [-2.4, 2.5].forEach(function (bx, idx) {
      const bz = idx === 0 ? 11.2 : 3.2;
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 4.4, 7), darkBarkMat);
      branch.rotation.z = Math.PI / 2 + (idx === 0 ? -0.18 : 0.16);
      branch.position.set(bx, getGroundY(bx, bz) + 3.05, bz);
      scene.add(branch);
    });

    // 低处与远景薄雾层（近处路面依然清晰可读）
    const mistLayerCount = lowSpec ? 3 : 6;
    const mistMat = new THREE.MeshBasicMaterial({
      color: 0x6f94b8,
      transparent: true,
      opacity: 0.085,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const mistPlanes = [];
    for (let m = 0; m < mistLayerCount; m++) {
      const mp = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), mistMat);
      mp.rotation.x = -Math.PI / 2;
      mp.position.set(m % 2 === 0 ? -2 : 2.5, 0.42 + (m % 2) * 0.18, 12 - m * 5.4);
      scene.add(mp);
      mistPlanes.push(mp);
    }

    // 7. 地标：空心老树（拱形树根 + 弯道定位地标 + 显影巡林簿后渗出蓝光与巡林徽记）
    const HOLLOW_X = -3.8;
    const HOLLOW_Z = 6.2;
    const hollowY = getGroundY(HOLLOW_X, HOLLOW_Z);
    const hollowGroup = new THREE.Group();
    hollowGroup.position.set(HOLLOW_X, hollowY, HOLLOW_Z);
    scene.add(hollowGroup);
    obstacleColliders.push({ x: HOLLOW_X - 0.65, z: HOLLOW_Z, r: 0.55 });
    obstacleColliders.push({ x: HOLLOW_X + 0.65, z: HOLLOW_Z, r: 0.55 });

    const hTrunkL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 6.2, 10), dampBarkMat);
    hTrunkL.position.set(-0.66, 3.0, 0);
    hTrunkL.rotation.z = -0.15;
    hollowGroup.add(hTrunkL);

    const hTrunkR = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 6.2, 10), dampBarkMat);
    hTrunkR.position.set(0.66, 3.0, 0);
    hTrunkR.rotation.z = 0.15;
    hollowGroup.add(hTrunkR);

    const hArchTop = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 1.02, 3.8, 12), dampBarkMat);
    hArchTop.position.set(0, 4.9, 0);
    hollowGroup.add(hArchTop);

    const hCanopy = new THREE.Mesh(new THREE.ConeGeometry(3.4, 5.0, 10), leafMat);
    hCanopy.position.set(0, 8.1, 0);
    hollowGroup.add(hCanopy);

    // 照亮空心老树轮廓的清冷月光束（帮助去程与返程定位）
    const hollowMoonLight = new THREE.PointLight(0x8ec0f2, 11, 11, 2);
    hollowMoonLight.position.set(0.9, 3.8, 1.1);
    hollowGroup.add(hollowMoonLight);

    // 收敛为树洞局部蓝光（衰减半径 3.8m），走近空心树洞才看清内部细节
    const blueCrestGlow = new THREE.PointLight(0x52b8ff, 0, 3.8, 2);
    blueCrestGlow.position.set(0.15, 0.48, 0.32);
    hollowGroup.add(blueCrestGlow);

    const crestMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16),
      new THREE.MeshStandardMaterial({ color: 0xd9b566, emissive: 0x3b96e8, emissiveIntensity: 0.72, roughness: 0.3, metalness: 0.85 })
    );
    crestMesh.position.set(0.25, 0.18, 0.45);
    crestMesh.rotation.x = 0.35;
    crestMesh.visible = false;
    hollowGroup.add(crestMesh);

    // 经过空心老树时会在远处轻晃的灌木丛（营造悬念，无突脸与追逐）
    const distantBush = new THREE.Group();
    distantBush.position.set(5.6, getGroundY(5.6, 4.2), 4.2);
    for (let b = 0; b < 4; b++) {
      const clump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 + (b % 2) * 0.15, 0), leafMat);
      clump.position.set((b - 1.5) * 0.42, 0.45, (b % 2) * 0.28);
      distantBush.add(clump);
    }
    scene.add(distantBush);

    /* ---------- 7b. 第一章《闭馆前的最后一页》：林缘空地旧石碑与石碑旁的艾琳 NPC ---------- */
    const STELE_X = -2.55;
    const STELE_Z = 15.0;
    const steleY = getGroundY(STELE_X, STELE_Z);
    const steleGroup = new THREE.Group();
    steleGroup.position.set(STELE_X, steleY, STELE_Z);
    const steleStoneMat = new THREE.MeshStandardMaterial({ color: 0x5c666d, roughness: 0.90, metalness: 0.04 });
    const steleMossMat = new THREE.MeshStandardMaterial({ color: 0x3b4f3a, roughness: 0.92, metalness: 0.02 });
    const stelePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 0.62), steleStoneMat);
    stelePlinth.position.y = 0.14;
    steleGroup.add(stelePlinth);
    const steleSlab = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.58, 0.30), steleStoneMat);
    steleSlab.position.y = 1.02;
    steleSlab.rotation.z = 0.03;
    steleSlab.castShadow = true;
    steleGroup.add(steleSlab);
    const steleCap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.34, 4), steleStoneMat);
    steleCap.rotation.y = Math.PI / 4;
    steleCap.position.y = 1.96;
    steleGroup.add(steleCap);
    const steleMoss = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.32), steleMossMat);
    steleMoss.position.set(0, 0.42, 0);
    steleGroup.add(steleMoss);
    const steleLanternGlow = new THREE.PointLight(0x8ec4eb, 4.2, 5.2, 1.8);
    steleLanternGlow.position.set(0.4, 1.35, 0.55);
    steleGroup.add(steleLanternGlow);
    scene.add(steleGroup);

    let forestAileen = null;
    const AILEEN_FX = -1.65;
    const AILEEN_FZ = 14.7;
    if (window.HogwartsApp.Models && window.HogwartsApp.Models.createAileenNPC) {
      forestAileen = window.HogwartsApp.Models.createAileenNPC(THREE);
      forestAileen.position.set(AILEEN_FX, getGroundY(AILEEN_FX, AILEEN_FZ), AILEEN_FZ);
      forestAileen.rotation.y = 0.65;
      scene.add(forestAileen);
    }

    /* ---------- 8. 视角 2：浅溪、河石、磨损短木桥与东侧溪畔湿石 ---------- */
    const creek = new THREE.Mesh(new THREE.PlaneGeometry(46, 3.8), waterMat);
    creek.rotation.x = -Math.PI / 2;
    creek.position.set(2.0, -0.02, BRIDGE_Z);
    scene.add(creek);

    const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x8ea0ab, roughness: 0.45 });
    for (let i = 0; i < (lowSpec ? 7 : 12); i++) {
      const stone = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (i % 3) * 0.06, 8, 6), pebbleMat);
      stone.scale.set(1.3, 0.35, 1.0);
      stone.position.set(-4.5 + i * 1.4, -0.04, BRIDGE_Z + Math.sin(i) * 0.9);
      scene.add(stone);
    }

    // 短木桥（居中于 x = 0.8, z = -5.5，宽 2.5m、长 4.8m，含平缓拱形与护栏）
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(CABIN_X, 0, BRIDGE_Z);
    scene.add(bridgeGroup);

    const plankWornMat = new THREE.MeshStandardMaterial({ map: textures.aged_wood_bench || null, color: 0x624a34, roughness: 0.7, metalness: 0.05 });
    const plankDampMat = new THREE.MeshStandardMaterial({ map: textures.aged_wood_bench || null, color: 0x3f3023, roughness: 0.46, metalness: 0.12 });
    const plankCount = 12;
    for (let p = 0; p < plankCount; p++) {
      const pz = -2.2 + (p / (plankCount - 1)) * 4.4;
      const py = getGroundY(CABIN_X, BRIDGE_Z + pz);
      const pMat = (p % 4 === 0) ? plankDampMat : (p % 2 === 0 ? plankWornMat : dampWoodMat);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.11, 0.34), pMat);
      plank.position.set((p % 3 - 1) * 0.025, py - 0.05, pz);
      plank.receiveShadow = true;
      plank.userData = { walkable: true };
      bridgeGroup.add(plank);
      walkableMeshes.push(plank);
    }

    [-1.24, 1.24].forEach(function (rx) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 4.7), dampWoodMat);
      rail.position.set(rx, 0.95, 0);
      bridgeGroup.add(rail);
      [-2.15, 0, 2.15].forEach(function (pz) {
        const py = getGroundY(CABIN_X, BRIDGE_Z + pz);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.92, 0.12), dampWoodMat);
        post.position.set(rx, py + 0.44, pz);
        bridgeGroup.add(post);
      });
    });

    // 东侧溪畔湿石与可选道具「脱落的巡林记录」
    const rockForkY = getGroundY(9.8, -1.65);
    const dampRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), rockMat);
    dampRock.scale.set(1.2, 0.55, 1.0);
    dampRock.position.set(9.8, rockForkY + 0.22, -1.65);
    scene.add(dampRock);

    const loosePageMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.02, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf1e3c4, emissive: 0x5c4c2a, emissiveIntensity: 0.38, roughness: 0.85 })
    );
    loosePageMesh.position.set(9.72, rockForkY + 0.5, -1.62);
    loosePageMesh.rotation.y = 0.42;
    scene.add(loosePageMesh);

    const loosePageLight = new THREE.PointLight(0xffe0a3, 6.0, 4.8, 2);
    loosePageLight.position.set(9.72, rockForkY + 1.08, -1.62);
    scene.add(loosePageLight);

    /* ---------- 9. 视角 3：林间空地与废弃护林人小屋（台阶、同步碰撞木门、室内提灯与远距窗光地标） ---------- */
    const cabin = new THREE.Group();
    cabin.position.set(CABIN_X, 0, CABIN_Z);
    scene.add(cabin);

    // 石砌基脚与抬高木地板（y = 0.36）
    const foundation = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.36, 5.8), rockMat);
    foundation.position.set(0, 0.18, 0);
    cabin.add(foundation);

    const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.08, 5.5), dampWoodMat);
    cabinFloor.position.set(0, 0.36, 0);
    cabinFloor.receiveShadow = true;
    cabinFloor.userData = { walkable: true };
    cabin.add(cabinFloor);
    walkableMeshes.push(cabinFloor);

    // 两级入户木台阶（与 getGroundY 平滑衔接，起跳与走入均无卡顿）
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.55), dampWoodMat);
    step1.position.set(0, 0.19, 3.35);
    step1.userData = { walkable: true };
    cabin.add(step1);
    walkableMeshes.push(step1);

    const step2 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.55), dampWoodMat);
    step2.position.set(0, 0.30, 2.85);
    step2.userData = { walkable: true };
    cabin.add(step2);
    walkableMeshes.push(step2);

    // 四面湿木墙（南墙居中留 1.9m 宽敞门洞）
    const cBackWall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.2, 0.24), dampWoodMat);
    cBackWall.position.set(0, 1.96, -2.7);
    cabin.add(cBackWall);

    const cLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 5.6), dampWoodMat);
    cLeftWall.position.set(-3.1, 1.96, 0);
    cabin.add(cLeftWall);

    const cRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 5.6), dampWoodMat);
    cRightWall.position.set(3.1, 1.96, 0);
    cabin.add(cRightWall);

    const cFrontL = new THREE.Mesh(new THREE.BoxGeometry(2.25, 3.2, 0.24), dampWoodMat);
    cFrontL.position.set(-2.08, 1.96, 2.7);
    cabin.add(cFrontL);

    const cFrontR = new THREE.Mesh(new THREE.BoxGeometry(2.25, 3.2, 0.24), dampWoodMat);
    cFrontR.position.set(2.08, 1.96, 2.7);
    cabin.add(cFrontR);

    const cFrontTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.92, 0.26), dampWoodMat);
    cFrontTop.position.set(0, 3.12, 2.7);
    cabin.add(cFrontTop);

    // 尖顶屋面
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.55, 4), new THREE.MeshStandardMaterial({ color: 0x25211d, roughness: 0.88 }));
    roof.position.set(0, 4.72, 0);
    roof.rotation.y = Math.PI / 4;
    cabin.add(roof);

    // 前窗与侧窗玻璃（点亮室内提灯后发出温暖橙光，从返程岔口清晰可见）
    const windowGlowMat = new THREE.MeshBasicMaterial({ color: 0x3b352c });
    [-2.05, 2.05].forEach(function (wx) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.98), windowGlowMat);
      win.position.set(wx, 2.04, 2.84);
      cabin.add(win);
    });
    [-3.24, 3.24].forEach(function (sx) {
      const swin = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.95), windowGlowMat);
      swin.position.set(sx, 2.04, 0.2);
      swin.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
      cabin.add(swin);
    });

    // 门廊微弱暖光 + 点灯后亮起的窗外远距暖光地标
    const porchLight = new THREE.PointLight(0xf6b868, 12, 13, 2);
    porchLight.position.set(0, 2.82, 3.45);
    cabin.add(porchLight);

    const windowBeaconLight = new THREE.PointLight(0xffa43c, 0, 26, 1.8);
    windowBeaconLight.position.set(0, 2.15, 3.7);
    cabin.add(windowBeaconLight);

    // 可推开木门（铰链在门框东侧 x = +0.95，开启时向屋内旋转 95° 贴墙，绝不挡门洞）
    const doorPivot = new THREE.Group();
    doorPivot.position.set(0.95, 0.36, 2.7);
    cabin.add(doorPivot);
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.28, 0.12), new THREE.MeshStandardMaterial({ color: 0x452f1e, roughness: 0.74 }));
    doorLeaf.position.set(-0.95, 1.14, 0);
    doorPivot.add(doorLeaf);

    // 屋内可探索陈设：木桌、挂图、旧木箱、旧提灯与受潮巡林簿
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.88, 0.95), dampWoodMat);
    desk.position.set(0.15, 0.80, -1.0);
    cabin.add(desk);

    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.68), dampWoodMat);
    crate.position.set(-2.35, 0.67, -1.95);
    cabin.add(crate);

    const wallMap = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.88), new THREE.MeshStandardMaterial({ color: 0xdccaa4, roughness: 0.88 }));
    wallMap.position.set(-1.35, 2.12, -2.54);
    cabin.add(wallMap);

    const lanternBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 0.28, 10),
      new THREE.MeshStandardMaterial({ color: 0x3a3228, metalness: 0.75, roughness: 0.35 })
    );
    lanternBody.position.set(-0.42, 1.38, -0.95);
    cabin.add(lanternBody);

    const lanternGlassMat = new THREE.MeshBasicMaterial({ color: 0x554938 });
    const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.16, 10), lanternGlassMat);
    lanternGlass.position.set(-0.42, 1.38, -0.95);
    cabin.add(lanternGlass);

    const cabinLanternLight = new THREE.PointLight(0xffb85c, 4.0, 13, 2);
    cabinLanternLight.position.set(-0.42, 1.72, -0.88);
    cabin.add(cabinLanternLight);

    const patrolLogMat = new THREE.MeshStandardMaterial({ color: 0xd9ccb0, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.88 });
    const patrolLogMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.34), patrolLogMat);
    patrolLogMesh.position.set(0.36, 1.26, -0.92);
    cabin.add(patrolLogMesh);

    /* ---------- 10. 玩家、统一碰撞与跳跃系统 ---------- */
    const startY = getGroundY(0, 20.6) + 1.65;
    const player = {
      pos: new THREE.Vector3(0, startY, 20.6),
      yaw: 0,
      pitch: -0.04,
      velY: 0,
      target: null,
      radius: 0.32
    };

    let doorOpen = false;
    let doorAngle = 0;

    // 开发模式碰撞体线框可视化组
    const colliderDebugGroup = new THREE.Group();
    colliderDebugGroup.visible = false;
    scene.add(colliderDebugGroup);
    obstacleColliders.forEach(function (c) {
      const cm = new THREE.Mesh(
        new THREE.CylinderGeometry(c.r, c.r, 2.2, 10),
        new THREE.MeshBasicMaterial({ color: 0xff5a5a, wireframe: true })
      );
      cm.position.set(c.x, getGroundY(c.x, c.z) + 1.1, c.z);
      colliderDebugGroup.add(cm);
    });
    const cabinDoorDebug = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 2.25, 0.3),
      new THREE.MeshBasicMaterial({ color: 0xffc857, wireframe: true })
    );
    cabinDoorDebug.position.set(CABIN_X, 1.48, CABIN_Z + 2.7);
    colliderDebugGroup.add(cabinDoorDebug);
    let lanternLit = false;
    let bushRustled = false;
    let bushShakeTimer = 0;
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
      if (z > 22.8 || z < -19.4) return false;

      // 溪流段 (z in [-7.2, -3.8])：只允许走短木桥 (x in [CABIN_X - 1.02, CABIN_X + 1.02])
      if (z > -7.2 && z < -3.8) {
        if (Math.abs(x - CABIN_X) > 1.02) return false;
      }

      // 林间空地、东侧溪畔岔路或弯道主路范围
      const inClearing = z <= -7.2 && z > -14.15;
      const inCabinZone = z <= -14.15;
      const inForkZ = z >= -2.65 && z <= 0.25;

      if (inClearing) {
        if (x < CABIN_X - 5.6 || x > CABIN_X + 5.6) return false;
      } else if (!inCabinZone) {
        const tc = getTrailCenterX(z);
        const minX = tc - 3.65;
        const maxX = inForkZ ? 10.6 : tc + 3.65;
        if (x < minX || x > maxX) return false;
      }

      // 小屋外墙、门框与同步开关门碰撞（小屋世界坐标中心 x=0.8, z=-17.2，南墙在 z = -14.5）
      const relX = x - CABIN_X;
      const relZ = z - CABIN_Z; // 南墙在 relZ = +2.7
      if (relZ <= 3.05 && relZ >= 2.25 && Math.abs(relX) <= 3.45) {
        // 门洞净宽 relX in [-0.76, +0.76]（中央、左侧、右侧与门扇附近均顺畅通过）
        const inDoorway = Math.abs(relX) <= 0.76;
        if (!inDoorway || !doorOpen) return false;
      }
      if (relZ < 2.25) {
        // 小屋内部四墙范围
        if (Math.abs(relX) > 2.68 || relZ < -2.28) return false;
        // 室内木桌碰撞（桌中心 relX=0.15, relZ=-1.0，留出四周绕行空间）
        if (relX > -1.02 && relX < 1.32 && relZ > -1.72 && relZ < -0.28) return false;
        // 西北角木箱碰撞
        if (relX < -1.75 && relZ < -1.35) return false;
      }

      // 树干与苔岩实体圆形碰撞（蕨类/落叶/低树根不参与碰撞）
      const pr = player.radius;
      for (let i = 0; i < obstacleColliders.length; i++) {
        const c = obstacleColliders[i];
        const dx = x - c.x;
        const dz = z - c.z;
        const minDist = c.r + pr;
        if (dx * dx + dz * dz < minDist * minDist) return false;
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
      windowGlowMat.color.setHex(0xffc668);
      cabinLanternLight.intensity = 30;
      windowBeaconLight.intensity = 28;
      if (window.HogwartsApp.Sound && window.HogwartsApp.Sound.playLanternClick) {
        window.HogwartsApp.Sound.playLanternClick();
      }
      return true;
    }

    function syncVisuals() {
      const q = getQuestState();
      loosePageMesh.visible = !q.hasLoosePage;
      loosePageLight.intensity = q.hasLoosePage ? 0 : 6.0;
      const showCrest = q.logDeveloped && !q.hasCrest;
      crestMesh.visible = showCrest;
      blueCrestGlow.intensity = showCrest ? 9.0 : 0;
      if (q.logDeveloped) {
        patrolLogMat.emissive.setHex(0x3a8de0);
        patrolLogMat.emissiveIntensity = 0.55;
      }
    }

    function update(dt, elapsed, camera, keys, reducedMotion, joyVec) {
      syncVisuals();

      // 木门平滑开合（向屋内开启至 -1.62 rad，紧贴内侧墙不挡通行）
      const targetDoorAngle = doorOpen ? -1.62 : 0;
      doorAngle += (targetDoorAngle - doorAngle) * Math.min(1, dt * 6.5);
      doorPivot.rotation.y = doorAngle;
      cabinDoorDebug.visible = !doorOpen;

      // 低空雾层缓慢漂移
      if (!reducedMotion) {
        mistPlanes.forEach(function (mp, idx) {
          mp.position.x = (idx % 2 === 0 ? -1.8 : 2.2) + Math.sin(elapsed * 0.25 + idx) * 1.1;
        });
      }

      // 空心树局部蓝光脉冲（柔和收敛，不刺眼）
      const q = getQuestState();
      if (q.logDeveloped && !q.hasCrest && !reducedMotion) {
        blueCrestGlow.intensity = 8.2 + Math.sin(elapsed * 3.0) * 1.8;
      }

      // 移动与冲刺
      const sprint = keys && (keys.ShiftLeft || keys.ShiftRight) ? 1.45 : 1.0;
      const speed = 3.5 * sprint;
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

      // 连续地形高度 + 斜坡/桥面/台阶跳跃物理
      const targetEyeY = getGroundY(player.pos.x, player.pos.z) + 1.65;
      if (player.pos.y > targetEyeY + 0.01 || player.velY > 0) {
        player.velY -= 12.8 * dt;
        player.pos.y += player.velY * dt;
        if (player.pos.y <= targetEyeY) {
          player.pos.y = targetEyeY;
          player.velY = 0;
        }
      } else {
        player.pos.y += (targetEyeY - player.pos.y) * Math.min(1, dt * 12);
      }

      // 地点空间声景与脚步声材质切换
      const onBridge = player.pos.z > -7.9 && player.pos.z < -3.1 && Math.abs(player.pos.x - CABIN_X) < 1.5;
      const inCabin = player.pos.z < CABIN_Z + 2.5 && Math.abs(player.pos.x - CABIN_X) < 3.1;
      const streamProx = Math.max(0, 1 - Math.abs(player.pos.z - BRIDGE_Z) / 11.5);
      if (window.HogwartsApp.Sound && window.HogwartsApp.Sound.setForestZone) {
        window.HogwartsApp.Sound.setForestZone(inCabin ? 'cabin' : (onBridge ? 'bridge' : 'forest'), streamProx);
      }

      stepAccum += movedDist;
      if (stepAccum > 1.32) {
        stepAccum = 0;
        if (window.HogwartsApp.Sound) {
          if (onBridge && window.HogwartsApp.Sound.playWoodStep) window.HogwartsApp.Sound.playWoodStep(true);
          else if (inCabin && window.HogwartsApp.Sound.playWoodStep) window.HogwartsApp.Sound.playWoodStep(false);
          else if (window.HogwartsApp.Sound.playStep) window.HogwartsApp.Sound.playStep();
        }
      }

      // 经过空心老树时触发远处灌木轻晃与沙沙声（无突脸、无追逐）
      if (!bushRustled && Math.hypot(player.pos.x - HOLLOW_X, player.pos.z - HOLLOW_Z) < 4.8) {
        bushRustled = true;
        bushShakeTimer = 2.2;
        if (window.HogwartsApp.Sound && window.HogwartsApp.Sound.playBushRustle) {
          window.HogwartsApp.Sound.playBushRustle();
        }
      }
      if (bushShakeTimer > 0) {
        bushShakeTimer = Math.max(0, bushShakeTimer - dt);
        distantBush.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 18) * 0.14 * (bushShakeTimer / 2.2);
      } else {
        distantBush.rotation.z = 0;
      }

      camera.position.lerp(player.pos, Math.min(1, dt * 11));
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;

      if (forestAileen && forestAileen.userData && forestAileen.userData.animate) {
        const toPlayer = Math.atan2(player.pos.x - AILEEN_FX, player.pos.z - AILEEN_FZ);
        const difference = toPlayer - forestAileen.rotation.y;
        forestAileen.rotation.y += Math.atan2(Math.sin(difference), Math.cos(difference)) * Math.min(1, dt * 3.0);
        const nearby = Math.hypot(player.pos.x - AILEEN_FX, player.pos.z - AILEEN_FZ) < 2.4;
        forestAileen.userData.animate(elapsed, false, 0, reducedMotion, nearby ? 0.4 : 0);
      }

      // 情景交互判定
      const ch1 = window.HogwartsApp.State?.get().chapter1 || {};
      let promptItem = null;
      if (player.pos.z > 20.9) {
        promptItem = { action: 'exit_to_castle', label: '沿石路返回城堡入口' };
      } else if (Math.hypot(player.pos.x - STELE_X, player.pos.z - STELE_Z) < 2.2) {
        promptItem = {
          action: 'inspect_forest_stele',
          label: ch1.hasRubbing ? '再次查看林缘旧石碑背面刻字（E）' : '查看林缘旧石碑并拓印背面刻字（E）'
        };
      } else if (forestAileen && Math.hypot(player.pos.x - AILEEN_FX, player.pos.z - AILEEN_FZ) < 2.4) {
        promptItem = {
          action: 'talk_aileen_forest',
          label: ch1.hasRubbing && !ch1.choice ? '与石碑旁的艾琳交谈 / 决定拓印去向（E）' : '与石碑旁的艾琳交谈（E）'
        };
      } else if (!q.hasLoosePage && Math.hypot(player.pos.x - 9.72, player.pos.z + 1.62) < 2.2) {
        promptItem = { action: 'pickup_loose_page', label: '拾取「脱落的巡林记录」' };
      } else if (q.logDeveloped && !q.hasCrest && Math.hypot(player.pos.x - (HOLLOW_X + 0.25), player.pos.z - (HOLLOW_Z + 0.45)) < 2.5) {
        promptItem = { action: 'pickup_crest', label: '拾取空心老树下的「巡林徽记」' };
      } else if (Math.hypot(player.pos.x - CABIN_X, player.pos.z - (CABIN_Z + 2.7)) < 2.05) {
        promptItem = { action: 'toggle_cabin_door', label: doorOpen ? '掩上护林人小屋木门' : '推开护林人小屋木门' };
      } else if (inCabin && Math.hypot(player.pos.x - (CABIN_X - 0.42), player.pos.z - (CABIN_Z - 0.95)) < 2.0 && !lanternLit) {
        promptItem = { action: 'light_cabin_lantern', label: '点亮桌上的旧提灯' };
      } else if (inCabin && Math.hypot(player.pos.x - (CABIN_X + 0.36), player.pos.z - (CABIN_Z - 0.92)) < 2.15) {
        promptItem = {
          action: 'inspect_patrol_log',
          label: q.logDeveloped ? '再次查看已显影的巡林簿' : (q.hasPotion ? '查看巡林记录 / 使用显影药水' : '阅读桌上的巡林记录')
        };
      }

      return {
        promptItem: promptItem,
        doorOpen: doorOpen,
        lanternLit: lanternLit,
        bushRustled: bushRustled,
        groundY: getGroundY(player.pos.x, player.pos.z),
        zone: inCabin ? 'cabin' : (onBridge ? 'bridge' : 'forest')
      };
    }

    return {
      scene: scene,
      walkableMeshes: walkableMeshes,
      player: player,
      getTrailCenterX: getTrailCenterX,
      getGroundY: getGroundY,
      canStandAt: canStandAt,
      toggleDoor: toggleDoor,
      lightLantern: lightLantern,
      isDoorOpen: function () { return doorOpen; },
      isLanternLit: function () { return lanternLit; },
      jump: function () {
        const groundEye = getGroundY(player.pos.x, player.pos.z) + 1.65;
        if (player.velY === 0 && player.pos.y <= groundEye + 0.08) {
          player.velY = 4.35;
        }
      },
      resetEntryPosition: function () {
        const sy = getGroundY(0, 20.6) + 1.65;
        player.pos.set(0, sy, 20.6);
        player.yaw = 0;
        player.pitch = -0.04;
        player.velY = 0;
        player.target = null;
      },
      setMoveTarget: function (pt) {
        if (canStandAt(pt.x, pt.z)) {
          player.target = new THREE.Vector3(pt.x, getGroundY(pt.x, pt.z) + 1.65, pt.z);
        }
      },
      adjustLook: function (dyaw, dpitch) {
        player.yaw += dyaw;
        player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch + dpitch));
      },
      setColliderDebugVisible: function (flag) {
        colliderDebugGroup.visible = Boolean(flag);
      },
      update: update
    };
  }

  window.HogwartsApp.SceneForest = {
    create: createForestScene
  };
})();
