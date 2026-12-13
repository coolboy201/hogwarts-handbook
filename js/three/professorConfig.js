/* ============================================================
   js/three/professorConfig.js — 写实魔药教授、拍桌近景、普通话口型与支线台词配置
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  const PROFESSOR_CONFIG = {
    name: '魔药教授',
    title: '地下教室主讲',
    modelUrl: './assets/models/professor.glb',
    placement: {
      x: -2.28,
      y: 0,
      z: -2.08,
      rotationY: 0.48
    },
    approachDistance: 4.5,
    benchTopY: 0.99,
    sequence: {
      glanceEnd: 0.35,
      palmContactTime: 0.56,
      shakeDuration: 0.18,
      speechStart: 0.80,
      speechDuration: 2.71,
      withdrawStart: 3.51,
      totalDuration: 4.05
    },
    scareCameraOffset: {
      forward: 0.94,
      height: 1.59,
      lookHeight: 1.55,
      desktopFov: 41,
      portraitFov: 50
    },
    lines: {
      approach: '先看配方，再碰药瓶。',
      questBrief: '林中小屋的巡林簿受了潮。配一剂显影药水，把还能读出来的那一页带回来。',
      wrongPour: '你刚才倒了什么？',
      wrongPourPool: [
        '你刚才倒了什么？',
        '我相信，阅读配方并不需要太高深的魔法。',
        '或许你愿意告诉我，你为什么认为这是正确的？',
        '如果你的目的是毁掉这锅药剂，那么恭喜你。',
        '看清楚，再动手。这个要求很难吗？',
        '下一次，希望你能先使用你的大脑。',
        '这已经是你第二次犯同样的错误了。'
      ],
      success: '至少这次，你看了配方。',
      successPool: [
        '至少这次，你看了配方。',
        '尚可。',
        '看来你终于理解了这堂课的意义。',
        '别太得意，这只是最基础的魔药。'
      ],
      retryPrompt: '本轮配药已清空，请先重新看清配方顺序再选瓶。'
    },
    audio: {
      wrongPourUrl: './assets/audio/professor_wrong_pour.wav',
      fallbackSynth: true
    },
    /* 与 professor_wrong_pour.wav (2.71s, zh-CN) 校准的口型时间轴 */
    lipSyncTimeline: [
      { t: 0.00, syl: 'pre',  jaw: 0.00, lipSpread: 0.00, lipPucker: 0.00, lipPress: 0.35, brow: 0.65 },
      { t: 0.08, syl: '你',   jaw: 0.28, lipSpread: 0.58, lipPucker: 0.10, lipPress: 0.00, brow: 0.72 },
      { t: 0.34, syl: '刚',   jaw: 0.58, lipSpread: 0.18, lipPucker: 0.12, lipPress: 0.00, brow: 0.78 },
      { t: 0.64, syl: '才',   jaw: 0.48, lipSpread: 0.45, lipPucker: 0.08, lipPress: 0.00, brow: 0.80 },
      { t: 0.92, syl: '倒-a', jaw: 0.82, lipSpread: 0.12, lipPucker: 0.20, lipPress: 0.00, brow: 0.92 },
      { t: 1.14, syl: '倒-o', jaw: 0.34, lipSpread: 0.00, lipPucker: 0.72, lipPress: 0.00, brow: 0.90 },
      { t: 1.28, syl: '了',   jaw: 0.26, lipSpread: 0.15, lipPucker: 0.10, lipPress: 0.00, brow: 0.82 },
      { t: 1.50, syl: '什',   jaw: 0.22, lipSpread: 0.10, lipPucker: 0.38, lipPress: 0.05, brow: 0.86 },
      { t: 1.76, syl: '么-m', jaw: 0.02, lipSpread: 0.00, lipPucker: 0.08, lipPress: 0.96, brow: 0.94 },
      { t: 1.90, syl: '么-e', jaw: 0.32, lipSpread: 0.22, lipPucker: 0.10, lipPress: 0.00, brow: 0.95 },
      { t: 2.12, syl: 'end',  jaw: 0.02, lipSpread: 0.00, lipPucker: 0.00, lipPress: 0.45, brow: 0.90 },
      { t: 2.71, syl: 'hold', jaw: 0.00, lipSpread: 0.00, lipPucker: 0.00, lipPress: 0.30, brow: 0.75 }
    ]
  };

  window.HogwartsApp.PROFESSOR_CONFIG = PROFESSOR_CONFIG;
})();
