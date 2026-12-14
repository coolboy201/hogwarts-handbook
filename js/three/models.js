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

  /* ---------------- 2. 英雄级镂空哥特式城堡正大门（分块橡木板、铁箍铆钉、转轴铰链与动态开关） ---------------- */
  function createEntranceArch(THREE, tex) {
    const group = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({
      map: tex.wet_stone_albedo || null,
      bumpMap: tex.wet_stone_bump || null,
      bumpScale: 0.06,
      color: 0x7c8792,
      roughness: 0.72,
      metalness: 0.06
    });
    const trimStoneMat = new THREE.MeshStandardMaterial({
      map: tex.wet_stone_albedo || null,
      color: 0x626e7b,
      roughness: 0.64,
      metalness: 0.08
    });
    const wetBaseMat = new THREE.MeshStandardMaterial({
      map: tex.wet_stone_albedo || null,
      color: 0x45515e,
      roughness: 0.36,
      metalness: 0.12
    });
    const oakMatA = new THREE.MeshStandardMaterial({
      map: tex.aged_wood_bench || null,
      color: 0x5c3f28,
      roughness: 0.70,
      metalness: 0.06
    });
    const oakMatB = new THREE.MeshStandardMaterial({
      map: tex.aged_wood_bench || null,
      color: 0x4b3320,
      roughness: 0.76,
      metalness: 0.05
    });
    const seamMat = new THREE.MeshStandardMaterial({ color: 0x1d140c, roughness: 0.92, metalness: 0.05 });
    const forgedIronMat = new THREE.MeshStandardMaterial({ color: 0x262d34, roughness: 0.44, metalness: 0.86 });
    const wornBrassMat = new THREE.MeshStandardMaterial({
      map: tex.worn_brass || null,
      color: 0xd9b366,
      roughness: 0.28,
      metalness: 0.88
    });

    // 左右哥特式阶梯门柱 + 内收倒角石框 + 护壁扶壁 + 壁灯支架（中间 3.4m 完全镂空可透视室内）
    [-2.45, 2.45].forEach(function (x) {
      const sign = x > 0 ? 1 : -1;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 4.7, 1.48), stoneMat);
      pillar.position.set(x, 2.35, 0);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      group.add(pillar);

      const jambChamfer = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.2, 1.16), trimStoneMat);
      jambChamfer.position.set(x - sign * 0.62, 2.1, 0);
      group.add(jambChamfer);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.52, 1.72), wetBaseMat);
      plinth.position.set(x, 0.26, 0.06);
      group.add(plinth);

      const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.62, 3.0, 2.0), wetBaseMat);
      buttress.position.set(x + sign * 0.62, 1.5, 0.18);
      group.add(buttress);

      const buttressCap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 2.1), trimStoneMat);
      buttressCap.position.set(x + sign * 0.62, 3.08, 0.18);
      buttressCap.rotation.x = 0.22;
      group.add(buttressCap);

      // 门外铁艺火把壁灯架
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.52), forgedIronMat);
      bracket.position.set(x - sign * 0.12, 3.15, 0.92);
      group.add(bracket);
      const sconceCup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.26, 8), forgedIronMat);
      sconceCup.position.set(x - sign * 0.12, 3.30, 1.12);
      group.add(sconceCup);
      const sconceFlame = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffc66e }));
      sconceFlame.position.set(x - sign * 0.12, 3.48, 1.12);
      group.add(sconceFlame);
    });

    // 哥特尖拱拱石（voussoirs）与顶心拱顶石（keystone）
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      const angle = Math.PI * (1 - t);
      const pointedLift = (1 - Math.abs(t - 0.5) * 2) * 0.42;
      const voussoir = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 1.52), i === 6 ? trimStoneMat : stoneMat);
      voussoir.position.set(Math.cos(angle) * 2.1, 3.42 + Math.sin(angle) * 1.55 + pointedLift, 0);
      voussoir.rotation.z = angle - Math.PI / 2;
      if (i === 6) voussoir.scale.set(1.18, 1.24, 1.08);
      group.add(voussoir);
    }

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.9, 1.25, 1.38), stoneMat);
    lintel.position.set(0, 5.55, 0);
    group.add(lintel);
    const corniceBar = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.26, 1.62), trimStoneMat);
    corniceBar.position.set(0, 6.24, 0.06);
    group.add(corniceBar);

    // 精细双扇橡木大门：6 块独立竖向倒角橡木板 + 3 道锻铁门箍 + 铆钉 + 门轴铰链 + 门闩 + 铁环拉手
    function buildHeroDoorLeaf(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 1.72, 0.04, -0.22);
      const dir = side < 0 ? 1 : -1;
      const leafW = 1.68;
      const leafH = 3.78;
      const plankCount = 6;
      const pw = leafW / plankCount;

      for (let p = 0; p < plankCount; p++) {
        const px = dir * (pw * (p + 0.5));
        const archFactor = 1 - Math.pow((p + 0.5) / plankCount, 2) * 0.14;
        const ph = leafH * (side < 0 ? (0.86 + (p / (plankCount - 1)) * 0.14) : (0.86 + ((plankCount - 1 - p) / (plankCount - 1)) * 0.14));
        const plank = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.022, ph, 0.15), p % 2 === 0 ? oakMatA : oakMatB);
        plank.position.set(px, ph * 0.5, 0);
        plank.castShadow = true;
        plank.receiveShadow = true;
        pivot.add(plank);
        if (p > 0) {
          const seam = new THREE.Mesh(new THREE.BoxGeometry(0.022, ph - 0.06, 0.156), seamMat);
          seam.position.set(dir * (pw * p), ph * 0.5, 0);
          pivot.add(seam);
        }
      }

      // 3 道锻铁横箍与铆钉（正反两面）
      [0.62, 1.86, 3.02].forEach(function (by) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.06, 0.13, 0.185), forgedIronMat);
        band.position.set(dir * (leafW * 0.5), by, 0);
        pivot.add(band);
        for (let r = 0; r < 5; r++) {
          const rx = dir * (0.16 + r * 0.34);
          [-0.098, 0.098].forEach(function (rz) {
            const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), forgedIronMat);
            rivet.position.set(rx, by, rz);
            pivot.add(rivet);
          });
        }
        // 门轴铰链套筒
        const pintle = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.22, 10), forgedIronMat);
        pintle.position.set(0, by, 0);
        pivot.add(pintle);
      });

      // 门环护板与铁环拉手（内外两面）
      [-0.095, 0.095].forEach(function (hz) {
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.024, 12), forgedIronMat);
        plate.rotation.x = Math.PI / 2;
        plate.position.set(dir * (leafW - 0.26), 1.48, hz);
        pivot.add(plate);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 20), wornBrassMat);
        ring.position.set(dir * (leafW - 0.26), 1.37, hz + (hz > 0 ? 0.03 : -0.03));
        pivot.add(ring);
      });

      // 中央门闩（仅右扇内侧）
      if (side > 0) {
        const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.065, 0.055), forgedIronMat);
        bolt.position.set(-leafW + 0.14, 1.56, -0.105);
        pivot.add(bolt);
      }

      return pivot;
    }

    const leftDoorPivot = buildHeroDoorLeaf(-1);
    const rightDoorPivot = buildHeroDoorLeaf(1);
    group.add(leftDoorPivot);
    group.add(rightDoorPivot);

    // 磨损门槛石与灰尘积水痕（连续地面高度，不绊脚）
    const thresholdBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 1.52), stoneMat);
    thresholdBase.position.set(0, 0.04, 0);
    thresholdBase.receiveShadow = true;
    group.add(thresholdBase);
    const wornCenter = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.09, 1.54), wetBaseMat);
    wornCenter.position.set(0, 0.045, 0);
    group.add(wornCenter);

    const printMat = new THREE.MeshStandardMaterial({ color: 0x263847, roughness: 0.16, metalness: 0.32 });
    [[-0.24, 0.55, 0.08], [0.2, 0.05, -0.05], [-0.18, -0.55, 0.06], [0.22, -1.1, -0.08]].forEach(function (fp) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.012, 10), printMat);
      m.scale.set(0.8, 1, 1.8);
      m.position.set(fp[0], 0.092, fp[1]);
      m.rotation.y = fp[2];
      group.add(m);
    });

    function setGateOpenProgress(t) {
      const clamped = Math.max(0, Math.min(1, t));
      // 向室内 (-z) 顺畅开启约 84°，紧贴内侧石壁，绝不穿插门框
      leftDoorPivot.rotation.y = clamped * 1.46;
      rightDoorPivot.rotation.y = -clamped * 1.46;
    }
    setGateOpenProgress(0);

    group.userData = {
      leftDoorPivot: leftDoorPivot,
      rightDoorPivot: rightDoorPivot,
      setGateOpenProgress: setGateOpenProgress
    };
    return group;
  }

  /* ---------------- 3. 霍格沃茨城堡外观（多高度哥特塔群、飞扶壁、尖拱窗、阶梯回廊与石拱桥） ---------------- */
  function createHogwartsCastle(THREE, tex) {
    const group = new THREE.Group();
    const cliffMat = new THREE.MeshStandardMaterial({ color: 0x1c2736, roughness: 0.94, metalness: 0.03 });
    const castleStoneMat = new THREE.MeshStandardMaterial({
      map: tex.wet_stone_albedo || null,
      bumpMap: tex.wet_stone_bump || null,
      bumpScale: 0.05,
      color: 0x5c6d80,
      roughness: 0.80,
      metalness: 0.06
    });
    const stoneTrimMat = new THREE.MeshStandardMaterial({ color: 0x465568, roughness: 0.72, metalness: 0.08 });
    // 板岩屋顶与石墙在月光下具备清晰材质与冷暖分离
    const slateRoofMat = new THREE.MeshStandardMaterial({ color: 0x1e2c3e, roughness: 0.46, metalness: 0.24 });
    const warmWindowMat = new THREE.MeshBasicMaterial({ color: 0xf7d07d });
    const softWarmWindowMat = new THREE.MeshBasicMaterial({ color: 0xc99c52 });
    const dimWindowMat = new THREE.MeshBasicMaterial({ color: 0x2c4057 });

    // 多层岩崖基座
    const cliffMain = new THREE.Mesh(new THREE.ConeGeometry(34, 18, 10), cliffMat);
    cliffMain.scale.set(1.7, 1, 1.12);
    cliffMain.position.set(0, 5.4, 0);
    group.add(cliffMain);
    const cliffWest = new THREE.Mesh(new THREE.ConeGeometry(22, 13.5, 9), cliffMat);
    cliffWest.position.set(-28, 3.6, 5.5);
    group.add(cliffWest);
    const cliffEast = new THREE.Mesh(new THREE.ConeGeometry(20, 12.5, 9), cliffMat);
    cliffEast.position.set(27, 3.2, 6.2);
    group.add(cliffEast);

    function addGothicTower(x, y, z, radius, height, spireH, litIndices) {
      const tGroup = new THREE.Group();
      tGroup.position.set(x, y, z);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.08, radius * 1.18, 2.2, 14), stoneTrimMat);
      base.position.y = 1.1;
      tGroup.add(base);

      const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.06, height, 14), castleStoneMat);
      body.position.y = height * 0.5;
      tGroup.add(body);

      // 檐口叠涩与城垛感装饰环
      const corbel = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.16, radius * 1.02, 0.9, 14), stoneTrimMat);
      corbel.position.y = height - 0.15;
      tGroup.add(corbel);

      const spire = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.14, spireH, 14), slateRoofMat);
      spire.position.y = height + spireH * 0.5 + 0.25;
      tGroup.add(spire);

      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.4, 6), slateRoofMat);
      finial.position.y = height + spireH + 0.9;
      tGroup.add(finial);

      // 哥特石窗框 + 明暗交替室内灯火
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const wy = height * (0.30 + (i % 3) * 0.24);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.75, 0.34), stoneTrimMat);
        frame.position.set(Math.sin(angle) * (radius + 0.03), wy, Math.cos(angle) * (radius + 0.03));
        frame.rotation.y = angle;
        tGroup.add(frame);

        const isBright = litIndices.indexOf(i) !== -1;
        const wMat = isBright ? (i % 2 === 0 ? warmWindowMat : softWarmWindowMat) : dimWindowMat;
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.38, 0.38), wMat);
        glass.position.copy(frame.position);
        glass.rotation.y = angle;
        tGroup.add(glass);
      }
      group.add(tGroup);
    }

    // 错落有致的多高度主塔、天文塔、钟塔与副塔剪影
    addGothicTower(-2.0, 11.5, -2.5, 3.5, 22.5, 11.5, [0, 2, 5]);
    addGothicTower(5.8, 12.0, -5.0, 2.4, 24.5, 12.2, [0, 1, 4]);
    addGothicTower(-9.8, 11.0, 2.5, 2.5, 16.0, 8.2, [0, 3]);
    addGothicTower(-18.5, 10.0, 5.0, 2.8, 13.8, 8.6, [0, 4]);
    addGothicTower(15.2, 11.0, 1.2, 2.9, 16.5, 9.2, [0, 1, 5]);
    addGothicTower(23.0, 9.5, 5.2, 2.2, 12.2, 6.8, [0, 5]);
    addGothicTower(-13.5, 10.5, -4.5, 2.1, 18.2, 9.0, [0, 2]);

    // 大礼堂主体 + 尖顶板岩屋面 + 飞扶壁 + 哥特长窗（窗棂与冷暖灯火）
    const hallBody = new THREE.Mesh(new THREE.BoxGeometry(16.8, 8.6, 8.8), castleStoneMat);
    hallBody.position.set(6.5, 14.6, 4.5);
    group.add(hallBody);
    const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(7.5, 6.0, 4), slateRoofMat);
    hallRoof.rotation.y = Math.PI / 4;
    hallRoof.scale.set(1.64, 1, 0.88);
    hallRoof.position.set(6.5, 21.8, 4.5);
    group.add(hallRoof);

    // 阶梯回廊与城墙翼楼
    const cloister = new THREE.Mesh(new THREE.BoxGeometry(14.5, 5.2, 5.4), castleStoneMat);
    cloister.position.set(-9.2, 12.8, 6.8);
    group.add(cloister);
    const cloisterRoof = new THREE.Mesh(new THREE.BoxGeometry(15.0, 1.0, 5.9), slateRoofMat);
    cloisterRoof.position.set(-9.2, 15.8, 6.8);
    group.add(cloisterRoof);

    for (let i = 0; i < 5; i++) {
      const wx = -0.1 + i * 3.25;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.8, 0.65), stoneTrimMat);
      frame.position.set(wx, 14.8, 8.82);
      group.add(frame);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(1.02, 4.15, 0.26), i === 0 || i === 2 || i === 4 ? warmWindowMat : (i === 1 ? softWarmWindowMat : dimWindowMat));
      glass.position.set(wx, 14.8, 9.05);
      group.add(glass);
      // 窗棂竖条
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.11, 4.2, 0.34), stoneTrimMat);
      mullion.position.set(wx, 14.8, 9.08);
      group.add(mullion);
      // 飞扶壁墩柱
      const butt = new THREE.Mesh(new THREE.BoxGeometry(0.68, 7.6, 1.45), stoneTrimMat);
      butt.position.set(wx - 1.62, 14.2, 9.18);
      group.add(butt);
    }

    // 跨谷石拱桥（桥面厚度 + 护墙 + 5 座桥墩）
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(28.5, 1.35, 3.4), castleStoneMat);
    bridgeDeck.position.set(-14, 7.8, 14.5);
    bridgeDeck.rotation.y = 0.26;
    group.add(bridgeDeck);
    const bridgeParapet = new THREE.Mesh(new THREE.BoxGeometry(28.5, 0.65, 0.36), stoneTrimMat);
    bridgeParapet.position.set(-13.6, 8.72, 16.05);
    bridgeParapet.rotation.y = 0.26;
    group.add(bridgeParapet);

    const pierInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 9.8, 3.6), stoneTrimMat, 5);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 5; i++) {
      dummy.position.set(-24 + i * 5.2, 3.2, 17.2 - i * 1.35);
      dummy.rotation.set(0, 0.26, 0);
      dummy.updateMatrix();
      pierInst.setMatrixAt(i, dummy.matrix);
    }
    group.add(pierInst);

    // 临水拱门
    const waterGateLeft = new THREE.Mesh(new THREE.BoxGeometry(2.7, 7.4, 4.5), castleStoneMat);
    waterGateLeft.position.set(-4.5, 3.2, 16.5);
    group.add(waterGateLeft);
    const waterGateRight = new THREE.Mesh(new THREE.BoxGeometry(2.7, 7.4, 4.5), castleStoneMat);
    waterGateRight.position.set(4.5, 3.2, 16.5);
    group.add(waterGateRight);
    const waterGateTop = new THREE.Mesh(new THREE.BoxGeometry(11.8, 2.3, 4.7), stoneTrimMat);
    waterGateTop.position.set(0, 7.4, 16.5);
    group.add(waterGateTop);

    return group;
  }

  /* ---------------- 4. 精雕铜铁坩埚 + GLSL 动态魔药液面 Shader ---------------- */
  function createPewterCauldron(THREE, tex) {
    const group = new THREE.Group();

    const pewterMat = new THREE.MeshStandardMaterial({
      color: 0x434c55,
      roughness: 0.52,
      metalness: 0.74
    });
    const copperRimMat = new THREE.MeshStandardMaterial({
      map: tex.worn_brass || null,
      color: 0xdab574,
      roughness: 0.2,
      metalness: 0.94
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

    // 眼下阴影、眉间竖纹、鼻翼法令纹与微妙血色变化
    actx.fillStyle = 'rgba(112, 82, 78, 0.18)';
    actx.fillRect(150, 210, 74, 24);
    actx.fillRect(288, 210, 74, 24);
    actx.strokeStyle = 'rgba(104, 74, 68, 0.24)';
    actx.lineWidth = 2;
    actx.beginPath();
    actx.moveTo(248, 168); actx.lineTo(246, 198);
    actx.moveTo(264, 168); actx.lineTo(266, 198);
    actx.moveTo(212, 272); actx.quadraticCurveTo(192, 304, 198, 336);
    actx.moveTo(300, 272); actx.quadraticCurveTo(320, 304, 314, 336);
    actx.stroke();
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
    rctx.fillStyle = '#bababa'; // 脸颊与下颌偏哑光
    rctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#8e8e8e'; // 额头与鼻梁轻微自然油脂高光（拒绝塑料反光）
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
    if (THREE.NoColorSpace) rough.colorSpace = THREE.NoColorSpace;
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
    // 提高细分密度（64x48），确保近景正面、45度与侧面脸型轮廓圆润自然
    const geo = new THREE.SphereGeometry(0.126, 64, 48);
    const pos = geo.attributes.position;
    if (pos && pos.array && pos.count) {
      for (let i = 0; i < pos.count; i++) {
        let x = pos.array[i * 3];
        let y = pos.array[i * 3 + 1];
        let z = pos.array[i * 3 + 2];

        // 成年男性冷峻消瘦的长脸比例
        x *= 0.83;
        y *= 1.15;
        z *= 0.97;

        // 太阳穴微收 + 清晰下颌转折与下巴尖
        if (y > 0.01 && y < 0.075 && Math.abs(x) > 0.078) {
          x *= 0.955;
        }
        if (y < -0.015) {
          const j = Math.min(1, (-0.015 - y) / 0.135);
          x *= (1.0 - j * 0.26);
          if (z > 0.015) z += j * 0.014;
          // 下颌角立体棱线
          if (y > -0.078 && y < -0.035 && Math.abs(x) > 0.055 && z > -0.02 && z < 0.05) {
            x += (x > 0 ? 0.006 : -0.006);
          }
        }

        if (z > 0.035) {
          // 眉骨与眉间隆起
          const browDist = Math.abs(y - 0.038);
          if (browDist < 0.023 && Math.abs(x) < 0.074) {
            z += (1 - browDist / 0.023) * 0.016;
          }
          // 深邃眼窝（眼球内嵌，避免外凸）
          const eyeDistL = Math.hypot(x + 0.038, y - 0.014);
          const eyeDistR = Math.hypot(x - 0.039, y - 0.015);
          if (eyeDistL < 0.026) z -= (1 - eyeDistL / 0.026) * 0.020;
          if (eyeDistR < 0.026) z -= (1 - eyeDistR / 0.026) * 0.020;

          // 颧骨高点与面颊微凹
          const cheekL = Math.hypot(x + 0.057, y + 0.016);
          const cheekR = Math.hypot(x - 0.058, y + 0.015);
          if (cheekL < 0.034) { z += (1 - cheekL / 0.034) * 0.014; x -= (1 - cheekL / 0.034) * 0.008; }
          if (cheekR < 0.034) { z += (1 - cheekR / 0.034) * 0.014; x += (1 - cheekR / 0.034) * 0.008; }
          const hollowL = Math.hypot(x + 0.052, y + 0.052);
          const hollowR = Math.hypot(x - 0.052, y + 0.052);
          if (hollowL < 0.028) z -= (1 - hollowL / 0.028) * 0.008;
          if (hollowR < 0.028) z -= (1 - hollowR / 0.028) * 0.008;

          // 雕塑级鼻梁、鼻尖与左右鼻翼（侧面剪影挺拔连贯）
          if (Math.abs(x) < 0.022 && y < 0.036 && y > -0.036) {
            const nx = 1 - Math.abs(x) / 0.022;
            const ny = 1 - Math.abs(y + 0.008) / 0.044;
            if (ny > 0) z += Math.pow(nx, 1.15) * ny * 0.040;
          }
          const alaeL = Math.hypot(x + 0.016, y + 0.026);
          const alaeR = Math.hypot(x - 0.016, y + 0.026);
          if (alaeL < 0.013) z += (1 - alaeL / 0.013) * 0.011;
          if (alaeR < 0.013) z += (1 - alaeR / 0.013) * 0.011;

          // 人中凹槽与唇缘基础轮廓
          if (Math.abs(x) < 0.011 && y < -0.034 && y > -0.054) {
            z -= (1 - Math.abs(x) / 0.011) * 0.0045;
          }

          // 下睑、法令纹和下唇下方的柔和凹陷。
          const side = Math.abs(x);
          const underEye = Math.hypot((side - 0.039) / 0.020, (y + 0.004) / 0.012);
          const fold = Math.hypot((side - (0.020 - (y + 0.027) * 0.37)) / 0.006, (y + 0.046) / 0.026);
          const chinCrease = Math.hypot(x / 0.027, (y + 0.087) / 0.010);
          z -= 0.0025 * Math.exp(-underEye * underEye);
          z -= 0.0032 * Math.exp(-fold * fold);
          z -= 0.0035 * Math.exp(-chinCrease * chinCrease);

          // 微妙的真实左右面部不对称
          if (x > 0) y += 0.0016;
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
    const teethMat = new THREE.MeshStandardMaterial({ color: 0xe2dac8, roughness: 0.3, metalness: 0.03 });
    const cavityMat = new THREE.MeshStandardMaterial({ color: 0x220a0d, roughness: 0.92 });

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

    // 独立高领（安全低于下颌高度，前倾/低头时不穿插下巴）+ 衣领/肩线/袖口褶皱棱线 + 竖排 8 枚细密纽扣
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.134, 0.135, 22, 1, true, Math.PI * 0.32, Math.PI * 1.36), collarMat);
    collar.position.set(0, 0.475, -0.024);
    collar.rotation.y = Math.PI;
    spine.add(collar);
    const collarRim = new THREE.Mesh(new THREE.TorusGeometry(0.146, 0.011, 8, 22, Math.PI * 1.32), robeMat);
    collarRim.rotation.x = Math.PI / 2;
    collarRim.rotation.z = Math.PI * 0.84;
    collarRim.position.set(0, 0.542, -0.024);
    spine.add(collarRim);

    // 肩部与胸襟长袍垂坠褶皱，让近景肩颈与黑背景有清晰轮廓
    [-0.19, -0.09, 0.09, 0.19].forEach(function (fx) {
      const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.44, 8), innerMat);
      fold.position.set(fx, 0.22, 0.19 - Math.abs(fx) * 0.18);
      fold.rotation.z = fx * 0.16;
      spine.add(fold);
    });
    const leftCuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 8, 16), innerMat);
    leftCuff.rotation.x = Math.PI / 2;
    leftCuff.position.set(-0.29, -0.17, 0.02);
    spine.add(leftCuff);
    const rightCuff = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.011, 8, 16), innerMat);
    rightCuff.rotation.x = Math.PI / 2;
    rightCuff.position.set(0, -0.27, 0);
    rightForearm.add(rightCuff);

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

    // 连续雕塑头部网格 + 鼻孔暗部 + 雕塑双耳（耳廓与耳垂）
    const cranium = new THREE.Mesh(buildSculptedHeadGeometry(THREE), skinMat);
    cranium.position.set(0, 0.115, 0.006);
    cranium.castShadow = true;
    head.add(cranium);

    const nostrilMat = new THREE.MeshStandardMaterial({ color: 0x5c3e36, roughness: 0.9 });
    [-0.0095, 0.0095].forEach(function (nx) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 6), nostrilMat);
      nostril.scale.set(1.2, 0.55, 0.8);
      nostril.position.set(nx, 0.082, 0.132);
      head.add(nostril);
    });

    [-0.105, 0.105].forEach(function (ex) {
      const side = ex > 0 ? 1 : -1;
      const earGroup = new THREE.Group();
      earGroup.position.set(ex, 0.112, -0.014);
      const helix = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0055, 8, 16, Math.PI * 1.45), skinMat);
      helix.rotation.y = side * (Math.PI / 2 - 0.18);
      helix.rotation.z = side * 0.25;
      earGroup.add(helix);
      const earBase = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), skinMat);
      earBase.scale.set(0.36, 1.15, 0.68);
      earGroup.add(earBase);
      head.add(earGroup);
    });

    // 独立真实眼球（放射状虹膜 + 湿润角膜反光 + 贴合弧形上下眼睑 + 自然眉弓）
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
      const catchlightSub = new THREE.Mesh(new THREE.SphereGeometry(0.0014, 6, 6), catchlightMat);
      catchlightSub.position.set(-0.0032, -0.0024, 0.0214);
      eyeball.add(catchlightSub);
      eyes.push(eyeball);

      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0198, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.54), skinMat);
      lid.scale.set(1.12, 0.86, 0.94);
      lid.rotation.x = -0.35;
      eyeSocket.add(lid);
      upperLids.push(lid);

      // 弧形下眼睑（紧贴眼球下缘，避免平直方块感）
      const lowerLid = new THREE.Mesh(new THREE.SphereGeometry(0.0196, 14, 8, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.32), skinMat);
      lowerLid.scale.set(1.10, 0.82, 0.94);
      lowerLid.rotation.x = 0.18;
      eyeSocket.add(lowerLid);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.047, 0.0095, 0.015), hairMat);
      const baseY = 0.154 + (idx === 0 ? -0.0022 : 0.0012);
      const baseRotZ = idx === 0 ? -0.17 : 0.14;
      brow.position.set(ex, baseY, 0.118);
      brow.rotation.z = baseRotZ;
      brow.userData = { baseY: baseY, baseRotZ: baseRotZ, side: idx === 0 ? -1 : 1 };
      head.add(brow);
      brows.push(brow);
    });

    // 内凹口腔、内收上牙列、唇峰弧形上下唇与可动下颌/下牙列（闭口与侧面视角均不穿出嘴唇）
    const oralCavity = new THREE.Mesh(new THREE.SphereGeometry(0.033, 12, 10), cavityMat);
    oralCavity.scale.set(0.96, 0.68, 0.92);
    oralCavity.position.set(0, 0.048, 0.084);
    head.add(oralCavity);

    const upperTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.009, 0.012), teethMat);
    upperTeeth.position.set(0, 0.055, 0.104);
    head.add(upperTeeth);

    const upperLip = new THREE.Mesh(new THREE.SphereGeometry(0.027, 16, 10), lipMat);
    upperLip.scale.set(1.02, 0.22, 0.42);
    upperLip.position.set(0, 0.057, 0.119);
    head.add(upperLip);

    const jawPivot = new THREE.Group();
    jawPivot.name = 'Jaw';
    jawPivot.position.set(0, 0.056, 0.048);
    head.add(jawPivot);

    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), skinMat);
    chin.scale.set(1.02, 0.68, 0.92);
    chin.position.set(0, -0.036, 0.028);
    jawPivot.add(chin);

    const lowerTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.0085, 0.012), teethMat);
    lowerTeeth.position.set(0, -0.012, 0.054);
    jawPivot.add(lowerTeeth);

    const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.025, 16, 10), lipMat);
    lowerLip.scale.set(0.96, 0.24, 0.44);
    lowerLip.position.set(0, -0.010, 0.070);
    jawPivot.add(lowerLip);

    const mouthCorners = [-0.027, 0.028].map(function (mx) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.0056, 8, 6), lipMat);
      c.position.set(mx, 0.052, 0.116);
      c.userData = { baseX: mx };
      head.add(c);
      return c;
    });

    // 分束乌黑及肩长发（自然中分发际线 + 22 条层次渐细发束 + 外层碎发轮廓，安全避开面部、耳朵与高领）
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.133, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hairTop.scale.set(0.90, 1.07, 0.99);
    hairTop.position.set(0, 0.136, -0.008);
    head.add(hairTop);

    [-1, 1].forEach(function (side) {
      const templeWisp = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.006, 0.15, 7), hairMat);
      templeWisp.position.set(side * 0.098, 0.148, 0.055);
      templeWisp.rotation.z = side * 0.22;
      templeWisp.rotation.x = 0.12;
      head.add(templeWisp);
    });

    const hairSwayGroup = new THREE.Group();
    hairSwayGroup.position.set(0, 0.145, -0.012);
    head.add(hairSwayGroup);

    for (let i = 0; i < 22; i++) {
      const t = i / 21;
      const angle = t * Math.PI * 1.40 + Math.PI * 0.30;
      const outerLayer = i % 2 === 0;
      const r = outerLayer ? 0.126 : 0.116;
      const len = outerLayer ? (0.24 + (i % 3) * 0.024) : (0.22 + (i % 3) * 0.022);
      const strand = new THREE.Mesh(new THREE.CylinderGeometry(outerLayer ? 0.017 : 0.019, 0.009, len, 7), hairMat);
      strand.position.set(Math.cos(angle) * r, -len * 0.46, -Math.sin(angle) * r * 0.98 - 0.006);
      strand.rotation.z = Math.cos(angle) * 0.12;
      strand.rotation.x = -0.06;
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
      upperLip.scale.set(1.02 * widthScale, 0.22 * (1 - press * 0.28), 0.42 * (1 + pucker * 0.25));
      upperLip.position.set(0, 0.057 - press * 0.0035, 0.119 + zPush);
      lowerLip.scale.set(0.96 * widthScale, 0.24 * (1 - press * 0.28), 0.44 * (1 + pucker * 0.25));
      lowerLip.position.set(0, -0.010 + press * 0.004, 0.070 + zPush);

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
