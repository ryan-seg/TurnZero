import { actions, handleJsonFile, setDraftValue } from './actions.js';
import { refreshStudioStatus, render } from './render.js';
import { applyRoute } from './router.js';
import { initGameDefaults, loadStudio, state, store } from './state.js';
import { closeDialogs } from './ui.js';

document.addEventListener('click', (e) => {
  if (e.target instanceof HTMLDialogElement) return closeDialogs(); // backdrop
  const el = e.target.closest('[data-act]');
  if (el) actions[el.dataset.act](...JSON.parse(el.dataset.args || '[]'));
});

// Typing updates state without redrawing, so the cursor never jumps.
document.addEventListener('input', (e) => {
  const { bind, input } = e.target.dataset;
  if (input) {
    state[input] = e.target.value;
    if (input === 'searchQuery') {
      if (!e.isComposing) render();
    } else {
      refreshStudioStatus();
    }
  } else if (bind && e.target.type !== 'number') {
    setDraftValue(bind, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
    refreshStudioStatus();
  }
});
document.addEventListener('compositionend', (e) => {
  if (e.target.dataset.input === 'searchQuery') render();
});

// Player limits change the shape of the form. If the field lost focus because
// another control was pressed, wait for that click before redrawing.
let pointerDown = false;
document.addEventListener('pointerdown', () => { pointerDown = true; }, true);
for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, () => { pointerDown = false; }, true);
document.addEventListener('change', (e) => {
  if (e.target.dataset.file) return handleJsonFile(e.target.files[0]);
  if (e.target.dataset.bind && e.target.type === 'number') {
    setDraftValue(e.target.dataset.bind, e.target.value);
    if (pointerDown) document.addEventListener('click', () => render(), { once: true });
    else render();
  }
});

// Remember which setup step placeholders should be inserted into.
document.addEventListener('focusin', (e) => {
  const step = e.target.closest('[data-step]');
  if (!step) return;
  state.studioFocusedStepIdx = Number(step.dataset.step);
  document.querySelectorAll('[data-step]').forEach((el) => {
    el.classList.toggle('border-amberPill/60', el === step);
    el.classList.toggle('border-borderSubtle', el !== step);
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && e.target.dataset.input === 'searchQuery' && state.searchQuery) {
    e.preventDefault();
    actions.clearSearch();
  }
});

for (const type of ['dragover', 'dragleave', 'drop']) {
  document.addEventListener(type, (e) => {
    const zone = e.target.closest?.('[data-dropzone]');
    if (!zone) return;
    e.preventDefault();
    zone.classList.toggle('border-amberPill', type === 'dragover');
    if (type === 'drop') handleJsonFile(e.dataTransfer.files[0]);
  });
}

window.addEventListener('popstate', () => {
  closeDialogs();
  applyRoute();
});

loadStudio();
initGameDefaults(store.sessions.last || 'scout');
applyRoute(true);
