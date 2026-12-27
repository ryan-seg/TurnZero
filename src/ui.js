import { act } from './html.js';
import { escapeHtml } from './schema.js';

const $ = (id) => document.getElementById(id);

export function showToast(message, tone = 'emerald') {
  const el = document.createElement('div');
  const colors = {
    emerald: 'bg-emeraldWin text-slate-950',
    amber: 'bg-amberPill text-slate-950',
    rose: 'bg-rose-700 text-white',
  }[tone];
  el.className = `${colors} px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold shadow-xl animate-in`;
  el.textContent = message;
  $('toast-container').append(el);
  setTimeout(() => el.remove(), tone === 'emerald' ? 2500 : 5000);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API is missing on http:// or blocked: fall back to a hidden textarea.
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0';
    (document.querySelector('dialog[open]') || document.body).append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export function downloadJson(filename, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`Exported ${filename}`);
}

export function closeDialogs() {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
}

/** titleHtml and bodyHtml must already be escaped. */
export function openRuleDialog({ tag, titleHtml, bodyHtml }) {
  $('dialog').innerHTML = `
    <div class="px-6 py-4 bg-cardElevated border-b border-borderSubtle">
      <span class="inline-block px-2 py-0.5 rounded-md bg-amberPill/15 border border-amberPill/40 text-[10px] uppercase tracking-wider font-extrabold text-amber-300 mb-1">${escapeHtml(tag)}</span>
      <h3 id="dialog-title" class="text-lg font-extrabold text-ivory leading-tight">${titleHtml}</h3>
    </div>
    <p class="p-6 text-sm sm:text-base text-ivory/95 leading-relaxed font-medium whitespace-pre-line">${bodyHtml}</p>
    <div class="px-6 py-3.5 bg-cardElevated border-t border-borderSubtle flex justify-end">
      <button ${act('closeDialogs')} class="px-5 py-2.5 rounded-xl bg-ivory text-slate-950 text-xs sm:text-sm font-extrabold hover:bg-white transition">Got It — Back to Table</button>
    </div>`;
  $('dialog').showModal();
}

/** Asks first, then runs the named action. */
export function openConfirm({ title, body, confirmLabel, action, args = [] }) {
  $('dialog').innerHTML = `
    <div class="p-6 space-y-4">
      <div>
        <h3 id="dialog-title" class="text-lg font-extrabold text-ivory">${escapeHtml(title)}</h3>
        <p class="text-sm text-muted mt-1">${escapeHtml(body)}</p>
      </div>
      <div class="flex items-center justify-end gap-2 pt-2">
        <button ${act('closeDialogs')} class="px-4 py-2.5 rounded-xl text-xs font-bold text-muted hover:bg-white/10 transition">Cancel</button>
        <button ${act(action, ...args)} class="px-4 py-2.5 rounded-xl text-xs font-extrabold bg-rose-700 text-white hover:bg-rose-600 transition">${escapeHtml(confirmLabel)}</button>
      </div>
    </div>`;
  $('dialog').showModal();
}

export function setJsonMessage(message, isError = false) {
  const el = $('json-message');
  el.textContent = message;
  el.className = !message ? 'hidden' : `text-xs font-semibold rounded-xl px-3 py-2 border ${
    isError ? 'text-rose-200 bg-rose-950/70 border-rose-500/40' : 'text-emerald-200 bg-emerald-950/70 border-emerald-500/40'}`;
}
