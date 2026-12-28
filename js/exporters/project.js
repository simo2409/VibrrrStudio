/** VibrrrStudio's own JSON format, described in docs/pattern-format.md. */
import {isPause, normalizePattern} from '../model.js';

const FORMAT = 'vibrrrstudio';

export function toProject({name, steps}) {
  return JSON.stringify({
    format: FORMAT,
    version: 1,
    name,
    steps: steps.map(step => isPause(step)
      ? {type: step.type, duration: step.duration}
      : {
          type: step.type,
          duration: step.duration,
          intensity: step.intensity / 100,
          sharpness: step.sharpness / 100,
          ...(step.type === 'continuous' && {shape: step.shape}),
        }),
  }, null, 2);
}

/** Early files used these names. */
const OLD_TYPES = {buzz: 'continuous'};
const OLD_SHAPES = {flat: 'steady', up: 'rise', down: 'fall', wave: 'swell'};

/**
 * Reads a project file. Out-of-range values are clamped.
 * @param {string} text
 * @returns {import('../model.js').Pattern}
 * @throws If the text is not a VibrrrStudio project.
 */
export function parseProject(text) {
  const data = JSON.parse(text);
  if (data?.format !== FORMAT || !Array.isArray(data.steps)) throw new Error('Not a VibrrrStudio project');
  return normalizePattern({
    name: data.name,
    steps: data.steps.map(step => ({
      type: OLD_TYPES[step?.type] ?? step?.type,
      duration: step?.duration,
      intensity: step?.intensity * 100,
      sharpness: step?.sharpness * 100,
      shape: OLD_SHAPES[step?.shape] ?? step?.shape,
    })),
  });
}
