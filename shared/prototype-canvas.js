/* Fixed desktop canvas for pages without the monitoring layout script. */
(function () {
  'use strict';
  const viewport = document.getElementById('prototype-viewport');
  const stage = document.getElementById('prototype-stage');
  const canvas = document.getElementById('prototype-canvas');
  if (!viewport || !stage || !canvas) return;

  function resizeCanvas() {
    const scale = Math.max(0.68, Math.min(viewport.clientWidth / 1920, viewport.clientHeight / 1080));
    stage.style.width = Math.round(1920 * scale) + 'px';
    stage.style.height = Math.round(1080 * scale) + 'px';
    canvas.style.transform = 'scale(' + scale + ')';
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
}());
