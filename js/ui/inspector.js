/** The step list and the controls of the selected step. */
import {MAX_STEPS, TYPE_LABELS, clamp, continuous, isPause, limitsFor, pause, tap} from '../model.js';
import {$, setPressed} from './dom.js';

const PROPERTIES = ['duration', 'intensity', 'sharpness'];

const NEW_STEPS = {
  tap: () => tap(30, 80, 70),
  continuous: () => continuous(250, 80, 45),
  pause: () => pause(100),
};

function setSlider(property, value, [min, max]) {
  const slider = $(property);
  const field = $(`${property}-value`);
  for (const input of [slider, field]) {
    input.min = min;
    input.max = max;
  }
  slider.value = value;
  slider.style.setProperty('--filled', `${(value - min) / (max - min) * 100}%`);
  if (document.activeElement !== field) field.value = value; // never overwrite what is being typed
}

/**
 * @param {object} options
 * @param {ReturnType<import('../store.js').createStore>} options.store
 * @param {() => void} options.onLiveChange  A slider is moving: redraw without saving.
 * @param {() => void} options.onStepChange  The selected step changed or another one was selected.
 * @param {() => void} options.onDelete
 */
export function createInspector({store, onLiveChange, onStepChange, onDelete}) {
  const stepList = $('steps');

  /** Changes numeric properties as part of the edit in progress. */
  function adjust(changes) {
    const {step} = store;
    if (!step) return;
    store.begin();
    for (const [property, value] of Object.entries(changes)) {
      step[property] = clamp(Math.round(value), ...limitsFor(step, property));
    }
    onLiveChange();
  }

  function finishAdjusting() {
    if (store.commit()) onStepChange();
  }

  function select(index) {
    store.set(state => { state.selected = index; });
    onStepChange();
  }

  function addStep(type) {
    store.edit(state => {
      const {steps} = store.pattern;
      const index = steps.length ? state.selected + 1 : 0;
      steps.splice(index, 0, NEW_STEPS[type]());
      state.selected = index;
    });
    onStepChange();
  }

  function setType(type) {
    if (!store.step || type === store.step.type) return;
    store.edit(() => {
      const {step} = store;
      step.type = type;
      const comfortable = type === 'tap' ? Math.min(step.duration, 40) : Math.max(step.duration, 100);
      step.duration = clamp(comfortable, ...limitsFor(step, 'duration'));
      if (type !== 'continuous') step.shape = 'steady';
    });
    onStepChange();
  }

  function setShape(shape) {
    if (!store.step) return;
    store.edit(() => { store.step.shape = shape; });
    onStepChange();
  }

  function moveStep(offset) {
    store.edit(state => {
      const {steps} = store.pattern;
      const [step] = steps.splice(state.selected, 1);
      state.selected += offset;
      steps.splice(state.selected, 0, step);
    });
  }

  function duplicateStep() {
    store.edit(state => {
      store.pattern.steps.splice(state.selected + 1, 0, {...store.step});
      state.selected++;
    });
  }

  function deleteStep() {
    onDelete();
    store.edit(state => {
      store.pattern.steps.splice(state.selected, 1);
      state.selected = Math.max(0, state.selected - 1);
    });
  }

  function renderStepList() {
    const {scrollLeft} = stepList;
    const hadFocus = stepList.contains(document.activeElement);
    stepList.innerHTML = store.pattern.steps.map((step, i) => {
      const details = isPause(step) ? `${step.duration} ms` : `${step.duration} ms · ${step.intensity}%`;
      return `<button class="step" data-index="${i}" aria-pressed="${i === store.state.selected}">${TYPE_LABELS[step.type]}<small>${details}</small></button>`;
    }).join('');

    stepList.scrollLeft = scrollLeft;
    const selected = stepList.children[store.state.selected];
    if (!selected) return;
    const left = selected.offsetLeft - stepList.offsetLeft;
    const isVisible = left >= scrollLeft && left + selected.offsetWidth <= scrollLeft + stepList.clientWidth;
    if (!isVisible) stepList.scrollLeft = left - 40;
    if (hadFocus) selected.focus({preventScroll: true});
  }

  function renderControls() {
    const {step} = store;
    const {length} = store.pattern.steps;
    const {selected} = store.state;
    const vibrates = Boolean(step) && !isPause(step);

    $('step-title').textContent = step ? `Step ${selected + 1} of ${length}` : 'No steps';
    $('step-type').hidden = !step;
    $('duration-row').hidden = !step;
    $('intensity-row').hidden = !vibrates;
    $('sharpness-row').hidden = !vibrates;
    $('shape-row').hidden = step?.type !== 'continuous';

    $('step-earlier').disabled = !step || selected === 0;
    $('step-later').disabled = !step || selected === length - 1;
    $('step-duplicate').disabled = !step || length >= MAX_STEPS;
    $('step-delete').disabled = !step;
    for (const button of $('add-steps').querySelectorAll('[data-add]')) button.disabled = length >= MAX_STEPS;

    if (!step) return;
    for (const button of $('step-type').children) setPressed(button, button.dataset.value === step.type);
    for (const button of $('step-shape').children) setPressed(button, button.dataset.value === step.shape);
    for (const property of PROPERTIES) setSlider(property, step[property], limitsFor(step, property));
  }

  for (const property of PROPERTIES) {
    const slider = $(property);
    const field = $(`${property}-value`);
    slider.addEventListener('input', () => adjust({[property]: slider.valueAsNumber}));
    slider.addEventListener('change', finishAdjusting);
    field.addEventListener('input', () => {
      if (Number.isFinite(field.valueAsNumber)) adjust({[property]: field.valueAsNumber});
    });
    field.addEventListener('change', () => {
      finishAdjusting();
      field.value = store.step?.[property] ?? ''; // show the clamped value
    });
  }

  /** Calls `handler` with a data attribute of the button that was clicked inside `container`. */
  const onButton = (container, attribute, handler) => container.addEventListener('click', event => {
    const value = event.target.closest('button')?.dataset[attribute];
    if (value !== undefined) handler(value);
  });
  onButton(stepList, 'index', value => select(Number(value)));
  onButton($('add-steps'), 'add', addStep);
  onButton($('step-type'), 'value', setType);
  onButton($('step-shape'), 'value', setShape);
  $('step-earlier').addEventListener('click', () => moveStep(-1));
  $('step-later').addEventListener('click', () => moveStep(1));
  $('step-duplicate').addEventListener('click', duplicateStep);
  $('step-delete').addEventListener('click', deleteStep);

  return {
    adjust,
    finishAdjusting,
    select,
    renderControls,
    render() {
      renderStepList();
      renderControls();
    },
  };
}
