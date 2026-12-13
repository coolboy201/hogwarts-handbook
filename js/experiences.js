/* ============================================================
   js/experiences.js — 四段相互关联的交互体验（分院、休息室、魔药/温室/图书馆、禁林支线）
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  const Experiences = {
    /* 临时会话态（魔药步骤、分院答题进度、温室当前页、禁林当前步） */
    sortingSession: null,
    potionSession: { step: 0, smokeColor: '#9ab0c4', liquidColor: '#32485c', statusMsg: '请按配方顺序点击或拖入第一种材料。', statusType: '' },
    greenhousePage: 0,
    forestStage: 'intro', // intro | crossroads | wrong | ending
    forestWrongId: null,

    renderLocationDetail(locationId, container) {
      const app = window.HogwartsApp;
      const DATA = app.DATA;
      const state = app.State.get();
      const loc = DATA.LOCATIONS[locationId];
      if (!loc) return;

      const sceneSvg = app.Scenes.renderLocationScene(locationId);
      let primaryBtnHtml = '';
      let extraHtml = '';

      if (loc.actionType === 'sorting') {
        const label = state.house ? '查看分院结果' : '参加分院仪式';
        primaryBtnHtml = `<button type="button" class="brass-btn" id="exp-start-action">${label}</button>`;
      } else if (loc.actionType === 'house_room') {
        const house = DATA.HOUSES[loc.houseId];
        if (state.house === loc.houseId) {
          primaryBtnHtml = `<button type="button" class="brass-btn" id="exp-start-action">步入${house.name}休息室</button>`;
        } else {
          const hint = state.house
            ? `你已被分入${DATA.HOUSES[state.house].name}，此处保留外部参观介绍。`
            : '尚未参加分院仪式，目前只能停留在入口外侧参观。';
          extraHtml = `<p class="detail-desc" style="color:var(--brass-300);">${hint}</p>`;
          if (!state.house) {
            primaryBtnHtml = `<button type="button" class="secondary-btn" id="exp-jump-greathall">前往大礼堂分院</button>`;
          }
        }
      } else if (loc.actionType === 'potions') {
        const label = state.clues.potions ? '再次调配「夜雾澄明剂」' : '开始调配「夜雾澄明剂」';
        primaryBtnHtml = `<button type="button" class="brass-btn" id="exp-start-action">${label}</button>`;
      } else if (loc.actionType === 'greenhouse') {
        primaryBtnHtml = `<button type="button" class="brass-btn" id="exp-start-action">翻看植物观察册</button>`;
      } else if (loc.actionType === 'library') {
        primaryBtnHtml = `<button type="button" class="brass-btn" id="exp-start-action">展开旧巡查日志</button>`;
      } else if (loc.actionType === 'forest') {
        const unlocked = state.clues.potions && state.clues.library;
        extraHtml = this.renderForestChecklist(state);
        if (unlocked) {
          const label = state.forestCompleted ? '重温「走失的提灯」' : '提灯进入禁林';
          primaryBtnHtml = `<button type="button" class="brass-btn" id="exp-start-action">${label}</button>`;
        } else {
          primaryBtnHtml = `<button type="button" class="brass-btn" disabled>线索不足，暂不可入林</button>`;
        }
      }

      container.innerHTML = `
        <div class="scene-frame">${sceneSvg}</div>
        <p class="detail-desc">${loc.shortDesc}</p>
        <div class="detail-callout"><strong>地点细节：</strong>${loc.detail}</div>
        ${extraHtml}
        <div class="detail-primary-actions">${primaryBtnHtml}</div>
      `;

      const startBtn = container.querySelector('#exp-start-action');
      if (startBtn) {
        startBtn.addEventListener('click', () => {
          app.Sound.playPage();
          this.openExperience(locationId, container);
        });
      }

      const jumpGH = container.querySelector('#exp-jump-greathall');
      if (jumpGH) {
        jumpGH.addEventListener('click', () => app.navigateToLocation('great_hall'));
      }

      container.querySelectorAll('[data-jump-loc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          app.navigateToLocation(btn.getAttribute('data-jump-loc'));
        });
      });
    },

    renderForestChecklist(state) {
      const pOk = state.clues.potions;
      const lOk = state.clues.library;
      return `
        <ul class="clue-checklist" aria-label="禁林晚间支线解锁进度">
          <li>
            <span class="${pOk ? 'clue-status-ok' : 'clue-status-miss'}">${pOk ? '✓' : '○'}</span>
            <div>
              <div><strong>魔药教室线索</strong>：${pOk ? '已获得「夜雾澄明剂」锅底秘文' : '尚未完成夜雾澄明剂调配'}</div>
              ${!pOk ? '<button type="button" class="secondary-btn" style="margin-top:6px;min-height:32px;padding:4px 10px;font-size:12.5px;" data-jump-loc="potions">前往魔药教室</button>' : ''}
            </div>
          </li>
          <li>
            <span class="${lOk ? 'clue-status-ok' : 'clue-status-miss'}">${lOk ? '✓' : '○'}</span>
            <div>
              <div><strong>图书馆线索</strong>：${lOk ? '已辨认旧巡查日志页边记号' : '尚未翻阅旧巡查日志与页边记号'}</div>
              ${!lOk ? '<button type="button" class="secondary-btn" style="margin-top:6px;min-height:32px;padding:4px 10px;font-size:12.5px;" data-jump-loc="library">前往图书馆</button>' : ''}
            </div>
          </li>
        </ul>
      `;
    },

    openExperience(locationId, container) {
      const loc = window.HogwartsApp.DATA.LOCATIONS[locationId];
      if (!loc) return;
      if (loc.actionType === 'sorting') {
        const state = window.HogwartsApp.State.get();
        if (state.house) {
          this.renderSortingResult(container);
        } else {
          this.sortingSession = {
            index: 0,
            scores: { gryffindor: 0, slytherin: 0, ravenclaw: 0, hufflepuff: 0 },
            picks: [],
            tiedHouses: null
          };
          this.renderSortingQuestion(container);
        }
      } else if (loc.actionType === 'house_room') {
        this.renderHouseCommonRoom(loc.houseId, container);
      } else if (loc.actionType === 'potions') {
        this.potionSession = {
          step: 0,
          smokeColor: '#9ab0c4',
          liquidColor: '#32485c',
          statusMsg: '请按配方顺序点击或拖放三样材料到坩埚中。',
          statusType: ''
        };
        this.renderPotionsLab(container);
      } else if (loc.actionType === 'greenhouse') {
        this.renderGreenhouseBook(container);
      } else if (loc.actionType === 'library') {
        this.renderLibraryLog(container);
      } else if (loc.actionType === 'forest') {
        this.forestStage = 'intro';
        this.forestWrongId = null;
        this.renderForestQuest(container);
      }
    },

    /* ---------------- 1. 大礼堂与分院 ---------------- */
    renderSortingQuestion(container) {
      const app = window.HogwartsApp;
      const DATA = app.DATA;
      const s = this.sortingSession;
      const isTie = Boolean(s.tiedHouses);

      if (isTie) {
        const tb = DATA.TIEBREAKER_QUESTION;
        const buttons = s.tiedHouses.map((hId) => {
          const opt = tb.optionsByHouse[hId];
          return `<button type="button" class="choice-btn" data-tie-house="${hId}">${opt.text}</button>`;
        }).join('');

        container.innerHTML = `
          <div class="exp-header">
            <span class="exp-step-badge">${tb.scenario}</span>
            <button type="button" class="secondary-btn" id="exp-back-detail">返回介绍</button>
          </div>
          <div class="exp-card">
            <h3 class="exp-question-title">${tb.prompt}</h3>
            <div class="choice-list">${buttons}</div>
          </div>
        `;

        container.querySelector('#exp-back-detail').addEventListener('click', () => this.renderLocationDetail('great_hall', container));
        container.querySelectorAll('[data-tie-house]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const chosenHouse = btn.getAttribute('data-tie-house');
            const opt = tb.optionsByHouse[chosenHouse];
            s.scores[chosenHouse] += 2;
            s.picks.push({ weights: { [chosenHouse]: 3 }, reason: opt.reason });
            this.finalizeSorting(chosenHouse, container);
          });
        });
        return;
      }

      const q = DATA.SORTING_QUESTIONS[s.index];
      const optsHtml = q.options.map((opt, idx) => `
        <button type="button" class="choice-btn" data-opt-idx="${idx}">${opt.text}</button>
      `).join('');

      container.innerHTML = `
        <div class="exp-header">
          <span class="exp-step-badge">${q.scenario}（${s.index + 1}/4）</span>
          <button type="button" class="secondary-btn" id="exp-back-detail">返回介绍</button>
        </div>
        <div class="exp-card">
          <h3 class="exp-question-title">${q.prompt}</h3>
          <div class="choice-list">${optsHtml}</div>
        </div>
      `;

      container.querySelector('#exp-back-detail').addEventListener('click', () => this.renderLocationDetail('great_hall', container));
      container.querySelectorAll('[data-opt-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          app.Sound.playPage();
          const idx = Number(btn.getAttribute('data-opt-idx'));
          const opt = q.options[idx];
          Object.keys(opt.weights).forEach((hId) => {
            s.scores[hId] += opt.weights[hId];
          });
          s.picks.push({ weights: opt.weights, reason: opt.reason });
          s.index += 1;

          if (s.index < DATA.SORTING_QUESTIONS.length) {
            this.renderSortingQuestion(container);
          } else {
            const maxScore = Math.max(...Object.values(s.scores));
            const topHouses = Object.keys(s.scores).filter((h) => s.scores[h] === maxScore);
            if (topHouses.length > 1) {
              s.tiedHouses = topHouses;
              this.renderSortingQuestion(container);
            } else {
              this.finalizeSorting(topHouses[0], container);
            }
          }
        });
      });
    },

    finalizeSorting(houseId, container) {
      const app = window.HogwartsApp;
      const s = this.sortingSession;
      /* 选出对该学院权重影响最大的两项选择 */
      const ranked = s.picks
        .map((p, i) => ({ score: (p.weights && p.weights[houseId]) || 0, reason: p.reason, order: i }))
        .sort((a, b) => b.score - a.score || b.order - a.order);
      const topTwoReasons = ranked.slice(0, 2).map((r) => r.reason);

      app.State.setHouse(houseId, topTwoReasons);
      app.Sound.playChime();
      app.pulseHandbook('分院结果已写入入学手册！');
      app.Map.render();
      this.renderSortingResult(container);
    },

    renderSortingResult(container) {
      const app = window.HogwartsApp;
      const state = app.State.get();
      const house = app.DATA.HOUSES[state.house];
      if (!house) return;

      const reasonsHtml = (state.sortingReasons || []).map((r) => `<li>${r}</li>`).join('');
      container.innerHTML = `
        <div class="exp-header">
          <span class="exp-step-badge">分院结果已记入手册</span>
          <button type="button" class="secondary-btn" id="exp-back-detail">返回介绍</button>
        </div>
        <div class="house-banner house-${house.id}">
          <div style="font-size:13px;color:var(--brass-300);letter-spacing:0.12em;">学院归属</div>
          <h3>${house.name}</h3>
          <p style="margin:0;font-size:13.5px;color:var(--paper-200);">「${house.motto}」</p>
        </div>
        <div class="exp-card">
          <div style="font-weight:600;color:var(--brass-300);margin-bottom:6px;">最影响本次分院的两项选择：</div>
          <ul class="reason-list">${reasonsHtml}</ul>
        </div>
        <div class="detail-primary-actions">
          <button type="button" class="brass-btn" id="exp-go-house">前往${house.name}休息室</button>
        </div>
      `;

      container.querySelector('#exp-back-detail').addEventListener('click', () => this.renderLocationDetail('great_hall', container));
      container.querySelector('#exp-go-house').addEventListener('click', () => app.navigateToLocation(house.locationId));
    },

    /* ---------------- 2. 四个学院公共休息室 ---------------- */
    renderHouseCommonRoom(houseId, container) {
      const app = window.HogwartsApp;
      const house = app.DATA.HOUSES[houseId];
      const state = app.State.get();
      const obj = house.object;
      const alreadyInspected = state.observations.includes(obj.id);
      const sceneSvg = app.Scenes.renderLocationScene(houseId);

      container.innerHTML = `
        <div class="exp-header">
          <span class="exp-step-badge">${house.roomTitle}</span>
          <button type="button" class="secondary-btn" id="exp-back-detail">返回介绍</button>
        </div>
        <div class="scene-frame">
          ${sceneSvg}
          <button
            type="button"
            class="hotspot-btn"
            id="room-object-hotspot"
            style="left:${obj.hotspot.left};top:${obj.hotspot.top};transform:translate(-50%,-50%);"
            aria-label="查看房间独有物件：${obj.name}"
          >
            <span class="hotspot-dot" aria-hidden="true"></span>
            <span>${obj.name}</span>
          </button>
        </div>
        <p class="detail-desc">${house.roomAtmosphere}</p>
        <div id="room-object-panel" class="exp-card" ${alreadyInspected ? '' : 'hidden'}>
          <div style="font-weight:600;color:var(--brass-300);margin-bottom:6px;">物件观察 · ${obj.name}</div>
          <p class="detail-desc" style="margin-bottom:8px;">${obj.description}</p>
          <div class="detail-callout" style="margin-bottom:0;"><strong>已收录进手册：</strong>${obj.note}</div>
        </div>
      `;

      container.querySelector('#exp-back-detail').addEventListener('click', () => this.renderLocationDetail(houseId, container));
      container.querySelector('#room-object-hotspot').addEventListener('click', () => {
        const panel = container.querySelector('#room-object-panel');
        panel.hidden = false;
        const added = app.State.addObservation(obj.id, obj.note);
        app.Sound.playChime();
        if (added) {
          app.pulseHandbook('休息室观察记录已收入手册！');
        }
      });
    },

    /* ---------------- 3A. 魔药教室（点击 + 拖放） ---------------- */
    renderPotionsLab(container) {
      const app = window.HogwartsApp;
      const P = app.DATA.POTION_DATA;
      const ps = this.potionSession;
      const state = app.State.get();

      const sceneSvg = app.Scenes.renderLocationScene('potions', {
        smokeColor: ps.smokeColor,
        liquidColor: ps.liquidColor
      });

      const recipeHtml = P.recipeLines.map((line) => `<div>${line}</div>`).join('');
      const ingHtml = P.ingredients.map((ing) => `
        <button
          type="button"
          class="ingredient-btn"
          draggable="true"
          data-ing-id="${ing.id}"
          ${ps.step >= 3 ? 'disabled' : ''}
        >
          <span>${ing.name}</span>
          <span class="ingredient-sub">${ing.sub}</span>
        </button>
      `).join('');

      const clueBox = state.clues.potions
        ? `<div class="detail-callout"><strong>已记录线索：</strong>${P.clueText}</div>`
        : '';

      container.innerHTML = `
        <div class="exp-header">
          <span class="exp-step-badge">魔药实践 · 步骤 ${Math.min(ps.step, 3)}/3</span>
          <button type="button" class="secondary-btn" id="exp-back-detail">返回介绍</button>
        </div>
        <div class="potion-recipe-box">
          <h4>原创配方：${P.name}</h4>
          ${recipeHtml}
        </div>
        <div class="cauldron-dropzone" id="cauldron-dropzone" aria-label="坩埚投放区，可点击材料或拖拽到此处">
          <div class="scene-frame" style="margin-bottom:8px;">${sceneSvg}</div>
          <p class="cauldron-status ${ps.statusType}" id="cauldron-status" aria-live="polite">${ps.statusMsg}</p>
        </div>
        <div class="ingredient-grid" aria-label="魔药材料架">${ingHtml}</div>
        ${clueBox}
        <div class="detail-primary-actions">
          <button type="button" class="secondary-btn" id="btn-reset-cauldron">清空坩埚重试</button>
          ${state.clues.potions ? '<button type="button" class="brass-btn" id="btn-goto-library">前往图书馆核对日志</button>' : ''}
        </div>
      `;

      const handleAdd = (ingId) => {
        if (ps.step >= 3) return;
        const expected = P.correctOrder[ps.step];
        if (ingId === expected) {
          const reaction = P.stepSuccess[ps.step];
          ps.smokeColor = reaction.smokeColor;
          ps.liquidColor = reaction.liquidColor;
          ps.statusMsg = reaction.message;
          ps.statusType = 'is-success';
          ps.step += 1;
          app.Sound.playPotionOk();
          if (ps.step === 3) {
            const added = app.State.setClue('potions', P.clueText);
            if (added) {
              app.pulseHandbook('魔药课线索已写入手册！');
              app.Map.render();
            }
          }
        } else {
          ps.smokeColor = ingId === 'wormwood' ? '#9c73a6' : '#85917a';
          ps.liquidColor = '#4a3d4f';
          if (P.wrongHints[ingId]) {
            ps.statusMsg = P.wrongHints[ingId];
          } else {
            ps.statusMsg = P.wrongHints['wrong_order_step' + ps.step];
          }
          ps.statusType = 'is-error';
          app.Sound.playPotionErr();
        }
        this.renderPotionsLab(container);
      };

      container.querySelector('#exp-back-detail').addEventListener('click', () => this.renderLocationDetail('potions', container));
      container.querySelector('#btn-reset-cauldron').addEventListener('click', () => {
        this.potionSession = {
          step: 0,
          smokeColor: '#9ab0c4',
          liquidColor: '#32485c',
          statusMsg: '已清空坩埚，请从第一步重新调配。',
          statusType: ''
        };
        this.renderPotionsLab(container);
      });

      const gotoLib = container.querySelector('#btn-goto-library');
      if (gotoLib) {
        gotoLib.addEventListener('click', () => app.navigateToLocation('library'));
      }

      const dropzone = container.querySelector('#cauldron-dropzone');
      container.querySelectorAll('[data-ing-id]').forEach((btn) => {
        const ingId = btn.getAttribute('data-ing-id');
        btn.addEventListener('click', () => handleAdd(ingId));
        btn.addEventListener('dragstart', (e) => {
          if (e.dataTransfer) {
            e.dataTransfer.setData('text/plain', ingId);
          }
        });
      });

      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('is-dragover');
      });
      dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('is-dragover');
        const ingId = e.dataTransfer && e.dataTransfer.getData('text/plain');
        if (ingId) handleAdd(ingId);
      });
    },

    /* ---------------- 3B. 温室植物观察册（3 页可翻阅） ---------------- */
    renderGreenhouseBook(container) {
      const app = window.HogwartsApp;
      const pages = app.DATA.GREENHOUSE_PAGES;
      const page = pages[this.greenhousePage];

      /* 记录翻阅过的页面，读完 3 页收录观察 */
      const readSet = app.State.markGreenhousePage(page.page);
      if (readSet.length >= 3) {
        const added = app.State.addObservation(
          'greenhouse_book',
          '温室植物观察册笔记：月露草用于澄明药液，沼洼白藓藏着低洼湿泥，而萤火苔常附生在向东的三叉银桦上。'
        );
        if (added) app.pulseHandbook('植物观察册笔记已收入手册！');
      }

      container.innerHTML = `
        <div class="exp-header">
          <span class="exp-step-badge">植物观察册 · 第 ${page.page}/${pages.length} 页</span>
          <button type="button" class="secondary-btn" id="exp-back-detail">返回介绍</button>
        </div>
        <article class="parchment-book">
          <div style="font-size:12px;color:#7a5b2b;margin-bottom:4px;">${page.tag}</div>
          <h4>${page.title}</h4>
          <p>${page.body}</p>
          <p style="font-size:12.8px;color:#5d4729;border-top:1px dashed rgba(122,91,43,0.4);padding-top:8px;margin-bottom:0;">${page.note}</p>
          <div class="book-pager">
            <button type="button" class="secondary-btn" id="gh-prev" ${this.greenhousePage === 0 ? 'disabled' : ''}>上一页</button>
            <span style="font-size:12.5px;color:#5c4424;">已阅 ${readSet.length}/3 页</span>
            <button type="button" class="secondary-btn" id="gh-next" ${this.greenhousePage === pages.length - 1 ? 'disabled' : ''}>下一页</button>
          </div>
        </article>
      `;

      container.querySelector('#exp-back-detail').addEventListener('click', () => this.renderLocationDetail('greenhouse', container));
      container.querySelector('#gh-prev').addEventListener('click', () => {
        if (this.greenhousePage > 0) {
          this.greenhousePage -= 1;
          app.Sound.playPage();
          this.renderGreenhouseBook(container);
        }
      });
      container.querySelector('#gh-next').addEventListener('click', () => {
        if (this.greenhousePage < pages.length - 1) {
          this.greenhousePage += 1;
          app.Sound.playPage();
          this.renderGreenhouseBook(container);
        }
      });
    },

    /* ---------------- 3C. 图书馆旧巡查日志 ---------------- */
    renderLibraryLog(container) {
      const app = window.HogwartsApp;
      const log = app.DATA.LIBRARY_LOG;
      const state = app.State.get();
      const found = state.clues.library;

      container.innerHTML = `
        <div class="exp-header">
          <span class="exp-step-badge">旧档抄本</span>
          <button type="button" class="secondary-btn" id="exp-back-detail">返回介绍</button>
        </div>
        <article class="parchment-book">
          <h4>${log.title}</h4>
          <p>${log.excerpt}</p>
          <button type="button" class="margin-mark-btn" id="btn-inspect-margin">
            <span aria-hidden="true">||| 🏮</span>
            <span>${found ? '已辨认页边反复描过的记号' : log.marginTitle}</span>
          </button>
          <div id="margin-detail-box" style="margin-top:10px;padding-top:10px;border-top:1px dashed rgba(122,91,43,0.45);" ${found ? '' : 'hidden'}>
            <p style="margin:0;font-weight:600;color:#3d270e;">${log.marginDetail}</p>
          </div>
        </article>
        ${found ? `
          <div class="detail-primary-actions">
            <button type="button" class="brass-btn" id="btn-goto-forest">前往禁林入口</button>
          </div>
        ` : ''}
      `;

      container.querySelector('#exp-back-detail').addEventListener('click', () => this.renderLocationDetail('library', container));
      container.querySelector('#btn-inspect-margin').addEventListener('click', () => {
        const added = app.State.setClue('library', log.clueText);
        app.Sound.playChime();
        if (added) {
          app.pulseHandbook('旧巡查日志记号已写入手册！');
          app.Map.render();
        }
        this.renderLibraryLog(container);
      });

      const gotoForest = container.querySelector('#btn-goto-forest');
      if (gotoForest) {
        gotoForest.addEventListener('click', () => app.navigateToLocation('forbidden_forest'));
      }
    },

    /* ---------------- 4. 禁林晚间支线「走失的提灯」 ---------------- */
    renderForestQuest(container) {
      const app = window.HogwartsApp;
      const story = app.DATA.FOREST_STORY;
      const state = app.State.get();
      const sceneSvg = app.Scenes.renderLocationScene('forbidden_forest');

      if (this.forestStage === 'intro') {
        container.innerHTML = `
          <div class="exp-header">
            <span class="exp-step-badge">晚间支线 · ${story.title}</span>
            <button type="button" class="secondary-btn" id="exp-back-detail">离开林缘</button>
          </div>
          <div class="scene-frame">${sceneSvg}</div>
          <div class="exp-card">
            <p class="detail-desc" style="margin-bottom:0;">${story.intro}</p>
          </div>
          <div class="detail-primary-actions">
            <button type="button" class="brass-btn" id="forest-to-crossroads">循着铃声走向三岔路标</button>
          </div>
        `;
        container.querySelector('#exp-back-detail').addEventListener('click', () => this.renderLocationDetail('forbidden_forest', container));
        container.querySelector('#forest-to-crossroads').addEventListener('click', () => {
          app.Sound.playStep();
          this.forestStage = 'crossroads';
          this.renderForestQuest(container);
        });
        return;
      }

      if (this.forestStage === 'crossroads') {
        const optionsHtml = story.signposts.map((sp) => `
          <button type="button" class="choice-btn" data-signpost="${sp.id}">
            <div style="font-weight:600;color:var(--brass-300);margin-bottom:3px;">${sp.title}</div>
            <div style="font-size:13px;color:var(--paper-200);">${sp.desc}</div>
          </button>
        `).join('');

        container.innerHTML = `
          <div class="exp-header">
            <span class="exp-step-badge">三岔路标 · 依据线索抉择</span>
            <button type="button" class="secondary-btn" id="exp-back-detail">返回入口</button>
          </div>
          <div class="exp-card">
            <h3 class="exp-question-title">${story.crossroadsPrompt}</h3>
            <details style="margin-bottom:12px;font-size:13px;color:var(--paper-200);">
              <summary style="cursor:pointer;color:var(--brass-300);font-weight:600;">核对已收集的两条线索</summary>
              <div style="margin-top:8px;padding:10px;border-radius:6px;background:rgba(12,20,31,0.75);">
                <p style="margin:0 0 6px;">${state.clueTexts.potions || app.DATA.POTION_DATA.clueText}</p>
                <p style="margin:0;">${state.clueTexts.library || app.DATA.LIBRARY_LOG.clueText}</p>
              </div>
            </details>
            <div class="choice-list">${optionsHtml}</div>
          </div>
        `;

        container.querySelector('#exp-back-detail').addEventListener('click', () => this.renderLocationDetail('forbidden_forest', container));
        container.querySelectorAll('[data-signpost]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-signpost');
            const sp = story.signposts.find((item) => item.id === id);
            if (sp && sp.correct) {
              this.forestStage = 'ending';
              const newlyCompleted = app.State.completeForest(story.discoveryNote);
              app.Sound.playChime();
              if (newlyCompleted) {
                app.pulseHandbook('「走失的提灯」发现已写入手册，路线已标在地图上！');
              }
              app.Map.render();
            } else {
              this.forestStage = 'wrong';
              this.forestWrongId = id;
              app.Sound.playPotionErr();
            }
            this.renderForestQuest(container);
          });
        });
        return;
      }

      if (this.forestStage === 'wrong') {
        const sp = story.signposts.find((item) => item.id === this.forestWrongId);
        container.innerHTML = `
          <div class="exp-header">
            <span class="exp-step-badge">林间岔路</span>
            <button type="button" class="secondary-btn" id="exp-back-detail">返回入口</button>
          </div>
          <div class="exp-card">
            <h3 class="exp-question-title">${sp ? sp.title : '岔路'}</h3>
            <p class="detail-desc" style="margin-bottom:0;">${sp ? sp.feedback : ''}</p>
          </div>
          <div class="detail-primary-actions">
            <button type="button" class="brass-btn" id="forest-return-crossroads">退回三岔路标</button>
          </div>
        `;
        container.querySelector('#exp-back-detail').addEventListener('click', () => this.renderLocationDetail('forbidden_forest', container));
        container.querySelector('#forest-return-crossroads').addEventListener('click', () => {
          app.Sound.playStep();
          this.forestStage = 'crossroads';
          this.renderForestQuest(container);
        });
        return;
      }

      /* 结局：寻回提灯 */
      container.innerHTML = `
        <div class="exp-header">
          <span class="exp-step-badge">支线完成 · 路线已标于地图</span>
          <button type="button" class="secondary-btn" id="exp-back-detail">返回入口</button>
        </div>
        <div class="scene-frame">${sceneSvg}</div>
        <div class="exp-card">
          <h3 class="exp-question-title">${story.endingTitle}</h3>
          <p class="detail-desc">${story.endingBody}</p>
          <div class="detail-callout" style="margin-bottom:0;"><strong>手册新记录：</strong>${story.discoveryNote}</div>
        </div>
        <div class="detail-primary-actions">
          <button type="button" class="brass-btn" id="forest-free-explore">继续自由探索城堡</button>
        </div>
      `;
      container.querySelector('#exp-back-detail').addEventListener('click', () => this.renderLocationDetail('forbidden_forest', container));
      container.querySelector('#forest-free-explore').addEventListener('click', () => {
        app.closeDrawer();
      });
    }
  };

  window.HogwartsApp.Experiences = Experiences;
})();
