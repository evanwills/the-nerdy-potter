import {LitElement, css, html} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {sharedStyles} from '../styles/shared.ts';
import type {KilnPosition} from '../types/models.ts';
import {clampInt} from '../utils/format.ts';

@customElement('np-kiln-picker')
export class NpKilnPicker extends LitElement {
  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
      }
      .wrap {
        display: grid;
        grid-template-columns: minmax(190px, 1fr) minmax(110px, 0.55fr);
        gap: 1rem;
        align-items: start;
      }
      .wrap.compact {
        grid-template-columns: 120px 64px;
        gap: 0.5rem;
      }
      .diagram-box {
        display: flex;
        flex-direction: column;
        gap: 0.3rem;
      }
      .diagram-label {
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--text-muted);
      }
      svg.kiln-svg {
        width: 100%;
        height: auto;
        display: block;
        border: 1px solid var(--border-strong);
        border-radius: var(--radius-sm);
        background: var(--bg-canvas);
        touch-action: none;
      }
      svg.kiln-svg.interactive {
        cursor: crosshair;
      }
      .inputs {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 0.75rem;
        margin-top: 0.85rem;
      }
      @media (max-width: 520px) {
        .wrap:not(.compact) {
          grid-template-columns: 1fr;
        }
      }
    `,
  ];

  @property({type: Object}) value: KilnPosition = {x: 50, y: 50, z: 50};
  @property({type: Boolean}) readonly = false;

  private updateAxis(axis: keyof KilnPosition, nextVal: number) {
    if (this.readonly) return;
    const clamped = clampInt(nextVal, 0, 100);
    const updated: KilnPosition = {...this.value, [axis]: clamped};
    this.value = updated;
    this.dispatchEvent(
      new CustomEvent('position-change', {
        detail: updated,
        bubbles: true,
        composed: true,
      }),
    );
  }

  private handleXYPointer(e: PointerEvent) {
    if (this.readonly) return;
    if (e.buttons !== 1 && e.type !== 'pointerdown') return;
    const svg = e.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    const xPct = clampInt(((e.clientX - rect.left) / rect.width) * 100, 0, 100);
    const yPct = clampInt(((e.clientY - rect.top) / rect.height) * 100, 0, 100);
    const updated: KilnPosition = {...this.value, x: xPct, y: yPct};
    this.value = updated;
    this.dispatchEvent(
      new CustomEvent('position-change', {detail: updated, bubbles: true, composed: true}),
    );
  }

  private handleZPointer(e: PointerEvent) {
    if (this.readonly) return;
    if (e.buttons !== 1 && e.type !== 'pointerdown') return;
    const svg = e.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    const zPct = clampInt(((e.clientY - rect.top) / rect.height) * 100, 0, 100);
    this.updateAxis('z', zPct);
  }

  render() {
    const x = clampInt(this.value?.x ?? 50, 0, 100);
    const y = clampInt(this.value?.y ?? 50, 0, 100);
    const z = clampInt(this.value?.z ?? 50, 0, 100);

    // Map 0..100 inside SVG padding
    const xyX = 16 + (x / 100) * 168;
    const xyY = 16 + (y / 100) * 128;
    const zY = 16 + (z / 100) * 128;

    return html`
      <div>
        <div class="wrap ${this.readonly ? 'compact' : ''}">
          <div class="diagram-box">
            <span class="diagram-label">Top-down shelf (X left–right, Y front–back)</span>
            <svg
              class="kiln-svg ${this.readonly ? '' : 'interactive'}"
              viewBox="0 0 200 160"
              role="img"
              aria-label=${`Kiln top-down position: X ${x} percent left to right, Y ${y} percent front to back`}
              @pointerdown=${this.handleXYPointer}
              @pointermove=${this.handleXYPointer}
            >
              <rect x="16" y="16" width="168" height="128" rx="6" fill="var(--bg-surface)" stroke="var(--border)" />
              <line x1="100" y1="16" x2="100" y2="144" stroke="var(--border)" stroke-dasharray="4 4" />
              <line x1="16" y1="80" x2="184" y2="80" stroke="var(--border)" stroke-dasharray="4 4" />
              ${!this.readonly
                ? html`
                    <text x="100" y="12" text-anchor="middle" font-size="9" fill="var(--text-muted)">Front (Y=0)</text>
                    <text x="100" y="156" text-anchor="middle" font-size="9" fill="var(--text-muted)">Back (Y=100)</text>
                    <text x="8" y="80" text-anchor="middle" font-size="9" fill="var(--text-muted)" transform="rotate(-90 8 80)">Left (X=0)</text>
                    <text x="193" y="80" text-anchor="middle" font-size="9" fill="var(--text-muted)" transform="rotate(90 193 80)">Right</text>
                  `
                : null}
              <line x1=${xyX} y1="16" x2=${xyX} y2="144" stroke="var(--accent)" stroke-opacity="0.35" />
              <line x1="16" y1=${xyY} x2="184" y2=${xyY} stroke="var(--accent)" stroke-opacity="0.35" />
              <circle cx=${xyX} cy=${xyY} r=${this.readonly ? 7 : 8} fill="var(--accent)" stroke="var(--bg-surface)" stroke-width="2" />
            </svg>
          </div>

          <div class="diagram-box">
            <span class="diagram-label">Height (Z)</span>
            <svg
              class="kiln-svg ${this.readonly ? '' : 'interactive'}"
              viewBox="0 0 110 160"
              role="img"
              aria-label=${`Kiln height Z ${z} percent from top to bottom`}
              @pointerdown=${this.handleZPointer}
              @pointermove=${this.handleZPointer}
            >
              <rect x="20" y="16" width="70" height="128" rx="6" fill="var(--bg-surface)" stroke="var(--border)" />
              <line x1="20" y1="48" x2="90" y2="48" stroke="var(--border)" stroke-dasharray="3 3" />
              <line x1="20" y1="80" x2="90" y2="80" stroke="var(--border)" stroke-dasharray="3 3" />
              <line x1="20" y1="112" x2="90" y2="112" stroke="var(--border)" stroke-dasharray="3 3" />
              ${!this.readonly
                ? html`
                    <text x="55" y="12" text-anchor="middle" font-size="9" fill="var(--text-muted)">Top (0)</text>
                    <text x="55" y="156" text-anchor="middle" font-size="9" fill="var(--text-muted)">Bottom (100)</text>
                  `
                : null}
              <line x1="20" y1=${zY} x2="90" y2=${zY} stroke="var(--accent)" stroke-width="3" />
              <circle cx="55" cy=${zY} r=${this.readonly ? 6 : 7} fill="var(--accent)" stroke="var(--bg-surface)" stroke-width="2" />
            </svg>
          </div>
        </div>

        ${!this.readonly
          ? html`
              <div class="inputs">
                <div class="field">
                  <label for="kiln-x">X (Left–Right)</label>
                  <input
                    id="kiln-x"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    class="mono"
                    .value=${String(x)}
                    @change=${(e: Event) => this.updateAxis('x', Number((e.target as HTMLInputElement).value))}
                  />
                </div>
                <div class="field">
                  <label for="kiln-y">Y (Front–Back)</label>
                  <input
                    id="kiln-y"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    class="mono"
                    .value=${String(y)}
                    @change=${(e: Event) => this.updateAxis('y', Number((e.target as HTMLInputElement).value))}
                  />
                </div>
                <div class="field">
                  <label for="kiln-z">Z (Top–Bottom)</label>
                  <input
                    id="kiln-z"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    class="mono"
                    .value=${String(z)}
                    @change=${(e: Event) => this.updateAxis('z', Number((e.target as HTMLInputElement).value))}
                  />
                </div>
              </div>
              <p class="field-hint" style="margin-top:0.35rem;">Click or drag inside either kiln diagram, or enter exact integers from 0 to 100.</p>
            `
          : null}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-kiln-picker': NpKilnPicker;
  }
}
