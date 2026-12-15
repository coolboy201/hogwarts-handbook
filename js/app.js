/* ============================================================
   js/app.js — 主控状态管理（兼容原存档）、3D 四场景调度、《雾里的蓝光》支线与画质设置
   ============================================================ */
(function () {
  const STORAGE_KEY = 'hogwarts_handbook_v1';
  window.HogwartsApp = window.HogwartsApp || {};

  function createDefaultGraphics() {
    return {
      exposure: 1.45,
      ambientBoost: 1.0,
      fov: 56,
      sensitivity: 1.0,
      shakeIntensity: 1.0,
      scareEnabled: true
    };
  }

  function createDefaultMistQuest() {
    return {
      briefed: false,
      hasPotion: false,
      logDeveloped: false,
      hasLoosePage: false,
      hasCrest: false,
      completed: false
    };
  }

  function createDefaultQuest13() {
    return {
      stage: 0, // 0..8
      choice: null, // 'reveal' | 'keep'
      hasCandleSpell: false,
      owlLetterRead: false,
      collectedItems: []
    };
  }

  function createDefaultChapter1() {
    return {
      labNoteSeen: false,
      loanRegisterRead: false,
      savedSeatRead: false,
      catalogNoteRead: false,
      aileenWalked: false,
      bookFound: false,
      steleExamined: false,
      hasRubbing: false,
      choice: null, // 'aileen' | 'will'
      aileenConfronted: false,
      completed: false
    };
  }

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
      mistQuest: createDefaultMistQuest(),
      chapter1: createDefaultChapter1(),
      quest13: createDefaultQuest13(),
      graphics: createDefaultGraphics(),
      soundEnabled: false,
      reducedMotion: 'system',
      quality: 'auto',
      touchHintDismissed: false
    };
  }

  let state = loadState();
  let last3DScene = 'corridor';
  let currentMode = 'landing'; // 'landing' | 'crossing' | '3d' | 'map'
  let patrolLogRevealInFlight = false;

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
        mistQuest: { ...createDefaultMistQuest(), ...(parsed.mistQuest || {}) },
        chapter1: { ...createDefaultChapter1(), ...(parsed.chapter1 || {}) },
        quest13: { ...createDefaultQuest13(), ...(parsed.quest13 || {}), collectedItems: Array.isArray(parsed.quest13 && parsed.quest13.collectedItems) ? parsed.quest13.collectedItems : [] },
        graphics: { ...createDefaultGraphics(), ...(parsed.graphics || {}) },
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
    update(mutator) {
      if (typeof mutator === 'function') {
        mutator(state);
        saveState();
      }
      return state;
    },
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
    updateMistQuest(patch) {
      state.mistQuest = { ...state.mistQuest, ...(patch || {}) };
      saveState();
      return state.mistQuest;
    },
    updateChapter1(patch) {
      state.chapter1 = { ...state.chapter1, ...(patch || {}) };
      saveState();
      updateQuestTracker();
      return state.chapter1;
    },
    updateGraphics(patch) {
      state.graphics = { ...state.graphics, ...(patch || {}) };
      saveState();
      if (window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.applyGraphicsSettings) {
        window.HogwartsApp.Engine3D.applyGraphicsSettings(state.graphics);
      }
      return state.graphics;
    },
    resetGraphics() {
      state.graphics = createDefaultGraphics();
      saveState();
      if (window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.applyGraphicsSettings) {
        window.HogwartsApp.Engine3D.applyGraphicsSettings(state.graphics);
      }
      return state.graphics;
    },
    setSoundEnabled(flag) { state.soundEnabled = Boolean(flag); saveState(); },
    setReducedMotion(mode) { state.reducedMotion = mode === 'reduce' ? 'reduce' : 'system'; saveState(); },
    setQuality(tier) {
      const allowed = ['auto', 'low', 'medium', 'high', 'ultra'];
      state.quality = allowed.includes(tier) ? tier : 'auto';
      saveState();
    },
    dismissTouchHint() { state.touchHintDismissed = true; saveState(); },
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
    toastTimer = setTimeout(function () { region.innerHTML = ''; }, 3000);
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

  /* ---------------- 主线与支线任务追踪 ---------------- */
  function getChapterObjective() {
    const ch = state.chapter1;
    if (ch.completed || ch.choice) {
      const recipient = ch.choice === 'aileen' ? '艾琳' : ch.choice === 'will' ? '维尔' : null;
      return {
        title: '第一章完成',
        hint: recipient ? '拓印已交给' + recipient + '。打开手册可回顾你的选择。' : '打开手册可回顾已收集的线索。',
        destinations: []
      };
    }
    if (ch.hasRubbing) return {
      title: '决定把拓印交给谁',
      hint: '艾琳在禁林石碑旁，维尔在 Allen 一楼的圆形咨询台。选择其中一人交付。',
      destinations: ['forbidden_forest', 'library'],
      libraryArea: 'allen',
      interaction: 'talk_will_allen'
    };
    if (ch.bookFound) return {
      title: '拓印林缘石碑',
      hint: '从禁林入口沿灯火走，留意小径左侧那块发蓝光的石碑。走近后查看背面的刻字。',
      destinations: ['forbidden_forest']
    };
    if (ch.catalogNoteRead) return {
      title: '找到缺页旧书',
      hint: '回 Suzzallo 三楼阅览室，沿长桌走到尽头，查看靠窗书架上的深红色旧书。',
      destinations: ['library'],
      libraryArea: 'reading',
      interaction: 'inspect_missing_book',
      inLibrary: '沿长桌走到尽头，查看靠窗书架上的深红色旧书，再翻看封底。'
    };
    if (ch.loanRegisterRead) return {
      title: '查看 Allen 的旧目录柜',
      hint: '从 Suzzallo 一楼楼梯厅穿过连廊，到 Allen 一楼找抽屉半开的深色木柜。',
      destinations: ['library'],
      libraryArea: 'allen',
      interaction: 'inspect_catalog_cabinet',
      inLibrary: '找靠西侧墙边的深色旧目录柜，查看半拉开的抽屉。'
    };
    if (ch.labNoteSeen || ch.savedSeatRead || ch.aileenWalked) return {
      title: '查阅抄写室的借阅册',
      hint: '前往 Suzzallo 三楼阅览室，找西侧墙边透出暖光的抄写室，翻看桌上的借阅册。',
      destinations: ['library'],
      libraryArea: 'reading',
      interaction: 'read_loan_register',
      inLibrary: '沿阅览室西侧走，找透出暖光的抄写室。借阅册摊开在门口的旧桌上。'
    };
    return {
      title: '查看魔药教室的旧实验单',
      hint: '去地下一层魔药教室，在操作台调制显影药水。留意桌角的旧实验单。',
      destinations: ['potions']
    };
  }

  window.HogwartsApp.getChapterObjective = getChapterObjective;

  function getChapterRouteHint(objective) {
    if (last3DScene !== 'library' || !objective.libraryArea) return objective.hint;
    const zone = window.HogwartsApp.Engine3D.lastZoneKey;
    if (objective.libraryArea === 'allen') {
      if (zone === 'library_allen_lobby') return objective.inLibrary ||
        '维尔在圆形咨询台旁。走近交谈，即可决定是否把拓印交给他。';
      if (zone === 'library_allen_arcade') return '沿拱廊找到 Allen 大厅的玻璃双门。';
      if (zone === 'library_suzzallo_hall_lower') return '穿过一楼楼梯厅，到远端走连廊前往 Allen。';
      if (zone === 'library_suzzallo_rr') return '从阅览室的橡木双门回到楼梯厅，再下到一楼去 Allen。';
      if (zone === 'library_suzzallo_hall_upper' || zone === 'library_suzzallo_hall_stairs') {
        return '沿折返楼梯下到一楼，再穿过楼梯厅远端的连廊。';
      }
      return '走上广场石阶，进 Suzzallo 正门，再从一楼楼梯厅远端的连廊去 Allen。';
    }
    if (zone === 'library_suzzallo_rr') return objective.inLibrary;
    if (zone === 'library_allen_lobby') return '从 Allen 大厅西侧连廊返回 Suzzallo，再上三楼。';
    if (zone === 'library_allen_arcade') return '进入 Allen 大厅，从西侧连廊返回 Suzzallo，再上三楼。';
    if (zone === 'library_suzzallo_hall_upper') return '靠近三楼的橡木双门，打开门进入阅览室。';
    if (zone === 'library_suzzallo_hall_stairs') return '从折返平台走任一侧楼梯上三楼，找阅览室的橡木双门。';
    if (zone === 'library_suzzallo_hall_lower') return '走中央大楼梯上折返平台，再走任一侧楼梯上三楼。';
    return '走上 Red Square 的石阶，从 Suzzallo 正门进入楼梯厅，再上三楼。';
  }

  function getCurrentQuestObjective() {
    const Q = window.HogwartsApp.DATA.MIST_QUEST_DATA.objectives;
    const mq = state.mistQuest;
    if (mq.completed) return Q.completed;
    if (mq.logDeveloped) return Q.return_or_tree;
    if (mq.hasPotion) return Q.go_cabin;
    if (mq.briefed) return Q.brew_potion;
    return '自由探索中 · 可随时前往魔药教室或林中小屋发现可选支线';
  }

  let devPanelOpen = false;
  let lastDevTickMs = 0;
  function updateDevPanelReadout(force) {
    if (!devPanelOpen) return;
    const now = Date.now();
    if (!force && now - lastDevTickMs < 240) return;
    lastDevTickMs = now;
    const Engine = window.HogwartsApp.Engine3D;
    if (!Engine || !Engine.getDevDiagnostics) return;
    const diag = Engine.getDevDiagnostics();
    const profEl = document.getElementById('dev-prof-status');
    const camEl = document.getElementById('dev-cam-status');
    const perfEl = document.getElementById('dev-perf-status');
    if (profEl) {
      profEl.textContent = diag.professor ? diag.professor.summary : '待进入魔药教室检测（默认使用 65×74 连续曲面雕塑教授骨架）';
    }
    if (camEl) {
      camEl.textContent = diag.cameraText;
    }
    if (perfEl) {
      const fpsVal = typeof diag.fps === 'number' && isFinite(diag.fps) ? diag.fps : 0;
      const dcVal = typeof diag.drawCalls === 'number' ? diag.drawCalls : 0;
      const triVal = typeof diag.triangles === 'number' ? diag.triangles : 0;
      perfEl.textContent = 'FPS: ' + fpsVal + ' | DC: ' + dcVal + ' | Tri: ' + triVal.toLocaleString();
    }
  }

  function setDevModeOpen(flag) {
    devPanelOpen = Boolean(flag);
    const panel = document.getElementById('dev-mode-panel');
    const btn = document.getElementById('hud-dev-toggle');
    if (panel) panel.hidden = !devPanelOpen;
    if (btn) btn.classList.toggle('is-active', devPanelOpen);
    if (devPanelOpen) {

      updateDevPanelReadout(true);
    }
  }

  function updatePointerLockUI(status) {
    const resumeBar = document.getElementById('pointer-lock-resume-bar');
    const statusText = document.getElementById('pointer-lock-status-text');
    const hintDesktop = document.getElementById('hud-hint-desktop');
    const showResume = Boolean(currentMode === '3d' && status && !status.isTouch && status.inExplore && !status.locked);
    if (resumeBar) resumeBar.hidden = !showResume;
    if (statusText && showResume) {
      statusText.textContent = status.rejected
        ? '当前浏览器未启用鼠标锁定 · 已自动切至空白处按住左键拖曳转视角'
        : '鼠标已释放 · 可点击界面，或在空白画面按住左键拖曳转视角';
    }
    if (hintDesktop && status && !status.isTouch) {
      hintDesktop.textContent = status.locked
        ? 'WASD 移动 · Shift 冲刺 · Space 跳跃 · 移动鼠标自由转视角（Esc 释放）· E 交互 · F3 开发'
        : 'WASD 移动 · Shift 冲刺 · Space 跳跃 · 空白处按住左键拖曳转视角（点「继续探索」锁定鼠标）· E 交互';
    }
  }

  let trackedQuest = 'main';
  let lastBearingCheck = 0;

  function updateGuideBearing() {
    const engine = window.HogwartsApp.Engine3D;
    const objective = getChapterObjective();
    const zone = objective.libraryArea === 'reading' ? 'library_suzzallo_rr' : 'library_allen_lobby';
    const library = engine?.activeSceneName === 'library' ? engine.scenes.library : null;
    const target = trackedQuest === 'main' && objective.interaction && engine?.lastZoneKey === zone
      ? library?.interactables.find(item => item.action === objective.interaction)
      : null;
    const el = document.getElementById('quest-bearing');
    el.hidden = !target;
    if (!target) return;

    const player = library.player;
    const dx = target.pos.x - player.pos.x;
    const dz = target.pos.z - player.pos.z;
    const delta = Math.atan2(-dx, -dz) - player.yaw;
    const angle = Math.atan2(Math.sin(delta), Math.cos(delta));
    const distance = Math.hypot(dx, dz);
    let direction = '前方';
    if (Math.abs(angle) > Math.PI * 0.78) direction = '身后';
    else if (Math.abs(angle) > Math.PI / 8) direction = angle > 0 ? '左侧' : '右侧';

    const message = distance <= target.radius && engine.libraryPrompt?.action === target.action
      ? '已到目标附近 · 可互动'
      : direction + ' · 约 ' + Math.max(1, Math.round(distance)) + ' 米';
    if (el.textContent !== message) el.textContent = message;
  }

  function updateQuestTracker() {
    const pill = document.getElementById('quest-tracker-pill');
    if (!pill) return;
    pill.hidden = currentMode !== '3d';
    if (pill.hidden) return;

    const chapter = getChapterObjective();
    const main = trackedQuest === 'main';
    const badge = document.getElementById('quest-tracker-name');
    const title = document.getElementById('quest-objective-title');
    const text = document.getElementById('quest-objective-text');
    const mapButtons = document.querySelectorAll('#quest-destinations button');
    const q13Mode = trackedQuest === 'quest13';
    const Q13 = window.HogwartsApp.DATA && window.HogwartsApp.DATA.QUEST_13_DATA;
    const q13State = State.get().quest13 || { stage: 0 };
    const objectiveTitle = main ? chapter.title : (q13Mode ? '大礼堂支线（步骤 ' + Math.min(8, q13State.stage) + '/8）' : '');
    const objectiveText = main
      ? getChapterRouteHint(chapter)
      : (q13Mode && Q13 ? (Q13.stages[Math.min(Q13.stages.length - 1, q13State.stage)] || Q13.stages[0]) : getCurrentQuestObjective());

    pill.dataset.quest = trackedQuest;
    badge.textContent = main ? '主线 · 闭馆前的最后一页' : (q13Mode ? '支线 · 第十三根熄灭的蜡烛' : '支线 · 雾里的蓝光');
    document.getElementById('btn-switch-quest').textContent = main ? '大礼堂支线' : (q13Mode ? '禁林支线' : '回主线');
    const changed = title.textContent !== objectiveTitle || text.textContent !== objectiveText;
    if (changed) {
      title.textContent = objectiveTitle;
      title.hidden = !objectiveTitle;
      text.textContent = objectiveText;
      pill.classList.remove('is-updated');
      void pill.offsetWidth;
      pill.classList.add('is-updated');
    }
    mapButtons.forEach(function (button, index) {
      const destination = main ? chapter.destinations[index] : null;
      button.hidden = !destination;
      button.dataset.destination = destination || '';
      if (destination) button.textContent = '地图 · ' + window.HogwartsApp.DATA.LOCATIONS[destination].name;
    });
    updateGuideBearing();
  }

  /* ---------------- 3D 场景流程控制 ---------------- */
  const INGREDIENT_COLORS = {
    silver_dew: '#cde8ff',
    grey_moss: '#64c48a',
    moon_salt: '#70b5ff',
    wormwood: '#a87ca0',
    lake_gravel: '#64748b'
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
    }, durationMs || 4200);
  }

  function hideProfessorSubtitle() {
    const bar = document.getElementById('professor-subtitle-bar');
    if (subtitleTimer) clearTimeout(subtitleTimer);
    if (bar) bar.hidden = true;
  }

  function isTouchControlDevice() {
    return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      ('ontouchstart' in window && window.innerWidth <= 1024);
  }

  function updateTouchRoamUI(isRoaming, allowJump) {
    const joyZone = document.getElementById('touch-joystick-zone');
    const jumpBtn = document.getElementById('btn-touch-jump');
    const touchHint = document.getElementById('roam-touch-hint');
    const showTouch = Boolean(isRoaming && isTouchControlDevice());
    if (joyZone) joyZone.hidden = !showTouch;
    if (jumpBtn) jumpBtn.hidden = !(showTouch && allowJump !== false);
    if (touchHint) touchHint.hidden = !(showTouch && !state.touchHintDismissed);
    if (!showTouch && window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.resetTouchInputs) {
      window.HogwartsApp.Engine3D.resetTouchInputs();
    }
  }

  function show3DCorridor(requestLock) {
    const Engine = window.HogwartsApp.Engine3D;
    if (!Engine || !Engine.isAvailable()) {
      openMapView('great_hall');
      return Promise.resolve(false);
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
    document.getElementById('corridor-prompt-wrap').hidden = true;
    document.getElementById('hud3d-location-name').textContent = '城堡码头 · 黑湖畔';
    updateTouchRoamUI(true, true);
    updateQuestTracker();

    Engine.setPaused(false);
    if (requestLock && Engine.requestPointerLock) {
      Engine.requestPointerLock();
    }
    return Engine.loadScene('corridor');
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
    updateQuestTracker();

    Engine.setPaused(false);
    Engine.loadScene('potions').then(function (loaded) {
      const pot = Engine.scenes.potions;
      if (loaded && pot) {
        State.setLocation('potions');
        document.getElementById('hud3d-location-name').textContent = '地下一层 · 魔药教室';
        pot.resetEntryPosition();
        if (Engine.applyGraphicsSettings) Engine.applyGraphicsSettings(state.graphics);
        setPotionsCameraUI(startInWorkbench ? 'workbench' : 'explore');
        renderPotions3DIngredients();
        refreshPotions3DUI();
      }
    });
  }

  function show3DForest() {
    const Engine = window.HogwartsApp.Engine3D;
    if (!Engine || !Engine.isAvailable()) {
      openMapView('forbidden_forest');
      return;
    }
    Engine.cancelPotionsScare();
    hideProfessorSubtitle();
    currentMode = '3d';
    last3DScene = 'forest';
    State.markEntered();
    State.setLocation('forbidden_forest');

    document.getElementById('landing-screen').hidden = true;
    document.getElementById('crossing-hud').hidden = true;
    document.getElementById('app-shell').hidden = true;
    document.getElementById('hud-3d').hidden = false;
    document.getElementById('corridor-controls-hint').hidden = false;
    document.getElementById('potions-explore-bar').hidden = true;
    document.getElementById('potions-3d-hud').hidden = true;
    document.getElementById('potions-recipe-panel').hidden = true;
    document.getElementById('corridor-inspect-card').hidden = true;
    document.getElementById('corridor-prompt-wrap').hidden = true;
    document.getElementById('hud3d-location-name').textContent = '户外北坡 · 禁林（雾里的蓝光）';
    updateTouchRoamUI(true, true);
    updateQuestTracker();

    Engine.setPaused(false);
    Engine.loadScene('forest').then(function () {
      const forest = Engine.scenes.forest;
      if (forest) {
        forest.resetEntryPosition();
      }
    });
  }

  function syncGreatHallState(ghScene) {
    if (!ghScene) return;
    const q13 = State.get().quest13 || createDefaultQuest13();
    if (q13.choice === 'reveal') {
      ghScene.setThirteenthState('silver_reveal');
      ghScene.setQuestAurora(true);
    } else if (q13.choice === 'keep') {
      ghScene.setThirteenthState('warm_restored');
      ghScene.setQuestAurora(true);
    } else {
      ghScene.setThirteenthState('anomalous');
      ghScene.setQuestAurora(false);
    }
    if (Array.isArray(q13.collectedItems) && ghScene.interactions) {
      q13.collectedItems.forEach(function (id) { ghScene.interactions.markCollected(id); });
    }
  }

  function show3DGreatHall(requestLock) {
    const Engine = window.HogwartsApp.Engine3D;
    if (!Engine || !Engine.isAvailable()) {
      openMapView('great_hall');
      return Promise.resolve(false);
    }
    Engine.cancelPotionsScare();
    hideProfessorSubtitle();
    currentMode = '3d';
    last3DScene = 'great_hall';
    State.markEntered();
    State.setLocation('great_hall');

    document.getElementById('landing-screen').hidden = true;
    document.getElementById('crossing-hud').hidden = true;
    document.getElementById('app-shell').hidden = true;
    document.getElementById('hud-3d').hidden = false;
    document.getElementById('corridor-controls-hint').hidden = false;
    document.getElementById('bubble-audio-hint').hidden = true;
    document.getElementById('potions-3d-hud').hidden = true;
    document.getElementById('potions-explore-bar').hidden = true;
    document.getElementById('potions-recipe-panel').hidden = true;
    document.getElementById('corridor-prompt-wrap').hidden = true;
    document.getElementById('corridor-inspect-card').hidden = true;
    document.getElementById('hud3d-location-name').textContent = '大礼堂 · 橡木主入口';
    updateTouchRoamUI(true, true);
    updateQuestTracker();

    Engine.setPaused(false);
    return Engine.loadScene('great_hall').then(function (ok) {
      if (ok && Engine.scenes.great_hall) {
        Engine.scenes.great_hall.resetEntryPosition();
        syncGreatHallState(Engine.scenes.great_hall);
        if (requestLock && !Engine.isTouchCapable()) Engine.requestPointerLock();
      }
      return ok;
    });
  }

  function returnToCorridorFromGreatHall() {
    const Engine = window.HogwartsApp.Engine3D;
    show3DCorridor(false).then(function (ok) {
      if (ok && Engine && Engine.scenes.corridor && Engine.scenes.corridor.setReturnPoint) {
        Engine.scenes.corridor.setReturnPoint('great_hall');
        State.setLocation('corridor');
        const locEl = document.getElementById('hud3d-location-name');
        if (locEl) locEl.textContent = '城堡主走廊 · 大礼堂门外';
      }
    });
  }

  function advanceQuest13(minStage, patch) {
    State.update(function (s) {
      if (!s.quest13) s.quest13 = createDefaultQuest13();
      if (typeof minStage === 'number' && s.quest13.stage < minStage) s.quest13.stage = minStage;
      if (patch) Object.assign(s.quest13, patch);
    });
    updateQuestTracker();
  }

  function handleGreatHallAction(item) {
    if (!item) return;
    const Engine = window.HogwartsApp.Engine3D;
    const gh = Engine && Engine.scenes.great_hall;
    const Q13 = window.HogwartsApp.DATA && window.HogwartsApp.DATA.QUEST_13_DATA;
    if (!gh) return;

    const act = item.action;
    if (act === 'gh_door_or_exit') {
      if (!gh.isMainDoorOpen()) {
        gh.setMainDoorOpen(true);
        if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playGrandGate();
        showToast('厚重的橡木大门缓缓向内敞开，再次按 E 即可步回城堡走廊。');
      } else {
        if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playGrandGate();
        returnToCorridorFromGreatHall();
      }
      return;
    }

    if (act === 'gh_sit_bench') {
      gh.sitOnBench(item.payload);
      showToast('已在' + (item.payload && item.payload.house ? item.payload.house : '学院长桌') + '落座，可自由环顾大礼堂（按 E 或移动键起身）。');
      return;
    }

    if (act === 'gh_stand_up') {
      gh.standUpFromBench();
      showToast('已起身离开长凳。');
      return;
    }

    if (act === 'gh_summon_feast') {
      gh.interactions.triggerFeastSummon(item.payload);
      showToast('金色星屑在银盘上闪耀，热气腾腾的魔法宴会佳肴凭空浮现！');
      return;
    }

    if (act === 'gh_toggle_candelabra') {
      const lit = gh.interactions.toggleCandelabra(item.payload);
      showToast(lit ? '魔杖轻点，黄铜烛台重新燃起暖金色火焰。' : '微风拂过，烛台火焰应声熄灭。');
      return;
    }

    if (act === 'gh_inspect_banner' && item.payload) {
      openChapter1Modal({
        title: item.payload.name + ' · 学院纹章旗帜',
        subtitle: '大礼堂学院历史',
        html: '<p>' + item.payload.motto + '</p><p style="margin-top:8px;">长桌上方悬挂的织锦旗帜已历经数百年烛火熏染，金线与徽记仍在微光中隐隐生辉。</p>',
        buttons: [{ label: '继续探索大礼堂', primary: true, onClick: closeChapter1Modal }]
      });
      return;
    }

    if (act === 'gh_inspect_lectern' && Q13) {
      openChapter1Modal({
        title: Q13.lecternNotice.title,
        subtitle: '大礼堂 · 教师席高台',
        html: Q13.lecternNotice.body.map(function (p) { return '<p style="margin-bottom:8px;">' + p + '</p>'; }).join(''),
        buttons: [{ label: '合上公告', primary: true, onClick: closeChapter1Modal }]
      });
      return;
    }

    if (act === 'gh_read_owl_letter' && Q13) {
      advanceQuest13(1, { owlLetterRead: true });
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playPage();
      openChapter1Modal({
        title: Q13.owlLetter.title,
        subtitle: '猫头鹰送信 · 支线线索',
        html: Q13.owlLetter.body.map(function (p) { return '<p style="margin-bottom:8px;">' + p + '</p>'; }).join(''),
        buttons: [{ label: '收好信件', primary: true, onClick: closeChapter1Modal }]
      });
      return;
    }

    if (act === 'gh_collect_item' && item.payload) {
      const col = item.payload;
      gh.interactions.markCollected(col.id);
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playRuneReveal();
      State.update(function (s) {
        if (!s.quest13) s.quest13 = createDefaultQuest13();
        if (!s.quest13.collectedItems.includes(col.id)) s.quest13.collectedItems.push(col.id);
      });
      pulseHandbook('收集隐藏物品：' + col.title);
      openChapter1Modal({
        title: col.title,
        subtitle: '大礼堂隐藏收集品',
        html: '<p>' + col.text + '</p>',
        buttons: [{ label: '收入入学手册', primary: true, onClick: closeChapter1Modal }]
      });
      return;
    }

    if (act === 'gh_inspect_13th_seat' && Q13) {
      const st = (State.get().quest13 || createDefaultQuest13()).stage;
      if (st < 2) {
        advanceQuest13(1);
        openChapter1Modal({
          title: '第十三根熄灭的蜡烛',
          subtitle: '支线 · 第十三根熄灭的蜡烛',
          html: '<p>你抬头望去——翡银学院长桌中段上方，一根略显苍白的漂浮蜡烛正反复颤动、熄灭，飘起一缕细长的冷色青烟。即便重新点亮，几秒后它仍会再度熄灭。</p><p style="margin-top:8px;color:#e7c47a;">旁边的艾琳似乎也在盯着这根蜡烛，不妨上前和她聊聊。</p>',
          buttons: [{ label: '记下异常', primary: true, onClick: closeChapter1Modal }]
        });
      } else {
        advanceQuest13(3);
        if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playRuneReveal();
        openChapter1Modal({
          title: '座位上的旧刻痕',
          subtitle: '支线 · 第十三根熄灭的蜡烛',
          html: '<p>' + Q13.carvedSeatText + '</p><p style="margin-top:8px;color:#e7c47a;">去礼堂北端的教师席高台附近找找看，或许还留着当年的旧宴会名单。</p>',
          buttons: [{ label: '前往教师席调查', primary: true, onClick: closeChapter1Modal }]
        });
      }
      return;
    }

    if (act === 'gh_inspect_old_roster' && Q13) {
      const q13 = State.get().quest13 || createDefaultQuest13();
      if (q13.stage < 3) {
        openChapter1Modal({
          title: '1998 年旧宴会名单',
          subtitle: '教师席西侧旧卷宗',
          html: '<p>' + Q13.rosterSurfaceText + '</p><p style="margin-top:8px;color:#e7c47a;">泛黄的名册上暂时看不出异常。请先去翡银学院长桌旁与艾琳交谈，并查探第十三根熄灭蜡烛下方的座位刻痕，再来核对这份名单。</p>',
          buttons: [{ label: '先去长桌调查', primary: true, onClick: closeChapter1Modal }]
        });
      } else if (q13.stage < 5) {
        advanceQuest13(4);
        openChapter1Modal({
          title: '1998 年旧宴会名单',
          subtitle: '教师席西侧线索',
          html: '<p>' + Q13.rosterSurfaceText + '</p>',
          buttons: [
            {
              label: '施展显形魔法',
              primary: true,
              onClick: function () {
                advanceQuest13(5);
                if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playRuneReveal();
                gh.interactions.spawnMagicBurst(gh.arch.rosterMesh.position);
                openChapter1Modal({
                  title: '旧宴会名单 · 显形文字',
                  subtitle: '支线 · 第十三根熄灭的蜡烛',
                  html: '<p style="color:#e7c47a;">' + Q13.rosterHiddenText + '</p>',
                  buttons: [{ label: '前往 Allen 图书馆核查旧档案', primary: true, onClick: closeChapter1Modal }]
                });
              }
            },
            { label: '稍后再试', primary: false, onClick: closeChapter1Modal }
          ]
        });
      } else {
        openChapter1Modal({
          title: '旧宴会名单 · 显形文字',
          subtitle: '支线 · 第十三根熄灭的蜡烛',
          html: '<p style="color:#e7c47a;">' + Q13.rosterHiddenText + '</p>',
          buttons: [{ label: '记住了', primary: true, onClick: closeChapter1Modal }]
        });
      }
      return;
    }

    if (act === 'gh_talk_aileen' && Q13) {
      const q13 = State.get().quest13 || createDefaultQuest13();
      if (q13.stage >= 8) {
        openChapter1Modal({
          title: '艾琳 · 大礼堂长桌旁',
          subtitle: '支线已完成 · 浮烛流光咒',
          html: '<p>「' + (q13.choice === 'reveal'
            ? '你看穹顶上的星辉，罗兰的名字终于回到了它该在的地方。想随时唤起满堂烛光共振的话，试试刚刚学会的『浮烛流光咒』吧。'
            : '有时安静的铭记比喧哗更长久。那盏暖金色的第十三根蜡烛，现在每晚都会稳稳亮着。') + '」</p>',
          buttons: [
            {
              label: '施放「浮烛流光咒」',
              primary: true,
              onClick: function () {
                closeChapter1Modal();
                gh.triggerCandleSpellBurst();
                if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playRuneReveal();
                showToast('你挥动魔杖施放「浮烛流光咒」，数百根漂浮蜡烛齐声上升、泛起金色波纹！');
              }
            },
            { label: '告别艾琳', primary: false, onClick: closeChapter1Modal }
          ]
        });
        return;
      }

      if (q13.stage >= 6) {
        // Final Reveal vs Keep Secret Choice!
        advanceQuest13(7);
        openChapter1Modal({
          title: '艾琳 · 揭开第十三根蜡烛的秘密',
          subtitle: '支线抉择 · 第十三根熄灭的蜡烛',
          html: '<p>你把 Allen 图书馆编号 GH-13 的档案原委告诉了艾琳。她沉默片刻，轻声问你：「罗兰当年特意嘱托不要惊动大家，但学院里已经没人记得他曾救下整座穹顶了……你决定怎么做？」</p>',
          buttons: [
            {
              label: '公开真相，为他正名',
              primary: true,
              onClick: function () {
                advanceQuest13(8, { choice: 'reveal', hasCandleSpell: true });
                syncGreatHallState(gh);
                gh.triggerCandleSpellBurst();
                if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playRuneReveal();
                pulseHandbook('完成支线《第十三根熄灭的蜡烛》· 习得「浮烛流光咒」');
                openChapter1Modal({
                  title: '真相重现 · 星火长明',
                  subtitle: '支线完成奖励已解锁',
                  html: '<p>' + Q13.choiceReveal + '</p><p style="margin-top:8px;color:#e7c47a;">已解锁：独特魔法「浮烛流光咒」、隐藏手册页面、艾琳新对话与大礼堂永久极光星辉。</p>',
                  buttons: [{ label: '收下奖励', primary: true, onClick: closeChapter1Modal }]
                });
              }
            },
            {
              label: '替他保留这份安静的秘密',
              primary: false,
              onClick: function () {
                advanceQuest13(8, { choice: 'keep', hasCandleSpell: true });
                syncGreatHallState(gh);
                gh.triggerCandleSpellBurst();
                if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playRuneReveal();
                pulseHandbook('完成支线《第十三根熄灭的蜡烛》· 习得「浮烛流光咒」');
                openChapter1Modal({
                  title: '守口如瓶 · 暖焰复燃',
                  subtitle: '支线完成奖励已解锁',
                  html: '<p>' + Q13.choiceKeep + '</p><p style="margin-top:8px;color:#e7c47a;">已解锁：独特魔法「浮烛流光咒」、隐藏手册页面、艾琳新对话与大礼堂永久暖辉。</p>',
                  buttons: [{ label: '收下奖励', primary: true, onClick: closeChapter1Modal }]
                });
              }
            }
          ]
        });
        return;
      }

      if (q13.stage < 2) {
        advanceQuest13(2);
        openChapter1Modal({
          title: '艾琳 · 翡银长桌旁',
          subtitle: '支线 · 第十三根熄灭的蜡烛',
          html: '<p>「你也注意到那根蜡烛了吗？每天晚宴开始后，它都会在同一时刻熄灭，重新点燃也会很快灭掉。我核对过老照片——它悬停的位置，正好对应多年前一位从学院记录中消失的学生坐过的空位。」</p><p style="margin-top:8px;color:#e7c47a;">「你可以先弯腰看看那个座位边缘有没有留下刻痕。」</p>',
          buttons: [{ label: '我去查探座位刻痕', primary: true, onClick: closeChapter1Modal }]
        });
      } else {
        openChapter1Modal({
          title: '艾琳 · 翡银长桌旁',
          subtitle: '支线 · 第十三根熄灭的蜡烛',
          html: '<p>「' + (Q13.stages[Math.min(Q13.stages.length - 1, q13.stage)]) + '」</p>',
          buttons: [{ label: '好的，我这就去', primary: true, onClick: closeChapter1Modal }]
        });
      }
    }
  }

  function show3DLibrary(requestLock, resumePosition) {
    const Engine = window.HogwartsApp.Engine3D;
    if (!Engine || !Engine.isAvailable()) {
      openMapView('library');
      return Promise.resolve(false);
    }
    Engine.cancelPotionsScare();
    hideProfessorSubtitle();
    currentMode = '3d';
    last3DScene = 'library';
    State.markEntered();
    State.setLocation('library');

    document.getElementById('landing-screen').hidden = true;
    document.getElementById('crossing-hud').hidden = true;
    document.getElementById('app-shell').hidden = true;
    document.getElementById('hud-3d').hidden = false;
    document.getElementById('corridor-controls-hint').hidden = false;
    document.getElementById('potions-explore-bar').hidden = true;
    document.getElementById('potions-3d-hud').hidden = true;
    document.getElementById('potions-recipe-panel').hidden = true;
    document.getElementById('corridor-inspect-card').hidden = true;
    document.getElementById('corridor-prompt-wrap').hidden = true;
    const resume = resumePosition && Engine.activeSceneName === 'library';
    if (!resume) {
      document.getElementById('hud3d-location-name').textContent = 'Red Square · Suzzallo 正立面';
      Engine.lastZoneKey = null;
    }
    updateTouchRoamUI(true, true);
    updateQuestTracker();

    Engine.setPaused(false);
    const ready = resume ? Promise.resolve(true) : Engine.loadScene('library');
    return ready.then(function (ok) {
      if (ok && requestLock && Engine.requestPointerLock) {
        Engine.requestPointerLock();
      }
      return ok;
    });
  }

  function returnToCorridorFromLibrary() {
    const Engine = window.HogwartsApp.Engine3D;
    if (!Engine) return;
    Engine.corridorSnapshot = null;
    show3DCorridor(false).then(function (ok) {
      if (ok && Engine.scenes.corridor && Engine.scenes.corridor.setReturnPoint) {
        Engine.scenes.corridor.setReturnPoint('library');
        document.getElementById('hud3d-location-name').textContent = '城堡入口主走廊';
        showToast('已离开图书馆，回到城堡主走廊。');
      }
    });
  }

  function openLibraryLogModal() {
    const modal = document.getElementById('library-log-modal');
    const excerptEl = document.getElementById('library-log-excerpt');
    const marginBox = document.getElementById('library-log-margin-box');
    const marginTitle = document.getElementById('library-log-margin-title');
    const marginDetail = document.getElementById('library-log-margin-detail');
    const revealBtn = document.getElementById('btn-library-reveal-margin');
    const logData = window.HogwartsApp.DATA && window.HogwartsApp.DATA.LIBRARY_LOG;
    if (!modal || !excerptEl || !logData) return;

    const Engine = window.HogwartsApp.Engine3D;
    if (Engine) {
      if (Engine.exitPointerLock) Engine.exitPointerLock();
      Engine.setPaused(true);
    }
    updateTouchRoamUI(false, false);

    excerptEl.textContent = logData.excerpt;
    if (marginTitle) marginTitle.textContent = logData.marginTitle;
    if (marginDetail) marginDetail.textContent = logData.marginDetail;
    const alreadyFound = Boolean(state.clues && state.clues.library);
    if (marginBox) marginBox.hidden = !alreadyFound;
    if (revealBtn) revealBtn.hidden = alreadyFound;

    modal.hidden = false;
    if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playPage();
  }

  function closeLibraryLogModal() {
    const modal = document.getElementById('library-log-modal');
    if (modal) modal.hidden = true;
    const Engine = window.HogwartsApp.Engine3D;
    if (currentMode === '3d' && Engine && Engine.activeSceneName === 'library') {
      Engine.setPaused(false);
      updateTouchRoamUI(true, true);
    }
  }

  function formatTomorrowDateCN() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  function openChapter1Modal(cfg) {
    const modal = document.getElementById('chapter1-modal');
    const titleEl = document.getElementById('chapter1-modal-title');
    const subEl = document.getElementById('chapter1-modal-subtitle');
    const bodyEl = document.getElementById('chapter1-modal-body');
    const actionsEl = document.getElementById('chapter1-modal-actions');
    if (!modal || !titleEl || !bodyEl || !actionsEl) return;

    const Engine = window.HogwartsApp.Engine3D;
    if (Engine && currentMode === '3d') {
      if (Engine.exitPointerLock) Engine.exitPointerLock();
      Engine.setPaused(true);
      const active = Engine.scenes[Engine.activeSceneName];
      const head = cfg.actor && active?.scene.getObjectByName(cfg.actor)?.userData.head;
      if (head) {
        head.userData.animateFace(Engine.elapsed, 0, true, cfg.expression ?? 0.4);
        Engine.renderer.render(active.scene, Engine.camera);
      }
    }
    updateTouchRoamUI(false, false);

    titleEl.textContent = cfg.title || '线索记录';
    if (subEl) subEl.textContent = cfg.subtitle || '第一章 · 闭馆前的最后一页';
    bodyEl.innerHTML = cfg.html || '';
    actionsEl.innerHTML = '';

    const buttons = Array.isArray(cfg.buttons) && cfg.buttons.length
      ? cfg.buttons
      : [{ label: '合上继续探索', primary: false, onClick: closeChapter1Modal }];

    buttons.forEach(function (b) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = b.primary ? 'brass-btn' : 'secondary-btn';
      btn.textContent = b.label;
      btn.addEventListener('click', function () {
        if (typeof b.onClick === 'function') b.onClick();
      });
      actionsEl.appendChild(btn);
    });

    modal.hidden = false;
    if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playPage();
  }

  function closeChapter1Modal() {
    const modal = document.getElementById('chapter1-modal');
    if (modal) modal.hidden = true;
    const Engine = window.HogwartsApp.Engine3D;
    if (currentMode === '3d' && Engine) {
      Engine.setPaused(false);
      const isPotionsBench = Engine.activeSceneName === 'potions' && Engine.scenes.potions && Engine.scenes.potions.getCameraMode() === 'workbench';
      updateTouchRoamUI(!isPotionsBench, true);
    }
  }

  function commitChapter1Choice(who) {
    const C1 = window.HogwartsApp.DATA.CHAPTER1_DATA;
    State.updateChapter1({ choice: who, completed: true });
    if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playChime();
    if (who === 'aileen') {
      pulseHandbook('第一章完成：已将石碑拓印交给艾琳。');
      openChapter1Modal({
        title: C1.choiceAileenTitle,
        subtitle: '第一章 · 闭馆前的最后一页（已记入手册）',
        html: '<p>' + C1.choiceAileenBody + '</p>',
        buttons: [{ label: '继续自由探索', primary: true, onClick: closeChapter1Modal }]
      });
    } else {
      pulseHandbook('第一章完成：已将石碑拓印交给维尔，获得旧档案室权限。');
      openChapter1Modal({
        title: C1.choiceWillTitle,
        subtitle: '第一章 · 闭馆前的最后一页（已记入手册）',
        html: '<p>' + C1.choiceWillBody + '</p>',
        buttons: [{ label: '继续自由探索', primary: true, onClick: closeChapter1Modal }]
      });
    }
  }

  function triggerPotionsChapter1Note(fromPerfect) {
    if (state.chapter1 && state.chapter1.labNoteSeen) return;
    const C1 = window.HogwartsApp.DATA && window.HogwartsApp.DATA.CHAPTER1_DATA;
    if (!C1) return;
    State.updateChapter1({ labNoteSeen: true });
    const pot = window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.scenes.potions;
    if (pot && pot.markLabNoteSplashed) pot.markLabNoteSplashed();
    pulseHandbook('旧实验单显出一行字：「' + C1.labNoteLine + '」');
    openChapter1Modal({
      title: '魔药课旧实验单 · 浮现的字迹',
      subtitle: '第一章 · 闭馆前的最后一页',
      html: '<p>' + (fromPerfect ? C1.labNoteFromPerfect : C1.labNoteFromWrong) + '</p><p style="margin-top:10px;color:#e7c47a;"><strong>「' + C1.labNoteLine + '」</strong></p>',
      buttons: [{ label: '记入手册 · 继续配药或探索', primary: true, onClick: closeChapter1Modal }]
    });
  }

  function handleLibraryAction(action) {
    const Engine = window.HogwartsApp.Engine3D;
    const lib = Engine && Engine.scenes.library;
    const C1 = window.HogwartsApp.DATA && window.HogwartsApp.DATA.CHAPTER1_DATA;
    if (!lib) return;

    if (action === 'inspect_allen_q13_archive') {
      const Q13 = window.HogwartsApp.DATA && window.HogwartsApp.DATA.QUEST_13_DATA;
      if (Q13) {
        const q13 = State.get().quest13 || createDefaultQuest13();
        if (q13.stage < 5) {
          openChapter1Modal({
            title: 'Allen 旧档案柜 · 封存卷宗',
            subtitle: '支线 · 第十三根熄灭的蜡烛',
            html: '<p>档案柜中封存着数十年的学院建筑与宴会卷宗，没有明确线索无从调阅。</p><p style="margin-top:8px;color:#e7c47a;">请先返回大礼堂，对教师席西侧的旧宴会名单施展显形魔法，再前来核查对应的旧档案。</p>',
            buttons: [{ label: '先回大礼堂调查', primary: true, onClick: closeChapter1Modal }]
          });
          return;
        }
        advanceQuest13(6);
        if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playPage();
        openChapter1Modal({
          title: 'Allen 旧档案柜 · 编号 GH-13',
          subtitle: '支线 · 第十三根熄灭的蜡烛',
          html: '<p>' + Q13.allenArchiveText + '</p><p style="margin-top:8px;color:#e7c47a;">' + (q13.stage >= 8 ? '你重温了这份编号 GH-13 的旧档案记录。' : '现在可以返回大礼堂，把真相告诉艾琳并作出最终决定。') + '</p>',
          buttons: [{ label: '收好档案记录', primary: true, onClick: closeChapter1Modal }]
        });
      }
      return;
    }

    if (action === 'exit_to_corridor') {
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playDoor();
      returnToCorridorFromLibrary();
      return;
    }

    if (action === 'read_library_log') {
      openLibraryLogModal();
      return;
    }

    if (action === 'read_loan_register' && C1) {
      const isNew = !state.chapter1.loanRegisterRead;
      State.updateChapter1({ loanRegisterRead: true });
      if (isNew) pulseHandbook('抄写室借阅册线索已记入手册：借阅人克拉拉，归还地点 Allen 旧目录柜。');
      const rowsHtml = C1.loanRegisterOrdinary.map(function (line, idx) {
        if (idx === 2) {
          return '<p style="border-left:3px solid #d6aa55;padding-left:10px;color:#f5dfaa;"><strong>' + line + '</strong></p>';
        }
        return '<p style="opacity:0.85;">' + line + '</p>';
      }).join('');
      openChapter1Modal({
        title: C1.loanRegisterTitle,
        subtitle: 'Suzzallo 三楼阅览室 · 抄写室',
        html: rowsHtml + '<div class="library-margin-reveal" style="margin-top:12px;"><strong>页边手写批注（艾琳的字迹）</strong><p>「' + C1.loanRegisterMargin + '」</p></div>'
      });
      return;
    }

    if (action === 'read_saved_seat' && C1) {
      const isNew = !state.chapter1.savedSeatRead;
      State.updateChapter1({ savedSeatRead: true });
      if (isNew) pulseHandbook('已在长桌远端读到艾琳的留座便条。');
      openChapter1Modal({
        title: C1.savedSeatTitle,
        subtitle: 'Suzzallo 三楼阅览室 · 长桌尽头',
        html: '<p style="font-size:16px;color:#f5dfaa;">「' + C1.savedSeatNote + '」</p><p style="margin-top:10px;opacity:0.85;">便条压在一本摊开的旧草稿下，旁边留着一个空位。</p>'
      });
      return;
    }

    if (action === 'talk_aileen_library' && C1) {
      if (state.chapter1.choice === 'will') {
        State.updateChapter1({ aileenConfronted: true });
        showProfessorSubtitle('艾琳：' + C1.aileenConfrontLine, 5600, false);
        openChapter1Modal({
          title: '同学艾琳 · 三楼阅览室',
          actor: 'NPC_Aileen', expression: 0.85,
          subtitle: '选择后果 · 维尔线',
          html: '<p>「' + C1.aileenConfrontLine + '」</p><p style="margin-top:10px;opacity:0.85;">她把怀里的旧笔记抱得更紧了些，一时没有再往你这边靠。</p>'
        });
        return;
      }
      const bodyText = state.chapter1.bookFound
        ? '<p>「' + C1.aileenAfterBookLine + '」</p>'
        : '<p>「' + C1.aileenIntroLine + '」</p><p style="margin-top:10px;">「' + C1.aileenWalkLine + '」</p>';
      openChapter1Modal({
        title: '同学艾琳 · 并肩走过阅览室',
        actor: 'NPC_Aileen', expression: 0.42,
        subtitle: 'Suzzallo 三楼阅览室',
        html: bodyText,
        buttons: [{ label: '跟她一起顺着长桌走一段', primary: true, onClick: function () {
          lib.startAileenWalk();
          State.updateChapter1({ aileenWalked: true });
          closeChapter1Modal();
        } }]
      });
      return;
    }

    if (action === 'inspect_catalog_cabinet' && C1) {
      const isNew = !state.chapter1.catalogNoteRead;
      State.updateChapter1({ catalogNoteRead: true });
      if (isNew) pulseHandbook('在 Allen 旧目录柜抽屉里找到了艾琳留下的便条。');
      openChapter1Modal({
        title: C1.catalogCabinetTitle,
        subtitle: 'Allen Library North · 旧目录柜',
        html: '<p style="opacity:0.85;">木柜顶面留着一道刚被人用手肘擦开的清晰灰痕，中排抽屉微微拉开，里面折着一张纸条：</p><p style="margin-top:12px;font-size:15px;color:#f5dfaa;border-left:3px solid #d6aa55;padding-left:10px;"><strong>「' + C1.catalogCabinetNote + '」</strong></p>'
      });
      return;
    }

    if (action === 'inspect_missing_book' && C1) {
      const isNew = !state.chapter1.bookFound;
      State.updateChapter1({ bookFound: true });
      if (isNew) {
        if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playRuneReveal();
        pulseHandbook('从缺页书封底夹层取得「禁林石碑地图」！可前往禁林入口林缘空地查看石碑。');
      }
      openChapter1Modal({
        title: C1.missingBookTitle,
        subtitle: 'Suzzallo 三楼阅览室 · 靠窗书架',
        html: '<p>' + C1.missingBookBody + '</p><div class="library-margin-reveal" style="margin-top:12px;"><strong>封底夹层地图</strong><p>' + C1.missingBookMapNote + '</p></div>'
      });
      return;
    }

    if (action === 'talk_will_allen' && C1) {
      const ch1 = state.chapter1;
      if (ch1.choice === 'will') {
        openChapter1Modal({
          title: '图书管理员维尔 · 圆形咨询台',
          actor: 'NPC_Will', expression: 0.53,
          subtitle: 'Allen Library North · 导览台与渡鸦群',
          html: '<p>「' + C1.willAfterChoiceLine + '」</p>'
        });
        return;
      }
      const btns = [];
      if (ch1.hasRubbing && !ch1.choice) {
        btns.push({
          label: '把林缘石碑拓印交给维尔',
          primary: true,
          onClick: function () { commitChapter1Choice('will'); }
        });
      }
      btns.push({ label: '暂且告辞，继续逛大厅', primary: false, onClick: closeChapter1Modal });
      openChapter1Modal({
        title: '图书管理员维尔 · 圆形咨询台',
        actor: 'NPC_Will', expression: 0.53,
        subtitle: 'Allen Library North · 公共大厅',
        html: '<p>「' + C1.willIntroLine + '」</p><p style="margin-top:10px;">「' + C1.willAskClueLine + '」</p><p style="margin-top:10px;opacity:0.78;font-size:13px;">抬头可见通高挑空中的四十只深蓝渡鸦雕塑群，穿行其中可直通东侧采光拱廊与 Suzzallo 连廊。</p>',
        buttons: btns
      });
      return;
    }

    if (action === 'inspect_bhutan_book') {
      if (Engine.exitPointerLock) Engine.exitPointerLock();
      const card = document.getElementById('corridor-inspect-card');
      document.getElementById('inspect-card-title').textContent = '三楼楼梯厅 · 「不丹巨书」展柜';
      document.getElementById('inspect-card-text').textContent = '玻璃展柜内陈列着重达百余磅的超大开本摄影集《Bhutan: A Visual Odyssey Across the Last Himalayan Kingdom》，是 Suzzallo 三楼宏伟楼梯厅的标志性馆藏。';
      card.hidden = false;
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playPage();
      return;
    }

    const trans = lib.performTransition && lib.performTransition(action);
    if (trans) {
      Engine.libraryPrompt = null;
      document.getElementById('corridor-prompt-wrap').hidden = true;
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playDoor();
      const locEl = document.getElementById('hud3d-location-name');
      if (locEl && trans.label) locEl.textContent = trans.label;
      showToast('已进入：' + trans.label);
    }
  }

  function setPotionsCameraUI(mode) {
    const Engine = window.HogwartsApp.Engine3D;
    const pot = Engine && Engine.scenes.potions;
    if (!pot) return;
    pot.setCameraMode(mode);
    refreshPotions3DUI();
    const isBench = mode === 'workbench';
    if (isBench && Engine.exitPointerLock) {
      Engine.exitPointerLock();
    } else if (Engine.notifyInputState) {
      Engine.notifyInputState();
    }
    document.getElementById('potions-explore-bar').hidden = isBench;
    document.getElementById('potions-3d-hud').hidden = !isBench;
    document.getElementById('corridor-controls-hint').hidden = isBench;
    document.getElementById('corridor-prompt-wrap').hidden = true;
    updateTouchRoamUI(!isBench, true);
    const recipePanel = document.getElementById('potions-recipe-panel');
    if (recipePanel) {
      recipePanel.hidden = false;
      if (!isBench) recipePanel.classList.remove('is-open');
    }
  }

  function handleTalkProfessor() {
    const Q = window.HogwartsApp.DATA.MIST_QUEST_DATA;
    const mq = state.mistQuest;
    if (mq.logDeveloped && !mq.completed) {
      let line = Q.turnInLines.base;
      if (mq.hasLoosePage && mq.hasCrest) line = Q.turnInLines.withBoth;
      else if (mq.hasCrest) line = Q.turnInLines.withCrest;
      else if (mq.hasLoosePage) line = Q.turnInLines.withPage;

      State.updateMistQuest({ completed: true });
      showProfessorSubtitle(line, 5200, false);
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playChime();
      pulseHandbook('支线《雾里的蓝光》已完成！巡林记录已归档，你可继续自由探索。');
      updateQuestTracker();
      return;
    }

    if (mq.completed) {
      showProfessorSubtitle('巡林簿的事已经了结。若还想练习显影药水，操作台留着给你。', 4200, false);
      return;
    }

    if (!mq.briefed) {
      State.updateMistQuest({ briefed: true });
      updateQuestTracker();
    }
    showProfessorSubtitle(Q.briefLine, 5200, false);
  }

  function handleForestAction(action) {
    const Engine = window.HogwartsApp.Engine3D;
    const forest = Engine && Engine.scenes.forest;
    const C1 = window.HogwartsApp.DATA && window.HogwartsApp.DATA.CHAPTER1_DATA;
    if (!forest) return;

    if (action === 'exit_to_castle') {
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playStep();
      show3DCorridor();
    } else if (action === 'inspect_forest_stele' && C1) {
      const tomorrowStr = formatTomorrowDateCN();
      const isNew = !state.chapter1.hasRubbing;
      State.updateChapter1({ steleExamined: true, hasRubbing: true });
      if (isNew) {
        if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playRuneReveal();
        pulseHandbook('已拓印林缘石碑背面刻字：「克拉拉 · ' + tomorrowStr + '」。可交给艾琳或维尔。');
      }
      openChapter1Modal({
        title: C1.steleTitle,
        subtitle: '禁林入口 · 林缘空地',
        html: '<p>' + C1.steleFront + '</p><div class="library-margin-reveal" style="margin-top:12px;"><strong>石碑背面新刻（已拓印）</strong><p>刻痕极新，沾着未干的林间苔屑：<strong>「克拉拉 · ' + tomorrowStr + '」</strong>——竟是明天的日期。</p></div>',
        buttons: [{ label: '收起拓印', primary: true, onClick: closeChapter1Modal }]
      });
    } else if (action === 'talk_aileen_forest' && C1) {
      const ch1 = state.chapter1;
      if (ch1.choice === 'will') {
        State.updateChapter1({ aileenConfronted: true });
        openChapter1Modal({
          title: '石碑旁的艾琳',
          actor: 'NPC_Aileen', expression: 0.65,
          subtitle: '选择后果 · 维尔线',
          html: '<p>「' + C1.aileenConfrontLine + '」</p>'
        });
        return;
      }
      if (ch1.choice === 'aileen') {
        openChapter1Modal({
          title: '石碑旁的艾琳',
          actor: 'NPC_Aileen', expression: 0.65,
          subtitle: '第一章 · 已约定同行',
          html: '<p>「' + C1.choiceAileenBody + '」</p>'
        });
        return;
      }
      const btns = [];
      if (ch1.hasRubbing) {
        btns.push({
          label: '把石碑拓印交给艾琳',
          primary: true,
          onClick: function () { commitChapter1Choice('aileen'); }
        });
      }
      btns.push({ label: ch1.hasRubbing ? '先收着（也可带回 Allen 咨询台交给维尔）' : '去看看石碑背面', primary: false, onClick: closeChapter1Modal });
      openChapter1Modal({
        title: '林缘石碑旁的艾琳',
        actor: 'NPC_Aileen', expression: 0.68,
        subtitle: '第一章 · 闭馆前的最后一页',
        html: ch1.hasRubbing
          ? '<p>「你拓下来了？……上面果然是姐姐的名字，而且写的是明天的日期。把拓印给我吧，我带你去她最后记笔记的地方。」</p>'
          : '<p>「石碑就在旁边。绕到背面摸一摸——我总觉得那里刻着不该出现的东西。」</p>',
        buttons: btns
      });
    } else if (action === 'pickup_loose_page') {
      if (state.mistQuest.hasLoosePage) return;
      State.updateMistQuest({ hasLoosePage: true });
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playPage();
      pulseHandbook('捡到了「脱落的巡林记录」，已夹入入学手册。');
      updateQuestTracker();
    } else if (action === 'pickup_crest') {
      if (state.mistQuest.hasCrest) return;
      State.updateMistQuest({ hasCrest: true });
      if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playChime();
      pulseHandbook('在空心树下的蓝光里找到了「巡林徽记」！');
      updateQuestTracker();
    } else if (action === 'toggle_cabin_door') {
      const opened = forest.toggleDoor();
      showToast(opened ? '推开了林中小屋的湿木门。' : '掩上了小屋木门。');
    } else if (action === 'light_cabin_lantern') {
      if (forest.lightLantern()) {
        showToast('点亮了桌上的提灯，暖光照亮了受潮的巡林簿与窗外雾色。');
      }
    } else if (action === 'inspect_patrol_log') {
      openPatrolLogModal();
    }
  }

  function openPatrolLogModal() {
    const modal = document.getElementById('patrol-log-modal');
    const paper = document.getElementById('patrol-log-paper');
    const hint = document.getElementById('patrol-log-hint');
    const linesWrap = document.getElementById('patrol-log-lines');
    const readableCard = document.getElementById('patrol-readable-card');
    const useBtn = document.getElementById('btn-use-developing-potion');
    if (!modal || !paper || !hint || !linesWrap || !useBtn) return;


    const mq = state.mistQuest;
    paper.classList.remove('is-soaking');
    const lineEls = linesWrap.querySelectorAll('.reveal-line');

    if (mq.logDeveloped) {
      hint.hidden = true;
      linesWrap.hidden = false;
      lineEls.forEach(function (el) { el.classList.add('is-visible'); });
      if (readableCard) readableCard.hidden = false;
      useBtn.hidden = true;
    } else {
      hint.hidden = false;
      linesWrap.hidden = true;
      lineEls.forEach(function (el) { el.classList.remove('is-visible'); });
      if (readableCard) readableCard.hidden = true;
      if (mq.hasPotion) {
        hint.textContent = '【十月廿二 · 巡林记录】「雾起后沿提灯主路过短木桥，小屋窗灯已熄；空心老树东侧灌木有风动，未见异兽。」——纸页下半部被林间湿气浸糊，可用「显影药水」还原隐藏字迹。';
        useBtn.hidden = false;
        useBtn.disabled = false;
      } else {
        hint.textContent = '【十月廿二 · 巡林记录】「雾起后沿提灯主路过短木桥，林间空地风声渐歇。点亮桌灯即可在返程岔口望见窗光定位，切忌夜里偏离提灯主路。」（纸页下角受潮模糊，若在魔药教室配成「显影药水」可再回来显影余文。）';
        useBtn.hidden = true;
      }
    }

    modal.hidden = false;
    if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playPage();
  }

  function triggerDevelopPatrolLog() {
    if (patrolLogRevealInFlight || state.mistQuest.logDeveloped || !state.mistQuest.hasPotion) return;
    patrolLogRevealInFlight = true;

    const paper = document.getElementById('patrol-log-paper');
    const hint = document.getElementById('patrol-log-hint');
    const linesWrap = document.getElementById('patrol-log-lines');
    const readableCard = document.getElementById('patrol-readable-card');
    const useBtn = document.getElementById('btn-use-developing-potion');
    if (!paper || !linesWrap || !useBtn) {
      patrolLogRevealInFlight = false;
      return;
    }

    useBtn.disabled = true;
    paper.classList.add('is-soaking');
    if (window.HogwartsApp.Sound && window.HogwartsApp.Sound.playPaperWet) {
      window.HogwartsApp.Sound.playPaperWet();
    }

    const reduced = document.body.classList.contains('reduced-motion');
    const baseDelay = reduced ? 120 : 520;
    const stepGap = reduced ? 120 : 560;

    setTimeout(function () {
      if (hint) hint.hidden = true;
      linesWrap.hidden = false;
      const lineEls = linesWrap.querySelectorAll('.reveal-line');
      lineEls.forEach(function (el, idx) {
        setTimeout(function () {
          el.classList.add('is-visible');
        }, idx * stepGap);
      });

      setTimeout(function () {
        State.updateMistQuest({ logDeveloped: true });
        useBtn.hidden = true;
        if (readableCard) readableCard.hidden = false;
        patrolLogRevealInFlight = false;
        if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playRuneReveal();
        pulseHandbook('巡林簿显影成功：「蓝光停在空心树下。这里埋着最后一枚巡林徽记。」');
        updateQuestTracker();
      }, lineEls.length * stepGap + 150);
    }, baseDelay);
  }

  function renderPotions3DIngredients() {
    const grid = document.getElementById('potions-3d-ingredients');
    if (!grid) return;
    const Q = window.HogwartsApp.DATA.MIST_QUEST_DATA;
    grid.innerHTML = Q.ingredients.map(function (ing, idx) {
      const color = INGREDIENT_COLORS[ing.id] || ing.color || '#c8a157';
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
      scareEnabled: state.graphics.scareEnabled,
      shakeIntensity: state.graphics.shakeIntensity,
      onSpeechStart: function (line, durationMs) {
        showProfessorSubtitle(line, durationMs || 3200, true);
      },
      onSpeechEnd: hideProfessorSubtitle,
      onReactionComplete: function () {
        if (Engine.activeSceneName === 'potions' && pot.getCameraMode() === 'workbench') {
          triggerPotionsChapter1Note(false);
        }
      }
    });

    if (!res || res.blocked) return;

    if (res.potionCrafted) {
      const wasNew = !state.mistQuest.hasPotion;
      State.updateMistQuest({ briefed: true, hasPotion: true });
      if (wasNew) {
        pulseHandbook('已配成「显影药水」！任务更新：前往林中小屋。');
      }
      updateQuestTracker();
      if (!state.chapter1.labNoteSeen) {
        setTimeout(function () {
          if (Engine.activeSceneName === 'potions' && pot.getCameraMode() === 'workbench' && !Engine.paused) {
            triggerPotionsChapter1Note(true);
          }
        }, 650);
      }
    }

    const statusEl = document.getElementById('potions-3d-status');
    if (statusEl && res.message) {
      statusEl.textContent = res.message;
      statusEl.className = 'potions-3d-status ' + (res.ok ? 'is-success' : 'is-error');
    }
    if (res.professorLine && !res.scareTriggered) {
      showProfessorSubtitle(res.professorLine, 4200, Boolean(res.repeatHint));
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
    if (pill) pill.textContent = '显影药水 · 步骤 ' + Math.min(info.step, 3) + '/3';

    document.querySelectorAll('#potions-recipe-steps li').forEach(function (li) {
      const idx = parseInt(li.getAttribute('data-recipe-step'), 10);
      const done = idx < info.step;
      li.classList.toggle('is-done', done);
      const chk = li.querySelector('.recipe-check');
      if (chk) chk.textContent = done ? '✓' : '○';
    });

    document.querySelectorAll('[data-3d-ing]').forEach(function (btn) {
      const id = btn.getAttribute('data-3d-ing');
      btn.classList.toggle('is-selected', id === info.selectedId);
      btn.disabled = Boolean(info.step >= 3);
    });

    const pourBtn = document.getElementById('btn-potions-pour');
    if (pourBtn) {
      pourBtn.disabled = Boolean(!info.selectedId || info.step >= 3);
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
      if (state.mistQuest.hasPotion || info.step >= 3) {
        nextGoalBtn.hidden = false;
        nextGoalBtn.textContent = state.mistQuest.logDeveloped ? '返回禁林自由探索' : '前往禁林林中小屋';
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
    updateTouchRoamUI(false, false);

    currentMode = 'map';
    updateQuestTracker();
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
    } else if (last3DScene === 'forest') {
      show3DForest();
    } else if (last3DScene === 'library') {
      show3DLibrary(false, true);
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

    const isBuilt3D = locId === 'potions' || locId === 'forbidden_forest' || locId === 'library';
    zoneTag.textContent = DATA.ZONES[loc.zone].label + ' · ' + loc.floorLabel;
    titleEl.textContent = loc.name;
    window.HogwartsApp.Experiences.renderLocationDetail(locId, bodyEl);

    const badge = document.createElement('div');
    badge.className = 'map-open-badge ' + (isBuilt3D ? 'is-3d' : 'is-2d');
    badge.textContent = isBuilt3D ? '✓ 3D 实景已开放 · 可直接传送或步行抵达' : '2D 羊皮纸区域（3D 场景待建）';
    bodyEl.insertBefore(badge, bodyEl.firstChild);

    const chapterObjective = getChapterObjective();
    if (chapterObjective.destinations.includes(locId)) {
      const guide = document.createElement('p');
      guide.className = 'map-chapter-guide';
      guide.textContent = '主线 · ' + chapterObjective.title + '。' + chapterObjective.hint;
      badge.after(guide);
    }

    if (window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.isAvailable()) {
      const actWrap = bodyEl.querySelector('.detail-primary-actions');
      if (actWrap && locId === 'potions') {
        const btn3d = document.createElement('button');
        btn3d.type = 'button';
        btn3d.className = 'brass-btn';
        btn3d.textContent = '快速前往 3D 魔药教室';
        btn3d.addEventListener('click', function () {
          closeDrawer();
          show3DPotions(false);
        });
        actWrap.appendChild(btn3d);
      } else if (actWrap && locId === 'library') {
        const btnLib3d = document.createElement('button');
        btnLib3d.type = 'button';
        btnLib3d.className = 'brass-btn';
        btnLib3d.textContent = '快速步入 3D 图书馆（Suzzallo & Allen）';
        btnLib3d.addEventListener('click', function () {
          closeDrawer();
          show3DLibrary(false);
        });
        actWrap.appendChild(btnLib3d);
      } else if (actWrap && locId === 'forbidden_forest') {
        const btnForest3d = document.createElement('button');
        btnForest3d.type = 'button';
        btnForest3d.className = 'brass-btn';
        btnForest3d.textContent = '快速步入 3D 禁林（自由探索）';
        btnForest3d.addEventListener('click', function () {
          closeDrawer();
          show3DForest();
        });
        actWrap.appendChild(btnForest3d);
      } else if (actWrap && locId === 'great_hall') {
        const btnGH3d = document.createElement('button');
        btnGH3d.type = 'button';
        btnGH3d.className = 'brass-btn';
        btnGH3d.textContent = '步入 3D 大礼堂（自由漫游）';
        btnGH3d.addEventListener('click', function () {
          closeDrawer();
          show3DGreatHall(false);
        });
        actWrap.appendChild(btnGH3d);
        const btnCorridor3d = document.createElement('button');
        btnCorridor3d.type = 'button';
        btnCorridor3d.className = 'secondary-btn';
        btnCorridor3d.textContent = '回到 3D 城堡大门与走廊';
        btnCorridor3d.addEventListener('click', function () {
          closeDrawer();
          show3DCorridor(true);
        });
        actWrap.appendChild(btnCorridor3d);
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
    const Q = DATA.MIST_QUEST_DATA;
    const mq = state.mistQuest;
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

    const mistItems = [];
    if (mq.hasPotion) mistItems.push('✓ 已配制「显影药水」');
    if (mq.logDeveloped) mistItems.push('✓ 巡林簿显影：「' + Q.logClueShort + '」');
    if (mq.hasLoosePage) mistItems.push('✓ ' + Q.loosePageText);
    if (mq.hasCrest) mistItems.push('✓ ' + Q.crestText);
    const mistQuestHtml = `
      <div class="handbook-note"><strong>当前目标：</strong>${getCurrentQuestObjective()}</div>
      ${mistItems.map((txt) => `<div class="handbook-note">${txt}</div>`).join('')}
    `;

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
      : `<p class="detail-desc">尚未收集到旧档案线索。可在「魔药教室」观察锅底秘文并到「图书馆」查看旧巡查日志。</p>`;

    const obsNotes = state.observations.map((id) => state.observationNotes[id]).filter(Boolean);
    const obsHtml = obsNotes.length
      ? obsNotes.map((txt) => `<div class="handbook-note">${txt}</div>`).join('')
      : `<p class="detail-desc">尚未记录房间物件或植物观察。</p>`;

    const forestHtml = state.forestCompleted
      ? `<div class="handbook-note">${state.forestDiscovery || DATA.FOREST_STORY.discoveryNote}</div>`
      : `<p class="detail-desc">集齐魔药课与图书馆两条线索后，即可在户外「禁林入口」开启晚间支线「走失的提灯」。</p>`;

    const ch1 = state.chapter1 || createDefaultChapter1();
    const ch1Notes = [];
    if (ch1.labNoteSeen) ch1Notes.push('✓ 魔药课旧实验单：「闭馆前，去找少了一页的书。」');
    if (ch1.savedSeatRead) ch1Notes.push('✓ 阅览室留座便条：「等他拍完桌子再来。我知道你会看到那行字。」');
    if (ch1.loanRegisterRead) ch1Notes.push('✓ 抄写室借阅册：「借阅人：克拉拉。归还地点：Allen 旧目录柜。」（批注：这一行是我姐姐的字。）');
    if (ch1.catalogNoteRead) ch1Notes.push('✓ Allen 旧目录柜便条：「我把那本缺了一页的书放回阅览室了，在长桌尽头靠窗的书架上。翻开前，先看看封底。——艾琳」');
    if (ch1.bookFound) ch1Notes.push('✓ 缺页旧书封底夹层地图：指向禁林入口林缘石碑。');
    if (ch1.hasRubbing) ch1Notes.push('✓ 已取得林缘石碑背面拓印（克拉拉与明天的日期）。');
    if (ch1.choice === 'aileen') ch1Notes.push('★ 结局选择：已将拓印交给艾琳，约定同去寻迹并暂对维尔保密。');
    if (ch1.choice === 'will') ch1Notes.push('★ 结局选择：已将拓印交给维尔，获得旧档案室查阅权限。');
    const ch1Html = ch1Notes.length
      ? ch1Notes.map((txt) => `<div class="handbook-note">${txt}</div>`).join('')
      : `<p class="detail-desc">尚未触发第一章线索。可在魔药教室配药，或直接前往 Suzzallo 与 Allen 图书馆自由探索。</p>`;

    container.innerHTML = `
      <section class="handbook-section"><h3>第一章 · 闭馆前的最后一页</h3>${ch1Html}</section>
      <section class="handbook-section"><h3>原创支线 · 雾里的蓝光</h3>${mistQuestHtml}</section>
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
    const qualityBtn = document.getElementById('setting-quality-btn');
    if (qualityBtn) {
      const labels = { auto: '自动', low: '低（流畅）', medium: '中（均衡）', high: '高（精细）', ultra: '极高' };
      qualityBtn.textContent = labels[state.quality] || '自动';
    }

    const g = state.graphics || createDefaultGraphics();
    const setVal = function (id, v) {
      const el = document.getElementById(id);
      if (el) el.value = String(v);
    };
    setVal('setting-exposure', g.exposure);
    setVal('setting-ambient', g.ambientBoost);
    setVal('setting-fov', g.fov);
    setVal('setting-sensitivity', g.sensitivity);
    setVal('setting-shake', g.shakeIntensity);

    const scareBtn = document.getElementById('setting-scare-btn');
    if (scareBtn) {
      scareBtn.setAttribute('aria-checked', g.scareEnabled ? 'true' : 'false');
      scareBtn.classList.toggle('is-on', Boolean(g.scareEnabled));
      scareBtn.textContent = g.scareEnabled ? '已开启' : '已关闭';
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
    const directExploreBtn = document.getElementById('btn-direct-explore');
    const continueBtn = document.getElementById('btn-continue-journey');

    function enterDirectFreeExplore() {
      window.HogwartsApp.Sound.unlockFromGesture();
      if (window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.isAvailable()) {
        show3DCorridor(true);
      } else {
        openMapView();
      }
    }

    sealBtn.addEventListener('click', function () {
      window.HogwartsApp.Sound.unlockFromGesture();
      wrapper.classList.add('is-open');
      sealBtn.setAttribute('aria-expanded', 'true');
      letterPaper.setAttribute('aria-hidden', 'false');
      window.HogwartsApp.Sound.playSeal();
      setTimeout(function () { crossBtn.focus(); }, 320);
    });

    crossBtn.addEventListener('click', function () {
      window.HogwartsApp.Sound.unlockFromGesture();
      startBoatCrossing();
    });

    skipBtn.addEventListener('click', enterDirectFreeExplore);
    if (directExploreBtn) directExploreBtn.addEventListener('click', enterDirectFreeExplore);
    continueBtn.addEventListener('click', enterDirectFreeExplore);

    updateReturningBanner();
  }

  function startBoatCrossing() {
    const Engine = window.HogwartsApp.Engine3D;
    const landing = document.getElementById('landing-screen');
    const crossingHud = document.getElementById('crossing-hud');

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
    closeModal('patrol-log-modal');
    closeLibraryLogModal();
    closeDrawer();
    currentMode = 'landing';
    updateQuestTracker();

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
    document.getElementById('btn-skip-crossing').addEventListener('click', function () {
      show3DCorridor(true);
    });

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

    const resumeLockBtn = document.getElementById('btn-resume-pointer-lock');
    if (resumeLockBtn) {
      resumeLockBtn.addEventListener('click', function () {
        if (window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.requestPointerLock) {
          window.HogwartsApp.Engine3D.requestPointerLock();
        }
      });
    }

    const toggleQuestBtn = document.getElementById('btn-toggle-quest-tracker');
    if (toggleQuestBtn) {
      toggleQuestBtn.addEventListener('click', function () {
        const pill = document.getElementById('quest-tracker-pill');
        if (!pill) return;
        const collapsed = pill.classList.toggle('is-collapsed');
        document.getElementById('quest-tracker-details').hidden = collapsed;
        toggleQuestBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        toggleQuestBtn.textContent = collapsed ? '展开' : '收起';
      });
    }

    document.getElementById('btn-switch-quest').addEventListener('click', function () {
      trackedQuest = trackedQuest === 'main' ? 'quest13' : (trackedQuest === 'quest13' ? 'side' : 'main');
      updateQuestTracker();
    });
    document.querySelectorAll('#quest-destinations button').forEach(function (button) {
      button.addEventListener('click', function () {
        const destination = button.dataset.destination;
        if (destination) openMapView(destination);
      });
    });

    const devToggleBtn = document.getElementById('hud-dev-toggle');
    if (devToggleBtn) { devToggleBtn.addEventListener('click', function () { setDevModeOpen(!devPanelOpen); }); }
    const devCloseBtn = document.getElementById('btn-dev-close');
    if (devCloseBtn) { devCloseBtn.addEventListener('click', function () { setDevModeOpen(false); }); }
    const devColBtn = document.getElementById('btn-dev-colliders');
    if (devColBtn) {
      devColBtn.addEventListener('click', function () {
        const Engine = window.HogwartsApp.Engine3D;
        if (!Engine || !Engine.setDevCollidersVisible) return;
        const on = Engine.setDevCollidersVisible(!Engine.devCollidersVisible);
        devColBtn.textContent = '碰撞体线框：' + (on ? '开' : '关');
        showToast(on ? '已开启碰撞体线框可视化（红=阻挡，黄=关闭门扇，绿=门洞通行）。' : '已关闭碰撞体线框。');
      });
    }
    function jumpExteriorPreset(preset) {
      const Engine = window.HogwartsApp.Engine3D;
      if (!Engine) return;
      const apply = function () {
        Engine.setExteriorCameraPreset(preset);
        updateDevPanelReadout(true);
      };
      if (Engine.activeSceneName !== 'corridor') {
        show3DCorridor(false).then(apply);
      } else {
        apply();
      }
    }
    [['btn-cam-free', 'free'], ['btn-cam-dock', 'dock'], ['btn-cam-bridge', 'bridge'], ['btn-cam-gate', 'gate'], ['btn-cam-distant', 'distant']].forEach(function (pair) {
      const b = document.getElementById(pair[0]);
      if (b) b.addEventListener('click', function () {
        if (pair[1] === 'free' && window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.activeSceneName === 'library') {
          window.HogwartsApp.Engine3D.setLibraryCameraPreset('free');
          updateDevPanelReadout(true);
          return;
        }
        if (pair[1] === 'free' && window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.activeSceneName === 'great_hall') {
          window.HogwartsApp.Engine3D.setGreatHallCameraPreset('free');
          updateDevPanelReadout(true);
          return;
        }
        jumpExteriorPreset(pair[1]);
      });
    });

    function jumpLibraryPreset(preset) {
      const Engine = window.HogwartsApp.Engine3D;
      if (!Engine) return;
      const apply = function () {
        if (Engine.setLibraryCameraPreset) Engine.setLibraryCameraPreset(preset);
        updateDevPanelReadout(true);
      };
      if (Engine.activeSceneName !== 'library') {
        show3DLibrary(false).then(apply);
      } else {
        apply();
      }
    }
    [['btn-cam-lib-facade', 'facade'], ['btn-cam-lib-rr', 'reading_room'], ['btn-cam-lib-desk', 'reading_desk'], ['btn-cam-lib-allen', 'allen_lobby'], ['btn-cam-lib-door1f', 'door_1f_inside'], ['btn-cam-lib-door3f', 'door_3f_rr'], ['btn-cam-lib-aileen', 'aileen_face'], ['btn-cam-lib-will', 'will_face']].forEach(function (pair) {
      const b = document.getElementById(pair[0]);
      if (b) b.addEventListener('click', function () { jumpLibraryPreset(pair[1]); });
    });

    // 手机端独立跳跃键

    function jumpGreatHallPreset(preset) {
      const Engine = window.HogwartsApp.Engine3D;
      if (!Engine) return;
      const apply = function () {
        if (preset === 'door_outside' && Engine.scenes.great_hall) Engine.scenes.great_hall.setMainDoorOpen(false);
        if (preset === 'door_first_view' && Engine.scenes.great_hall) Engine.scenes.great_hall.setMainDoorOpen(true);
        Engine.setGreatHallCameraPreset(preset);
        updateDevPanelReadout(true);
      };
      if (Engine.activeSceneName !== 'great_hall') {
        show3DGreatHall(false).then(apply);
      } else {
        apply();
      }
    }
    [
      ['btn-cam-gh-door-out', 'door_outside'],
      ['btn-cam-gh-door-in', 'door_first_view'],
      ['btn-cam-gh-aisle', 'central_aisle'],
      ['btn-cam-gh-table', 'house_table'],
      ['btn-cam-gh-feast', 'feast_closeup'],
      ['btn-cam-gh-dais', 'staff_dais'],
      ['btn-cam-gh-sky', 'magic_ceiling'],
      ['btn-cam-gh-candles', 'candles_closeup'],
      ['btn-cam-gh-glass', 'stained_glass'],
      ['btn-cam-gh-npc', 'npc_closeup'],
      ['btn-cam-gh-floor', 'floor_closeup'],
      ['btn-cam-gh-aerial', 'aerial_overview']
    ].forEach(function (pair) {
      const b = document.getElementById(pair[0]);
      if (b) b.addEventListener('click', function () { jumpGreatHallPreset(pair[1]); });
    });
    document.querySelectorAll('[data-gh-weather]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const w = btn.getAttribute('data-gh-weather');
        const Engine = window.HogwartsApp.Engine3D;
        if (Engine && Engine.scenes.great_hall && Engine.scenes.great_hall.setWeather) {
          Engine.scenes.great_hall.setWeather(w);
          showToast('大礼堂魔法穹顶已切换天气：' + btn.textContent);
          updateDevPanelReadout(true);
        } else {
          show3DGreatHall(false).then(function () {
            if (Engine && Engine.scenes.great_hall) Engine.scenes.great_hall.setWeather(w);
            updateDevPanelReadout(true);
          });
        }
      });
    });

    const touchJumpBtn = document.getElementById('btn-touch-jump');
    if (touchJumpBtn) {
      touchJumpBtn.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.triggerJump) {
          window.HogwartsApp.Engine3D.triggerJump();
        }
      });
    }

    // 走廊、魔药教室、禁林、图书馆共用情景互动按钮
    document.getElementById('btn-corridor-interact').addEventListener('click', function () {
      const Engine = window.HogwartsApp.Engine3D;
      if (!Engine) return;
      if (Engine.activeSceneName === 'potions' && Engine.potionsPrompt) {
        const act = Engine.potionsPrompt.action;
        if (act === 'enter_workbench') setPotionsCameraUI('workbench');
        else if (act === 'exit_corridor') show3DCorridor();
        else if (act === 'talk_professor') handleTalkProfessor();
      } else if (Engine.activeSceneName === 'forest' && Engine.forestPrompt) {
        handleForestAction(Engine.forestPrompt.action);
      } else if (Engine.activeSceneName === 'library' && Engine.libraryPrompt) {
        handleLibraryAction(Engine.libraryPrompt.action);
      } else if (Engine.activeSceneName === 'great_hall' && Engine.greatHallPrompt) {
        handleGreatHallAction(Engine.greatHallPrompt);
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

    window.addEventListener('keydown', e=>{
      const engine=window.HogwartsApp.Engine3D;
      if(engine.activeSceneName==='potions' && !engine.paused && engine.scenes.potions?.getCameraMode()==='workbench'
        && /^(Key[WASD]|Arrow(Up|Down|Left|Right)|Space)$/.test(e.code)) setPotionsCameraUI('explore');
    },true);
    document.getElementById('btn-potions-pour').addEventListener('click', handle3DPotionPour);
    document.getElementById('btn-inspect-runes').addEventListener('click', handle3DInspectRunes);
    document.getElementById('btn-potions-next-goal').addEventListener('click', function () {
      show3DForest();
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
      resetPotionsRound('已清空坩埚，请从第一步「银露」重新选瓶。');
    });
    document.getElementById('btn-potions-replay').addEventListener('click', function () {
      resetPotionsRound('已开启新一轮配药练习，请对照配方选瓶并倒入。');
    });

    // 巡林簿显影弹层按钮
    const usePotionBtn = document.getElementById('btn-use-developing-potion');
    if (usePotionBtn) {
      usePotionBtn.addEventListener('click', triggerDevelopPatrolLog);
    }
    const closeLogBtn = document.getElementById('btn-close-patrol-log');
    if (closeLogBtn) {
      closeLogBtn.addEventListener('click', function () { closeModal('patrol-log-modal'); });
    }

    // 图书馆《1987年旧巡查日志》弹层按钮
    const libRevealBtn = document.getElementById('btn-library-reveal-margin');
    if (libRevealBtn) {
      libRevealBtn.addEventListener('click', function () {
        const logData = window.HogwartsApp.DATA && window.HogwartsApp.DATA.LIBRARY_LOG;
        const marginBox = document.getElementById('library-log-margin-box');
        if (marginBox) marginBox.hidden = false;
        libRevealBtn.hidden = true;
        if (logData) {
          const isNew = State.setClue('library', logData.clueText);
          if (window.HogwartsApp.Sound) window.HogwartsApp.Sound.playChime();
          pulseHandbook(isNew ? '已在 Suzzallo 三楼阅览室记录图书馆线索：1987年旧巡查日志！' : '已重温旧巡查日志页边暗记。');
        }
      });
    }
    const closeLibLogBtn = document.getElementById('btn-close-library-log');
    if (closeLibLogBtn) {
      closeLibLogBtn.addEventListener('click', closeLibraryLogModal);
    }

    // 桌面端拖放药瓶到 3D 画布坩埚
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
      btn.addEventListener('click', function () {
        const target = btn.getAttribute('data-close-modal');
        if (target === 'library-log-modal') closeLibraryLogModal();
        else if (target === 'chapter1-modal') closeChapter1Modal();
        else closeModal(target);
      });
    });
    ['handbook-modal', 'settings-modal', 'patrol-log-modal', 'library-log-modal', 'chapter1-modal'].forEach(function (id) {
      const backdrop = document.getElementById(id);
      if (backdrop) {
        backdrop.addEventListener('click', function (e) {
          if (e.target === backdrop) {
            if (id === 'library-log-modal') closeLibraryLogModal();
            else if (id === 'chapter1-modal') closeChapter1Modal();
            else closeModal(id);
          }
        });
      }
    });

    const dismissHintBtn = document.getElementById('btn-dismiss-touch-hint');
    if (dismissHintBtn) {
      dismissHintBtn.addEventListener('click', function () {
        State.dismissTouchHint();
        const hintEl = document.getElementById('roam-touch-hint');
        if (hintEl) hintEl.hidden = true;
      });
    }

    // 设置项：音效、动态效果、画质档位、实时渲染滑块
    document.getElementById('setting-sound-btn').addEventListener('click', function () {
      window.HogwartsApp.Sound.unlockFromGesture();
      State.setSoundEnabled(!state.soundEnabled);
      syncPreferencesUI();
      if (state.soundEnabled) window.HogwartsApp.Sound.playPage();
    });
    document.getElementById('setting-motion-btn').addEventListener('click', function () {
      State.setReducedMotion(state.reducedMotion === 'reduce' ? 'system' : 'reduce');
      syncPreferencesUI();
    });
    const qualityBtn = document.getElementById('setting-quality-btn');
    if (qualityBtn) {
      qualityBtn.addEventListener('click', function () {
        const order = ['auto', 'low', 'medium', 'high', 'ultra'];
        const next = order[(order.indexOf(state.quality) + 1) % order.length];
        State.setQuality(next);
        if (window.HogwartsApp.Engine3D && window.HogwartsApp.Engine3D.applyQuality) {
          window.HogwartsApp.Engine3D.applyQuality(next);
        }
        syncSettingsUI();
      });
    }

    function bindRange(id, key) {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', function () {
        const patch = {};
        patch[key] = parseFloat(el.value);
        State.updateGraphics(patch);
      });
    }
    bindRange('setting-exposure', 'exposure');
    bindRange('setting-ambient', 'ambientBoost');
    bindRange('setting-fov', 'fov');
    bindRange('setting-sensitivity', 'sensitivity');
    bindRange('setting-shake', 'shakeIntensity');

    const scareBtn = document.getElementById('setting-scare-btn');
    if (scareBtn) {
      scareBtn.addEventListener('click', function () {
        State.updateGraphics({ scareEnabled: !state.graphics.scareEnabled });
        syncSettingsUI();
      });
    }
    const resetGfxBtn = document.getElementById('btn-reset-graphics');
    if (resetGfxBtn) {
      resetGfxBtn.addEventListener('click', function () {
        State.resetGraphics();
        syncSettingsUI();
        showToast('已恢复默认画面与操作设置。');
      });
    }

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

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!document.getElementById('chapter1-modal').hidden) closeChapter1Modal();
      else if (!document.getElementById('library-log-modal').hidden) closeLibraryLogModal();
      else if (!document.getElementById('patrol-log-modal').hidden) closeModal('patrol-log-modal');
      else if (!document.getElementById('handbook-modal').hidden) closeModal('handbook-modal');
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
      onPointerLockChange: updatePointerLockUI,
      onToggleDevMode: function () {
        if (currentMode === '3d') setDevModeOpen(!devPanelOpen);
      },
      onDevTick: function () {
        updateDevPanelReadout(false);
        const now = performance.now();
        if (currentMode === '3d' && last3DScene === 'library' && now - lastBearingCheck >= 220) {
          lastBearingCheck = now;
          updateGuideBearing();
        }
      },
      onZoneThresholdChange: function (zoneKey, zoneLabel, mapLocationId) {
        const locEl = document.getElementById('hud3d-location-name');
        if (locEl && zoneLabel) locEl.textContent = zoneLabel;
        if (mapLocationId && window.HogwartsApp.DATA && window.HogwartsApp.DATA.LOCATIONS[mapLocationId]) {
          State.setLocation(mapLocationId);
        }
        updateQuestTracker();
      },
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
        if (action === 'toggle_grand_gate' && Engine.scenes.corridor && Engine.scenes.corridor.toggleGrandGate) {
          const opened = Engine.scenes.corridor.toggleGrandGate();
          showToast(opened ? '霍格沃茨城堡正大门已向内敞开，可直接步入室内走廊。' : '城堡正大门已掩上。');
          return;
        }
        window.HogwartsApp.Sound.playDoor();
        if (action === 'enter_potions') {
          show3DPotions(false);
        } else if (action === 'enter_library') {
          show3DLibrary(false);
        } else if (action === 'enter_forest') {
          show3DForest();
        } else if (action === 'open_great_hall') {
          show3DGreatHall(false);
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
        else if (action === 'talk_professor') handleTalkProfessor();
      },
      onForestPrompt: function (item) {
        const wrap = document.getElementById('corridor-prompt-wrap');
        const btn = document.getElementById('btn-corridor-interact');
        if (item) {
          wrap.hidden = false;
          btn.textContent = item.label;
        } else {
          wrap.hidden = true;
        }
      },
      onForestAction: handleForestAction,
      onLibraryPrompt: function (item) {
        const wrap = document.getElementById('corridor-prompt-wrap');
        const btn = document.getElementById('btn-corridor-interact');
        if (item) {
          wrap.hidden = false;
          btn.textContent = item.label;
        } else {
          wrap.hidden = true;
        }
      },
      onLibraryAction: handleLibraryAction,
      onGreatHallPrompt: function (item) {
        const wrap = document.getElementById('corridor-prompt-wrap');
        const btn = document.getElementById('btn-corridor-interact');
        if (item) {
          wrap.hidden = false;
          btn.textContent = item.label;
        } else {
          wrap.hidden = true;
        }
      },
      onGreatHallAction: handleGreatHallAction,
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
      if (Engine.applyQuality) Engine.applyQuality(state.quality || 'auto');
      if (Engine.applyGraphicsSettings) Engine.applyGraphicsSettings(state.graphics);
      Engine.loadScene('lake');
    }
  });
})();
