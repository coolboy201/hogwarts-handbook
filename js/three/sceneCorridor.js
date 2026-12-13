/* ============================================================
   js/three/sceneCorridor.js — 场景二：码头石阶、入口拱廊、分岔走廊与地窖门
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  function createCorridorScene(THREE, textures, options) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111924);
    scene.fog = new THREE.FogExp2(0x15202e, 0.022);
    if (options && options.envMap) scene.environment = options.envMap;

    const hemi = new THREE.HemisphereLight(0xaec8ea, 0x6f5742, 1.15);
    scene.add(hemi);
    const amb = new THREE.AmbientLight(0xffe8d0, 0.38);
    scene.add(amb);

    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      bumpMap: textures.wet_stone_bump || null,
      bumpScale: 0.045,
      color: 0x67727c,
      roughness: 0.78,
      metalness: 0.06
    });
    const wetFloorMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      color: 0x45505a,
      roughness: 0.36,
      metalness: 0.14
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: textures.wet_stone_albedo || null,
      color: 0x525a62,
      roughness: 0.64,
      metalness: 0.08
    });
    const oakMat = new THREE.MeshStandardMaterial({
      map: textures.aged_wood_bench || null,
      color: 0x4b3320,
      roughness: 0.74,
      metalness: 0.08
    });
    const ironDoorMat = new THREE.MeshStandardMaterial({
      color: 0x262e36,
      roughness: 0.58,
      metalness: 0.72
    });
    const brassMat = new THREE.MeshStandardMaterial({
      map: textures.worn_brass || null,
      color: 0xdab564,
      roughness: 0.25,
      metalness: 0.88
    });

    const walkableMeshes = [];

    // 1. 码头外侧湿石平台与登上城堡的石阶（落点即渡湖镜头刚看到的石阶）
    const dockPad = new THREE.Mesh(new THREE.BoxGeometry(8, 0.4, 5.2), wetFloorMat);
    dockPad.position.set(0, -0.2, 13.6);
    dockPad.userData.walkable = true;
    scene.add(dockPad);
    walkableMeshes.push(dockPad);

    // 码头系船柱（与渡湖场景衔接）
    const bollard = window.HogwartsApp.Models.createMooringBollard(THREE, textures);
    bollard.position.set(-2.5, 0, 14.6);
    scene.add(bollard);

    // 码头提灯暖光
    const dockLight = new THREE.PointLight(0xffc46b, 26, 16, 2);
    dockLight.position.set(2.3, 2.8, 13.8);
    scene.add(dockLight);

    // 4 级湿石阶（从 y=0 平滑上升到 y=0.8）
    for (let i = 0; i < 4; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 0.85), wetFloorMat);
      step.position.set(0, 0.1 + i * 0.2, 11.1 - i * 0.78);
      step.userData.walkable = true;
      scene.add(step);
      walkableMeshes.push(step);
    }

    // 2. 英雄资产：城堡入口拱门（含磨损门槛石与雨水鞋印）
    const arch = window.HogwartsApp.Models.createEntranceArch(THREE, textures);
    arch.position.set(0, 0.8, 7.6);
    scene.add(arch);

    // 3. 室内主走廊地面与屋顶拱廊（y = 0.8）
    const mainFloor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.2, 16.8), floorMat);
    mainFloor.position.set(0, 0.7, -0.4);
    mainFloor.userData.walkable = true;
    scene.add(mainFloor);
    walkableMeshes.push(mainFloor);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.35, 16.8), stoneMat);
    ceiling.position.set(0, 5.35, -0.4);
    scene.add(ceiling);

    // 走廊东西主墙（西墙在 z = -3.4 .. 0.4 留出通往地窖的门洞）
    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.7, 16.8), stoneMat);
    eastWall.position.set(3.55, 3.05, -0.4);
    scene.add(eastWall);

    const westWallSouth = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.7, 7.6), stoneMat);
    westWallSouth.position.set(-3.55, 3.05, 4.1);
    scene.add(westWallSouth);

    const westWallNorth = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.7, 5.4), stoneMat);
    westWallNorth.position.set(-3.55, 3.05, -6.1);
    scene.add(westWallNorth);

    const northWall = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.7, 0.6), stoneMat);
    northWall.position.set(0, 3.05, -8.7);
    scene.add(northWall);

    // 4. 左侧分支：通往地窖与魔药教室的石廊与微降石阶（冷青绿色火光区分！）
    const cellarFloor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 3.9), wetFloorMat);
    cellarFloor.position.set(-6.1, 0.7, -1.5);
    cellarFloor.userData.walkable = true;
    scene.add(cellarFloor);
    walkableMeshes.push(cellarFloor);

    const cellarCeiling = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 4.2), stoneMat);
    cellarCeiling.position.set(-6.1, 4.45, -1.5);
    scene.add(cellarCeiling);

    const cellarWallN = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 0.5), stoneMat);
    cellarWallN.position.set(-6.1, 2.6, -3.55);
    scene.add(cellarWallN);
    const cellarWallS = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 0.5), stoneMat);
    cellarWallS.position.set(-6.1, 2.6, 0.55);
    scene.add(cellarWallS);
    const cellarWallEnd = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.8, 4.4), stoneMat);
    cellarWallEnd.position.set(-8.8, 2.6, -1.5);
    scene.add(cellarWallEnd);

    // 5. 大礼堂正门（正北尽头：高耸拱门 + 暖金灯火 + 金色门牌）
    const ghDoor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.8, 0.22), oakMat);
    ghDoor.position.set(0, 2.7, -8.35);
    scene.add(ghDoor);

    const ghSign = window.HogwartsApp.Models.createSignPlaque(THREE, '大礼堂', '暖光高厅 · 分院仪式', '#e5be6c');
    ghSign.position.set(0, 4.65, -8.15);
    scene.add(ghSign);

    const ghLight = new THREE.PointLight(0xffd07a, 32, 16, 2);
    ghLight.position.set(0, 4.2, -6.5);
    scene.add(ghLight);

    // 6. 地窖铁木门（西廊尽头：深铁加固门 + 幽青冷光 + 气泡声源）
    const cellarDoor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.9, 1.9), ironDoorMat);
    cellarDoor.position.set(-8.42, 2.25, -1.5);
    scene.add(cellarDoor);

    const cellarHandle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 16), brassMat);
    cellarHandle.position.set(-8.28, 1.95, -1.0);
    cellarHandle.rotation.y = Math.PI / 2;
    scene.add(cellarHandle);

    const cellarSign = window.HogwartsApp.Models.createSignPlaque(THREE, '地下一层 · 魔药教室', '潮湿石阶 · 隐约气泡声', '#73c2ad');
    cellarSign.rotation.y = Math.PI / 2;
    cellarSign.position.set(-8.32, 3.92, -1.5);
    scene.add(cellarSign);

    // 走廊入口处指向地窖的悬挂路牌
    const branchSign = window.HogwartsApp.Models.createSignPlaque(THREE, '← 地窖 · 魔药教室', '↑ 大礼堂正门', '#92d1be');
    branchSign.position.set(-2.3, 4.25, -3.35);
    scene.add(branchSign);

    const cellarLight = new THREE.PointLight(0x73d4bc, 24, 13, 2);
    cellarLight.position.set(-6.8, 3.5, -1.5);
    scene.add(cellarLight);

    // 走廊中段暖壁灯
    const hallTorch = new THREE.PointLight(0xffbe66, 22, 14, 2);
    hallTorch.position.set(2.4, 3.5, 2.2);
    scene.add(hallTorch);

    // 7. 细节 #2：东墙上会轻轻转眼、视线停在地窖方向的油画肖像
    const portraitGroup = new THREE.Group();
    portraitGroup.position.set(3.2, 2.55, 1.4);
    portraitGroup.rotation.y = -Math.PI / 2;

    const canvasMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.45),
      new THREE.MeshStandardMaterial({
        map: textures.portrait_corridor || null,
        roughness: 0.65
      })
    );
    portraitGroup.add(canvasMesh);

    // 左右眼白与会缓缓转向地窖的深色瞳孔
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xe8dfd0 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x12151a });
    const pupils = [];
    [-0.1, 0.1].forEach(function (ex) {
      const ew = new THREE.Mesh(new THREE.CircleGeometry(0.036, 12), eyeWhiteMat);
      ew.position.set(ex, 0.21, 0.012);
      portraitGroup.add(ew);

      const pu = new THREE.Mesh(new THREE.CircleGeometry(0.019, 10), pupilMat);
      pu.position.set(ex, 0.21, 0.02);
      pu.userData = { baseX: ex };
      portraitGroup.add(pu);
      pupils.push(pu);
    });
    scene.add(portraitGroup);

    // 8. 巡夜名单告示板（挂在通往地窖的拐角墙面）
    const rosterBoard = window.HogwartsApp.Models.createSignPlaque(THREE, '巡夜名单', '点击查看今晚值夜记录', '#caa157');
    rosterBoard.scale.set(0.75, 0.9, 1);
    rosterBoard.position.set(-3.2, 2.4, 1.1);
    rosterBoard.rotation.y = Math.PI / 2;
    scene.add(rosterBoard);

    // 点击地面移动时的黄铜落点光环
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.3, 24),
      new THREE.MeshBasicMaterial({ color: 0xe5c685, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.y = 0.84;
    scene.add(targetRing);

    // 交互热点列表
    const interactables = [
      {
        id: 'threshold_detail',
        pos: new THREE.Vector3(0, 0.9, 7.6),
        radius: 2.6,
        label: '查看门槛石上的雨痕',
        type: 'inspect',
        title: '被磨低的门槛石',
        text: '门槛石正中央比两侧低了半寸，刚下船的雨水顺着鞋印一路带进拱廊，在石缝里映出微弱的壁灯光。'
      },
      {
        id: 'portrait_detail',
        pos: new THREE.Vector3(2.4, 2.1, 1.4),
        radius: 2.9,
        label: '端详转眼的走廊肖像',
        type: 'inspect',
        title: '会转眼的走廊肖像',
        text: '画中穿深蓝长袍的老学者轻轻眨了眨眼，视线缓缓偏过你的肩头，稳稳停在左侧通往地窖魔药教室的石廊方向。'
      },
      {
        id: 'patrol_roster',
        pos: new THREE.Vector3(-2.4, 2.0, 1.1),
        radius: 2.8,
        label: '查看巡夜名单',
        type: 'inspect',
        title: '今夜巡夜名单',
        text: '羊皮纸批注写着：「大礼堂今晚举行新生分院；地下一层魔药教室已提前生火备锅；旧巡查日志已归还至二层图书馆北翼。」'
      },
      {
        id: 'great_hall_door',
        pos: new THREE.Vector3(0, 2.0, -7.2),
        radius: 2.8,
        label: '推开大礼堂正门（分院）',
        type: 'action',
        action: 'open_great_hall'
      },
      {
        id: 'cellar_door',
        pos: new THREE.Vector3(-7.6, 2.0, -1.5),
        radius: 2.6,
        label: '打开地窖门 · 进入魔药教室',
        type: 'action',
        action: 'enter_potions'
      },
      {
        id: 'forest_gate',
        pos: new THREE.Vector3(2.0, 0.9, 12.6),
        radius: 2.6,
        label: '沿城堡外石路前往禁林（《雾里的蓝光》）',
        type: 'action',
        action: 'enter_forest'
      }
    ];

    // 玩家状态（初始站在刚下船的码头湿石阶前，面朝城堡入口拱门）
    const player = {
      pos: new THREE.Vector3(0, 0, 12.8),
      yaw: 0,
      pitch: 0.04,
      moveTarget: null,
      eyeHeight: 1.65
    };

    // 根据 Z 坐标返回对应地坪高度（平滑上台阶）
    function getFloorY(x, z) {
      if (z >= 11.4) return 0;
      if (z <= 8.4) return 0.8;
      const t = (11.4 - z) / 3.0;
      return t * 0.8;
    }

    // 墙体碰撞校验（确保能顺利穿过入口拱门与地窖门洞，不穿墙）
    function isInsideWalkableBounds(x, z) {
      // 码头与石阶区
      if (z >= 7.0 && z <= 15.2 && Math.abs(x) <= 2.3) return true;
      // 主走廊区
      if (z >= -7.7 && z <= 7.2 && x >= -2.75 && x <= 2.75) return true;
      // 地窖分支走廊
      if (x >= -7.8 && x <= -2.4 && z >= -2.85 && z <= -0.15) return true;
      return false;
    }

    function setMoveTarget(point) {
      if (!point) return;
      // 如果点击稍微靠墙，夹紧到可行走范围附近
      let tx = point.x;
      let tz = point.z;
      if (!isInsideWalkableBounds(tx, tz)) return;
      player.moveTarget = new THREE.Vector3(tx, getFloorY(tx, tz), tz);
      targetRing.position.set(tx, player.moveTarget.y + 0.04, tz);
      targetRing.material.opacity = 0.85;
    }

    let stepTimer = 0;

    function update(dt, elapsed, camera, keys, reducedMotion, joyVec) {
      // 1. WASD 键盘移动 + 左下角虚拟摇杆移动（共用同一碰撞校验与速度）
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

      const speed = 3.6;
      let moved = false;

      if (Math.abs(moveX) > 0.01 || Math.abs(moveZ) > 0.01) {
        player.moveTarget = null;
        targetRing.material.opacity = 0;
        const len = Math.hypot(moveX, moveZ);
        if (len > 1) {
          moveX /= len;
          moveZ /= len;
        }
        const sin = Math.sin(player.yaw);
        const cos = Math.cos(player.yaw);
        const dx = (moveX * cos + moveZ * sin) * speed * dt;
        const dz = (-moveX * sin + moveZ * cos) * speed * dt;

        if (isInsideWalkableBounds(player.pos.x + dx, player.pos.z)) {
          player.pos.x += dx;
          moved = true;
        }
        if (isInsideWalkableBounds(player.pos.x, player.pos.z + dz)) {
          player.pos.z += dz;
          moved = true;
        }
      } else if (player.moveTarget) {
        const dx = player.moveTarget.x - player.pos.x;
        const dz = player.moveTarget.z - player.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.18) {
          player.moveTarget = null;
          targetRing.material.opacity = 0;
        } else {
          const stepDist = Math.min(dist, speed * dt);
          const nx = player.pos.x + (dx / dist) * stepDist;
          const nz = player.pos.z + (dz / dist) * stepDist;
          if (isInsideWalkableBounds(nx, nz)) {
            player.pos.x = nx;
            player.pos.z = nz;
            moved = true;
          } else {
            player.moveTarget = null;
            targetRing.material.opacity = 0;
          }
        }
      }

      if (moved) {
        stepTimer += dt;
        if (stepTimer > 0.48) {
          stepTimer = 0;
          if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playStep();
        }
      }

      player.pos.y = getFloorY(player.pos.x, player.pos.z);

      // 2. 更新第一人称镜头位置与视角
      const bob = (moved && !reducedMotion) ? Math.sin(elapsed * 9) * 0.035 : 0;
      camera.position.set(player.pos.x, player.pos.y + player.eyeHeight + bob, player.pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;

      // 3. 细节 #2 动画：肖像瞳孔缓缓转向左侧地窖方向
      const lookDir = Math.sin(elapsed * 0.85) > -0.25 ? -0.015 : 0.004;
      pupils.forEach(function (pu) {
        pu.position.x = pu.userData.baseX + lookDir;
      });

      // 4. 细节 #3 空间音效：靠近地窖石阶与魔药门时气泡声逐渐清晰
      const distToCellar = Math.hypot(player.pos.x - (-7.8), player.pos.z - (-1.5));
      const prox = Math.max(0, Math.min(1, 1 - (distToCellar - 1.2) / 7.5));
      if (window.HogwartsApp.Sound) {
        window.HogwartsApp.Sound.setBubbleProximity(prox);
      }

      // 5. 返回最近的可交互热点
      let nearest = null;
      let minDist = Infinity;
      interactables.forEach(function (item) {
        const d = Math.hypot(player.pos.x - item.pos.x, player.pos.z - item.pos.z);
        if (d <= item.radius && d < minDist) {
          minDist = d;
          nearest = item;
        }
      });

      return {
        nearestInteractable: nearest,
        bubbleProximity: prox
      };
    }

    function getSnapshot() {
      return {
        x: player.pos.x,
        y: player.pos.y,
        z: player.pos.z,
        yaw: player.yaw,
        pitch: player.pitch
      };
    }

    function restoreSnapshot(snap) {
      if (!snap) return;
      player.pos.set(snap.x, snap.y, snap.z);
      player.yaw = snap.yaw;
      player.pitch = snap.pitch;
      player.moveTarget = null;
      targetRing.material.opacity = 0;
    }

    return {
      scene: scene,
      player: player,
      walkableMeshes: walkableMeshes,
      setMoveTarget: setMoveTarget,
      update: update,
      getSnapshot: getSnapshot,
      restoreSnapshot: restoreSnapshot
    };
  }

  window.HogwartsApp.SceneCorridor = {
    create: createCorridorScene
  };
})();
