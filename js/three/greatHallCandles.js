/* ============================================================
   js/three/greatHallCandles.js — 300~520 根 InstancedMesh 漂浮蜡烛系统 + 第十三根异常熄灭蜡烛
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  function createGlowTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0.0, 'rgba(255, 248, 214, 1.0)');
    g.addColorStop(0.28, 'rgba(255, 206, 112, 0.85)');
    g.addColorStop(0.62, 'rgba(255, 148, 48, 0.28)');
    g.addColorStop(1.0, 'rgba(255, 120, 20, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createGreatHallCandles(THREE, options) {
    const isMobile = Boolean(options && options.isMobile);
    const quality = (options && options.quality) || (isMobile ? 'low' : 'high');
    const count = isMobile ? 180 : (quality === 'low' ? 240 : (quality === 'medium' ? 360 : 500));

    const group = new THREE.Group();
    group.name = 'GreatHall_FloatingCandles';

    // Irregular tapered wax cylinder geometry (slightly melted top)
    const waxGeo = new THREE.CylinderGeometry(0.036, 0.044, 0.54, 7, 3);
    const wPos = waxGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const x = wPos.getX(i);
      const y = wPos.getY(i);
      const z = wPos.getZ(i);
      const ang = Math.atan2(z, x);
      const drip = y > 0.1 ? Math.sin(ang * 3.0) * 0.008 : Math.cos(ang * 2.0) * 0.005;
      wPos.setXYZ(i, x + drip, y + (y > 0.24 ? Math.sin(ang * 2.0) * 0.014 : 0), z + drip * 0.7);
    }
    waxGeo.computeVertexNormals();

    const waxMat = new THREE.MeshStandardMaterial({
      color: 0xf4ead2,
      roughness: 0.76,
      metalness: 0.02,
      emissive: new THREE.Color(0x5a3410),
      emissiveIntensity: 0.28
    });

    // Hanging wax drip droplet on side of candle
    const dripGeo = new THREE.ConeGeometry(0.016, 0.11, 5);
    dripGeo.rotateX(Math.PI);

    // Black wick
    const wickGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.05, 4);
    const wickMat = new THREE.MeshBasicMaterial({ color: 0x161210 });

    // Inner bright teardrop flame + outer amber translucent aura
    const flameGeo = new THREE.ConeGeometry(0.028, 0.13, 6);
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xfff5c4,
      transparent: true,
      opacity: 0.96
    });

    const outerFlameGeo = new THREE.ConeGeometry(0.052, 0.21, 6);
    const outerFlameMat = new THREE.MeshBasicMaterial({
      color: 0xffa638,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const glowTex = createGlowTexture(THREE);
    const haloGeo = new THREE.PlaneGeometry(0.68, 0.68);
    const haloMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const waxInst = new THREE.InstancedMesh(waxGeo, waxMat, count);
    const dripInst = new THREE.InstancedMesh(dripGeo, waxMat, count);
    const wickInst = new THREE.InstancedMesh(wickGeo, wickMat, count);
    const flameInst = new THREE.InstancedMesh(flameGeo, flameMat, count);
    const outerInst = new THREE.InstancedMesh(outerFlameGeo, outerFlameMat, count);
    const haloInst = new THREE.InstancedMesh(haloGeo, haloMat, count);

    waxInst.frustumCulled = false;
    dripInst.frustumCulled = false;
    wickInst.frustumCulled = false;
    flameInst.frustumCulled = false;
    outerInst.frustumCulled = false;
    haloInst.frustumCulled = false;

    group.add(waxInst, dripInst, wickInst, flameInst, outerInst, haloInst);

    // Organic, non-grid multi-height distribution (5.2m .. 22.0m) concentrated over the 4 tables & nave
    const candles = [];
    const tableXs = [-10.4, -4.2, 4.2, 10.4];
    for (let i = 0; i < count; i++) {
      const band = Math.random();
      let bx, bz, by;
      if (band < 0.62) {
        // Clustered organically over the four house tables
        const tx = tableXs[i % 4];
        bx = tx + (Math.random() - 0.5) * 4.4;
        bz = -19.5 + Math.random() * 43.0;
        by = 5.4 + Math.pow(Math.random(), 1.15) * 14.2;
      } else if (band < 0.84) {
        // Central grand nave soaring up toward the enchanted ceiling
        bx = (Math.random() - 0.5) * 8.6;
        bz = -23.0 + Math.random() * 54.0;
        by = 7.8 + Math.random() * 14.0;
      } else {
        // Over Staff Dais & upper side galleries
        bx = (Math.random() - 0.5) * 24.0;
        bz = -33.0 + Math.random() * 64.0;
        by = 8.5 + Math.random() * 13.0;
      }

      candles.push({
        baseX: bx,
        baseY: by,
        baseZ: bz,
        scaleH: 0.68 + Math.random() * 0.95,
        scaleR: 0.78 + Math.random() * 0.58,
        bobAmp: 0.14 + Math.random() * 0.34,
        bobFreq: 0.55 + Math.random() * 1.15,
        driftAmp: 0.08 + Math.random() * 0.22,
        driftFreq: 0.28 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        flickerPhase: Math.random() * Math.PI * 2,
        flickerFreq: 6.5 + Math.random() * 8.5,
        swayAngle: Math.random() * Math.PI * 2,
        extinguishTimer: 12 + Math.random() * 95,
        extinguishedFor: 0
      });
    }

    // === Quest Special: The 13th Anomalous Floating Candle (above Table 1 seat at x=-4.2, z=-4.5) ===
    const thirteenthGroup = new THREE.Group();
    thirteenthGroup.name = 'GreatHall_ThirteenthCandle';
    thirteenthGroup.position.set(-4.2, 4.95, -4.5);

    const tWax = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.068, 0.84, 10),
      new THREE.MeshStandardMaterial({
        color: 0xd9d2c4,
        roughness: 0.74,
        emissive: new THREE.Color(0x283652),
        emissiveIntensity: 0.22
      })
    );
    thirteenthGroup.add(tWax);

    const tWick = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.08, 6), wickMat);
    tWick.position.y = 0.45;
    thirteenthGroup.add(tWick);

    const tFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.22, 8),
      new THREE.MeshBasicMaterial({ color: 0x9ed4ff, transparent: true, opacity: 0.95 })
    );
    tFlame.position.y = 0.58;
    thirteenthGroup.add(tFlame);

    const tHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x8cc8ff,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    tHalo.scale.set(1.25, 1.25, 1);
    tHalo.position.y = 0.58;
    thirteenthGroup.add(tHalo);

    // Rising faint smoke wisp when the 13th candle extinguishes
    const smokeMat = new THREE.MeshBasicMaterial({
      color: 0xaab4c8,
      transparent: true,
      opacity: 0.35,
      depthWrite: false
    });
    const smokeWisp = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.045, 0.65, 6), smokeMat);
    smokeWisp.position.y = 0.78;
    thirteenthGroup.add(smokeWisp);
    group.add(thirteenthGroup);

    let thirteenthResolved = false;
    let thirteenthColorMode = 'anomalous'; // 'anomalous' | 'silver_reveal' | 'warm_restored'
    let magicBoostTimer = 0;

    function setThirteenthState(mode) {
      thirteenthColorMode = mode || 'anomalous';
      thirteenthResolved = mode === 'silver_reveal' || mode === 'warm_restored';
      if (mode === 'silver_reveal') {
        tFlame.material.color.setHex(0xc8ecff);
        tHalo.material.color.setHex(0x8fd4ff);
      } else if (mode === 'warm_restored') {
        tFlame.material.color.setHex(0xfff1b8);
        tHalo.material.color.setHex(0xffc966);
      } else {
        tFlame.material.color.setHex(0x9ed4ff);
        tHalo.material.color.setHex(0x8cc8ff);
      }
    }

    function triggerCandleSpellBurst() {
      magicBoostTimer = 4.5;
    }

    const dummy = new THREE.Object3D();
    const camQuat = new THREE.Quaternion();

    function update(dt, elapsed, camera, reducedMotion) {
      if (camera) camQuat.copy(camera.quaternion);
      if (magicBoostTimer > 0) magicBoostTimer = Math.max(0, magicBoostTimer - dt);
      const boostFactor = magicBoostTimer > 0 ? Math.sin((magicBoostTimer / 4.5) * Math.PI) : 0;

      for (let i = 0; i < count; i++) {
        const c = candles[i];
        // Occasional natural extinguish & magical reignite
        if (!reducedMotion) {
          if (c.extinguishedFor > 0) {
            c.extinguishedFor -= dt;
          } else {
            c.extinguishTimer -= dt;
            if (c.extinguishTimer <= 0) {
              c.extinguishedFor = 1.6 + Math.random() * 2.2;
              c.extinguishTimer = 35 + Math.random() * 110;
            }
          }
        }
        const lit = c.extinguishedFor <= 0;

        const bob = reducedMotion ? 0 : Math.sin(elapsed * c.bobFreq + c.phase) * c.bobAmp;
        const dx = reducedMotion ? 0 : Math.cos(elapsed * c.driftFreq + c.phase) * c.driftAmp;
        const dz = reducedMotion ? 0 : Math.sin(elapsed * c.driftFreq * 0.85 + c.phase * 1.3) * c.driftAmp;
        const x = c.baseX + dx;
        const y = c.baseY + bob + boostFactor * (0.65 + (i % 7) * 0.12);
        const z = c.baseZ + dz;

        const tiltX = reducedMotion ? 0 : Math.sin(elapsed * 0.9 + c.phase) * 0.045;
        const tiltZ = reducedMotion ? 0 : Math.cos(elapsed * 0.75 + c.phase) * 0.045;

        // Wax body
        dummy.position.set(x, y, z);
        dummy.rotation.set(tiltX, c.swayAngle, tiltZ);
        dummy.scale.set(c.scaleR, c.scaleH, c.scaleR);
        dummy.updateMatrix();
        waxInst.setMatrixAt(i, dummy.matrix);

        // Melted wax drip
        const topY = y + 0.27 * c.scaleH;
        dummy.position.set(x + Math.cos(c.swayAngle) * 0.04 * c.scaleR, topY - 0.08, z + Math.sin(c.swayAngle) * 0.04 * c.scaleR);
        dummy.rotation.set(0, c.swayAngle, 0);
        dummy.scale.set(c.scaleR, c.scaleH * 0.85, c.scaleR);
        dummy.updateMatrix();
        dripInst.setMatrixAt(i, dummy.matrix);

        // Wick
        dummy.position.set(x, topY + 0.025, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        wickInst.setMatrixAt(i, dummy.matrix);

        // Flame & soft glow
        if (lit) {
          const fl = reducedMotion ? 1.0 : (0.86 + Math.sin(elapsed * c.flickerFreq + c.flickerPhase) * 0.16 + boostFactor * 0.35);
          const draft = reducedMotion ? 0 : Math.sin(elapsed * 2.4 + c.phase) * 0.14;

          dummy.position.set(x, topY + 0.095, z);
          dummy.rotation.set(draft, 0, draft * 0.7);
          dummy.scale.set(c.scaleR * (0.9 + fl * 0.15), fl, c.scaleR * (0.9 + fl * 0.15));
          dummy.updateMatrix();
          flameInst.setMatrixAt(i, dummy.matrix);

          dummy.position.set(x, topY + 0.12, z);
          dummy.scale.set(c.scaleR * (1.0 + boostFactor * 0.4), fl * (1.05 + boostFactor * 0.35), c.scaleR * (1.0 + boostFactor * 0.4));
          dummy.updateMatrix();
          outerInst.setMatrixAt(i, dummy.matrix);

          dummy.position.set(x, topY + 0.11, z);
          dummy.quaternion.copy(camQuat);
          const hs = (0.85 + fl * 0.25 + boostFactor * 0.55) * c.scaleR;
          dummy.scale.set(hs, hs, hs);
          dummy.updateMatrix();
          haloInst.setMatrixAt(i, dummy.matrix);
        } else {
          dummy.position.set(x, topY, z);
          dummy.scale.set(0.0001, 0.0001, 0.0001);
          dummy.updateMatrix();
          flameInst.setMatrixAt(i, dummy.matrix);
          outerInst.setMatrixAt(i, dummy.matrix);
          haloInst.setMatrixAt(i, dummy.matrix);
        }
      }

      waxInst.instanceMatrix.needsUpdate = true;
      dripInst.instanceMatrix.needsUpdate = true;
      wickInst.instanceMatrix.needsUpdate = true;
      flameInst.instanceMatrix.needsUpdate = true;
      outerInst.instanceMatrix.needsUpdate = true;
      haloInst.instanceMatrix.needsUpdate = true;

      // Update the 13th Anomalous Candle (cyclically flickers & goes out every ~9s until quest resolved)
      thirteenthGroup.position.y = 4.95 + Math.sin(elapsed * 1.15) * 0.22;
      if (thirteenthResolved) {
        tFlame.visible = true;
        tHalo.visible = true;
        smokeWisp.visible = false;
        const pulse = 1.0 + Math.sin(elapsed * 4.2) * 0.14;
        tFlame.scale.set(pulse, pulse * 1.15, pulse);
        tHalo.material.opacity = 0.78 + Math.sin(elapsed * 3.1) * 0.14;
      } else {
        const cycle = elapsed % 9.0;
        const isOut = cycle > 4.2;
        tFlame.visible = !isOut;
        tHalo.visible = !isOut;
        smokeWisp.visible = isOut;
        if (!isOut) {
          const sputter = cycle > 3.2 ? Math.abs(Math.sin(elapsed * 26)) * 0.65 : 1.0;
          tFlame.scale.set(sputter, sputter, sputter);
          tHalo.material.opacity = 0.65 * sputter;
        } else {
          smokeWisp.position.y = 0.68 + ((cycle - 4.2) / 4.8) * 0.55;
          smokeMat.opacity = Math.max(0, 0.36 * (1 - (cycle - 4.2) / 4.8));
        }
      }
    }

    function dispose() {
      waxGeo.dispose();
      waxMat.dispose();
      dripGeo.dispose();
      wickGeo.dispose();
      wickMat.dispose();
      flameGeo.dispose();
      flameMat.dispose();
      outerFlameGeo.dispose();
      outerFlameMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      glowTex.dispose();
    }

    return {
      group: group,
      count: count,
      thirteenthGroup: thirteenthGroup,
      setThirteenthState: setThirteenthState,
      triggerCandleSpellBurst: triggerCandleSpellBurst,
      update: update,
      dispose: dispose
    };
  }

  window.HogwartsApp.GreatHallCandles = {
    create: createGreatHallCandles
  };
})();
