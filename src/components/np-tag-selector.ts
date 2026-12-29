import {LitElement, css, html} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {createCustomTag} from '../db/database.ts';
import {sharedStyles} from '../styles/shared.ts';
import {TAG_CATEGORIES, type Tag, type TagCategory} from '../types/models.ts';
import {icons} from '../utils/icons.ts';

@customElement('np-tag-selector')
export class NpTagSelector extends LitElement {
  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
      }
      .selector-shell {
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        background: var(--bg-canvas);
        padding: 0.85rem;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }
      .controls {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        align-items: center;
      }
      .controls input[type='search'] {
        flex: 1 1 180px;
        min-height: 38px;
      }
      .controls select {
        flex: 0 1 190px;
        min-height: 38px;
      }
      .selected-summary {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
        align-items: center;
        font-size: 0.84rem;
      }
      .selected-btn {
        min-height: 32px;
        padding: 0.2rem 0.55rem;
        font-size: 0.8rem;
        background: var(--accent-subtle);
        border: 1px solid var(--accent);
        color: var(--accent-text);
        border-radius: var(--radius-xs);
      }
      .tag-list {
        max-height: 210px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        padding-right: 0.25rem;
      }
      .category-title {
        font-size: 0.79rem;
        font-weight: 600;
        color: var(--text-muted);
        margin-bottom: 0.35rem;
      }
      .tag-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 0.35rem;
      }
      .create-row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        align-items: center;
        padding-top: 0.65rem;
        border-top: 1px solid var(--border);
      }
      .create-row input {
        flex: 1 1 160px;
        min-height: 38px;
      }
      .create-row select {
        flex: 0 1 165px;
        min-height: 38px;
      }
      @media (pointer: coarse), (max-width: 767px) {
        .controls input[type='search'],
        .controls select,
        .create-row input,
        .create-row select,
        .selected-btn {
          min-height: 44px;
        }
      }
    `,
  ];

  @property({type: Array}) tags: Tag[] = [];
  @property({type: Array}) selectedIds: string[] = [];
  @property({type: String}) label = 'Tags';

  @state() private search = '';
  @state() private categoryFilter: TagCategory | 'All' = 'All';
  @state() private newTagName = '';
  @state() private newTagCategory: TagCategory = 'Custom';
  @state() private creating = false;
  @state() private errorMsg = '';

  private emitSelection(nextIds: string[]) {
    this.dispatchEvent(
      new CustomEvent('selection-change', {
        detail: nextIds,
        bubbles: true,
        composed: true,
      }),
    );
  }

  private toggleTag(tagId: string) {
    const exists = this.selectedIds.includes(tagId);
    const next = exists
      ? this.selectedIds.filter((id) => id !== tagId)
      : [...this.selectedIds, tagId];
    this.emitSelection(next);
  }

  private async handleCreateTag() {
    const trimmed = this.newTagName.trim();
    if (!trimmed) {
      this.errorMsg = 'Enter a tag name first.';
      return;
    }
    const duplicate = this.tags.find((t) => t.name.toLowerCase() === trimmed.toLowerCase());
    if (duplicate) {
      if (!this.selectedIds.includes(duplicate.id)) {
        this.emitSelection([...this.selectedIds, duplicate.id]);
      }
      this.newTagName = '';
      this.errorMsg = '';
      return;
    }

    this.creating = true;
    this.errorMsg = '';
    try {
      const created = await createCustomTag(trimmed, this.newTagCategory);
      this.dispatchEvent(
        new CustomEvent('tags-updated', {
          detail: created,
          bubbles: true,
          composed: true,
        }),
      );
      this.emitSelection([...this.selectedIds, created.id]);
      this.newTagName = '';
    } catch {
      this.errorMsg = 'Could not save tag. Please try again.';
    } finally {
      this.creating = false;
    }
  }

  render() {
    const q = this.search.trim().toLowerCase();
    const selectedTags = this.selectedIds
      .map((id) => this.tags.find((t) => t.id === id))
      .filter((t): t is Tag => Boolean(t));

    const filtered = this.tags.filter((t) => {
      if (this.categoryFilter !== 'All' && t.category !== this.categoryFilter) return false;
      if (q && !t.name.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) return false;
      return true;
    });

    const grouped = new Map<string, Tag[]>();
    for (const tag of filtered) {
      const list = grouped.get(tag.category) || [];
      list.push(tag);
      grouped.set(tag.category, list);
    }

    return html`
      <div class="field">
        <label>${this.label} <span class="muted small">(${selectedTags.length} selected)</span></label>
        <div class="selector-shell">
          ${selectedTags.length > 0
            ? html`
                <div class="selected-summary" aria-label="Selected tags">
                  ${selectedTags.map(
                    (tag) => html`
                      <button
                        type="button"
                        class="selected-btn"
                        aria-label=${`Remove tag ${tag.name}`}
                        @click=${() => this.toggleTag(tag.id)}
                      >
                        ${tag.name} ${icons.close(13)}
                      </button>
                    `,
                  )}
                </div>
              `
            : html`<p class="muted small">No tags selected yet. Pick from built-in categories or add your own.</p>`}

          <div class="controls">
            <input
              type="search"
              aria-label="Filter available tags"
              placeholder="Filter tags..."
              .value=${this.search}
              @input=${(e: Event) => (this.search = (e.target as HTMLInputElement).value)}
            />
            <select
              aria-label="Filter by tag category"
              .value=${this.categoryFilter}
              @change=${(e: Event) =>
                (this.categoryFilter = (e.target as HTMLSelectElement).value as TagCategory | 'All')}
            >
              <option value="All">All categories</option>
              ${TAG_CATEGORIES.map((cat) => html`<option value=${cat}>${cat}</option>`)}
            </select>
          </div>

          <div class="tag-list">
            ${grouped.size === 0
              ? html`<p class="muted small">No matching tags found. Create it below.</p>`
              : [...grouped.entries()].map(
                  ([category, list]) => html`
                    <div>
                      <div class="category-title">${category}</div>
                      <div class="tag-grid">
                        ${list.map((tag) => {
                          const active = this.selectedIds.includes(tag.id);
                          return html`
                            <button
                              type="button"
                              class="filter-toggle"
                              aria-pressed=${active ? 'true' : 'false'}
                              @click=${() => this.toggleTag(tag.id)}
                            >
                              ${tag.name}
                            </button>
                          `;
                        })}
                      </div>
                    </div>
                  `,
                )}
          </div>

          <div class="create-row">
            <input
              type="text"
              aria-label="New custom tag name"
              placeholder="Add custom tag..."
              .value=${this.newTagName}
              @input=${(e: Event) => {
                this.newTagName = (e.target as HTMLInputElement).value;
                this.errorMsg = '';
              }}
              @keydown=${(e: KeyboardEvent) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  this.handleCreateTag();
                }
              }}
            />
            <select
              aria-label="Category for new tag"
              .value=${this.newTagCategory}
              @change=${(e: Event) =>
                (this.newTagCategory = (e.target as HTMLSelectElement).value as TagCategory)}
            >
              ${TAG_CATEGORIES.map((cat) => html`<option value=${cat}>${cat}</option>`)}
            </select>
            <button
              type="button"
              class="btn-secondary btn-sm"
              ?disabled=${this.creating}
              @click=${this.handleCreateTag}
            >
              ${icons.plus(15)} Add Tag
            </button>
          </div>
          ${this.errorMsg ? html`<span class="field-error" role="alert">${this.errorMsg}</span>` : null}
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-tag-selector': NpTagSelector;
  }
}
