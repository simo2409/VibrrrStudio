/**
 * Converts steps into the lists of on and off times that navigator.vibrate() takes.
 * Pure functions, no DOM.
 */
import {clamp, isPause, levelAt} from './model.js';

/** Browsers may truncate longer lists: https://www.w3.org/TR/vibration/ */
export const MAX_LIST_LENGTH = 10;

const PULSE_WINDOW = 24; // ms
const MIN_PULSE = 6; // ms; shorter pulses may not move the motor
const FULL_POWER = 0.95; // above this level the motor simply stays on

/**
 * Browsers can only switch the motor on and off. With `simulateIntensity`, intensity becomes the
 * share of time the motor is on within short windows.
 * @returns {number[]} Alternating on and off milliseconds, starting with on.
 */
export function toOnOffList(steps, {simulateIntensity = false} = {}) {
  const list = [];
  const add = (isOn, duration) => {
    if (duration <= 0) return;
    const lastIsOn = list.length % 2 === 1;
    if (!list.length && !isOn) list.push(0, duration);
    else if (list.length && lastIsOn === isOn) list[list.length - 1] += duration;
    else list.push(duration);
  };

  for (const step of steps) {
    if (isPause(step) || !simulateIntensity) {
      add(!isPause(step), step.duration);
      continue;
    }
    const windows = step.type === 'tap' ? 1 : Math.max(1, Math.round(step.duration / PULSE_WINDOW));
    for (let i = 0; i < windows; i++) {
      const start = Math.round(step.duration * i / windows);
      const length = Math.round(step.duration * (i + 1) / windows) - start;
      const level = step.intensity / 100 * levelAt(step.shape, (i + 0.5) / windows);
      const on = level > FULL_POWER ? length : clamp(Math.round(length * level), Math.min(MIN_PULSE, length), length);
      add(true, on);
      add(false, length - on);
    }
  }
  return list;
}

/** Splits a list into blocks short enough for any browser, each with its own start time. */
export function splitIntoBlocks(list) {
  const blocks = [];
  let start = 0;
  for (let i = 0; i < list.length; i += MAX_LIST_LENGTH) {
    const block = list.slice(i, i + MAX_LIST_LENGTH);
    blocks.push({start, list: block});
    start += block.reduce((sum, duration) => sum + duration, 0);
  }
  return blocks;
}
