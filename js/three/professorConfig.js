/* ============================================================
   js/three/professorConfig.js — 写实魔药教授、拍桌近景、普通话口型与支线台词配置
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  const PROFESSOR_CONFIG = {
    name: '斯内普教授',
    title: '地下教室主讲',
    modelUrl: './assets/models/professor.glb',
    placement: {
      x: -0.86,
      y: 0,
      z: -1.44,
      rotationY: 0
    },
    approachDistance: 4.5,
    benchTopY: 0.99,
    speechStart: .62,
    // t, syllable, jaw, spread, round, press
    clips: {
      recipe: {text:'先看配方。', frames:[
        [0,'',0],[.16,'先',.42,.7],[.29,'',.1],[.44,'看',.75,.18],
        [.59,'闭',0,0,0,.9],[.71,'配',.4,.8],[.81,'',.08],[.94,'方',.68,.12],[1.09,'',0]
      ]},
      order: {text:'顺序错了。', frames:[
        [0,'',0],[.16,'顺',.35,0,.78],[.33,'',.13],[.47,'序',.28,.1,.58],
        [.62,'',.08],[.74,'错',.56,0,.88],[.9,'了',.36,.25],[1.04,'',0]
      ]}
    },
    lines: {
      approach: '先看配方，再碰药瓶。',
      questBrief: '林中小屋的巡林簿受了潮。配一剂显影药水，把还能读出来的那一页带回来。',
      wrongPour: '你刚才倒了什么？',
      success: '至少这次，你看了配方。',
      successPool: [
        '至少这次，你看了配方。',
        '尚可。',
        '看来你终于理解了这堂课的意义。',
        '别太得意，这只是最基础的魔药。'
      ],
      retryPrompt: '本轮配药已清空，请先重新看清配方顺序再选瓶。'
    },
  };

  window.HogwartsApp.PROFESSOR_CONFIG = PROFESSOR_CONFIG;
})();
