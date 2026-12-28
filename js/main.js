/** Entry point: creates every part and connects them. */
import {isPause, startTimes} from './model.js';
import {canVibrate, createPlayer} from './player.js';
import {createStore} from './store.js';
import {$, setPressed, showNotice} from './ui/dom.js';
import {createExportPanel} from './ui/export-panel.js';
import {drawIcons, icon} from './ui/icons.js';
import {createInspector} from './ui/inspector.js';
import {createLibrary} from './ui/library.js';
import {createRecorder} from './ui/recorder.js';
import {createTimeline} from './ui/timeline.js';

/** Reading window.localStorage throws when the browser blocks storage. */
const storage = {
  getItem: key => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
};

const store = createStore({storage, onChange: render});

const player = createPlayer({
  getSettings: () => store.state.settings,
  onProgress: time => timeline.showProgress(time),
  onStateChange: renderPlayButton,
  onVibrationRefused: () => showNotice('The browser refused to vibrate. Open the page in Chrome for Android and check that touch vibration is on in your settings.'),
});

const inspector = createInspector({
  store,
  onLiveChange() {
    timeline.render();
    inspector.renderControls();
  },
  onStepChange: previewStep,
  onDelete: player.stop,
});

const timeline = createTimeline({
  store,
  onDragStart() {
    player.stop();
    store.finishEdit();
  },
  onDrag({duration, intensity}) {
    inspector.adjust(isPause(store.step) ? {duration} : {duration, intensity});
  },
  onDragEnd: inspector.finishAdjusting,
  onSelect: inspector.select,
});

const library = createLibrary({store, player, onOpen: playPattern});
const exportPanel = createExportPanel({store});
const recorder = createRecorder({
  isHapticOn: () => store.state.settings.haptic,
  onOpen: player.stop,
  onRecorded(steps) {
    library.add('Recorded rhythm', steps);
    playPattern();
  },
});

/** Plays the selected step, if the visitor wants to hear changes. */
function previewStep() {
  const {step, state, pattern} = store;
  if (!state.settings.autoplay || !step || isPause(step)) return;
  player.play([step], {startTime: startTimes(pattern.steps)[state.selected]});
}

function playPattern() {
  player.play(store.pattern.steps, {wholePattern: true});
}

function togglePlayback() {
  if (player.isPlayingPattern) player.stop();
  else playPattern();
}

function travelHistory(direction) {
  player.stop();
  store[direction]();
}

function renderPlayButton() {
  $('play').innerHTML = player.isPlayingPattern ? `${icon('stop')}Stop` : `${icon('play')}Play`;
}

function renderSettings() {
  const {settings} = store.state;
  setPressed($('loop'), settings.loop);
  setPressed($('sound'), settings.sound);
  $('sound').innerHTML = icon(settings.sound ? 'sound' : 'muted');
  setPressed($('haptic'), settings.haptic && canVibrate);
  $('haptic').disabled = !canVibrate;
  $('autoplay').checked = settings.autoplay;
  $('simulate').checked = settings.simulate;
}

function render() {
  if (document.activeElement !== $('pattern-name')) $('pattern-name').value = store.pattern.name;
  timeline.render();
  inspector.render();
  library.render();
  exportPanel.render();
  renderSettings();
  renderPlayButton();
  $('undo').disabled = !store.canUndo;
  $('redo').disabled = !store.canRedo;
  $('play').disabled = !store.pattern.steps.length;
}

/* Transport and settings */
$('play').addEventListener('click', togglePlayback);
$('undo').addEventListener('click', () => travelHistory('undo'));
$('redo').addEventListener('click', () => travelHistory('redo'));
for (const setting of ['loop', 'sound', 'haptic']) {
  $(setting).addEventListener('click', () => {
    if (setting !== 'loop') player.stop();
    store.set(({settings}) => { settings[setting] = !settings[setting]; });
  });
}
for (const setting of ['autoplay', 'simulate']) {
  $(setting).addEventListener('change', event => {
    store.set(({settings}) => { settings[setting] = event.target.checked; });
  });
}

/* Pattern name */
$('pattern-name').addEventListener('input', event => {
  store.begin();
  store.pattern.name = event.target.value;
  library.render();
});
$('pattern-name').addEventListener('change', event => {
  store.pattern.name = store.pattern.name.trim() || 'Untitled';
  store.commit();
  event.target.value = store.pattern.name;
});
$('pattern-name').addEventListener('keydown', event => {
  if (event.key === 'Enter') event.target.blur();
});

/* Keyboard shortcuts */
addEventListener('keydown', event => {
  if (recorder.isOpen || event.altKey) return;
  const isTyping = event.target.matches('input:not([type=range], [type=checkbox])');
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !isTyping) {
    event.preventDefault();
    travelHistory(event.shiftKey ? 'redo' : 'undo');
  } else if (event.key === ' ' && !event.target.closest('button, input, [role=tabpanel]')) {
    event.preventDefault();
    togglePlayback();
  }
});

document.addEventListener('visibilitychange', () => { if (document.hidden) player.stop(); });

function explainMissingVibration() {
  const isApple = /iPhone|iPad/.test(navigator.userAgent)
    || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); // iPads say they are Macs
  showNotice(isApple
    ? 'Safari on iPhone doesn’t let web pages vibrate, so here you hear the pattern as sound. To feel it, open the page in Chrome on Android, or export the AHAP file to your app.'
    : 'This device can’t vibrate, so here you hear the pattern as sound. To feel it, open the page in Chrome on an Android phone.');
}

drawIcons();
if (!canVibrate) explainMissingVibration();

store.load();
