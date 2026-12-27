import { AI_RULEBOOK_PROMPT, SAMPLE_CASCADIA_MD } from './authoring-text.js';
import { render } from './render.js';
import { goTo } from './router.js';
import {
  cleanVarKey, clone, createBlankGameDraft, normalizeGameObject, parseGameJson,
  parseOutline, slugify, uniqueId, validateGameSchema,
} from './schema.js';
import {
  BUILTIN_GAMES, dropSession, exportable, findGame, getAllGames, getCurrentGame, initGameDefaults,
  interpolate, isCustomGameId, resetProgress, restoreSession, saveCustomGames, saveEdits, saveStudio, state, store,
} from './state.js';
import { closeDialogs, copyText, downloadJson, openConfirm, openRuleDialog, setJsonMessage, showToast } from './ui.js';

const scrollTop = () => window.scrollTo({ top: 0 });
const STORAGE_FULL = 'This browser could not store that. Export the JSON to keep a copy.';

/** Finds the object and key for a draft path such as "phases.0.name". */
function resolveDraft(path) {
  const keys = path.split('.');
  const last = keys.pop();
  return [keys.reduce((obj, k) => obj[k], state.studioDraft), last];
}

const NEW_ROWS = {
  options: () => ({ id: 'opt-' + Date.now().toString(36), label: '', description: '', defaultEnabled: false }),
  setupSteps: () => ({ title: '', instruction: '', note: '', playerCounts: [], requireOption: '' }),
  phases: () => ({ name: '', summary: '', round1Tip: '', actions: [NEW_ROWS.actions()], gotchaGate: [''] }),
  actions: () => ({ name: '', summary: '', details: '' }),
  gotchaGate: () => '',
  triggers: () => ({ title: '', tag: 'Rule', content: '' }),
  checklist: () => ({ label: '', detail: '' }),
};

function draftChanged() {
  state.studioDirty = true;
  saveStudio();
  render();
}

export function setDraftValue(path, value) {
  const d = state.studioDraft;
  const [obj, key] = resolveDraft(path);
  obj[key] = value;
  if (path === 'minPlayers' || path === 'maxPlayers') {
    const { minPlayers } = normalizeGameObject(d);
    d.minPlayers = minPlayers;
    d.maxPlayers = normalizeGameObject(d).maxPlayers;
    state.studioPreviewPlayers = Math.min(Math.max(state.studioPreviewPlayers, d.minPlayers), d.maxPlayers);
  }
  state.studioDirty = true;
  saveStudio();
}

function openDraft(draft, { editingId = null, dirty = false } = {}) {
  Object.assign(state, {
    studioDraft: draft,
    studioEditingId: editingId,
    studioDirty: dirty,
    studioTab: 'form',
    studioSection: 0,
    studioFocusedStepIdx: 0,
    studioPreviewPlayers: draft.minPlayers,
    studioShowPreview: false,
  });
  saveStudio();
  goTo('studio');
}

/** Opens a draft, asking first if that would throw away unsaved work. */
function guardDraft(action, args, open) {
  if (!state.studioDirty) return open();
  openConfirm({
    title: 'Replace your unsaved draft?',
    body: `"${state.studioDraft.name || 'Untitled game'}" in the Game Studio has not been saved to your library.`,
    confirmLabel: 'Replace Draft',
    action,
    args: [...args, true],
  });
}

function addGames(rawGames) {
  const list = rawGames.map((raw, i) => {
    const check = validateGameSchema(raw);
    if (!check.valid) throw new Error(`${raw?.name || `Game #${i + 1}`}: ${check.errors[0]}`);
    return normalizeGameObject(raw);
  });
  const ids = getAllGames().map((g) => g.id);
  for (const game of list) {
    game.id = uniqueId(game.id, ids);
    ids.push(game.id);
  }
  store.custom.push(...list);
  return { list, stored: saveCustomGames() };
}

export function handleJsonFile(file) {
  if (!file) return;
  file.text().then((content) => {
    state.studioJsonInput = content;
    render();
    showToast(`Loaded "${file.name}"`);
  }, () => showToast('Could not read that file.', 'rose'));
}

export const actions = {
  // --- Generic state changes ---
  set(key, value) {
    state[key] = value;
    render();
  },
  toggle(key) {
    state[key] = !state[key];
    render();
  },
  toggleIn(map, key) {
    state[map][key] = !state[map][key];
    render();
  },
  goToScreen(screen) {
    goTo(screen);
  },
  closeDialogs,

  // --- Library ---
  clearSearch() {
    state.searchQuery = '';
    render();
    document.getElementById('library-search-input')?.focus();
  },
  selectGame(id) {
    initGameDefaults(id);
    render();
    // On phones the settings panel sits below the whole list, so bring it into view.
    if (window.innerWidth < 1024) document.getElementById('configure').scrollIntoView({ behavior: 'smooth' });
  },
  startSetupWizard() {
    resetProgress();
    goTo('setup');
  },
  resumeGame(id) {
    const screen = store.sessions.byId[id]?.screen || 'play';
    if (restoreSession(id)) goTo(screen);
  },
  exportGame(id) {
    downloadJson(`${id}.json`, exportable(findGame(id)));
  },
  exportAllCustomGames() {
    downloadJson('turnzero-custom-games.json', store.custom);
  },
  promptDeleteCustomGame(id) {
    openConfirm({
      title: `Delete "${findGame(id).name}"?`,
      body: 'This removes the custom game from this browser. It cannot be undone.',
      confirmLabel: 'Delete Game',
      action: 'deleteCustomGame',
      args: [id],
    });
  },
  deleteCustomGame(id) {
    store.custom = store.custom.filter((g) => g.id !== id);
    saveCustomGames();
    dropSession(id);
    if (state.studioEditingId === id) state.studioEditingId = null;
    if (state.selectedGameId === id) initGameDefaults(getAllGames()[0].id);
    closeDialogs();
    render();
    showToast('Custom game deleted', 'amber');
  },

  // --- Playing ---
  openTriggerModal(idx) {
    const game = getCurrentGame();
    const t = game.triggers[idx];
    openRuleDialog({ tag: t.tag, titleHtml: interpolate(t.title, game), bodyHtml: interpolate(t.content, game) });
  },
  nextPhase() {
    const game = getCurrentGame();
    if (state.phaseIndex < game.phases.length - 1) {
      state.phaseIndex += 1;
    } else if (game.specialTrack && state.round >= game.specialTrack.rounds.length) {
      state.playTab = 'endGame';
      showToast('Final round complete — run the win checklist!', 'amber');
    } else {
      state.phaseIndex = 0;
      state.round += 1;
      state.showRound1Tip = false;
      showToast(`Starting Round ${state.round}!`);
    }
    render();
    scrollTop();
  },
  adjustRound(delta) {
    const max = getCurrentGame().specialTrack?.rounds.length ?? Infinity;
    state.round = Math.min(Math.max(1, state.round + delta), max);
    if (state.round > 1) state.showRound1Tip = false;
    render();
  },
  finishGame() {
    const id = state.selectedGameId;
    goTo('library');
    dropSession(id);
    render();
  },

  // --- Guide JSON dialog ---
  openJsonModal() {
    document.getElementById('json-editor').value = JSON.stringify(exportable(getCurrentGame()), null, 2);
    document.getElementById('json-reset').hidden = isCustomGameId(state.selectedGameId);
    setJsonMessage('');
    document.getElementById('json-modal').showModal();
  },
  async copyGameJson() {
    const ok = await copyText(document.getElementById('json-editor').value);
    setJsonMessage(ok ? 'Copied.' : 'Could not copy automatically. Select the text and copy it.', !ok);
  },
  downloadGameJson() {
    const game = getCurrentGame();
    downloadJson(`${game.id}.json`, exportable(game));
  },
  resetGameJson() {
    const original = BUILTIN_GAMES.find((g) => g.id === state.selectedGameId);
    document.getElementById('json-editor').value = JSON.stringify(original, null, 2);
    setJsonMessage('Original text restored. Choose Save Changes to keep it.');
  },
  applyGameJson() {
    const id = state.selectedGameId;
    let clean;
    try {
      const parsed = parseGameJson(document.getElementById('json-editor').value);
      const check = validateGameSchema(parsed);
      if (!check.valid) throw new Error(check.errors.join(' '));
      clean = { ...normalizeGameObject(parsed), id }; // the id is fixed once a game exists
    } catch (e) {
      setJsonMessage(e.message, true);
      return;
    }
    let stored;
    if (isCustomGameId(id)) {
      store.custom = store.custom.map((g) => (g.id === id ? clean : g));
      stored = saveCustomGames();
    } else {
      const original = BUILTIN_GAMES.find((g) => g.id === id);
      if (JSON.stringify(original) === JSON.stringify(clean)) delete store.edits[id];
      else store.edits[id] = clean;
      stored = saveEdits();
    }
    initGameDefaults(id);
    closeDialogs();
    render();
    showToast(stored ? `Updated "${clean.name}"` : STORAGE_FULL, stored ? 'emerald' : 'amber');
  },

  // --- Studio: opening and saving ---
  openStudioNew(prefillName = '', confirmed = false) {
    closeDialogs();
    const name = prefillName.trim();
    if (state.studioDirty && !name) {
      goTo('studio');
      showToast('Picked up your unsaved draft', 'amber');
      return;
    }
    const open = () => {
      openDraft({ ...createBlankGameDraft(), name }, { dirty: !!name });
    };
    if (confirmed) open();
    else guardDraft('openStudioNew', [prefillName], open);
  },
  openStudioEdit(id, confirmed = false) {
    closeDialogs();
    const open = () => openDraft(exportable(findGame(id)), { editingId: id });
    if (confirmed || (state.studioDirty && state.studioEditingId === id)) return confirmed ? open() : goTo('studio');
    guardDraft('openStudioEdit', [id], open);
  },
  openStudioClone(id, confirmed = false) {
    closeDialogs();
    const open = () => {
      const copy = exportable(findGame(id));
      openDraft({ ...copy, id: '', name: `${copy.name} (Custom)` }, { dirty: true });
    };
    if (confirmed) open();
    else guardDraft('openStudioClone', [id], open);
  },
  saveStudioDraft(playNow) {
    const check = validateGameSchema(state.studioDraft);
    if (!check.valid) return showToast(check.errors[0], 'rose');

    const editingId = state.studioEditingId;
    const game = normalizeGameObject(state.studioDraft);
    let stored;
    if (editingId && isCustomGameId(editingId)) {
      game.id = editingId;
      store.custom = store.custom.map((g) => (g.id === editingId ? game : g));
      stored = saveCustomGames();
    } else {
      const added = addGames([{ ...game, id: slugify(game.name) }]);
      game.id = added.list[0].id;
      stored = added.stored;
    }
    // Keep the draft around if the browser refused to store the game.
    Object.assign(state, { studioDirty: !stored, studioEditingId: game.id, searchQuery: '' });
    saveStudio();
    initGameDefaults(game.id);
    if (playNow) actions.startSetupWizard();
    else goTo('library');
    showToast(stored ? `Saved "${game.name}" to your library` : STORAGE_FULL, stored ? 'emerald' : 'amber');
  },
  exportDraft() {
    const game = normalizeGameObject(state.studioDraft);
    downloadJson(`${game.id}.json`, game);
  },
  discardDraft() {
    if (!state.studioDirty) return actions.discardDraftNow();
    openConfirm({
      title: state.studioEditingId ? 'Discard your changes?' : 'Start over?',
      body: 'Everything you typed since the last save will be lost.',
      confirmLabel: 'Discard',
      action: 'discardDraftNow',
    });
  },
  discardDraftNow() {
    closeDialogs();
    const wasEditing = state.studioEditingId;
    openDraft(createBlankGameDraft());
    if (wasEditing) goTo('library');
  },

  // --- Studio: visual form ---
  draftSet(path, value) {
    setDraftValue(path, value);
    render();
  },
  draftAdd(path) {
    const [obj, key] = resolveDraft(path);
    obj[key].push(NEW_ROWS[key]());
    if (path === 'setupSteps') state.studioFocusedStepIdx = obj[key].length - 1;
    draftChanged();
  },
  draftRemove(path, idx) {
    const [obj, key] = resolveDraft(path);
    const [removed] = obj[key].splice(idx, 1);
    if (path === 'options') {
      // Steps tied to a removed option would never show again.
      state.studioDraft.setupSteps.forEach((s) => {
        if (s.requireOption === removed.id) s.requireOption = '';
      });
    }
    if (path === 'setupSteps') state.studioFocusedStepIdx = Math.max(0, Math.min(state.studioFocusedStepIdx, obj[key].length - 1));
    draftChanged();
  },
  draftMove(path, idx, dir) {
    const [obj, key] = resolveDraft(path);
    const arr = obj[key];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    draftChanged();
  },
  draftTogglePlayer(stepIdx, players) {
    const step = state.studioDraft.setupSteps[stepIdx];
    step.playerCounts = step.playerCounts.includes(players)
      ? step.playerCounts.filter((n) => n !== players)
      : [...step.playerCounts, players].sort((a, b) => a - b);
    draftChanged();
  },
  addDynamicVar() {
    const key = cleanVarKey(document.getElementById('new-var-name').value);
    const label = document.getElementById('new-var-label').value.trim();
    const vars = state.studioDraft.dynamicVars;
    if (!key) return showToast('Enter a variable key like startingCards', 'amber');
    if (vars[key]) return showToast(`"${key}" already exists`, 'amber');
    vars[key] = { label: label || key, byPlayerCount: {} };
    draftChanged();
  },
  removeDynamicVar(key) {
    delete state.studioDraft.dynamicVars[key];
    draftChanged();
  },
  insertTokenIntoStep(token) {
    const step = state.studioDraft.setupSteps[state.studioFocusedStepIdx];
    if (!step) return showToast('Add a setup step first', 'amber');
    step.instruction = `${step.instruction} ${token}`.trim();
    draftChanged();
    showToast(`Inserted ${token} into Step ${state.studioFocusedStepIdx + 1}`);
  },

  // --- Studio: JSON and text tabs ---
  formatStudioJson() {
    try {
      state.studioJsonInput = JSON.stringify(parseGameJson(state.studioJsonInput), null, 2);
      render();
    } catch (e) {
      showToast(`Invalid JSON: ${e.message}`, 'rose');
    }
  },
  loadBlankJsonTemplate() {
    const tpl = clone(createBlankGameDraft());
    tpl.id = 'my-board-game';
    tpl.name = 'My Board Game';
    tpl.subtitle = 'Short one-line pitch';
    tpl.dynamicVars = { startingCards: { label: 'Starting Hand', byPlayerCount: { 2: '7 cards', 3: '6 cards', 4: '5 cards' } } };
    tpl.setupSteps = [{ title: 'Deal Hands', instruction: 'Deal {{startingCards}} to each of the {{players}} players.', note: '', playerCounts: [], requireOption: '' }];
    state.studioJsonInput = JSON.stringify(tpl, null, 2);
    render();
  },
  loadJsonIntoVisualForm(confirmed = false) {
    closeDialogs();
    let target;
    try {
      const parsed = parseGameJson(state.studioJsonInput);
      target = Array.isArray(parsed) ? parsed[0] : parsed;
      const check = validateGameSchema(target);
      if (!check.valid) throw new Error(check.errors[0]);
    } catch (e) {
      return showToast(e.message, 'rose');
    }
    const open = () => openDraft(normalizeGameObject(target), { dirty: true });
    if (confirmed) open();
    else guardDraft('loadJsonIntoVisualForm', [], open);
  },
  importJsonDirectly() {
    try {
      const { list, stored } = addGames([parseGameJson(state.studioJsonInput)].flat());
      if (list.length === 0) throw new Error('No games found in that file.');
      initGameDefaults(list[0].id);
      Object.assign(state, { studioJsonInput: '', searchQuery: '' });
      goTo('library');
      showToast(stored ? `Imported ${list.length} game${list.length > 1 ? 's' : ''}` : STORAGE_FULL, stored ? 'emerald' : 'amber');
    } catch (e) {
      showToast(`Import failed: ${e.message}`, 'rose');
    }
  },
  loadCascadiaSample() {
    state.studioTextInput = SAMPLE_CASCADIA_MD;
    render();
  },
  parseQuickTextToDraft(confirmed = false) {
    closeDialogs();
    if (!state.studioTextInput.trim()) return showToast('Paste or load a rules outline first', 'amber');
    const open = () => openDraft(parseOutline(state.studioTextInput), { dirty: true });
    if (confirmed) open();
    else guardDraft('parseQuickTextToDraft', [], open);
  },
  async copyPrompt() {
    const ok = await copyText(AI_RULEBOOK_PROMPT);
    showToast(ok ? 'AI rulebook prompt copied!' : 'Could not copy automatically', ok ? 'emerald' : 'amber');
  },
};
