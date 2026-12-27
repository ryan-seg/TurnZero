import { escapeHtml } from './schema.js';

/**
 * Attributes for templates, instead of inline event handlers. Arguments travel
 * as escaped JSON, so text from an imported game can never run as code.
 */
export const act = (name, ...args) =>
  `data-act="${name}"${args.length ? ` data-args="${escapeHtml(JSON.stringify(args))}"` : ''}`;

/** Two-way binds a form control to a path in the Studio draft, e.g. "phases.0.name". */
export const bind = (path) => `data-bind="${escapeHtml(path)}"`;
