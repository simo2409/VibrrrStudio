/**
 * The pattern model: plain data and pure functions, no DOM.
 *
 * @typedef {'tap'|'continuous'|'pause'} StepType
 * @typedef {'steady'|'rise'|'fall'|'swell'} Shape
 *
 * @typedef {object} Step
 * @property {StepType} type
 * @property {number} duration   Milliseconds, within DURATION_LIMITS[type].
 * @property {number} intensity  Percent, 5–100. Unused by pauses.
 * @property {number} sharpness  Percent, 0–100. The interface calls it "Frequency". Unused by pauses.
 * @property {Shape} shape       How intensity evolves. Always "steady" unless the step is continuous.
 *
 * @typedef {object} Pattern
 * @property {string} id
 * @property {string} name
 * @property {Step[]} steps
 */

export const MAX_STEPS = 40;
export const MAX_NAME_LENGTH = 40;

export const DURATION_LIMITS = {tap: [10, 80], continuous: [80, 2000], pause: [20, 2000]};
export const INTENSITY_LIMITS = [5, 100];
export const SHARPNESS_LIMITS = [0, 100];

export const TYPE_LABELS = {tap: 'Tap', continuous: 'Continuous', pause: 'Pause'};

/** Intensity envelopes as [time, level] points, both 0–1. Levels between points are linear. */
export const SHAPES = {
  steady: [[0, 1], [1, 1]],
  rise: [[0, 0.15], [1, 1]],
  fall: [[0, 1], [1, 0.15]],
  swell: [[0, 0.15], [0.5, 1], [1, 0.15]],
};

export const tap = (duration, intensity, sharpness) =>
  ({type: 'tap', duration, intensity, sharpness, shape: 'steady'});

export const continuous = (duration, intensity, sharpness, shape = 'steady') =>
  ({type: 'continuous', duration, intensity, sharpness, shape});

export const pause = duration =>
  ({type: 'pause', duration, intensity: 60, sharpness: 50, shape: 'steady'});

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const isPause = step => step.type === 'pause';

export const newId = () => Math.random().toString(36).slice(2, 9);

/** Allowed [min, max] of one of a step's numeric properties. */
export function limitsFor(step, property) {
  if (property === 'duration') return DURATION_LIMITS[step.type];
  return property === 'intensity' ? INTENSITY_LIMITS : SHARPNESS_LIMITS;
}

/** Envelope level (0–1) of a shape at a point in time (0–1). */
export function levelAt(shape, time) {
  const points = SHAPES[shape];
  for (let i = 1; i < points.length; i++) {
    const [t0, level0] = points[i - 1];
    const [t1, level1] = points[i];
    if (time <= t1) return level0 + (level1 - level0) * (time - t0) / (t1 - t0);
  }
  return points.at(-1)[1];
}

export const totalDuration = steps => steps.reduce((sum, step) => sum + step.duration, 0);

/** Start time of every step, in milliseconds. */
export function startTimes(steps) {
  let time = 0;
  return steps.map(step => {
    const start = time;
    time += step.duration;
    return start;
  });
}

function toInteger(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number) : fallback;
}

const isKeyOf = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);

/** Turns untrusted data into a valid step. */
export function normalizeStep(raw) {
  const type = isKeyOf(DURATION_LIMITS, raw?.type) ? raw.type : 'continuous';
  const duration = clamp(toInteger(raw?.duration, 100), ...DURATION_LIMITS[type]);
  if (type === 'pause') return pause(duration);
  return {
    type,
    duration,
    intensity: clamp(toInteger(raw?.intensity, 80), ...INTENSITY_LIMITS),
    sharpness: clamp(toInteger(raw?.sharpness, 50), ...SHARPNESS_LIMITS),
    shape: type === 'continuous' && isKeyOf(SHAPES, raw?.shape) ? raw.shape : 'steady',
  };
}

/** Turns untrusted data into a valid pattern. */
export function normalizePattern(raw) {
  const steps = Array.isArray(raw?.steps) ? raw.steps : [];
  return {
    id: String(raw?.id || newId()),
    name: String(raw?.name ?? 'Untitled').slice(0, MAX_NAME_LENGTH),
    steps: steps.slice(0, MAX_STEPS).map(normalizeStep),
  };
}
