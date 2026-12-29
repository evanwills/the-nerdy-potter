import {LitElement, css, html} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {unsafeHTML} from 'lit/directives/unsafe-html.js';
import {
  createDefaultTestRecipe,
  deleteTestLog,
  normalizeRecipeIngredients,
  saveTestLog,
} from '../db/database.ts';
import {sharedStyles} from '../styles/shared.ts';
import {
  CERAMIC_MATERIAL_SUGGESTIONS,
  CONE_NUMBER_SUGGESTIONS,
  FIRING_TYPES,
  MASS_UNITS,
  TEST_MEDIA,
  type FiringType,
  type MassUnit,
  type RecipeIngredient,
  type Tag,
  type TestLog,
  type TestMedium,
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

function formatMass(value: number, unit: MassUnit): string {
  const rounded = Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, '');
  return `${rounded} ${unit}`;
}

@customElement('np-tests-view')
export class NpTestsView extends LitElement {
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
        margin-bottom: 0.85rem;
      }
      .toolbar input[type='search'] {
        flex: 1 1 240px;
      }
      .filter-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
        margin-bottom: 1.25rem;
      }
      .log-list {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }
      .recipe-card {
        padding: 1.3rem 1.45rem;
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }
      .recipe-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.65rem;
      }
      .recipe-head h3 {
        font-size: 1.2rem;
        margin-top: 0.2rem;
      }
      .recipe-body {
        display: grid;
        grid-template-columns: minmax(250px, 1fr) minmax(240px, 1.15fr);
        gap: 1.35rem;
        align-items: start;
      }
      .recipe-body.single-col {
        grid-template-columns: 1fr;
      }
      .section-heading {
        font-family: var(--font-display);
        font-size: 0.96rem;
        font-weight: 600;
        color: var(--text-primary);
        margin-bottom: 0.45rem;
      }
      .ingredients-wrap {
        border: 1px solid var(--border);
        border-radius: var(--radius-sm);
        background: var(--bg-canvas);
        overflow: hidden;
      }
      table.ingredients-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.89rem;
      }
      table.ingredients-table th,
      table.ingredients-table td {
        padding: 0.48rem 0.7rem;
        border-bottom: 1px solid var(--border);
        text-align: left;
      }
      table.ingredients-table th {
        font-size: 0.76rem;
        font-weight: 600;
        color: var(--text-muted);
        background: var(--bg-subtle);
      }
      table.ingredients-table th.num,
      table.ingredients-table td.num {
        text-align: right;
        font-family: var(--font-mono);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      table.ingredients-table tr.water-row td {
        background: var(--accent-subtle);
        font-weight: 600;
        color: var(--text-primary);
      }
      table.ingredients-table tr.total-row td {
        background: var(--bg-subtle);
        font-weight: 600;
        border-bottom: 0;
      }
      table.ingredients-table tr.subtotal-row td {
        color: var(--text-secondary);
        font-weight: 500;
      }
      .recipe-notes-col {
        display: flex;
        flex-direction: column;
        gap: 0.9rem;
      }
      /* Dialog Recipe Editor */
      .recipe-editor {
        padding: 1rem;
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        background: var(--bg-canvas);
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
      }
      .recipe-editor-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.6rem;
      }
      .recipe-editor-head h3 {
        font-size: 1.05rem;
      }
      .ingredient-list {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .ingredient-row {
        display: grid;
        grid-template-columns: minmax(150px, 1fr) 128px auto;
        gap: 0.5rem;
        align-items: center;
      }
      .ingredient-row.water-edit {
        padding-top: 0.65rem;
        margin-top: 0.25rem;
        border-top: 1px dashed var(--border-strong);
      }
      .water-label {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        min-height: 42px;
        padding: 0.5rem 0.75rem;
        border: 1px solid var(--border);
        border-radius: var(--radius-sm);
        background: var(--accent-subtle);
        color: var(--accent-text);
        font-weight: 600;
        font-size: 0.93rem;
      }
      .water-note {
        font-size: 0.76rem;
        font-weight: 500;
        color: var(--text-muted);
      }
      .mass-field {
        position: relative;
        display: flex;
        align-items: center;
      }
      .mass-field input {
        padding-right: 2.3rem;
        text-align: right;
      }
      .mass-unit-badge {
        position: absolute;
        right: 0.65rem;
        font-family: var(--font-mono);
        font-size: 0.8rem;
        color: var(--text-muted);
        pointer-events: none;
      }
      .row-actions {
        display: flex;
        align-items: center;
        gap: 0.15rem;
      }
      .row-actions .btn-icon {
        min-width: 34px;
        min-height: 34px;
        padding: 0.25rem;
      }
      .final-slot-tag {
        font-size: 0.76rem;
        color: var(--text-muted);
        white-space: nowrap;
        padding: 0 0.45rem;
        text-align: right;
      }
      .totals-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 1.25rem;
        padding: 0.65rem 0.85rem;
        background: var(--bg-surface);
        border: 1px solid var(--border);
        border-radius: var(--radius-sm);
        font-size: 0.86rem;
      }
      @media (max-width: 720px) {
        .recipe-body {
          grid-template-columns: 1fr;
        }
        .ingredient-row {
          grid-template-columns: 1fr 112px;
        }
        .ingredient-row .row-actions,
        .ingredient-row .final-slot-tag {
          grid-column: 1 / -1;
          justify-content: flex-end;
        }
        .recipe-card {
          padding: 1rem;
        }
      }
      @media (pointer: coarse), (max-width: 767px) {
        .row-actions .btn-icon {
          min-width: 44px;
          min-height: 44px;
        }
        .water-label {
          min-height: 44px;
        }
      }
    `,
  ];

  @property({type: Array}) testLogs: TestLog[] = [];
  @property({type: Array}) tags: Tag[] = [];

  @query('#test-dialog') private dialogEl!: HTMLDialogElement;
  @query('np-confirm-dialog') private confirmDialog!: NpConfirmDialog;

  @state() private search = '';
  @state() private mediumFilter: TestMedium | 'All' = 'All';

  // Form state
  @state() private editingId: string | null = null;
  @state() private createdAt = '';
  @state() private titleValue = '';
  @state() private medium: TestMedium = 'Glaze';
  @state() private coneTarget = '6';
  @state() private firingType: FiringType = 'Test Firing';
  @state() private testedLocal = '';
  @state() private massUnit: MassUnit = 'g';
  @state() private yieldLabel = '';
  @state() private dryIngredients: RecipeIngredient[] = [];
  @state() private waterMass = 0;
  @state() private waterId = '';
  @state() private methodNotes = '';
  @state() private tagIds: string[] = [];
  @state() private notes = '';
  @state() private mediaIds: string[] = [];
  @state() private errorMsg = '';
  @state() private saving = false;

  public openForm(log?: TestLog) {
    this.errorMsg = '';
    this.saving = false;
    if (log) {
      this.editingId = log.id;
      this.createdAt = log.createdAt;
      this.titleValue = log.title;
      this.medium = log.medium;
      this.coneTarget = log.coneTarget;
      this.firingType = log.firingType;
      this.testedLocal = toLocalDateTimeInput(log.testedAt);
      const normalized = normalizeRecipeIngredients(log.recipe?.ingredients);
      const water = normalized[normalized.length - 1];
      const dry = normalized.slice(0, -1);
      this.massUnit = log.recipe?.unit || 'g';
      this.yieldLabel = log.recipe?.yieldLabel || '';
      this.dryIngredients = dry.length > 0 ? dry.map((i) => ({...i})) : [{id: generateId('ing'), name: '', mass: 0}];
      this.waterMass = water.mass;
      this.waterId = water.id;
      this.methodNotes = log.recipe?.method || '';
      this.tagIds = [...log.tagIds];
      this.notes = log.notes;
      this.mediaIds = [...log.mediaIds];
    } else {
      const defaults = createDefaultTestRecipe();
      const water = defaults.ingredients[defaults.ingredients.length - 1];
      this.editingId = null;
      this.createdAt = nowIso();
      this.titleValue = '';
      this.medium = 'Glaze';
      this.coneTarget = '6';
      this.firingType = 'Test Firing';
      this.testedLocal = toLocalDateTimeInput();
      this.massUnit = defaults.unit;
      this.yieldLabel = defaults.yieldLabel || '';
      this.dryIngredients = defaults.ingredients.slice(0, -1);
      this.waterMass = water.mass;
      this.waterId = water.id;
      this.methodNotes = defaults.method || '';
      this.tagIds = [];
      this.notes = '';
      this.mediaIds = [];
    }
    this.updateComplete.then(() => {
      if (!this.dialogEl.open) this.dialogEl.showModal();
    });
  }

  private addIngredient() {
    this.dryIngredients = [
      ...this.dryIngredients,
      {id: generateId('ing'), name: '', mass: 0},
    ];
  }

  private updateIngredient(index: number, patch: Partial<RecipeIngredient>) {
    this.dryIngredients = this.dryIngredients.map((item, i) =>
      i === index ? {...item, ...patch} : item,
    );
  }

  private moveIngredient(index: number, direction: 'up' | 'down') {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= this.dryIngredients.length) return;
    const next = [...this.dryIngredients];
    [next[index], next[target]] = [next[target], next[index]];
    this.dryIngredients = next;
  }

  private removeIngredient(index: number) {
    this.dryIngredients = this.dryIngredients.filter((_, i) => i !== index);
  }

  private async handleSubmit(e: Event) {
    e.preventDefault();
    if (!this.titleValue.trim()) {
      this.errorMsg = 'Enter a recipe name or test code.';
      return;
    }

    const cleanedDry = this.dryIngredients
      .filter((i) => i.name.trim() !== '')
      .map((i) => ({
        id: i.id || generateId('ing'),
        name: i.name.trim(),
        mass: Math.max(0, Number.isFinite(Number(i.mass)) ? Number(i.mass) : 0),
      }));

    if (cleanedDry.some((i) => i.name.toLowerCase() === 'water')) {
      this.errorMsg = 'Water is automatically kept as the final ingredient. Enter its mass in the final Water row.';
      return;
    }

    const combinedIngredients: RecipeIngredient[] = normalizeRecipeIngredients([
      ...cleanedDry,
      {
        id: this.waterId || generateId('ing-water'),
        name: 'Water',
        mass: Math.max(0, Number.isFinite(Number(this.waterMass)) ? Number(this.waterMass) : 0),
        isWater: true,
      },
    ]);

    this.saving = true;
    this.errorMsg = '';
    try {
      const ts = nowIso();
      const record: TestLog = {
        id: this.editingId || generateId('test'),
        title: this.titleValue.trim(),
        medium: this.medium,
        coneTarget: this.coneTarget.trim(),
        firingType: this.firingType,
        recipe: {
          unit: this.massUnit,
          yieldLabel: this.yieldLabel.trim() || undefined,
          ingredients: combinedIngredients,
          method: this.methodNotes,
        },
        tagIds: [...this.tagIds],
        notes: this.notes,
        mediaIds: [...this.mediaIds],
        testedAt: fromLocalDateTimeInput(this.testedLocal),
        createdAt: this.createdAt || ts,
        updatedAt: ts,
      };
      await saveTestLog(record);
      this.dialogEl.close();
      this.dispatchEvent(
        new CustomEvent('data-changed', {detail: 'Test recipe saved.', bubbles: true, composed: true}),
      );
    } catch {
      this.errorMsg = 'Could not save test recipe.';
    } finally {
      this.saving = false;
    }
  }

  private async handleDelete(log: TestLog) {
    const ok = await this.confirmDialog.ask({
      title: 'Delete test recipe?',
      message: `Remove "${log.title}" and any photos attached to it from your local notebook?`,
      confirmLabel: 'Delete Recipe',
      danger: true,
    });
    if (!ok) return;
    await deleteTestLog(log.id);
    this.dispatchEvent(
      new CustomEvent('data-changed', {detail: 'Test recipe deleted.', bubbles: true, composed: true}),
    );
  }

  private renderRecipeTable(log: TestLog) {
    const unit = log.recipe?.unit || 'g';
    const ingredients = normalizeRecipeIngredients(log.recipe?.ingredients);
    const water = ingredients[ingredients.length - 1];
    const dry = ingredients.slice(0, -1);
    const dryTotal = dry.reduce((sum, item) => sum + item.mass, 0);
    const wetTotal = dryTotal + water.mass;

    return html`
      <div>
        <div class="section-heading">
          Ingredients (by mass${log.recipe?.yieldLabel ? ` · ${log.recipe.yieldLabel}` : ''})
        </div>
        <div class="ingredients-wrap">
          <table class="ingredients-table" aria-label=${`Ingredients for ${log.title}`}>
            <thead>
              <tr>
                <th>Material</th>
                <th class="num">Mass</th>
                <th class="num">% (dry basis)</th>
              </tr>
            </thead>
            <tbody>
              ${dry.length === 0
                ? html`
                    <tr>
                      <td colspan="3" class="muted small">No dry materials listed yet.</td>
                    </tr>
                  `
                : dry.map(
                    (item) => html`
                      <tr>
                        <td>${item.name || 'Unnamed material'}</td>
                        <td class="num">${formatMass(item.mass, unit)}</td>
                        <td class="num">
                          ${dryTotal > 0 ? `${((item.mass / dryTotal) * 100).toFixed(1)}%` : '—'}
                        </td>
                      </tr>
                    `,
                  )}
              ${dry.length > 0
                ? html`
                    <tr class="subtotal-row">
                      <td>Dry materials subtotal</td>
                      <td class="num">${formatMass(dryTotal, unit)}</td>
                      <td class="num">${dryTotal > 0 ? '100.0%' : '—'}</td>
                    </tr>
                  `
                : null}
              <tr class="water-row">
                <td>Water <span class="muted small" style="font-weight:400;">(final ingredient)</span></td>
                <td class="num">${formatMass(water.mass, unit)}</td>
                <td class="num">
                  ${dryTotal > 0 ? `${((water.mass / dryTotal) * 100).toFixed(1)}%` : '—'}
                </td>
              </tr>
              <tr class="total-row">
                <td>Total wet mass</td>
                <td class="num">${formatMass(wetTotal, unit)}</td>
                <td class="num">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  render() {
    const tagMap = new Map(this.tags.map((t) => [t.id, t]));
    const q = this.search.trim().toLowerCase();
    const filtered = this.testLogs.filter((log) => {
      if (this.mediumFilter !== 'All' && log.medium !== this.mediumFilter) return false;
      if (!q) return true;
      const ingredientNames = (log.recipe?.ingredients || []).map((i) => i.name);
      const hay = [
        log.title,
        log.medium,
        log.coneTarget,
        log.recipe?.yieldLabel || '',
        log.recipe?.method || '',
        log.notes,
        ...ingredientNames,
        ...log.tagIds.map((id) => tagMap.get(id)?.name || ''),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    const dryTotalEdit = this.dryIngredients.reduce(
      (sum, item) => sum + (Number.isFinite(Number(item.mass)) ? Math.max(0, Number(item.mass)) : 0),
      0,
    );
    const waterMassEdit = Number.isFinite(Number(this.waterMass)) ? Math.max(0, Number(this.waterMass)) : 0;
    const wetTotalEdit = dryTotalEdit + waterMassEdit;

    return html`
      ${this.testLogs.length === 0
        ? html`
            <div class="empty-state">
              <h2>Log your first material recipe test</h2>
              <p>
                Record glaze, clay, and slip tests like a cookbook recipe—every material measured by mass with Water always listed as the final ingredient.
              </p>
              <button type="button" class="btn-primary" @click=${() => this.openForm()}>
                ${icons.plus(17)} New Test Recipe
              </button>
            </div>
          `
        : html`
            <div class="toolbar">
              <input
                type="search"
                aria-label="Search test recipes"
                placeholder="Search recipe name, material, or notes..."
                .value=${this.search}
                @input=${(e: Event) => (this.search = (e.target as HTMLInputElement).value)}
              />
            </div>

            <div class="filter-bar" role="group" aria-label="Filter test recipes by medium">
              ${(['All', ...TEST_MEDIA] as const).map(
                (m) => html`
                  <button
                    type="button"
                    class="filter-toggle"
                    aria-pressed=${this.mediumFilter === m ? 'true' : 'false'}
                    @click=${() => (this.mediumFilter = m)}
                  >
                    ${m}
                  </button>
                `,
              )}
            </div>

            ${filtered.length === 0
              ? html`
                  <div class="empty-state">
                    <h3>No matching test recipes</h3>
                    <p>Adjust your search text or switch the medium filter back to All.</p>
                    <button
                      type="button"
                      class="btn-secondary"
                      @click=${() => {
                        this.search = '';
                        this.mediumFilter = 'All';
                      }}
                    >
                      Clear filters
                    </button>
                  </div>
                `
              : html`
                  <div class="log-list" role="list" aria-label="Material test recipes">
                    ${filtered.map((log) => {
                      const tagNames = log.tagIds.map((id) => tagMap.get(id)?.name).filter(Boolean);
                      const hasNotesCol = Boolean(log.recipe?.method?.trim() || log.notes?.trim());
                      return html`
                        <article class="surface recipe-card" role="listitem">
                          <div class="recipe-head">
                            <div>
                              <div class="meta-line">
                                <span>${log.medium}</span>
                                ${log.coneTarget
                                  ? html`<span class="meta-sep" aria-hidden="true">·</span><span class="mono">Δ${log.coneTarget}</span>`
                                  : null}
                                <span class="meta-sep" aria-hidden="true">·</span>
                                <span>${log.firingType}</span>
                                <span class="meta-sep" aria-hidden="true">·</span>
                                <span class="mono">${formatDateTime(log.testedAt)}</span>
                              </div>
                              <h3>${log.title}</h3>
                            </div>
                            <div style="display:flex; gap:0.25rem;">
                              <button
                                type="button"
                                class="btn-ghost btn-icon"
                                aria-label=${`Edit test recipe ${log.title}`}
                                @click=${() => this.openForm(log)}
                              >
                                ${icons.edit(16)}
                              </button>
                              <button
                                type="button"
                                class="btn-ghost btn-icon"
                                aria-label=${`Delete test recipe ${log.title}`}
                                @click=${() => this.handleDelete(log)}
                              >
                                ${icons.trash(16)}
                              </button>
                            </div>
                          </div>

                          <div class="recipe-body ${hasNotesCol ? '' : 'single-col'}">
                            ${this.renderRecipeTable(log)}

                            ${hasNotesCol
                              ? html`
                                  <div class="recipe-notes-col">
                                    ${log.recipe?.method?.trim()
                                      ? html`
                                          <div>
                                            <div class="section-heading">Method</div>
                                            <div class="prose">${unsafeHTML(renderMarkdown(log.recipe.method))}</div>
                                          </div>
                                        `
                                      : null}
                                    ${log.notes?.trim()
                                      ? html`
                                          <div>
                                            <div class="section-heading">Observations & Results</div>
                                            <div class="prose">${unsafeHTML(renderMarkdown(log.notes))}</div>
                                          </div>
                                        `
                                      : null}
                                  </div>
                                `
                              : null}
                          </div>

                          ${log.mediaIds?.length ? html`<np-photo-strip .mediaIds=${log.mediaIds}></np-photo-strip>` : null}
                          ${tagNames.length > 0 ? html`<div class="meta-line"><span>${tagNames.join(' · ')}</span></div>` : null}
                        </article>
                      `;
                    })}
                  </div>
                `}
          `}

      <dialog id="test-dialog" data-size="wide" aria-labelledby="test-dialog-title">
        <div class="dialog-header">
          <h2 id="test-dialog-title">${this.editingId ? 'Edit Test Recipe' : 'New Test Recipe'}</h2>
          <button type="button" class="btn-ghost btn-icon" aria-label="Close test dialog" @click=${() => this.dialogEl.close()}>
            ${icons.close(18)}
          </button>
        </div>

        <form @submit=${this.handleSubmit} style="display:flex; flex-direction:column; min-height:0; flex:1;">
          <div class="dialog-body">
            ${this.errorMsg ? html`<div class="notice notice-danger" role="alert">${this.errorMsg}</div>` : null}

            <div class="field-row">
              <div class="field">
                <label for="test-title">Recipe name or test code</label>
                <input
                  id="test-title"
                  type="text"
                  required
                  .value=${this.titleValue}
                  @input=${(e: Event) => (this.titleValue = (e.target as HTMLInputElement).value)}
                  placeholder="e.g., GT-014 Cobalt Satin 1.5%"
                />
              </div>
              <div class="field">
                <label for="test-medium">Material type</label>
                <select
                  id="test-medium"
                  .value=${this.medium}
                  @change=${(e: Event) => (this.medium = (e.target as HTMLSelectElement).value as TestMedium)}
                >
                  ${TEST_MEDIA.map((m) => html`<option value=${m}>${m}</option>`)}
                </select>
              </div>
            </div>

            <div class="field-row">
              <div class="field">
                <label for="test-cone">Target cone</label>
                <input
                  id="test-cone"
                  type="text"
                  list="test-cone-list"
                  class="mono"
                  .value=${this.coneTarget}
                  @input=${(e: Event) => (this.coneTarget = (e.target as HTMLInputElement).value)}
                  placeholder="6"
                />
                <datalist id="test-cone-list">
                  ${CONE_NUMBER_SUGGESTIONS.map((c) => html`<option value=${c}></option>`)}
                </datalist>
              </div>
              <div class="field">
                <label for="test-firing">Firing type</label>
                <select
                  id="test-firing"
                  .value=${this.firingType}
                  @change=${(e: Event) => (this.firingType = (e.target as HTMLSelectElement).value as FiringType)}
                >
                  ${FIRING_TYPES.map((f) => html`<option value=${f}>${f}</option>`)}
                </select>
              </div>
              <div class="field">
                <label for="test-date">Date & time</label>
                <input
                  id="test-date"
                  type="datetime-local"
                  required
                  .value=${this.testedLocal}
                  @input=${(e: Event) => (this.testedLocal = (e.target as HTMLInputElement).value)}
                />
              </div>
            </div>

            <!-- Cookbook Recipe Ingredients (always by mass, Water always final) -->
            <section class="recipe-editor" aria-labelledby="recipe-ingredients-heading">
              <div class="recipe-editor-head">
                <div>
                  <h3 id="recipe-ingredients-heading">Ingredients (measured by mass)</h3>
                  <p class="muted small">List dry materials in order. Water is always locked as the final ingredient.</p>
                </div>
                <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
                  <label for="recipe-unit" class="small" style="font-weight:600;">Mass unit</label>
                  <select
                    id="recipe-unit"
                    style="width:76px;"
                    class="mono"
                    .value=${this.massUnit}
                    @change=${(e: Event) => (this.massUnit = (e.target as HTMLSelectElement).value as MassUnit)}
                  >
                    ${MASS_UNITS.map((u) => html`<option value=${u}>${u}</option>`)}
                  </select>
                </div>
              </div>

              <div class="field" style="max-width:280px;">
                <label for="recipe-yield">Batch / yield label (optional)</label>
                <input
                  id="recipe-yield"
                  type="text"
                  .value=${this.yieldLabel}
                  @input=${(e: Event) => (this.yieldLabel = (e.target as HTMLInputElement).value)}
                  placeholder="e.g., 100 g test cup or 1 L bucket"
                />
              </div>

              <datalist id="ceramic-materials-list">
                ${CERAMIC_MATERIAL_SUGGESTIONS.map((mat) => html`<option value=${mat}></option>`)}
              </datalist>

              <div class="ingredient-list" role="list" aria-label="Recipe materials">
                ${this.dryIngredients.map(
                  (ing, idx) => html`
                    <div class="ingredient-row" role="listitem">
                      <input
                        type="text"
                        list="ceramic-materials-list"
                        aria-label=${`Material ${idx + 1} name`}
                        placeholder=${idx === 0 ? 'e.g., Custer Feldspar' : 'Material name'}
                        .value=${ing.name}
                        @input=${(e: Event) =>
                          this.updateIngredient(idx, {name: (e.target as HTMLInputElement).value})}
                      />
                      <div class="mass-field">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          class="mono"
                          aria-label=${`Material ${idx + 1} mass in ${this.massUnit}`}
                          .value=${String(ing.mass)}
                          @input=${(e: Event) =>
                            this.updateIngredient(idx, {mass: Number((e.target as HTMLInputElement).value)})}
                        />
                        <span class="mass-unit-badge" aria-hidden="true">${this.massUnit}</span>
                      </div>
                      <div class="row-actions">
                        <button
                          type="button"
                          class="btn-ghost btn-icon"
                          aria-label=${`Move material ${idx + 1} up`}
                          ?disabled=${idx === 0}
                          @click=${() => this.moveIngredient(idx, 'up')}
                        >
                          ${icons.arrowUp(15)}
                        </button>
                        <button
                          type="button"
                          class="btn-ghost btn-icon"
                          aria-label=${`Move material ${idx + 1} down`}
                          ?disabled=${idx === this.dryIngredients.length - 1}
                          @click=${() => this.moveIngredient(idx, 'down')}
                        >
                          ${icons.arrowDown(15)}
                        </button>
                        <button
                          type="button"
                          class="btn-ghost btn-icon"
                          aria-label=${`Remove material ${idx + 1}`}
                          @click=${() => this.removeIngredient(idx)}
                        >
                          ${icons.trash(15)}
                        </button>
                      </div>
                    </div>
                  `,
                )}

                <!-- Mandatory final ingredient: Water -->
                <div class="ingredient-row water-edit" role="listitem">
                  <div class="water-label">
                    <span>Water</span>
                    <span class="water-note">Final ingredient</span>
                  </div>
                  <div class="mass-field">
                    <input
                      id="recipe-water-mass"
                      type="number"
                      min="0"
                      step="any"
                      class="mono"
                      aria-label=${`Water mass in ${this.massUnit}`}
                      .value=${String(this.waterMass)}
                      @input=${(e: Event) =>
                        (this.waterMass = Number((e.target as HTMLInputElement).value))}
                    />
                    <span class="mass-unit-badge" aria-hidden="true">${this.massUnit}</span>
                  </div>
                  <span class="final-slot-tag mono">
                    ${dryTotalEdit > 0 ? `${((waterMassEdit / dryTotalEdit) * 100).toFixed(1)}% of dry` : 'Always last'}
                  </span>
                </div>
              </div>

              <div style="display:flex; flex-wrap:wrap; gap:0.65rem; align-items:center; justify-content:space-between;">
                <button type="button" class="btn-secondary btn-sm" @click=${this.addIngredient}>
                  ${icons.plus(15)} Add Material (before Water)
                </button>
                <div class="totals-strip">
                  <span>Dry subtotal: <strong class="mono">${formatMass(dryTotalEdit, this.massUnit)}</strong></span>
                  <span>Water: <strong class="mono">${formatMass(waterMassEdit, this.massUnit)}</strong></span>
                  <span>Total wet mass: <strong class="mono">${formatMass(wetTotalEdit, this.massUnit)}</strong></span>
                </div>
              </div>
            </section>

            <np-markdown-editor
              inputId="test-method"
              label="Method / mixing instructions (optional)"
              .rows=${3}
              .value=${this.methodNotes}
              @value-change=${(e: CustomEvent<string>) => (this.methodNotes = e.detail)}
              placeholder="1. Weigh dry ingredients and sieve through 80 mesh.&#10;2. Add water gradually and stir well..."
            ></np-markdown-editor>

            <np-photo-strip
              editable
              label="Test tile photos"
              defaultAlt=${this.titleValue || 'Ceramic test tile photograph'}
              .mediaIds=${this.mediaIds}
              @media-change=${(e: CustomEvent<string[]>) => (this.mediaIds = e.detail)}
            ></np-photo-strip>

            <np-markdown-editor
              inputId="test-notes"
              label="Observations & fired results"
              .value=${this.notes}
              @value-change=${(e: CustomEvent<string>) => (this.notes = e.detail)}
              placeholder="Record surface finish, specific gravity, crazing/fit, thickness, or adjustments for next trial..."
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
              ${this.saving ? 'Saving...' : this.editingId ? 'Save Recipe' : 'Add Test Recipe'}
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
    'np-tests-view': NpTestsView;
  }
}
