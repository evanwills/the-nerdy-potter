import {css} from 'lit';

/**
 * Shared Constructable Stylesheet imported by Lit Shadow DOM components.
 * Keeps UI crisp, minimal, consistent, and WCAG 2.2 AA compliant.
 */
export const sharedStyles = css`
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  :host {
    color: var(--text-primary);
    font-family: var(--font-body);
  }

  h1,
  h2,
  h3,
  h4 {
    margin: 0;
    font-family: var(--font-display);
    color: var(--text-primary);
    line-height: 1.2;
    text-wrap: balance;
  }

  p {
    margin: 0;
  }

  a {
    color: var(--accent-text);
    text-underline-offset: 3px;
  }

  a:hover {
    color: var(--accent-hover);
  }

  /* Focus ring — WCAG 2.2 AA 2.4.7 / 2.4.11 Focus Visible */
  :focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  .mono {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
  }

  .muted {
    color: var(--text-muted);
  }

  .small {
    font-size: 0.85rem;
  }

  /* Buttons — >= 40px desktop, >= 44px touch on coarse/mobile */
  button,
  .btn {
    font-family: var(--font-body);
    font-size: 0.9rem;
    font-weight: 500;
    line-height: 1.2;
    min-height: 40px;
    padding: 0.55rem 1.05rem;
    border-radius: var(--radius-sm);
    border: 1px solid transparent;
    background: transparent;
    color: var(--text-primary);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    white-space: nowrap;
    flex-shrink: 0;
    text-decoration: none;
    transition:
      background-color var(--dur-fast) var(--ease-out),
      color var(--dur-fast) var(--ease-out),
      border-color var(--dur-fast) var(--ease-out),
      transform var(--dur-fast) var(--ease-out);
  }

  button:active:not(:disabled),
  .btn:active:not(:disabled) {
    transform: scale(0.985);
  }

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .btn-primary {
    background: var(--accent);
    color: var(--text-on-accent);
    border-color: var(--accent);
  }

  .btn-primary:hover:not(:disabled) {
    background: var(--accent-hover);
    border-color: var(--accent-hover);
  }

  .btn-secondary {
    background: var(--bg-surface);
    color: var(--text-primary);
    border-color: var(--border-strong);
  }

  .btn-secondary:hover:not(:disabled) {
    background: var(--bg-subtle);
  }

  .btn-ghost {
    color: var(--text-secondary);
    border-color: transparent;
    background: transparent;
  }

  .btn-ghost:hover:not(:disabled) {
    background: var(--bg-subtle);
    color: var(--text-primary);
  }

  .btn-danger {
    background: var(--danger-bg);
    color: var(--danger);
    border-color: var(--danger);
  }

  .btn-danger:hover:not(:disabled) {
    background: var(--danger);
    color: #ffffff;
  }

  .btn-sm {
    min-height: 36px;
    padding: 0.4rem 0.75rem;
    font-size: 0.83rem;
  }

  .btn-icon {
    min-width: 40px;
    min-height: 40px;
    padding: 0.45rem;
  }

  @media (pointer: coarse), (max-width: 767px) {
    button,
    .btn,
    .btn-sm,
    .btn-icon {
      min-height: 44px;
    }
    .btn-icon {
      min-width: 44px;
    }
  }

  /* Form fields */
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }

  .field-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
    gap: 1rem;
  }

  label {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--text-primary);
  }

  .field-hint {
    font-size: 0.8125rem;
    color: var(--text-muted);
    line-height: 1.4;
  }

  .field-error {
    font-size: 0.8125rem;
    color: var(--danger);
    font-weight: 500;
  }

  input[type='text'],
  input[type='number'],
  input[type='url'],
  input[type='search'],
  input[type='datetime-local'],
  input[type='date'],
  select,
  textarea {
    width: 100%;
    min-height: 42px;
    padding: 0.55rem 0.75rem;
    font-family: var(--font-body);
    font-size: 0.9375rem;
    color: var(--text-primary);
    background: var(--bg-surface);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    transition: border-color var(--dur-fast) var(--ease-out);
  }

  input::placeholder,
  textarea::placeholder {
    color: var(--text-muted);
    opacity: 0.85;
  }

  input:hover,
  select:hover,
  textarea:hover {
    border-color: var(--text-primary);
  }

  textarea {
    min-height: 112px;
    resize: vertical;
    line-height: 1.5;
  }

  @media (pointer: coarse), (max-width: 767px) {
    input[type='text'],
    input[type='number'],
    input[type='url'],
    input[type='search'],
    input[type='datetime-local'],
    input[type='date'],
    select {
      min-height: 44px;
      font-size: 16px;
    }
    textarea {
      font-size: 16px;
    }
  }

  /* Surfaces & Hairlines — single elevation depth */
  .surface {
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
  }

  .divider {
    height: 1px;
    background: var(--border);
    border: 0;
    margin: 0;
  }

  /* Clean unboxed inline metadata line (zero-pill rule) */
  .meta-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
    font-size: 0.84rem;
    color: var(--text-muted);
    line-height: 1.4;
  }

  .meta-sep {
    opacity: 0.6;
    user-select: none;
  }

  /* Interactive filter controls / segmented buttons */
  .segmented {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 3px;
    background: var(--bg-subtle);
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
  }

  .segmented button {
    min-height: 34px;
    padding: 0.3rem 0.75rem;
    font-size: 0.83rem;
    color: var(--text-muted);
    border-radius: var(--radius-xs);
    border: 0;
  }

  .segmented button[aria-pressed='true'],
  .segmented button[aria-selected='true'] {
    background: var(--bg-surface);
    color: var(--text-primary);
    box-shadow: var(--shadow-sm);
  }

  @media (pointer: coarse), (max-width: 767px) {
    .segmented button {
      min-height: 40px;
    }
  }

  /* Interactive filter tag toggle button */
  .filter-toggle {
    min-height: 34px;
    padding: 0.3rem 0.7rem;
    font-size: 0.82rem;
    font-weight: 500;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--bg-surface);
    color: var(--text-secondary);
  }

  .filter-toggle:hover {
    background: var(--bg-subtle);
    color: var(--text-primary);
  }

  .filter-toggle[aria-pressed='true'] {
    background: var(--accent-subtle);
    border-color: var(--accent);
    color: var(--accent-text);
  }

  /* Empty state */
  .empty-state {
    padding: 3rem 1.5rem;
    text-align: center;
    border: 1px dashed var(--border-strong);
    border-radius: var(--radius-lg);
    background: var(--bg-surface);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
  }

  .empty-state h2,
  .empty-state h3 {
    font-size: 1.25rem;
  }

  .empty-state p {
    max-width: 46ch;
    color: var(--text-muted);
  }

  /* Native <dialog> modal styling */
  dialog {
    padding: 0;
    margin: auto;
    width: min(680px, calc(100vw - 24px));
    max-height: calc(100dvh - 32px);
    background: var(--bg-surface);
    color: var(--text-primary);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    overflow: hidden;
  }

  dialog[data-size='wide'] {
    width: min(860px, calc(100vw - 24px));
  }

  dialog[data-size='narrow'] {
    width: min(460px, calc(100vw - 24px));
  }

  dialog::backdrop {
    background: var(--bg-scrim);
    backdrop-filter: blur(2px);
  }

  dialog[open] {
    display: flex;
    flex-direction: column;
    animation: dialog-in var(--dur-med) var(--ease-out);
  }

  @keyframes dialog-in {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.99);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  .dialog-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 1.15rem 1.4rem;
    border-bottom: 1px solid var(--border);
  }

  .dialog-header h2 {
    font-size: 1.25rem;
  }

  .dialog-body {
    padding: 1.35rem 1.4rem;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
  }

  .dialog-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 0.65rem;
    padding: 1rem 1.4rem;
    border-top: 1px solid var(--border);
    background: var(--bg-canvas);
  }

  /* Notice callout (no thick left border!) */
  .notice {
    padding: 0.85rem 1rem;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--bg-subtle);
    color: var(--text-secondary);
    font-size: 0.88rem;
    line-height: 1.45;
  }

  .notice-warning {
    background: var(--warning-bg);
    color: var(--warning);
    border-color: var(--warning);
  }

  .notice-danger {
    background: var(--danger-bg);
    color: var(--danger);
    border-color: var(--danger);
  }

  .notice-success {
    background: var(--success-bg);
    color: var(--success);
    border-color: var(--success);
  }

  /* Rendered CommonMark prose */
  .prose {
    color: var(--text-secondary);
    font-size: 0.94rem;
    line-height: 1.62;
    max-width: 70ch;
    overflow-wrap: anywhere;
  }

  .prose > *:first-child {
    margin-top: 0;
  }

  .prose > *:last-child {
    margin-bottom: 0;
  }

  .prose h1,
  .prose h2,
  .prose h3,
  .prose h4 {
    margin: 1em 0 0.45em;
    font-family: var(--font-display);
  }

  .prose p,
  .prose ul,
  .prose ol,
  .prose blockquote,
  .prose pre,
  .prose table {
    margin: 0.65em 0;
  }

  .prose ul,
  .prose ol {
    padding-left: 1.35rem;
  }

  .prose code {
    font-family: var(--font-mono);
    font-size: 0.86em;
    padding: 0.12rem 0.35rem;
    background: var(--bg-subtle);
    border-radius: var(--radius-xs);
  }

  .prose pre {
    padding: 0.85rem 1rem;
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    overflow-x: auto;
  }

  .prose pre code {
    background: none;
    padding: 0;
  }

  .prose blockquote {
    padding: 0.5rem 0.95rem;
    border: 1px solid var(--border);
    background: var(--bg-subtle);
    border-radius: var(--radius-sm);
    color: var(--text-muted);
  }

  .prose table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.88rem;
  }

  .prose th,
  .prose td {
    text-align: left;
    padding: 0.45rem 0.65rem;
    border: 1px solid var(--border);
  }

  .prose th {
    background: var(--bg-subtle);
    font-weight: 600;
  }
`;
