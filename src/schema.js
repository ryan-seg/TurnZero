/**
 * Pure helpers for game guides: validation, clean-up, the text-outline parser
 * and placeholder rendering. Nothing here touches the DOM or storage.
 */
export const MAX_PLAYERS = 20;

export const clone = (obj) => JSON.parse(JSON.stringify(obj));

export const isBlank = (v) => v === null || v === undefined || String(v).trim() === '';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function slugify(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'game-' + Date.now().toString(36);
}

/** Returns a safe http(s) URL, or '' if the input is anything else. */
export function safeExternalUrl(url) {
  try {
    const parsed = new URL(String(url ?? '').trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
}

/** Fills {{placeholders}} and <<pilot:…>> tags. Returns escaped HTML. */
export function interpolateHtml(text, game, playerCount) {
  return escapeHtml(text)
    .replace(/\{\{([a-zA-Z0-9_-]+)\}\}/g, (token, name) => {
      if (name === 'players') return `<span class="jit-pill">${playerCount}</span>`;
      const value = game.dynamicVars?.[name]?.byPlayerCount?.[String(playerCount)];
      return `<span class="jit-pill">${isBlank(value) ? token : escapeHtml(value)}</span>`;
    })
    .replace(/&lt;&lt;(pilot|copilot):(.+?)&gt;&gt;/g, '<span class="$1-pill">$2</span>');
}

/** Pass options = null to ignore option requirements (used by the Studio preview). */
export function getActiveSetupSteps(game, playerCount, options) {
  return (game.setupSteps || []).filter((step) => {
    if (step.playerCounts?.length > 0 && !step.playerCounts.includes(playerCount)) return false;
    return !(step.requireOption && options && !options[step.requireOption]);
  });
}

/** Accepts JSON as pasted from an AI chat, with or without a ``` code fence. */
export function parseGameJson(text) {
  const fenced = String(text).match(/```(?:json)?\s*([\s\S]*?)```/i);
  return JSON.parse(fenced ? fenced[1] : text);
}

export function validateGameSchema(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { valid: false, errors: ['Each game must be a JSON object.'] };
  }
  const errors = [];
  const minP = Number(obj.minPlayers);
  const maxP = Number(obj.maxPlayers);
  if (isBlank(obj.name)) errors.push('Missing required "name" (Game Title).');
  if (!Number.isInteger(minP) || minP < 1) errors.push('"minPlayers" must be a whole number of at least 1.');
  if (!Number.isInteger(maxP) || maxP < minP) errors.push('"maxPlayers" must be a whole number ≥ minPlayers.');
  if (maxP > MAX_PLAYERS) errors.push(`"maxPlayers" can be at most ${MAX_PLAYERS}.`);
  if (!Array.isArray(obj.setupSteps) || obj.setupSteps.length === 0) errors.push('Add at least 1 setup step in "setupSteps".');
  if (!Array.isArray(obj.phases) || obj.phases.length === 0) errors.push('Add at least 1 gameplay phase in "phases".');
  for (const key of ['manualUrl', 'youtubeUrl']) {
    if (!isBlank(obj.resources?.[key]) && !safeExternalUrl(obj.resources[key])) {
      errors.push(`"resources.${key}" must be a valid http:// or https:// URL.`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function createBlankGameDraft() {
  return {
    id: '',
    name: '',
    subtitle: '',
    icon: '🎲',
    playtime: '30 min',
    minPlayers: 2,
    maxPlayers: 4,
    isCoop: false,
    resources: { manualUrl: '', manualLabel: '', youtubeUrl: '', youtubeLabel: '' },
    roles: [],
    options: [],
    northStar: { premise: '', winCondition: '', coreTension: '' },
    dynamicVars: {},
    setupSteps: [{ title: 'Prepare Components', instruction: '', note: '', playerCounts: [], requireOption: '' }],
    specialTrack: null,
    phases: [
      { name: 'Main Turn', summary: '', round1Tip: '', actions: [{ name: '', summary: '', details: '' }], gotchaGate: [''] },
    ],
    triggers: [],
    endGame: { triggerCondition: '', checklist: [{ label: '', detail: '' }] },
  };
}

const text = (v, fallback = '') => (isBlank(v) ? fallback : String(v).trim());
const objects = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
const clampPlayers = (v, fallback) => Math.min(MAX_PLAYERS, Math.max(1, parseInt(v, 10) || fallback));
const RESERVED_KEYS = new Set(['players', '__proto__', 'constructor', 'prototype']);
export const cleanVarKey = (key) => {
  const k = String(key ?? '').replace(/[^a-zA-Z0-9_-]/g, '');
  return RESERVED_KEYS.has(k) ? '' : k;
};

function normalizeTrack(track) {
  const rounds = objects(track?.rounds);
  if (track?.type !== 'altitude' || rounds.length === 0) return null;
  return {
    type: 'altitude',
    rounds: rounds.map((r, i) => ({
      round: i + 1,
      altitude: text(r.altitude, `Round ${i + 1}`),
      firstPlayer: r.firstPlayer === 'copilot' ? 'copilot' : 'pilot',
      rerollGain: !!r.rerollGain,
      isFinal: !!r.isFinal,
      label: text(r.label),
    })),
  };
}

/** Turns any validated input into a complete, predictable game. Drops blank rows. */
export function normalizeGameObject(raw) {
  const minPlayers = clampPlayers(raw.minPlayers, 2);
  const dynamicVars = {};
  if (raw.dynamicVars && typeof raw.dynamicVars === 'object') {
    for (const [key, dv] of Object.entries(raw.dynamicVars)) {
      const k = cleanVarKey(key);
      if (!k || !dv || typeof dv !== 'object') continue;
      const byPlayerCount = {};
      for (const [n, value] of Object.entries(dv.byPlayerCount || {})) {
        if (/^\d+$/.test(n)) byPlayerCount[n] = text(value);
      }
      dynamicVars[k] = { label: text(dv.label, k), byPlayerCount };
    }
  }
  return {
    id: slugify(isBlank(raw.id) ? raw.name : raw.id),
    name: text(raw.name, 'Untitled Game'),
    subtitle: text(raw.subtitle),
    icon: text(raw.icon, '🎲'),
    playtime: text(raw.playtime, '30 min'),
    minPlayers,
    maxPlayers: Math.max(minPlayers, clampPlayers(raw.maxPlayers, 4)),
    isCoop: !!raw.isCoop,
    resources: {
      manualUrl: text(raw.resources?.manualUrl),
      manualLabel: text(raw.resources?.manualLabel),
      youtubeUrl: text(raw.resources?.youtubeUrl),
      youtubeLabel: text(raw.resources?.youtubeLabel),
    },
    roles: objects(raw.roles).map((r) => ({ name: text(r.name), color: text(r.color) })),
    options: objects(raw.options)
      .filter((o) => !isBlank(o.label) || !isBlank(o.id))
      .map((o) => ({
        id: text(o.id) || slugify(o.label),
        label: text(o.label, text(o.id)),
        description: text(o.description),
        defaultEnabled: !!o.defaultEnabled,
      })),
    northStar: {
      premise: text(raw.northStar?.premise),
      winCondition: text(raw.northStar?.winCondition),
      coreTension: text(raw.northStar?.coreTension),
    },
    dynamicVars,
    setupSteps: objects(raw.setupSteps).map((s) => ({
      title: text(s.title, 'Setup Step'),
      instruction: text(s.instruction),
      note: text(s.note),
      playerCounts: Array.isArray(s.playerCounts) ? s.playerCounts.map(Number).filter(Number.isInteger) : [],
      requireOption: text(s.requireOption),
    })),
    specialTrack: normalizeTrack(raw.specialTrack),
    phases: objects(raw.phases).map((p) => ({
      name: text(p.name, 'Phase'),
      summary: text(p.summary),
      round1Tip: text(p.round1Tip),
      silencePhase: !!p.silencePhase,
      actions: objects(p.actions)
        .filter((a) => !isBlank(a.name) || !isBlank(a.summary) || !isBlank(a.details))
        .map((a) => ({ name: text(a.name, 'Action'), summary: text(a.summary), details: text(a.details) })),
      gotchaGate: Array.isArray(p.gotchaGate) ? p.gotchaGate.filter((g) => !isBlank(g)).map(String) : [],
    })),
    triggers: objects(raw.triggers)
      .filter((t) => !isBlank(t.title) || !isBlank(t.content))
      .map((t) => ({ title: text(t.title, 'Rule Note'), tag: text(t.tag, 'Rule'), content: text(t.content) })),
    endGame: {
      triggerCondition: text(raw.endGame?.triggerCondition),
      checklist: objects(raw.endGame?.checklist)
        .filter((c) => !isBlank(c.label) || !isBlank(c.detail))
        .map((c) => ({ label: text(c.label), detail: text(c.detail) })),
    },
  };
}

export function uniqueId(base, takenIds) {
  const taken = new Set(takenIds);
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  return id;
}

/** Matches title, tags, co-op/custom flags, or a player count such as "2p". */
export function matchesSearchQuery(game, rawQuery) {
  const q = (rawQuery || '').trim().toLowerCase();
  if (!q) return true;
  const count = q.match(/^(\d+)\s*(?:p|players?)?$/);
  if (count && Number(count[1]) >= game.minPlayers && Number(count[1]) <= game.maxPlayers) return true;
  return [
    game.name,
    game.subtitle,
    game.playtime,
    game.isCoop ? 'co-op coop cooperative' : 'competitive',
    game._isCustom ? 'custom' : 'built-in builtin',
    ...(game.options || []).map((o) => `${o.label} ${o.description}`),
    ...(game.triggers || []).map((t) => `${t.title} ${t.tag}`),
  ].join(' ').toLowerCase().includes(q);
}

const stripBullet = (line) => line.replace(/^(?:[-*•]|\d+[.)])\s*/, '');
function splitAtColon(line, maxTitle = Infinity) {
  const i = line.indexOf(':');
  return i > 0 && i < maxTitle ? [line.slice(0, i).trim(), line.slice(i + 1).trim()] : null;
}

/** Parses the simple Markdown outline from the Studio's "Quick Text" tab. */
export function parseOutline(raw) {
  const draft = createBlankGameDraft();
  draft.setupSteps = [];
  draft.phases = [];
  draft.endGame.checklist = [];
  let section = 'header';
  let phase = null;
  const addPhase = (name) => {
    phase = { name, summary: '', round1Tip: '', actions: [], gotchaGate: [] };
    draft.phases.push(phase);
  };

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('### ')) {
      section = 'phases';
      addPhase(stripBullet(line.slice(4).trim()));
      continue;
    }
    if (line.startsWith('## ')) {
      const h = line.slice(3).toLowerCase();
      section = h.includes('north') ? 'northStar'
        : h.includes('setup') ? 'setup'
        : h.includes('phase') ? 'phases'
        : h.includes('trigger') ? 'triggers'
        : h.includes('scor') || h.includes('end') ? 'scoring'
        : section;
      phase = null;
      continue;
    }
    if (line.startsWith('# ')) {
      draft.name = line.slice(2).trim();
      continue;
    }

    const field = line.match(/^([a-z][a-z ]*?)\s*:\s*(.+)$/i);
    const key = field?.[1].toLowerCase().replace(/\s+/g, '');
    const value = field?.[2].trim();
    const item = stripBullet(line);

    if (section === 'header') {
      if (key === 'subtitle' || key === 'playtime' || key === 'icon') draft[key] = value;
      else if (key === 'player' || key === 'players') {
        const nums = value.match(/\d+/g)?.map(Number);
        if (nums) {
          draft.minPlayers = nums[0];
          draft.maxPlayers = nums[1] ?? nums[0];
        }
      } else if (key === 'manual') {
        draft.resources.manualUrl = value;
        draft.resources.manualLabel = 'Official Rulebook (PDF)';
      } else if (key === 'youtube') {
        draft.resources.youtubeUrl = value;
        draft.resources.youtubeLabel = 'YouTube How-to-Play Tutorial';
      }
    } else if (section === 'northStar') {
      const target = { premise: 'premise', wincondition: 'winCondition', coretension: 'coreTension' }[key];
      if (target) draft.northStar[target] = value;
    } else if (section === 'setup') {
      const [title, instruction] = splitAtColon(item, 45) || [`Setup Step ${draft.setupSteps.length + 1}`, item];
      draft.setupSteps.push({ title, instruction, note: '', playerCounts: [], requireOption: '' });
    } else if (section === 'phases') {
      if (!phase) addPhase('Main Phase');
      if (key === 'summary') phase.summary = value;
      else if (key === 'gate') phase.gotchaGate.push(value);
      else if (item !== line) {
        const [name, summary] = splitAtColon(item, 50) || [item, ''];
        phase.actions.push({ name, summary, details: '' });
      }
    } else if (section === 'triggers') {
      const parts = splitAtColon(item);
      if (parts) draft.triggers.push({ title: parts[0], tag: 'Rule', content: parts[1] });
    } else if (section === 'scoring') {
      if (key === 'trigger') draft.endGame.triggerCondition = value;
      else if (item !== line) {
        const [label, detail] = splitAtColon(item) || [item, ''];
        draft.endGame.checklist.push({ label, detail });
      }
    }
  }

  if (draft.setupSteps.length === 0) draft.setupSteps.push({ title: 'Setup', instruction: '', note: '', playerCounts: [], requireOption: '' });
  if (draft.phases.length === 0) addPhase('Turn Phase');
  return { ...normalizeGameObject(draft), name: draft.name, id: '' };
}
