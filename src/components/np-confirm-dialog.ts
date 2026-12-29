import {LitElement, html} from 'lit';
import {customElement, query, state} from 'lit/decorators.js';
import {sharedStyles} from '../styles/shared.ts';
import {icons} from '../utils/icons.ts';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

@customElement('np-confirm-dialog')
export class NpConfirmDialog extends LitElement {
  static styles = [sharedStyles];

  @query('dialog') private dialogEl!: HTMLDialogElement;

  @state() private titleText = 'Confirm action';
  @state() private message = '';
  @state() private confirmLabel = 'Confirm';
  @state() private cancelLabel = 'Cancel';
  @state() private danger = false;

  private resolver?: (accepted: boolean) => void;

  public ask(options: ConfirmOptions): Promise<boolean> {
    this.titleText = options.title;
    this.message = options.message;
    this.confirmLabel = options.confirmLabel ?? 'Confirm';
    this.cancelLabel = options.cancelLabel ?? 'Cancel';
    this.danger = Boolean(options.danger);

    this.updateComplete.then(() => {
      if (!this.dialogEl.open) {
        this.dialogEl.showModal();
      }
    });

    return new Promise((resolve) => {
      this.resolver = resolve;
    });
  }

  private finish(accepted: boolean) {
    if (this.dialogEl?.open) {
      this.dialogEl.close();
    }
    const resolve = this.resolver;
    this.resolver = undefined;
    resolve?.(accepted);
  }

  private handleCancel(e: Event) {
    e.preventDefault();
    this.finish(false);
  }

  render() {
    return html`
      <dialog
        data-size="narrow"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        @cancel=${this.handleCancel}
      >
        <div class="dialog-header">
          <h2 id="confirm-title">${this.titleText}</h2>
          <button
            type="button"
            class="btn-ghost btn-icon"
            aria-label="Close dialog"
            @click=${() => this.finish(false)}
          >
            ${icons.close(18)}
          </button>
        </div>
        <div class="dialog-body">
          <p id="confirm-desc">${this.message}</p>
        </div>
        <div class="dialog-footer">
          <button type="button" class="btn-secondary" @click=${() => this.finish(false)}>
            ${this.cancelLabel}
          </button>
          <button
            type="button"
            class=${this.danger ? 'btn-danger' : 'btn-primary'}
            @click=${() => this.finish(true)}
          >
            ${this.confirmLabel}
          </button>
        </div>
      </dialog>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-confirm-dialog': NpConfirmDialog;
  }
}
