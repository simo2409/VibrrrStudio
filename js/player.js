/** Plays steps through the vibration motor and as sound. */
import {SHAPES, clamp, isPause, totalDuration} from './model.js';
import {splitIntoBlocks, toOnOffList} from './vibration.js';

export const canVibrate = 'vibrate' in navigator && navigator.maxTouchPoints > 0;

export function vibrate(list) {
  if (!canVibrate) return false;
  try {
    return navigator.vibrate(list);
  } catch {
    return false;
  }
}

/**
 * @param {object} options
 * @param {() => {haptic: boolean, sound: boolean, simulate: boolean, loop: boolean}} options.getSettings
 * @param {(time: number|null) => void} options.onProgress  Playhead position in ms, null when stopped.
 * @param {() => void} options.onStateChange                Playback started or stopped.
 * @param {() => void} options.onVibrationRefused
 */
export function createPlayer({getSettings, onProgress, onStateChange, onVibrationRefused}) {
  let audio = null;
  let oscillators = [];
  let timers = [];
  let frame = 0;
  let run = 0; // identifies the current playback, so that frames of an older one do nothing
  let playingPattern = false;

  function startVibration(steps) {
    const list = toOnOffList(steps, {simulateIntensity: getSettings().simulate});
    for (const block of splitIntoBlocks(list)) {
      if (block.start) timers.push(setTimeout(vibrate, block.start, block.list));
      else if (!vibrate(block.list)) onVibrationRefused();
    }
  }

  // Must run inside a user gesture, or browsers keep the audio context suspended
  function wakeAudio() {
    try {
      audio ??= new AudioContext();
      audio.resume().catch(() => {});
    } catch {
      audio = null;
    }
  }

  function startSound(steps) {
    if (!audio) return;
    let time = audio.currentTime + 0.02;
    for (const step of steps) {
      const duration = step.duration / 1000;
      if (!isPause(step)) playTone(step, time, duration);
      time += duration;
    }
  }

  function playTone(step, time, duration) {
    const oscillator = audio.createOscillator();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    const peak = 0.5 * (step.intensity / 100) ** 1.3;

    oscillator.type = 'sawtooth';
    oscillator.frequency.value = 80 + 1.5 * step.sharpness; // 80–230 Hz
    filter.type = 'lowpass';
    filter.frequency.value = 350 + 9 * step.sharpness;
    gain.gain.setValueAtTime(0, time);
    for (const [t, level] of SHAPES[step.shape]) {
      gain.gain.linearRampToValueAtTime(peak * level, time + clamp(t * duration, 0.004, duration - 0.004));
    }
    gain.gain.linearRampToValueAtTime(0, time + duration);

    oscillator.connect(filter).connect(gain).connect(audio.destination);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.01);
    oscillators.push(oscillator);
  }

  function silence() {
    timers.forEach(clearTimeout);
    timers = [];
    oscillators.forEach(oscillator => oscillator.stop());
    oscillators = [];
    vibrate(0);
  }

  function stop() {
    run++;
    silence();
    cancelAnimationFrame(frame);
    playingPattern = false;
    onStateChange();
    onProgress(null);
  }

  /**
   * @param {import('./model.js').Step[]} steps
   * @param {object} [options]
   * @param {number|null} [options.startTime]  Where these steps begin on the timeline, null to hide the playhead.
   * @param {boolean} [options.wholePattern]   Whether this is the open pattern, which can loop.
   */
  function play(steps, {startTime = 0, wholePattern = false} = {}) {
    stop();
    const duration = totalDuration(steps);
    if (!duration) return;
    if (getSettings().sound) wakeAudio();
    const thisRun = ++run;
    playingPattern = wholePattern;

    const startRound = () => {
      silence();
      const {haptic, sound} = getSettings();
      if (haptic && canVibrate) startVibration(steps);
      if (sound) startSound(steps);
      const startedAt = performance.now();
      const tick = () => {
        if (thisRun !== run) return;
        const elapsed = performance.now() - startedAt;
        if (elapsed >= duration) {
          if (wholePattern && getSettings().loop) startRound();
          else stop();
          return;
        }
        if (startTime !== null) onProgress(startTime + elapsed);
        frame = requestAnimationFrame(tick);
      };
      tick();
    };

    onStateChange();
    startRound();
  }

  return {
    play,
    stop,
    get isPlayingPattern() { return playingPattern; },
  };
}
