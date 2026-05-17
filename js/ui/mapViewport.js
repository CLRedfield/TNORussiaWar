const MIN_SCALE = 0.65;
const MAX_SCALE = 2.4;

window.SuperPointUI = window.SuperPointUI || {};

function createMapCamera() {
  return {
    x: 0,
    y: 0,
    scale: 1,
    isPanning: false,
    lastX: 0,
    lastY: 0,
    pointerId: null,
  };
}

function getMapTransform(camera) {
  return `translate(${camera.x}px, ${camera.y}px) scale(${camera.scale})`;
}

function resetMapCamera(camera) {
  camera.x = 0;
  camera.y = 0;
  camera.scale = 1;
}

function stepMapZoom(camera, direction, viewport) {
  const rect = viewport.getBoundingClientRect();
  const factor = direction > 0 ? 1.12 : 1 / 1.12;
  zoomAt(camera, factor, rect.width / 2, rect.height / 2);
}

function bindMapViewport({ viewport, canvas, camera, dragIgnoreSelector = "[data-node-id]" }) {
  if (!viewport || !canvas) {
    return;
  }

  applyMapTransform(canvas, camera);

  viewport.addEventListener("wheel", (event) => {
    event.preventDefault();
    const rect = viewport.getBoundingClientRect();
    const pointerX = event.clientX - rect.left;
    const pointerY = event.clientY - rect.top;
    const factor = event.deltaY < 0 ? 1.08 : 1 / 1.08;
    zoomAt(camera, factor, pointerX, pointerY);
    applyMapTransform(canvas, camera);
  }, { passive: false });

  viewport.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || (dragIgnoreSelector && event.target.closest(dragIgnoreSelector))) {
      return;
    }
    camera.isPanning = true;
    camera.pointerId = event.pointerId;
    camera.lastX = event.clientX;
    camera.lastY = event.clientY;
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add("is-panning");
  });

  viewport.addEventListener("pointermove", (event) => {
    if (!camera.isPanning || event.pointerId !== camera.pointerId) {
      return;
    }
    camera.x += event.clientX - camera.lastX;
    camera.y += event.clientY - camera.lastY;
    camera.lastX = event.clientX;
    camera.lastY = event.clientY;
    applyMapTransform(canvas, camera);
  });

  const stopPanning = (event) => {
    if (camera.pointerId !== event.pointerId) {
      return;
    }
    camera.isPanning = false;
    camera.pointerId = null;
    viewport.classList.remove("is-panning");
  };

  viewport.addEventListener("pointerup", stopPanning);
  viewport.addEventListener("pointercancel", stopPanning);
}

function applyMapTransform(canvas, camera) {
  canvas.style.transform = getMapTransform(camera);
}

function zoomAt(camera, factor, pointerX, pointerY) {
  const nextScale = clamp(camera.scale * factor, MIN_SCALE, MAX_SCALE);
  if (nextScale === camera.scale) {
    return;
  }

  const worldX = (pointerX - camera.x) / camera.scale;
  const worldY = (pointerY - camera.y) / camera.scale;
  camera.scale = nextScale;
  camera.x = pointerX - worldX * nextScale;
  camera.y = pointerY - worldY * nextScale;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

window.SuperPointUI.createMapCamera = createMapCamera;
window.SuperPointUI.getMapTransform = getMapTransform;
window.SuperPointUI.resetMapCamera = resetMapCamera;
window.SuperPointUI.stepMapZoom = stepMapZoom;
window.SuperPointUI.bindMapViewport = bindMapViewport;
