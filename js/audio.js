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
    return osc;
  }

  function playNoiseBurst(duration, gainVal, filterFreq, panVal) {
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
    if (typeof panVal === 'number' && typeof audio.createStereoPanner === 'function') {
      const panner = audio.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, panVal));
      gain.connect(panner);
      panner.connect(audio.destination);
    } else {
      gain.connect(audio.destination);
    }
    src.start();
    return src;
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
      if(this._voiceEl) this._voiceEl.muted=!enabled;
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
    playGrandGate() {
      // 厚重橡木门轴低沉吱呀声 + 铁闩/门环金属轻碰声
      playNoiseBurst(0.28, 0.028, 360);
      playTone(94, 0.36, 'sawtooth', 0.022, 0.02);
      playTone(76, 0.42, 'triangle', 0.026, 0.14);
      playTone(540, 0.09, 'triangle', 0.022, 0.04);
      playTone(820, 0.07, 'sine', 0.015, 0.12);
    },
    playPage() {
      playTone(420, 0.09, 'triangle', 0.025, 0);
      playTone(520, 0.11, 'sine', 0.02, 0.05);
    },
    playPaperRustle() {
      // 阅览室旁抄写室门口极轻的翻纸与书页摩挲声
      playNoiseBurst(0.24, 0.016, 2650, -0.25);
      setTimeout(function () {
        playNoiseBurst(0.18, 0.012, 3100, 0.15);
      }, 140);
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
    stopImpact(){
      for(const node of this.impactNodes || []) node?.disconnect();
      this.impactNodes=[];
    },
    playTableSlam() {
      this.stopImpact();
      // 沉闷的木桌受击低频 + 手掌拍击瞬态（无刺耳高频）
      const audio = ensureContext();
      if (!audio) return;
      const now = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + 0.24);
      this.impactNodes.push(osc,playNoiseBurst(0.11, 0.085, 520));
    },
    playBottleRattle() {
      this.impactNodes.push(playTone(1480, 0.045, 'sine', 0.012, 0.01));
      this.impactNodes.push(playTone(1760, 0.04, 'sine', 0.01, 0.07));
      this.impactNodes.push(playTone(1560, 0.035, 'sine', 0.008, 0.14));
    },
    unlockFromGesture() {
      if (enabled) ensureContext();
    },
    playVoiceClip(url) {
      this.stopVoiceClip();
      if (!url || typeof Audio === 'undefined') return null;
      try {
        const el = new Audio(url);
        el.preload = 'auto';
        el.currentTime = 0;
        el.muted = !enabled;
        this._voiceEl = el;
        el.playbackRate=.88; el.preservesPitch=false;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(function () {el.playFailed=true;});
        }
        return el;
      } catch (e) {
        return null;
      }
    },
    stopVoiceClip() {
      if (this._voiceEl) {
        try {
          this._voiceEl.pause();
          this._voiceEl.currentTime = 0;
        } catch (e) {}
        this._voiceEl = null;
      }
    },

    // === 大礼堂空间环境音效（远处交谈低鸣、餐具轻碰、壁炉爆裂、石板/地毯脚步与猫头鹰振翅） ===
    playGreatHallStep(onCarpet) {
      if (onCarpet) {
        playNoiseBurst(0.06, 0.011, 420);
        playTone(95, 0.055, 'sine', 0.012, 0);
      } else {
        playTone(158, 0.065, 'triangle', 0.024, 0);
        playNoiseBurst(0.045, 0.014, 1280);
        // 高大礼堂石板轻混响回声
        playTone(148, 0.08, 'sine', 0.008, 0.11);
      }
    },
    playOwlWing() {
      playNoiseBurst(0.22, 0.024, 520, -0.35);
      setTimeout(function () { playNoiseBurst(0.20, 0.020, 460, 0.35); }, 190);
      playTone(540, 0.18, 'sine', 0.016, 0.12);
    },
    setGreatHallAmbience(active, hearthProx) {
      this._ghActive = Boolean(active);
      this._ghHearth = Math.max(0, Math.min(1, Number(hearthProx) || 0));
      if (!this._ghActive) {
        if (this._ghTimer) {
          clearInterval(this._ghTimer);
          this._ghTimer = null;
        }
        return;
      }
      if (this._ghTimer) return;
      const self = this;
      this._ghTimer = setInterval(function () {
        if (!enabled || !self._ghActive) return;
        // 远处温暖交谈与高窗微风底噪
        if (Math.random() < 0.45) {
          playNoiseBurst(0.55, 0.007, 680 + Math.random() * 260, (Math.random() - 0.5) * 0.9);
        }
        // 偶尔轻微银质餐具碰撞声
        if (Math.random() < 0.24) {
          playTone(2180 + Math.random() * 520, 0.045, 'sine', 0.007, 0);
        }
        // 靠近壁炉时的木柴爆裂声
        if (self._ghHearth > 0.12 && Math.random() < 0.65) {
          playNoiseBurst(0.08, 0.012 + self._ghHearth * 0.024, 1850 + Math.random() * 900, 0.45);
        }
        // 原创低音量魔法弦乐泛音
        if (Math.random() < 0.16) {
          const notes = [293.66, 349.23, 440.0, 523.25, 587.33];
          const n = notes[Math.floor(Math.random() * notes.length)];
          playTone(n, 1.35, 'sine', 0.009, 0);
        }
      }, 1350);
    },
    playChime() {
      playTone(523.25, 0.25, 'sine', 0.04, 0);
      playTone(659.25, 0.3, 'sine', 0.035, 0.12);
      playTone(783.99, 0.45, 'sine', 0.03, 0.24);
    },
    playCorkPop() {
      playTone(340, 0.045, 'sine', 0.045, 0);
      playTone(620, 0.035, 'triangle', 0.03, 0.025);
    },
    playWoodStep(hollow) {
      const f = hollow ? 115 : 138;
      playTone(f, 0.09, 'triangle', hollow ? 0.045 : 0.028, 0);
      playNoiseBurst(0.05, hollow ? 0.026 : 0.015, hollow ? 480 : 620);
      if (!hollow) {
        // 小屋内木地板短反射回声（约 75ms slapback）
        playTone(152, 0.065, 'triangle', 0.011, 0.075);
      }
    },
    playLanternClick() {
      playTone(860, 0.06, 'triangle', 0.035, 0);
      playNoiseBurst(0.18, 0.022, 1800);
      playTone(440, 0.16, 'sine', 0.025, 0.06);
    },
    playPaperWet() {
      playNoiseBurst(0.55, 0.028, 1150);
      playTone(480, 0.28, 'sine', 0.018, 0.12);
      playTone(640, 0.36, 'sine', 0.02, 0.28);
    },
    playBushRustle() {
      playNoiseBurst(0.38, 0.032, 2200, -0.45);
      playNoiseBurst(0.26, 0.022, 1600, 0.35);
    },
    playTwigCreak() {
      playTone(320 + Math.random() * 140, 0.08, 'triangle', 0.014, 0);
      playNoiseBurst(0.09, 0.012, 1950, (Math.random() - 0.5) * 0.8);
    },
    duckAmbient(flag) {
      this._ducked = Boolean(flag);
    },
    setForestZone(zone, streamProx) {
      this._forestZone = zone || 'off';
      this._streamProx = Math.max(0, Math.min(1, Number(streamProx) || 0));
      if (!enabled || this._forestZone === 'off') {
        if (this._forestTimer) {
          clearInterval(this._forestTimer);
          this._forestTimer = null;
        }
        return;
      }
      if (!this._forestTimer) {
        const self = this;
        this._forestTimer = setInterval(function () {
          if (!enabled || self._forestZone === 'off') return;
          const duck = self._ducked ? 0.25 : 1.0;
          if (self._forestZone === 'cabin') {
            playNoiseBurst(0.65, 0.007 * duck, 300, 0);
          } else {
            const windPan = Math.sin(Date.now() * 0.00045) * 0.55;
            playNoiseBurst(0.85, 0.013 * duck, 410 + Math.random() * 210, windPan);
            if (self._streamProx > 0.1) {
              playNoiseBurst(0.6, (0.012 + self._streamProx * 0.028) * duck, 1280 + Math.random() * 380, -windPan * 0.35);
            }
            const r = Math.random();
            if (r < 0.18) {
              playTone(280 + Math.random() * 120, 0.07, 'triangle', 0.01 * duck, 0.15);
            } else if (r > 0.86) {
              playNoiseBurst(0.28, 0.011 * duck, 2100, (Math.random() - 0.5) * 1.1);
            }
          }
        }, 1250);
      }
    }
  };

  window.HogwartsApp.Sound = Sound;
})();
