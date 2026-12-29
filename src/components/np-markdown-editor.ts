import {LitElement, css, html} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {unsafeHTML} from 'lit/directives/unsafe-html.js';
import {sharedStyles} from '../styles/shared.ts';
import {renderMarkdown} from '../utils/markdown.ts';

@customElement('np-markdown-editor')
export class NpMarkdownEditor extends LitElement {
  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
      }
      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin-bottom: 0.4rem;
      }
      .preview-box {
        min-height: 112px;
        padding: 0.75rem 0.9rem;
        background: var(--bg-canvas);
        border: 1px solid var(--border-strong);
        border-radius: var(--radius-sm);
      }
      .hint-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        margin-top: 0.35rem;
        font-size: 0.79rem;
        color: var(--text-muted);
      }
    `,
  ];

  @property({type: String}) label = 'Notes';
  @property({type: String}) value = '';
  @property({type: String}) placeholder = 'Write observations using CommonMark (headings, lists, **bold**, links)...';
  @property({type: String}) inputId = 'md-editor';
  @property({type: Number}) rows = 5;

  @state() private mode: 'write' | 'preview' = 'write';

  private handleInput(e: Event) {
    const val = (e.target as HTMLTextAreaElement).value;
    this.value = val;
    this.dispatchEvent(
      new CustomEvent('value-change', {
        detail: val,
        bubbles: true,
        composed: true,
      }),
    );
  }

  render() {
    const rendered = this.mode === 'preview' ? renderMarkdown(this.value) : '';
    return html`
      <div>
        <div class="header">
          <label for=${this.inputId}>${this.label}</label>
          <div class="segmented" role="group" aria-label="Editor view mode">
            <button
              type="button"
              aria-pressed=${this.mode === 'write' ? 'true' : 'false'}
              @click=${() => (this.mode = 'write')}
            >
              Write
            </button>
            <button
              type="button"
              aria-pressed=${this.mode === 'preview' ? 'true' : 'false'}
              @click=${() => (this.mode = 'preview')}
            >
              Preview
            </button>
          </div>
        </div>

        ${this.mode === 'write'
          ? html`
              <textarea
                id=${this.inputId}
                rows=${this.rows}
                .value=${this.value}
                placeholder=${this.placeholder}
                @input=${this.handleInput}
              ></textarea>
            `
          : html`
              <div class="preview-box" id=${`${this.inputId}-preview`}>
                ${rendered
                  ? html`<div class="prose">${unsafeHTML(rendered)}</div>`
                  : html`<p class="muted small">Nothing to preview yet.</p>`}
              </div>
            `}

        <div class="hint-row">
          <span>Supports CommonMark formatting</span>
          <span class="mono">${this.value.length} chars</span>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-markdown-editor': NpMarkdownEditor;
  }
}
