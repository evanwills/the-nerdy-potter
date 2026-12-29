import {LitElement, css, html} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {unsafeHTML} from 'lit/directives/unsafe-html.js';
import {sharedStyles} from '../styles/shared.ts';
import {
  PROJECT_STAGES,
  type JournalEntry,
  type JournalEntryKind,
  type Project,
  type ProjectStage,
  type Tag,
} from '../types/models.ts';
import {entryKindLabel, formatDateTime, sanitizeExternalUrl} from '../utils/format.ts';
import {icons} from '../utils/icons.ts';
import {renderMarkdown} from '../utils/markdown.ts';
import '../components/np-kiln-picker.ts';
import '../components/np-photo-strip.ts';

@customElement('np-project-detail-view')
export class NpProjectDetailView extends LitElement {
  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
      }
      .top-actions {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.75rem;
        margin-bottom: 1.25rem;
      }
      .project-header {
        padding: 1.35rem 1.5rem;
        margin-bottom: 1.5rem;
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
      }
      .project-header h2 {
        font-size: clamp(1.5rem, 2.8vw, 2rem);
      }
      .specs-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 0.85rem;
        padding-top: 0.65rem;
        border-top: 1px solid var(--border);
      }
      .spec-label {
        font-size: 0.79rem;
        font-weight: 600;
        color: var(--text-muted);
      }
      .spec-val {
        font-size: 0.94rem;
        color: var(--text-primary);
      }
      .stage-select {
        margin-top: 0.25rem;
        max-width: 220px;
        min-height: 36px;
        padding: 0.35rem 0.65rem;
        font-size: 0.92rem;
      }
      .journal-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.75rem;
        margin-bottom: 1rem;
      }
      .filter-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
      }
      .timeline {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }
      .entry-card {
        padding: 1.2rem 1.35rem;
        display: flex;
        flex-direction: column;
        gap: 0.8rem;
      }
      .entry-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.65rem;
      }
      .entry-title-group {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
      }
      .entry-title-group h3 {
        font-size: 1.12rem;
      }
      .entry-controls {
        display: flex;
        align-items: center;
        gap: 0.25rem;
      }
      .kind-details {
        display: flex;
        flex-wrap: wrap;
        gap: 1.25rem;
        align-items: center;
        padding: 0.75rem 0.95rem;
        background: var(--bg-canvas);
        border: 1px solid var(--border);
        border-radius: var(--radius-sm);
      }
      .insert-divider {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.1rem 0.5rem;
      }
      .insert-divider::before,
      .insert-divider::after {
        content: '';
        flex: 1;
        height: 1px;
        background: var(--border);
      }
      .insert-btn {
        min-height: 30px;
        padding: 0.2rem 0.6rem;
        font-size: 0.78rem;
        color: var(--text-muted);
        border: 1px solid var(--border);
        background: var(--bg-canvas);
        border-radius: var(--radius-sm);
      }
      .insert-btn:hover {
        color: var(--accent-text);
        border-color: var(--accent);
        background: var(--accent-subtle);
      }
      @media (pointer: coarse), (max-width: 767px) {
        .stage-select {
          min-height: 44px;
          max-width: 100%;
        }
        .insert-btn {
          min-height: 38px;
        }
        .project-header {
          padding: 1.1rem;
        }
        .entry-card {
          padding: 1rem;
        }
      }
    `,
  ];

  @property({type: Object}) project!: Project;
  @property({type: Array}) entries: JournalEntry[] = [];
  @property({type: Array}) tags: Tag[] = [];

  @state() private kindFilter: JournalEntryKind | 'all' = 'all';

  private emit(name: string, detail?: unknown) {
    this.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
  }

  private renderKindSummary(entry: JournalEntry) {
    if (entry.kind === 'source') {
      const sourceHref = sanitizeExternalUrl(entry.sourceUrl);
      const siteHref = sanitizeExternalUrl(entry.websiteUrl);
      if (!sourceHref && !siteHref) return null;
      return html`
        <div class="kind-details">
          ${sourceHref
            ? html`<a href=${sourceHref} target="_blank" rel="noopener noreferrer" style="display:inline-flex; align-items:center; gap:0.35rem; font-size:0.88rem;">${icons.image(15)} Source image link</a>`
            : null}
          ${siteHref
            ? html`<a href=${siteHref} target="_blank" rel="noopener noreferrer" style="display:inline-flex; align-items:center; gap:0.35rem; font-size:0.88rem;">${icons.link(15)} Website link</a>`
            : null}
        </div>
      `;
    }

    if (entry.kind === 'glaze') {
      return html`
        <div class="kind-details">
          <div>
            <div class="spec-label">Layer</div>
            <div class="spec-val mono">${entry.layerNumber ?? 1}</div>
          </div>
          <div>
            <div class="spec-label">Glaze / Slip</div>
            <div class="spec-val">${entry.glazeName || '—'}</div>
          </div>
        </div>
      `;
    }

    if (entry.kind === 'firing') {
      const pos = entry.kilnPosition;
      return html`
        <div class="kind-details" style="justify-content: space-between;">
          <div style="display:flex; flex-wrap:wrap; gap:1.25rem;">
            <div>
              <div class="spec-label">Firing type</div>
              <div class="spec-val">${entry.firingType || '—'}</div>
            </div>
            <div>
              <div class="spec-label">Top temperature</div>
              <div class="spec-val mono">${entry.topTemp !== undefined ? `${entry.topTemp}°${entry.tempUnit || 'C'}` : '—'}</div>
            </div>
            <div>
              <div class="spec-label">Cone</div>
              <div class="spec-val mono">${entry.coneNumber ? `Δ${entry.coneNumber}` : '—'}</div>
            </div>
            <div>
              <div class="spec-label">Cone state</div>
              <div class="spec-val">${entry.coneState || '—'}</div>
            </div>
            ${pos
              ? html`
                  <div>
                    <div class="spec-label">Kiln position (X / Y / Z)</div>
                    <div class="spec-val mono">${pos.x} / ${pos.y} / ${pos.z}</div>
                  </div>
                `
              : null}
          </div>
          ${pos ? html`<np-kiln-picker readonly .value=${pos}></np-kiln-picker>` : null}
        </div>
      `;
    }

    return null;
  }

  render() {
    if (!this.project) return null;

    const tagMap = new Map(this.tags.map((t) => [t.id, t]));
    const projectTags = this.project.tagIds.map((id) => tagMap.get(id)?.name).filter(Boolean);
    const visibleEntries =
      this.kindFilter === 'all'
        ? this.entries
        : this.entries.filter((e) => e.kind === this.kindFilter);

    const filterTabs: {id: JournalEntryKind | 'all'; label: string}[] = [
      {id: 'all', label: `All (${this.entries.length})`},
      {id: 'note', label: 'Notes'},
      {id: 'source', label: 'Inspiration'},
      {id: 'glaze', label: 'Glaze / Slip'},
      {id: 'firing', label: 'Firing'},
    ];

    return html`
      <div class="top-actions">
        <button type="button" class="btn-ghost" @click=${() => this.emit('back-to-projects')}>
          ${icons.back(17)} All Projects
        </button>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <button type="button" class="btn-secondary btn-sm" @click=${() => this.emit('edit-project', this.project)}>
            ${icons.edit(15)} Edit Project
          </button>
          <button type="button" class="btn-danger btn-sm" @click=${() => this.emit('delete-project', this.project)}>
            ${icons.trash(15)} Delete
          </button>
        </div>
      </div>

      <section class="surface project-header" aria-label="Project overview">
        <div>
          <h2>${this.project.title}</h2>
          <div class="meta-line" style="margin-top:0.4rem;">
            <span class="mono">Updated ${formatDateTime(this.project.updatedAt)}</span>
            ${projectTags.length > 0
              ? html`<span class="meta-sep" aria-hidden="true">·</span><span>${projectTags.join(', ')}</span>`
              : null}
          </div>
        </div>

        <div class="specs-grid">
          <div>
            <label class="spec-label" for="detail-project-stage">Stage</label>
            <select
              id="detail-project-stage"
              class="stage-select"
              .value=${this.project.stage || 'Planning'}
              @change=${(e: Event) =>
                this.emit('change-project-stage', (e.target as HTMLSelectElement).value as ProjectStage)}
            >
              ${PROJECT_STAGES.map((stage) => html`<option value=${stage}>${stage}</option>`)}
            </select>
          </div>
          <div>
            <div class="spec-label">Clay type(s)</div>
            <div class="spec-val">${this.project.clayTypes.length ? this.project.clayTypes.join(', ') : '—'}</div>
          </div>
          <div>
            <div class="spec-label">Clay(s) used</div>
            <div class="spec-val">${this.project.claysUsed.length ? this.project.claysUsed.join(', ') : '—'}</div>
          </div>
          <div>
            <div class="spec-label">Journal entries</div>
            <div class="spec-val mono">${this.entries.length}</div>
          </div>
        </div>

        ${this.project.notes
          ? html`
              <hr class="divider" />
              <div class="prose">${unsafeHTML(renderMarkdown(this.project.notes))}</div>
            `
          : null}
      </section>

      <div class="journal-bar">
        <h3 style="font-size:1.3rem;">Journal Timeline</h3>
        <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
          <button type="button" class="btn-primary btn-sm" @click=${() => this.emit('add-entry', {kind: 'note'})}>
            ${icons.plus(15)} Add Entry
          </button>
          <button type="button" class="btn-secondary btn-sm" @click=${() => this.emit('add-entry', {kind: 'source'})}>
            Inspiration
          </button>
          <button type="button" class="btn-secondary btn-sm" @click=${() => this.emit('add-entry', {kind: 'glaze'})}>
            Glaze Layer
          </button>
          <button type="button" class="btn-secondary btn-sm" @click=${() => this.emit('add-entry', {kind: 'firing'})}>
            Firing Step
          </button>
        </div>
      </div>

      ${this.entries.length > 0
        ? html`
            <div class="filter-bar" role="group" aria-label="Filter journal entries by type" style="margin-bottom:1rem;">
              ${filterTabs.map(
                (tab) => html`
                  <button
                    type="button"
                    class="filter-toggle"
                    aria-pressed=${this.kindFilter === tab.id ? 'true' : 'false'}
                    @click=${() => (this.kindFilter = tab.id)}
                  >
                    ${tab.label}
                  </button>
                `,
              )}
            </div>
          `
        : null}

      ${visibleEntries.length === 0
        ? html`
            <div class="empty-state">
              <h3>${this.entries.length === 0 ? 'No journal entries yet' : 'No entries match this filter'}</h3>
              <p>
                ${this.entries.length === 0
                  ? 'Add notes, inspiration photos, glaze layers, or firing data with exact kiln coordinates. Entries can be inserted out of order using their history index.'
                  : 'Switch back to All entries to view the complete timeline.'}
              </p>
              ${this.entries.length === 0
                ? html`
                    <button type="button" class="btn-primary" @click=${() => this.emit('add-entry', {kind: 'note'})}>
                      ${icons.plus(16)} Log First Entry
                    </button>
                  `
                : html`
                    <button type="button" class="btn-secondary" @click=${() => (this.kindFilter = 'all')}>
                      Show All Entries
                    </button>
                  `}
            </div>
          `
        : html`
            <div class="timeline" role="list" aria-label="Project journal timeline">
              ${visibleEntries.map((entry, visibleIdx) => {
                const fullIdx = this.entries.findIndex((e) => e.id === entry.id);
                const nextEntry = visibleEntries[visibleIdx + 1];
                const tagNames = entry.tagIds.map((id) => tagMap.get(id)?.name).filter(Boolean);
                const canMoveUp = fullIdx > 0 && this.kindFilter === 'all';
                const canMoveDown = fullIdx < this.entries.length - 1 && this.kindFilter === 'all';

                return html`
                  <article class="surface entry-card" role="listitem">
                    <div class="entry-head">
                      <div class="entry-title-group">
                        <div class="meta-line">
                          <span class="mono">Index ${entry.index}</span>
                          <span class="meta-sep" aria-hidden="true">·</span>
                          <span>${entryKindLabel(entry.kind)}</span>
                          <span class="meta-sep" aria-hidden="true">·</span>
                          <span>${entry.stage || 'Planning'}</span>
                          <span class="meta-sep" aria-hidden="true">·</span>
                          <time datetime=${entry.occurredAt}>${formatDateTime(entry.occurredAt)}</time>
                        </div>
                        <h3>${entry.title || (entry.kind === 'glaze' && entry.glazeName ? `Layer ${entry.layerNumber ?? 1}: ${entry.glazeName}` : entryKindLabel(entry.kind))}</h3>
                      </div>

                      <div class="entry-controls">
                        ${canMoveUp
                          ? html`
                              <button
                                type="button"
                                class="btn-ghost btn-icon"
                                aria-label=${`Move entry index ${entry.index} earlier`}
                                @click=${() => this.emit('move-entry', {entryId: entry.id, direction: 'up'})}
                              >
                                ${icons.arrowUp(16)}
                              </button>
                            `
                          : null}
                        ${canMoveDown
                          ? html`
                              <button
                                type="button"
                                class="btn-ghost btn-icon"
                                aria-label=${`Move entry index ${entry.index} later`}
                                @click=${() => this.emit('move-entry', {entryId: entry.id, direction: 'down'})}
                              >
                                ${icons.arrowDown(16)}
                              </button>
                            `
                          : null}
                        <button
                          type="button"
                          class="btn-ghost btn-icon"
                          aria-label=${`Edit entry index ${entry.index}`}
                          @click=${() => this.emit('edit-entry', entry)}
                        >
                          ${icons.edit(16)}
                        </button>
                        <button
                          type="button"
                          class="btn-ghost btn-icon"
                          aria-label=${`Delete entry index ${entry.index}`}
                          @click=${() => this.emit('delete-entry', entry)}
                        >
                          ${icons.trash(16)}
                        </button>
                      </div>
                    </div>

                    ${this.renderKindSummary(entry)}

                    ${entry.mediaIds?.length
                      ? html`<np-photo-strip .mediaIds=${entry.mediaIds}></np-photo-strip>`
                      : null}

                    ${entry.notes
                      ? html`<div class="prose">${unsafeHTML(renderMarkdown(entry.notes))}</div>`
                      : null}

                    ${tagNames.length > 0
                      ? html`<div class="meta-line"><span>${tagNames.join(' · ')}</span></div>`
                      : null}
                  </article>

                  ${nextEntry && this.kindFilter === 'all'
                    ? html`
                        <div class="insert-divider">
                          <button
                            type="button"
                            class="insert-btn"
                            @click=${() =>
                              this.emit('add-entry', {
                                kind: 'note',
                                defaultIndex: Number(((entry.index + nextEntry.index) / 2).toFixed(2)),
                              })}
                          >
                            + Insert between ${entry.index} and ${nextEntry.index}
                          </button>
                        </div>
                      `
                    : null}
                `;
              })}
            </div>
          `}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-project-detail-view': NpProjectDetailView;
  }
}
