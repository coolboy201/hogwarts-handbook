/* ============================================================
   js/audio.js — 轻量本地合成 3D 交互与空间音效（默认关闭，一键静音）
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  let ctx = null;
  let enabled = false;
  let bubbleTimer = null;
  let bubbleProximity = 0;

  function ensureContext() {
    if (!enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function playTone(freq, duration, type, gainVal, delay) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + (delay || 0);
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal || 0.04, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoiseBurst(duration, gainVal, filterFreq) {
    const audio = ensureContext();
    if (!audio) return;
    const sampleCount = Math.floor(audio.sampleRate * duration);
    const buffer = audio.createBuffer(1, sampleCount, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.45));
    }
    const src = audio.createBufferSource();
    src.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 1400;
    const gain = audio.createGain();
    gain.gain.value = gainVal || 0.03;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    src.start();
  }

  function startBubbleLoop() {
    if (bubbleTimer) return;
    bubbleTimer = setInterval(function () {
      if (!enabled || bubbleProximity <= 0.05) return;
      const vol = 0.008 + bubbleProximity * 0.028;
      const baseFreq = 180 + Math.random() * 140;
      playTone(baseFreq, 0.09, 'sine', vol, 0);
      playTone(baseFreq * 1.45, 0.06, 'sine', vol * 0.7, 0.05);
    }, 620);
  }

  const Sound = {
    setEnabled(flag) {
      enabled = Boolean(flag);
      if (enabled) {
        ensureContext();
        startBubbleLoop();
      }
    },
    isEnabled() {
      return enabled;
    },
    setBubbleProximity(level) {
      bubbleProximity = Math.max(0, Math.min(1, Number(level) || 0));
      if (enabled && bubbleProximity > 0.05) startBubbleLoop();
    },
    playSeal() {
      playTone(210, 0.12, 'triangle', 0.05, 0);
      playTone(330, 0.22, 'sine', 0.04, 0.06);
      playTone(495, 0.35, 'sine', 0.03, 0.14);
    },
    playBoatLap() {
      playNoiseBurst(0.55, 0.018, 420);
      playTone(112, 0.45, 'sine', 0.015, 0.05);
    },
    playStep() {
      playTone(145, 0.07, 'triangle', 0.025, 0);
      playTone(180, 0.07, 'sine', 0.018, 0.08);
    },
    playDoor() {
      playTone(128, 0.24, 'triangle', 0.04, 0);
      playTone(96, 0.32, 'sine', 0.035, 0.1);
    },
    playPage() {
      playTone(420, 0.09, 'triangle', 0.025, 0);
      playTone(520, 0.11, 'sine', 0.02, 0.05);
    },
    playPourPowder() {
      playNoiseBurst(0.42, 0.03, 2400);
      playTone(310, 0.28, 'sine', 0.024, 0.12);
    },
    playLiquidRipple() {
      playTone(392, 0.22, 'sine', 0.04, 0);
      playTone(523.25, 0.28, 'sine', 0.035, 0.09);
      playTone(698.46, 0.42, 'sine', 0.028, 0.2);
    },
    playRuneReveal() {
      playTone(440, 0.25, 'sine', 0.035, 0);
      playTone(554.37, 0.3, 'sine', 0.035, 0.12);
      playTone(659.25, 0.45, 'sine', 0.035, 0.24);
      playTone(880, 0.55, 'sine', 0.028, 0.38);
    },
    playPotionOk() {
      this.playLiquidRipple();
    },
    playPotionErr() {
      playNoiseBurst(0.28, 0.035, 650);
      playTone(205, 0.18, 'sawtooth', 0.025, 0);
      playTone(158, 0.28, 'triangle', 0.03, 0.1);
    },
    playChime() {
      playTone(523.25, 0.25, 'sine', 0.04, 0);
      playTone(659.25, 0.3, 'sine', 0.035, 0.12);
      playTone(783.99, 0.45, 'sine', 0.03, 0.24);
    }
  };

  window.HogwartsApp.Sound = Sound;
})();
