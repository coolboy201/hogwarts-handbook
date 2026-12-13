window.openNightTour = (() => {
  let active = false;
  return async (area, fallback, entered) => {
    if (active) return;
    active = true;
    const previousFocus = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.className = 'night-tour';
    dialog.setAttribute('aria-label', '霍格沃茨 3D 夜游');
    dialog.innerHTML = `
      <div class="night-canvas"></div>
      <header class="night-header">
        <div><p>霍格沃茨入学手册</p><h1>${area === 'lake' ? '黑湖' : '魔药教室'}</h1></div>
        <div class="night-tools">
          <button type="button" data-sound aria-pressed="false">开启环境音</button>
          <button type="button" data-exit>返回手册地图</button>
        </div>
      </header>
      <div class="night-crosshair" hidden aria-hidden="true"></div>
      <button type="button" class="night-action" hidden></button>
      <div class="night-load" role="status">正在点亮城堡的灯火…</div>
      <div class="night-panel" hidden></div>
      <footer class="night-footer">
        <output class="night-status" role="status"></output>
        <div class="night-controls" hidden>
          <button type="button" data-skip hidden>跳过渡船</button>
          <button type="button" data-walk hidden>开始探索</button>
          <button type="button" data-focus hidden>走近操作台</button>
          <button type="button" data-lab hidden>前往魔药教室</button>
        </div>
        <p class="night-help"></p>
      </footer>
      <div class="night-pad" hidden aria-label="移动">
        <button data-dir="KeyW" aria-label="向前">↑</button>
        <button data-dir="KeyA" aria-label="向左">←</button>
        <button data-dir="KeyS" aria-label="向后">↓</button>
        <button data-dir="KeyD" aria-label="向右">→</button>
      </div>`;
    document.body.append(dialog);
    let stop;
    function close(next) {
      if (!dialog.isConnected) return;
      stop?.();
      dialog.close();
      dialog.remove();
      active = false;
      entered?.();
      if (next) next();
      else previousFocus?.focus();
    }
    dialog.querySelector('[data-exit]').onclick = () => close();
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      close();
    });
    dialog.showModal();
    try {
      const { startTour } = await import('./tour.mjs?v=gate3');
      if (!dialog.isConnected) return;
      stop = await startTour(dialog, area, close);
      if (!dialog.isConnected) stop?.();
    } catch (error) {
      console.error('3D night tour failed to load', error);
      if (!dialog.isConnected) return;
      const status = dialog.querySelector('.night-load');
      if (status) status.textContent = '3D 场景暂时无法加载。';
      const button = dialog.querySelector('[data-exit]');
      button.textContent = '继续平面体验';
      button.onclick = () => close(fallback);
    }
  };
})();
