/** The list of the visitor's patterns and the presets. */
import {isPause, levelAt, newId, startTimes, tap, totalDuration} from '../model.js';
import {parseProject} from '../exporters/project.js';
import {PRESETS} from '../presets.js';
import {$, escapeHtml, hideNotice, showNotice} from './dom.js';

const THUMBNAIL = {width: 88, height: 28};

function thumbnail(steps) {
  const {width, height} = THUMBNAIL;
  const starts = startTimes(steps);
  const scale = (width - 2) / Math.max(totalDuration(steps), 250);
  const bars = steps.flatMap((step, i) => {
    if (isPause(step)) return [];
    const x = 1 + starts[i] * scale;
    const stepWidth = Math.max(3, step.duration * scale);
    const count = step.shape === 'steady' ? 1 : Math.max(2, Math.floor(stepWidth / 5));
    const gap = count > 1 ? 1.5 : 0;
    return Array.from({length: count}, (_, j) => {
      const barHeight = (height - 2) * step.intensity / 100 * levelAt(step.shape, (j + 0.5) / count);
      return `<rect class="${step.type}" x="${x + stepWidth * j / count}" y="${(height - barHeight) / 2}" width="${stepWidth / count - gap}" height="${barHeight}" rx="1.5"/>`;
    });
  });
  return `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true">${bars.join('')}</svg>`;
}

const newPattern = (name, steps = [tap(30, 80, 70)]) => ({id: newId(), name, steps});

/**
 * @param {object} options
 * @param {ReturnType<import('../store.js').createStore>} options.store
 * @param {ReturnType<import('../player.js').createPlayer>} options.player
 * @param {() => void} options.onOpen  Another pattern was opened from the list.
 */
export function createLibrary({store, player, onOpen}) {
  const list = $('patterns');
  const presetList = $('presets');

  function add(name, steps) {
    player.stop();
    store.addPattern(newPattern(store.uniqueName(name), steps));
  }

  function open(id) {
    player.stop();
    store.set(state => {
      if (id !== state.currentId) state.selected = 0;
      state.currentId = id;
    });
    list.querySelector('[aria-current=true]').focus({preventScroll: true});
    onOpen();
  }

  function deleteCurrent() {
    player.stop();
    store.edit(state => {
      const index = state.patterns.indexOf(store.pattern);
      state.patterns.splice(index, 1);
      if (!state.patterns.length) state.patterns.push(newPattern('New pattern'));
      state.currentId = state.patterns[Math.max(0, index - 1)].id;
      state.selected = 0;
    });
  }

  async function importFile(file) {
    try {
      const {name, steps} = parseProject(await file.text());
      add(name, steps);
      hideNotice();
    } catch {
      showNotice('This file isn’t a VibrrrStudio pattern. Import a file downloaded from “Project · JSON”.');
    }
  }

  function render() {
    list.innerHTML = store.state.patterns.map(({id, name, steps}) =>
      `<li><button class="item" data-id="${escapeHtml(id)}" aria-current="${id === store.state.currentId}"><span>${escapeHtml(name || 'Untitled')}</span>${thumbnail(steps)}</button></li>`,
    ).join('');
  }

  presetList.innerHTML = PRESETS.map(({name, steps}, i) =>
    `<li><button class="item" data-play="${i}" aria-label="Play ${name}"><span>${name}</span>${thumbnail(steps)}</button><button class="button text" data-use="${i}" aria-label="Use ${name}">Use</button></li>`,
  ).join('');

  list.addEventListener('click', event => {
    const button = event.target.closest('[data-id]');
    if (button) open(button.dataset.id);
  });
  presetList.addEventListener('click', event => {
    const {play, use} = event.target.closest('button')?.dataset ?? {};
    if (play) player.play(PRESETS[play].steps, {startTime: null});
    if (use) {
      add(PRESETS[use].name, structuredClone(PRESETS[use].steps));
      $('editor').scrollIntoView({block: 'start'});
    }
  });
  $('pattern-new').addEventListener('click', () => add('New pattern'));
  $('pattern-duplicate').addEventListener('click', () => add(store.pattern.name, structuredClone(store.pattern.steps)));
  $('pattern-delete').addEventListener('click', deleteCurrent);
  $('pattern-import').addEventListener('change', event => {
    const [file] = event.target.files;
    if (file) importFile(file);
    event.target.value = ''; // lets the same file be chosen again
  });

  return {add, render};
}
