/* ============================================================
   js/three/scenePotions.js — 场景三：魔药教室、魔药教授 NPC 与两步配药玩法
   （含真实门洞与碰撞、GLB 教授模型+骨骼动画、先选瓶再倒入、独立防穿模近景突脸演出）
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  function createPotionsScene(THREE, textures, options) {
    const isMobile = Boolean(options && options.isMobile);
    const cfg = window.HogwartsApp.PROFESSOR_CONFIG || {
      name: '赛弗勒斯·黑杉教授',
      modelUrl: './assets/models/professor.glb',
      animations: { idle: 'Idle', turnHead: 'TurnHead', leanIn: 'LeanIn' },
      placement: { x: -2.35, y: 0, z: -2.15, rotationY: 0.52 },
      approachDistance: 4.3,
      scareDurationMs: 1050,
      scareCameraOffset: { forward: 0.92, height: 1.62, lookHeight: 1.56 },
      lines: {
        approach: '先看配方，再碰药瓶。',
        wrongPour: '你刚才倒了什么？',
        success: '至少这次，你看了配方。',
        retryPrompt: '本轮配药已清空，请先重新看清配方顺序再选瓶。'
      }
    };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0d1219);
    scene.fog = new THREE.FogExp2(0x0d1219, 0.044);

    const hemi = new THREE.HemisphereLight(0x41566c, 0x17120e, 0.58);
    scene.add(hemi);

    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      bumpMap: textures.wet_stone_bump || null,
      bumpScale: 0.055,
      color: 0x5d6770,
      roughness: 0.74,
      metalness: 0.08
    });
    const wetFloorMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      color: 0x3b434b,
      roughness: 0.34,
      metalness: 0.14
    });
    const shelfWoodMat = new THREE.MeshStandardMaterial({
      color: 0x332216,
      roughness: 0.82
    });
    const doorWoodMat = new THREE.MeshStandardMaterial({
      map: textures.aged_wood_bench || null,
      color: 0x3b2719,
      roughness: 0.76
    });

    // 1. 地下潮湿条石教室空间（复用原房间范围 x∈[-4.6,4.6], z∈[-4.6,4.6]）
    const floor = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.2, 9.6), wetFloorMat);
    floor.position.set(0, -0.1, 0);
    floor.userData = { walkable: true };
    scene.add(floor);
    const walkableMeshes = [floor];

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.3, 9.8), stoneMat);
    ceiling.position.set(0, 4.35, 0);
    scene.add(ceiling);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.8, 4.5, 0.4), stoneMat);
    backWall.position.set(0, 2.15, -4.6);
    scene.add(backWall);

    // 南墙带真实敞开门洞（x∈[-1.0, 1.0] 完全贯通，不挡通行）
    const frontWallLeft = new THREE.Mesh(new THREE.BoxGeometry(3.9, 4.5, 0.4), stoneMat);
    frontWallLeft.position.set(-2.95, 2.15, 4.6);
    scene.add(frontWallLeft);

    const frontWallRight = new THREE.Mesh(new THREE.BoxGeometry(3.9, 4.5, 0.4), stoneMat);
    frontWallRight.position.set(2.95, 2.15, 4.6);
    scene.add(frontWallRight);

    const frontWallTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 0.44), stoneMat);
    frontWallTop.position.set(0, 3.75, 4.6);
    scene.add(frontWallTop);

    // 敞开的地窖木门扇（向外侧折开，绝不阻挡门洞）
    const openDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.7, 3.05, 0.12), doorWoodMat);
    openDoorLeaf.position.set(1.65, 1.52, 4.18);
    openDoorLeaf.rotation.y = -1.25;
    scene.add(openDoorLeaf);

    const exitPlaque = window.HogwartsApp.Models.createSignPlaque(THREE, '返回城堡走廊', '地窖石门 · 出口', '#7fa898');
    exitPlaque.position.set(0, 3.35, 4.34);
    exitPlaque.rotation.y = Math.PI;
    scene.add(exitPlaque);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.5, 9.8), stoneMat);
    leftWall.position.set(-4.6, 2.15, 0);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.5, 9.8), stoneMat);
    rightWall.position.set(4.6, 2.15, 0);
    scene.add(rightWall);

    // 墙面暖壁灯与操作台上方吊灯
    const sconceLeft = new THREE.PointLight(0xe5a955, 1.35, 10);
    sconceLeft.position.set(-3.8, 2.9, -1.8);
    scene.add(sconceLeft);

    const sconceRight = new THREE.PointLight(0xe5a955, 1.35, 10);
    sconceRight.position.set(3.8, 2.9, -1.8);
    scene.add(sconceRight);

    const overheadWarm = new THREE.PointLight(0xf3d49b, 1.18, 7.8);
    overheadWarm.position.set(0, 3.15, 0.4);
    scene.add(overheadWarm);

    // 2. 背景药材木架与实例化装饰药瓶
    [-2.85, 2.85].forEach(function (sx) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.9, 0.45), shelfWoodMat);
      shelf.position.set(sx, 1.45, -4.15);
      scene.add(shelf);
    });

    const decorGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.22, 8);
    const decorMat = new THREE.MeshStandardMaterial({
      color: 0x6f8fa3,
      roughness: 0.22,
      metalness: 0.1,
      transparent: true,
      opacity: 0.72
    });
    const decorCount = isMobile ? 16 : 32;
    const decorInst = new THREE.InstancedMesh(decorGeo, decorMat, decorCount);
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

    // 3. 墙面 3D 配方板（位于北墙正中，操作台后上方，始终清晰可见）
    const recipeBoard = window.HogwartsApp.Models.createRecipeBoard3D(THREE);
    recipeBoard.position.set(0, 2.38, -4.32);
    scene.add(recipeBoard);

    // 4. 魔药操作台与锡镴坩埚
    const bench = window.HogwartsApp.Models.createPotionsBench(THREE, textures);
    bench.position.set(0, 0, -0.4);
    scene.add(bench);

    const cauldron = window.HogwartsApp.Models.createPewterCauldron(THREE, textures);
    cauldron.position.set(0, 0.99, -0.42);
    scene.add(cauldron);

    // 5. 讲台与魔药教授 NPC（左前方，不堵门、不挡操作台）
    const lectern = window.HogwartsApp.Models.createLectern(THREE, textures);
    lectern.position.set(-2.02, 0, -1.56);
    lectern.rotation.y = cfg.placement.rotationY;
    scene.add(lectern);

    const professorRig = new THREE.Group();
    professorRig.name = 'ProfessorRig';
    professorRig.position.set(cfg.placement.x, cfg.placement.y, cfg.placement.z);
    professorRig.rotation.y = cfg.placement.rotationY;
    scene.add(professorRig);

    // 教授面部柔和补光（保证近景面部清晰可辨，无频闪）
    const professorFaceLight = new THREE.PointLight(0xead9be, 0.55, 3.2);
    professorFaceLight.position.set(0.15, 1.88, 0.85);
    professorRig.add(professorFaceLight);

    // 先挂载程序化兜底模型，异步无缝升级为 assets/models/professor.glb
    let professorModel = window.HogwartsApp.Models.createProfessorFallback(THREE);
    let professorModelSource = 'fallback';
    let professorMixer = null;
    let professorActions = {};
    let currentAnimName = '';
    let headNode = professorModel.userData.head || null;
    let spineNode = professorModel.userData.spine || null;
    professorRig.add(professorModel);

    function playProfessorAnim(animKey, loopOnce) {
      if (!professorMixer) return;
      const clipName = (cfg.animations && cfg.animations[animKey]) || animKey;
      const action = professorActions[clipName];
      if (!action) return;
      if (currentAnimName === clipName && !loopOnce) return;

      Object.keys(professorActions).forEach(function (k) {
        if (k !== clipName) professorActions[k].fadeOut(0.14);
      });
      action.reset();
      action.setLoop(loopOnce ? THREE.LoopOnce : THREE.LoopRepeat, loopOnce ? 1 : Infinity);
      action.clampWhenFinished = Boolean(loopOnce);
      action.fadeIn(0.12).play();
      currentAnimName = clipName;
    }

    if (window.HogwartsApp.GLBLoader && cfg.modelUrl) {
      window.HogwartsApp.GLBLoader.load(THREE, cfg.modelUrl).then(function (glb) {
        professorRig.remove(professorModel);
        professorModel = glb.scene;
        professorModelSource = 'glb';
        professorRig.add(professorModel);

        headNode = professorModel.getObjectByName('Head') || null;
        spineNode = professorModel.getObjectByName('Spine') || null;

        if (glb.animations && glb.animations.length > 0 && THREE.AnimationMixer) {
          professorMixer = new THREE.AnimationMixer(professorModel);
          glb.animations.forEach(function (clip) {
            professorActions[clip.name] = professorMixer.clipAction(clip);
          });
          playProfessorAnim('idle', false);
        }
      }).catch(function () {
        // 离线或 file:// 场景下保留高质量程序化兜底教授
        professorModelSource = 'fallback';
      });
    }

    // 6. 粒子系统（银桦灰粉尘 / 萤火苔光点 / 倒错冒烟）
    const pCount = isMobile ? 28 : 54;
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
    const pMat = new THREE.PointsMaterial({
      color: 0xdce6f0,
      size: 0.045,
      transparent: true,
      opacity: 0.92,
      depthWrite: false
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    function spawnParticles(mode) {
      if (mode === 'powder') {
        pMat.color.setHex(0xe2ebf2);
        pMat.size = 0.036;
        for (let i = 0; i < pCount; i++) {
          pPositions[i * 3] = (Math.random() - 0.5) * 0.14;
          pPositions[i * 3 + 1] = 1.98 + Math.random() * 0.24;
          pPositions[i * 3 + 2] = -0.42 + (Math.random() - 0.5) * 0.14;
          pVelocities[i] = { vx: (Math.random() - 0.5) * 0.08, vy: -0.55 - Math.random() * 0.35, vz: (Math.random() - 0.5) * 0.08, life: 1.4 };
        }
      } else if (mode === 'sparks') {
        pMat.color.setHex(0xffd778);
        pMat.size = 0.052;
        for (let i = 0; i < pCount; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * 0.28;
          pPositions[i * 3] = Math.cos(a) * r;
          pPositions[i * 3 + 1] = 1.52 + Math.random() * 0.08;
          pPositions[i * 3 + 2] = -0.42 + Math.sin(a) * r;
          pVelocities[i] = { vx: (Math.random() - 0.5) * 0.12, vy: 0.28 + Math.random() * 0.35, vz: (Math.random() - 0.5) * 0.12, life: 2.2 };
        }
      } else if (mode === 'smoke') {
        pMat.color.setHex(0xb8c0c8);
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

    // 7. 教室内可走动角色与碰撞体（保证门洞贯通、操作台与讲台不卡墙）
    const player = {
      pos: new THREE.Vector3(0, 1.65, 3.35),
      yaw: 0,
      pitch: -0.05,
      target: null,
      radius: 0.32
    };

    const colliders = [
      // 中央操作台 + 坩埚
      { name: 'bench', minX: -1.42, maxX: 1.42, minZ: -1.05, maxZ: 0.25 },
      // 讲台与魔药教授站位
      { name: 'lectern_professor', minX: -2.75, maxX: -1.64, minZ: -2.55, maxZ: -1.24 }
    ];

    function canStandAt(x, z) {
      const r = player.radius;
      // 房间四壁边界（南墙门洞 x∈[-0.78, 0.78] 允许走到 z=4.22 触发出门）
      const inDoorway = Math.abs(x) <= 0.78;
      const maxZ = inDoorway ? 4.22 : 4.02;
      if (x < -4.02 || x > 4.02 || z < -3.72 || z > maxZ) return false;

      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) {
          return false;
        }
      }
      return true;
    }

    // 8. 镜头状态与独立突脸演出镜头（不移动玩家实体，防止把玩家推进墙里）
    let cameraMode = 'explore'; // 'explore' | 'workbench'
    const scareCamera = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(1, window.innerHeight), 0.08, 22);

    // 9. 配药与教授互动状态
    let brewStep = 0;
    let selectedIngredientId = null;
    let runeRevealProgress = 0;
    let runeReadyToInspect = false;
    let runeInspected = false;
    let rippleTimer = 0;
    let coldMistTarget = 0;
    let activePour = null;

    let hasGreetedPlayer = false;
    let currentHeadYaw = 0;
    let scareState = {
      active: false,
      elapsed: 0,
      duration: (cfg.scareDurationMs || 1050) / 1000,
      reducedMotion: false,
      onComplete: null
    };

    function syncFromSavedState() {
      const st = window.HogwartsApp.State && window.HogwartsApp.State.get();
      if (st && st.clues && st.clues.potions) {
        brewStep = 3;
        runeRevealProgress = 1;
        runeReadyToInspect = true;
        runeInspected = true;
        cauldron.userData.liquidMat.color.setHex(0xb8862f);
        cauldron.userData.liquidMat.emissive.setHex(0x6e4f16);
        cauldron.userData.glowLight.color.setHex(0xf4c56a);
        cauldron.userData.glowLight.intensity = 2.0;
        cauldron.userData.runeMat.opacity = 0.96;
        if (recipeBoard.userData.updateSteps) recipeBoard.userData.updateSteps(3);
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

    function resetBrewing() {
      brewStep = 0;
      selectedIngredientId = null;
      activePour = null;
      runeRevealProgress = 0;
      runeReadyToInspect = false;
      runeInspected = false;
      coldMistTarget = 0;
      rippleTimer = 0;
      resetBottlePositions();
      cauldron.userData.liquidMat.color.setHex(0x263a4d);
      cauldron.userData.liquidMat.emissive.setHex(0x0d1b29);
      cauldron.userData.glowLight.color.setHex(0x4a7599);
      cauldron.userData.glowLight.intensity = 0.4;
      cauldron.userData.coldMistMat.opacity = 0;
      cauldron.userData.runeMat.opacity = 0;
      if (recipeBoard.userData.updateSteps) recipeBoard.userData.updateSteps(0);
    }

    function selectIngredient(ingId) {
      if (scareState.active || activePour) {
        return { blocked: true, selectedId: selectedIngredientId };
      }
      const P = window.HogwartsApp.DATA.POTION_DATA;
      const found = P.ingredients.find(function (item) { return item.id === ingId; });
      if (!found) return { blocked: false, selectedId: selectedIngredientId };

      selectedIngredientId = ingId;
      resetBottlePositions();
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
      scareState.onComplete = null;
      activePour = null;
      professorFaceLight.intensity = 0.55;
      if (spineNode) spineNode.rotation.set(0, 0, 0);
      if (headNode) headNode.rotation.set(0, 0, 0);
      playProfessorAnim('idle', false);
      resetBrewing();
      return true;
    }

    function pourSelected(callbacks) {
      const cb = callbacks || {};
      if (scareState.active || activePour) {
        return { blocked: true, message: '请等待当前动作结束。' };
      }
      if (brewStep >= 3) {
        return { ok: true, step: 3, message: '本轮配药已完成。可观察锅底秘文，或点击「再次挑战」。' };
      }
      if (!selectedIngredientId) {
        return { ok: false, noSelection: true, step: brewStep, message: '请先选择一瓶药材，再执行「倒入」。' };
      }

      const ingId = selectedIngredientId;
      selectedIngredientId = null;
      const P = window.HogwartsApp.DATA.POTION_DATA;
      const bottle = bench.userData.bottles[ingId];
      if (bottle) {
        activePour = {
          bottle: bottle,
          elapsed: 0,
          duration: 0.65,
          homePos: bottle.userData.homePos.clone()
        };
      }

      const expected = P.correctOrder[brewStep];
      if (ingId === expected) {
        brewStep += 1;
        if (recipeBoard.userData.updateSteps) recipeBoard.userData.updateSteps(brewStep);

        if (brewStep === 1) {
          spawnParticles('powder');
          coldMistTarget = 0.62;
          cauldron.userData.liquidMat.color.setHex(0x45586b);
          cauldron.userData.glowLight.color.setHex(0xc8d8e8);
          cauldron.userData.glowLight.intensity = 1.05;
          if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playPourPowder();
          return { ok: true, step: 1, message: '已倒入「银桦灰」，素白冷雾沿锅壁沉定。请继续对照配方选瓶。' };
        }
        if (brewStep === 2) {
          rippleTimer = 2.4;
          coldMistTarget = 0.15;
          cauldron.userData.liquidMat.color.setHex(0x215ea8);
          cauldron.userData.emissiveIntensity = 0.7;
          cauldron.userData.liquidMat.emissive.setHex(0x1e60b8);
          cauldron.userData.glowLight.color.setHex(0x4ea8ff);
          cauldron.userData.glowLight.intensity = 3.0;
          if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playLiquidRipple();
          return { ok: true, step: 2, message: '已倒入「月露草」，坩埚泛起幽蓝波纹。请完成最后一步。' };
        }
        if (brewStep === 3) {
          spawnParticles('sparks');
          coldMistTarget = 0;
          cauldron.userData.liquidMat.color.setHex(0xb8862f);
          cauldron.userData.liquidMat.emissive.setHex(0x7c5718);
          cauldron.userData.glowLight.color.setHex(0xffd273);
          cauldron.userData.glowLight.intensity = 2.5;
          runeRevealProgress = 0.08;
          runeReadyToInspect = true;
          if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playRuneReveal();
          return {
            ok: true,
            step: 3,
            completed: true,
            runeReady: true,
            professorLine: cfg.lines.success,
            message: '三步配药全部正确！锅底秘文正在显现，你也可以随时点击「再次挑战」。'
          };
        }
      }

      // 实际倒错：坩埚冒出一团烟 + 约 1 秒近景俯身突脸演出（或减少动态效果下原地训话）
      spawnParticles('smoke');
      cauldron.userData.glowLight.color.setHex(0x7a8594);
      cauldron.userData.glowLight.intensity = 1.25;
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playPotionErr();

      const reduced = Boolean(cb.reducedMotion);
      scareState.active = true;
      scareState.elapsed = 0;
      scareState.duration = (cfg.scareDurationMs || 1050) / 1000;
      scareState.reducedMotion = reduced;
      scareState.onComplete = typeof cb.onScareComplete === 'function' ? cb.onScareComplete : null;

      if (!reduced) {
        professorFaceLight.intensity = 1.15;
        playProfessorAnim('leanIn', true);
      }

      return {
        ok: false,
        scareTriggered: true,
        reducedMotion: reduced,
        step: brewStep,
        professorLine: cfg.lines.wrongPour,
        message: '坩埚冒出一团灰烟……'
      };
    }

    function inspectRunes() {
      if (!runeReadyToInspect) return false;
      runeInspected = true;
      const P = window.HogwartsApp.DATA.POTION_DATA;
      const isNew = window.HogwartsApp.State.setClue('potions', P.clueText);
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playChime();
      if (isNew) {
        window.HogwartsApp.pulseHandbook('锅底秘文已记入入学手册！');
      }
      return true;
    }

    function updateScareCamera(progress) {
      const off = cfg.scareCameraOffset || { forward: 0.92, height: 1.62, lookHeight: 1.56 };
      // 前 18% 快速贴近至安全近景距 0.92m，后续稳定定格，无剧烈晃动与穿模
      const ease = Math.min(1, progress / 0.18);
      const smooth = 1 - Math.pow(1 - ease, 3);
      const dist = 1.24 - (1.24 - off.forward) * smooth;

      const localCam = new THREE.Vector3(0, off.height, dist);
      const localLook = new THREE.Vector3(0, off.lookHeight, 0.08);
      professorRig.updateMatrixWorld(true);
      scareCamera.position.copy(localCam.applyMatrix4(professorRig.matrixWorld));
      scareCamera.lookAt(localLook.applyMatrix4(professorRig.matrixWorld));
    }

    function update(dt, elapsed, camera, keys, reducedMotion) {
      let promptItem = null;
      let approachLine = null;

      // 1. 突脸演出状态更新（期间锁定移动与重复倒入，不移动玩家实体）
      if (scareState.active) {
        scareState.elapsed += dt;
        const p = Math.min(1, scareState.elapsed / scareState.duration);

        if (professorMixer) {
          professorMixer.update(dt);
        } else if (!scareState.reducedMotion && spineNode && headNode) {
          const leanCurve = p < 0.25 ? (p / 0.25) : (p > 0.85 ? (1 - p) / 0.15 : 1);
          spineNode.rotation.x = 0.22 * leanCurve;
          headNode.rotation.x = -0.14 * leanCurve;
          headNode.rotation.y = 0;
        }

        if (!scareState.reducedMotion) {
          scareCamera.aspect = camera.aspect;
          scareCamera.updateProjectionMatrix();
          updateScareCamera(p);
        }

        if (scareState.elapsed >= scareState.duration) {
          const doneCb = scareState.onComplete;
          scareState.active = false;
          scareState.elapsed = 0;
          scareState.onComplete = null;
          professorFaceLight.intensity = 0.55;
          if (spineNode) spineNode.rotation.set(0, 0, 0);
          if (headNode) headNode.rotation.set(0, 0, 0);
          playProfessorAnim('idle', false);
          resetBrewing();
          if (doneCb) doneCb(cfg.lines.retryPrompt);
        }
      } else {
        // 2. 非演出态：教室自由行走或工作台近景镜头
        if (cameraMode === 'explore') {
          const speed = 2.9;
          const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
          const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
          const moveVec = new THREE.Vector3();

          if (keys && (keys.KeyW || keys.ArrowUp)) moveVec.add(forward);
          if (keys && (keys.KeyS || keys.ArrowDown)) moveVec.sub(forward);
          if (keys && (keys.KeyD || keys.ArrowRight)) moveVec.add(right);
          if (keys && (keys.KeyA || keys.ArrowLeft)) moveVec.sub(right);

          if (moveVec.lengthSq() > 0.001) {
            player.target = null;
            moveVec.normalize().multiplyScalar(speed * dt);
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

          camera.position.lerp(player.pos, Math.min(1, dt * 10));
          camera.rotation.order = 'YXZ';
          camera.rotation.y = player.yaw;
          camera.rotation.x = player.pitch;

          // 检测靠近操作台或出口门洞
          const distBench = Math.hypot(player.pos.x - 0, player.pos.z - 0.55);
          const distDoor = Math.hypot(player.pos.x - 0, player.pos.z - 4.15);
          if (distDoor < 1.35) {
            promptItem = { action: 'exit_corridor', label: '走出地窖门（返回走廊）' };
          } else if (distBench < 1.85) {
            promptItem = { action: 'enter_workbench', label: '靠近操作台配药' };
          }
        } else {
          const targetPos = isMobile ? new THREE.Vector3(0, 2.28, 1.38) : new THREE.Vector3(0, 2.12, 1.06);
          camera.position.lerp(targetPos, Math.min(1, dt * 6));
          camera.lookAt(0, 1.34, -0.42);
        }

        // 3. 教授常态待机与靠近转头看向玩家
        const refX = cameraMode === 'workbench' ? 0 : player.pos.x;
        const refZ = cameraMode === 'workbench' ? 1.05 : player.pos.z;
        const distToProf = Math.hypot(refX - professorRig.position.x, refZ - professorRig.position.z);

        let targetHeadYaw = 0;
        if (distToProf <= (cfg.approachDistance || 4.3)) {
          const angleWorld = Math.atan2(refX - professorRig.position.x, refZ - professorRig.position.z);
          let rel = angleWorld - professorRig.rotation.y;
          while (rel > Math.PI) rel -= Math.PI * 2;
          while (rel < -Math.PI) rel += Math.PI * 2;
          targetHeadYaw = Math.max(-0.62, Math.min(0.62, rel));

          if (!hasGreetedPlayer) {
            hasGreetedPlayer = true;
            approachLine = cfg.lines.approach;
          }
        }

        if (professorMixer) {
          professorMixer.update(dt);
        }
        currentHeadYaw += (targetHeadYaw - currentHeadYaw) * Math.min(1, dt * 4.5);
        if (headNode) {
          headNode.rotation.y = currentHeadYaw;
        }
        if (!professorMixer && spineNode && !reducedMotion) {
          spineNode.position.y = 1.0 + Math.sin(elapsed * 1.9) * 0.008;
        }
      }

      // 4. 选中药瓶微浮提示（未倾倒时）
      if (!activePour && selectedIngredientId && bench.userData.bottles[selectedIngredientId]) {
        const sb = bench.userData.bottles[selectedIngredientId];
        const bob = reducedMotion ? 0 : Math.sin(elapsed * 4.5) * 0.014;
        sb.position.y = sb.userData.homePos.y + 0.13 + bob;
      }

      // 5. 药瓶倾倒动画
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

      // 6. 冷雾 / 蓝纹 / 秘文 / 粒子
      const cm = cauldron.userData.coldMistMat;
      cm.opacity += (coldMistTarget - cm.opacity) * Math.min(1, dt * 2.5);
      cauldron.userData.coldMist.position.y = 0.68 - cm.opacity * 0.12;

      if (rippleTimer > 0) {
        rippleTimer = Math.max(0, rippleTimer - dt);
        cauldron.userData.rippleRings.forEach(function (ring, idx) {
          const cycle = ((elapsed * 0.9 + idx * 0.33) % 1);
          const scale = 0.8 + cycle * 4.2;
          ring.scale.set(scale, scale, 1);
          ring.material.opacity = (1 - cycle) * 0.85 * Math.min(1, rippleTimer);
        });
      } else {
        cauldron.userData.rippleRings.forEach(function (r) { r.material.opacity = 0; });
      }

      if (runeReadyToInspect && runeRevealProgress < 1) {
        runeRevealProgress = Math.min(1, runeRevealProgress + dt * (reducedMotion ? 1.5 : 0.45));
        cauldron.userData.runeMat.opacity = runeRevealProgress * 0.96;
        const s = 0.72 + runeRevealProgress * 0.28;
        cauldron.userData.runePlane.scale.set(s, s, 1);
      }

      const posAttr = pGeo.attributes.position;
      let anyAlive = false;
      for (let i = 0; i < pCount; i++) {
        const v = pVelocities[i];
        if (v.life > 0) {
          v.life -= dt;
          posAttr.setXYZ(
            i,
            posAttr.getX(i) + v.vx * dt,
            posAttr.getY(i) + v.vy * dt,
            posAttr.getZ(i) + v.vz * dt
          );
          anyAlive = true;
        } else {
          posAttr.setY(i, -10);
        }
      }
      if (anyAlive) posAttr.needsUpdate = true;

      if (!reducedMotion) {
        sconceLeft.intensity = 1.3 + Math.sin(elapsed * 3.1) * 0.08;
        sconceRight.intensity = 1.3 + Math.cos(elapsed * 2.7) * 0.08;
      }

      return {
        promptItem: promptItem,
        approachLine: approachLine,
        useScareCamera: scareState.active && !scareState.reducedMotion,
        scareCamera: scareCamera,
        scareActive: scareState.active
      };
    }

    syncFromSavedState();

    return {
      scene: scene,
      bench: bench,
      cauldron: cauldron,
      walkableMeshes: walkableMeshes,
      player: player,
      setMoveTarget: function (pt) {
        if (scareState.active) return;
        const clampedX = Math.max(-3.95, Math.min(3.95, pt.x));
        const clampedZ = Math.max(-3.65, Math.min(4.18, pt.z));
        if (canStandAt(clampedX, clampedZ)) {
          player.target = new THREE.Vector3(clampedX, 1.65, clampedZ);
        }
      },
      resetEntryPosition: function () {
        player.pos.set(0, 1.65, 3.35);
        player.yaw = 0;
        player.pitch = -0.05;
        player.target = null;
        hasGreetedPlayer = false;
      },
      setCameraMode: function (m) {
        cameraMode = m === 'workbench' ? 'workbench' : 'explore';
        player.target = null;
      },
      getCameraMode: function () { return cameraMode; },
      adjustExploreLook: function (dyaw, dpitch) {
        if (scareState.active) return;
        player.yaw += dyaw;
        player.pitch = Math.max(-0.55, Math.min(0.45, player.pitch + dpitch));
      },
      selectIngredient: selectIngredient,
      pourSelected: pourSelected,
      cancelScare: cancelScare,
      inspectRunes: inspectRunes,
      resetBrewing: resetBrewing,
      canStandAt: canStandAt,
      getBrewStatus: function () {
        return {
          step: brewStep,
          selectedId: selectedIngredientId,
          runeReady: runeReadyToInspect,
          runeInspected: runeInspected,
          scareActive: scareState.active,
          professorModelSource: professorModelSource
        };
      },
      update: update
    };
  }

  window.HogwartsApp.ScenePotions = {
    create: createPotionsScene
  };
})();
