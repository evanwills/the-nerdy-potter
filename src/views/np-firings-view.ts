import {LitElement, css, html} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {unsafeHTML} from 'lit/directives/unsafe-html.js';
import {deleteFiringLog, saveFiringLog} from '../db/database.ts';
import {sharedStyles} from '../styles/shared.ts';
import {
  ATMOSPHERES,
  CONE_NUMBER_SUGGESTIONS,
  CONE_STATES,
  FIRING_TYPES,
  type Atmosphere,
  type ConeState,
  type FiringLog,
  type FiringType,
  type Tag,
  type TempUnit,
} from '../types/models.ts';
import {
  formatDateTime,
  fromLocalDateTimeInput,
  generateId,
  nowIso,
  toLocalDateTimeInput,
} from '../utils/format.ts';
import {icons} from '../utils/icons.ts';
import {renderMarkdown} from '../utils/markdown.ts';
import '../components/np-confirm-dialog.ts';
import type {NpConfirmDialog} from '../components/np-confirm-dialog.ts';
import '../components/np-markdown-editor.ts';
import '../components/np-photo-strip.ts';
import '../components/np-tag-selector.ts';

@customElement('np-firings-view')
export class NpFiringsView extends LitElement {
  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
      }
      .toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: 0.65rem;
        align-items: center;
        margin-bottom: 1.15rem;
      }
      .toolbar input[type='search'] {
        flex: 1 1 240px;
      }
      .toolbar select {
        flex: 0 1 190px;
      }
      .log-list {
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
      }
      .log-card {
        padding: 1.2rem 1.35rem;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }
      .log-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.5rem;
      }
      .log-head h3 {
        font-size: 1.15rem;
      }
      .metrics-row {
        display: flex;
        flex-wrap: wrap;
        gap: 1.4rem;
        padding: 0.7rem 0.9rem;
        border: 1px solid var(--border);
        border-radius: var(--radius-sm);
        background: var(--bg-canvas);
      }
      .metric-label {
        font-size: 0.76rem;
        font-weight: 600;
        color: var(--text-muted);
      }
      .metric-val {
        font-size: 0.95rem;
        color: var(--text-primary);
      }
    `,
  ];

  @property({type: Array}) firingLogs: FiringLog[] = [];
  @property({type: Array}) tags: Tag[] = [];

  @query('#firing-dialog') private dialogEl!: HTMLDialogElement;
  @query('np-confirm-dialog') private confirmDialog!: NpConfirmDialog;

  @state() private search = '';
  @state() private typeFilter: FiringType | 'All' = 'All';

  // Form state
  @state() private editingId: string | null = null;
  @state() private createdAt = '';
  @state() private titleValue = '';
  @state() private firingType: FiringType = 'Glaze';
  @state() private atmosphere: Atmosphere = 'Electric';
  @state() private topTemp = '';
  @state() private tempUnit: TempUnit = 'C';
  @state() private coneNumber = '6';
  @state() private coneState: ConeState = 'Bent';
  @state() private durationHours = '';
  @state() private kilnName = '';
  @state() private firedLocal = '';
  @state() private tagIds: string[] = [];
  @state() private notes = '';
  @state() private mediaIds: string[] = [];
  @state() private errorMsg = '';
  @state() private saving = false;

  public openForm(log?: FiringLog) {
    this.errorMsg = '';
    this.saving = false;
    if (log) {
      this.editingId = log.id;
      this.createdAt = log.createdAt;
      this.titleValue = log.title;
      this.firingType = log.firingType;
      this.atmosphere = log.atmosphere;
      this.topTemp = log.topTemp !== undefined ? String(log.topTemp) : '';
      this.tempUnit = log.tempUnit || 'C';
      this.coneNumber = log.coneNumber;
      this.coneState = log.coneState;
      this.durationHours = log.durationHours !== undefined ? String(log.durationHours) : '';
      this.kilnName = log.kilnName || '';
      this.firedLocal = toLocalDateTimeInput(log.firedAt);
      this.tagIds = [...log.tagIds];
      this.notes = log.notes;
      this.mediaIds = [...log.mediaIds];
    } else {
      this.editingId = null;
      this.createdAt = nowIso();
      this.titleValue = '';
      this.firingType = 'Glaze';
      this.atmosphere = 'Electric';
      this.topTemp = '';
      this.tempUnit = 'C';
      this.coneNumber = '6';
      this.coneState = 'Bent';
      this.durationHours = '';
      this.kilnName = '';
      this.firedLocal = toLocalDateTimeInput();
      this.tagIds = [];
      this.notes = '';
      this.mediaIds = [];
    }
    this.updateComplete.then(() => {
      if (!this.dialogEl.open) this.dialogEl.showModal();
    });
  }

  private async handleSubmit(e: Event) {
    e.preventDefault();
    if (!this.titleValue.trim()) {
      this.errorMsg = 'Enter a firing label or batch name.';
      return;
    }
    this.saving = true;
    this.errorMsg = '';
    try {
      const ts = nowIso();
      const record: FiringLog = {
        id: this.editingId || generateId('fire'),
        title: this.titleValue.trim(),
        firingType: this.firingType,
        atmosphere: this.atmosphere,
        topTemp: this.topTemp.trim() ? Number(this.topTemp) : undefined,
        tempUnit: this.tempUnit,
        coneNumber: this.coneNumber.trim(),
        coneState: this.coneState,
        durationHours: this.durationHours.trim() ? Number(this.durationHours) : undefined,
        kilnName: this.kilnName.trim() || undefined,
        tagIds: [...this.tagIds],
        notes: this.notes,
        mediaIds: [...this.mediaIds],
        firedAt: fromLocalDateTimeInput(this.firedLocal),
        createdAt: this.createdAt || ts,
        updatedAt: ts,
      };
      await saveFiringLog(record);
      this.dialogEl.close();
      this.dispatchEvent(new CustomEvent('data-changed', {detail: 'Firing log saved.', bubbles: true, composed: true}));
    } catch {
      this.errorMsg = 'Could not save firing log.';
    } finally {
      this.saving = false;
    }
  }

  private async handleDelete(log: FiringLog) {
    const ok = await this.confirmDialog.ask({
      title: 'Delete firing log?',
      message: `Remove "${log.title}" and its attached photos from your local notebook?`,
      confirmLabel: 'Delete Firing',
      danger: true,
    });
    if (!ok) return;
    await deleteFiringLog(log.id);
    this.dispatchEvent(new CustomEvent('data-changed', {detail: 'Firing log deleted.', bubbles: true, composed: true}));
  }

  render() {
    const tagMap = new Map(this.tags.map((t) => [t.id, t]));
    const q = this.search.trim().toLowerCase();
    const filtered = this.firingLogs.filter((log) => {
      if (this.typeFilter !== 'All' && log.firingType !== this.typeFilter) return false;
      if (!q) return true;
      const hay = [
        log.title,
        log.firingType,
        log.atmosphere,
        log.coneNumber,
        log.kilnName || '',
        log.notes,
        ...log.tagIds.map((id) => tagMap.get(id)?.name || ''),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    return html`
      ${this.firingLogs.length === 0
        ? html`
            <div class="empty-state">
              <h2>Record your first kiln firing</h2>
              <p>
                Track firing type, atmosphere, peak temperature, witness cone results, duration, and kiln room notes offline.
              </p>
              <button type="button" class="btn-primary" @click=${() => this.openForm()}>
                ${icons.plus(17)} New Firing Log
              </button>
            </div>
          `
        : html`
            <div class="toolbar">
              <input
                type="search"
                aria-label="Search firing logs"
                placeholder="Search batch, kiln, cone, or notes..."
                .value=${this.search}
                @input=${(e: Event) => (this.search = (e.target as HTMLInputElement).value)}
              />
              <select
                aria-label="Filter by firing type"
                .value=${this.typeFilter}
                @change=${(e: Event) =>
                  (this.typeFilter = (e.target as HTMLSelectElement).value as FiringType | 'All')}
              >
                <option value="All">All firing types</option>
                ${FIRING_TYPES.map((t) => html`<option value=${t}>${t}</option>`)}
              </select>
            </div>

            ${filtered.length === 0
              ? html`
                  <div class="empty-state">
                    <h3>No matching firing logs</h3>
                    <p>Try clearing your search or switching the firing type filter.</p>
                    <button
                      type="button"
                      class="btn-secondary"
                      @click=${() => {
                        this.search = '';
                        this.typeFilter = 'All';
                      }}
                    >
                      Clear filters
                    </button>
                  </div>
                `
              : html`
                  <div class="log-list" role="list" aria-label="Kiln firing logs">
                    ${filtered.map((log) => {
                      const tagNames = log.tagIds.map((id) => tagMap.get(id)?.name).filter(Boolean);
                      return html`
                        <article class="surface log-card" role="listitem">
                          <div class="log-head">
                            <div>
                              <div class="meta-line">
                                <span>${log.firingType}</span>
                                <span class="meta-sep" aria-hidden="true">·</span>
                                <span>${log.atmosphere}</span>
                                ${log.kilnName ? html`<span class="meta-sep" aria-hidden="true">·</span><span>${log.kilnName}</span>` : null}
                                <span class="meta-sep" aria-hidden="true">·</span>
                                <span class="mono">${formatDateTime(log.firedAt)}</span>
                              </div>
                              <h3 style="margin-top:0.2rem;">${log.title}</h3>
                            </div>
                            <div style="display:flex; gap:0.25rem;">
                              <button type="button" class="btn-ghost btn-icon" aria-label=${`Edit firing ${log.title}`} @click=${() => this.openForm(log)}>
                                ${icons.edit(16)}
                              </button>
                              <button type="button" class="btn-ghost btn-icon" aria-label=${`Delete firing ${log.title}`} @click=${() => this.handleDelete(log)}>
                                ${icons.trash(16)}
                              </button>
                            </div>
                          </div>

                          <div class="metrics-row">
                            <div>
                              <div class="metric-label">Top temp</div>
                              <div class="metric-val mono">${log.topTemp !== undefined ? `${log.topTemp}°${log.tempUnit}` : '—'}</div>
                            </div>
                            <div>
                              <div class="metric-label">Cone</div>
                              <div class="metric-val mono">${log.coneNumber ? `Δ${log.coneNumber}` : '—'}</div>
                            </div>
                            <div>
                              <div class="metric-label">Cone state</div>
                              <div class="metric-val">${log.coneState}</div>
                            </div>
                            <div>
                              <div class="metric-label">Duration</div>
                              <div class="metric-val mono">${log.durationHours !== undefined ? `${log.durationHours} hr` : '—'}</div>
                            </div>
                          </div>

                          ${log.mediaIds?.length ? html`<np-photo-strip .mediaIds=${log.mediaIds}></np-photo-strip>` : null}
                          ${log.notes ? html`<div class="prose">${unsafeHTML(renderMarkdown(log.notes))}</div>` : null}
                          ${tagNames.length > 0 ? html`<div class="meta-line"><span>${tagNames.join(' · ')}</span></div>` : null}
                        </article>
                      `;
                    })}
                  </div>
                `}
          `}

      <dialog id="firing-dialog" data-size="wide" aria-labelledby="firing-dialog-title">
        <div class="dialog-header">
          <h2 id="firing-dialog-title">${this.editingId ? 'Edit Firing Log' : 'New Firing Log'}</h2>
          <button type="button" class="btn-ghost btn-icon" aria-label="Close firing dialog" @click=${() => this.dialogEl.close()}>
            ${icons.close(18)}
          </button>
        </div>

        <form @submit=${this.handleSubmit} style="display:flex; flex-direction:column; min-height:0; flex:1;">
          <div class="dialog-body">
            ${this.errorMsg ? html`<div class="notice notice-danger" role="alert">${this.errorMsg}</div>` : null}

            <div class="field-row">
              <div class="field">
                <label for="fire-title">Firing title / batch</label>
                <input
                  id="fire-title"
                  type="text"
                  required
                  .value=${this.titleValue}
                  @input=${(e: Event) => (this.titleValue = (e.target as HTMLInputElement).value)}
                  placeholder="e.g., Glaze Run #18 — Slow Cool"
                />
              </div>
              <div class="field">
                <label for="fire-kiln">Kiln name (optional)</label>
                <input
                  id="fire-kiln"
                  type="text"
                  .value=${this.kilnName}
                  @input=${(e: Event) => (this.kilnName = (e.target as HTMLInputElement).value)}
                  placeholder="e.g., Skutt KM-1027"
                />
              </div>
            </div>

            <div class="field-row">
              <div class="field">
                <label for="fire-type">Firing type</label>
                <select
                  id="fire-type"
                  .value=${this.firingType}
                  @change=${(e: Event) => (this.firingType = (e.target as HTMLSelectElement).value as FiringType)}
                >
                  ${FIRING_TYPES.map((t) => html`<option value=${t}>${t}</option>`)}
                </select>
              </div>
              <div class="field">
                <label for="fire-atmo">Atmosphere</label>
                <select
                  id="fire-atmo"
                  .value=${this.atmosphere}
                  @change=${(e: Event) => (this.atmosphere = (e.target as HTMLSelectElement).value as Atmosphere)}
                >
                  ${ATMOSPHERES.map((a) => html`<option value=${a}>${a}</option>`)}
                </select>
              </div>
              <div class="field">
                <label for="fire-date">Date & time</label>
                <input
                  id="fire-date"
                  type="datetime-local"
                  required
                  .value=${this.firedLocal}
                  @input=${(e: Event) => (this.firedLocal = (e.target as HTMLInputElement).value)}
                />
              </div>
            </div>

            <div class="field-row">
              <div class="field">
                <label for="fire-temp">Top temperature</label>
                <div style="display:flex; gap:0.4rem;">
                  <input
                    id="fire-temp"
                    type="number"
                    step="1"
                    class="mono"
                    .value=${this.topTemp}
                    @input=${(e: Event) => (this.topTemp = (e.target as HTMLInputElement).value)}
                    placeholder=${this.tempUnit === 'C' ? '1222' : '2232'}
                  />
                  <select
                    aria-label="Temperature unit"
                    style="width:74px; flex:0 0 74px;"
                    .value=${this.tempUnit}
                    @change=${(e: Event) => (this.tempUnit = (e.target as HTMLSelectElement).value as TempUnit)}
                  >
                    <option value="C">°C</option>
                    <option value="F">°F</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label for="fire-cone">Cone number</label>
                <input
                  id="fire-cone"
                  type="text"
                  list="fire-cone-list"
                  class="mono"
                  .value=${this.coneNumber}
                  @input=${(e: Event) => (this.coneNumber = (e.target as HTMLInputElement).value)}
                />
                <datalist id="fire-cone-list">
                  ${CONE_NUMBER_SUGGESTIONS.map((c) => html`<option value=${c}></option>`)}
                </datalist>
              </div>
              <div class="field">
                <label for="fire-state">Cone state</label>
                <select
                  id="fire-state"
                  .value=${this.coneState}
                  @change=${(e: Event) => (this.coneState = (e.target as HTMLSelectElement).value as ConeState)}
                >
                  ${CONE_STATES.map((s) => html`<option value=${s}>${s}</option>`)}
                </select>
              </div>
              <div class="field">
                <label for="fire-dur">Duration (hours)</label>
                <input
                  id="fire-dur"
                  type="number"
                  step="0.5"
                  min="0"
                  class="mono"
                  .value=${this.durationHours}
                  @input=${(e: Event) => (this.durationHours = (e.target as HTMLInputElement).value)}
                  placeholder="9.5"
                />
              </div>
            </div>

            <np-photo-strip
              editable
              label="Witness cone & kiln photos"
              defaultAlt=${this.titleValue || 'Kiln firing photo'}
              .mediaIds=${this.mediaIds}
              @media-change=${(e: CustomEvent<string[]>) => (this.mediaIds = e.detail)}
            ></np-photo-strip>

            <np-markdown-editor
              inputId="fire-notes"
              label="Schedule & observations"
              .value=${this.notes}
              @value-change=${(e: CustomEvent<string>) => (this.notes = e.detail)}
              placeholder="Ramp segments, hold times, vent settings, shelf pack notes, or anomalies..."
            ></np-markdown-editor>

            <np-tag-selector
              .tags=${this.tags}
              .selectedIds=${this.tagIds}
              @selection-change=${(e: CustomEvent<string[]>) => (this.tagIds = e.detail)}
            ></np-tag-selector>
          </div>

          <div class="dialog-footer">
            <button type="button" class="btn-secondary" @click=${() => this.dialogEl.close()}>Cancel</button>
            <button type="submit" class="btn-primary" ?disabled=${this.saving}>
              ${this.saving ? 'Saving...' : this.editingId ? 'Save Changes' : 'Add Firing Log'}
            </button>
          </div>
        </form>
      </dialog>

      <np-confirm-dialog></np-confirm-dialog>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-firings-view': NpFiringsView;
  }
}
