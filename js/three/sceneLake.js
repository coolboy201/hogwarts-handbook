/* ============================================================
   js/three/sceneLake.js — 场景一：黑湖与霍格沃茨城堡远景、层叠山脊、岸线松林与 10 秒渡湖镜头
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  function createLakeScene(THREE, textures, options) {
    const isMobile = Boolean(options && options.isMobile);
    const lowSpec = (options && options.quality === 'low') || isMobile;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111d2b);
    scene.fog = new THREE.FogExp2(0x142232, lowSpec ? 0.012 : 0.0095);

    const hemi = new THREE.HemisphereLight(0x5e7ea3, 0x101822, 0.78);
    scene.add(hemi);

    const moonLight = new THREE.DirectionalLight(0x9abde6, 1.05);
    moonLight.position.set(-28, 36, 22);
    scene.add(moonLight);

    const castleWarmGlow = new THREE.PointLight(0xeab862, 1.5, 48);
    castleWarmGlow.position.set(6, 15, -24);
    scene.add(castleWarmGlow);

    // 1. 中景：重建后的多高度哥特式霍格沃茨城堡、飞扶壁、跨谷石桥与临水拱门
    const castle = window.HogwartsApp.Models.createHogwartsCastle(THREE, textures);
    castle.position.set(0, 0, -34);
    scene.add(castle);

    // 1B. 远景：层叠远山、岸线松林与缓慢漂移的夜云
    const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x162436, roughness: 0.96, metalness: 0.02 });
    [
      [-62, 12, -62, 34, 30],
      [-12, 15, -82, 42, 36],
      [44,  13, -74, 38, 34],
      [74,  10, -40, 28, 25],
      [-64, 9,  -12, 26, 22]
    ].forEach(function (r) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r[3], r[4], 7), ridgeMat);
      m.position.set(r[0], r[1], r[2]);
      m.scale.set(1.35, 1, 0.95);
      scene.add(m);
    });

    const pineCount = lowSpec ? 22 : 44;
    const pineInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.4, 4.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x162926, roughness: 0.9 }),
      pineCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < pineCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const px = side * (16 + (i % 6) * 4.8);
      const pz = -36 + Math.floor(i / 2) * 2.4;
      const ps = 0.8 + (i % 4) * 0.22;
      dummy.position.set(px, 1.8 * ps, pz);
      dummy.scale.set(ps, ps, ps);
      dummy.updateMatrix();
      pineInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(pineInst);

    const clouds = [];
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0x5d799a, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
    for (let c = 0; c < (lowSpec ? 3 : 5); c++) {
      const cl = new THREE.Mesh(new THREE.PlaneGeometry(34, 8.5), cloudMat);
      cl.position.set(-40 + c * 20, 27 + (c % 2) * 4, -52);
      cl.userData = { baseX: cl.position.x, speed: 0.35 + (c % 3) * 0.12 };
      scene.add(cl);
      clouds.push(cl);
    }

    // 2. 黑湖水面（克制反光，不发白刺眼）
    const waterGeo = new THREE.PlaneGeometry(180, 160, lowSpec ? 18 : 36, lowSpec ? 18 : 36);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0d1b29,
      roughness: 0.24,
      metalness: 0.52
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0, -4);
    scene.add(water);

    // 随水波断开的暖色窗光倒影
    const reflections = [];
    const reflPositions = [-6, 0, 5.5, 9, 13.5];
    reflPositions.forEach(function (rx, idx) {
      const stripGroup = new THREE.Group();
      for (let s = 0; s < (lowSpec ? 4 : 7); s++) {
        const seg = new THREE.Mesh(
          new THREE.PlaneGeometry(0.9 + (s % 2) * 0.4, 1.3),
          new THREE.MeshBasicMaterial({
            color: 0xe6b562,
            transparent: true,
            opacity: 0.22 - s * 0.025,
            depthWrite: false
          })
        );
        seg.rotation.x = -Math.PI / 2;
        seg.position.set(rx + (s % 2 === 0 ? 0.15 : -0.15), 0.03, -15 + s * 3.8);
        seg.userData = { baseX: rx, phase: idx * 1.1 + s * 0.7 };
        stripGroup.add(seg);
        reflections.push(seg);
      }
      scene.add(stripGroup);
    });

    // 3. 缓慢掠过桥墩与湖面的低雾带
    const mistBands = [];
    const mistCount = lowSpec ? 3 : 6;
    for (let i = 0; i < mistCount; i++) {
      const mistMat = new THREE.MeshBasicMaterial({
        color: 0x8ea6be,
        transparent: true,
        opacity: 0.10,
        depthWrite: false
      });
      const mist = new THREE.Mesh(new THREE.PlaneGeometry(26, 3.6), mistMat);
      mist.position.set(-22 + i * 10, 1.5 + (i % 2) * 0.8, -19 + (i % 3) * 5.5);
      mist.userData = { speed: 0.35 + (i % 3) * 0.16, baseX: mist.position.x };
      scene.add(mist);
      mistBands.push(mist);
    }

    // 4. 靠岸码头：湿石台阶、英雄资产系船柱、暖光码头提灯
    const dockGroup = new THREE.Group();
    dockGroup.position.set(0, 0, -14.5);

    const wetStoneMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      bumpMap: textures.wet_stone_bump || null,
      bumpScale: 0.04,
      color: 0x525e6a,
      roughness: 0.44,
      metalness: 0.1
    });

    const dockPlatform = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.1, 4.6), wetStoneMat);
    dockPlatform.position.set(0, 0.45, 0);
    dockGroup.add(dockPlatform);

    for (let st = 0; st < 5; st++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, 0.72), wetStoneMat);
      step.position.set(0, 1.05 + st * 0.24, -1.6 - st * 0.65);
      dockGroup.add(step);
    }

    const bollard = window.HogwartsApp.Models.createMooringBollard(THREE, textures);
    bollard.position.set(-2.6, 0.98, 1.45);
    dockGroup.add(bollard);

    const lampPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 2.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x22272c, metalness: 0.8, roughness: 0.5 })
    );
    lampPost.position.set(2.4, 2.15, 1.35);
    dockGroup.add(lampPost);

    const lanternGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.34, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xffd782 })
    );
    lanternGlass.position.set(2.15, 3.15, 1.35);
    dockGroup.add(lanternGlass);

    const dockLanternLight = new THREE.PointLight(0xf6be63, 2.4, 15);
    dockLanternLight.position.set(2.15, 3.05, 1.55);
    dockGroup.add(dockLanternLight);

    scene.add(dockGroup);

    // 5. 摇晃的木船
    const boatGroup = new THREE.Group();
    const boatWoodMat = new THREE.MeshStandardMaterial({
      map: textures.aged_wood_bench || null,
      color: 0x5c3e26,
      roughness: 0.78,
      metalness: 0.06
    });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.45, 3.8), boatWoodMat);
    hull.position.set(0, 0.16, 0);
    boatGroup.add(hull);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.25, 4), boatWoodMat);
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.z = Math.PI / 4;
    bow.scale.set(1, 1, 0.45);
    bow.position.set(0, 0.24, -2.35);
    boatGroup.add(bow);

    const bowLantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe096 })
    );
    bowLantern.position.set(0, 0.52, -2.55);
    boatGroup.add(bowLantern);

    const bowLight = new THREE.PointLight(0xf2ba5c, 0.9, 6.5);
    bowLight.position.set(0, 0.65, -2.45);
    boatGroup.add(bowLight);

    boatGroup.position.set(0, 0.08, 18);
    scene.add(boatGroup);

    let mode = 'landing';
    let crossingElapsed = 0;
    const CROSSING_DURATION = 10.0;
    let onCrossingDone = null;
    let pointerOffset = { x: 0, y: 0 };

    function setPointerParallax(nx, ny) {
      pointerOffset.x = nx;
      pointerOffset.y = ny;
    }

    function startCrossing(callback) {
      mode = 'crossing';
      crossingElapsed = 0;
      onCrossingDone = callback;
      boatGroup.position.set(0, 0.08, 18);
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playBoatLap();
    }

    function resetLanding() {
      mode = 'landing';
      crossingElapsed = 0;
      onCrossingDone = null;
      boatGroup.position.set(3.8, 0.08, 11.5);
    }

    function update(dt, elapsed, camera, reducedMotion) {
      const waterPos = water.geometry.attributes.position;
      if (!reducedMotion && waterPos) {
        for (let i = 0; i < waterPos.count; i++) {
          const x = waterPos.getX(i);
          const y = waterPos.getY(i);
          const wave = Math.sin(x * 0.22 + elapsed * 1.3) * 0.065 + Math.cos(y * 0.18 + elapsed * 1.1) * 0.055;
          waterPos.setZ(i, wave);
        }
        waterPos.needsUpdate = true;
      }

      reflections.forEach(function (seg) {
        seg.position.x = seg.userData.baseX + Math.sin(elapsed * 1.5 + seg.userData.phase) * (reducedMotion ? 0.02 : 0.20);
      });

      mistBands.forEach(function (m) {
        if (!reducedMotion) {
          m.position.x = m.userData.baseX + Math.sin(elapsed * 0.14 * m.userData.speed) * 4.5;
        }
      });

      clouds.forEach(function (cl) {
        if (!reducedMotion) {
          cl.position.x = cl.userData.baseX + Math.sin(elapsed * 0.05 * cl.userData.speed) * 9.0;
        }
      });

      dockLanternLight.intensity = 2.3 + Math.sin(elapsed * 2.8) * 0.18;

      if (mode === 'landing') {
        const swayX = reducedMotion ? 0 : pointerOffset.x * 1.8;
        const swayY = reducedMotion ? 0 : -pointerOffset.y * 0.7;
        camera.position.set(swayX, 4.1 + swayY, 20.5);
        camera.lookAt(0.5, 11.2, -32);
        boatGroup.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 1.1) * 0.04;
      } else if (mode === 'crossing') {
        crossingElapsed += dt;
        const t = Math.min(1, crossingElapsed / CROSSING_DURATION);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const boatZ = 18 + (-10.8 - 18) * ease;
        const boatX = Math.sin(ease * Math.PI) * 1.1;
        boatGroup.position.set(boatX, 0.06 + (reducedMotion ? 0 : Math.sin(elapsed * 1.9) * 0.05), boatZ);
        boatGroup.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 1.6) * 0.032;
        boatGroup.rotation.x = reducedMotion ? 0 : Math.cos(elapsed * 1.3) * 0.018;

        camera.position.set(boatX, 1.48 + (reducedMotion ? 0 : Math.sin(elapsed * 1.9) * 0.04), boatZ + 0.35);
        const lookY = 10.5 * (1 - ease * 0.74) + 1.8 * (ease * 0.74);
        const lookZ = -34 * (1 - ease * 0.55) + (-15.5) * (ease * 0.55);
        camera.lookAt(boatX * 0.4, lookY, lookZ);

        if (t >= 1 && onCrossingDone) {
          const cb = onCrossingDone;
          onCrossingDone = null;
          cb();
        }
      }
    }

    resetLanding();

    return {
      scene: scene,
      update: update,
      setPointerParallax: setPointerParallax,
      startCrossing: startCrossing,
      resetLanding: resetLanding,
      getCrossingProgress: function () { return Math.min(1, crossingElapsed / CROSSING_DURATION); }
    };
  }

  window.HogwartsApp.SceneLake = {
    create: createLakeScene
  };
})();
