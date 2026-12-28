/** Application state, undo history and persistence. No DOM. */
import {normalizePattern} from './model.js';
import {starterPattern} from './presets.js';

export const STORAGE_KEY = 'vibrrrstudio';
const HISTORY_LIMIT = 100;

const DEFAULT_SETTINGS = {
  haptic: true, // vibrate during playback
  sound: true, // play sound during playback
  autoplay: true, // play a step when it changes
  simulate: true, // imitate intensity in the browser
  loop: false,
};

const initialState = () => ({
  version: 2,
  patterns: [starterPattern()],
  currentId: 'starter',
  selected: 2, // index of the selected step
  settings: {...DEFAULT_SETTINGS},
  exportFormat: 'ahap',
});

/** Version 1 saved the same data under one-letter keys. */
function upgradeVersion1(saved) {
  const types = {tap: 'tap', buzz: 'continuous', pause: 'pause'};
  const shapes = {flat: 'steady', up: 'rise', down: 'fall', wave: 'swell'};
  return {
    patterns: saved.pats.map(pattern => ({
      id: pattern?.id,
      name: pattern?.name,
      steps: (Array.isArray(pattern?.s) ? pattern.s : []).map(step => ({
        type: types[step?.t],
        duration: step?.d,
        intensity: step?.i,
        sharpness: step?.f,
        shape: shapes[step?.e],
      })),
    })),
    currentId: saved.cur,
    selected: saved.sel,
    settings: {haptic: saved.haptic, sound: saved.sound, autoplay: saved.live, simulate: saved.sim, loop: saved.loop},
    exportFormat: saved.tab,
  };
}

/** Builds a valid state from whatever was saved. */
export function restoreState(saved) {
  const state = initialState();
  const data = Array.isArray(saved?.pats) ? upgradeVersion1(saved) : saved;
  if (!Array.isArray(data?.patterns) || !data.patterns.length) return state;

  state.patterns = data.patterns.map(normalizePattern);
  state.currentId = state.patterns.some(({id}) => id === data.currentId) ? data.currentId : state.patterns[0].id;
  state.selected = Number.isInteger(data.selected) ? data.selected : 0;
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (typeof data.settings?.[key] === 'boolean') state.settings[key] = data.settings[key];
  }
  if (typeof data.exportFormat === 'string') state.exportFormat = data.exportFormat;
  return state;
}

/**
 * @param {object} options
 * @param {Pick<Storage, 'getItem'|'setItem'>} options.storage
 * @param {() => void} [options.onChange]  Called after every committed change.
 */
export function createStore({storage, onChange = () => {}}) {
  let state = initialState();
  let undoStack = [];
  let redoStack = [];
  let pending = null; // snapshot taken when the edit in progress began

  const snapshot = () =>
    JSON.stringify({patterns: state.patterns, currentId: state.currentId, selected: state.selected});

  const store = {
    get state() { return state; },
    get pattern() { return state.patterns.find(({id}) => id === state.currentId); },
    get step() { return store.pattern.steps[state.selected]; },
    get canUndo() { return undoStack.length > 0; },
    get canRedo() { return redoStack.length > 0; },

    load(data) {
      if (!data) {
        try {
          data = JSON.parse(storage.getItem(STORAGE_KEY));
        } catch {
          data = null; // storage blocked or damaged: start fresh
        }
      }
      state = restoreState(data);
      undoStack = [];
      redoStack = [];
      onChange();
    },

    save() {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Storage blocked or full: the page still works, it just won't remember
      }
    },

    /** Starts an edit made of many small changes, such as a drag. End it with commit(). */
    begin() { pending ??= snapshot(); },

    /** Ends the edit in progress as one undo step. Returns whether anything changed. */
    commit() {
      const changed = pending !== null && pending !== snapshot();
      if (changed) {
        undoStack.push(pending);
        if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
        redoStack = [];
      }
      pending = null;
      const lastIndex = Math.max(0, store.pattern.steps.length - 1);
      state.selected = Math.min(Math.max(0, state.selected), lastIndex);
      store.save();
      onChange();
      return changed;
    },

    /** Applies a change as one undo step. */
    edit(change) {
      store.finishEdit();
      store.begin();
      change(state);
      store.commit();
    },

    /** Applies a change that undo ignores, such as a setting or a selection. */
    set(change) {
      store.finishEdit();
      change(state);
      store.commit();
    },

    finishEdit() { if (pending !== null) store.commit(); },

    undo() { travel(undoStack, redoStack); },
    redo() { travel(redoStack, undoStack); },

    addPattern(pattern) {
      store.edit(() => {
        state.patterns.push(pattern);
        state.currentId = pattern.id;
        state.selected = 0;
      });
    },

    /** A name no other pattern has: "Call", "Call 2", "Call 3"… */
    uniqueName(name) {
      const taken = new Set(state.patterns.map(pattern => pattern.name));
      let candidate = name;
      for (let i = 2; taken.has(candidate); i++) candidate = `${name} ${i}`;
      return candidate;
    },
  };

  function travel(from, to) {
    store.finishEdit();
    if (!from.length) return;
    to.push(snapshot());
    Object.assign(state, JSON.parse(from.pop()));
    store.save();
    onChange();
  }

  return store;
}
