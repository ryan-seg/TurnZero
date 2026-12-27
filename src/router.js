import { render } from './render.js';
import { createBlankGameDraft } from './schema.js';
import { findGame, initGameDefaults, resetProgress, restoreSession, state } from './state.js';

/**
 * Hash routes, so Back/Forward and refresh work on any static host:
 *   #/   #/setup/<game>   #/play/<game>   #/studio
 */
const hashFor = (screen) => {
  if (screen === 'library') return '#/';
  return screen === 'studio' ? '#/studio' : `#/${screen}/${encodeURIComponent(state.selectedGameId)}`;
};

export function goTo(screen) {
  state.screen = screen;
  if (screen === 'studio') state.studioDraft ??= createBlankGameDraft();
  if (location.hash !== hashFor(screen)) history.pushState(null, '', hashFor(screen));
  render();
  window.scrollTo({ top: 0 });
}

/** Makes the app match the address bar (first load, Back/Forward, shared link). */
export function applyRoute(isFirstLoad = false) {
  const [, screen = '', rawId = ''] = location.hash.split('/');
  let id = '';
  try {
    id = decodeURIComponent(rawId);
  } catch { /* malformed link: fall through to the library */ }

  if ((screen === 'setup' || screen === 'play') && findGame(id)) {
    if (isFirstLoad || state.selectedGameId !== id || state.screen === 'library') {
      if (!restoreSession(id)) {
        initGameDefaults(id);
        resetProgress();
      }
    }
    state.screen = screen;
  } else if (screen === 'studio') {
    state.studioDraft ??= createBlankGameDraft();
    state.screen = 'studio';
  } else {
    state.screen = 'library';
    if (location.hash !== '#/') history.replaceState(null, '', '#/');
  }
  render();
  window.scrollTo({ top: 0 });
}
