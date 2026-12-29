import {LitElement, css, html} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {saveJournalEntry} from '../db/database.ts';
import {sharedStyles} from '../styles/shared.ts';
import {
  CONE_NUMBER_SUGGESTIONS,
  CONE_STATES,
  FIRING_TYPES,
  getProjectStageIndex,
  PROJECT_STAGES,
  type ConeState,
  type FiringType,
  type JournalEntry,
  type JournalEntryKind,
  type KilnPosition,
  type ProjectStage,
  type Tag,
  type TempUnit,
} from '../types/models.ts';
import {
  clampInt,
  fromLocalDateTimeInput,
  generateId,
  nowIso,
  toLocalDateTimeInput,
} from '../utils/format.ts';
import {icons} from '../utils/icons.ts';
import './np-kiln-picker.ts';
import './np-markdown-editor.ts';
import './np-photo-strip.ts';
import './np-tag-selector.ts';

export interface EntryOpenOptions {
  projectId: string;
  projectStage?: ProjectStage;
  entry?: JournalEntry;
  defaultKind?: JournalEntryKind;
  defaultIndex?: number;
}

@customElement('np-entry-dialog')
export class NpEntryDialog extends LitElement {
  static styles = [
    sharedStyles,
    css`
      .kind-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
      }
      .kind-section {
        padding: 1rem;
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        background: var(--bg-canvas);
        display: flex;
        flex-direction: column;
        gap: 0.9rem;
      }
      .kind-section-title {
        font-family: var(--font-display);
        font-size: 1rem;
        font-weight: 600;
        margin: 0;
      }
    `,
  ];

  @property({type: Array}) tags: Tag[] = [];

  @query('dialog') private dialogEl!: HTMLDialogElement;

  @state() private projectId = '';
  @state() private editingId: string | null = null;
  @state() private createdAt = '';
  @state() private kind: JournalEntryKind = 'note';
  @state() private entryStage: ProjectStage = 'Planning';
  @state() private projectStage: ProjectStage = 'Planning';
  @state() private projectStageTouched = false;
  @state() private titleValue = '';
  @state() private occurredLocal = '';
  @state() private indexValue = '10';
  @state() private tagIds: string[] = [];
  @state() private notes = '';
  @state() private mediaIds: string[] = [];

  // Source / Inspiration
  @state() private sourceUrl = '';
  @state() private websiteUrl = '';

  // Glaze / Slip
  @state() private layerNumber = '1';
  @state() private glazeName = '';

  // Firing
  @state() private firingType: FiringType = 'Glaze';
  @state() private topTemp = '';
  @state() private tempUnit: TempUnit = 'C';
  @state() private coneNumber = '6';
  @state() private coneState: ConeState = 'Bent';
  @state() private kilnPosition: KilnPosition = {x: 50, y: 50, z: 50};

  @state() private errorMsg = '';
  @state() private saving = false;

  private initialProjectStage: ProjectStage = 'Planning';
  private resolver?: (entry: JournalEntry | null) => void;

  public open(options: EntryOpenOptions): Promise<JournalEntry | null> {
    this.projectId = options.projectId;
    this.errorMsg = '';
    this.saving = false;
    this.initialProjectStage = options.projectStage || 'Planning';
    this.projectStage = this.initialProjectStage;
    this.projectStageTouched = false;

    const e = options.entry;
    if (e) {
      this.editingId = e.id;
      this.createdAt = e.createdAt;
      this.kind = e.kind;
      this.entryStage = e.stage || this.initialProjectStage;
      this.titleValue = e.title || '';
      this.occurredLocal = toLocalDateTimeInput(e.occurredAt);
      this.indexValue = String(e.index);
      this.tagIds = [...e.tagIds];
      this.notes = e.notes;
      this.mediaIds = [...e.mediaIds];
      this.sourceUrl = e.sourceUrl || '';
      this.websiteUrl = e.websiteUrl || '';
      this.layerNumber = e.layerNumber !== undefined ? String(e.layerNumber) : '1';
      this.glazeName = e.glazeName || '';
      this.firingType = e.firingType || 'Glaze';
      this.topTemp = e.topTemp !== undefined ? String(e.topTemp) : '';
      this.tempUnit = e.tempUnit || 'C';
      this.coneNumber = e.coneNumber || '6';
      this.coneState = e.coneState || 'Bent';
      this.kilnPosition = e.kilnPosition ? {...e.kilnPosition} : {x: 50, y: 50, z: 50};
    } else {
      this.editingId = null;
      this.createdAt = nowIso();
      this.kind = options.defaultKind || 'note';
      this.entryStage = this.initialProjectStage;
      this.titleValue = '';
      this.occurredLocal = toLocalDateTimeInput();
      this.indexValue = String(options.defaultIndex ?? 10);
      this.tagIds = [];
      this.notes = '';
      this.mediaIds = [];
      this.sourceUrl = '';
      this.websiteUrl = '';
      this.layerNumber = '1';
      this.glazeName = '';
      this.firingType = 'Glaze';
      this.topTemp = '';
      this.tempUnit = 'C';
      this.coneNumber = '6';
      this.coneState = 'Bent';
      this.kilnPosition = {x: 50, y: 50, z: 50};
    }

    this.updateComplete.then(() => {
      if (!this.dialogEl.open) {
        this.dialogEl.showModal();
      }
    });

    return new Promise((resolve) => {
      this.resolver = resolve;
    });
  }

  private close(result: JournalEntry | null) {
    if (this.dialogEl?.open) {
      this.dialogEl.close();
    }
    const r = this.resolver;
    this.resolver = undefined;
    r?.(result);
  }

  private handleEntryStageChange(nextStage: ProjectStage) {
    this.entryStage = nextStage;
    if (!this.editingId && !this.projectStageTouched) {
      this.projectStage =
        getProjectStageIndex(nextStage) > getProjectStageIndex(this.initialProjectStage)
          ? nextStage
          : this.initialProjectStage;
    }
  }

  private handleProjectStageChange(nextStage: ProjectStage) {
    this.projectStage = nextStage;
    this.projectStageTouched = true;
  }

  private async handleSubmit(e: Event) {
    e.preventDefault();
    const parsedIndex = Number(this.indexValue);
    if (!Number.isFinite(parsedIndex)) {
      this.errorMsg = 'Index must be a valid number (for example 10, 15, or 20.5).';
      return;
    }

    if (this.kind === 'glaze' && !this.glazeName.trim()) {
      this.errorMsg = 'Enter the glaze or slip name for this entry.';
      return;
    }

    const tempNum = this.topTemp.trim() ? Number(this.topTemp) : undefined;
    if (this.kind === 'firing' && this.topTemp.trim() && !Number.isFinite(tempNum)) {
      this.errorMsg = 'Top temperature must be a valid number.';
      return;
    }

    this.saving = true;
    this.errorMsg = '';
    try {
      const ts = nowIso();
      const entry: JournalEntry = {
        id: this.editingId || generateId('entry'),
        projectId: this.projectId,
        kind: this.kind,
        stage: this.entryStage,
        occurredAt: fromLocalDateTimeInput(this.occurredLocal),
        index: parsedIndex,
        title: this.titleValue.trim() || undefined,
        tagIds: [...this.tagIds],
        notes: this.notes,
        mediaIds: [...this.mediaIds],
        createdAt: this.createdAt || ts,
        updatedAt: ts,
      };

      if (this.kind === 'source') {
        entry.sourceUrl = this.sourceUrl.trim() || undefined;
        entry.websiteUrl = this.websiteUrl.trim() || undefined;
      } else if (this.kind === 'glaze') {
        entry.layerNumber = Math.max(1, Math.round(Number(this.layerNumber) || 1));
        entry.glazeName = this.glazeName.trim();
      } else if (this.kind === 'firing') {
        entry.firingType = this.firingType;
        entry.topTemp = tempNum;
        entry.tempUnit = this.tempUnit;
        entry.coneNumber = this.coneNumber.trim();
        entry.coneState = this.coneState;
        entry.kilnPosition = {
          x: clampInt(this.kilnPosition.x, 0, 100),
          y: clampInt(this.kilnPosition.y, 0, 100),
          z: clampInt(this.kilnPosition.z, 0, 100),
        };
      }

      const shouldSetProjectStage =
        this.projectStageTouched || this.projectStage !== this.initialProjectStage;
      const saved = await saveJournalEntry(
        entry,
        shouldSetProjectStage ? {projectStage: this.projectStage} : undefined,
      );
      this.close(saved);
    } catch {
      this.errorMsg = 'Could not save journal entry. Please try again.';
    } finally {
      this.saving = false;
    }
  }

  private renderKindFields() {
    if (this.kind === 'source') {
      return html`
        <div class="kind-section">
          <h3 class="kind-section-title">Source / Inspiration details</h3>
          <p class="muted small">Attach reference image(s) below and optionally link back to the original image or website.</p>
          <div class="field-row">
            <div class="field">
              <label for="entry-source-url">Source URL (optional)</label>
              <input
                id="entry-source-url"
                type="url"
                .value=${this.sourceUrl}
                @input=${(e: Event) => (this.sourceUrl = (e.target as HTMLInputElement).value)}
                placeholder="https://example.com/reference-image.jpg"
              />
            </div>
            <div class="field">
              <label for="entry-website-url">Website URL (optional)</label>
              <input
                id="entry-website-url"
                type="url"
                .value=${this.websiteUrl}
                @input=${(e: Event) => (this.websiteUrl = (e.target as HTMLInputElement).value)}
                placeholder="https://example.com/artist-page"
              />
            </div>
          </div>
        </div>
      `;
    }

    if (this.kind === 'glaze') {
      return html`
        <div class="kind-section">
          <h3 class="kind-section-title">Glaze / Slip application</h3>
          <div class="field-row">
            <div class="field">
              <label for="entry-layer">Layer number</label>
              <input
                id="entry-layer"
                type="number"
                min="1"
                step="1"
                class="mono"
                .value=${this.layerNumber}
                @input=${(e: Event) => (this.layerNumber = (e.target as HTMLInputElement).value)}
              />
            </div>
            <div class="field">
              <label for="entry-glaze-name">Glaze or slip name</label>
              <input
                id="entry-glaze-name"
                type="text"
                required
                .value=${this.glazeName}
                @input=${(e: Event) => (this.glazeName = (e.target as HTMLInputElement).value)}
                placeholder="e.g., Iron Tenmoku, White Slip"
              />
            </div>
          </div>
        </div>
      `;
    }

    if (this.kind === 'firing') {
      return html`
        <div class="kind-section">
          <h3 class="kind-section-title">Firing details & kiln position</h3>
          <div class="field-row">
            <div class="field">
              <label for="entry-firing-type">Firing type</label>
              <select
                id="entry-firing-type"
                .value=${this.firingType}
                @change=${(e: Event) => (this.firingType = (e.target as HTMLSelectElement).value as FiringType)}
              >
                ${FIRING_TYPES.map((t) => html`<option value=${t}>${t}</option>`)}
              </select>
            </div>
            <div class="field">
              <label for="entry-top-temp">Top temperature</label>
              <div style="display:flex; gap:0.4rem;">
                <input
                  id="entry-top-temp"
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
          </div>

          <div class="field-row">
            <div class="field">
              <label for="entry-cone-num">Cone number</label>
              <input
                id="entry-cone-num"
                type="text"
                list="cone-list"
                class="mono"
                .value=${this.coneNumber}
                @input=${(e: Event) => (this.coneNumber = (e.target as HTMLInputElement).value)}
                placeholder="e.g., 6 or 04"
              />
              <datalist id="cone-list">
                ${CONE_NUMBER_SUGGESTIONS.map((c) => html`<option value=${c}></option>`)}
              </datalist>
            </div>
            <div class="field">
              <label for="entry-cone-state">Cone state</label>
              <select
                id="entry-cone-state"
                .value=${this.coneState}
                @change=${(e: Event) => (this.coneState = (e.target as HTMLSelectElement).value as ConeState)}
              >
                ${CONE_STATES.map((s) => html`<option value=${s}>${s}</option>`)}
              </select>
            </div>
          </div>

          <np-kiln-picker
            .value=${this.kilnPosition}
            @position-change=${(e: CustomEvent<KilnPosition>) => (this.kilnPosition = e.detail)}
          ></np-kiln-picker>
        </div>
      `;
    }

    return null;
  }

  render() {
    const kinds: {value: JournalEntryKind; label: string}[] = [
      {value: 'note', label: 'General Note'},
      {value: 'source', label: 'Source / Inspiration'},
      {value: 'glaze', label: 'Glaze / Slip'},
      {value: 'firing', label: 'Firing'},
    ];

    return html`
      <dialog
        data-size="wide"
        aria-labelledby="entry-dialog-title"
        @cancel=${(e: Event) => {
          e.preventDefault();
          this.close(null);
        }}
      >
        <div class="dialog-header">
          <h2 id="entry-dialog-title">${this.editingId ? 'Edit Journal Entry' : 'New Journal Entry'}</h2>
          <button
            type="button"
            class="btn-ghost btn-icon"
            aria-label="Close entry dialog"
            @click=${() => this.close(null)}
          >
            ${icons.close(18)}
          </button>
        </div>

        <form @submit=${this.handleSubmit} style="display:flex; flex-direction:column; min-height:0; flex:1;">
          <div class="dialog-body">
            ${this.errorMsg ? html`<div class="notice notice-danger" role="alert">${this.errorMsg}</div>` : null}

            <div class="field">
              <label>Entry type</label>
              <div class="kind-bar" role="group" aria-label="Journal entry type">
                ${kinds.map(
                  (k) => html`
                    <button
                      type="button"
                      class="filter-toggle"
                      aria-pressed=${this.kind === k.value ? 'true' : 'false'}
                      @click=${() => (this.kind = k.value)}
                    >
                      ${k.label}
                    </button>
                  `,
                )}
              </div>
            </div>

            <div class="field-row">
              <div class="field">
                <label for="entry-title">Heading (optional)</label>
                <input
                  id="entry-title"
                  type="text"
                  .value=${this.titleValue}
                  @input=${(e: Event) => (this.titleValue = (e.target as HTMLInputElement).value)}
                  placeholder="e.g., Trimmed foot ring"
                />
              </div>
              <div class="field">
                <label for="entry-datetime">Date & time</label>
                <input
                  id="entry-datetime"
                  type="datetime-local"
                  required
                  .value=${this.occurredLocal}
                  @input=${(e: Event) => (this.occurredLocal = (e.target as HTMLInputElement).value)}
                />
              </div>
              <div class="field" style="max-width: 170px;">
                <label for="entry-index">History index</label>
                <input
                  id="entry-index"
                  type="number"
                  step="any"
                  required
                  class="mono"
                  .value=${this.indexValue}
                  @input=${(e: Event) => (this.indexValue = (e.target as HTMLInputElement).value)}
                />
                <span class="field-hint">Lower numbers appear first (e.g. 15 fits between 10 and 20).</span>
              </div>
            </div>

            <div class="field-row">
              <div class="field">
                <label for="entry-stage">Entry stage</label>
                <select
                  id="entry-stage"
                  .value=${this.entryStage}
                  @change=${(e: Event) =>
                    this.handleEntryStageChange((e.target as HTMLSelectElement).value as ProjectStage)}
                >
                  ${PROJECT_STAGES.map((stage) => html`<option value=${stage}>${stage}</option>`)}
                </select>
              </div>
              <div class="field">
                <label for="entry-project-stage">Project stage</label>
                <select
                  id="entry-project-stage"
                  .value=${this.projectStage}
                  @change=${(e: Event) =>
                    this.handleProjectStageChange((e.target as HTMLSelectElement).value as ProjectStage)}
                >
                  ${PROJECT_STAGES.map((stage) => html`<option value=${stage}>${stage}</option>`)}
                </select>
                <span class="field-hint">
                  ${this.editingId
                    ? 'Update the overall project stage from this entry if needed.'
                    : 'Automatically advances if the new entry stage is further along than the current project stage.'}
                </span>
              </div>
            </div>

            ${this.renderKindFields()}

            <np-photo-strip
              editable
              label="Photos"
              defaultAlt=${this.titleValue || `${this.kind} journal entry photo`}
              .mediaIds=${this.mediaIds}
              @media-change=${(e: CustomEvent<string[]>) => (this.mediaIds = e.detail)}
            ></np-photo-strip>

            <np-markdown-editor
              inputId="entry-notes"
              label="Notes"
              .value=${this.notes}
              @value-change=${(e: CustomEvent<string>) => (this.notes = e.detail)}
              placeholder="Document measurements, timing, technique, or glaze observations..."
            ></np-markdown-editor>

            <np-tag-selector
              .tags=${this.tags}
              .selectedIds=${this.tagIds}
              @selection-change=${(e: CustomEvent<string[]>) => (this.tagIds = e.detail)}
            ></np-tag-selector>
          </div>

          <div class="dialog-footer">
            <button type="button" class="btn-secondary" @click=${() => this.close(null)}>
              Cancel
            </button>
            <button type="submit" class="btn-primary" ?disabled=${this.saving}>
              ${this.saving ? 'Saving...' : this.editingId ? 'Save Entry' : 'Add Entry'}
            </button>
          </div>
        </form>
      </dialog>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-entry-dialog': NpEntryDialog;
  }
}
