import assert from 'node:assert/strict';
import {test} from 'node:test';
import {continuous, pause, tap, totalDuration} from '../js/model.js';
import {PRESETS} from '../js/presets.js';
import {splitIntoBlocks, toOnOffList} from '../js/vibration.js';

const sum = list => list.reduce((a, b) => a + b, 0);

test('toOnOffList alternates on and off and merges neighbours', () => {
  assert.deepEqual(toOnOffList([tap(60, 50, 50), pause(90), tap(30, 50, 50), continuous(200, 50, 50)]), [60, 90, 230]);
});

test('a leading pause starts with a zero-length on', () => {
  assert.deepEqual(toOnOffList([pause(50), tap(20, 50, 50)]), [0, 50, 20]);
});

test('simulated intensity shortens the time the motor is on', () => {
  assert.deepEqual(toOnOffList([tap(60, 50, 50)], {simulateIntensity: true}), [30, 30]);
  assert.deepEqual(toOnOffList([continuous(200, 100, 50)], {simulateIntensity: true}), [200]);
});

test('simulation keeps the total duration of every preset', () => {
  for (const {name, steps} of PRESETS) {
    assert.equal(sum(toOnOffList(steps, {simulateIntensity: true})), totalDuration(steps), name);
  }
});

test('splitIntoBlocks keeps blocks at 10 entries, each starting with on', () => {
  const list = Array.from({length: 23}, (_, i) => i + 1);
  const blocks = splitIntoBlocks(list);
  assert.deepEqual(blocks.map(block => block.list.length), [10, 10, 3]);
  assert.deepEqual(blocks.map(block => block.start), [0, 55, 210]);
  assert.deepEqual(blocks.flatMap(block => block.list), list);
});
