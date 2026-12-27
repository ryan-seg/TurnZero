import { act } from '../html.js';
import { escapeHtml, matchesSearchQuery, safeExternalUrl } from '../schema.js';
import { findGame, getAllGames, state, store } from '../state.js';

function renderResumeBanner() {
  const { last, byId } = store.sessions;
  const game = last && byId[last] ? findGame(last) : null;
  if (!game) return '';
  const saved = byId[last];
  const where = saved.screen === 'setup' ? 'Setup' : `Round ${saved.round}`;
  return `
      <section class="bg-emeraldWin/10 border border-emeraldWin/50 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="text-2xl">${escapeHtml(game.icon)}</span>
          <div>
            <div class="text-sm font-extrabold text-ivory">${escapeHtml(game.name)} is in progress</div>
            <div class="text-xs text-muted">${where} • ${saved.playerCount} players</div>
          </div>
        </div>
        <button ${act('resumeGame', game.id)} class="px-4 py-2.5 rounded-xl bg-emeraldWin hover:bg-emerald-400 text-slate-950 text-sm font-black transition">Resume →</button>
      </section>`;
}

export function renderLibraryScreen(game) {
  const allGames = getAllGames();
  const filteredGames = allGames.filter(g => matchesSearchQuery(g, state.searchQuery));
  const isFiltering = state.searchQuery.trim().length > 0;
  const isLocked = game.minPlayers === game.maxPlayers;
  const pBtns = [];
  for (let n = game.minPlayers; n <= game.maxPlayers; n++) {
    const active = state.playerCount === n;
    pBtns.push(`
      <button ${act('set', 'playerCount',n)} aria-pressed="${active}" class="flex-1 min-w-[68px] py-3 px-2 sm:px-4 rounded-xl font-extrabold text-sm sm:text-base transition border-2 ${
        active
          ? 'bg-amberPill text-slate-950 border-amberPill shadow'
          : 'bg-cardElevated text-ivory border-borderSubtle hover:border-amberPill/50'
      }">
        ${n} <span class="text-xs font-bold opacity-80">${n === 1 ? 'Player' : 'Players'}</span>
      </button>
    `);
  }

  return `
    <main class="max-w-6xl w-full mx-auto px-4 py-7 sm:py-9 space-y-7">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="space-y-1.5 max-w-2xl">
          <h1 class="text-3xl sm:text-4xl font-black tracking-tight text-ivory">Skip the 20-minute rulebook lecture.</h1>
          <p class="text-sm sm:text-base text-muted">Choose a game, set your player count, or build &amp; import your own in the Game Studio.</p>
        </div>
        ${store.custom.length > 0 ? `
          <button ${act('exportAllCustomGames')} class="px-3.5 py-2 rounded-xl text-xs font-bold bg-card border border-borderSubtle text-ivory hover:border-amberPill/50 transition">
            ⬇ Export All Custom Games (${store.custom.length})
          </button>
        ` : ''}
      </div>

      ${renderResumeBanner()}

      <!-- Search Bar & A–Z Sort Indicator -->
      <section class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="relative flex-1">
          <span class="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"/>
            </svg>
          </span>
          <input
            id="library-search-input"
            type="text"
            value="${escapeHtml(state.searchQuery)}"
            data-input="searchQuery"
                        placeholder="Search games by title, tag, or player count..."
            aria-label="Search games"
            class="w-full pl-10 pr-10 py-3 rounded-2xl bg-card border border-borderSubtle text-sm text-ivory placeholder-muted focus:outline-none focus:border-amberPill focus:ring-2 focus:ring-amberPill/30 transition"
          />
          ${isFiltering ? `
            <button
              type="button"
              ${act('clearSearch')}
              aria-label="Clear search"
              class="absolute inset-y-0 right-2.5 my-auto w-7 h-7 rounded-xl flex items-center justify-center text-muted hover:text-ivory hover:bg-white/10 font-bold text-base transition"
            >×</button>
          ` : ''}
        </div>
        <div class="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
          <span class="text-xs font-semibold text-muted">
            ${isFiltering
              ? `Showing ${filteredGames.length} of ${allGames.length} games`
              : `${allGames.length} games`
            }
          </span>
          <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card border border-borderSubtle text-[11px] font-extrabold text-amber-400 tracking-wide">
            A–Z
          </span>
        </div>
      </section>

      <!-- Game Card Grid -->
      ${filteredGames.length === 0 ? `
        <section class="bg-card rounded-2xl border border-borderSubtle p-8 text-center space-y-4">
          <div class="text-3xl">🔍</div>
          <div class="space-y-1">
            <h3 class="text-base sm:text-lg font-extrabold text-ivory">No games match "${escapeHtml(state.searchQuery.trim())}"</h3>
            <p class="text-xs sm:text-sm text-muted">Try another title, tag (like "co-op"), or player count—or add it yourself in the Game Studio.</p>
          </div>
          <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button ${act('clearSearch')} class="px-4 py-2.5 rounded-xl text-xs font-bold bg-cardElevated border border-borderSubtle text-ivory hover:border-white/25 transition">
              Clear Search
            </button>
            <button ${act('openStudioNew', state.searchQuery)} class="px-4 py-2.5 rounded-xl text-xs font-extrabold bg-amberPill hover:bg-amber-400 text-slate-950 transition shadow-sm">
              + Create in Game Studio
            </button>
          </div>
        </section>
      ` : `
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          ${filteredGames.map(g => {
            const selected = g.id === state.selectedGameId;
            return `
              <div class="relative text-left p-4 rounded-2xl transition border-2 flex flex-col justify-between gap-3.5 ${
                selected
                  ? 'bg-cardElevated border-amberPill shadow-tactile'
                  : 'bg-card border-borderSubtle hover:border-white/25'
              }">
                <div class="space-y-2">
                  <div class="flex items-start justify-between gap-2">
                    <div class="flex items-center gap-2.5">
                      <span class="text-2xl">${escapeHtml(g.icon || '🎲')}</span>
                      <div>
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <h3 class="text-base font-extrabold text-ivory leading-tight"><button ${act('selectGame', g.id)} aria-pressed="${selected}" class="text-left after:absolute after:inset-0 after:rounded-2xl">${escapeHtml(g.name)}</button></h3>
                          ${g._isCustom ? `<span class="px-1.5 py-0.5 rounded bg-emeraldWin/20 border border-emeraldWin/50 text-[9px] font-black uppercase tracking-wider text-emerald-300">CUSTOM</span>` : ''}
                        </div>
                        <div class="text-[11px] text-muted font-semibold mt-0.5">
                          ${g.minPlayers === g.maxPlayers ? `${g.minPlayers}P` : `${g.minPlayers}–${g.maxPlayers}P`} ${g.isCoop ? '• Co-op' : ''} • ${escapeHtml(g.playtime || '30 min')}
                        </div>
                      </div>
                    </div>
                    ${selected ? `<span class="w-5 h-5 rounded-full bg-amberPill text-slate-950 flex items-center justify-center text-xs font-black shrink-0">✓</span>` : ''}
                  </div>
                  <p class="text-xs text-muted leading-snug line-clamp-2">${escapeHtml(g.subtitle)}</p>
                </div>

                <!-- Quick Card Actions -->
                <div class="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 [&_button]:relative [&_button]:z-10 [&_button]:py-2">
                  ${g._isCustom ? `
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <button ${act('openStudioEdit', g.id)} class="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-[11px] font-bold text-ivory transition">Edit</button>
                      <button ${act('exportGame', g.id)} class="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-[11px] font-bold text-muted hover:text-ivory transition">Export .json</button>
                      ${safeExternalUrl(g.resources?.manualUrl) ? `<span title="${escapeHtml(g.resources?.manualLabel || 'Full Rulebook PDF')}" class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amberPill/10 border border-amberPill/30 text-[10px] font-bold text-amber-300">📖 PDF</span>` : ''}
                      ${safeExternalUrl(g.resources?.youtubeUrl) ? `<span title="${escapeHtml(g.resources?.youtubeLabel || 'YouTube Tutorial')}" class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/30 text-[10px] font-bold text-rose-300">▶ Video</span>` : ''}
                    </div>
                    <button ${act('promptDeleteCustomGame', g.id)} class="px-2 py-1 rounded-lg text-[11px] font-bold text-rose-400 hover:bg-gotchaRose/15 transition">Delete</button>
                  ` : `
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="text-[10px] font-bold uppercase tracking-wider text-muted">${g._isEdited ? 'Built-in • Edited' : 'Built-in'}</span>
                      ${safeExternalUrl(g.resources?.manualUrl) ? `<span title="${escapeHtml(g.resources?.manualLabel || 'Full Rulebook PDF')}" class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amberPill/10 border border-amberPill/30 text-[10px] font-bold text-amber-300">📖 PDF</span>` : ''}
                      ${safeExternalUrl(g.resources?.youtubeUrl) ? `<span title="${escapeHtml(g.resources?.youtubeLabel || 'YouTube Tutorial')}" class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/30 text-[10px] font-bold text-rose-300">▶ Video</span>` : ''}
                    </div>
                    <button ${act('openStudioClone', g.id)} class="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-[11px] font-bold text-muted hover:text-ivory transition">Clone &amp; Edit</button>
                  `}
                </div>
              </div>
            `;
          }).join('')}

          <!-- Dashed Create / Import Card -->
          <button ${act('openStudioNew')} class="p-5 rounded-2xl border-2 border-dashed border-borderSubtle hover:border-amberPill/70 bg-card/40 hover:bg-card/80 transition flex flex-col items-center justify-center text-center gap-2 min-h-[148px] group">
            <div class="w-10 h-10 rounded-xl bg-amberPill/15 border border-amberPill/40 text-amber-400 flex items-center justify-center text-xl font-black group-hover:scale-110 transition">+</div>
            <div class="font-extrabold text-sm text-ivory">Create or Import Game</div>
            <div class="text-xs text-muted">Visual Form Builder, JSON Upload, or Quick Text Parser</div>
          </button>
        </section>
      `}

      <!-- Selected Game Configuration Panel -->
      <section id="configure" class="scroll-mt-32 bg-card rounded-2xl shadow-tactile border border-borderSubtle p-5 sm:p-7 space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-borderSubtle pb-4">
          <div>
            <h2 class="text-xl font-extrabold text-ivory flex items-center gap-2">
              <span>${escapeHtml(game.icon || '🎲')}</span> Configure ${escapeHtml(game.name)}
            </h2>
            <p class="text-xs text-muted mt-0.5">All setup quantities, component counts, and phase rules adapt dynamically.</p>
          </div>
          <span class="text-xs font-bold px-3 py-1 rounded-full bg-cardElevated border border-borderSubtle text-muted">${escapeHtml(game.playtime || '30 min')}</span>
        </div>

        <!-- Official Reference & Video Bar -->
        ${(safeExternalUrl(game.resources?.manualUrl) || safeExternalUrl(game.resources?.youtubeUrl)) ? `
          <div class="space-y-2">
            <div class="block text-xs font-extrabold uppercase tracking-wider text-muted">Official Reference &amp; Video</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              ${safeExternalUrl(game.resources?.manualUrl) ? `
                <a href="${escapeHtml(safeExternalUrl(game.resources.manualUrl))}" target="_blank" rel="noopener noreferrer" class="p-3.5 rounded-xl bg-cardElevated border border-borderSubtle hover:border-amberPill/60 transition flex items-center justify-between gap-3 group">
                  <div class="flex items-center gap-3 min-w-0">
                    <span class="w-9 h-9 rounded-lg bg-amberPill/15 border border-amberPill/35 text-amber-400 flex items-center justify-center shrink-0">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
                    </span>
                    <div class="min-w-0">
                      <div class="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">Full Rulebook</div>
                      <div class="text-xs sm:text-sm font-bold text-ivory truncate">${escapeHtml(game.resources?.manualLabel || 'Official Rulebook (PDF)')}</div>
                    </div>
                  </div>
                  <span class="text-xs font-extrabold text-amber-400 shrink-0 group-hover:translate-x-0.5 transition">↗</span>
                </a>
              ` : ''}
              ${safeExternalUrl(game.resources?.youtubeUrl) ? `
                <a href="${escapeHtml(safeExternalUrl(game.resources.youtubeUrl))}" target="_blank" rel="noopener noreferrer" class="p-3.5 rounded-xl bg-cardElevated border border-borderSubtle hover:border-rose-500/60 transition flex items-center justify-between gap-3 group">
                  <div class="flex items-center gap-3 min-w-0">
                    <span class="w-9 h-9 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-400 flex items-center justify-center shrink-0">
                      <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                    </span>
                    <div class="min-w-0">
                      <div class="text-[10px] font-extrabold uppercase tracking-wider text-rose-400">YouTube Tutorial</div>
                      <div class="text-xs sm:text-sm font-bold text-ivory truncate">${escapeHtml(game.resources?.youtubeLabel || 'YouTube How-to-Play Tutorial')}</div>
                    </div>
                  </div>
                  <span class="text-xs font-extrabold text-rose-400 shrink-0 group-hover:translate-x-0.5 transition">↗</span>
                </a>
              ` : ''}
            </div>
          </div>
        ` : ''}

        <!-- Player Count -->
        <div class="space-y-2.5">
          <div class="block text-xs font-extrabold uppercase tracking-wider text-muted">Number of Players</div>
          ${isLocked ? `
            <div class="p-4 rounded-xl bg-cardElevated border border-pilotBlue/35 flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2.5">
                <span class="px-2.5 py-1 rounded-lg bg-amberPill text-slate-950 font-black text-xs">${game.minPlayers} PLAYERS</span>
                <span class="text-sm font-bold text-ivory">Strictly ${game.minPlayers}-Player ${game.isCoop ? 'Cooperative' : 'Game'}</span>
              </div>
              ${(game.roles || []).length > 0 ? `
                <div class="flex items-center gap-2 text-xs font-extrabold">
                  ${game.roles.map(r => `<span class="${r.color === 'pilot' ? 'pilot-pill' : r.color === 'copilot' ? 'copilot-pill' : 'jit-pill'}">${escapeHtml(r.name)}</span>`).join('')}
                </div>
              ` : ''}
            </div>
          ` : `
            <div class="flex flex-wrap gap-2.5">${pBtns.join('')}</div>
          `}
        </div>

        <!-- Game-Specific Option Toggles -->
        ${(game.options || []).length > 0 ? `
          <div class="space-y-2.5">
            <div class="block text-xs font-extrabold uppercase tracking-wider text-muted">Game Options &amp; Modules</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              ${game.options.map(opt => {
                const checked = !!state.options[opt.id];
                return `
                  <div class="flex items-center justify-between gap-4 p-4 rounded-xl bg-cardElevated border border-borderSubtle">
                    <div>
                      <div class="text-sm font-bold text-ivory">${escapeHtml(opt.label)}</div>
                      ${opt.description ? `<div class="text-xs text-muted mt-0.5">${escapeHtml(opt.description)}</div>` : ''}
                    </div>
                    <button ${act('toggleIn', 'options',opt.id)} class="relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${checked ? 'bg-emeraldWin' : 'bg-white/20'}" role="switch" aria-checked="${checked}" aria-label="${escapeHtml(opt.label)}">
                      <span class="pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition ${checked ? 'translate-x-5' : 'translate-x-0'}"></span>
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Mode Toggle -->
        <div class="space-y-2.5">
          <div class="block text-xs font-extrabold uppercase tracking-wider text-muted">Table Experience Mode</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button ${act('set', 'experience','first-time')} aria-pressed="${state.experience === 'first-time'}" class="p-4 rounded-xl text-left border-2 transition ${
              state.experience === 'first-time' ? 'bg-emeraldWin/15 border-emeraldWin text-ivory' : 'bg-cardElevated border-borderSubtle text-muted hover:text-ivory'
            }">
              <div class="font-extrabold text-sm flex items-center justify-between">
                <span>🌱 First-Time Teaching</span>
                ${state.experience === 'first-time' ? '<span class="text-emeraldWin font-black">✓</span>' : ''}
              </div>
              <p class="text-xs text-muted mt-1">Shows Round 1 Beginner Tips &amp; setup deferral hints.</p>
            </button>
            <button ${act('set', 'experience','refresher')} aria-pressed="${state.experience === 'refresher'}" class="p-4 rounded-xl text-left border-2 transition ${
              state.experience === 'refresher' ? 'bg-emeraldWin/15 border-emeraldWin text-ivory' : 'bg-cardElevated border-borderSubtle text-muted hover:text-ivory'
            }">
              <div class="font-extrabold text-sm flex items-center justify-between">
                <span>⚡ Quick Refresher</span>
                ${state.experience === 'refresher' ? '<span class="text-emeraldWin font-black">✓</span>' : ''}
              </div>
              <p class="text-xs text-muted mt-1">Hides verbose Round 1 tips for experienced tables.</p>
            </button>
          </div>
        </div>

        <div class="space-y-3">
          ${store.sessions.byId[game.id] ? `
            <button ${act('resumeGame', game.id)} class="w-full py-3.5 px-6 rounded-2xl bg-emeraldWin hover:bg-emerald-400 text-slate-950 font-black text-base shadow-lg transition">
              Resume Game in Progress →
            </button>
          ` : ''}
          <button ${act('startSetupWizard')} class="w-full py-4 px-6 rounded-2xl bg-amberPill hover:bg-amber-400 text-slate-950 font-black text-base sm:text-lg shadow-lg transition">
            ${store.sessions.byId[game.id] ? 'Start a New Game →' : 'Start Setup Wizard →'}
          </button>
          <div class="text-center">
            <button ${act('openJsonModal')} class="px-3 py-2 text-xs font-bold text-muted hover:text-ivory underline underline-offset-4 transition">View / edit this guide's JSON</button>
          </div>
        </div>
      </section>
    </main>
  `;
}
