/* ============================================================
   js/three/greatHallNPC.js — 24~48 名差异化学生 NPC（独立待机动作与 LOD）、艾琳与猫头鹰送信
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  const SKIN_TONES = [0xe8c4a6, 0xd8ae8e, 0xf0d2b8, 0xb88462, 0x8c5a3c, 0xe2ba9a];
  const HAIR_COLORS = [0x1c1614, 0x3b2416, 0x6b4426, 0xa87c44, 0x7c2e1c, 0x2a2422];
  const HOUSE_SCARVES = [
    { primary: 0x8b1e24, stripe: 0xd9a844 },
    { primary: 0x1a5640, stripe: 0xc8d2da },
    { primary: 0x1d3b75, stripe: 0xc28648 },
    { primary: 0xc28b1e, stripe: 0x1e1d1c }
  ];

  function createStudentMesh(THREE, opts) {
    const g = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: opts.skin, roughness: 0.76 });
    const hairMat = new THREE.MeshStandardMaterial({ color: opts.hair, roughness: 0.84 });
    const robeMat = new THREE.MeshStandardMaterial({ color: opts.robeColor || 0x1b1e28, roughness: 0.88 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: opts.scarf.primary, roughness: 0.82 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: opts.scarf.stripe, roughness: 0.72 });

    // Torso / robe
    const torsoH = opts.seated ? 0.62 : 1.02;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, opts.seated ? 0.22 : 0.28, torsoH, 8), robeMat);
    torso.position.y = opts.seated ? 0.72 : 0.68;
    g.add(torso);

    // Legs (if seated, knees forward; if standing, hidden under lower robe)
    if (opts.seated) {
      const lap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.36), robeMat);
      lap.position.set(0, 0.48, 0.18);
      g.add(lap);
    }

    // House scarf around collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.042, 6, 12), scarfMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = opts.seated ? 1.02 : 1.18;
    g.add(collar);
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.04), stripeMat);
    scarfTail.position.set(0.06, (opts.seated ? 0.90 : 1.06), 0.15);
    g.add(scarfTail);

    // Head group (for natural turning, nodding, conversing, glancing at player)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, opts.seated ? 1.18 : 1.34, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 9), skinMat);
    head.scale.set(opts.faceW || 0.92, 1.08, 0.96);
    headPivot.add(head);

    // Hair style variation (short, bob, long, swept)
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.144, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    hairTop.position.y = 0.018;
    headPivot.add(hairTop);
    if (opts.hairStyle === 1 || opts.hairStyle === 2) {
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, opts.hairStyle === 2 ? 0.32 : 0.18, 0.16), hairMat);
      hairBack.position.set(0, opts.hairStyle === 2 ? -0.10 : -0.04, -0.07);
      headPivot.add(hairBack);
    }

    // Subtle facial features (eyes, nose bridge) for close-up readability
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a1818 });
    [-0.045, 0.045].forEach(function (ex) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), eyeMat);
      eye.position.set(ex, 0.02, 0.12);
      headPivot.add(eye);
    });
    g.add(headPivot);

    // Articulated right & left arms (for raising goblet, reading book, waving, eating)
    const rightArm = new THREE.Group();
    rightArm.position.set(-0.20, opts.seated ? 0.98 : 1.14, 0);
    const rMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.38, 6), robeMat);
    rMesh.position.y = -0.16;
    rightArm.add(rMesh);
    if (opts.prop === 'goblet') {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.11, 7), new THREE.MeshStandardMaterial({ color: 0xd5aa58, metalness: 0.8, roughness: 0.3 }));
      cup.position.set(0, -0.34, 0.08);
      rightArm.add(cup);
    } else if (opts.prop === 'book') {
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.24), new THREE.MeshStandardMaterial({ color: 0x5c2e22, roughness: 0.85 }));
      bk.position.set(0.10, -0.30, 0.16);
      rightArm.add(bk);
    }
    g.add(rightArm);

    const leftArm = new THREE.Group();
    leftArm.position.set(0.20, opts.seated ? 0.98 : 1.14, 0);
    const lMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.38, 6), robeMat);
    lMesh.position.y = -0.16;
    leftArm.add(lMesh);
    g.add(leftArm);

    g.scale.setScalar(opts.heightScale || 1.0);
    return {
      group: g,
      headPivot: headPivot,
      rightArm: rightArm,
      leftArm: leftArm
    };
  }

  function createGreatHallNPCs(THREE, options) {
    const isMobile = Boolean(options && options.isMobile);
    const group = new THREE.Group();
    group.name = 'GreatHall_NPCs';

    const studentCount = isMobile ? 22 : 44;
    const tableXs = [-10.4, -4.2, 4.2, 10.4];
    const students = [];
    const actions = ['talk', 'eat', 'drink', 'read', 'nod', 'wave'];

    // Seeded placement for varied, organic student seating + strolling aisles
    let seed = 7919;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    for (let i = 0; i < studentCount; i++) {
      const isWalker = i >= studentCount - (isMobile ? 4 : 8);
      const houseIdx = i % 4;
      const actionType = isWalker ? 'walk' : actions[i % actions.length];
      const prop = actionType === 'drink' ? 'goblet' : (actionType === 'read' ? 'book' : null);

      const rig = createStudentMesh(THREE, {
        seated: !isWalker,
        skin: SKIN_TONES[i % SKIN_TONES.length],
        hair: HAIR_COLORS[(i * 3 + 1) % HAIR_COLORS.length],
        hairStyle: i % 3,
        faceW: 0.88 + rand() * 0.14,
        heightScale: 0.92 + rand() * 0.16,
        scarf: HOUSE_SCARVES[houseIdx],
        robeColor: 0x181b24 + (i % 3) * 0x050506,
        prop: prop
      });

      const entry = {
        rig: rig,
        isWalker: isWalker,
        action: actionType,
        phase: rand() * Math.PI * 2,
        speed: 0.65 + rand() * 0.75,
        baseYaw: 0,
        walkLaneX: 0,
        walkMinZ: -16,
        walkMaxZ: 20,
        walkDir: 1
      };

      if (isWalker) {
        const lanes = [-7.3, -1.6, 1.6, 7.3, -13.4, 13.4];
        entry.walkLaneX = lanes[i % lanes.length];
        entry.walkDir = i % 2 === 0 ? 1 : -1;
        rig.group.position.set(entry.walkLaneX, 0, -14 + rand() * 32);
      } else {
        const side = (i % 2 === 0) ? -1 : 1;
        const slotZ = -16.2 + ((Math.floor(i / 4) * 3.7 + rand() * 1.4) % 36.0);
        // Keep the 13th Candle carved seat (-4.2, -4.5) visibly empty!
        const finalZ = (houseIdx === 1 && Math.abs(slotZ + 4.5) < 1.8) ? slotZ + 3.2 : slotZ;
        rig.group.position.set(tableXs[houseIdx] + side * 1.12, 0.04, finalZ);
        entry.baseYaw = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        rig.group.rotation.y = entry.baseYaw + (rand() - 0.5) * 0.18;
      }

      group.add(rig.group);
      students.push(entry);
    }

    // === Contextual Aileen NPC (reuses existing Models.createAileenNPC if available!) ===
    let aileenRig = null;
    if (window.HogwartsApp.Models && window.HogwartsApp.Models.createAileenNPC) {
      aileenRig = window.HogwartsApp.Models.createAileenNPC(THREE);
    } else {
      aileenRig = createStudentMesh(THREE, {
        seated: false,
        skin: 0xecd0b8,
        hair: 0x3b2518,
        hairStyle: 2,
        scarf: HOUSE_SCARVES[2],
        prop: 'book'
      });
    }
    const aileenGroup = aileenRig.group || aileenRig;
    aileenGroup.name = 'GreatHall_AileenNPC';
    aileenGroup.position.set(-2.05, 0, -4.35);
    aileenGroup.rotation.y = -Math.PI * 0.42;
    // Soft warm portrait fill light in front of Aileen so her eyes, nose, lips & jaw read clearly
    const aileenFaceFill = new THREE.PointLight(0xffe8c8, 0.95, 3.2, 1.8);
    aileenFaceFill.position.set(0.14, 1.66, 0.72);
    aileenGroup.add(aileenFaceFill);
    group.add(aileenGroup);

    // === Swooping Owl Post (flies from rafters, circles, drops readable letter on Table 2) ===
    const owlGroup = new THREE.Group();
    owlGroup.name = 'GreatHall_OwlPost';
    const owlBodyMat = new THREE.MeshStandardMaterial({ color: 0xeae4d8, roughness: 0.78 });
    const owlSpotMat = new THREE.MeshStandardMaterial({ color: 0x5c4c3c, roughness: 0.85 });
    const owlBody = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), owlBodyMat);
    owlBody.scale.set(0.85, 0.9, 1.35);
    owlGroup.add(owlBody);
    const owlHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), owlBodyMat);
    owlHead.position.set(0, 0.14, 0.22);
    owlGroup.add(owlHead);
    const owlBeak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 5), new THREE.MeshStandardMaterial({ color: 0xd99b2a, roughness: 0.5 }));
    owlBeak.rotation.x = Math.PI / 2;
    owlBeak.position.set(0, 0.12, 0.36);
    owlGroup.add(owlBeak);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.04, 0.28), owlSpotMat);
    wingL.position.set(-0.40, 0.05, 0.02);
    owlGroup.add(wingL);
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.04, 0.28), owlSpotMat);
    wingR.position.set(0.40, 0.05, 0.02);
    owlGroup.add(wingR);
    const carriedLetter = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.02, 0.15),
      new THREE.MeshStandardMaterial({ color: 0xf2e4c4, roughness: 0.82 })
    );
    carriedLetter.position.set(0, -0.20, 0.05);
    owlGroup.add(carriedLetter);
    owlGroup.position.set(6.0, 14.0, 6.5);
    group.add(owlGroup);

    // Delivered owl letter resting on Table 2 (x = +4.2, z = +6.5)
    const droppedLetter = new THREE.Group();
    droppedLetter.position.set(4.2, 0.87, 6.5);
    const envMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.022, 0.20),
      new THREE.MeshStandardMaterial({ color: 0xf4e6c6, roughness: 0.82, emissive: new THREE.Color(0x4a3818), emissiveIntensity: 0.28 })
    );
    droppedLetter.add(envMesh);
    const sealMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.028, 8),
      new THREE.MeshStandardMaterial({ color: 0x9e1c24, roughness: 0.48 })
    );
    sealMesh.position.y = 0.008;
    droppedLetter.add(sealMesh);
    droppedLetter.visible = true;
    group.add(droppedLetter);

    let owlDeliveredCycle = 0;

    function update(dt, elapsed, playerPos, reducedMotion) {
      // Update students with desynchronized animations + distance LOD
      for (let i = 0; i < students.length; i++) {
        const s = students[i];
        const rig = s.rig;
        const pos = rig.group.position;
        const dist = playerPos ? Math.hypot(pos.x - playerPos.x, pos.z - playerPos.z) : 12;

        // LOD: skip fine arm/head micro-animation beyond 34m on mobile
        if (isMobile && dist > 34 && !s.isWalker) continue;
        if (reducedMotion) continue;

        const t = elapsed * s.speed + s.phase;
        if (s.isWalker) {
          pos.z += s.walkDir * dt * (1.05 + (i % 3) * 0.18);
          if (pos.z > s.walkMaxZ) s.walkDir = -1;
          if (pos.z < s.walkMinZ) s.walkDir = 1;
          rig.group.rotation.y = s.walkDir > 0 ? 0 : Math.PI;
          rig.rightArm.rotation.x = Math.sin(t * 4.2) * 0.36;
          rig.leftArm.rotation.x = -Math.sin(t * 4.2) * 0.36;
          rig.headPivot.rotation.y = Math.sin(t * 0.7) * 0.22;
        } else {
          // Occasional glance at nearby player
          if (playerPos && dist < 5.2 && Math.sin(elapsed * 0.5 + s.phase) > 0.45) {
            const toPlayer = Math.atan2(playerPos.x - pos.x, playerPos.z - pos.z) - rig.group.rotation.y;
            const rel = Math.atan2(Math.sin(toPlayer), Math.cos(toPlayer));
            rig.headPivot.rotation.y += (Math.max(-0.85, Math.min(0.85, rel)) - rig.headPivot.rotation.y) * Math.min(1, dt * 3.0);
          } else if (s.action === 'talk') {
            rig.headPivot.rotation.y = Math.sin(t * 1.4) * 0.48;
            rig.headPivot.rotation.x = Math.sin(t * 2.8) * 0.08;
            rig.rightArm.rotation.x = -0.35 + Math.sin(t * 2.2) * 0.22;
          } else if (s.action === 'eat') {
            rig.headPivot.rotation.x = 0.24 + Math.sin(t * 1.9) * 0.14;
            rig.rightArm.rotation.x = -0.52 + Math.sin(t * 1.9) * 0.26;
          } else if (s.action === 'drink') {
            const sip = Math.max(0, Math.sin(t * 0.85));
            rig.rightArm.rotation.x = -0.25 - sip * 0.95;
            rig.headPivot.rotation.x = -sip * 0.22;
          } else if (s.action === 'read') {
            rig.headPivot.rotation.x = 0.38 + Math.sin(t * 0.9) * 0.05;
            rig.rightArm.rotation.x = -0.62;
            rig.leftArm.rotation.x = -0.58;
          } else if (s.action === 'nod') {
            rig.headPivot.rotation.x = Math.sin(t * 2.5) * 0.18;
            rig.headPivot.rotation.y = Math.cos(t * 0.7) * 0.25;
          } else if (s.action === 'wave') {
            rig.leftArm.rotation.z = 0.25 + Math.max(0, Math.sin(t * 1.2)) * 1.45;
            rig.leftArm.rotation.x = -0.35;
            rig.headPivot.rotation.y = Math.sin(t * 1.1) * 0.28;
          }
        }
      }

      // Animate Aileen subtly (gaze toward player when close)
      if (aileenGroup.userData.animate) {
        aileenGroup.userData.animate(elapsed, false, 0, reducedMotion, 0.18);
      }
      if (aileenGroup && aileenGroup.userData && aileenGroup.userData.update) {
        aileenGroup.userData.update(elapsed, 0, reducedMotion, 0.18);
      } else if (aileenRig && aileenRig.update && !reducedMotion) {
        aileenRig.update(dt, elapsed, false);
      } else if (aileenGroup && playerPos) {
        const dA = Math.hypot(playerPos.x - aileenGroup.position.x, playerPos.z - aileenGroup.position.z);
        if (dA < 6.5) {
          const targetYaw = Math.atan2(playerPos.x - aileenGroup.position.x, playerPos.z - aileenGroup.position.z);
          aileenGroup.rotation.y += (targetYaw - aileenGroup.rotation.y) * Math.min(1, dt * 2.5);
        }
      }

      // Swooping Owl Post loop (circles rafters, swoops down every 22s to Table 2)
      if (!reducedMotion) {
        const cycle = elapsed % 22.0;
        const flap = Math.sin(elapsed * 14.0) * 0.55;
        wingL.rotation.z = flap;
        wingR.rotation.z = -flap;
        if (cycle < 15.0) {
          const ang = (cycle / 15.0) * Math.PI * 2;
          owlGroup.position.set(Math.cos(ang) * 9.5, 13.5 + Math.sin(ang * 2) * 1.6, Math.sin(ang) * 18.0);
          owlGroup.rotation.y = -ang;
          carriedLetter.visible = cycle < 14.0;
        } else {
          // Swoop down toward Table 2 (4.2, 1.4, 6.5) and climb back up
          const s = (cycle - 15.0) / 7.0;
          const dip = Math.sin(s * Math.PI);
          owlGroup.position.set(
            4.2 + Math.cos(s * Math.PI) * 5.2,
            13.5 - dip * 11.4,
            6.5 + Math.sin(s * Math.PI * 2) * 4.0
          );
          owlGroup.rotation.y = s * Math.PI * 2;
          if (s > 0.48 && owlDeliveredCycle !== Math.floor(elapsed / 22.0)) {
            owlDeliveredCycle = Math.floor(elapsed / 22.0);
            droppedLetter.visible = true;
            if (window.HogwartsApp.Sound && window.HogwartsApp.Sound.playOwlWing) {
              window.HogwartsApp.Sound.playOwlWing();
            }
          }
          carriedLetter.visible = s < 0.5;
        }
      }
    }

    return {
      group: group,
      studentCount: studentCount,
      aileenGroup: aileenGroup,
      owlGroup: owlGroup,
      droppedLetter: droppedLetter,
      update: update
    };
  }

  window.HogwartsApp.GreatHallNPC = {
    create: createGreatHallNPCs
  };
})();
