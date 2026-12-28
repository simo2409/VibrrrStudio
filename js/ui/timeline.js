/** The large drawing of the pattern: shows it, selects steps and edits them by dragging the handle. */
import {SHAPES, clamp, isPause, levelAt, startTimes, totalDuration} from '../model.js';
import {$} from './dom.js';

const PADDING = 14;
const AXIS_HEIGHT = 24;
const MIN_TIME_SPAN = 300; // ms; keeps very short patterns from filling the whole width
const TAP_REACH = 14; // px around a narrow tap that still select it
const TICK_SPACING = 62; // px, minimum
const TICK_STEPS = [50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000, 50000];

const formatTick = time => {
  if (time === 0) return '0 ms';
  return time >= 1000 ? `${time / 1000} s` : String(time);
};
const formatTotal = time => time >= 1000 ? `${(time / 1000).toFixed(2)} s` : `${time} ms`;

/** The outline of a step: its intensity envelope, mirrored around the middle. */
function outlinePath(step, x, width, {middle, amplitude}) {
  const height = amplitude * step.intensity / 100;
  const points = SHAPES[step.shape];
  const top = points.map(([t, level]) => `${x + t * width},${middle - height * level}`);
  const bottom = points.map(([t, level]) => `${x + t * width},${middle + height * level}`).reverse();
  return `M${[...top, ...bottom].join('L')}Z`;
}

/** The wave inside a step: the denser it is, the higher the frequency. */
function wavePath(step, x, width, {middle, amplitude}) {
  const height = amplitude * step.intensity / 100 * 0.82;
  const wavelength = 20 - 0.155 * step.sharpness;
  const cycles = Math.max(1, Math.round(width / wavelength));
  const samples = cycles * 8;
  const points = Array.from({length: samples + 1}, (_, i) => {
    const t = i / samples;
    const y = middle - Math.sin(t * cycles * 2 * Math.PI) * height * levelAt(step.shape, t);
    return `${(x + width * t).toFixed(1)},${y.toFixed(1)}`;
  });
  return `M${points.join('L')}`;
}

/**
 * @param {object} options
 * @param {ReturnType<import('../store.js').createStore>} options.store
 * @param {() => void} options.onDragStart
 * @param {(changes: {duration: number, intensity: number}) => void} options.onDrag
 * @param {() => void} options.onDragEnd
 * @param {(index: number) => void} options.onSelect
 */
export function createTimeline({store, onDragStart, onDrag, onDragEnd, onSelect}) {
  const svg = $('timeline');
  let layout = null;
  let drag = null;
  let ignoreClick = false; // a drag ends with a click that must not select

  function measure() {
    const width = svg.clientWidth || 340;
    const height = svg.clientHeight || 200;
    // The scale stays put during a drag, or the handle would run away from the finger
    if (drag) return {...layout, width, height};
    const plotHeight = height - AXIS_HEIGHT;
    const span = Math.max(totalDuration(store.pattern.steps), MIN_TIME_SPAN);
    return {
      width,
      height,
      middle: plotHeight / 2 + 4,
      amplitude: plotHeight / 2 - 16,
      pixelsPerMs: (width - PADDING * 2 - 8) / span,
    };
  }

  const xOf = time => PADDING + time * layout.pixelsPerMs;

  function axis() {
    const {width, height, pixelsPerMs} = layout;
    const tickStep = TICK_STEPS.find(ms => ms * pixelsPerMs >= TICK_SPACING) ?? TICK_STEPS.at(-1);
    const lastTime = (width - PADDING * 2) / pixelsPerMs;
    let markup = '';
    for (let time = 0; time <= lastTime; time += tickStep) {
      const x = xOf(time);
      markup += `<line class="grid" x1="${x}" x2="${x}" y1="6" y2="${height - AXIS_HEIGHT}"/>`;
      const leavesRoomForTotal = x < width - 96;
      if (time === 0 || leavesRoomForTotal) {
        markup += `<text x="${x}" y="${height - 6}" text-anchor="${time ? 'middle' : 'start'}">${formatTick(time)}</text>`;
      }
    }
    const total = totalDuration(store.pattern.steps);
    if (total) {
      markup += `<text class="total" x="${width - PADDING + 4}" y="${height - 6}" text-anchor="end">${formatTotal(total)}</text>`;
    }
    return markup;
  }

  function stepMarkup(step, index, start) {
    const x = xOf(start);
    const {middle, pixelsPerMs} = layout;
    const width = Math.max(step.duration * pixelsPerMs, isPause(step) ? 1 : 4);
    const selected = index === store.state.selected ? ' selected' : '';
    const drawing = isPause(step)
      ? `<rect class="body" x="${x + 2}" y="${middle - 14}" width="${Math.max(1, width - 4)}" height="28" rx="6"/>`
      : `<path class="body" d="${outlinePath(step, x, width, layout)}"/><path class="wave" d="${wavePath(step, x, width, layout)}"/>`;
    return `<g class="${step.type}${selected}">${drawing}</g>`;
  }

  function handle(starts) {
    const {step} = store;
    if (!step) return '';
    const {width, middle, amplitude} = layout;
    const x = clamp(xOf(starts[store.state.selected] + step.duration), 0, width - 10);
    const y = isPause(step) ? middle : middle - amplitude * step.intensity / 100;
    return `<circle class="knob" cx="${x}" cy="${y}" r="8"/><circle class="handle" cx="${x}" cy="${y}" r="22"/>`;
  }

  function render() {
    layout = measure();
    const {steps} = store.pattern;
    const starts = startTimes(steps);
    svg.setAttribute('viewBox', `0 0 ${layout.width} ${layout.height}`);
    svg.innerHTML = [
      axis(),
      ...steps.map((step, i) => stepMarkup(step, i, starts[i])),
      steps.length ? '' : `<text x="${layout.width / 2}" y="${layout.middle}" text-anchor="middle">Add a step or tap a rhythm</text>`,
      handle(starts),
      '<line class="playhead" y1="4" visibility="hidden"/>',
    ].join('');
  }

  /** Moves the playhead and lights the step under it. */
  function showProgress(time) {
    const playhead = svg.querySelector('.playhead');
    if (!playhead) return;
    const {steps} = store.pattern;
    const starts = startTimes(steps);
    svg.querySelectorAll('g').forEach((group, i) => {
      const elapsed = time === null ? -1 : time - starts[i];
      // Very short taps stay lit a little longer, or nobody would see them
      group.classList.toggle('playing', elapsed >= 0 && elapsed < Math.max(60, steps[i]?.duration));
    });
    playhead.setAttribute('visibility', time === null ? 'hidden' : 'visible');
    if (time === null) return;
    playhead.setAttribute('x1', xOf(time));
    playhead.setAttribute('x2', xOf(time));
    playhead.setAttribute('y2', layout.height - AXIS_HEIGHT);
  }

  function pointerPosition(event) {
    const box = svg.getBoundingClientRect();
    return {x: event.clientX - box.left, y: event.clientY - box.top};
  }

  function stepAt(x) {
    const {steps} = store.pattern;
    const starts = startTimes(steps);
    const distances = steps.map((step, i) =>
      Math.max(0, xOf(starts[i]) - x, x - xOf(starts[i] + step.duration)));
    // Taps are narrow, so a near miss on one wins over the step under the finger
    const all = steps.map((_, i) => i);
    const taps = all.filter(i => steps[i].type === 'tap' && distances[i] < TAP_REACH);
    return (taps.length ? taps : all).reduce((best, i) => distances[i] < distances[best] ? i : best);
  }

  const isHandle = event => event.target.classList.contains('handle');

  svg.addEventListener('pointerdown', event => {
    if (!isHandle(event) || event.button) return;
    event.preventDefault();
    onDragStart();
    const {duration, intensity} = store.step;
    drag = {pointerId: event.pointerId, from: pointerPosition(event), duration, intensity};
    svg.setPointerCapture(event.pointerId);
  });

  svg.addEventListener('pointermove', event => {
    if (drag?.pointerId !== event.pointerId) return;
    const {x, y} = pointerPosition(event);
    const duration = drag.duration + (x - drag.from.x) / layout.pixelsPerMs;
    onDrag({
      duration: Math.round(duration / 5) * 5,
      intensity: drag.intensity - (y - drag.from.y) / layout.amplitude * 100,
    });
  });

  function endDrag(event) {
    if (drag?.pointerId !== event.pointerId) return;
    drag = null;
    ignoreClick = true;
    setTimeout(() => { ignoreClick = false; }, 50);
    onDragEnd();
  }
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);

  // Every render replaces the touched handle, so touch-action alone does not stop Android from
  // turning the drag into a scroll
  svg.addEventListener('touchstart', event => { if (isHandle(event)) event.preventDefault(); }, {passive: false});
  svg.addEventListener('touchmove', event => { if (drag) event.preventDefault(); }, {passive: false});

  svg.addEventListener('click', event => {
    if (!ignoreClick && store.pattern.steps.length) onSelect(stepAt(pointerPosition(event).x));
  });

  new ResizeObserver(render).observe(svg);

  return {render, showProgress};
}
