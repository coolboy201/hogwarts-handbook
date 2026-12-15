/* ============================================================
   js/three/assetLoader.js — 按场景延迟加载纹理资产（兼容 GitHub Pages 子路径）
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  const cache = {};

  function createFallbackCanvasTexture(THREE, key) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (key === 'aged_wood_bench') {
      ctx.fillStyle = '#4a3220';
      ctx.fillRect(0, 0, 256, 256);
      // 木纹纤维与边缘磨损亮边
      for (let y = 0; y < 256; y += 6) {
        ctx.fillStyle = y % 12 === 0 ? 'rgba(138,98,66,0.16)' : 'rgba(28,18,10,0.18)';
        ctx.fillRect(0, y, 256, 3);
      }
      ctx.fillStyle = 'rgba(195,152,108,0.14)';
      ctx.fillRect(0, 0, 256, 10);
      ctx.fillRect(0, 246, 256, 10);
      ctx.strokeStyle = 'rgba(220,195,155,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(82, 96, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(178, 128, 19, 0, Math.PI * 2); ctx.stroke();
    } else if (key === 'cauldron_runes') {
      ctx.clearRect(0, 0, 256, 256);
      ctx.strokeStyle = '#f8d680';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(128, 128, 92, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(128, 175); ctx.lineTo(128, 118); ctx.lineTo(95, 76); ctx.moveTo(128, 118); ctx.lineTo(128, 68); ctx.moveTo(128, 118); ctx.lineTo(161, 76); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(112, 184); ctx.lineTo(112, 198); ctx.moveTo(128, 184); ctx.lineTo(128, 198); ctx.moveTo(144, 184); ctx.lineTo(144, 198); ctx.stroke();
    } else if (key === 'worn_brass') {
      const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 128);
      grad.addColorStop(0, '#e5c174');
      grad.addColorStop(0.68, '#b98d44');
      grad.addColorStop(1, '#755723');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
    } else if (key === 'portrait_corridor') {
      ctx.fillStyle = '#1b222d';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#c4a88e';
      ctx.beginPath(); ctx.ellipse(128, 98, 34, 44, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#94743a';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, 242, 242);
    } else {
      ctx.fillStyle = key === 'wet_stone_bump' ? '#7a7a7a' : '#454e58';
      ctx.fillRect(0, 0, 256, 256);
      // 交错石砖灰缝 + 修补色块 + 竖向潮湿水渍
      for (let row = 0; row < 8; row++) {
        const y = row * 32;
        const offset = (row % 2) * 32;
        for (let col = -1; col < 5; col++) {
          const x = col * 64 + offset;
          const shade = ((row * 5 + col * 3) & 3) * 6;
          ctx.fillStyle = key === 'wet_stone_bump'
            ? 'rgb(' + (116 + shade) + ',' + (116 + shade) + ',' + (116 + shade) + ')'
            : 'rgb(' + (64 + shade) + ',' + (72 + shade) + ',' + (82 + shade) + ')';
          ctx.fillRect(x + 2, y + 2, 60, 28);
        }
      }
      ctx.strokeStyle = key === 'wet_stone_bump' ? '#2c2c2c' : '#252c33';
      ctx.lineWidth = 3;
      for (let y = 0; y < 256; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
      }
      if (key !== 'wet_stone_bump') {
        ctx.fillStyle = 'rgba(22, 34, 44, 0.22)';
        ctx.fillRect(38, 0, 26, 256);
        ctx.fillRect(168, 48, 34, 208);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    const meta = ASSET_MANIFEST[key];
    if (meta && meta.srgb && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    } else if (THREE.NoColorSpace) {
      tex.colorSpace = THREE.NoColorSpace;
    }
    return tex;
  }

  const ASSET_MANIFEST = {
    wet_stone_albedo: { url: './assets/textures/wet_stone_albedo.png', repeat: [3, 2], srgb: true },
    wet_stone_bump: { url: './assets/textures/wet_stone_bump.png', repeat: [3, 2], srgb: false },
    aged_wood_bench: { url: './assets/textures/aged_wood_bench.png', repeat: [1, 1], srgb: true },
    worn_brass: { url: './assets/textures/worn_brass.png', repeat: [1, 1], srgb: true },
    portrait_corridor: { url: './assets/textures/portrait_corridor.png', repeat: [1, 1], srgb: true },
    cauldron_runes: { url: './assets/textures/cauldron_runes.png', repeat: [1, 1], srgb: true },
    gh_flagstone_albedo: { url: './assets/textures/great-hall/flagstone_albedo.png', repeat: [9, 20], srgb: true },
    gh_flagstone_normal: { url: './assets/textures/great-hall/flagstone_normal.png', repeat: [9, 20], srgb: false },
    gh_flagstone_roughness: { url: './assets/textures/great-hall/flagstone_roughness.png', repeat: [9, 20], srgb: false },
    gh_flagstone_ao: { url: './assets/textures/great-hall/flagstone_ao.png', repeat: [9, 20], srgb: false },
    gh_carpet_albedo: { url: './assets/textures/great-hall/carpet_albedo.png', repeat: [1, 14], srgb: true },
    gh_carpet_normal: { url: './assets/textures/great-hall/carpet_normal.png', repeat: [1, 14], srgb: false },
    gh_oak_albedo: { url: './assets/textures/great-hall/oak_plank_albedo.png', repeat: [2, 6], srgb: true },
    gh_oak_normal: { url: './assets/textures/great-hall/oak_plank_normal.png', repeat: [2, 6], srgb: false },
    gh_oak_roughness: { url: './assets/textures/great-hall/oak_plank_roughness.png', repeat: [2, 6], srgb: false },
    gh_stone_albedo: { url: './assets/textures/great-hall/gothic_stone_albedo.png', repeat: [6, 3], srgb: true },
    gh_stone_normal: { url: './assets/textures/great-hall/gothic_stone_normal.png', repeat: [6, 3], srgb: false },
    gh_stained_glass: { url: './assets/textures/great-hall/stained_glass.png', repeat: [1, 1], srgb: true }
  };

  function loadSceneAssets(THREE, keys, onProgress) {
    const uniqueKeys = Array.from(new Set(keys || []));
    const total = uniqueKeys.length;
    let done = 0;

    const report = function (label) {
      if (typeof onProgress === 'function') {
        onProgress(done, total, label);
      }
    };

    if (total === 0) {
      report('场景就绪');
      return Promise.resolve({});
    }

    const loader = new THREE.TextureLoader();
    const result = {};

    const tasks = uniqueKeys.map(function (key) {
      if (cache[key]) {
        result[key] = cache[key];
        done += 1;
        report('复用缓存纹理：' + key);
        return Promise.resolve();
      }

      const meta = ASSET_MANIFEST[key];
      if (!meta) {
        done += 1;
        report('跳过未知资源');
        return Promise.resolve();
      }

      return new Promise(function (resolve) {
        loader.load(
          meta.url,
          function (tex) {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            if (meta.repeat) tex.repeat.set(meta.repeat[0], meta.repeat[1]);
            if (meta.srgb && THREE.SRGBColorSpace) {
              tex.colorSpace = THREE.SRGBColorSpace;
            } else if (THREE.NoColorSpace) {
              tex.colorSpace = THREE.NoColorSpace;
            }
            cache[key] = tex;
            result[key] = tex;
            done += 1;
            report('已加载纹理：' + key);
            resolve();
          },
          undefined,
          function () {
            const fb = createFallbackCanvasTexture(THREE, key);
            if (meta.repeat) fb.repeat.set(meta.repeat[0], meta.repeat[1]);
            cache[key] = fb;
            result[key] = fb;
            done += 1;
            report('已启用本地纹理：' + key);
            resolve();
          }
        );
      });
    });

    return Promise.all(tasks).then(function () {
      return result;
    });
  }

  window.HogwartsApp.AssetLoader = {
    loadSceneAssets: loadSceneAssets,
    ASSET_MANIFEST: ASSET_MANIFEST
  };
})();
