/* ============================================================
   js/three/engine.js — Three.js r160 渲染引擎、指针锁定/拖拽回退、四场景调度与开发诊断
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  function detectWebGL() {
    if (typeof window.THREE === 'undefined') return false;
    try {
      const c = document.createElement('canvas');
      return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }

  function isTouchCapable() {
    return Boolean(
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
      window.innerWidth <= 820
    );
  }

  function buildCastleEnvMap(THREE, renderer) {
    if (!THREE.PMREMGenerator) return null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x1f2b3a);
      const topPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 10),
        new THREE.MeshBasicMaterial({ color: 0x8db4e0, side: THREE.DoubleSide })
      );
      topPanel.position.set(0, 5, 0);
      topPanel.rotation.x = Math.PI / 2;
      envScene.add(topPanel);

      const warmL = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 4),
        new THREE.MeshBasicMaterial({ color: 0xffc675, side: THREE.DoubleSide })
      );
      warmL.position.set(-5, 1.5, 0);
      warmL.rotation.y = Math.PI / 2;
      envScene.add(warmL);

      const warmR = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 4),
        new THREE.MeshBasicMaterial({ color: 0xf5ba68, side: THREE.DoubleSide })
      );
      warmR.position.set(5, 1.5, 0);
      warmR.rotation.y = -Math.PI / 2;
      envScene.add(warmR);

      const rt = pmrem.fromScene(envScene, 0.04);
      pmrem.dispose();
      return rt.texture;
    } catch (e) {
      return null;
    }
  }

  const Engine3D = {
    available: false,
    renderer: null,
    camera: null,
    canvasEl: null,
    envMap: null,
    activeSceneName: null, // 'lake' | 'corridor' | 'potions' | 'forest' | 'library'
    scenes: {},
    paused: false,
    quality: 'high', // 'low' | 'medium' | 'high' | 'ultra'
    mouseSensitivity: 1.0,
    isPointerLocked: false,
    pointerLockRejected: false,
    devCollidersVisible: false,
    rafId: null,
    lastTime: 0,
    elapsed: 0,
    keys: {},
    joyVec: { x: 0, y: 0 },
    joystickPointerId: null,
    joystickOrigin: { x: 0, y: 0 },
    lookPointerId: null,
    lookDragged: false,
    lookStart: { x: 0, y: 0 },
    lastLook: { x: 0, y: 0 },
    nearestInteractable: null,
    potionsPrompt: null,
    forestPrompt: null,
    libraryPrompt: null,
    greatHallPrompt: null,
    fpsSmooth: 60,
    corridorSnapshot: null,
    callbacks: {},
    lastRequestedScene: null,
    baseExposure: 1.45,
    forestSubZone: 'forest',
    lastZoneKey: '',

    init(callbacks) {
      this.callbacks = callbacks || {};
      this.available = detectWebGL();
      if (!this.available) return false;

      const THREE = window.THREE;
      const mount = document.getElementById('three-mount');
      if (!mount) return false;

      const isMobile = isTouchCapable();
      const saved = (window.HogwartsApp.State && window.HogwartsApp.State.get()) || {};
      const savedQuality = saved.quality || 'auto';
      this.quality = savedQuality === 'auto' ? (isMobile ? 'low' : 'high') : savedQuality;

      this.renderer = new THREE.WebGLRenderer({
        antialias: this.quality !== 'low' && !isMobile,
        alpha: false,
        powerPreference: 'high-performance'
      });
      this.renderer.shadowMap.enabled = this.quality !== 'low';
      if (THREE.PCFSoftShadowMap) this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (THREE.SRGBColorSpace) this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.baseExposure = (saved.graphics && saved.graphics.exposure) || 1.45;
      this.renderer.toneMappingExposure = this.baseExposure;

      this.applyQuality(this.quality);
      this.envMap = buildCastleEnvMap(THREE, this.renderer);

      mount.innerHTML = '';
      mount.appendChild(this.renderer.domElement);
      this.canvasEl = this.renderer.domElement;

      const initFov = (saved.graphics && saved.graphics.fov) || 56;
      this.mouseSensitivity = (saved.graphics && saved.graphics.sensitivity) || 1.0;
      this.camera = new THREE.PerspectiveCamera(initFov, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 260);

      this.bindEvents();
      this.bindJoystickEvents();
      this.startLoop();
      return true;
    },

    isAvailable() { return this.available; },
    isTouchCapable: isTouchCapable,

    isInExploreMode() {
      if (this.paused) return false;
      if (this.activeSceneName === 'corridor' || this.activeSceneName === 'forest' || this.activeSceneName === 'library' || this.activeSceneName === 'great_hall') return true;
      if (this.activeSceneName === 'potions' && this.scenes.potions) {
        const st = this.scenes.potions.getBrewStatus();
        return this.scenes.potions.getCameraMode() === 'explore';
      }
      return false;
    },

    notifyInputState() {
      if (this.callbacks.onPointerLockChange) {
        this.callbacks.onPointerLockChange({
          locked: this.isPointerLocked,
          rejected: this.pointerLockRejected,
          inExplore: this.isInExploreMode(),
          isTouch: isTouchCapable()
        });
      }
    },

    requestPointerLock() {
      if (isTouchCapable() || !this.canvasEl || typeof this.canvasEl.requestPointerLock !== 'function') {
        this.isPointerLocked = false;
        this.notifyInputState();
        return false;
      }
      if (document.pointerLockElement === this.canvasEl) {
        this.isPointerLocked = true;
        this.notifyInputState();
        return true;
      }
      this.pointerLockRejected = false;
      try {
        const res = this.canvasEl.requestPointerLock();
        if (res && typeof res.catch === 'function') {
          const self = this;
          res.catch(function () {
            self.isPointerLocked = false;
            self.pointerLockRejected = true;
            self.notifyInputState();
          });
        }
        return true;
      } catch (e) {
        this.isPointerLocked = false;
        this.pointerLockRejected = true;
        this.notifyInputState();
        return false;
      }
    },

    exitPointerLock() {
      try {
        if (document.pointerLockElement && typeof document.exitPointerLock === 'function') {
          document.exitPointerLock();
        }
      } catch (e) {}
      this.isPointerLocked = false;
      this.notifyInputState();
    },

    clearMovementAndDrag() {
      this.keys = {};
      this.resetTouchInputs();
    },

    applyQuality(mode) {
      const isMobile = isTouchCapable();
      const resolved = mode === 'auto' ? (isMobile ? 'low' : 'high') : (mode || 'medium');
      this.quality = resolved;
      if (!this.renderer) return;
      const dpr = window.devicePixelRatio || 1;
      const cap = resolved === 'low' ? 1.0 : (resolved === 'medium' ? 1.35 : (resolved === 'ultra' ? 2.0 : 1.75));
      this.renderer.setPixelRatio(Math.min(dpr, cap));
      this.renderer.shadowMap.enabled = resolved !== 'low';
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    },

    applyGraphicsSettings(gfx) {
      if (!gfx) return;
      if (typeof gfx.exposure === 'number') {
        this.baseExposure = Math.max(0.8, Math.min(2.2, gfx.exposure));
        if (this.renderer) this.renderer.toneMappingExposure = this.baseExposure;
      }
      if (this.camera && typeof gfx.fov === 'number') {
        this.camera.fov = Math.max(45, Math.min(78, gfx.fov));
        this.camera.updateProjectionMatrix();
      }
      if (typeof gfx.sensitivity === 'number') {
        this.mouseSensitivity = Math.max(0.4, Math.min(2.2, gfx.sensitivity));
      }
      if (this.scenes.potions && this.scenes.potions.setAmbientBoost && typeof gfx.ambientBoost === 'number') {
        this.scenes.potions.setAmbientBoost(gfx.ambientBoost);
      }
    },

    triggerJump() {
      if (this.paused) return;
      if (this.activeSceneName === 'corridor' && this.scenes.corridor && this.scenes.corridor.jump) {
        this.scenes.corridor.jump();
      } else if (this.activeSceneName === 'potions' && this.scenes.potions && this.scenes.potions.jump) {
        this.scenes.potions.jump();
      } else if (this.activeSceneName === 'forest' && this.scenes.forest && this.scenes.forest.jump) {
        this.scenes.forest.jump();
      } else if (this.activeSceneName === 'library' && this.scenes.library && this.scenes.library.jump) {
        this.scenes.library.jump();
      } else if (this.activeSceneName === 'great_hall' && this.scenes.great_hall && this.scenes.great_hall.jump) {
        this.scenes.great_hall.jump();
      }
    },

    setDevCollidersVisible(flag) {
      this.devCollidersVisible = Boolean(flag);
      ['corridor', 'potions', 'forest', 'library', 'great_hall'].forEach((k) => {
        if (this.scenes[k] && this.scenes[k].setColliderDebugVisible) {
          this.scenes[k].setColliderDebugVisible(this.devCollidersVisible);
        }
      });
      return this.devCollidersVisible;
    },

    setExteriorCameraPreset(presetName) {
      if (this.scenes.corridor && this.scenes.corridor.setCameraPreset) {
        return this.scenes.corridor.setCameraPreset(presetName);
      }
      return false;
    },

    setLibraryCameraPreset(presetName) {
      if (this.scenes.library && this.scenes.library.setCameraPreset) {
        return this.scenes.library.setCameraPreset(presetName);
      }
      return false;
    },

    setGreatHallCameraPreset(presetName) {
      if (this.scenes.great_hall && this.scenes.great_hall.setCameraPreset) {
        return this.scenes.great_hall.setCameraPreset(presetName);
      }
      return false;
    },

    getDevDiagnostics() {
      const pot = this.scenes.potions;
      const profDiag = pot && pot.getModelDiagnostics ? pot.getModelDiagnostics() : null;
      let camInfo = 'scene=' + (this.activeSceneName || 'none');
      if (this.camera) {
        camInfo += ' pos=(' + this.camera.position.x.toFixed(2) + ', ' + this.camera.position.y.toFixed(2) + ', ' + this.camera.position.z.toFixed(2) + ')';
      }
      camInfo += ' lock=' + (this.isPointerLocked ? 'ON' : (this.pointerLockRejected ? 'FALLBACK' : 'OFF'));
      const rInfo = this.renderer && this.renderer.info ? this.renderer.info : null;
      const ghStats = this.scenes.great_hall && this.scenes.great_hall.getStats ? this.scenes.great_hall.getStats() : null;
      return {
        scene: this.activeSceneName,
        fps: Math.round(this.fpsSmooth || 60),
        drawCalls: rInfo && rInfo.render ? rInfo.render.calls : 0,
        triangles: rInfo && rInfo.render ? rInfo.render.triangles : 0,
        geometries: rInfo && rInfo.memory ? rInfo.memory.geometries : 0,
        textures: rInfo && rInfo.memory ? rInfo.memory.textures : 0,
        greatHall: ghStats,
        pointerLocked: this.isPointerLocked,
        pointerLockRejected: this.pointerLockRejected,
        collidersVisible: this.devCollidersVisible,
        cameraText: camInfo,
        professor: profDiag
      };
    },

    resetTouchInputs() {
      this.joyVec.x = 0;
      this.joyVec.y = 0;
      this.joystickPointerId = null;
      this.lookPointerId = null;
      this.lookDragged = false;
      const knob = document.getElementById('touch-joystick-knob');
      if (knob) knob.style.transform = 'translate(0px, 0px)';
    },

    cancelPotionsScare() {
      document.getElementById("hud-3d")?.classList.remove("professor-close");
      if (this.scenes.potions && this.scenes.potions.cancelScare) {
        const cancelled = this.scenes.potions.cancelScare();
        if (cancelled && this.callbacks.onScareCancelled) {
          this.callbacks.onScareCancelled();
        }
      }
    },

    setPaused(flag) {
      this.paused = Boolean(flag);
      if (this.paused) {
        this.clearMovementAndDrag();
        this.exitPointerLock();
        this.cancelPotionsScare();
        if (window.HogwartsApp.Sound) {
          window.HogwartsApp.Sound.setBubbleProximity(0);
          if (window.HogwartsApp.Sound.setForestZone) window.HogwartsApp.Sound.setForestZone('off', 0);
          if (window.HogwartsApp.Sound.setGreatHallAmbience) window.HogwartsApp.Sound.setGreatHallAmbience(false, 0);
        }
      } else {
        this.notifyInputState();
      }
    },

    showLoading(visible, text, percent, allowRetry) {
      const el = document.getElementById('scene-loading-overlay');
      const txt = document.getElementById('scene-loading-text');
      const bar = document.getElementById('scene-loading-bar');
      const retryBtn = document.getElementById('btn-loading-retry');
      if (!el) return;
      el.hidden = !visible;
      if (txt && text) txt.textContent = text;
      if (bar && typeof percent === 'number') {
        bar.style.width = Math.max(8, Math.min(100, Math.round(percent))) + '%';
      }
      if (retryBtn) retryBtn.hidden = !allowRetry;
    },

    loadScene(name) {
      const THREE = window.THREE;
      if (!this.available) return Promise.resolve(false);

      this.lastRequestedScene = name;
      this.clearMovementAndDrag();
      this.lastZoneKey = '';
      if (this.activeSceneName === 'potions' && name !== 'potions') {
        this.cancelPotionsScare();
      }
      if (this.activeSceneName === 'forest' && name !== 'forest' && window.HogwartsApp.Sound && window.HogwartsApp.Sound.setForestZone) {
        window.HogwartsApp.Sound.setForestZone('off', 0);
      }
      if (this.activeSceneName === 'great_hall' && name !== 'great_hall' && window.HogwartsApp.Sound && window.HogwartsApp.Sound.setGreatHallAmbience) {
        window.HogwartsApp.Sound.setGreatHallAmbience(false, 0);
      }

      const assetMap = {
        lake: ['wet_stone_albedo', 'wet_stone_bump', 'aged_wood_bench', 'worn_brass'],
        corridor: ['wet_stone_albedo', 'wet_stone_bump', 'aged_wood_bench', 'worn_brass', 'portrait_corridor'],
        potions: ['wet_stone_albedo', 'wet_stone_bump', 'aged_wood_bench', 'worn_brass', 'cauldron_runes'],
        forest: ['wet_stone_albedo', 'aged_wood_bench', 'worn_brass'],
        library: ['worn_brass'],
        great_hall: [
          'gh_flagstone_albedo', 'gh_flagstone_normal', 'gh_flagstone_roughness', 'gh_flagstone_ao',
          'gh_carpet_albedo', 'gh_carpet_normal',
          'gh_oak_albedo', 'gh_oak_normal', 'gh_oak_roughness',
          'gh_stone_albedo', 'gh_stone_normal',
          'gh_stained_glass', 'worn_brass'
        ]
      };

      const self = this;
      if (this.scenes[name]) {
        this.activeSceneName = name;
        if (name === 'corridor' && this.corridorSnapshot) {
          this.scenes.corridor.restoreSnapshot(this.corridorSnapshot);
        } else if (name === 'library' && this.scenes.library.resetEntryPosition) {
          this.scenes.library.resetEntryPosition();
        } else if (name === 'great_hall' && this.scenes.great_hall.resetEntryPosition) {
          this.scenes.great_hall.resetEntryPosition();
        }
        if (this.scenes[name].setColliderDebugVisible) {
          this.scenes[name].setColliderDebugVisible(this.devCollidersVisible);
        }
        this.notifyInputState();
        return Promise.resolve(true);
      }

      this.showLoading(true, name === 'library' ? '正在加载 UW Suzzallo & Allen 图书馆模型……' : '正在加载 3D 场景材质与模型……', 12, false);
      return window.HogwartsApp.AssetLoader.loadSceneAssets(THREE, assetMap[name] || [], function (done, total, label) {
        const pct = total > 0 ? (done / total) * (name === 'library' ? 25 : 100) : 100;
        self.showLoading(true, label + '（' + done + '/' + total + '）', pct, false);
      }).then(function (textures) {
        const isMobile = isTouchCapable();
        const opts = { isMobile: isMobile, quality: self.quality, envMap: self.envMap };
        if (name === 'library') {
          return window.HogwartsApp.SceneLibrary.createAsync(THREE, textures, opts, function (pct, msg) {
            self.showLoading(true, msg || '正在加载图书馆模型……', pct, false);
          }).then(function (libScene) {
            self.scenes.library = libScene;
            if (libScene && libScene.resetEntryPosition) libScene.resetEntryPosition();
          });
        }
        if (name === 'lake') {
          self.scenes.lake = window.HogwartsApp.SceneLake.create(THREE, textures, opts);
        } else if (name === 'corridor') {
          self.scenes.corridor = window.HogwartsApp.SceneCorridor.create(THREE, textures, opts);
        } else if (name === 'potions') {
          self.scenes.potions = window.HogwartsApp.ScenePotions.create(THREE, textures, opts);
          const gfx = window.HogwartsApp.State && window.HogwartsApp.State.get().graphics;
          if (gfx) self.applyGraphicsSettings(gfx);
        } else if (name === 'forest') {
          self.scenes.forest = window.HogwartsApp.SceneForest.create(THREE, textures, opts);
        } else if (name === 'great_hall') {
          self.scenes.great_hall = window.HogwartsApp.SceneGreatHall.create(THREE, textures, opts);
        }
      }).then(function () {
        self.activeSceneName = name;
        if (self.scenes[name] && self.scenes[name].setColliderDebugVisible) {
          self.scenes[name].setColliderDebugVisible(self.devCollidersVisible);
        }
        self.showLoading(false, '', 100, false);
        self.notifyInputState();
        return true;
      }).catch(function () {
        self.showLoading(true, '场景资源加载超时，请点击重试。', 100, true);
        return false;
      });
    },

    saveCorridorSnapshot() {
      if (this.scenes.corridor) {
        this.corridorSnapshot = this.scenes.corridor.getSnapshot();
      }
    },

    applyLookDelta(dx, dy) {
      const sens = this.mouseSensitivity || 1.0;
      const dyaw = -dx * 0.0028 * sens;
      const dpitch = -dy * 0.0024 * sens;
      if (this.activeSceneName === 'corridor' && this.scenes.corridor) {
        if (this.scenes.corridor.adjustLook) {
          this.scenes.corridor.adjustLook(dyaw, dpitch);
        } else {
          const p = this.scenes.corridor.player;
          p.yaw += dyaw;
          p.pitch = Math.max(-1.1, Math.min(1.1, p.pitch + dpitch));
        }
      } else if (this.activeSceneName === 'potions' && this.scenes.potions && this.scenes.potions.getCameraMode() === 'explore') {
        this.scenes.potions.adjustExploreLook(dyaw, dpitch);
      } else if (this.activeSceneName === 'forest' && this.scenes.forest) {
        this.scenes.forest.adjustLook(dyaw, dpitch);
      } else if (this.activeSceneName === 'library' && this.scenes.library) {
        this.scenes.library.adjustLook(dyaw, dpitch);
      } else if (this.activeSceneName === 'great_hall' && this.scenes.great_hall) {
        this.scenes.great_hall.adjustLook(dyaw, dpitch);
      }
    },

    bindJoystickEvents() {
      const self = this;
      const zone = document.getElementById('touch-joystick-zone');
      const knob = document.getElementById('touch-joystick-knob');
      if (!zone || !knob) return;

      const maxRadius = 42;
      function updateKnob(clientX, clientY) {
        const dx = clientX - self.joystickOrigin.x;
        const dy = clientY - self.joystickOrigin.y;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(maxRadius, dist);
        const angle = Math.atan2(dy, dx);
        const ox = Math.cos(angle) * clamped;
        const oy = Math.sin(angle) * clamped;
        knob.style.transform = 'translate(' + ox.toFixed(1) + 'px, ' + oy.toFixed(1) + 'px)';
        self.joyVec.x = ox / maxRadius;
        self.joyVec.y = oy / maxRadius;
      }

      zone.addEventListener('pointerdown', function (e) {
        if (self.paused) return;
        e.preventDefault();
        e.stopPropagation();
        if (self.joystickPointerId !== null) return;
        self.joystickPointerId = e.pointerId;
        const rect = zone.getBoundingClientRect();
        self.joystickOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        if (zone.setPointerCapture) {
          try { zone.setPointerCapture(e.pointerId); } catch (err) {}
        }
        updateKnob(e.clientX, e.clientY);
      });

      zone.addEventListener('pointermove', function (e) {
        if (e.pointerId !== self.joystickPointerId) return;
        e.preventDefault();
        updateKnob(e.clientX, e.clientY);
      });

      function endJoy(e) {
        if (e.pointerId !== self.joystickPointerId) return;
        self.joystickPointerId = null;
        self.joyVec.x = 0;
        self.joyVec.y = 0;
        knob.style.transform = 'translate(0px, 0px)';
      }

      zone.addEventListener('pointerup', endJoy);
      zone.addEventListener('pointercancel', endJoy);
      zone.addEventListener('lostpointercapture', endJoy);
    },

    bindEvents() {
      const self = this;
      function handleResize() {
        if (!self.renderer || !self.camera) return;
        self.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
        self.camera.updateProjectionMatrix();
        self.renderer.setSize(window.innerWidth, window.innerHeight);
      }

      window.addEventListener('resize', handleResize);
      window.addEventListener('orientationchange', function () {
        self.clearMovementAndDrag();
        self.cancelPotionsScare();
        setTimeout(handleResize, 120);
      });

      document.addEventListener('pointerlockchange', function () {
        const nowLocked = Boolean(self.canvasEl && document.pointerLockElement === self.canvasEl);
        self.isPointerLocked = nowLocked;
        if (!nowLocked) {
          // Esc 或外部释放锁定时清空按住状态，立即回退到“按住左键拖曳”模式，不跳变视角
          self.lookPointerId = null;
          self.lookDragged = false;
        }
        self.notifyInputState();
      });

      document.addEventListener('pointerlockerror', function () {
        self.isPointerLocked = false;
        self.pointerLockRejected = true;
        self.notifyInputState();
      });

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          self.clearMovementAndDrag();
          self.cancelPotionsScare();
        }
      });

      window.addEventListener('blur', function () {
        self.cancelPotionsScare();
        self.clearMovementAndDrag();
      });

      const retryBtn = document.getElementById('btn-loading-retry');
      if (retryBtn) {
        retryBtn.addEventListener('click', function () {
          if (self.lastRequestedScene) self.loadScene(self.lastRequestedScene);
        });
      }

      window.addEventListener('keydown', function (e) {
        if (e.code === 'F3') {
          e.preventDefault();
          if (self.callbacks.onToggleDevMode) self.callbacks.onToggleDevMode();
          return;
        }

        self.keys[e.code] = true;
        if (self.paused) return;

        if (e.code === 'Space') {
          self.triggerJump();
          return;
        }

        if (e.code === 'KeyE' && self.activeSceneName === 'corridor' && self.nearestInteractable) {
          self.triggerCorridorInteractable(self.nearestInteractable);
          return;
        }

        if (e.code === 'KeyE' && self.activeSceneName === 'forest' && self.forestPrompt && self.callbacks.onForestAction) {
          self.callbacks.onForestAction(self.forestPrompt.action);
          return;
        }

        if (e.code === 'KeyE' && self.activeSceneName === 'library' && self.libraryPrompt && self.callbacks.onLibraryAction) {
          if (!e.repeat) self.callbacks.onLibraryAction(self.libraryPrompt.action);
          return;
        }
        if (e.code === 'KeyE' && self.activeSceneName === 'great_hall' && self.greatHallPrompt && self.callbacks.onGreatHallAction) {
          if (!e.repeat) self.callbacks.onGreatHallAction(self.greatHallPrompt);
          return;
        }

        if (self.activeSceneName === 'potions' && self.scenes.potions) {
          const pot = self.scenes.potions;
          const st = pot.getBrewStatus();


          if (pot.getCameraMode() === 'explore') {
            if (e.code === 'KeyE' && self.potionsPrompt && self.callbacks.onPotionsAction) {
              self.callbacks.onPotionsAction(self.potionsPrompt.action);
            }
          } else {
            const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
            if (idx !== -1 && self.callbacks.onPotionSelectIngredient) {
              const list = window.HogwartsApp.DATA.MIST_QUEST_DATA.ingredients;
              const ing = list[idx];
              if (ing) self.callbacks.onPotionSelectIngredient(ing.id);
              return;
            }
            if (e.code === 'KeyE' && self.callbacks.onPotionPour) {
              self.callbacks.onPotionPour();
            }
          }
        }
      });

      window.addEventListener('keyup', function (e) {
        self.keys[e.code] = false;
      });

      // 指针锁定态：直接读取 movementX / movementY，无需按住鼠标键
      document.addEventListener('mousemove', function (e) {
        if (!self.isPointerLocked || !self.isInExploreMode()) return;
        const mx = Math.max(-120, Math.min(120, e.movementX || 0));
        const my = Math.max(-120, Math.min(120, e.movementY || 0));
        if (mx !== 0 || my !== 0) {
          self.applyLookDelta(mx, my);
        }
      });

      // 未锁定态 / 移动端：仅在空白 3D 画布按住左键（或单指触摸）拖曳转向，点击 UI 绝不误转视角
      const canvas = this.canvasEl;
      canvas.addEventListener('pointerdown', function (e) {
        if (self.paused) return;
        if (e.target !== canvas) return;
        if (e.pointerId === self.joystickPointerId) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (self.isPointerLocked) return;
        if (self.lookPointerId !== null) return;
        self.lookPointerId = e.pointerId;
        self.lookDragged = false;
        self.lookStart = { x: e.clientX, y: e.clientY };
        self.lastLook = { x: e.clientX, y: e.clientY };
      });

      window.addEventListener('pointermove', function (e) {
        if (self.paused) return;
        if (self.activeSceneName === 'lake' && self.scenes.lake) {
          const nx = (e.clientX / window.innerWidth) - 0.5;
          const ny = (e.clientY / window.innerHeight) - 0.5;
          self.scenes.lake.setPointerParallax(nx, ny);
        }

        if (self.isPointerLocked) return;
        if (e.pointerId !== self.lookPointerId) return;
        const dx = e.clientX - self.lastLook.x;
        const dy = e.clientY - self.lastLook.y;
        self.lastLook = { x: e.clientX, y: e.clientY };
        if (Math.hypot(e.clientX - self.lookStart.x, e.clientY - self.lookStart.y) > 6) {
          self.lookDragged = true;
        }
        // 拖拽灵敏度略高于指针锁定单像素增量，兼顾手机滑屏与桌面左键拖曳
        self.applyLookDelta(dx * 1.45, dy * 1.45);
      });

      function endLook(e) {
        if (e.pointerId !== self.lookPointerId) return;
        const wasDragged = self.lookDragged;
        self.lookPointerId = null;
        self.lookDragged = false;
        if (self.paused || wasDragged || e.type === 'pointercancel') return;
        self.handleCanvasClick(e.clientX, e.clientY);
      }

      window.addEventListener('pointerup', endLook);
      window.addEventListener('pointercancel', endLook);
    },

    handleCanvasClick(clientX, clientY) {
      const THREE = window.THREE;
      if (!this.camera || !this.canvasEl) return;
      const rect = this.canvasEl.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, this.camera);

      if (this.activeSceneName === 'corridor' && this.scenes.corridor) {
        const hits = raycaster.intersectObjects(this.scenes.corridor.walkableMeshes, false);
        if (hits.length > 0) this.scenes.corridor.setMoveTarget(hits[0].point);
      } else if (this.activeSceneName === 'forest' && this.scenes.forest) {
        const hits = raycaster.intersectObjects(this.scenes.forest.walkableMeshes, false);
        if (hits.length > 0) this.scenes.forest.setMoveTarget(hits[0].point);
      } else if (this.activeSceneName === 'library' && this.scenes.library) {
        const hits = raycaster.intersectObjects(this.scenes.library.walkableMeshes, false);
        if (hits.length > 0) this.scenes.library.setMoveTarget(hits[0].point);
      } else if (this.activeSceneName === 'great_hall' && this.scenes.great_hall) {
        const hits = raycaster.intersectObjects(this.scenes.great_hall.walkableMeshes, false);
        if (hits.length > 0) this.scenes.great_hall.setMoveTarget(hits[0].point);
      } else if (this.activeSceneName === 'potions' && this.scenes.potions) {
        const pot = this.scenes.potions;


        if (pot.getCameraMode() === 'explore') {
          const benchHits = raycaster.intersectObjects([pot.bench, pot.cauldron], true);
          if (benchHits.length > 0 && this.callbacks.onEnterPotionsWorkbench) {
            this.callbacks.onEnterPotionsWorkbench();
            return;
          }
          const floorHits = raycaster.intersectObjects(pot.walkableMeshes || [], false);
          if (floorHits.length > 0) pot.setMoveTarget(floorHits[0].point);
          return;
        }

        const hits = raycaster.intersectObjects([pot.bench, pot.cauldron], true);
        for (let i = 0; i < hits.length; i++) {
          let obj = hits[i].object;
          while (obj) {
            if (obj.userData && obj.userData.ingredientId) {
              if (this.callbacks.onPotionSelectIngredient) {
                this.callbacks.onPotionSelectIngredient(obj.userData.ingredientId);
              }
              return;
            }
            if (obj === pot.cauldron || (obj.userData && obj.userData.interactable === 'cauldron_runes')) {
              const st = pot.getBrewStatus();
              if (st.runeReady && !st.runeInspected && !st.selectedId) {
                if (this.callbacks.onInspectCauldronRunes) this.callbacks.onInspectCauldronRunes();
              } else if (this.callbacks.onPotionPour) {
                this.callbacks.onPotionPour();
              }
              return;
            }
            obj = obj.parent;
          }
        }
      }
    },

    triggerCorridorInteractable(item) {
      if (!item) return;
      if (item.type === 'inspect' && this.callbacks.onInspectDetail) {
        this.callbacks.onInspectDetail(item.title, item.text);
      } else if (item.type === 'action' && this.callbacks.onCorridorAction) {
        this.callbacks.onCorridorAction(item.action);
      }
    },

    startLoop() {
      const self = this;
      this.lastTime = performance.now();

      function tick(now) {
        self.rafId = requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - self.lastTime) / 1000);
        self.lastTime = now;
        if (self.paused || !self.activeSceneName) return;

        self.elapsed += dt;
        if (dt > 0.0005) self.fpsSmooth = self.fpsSmooth * 0.92 + (1 / dt) * 0.08;
        const reducedMotion = document.body.classList.contains('reduced-motion') ||
          (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        const active = self.scenes[self.activeSceneName];
        if (!active) return;

        // 按区域平滑插值曝光，消除进出教室、禁林与小屋时的亮度突变
        const expMultMap = {
          lake: 0.94,
          corridor: 0.98,
          potions: 1.03,
          forest: self.forestSubZone === 'cabin' ? 1.01 : 0.92,
          library: 0.96,
          great_hall: 1.02
        };
        const targetExp = (self.baseExposure || 1.45) * (expMultMap[self.activeSceneName] || 1.0);
        self.renderer.toneMappingExposure += (targetExp - self.renderer.toneMappingExposure) * Math.min(1, dt * 3.2);

        if (self.activeSceneName === 'lake') {
          active.update(dt, self.elapsed, self.camera, reducedMotion);
          self.renderer.render(active.scene, self.camera);
        } else if (self.activeSceneName === 'corridor') {
          const info = active.update(dt, self.elapsed, self.camera, self.keys, reducedMotion, self.joyVec);
          self.nearestInteractable = info.nearestInteractable;
          if (info.zoneLabel && info.zoneKey !== self.lastZoneKey) {
            self.lastZoneKey = info.zoneKey;
            if (self.callbacks.onZoneThresholdChange) {
              self.callbacks.onZoneThresholdChange(info.zoneKey, info.zoneLabel, info.mapLocationId);
            }
          }
          if (self.callbacks.onCorridorPrompt) {
            self.callbacks.onCorridorPrompt(info.nearestInteractable, info.bubbleProximity);
          }
          self.renderer.render(active.scene, self.camera);
        } else if (self.activeSceneName === 'potions') {
          const info = active.update(dt, self.elapsed, self.camera, self.keys, reducedMotion, self.joyVec);
          self.potionsPrompt = info.promptItem;
          if (info.approachLine && self.callbacks.onProfessorLine) {
            self.callbacks.onProfessorLine(info.approachLine, 4200);
          }
          if (self.callbacks.onPotionsPrompt) {
            self.callbacks.onPotionsPrompt(info.promptItem);
          }
          const hud = document.getElementById('hud-3d');
          hud.classList.toggle('professor-close', info.view !== self.camera);
          const y = self.camera.position.y;
          self.camera.position.y += info.shake;
          try { self.renderer.render(active.scene, info.view); }
          finally { self.camera.position.y = y; self.camera.updateMatrixWorld(); }
        } else if (self.activeSceneName === 'forest') {
          const info = active.update(dt, self.elapsed, self.camera, self.keys, reducedMotion, self.joyVec);
          self.forestSubZone = info.zone || 'forest';
          self.forestPrompt = info.promptItem;
          const fZoneKey = 'forest_' + self.forestSubZone;
          if (fZoneKey !== self.lastZoneKey) {
            self.lastZoneKey = fZoneKey;
            const fLabel = self.forestSubZone === 'cabin'
              ? '护林人小屋'
              : (self.forestSubZone === 'bridge' ? '禁林 · 溪流木桥' : '禁林 · 林间小径');
            if (self.callbacks.onZoneThresholdChange) {
              self.callbacks.onZoneThresholdChange(fZoneKey, fLabel, 'forbidden_forest');
            }
          }
          if (self.callbacks.onForestPrompt) {
            self.callbacks.onForestPrompt(info.promptItem);
          }
          self.renderer.render(active.scene, self.camera);
        } else if (self.activeSceneName === 'library') {
          const info = active.update(dt, self.elapsed, self.camera, self.keys, reducedMotion, self.joyVec);
          self.libraryPrompt = info.promptItem;
          const lZoneKey = 'library_' + (info.zoneKey || 'main');
          if (lZoneKey !== self.lastZoneKey) {
            self.lastZoneKey = lZoneKey;
            if (self.callbacks.onZoneThresholdChange) {
              self.callbacks.onZoneThresholdChange(lZoneKey, info.zoneLabel || '图书馆 · Suzzallo & Allen', 'library');
            }
          }
          if (self.callbacks.onLibraryPrompt) {
            self.callbacks.onLibraryPrompt(info.promptItem);
          }
          self.renderer.render(active.scene, self.camera);
        } else if (self.activeSceneName === 'great_hall') {
          const info = active.update(dt, self.elapsed, self.camera, self.keys, reducedMotion, self.joyVec);
          self.greatHallPrompt = info.promptItem;
          const ghZoneKey = 'gh_' + (info.zoneKey || 'main');
          if (ghZoneKey !== self.lastZoneKey) {
            self.lastZoneKey = ghZoneKey;
            if (self.callbacks.onZoneThresholdChange) {
              self.callbacks.onZoneThresholdChange(ghZoneKey, info.zoneLabel || '大礼堂', 'great_hall');
            }
          }
          if (self.callbacks.onGreatHallPrompt) {
            self.callbacks.onGreatHallPrompt(info.promptItem);
          }
          self.renderer.render(active.scene, self.camera);
        }

        if (self.callbacks.onDevTick) {
          self.callbacks.onDevTick();
        }
      }

      this.rafId = requestAnimationFrame(tick);
    }
  };

  window.HogwartsApp.Engine3D = Engine3D;
})();
