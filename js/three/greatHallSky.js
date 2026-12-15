/* ============================================================
   js/three/greatHallSky.js — 大礼堂动态魔法天花板（GLSL 星空、体积云、月亮、流星与 6 种天气）
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  const WEATHER_MODES = {
    clear_night: {
      label: '晴朗星夜',
      zenith: [0.02, 0.04, 0.11],
      horizon: [0.07, 0.11, 0.22],
      cloudColor: [0.16, 0.22, 0.36],
      cloudDensity: 0.42,
      starIntensity: 1.0,
      moonIntensity: 1.0,
      stormIntensity: 0.0,
      snowIntensity: 0.0
    },
    cloudy_night: {
      label: '阴云夜晚',
      zenith: [0.03, 0.04, 0.09],
      horizon: [0.09, 0.11, 0.17],
      cloudColor: [0.22, 0.25, 0.34],
      cloudDensity: 0.82,
      starIntensity: 0.38,
      moonIntensity: 0.55,
      stormIntensity: 0.0,
      snowIntensity: 0.0
    },
    storm: {
      label: '暴雨雷电',
      zenith: [0.02, 0.03, 0.06],
      horizon: [0.06, 0.08, 0.13],
      cloudColor: [0.14, 0.17, 0.24],
      cloudDensity: 0.94,
      starIntensity: 0.14,
      moonIntensity: 0.25,
      stormIntensity: 1.0,
      snowIntensity: 0.0
    },
    snow: {
      label: '飘雪',
      zenith: [0.05, 0.08, 0.16],
      horizon: [0.14, 0.18, 0.28],
      cloudColor: [0.34, 0.40, 0.52],
      cloudDensity: 0.68,
      starIntensity: 0.55,
      moonIntensity: 0.85,
      stormIntensity: 0.0,
      snowIntensity: 1.0
    },
    dusk: {
      label: '黄昏',
      zenith: [0.10, 0.08, 0.22],
      horizon: [0.46, 0.23, 0.20],
      cloudColor: [0.52, 0.31, 0.28],
      cloudDensity: 0.55,
      starIntensity: 0.45,
      moonIntensity: 0.45,
      stormIntensity: 0.0,
      snowIntensity: 0.0
    },
    dawn: {
      label: '清晨',
      zenith: [0.11, 0.20, 0.36],
      horizon: [0.54, 0.41, 0.34],
      cloudColor: [0.62, 0.54, 0.50],
      cloudDensity: 0.48,
      starIntensity: 0.22,
      moonIntensity: 0.25,
      stormIntensity: 0.0,
      snowIntensity: 0.0
    }
  };

  const VERTEX_SHADER = `
    varying vec3 vWorldDir;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldDir = normalize(position);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;

  const FRAGMENT_SHADER = `
    precision highp float;
    varying vec3 vWorldDir;
    varying vec2 vUv;

    uniform float uTime;
    uniform vec3 uZenith;
    uniform vec3 uHorizon;
    uniform vec3 uCloudColor;
    uniform float uCloudDensity;
    uniform float uStarIntensity;
    uniform float uMoonIntensity;
    uniform float uLightning;
    uniform float uQuestGlow;

    float hash21(vec2 p) {
      p = fract(p * vec2(234.34, 435.345));
      p += dot(p, p + 34.23);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.52;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += amp * noise(p);
        p = rot * p * 2.05;
        amp *= 0.5;
      }
      return v;
    }

    void main() {
      vec3 d = normalize(vWorldDir);
      float elev = clamp(d.y, 0.0, 1.0);

      // Base enchanted night gradient
      vec3 sky = mix(uHorizon, uZenith, pow(elev, 0.62));

      // Subtle celestial nebula band
      vec2 skyUv = d.xz / (elev + 0.32);
      float neb = fbm(skyUv * 0.65 + vec2(1.4, -0.8) + uTime * 0.004);
      vec3 nebCol = mix(vec3(0.08, 0.14, 0.34), vec3(0.24, 0.16, 0.38), neb);
      sky += nebCol * smoothstep(0.42, 0.85, neb) * (0.28 + uQuestGlow * 0.16) * elev * uStarIntensity;

      // Multi-scale twinkling stars
      vec2 starGrid1 = floor(skyUv * 42.0);
      vec2 starFrac1 = fract(skyUv * 42.0) - 0.5;
      float sRand1 = hash21(starGrid1);
      float star1 = 0.0;
      if (sRand1 > 0.945) {
        float twinkle = 0.62 + 0.38 * sin(uTime * (1.8 + fract(sRand1 * 31.7) * 3.5) + sRand1 * 80.0);
        float dist = length(starFrac1);
        star1 = smoothstep(0.18, 0.0, dist) * twinkle * (0.7 + 0.6 * fract(sRand1 * 17.3));
      }

      vec2 starGrid2 = floor(skyUv * 88.0 + 13.7);
      vec2 starFrac2 = fract(skyUv * 88.0 + 13.7) - 0.5;
      float sRand2 = hash21(starGrid2);
      float star2 = 0.0;
      if (sRand2 > 0.962) {
        float twinkle2 = 0.55 + 0.45 * sin(uTime * (2.6 + fract(sRand2 * 19.1) * 4.2) + sRand2 * 120.0);
        star2 = smoothstep(0.16, 0.0, length(starFrac2)) * twinkle2 * 0.72;
      }

      vec3 starTint = mix(vec3(0.84, 0.91, 1.0), vec3(1.0, 0.94, 0.78), fract(sRand1 * 7.13));
      sky += starTint * (star1 + star2) * uStarIntensity * smoothstep(0.05, 0.25, elev);

      // Moon veiled behind drifting clouds
      vec3 moonDir = normalize(vec3(-0.26, 0.76, -0.44));
      float moonDot = dot(d, moonDir);
      float moonDisc = smoothstep(0.9968, 0.9986, moonDot);
      float moonHalo = pow(max(0.0, moonDot), 42.0) * 0.48 + pow(max(0.0, moonDot), 9.0) * 0.14;
      vec3 moonCol = vec3(0.86, 0.92, 1.0) * (moonDisc * 1.45 + moonHalo) * uMoonIntensity;

      // Two drifting volumetric cloud layers
      float c1 = fbm(skyUv * 0.92 + vec2(uTime * 0.016, uTime * 0.007));
      float c2 = fbm(skyUv * 1.85 + vec2(-uTime * 0.011, uTime * 0.014) + 7.2);
      float cloudMask = smoothstep(1.0 - uCloudDensity, 1.0 - uCloudDensity * 0.25, c1 * 0.68 + c2 * 0.32);
      cloudMask *= smoothstep(0.04, 0.30, elev);

      // Moon illuminates cloud rims
      vec3 litCloud = uCloudColor + vec3(0.32, 0.42, 0.62) * pow(max(0.0, moonDot), 8.0) * uMoonIntensity;
      // Warm bounce from Great Hall candles on lower cloud edges
      litCloud += vec3(0.24, 0.16, 0.07) * (1.0 - elev) * 0.35;

      sky += moonCol * (1.0 - cloudMask * 0.62);
      sky = mix(sky, litCloud, cloudMask * 0.78);

      // Lightning flash in storm mode
      sky += vec3(0.72, 0.84, 1.0) * uLightning * (0.32 + cloudMask * 0.55);

      // Soft architectural edge fade near masonry cornice
      float edgeFade = smoothstep(0.0, 0.14, elev);
      sky = mix(vec3(0.05, 0.045, 0.055), sky, edgeFade);

      gl_FragColor = vec4(sky, 1.0);
    }
  `;

  function createGreatHallSky(THREE, options) {
    const isMobile = Boolean(options && options.isMobile);
    const group = new THREE.Group();
    group.name = 'GreatHall_EnchantedSky';

    const uniforms = {
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color(0.02, 0.04, 0.11) },
      uHorizon: { value: new THREE.Color(0.07, 0.11, 0.22) },
      uCloudColor: { value: new THREE.Color(0.16, 0.22, 0.36) },
      uCloudDensity: { value: 0.42 },
      uStarIntensity: { value: 1.0 },
      uMoonIntensity: { value: 1.0 },
      uLightning: { value: 0.0 },
      uQuestGlow: { value: 0.0 }
    };

    // Ellipsoidal vaulted sky dome tucked strictly inside the 72m x 32m hall walls
    const domeGeo = new THREE.SphereGeometry(1, isMobile ? 28 : 44, isMobile ? 16 : 24, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const domeMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: uniforms,
      side: THREE.BackSide,
      depthWrite: false
    });
    const domeMesh = new THREE.Mesh(domeGeo, domeMat);
    domeMesh.scale.set(15.6, 10.5, 35.4);
    domeMesh.position.set(0, 21.4, 0);
    domeMesh.renderOrder = -2;
    group.add(domeMesh);

    // 3D Starfield sparkles suspended just beneath the enchanted ceiling for real parallax depth
    const starCount = isMobile ? 420 : 1100;
    const starPos = new Float32Array(starCount * 3);
    const starCols = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const rx = (Math.random() * 2 - 1) * 14.2;
      const rz = (Math.random() * 2 - 1) * 33.8;
      const archFactor = Math.max(0, 1 - (rx / 15.2) * (rx / 15.2));
      const ry = 23.2 + archFactor * 6.8 + (Math.random() - 0.5) * 1.8;
      starPos[i * 3] = rx;
      starPos[i * 3 + 1] = ry;
      starPos[i * 3 + 2] = rz;
      const warm = Math.random();
      starCols[i * 3] = warm > 0.65 ? 1.0 : 0.78;
      starCols[i * 3 + 1] = warm > 0.65 ? 0.93 : 0.88;
      starCols[i * 3 + 2] = warm > 0.65 ? 0.76 : 1.0;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCols, 3));
    const starMat = new THREE.PointsMaterial({
      size: isMobile ? 0.24 : 0.19,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    group.add(starPoints);

    // Occasional shooting stars streaking across the enchanted vault
    const meteors = [];
    for (let i = 0; i < 2; i++) {
      const mGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-2.6, -0.35, -1.8)
      ]);
      const mMat = new THREE.LineBasicMaterial({
        color: 0xe6f2ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const line = new THREE.Line(mGeo, mMat);
      line.visible = false;
      group.add(line);
      meteors.push({
        line: line,
        mat: mMat,
        timer: 4.5 + i * 7.5,
        life: 0,
        duration: 1.1,
        vel: new THREE.Vector3()
      });
    }

    // Weather snow particles (active in 'snow' mode)
    const snowCount = isMobile ? 180 : 420;
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() * 2 - 1) * 14.5;
      snowPos[i * 3 + 1] = 7.0 + Math.random() * 20.0;
      snowPos[i * 3 + 2] = (Math.random() * 2 - 1) * 33.0;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xe6f0ff,
      size: 0.14,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    snowPoints.visible = false;
    group.add(snowPoints);

    let currentWeather = 'clear_night';
    let targetPreset = WEATHER_MODES.clear_night;
    let lightningTimer = 5.0;
    let lightningVal = 0.0;

    function setWeather(mode) {
      if (WEATHER_MODES[mode]) {
        currentWeather = mode;
        targetPreset = WEATHER_MODES[mode];
      }
      return currentWeather;
    }

    function setQuestAurora(active) {
      uniforms.uQuestGlow.value = active ? 1.0 : 0.0;
    }

    function update(dt, elapsed, reducedMotion) {
      uniforms.uTime.value = reducedMotion ? elapsed * 0.25 : elapsed;
      const lerpRate = Math.min(1, dt * 1.8);
      uniforms.uZenith.value.lerp(new THREE.Color(targetPreset.zenith[0], targetPreset.zenith[1], targetPreset.zenith[2]), lerpRate);
      uniforms.uHorizon.value.lerp(new THREE.Color(targetPreset.horizon[0], targetPreset.horizon[1], targetPreset.horizon[2]), lerpRate);
      uniforms.uCloudColor.value.lerp(new THREE.Color(targetPreset.cloudColor[0], targetPreset.cloudColor[1], targetPreset.cloudColor[2]), lerpRate);
      uniforms.uCloudDensity.value += (targetPreset.cloudDensity - uniforms.uCloudDensity.value) * lerpRate;
      uniforms.uStarIntensity.value += (targetPreset.starIntensity - uniforms.uStarIntensity.value) * lerpRate;
      uniforms.uMoonIntensity.value += (targetPreset.moonIntensity - uniforms.uMoonIntensity.value) * lerpRate;

      starMat.opacity = (0.68 + Math.sin(elapsed * 1.2) * 0.14) * uniforms.uStarIntensity.value;

      // Storm lightning flashes
      if (targetPreset.stormIntensity > 0.5 && !reducedMotion) {
        lightningTimer -= dt;
        if (lightningTimer <= 0) {
          lightningVal = 0.9 + Math.random() * 0.35;
          lightningTimer = 4.2 + Math.random() * 6.5;
        }
      }
      lightningVal = Math.max(0, lightningVal - dt * 3.4);
      uniforms.uLightning.value = lightningVal;

      // Shooting stars
      if (!reducedMotion && uniforms.uStarIntensity.value > 0.35) {
        meteors.forEach(function (m) {
          if (m.life > 0) {
            m.life -= dt;
            m.line.position.addScaledVector(m.vel, dt);
            const t = 1 - m.life / m.duration;
            m.mat.opacity = Math.sin(t * Math.PI) * 0.92;
            if (m.life <= 0) {
              m.line.visible = false;
              m.timer = 6.5 + Math.random() * 11.0;
            }
          } else {
            m.timer -= dt;
            if (m.timer <= 0) {
              m.life = m.duration;
              m.line.position.set((Math.random() - 0.5) * 20, 26.8 + Math.random() * 2.4, (Math.random() - 0.5) * 44);
              m.vel.set(-7.5 - Math.random() * 4.0, -0.9, -4.5 - Math.random() * 3.0);
              m.line.visible = true;
            }
          }
        });
      }

      // Snowfall under enchanted ceiling (vanishes before hitting tables, true to lore!)
      const showSnow = targetPreset.snowIntensity > 0.1;
      snowPoints.visible = showSnow;
      if (showSnow) {
        snowMat.opacity += (0.72 - snowMat.opacity) * lerpRate;
        if (!reducedMotion) {
          const arr = snowGeo.attributes.position.array;
          for (let i = 0; i < snowCount; i++) {
            arr[i * 3 + 1] -= dt * (1.2 + (i % 5) * 0.22);
            arr[i * 3] += Math.sin(elapsed * 0.9 + i) * dt * 0.35;
            if (arr[i * 3 + 1] < 6.5) {
              arr[i * 3 + 1] = 26.5 + Math.random() * 2.5;
            }
          }
          snowGeo.attributes.position.needsUpdate = true;
        }
      } else {
        snowMat.opacity = 0;
      }

      return {
        weather: currentWeather,
        lightning: lightningVal
      };
    }

    function dispose() {
      domeGeo.dispose();
      domeMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      meteors.forEach(function (m) {
        m.line.geometry.dispose();
        m.mat.dispose();
      });
    }

    return {
      group: group,
      WEATHER_MODES: WEATHER_MODES,
      setWeather: setWeather,
      getWeather: function () { return currentWeather; },
      setQuestAurora: setQuestAurora,
      update: update,
      dispose: dispose
    };
  }

  window.HogwartsApp.GreatHallSky = {
    create: createGreatHallSky,
    WEATHER_MODES: WEATHER_MODES
  };
})();
