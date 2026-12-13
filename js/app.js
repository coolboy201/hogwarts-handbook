/* ============================================================
   js/app.js — 主控状态管理（兼容原存档）、3D 场景调度与 2D 地图衔接
   ============================================================ */
(function () {
  const STORAGE_KEY = 'hogwarts_handbook_v1';
  window.HogwartsApp = window.HogwartsApp || {};

  function createDefaultState() {
    return {
      hasEnteredSchool: false,
      house: null,
      sortingReasons: [],
      currentLocation: 'great_hall',
      visitedLocations: ['great_hall'],
      clues: { potions: false, library: false },
      clueTexts: { potions: '', library: '' },
      observations: [],
      observationNotes: {},
      greenhousePages: [],
      forestCompleted: false,
      forestDiscovery: '',
      soundEnabled: false,
      reducedMotion: 'system'
    };
  }

  let state = loadState();
  let last3DScene = 'corridor';
  let currentMode = 'landing'; // 'landing' | 'crossing' | '3d' | 'map'

  function loadState() {
    const base = createDefaultState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return {
        ...base,
        ...parsed,
        clues: { ...base.clues, ...(parsed.clues || {}) },
        clueTexts: { ...base.clueTexts, ...(parsed.clueTexts || {}) },
        observationNotes: { ...(parsed.observationNotes || {}) },
        visitedLocations: Array.isArray(parsed.visitedLocations) && parsed.visitedLocations.length
          ? parsed.visitedLocations
          : ['great_hall'],
        observations: Array.isArray(parsed.observations) ? parsed.observations : [],
        greenhousePages: Array.isArray(parsed.greenhousePages) ? parsed.greenhousePages : [],
        sortingReasons: Array.isArray(parsed.sortingReasons) ? parsed.sortingReasons : []
      };
    } catch (e) {
      return base;
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  const State = {
    get() { return state; },
    markEntered() { state.hasEnteredSchool = true; saveState(); },
    setLocation(locId) {
      state.currentLocation = locId;
      if (!state.visitedLocations.includes(locId)) state.visitedLocations.push(locId);
      saveState();
    },
    setHouse(houseId, reasons) {
      state.house = houseId;
      state.sortingReasons = reasons || [];
      saveState();
    },
    setClue(key, text) {
      const isNew = !state.clues[key];
      state.clues[key] = true;
      state.clueTexts[key] = text;
      saveState();
      return isNew;
    },
    addObservation(obsId, noteText) {
      const isNew = !state.observations.includes(obsId);
      if (isNew) state.observations.push(obsId);
      state.observationNotes[obsId] = noteText;
      saveState();
      return isNew;
    },
    markGreenhousePage(pageNum) {
      if (!state.greenhousePages.includes(pageNum)) {
        state.greenhousePages.push(pageNum);
        saveState();
      }
      return state.greenhousePages;
    },
    completeForest(discoveryText) {
      const isNew = !state.forestCompleted;
      state.forestCompleted = true;
      state.forestDiscovery = discoveryText;
      saveState();
      return isNew;
    },
    setSoundEnabled(flag) { state.soundEnabled = Boolean(flag); saveState(); },
    setReducedMotion(mode) { state.reducedMotion = mode === 'reduce' ? 'reduce' : 'system'; saveState(); },
    resetAll() {
      state = createDefaultState();
      try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    }
  };

  window.HogwartsApp.State = State;

  /* ---------------- UI 提示与手册书签脉冲 ---------------- */
  let toastTimer = null;
  function showToast(msg) {
    const region = document.getElementById('toast-region');
    if (!region) return;
    region.innerHTML = `<div class="toast-item">${msg}</div>`;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { region.innerHTML = ''; }, 2800);
  }

  function pulseHandbook(toastMessage) {
    ['nav-handbook', 'hud-open-handbook'].forEach(function (id) {
      const btn = document.getElementById(id);
      if (btn) {
        btn.classList.remove('has-pulse');
        void btn.offsetWidth;
        btn.classList.add('has-pulse');
      }
    });
    if (toastMessage) showToast(toastMessage);
  }

  window.HogwartsApp.pulseHandbook = pulseHandbook;
  window.HogwartsApp.showToast = showToast;

  /* ---------------- 3D 场景流程控制 ---------------- */
  const INGREDIENT_COLORS = {
    birch_ash: '#d9e1e8',
    moondew: '#5ea2f2',
    glowmoss: '#f5c869',
    wormwood: '#7b567f',
    lake_gravel: '#4b5c69'
  };

  let subtitleTimer = null;
  function showProfessorSubtitle(text, durationMs, isReprimand) {
    const bar = document.getElementById('professor-subtitle-bar');
    const speakerEl = document.getElementById('professor-subtitle-speaker');
    const textEl = document.getElementById('professor-subtitle-text');
    if (!bar || !textEl) return;
    const cfg = window.HogwartsApp.PROFESSOR_CONFIG;
    if (speakerEl && cfg && cfg.name) speakerEl.textContent = cfg.name;
    textEl.textContent = '「' + text + '」';
    bar.classList.toggle('is-reprimand', Boolean(isReprimand));
    bar.hidden = false;
    if (subtitleTimer) clearTimeout(subtitleTimer);
    subtitleTimer = setTimeout(function () {
      bar.hidden = true;
    }, durationMs || 3800);
  }

  function hideProfessorSubtitle() {
    const bar = document.getElementById('professor-subtitle-bar');
    if (subtitleTimer) clearTimeout(subtitleTimer);
    if (bar) bar.hidden = true;
  }

  function show3DCorridor() {
    const Engine = window.HogwartsApp.Engine3D;
    if (!Engine || !Engine.isAvailable()) {
      openMapView('great_hall');
      return;
    }
    Engine.cancelPotionsScare();
    hideProfessorSubtitle();
    currentMode = '3d';
    last3DScene = 'corridor';
    State.markEntered();

    document.getElementById('landing-screen').hidden = true;
    document.getElementById('crossing-hud').hidden = true;
    document.getElementById('app-shell').hidden = true;
    document.getElementById('hud-3d').hidden = false;
    document.getElementById('corridor-controls-hint').hidden = false;
    document.getElementById('potions-explore-bar').hidden = true;
    document.getElementById('potions-3d-hud').hidden = true;
    document.getElementById('potions-recipe-panel').hidden = true;
    document.getElementById('corridor-inspect-card').hidden = true;
    document.getElementById('hud3d-location-name').textContent = '码头石阶与入口拱廊';

    Engine.setPaused(false);
    Engine.loadScene('corridor');
  }

  function show3DPotions(startInWorkbench) {
    const Engine = window.HogwartsApp.Engine3D;
    if (!Engine || !Engine.isAvailable()) {
      openMapView('potions');
      return;
    }
    hideProfessorSubtitle();
    currentMode = '3d';
    last3DScene = 'potions';
    State.markEntered();
    State.setLocation('potions');

    document.getElementById('landing-screen').hidden = true;
    document.getElementById('crossing-hud').hidden = true;
    document.getElementById('app-shell').hidden = true;
    document.getElementById('hud-3d').hidden = false;
    document.getElementById('corridor-controls-hint').hidden = false;
    document.getElementById('corridor-prompt-wrap').hidden = true;
    document.getElementById('corridor-inspect-card').hidden = true;
    document.getElementById('hud3d-location-name').textContent = '地下一层 · 魔药教室';

    Engine.setPaused(false);
    Engine.loadScene('potions').then(function () {
      const pot = Engine.scenes.potions;
      if (pot) {
        pot.resetEntryPosition();
        setPotionsCameraUI(startInWorkbench ? 'workbench' : 'explore');
        renderPotions3DIngredients();
        refreshPotions3DUI();
      }
    });
  }

  function setPotionsCameraUI(mode) {
    const Engine = window.HogwartsApp.Engine3D;
    const pot = Engine && Engine.scenes.potions;
    if (!pot) return;
    pot.setCameraMode(mode);
    const isBench = mode === 'workbench';
    document.getElementById('potions-explore-bar').hidden = isBench;
    document.getElementById('potions-3d-hud').hidden = !isBench;
    document.getElementById('corridor-controls-hint').hidden = isBench;
    document.getElementById('corridor-prompt-wrap').hidden = true;
    const recipePanel = document.getElementById('potions-recipe-panel');
    if (recipePanel) {
      recipePanel.hidden = false;
      if (!isBench) recipePanel.classList.remove('is-open');
    }
  }

  function renderPotions3DIngredients() {
    const grid = document.getElementById('potions-3d-ingredients');
    if (!grid) return;
    const P = window.HogwartsApp.DATA.POTION_DATA;
    grid.innerHTML = P.ingredients.map(function (ing, idx) {
      const color = INGREDIENT_COLORS[ing.id] || '#c8a157';
      return `
        <button type="button" class="ingredient-btn" draggable="true" data-3d-ing="${ing.id}">
          <span class="ingredient-title-row">
            <span class="color-dot" style="background:${color}"></span>
            <span>${idx + 1}. ${ing.name}</span>
          </span>
          <span class="ingredient-sub">${ing.sub}</span>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('[data-3d-ing]').forEach(function (btn) {
      const id = btn.getAttribute('data-3d-ing');
      btn.addEventListener('click', function () {
        handle3DPotionSelect(id);
      });
      btn.addEventListener('dragstart', function (e) {
        if (e.dataTransfer) e.dataTransfer.setData('text/plain', id);
      });
    });
  }

  function handle3DPotionSelect(ingId) {
    const Engine = window.HogwartsApp.Engine3D;
    const pot = Engine && Engine.scenes.potions;
    if (!pot) return;
    const res = pot.selectIngredient(ingId);
    if (res && res.blocked) return;
    const statusEl = document.getElementById('potions-3d-status');
    if (statusEl && res && res.message) {
      statusEl.textContent = res.message;
      statusEl.className = 'potions-3d-status';
    }
    refreshPotions3DUI();
  }

  function handle3DPotionPour() {
    const Engine = window.HogwartsApp.Engine3D;
    const pot = Engine && Engine.scenes.potions;
    if (!pot) return;
    const reducedMotion = document.body.classList.contains('reduced-motion') ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const res = pot.pourSelected({
      reducedMotion: reducedMotion,
      onScareComplete: function (retryPrompt) {
        const statusEl = document.getElementById('potions-3d-status');
        if (statusEl) {
          statusEl.textContent = retryPrompt || '本轮配药已清空，请重新查看配方。';
          statusEl.className = 'potions-3d-status is-error';
        }
        refreshPotions3DUI();
      }
    });

    if (!res || res.blocked) return;

    const statusEl = document.getElementById('potions-3d-status');
    if (statusEl && res.message) {
      statusEl.textContent = res.message;
      statusEl.className = 'potions-3d-status ' + (res.ok ? 'is-success' : 'is-error');
    }
    if (res.professorLine) {
      showProfessorSubtitle(res.professorLine, res.scareTriggered ? 2000 : 4200, Boolean(res.scareTriggered));
    }
    refreshPotions3DUI();
  }

  function handle3DInspectRunes() {
    const Engine = window.HogwartsApp.Engine3D;
    const pot = Engine && Engine.scenes.potions;
    if (!pot) return;
    if (pot.inspectRunes()) {
      const statusEl = document.getElementById('potions-3d-status');
      if (statusEl) {
        statusEl.textContent = window.HogwartsApp.DATA.POTION_DATA.clueText;
        statusEl.className = 'potions-3d-status is-success';
      }
      refreshPotions3DUI();
    }
  }

  function refreshPotions3DUI() {
    const Engine = window.HogwartsApp.Engine3D;
    const pot = Engine && Engine.scenes.potions;
    if (!pot) return;
    const info = pot.getBrewStatus();
    const pill = document.getElementById('potions-step-pill');
    if (pill) pill.textContent = '夜雾澄明剂 · 步骤 ' + Math.min(info.step, 3) + '/3';

    // 同步配方板已完成勾选
    document.querySelectorAll('#potions-recipe-steps li').forEach(function (li) {
      const idx = parseInt(li.getAttribute('data-recipe-step'), 10);
      const done = idx < info.step;
      li.classList.toggle('is-done', done);
      const chk = li.querySelector('.recipe-check');
      if (chk) chk.textContent = done ? '✓' : '○';
    });

    // 同步药瓶选中态与演出期间锁定
    document.querySelectorAll('[data-3d-ing]').forEach(function (btn) {
      const id = btn.getAttribute('data-3d-ing');
      btn.classList.toggle('is-selected', id === info.selectedId);
      btn.disabled = Boolean(info.scareActive || info.step >= 3);
    });

    const pourBtn = document.getElementById('btn-potions-pour');
    if (pourBtn) {
      pourBtn.disabled = Boolean(info.scareActive || !info.selectedId || info.step >= 3);
      pourBtn.hidden = info.step >= 3;
    }

    const replayBtn = document.getElementById('btn-potions-replay');
    if (replayBtn) {
      replayBtn.hidden = !(info.step >= 3);
    }

    const inspectBtn = document.getElementById('btn-inspect-runes');
    if (inspectBtn) {
      inspectBtn.hidden = !(info.runeReady && !info.runeInspected);
    }

    const nextGoalBtn = document.getElementById('btn-potions-next-goal');
    if (nextGoalBtn) {
      if (info.runeInspected || state.clues.potions) {
        nextGoalBtn.hidden = false;
        nextGoalBtn.textContent = state.clues.library ? '前往禁林入口' : '前往图书馆核对日志';
      } else {
        nextGoalBtn.hidden = true;
      }
    }
  }

  /* ---------------- 2D 地图视图与返回 3D 状态恢复 ---------------- */
  function openMapView(targetLocationId) {
    const Engine = window.HogwartsApp.Engine3D;
    if (Engine && Engine.isAvailable()) {
      if (Engine.activeSceneName === 'corridor') {
        Engine.saveCorridorSnapshot();
      }
      Engine.setPaused(true);
    }

    currentMode = 'map';
    State.markEntered();

    document.getElementById('landing-screen').hidden = true;
    document.getElementById('crossing-hud').hidden = true;
    document.getElementById('hud-3d').hidden = true;
    document.getElementById('app-shell').hidden = false;

    const returnBtn = document.getElementById('nav-return-3d');
    if (returnBtn) {
      returnBtn.hidden = !(Engine && Engine.isAvailable());
    }

    updateLocationPill();
    const locId = targetLocationId || state.currentLocation || 'great_hall';
    const loc = window.HogwartsApp.DATA.LOCATIONS[locId] || window.HogwartsApp.DATA.LOCATIONS.great_hall;
    window.HogwartsApp.Map.setZone(loc.zone);
    if (targetLocationId) {
      navigateToLocation(targetLocationId);
    }
  }

  function returnTo3DView() {
    if (last3DScene === 'potions') {
      show3DPotions(false);
    } else {
      show3DCorridor();
    }
  }

  function updateLocationPill() {
    const loc = window.HogwartsApp.DATA.LOCATIONS[state.currentLocation];
    const pill = document.getElementById('current-location-name');
    if (pill && loc) pill.textContent = loc.name;
  }

  function navigateToLocation(locId) {
    const DATA = window.HogwartsApp.DATA;
    const loc = DATA.LOCATIONS[locId];
    if (!loc) return;

    const prevLoc = state.currentLocation;
    State.setLocation(locId);
    updateLocationPill();

    window.HogwartsApp.Map.setSelectedLocation(locId);
    if (window.HogwartsApp.Map.zone !== loc.zone) {
      window.HogwartsApp.Map.setZone(loc.zone);
    }

    if (prevLoc !== locId) {
      window.HogwartsApp.Sound.playStep();
      window.HogwartsApp.Map.animateFootprints(prevLoc, locId);
    } else {
      window.HogwartsApp.Map.render();
    }

    openDrawer(locId);
  }

  function openDrawer(locId) {
    const DATA = window.HogwartsApp.DATA;
    const loc = DATA.LOCATIONS[locId];
    if (!loc) return;

    const drawer = document.getElementById('detail-drawer');
    const zoneTag = document.getElementById('drawer-zone-tag');
    const titleEl = document.getElementById('drawer-title');
    const bodyEl = document.getElementById('drawer-body');

    zoneTag.textContent = DATA.ZONES[loc.zone].label + ' · ' + loc.floorLabel;
    titleEl.textContent = loc.name;
    window.HogwartsApp.Experiences.renderLocationDetail(locId, bodyEl);

    // 若支持 3D，在魔药教室详情卡附加直接进入 3D 教室按钮
    if (locId === 'potions' && window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.isAvailable()) {
      const actWrap = bodyEl.querySelector('.detail-primary-actions');
      if (actWrap) {
        const btn3d = document.createElement('button');
        btn3d.type = 'button';
        btn3d.className = 'secondary-btn';
        btn3d.textContent = '进入 3D 魔药教室';
        btn3d.addEventListener('click', function () {
          closeDrawer();
          show3DPotions(false);
        });
        actWrap.appendChild(btn3d);
      }
    }

    drawer.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    drawer.scrollTop = 0;
  }

  function closeDrawer() {
    const drawer = document.getElementById('detail-drawer');
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    drawer.setAttribute('aria-hidden', 'true');
    window.HogwartsApp.Map.setSelectedLocation(null);
  }

  window.HogwartsApp.navigateToLocation = navigateToLocation;
  window.HogwartsApp.closeDrawer = closeDrawer;

  /* ---------------- 手册与设置模态弹层 ---------------- */
  function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    if (window.HogwartsApp.Engine3D) {
      window.HogwartsApp.Engine3D.cancelPotionsScare();
    }
    if (modalId === 'handbook-modal') {
      renderHandbook();
      ['nav-handbook', 'hud-open-handbook'].forEach(function (id) {
        const b = document.getElementById(id);
        if (b) b.classList.remove('has-pulse');
      });
    } else if (modalId === 'settings-modal') {
      syncSettingsUI();
    }
    el.hidden = false;
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.hidden = true;
    const confirmBox = document.getElementById('reset-confirm-box');
    if (confirmBox) confirmBox.hidden = true;
  }

  function renderHandbook() {
    const DATA = window.HogwartsApp.DATA;
    const container = document.getElementById('handbook-content');
    if (!container) return;

    const house = state.house ? DATA.HOUSES[state.house] : null;
    const houseBlock = house
      ? `
        <div class="house-banner house-${house.id}" style="text-align:left;">
          <div style="font-size:12px;color:var(--brass-300);">已分入学院</div>
          <h3 style="margin:2px 0 4px;">${house.name}</h3>
          <p style="margin:0;font-size:13px;color:var(--paper-200);">「${house.motto}」</p>
          ${state.sortingReasons.length ? `<ul class="reason-list">${state.sortingReasons.map((r) => `<li>${r}</li>`).join('')}</ul>` : ''}
        </div>
      `
      : `<p class="detail-desc">尚未完成分院仪式。可在城堡走廊推开「大礼堂正门」或在地图中前往大礼堂参加分院。</p>`;

    const allLocs = Object.values(DATA.LOCATIONS);
    const locChips = allLocs.map((loc) => {
      const visited = state.visitedLocations.includes(loc.id);
      return `<div class="handbook-chip ${visited ? 'is-done' : ''}">${visited ? '✓ ' : '○ '}${loc.name}</div>`;
    }).join('');

    const cluesList = [];
    if (state.clues.potions) cluesList.push(state.clueTexts.potions || DATA.POTION_DATA.clueText);
    if (state.clues.library) cluesList.push(state.clueTexts.library || DATA.LIBRARY_LOG.clueText);
    const cluesHtml = cluesList.length
      ? cluesList.map((txt) => `<div class="handbook-note">${txt}</div>`).join('')
      : `<p class="detail-desc">尚未收集到禁林相关线索。去「魔药教室」调配夜雾澄明剂并到「图书馆」查看旧巡查日志吧。</p>`;

    const obsNotes = state.observations.map((id) => state.observationNotes[id]).filter(Boolean);
    const obsHtml = obsNotes.length
      ? obsNotes.map((txt) => `<div class="handbook-note">${txt}</div>`).join('')
      : `<p class="detail-desc">尚未记录房间物件或植物观察。</p>`;

    const forestHtml = state.forestCompleted
      ? `<div class="handbook-note">${state.forestDiscovery || DATA.FOREST_STORY.discoveryNote}</div>`
      : `<p class="detail-desc">集齐魔药课与图书馆两条线索后，即可在户外「禁林入口」开启晚间支线「走失的提灯」。</p>`;

    container.innerHTML = `
      <section class="handbook-section"><h3>学院标记</h3>${houseBlock}</section>
      <section class="handbook-section"><h3>探索足迹（${state.visitedLocations.length}/${allLocs.length}）</h3><div class="handbook-grid">${locChips}</div></section>
      <section class="handbook-section"><h3>收集的线索（${cluesList.length}/2）</h3>${cluesHtml}</section>
      <section class="handbook-section"><h3>学院与温室观察记录</h3>${obsHtml}</section>
      <section class="handbook-section"><h3>禁林晚间支线</h3>${forestHtml}</section>
    `;
  }

  function syncPreferencesUI() {
    window.HogwartsApp.Sound.setEnabled(state.soundEnabled);
    document.body.classList.toggle('reduced-motion', state.reducedMotion === 'reduce');

    [['nav-sound-toggle', 'sound-icon'], ['hud-sound-toggle', 'hud-sound-icon']].forEach(function (pair) {
      const btn = document.getElementById(pair[0]);
      const icon = document.getElementById(pair[1]);
      if (btn && icon) {
        btn.setAttribute('aria-pressed', state.soundEnabled ? 'true' : 'false');
        btn.setAttribute('aria-label', state.soundEnabled ? '关闭声音' : '开启声音');
        icon.textContent = state.soundEnabled ? '🔊' : '🔇';
      }
    });
    syncSettingsUI();
  }

  function syncSettingsUI() {
    const soundBtn = document.getElementById('setting-sound-btn');
    if (soundBtn) {
      soundBtn.setAttribute('aria-checked', state.soundEnabled ? 'true' : 'false');
      soundBtn.textContent = state.soundEnabled ? '已开启' : '已关闭';
    }
    const motionBtn = document.getElementById('setting-motion-btn');
    if (motionBtn) {
      const reduced = state.reducedMotion === 'reduce';
      motionBtn.setAttribute('aria-checked', reduced ? 'true' : 'false');
      motionBtn.textContent = reduced ? '已开启' : '跟随系统';
    }
  }

  /* ---------------- 首屏拆蜡封与 10 秒渡湖流程 ---------------- */
  function setupLanding() {
    const backdrop = document.getElementById('landing-backdrop');
    backdrop.innerHTML = window.HogwartsApp.Scenes.renderLandingScene();

    const landing = document.getElementById('landing-screen');
    const wrapper = document.getElementById('envelope-wrapper');
    const sealBtn = document.getElementById('wax-seal-btn');
    const letterPaper = document.getElementById('letter-paper');
    const crossBtn = document.getElementById('btn-cross-lake');
    const skipBtn = document.getElementById('btn-skip-intro');
    const continueBtn = document.getElementById('btn-continue-journey');

    sealBtn.addEventListener('click', function () {
      wrapper.classList.add('is-open');
      sealBtn.setAttribute('aria-expanded', 'true');
      letterPaper.setAttribute('aria-hidden', 'false');
      window.HogwartsApp.Sound.playSeal();
      setTimeout(function () { crossBtn.focus(); }, 320);
    });

    crossBtn.addEventListener('click', function () {
      startBoatCrossing();
    });

    skipBtn.addEventListener('click', function () {
      if (window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.isAvailable()) {
        show3DCorridor();
      } else {
        openMapView();
      }
    });

    continueBtn.addEventListener('click', function () {
      if (window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.isAvailable()) {
        show3DCorridor();
      } else {
        openMapView();
      }
    });

    updateReturningBanner();
  }

  function startBoatCrossing() {
    const Engine = window.HogwartsApp.Engine3D;
    const landing = document.getElementById('landing-screen');
    const crossingHud = document.getElementById('crossing-hud');

    // 先让信封与信纸退出画面，再切到船头视角
    landing.classList.add('is-leaving');

    setTimeout(function () {
      landing.hidden = true;
      landing.classList.remove('is-leaving');

      if (!Engine || !Engine.isAvailable()) {
        const overlay = document.getElementById('lake-transition');
        if (overlay) {
          overlay.classList.add('is-visible');
          setTimeout(function () {
            overlay.classList.remove('is-visible');
            openMapView('great_hall');
          }, 760);
        } else {
          openMapView('great_hall');
        }
        return;
      }

      currentMode = 'crossing';
      crossingHud.hidden = false;
      Engine.setPaused(false);
      Engine.loadScene('lake').then(function () {
        if (Engine.scenes.lake) {
          Engine.scenes.lake.startCrossing(function () {
            if (currentMode === 'crossing') {
              show3DCorridor();
            }
          });
        }
      });
    }, 520);
  }

  function updateReturningBanner() {
    const banner = document.getElementById('returning-banner');
    const text = document.getElementById('returning-text');
    if (!banner || !text) return;

    if (state.hasEnteredSchool) {
      const DATA = window.HogwartsApp.DATA;
      const loc = DATA.LOCATIONS[state.currentLocation];
      const houseText = state.house ? ` · ${DATA.HOUSES[state.house].name}` : '';
      text.textContent = `上次停留在「${loc ? loc.name : '大礼堂'}」${houseText}（已探索 ${state.visitedLocations.length}/9）`;
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }
  }

  function returnToLanding() {
    closeModal('settings-modal');
    closeDrawer();
    currentMode = 'landing';

    document.getElementById('app-shell').hidden = true;
    document.getElementById('hud-3d').hidden = true;
    document.getElementById('crossing-hud').hidden = true;
    document.getElementById('landing-screen').hidden = false;

    const wrapper = document.getElementById('envelope-wrapper');
    wrapper.classList.remove('is-open');
    document.getElementById('wax-seal-btn').setAttribute('aria-expanded', 'false');
    document.getElementById('letter-paper').setAttribute('aria-hidden', 'true');
    updateReturningBanner();

    const Engine = window.HogwartsApp.Engine3D;
    if (Engine && Engine.isAvailable()) {
      Engine.setPaused(false);
      Engine.loadScene('lake').then(function () {
        if (Engine.scenes.lake) Engine.scenes.lake.resetLanding();
      });
    }
  }

  /* ---------------- 绑定全部交互事件 ---------------- */
  function bindShellEvents() {
    // 渡湖跳过镜头
    document.getElementById('btn-skip-crossing').addEventListener('click', function () {
      show3DCorridor();
    });

    // 3D 顶部 HUD 按钮
    document.getElementById('hud-open-map').addEventListener('click', function () {
      openMapView();
    });
    document.getElementById('hud-open-handbook').addEventListener('click', function () {
      openModal('handbook-modal');
    });
    document.getElementById('hud-open-settings').addEventListener('click', function () {
      openModal('settings-modal');
    });
    document.getElementById('hud-sound-toggle').addEventListener('click', function () {
      State.setSoundEnabled(!state.soundEnabled);
      syncPreferencesUI();
      if (state.soundEnabled) window.HogwartsApp.Sound.playPage();
    });

    // 走廊与魔药教室共用交互提示按钮与细节卡片关闭
    document.getElementById('btn-corridor-interact').addEventListener('click', function () {
      const Engine = window.HogwartsApp.Engine3D;
      if (!Engine) return;
      if (Engine.activeSceneName === 'potions' && Engine.potionsPrompt) {
        if (Engine.potionsPrompt.action === 'enter_workbench') setPotionsCameraUI('workbench');
        else if (Engine.potionsPrompt.action === 'exit_corridor') show3DCorridor();
      } else if (Engine.activeSceneName === 'corridor' && Engine.nearestInteractable) {
        Engine.triggerCorridorInteractable(Engine.nearestInteractable);
      }
    });
    document.getElementById('btn-close-inspect').addEventListener('click', function () {
      document.getElementById('corridor-inspect-card').hidden = true;
    });

    // 魔药教室 3D HUD 按钮
    document.getElementById('btn-potions-workbench').addEventListener('click', function () {
      setPotionsCameraUI('workbench');
    });
    document.getElementById('btn-potions-standup').addEventListener('click', function () {
      setPotionsCameraUI('explore');
    });
    document.getElementById('btn-potions-back-corridor').addEventListener('click', function () {
      show3DCorridor();
    });
    document.getElementById('btn-potions-exit-corridor').addEventListener('click', function () {
      show3DCorridor();
    });

    function toggleRecipePanel() {
      const panel = document.getElementById('potions-recipe-panel');
      if (!panel) return;
      panel.hidden = false;
      const open = panel.classList.toggle('is-open');
      const toggleBtn = document.getElementById('btn-toggle-recipe');
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    document.getElementById('btn-toggle-recipe').addEventListener('click', toggleRecipePanel);
    document.getElementById('btn-potions-explore-recipe').addEventListener('click', toggleRecipePanel);
    document.getElementById('btn-close-recipe').addEventListener('click', function () {
      const panel = document.getElementById('potions-recipe-panel');
      if (panel) panel.classList.remove('is-open');
      const toggleBtn = document.getElementById('btn-toggle-recipe');
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
    });

    document.getElementById('btn-potions-pour').addEventListener('click', handle3DPotionPour);
    document.getElementById('btn-inspect-runes').addEventListener('click', handle3DInspectRunes);
    document.getElementById('btn-potions-next-goal').addEventListener('click', function () {
      openMapView(state.clues.library ? 'forbidden_forest' : 'library');
    });

    function resetPotionsRound(msg) {
      const pot = window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.scenes.potions;
      if (pot) {
        pot.cancelScare();
        pot.resetBrewing();
        const statusEl = document.getElementById('potions-3d-status');
        if (statusEl) {
          statusEl.textContent = msg || '已清空坩埚，请对照配方重新选瓶并倒入。';
          statusEl.className = 'potions-3d-status';
        }
        refreshPotions3DUI();
      }
    }
    document.getElementById('btn-potions-3d-reset').addEventListener('click', function () {
      resetPotionsRound('已清空坩埚，请从第一步重新选瓶。');
    });
    document.getElementById('btn-potions-replay').addEventListener('click', function () {
      resetPotionsRound('已开启新一轮配药挑战，请对照配方选瓶并倒入。');
    });

    // 桌面端拖放药瓶到 3D 画布坩埚：视为选中并执行倒入
    const mount = document.getElementById('three-mount');
    mount.addEventListener('dragover', function (e) { e.preventDefault(); });
    mount.addEventListener('drop', function (e) {
      e.preventDefault();
      if (currentMode === '3d' && window.HogwartsApp.Engine3D.activeSceneName === 'potions') {
        const ingId = e.dataTransfer && e.dataTransfer.getData('text/plain');
        if (ingId) {
          handle3DPotionSelect(ingId);
          handle3DPotionPour();
        }
      }
    });

    // 2D 地图顶部按钮
    document.getElementById('nav-return-3d').addEventListener('click', returnTo3DView);
    document.getElementById('nav-map').addEventListener('click', function () {
      closeModal('handbook-modal');
      closeModal('settings-modal');
    });
    document.getElementById('nav-handbook').addEventListener('click', function () {
      closeModal('settings-modal');
      openModal('handbook-modal');
    });
    document.getElementById('nav-settings').addEventListener('click', function () {
      closeModal('handbook-modal');
      openModal('settings-modal');
    });
    document.getElementById('nav-sound-toggle').addEventListener('click', function () {
      State.setSoundEnabled(!state.soundEnabled);
      syncPreferencesUI();
      if (state.soundEnabled) window.HogwartsApp.Sound.playPage();
    });

    document.getElementById('btn-close-drawer').addEventListener('click', closeDrawer);
    document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () { closeModal(btn.getAttribute('data-close-modal')); });
    });
    ['handbook-modal', 'settings-modal'].forEach(function (id) {
      const backdrop = document.getElementById(id);
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) closeModal(id);
      });
    });

    // 设置项
    document.getElementById('setting-sound-btn').addEventListener('click', function () {
      State.setSoundEnabled(!state.soundEnabled);
      syncPreferencesUI();
      if (state.soundEnabled) window.HogwartsApp.Sound.playPage();
    });
    document.getElementById('setting-motion-btn').addEventListener('click', function () {
      State.setReducedMotion(state.reducedMotion === 'reduce' ? 'system' : 'reduce');
      syncPreferencesUI();
    });
    document.getElementById('btn-back-to-landing').addEventListener('click', returnToLanding);

    const resetConfirmBox = document.getElementById('reset-confirm-box');
    document.getElementById('btn-reset-progress').addEventListener('click', function () {
      resetConfirmBox.hidden = false;
    });
    document.getElementById('btn-cancel-reset').addEventListener('click', function () {
      resetConfirmBox.hidden = true;
    });
    document.getElementById('btn-confirm-reset').addEventListener('click', function () {
      State.resetAll();
      syncPreferencesUI();
      resetConfirmBox.hidden = true;
      closeModal('settings-modal');
      closeDrawer();
      window.HogwartsApp.Map.resetView();
      if (window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.scenes.potions) {
        window.HogwartsApp.Engine3D.scenes.potions.resetBrewing();
      }
      returnToLanding();
      showToast('已重置全部入学进度。');
    });

    // Esc 关闭当前弹层/细节卡片/抽屉
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!document.getElementById('handbook-modal').hidden) closeModal('handbook-modal');
      else if (!document.getElementById('settings-modal').hidden) closeModal('settings-modal');
      else if (!document.getElementById('corridor-inspect-card').hidden) document.getElementById('corridor-inspect-card').hidden = true;
      else closeDrawer();
    });
  }

  /* ---------------- 启动初始化 ---------------- */
  document.addEventListener('DOMContentLoaded', function () {
    window.HogwartsApp.Map.init({ onSelectLocation: navigateToLocation });
    setupLanding();
    bindShellEvents();
    syncPreferencesUI();

    const Engine = window.HogwartsApp.Engine3D;
    if (Engine && Engine.init({
      onCorridorPrompt: function (item, bubbleProx) {
        const wrap = document.getElementById('corridor-prompt-wrap');
        const btn = document.getElementById('btn-corridor-interact');
        const bHint = document.getElementById('bubble-audio-hint');
        if (bHint) bHint.hidden = !(bubbleProx > 0.35);
        if (item) {
          wrap.hidden = false;
          btn.textContent = item.label;
        } else {
          wrap.hidden = true;
        }
      },
      onInspectDetail: function (title, text) {
        const card = document.getElementById('corridor-inspect-card');
        document.getElementById('inspect-card-title').textContent = title;
        document.getElementById('inspect-card-text').textContent = text;
        card.hidden = false;
        window.HogwartsApp.Sound.playPage();
      },
      onCorridorAction: function (action) {
        window.HogwartsApp.Sound.playDoor();
        if (action === 'enter_potions') {
          show3DPotions(false);
        } else if (action === 'open_great_hall') {
          openMapView('great_hall');
        }
      },
      onEnterPotionsWorkbench: function () {
        setPotionsCameraUI('workbench');
      },
      onPotionsPrompt: function (item) {
        const wrap = document.getElementById('corridor-prompt-wrap');
        const btn = document.getElementById('btn-corridor-interact');
        if (item) {
          wrap.hidden = false;
          btn.textContent = item.label;
        } else {
          wrap.hidden = true;
        }
      },
      onPotionsAction: function (action) {
        if (action === 'enter_workbench') setPotionsCameraUI('workbench');
        else if (action === 'exit_corridor') show3DCorridor();
      },
      onProfessorLine: function (line, durationMs) {
        showProfessorSubtitle(line, durationMs || 4200, false);
      },
      onScareCancelled: function () {
        hideProfessorSubtitle();
        const statusEl = document.getElementById('potions-3d-status');
        if (statusEl) {
          statusEl.textContent = '演出已安全中止，控制已恢复，请重新对照配方选瓶。';
          statusEl.className = 'potions-3d-status';
        }
        refreshPotions3DUI();
      },
      onPotionSelectIngredient: handle3DPotionSelect,
      onPotionPour: handle3DPotionPour,
      onInspectCauldronRunes: handle3DInspectRunes
    })) {
      document.body.classList.add('has-webgl');
      Engine.loadScene('lake');
    }
  });
})();
