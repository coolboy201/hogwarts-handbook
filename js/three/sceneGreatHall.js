/* ============================================================
   js/three/sceneGreatHall.js — 电影级大礼堂总场景控制器（72×32×29m 自由漫游、12 个 F3 机位与性能诊断）
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  function createGreatHallScene(THREE, textures, options) {
    const isMobile = Boolean(options && options.isMobile);
    const quality = (options && options.quality) || (isMobile ? 'low' : 'high');
    const envMap = options && options.envMap ? options.envMap : null;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b101d);
    scene.fog = new THREE.FogExp2(0x101726, isMobile ? 0.0095 : 0.0072);
    if (envMap) scene.environment = envMap;

    // ==================== 1. Assemble Subsystems ====================
    const arch = window.HogwartsApp.GreatHallArchitecture.create(THREE, textures, { isMobile: isMobile, quality: quality, envMap: envMap });
    const sky = window.HogwartsApp.GreatHallSky.create(THREE, { isMobile: isMobile, quality: quality });
    const candles = window.HogwartsApp.GreatHallCandles.create(THREE, { isMobile: isMobile, quality: quality });
    const npcs = window.HogwartsApp.GreatHallNPC.create(THREE, { isMobile: isMobile, quality: quality });
    const interactions = window.HogwartsApp.GreatHallInteractions.create(THREE, arch, candles, npcs);

    scene.add(arch.group);
    scene.add(sky.group);
    scene.add(candles.group);
    scene.add(npcs.group);
    scene.add(interactions.group);

    // ==================== 2. Cinematic Multi-Layer Lighting Rig ====================
    // Warm golden candle bounce + cool midnight blue sky hemisphere
    const hemi = new THREE.HemisphereLight(0x88aae0, 0x4a331d, 0.92);
    scene.add(hemi);

    // Directional cold blue moonlight entering from high stained-glass windows
    const moonDirLight = new THREE.DirectionalLight(0x88b4f4, 0.95);
    moonDirLight.position.set(-22, 26, -12);
    if (!isMobile) {
      moonDirLight.castShadow = true;
      moonDirLight.shadow.mapSize.set(1024, 1024);
      moonDirLight.shadow.camera.near = 4;
      moonDirLight.shadow.camera.far = 92;
      moonDirLight.shadow.camera.left = -28;
      moonDirLight.shadow.camera.right = 28;
      moonDirLight.shadow.camera.top = 40;
      moonDirLight.shadow.camera.bottom = -40;
      moonDirLight.shadow.bias = -0.0005;
    }
    scene.add(moonDirLight);

    // Warm candle zone lights down the nave (small count for 60 FPS!)
    const candleZoneLights = [];
    const zoneCoords = [
      [0, 8.2, 22, 0xffc66e, 34, 34],
      [0, 8.2, 4,  0xffc264, 36, 36],
      [0, 8.2, -14,0xffbe5e, 34, 34],
      [0, 7.6, -29,0xffd084, 32, 26] // Focused Staff Dais illumination
    ];
    zoneCoords.forEach(function (zc) {
      const pl = new THREE.PointLight(zc[3], zc[4], zc[5], 1.75);
      pl.position.set(zc[0], zc[1], zc[2]);
      scene.add(pl);
      candleZoneLights.push({ light: pl, baseIntensity: zc[4], phase: zc[2] * 0.3 });
    });

    // Floating dust & faint golden magic motes in the hall air
    const moteCount = isMobile ? 120 : 320;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() * 2 - 1) * 14.5;
      motePos[i * 3 + 1] = 1.0 + Math.random() * 14.5;
      motePos[i * 3 + 2] = (Math.random() * 2 - 1) * 32.0;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xffdf9a,
      size: isMobile ? 0.09 : 0.075,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // Click-to-walk target ring
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.34, 20),
      new THREE.MeshBasicMaterial({ color: 0xf0c975, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    targetRing.rotation.x = -Math.PI / 2;
    scene.add(targetRing);

    // ==================== 3. Player Controller, Collision & Bench Seating ====================
    const EYE_H = 1.68;
    const SEAT_EYE_H = 1.18;
    const PLAYER_R = 0.42;

    const player = {
      pos: new THREE.Vector3(0, 0, 32.6),
      yaw: 0, // Facing North (-Z) down the entire 72m Great Hall!
      pitch: 0.04,
      velY: 0,
      onGround: true,
      moveTarget: null,
      seated: null,
      savedStandPos: new THREE.Vector3(),
      currentEyeH: EYE_H
    };

    function resetEntryPosition() {
      player.pos.set(0, 0, 32.6);
      player.yaw = 0;
      player.pitch = 0.05;
      player.velY = 0;
      player.onGround = true;
      player.moveTarget = null;
      player.seated = null;
      player.currentEyeH = EYE_H;
      activeCameraPreset = null;
    }

    function canStandAt(x, z, y) {
      if (x < -15.2 || x > 15.2 || z < -34.8 || z > 36.2) return false;
      const colliders = arch.colliders;
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (!c.active) continue;
        if (y >= c.maxY) continue;
        if (x + PLAYER_R > c.minX && x - PLAYER_R < c.maxX && z + PLAYER_R > c.minZ && z - PLAYER_R < c.maxZ) {
          return false;
        }
      }
      return true;
    }

    function sitOnBench(seatCfg) {
      if (!seatCfg) return;
      player.savedStandPos.copy(player.pos);
      player.seated = seatCfg;
      player.pos.set(seatCfg.seatX, 0, seatCfg.seatZ);
      player.yaw = seatCfg.faceYaw;
      player.pitch = -0.05;
      player.moveTarget = null;
    }

    function standUpFromBench() {
      if (!player.seated) return false;
      player.pos.copy(player.savedStandPos);
      player.seated = null;
      return true;
    }

    function resolveSubZone(x, z) {
      if (z <= -24.0) return { key: 'gh_staff_dais', label: '大礼堂 · 教师席高台' };
      if (z >= 27.5) return { key: 'gh_entrance', label: '大礼堂 · 橡木主入口' };
      if (Math.abs(x) <= 2.6) return { key: 'gh_central_aisle', label: '大礼堂 · 中央红毯长廊' };
      return { key: 'gh_banquet_tables', label: '大礼堂 · 学院长桌宴席区' };
    }

    // ==================== 4. All 12 F3 Developer Inspector Camera Presets ====================
    const CAMERA_PRESETS = {
      door_outside:   { pos: new THREE.Vector3(0, 3.1, 26.8),     look: new THREE.Vector3(0, 3.8, 36.0) },
      door_first_view:{ pos: new THREE.Vector3(0, 1.85, 33.2),    look: new THREE.Vector3(0, 5.2, -16.0) },
      central_aisle:  { pos: new THREE.Vector3(0, 2.2, 22.0),     look: new THREE.Vector3(0, 3.8, -28.0) },
      house_table:    { pos: new THREE.Vector3(-2.1, 1.8, 12.2),  look: new THREE.Vector3(-4.2, 1.0, 5.0) },
      feast_closeup:  { pos: new THREE.Vector3(-3.0, 1.38, 10.6), look: new THREE.Vector3(-4.2, 0.92, 9.2) },
      staff_dais:     { pos: new THREE.Vector3(0, 2.4, -20.5),    look: new THREE.Vector3(0, 2.2, -31.0) },
      magic_ceiling:  { pos: new THREE.Vector3(0, 2.4, 6.0),      look: new THREE.Vector3(0, 28.0, -8.0) },
      candles_closeup:{ pos: new THREE.Vector3(-2.5, 6.8, -1.5),  look: new THREE.Vector3(-4.2, 5.4, -4.8) },
      stained_glass:  { pos: new THREE.Vector3(-6.2, 5.2, 3.5),   look: new THREE.Vector3(-15.8, 11.5, 3.5) },
      npc_closeup:    { pos: new THREE.Vector3(-2.74, 1.56, -4.08),look: new THREE.Vector3(-2.05, 1.52, -4.35) },
      floor_closeup:  { pos: new THREE.Vector3(1.6, 1.35, 18.0),  look: new THREE.Vector3(2.8, 0.0, 15.2) },
      aerial_overview:{ pos: new THREE.Vector3(12.8, 18.5, 29.0), look: new THREE.Vector3(-2.0, 2.0, -18.0) }
    };

    let activeCameraPreset = null;
    function setCameraPreset(name) {
      if (!name || name === 'free' || !CAMERA_PRESETS[name]) {
        activeCameraPreset = null;
        return false;
      }
      activeCameraPreset = name;
      return true;
    }

    let stepTimer = 0;

    function update(dt, elapsed, camera, keys, reducedMotion, joyVec) {
      // Update subsystems
      const skyState = sky.update(dt, elapsed, reducedMotion);
      arch.update(dt, elapsed, reducedMotion);
      candles.update(dt, elapsed, camera, reducedMotion);
      npcs.update(dt, elapsed, player.pos, reducedMotion);
      interactions.update(dt, elapsed, reducedMotion);

      // Flicker warm candle zone lights & storm lightning
      for (let i = 0; i < candleZoneLights.length; i++) {
        const zl = candleZoneLights[i];
        zl.light.intensity = zl.baseIntensity + (reducedMotion ? 0 : Math.sin(elapsed * 5.2 + zl.phase) * 2.2);
      }
      moonDirLight.intensity = 0.95 + (skyState.lightning || 0) * 2.4;

      // Drift ambient dust motes
      if (!reducedMotion) {
        const mArr = moteGeo.attributes.position.array;
        for (let i = 0; i < moteCount; i++) {
          mArr[i * 3 + 1] += dt * (0.08 + (i % 4) * 0.03);
          if (mArr[i * 3 + 1] > 16.0) mArr[i * 3 + 1] = 1.0;
        }
        moteGeo.attributes.position.needsUpdate = true;
      }

      // Movement input
      let fwd = 0;
      let right = 0;
      if (keys.KeyW || keys.ArrowUp) fwd += 1;
      if (keys.KeyS || keys.ArrowDown) fwd -= 1;
      if (keys.KeyD || keys.ArrowRight) right += 1;
      if (keys.KeyA || keys.ArrowLeft) right -= 1;
      if (joyVec && (Math.abs(joyVec.x) > 0.08 || Math.abs(joyVec.y) > 0.08)) {
        right += joyVec.x;
        fwd -= joyVec.y;
      }

      // Moving while seated stands the player back up smoothly
      if (player.seated && (Math.abs(fwd) > 0.2 || Math.abs(right) > 0.2)) {
        standUpFromBench();
      }

      if (!activeCameraPreset && !player.seated) {
        const sprint = Boolean(keys.ShiftLeft || keys.ShiftRight);
        const speed = sprint ? 6.6 : 4.2;
        let moveX = 0;
        let moveZ = 0;

        if (Math.abs(fwd) > 0.01 || Math.abs(right) > 0.01) {
          player.moveTarget = null;
          targetRing.material.opacity = 0;
          const len = Math.hypot(fwd, right);
          const nf = fwd / Math.max(1, len);
          const nr = right / Math.max(1, len);
          const sinY = Math.sin(player.yaw);
          const cosY = Math.cos(player.yaw);
          moveX = (-sinY * nf + cosY * nr) * speed * dt;
          moveZ = (-cosY * nf - sinY * nr) * speed * dt;
        } else if (player.moveTarget) {
          const dx = player.moveTarget.x - player.pos.x;
          const dz = player.moveTarget.z - player.pos.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.28) {
            player.moveTarget = null;
            targetRing.material.opacity = 0;
          } else {
            const step = Math.min(d, 4.2 * dt);
            moveX = (dx / d) * step;
            moveZ = (dz / d) * step;
          }
        }

        // Slide-along-axis collision check
        const nextX = player.pos.x + moveX;
        const nextZ = player.pos.z + moveZ;
        if (canStandAt(nextX, player.pos.z, player.pos.y)) player.pos.x = nextX;
        if (canStandAt(player.pos.x, nextZ, player.pos.y)) player.pos.z = nextZ;

        // Vertical gravity & smooth 4-step Dais stairs
        const groundY = arch.getFloorY(player.pos.x, player.pos.z);
        if (!player.onGround || player.pos.y > groundY + 0.03) {
          player.velY -= 16.5 * dt;
          player.pos.y += player.velY * dt;
          if (player.pos.y <= groundY) {
            player.pos.y = groundY;
            player.velY = 0;
            player.onGround = true;
          }
        } else {
          player.pos.y += (groundY - player.pos.y) * Math.min(1, dt * 14.0);
        }

        // Stone vs Crimson Carpet footsteps audio
        const movedDist = Math.hypot(moveX, moveZ);
        if (movedDist > 0.005 && player.onGround) {
          stepTimer -= dt;
          if (stepTimer <= 0) {
            stepTimer = sprint ? 0.34 : 0.48;
            const onCarpet = Math.abs(player.pos.x) <= 1.9 && player.pos.z >= -23.5 && player.pos.z <= 34.5;
            if (window.HogwartsApp.Sound && window.HogwartsApp.Sound.playGreatHallStep) {
              window.HogwartsApp.Sound.playGreatHallStep(onCarpet);
            } else if (window.HogwartsApp.Sound) {
              window.HogwartsApp.Sound.playStep();
            }
          }
        }
      }

      // Smooth eye height interpolation for seated dining vs standing
      const targetEye = player.seated ? SEAT_EYE_H : EYE_H;
      player.currentEyeH += (targetEye - player.currentEyeH) * Math.min(1, dt * 7.5);

      // Apply camera transform
      if (activeCameraPreset && CAMERA_PRESETS[activeCameraPreset]) {
        const p = CAMERA_PRESETS[activeCameraPreset];
        camera.position.copy(p.pos);
        camera.lookAt(p.look);
      } else {
        camera.position.set(player.pos.x, player.pos.y + player.currentEyeH, player.pos.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = player.yaw;
        camera.rotation.x = player.pitch;
        camera.rotation.z = 0;
      }

      // Spatial ambient audio update (distance to hearth fireplace & nave)
      if (window.HogwartsApp.Sound && window.HogwartsApp.Sound.setGreatHallAmbience) {
        const hearthDist = Math.hypot(player.pos.x - 15.0, player.pos.z + 29.6);
        const hearthProx = Math.max(0, Math.min(1, 1 - hearthDist / 18.0));
        window.HogwartsApp.Sound.setGreatHallAmbience(true, hearthProx);
      }

      const nearest = interactions.findNearest(player.pos, Boolean(player.seated));
      const zone = resolveSubZone(player.pos.x, player.pos.z);

      return {
        promptItem: nearest,
        zoneKey: zone.key,
        zoneLabel: zone.label,
        isSeated: Boolean(player.seated)
      };
    }

    function dispose() {
      sky.dispose();
      candles.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      if (window.HogwartsApp.Sound && window.HogwartsApp.Sound.setGreatHallAmbience) {
        window.HogwartsApp.Sound.setGreatHallAmbience(false, 0);
      }
    }

    return {
      scene: scene,
      player: player,
      arch: arch,
      sky: sky,
      candles: candles,
      npcs: npcs,
      interactions: interactions,
      walkableMeshes: arch.walkableMeshes,
      interactables: interactions.interactables,
      CAMERA_PRESETS: CAMERA_PRESETS,
      resetEntryPosition: resetEntryPosition,
      canStandAt: canStandAt,
      sitOnBench: sitOnBench,
      standUpFromBench: standUpFromBench,
      setMainDoorOpen: arch.setMainDoorOpen,
      isMainDoorOpen: arch.isMainDoorOpen,
      setWeather: sky.setWeather,
      getWeather: sky.getWeather,
      setThirteenthState: candles.setThirteenthState,
      triggerCandleSpellBurst: candles.triggerCandleSpellBurst,
      setQuestAurora: sky.setQuestAurora,
      setCameraPreset: setCameraPreset,
      getCameraPreset: function () { return activeCameraPreset; },
      setColliderDebugVisible: function (flag) {
        arch.colliderDebugGroup.visible = Boolean(flag);
      },
      adjustLook: function (dyaw, dpitch) {
        player.yaw += dyaw;
        player.pitch = Math.max(-1.25, Math.min(1.25, player.pitch + dpitch));
      },
      jump: function () {
        if (player.seated) {
          standUpFromBench();
          return;
        }
        if (player.onGround) {
          player.velY = 6.2;
          player.onGround = false;
        }
      },
      setMoveTarget: function (pt) {
        if (!pt || player.seated) return;
        if (!canStandAt(pt.x, pt.z, arch.getFloorY(pt.x, pt.z))) return;
        player.moveTarget = new THREE.Vector3(pt.x, arch.getFloorY(pt.x, pt.z), pt.z);
        targetRing.position.set(pt.x, player.moveTarget.y + 0.04, pt.z);
        targetRing.material.opacity = 0.85;
      },
      getStats: function () {
        return {
          candles: candles.count,
          students: npcs.studentCount,
          weather: sky.getWeather(),
          colliders: arch.colliders.length
        };
      },
      update: update,
      dispose: dispose
    };
  }

  window.HogwartsApp.SceneGreatHall = {
    create: createGreatHallScene
  };
})();
