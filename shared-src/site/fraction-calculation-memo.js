export function attachCalculationMemo(canvas, eraseButton) {
  const context = canvas.getContext('2d');
  const strokes = [];
  let active = null;
  let width = 0;
  let height = 0;

  function draw(from, to = from) {
    context.beginPath();
    if (from === to) {
      context.arc(from.x * width, from.y * height, 1.5, 0, 2 * Math.PI);
      context.fill();
    } else {
      context.moveTo(from.x * width, from.y * height);
      context.lineTo(to.x * width, to.y * height);
      context.stroke();
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return rect;
    const scale = window.devicePixelRatio || 1;
    const pixelsWide = Math.round(rect.width * scale);
    const pixelsHigh = Math.round(rect.height * scale);
    if (width === rect.width && height === rect.height && canvas.width === pixelsWide && canvas.height === pixelsHigh) return rect;
    width = rect.width;
    height = rect.height;
    canvas.width = pixelsWide;
    canvas.height = pixelsHigh;
    context.setTransform(pixelsWide / width, 0, 0, pixelsHigh / height, 0, 0);
    context.fillStyle = '#000';
    context.strokeStyle = '#000';
    context.lineWidth = 3;
    context.lineCap = 'round';
    for (const stroke of strokes) {
      draw(stroke[0]);
      for (let i = 1; i < stroke.length; i++) draw(stroke[i - 1], stroke[i]);
    }
    return rect;
  }

  function point(event, rect) {
    return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
  }

  function clear() {
    const pointer = active?.id;
    active = null;
    if (pointer !== undefined && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
    strokes.length = 0;
    context.clearRect(0, 0, width, height);
  }

  function extend(event) {
    if (active?.id !== event.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const samples = event.getCoalescedEvents?.();
    for (const sample of samples?.length ? samples : [event]) {
      const next = point(sample, rect);
      draw(active.stroke.at(-1), next);
      active.stroke.push(next);
    }
  }

  canvas.addEventListener('pointerdown', event => {
    if (active || event.button !== 0) return;
    const rect = resize();
    if (!rect.width || !rect.height) return;
    if (event.isTrusted) canvas.setPointerCapture(event.pointerId);
    const stroke = [point(event, rect)];
    strokes.push(stroke);
    active = { id: event.pointerId, stroke };
    draw(stroke[0]);
  });
  canvas.addEventListener('pointermove', extend);
  canvas.addEventListener('pointerup', event => {
    extend(event);
    if (active?.id === event.pointerId) active = null;
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, event => {
      if (active?.id === event.pointerId) active = null;
    });
  }
  eraseButton.addEventListener('click', clear);
  new ResizeObserver(resize).observe(canvas);
  return clear;
}
