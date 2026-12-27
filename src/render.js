import { escapeHtml, safeExternalUrl, validateGameSchema } from './schema.js';
import { getCurrentGame, saveSession, state } from './state.js';
import { renderHeader } from './views/header.js';
import { renderLibraryScreen } from './views/library.js';
import { renderPlayScreen } from './views/play.js';
import { renderSetupScreen } from './views/setup.js';
import { jsonStatusHtml, renderStudioScreen, studioStatusHtml } from './views/studio.js';

const SCREENS = {
  library: renderLibraryScreen,
  setup: renderSetupScreen,
  play: renderPlayScreen,
  studio: renderStudioScreen,
};

const focusKey = (el) => el.id || el.dataset.bind || el.dataset.input || (el.dataset.act && el.dataset.act + (el.dataset.args || ''));
let lastScreen = null;

/** Redraws the page from state, keeping keyboard focus and cursor position. */
export function render() {
  const app = document.getElementById('app');
  const game = getCurrentGame();
  const active = app.contains(document.activeElement) ? document.activeElement : null;
  const key = active && focusKey(active);
  let cursor = null;
  try {
    if (active) cursor = [active.selectionStart, active.selectionEnd];
  } catch { /* not a text field */ }

  app.innerHTML = renderHeader(game) + SCREENS[state.screen](game);

  if (state.screen !== lastScreen) app.querySelector('main').classList.add('animate-in');
  lastScreen = state.screen;
  document.title = state.screen === 'setup' || state.screen === 'play'
    ? `${game.name} — TurnZero`
    : 'TurnZero — Just-In-Time Board Game Rules';

  if (key) {
    const next = [...app.querySelectorAll('button, input, textarea, select')].find((el) => focusKey(el) === key);
    next?.focus({ preventScroll: true });
    if (next && typeof cursor?.[0] === 'number') {
      try {
        next.setSelectionRange(...cursor);
      } catch { /* not a text field */ }
    }
  }
  saveSession();
}

/** Updates the Studio's status text while typing, without redrawing the form. */
export function refreshStudioStatus() {
  const status = document.getElementById('studio-status');
  if (status) status.innerHTML = studioStatusHtml(validateGameSchema(state.studioDraft));
  const json = document.getElementById('json-status');
  if (json) json.innerHTML = jsonStatusHtml();
  document.querySelectorAll('[data-test-link]').forEach((slot) => {
    const url = safeExternalUrl(state.studioDraft.resources[slot.dataset.testLink]);
    slot.innerHTML = url
      ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="px-2 py-0.5 rounded-md bg-white/10 border border-white/20 text-[11px] font-extrabold text-ivory">Test ↗</a>`
      : '';
  });
}
