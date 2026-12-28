/** The dialog that records a rhythm tapped on a pad. */
import {DURATION_LIMITS, MAX_STEPS} from '../model.js';
import {vibrate} from '../player.js';
import {pressesToSteps} from '../rhythm.js';
import {$} from './dom.js';

const MAX_PRESSES = MAX_STEPS / 2; // every press after the first also needs a pause

/**
 * @param {object} options
 * @param {() => boolean} options.isHapticOn
 * @param {() => void} options.onOpen
 * @param {(steps: import('../model.js').Step[]) => void} options.onRecorded
 */
export function createRecorder({isHapticOn, onOpen, onRecorded}) {
  const dialog = $('recorder');
  const pad = $('recorder-pad');
  let presses = [];
  let pressedAt = null;

  function reset() {
    presses = [];
    pressedAt = null;
    pad.classList.remove('pressed');
    pad.textContent = 'Tap here';
    $('recorder-create').disabled = true;
  }

  function press() {
    if (pressedAt !== null || presses.length >= MAX_PRESSES) return;
    pressedAt = performance.now();
    pad.classList.add('pressed');
    if (isHapticOn()) vibrate(DURATION_LIMITS.continuous[1]);
  }

  function release() {
    if (pressedAt === null) return;
    presses.push({start: pressedAt, end: performance.now()});
    pressedAt = null;
    vibrate(0);
    pad.classList.remove('pressed');
    pad.textContent = presses.length === 1 ? '1 hit' : `${presses.length} hits`;
    $('recorder-create').disabled = false;
  }

  const isPressKey = event => event.key === ' ' || event.key === 'Enter';

  pad.addEventListener('pointerdown', event => {
    pad.setPointerCapture(event.pointerId);
    press();
  });
  pad.addEventListener('pointerup', release);
  pad.addEventListener('pointercancel', release);
  pad.addEventListener('contextmenu', event => event.preventDefault()); // Android opens it on a long press
  pad.addEventListener('keydown', event => {
    if (!isPressKey(event)) return;
    event.preventDefault();
    if (!event.repeat) press();
  });
  pad.addEventListener('keyup', event => {
    if (!isPressKey(event)) return;
    event.preventDefault();
    release();
  });

  dialog.addEventListener('close', release);
  $('recorder-open').addEventListener('click', () => {
    onOpen();
    reset();
    dialog.showModal();
    pad.focus();
  });
  $('recorder-close').addEventListener('click', () => dialog.close());
  $('recorder-reset').addEventListener('click', () => {
    reset();
    pad.focus();
  });
  $('recorder-create').addEventListener('click', () => {
    dialog.close();
    onRecorded(pressesToSteps(presses));
  });

  return {get isOpen() { return dialog.open; }};
}
