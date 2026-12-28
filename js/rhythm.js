/** Turns recorded presses into steps. Pure functions, no DOM. */
import {clamp, continuous, normalizeStep, pause, tap} from './model.js';

/** A quick touch keeps the finger on the screen for about 100 ms, even when a sharp hit is meant. */
const LONGEST_TAP = 140;

const roundTo5 = value => Math.round(value / 5) * 5;

/**
 * @param {{start: number, end: number}[]} presses  Times in milliseconds, in order.
 * @returns {import('./model.js').Step[]}
 */
export function pressesToSteps(presses) {
  return presses.flatMap(({start, end}, i) => {
    const length = end - start;
    const step = length < LONGEST_TAP
      ? tap(clamp(roundTo5(length / 2), 20, 70), 85, 65)
      : normalizeStep(continuous(roundTo5(length), 85, 45));
    if (i === 0) return [step];
    return [normalizeStep(pause(roundTo5(start - presses[i - 1].end))), step];
  });
}
