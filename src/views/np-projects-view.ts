import {LitElement, css, html} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {getMedia} from '../db/database.ts';
import {sharedStyles} from '../styles/shared.ts';
import {
  getProjectStageIndex,
  type JournalEntry,
  type Project,
  type Tag,
} from '../types/models.ts';
import {formatDate} from '../utils/format.ts';
import {icons} from '../utils/icons.ts';

@customElement('np-projects-view')
export class NpProjectsView extends LitElement {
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
        margin-bottom: 1rem;
      }
      .toolbar input[type='search'] {
        flex: 1 1 240px;
      }
      .toolbar select {
        flex: 0 1 190px;
      }
      .filter-row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
        align-items: center;
        margin-bottom: 1.25rem;
      }
      .project-list {
        display: flex;
        flex-direction: column;
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        background: var(--bg-surface);
        overflow: hidden;
      }
      .project-row {
        width: 100%;
        text-align: left;
        justify-content: flex-start;
        align-items: center;
        gap: 1.15rem;
        padding: 1rem 1.2rem;
        border: 0;
        border-bottom: 1px solid var(--border);
        border-radius: 0;
        background: transparent;
        white-space: normal;
        min-height: 82px;
      }
      .project-row:last-child {
        border-bottom: 0;
      }
      .project-row:hover {
        background: var(--bg-subtle);
      }
      .cover {
        width: 72px;
        height: 54px;
        border-radius: var(--radius-xs);
        object-fit: cover;
        flex-shrink: 0;
        background: var(--bg-subtle);
        border: 1px solid var(--border);
      }
      .cover-fallback {
        width: 72px;
        height: 54px;
        border-radius: var(--radius-xs);
        flex-shrink: 0;
        background: var(--bg-subtle);
        border: 1px solid var(--border);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--text-muted);
      }
      .row-main {
        flex: 1 1 auto;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 0.28rem;
      }
      .row-title {
        font-family: var(--font-display);
        font-size: 1.1rem;
        font-weight: 600;
        color: var(--text-primary);
        line-height: 1.25;
      }
      .row-right {
        flex-shrink: 0;
        text-align: right;
        font-size: 0.82rem;
        color: var(--text-muted);
      }
      @media (max-width: 600px) {
        .project-row {
          padding: 0.9rem;
          gap: 0.85rem;
        }
        .cover,
        .cover-fallback {
          width: 58px;
          height: 44px;
        }
        .row-right {
          display: none;
        }
      }
    `,
  ];

  @property({type: Array}) projects: Project[] = [];
  @property({type: Array}) allEntries: JournalEntry[] = [];
  @property({type: Array}) tags: Tag[] = [];

  @state() private search = '';
  @state() private activeTagId = '';
  @state() private sortBy: 'updated' | 'stage' | 'title' | 'clay' = 'updated';
  @state() private coverUrls: Record<string, string> = {};

  private loadedMediaKey = '';

  disconnectedCallback() {
    super.disconnectedCallback();
    Object.values(this.coverUrls).forEach((u) => URL.revokeObjectURL(u));
    this.coverUrls = {};
  }

  updated(changed: Map<string, unknown>) {
    if (changed.has('projects')) {
      const key = this.projects.map((p) => `${p.id}:${p.coverMediaId || ''}`).join('|');
      if (key !== this.loadedMediaKey) {
        this.loadedMediaKey = key;
        this.loadCovers();
      }
    }
  }

  private async loadCovers() {
    const next: Record<string, string> = {...this.coverUrls};
    const activeIds = new Set(this.projects.map((p) => p.coverMediaId).filter(Boolean) as string[]);

    for (const id of Object.keys(next)) {
      if (!activeIds.has(id)) {
        URL.revokeObjectURL(next[id]);
        delete next[id];
      }
    }

    for (const id of activeIds) {
      if (!next[id]) {
        const rec = await getMedia(id);
        if (rec) {
          next[id] = URL.createObjectURL(rec.blob);
        }
      }
    }
    this.coverUrls = next;
  }

  private getEntryCount(projectId: string): number {
    return this.allEntries.filter((e) => e.projectId === projectId).length;
  }

  private openProject(projectId: string) {
    this.dispatchEvent(
      new CustomEvent('open-project', {detail: projectId, bubbles: true, composed: true}),
    );
  }

  private requestNewProject() {
    this.dispatchEvent(
      new CustomEvent('new-project', {bubbles: true, composed: true}),
    );
  }

  render() {
    const tagMap = new Map(this.tags.map((t) => [t.id, t]));
    const usedTagIds = new Set<string>();
    this.projects.forEach((p) => p.tagIds.forEach((id) => usedTagIds.add(id)));
    const quickTags = [...usedTagIds]
      .map((id) => tagMap.get(id))
      .filter((t): t is Tag => Boolean(t))
      .sort((a, b) => a.name.localeCompare(b.name));

    const q = this.search.trim().toLowerCase();
    const filtered = this.projects
      .filter((p) => {
        if (this.activeTagId && !p.tagIds.includes(this.activeTagId)) return false;
        if (!q) return true;
        const haystack = [
          p.title,
          p.stage,
          ...p.clayTypes,
          ...p.claysUsed,
          p.notes,
          ...p.tagIds.map((id) => tagMap.get(id)?.name || ''),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        if (this.sortBy === 'stage') {
          return (
            getProjectStageIndex(a.stage) - getProjectStageIndex(b.stage) ||
            b.updatedAt.localeCompare(a.updatedAt)
          );
        }
        if (this.sortBy === 'title') return a.title.localeCompare(b.title);
        if (this.sortBy === 'clay') return (a.clayTypes[0] || '').localeCompare(b.clayTypes[0] || '');
        return b.updatedAt.localeCompare(a.updatedAt);
      });

    if (this.projects.length === 0) {
      return html`
        <div class="empty-state">
          <h2>Start your first studio project</h2>
          <p>
            Document clay bodies, inspiration images, glaze layers, and kiln coordinates in one offline-ready timeline.
            Your built-in ceramic tag library (${this.tags.length} tags) is ready to use.
          </p>
          <button type="button" class="btn-primary" @click=${this.requestNewProject}>
            ${icons.plus(17)} New Project
          </button>
        </div>
      `;
    }

    return html`
      <div class="toolbar">
        <input
          type="search"
          aria-label="Search projects"
          placeholder="Search titles, stages, clays, notes, or tags..."
          .value=${this.search}
          @input=${(e: Event) => (this.search = (e.target as HTMLInputElement).value)}
        />
        <select
          aria-label="Sort projects"
          .value=${this.sortBy}
          @change=${(e: Event) =>
            (this.sortBy = (e.target as HTMLSelectElement).value as 'updated' | 'stage' | 'title' | 'clay')}
        >
          <option value="updated">Sort: Recently updated</option>
          <option value="stage">Sort: Stage</option>
          <option value="title">Sort: Title (A–Z)</option>
          <option value="clay">Sort: Clay type</option>
        </select>
      </div>

      ${quickTags.length > 0
        ? html`
            <div class="filter-row" role="group" aria-label="Filter projects by tag">
              <button
                type="button"
                class="filter-toggle"
                aria-pressed=${this.activeTagId === '' ? 'true' : 'false'}
                @click=${() => (this.activeTagId = '')}
              >
                All tags
              </button>
              ${quickTags.map(
                (t) => html`
                  <button
                    type="button"
                    class="filter-toggle"
                    aria-pressed=${this.activeTagId === t.id ? 'true' : 'false'}
                    @click=${() => (this.activeTagId = this.activeTagId === t.id ? '' : t.id)}
                  >
                    ${t.name}
                  </button>
                `,
              )}
            </div>
          `
        : null}

      ${filtered.length === 0
        ? html`
            <div class="empty-state">
              <h3>No matching projects</h3>
              <p>Try clearing your search text or selecting a different tag filter.</p>
              <button
                type="button"
                class="btn-secondary"
                @click=${() => {
                  this.search = '';
                  this.activeTagId = '';
                }}
              >
                Clear filters
              </button>
            </div>
          `
        : html`
            <div class="project-list" role="list" aria-label="Pottery projects">
              ${filtered.map((project) => {
                const count = this.getEntryCount(project.id);
                const coverUrl = project.coverMediaId ? this.coverUrls[project.coverMediaId] : undefined;
                const tagNames = project.tagIds
                  .map((id) => tagMap.get(id)?.name)
                  .filter(Boolean)
                  .slice(0, 4);
                return html`
                  <button
                    type="button"
                    class="project-row"
                    role="listitem"
                    @click=${() => this.openProject(project.id)}
                  >
                    ${coverUrl
                      ? html`<img class="cover" src=${coverUrl} alt="" loading="lazy" />`
                      : html`<div class="cover-fallback" aria-hidden="true">${icons.projects(20)}</div>`}
                    <div class="row-main">
                      <span class="row-title">${project.title}</span>
                      <div class="meta-line">
                        <span>${project.stage || 'Planning'}</span>
                        <span class="meta-sep" aria-hidden="true">·</span>
                        ${project.clayTypes.length > 0
                          ? html`<span>${project.clayTypes.join(', ')}</span>`
                          : html`<span>No clay type listed</span>`}
                        <span class="meta-sep" aria-hidden="true">·</span>
                        <span class="mono">${count} ${count === 1 ? 'entry' : 'entries'}</span>
                        ${tagNames.length > 0
                          ? html`<span class="meta-sep" aria-hidden="true">·</span><span>${tagNames.join(', ')}</span>`
                          : null}
                      </div>
                    </div>
                    <div class="row-right mono">Updated ${formatDate(project.updatedAt)}</div>
                  </button>
                `;
              })}
            </div>
          `}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-projects-view': NpProjectsView;
  }
}
