import assert from 'node:assert/strict';
import {test} from 'node:test';
import {continuous, tap} from '../js/model.js';
import {STORAGE_KEY, createStore, restoreState} from '../js/store.js';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value)};
}

test('edits can be undone and redone', () => {
  const store = createStore({storage: memoryStorage()});
  store.load();
  const original = store.pattern.name;
  store.edit(() => { store.pattern.name = 'Changed'; });
  store.undo();
  assert.equal(store.pattern.name, original);
  assert.ok(store.canRedo);
  store.redo();
  assert.equal(store.pattern.name, 'Changed');
});

test('a drag is one undo step, and no change adds none', () => {
  const store = createStore({storage: memoryStorage()});
  store.load();
  const {duration} = store.step;
  for (const value of [100, 150, 200]) {
    store.begin();
    store.step.duration = value;
  }
  assert.equal(store.commit(), true);
  store.undo();
  assert.equal(store.step.duration, duration);
  assert.equal(store.canUndo, false);

  store.begin();
  assert.equal(store.commit(), false);
  assert.equal(store.canUndo, false);
});

test('settings are saved but not undone', () => {
  const storage = memoryStorage();
  const store = createStore({storage});
  store.load();
  store.set(({settings}) => { settings.loop = true; });
  assert.equal(store.canUndo, false);

  const reopened = createStore({storage});
  reopened.load();
  assert.equal(reopened.state.settings.loop, true);
});

test('works when storage is blocked or damaged', () => {
  const blocked = {getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }};
  const store = createStore({storage: blocked});
  store.load();
  store.edit(() => { store.pattern.name = 'Still works'; });
  assert.equal(store.pattern.name, 'Still works');

  const damaged = createStore({storage: memoryStorage({[STORAGE_KEY]: '{oops'})});
  damaged.load();
  assert.equal(damaged.state.patterns.length, 1);
});

test('the selection stays within the pattern', () => {
  const store = createStore({storage: memoryStorage()});
  store.load();
  store.edit(state => {
    store.pattern.steps = [tap(20, 50, 50)];
    state.selected = 7;
  });
  assert.equal(store.state.selected, 0);
});

test('unique names are numbered', () => {
  const store = createStore({storage: memoryStorage()});
  store.load();
  store.addPattern({id: 'a', name: 'Call', steps: []});
  assert.equal(store.uniqueName('Call'), 'Call 2');
  assert.equal(store.uniqueName('Other'), 'Other');
});

test('data saved by version 1 is upgraded', () => {
  const state = restoreState({
    pats: [{id: 'x', name: 'Mine', s: [{t: 'buzz', d: 200, i: 70, f: 30, e: 'down'}, {t: 'tap', d: 20, i: 50, f: 60, e: 'flat'}]}],
    cur: 'x', sel: 1, haptic: true, sound: false, live: false, sim: true, loop: true, tab: 'kotlin',
  });
  assert.deepEqual(state.patterns[0].steps, [continuous(200, 70, 30, 'fall'), tap(20, 50, 60)]);
  assert.equal(state.selected, 1);
  assert.deepEqual(state.settings, {haptic: true, sound: false, autoplay: false, simulate: true, loop: true});
  assert.equal(state.exportFormat, 'kotlin');
});
