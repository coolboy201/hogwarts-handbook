/* ============================================================
   js/three/engine.js — Three.js r160 渲染引擎、PMREM环境贴图、四场景调度与双指触控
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
    activeSceneName: null, // 'lake' | 'corridor' | 'potions' | 'forest'
    scenes: {},
    paused: false,
    quality: 'high', // 'low' | 'medium' | 'high' | 'ultra'
    mouseSensitivity: 1.0,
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
    corridorSnapshot: null,
    callbacks: {},
    lastRequestedScene: null,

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
      this.renderer.toneMappingExposure = (saved.graphics && saved.graphics.exposure) || 1.45;

      this.applyQuality(this.quality);
      this.envMap = buildCastleEnvMap(THREE, this.renderer);

      mount.innerHTML = '';
      mount.appendChild(this.renderer.domElement);
      this.canvasEl = this.renderer.domElement;

      const initFov = (saved.graphics && saved.graphics.fov) || 56;
      this.mouseSensitivity = (saved.graphics && saved.graphics.sensitivity) || 1.0;
      this.camera = new THREE.PerspectiveCamera(initFov, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 220);

      this.bindEvents();
      this.bindJoystickEvents();
      this.startLoop();
      return true;
    },

    isAvailable() { return this.available; },
    isTouchCapable: isTouchCapable,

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
      if (this.renderer && typeof gfx.exposure === 'number') {
        this.renderer.toneMappingExposure = Math.max(0.8, Math.min(2.2, gfx.exposure));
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
      if (this.activeSceneName === 'potions' && this.scenes.potions && this.scenes.potions.jump) {
        this.scenes.potions.jump();
      } else if (this.activeSceneName === 'forest' && this.scenes.forest && this.scenes.forest.jump) {
        this.scenes.forest.jump();
      }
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
        this.keys = {};
        this.resetTouchInputs();
        this.cancelPotionsScare();
        if (window.HogwartsApp.Sound) {
          window.HogwartsApp.Sound.setBubbleProximity(0);
          if (window.HogwartsApp.Sound.setForestZone) window.HogwartsApp.Sound.setForestZone('off', 0);
        }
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
      this.resetTouchInputs();
      if (this.activeSceneName === 'potions' && name !== 'potions') {
        this.cancelPotionsScare();
      }
      if (this.activeSceneName === 'forest' && name !== 'forest' && window.HogwartsApp.Sound && window.HogwartsApp.Sound.setForestZone) {
        window.HogwartsApp.Sound.setForestZone('off', 0);
      }

      const assetMap = {
        lake: ['wet_stone_albedo', 'wet_stone_bump', 'aged_wood_bench', 'worn_brass'],
        corridor: ['wet_stone_albedo', 'wet_stone_bump', 'aged_wood_bench', 'worn_brass', 'portrait_corridor'],
        potions: ['wet_stone_albedo', 'wet_stone_bump', 'aged_wood_bench', 'worn_brass', 'cauldron_runes'],
        forest: ['wet_stone_albedo', 'aged_wood_bench', 'worn_brass']
      };

      const self = this;
      if (this.scenes[name]) {
        this.activeSceneName = name;
        if (name === 'corridor' && this.corridorSnapshot) {
          this.scenes.corridor.restoreSnapshot(this.corridorSnapshot);
        }
        return Promise.resolve(true);
      }

      this.showLoading(true, '正在加载 3D 场景材质与模型……', 12, false);
      return window.HogwartsApp.AssetLoader.loadSceneAssets(THREE, assetMap[name] || [], function (done, total, label) {
        const pct = total > 0 ? (done / total) * 100 : 100;
        self.showLoading(true, label + '（' + done + '/' + total + '）', pct, false);
      }).then(function (textures) {
        const isMobile = isTouchCapable();
        const opts = { isMobile: isMobile, quality: self.quality, envMap: self.envMap };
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
        }
        self.activeSceneName = name;
        self.showLoading(false, '', 100, false);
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
        self.resetTouchInputs();
        self.cancelPotionsScare();
        setTimeout(handleResize, 120);
      });

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          self.keys = {};
          self.resetTouchInputs();
          self.cancelPotionsScare();
        }
      });

      window.addEventListener('blur', function () {
        self.keys = {};
        self.resetTouchInputs();
      });

      const retryBtn = document.getElementById('btn-loading-retry');
      if (retryBtn) {
        retryBtn.addEventListener('click', function () {
          if (self.lastRequestedScene) self.loadScene(self.lastRequestedScene);
        });
      }

      window.addEventListener('keydown', function (e) {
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

        if (self.activeSceneName === 'potions' && self.scenes.potions) {
          const pot = self.scenes.potions;
          const st = pot.getBrewStatus();
          if (st.scareActive) return;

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

      const canvas = this.canvasEl;
      canvas.addEventListener('pointerdown', function (e) {
        if (self.paused) return;
        if (e.pointerId === self.joystickPointerId) return;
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

        if (e.pointerId !== self.lookPointerId) return;
        const dx = e.clientX - self.lastLook.x;
        const dy = e.clientY - self.lastLook.y;
        self.lastLook = { x: e.clientX, y: e.clientY };
        if (Math.hypot(e.clientX - self.lookStart.x, e.clientY - self.lookStart.y) > 6) {
          self.lookDragged = true;
        }

        const sens = self.mouseSensitivity || 1.0;
        if (self.activeSceneName === 'corridor' && self.scenes.corridor) {
          const p = self.scenes.corridor.player;
          p.yaw -= dx * 0.0044 * sens;
          p.pitch = Math.max(-0.55, Math.min(0.45, p.pitch - dy * 0.0038 * sens));
        } else if (self.activeSceneName === 'potions' && self.scenes.potions && self.scenes.potions.getCameraMode() === 'explore') {
          self.scenes.potions.adjustExploreLook(-dx * 0.0042 * sens, -dy * 0.0036 * sens);
        } else if (self.activeSceneName === 'forest' && self.scenes.forest) {
          self.scenes.forest.adjustLook(-dx * 0.0044 * sens, -dy * 0.0038 * sens);
        }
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
      } else if (this.activeSceneName === 'potions' && this.scenes.potions) {
        const pot = this.scenes.potions;
        if (pot.getBrewStatus().scareActive) return;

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
        const reducedMotion = document.body.classList.contains('reduced-motion') ||
          (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        const active = self.scenes[self.activeSceneName];
        if (!active) return;

        if (self.activeSceneName === 'lake') {
          active.update(dt, self.elapsed, self.camera, reducedMotion);
          self.renderer.render(active.scene, self.camera);
        } else if (self.activeSceneName === 'corridor') {
          const info = active.update(dt, self.elapsed, self.camera, self.keys, reducedMotion, self.joyVec);
          self.nearestInteractable = info.nearestInteractable;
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
          const renderCam = info.useScareCamera && info.scareCamera ? info.scareCamera : self.camera;
          self.renderer.render(active.scene, renderCam);
        } else if (self.activeSceneName === 'forest') {
          const info = active.update(dt, self.elapsed, self.camera, self.keys, reducedMotion, self.joyVec);
          self.forestPrompt = info.promptItem;
          if (self.callbacks.onForestPrompt) {
            self.callbacks.onForestPrompt(info.promptItem);
          }
          self.renderer.render(active.scene, self.camera);
        }
      }

      this.rafId = requestAnimationFrame(tick);
    }
  };

  window.HogwartsApp.Engine3D = Engine3D;
})();
