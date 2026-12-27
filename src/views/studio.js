import { AI_RULEBOOK_PROMPT } from '../authoring-text.js';
import { act, bind } from '../html.js';
import { MAX_PLAYERS, escapeHtml, getActiveSetupSteps, parseGameJson, safeExternalUrl, validateGameSchema } from '../schema.js';
import { interpolate, state } from '../state.js';

export function studioStatusHtml(validation) {
  return validation.valid
    ? '<span class="text-emeraldWin">✓ Ready to save</span>'
    : `<span class="text-amber-400">⚠ ${escapeHtml(validation.errors[0])}</span>`;
}

export function jsonStatusHtml() {
  let statusHtml = '<span class="text-muted">Paste JSON or upload a .json file to validate.</span>';
  if (state.studioJsonInput.trim()) {
    try {
      const parsed = parseGameJson(state.studioJsonInput);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      const errs = [];
      arr.forEach((item, i) => {
        const v = validateGameSchema(item);
        if (!v.valid) errs.push(`Game #${i + 1}: ${v.errors[0]}`);
      });
      if (errs.length === 0) {
        statusHtml = `<span class="text-emeraldWin font-bold">✓ Valid TurnZero JSON (${arr.length} game${arr.length > 1 ? 's' : ''} ready to import)</span>`;
      } else {
        statusHtml = `<span class="text-rose-400 font-bold">✕ ${escapeHtml(errs[0])}</span>`;
      }
    } catch (e) {
      statusHtml = `<span class="text-rose-400 font-bold">✕ Syntax Error: ${escapeHtml(e.message)}</span>`;
    }
  }

  return statusHtml;
}

export function renderStudioScreen() {
  const d = state.studioDraft;
  const validation = validateGameSchema(d);
  const emojis = ['🎲', '🃏', '♟️', '⚔️', '🏰', '🚀', '✈️', '🎪', '💎', '🌾', '🐻', '🧩'];

  return `
    <main class="max-w-5xl w-full mx-auto px-4 py-6 pb-28 space-y-5">
      <!-- Studio Top Bar & 3 Tabs -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-ivory">${state.studioEditingId ? 'Edit Game' : 'Game Studio'}</h1>
          <p class="text-xs sm:text-sm text-muted">Build a custom JIT guide visually, upload JSON, or parse plain-text notes.</p>
        </div>
        <div class="inline-flex bg-card border border-borderSubtle rounded-xl p-1 gap-1 flex-wrap">
          <button ${act('set', 'studioTab','form')} class="px-3.5 py-2 rounded-lg text-xs font-extrabold transition ${state.studioTab === 'form' ? 'bg-amberPill text-slate-950' : 'text-muted hover:text-ivory'}">
            1. Visual Form Builder
          </button>
          <button ${act('set', 'studioTab','json')} class="px-3.5 py-2 rounded-lg text-xs font-extrabold transition ${state.studioTab === 'json' ? 'bg-amberPill text-slate-950' : 'text-muted hover:text-ivory'}">
            2. JSON / File Importer
          </button>
          <button ${act('set', 'studioTab','text')} class="px-3.5 py-2 rounded-lg text-xs font-extrabold transition ${state.studioTab === 'text' ? 'bg-amberPill text-slate-950' : 'text-muted hover:text-ivory'}">
            3. Quick Text / AI Prompt
          </button>
        </div>
      </div>

      ${state.studioTab === 'form' ? renderStudioFormTab(d, emojis) : ''}
      ${state.studioTab === 'json' ? renderStudioJsonTab() : ''}
      ${state.studioTab === 'text' ? renderStudioTextTab() : ''}
    </main>

    ${state.studioTab === 'form' ? `
      <!-- Sticky Bottom Save Bar -->
      <div class="fixed bottom-0 inset-x-0 z-30 bg-card/95 backdrop-blur-md border-t border-borderSubtle px-4 py-3">
        <div class="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div id="studio-status" class="flex items-center gap-2 text-xs font-bold">
            ${studioStatusHtml(validation)}
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <button ${act('discardDraft')} class="px-4 py-2 rounded-xl text-xs font-bold text-muted hover:bg-white/10 transition">${state.studioEditingId ? 'Discard Changes' : 'Start Over'}</button>
            <button ${act('exportDraft')} class="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/5 border border-white/15 text-ivory hover:bg-white/10 transition">Export .json</button>
            <button ${act('saveStudioDraft', false)} class="px-4 py-2 rounded-xl text-xs font-extrabold bg-cardElevated border border-emeraldWin/60 text-emerald-300 hover:bg-emeraldWin/15 transition">Save to Library</button>
            <button ${act('saveStudioDraft', true)} class="px-5 py-2 rounded-xl text-xs font-black bg-emeraldWin hover:bg-emerald-400 text-slate-950 transition shadow">Save &amp; Play Now →</button>
          </div>
        </div>
      </div>
    ` : ''}
  `;
}

function renderStudioFormTab(d, emojis) {
  const sections = [
    { label: '1. Basics & Options', done: !!d.name.trim() },
    { label: '2. North Star', done: !!(d.northStar.premise || d.northStar.winCondition) },
    { label: '3. Setup & Variables', done: d.setupSteps.length > 0 && !!d.setupSteps[0].instruction },
    { label: '4. Phases & Gates', done: d.phases.length > 0 && !!d.phases[0].name },
    { label: '5. Triggers & Scoring', done: d.triggers.length > 0 || d.endGame.checklist.length > 0 }
  ];

  let sectionHtml = '';

  // --- SECTION 0: BASICS & OPTIONS ---
  if (state.studioSection === 0) {
    sectionHtml = `
      <div class="space-y-5">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5">Game Title *</label>
            <input aria-label="Game Title *" type="text" value="${escapeHtml(d.name)}" ${bind('name')} placeholder="e.g., Cascadia" class="w-full px-3.5 py-2.5 rounded-xl bg-tabletop border border-borderSubtle text-sm text-ivory focus:outline-none focus:border-amberPill" />
          </div>
          <div>
            <label class="block text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5">Playtime</label>
            <input aria-label="Playtime" type="text" value="${escapeHtml(d.playtime)}" ${bind('playtime')} placeholder="e.g., 30-45 min" class="w-full px-3.5 py-2.5 rounded-xl bg-tabletop border border-borderSubtle text-sm text-ivory focus:outline-none focus:border-amberPill" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5">One-Line Subtitle</label>
          <input aria-label="One-Line Subtitle" type="text" value="${escapeHtml(d.subtitle)}" ${bind('subtitle')} placeholder="Short pitch shown on the Library card" class="w-full px-3.5 py-2.5 rounded-xl bg-tabletop border border-borderSubtle text-sm text-ivory focus:outline-none focus:border-amberPill" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="block text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5">Icon / Emoji</label>
            <input aria-label="Icon / Emoji" type="text" value="${escapeHtml(d.icon)}" ${bind('icon')} class="w-full px-3.5 py-2 rounded-xl bg-tabletop border border-borderSubtle text-base text-ivory mb-2" />
            <div class="flex flex-wrap gap-1">
              ${emojis.map(em => `<button type="button" ${act('draftSet', 'icon',em)} class="w-7 h-7 rounded-lg bg-cardElevated hover:bg-white/15 text-sm">${em}</button>`).join('')}
            </div>
          </div>
          <div>
            <label class="block text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5">Min Players</label>
            <input aria-label="Min Players" type="number" min="1" max="${MAX_PLAYERS}" value="${d.minPlayers}" ${bind('minPlayers')} class="w-full px-3.5 py-2.5 rounded-xl bg-tabletop border border-borderSubtle text-sm text-ivory" />
          </div>
          <div>
            <label class="block text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5">Max Players</label>
            <input aria-label="Max Players" type="number" min="1" max="${MAX_PLAYERS}" value="${d.maxPlayers}" ${bind('maxPlayers')} class="w-full px-3.5 py-2.5 rounded-xl bg-tabletop border border-borderSubtle text-sm text-ivory" />
          </div>
        </div>

        <label class="flex items-center gap-3 p-3.5 rounded-xl bg-cardElevated border border-borderSubtle cursor-pointer">
          <input type="checkbox" ${d.isCoop ? 'checked' : ''} ${bind('isCoop')} class="w-4 h-4 accent-emerald-500" />
          <div>
            <div class="text-sm font-bold text-ivory">Cooperative Game</div>
            <div class="text-xs text-muted">Turns the End-Game tab into a Cooperative Win Checklist.</div>
          </div>
        </label>

        <!-- Reference Links (Optional) -->
        <div class="space-y-3 pt-3 border-t border-borderSubtle">
          <div>
            <h3 class="text-sm font-extrabold text-ivory">Reference Links (Optional)</h3>
            <p class="text-xs text-muted">Link the official PDF rulebook and a YouTube tutorial for mid-game lookups.</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-3.5 rounded-xl bg-cardElevated border border-borderSubtle space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <label class="text-xs font-extrabold uppercase tracking-wider text-amber-400">Full Rulebook / Manual URL</label>
                <span data-test-link="manualUrl">${safeExternalUrl(d.resources?.manualUrl) ? `
                  <a href="${escapeHtml(safeExternalUrl(d.resources.manualUrl))}" target="_blank" rel="noopener noreferrer" class="px-2 py-0.5 rounded-md bg-amberPill/15 border border-amberPill/40 text-[11px] font-extrabold text-amber-300 hover:bg-amberPill/25 transition">Test ↗</a>
                ` : ''}</span>
              </div>
              <input type="url" value="${escapeHtml(d.resources?.manualUrl || '')}" ${bind('resources.manualUrl')} aria-label="Rulebook URL" placeholder="https://example.com/rulebook.pdf" class="w-full px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-xs text-ivory focus:outline-none focus:border-amberPill" />
              <input type="text" value="${escapeHtml(d.resources?.manualLabel || '')}" ${bind('resources.manualLabel')} aria-label="Rulebook link text" placeholder="Official Rulebook (PDF)" class="w-full px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-xs text-muted focus:text-ivory focus:outline-none focus:border-amberPill" />
            </div>
            <div class="p-3.5 rounded-xl bg-cardElevated border border-borderSubtle space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <label class="text-xs font-extrabold uppercase tracking-wider text-rose-400">YouTube Tutorial URL</label>
                <span data-test-link="youtubeUrl">${safeExternalUrl(d.resources?.youtubeUrl) ? `
                  <a href="${escapeHtml(safeExternalUrl(d.resources.youtubeUrl))}" target="_blank" rel="noopener noreferrer" class="px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/40 text-[11px] font-extrabold text-rose-300 hover:bg-rose-500/25 transition">Test ↗</a>
                ` : ''}</span>
              </div>
              <input type="url" value="${escapeHtml(d.resources?.youtubeUrl || '')}" ${bind('resources.youtubeUrl')} aria-label="YouTube tutorial URL" placeholder="https://www.youtube.com/watch?v=..." class="w-full px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-xs text-ivory focus:outline-none focus:border-rose-400" />
              <input type="text" value="${escapeHtml(d.resources?.youtubeLabel || '')}" ${bind('resources.youtubeLabel')} aria-label="YouTube link text" placeholder="YouTube How-to-Play Tutorial" class="w-full px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-xs text-muted focus:text-ivory focus:outline-none focus:border-rose-400" />
            </div>
          </div>
        </div>

        <!-- Game Option Toggles -->
        <div class="space-y-3 pt-2 border-t border-borderSubtle">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-sm font-extrabold text-ivory">Optional Game Toggles / Variants</h3>
              <p class="text-xs text-muted">e.g., "Friendly Robber" or "Expansion Module"</p>
            </div>
            <button type="button" ${act('draftAdd', 'options')} class="px-3 py-1.5 rounded-lg bg-amberPill/15 border border-amberPill/40 text-amber-300 text-xs font-extrabold">+ Add Option</button>
          </div>
          ${d.options.map((opt, i) => `
            <div class="p-3.5 rounded-xl bg-cardElevated border border-borderSubtle grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
              <input type="text" value="${escapeHtml(opt.label)}" ${bind(`options.${i}.label`)} aria-label="Option Label" placeholder="Option Label" class="sm:col-span-4 px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-xs text-ivory" />
              <input type="text" value="${escapeHtml(opt.description)}" ${bind(`options.${i}.description`)} aria-label="Short description" placeholder="Short description" class="sm:col-span-5 px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-xs text-ivory" />
              <label class="sm:col-span-2 flex items-center gap-1.5 text-xs text-muted cursor-pointer">
                <input type="checkbox" ${opt.defaultEnabled ? 'checked' : ''} ${bind(`options.${i}.defaultEnabled`)} /> Default On
              </label>
              <button type="button" ${act('draftRemove', 'options',i)} class="sm:col-span-1 text-xs font-bold text-rose-400 hover:underline">Remove</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // --- SECTION 1: NORTH STAR ---
  if (state.studioSection === 1) {
    sectionHtml = `
      <div class="space-y-4">
        <div>
          <label class="block text-xs font-extrabold uppercase tracking-wider text-emeraldWin mb-1.5">1. The Premise (Theme &amp; Role)</label>
          <textarea aria-label="1. The Premise (Theme &amp; Role)" rows="3" ${bind('northStar.premise')} placeholder="Who are the players and what are they doing?" class="w-full p-3.5 rounded-xl bg-tabletop border border-borderSubtle text-sm text-ivory focus:outline-none focus:border-amberPill">${escapeHtml(d.northStar.premise)}</textarea>
        </div>
        <div>
          <label class="block text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-1.5">2. Win Condition</label>
          <textarea aria-label="2. Win Condition" rows="3" ${bind('northStar.winCondition')} placeholder="How does the game end and who wins?" class="w-full p-3.5 rounded-xl bg-tabletop border border-borderSubtle text-sm text-ivory focus:outline-none focus:border-amberPill">${escapeHtml(d.northStar.winCondition)}</textarea>
        </div>
        <div>
          <label class="block text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5">3. The Core Tension</label>
          <textarea aria-label="3. The Core Tension" rows="3" ${bind('northStar.coreTension')} placeholder="What makes decisions interesting from Turn 1?" class="w-full p-3.5 rounded-xl bg-tabletop border border-borderSubtle text-sm text-ivory focus:outline-none focus:border-amberPill">${escapeHtml(d.northStar.coreTension)}</textarea>
        </div>
      </div>
    `;
  }

  // --- SECTION 2: SETUP & DYNAMIC VARIABLES ---
  if (state.studioSection === 2) {
    const pRange = [];
    for (let p = d.minPlayers; p <= d.maxPlayers; p++) pRange.push(p);
    const varKeys = Object.keys(d.dynamicVars || {});

    sectionHtml = `
      <div class="space-y-6">
        <!-- Dynamic Variables Builder -->
        <div class="p-4 rounded-xl bg-cardElevated border border-amberPill/35 space-y-4">
          <div>
            <h3 class="text-sm font-extrabold text-amber-400">Dynamic Player-Count Variables</h3>
            <p class="text-xs text-muted">Define values that change by player count, then click any pill to insert <code class="text-amber-300">{{varName}}</code> into the highlighted setup step.</p>
          </div>

          <div class="flex flex-wrap gap-2">
            <input id="new-var-name" type="text" aria-label="key (e.g. startingCards)" placeholder="key (e.g. startingCards)" class="px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-xs text-ivory font-mono" />
            <input id="new-var-label" type="text" aria-label="Label (e.g. Starting Hand)" placeholder="Label (e.g. Starting Hand)" class="px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-xs text-ivory" />
            <button type="button" ${act('addDynamicVar')} class="px-3.5 py-2 rounded-lg bg-amberPill text-slate-950 text-xs font-extrabold">+ Add Variable</button>
          </div>

          ${varKeys.length > 0 ? `
            <div class="space-y-3">
              ${varKeys.map(k => {
                const dv = d.dynamicVars[k];
                return `
                  <div class="p-3 rounded-xl bg-tabletop border border-borderSubtle space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-2">
                        <button type="button" ${act('insertTokenIntoStep', `{{${k}}}`)} class="jit-pill cursor-pointer hover:brightness-110" title="Click to insert into focused setup step">+ {{${escapeHtml(k)}}}</button>
                        <span class="text-xs font-bold text-muted">${escapeHtml(dv.label || k)}</span>
                      </div>
                      <button type="button" ${act('removeDynamicVar', k)} class="text-xs font-bold text-rose-400 hover:underline">Remove</button>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      ${pRange.map(p => `
                        <div>
                          <label class="block text-[10px] font-bold text-muted mb-0.5">${p} Players</label>
                          <input aria-label="Value for ${p} players" type="text" value="${escapeHtml(dv.byPlayerCount?.[String(p)] || '')}" ${bind(`dynamicVars.${k}.byPlayerCount.${p}`)} placeholder="Value for ${p}P" class="w-full px-2.5 py-1.5 rounded-lg bg-card border border-borderSubtle text-xs text-ivory" />
                        </div>
                      `).join('')}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        </div>

        <!-- Setup Steps Builder -->
        <div class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <h3 class="text-sm font-extrabold text-ivory">Setup Steps</h3>
              <button type="button" ${act('insertTokenIntoStep', '{{players}}')} class="jit-pill text-xs cursor-pointer">+ {{players}}</button>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" ${act('toggle', 'studioShowPreview')} class="px-3 py-1.5 rounded-lg bg-white/5 border border-white/15 text-xs font-bold text-ivory">
                ${state.studioShowPreview ? 'Hide Preview' : '👁 Live Preview'}
              </button>
              <button type="button" ${act('draftAdd', 'setupSteps')} class="px-3 py-1.5 rounded-lg bg-emeraldWin text-slate-950 text-xs font-extrabold">+ Add Step</button>
            </div>
          </div>

          ${state.studioShowPreview ? `
            <div class="p-4 rounded-xl bg-tabletop border border-emeraldWin/40 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-emeraldWin uppercase">Live Setup Preview</span>
                <div class="flex items-center gap-1">
                  ${pRange.map(p => `<button type="button" ${act('set', 'studioPreviewPlayers',p)} class="px-2.5 py-1 rounded-lg text-xs font-bold ${state.studioPreviewPlayers === p ? 'bg-amberPill text-slate-950' : 'bg-card text-muted'}">${p}P</button>`).join('')}
                </div>
              </div>
              <div class="space-y-2">
                ${getActiveSetupSteps(d, state.studioPreviewPlayers, null).map((st, i) => `
                  <div class="p-3 rounded-lg bg-card border border-borderSubtle text-xs">
                    <div class="font-extrabold text-ivory">${i + 1}. ${interpolate(st.title || 'Untitled Step', d, state.studioPreviewPlayers)}</div>
                    <div class="text-muted mt-0.5">${interpolate(st.instruction, d, state.studioPreviewPlayers)}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}

          ${d.setupSteps.map((st, idx) => `
            <div data-step="${idx}" class="p-4 rounded-xl bg-cardElevated border ${state.studioFocusedStepIdx === idx ? 'border-amberPill/60' : 'border-borderSubtle'} space-y-3">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-amber-400">Step ${idx + 1}</span>
                <div class="flex items-center gap-1.5">
                  <button type="button" ${act('draftMove', 'setupSteps',idx,-1)} aria-label="Move up" class="px-2 py-1 rounded bg-white/5 text-xs text-muted hover:text-ivory">↑</button>
                  <button type="button" ${act('draftMove', 'setupSteps',idx,1)} aria-label="Move down" class="px-2 py-1 rounded bg-white/5 text-xs text-muted hover:text-ivory">↓</button>
                  <button type="button" ${act('draftRemove', 'setupSteps',idx)} class="px-2 py-1 rounded text-xs font-bold text-rose-400 hover:bg-gotchaRose/15">Delete</button>
                </div>
              </div>
              <input type="text" value="${escapeHtml(st.title)}" ${bind(`setupSteps.${idx}.title`)} aria-label="Step Title" placeholder="Step Title" class="w-full px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-sm font-bold text-ivory" />
              <textarea rows="2" ${bind(`setupSteps.${idx}.instruction`)} aria-label="Instruction (supports {{varName}} and {{players}})" placeholder="Instruction (supports {{varName}} and {{players}})" class="w-full px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-xs sm:text-sm text-ivory">${escapeHtml(st.instruction)}</textarea>
              <input type="text" value="${escapeHtml(st.note || '')}" ${bind(`setupSteps.${idx}.note`)} aria-label="Optional teaching / deferral tip" placeholder="Optional teaching / deferral tip" class="w-full px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-xs text-amber-200" />
              <div class="flex flex-wrap items-center gap-3 text-xs">
                <span class="text-muted font-bold">Show for players:</span>
                <button type="button" ${act('draftSet', `setupSteps.${idx}.playerCounts`,[])} class="px-2 py-1 rounded-md font-bold ${(!st.playerCounts || st.playerCounts.length === 0) ? 'bg-amberPill text-slate-950' : 'bg-tabletop text-muted'}">All</button>
                ${pRange.map(p => {
                  const on = (st.playerCounts || []).includes(p);
                  return `<button type="button" ${act('draftTogglePlayer', idx,p)} class="px-2 py-1 rounded-md font-bold ${on ? 'bg-amberPill text-slate-950' : 'bg-tabletop text-muted'}">${p}P</button>`;
                }).join('')}
                ${d.options.length > 0 ? `
                  <select aria-label="Show only with option" ${bind(`setupSteps.${idx}.requireOption`)} class="ml-auto px-2.5 py-1 rounded-lg bg-tabletop border border-borderSubtle text-xs text-ivory">
                    <option value="">Always Show (Any Option)</option>
                    ${d.options.map(o => `<option value="${escapeHtml(o.id)}" ${st.requireOption === o.id ? 'selected' : ''}>Only if: ${escapeHtml(o.label || o.id)}</option>`).join('')}
                  </select>
                ` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // --- SECTION 3: PHASES & GOTCHA GATES ---
  if (state.studioSection === 3) {
    sectionHtml = `
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-extrabold text-ivory">Round Phases</h3>
          <button type="button" ${act('draftAdd', 'phases')} class="px-3.5 py-1.5 rounded-lg bg-emeraldWin text-slate-950 text-xs font-extrabold">+ Add Phase</button>
        </div>

        ${d.phases.map((ph, pIdx) => `
          <div class="p-4 rounded-xl bg-cardElevated border border-borderSubtle space-y-4">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-extrabold text-emeraldWin uppercase">Phase ${pIdx + 1}</span>
              <div class="flex items-center gap-1.5">
                <button type="button" ${act('draftMove', 'phases',pIdx,-1)} aria-label="Move up" class="px-2 py-1 rounded bg-white/5 text-xs text-muted">↑</button>
                <button type="button" ${act('draftMove', 'phases',pIdx,1)} aria-label="Move down" class="px-2 py-1 rounded bg-white/5 text-xs text-muted">↓</button>
                <button type="button" ${act('draftRemove', 'phases',pIdx)} class="px-2 py-1 rounded text-xs font-bold text-rose-400">Delete</button>
              </div>
            </div>
            <input type="text" value="${escapeHtml(ph.name)}" ${bind(`phases.${pIdx}.name`)} aria-label="Phase Name (e.g., Draft Tiles)" placeholder="Phase Name (e.g., Draft Tiles)" class="w-full px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-sm font-bold text-ivory" />
            <textarea rows="2" ${bind(`phases.${pIdx}.summary`)} aria-label="Phase summary..." placeholder="Phase summary..." class="w-full px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-xs text-ivory">${escapeHtml(ph.summary)}</textarea>
            <input type="text" value="${escapeHtml(ph.round1Tip || '')}" ${bind(`phases.${pIdx}.round1Tip`)} aria-label="Optional Round 1 Teaching Tip" placeholder="Optional Round 1 Teaching Tip" class="w-full px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-xs text-emerald-200" />

            <!-- Nested Actions -->
            <div class="space-y-2 pl-3 border-l-2 border-amberPill/40">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-amber-400">Actions / Legal Moves</span>
                <button type="button" ${act('draftAdd', `phases.${pIdx}.actions`)} class="text-xs font-bold text-amber-300 hover:underline">+ Add Action</button>
              </div>
              ${(ph.actions || []).map((a, aIdx) => `
                <div class="p-3 rounded-lg bg-tabletop border border-borderSubtle space-y-2">
                  <div class="flex items-center gap-2">
                    <input type="text" value="${escapeHtml(a.name)}" ${bind(`phases.${pIdx}.actions.${aIdx}.name`)} aria-label="Action Name" placeholder="Action Name" class="flex-1 px-2.5 py-1.5 rounded bg-card border border-borderSubtle text-xs font-bold text-ivory" />
                    <button type="button" ${act('draftRemove', `phases.${pIdx}.actions`,aIdx)} aria-label="Remove" class="text-xs text-rose-400 font-bold">✕</button>
                  </div>
                  <input type="text" value="${escapeHtml(a.summary)}" ${bind(`phases.${pIdx}.actions.${aIdx}.summary`)} aria-label="Short summary" placeholder="Short summary" class="w-full px-2.5 py-1.5 rounded bg-card border border-borderSubtle text-xs text-ivory" />
                  <textarea rows="2" ${bind(`phases.${pIdx}.actions.${aIdx}.details`)} aria-label="Expandable details (optional)" placeholder="Expandable details (optional)" class="w-full px-2.5 py-1.5 rounded bg-card border border-borderSubtle text-xs text-muted">${escapeHtml(a.details || '')}</textarea>
                </div>
              `).join('')}
            </div>

            <!-- Nested Gotcha Gates -->
            <div class="space-y-2 pl-3 border-l-2 border-gotchaRose/50">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-rose-300">Phase-End Gotcha Gate Checks</span>
                <button type="button" ${act('draftAdd', `phases.${pIdx}.gotchaGate`)} class="text-xs font-bold text-rose-300 hover:underline">+ Add Check</button>
              </div>
              ${(ph.gotchaGate || []).map((g, gIdx) => `
                <div class="flex items-center gap-2">
                  <input type="text" value="${escapeHtml(g)}" ${bind(`phases.${pIdx}.gotchaGate.${gIdx}`)} aria-label="e.g., Did everyone refill their hand?" placeholder="e.g., Did everyone refill their hand?" class="flex-1 px-2.5 py-1.5 rounded bg-tabletop border border-borderSubtle text-xs text-ivory" />
                  <button type="button" ${act('draftRemove', `phases.${pIdx}.gotchaGate`,gIdx)} aria-label="Remove" class="text-xs text-rose-400 font-bold">✕</button>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  // --- SECTION 4: TRIGGERS & SCORING ---
  if (state.studioSection === 4) {
    sectionHtml = `
      <div class="space-y-6">
        <!-- Triggers -->
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-sm font-extrabold text-amber-400">"When This Happens..." Edge-Case Triggers</h3>
              <p class="text-xs text-muted">Hidden during normal play; players tap a chip only when the situation arises.</p>
            </div>
            <button type="button" ${act('draftAdd', 'triggers')} class="px-3 py-1.5 rounded-lg bg-amberPill text-slate-950 text-xs font-extrabold">+ Add Trigger</button>
          </div>
          ${d.triggers.map((t, i) => `
            <div class="p-3.5 rounded-xl bg-cardElevated border border-borderSubtle space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <input type="text" value="${escapeHtml(t.title)}" ${bind(`triggers.${i}.title`)} aria-label="Trigger Title (e.g., Deck runs empty)" placeholder="Trigger Title (e.g., Deck runs empty)" class="flex-1 px-3 py-1.5 rounded-lg bg-tabletop border border-borderSubtle text-xs font-bold text-ivory" />
                <select aria-label="Tag" ${bind(`triggers.${i}.tag`)} class="px-2.5 py-1.5 rounded-lg bg-tabletop border border-borderSubtle text-xs text-amber-300 font-bold">
                  ${['Rule', 'Exception', 'Icon', 'Timing', 'End Game'].map(tg => `<option value="${tg}" ${t.tag === tg ? 'selected' : ''}>${tg}</option>`).join('')}
                </select>
                <button type="button" ${act('draftRemove', 'triggers',i)} class="text-xs font-bold text-rose-400">Delete</button>
              </div>
              <textarea rows="2" ${bind(`triggers.${i}.content`)} aria-label="Exact rule resolution..." placeholder="Exact rule resolution..." class="w-full px-3 py-2 rounded-lg bg-tabletop border border-borderSubtle text-xs text-ivory">${escapeHtml(t.content)}</textarea>
            </div>
          `).join('')}
        </div>

        <!-- End-Game Scoring -->
        <div class="space-y-3 pt-4 border-t border-borderSubtle">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-extrabold text-emeraldWin">End-Game Trigger &amp; Scoring Checklist</h3>
            <button type="button" ${act('draftAdd', 'endGame.checklist')} class="px-3 py-1.5 rounded-lg bg-emeraldWin text-slate-950 text-xs font-extrabold">+ Add Item</button>
          </div>
          <input type="text" value="${escapeHtml(d.endGame.triggerCondition)}" ${bind('endGame.triggerCondition')} aria-label="When does the game end?" placeholder="When does the game end?" class="w-full px-3.5 py-2.5 rounded-xl bg-tabletop border border-borderSubtle text-xs sm:text-sm text-ivory" />
          ${d.endGame.checklist.map((c, i) => `
            <div class="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-cardElevated border border-borderSubtle">
              <input type="text" value="${escapeHtml(c.label)}" ${bind(`endGame.checklist.${i}.label`)} aria-label="Category / Condition" placeholder="Category / Condition" class="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg bg-tabletop border border-borderSubtle text-xs font-bold text-ivory" />
              <input type="text" value="${escapeHtml(c.detail)}" ${bind(`endGame.checklist.${i}.detail`)} aria-label="Points / Detail" placeholder="Points / Detail" class="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-tabletop border border-borderSubtle text-xs text-ivory" />
              <button type="button" ${act('draftRemove', 'endGame.checklist',i)} aria-label="Remove" class="text-xs font-bold text-rose-400">✕</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  return `
    <div class="space-y-4">
      <!-- Sub-section Pills -->
      <div class="flex items-center gap-2 overflow-x-auto pb-1">
        ${sections.map((s, idx) => `
          <button ${act('set', 'studioSection',idx)} class="px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap border transition flex items-center gap-1.5 ${
            state.studioSection === idx
              ? 'bg-cardElevated border-amberPill text-amber-300'
              : 'bg-card border-borderSubtle text-muted hover:text-ivory'
          }">
            <span class="${s.done ? 'text-emeraldWin' : 'text-white/25'}">●</span>
            <span>${s.label}</span>
          </button>
        `).join('')}
      </div>

      <section class="bg-card rounded-2xl border border-borderSubtle p-5 sm:p-7 shadow-tactile">
        ${sectionHtml}
      </section>
    </div>
  `;
}

function renderStudioJsonTab() {
  return `
    <section class="bg-card rounded-2xl border border-borderSubtle p-5 sm:p-7 shadow-tactile space-y-5">
      <!-- Drag & Drop / File Upload Zone -->
      <label data-dropzone class="block cursor-pointer p-6 rounded-2xl border-2 border-dashed border-borderSubtle hover:border-amberPill/70 focus-within:border-amberPill bg-cardElevated/60 text-center space-y-1.5 transition">
        <input id="json-file-input" type="file" accept=".json,application/json" class="sr-only" data-file="json" />
        <div class="text-2xl">📂</div>
        <div class="text-sm font-extrabold text-ivory">Drop a .json file here, or click to browse</div>
        <div class="text-xs text-muted">Supports a single game object OR an array of games for bulk import.</div>
      </label>

      <!-- Raw JSON Paste Editor -->
      <div class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div id="json-status">${jsonStatusHtml()}</div>
          <div class="flex items-center gap-2">
            <button type="button" ${act('loadBlankJsonTemplate')} class="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-ivory font-bold">Load Blank Template</button>
            <button type="button" ${act('formatStudioJson')} class="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-ivory font-bold">Format JSON</button>
          </div>
        </div>
        <textarea rows="12" spellcheck="false" data-input="studioJsonInput" aria-label="Game JSON" placeholder="Paste TurnZero JSON here..." class="w-full p-4 rounded-xl bg-[#0c0e12] border border-borderSubtle font-mono text-xs text-emerald-300 focus:outline-none focus:border-amberPill leading-relaxed">${escapeHtml(state.studioJsonInput)}</textarea>
      </div>

      <div class="flex flex-wrap items-center justify-end gap-2.5">
        <button type="button" ${act('loadJsonIntoVisualForm')} class="px-4 py-2.5 rounded-xl bg-cardElevated border border-amberPill/50 text-amber-300 text-xs font-extrabold hover:bg-amberPill/15 transition">
          Load into Visual Form →
        </button>
        <button type="button" ${act('importJsonDirectly')} class="px-5 py-2.5 rounded-xl bg-emeraldWin hover:bg-emerald-400 text-slate-950 text-xs font-black transition shadow">
          Import &amp; Save Now
        </button>
      </div>
    </section>
  `;
}

function renderStudioTextTab() {
  return `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <!-- Part A: Quick Markdown / Outline Parser -->
      <section class="lg:col-span-7 bg-card rounded-2xl border border-borderSubtle p-5 sm:p-6 shadow-tactile space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">Part A • Fast Authoring</span>
            <h2 class="text-lg font-extrabold text-ivory">Quick Text / Markdown Parser</h2>
          </div>
          <button type="button" ${act('loadCascadiaSample')} class="px-3 py-1.5 rounded-lg bg-amberPill/15 border border-amberPill/40 text-amber-300 text-xs font-extrabold hover:bg-amberPill/25 transition">
            Load Sample (Cascadia)
          </button>
        </div>
        <p class="text-xs text-muted">Use simple headings (<code class="text-ivory"># Title</code>, <code class="text-ivory">## North Star</code>, <code class="text-ivory">## Setup</code>, <code class="text-ivory">## Phases</code>, <code class="text-ivory">## Triggers</code>, <code class="text-ivory">## Scoring</code>) and parse straight into the Visual Form Builder.</p>
        <textarea rows="14" data-input="studioTextInput" aria-label="# My Game Title&#10;Players: 2-4&#10;## North Star&#10;Premise: ..." placeholder="# My Game Title&#10;Players: 2-4&#10;## North Star&#10;Premise: ..." class="w-full p-4 rounded-xl bg-[#0c0e12] border border-borderSubtle font-mono text-xs text-ivory focus:outline-none focus:border-amberPill leading-relaxed">${escapeHtml(state.studioTextInput)}</textarea>
        <div class="flex justify-end">
          <button type="button" ${act('parseQuickTextToDraft')} class="px-5 py-2.5 rounded-xl bg-emeraldWin hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-black transition shadow">
            Parse into Visual Form →
          </button>
        </div>
      </section>

      <!-- Part B: AI Rulebook PDF Prompt Generator -->
      <section class="lg:col-span-5 bg-card rounded-2xl border border-amberPill/40 p-5 sm:p-6 shadow-tactile space-y-4">
        <div>
          <span class="text-[11px] font-extrabold uppercase tracking-wider text-emeraldWin">Part B • Any PDF Rulebook</span>
          <h2 class="text-lg font-extrabold text-ivory">Rulebook PDF → TurnZero JSON</h2>
          <p class="text-xs text-muted mt-1 leading-relaxed">
            Have a PDF rulebook? Copy this prompt, attach your rulebook PDF in any AI chat, and paste the resulting JSON into <strong>Tab 2 (JSON Importer)</strong>.
          </p>
        </div>
        <pre class="p-3.5 rounded-xl bg-[#0c0e12] border border-borderSubtle text-[11px] font-mono text-muted max-h-64 overflow-y-auto whitespace-pre-wrap leading-relaxed">${escapeHtml(AI_RULEBOOK_PROMPT)}</pre>
        <button type="button" ${act('copyPrompt')} class="w-full py-3 px-4 rounded-xl bg-amberPill hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm transition shadow">
          📋 Copy AI Rulebook Prompt
        </button>
      </section>
    </div>
  `;
}
