import { clone, interpolateHtml, normalizeGameObject, validateGameSchema } from './schema.js';

const KEYS = {
  custom: 'turnzero_custom_games_v1',
  edits: 'turnzero_builtin_edits_v1',
  sessions: 'turnzero_sessions_v1',
  studio: 'turnzero_studio_draft_v1',
};

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

/** Returns false when the browser refuses to store (full, or private mode). */
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Every JSON file in src/games is a built-in game. Drop in an exported file to add one.
const files = import.meta.glob('./games/*.json', { eager: true, import: 'default' });
export const BUILTIN_GAMES = Object.values(files).map(normalizeGameObject);

const loadGames = (list) => list.filter((g) => validateGameSchema(g).valid).map(normalizeGameObject);
const storedCustom = read(KEYS.custom, []);
const storedEdits = read(KEYS.edits, {});

export const store = {
  custom: Array.isArray(storedCustom) ? loadGames(storedCustom) : [],
  /** Local edits to built-in games, by id. */
  edits: Object.fromEntries(loadGames(Object.values(storedEdits)).map((g) => [g.id, g])),
  /** Games in progress, by id, plus which one was played last. */
  sessions: { last: null, byId: {}, ...read(KEYS.sessions, {}) },
};

export const saveCustomGames = () => write(KEYS.custom, store.custom);
export const saveEdits = () => write(KEYS.edits, store.edits);

export const state = {
  screen: 'library', // 'library' | 'setup' | 'play' | 'studio'
  searchQuery: '',
  selectedGameId: 'scout',
  playerCount: 3,
  options: {},
  experience: 'first-time', // 'first-time' | 'refresher'
  setupChecked: {},
  round: 1,
  phaseIndex: 0,
  playTab: 'phases', // 'phases' | 'endGame'
  expandedActions: {},
  showRound1Tip: true,
  endGameChecked: {},

  studioTab: 'form', // 'form' | 'json' | 'text'
  studioSection: 0,
  studioEditingId: null, // id of the custom game being edited, or null for a new one
  studioDraft: null,
  studioDirty: false,
  studioFocusedStepIdx: 0,
  studioPreviewPlayers: 2,
  studioShowPreview: false,
  studioJsonInput: '',
  studioTextInput: '',
};

export function getAllGames() {
  return [
    ...BUILTIN_GAMES.map((g) => ({ ...(store.edits[g.id] || g), _isCustom: false, _isEdited: !!store.edits[g.id] })),
    ...store.custom.map((g) => ({ ...g, _isCustom: true })),
  ].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

export const findGame = (id) => getAllGames().find((g) => g.id === id);
export const getCurrentGame = () => findGame(state.selectedGameId) || getAllGames()[0];
export const isCustomGameId = (id) => store.custom.some((g) => g.id === id);

/** The game without the app's own bookkeeping fields, ready to export. */
export function exportable(game) {
  const { _isCustom, _isEdited, ...rest } = game;
  return clone(rest);
}

export const interpolate = (text, game, playerCount = state.playerCount) => interpolateHtml(text, game, playerCount);

const fitPlayers = (game, n) => Math.min(Math.max(n || 3, game.minPlayers), game.maxPlayers);

export function initGameDefaults(gameId) {
  const game = findGame(gameId) || getAllGames()[0];
  state.selectedGameId = game.id;
  state.playerCount = fitPlayers(game, state.playerCount);
  state.options = Object.fromEntries(game.options.map((o) => [o.id, o.defaultEnabled]));
}

export function resetProgress() {
  Object.assign(state, {
    setupChecked: {},
    round: 1,
    phaseIndex: 0,
    playTab: 'phases',
    expandedActions: {},
    showRound1Tip: state.experience === 'first-time',
    endGameChecked: {},
  });
}

const SESSION_FIELDS = [
  'screen', 'playerCount', 'options', 'experience', 'setupChecked',
  'round', 'phaseIndex', 'playTab', 'showRound1Tip', 'endGameChecked',
];

export function saveSession() {
  if (state.screen !== 'setup' && state.screen !== 'play') return;
  store.sessions.last = state.selectedGameId;
  store.sessions.byId[state.selectedGameId] = Object.fromEntries(SESSION_FIELDS.map((f) => [f, clone(state[f])]));
  write(KEYS.sessions, store.sessions);
}

export function dropSession(gameId) {
  delete store.sessions.byId[gameId];
  if (store.sessions.last === gameId) store.sessions.last = null;
  write(KEYS.sessions, store.sessions);
}

/** Loads a saved game in progress into state. Returns false if there is none. */
export function restoreSession(gameId) {
  const saved = store.sessions.byId[gameId];
  const game = findGame(gameId);
  if (!saved || !game) return false;
  initGameDefaults(gameId);
  resetProgress();
  for (const f of SESSION_FIELDS) if (f in saved && f !== 'screen') state[f] = clone(saved[f]);
  state.playerCount = fitPlayers(game, state.playerCount);
  state.phaseIndex = Math.min(state.phaseIndex, game.phases.length - 1);
  return true;
}

export function saveStudio() {
  const { studioDraft, studioEditingId, studioDirty } = state;
  return write(KEYS.studio, studioDirty ? { studioDraft, studioEditingId, studioDirty } : null);
}

export function loadStudio() {
  const saved = read(KEYS.studio, null);
  if (!saved?.studioDraft?.northStar) return;
  Object.assign(state, saved);
  if (state.studioEditingId && !isCustomGameId(state.studioEditingId)) state.studioEditingId = null;
}
