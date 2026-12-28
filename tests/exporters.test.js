import assert from 'node:assert/strict';
import {test} from 'node:test';
import {EXPORT_FORMATS} from '../js/exporters/index.js';
import {toAhap} from '../js/exporters/ahap.js';
import {toEnvelope, toKotlin, toWaveform} from '../js/exporters/kotlin.js';
import {fileName, pascalCase} from '../js/exporters/names.js';
import {parseProject, toProject} from '../js/exporters/project.js';
import {toWeb} from '../js/exporters/web.js';
import {continuous, isPause, pause, tap, totalDuration} from '../js/model.js';
import {PRESETS} from '../js/presets.js';

const sum = list => list.reduce((a, b) => a + b, 0);
const message = {id: 'm', name: 'New message', steps: [tap(60, 55, 70), pause(90), continuous(220, 100, 40)]};

/** Runs exported web code and returns the calls it makes to navigator.vibrate(). */
function runWebCode(code) {
  const calls = [];
  const navigator = {vibrate: list => calls.push(list)};
  const setTimeout = (callback, delay) => { callback(); calls.at(-1).delay = delay; };
  new Function('navigator', 'setTimeout', `'use strict';${code}`)(navigator, setTimeout);
  return calls;
}

test('names become identifiers and file names', () => {
  assert.equal(pascalCase('New message'), 'NewMessage');
  assert.equal(pascalCase('Città 2!'), 'Citta2');
  assert.equal(pascalCase('3 hits'), 'Pattern3Hits');
  assert.equal(pascalCase('✨'), 'Pattern');
  assert.equal(fileName('Città 2!'), 'citta-2');
  assert.equal(fileName('✨'), 'pattern');
});

test('AHAP has one event per vibrating step, in seconds', () => {
  const {Version, Pattern} = JSON.parse(toAhap(message));
  assert.equal(Version, 1);
  assert.equal(Pattern.length, 2);
  assert.equal(Pattern[0].Event.EventType, 'HapticTransient');
  assert.equal('EventDuration' in Pattern[0].Event, false);
  assert.deepEqual(Pattern[1].Event, {
    Time: 0.15,
    EventType: 'HapticContinuous',
    EventDuration: 0.22,
    EventParameters: [
      {ParameterID: 'HapticIntensity', ParameterValue: 1},
      {ParameterID: 'HapticSharpness', ParameterValue: 0.4},
    ],
  });
});

test('AHAP intensity curves return to 1 so that later steps keep their intensity', () => {
  for (const shape of ['rise', 'fall', 'swell']) {
    const {Pattern} = JSON.parse(toAhap({steps: [continuous(300, 80, 50, shape), tap(20, 90, 50)]}));
    const points = Pattern.find(entry => entry.ParameterCurve).ParameterCurve.ParameterCurveControlPoints;
    assert.equal(points.at(-1).ParameterValue, 1, shape);
    assert.equal(points.at(-1).Time, 0.3, shape);
  }
});

test('Android envelopes end at intensity 0 and respect the shortest ramp', () => {
  const patterns = [...PRESETS, {name: 'Shortest', steps: [continuous(80, 50, 50, 'swell'), pause(20), tap(10, 5, 0)]}];
  for (const {name, steps} of patterns) {
    const points = toEnvelope(steps);
    assert.equal(points.at(-1).intensity, 0, name);
    assert.ok(points.every(point => point.duration >= 20), name);
  }
});

test('Android waveforms keep the duration and use amplitude 0 only for pauses', () => {
  for (const {name, steps} of PRESETS) {
    const {timings, amplitudes} = toWaveform(steps);
    assert.equal(sum(timings), totalDuration(steps), name);
    assert.equal(timings.length, amplitudes.length, name);
    assert.ok(amplitudes.every(amplitude => amplitude >= 0 && amplitude <= 255), name);
    assert.equal(amplitudes.filter(amplitude => amplitude === 0).length, steps.filter(isPause).length, name);
  }
});

test('Kotlin declares a function named after the pattern', () => {
  assert.match(toKotlin(message), /fun Vibrator\.playNewMessage\(\)/);
});

test('web code runs, even when the name is a reserved word', () => {
  assert.deepEqual(runWebCode(toWeb(message)), [[60, 90, 220]]);
  assert.deepEqual(runWebCode(toWeb({...message, name: 'New'})), [[60, 90, 220]]);
});

test('web code sends long patterns in blocks', () => {
  const steps = Array.from({length: 25}, (_, i) => i % 2 ? pause(50) : tap(20, 80, 50));
  const calls = runWebCode(toWeb({name: 'Long', steps}));
  assert.deepEqual(calls.map(list => list.length), [10, 10, 5]);
  assert.deepEqual(calls.map(list => list.delay), [0, 350, 700]);
});

test('project files survive a round trip', () => {
  for (const {name, steps} of PRESETS) {
    const parsed = parseProject(toProject({name, steps}));
    assert.equal(parsed.name, name);
    assert.deepEqual(parsed.steps, steps);
  }
});

test('project files from the first version still open', () => {
  const text = JSON.stringify({
    format: 'vibrrrstudio', version: 1, name: 'Old',
    steps: [{type: 'buzz', duration: 200, intensity: 0.8, sharpness: 0.4, shape: 'up'}],
  });
  assert.deepEqual(parseProject(text).steps, [continuous(200, 80, 40, 'rise')]);
});

test('other files are refused', () => {
  for (const text of ['', '{}', 'null', '[]', '{"format":"vibrrrstudio"}']) assert.throws(() => parseProject(text), text);
});

test('every format handles empty patterns and pauses alone', () => {
  for (const [id, {convert}] of Object.entries(EXPORT_FORMATS)) {
    for (const steps of [[], [pause(100)]]) assert.equal(typeof convert({name: 'Empty', steps}), 'string', id);
  }
});
