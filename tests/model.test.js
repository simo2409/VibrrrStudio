import assert from 'node:assert/strict';
import {test} from 'node:test';
import {MAX_STEPS, continuous, levelAt, normalizePattern, normalizeStep, pause, startTimes, tap, totalDuration} from '../js/model.js';
import {PRESETS} from '../js/presets.js';

test('levelAt follows each shape', () => {
  const expected = [
    ['steady', 0.3, 1], ['rise', 0, 0.15], ['rise', 1, 1],
    ['fall', 1, 0.15], ['swell', 0.25, 0.575], ['swell', 0.5, 1],
  ];
  for (const [shape, time, level] of expected) {
    assert.ok(Math.abs(levelAt(shape, time) - level) < 1e-9, `${shape} at ${time}`);
  }
});

test('durations and start times add up', () => {
  const steps = [tap(60, 55, 70), pause(90), continuous(220, 100, 40)];
  assert.equal(totalDuration(steps), 370);
  assert.deepEqual(startTimes(steps), [0, 60, 150]);
});

test('normalizeStep clamps values and replaces invalid ones', () => {
  assert.deepEqual(
    normalizeStep({type: 'tap', duration: 9999, intensity: -4, sharpness: 'x', shape: 'rise'}),
    {type: 'tap', duration: 80, intensity: 5, sharpness: 50, shape: 'steady'},
  );
  assert.equal(normalizeStep(null).type, 'continuous');
  assert.equal(normalizeStep({type: 'toString'}).type, 'continuous');
  assert.equal(normalizeStep({type: 'continuous', shape: 'constructor'}).shape, 'steady');
});

test('normalizePattern limits the number of steps and the name', () => {
  const pattern = normalizePattern({name: 'x'.repeat(100), steps: Array(100).fill(tap(20, 50, 50))});
  assert.equal(pattern.steps.length, MAX_STEPS);
  assert.equal(pattern.name.length, 40);
  assert.ok(pattern.id);
});

test('presets are valid', () => {
  for (const {name, steps} of PRESETS) assert.deepEqual(steps.map(normalizeStep), steps, name);
});
