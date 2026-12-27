import { act } from '../html.js';
import { escapeHtml, safeExternalUrl } from '../schema.js';
import { state } from '../state.js';

function getConfigSummary(game) {
  const players = game.minPlayers === game.maxPlayers
    ? `${game.minPlayers}P${game.isCoop ? ' Co-op' : ''}`
    : `${state.playerCount} ${state.playerCount === 1 ? 'Player' : 'Players'}`;
  return [players, ...game.options.filter((o) => state.options[o.id]).map((o) => o.label)].join(' • ');
}

export function renderHeader(game) {
  const contextLabel = state.screen === 'library'
    ? 'Game Library'
    : state.screen === 'studio'
      ? (state.studioEditingId ? 'Game Studio • Editing' : 'Game Studio • New Game')
      : `${game.icon} ${game.name}`;
  const manualHref = safeExternalUrl(game.resources?.manualUrl);
  const youtubeHref = safeExternalUrl(game.resources?.youtubeUrl);

  const inGame = state.screen === 'setup' || state.screen === 'play';

  return `
    <header class="sticky top-0 z-30 bg-tabletop/95 backdrop-blur-md border-b border-borderSubtle">
      <div class="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <!-- Brand & Context -->
        <div class="flex items-center gap-3">
          <button ${act('goToScreen', 'library')} class="flex items-center gap-2.5 group text-left">
            <div class="w-9 h-9 rounded-xl bg-amberPill flex items-center justify-center text-slate-950 font-black text-base shadow group-hover:scale-105 transition">
              T0
            </div>
            <div>
              <div class="flex items-center gap-2">
                <span class="font-extrabold text-base tracking-tight text-ivory">TurnZero</span>
                <span class="text-white/25">/</span>
                <span class="font-extrabold text-amber-400 text-sm truncate max-w-[45vw] sm:max-w-none">${escapeHtml(contextLabel)}</span>
              </div>
              <div class="text-[11px] font-medium text-muted">
                ${inGame
                  ? `${escapeHtml(getConfigSummary(game))} • ${state.experience === 'first-time' ? '🌱 Teaching' : '⚡ Refresher'}`
                  : 'Just-In-Time Tabletop Rules & Game Studio'
                }
              </div>
            </div>
          </button>
        </div>

        <!-- Right Actions -->
        <div class="flex items-center gap-2 flex-wrap">
          ${state.screen === 'play' ? `
            <div class="flex items-center bg-card border border-borderSubtle rounded-xl p-1">
              <button ${act('adjustRound', -1)} aria-label="Previous round" class="w-9 h-9 rounded-lg text-muted hover:text-ivory hover:bg-white/10 font-bold text-sm transition">−</button>
              <span class="px-2.5 text-xs font-extrabold text-amber-400 uppercase">Round ${state.round}</span>
              <button ${act('adjustRound', 1)} aria-label="Next round" class="w-9 h-9 rounded-lg text-muted hover:text-ivory hover:bg-white/10 font-bold text-sm transition">+</button>
            </div>
          ` : ''}

          ${inGame ? `
            ${manualHref ? `
              <a href="${escapeHtml(manualHref)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(game.resources?.manualLabel || 'Official Rulebook (PDF)')}" class="px-3 py-2 rounded-xl text-xs font-bold bg-white/5 hover:bg-amberPill/15 text-ivory hover:text-amber-300 border border-white/10 hover:border-amberPill/40 transition ${state.screen === 'play' ? 'hidden sm:flex' : 'flex'} items-center gap-1.5">
                <svg class="w-3.5 h-3.5 text-amber-400 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
                <span class="hidden md:inline">Manual PDF ↗</span>
                <span class="md:hidden">PDF ↗</span>
              </a>
            ` : ''}
            ${youtubeHref ? `
              <a href="${escapeHtml(youtubeHref)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(game.resources?.youtubeLabel || 'YouTube Tutorial')}" class="px-3 py-2 rounded-xl text-xs font-bold bg-white/5 hover:bg-rose-500/15 text-ivory hover:text-rose-300 border border-white/10 hover:border-rose-500/40 transition ${state.screen === 'play' ? 'hidden sm:flex' : 'flex'} items-center gap-1.5">
                <svg class="w-3.5 h-3.5 text-rose-400 shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                <span class="hidden md:inline">Video Tutorial ↗</span>
                <span class="md:hidden">Video ↗</span>
              </a>
            ` : ''}
          ` : ''}

          ${state.screen === 'library' ? `
            <button ${act('openStudioNew')} class="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-amberPill hover:bg-amber-400 text-slate-950 transition shadow-sm flex items-center gap-1.5">
              <span>+ Add / Import Game</span>
            </button>
          ` : ''}

          ${state.screen !== 'library' ? `
            <button ${act('goToScreen', 'library')} class="px-3 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-muted hover:text-ivory border border-white/10 transition">
              Library
            </button>
          ` : ''}
        </div>
      </div>
    </header>
  `;
}
