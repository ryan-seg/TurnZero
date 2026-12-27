import { act } from '../html.js';
import { escapeHtml, safeExternalUrl } from '../schema.js';
import { interpolate, state } from '../state.js';

function renderAltitudeTrack(game) {
  if (!game.specialTrack || game.specialTrack.type !== 'altitude') return '';
  const rounds = game.specialTrack.rounds;
  const cur = rounds[Math.min(state.round - 1, rounds.length - 1)];
  const isPilot = cur.firstPlayer === 'pilot';
  return `
    <section class="bg-card border border-borderSubtle rounded-2xl p-4 sm:p-5 shadow-tactile space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="px-3 py-1.5 rounded-xl font-black text-sm sm:text-base ${cur.isFinal ? 'bg-gotchaRose text-white' : 'bg-amberPill text-slate-950'}">${escapeHtml(cur.altitude)}</div>
          <div>
            <div class="text-xs font-extrabold uppercase tracking-wider text-muted">Round ${cur.round} of ${rounds.length} • ${escapeHtml(cur.label)}</div>
            <div class="text-sm font-bold text-ivory flex items-center gap-2 mt-0.5">
              <span>First Die:</span>
              ${isPilot ? '<span class="pilot-pill">Pilot (Blue)</span>' : '<span class="copilot-pill">Co-Pilot (Orange)</span>'}
            </div>
          </div>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          ${cur.rerollGain ? `<span class="px-3 py-1.5 rounded-xl bg-emeraldWin/15 border border-emeraldWin/50 text-emerald-300 text-xs font-extrabold">🎲 Reroll Token Gained!</span>` : ''}
          ${state.options.kerosene ? `<span class="px-3 py-1.5 rounded-xl bg-amberPill/15 border border-amberPill/40 text-amber-300 text-xs font-extrabold">⛽ Kerosene Active</span>` : ''}
        </div>
      </div>
      <div class="grid gap-1.5" style="grid-template-columns:repeat(${rounds.length},minmax(0,1fr))">
        ${rounds.map(r => {
          const active = r.round === state.round;
          const passed = r.round < state.round;
          return `
            <button ${act('set', 'round',r.round)} aria-label="Go to round ${r.round}" class="py-2.5 px-1 rounded-lg text-center text-[10px] sm:text-xs font-extrabold transition border ${
              active ? (r.isFinal ? 'bg-gotchaRose/25 border-gotchaRose text-rose-200' : 'bg-amberPill/20 border-amberPill text-amber-300')
              : passed ? 'bg-emeraldWin/15 border-emeraldWin/40 text-emerald-300'
              : 'bg-cardElevated border-borderSubtle text-muted hover:text-ivory'
            }">${escapeHtml(r.altitude.split(' — ')[0].replace(',000 ft', 'k'))}</button>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

export function renderPlayScreen(game) {
  const phase = game.phases[state.phaseIndex] || game.phases[0];
  const showSilence = phase?.silencePhase && state.options.strictSilence;

  return `
    <main class="max-w-6xl w-full mx-auto px-4 py-6 space-y-5">
      ${renderAltitudeTrack(game)}

      <!-- Top View Switcher: Live Phases vs End-Game Scoring -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="inline-flex bg-card border border-borderSubtle rounded-xl p-1 gap-1">
          <button ${act('set', 'playTab','phases')} class="px-4 py-2 rounded-lg text-xs font-extrabold transition ${state.playTab === 'phases' ? 'bg-amberPill text-slate-950' : 'text-muted hover:text-ivory'}">
            ▶ Live Phase Stepper
          </button>
          <button ${act('set', 'playTab','endGame')} class="px-4 py-2 rounded-lg text-xs font-extrabold transition ${state.playTab === 'endGame' ? 'bg-amberPill text-slate-950' : 'text-muted hover:text-ivory'}">
            🏁 ${game.isCoop ? 'Win Checklist' : 'End-Game Scoring'}
          </button>
        </div>
        <button ${act('goToScreen', 'setup')} class="text-xs font-bold text-muted hover:text-ivory underline underline-offset-4">← Revisit Setup</button>
      </div>

      ${state.playTab === 'endGame' ? renderEndGamePanel(game) : `
        <!-- Horizontal Phase Pills -->
        <nav class="bg-card border border-borderSubtle rounded-2xl p-2 flex items-center gap-2 overflow-x-auto">
          ${game.phases.map((p, idx) => {
            const active = idx === state.phaseIndex;
            const done = idx < state.phaseIndex;
            return `
              <button ${act('set', 'phaseIndex',idx)} class="flex-1 min-w-[140px] py-2.5 px-3.5 rounded-xl text-left transition flex items-center gap-2.5 ${
                active ? 'bg-cardElevated text-ivory border border-amberPill/60 shadow' : 'text-muted hover:text-ivory hover:bg-white/5 border border-transparent'
              }">
                <span class="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs font-black ${
                  active ? 'bg-amberPill text-slate-950' : done ? 'bg-emeraldWin text-slate-950' : 'bg-white/10 text-muted'
                }">${done ? '✓' : idx + 1}</span>
                <span class="truncate text-xs sm:text-sm font-extrabold">${escapeHtml(p.name)}</span>
              </button>
            `;
          }).join('')}
        </nav>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <!-- Active Phase Card -->
          <section class="lg:col-span-8 bg-card rounded-2xl shadow-tactile border border-borderSubtle p-5 sm:p-7 space-y-5">
            ${showSilence ? `
              <div class="p-3.5 rounded-xl bg-gotchaRose/20 border-2 border-gotchaRose text-rose-100 font-black text-xs sm:text-sm tracking-wide uppercase text-center">
                🤫 COMMUNICATION CUTOFF — TOTAL SILENCE UNTIL ALL DICE ARE PLACED
              </div>
            ` : ''}

            <div class="flex flex-wrap items-start justify-between gap-2 border-b border-borderSubtle pb-4">
              <div>
                <span class="text-xs font-extrabold uppercase tracking-wider text-emeraldWin">Phase ${state.phaseIndex + 1} of ${game.phases.length}</span>
                <h1 class="text-2xl sm:text-3xl font-black text-ivory mt-0.5">${interpolate(phase.name, game)}</h1>
              </div>
              ${phase.round1Tip ? `
                <button ${act('toggle', 'showRound1Tip')} class="text-xs font-bold px-3 py-1.5 rounded-full border transition ${
                  state.showRound1Tip ? 'bg-emeraldWin/15 border-emeraldWin/50 text-emerald-300' : 'bg-cardElevated border-borderSubtle text-muted hover:text-ivory'
                }">${state.showRound1Tip ? 'Hide Tip' : '💡 Round 1 Tip'}</button>
              ` : ''}
            </div>

            <p class="text-sm sm:text-base text-ivory/95 font-medium leading-relaxed">${interpolate(phase.summary, game)}</p>

            ${phase.round1Tip && state.showRound1Tip ? `
              <div class="p-4 rounded-xl bg-emeraldWin/10 border border-emeraldWin/40 text-emerald-100 text-xs sm:text-sm leading-relaxed flex items-start gap-3">
                <span class="text-lg leading-none">💡</span>
                <div>
                  <span class="font-extrabold text-[11px] uppercase tracking-wider text-emeraldWin block mb-0.5">Round 1 Teaching Tip</span>
                  <span>${interpolate(phase.round1Tip, game)}</span>
                </div>
              </div>
            ` : ''}

            <!-- Actions -->
            <div class="space-y-3">
              <div class="text-xs font-extrabold uppercase tracking-wider text-muted">Available Actions &amp; Legal Moves</div>
              ${(phase.actions || []).map((move, idx) => {
                const key = `${state.phaseIndex}-${idx}`;
                const isOpen = !!state.expandedActions[key];
                return `
                  <div class="rounded-xl border border-borderSubtle bg-cardElevated overflow-hidden transition hover:border-white/20">
                    <${move.details ? 'button' : 'div'} ${move.details ? `${act('toggleIn', 'expandedActions',key)} aria-expanded="${isOpen}"` : ''} class="w-full text-left p-4 flex items-start justify-between gap-3">
                      <div class="space-y-1">
                        <div class="font-extrabold text-sm sm:text-base text-ivory">${interpolate(move.name, game)}</div>
                        ${move.summary ? `<div class="text-xs sm:text-sm text-muted leading-snug">${interpolate(move.summary, game)}</div>` : ''}
                      </div>
                      ${move.details ? `
                        <span class="mt-0.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-bold text-amber-300 shrink-0">${isOpen ? 'Less ▲' : 'Details ▼'}</span>
                      ` : ''}
                    </${move.details ? 'button' : 'div'}>
                    ${move.details && isOpen ? `
                      <div class="px-4 pb-4 pt-3 border-t border-borderSubtle bg-tabletop/70 text-xs sm:text-sm text-ivory/90 leading-relaxed whitespace-pre-line">${interpolate(move.details, game)}</div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>

            <!-- Gotcha Gate -->
            ${(phase.gotchaGate || []).length > 0 ? `
              <div class="p-4 sm:p-5 rounded-xl bg-gotchaRose/10 border-2 border-gotchaRose/45 space-y-2">
                <div class="text-rose-300 font-extrabold text-xs uppercase tracking-wider">⚠️ Phase-End Gotcha Gate</div>
                <ul class="space-y-1.5">
                  ${phase.gotchaGate.map(chk => `
                    <li class="flex items-start gap-2 text-xs sm:text-sm text-rose-100 font-semibold">
                      <span class="text-gotchaRose font-black">•</span>
                      <span>${interpolate(chk, game)}</span>
                    </li>
                  `).join('')}
                </ul>
              </div>
            ` : ''}

            <!-- Controls -->
            <div class="pt-2 flex items-center justify-between gap-3">
              <button ${act('set', 'phaseIndex',state.phaseIndex > 0 ? state.phaseIndex - 1 : game.phases.length - 1)} class="px-4 py-3 rounded-xl text-sm font-bold text-muted hover:bg-white/10 transition">← Prev Phase</button>
              <button ${act('nextPhase')} class="px-6 py-3.5 rounded-xl bg-emeraldWin hover:bg-emerald-400 text-slate-950 font-black text-sm sm:text-base shadow-md transition">
                ${state.phaseIndex < game.phases.length - 1 ? `Next: ${escapeHtml(game.phases[state.phaseIndex + 1].name)} →` : `Finish Round ${state.round} →`}
              </button>
            </div>
          </section>

          <!-- Triggers Panel -->
          <aside class="lg:col-span-4 bg-card border border-borderSubtle rounded-2xl p-5 space-y-4 shadow-tactile">
            <div>
              <span class="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">Edge Cases On Demand</span>
              <h2 class="text-lg font-extrabold text-ivory">When This Happens...</h2>
              <p class="text-xs text-muted mt-0.5">Tap any situation for an instant rule answer.</p>
            </div>
            ${(game.triggers || []).length === 0 ? `
              <p class="text-xs text-muted italic">No edge-case triggers defined for this game.</p>
            ` : `
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                ${game.triggers.map((t, idx) => `
                  <button ${act('openTriggerModal', idx)} class="w-full text-left p-3.5 rounded-xl border border-borderSubtle bg-cardElevated hover:border-amberPill/60 transition flex items-center justify-between gap-3 group">
                    <div>
                      <span class="inline-block text-[10px] font-extrabold uppercase tracking-wider text-amber-400">${escapeHtml(t.tag || 'Rule')}</span>
                      <div class="text-xs sm:text-sm font-bold text-ivory leading-snug">${interpolate(t.title, game)}</div>
                    </div>
                    <span class="text-xs font-bold text-amber-400 opacity-75 group-hover:translate-x-0.5 transition">→</span>
                  </button>
                `).join('')}
              </div>
            `}

            ${(safeExternalUrl(game.resources?.manualUrl) || safeExternalUrl(game.resources?.youtubeUrl)) ? `
              <div class="pt-4 border-t border-borderSubtle space-y-2.5">
                <div class="text-xs font-bold text-muted">Need a rule nuance not covered here?</div>
                <div class="flex flex-wrap gap-2">
                  ${safeExternalUrl(game.resources?.manualUrl) ? `
                    <a href="${escapeHtml(safeExternalUrl(game.resources.manualUrl))}" target="_blank" rel="noopener noreferrer" class="flex-1 min-w-[130px] px-3 py-2 rounded-xl bg-cardElevated hover:bg-amberPill/15 border border-borderSubtle hover:border-amberPill/50 text-xs font-extrabold text-amber-300 transition text-center">
                      📖 Full Rulebook ↗
                    </a>
                  ` : ''}
                  ${safeExternalUrl(game.resources?.youtubeUrl) ? `
                    <a href="${escapeHtml(safeExternalUrl(game.resources.youtubeUrl))}" target="_blank" rel="noopener noreferrer" class="flex-1 min-w-[130px] px-3 py-2 rounded-xl bg-cardElevated hover:bg-rose-500/15 border border-borderSubtle hover:border-rose-500/50 text-xs font-extrabold text-rose-300 transition text-center">
                      ▶ YouTube Tutorial ↗
                    </a>
                  ` : ''}
                </div>
              </div>
            ` : ''}
          </aside>
        </div>
      `}
    </main>
  `;
}

function renderEndGamePanel(game) {
  const eg = game.endGame || { triggerCondition: '', checklist: [] };
  const list = eg.checklist || [];
  const checked = list.filter((_, i) => state.endGameChecked[i]).length;
  const allChecked = list.length > 0 && checked === list.length;

  return `
    <section class="max-w-3xl mx-auto bg-card rounded-2xl border border-borderSubtle p-6 sm:p-8 shadow-tactile space-y-5">
      <div class="flex items-center justify-between gap-2 border-b border-borderSubtle pb-4">
        <div>
          <span class="text-xs font-extrabold uppercase tracking-wider text-amber-400">${game.isCoop ? 'Cooperative Win Verification' : 'Final Scoring Checklist'}</span>
          <h2 class="text-2xl font-black text-ivory mt-0.5">${escapeHtml(game.icon)} ${escapeHtml(game.name)} — End Game</h2>
        </div>
        <span class="text-xs font-bold px-3 py-1 rounded-full bg-cardElevated border border-borderSubtle text-muted">${checked}/${list.length} Checked</span>
      </div>

      ${eg.triggerCondition ? `
        <div class="p-4 rounded-xl bg-amberPill/10 border border-amberPill/40 text-xs sm:text-sm text-amber-100 font-semibold">
          <span class="font-extrabold text-amber-400">Trigger:</span> ${interpolate(eg.triggerCondition, game)}
        </div>
      ` : ''}

      ${game.isCoop && allChecked ? `
        <div class="p-4 rounded-xl bg-emeraldWin/20 border-2 border-emeraldWin text-emerald-200 font-black text-center text-sm sm:text-base">
          🎉 VICTORY! All Cooperative Win Conditions Met!
        </div>
      ` : ''}

      <div class="space-y-2.5">
        ${list.map((item, idx) => {
          const isC = !!state.endGameChecked[idx];
          return `
            <button ${act('toggleIn', 'endGameChecked',idx)} role="checkbox" aria-checked="${isC}" class="w-full text-left p-4 rounded-xl border-2 transition flex items-start gap-3.5 ${
              isC ? 'bg-emeraldWin/10 border-emeraldWin/60' : 'bg-cardElevated border-borderSubtle hover:border-white/25'
            }">
              <span class="mt-0.5 w-6 h-6 rounded-lg shrink-0 flex items-center justify-center border-2 font-black text-xs ${
                isC ? 'bg-emeraldWin border-emeraldWin text-slate-950' : 'border-white/25 bg-card'
              }">${isC ? '✓' : ''}</span>
              <div>
                <div class="font-extrabold text-sm sm:text-base text-ivory ${isC ? 'line-through opacity-70' : ''}">${interpolate(item.label, game)}</div>
                ${item.detail ? `<p class="text-xs sm:text-sm text-muted mt-0.5">${interpolate(item.detail, game)}</p>` : ''}
              </div>
            </button>
          `;
        }).join('')}
      </div>

      <div class="pt-2 flex flex-wrap justify-end gap-3">
        <button ${act('finishGame')} class="px-6 py-3.5 rounded-xl bg-emeraldWin hover:bg-emerald-400 text-slate-950 font-black text-sm sm:text-base shadow-md transition">Finish Game &amp; Return to Library</button>
      </div>
    </section>
  `;
}
