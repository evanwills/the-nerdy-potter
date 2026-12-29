import {LitElement, html} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {saveProject} from '../db/database.ts';
import {sharedStyles} from '../styles/shared.ts';
import {
  CLAY_TYPE_SUGGESTIONS,
  PROJECT_STAGES,
  type Project,
  type ProjectStage,
  type Tag,
} from '../types/models.ts';
import {generateId, nowIso, parseCommaList} from '../utils/format.ts';
import {icons} from '../utils/icons.ts';
import './np-markdown-editor.ts';
import './np-tag-selector.ts';

@customElement('np-project-dialog')
export class NpProjectDialog extends LitElement {
  static styles = [sharedStyles];

  @property({type: Array}) tags: Tag[] = [];

  @query('dialog') private dialogEl!: HTMLDialogElement;

  @state() private editingId: string | null = null;
  @state() private createdAt = '';
  @state() private coverMediaId: string | undefined;
  @state() private titleValue = '';
  @state() private stage: ProjectStage = 'Planning';
  @state() private clayTypesText = '';
  @state() private claysUsedText = '';
  @state() private selectedTagIds: string[] = [];
  @state() private notes = '';
  @state() private errorMsg = '';
  @state() private saving = false;

  private resolver?: (project: Project | null) => void;

  public open(project?: Project): Promise<Project | null> {
    this.errorMsg = '';
    this.saving = false;
    if (project) {
      this.editingId = project.id;
      this.createdAt = project.createdAt;
      this.coverMediaId = project.coverMediaId;
      this.titleValue = project.title;
      this.stage = project.stage || 'Planning';
      this.clayTypesText = project.clayTypes.join(', ');
      this.claysUsedText = project.claysUsed.join(', ');
      this.selectedTagIds = [...project.tagIds];
      this.notes = project.notes;
    } else {
      this.editingId = null;
      this.createdAt = nowIso();
      this.coverMediaId = undefined;
      this.titleValue = '';
      this.stage = 'Planning';
      this.clayTypesText = '';
      this.claysUsedText = '';
      this.selectedTagIds = [];
      this.notes = '';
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

  private close(result: Project | null) {
    if (this.dialogEl?.open) {
      this.dialogEl.close();
    }
    const r = this.resolver;
    this.resolver = undefined;
    r?.(result);
  }

  private async handleSubmit(e: Event) {
    e.preventDefault();
    const title = this.titleValue.trim();
    if (!title) {
      this.errorMsg = 'Please enter a project title.';
      return;
    }
    this.saving = true;
    this.errorMsg = '';
    try {
      const ts = nowIso();
      const project: Project = {
        id: this.editingId || generateId('proj'),
        title,
        stage: this.stage,
        clayTypes: parseCommaList(this.clayTypesText),
        claysUsed: parseCommaList(this.claysUsedText),
        tagIds: [...this.selectedTagIds],
        notes: this.notes,
        coverMediaId: this.coverMediaId,
        createdAt: this.createdAt || ts,
        updatedAt: ts,
      };
      const saved = await saveProject(project);
      this.close(saved);
    } catch {
      this.errorMsg = 'Failed to save project locally. Please try again.';
    } finally {
      this.saving = false;
    }
  }

  render() {
    return html`
      <dialog
        data-size="wide"
        aria-labelledby="proj-dialog-title"
        @cancel=${(e: Event) => {
          e.preventDefault();
          this.close(null);
        }}
      >
        <div class="dialog-header">
          <h2 id="proj-dialog-title">${this.editingId ? 'Edit Project' : 'New Project'}</h2>
          <button
            type="button"
            class="btn-ghost btn-icon"
            aria-label="Close project dialog"
            @click=${() => this.close(null)}
          >
            ${icons.close(18)}
          </button>
        </div>

        <form @submit=${this.handleSubmit} style="display:flex; flex-direction:column; min-height:0; flex:1;">
          <div class="dialog-body">
            ${this.errorMsg ? html`<div class="notice notice-danger" role="alert">${this.errorMsg}</div>` : null}

            <div class="field-row">
              <div class="field">
                <label for="proj-title">Project title</label>
                <input
                  id="proj-title"
                  type="text"
                  required
                  .value=${this.titleValue}
                  @input=${(e: Event) => (this.titleValue = (e.target as HTMLInputElement).value)}
                  placeholder="e.g., Fluted Ramen Bowls — Autumn Batch"
                />
              </div>
              <div class="field" style="max-width: 220px;">
                <label for="proj-stage">Stage</label>
                <select
                  id="proj-stage"
                  .value=${this.stage}
                  @change=${(e: Event) =>
                    (this.stage = (e.target as HTMLSelectElement).value as ProjectStage)}
                >
                  ${PROJECT_STAGES.map((stage) => html`<option value=${stage}>${stage}</option>`)}
                </select>
              </div>
            </div>

            <div class="field-row">
              <div class="field">
                <label for="proj-clay-types">Clay type(s)</label>
                <input
                  id="proj-clay-types"
                  type="text"
                  list="clay-type-options"
                  .value=${this.clayTypesText}
                  @input=${(e: Event) => (this.clayTypesText = (e.target as HTMLInputElement).value)}
                  placeholder="e.g., Stoneware, Porcelain"
                />
                <datalist id="clay-type-options">
                  ${CLAY_TYPE_SUGGESTIONS.map((s) => html`<option value=${s}></option>`)}
                </datalist>
                <span class="field-hint">Separate multiple clay types with commas.</span>
              </div>

              <div class="field">
                <label for="proj-clays-used">Clay(s) used</label>
                <input
                  id="proj-clays-used"
                  type="text"
                  .value=${this.claysUsedText}
                  @input=${(e: Event) => (this.claysUsedText = (e.target as HTMLInputElement).value)}
                  placeholder="e.g., Laguna B-Mix 5, Kean's Feeney"
                />
                <span class="field-hint">Specific brands, batches, or reclaimed blends.</span>
              </div>
            </div>

            <np-tag-selector
              .tags=${this.tags}
              .selectedIds=${this.selectedTagIds}
              @selection-change=${(e: CustomEvent<string[]>) => (this.selectedTagIds = e.detail)}
            ></np-tag-selector>

            <np-markdown-editor
              inputId="proj-notes"
              label="Project notes"
              .value=${this.notes}
              @value-change=${(e: CustomEvent<string>) => (this.notes = e.detail)}
              placeholder="Dimensions, shrinkage targets, client specs, or studio plan..."
            ></np-markdown-editor>
          </div>

          <div class="dialog-footer">
            <button type="button" class="btn-secondary" @click=${() => this.close(null)}>
              Cancel
            </button>
            <button type="submit" class="btn-primary" ?disabled=${this.saving}>
              ${this.saving ? 'Saving...' : this.editingId ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </dialog>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-project-dialog': NpProjectDialog;
  }
}
