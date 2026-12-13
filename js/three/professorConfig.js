/* ============================================================
   js/three/professorConfig.js — 魔药教授集中配置（模型、名称、台词、音效）
   便于后续直接替换为自有 GLB 模型、配音或字幕文本
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  const PROFESSOR_CONFIG = {
    id: 'potions_professor',
    name: '赛弗勒斯·黑杉教授',
    role: '魔药课导师',
    modelUrl: './assets/models/professor.glb',
    animations: {
      idle: 'Idle',
      turnHead: 'TurnHead',
      leanIn: 'LeanIn'
    },
    /* 讲台旁默认站位（位于教室左前方，不遮挡门口与操作台通行） */
    placement: {
      x: -2.35,
      y: 0,
      z: -2.15,
      rotationY: 0.52
    },
    approachDistance: 4.3,
    scareDurationMs: 1050,
    /* 独立近景镜头偏移（相对教授自身朝向，经过防穿模校验） */
    scareCameraOffset: {
      forward: 0.92,
      height: 1.62,
      lookHeight: 1.56
    },
    lines: {
      approach: '先看配方，再碰药瓶。',
      wrongPour: '你刚才倒了什么？',
      success: '至少这次，你看了配方。',
      retryPrompt: '本轮配药已清空，请先重新看清配方顺序再选瓶。'
    },
    /* 可选外部配音路径（留空则使用本地轻量合成音效） */
    audio: {
      approachUrl: '',
      wrongPourUrl: '',
      successUrl: ''
    }
  };

  window.HogwartsApp.PROFESSOR_CONFIG = PROFESSOR_CONFIG;
})();
