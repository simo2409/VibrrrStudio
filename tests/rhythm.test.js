import assert from 'node:assert/strict';
import {test} from 'node:test';
import {continuous, pause, tap} from '../js/model.js';
import {pressesToSteps} from '../js/rhythm.js';

test('short presses become taps, long ones continuous vibrations, gaps pauses', () => {
  assert.deepEqual(
    pressesToSteps([{start: 1000, end: 1080}, {start: 1231, end: 1631}]),
    [tap(40, 85, 65), pause(150), continuous(400, 85, 45)],
  );
});

test('very long presses and gaps are clamped', () => {
  const [press, gap] = pressesToSteps([{start: 0, end: 9000}, {start: 20000, end: 20050}]);
  assert.equal(press.duration, 2000);
  assert.equal(gap.duration, 2000);
});

test('no presses, no steps', () => assert.deepEqual(pressesToSteps([]), []));
