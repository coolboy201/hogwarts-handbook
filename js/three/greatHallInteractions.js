/* ============================================================
   js/three/greatHallInteractions.js — 大礼堂交互热点、坐下用餐、魔法宴会粒子、隐藏收集与支线触发
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  const HIDDEN_COLLECTIBLES = [
    {
      id: 'gh_page_ceiling',
      pos: [-13.6, 0.9, -20.5],
      title: '散落的手册残页：穹顶施法手记',
      label: '拾取隐藏残页（E）',
      text: '「公元 1412 年冬，三位天文学教授联手在礼堂橡木屋架之上施展了『星穹映照咒』。无论外面风雨雷雪，星云都不会越过屋檐落湿长桌。」'
    },
    {
      id: 'gh_old_letter',
      pos: [13.5, 1.1, -26.5],
      title: '壁炉旁的旧羊皮纸信笺',
      label: '拾取旧信笺（E）',
      text: '信纸边角被炭火熏微黄：「给下一位值夜的级长——别忘了在午夜前数一遍四张长桌上方最矮的那几根浮空蜡烛。若有一根反复熄灭，去看看它正下方的桌面。」'
    },
    {
      id: 'gh_brass_charm',
      pos: [13.6, 0.9, 21.5],
      title: '古铜星盘徽章（隐藏收集品）',
      label: '拾取隐藏徽章（E）',
      text: '一枚刻有猫头鹰与星轨的古老铜章，背面铭刻着礼堂奠基年份，拿在手里能感到淡淡的烛火暖意。'
    }
  ];

  function createGreatHallInteractions(THREE, arch, candles, npcs) {
    const group = new THREE.Group();
    group.name = 'GreatHall_Interactions';

    // Golden magic particle burst pool for Magic Feast Summon & Candle Spell
    const burstCount = 64;
    const burstPos = new Float32Array(burstCount * 3);
    const burstVel = [];
    for (let i = 0; i < burstCount; i++) {
      burstPos[i * 3] = 0;
      burstPos[i * 3 + 1] = -50;
      burstPos[i * 3 + 2] = 0;
      burstVel.push(new THREE.Vector3());
    }
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
    const burstMat = new THREE.PointsMaterial({
      color: 0xffdf82,
      size: 0.16,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const burstPoints = new THREE.Points(burstGeo, burstMat);
    group.add(burstPoints);

    let burstLife = 0;
    function spawnMagicBurst(origin) {
      burstLife = 1.4;
      const arr = burstGeo.attributes.position.array;
      for (let i = 0; i < burstCount; i++) {
        arr[i * 3] = origin.x + (Math.random() - 0.5) * 0.45;
        arr[i * 3 + 1] = origin.y + Math.random() * 0.2;
        arr[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.45;
        burstVel[i].set((Math.random() - 0.5) * 1.4, 0.8 + Math.random() * 1.8, (Math.random() - 0.5) * 1.4);
      }
      burstGeo.attributes.position.needsUpdate = true;
      burstMat.opacity = 1.0;
    }

    // Build 3D collectible meshes
    const collectibleMeshes = {};
    HIDDEN_COLLECTIBLES.forEach(function (col) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshStandardMaterial({
          color: 0xf4d27a,
          emissive: new THREE.Color(0x9a6d1c),
          emissiveIntensity: 0.65,
          roughness: 0.32,
          metalness: 0.65
        })
      );
      m.position.set(col.pos[0], col.pos[1], col.pos[2]);
      group.add(m);
      collectibleMeshes[col.id] = m;
    });

    // Build complete interactables list
    const interactables = [];

    // 1. Main Entrance Double Doors (Open/Close + Return to Corridor)
    interactables.push({
      id: 'gh_main_door_exit',
      pos: new THREE.Vector3(0, 1.5, 34.8),
      radius: 3.4,
      label: '推开大礼堂正门 · 返回城堡走廊（E）',
      action: 'gh_door_or_exit'
    });

    // 2. Sit & Dine on Benches (4 accessible spots across the 4 house tables)
    const seatConfigs = [
      { id: 'sit_crimson', house: '绯金学院长桌', x: -8.6, z: 14.5, seatX: -9.28, seatZ: 14.5, faceYaw: Math.PI / 2 },
      { id: 'sit_emerald', house: '翡银学院长桌', x: -2.4, z: 8.0,  seatX: -3.08, seatZ: 8.0,  faceYaw: Math.PI / 2 },
      { id: 'sit_sapphire',house: '渊铜学院长桌', x: 2.4,  z: 1.5,  seatX: 3.08,  seatZ: 1.5,  faceYaw: -Math.PI / 2 },
      { id: 'sit_amber',   house: '琥墨学院长桌', x: 8.6,  z: -8.0, seatX: 9.28,  seatZ: -8.0, faceYaw: -Math.PI / 2 }
    ];
    seatConfigs.forEach(function (sc) {
      interactables.push({
        id: sc.id,
        pos: new THREE.Vector3(sc.x, 1.0, sc.z),
        radius: 2.2,
        label: '坐下用餐 · ' + sc.house + '（E）',
        action: 'gh_sit_bench',
        payload: sc
      });
    });

    // 3. Magic Feast Summon on empty platters
    arch.magicPlatters.forEach(function (mp) {
      interactables.push({
        id: mp.id,
        pos: mp.pos.clone(),
        radius: 2.5,
        label: '轻触空银盘 · 召唤魔法宴会（E）',
        action: 'gh_summon_feast',
        payload: mp
      });
    });

    // 4. Interactive Brass Candelabras (extinguish / reignite)
    arch.interactiveCandelabras.forEach(function (cand) {
      interactables.push({
        id: cand.id,
        pos: cand.pos.clone(),
        radius: 2.4,
        label: '施法熄灭/重燃烛台（E）',
        action: 'gh_toggle_candelabra',
        payload: cand
      });
    });

    // 5. Four House Banners
    arch.bannerInteractables.forEach(function (b) {
      interactables.push({
        id: b.id,
        pos: b.pos.clone(),
        radius: 2.8,
        label: '查看学院旗帜 · ' + b.house.name + '（E）',
        action: 'gh_inspect_banner',
        payload: b.house
      });
    });

    // 6. Staff Dais Lectern (requires being up on Dais, minY >= 0.45 so it never triggers from floor below)
    interactables.push({
      id: 'gh_staff_lectern',
      pos: new THREE.Vector3(0, arch.DAIS_Y + 1.0, -26.4),
      radius: 2.5,
      minY: 0.45,
      label: '阅读教师席演讲台公告（E）',
      action: 'gh_inspect_lectern'
    });

    // 7. Owl Post Letter on Table 2
    interactables.push({
      id: 'gh_owl_letter',
      pos: new THREE.Vector3(2.8, 1.0, 6.5),
      radius: 2.6,
      label: '拆阅猫头鹰送来的信件（E）',
      action: 'gh_read_owl_letter'
    });

    // 8. Hidden Collectibles
    HIDDEN_COLLECTIBLES.forEach(function (col) {
      interactables.push({
        id: col.id,
        pos: new THREE.Vector3(col.pos[0], col.pos[1], col.pos[2]),
        radius: 2.3,
        label: col.label,
        action: 'gh_collect_item',
        payload: col
      });
    });

    // 9. P3 Side Quest《第十三根熄灭的蜡烛》Interactables
    interactables.push({
      id: 'gh_quest13_aileen',
      pos: new THREE.Vector3(-2.05, 1.0, -4.35),
      radius: 2.5,
      label: '与艾琳交谈（E）',
      action: 'gh_talk_aileen'
    });

    interactables.push({
      id: 'gh_quest13_seat',
      pos: new THREE.Vector3(-2.85, 1.0, -4.5),
      radius: 2.35,
      label: '抬头观察第十三根熄灭的蜡烛 / 查探座位刻痕（E）',
      action: 'gh_inspect_13th_seat'
    });

    interactables.push({
      id: 'gh_quest13_roster',
      pos: new THREE.Vector3(-7.6, arch.DAIS_Y + 0.9, -28.6),
      radius: 2.6,
      minY: 0.45,
      label: '翻阅教师席旁的旧宴会名单（E）',
      action: 'gh_inspect_old_roster'
    });

    function triggerFeastSummon(mp) {
      if (!mp) return false;
      mp.summoned = true;
      mp.food.visible = true;
      spawnMagicBurst(mp.pos);
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playChime();
      return true;
    }

    function toggleCandelabra(cand) {
      if (!cand) return false;
      cand.lit = !cand.lit;
      cand.flames.forEach(function (f) { f.visible = cand.lit; });
      spawnMagicBurst(new THREE.Vector3(cand.pos.x, cand.pos.y + 0.35, cand.pos.z));
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playLanternClick();
      return cand.lit;
    }

    function markCollected(id) {
      if (collectibleMeshes[id]) {
        collectibleMeshes[id].visible = false;
      }
    }

    function findNearest(playerPos, isSeated) {
      if (isSeated) {
        return {
          id: 'gh_stand_up',
          label: '起身离开长凳（E 或 WASD）',
          action: 'gh_stand_up'
        };
      }
      let best = null;
      let bestD = Infinity;
      for (let i = 0; i < interactables.length; i++) {
        const it = interactables[i];
        if (typeof it.minY === 'number' && playerPos.y < it.minY) continue;
        if (it.action === 'gh_collect_item' && collectibleMeshes[it.id] && !collectibleMeshes[it.id].visible) continue;
        const d = Math.hypot(playerPos.x - it.pos.x, playerPos.z - it.pos.z);
        if (d <= it.radius && d < bestD) {
          bestD = d;
          best = it;
        }
      }
      return best;
    }

    function update(dt, elapsed, reducedMotion) {
      // Animate floating collectible charms
      if (!reducedMotion) {
        Object.keys(collectibleMeshes).forEach(function (k, idx) {
          const m = collectibleMeshes[k];
          if (m.visible) {
            m.rotation.y = elapsed * 1.4 + idx;
            m.position.y = HIDDEN_COLLECTIBLES[idx].pos[1] + Math.sin(elapsed * 2.2 + idx) * 0.08;
          }
        });
      }
      // Update magic burst particles
      if (burstLife > 0) {
        burstLife = Math.max(0, burstLife - dt);
        const arr = burstGeo.attributes.position.array;
        for (let i = 0; i < burstCount; i++) {
          arr[i * 3] += burstVel[i].x * dt;
          arr[i * 3 + 1] += burstVel[i].y * dt;
          arr[i * 3 + 2] += burstVel[i].z * dt;
          burstVel[i].y -= 1.2 * dt;
        }
        burstGeo.attributes.position.needsUpdate = true;
        burstMat.opacity = Math.min(1, burstLife / 0.8);
      }
    }

    return {
      group: group,
      interactables: interactables,
      HIDDEN_COLLECTIBLES: HIDDEN_COLLECTIBLES,
      spawnMagicBurst: spawnMagicBurst,
      triggerFeastSummon: triggerFeastSummon,
      toggleCandelabra: toggleCandelabra,
      markCollected: markCollected,
      findNearest: findNearest,
      update: update
    };
  }

  window.HogwartsApp.GreatHallInteractions = {
    create: createGreatHallInteractions,
    HIDDEN_COLLECTIBLES: HIDDEN_COLLECTIBLES
  };
})();
