/* ============================================================
   js/three/engine.js — Three.js 3D 渲染引擎、镜头调度、输入控制与安全清理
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

  const Engine3D = {
    available: false,
    renderer: null,
    camera: null,
    canvasEl: null,
    activeSceneName: null, // 'lake' | 'corridor' | 'potions'
    scenes: {},
    paused: false,
    rafId: null,
    lastTime: 0,
    elapsed: 0,
    keys: {},
    isPointerDown: false,
    pointerDragged: false,
    pointerStart: { x: 0, y: 0 },
    lastPointer: { x: 0, y: 0 },
    nearestInteractable: null,
    potionsPrompt: null,
    corridorSnapshot: null,
    callbacks: {},

    init(callbacks) {
      this.callbacks = callbacks || {};
      this.available = detectWebGL();
      if (!this.available) return false;

      const THREE = window.THREE;
      const mount = document.getElementById('three-mount');
      if (!mount) return false;

      const isMobile = window.innerWidth <= 820;
      this.renderer = new THREE.WebGLRenderer({ antialias: !isMobile, alpha: false, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      if (THREE.SRGBColorSpace) this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;

      mount.innerHTML = '';
      mount.appendChild(this.renderer.domElement);
      this.canvasEl = this.renderer.domElement;

      this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 220);

      this.bindEvents();
      this.startLoop();
      return true;
    },

    isAvailable() {
      return this.available;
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
        this.isPointerDown = false;
        this.cancelPotionsScare();
        if (window.HogwartsApp.Sound) {
          window.HogwartsApp.Sound.setBubbleProximity(0);
        }
      }
    },

    showLoading(visible, text, percent) {
      const el = document.getElementById('scene-loading-overlay');
      const txt = document.getElementById('scene-loading-text');
      const bar = document.getElementById('scene-loading-bar');
      if (!el) return;
      el.hidden = !visible;
      if (txt && text) txt.textContent = text;
      if (bar && typeof percent === 'number') {
        bar.style.width = Math.max(8, Math.min(100, Math.round(percent))) + '%';
      }
    },

    loadScene(name) {
      const THREE = window.THREE;
      if (!this.available) return Promise.resolve(false);

      if (this.activeSceneName === 'potions' && name !== 'potions') {
        this.cancelPotionsScare();
      }

      const assetMap = {
        lake: ['wet_stone_albedo', 'wet_stone_bump', 'aged_wood_bench', 'worn_brass'],
        corridor: ['wet_stone_albedo', 'wet_stone_bump', 'aged_wood_bench', 'worn_brass', 'portrait_corridor'],
        potions: ['wet_stone_albedo', 'wet_stone_bump', 'aged_wood_bench', 'worn_brass', 'cauldron_runes']
      };

      const self = this;
      if (this.scenes[name]) {
        this.activeSceneName = name;
        if (name === 'corridor' && this.corridorSnapshot) {
          this.scenes.corridor.restoreSnapshot(this.corridorSnapshot);
        }
        return Promise.resolve(true);
      }

      this.showLoading(true, '正在加载 3D 场景材质与模型……', 12);
      return window.HogwartsApp.AssetLoader.loadSceneAssets(THREE, assetMap[name] || [], function (done, total, label) {
        const pct = total > 0 ? (done / total) * 100 : 100;
        self.showLoading(true, label + '（' + done + '/' + total + '）', pct);
      }).then(function (textures) {
        const isMobile = window.innerWidth <= 820;
        if (name === 'lake') {
          self.scenes.lake = window.HogwartsApp.SceneLake.create(THREE, textures, { isMobile: isMobile });
        } else if (name === 'corridor') {
          self.scenes.corridor = window.HogwartsApp.SceneCorridor.create(THREE, textures, { isMobile: isMobile });
        } else if (name === 'potions') {
          self.scenes.potions = window.HogwartsApp.ScenePotions.create(THREE, textures, { isMobile: isMobile });
        }
        self.activeSceneName = name;
        self.showLoading(false);
        return true;
      });
    },

    saveCorridorSnapshot() {
      if (this.scenes.corridor) {
        this.corridorSnapshot = this.scenes.corridor.getSnapshot();
      }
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
        self.cancelPotionsScare();
        setTimeout(handleResize, 120);
      });

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          self.keys = {};
          self.isPointerDown = false;
          self.cancelPotionsScare();
        }
      });

      window.addEventListener('blur', function () {
        self.keys = {};
        self.isPointerDown = false;
      });

      window.addEventListener('keydown', function (e) {
        self.keys[e.code] = true;
        if (self.paused) return;

        // 走廊按 E 触发当前靠近的交互
        if (e.code === 'KeyE' && self.activeSceneName === 'corridor' && self.nearestInteractable) {
          self.triggerCorridorInteractable(self.nearestInteractable);
          return;
        }

        // 魔药教室按键：探索态 E 靠近操作台或出门；工作台态 1-5 选瓶，E 倒入坩埚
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
              const ing = window.HogwartsApp.DATA.POTION_DATA.ingredients[idx];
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
        self.isPointerDown = true;
        self.pointerDragged = false;
        self.pointerStart = { x: e.clientX, y: e.clientY };
        self.lastPointer = { x: e.clientX, y: e.clientY };
      });

      window.addEventListener('pointermove', function (e) {
        if (self.paused) return;
        if (self.activeSceneName === 'lake' && self.scenes.lake) {
          const nx = (e.clientX / window.innerWidth) - 0.5;
          const ny = (e.clientY / window.innerHeight) - 0.5;
          self.scenes.lake.setPointerParallax(nx, ny);
        }

        if (!self.isPointerDown) return;
        const dx = e.clientX - self.lastPointer.x;
        const dy = e.clientY - self.lastPointer.y;
        self.lastPointer = { x: e.clientX, y: e.clientY };
        if (Math.hypot(e.clientX - self.pointerStart.x, e.clientY - self.pointerStart.y) > 6) {
          self.pointerDragged = true;
        }

        if (self.activeSceneName === 'corridor' && self.scenes.corridor) {
          const p = self.scenes.corridor.player;
          p.yaw -= dx * 0.0042;
          p.pitch = Math.max(-0.55, Math.min(0.45, p.pitch - dy * 0.0036));
        } else if (self.activeSceneName === 'potions' && self.scenes.potions && self.scenes.potions.getCameraMode() === 'explore') {
          self.scenes.potions.adjustExploreLook(-dx * 0.004, -dy * 0.0035);
        }
      });

      window.addEventListener('pointerup', function (e) {
        if (!self.isPointerDown) return;
        self.isPointerDown = false;
        if (self.paused || self.pointerDragged) return;
        self.handleCanvasClick(e.clientX, e.clientY);
      });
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
        if (hits.length > 0) {
          this.scenes.corridor.setMoveTarget(hits[0].point);
        }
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
          if (floorHits.length > 0) {
            pot.setMoveTarget(floorHits[0].point);
          }
          return;
        }

        // 工作台近景模式：点 3D 药瓶选中；点坩埚执行「倒入」（或秘文已显时观察秘文）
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
          const info = active.update(dt, self.elapsed, self.camera, self.keys, reducedMotion);
          self.nearestInteractable = info.nearestInteractable;
          if (self.callbacks.onCorridorPrompt) {
            self.callbacks.onCorridorPrompt(info.nearestInteractable, info.bubbleProximity);
          }
          self.renderer.render(active.scene, self.camera);
        } else if (self.activeSceneName === 'potions') {
          const info = active.update(dt, self.elapsed, self.camera, self.keys, reducedMotion);
          self.potionsPrompt = info.promptItem;
          if (info.approachLine && self.callbacks.onProfessorLine) {
            self.callbacks.onProfessorLine(info.approachLine, 4200);
          }
          if (self.callbacks.onPotionsPrompt) {
            self.callbacks.onPotionsPrompt(info.promptItem);
          }
          const renderCam = info.useScareCamera && info.scareCamera ? info.scareCamera : self.camera;
          self.renderer.render(active.scene, renderCam);
        }
      }

      this.rafId = requestAnimationFrame(tick);
    }
  };

  window.HogwartsApp.Engine3D = Engine3D;
})();
