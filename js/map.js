/* ============================================================
   js/map.js — 可交互羊皮纸地图（三区域切换、真实路径墨迹脚印、局部缩放）
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  const MapController = {
    zone: 'castle',
    zoom: 1,
    panX: 0,
    panY: 0,
    selectedLocationId: null,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragOriginPanX: 0,
    dragOriginPanY: 0,
    dragMoved: false,
    onSelectLocation: null,
    footprintTimers: [],

    init(callbacks) {
      this.onSelectLocation = callbacks && callbacks.onSelectLocation;
      this.viewportEl = document.getElementById('map-viewport');
      this.canvasEl = document.getElementById('map-canvas');
      this.zoomLabelEl = document.getElementById('zoom-level-label');

      this.bindToolbarEvents();
      this.bindViewportEvents();
    },

    bindToolbarEvents() {
      const self = this;
      document.querySelectorAll('.zone-tab').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const nextZone = btn.getAttribute('data-zone');
          self.setZone(nextZone);
        });
      });

      document.getElementById('btn-zoom-in').addEventListener('click', function () {
        self.setZoom(self.zoom + 0.15);
      });
      document.getElementById('btn-zoom-out').addEventListener('click', function () {
        self.setZoom(self.zoom - 0.15);
      });
      document.getElementById('btn-reset-view').addEventListener('click', function () {
        self.resetView();
      });
    },

    bindViewportEvents() {
      const self = this;
      const vp = this.viewportEl;

      /* 仅在地图区域内响应滚轮缩放 */
      vp.addEventListener('wheel', function (e) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.1 : -0.1;
        self.setZoom(self.zoom + delta);
      }, { passive: false });

      /* 指针拖拽平移 */
      vp.addEventListener('pointerdown', function (e) {
        if (e.target.closest('.map-node')) return;
        self.isDragging = true;
        self.dragMoved = false;
        self.dragStartX = e.clientX;
        self.dragStartY = e.clientY;
        self.dragOriginPanX = self.panX;
        self.dragOriginPanY = self.panY;
        vp.classList.add('is-dragging');
        if (vp.setPointerCapture) {
          try { vp.setPointerCapture(e.pointerId); } catch (err) {}
        }
      });

      vp.addEventListener('pointermove', function (e) {
        if (!self.isDragging) return;
        const dx = e.clientX - self.dragStartX;
        const dy = e.clientY - self.dragStartY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
          self.dragMoved = true;
        }
        self.panX = Math.max(-260, Math.min(260, self.dragOriginPanX + dx));
        self.panY = Math.max(-200, Math.min(200, self.dragOriginPanY + dy));
        self.applyTransform();
      });

      function endDrag(e) {
        if (!self.isDragging) return;
        self.isDragging = false;
        vp.classList.remove('is-dragging');
        if (vp.releasePointerCapture && e && e.pointerId != null) {
          try { vp.releasePointerCapture(e.pointerId); } catch (err) {}
        }
      }

      vp.addEventListener('pointerup', endDrag);
      vp.addEventListener('pointercancel', endDrag);
    },

    setZone(zoneId) {
      if (!window.HogwartsApp.DATA.ZONES[zoneId]) return;
      this.zone = zoneId;
      document.querySelectorAll('.zone-tab').forEach(function (btn) {
        const active = btn.getAttribute('data-zone') === zoneId;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      this.render();
    },

    setZoom(nextZoom) {
      this.zoom = Math.max(0.75, Math.min(1.85, Number(nextZoom.toFixed(2))));
      this.applyTransform();
    },

    resetView() {
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
      this.applyTransform();
    },

    applyTransform() {
      if (this.canvasEl) {
        this.canvasEl.style.transform = 'translate(' + this.panX + 'px, ' + this.panY + 'px) scale(' + this.zoom + ')';
      }
      if (this.zoomLabelEl) {
        this.zoomLabelEl.textContent = Math.round(this.zoom * 100) + '%';
      }
    },

    setSelectedLocation(locationId) {
      this.selectedLocationId = locationId;
      this.render();
    },

    clearFootprintTimers() {
      this.footprintTimers.forEach(function (t) { clearTimeout(t); });
      this.footprintTimers = [];
    },

    /* 在同一区域内用 BFS 找到沿走廊墨线的实际路径 */
    findPath(zoneId, startKey, endKey) {
      const graph = window.HogwartsApp.DATA.MAP_GRAPH[zoneId];
      if (!graph || !graph.waypoints[startKey] || !graph.waypoints[endKey]) return [];
      if (startKey === endKey) return [graph.waypoints[endKey]];

      const adj = {};
      graph.edges.forEach(function (edge) {
        const a = edge[0];
        const b = edge[1];
        adj[a] = adj[a] || [];
        adj[b] = adj[b] || [];
        adj[a].push(b);
        adj[b].push(a);
      });

      const queue = [[startKey]];
      const visited = { [startKey]: true };
      while (queue.length > 0) {
        const path = queue.shift();
        const curr = path[path.length - 1];
        if (curr === endKey) {
          return path.map(function (k) { return graph.waypoints[k]; });
        }
        (adj[curr] || []).forEach(function (next) {
          if (!visited[next]) {
            visited[next] = true;
            queue.push(path.concat([next]));
          }
        });
      }
      return [graph.waypoints[startKey], graph.waypoints[endKey]];
    },

    /* 沿实际路径绘制逐步浮现的墨迹脚印 */
    animateFootprints(fromLocationId, toLocationId) {
      this.clearFootprintTimers();
      const DATA = window.HogwartsApp.DATA;
      const toLoc = DATA.LOCATIONS[toLocationId];
      if (!toLoc) return;
      const targetZone = toLoc.zone;

      if (this.zone !== targetZone) {
        this.setZone(targetZone);
      }

      const fromLoc = DATA.LOCATIONS[fromLocationId];
      let startKey = toLocationId;
      if (fromLoc && fromLoc.zone === targetZone) {
        startKey = fromLocationId;
      } else {
        /* 跨区移动：从本区的楼梯/通道口走过来 */
        if (targetZone === 'underground') startKey = 'portal_castle';
        else if (targetZone === 'grounds') startKey = 'portal_castle';
        else startKey = fromLoc && fromLoc.zone === 'underground' ? 'portal_underground' : 'portal_grounds';
      }

      const points = this.findPath(targetZone, startKey, toLocationId);
      if (points.length < 2) return;

      const layer = document.getElementById('map-footprints-layer');
      if (!layer) return;
      layer.innerHTML = '';

      const steps = [];
      for (let i = 0; i < points.length - 1; i++) {
        const p1 = points[i];
        const p2 = points[i + 1];
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const count = Math.max(3, Math.floor(dist / 24));
        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x) * (180 / Math.PI);
        for (let s = 1; s <= count; s++) {
          const t = s / (count + 1);
          const side = s % 2 === 0 ? 4 : -4;
          const nx = -Math.sin(Math.atan2(p2.y - p1.y, p2.x - p1.x)) * side;
          const ny = Math.cos(Math.atan2(p2.y - p1.y, p2.x - p1.x)) * side;
          steps.push({
            x: p1.x + (p2.x - p1.x) * t + nx,
            y: p1.y + (p2.y - p1.y) * t + ny,
            angle: angle
          });
        }
      }

      const self = this;
      const reduced = document.body.classList.contains('reduced-motion') ||
        (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

      steps.forEach(function (step, idx) {
        const delay = reduced ? 0 : idx * 65;
        const timer = setTimeout(function () {
          const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          g.setAttribute('class', 'footprint-step');
          g.setAttribute('transform', 'translate(' + step.x.toFixed(1) + ',' + step.y.toFixed(1) + ') rotate(' + step.angle.toFixed(1) + ')');
          g.innerHTML = '<ellipse cx="0" cy="0" rx="5.2" ry="2.6" fill="#4c351e" opacity="0.88" /><circle cx="-5.8" cy="0" r="1.9" fill="#4c351e" opacity="0.82" />';
          layer.appendChild(g);
        }, delay);
        self.footprintTimers.push(timer);
      });
    },

    renderZoneBackdrop(zoneId, state) {
      if (zoneId === 'castle') {
        return `
          <!-- 城堡外墙轮廓与黑湖边缘 -->
          <path d="M90 102 L205 64 L320 96 L480 72 L640 96 L755 64 L870 102 L870 436 L720 458 L480 444 L240 458 L90 436 Z"
                fill="rgba(218,199,162,0.42)" stroke="#6d5434" stroke-width="2" stroke-dasharray="6 4" />
          <!-- 大礼堂长厅框 -->
          <rect x="392" y="330" width="176" height="80" rx="8" fill="rgba(182,154,104,0.22)" stroke="#5c4427" stroke-width="1.6" />
          <!-- 主楼梯旋转阶梯示意 -->
          <g stroke="#5e4629" stroke-width="1.3" fill="none">
            <rect x="444" y="242" width="72" height="52" rx="4" fill="rgba(182,154,104,0.18)" />
            <line x1="452" y1="254" x2="508" y2="254" />
            <line x1="452" y1="264" x2="508" y2="264" />
            <line x1="452" y1="274" x2="508" y2="274" />
            <line x1="452" y1="284" x2="508" y2="284" />
          </g>
          <!-- 西塔与东塔圆形塔楼轮廓 -->
          <circle cx="205" cy="150" r="46" fill="rgba(165,140,98,0.18)" stroke="#5c4427" stroke-width="1.5" />
          <circle cx="755" cy="155" r="46" fill="rgba(165,140,98,0.18)" stroke="#5c4427" stroke-width="1.5" />
          <!-- 图书馆长廊 -->
          <rect x="396" y="124" width="168" height="68" rx="6" fill="rgba(165,140,98,0.18)" stroke="#5c4427" stroke-width="1.4" />
          <!-- 墨线连接走廊 -->
          <g stroke="#4c3720" stroke-width="2.4" stroke-dasharray="5 5" fill="none" opacity="0.82">
            <path d="M480 370 L480 268 L480 160" />
            <path d="M480 268 L315 245 L205 150" />
            <path d="M480 268 L645 245 L755 155" />
            <path d="M480 370 L335 370" />
            <path d="M480 370 L625 370" />
          </g>
          <!-- 楼层与通道标签 -->
          <g fill="#5b452a" font-size="12" font-family="serif">
            <text x="480" y="308" text-anchor="middle">主楼梯 · 旋转石阶</text>
            <text x="335" y="394" text-anchor="middle">↙ 阶梯通往地下</text>
            <text x="625" y="394" text-anchor="middle">大门通往户外 ↘</text>
            <text x="205" y="212" text-anchor="middle">西塔五层</text>
            <text x="755" y="216" text-anchor="middle">东塔七层</text>
          </g>
          <!-- 南侧黑湖边缘 -->
          <path d="M48 486 Q260 462 480 482 T912 478 L912 528 L48 528 Z" fill="rgba(68,94,116,0.28)" stroke="#496074" stroke-width="1.4" />
          <text x="480" y="510" text-anchor="middle" fill="#3a4e60" font-size="13" font-family="serif" letter-spacing="4">黑 湖 岸 缘</text>
        `;
      }

      if (zoneId === 'underground') {
        return `
          <!-- 地窖与湖底石壁轮廓 -->
          <path d="M110 92 L850 92 L850 434 L110 434 Z" fill="rgba(182,167,138,0.34)" stroke="#5b462b" stroke-width="1.8" stroke-dasharray="8 4" />
          <!-- 西侧黑湖水下石壁 -->
          <path d="M48 112 Q125 220 96 340 Q82 420 130 475 L48 475 Z" fill="rgba(49,88,82,0.3)" stroke="#355e57" stroke-width="1.5" />
          <text x="86" y="295" text-anchor="middle" fill="#2c4e48" font-size="12" font-family="serif" transform="rotate(-90 86 295)">黑 湖 水 下 石 壁</text>
          <!-- 地窖房间框 -->
          <rect x="394" y="138" width="172" height="74" rx="6" fill="rgba(154,132,96,0.2)" stroke="#5c4427" stroke-width="1.5" />
          <rect x="148" y="306" width="154" height="76" rx="8" fill="rgba(68,108,94,0.18)" stroke="#355e57" stroke-width="1.5" />
          <rect x="668" y="306" width="154" height="76" rx="18" fill="rgba(184,144,68,0.18)" stroke="#6d5024" stroke-width="1.5" />
          <!-- 墨线通道 -->
          <g stroke="#4c3720" stroke-width="2.4" stroke-dasharray="5 5" fill="none" opacity="0.84">
            <path d="M480 95 L480 175 L480 295" />
            <path d="M480 295 L345 325 L225 345" />
            <path d="M480 295 L615 325 L745 345" />
          </g>
          <g fill="#5b452a" font-size="12" font-family="serif">
            <text x="480" y="80" text-anchor="middle">↑ 石阶通往城堡大礼堂</text>
            <text x="480" y="282" text-anchor="middle">地窖十字廊 · 地下一层</text>
            <text x="225" y="402" text-anchor="middle">地下二层 · 湖底拱厅</text>
            <text x="745" y="402" text-anchor="middle">地下一层 · 橡木酒窖</text>
          </g>
        `;
      }

      /* 户外区域：城堡南门轮廓、黑湖、庭院石径、温室、禁林及完成后的路线 */
      const forestDone = state && state.forestCompleted;
      const revealedRoute = forestDone
        ? `
          <g class="revealed-forest-route">
            <path d="M760 120 Q815 108 848 82 Q872 68 892 78" fill="none" stroke="#8e2323" stroke-width="3" stroke-dasharray="6 4" />
            <circle cx="892" cy="78" r="7" fill="#c9953c" stroke="#5c3d12" stroke-width="1.8" />
            <text x="854" y="60" text-anchor="middle" fill="#7c2020" font-size="12" font-weight="bold" font-family="serif">★ 走失的提灯 · 林间空地</text>
          </g>
        `
        : '';

      return `
        <!-- 城堡北侧轮廓 -->
        <path d="M180 76 L260 54 L365 68 L415 148 L225 186 Z" fill="rgba(148,128,94,0.32)" stroke="#5c4427" stroke-width="1.8" />
        <text x="298" y="122" text-anchor="middle" fill="#4f3b22" font-size="13" font-family="serif">城堡正门与石阶</text>
        <!-- 黑湖岸线 -->
        <path d="M48 228 Q210 250 280 345 Q335 425 460 470 L48 470 Z" fill="rgba(64,92,114,0.3)" stroke="#486378" stroke-width="1.8" />
        <text x="176" y="388" text-anchor="middle" fill="#32485a" font-size="15" font-family="serif" letter-spacing="5">黑 湖</text>
        <!-- 禁林边缘树影 -->
        <path d="M635 56 Q760 42 910 62 L910 202 Q770 185 680 140 Z" fill="rgba(48,68,54,0.22)" stroke="#3e5945" stroke-width="1.5" stroke-dasharray="5 4" />
        <text x="836" y="168" text-anchor="middle" fill="#354d3c" font-size="12" font-family="serif">禁林北坡 · 银桦林</text>
        <!-- 温室玻璃棚轮廓 -->
        <rect x="632" y="236" width="116" height="68" rx="14" fill="rgba(96,136,112,0.2)" stroke="#466854" stroke-width="1.6" />
        <!-- 户外石子路与草径 -->
        <g stroke="#4c3720" stroke-width="2.4" stroke-dasharray="5 5" fill="none" opacity="0.84">
          <path d="M310 175 L430 220 L565 225 L690 270" />
          <path d="M565 225 L645 155 L760 120" />
        </g>
        <text x="430" y="246" text-anchor="middle" fill="#5b452a" font-size="12" font-family="serif">钟楼庭院</text>
        <text x="310" y="162" text-anchor="middle" fill="#5b452a" font-size="11.5" font-family="serif">↖ 返回城堡</text>
        ${revealedRoute}
      `;
    },

    render() {
      const app = window.HogwartsApp;
      const state = app.State.get();
      const DATA = app.DATA;
      const zoneMeta = DATA.ZONES[this.zone];

      const zoneLocations = Object.values(DATA.LOCATIONS).filter((loc) => loc.zone === this.zone);

      const chapterDestinations = app.getChapterObjective().destinations;
      const BUILT_3D_IDS = { great_hall: true, potions: true, forbidden_forest: true, library: true };
      const nodesHtml = zoneLocations.map((loc) => {
        const isCurrent = state.currentLocation === loc.id;
        const isVisited = state.visitedLocations.includes(loc.id);
        const isSelected = this.selectedLocationId === loc.id;
        const isBuilt3D = Boolean(BUILT_3D_IDS[loc.id]);
        const isChapterTarget = chapterDestinations.includes(loc.id);

        const classes = ['map-node'];
        if (isCurrent) classes.push('is-current');
        if (isVisited) classes.push('is-visited');
        if (isSelected) classes.push('is-selected');

        let statusText = isCurrent ? '当前位置' : (isVisited ? '已到访' : '未探索');
        if (isBuilt3D) {
          statusText = '3D 实景已开放 · ' + statusText;
        } else {
          statusText = '2D 手册区（3D 待建）· ' + statusText;
        }

        if (isChapterTarget) statusText += ' · 主线目的地';
        const chapterMark = isChapterTarget
          ? `<text x="${loc.coords.x - 19}" y="${loc.coords.y - 15}" text-anchor="end"
                 font-size="12" fill="#6a3d13" font-weight="700" aria-hidden="true">◆ 主线</text>`
          : '';
        const badge = isCurrent
          ? `<g transform="translate(${loc.coords.x}, ${loc.coords.y - 34})">
               <rect x="-36" y="-12" width="72" height="20" rx="10" fill="#8e2323" stroke="#f0d59c" stroke-width="1.2" />
               <text x="0" y="2" text-anchor="middle" fill="#f9f2e3" font-size="11" font-weight="600">你在这里</text>
             </g>`
          : '';

        const builtMark = isBuilt3D
          ? `<text x="${loc.coords.x + 17}" y="${loc.coords.y - 12}" font-size="11" fill="#2d6b45" font-weight="700" aria-hidden="true">3D</text>`
          : '';

        const houseMark = (loc.houseId && state.house === loc.houseId)
          ? `<text x="${loc.coords.x + 17}" y="${loc.coords.y - 12}" font-size="13" fill="#8e2323" aria-hidden="true">★</text>`
          : '';

        return `
          <g
            class="${classes.join(' ')}"
            data-location-id="${loc.id}"
            tabindex="0"
            role="button"
            aria-label="${loc.name}（${loc.floorLabel}，${statusText}）"
          >
            <circle class="node-focus-halo" cx="${loc.coords.x}" cy="${loc.coords.y}" r="24" fill="none" stroke="#8e2323" stroke-width="2.5" stroke-dasharray="4 3" opacity="0" />
            <circle class="node-ring" cx="${loc.coords.x}" cy="${loc.coords.y}" r="16" fill="#f5ead3" stroke="#5a4122" stroke-width="2" />
            <circle class="node-core" cx="${loc.coords.x}" cy="${loc.coords.y}" r="9" fill="#7c6240" />
            ${badge}
            ${builtMark}
            ${chapterMark}
            ${houseMark}
            <g transform="translate(${loc.coords.x}, ${loc.coords.y + 30})">
              <rect x="-54" y="-11" width="108" height="22" rx="4" fill="rgba(245,234,211,0.9)" stroke="rgba(108,82,46,0.45)" stroke-width="1" />
              <text x="0" y="4" text-anchor="middle" fill="#2c2114" font-size="12.5" font-weight="600" font-family="serif">${loc.name}</text>
            </g>
          </g>
        `;
      }).join('');

      this.canvasEl.innerHTML = `
        <svg class="parchment-map-svg" viewBox="0 0 960 540" role="group" aria-label="${zoneMeta.label}区域羊皮纸地图">
          <defs>
            <linearGradient id="parchmentBase" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#f2e6cc" />
              <stop offset="52%" stop-color="#e8d6b3" />
              <stop offset="100%" stop-color="#dcc59b" />
            </linearGradient>
            <radialGradient id="parchmentEdge" cx="50%" cy="50%" r="68%">
              <stop offset="72%" stop-color="#b89865" stop-opacity="0" />
              <stop offset="100%" stop-color="#7c5d31" stop-opacity="0.34" />
            </radialGradient>
          </defs>

          <!-- 羊皮纸底图与双线卷边 -->
          <rect x="14" y="14" width="932" height="512" rx="14" fill="url(#parchmentBase)" stroke="#8c6d3f" stroke-width="2.5" />
          <rect x="24" y="24" width="912" height="492" rx="10" fill="url(#parchmentEdge)" stroke="#a38251" stroke-width="1" stroke-dasharray="3 3" />

          <!-- 左上角区域铭牌 -->
          <g transform="translate(46, 46)">
            <text x="0" y="14" fill="#3a2a17" font-size="18" font-weight="700" font-family="serif">${zoneMeta.label} · 霍格沃茨平面图</text>
            <text x="0" y="33" fill="#6b5537" font-size="12">${zoneMeta.subtitle}</text>
          </g>

          <!-- 右下角古典罗盘 -->
          <g transform="translate(888, 474)" stroke="#6e5330" fill="none" opacity="0.72">
            <circle cx="0" cy="0" r="22" stroke-width="1.2" />
            <path d="M0 -20 L4 0 L0 20 L-4 0 Z" fill="#6e5330" />
            <path d="M-20 0 L0 -4 L20 0 L0 4 Z" stroke-width="1" />
            <text x="0" y="-25" text-anchor="middle" fill="#5b4324" font-size="10" font-family="serif" stroke="none">N</text>
          </g>

          <!-- 当前区域建筑轮廓与墨线路径 -->
          ${this.renderZoneBackdrop(this.zone, state)}

          <!-- 动态墨迹脚印层 -->
          <g id="map-footprints-layer"></g>

          <!-- 交互地点节点层 -->
          <g id="map-nodes-layer">${nodesHtml}</g>
        </svg>
      `;

      const self = this;
      this.canvasEl.querySelectorAll('.map-node').forEach(function (node) {
        const locId = node.getAttribute('data-location-id');
        node.addEventListener('click', function (e) {
          e.stopPropagation();
          if (self.dragMoved) return;
          if (self.onSelectLocation) self.onSelectLocation(locId);
        });
        node.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (self.onSelectLocation) self.onSelectLocation(locId);
          }
        });
      });

      this.applyTransform();
    }
  };

  window.HogwartsApp.Map = MapController;
})();
