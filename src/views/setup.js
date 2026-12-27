import { act } from '../html.js';
import { escapeHtml, getActiveSetupSteps } from '../schema.js';
import { interpolate, state } from '../state.js';

export function renderSetupScreen(game) {
  const steps = getActiveSetupSteps(game, state.playerCount, state.options);
  const checkedCount = steps.filter((_, i) => state.setupChecked[i]).length;
  const pct = steps.length ? Math.round((checkedCount / steps.length) * 100) : 100;
  const dynKeys = Object.keys(game.dynamicVars || {});

  return `
    <main class="max-w-4xl w-full mx-auto px-4 py-7 space-y-6">
      <!-- North Star 3-Column Summary -->
      <section class="bg-card rounded-2xl border border-borderSubtle p-5 sm:p-6 shadow-tactile space-y-4">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold uppercase tracking-wider text-amber-400">20-Second North Star (Read Aloud)</span>
          <span class="text-xs font-bold text-muted">${escapeHtml(game.icon)} ${escapeHtml(game.name)}</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div class="p-4 rounded-xl bg-cardElevated border border-borderSubtle">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-emeraldWin mb-1">1. Premise</div>
            <p class="text-xs sm:text-sm text-ivory/90 leading-relaxed">${interpolate(game.northStar?.premise, game)}</p>
          </div>
          <div class="p-4 rounded-xl bg-amberPill/10 border border-amberPill/40">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 mb-1">2. Win Condition</div>
            <p class="text-xs sm:text-sm text-ivory leading-relaxed font-semibold">${interpolate(game.northStar?.winCondition, game)}</p>
          </div>
          <div class="p-4 rounded-xl bg-cardElevated border border-borderSubtle">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-muted mb-1">3. Core Tension</div>
            <p class="text-xs sm:text-sm text-ivory/90 leading-relaxed">${interpolate(game.northStar?.coreTension, game)}</p>
          </div>
        </div>
      </section>

      <!-- Dynamic Component Summary Bar -->
      ${dynKeys.length > 0 ? `
        <section class="bg-card rounded-2xl border border-amberPill/35 p-4 flex flex-wrap items-center gap-2.5">
          <span class="text-xs font-extrabold uppercase tracking-wider text-amber-400 mr-1">${state.playerCount}P Setup Counts:</span>
          ${dynKeys.map(k => {
            const dv = game.dynamicVars[k];
            const val = dv?.byPlayerCount?.[String(state.playerCount)];
            if (!val) return '';
            return `<span class="text-xs bg-cardElevated border border-borderSubtle rounded-xl px-3 py-1.5 text-muted font-semibold">${escapeHtml(dv.label || k)}: <span class="jit-pill">${escapeHtml(val)}</span></span>`;
          }).join('')}
        </section>
      ` : ''}

      <!-- Interactive Setup Checklist -->
      <section class="bg-card rounded-2xl border border-borderSubtle p-5 sm:p-7 shadow-tactile space-y-5">
        <div class="space-y-2">
          <div class="flex items-center justify-between text-xs font-extrabold">
            <span class="text-emeraldWin uppercase tracking-wider">Dynamic Setup Checklist (${checkedCount}/${steps.length})</span>
            <span class="text-muted">${pct}% Ready</span>
          </div>
          <div class="w-full h-2 bg-cardElevated rounded-full overflow-hidden">
            <div class="h-full bg-emeraldWin transition-all duration-300" style="width:${pct}%"></div>
          </div>
        </div>

        <div class="space-y-3">
          ${steps.map((step, idx) => {
            const checked = !!state.setupChecked[idx];
            return `
              <button ${act('toggleIn', 'setupChecked',idx)} role="checkbox" aria-checked="${checked}" class="w-full text-left p-4 rounded-xl border-2 transition flex items-start gap-3.5 ${
                checked ? 'bg-emeraldWin/10 border-emeraldWin/50' : 'bg-cardElevated border-borderSubtle hover:border-amberPill/50'
              }">
                <span class="mt-0.5 w-6 h-6 rounded-lg shrink-0 flex items-center justify-center border-2 font-black text-xs ${
                  checked ? 'bg-emeraldWin border-emeraldWin text-slate-950' : 'border-white/25 bg-card'
                }">${checked ? '✓' : idx + 1}</span>
                <div class="space-y-1 flex-1">
                  <div class="font-extrabold text-sm sm:text-base text-ivory ${checked ? 'line-through opacity-65' : ''}">${interpolate(step.title, game)}</div>
                  <p class="text-xs sm:text-sm text-ivory/90 leading-relaxed ${checked ? 'opacity-65' : ''}">${interpolate(step.instruction, game)}</p>
                  ${step.note && state.experience === 'first-time' ? `
                    <div class="text-xs text-amber-300/90 font-medium pt-1">💡 ${interpolate(step.note, game)}</div>
                  ` : ''}
                </div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button ${act('goToScreen', 'library')} class="px-5 py-3 rounded-xl text-sm font-bold text-muted hover:bg-white/10 transition">← Back to Library</button>
          <button ${act('goToScreen', 'play')} class="px-7 py-3.5 rounded-xl bg-emeraldWin hover:bg-emerald-400 text-slate-950 font-black text-base shadow-md transition">
            Begin Playing →
          </button>
        </div>
      </section>
    </main>
  `;
}
