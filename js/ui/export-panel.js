/** The tabs with the exported code, and the copy and download buttons. */
import {EXPORT_FORMATS} from '../exporters/index.js';
import {fileName} from '../exporters/names.js';
import {$} from './dom.js';

const SUPPORT_LABELS = {duration: 'Duration', intensity: 'Intensity', frequency: 'Frequency'};
const FORMAT_IDS = Object.keys(EXPORT_FORMATS);

/** Saves a file on the visitor's device. */
async function download({name, text, mimeType}) {
  // Pages hosted as claude.ai artifacts cannot start downloads themselves
  if (window.claude?.use) {
    const downloads = await window.claude.use('downloads');
    if (!downloads) throw new Error('Downloads unavailable');
    await downloads.save({filename: name, data: text});
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], {type: mimeType}));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** @param {{store: ReturnType<import('../store.js').createStore>}} options */
export function createExportPanel({store}) {
  const tabs = $('export-tabs');
  const code = $('export-code');
  const status = $('export-status');

  const currentId = () => FORMAT_IDS.includes(store.state.exportFormat) ? store.state.exportFormat : FORMAT_IDS[0];

  function openTab(id) {
    store.set(state => { state.exportFormat = id; });
  }

  function render() {
    const id = currentId();
    const format = EXPORT_FORMATS[id];
    for (const tab of tabs.children) {
      const isSelected = tab.dataset.format === id;
      tab.setAttribute('aria-selected', isSelected);
      tab.tabIndex = isSelected ? 0 : -1;
    }
    $('export-panel').setAttribute('aria-labelledby', `export-tab-${id}`);
    $('export-support').innerHTML = Object.entries(SUPPORT_LABELS).map(([property, label]) =>
      format.supports[property]
        ? `<span class="badge yes">✓ ${label}</span>`
        : `<span class="badge no">✗ ${label} not supported</span>`,
    ).join('');
    $('export-help').textContent = format.help;
    code.textContent = format.convert(store.pattern);
    status.textContent = '';
  }

  tabs.innerHTML = FORMAT_IDS.map(id =>
    `<button role="tab" id="export-tab-${id}" data-format="${id}" aria-controls="export-panel">${EXPORT_FORMATS[id].label}</button>`,
  ).join('');

  tabs.addEventListener('click', event => {
    const tab = event.target.closest('[data-format]');
    if (tab) openTab(tab.dataset.format);
  });
  tabs.addEventListener('keydown', event => {
    const offset = {ArrowRight: 1, ArrowLeft: -1}[event.key];
    if (!offset) return;
    const index = (FORMAT_IDS.indexOf(currentId()) + offset + FORMAT_IDS.length) % FORMAT_IDS.length;
    openTab(FORMAT_IDS[index]);
    tabs.children[index].focus();
  });

  $('export-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(code);
      status.textContent = 'Text selected: copy it from your device’s menu';
    }
  });
  $('export-download').addEventListener('click', async () => {
    const {extension, mimeType} = EXPORT_FORMATS[currentId()];
    try {
      await download({name: fileName(store.pattern.name) + extension, text: code.textContent, mimeType});
      status.textContent = 'Downloaded';
    } catch {
      status.textContent = 'Download didn’t work: use Copy';
    }
  });

  return {render};
}
