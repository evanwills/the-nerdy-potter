import {LitElement, css, html} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {
  applyImportArchive,
  buildBackupArchive,
  downloadBackupArchive,
  previewImportArchive,
} from '../db/backup.ts';
import {
  createCustomTag,
  deleteTag,
  getExportHistory,
  getMeta,
  getStorageSummary,
} from '../db/database.ts';
import {sharedStyles} from '../styles/shared.ts';
import {
  TAG_CATEGORIES,
  type ExportHistoryItem,
  type ImportDiffSummary,
  type Tag,
  type TagCategory,
  type ThemePreference,
} from '../types/models.ts';
import {formatBytes, formatDateTime} from '../utils/format.ts';
import {icons} from '../utils/icons.ts';
import '../components/np-confirm-dialog.ts';
import type {NpConfirmDialog} from '../components/np-confirm-dialog.ts';

@customElement('np-data-view')
export class NpDataView extends LitElement {
  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
      }
      .sections {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
      }
      .panel {
        padding: 1.4rem 1.5rem;
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }
      .panel h2 {
        font-size: 1.28rem;
      }
      .summary-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
        gap: 0.75rem;
      }
      .stat {
        padding: 0.85rem 1rem;
        background: var(--bg-canvas);
        border: 1px solid var(--border);
        border-radius: var(--radius-sm);
      }
      .stat-val {
        font-family: var(--font-mono);
        font-size: 1.35rem;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .stat-label {
        font-size: 0.8rem;
        color: var(--text-muted);
      }
      .btn-row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.6rem;
        align-items: center;
      }
      table.diff-table,
      table.history-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.86rem;
      }
      table.diff-table th,
      table.diff-table td,
      table.history-table th,
      table.history-table td {
        padding: 0.5rem 0.65rem;
        border-bottom: 1px solid var(--border);
        text-align: left;
      }
      table.diff-table td.num,
      table.diff-table th.num,
      table.history-table td.num {
        text-align: right;
        font-family: var(--font-mono);
        font-variant-numeric: tabular-nums;
      }
      .tag-groups {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }
      .tag-row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
        align-items: center;
      }
      .custom-tag-item {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        padding: 0.25rem 0.55rem 0.25rem 0.7rem;
        border: 1px solid var(--border);
        border-radius: var(--radius-sm);
        background: var(--bg-canvas);
        font-size: 0.84rem;
      }
      .custom-tag-item button {
        min-height: 28px;
        min-width: 28px;
        padding: 0.15rem;
        border: 0;
      }
      .hidden-input {
        display: none;
      }
      @media (max-width: 600px) {
        .panel {
          padding: 1.1rem;
        }
      }
    `,
  ];

  @property({type: Array}) tags: Tag[] = [];
  @property({type: String}) themePreference: ThemePreference = 'system';
  @property({type: Boolean}) canInstall = false;
  @property({type: Boolean}) isIOS = false;
  @property({type: Boolean}) isInstalled = false;

  @query('#import-file') private fileInput!: HTMLInputElement;
  @query('np-confirm-dialog') private confirmDialog!: NpConfirmDialog;

  @state() private summary = {
    projects: 0,
    journalEntries: 0,
    media: 0,
    mediaBytes: 0,
    tags: 0,
    customTags: 0,
    testLogs: 0,
    firingLogs: 0,
    tombstones: 0,
  };
  @state() private exportHistory: ExportHistoryItem[] = [];
  @state() private lastExportAt = '';
  @state() private incrementalSinceDate = '';
  @state() private busyMsg = '';
  @state() private feedback: {kind: 'success' | 'danger' | 'warning'; text: string} | null = null;
  @state() private importPreview: ImportDiffSummary | null = null;
  @state() private newTagName = '';
  @state() private newTagCategory: TagCategory = 'Custom';
  @state() private tagSearch = '';

  connectedCallback() {
    super.connectedCallback();
    this.refreshMeta();
  }

  public async refreshMeta() {
    const [summary, history, lastExport] = await Promise.all([
      getStorageSummary(),
      getExportHistory(),
      getMeta<string>('lastExportAt', ''),
    ]);
    this.summary = summary;
    this.exportHistory = history;
    this.lastExportAt = lastExport;
    if (lastExport && !this.incrementalSinceDate) {
      this.incrementalSinceDate = lastExport.slice(0, 10);
    }
  }

  private async runExport(mode: 'full' | 'incremental') {
    this.feedback = null;
    this.busyMsg = 'Preparing backup file...';
    try {
      let sinceIso: string | undefined;
      if (mode === 'incremental') {
        if (this.lastExportAt) {
          sinceIso = this.lastExportAt;
        } else if (this.incrementalSinceDate) {
          sinceIso = new Date(`${this.incrementalSinceDate}T00:00:00`).toISOString();
        }
      }
      const archive = await buildBackupArchive(mode, sinceIso, (label) => {
        this.busyMsg = label;
      });
      const totalRecords =
        archive.data.projects.length +
        archive.data.journalEntries.length +
        archive.data.media.length +
        archive.data.tags.length +
        archive.data.testLogs.length +
        archive.data.firingLogs.length +
        archive.data.tombstones.length;

      if (mode === 'incremental' && totalRecords === 0) {
        this.feedback = {
          kind: 'warning',
          text: 'No new or modified records since your last export checkpoint.',
        };
        return;
      }

      const filename = await downloadBackupArchive(archive);
      this.feedback = {
        kind: 'success',
        text: `Downloaded ${filename} (${totalRecords} ${totalRecords === 1 ? 'item' : 'items'}).`,
      };
      await this.refreshMeta();
    } catch (err) {
      this.feedback = {
        kind: 'danger',
        text: (err as Error)?.message || 'Export failed. Please try again.',
      };
    } finally {
      this.busyMsg = '';
    }
  }

  private async handleImportFile(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    (e.target as HTMLInputElement).value = '';
    if (!file) return;
    this.feedback = null;
    this.importPreview = null;
    this.busyMsg = 'Inspecting backup file...';
    try {
      this.importPreview = await previewImportArchive(file);
    } catch (err) {
      this.feedback = {
        kind: 'danger',
        text: (err as Error)?.message || 'Could not read backup file.',
      };
    } finally {
      this.busyMsg = '';
    }
  }

  private async executeImport(strategy: 'merge' | 'replace') {
    if (!this.importPreview) return;
    if (strategy === 'replace') {
      const ok = await this.confirmDialog.ask({
        title: 'Replace all local data?',
        message:
          'This will permanently clear all existing projects, journal entries, tests, firings, tags, and photos on this device and replace them with the selected backup.',
        confirmLabel: 'Replace Everything',
        danger: true,
      });
      if (!ok) return;
    }

    this.busyMsg = strategy === 'merge' ? 'Merging backup records...' : 'Replacing local database...';
    try {
      await applyImportArchive(this.importPreview.archive, strategy);
      this.importPreview = null;
      await this.refreshMeta();
      this.feedback = {
        kind: 'success',
        text:
          strategy === 'merge'
            ? 'Backup merged successfully. Newer records and deletions were applied.'
            : 'Local studio database replaced from backup.',
      };
      this.dispatchEvent(new CustomEvent('data-changed', {detail: 'Backup imported.', bubbles: true, composed: true}));
    } catch (err) {
      this.feedback = {
        kind: 'danger',
        text: (err as Error)?.message || 'Import failed. Your previous data was left unchanged.',
      };
    } finally {
      this.busyMsg = '';
    }
  }

  private async handleAddTag(e: Event) {
    e.preventDefault();
    const trimmed = this.newTagName.trim();
    if (!trimmed) return;
    await createCustomTag(trimmed, this.newTagCategory);
    this.newTagName = '';
    this.dispatchEvent(new CustomEvent('data-changed', {detail: `Added tag "${trimmed}".`, bubbles: true, composed: true}));
    await this.refreshMeta();
  }

  private async handleDeleteTag(tag: Tag) {
    const ok = await this.confirmDialog.ask({
      title: 'Delete custom tag?',
      message: `Remove "${tag.name}" from your tag library and strip it from any projects or logs currently using it?`,
      confirmLabel: 'Delete Tag',
      danger: true,
    });
    if (!ok) return;
    await deleteTag(tag.id);
    this.dispatchEvent(new CustomEvent('data-changed', {detail: `Deleted tag "${tag.name}".`, bubbles: true, composed: true}));
    await this.refreshMeta();
  }

  private setTheme(pref: ThemePreference) {
    this.dispatchEvent(new CustomEvent('theme-change', {detail: pref, bubbles: true, composed: true}));
  }

  render() {
    const customTags = this.tags.filter((t) => !t.isBuiltIn);
    const builtInCount = this.tags.length - customTags.length;
    const q = this.tagSearch.trim().toLowerCase();
    const filteredBuiltIn = this.tags.filter(
      (t) => t.isBuiltIn && (!q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)),
    );
    const groupedBuiltIn = new Map<string, Tag[]>();
    for (const t of filteredBuiltIn) {
      const list = groupedBuiltIn.get(t.category) || [];
      list.push(t);
      groupedBuiltIn.set(t.category, list);
    }

    return html`
      <div class="sections">
        ${this.feedback
          ? html`<div class="notice notice-${this.feedback.kind}" role="status">${this.feedback.text}</div>`
          : null}
        ${this.busyMsg ? html`<div class="notice" role="status">${this.busyMsg}</div>` : null}

        <!-- Appearance & Install -->
        <section class="surface panel" aria-labelledby="appearance-heading">
          <h2 id="appearance-heading">Appearance & Offline App</h2>
          <div style="display:flex; flex-wrap:wrap; gap:1rem; align-items:center; justify-content:space-between;">
            <div>
              <div style="font-weight:600; font-size:0.93rem;">Color mode</div>
              <p class="muted small">Defaults to your browser or system preference.</p>
            </div>
            <div class="segmented" role="group" aria-label="Theme preference">
              ${(['system', 'light', 'dark'] as ThemePreference[]).map(
                (pref) => html`
                  <button
                    type="button"
                    aria-pressed=${this.themePreference === pref ? 'true' : 'false'}
                    @click=${() => this.setTheme(pref)}
                  >
                    ${pref === 'system' ? 'System' : pref === 'light' ? 'Light' : 'Dark'}
                  </button>
                `,
              )}
            </div>
          </div>

          ${!this.isInstalled && (this.canInstall || this.isIOS)
            ? html`
                <hr class="divider" />
                <div style="display:flex; flex-wrap:wrap; gap:1rem; align-items:center; justify-content:space-between;">
                  <div>
                    <div style="font-weight:600; font-size:0.93rem;">Install The Nerdy Potter</div>
                    <p class="muted small">
                      ${this.canInstall
                        ? 'Install locally for full-screen offline studio access.'
                        : 'In Safari, tap Share then Add to Home Screen to install offline.'}
                    </p>
                  </div>
                  ${this.canInstall
                    ? html`
                        <button
                          type="button"
                          class="btn-secondary btn-sm"
                          @click=${() => this.dispatchEvent(new CustomEvent('request-install', {bubbles: true, composed: true}))}
                        >
                          ${icons.install(16)} Install App
                        </button>
                      `
                    : null}
                </div>
              `
            : null}
        </section>

        <!-- Storage overview -->
        <section class="surface panel" aria-labelledby="storage-heading">
          <h2 id="storage-heading">Local Storage Overview</h2>
          <p class="muted small">Everything is stored privately in your browser's IndexedDB database with photos saved as binary blobs.</p>
          <div class="summary-grid">
            <div class="stat">
              <div class="stat-val">${this.summary.projects}</div>
              <div class="stat-label">Projects</div>
            </div>
            <div class="stat">
              <div class="stat-val">${this.summary.journalEntries}</div>
              <div class="stat-label">Journal entries</div>
            </div>
            <div class="stat">
              <div class="stat-val">${this.summary.testLogs}</div>
              <div class="stat-label">Test logs</div>
            </div>
            <div class="stat">
              <div class="stat-val">${this.summary.firingLogs}</div>
              <div class="stat-label">Firing logs</div>
            </div>
            <div class="stat">
              <div class="stat-val">${this.summary.media}</div>
              <div class="stat-label">Photos (${formatBytes(this.summary.mediaBytes)})</div>
            </div>
            <div class="stat">
              <div class="stat-val">${this.summary.tags}</div>
              <div class="stat-label">Tags (${this.summary.customTags} custom)</div>
            </div>
          </div>
        </section>

        <!-- Phase 2: Complete & Incremental Export / Import -->
        <section class="surface panel" aria-labelledby="backup-heading">
          <h2 id="backup-heading">Backup, Export & Import</h2>
          <p class="muted small">
            Export a complete snapshot of your entire notebook or an incremental update containing only records changed or deleted since your last export. Photos are embedded cleanly inside the backup file.
          </p>

          <div class="btn-row">
            <button type="button" class="btn-primary" ?disabled=${Boolean(this.busyMsg)} @click=${() => this.runExport('full')}>
              ${icons.download(16)} Complete Export
            </button>
            <button type="button" class="btn-secondary" ?disabled=${Boolean(this.busyMsg)} @click=${() => this.runExport('incremental')}>
              ${icons.download(16)} Incremental Export
            </button>
            <button type="button" class="btn-secondary" ?disabled=${Boolean(this.busyMsg)} @click=${() => this.fileInput.click()}>
              ${icons.upload(16)} Import Backup
            </button>
            <input
              id="import-file"
              class="hidden-input"
              type="file"
              accept=".json,application/json"
              @change=${this.handleImportFile}
            />
          </div>

          <div class="field-row" style="align-items:end;">
            <div class="field" style="max-width:260px;">
              <label for="inc-since">Incremental cutoff date</label>
              <input
                id="inc-since"
                type="date"
                .value=${this.incrementalSinceDate}
                @input=${(e: Event) => (this.incrementalSinceDate = (e.target as HTMLInputElement).value)}
              />
              <span class="field-hint">
                ${this.lastExportAt
                  ? `Last export checkpoint: ${formatDateTime(this.lastExportAt)}`
                  : 'No previous export yet — incremental export will use the selected date or include all records.'}
              </span>
            </div>
          </div>

          ${this.importPreview
            ? html`
                <div class="notice" style="background:var(--bg-canvas); display:flex; flex-direction:column; gap:0.85rem;">
                  <div>
                    <strong>Import preview</strong>
                    <div class="meta-line" style="margin-top:0.2rem;">
                      <span>${this.importPreview.archive.mode === 'full' ? 'Complete backup' : 'Incremental backup'}</span>
                      <span class="meta-sep" aria-hidden="true">·</span>
                      <span class="mono">Exported ${formatDateTime(this.importPreview.archive.exportedAt)}</span>
                      ${this.importPreview.archive.since
                        ? html`<span class="meta-sep" aria-hidden="true">·</span><span class="mono">Since ${formatDateTime(this.importPreview.archive.since)}</span>`
                        : null}
                    </div>
                  </div>

                  <div style="overflow-x:auto;">
                    <table class="diff-table">
                      <thead>
                        <tr>
                          <th>Store</th>
                          <th class="num">In file</th>
                          <th class="num">New</th>
                          <th class="num">Updated</th>
                          <th class="num">Unchanged</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${(
                          [
                            ['Projects', this.importPreview.counts.projects],
                            ['Journal entries', this.importPreview.counts.journalEntries],
                            ['Photos', this.importPreview.counts.media],
                            ['Tags', this.importPreview.counts.tags],
                            ['Test logs', this.importPreview.counts.testLogs],
                            ['Firing logs', this.importPreview.counts.firingLogs],
                          ] as const
                        ).map(
                          ([label, c]) => html`
                            <tr>
                              <td>${label}</td>
                              <td class="num">${c.total}</td>
                              <td class="num">${c.added}</td>
                              <td class="num">${c.updated}</td>
                              <td class="num">${c.skipped}</td>
                            </tr>
                          `,
                        )}
                      </tbody>
                    </table>
                  </div>
                  ${this.importPreview.counts.tombstones > 0
                    ? html`<p class="muted small">Includes <span class="mono">${this.importPreview.counts.tombstones}</span> deletion record(s) for incremental sync.</p>`
                    : null}

                  <div class="btn-row">
                    <button type="button" class="btn-primary" @click=${() => this.executeImport('merge')}>
                      Merge (Recommended)
                    </button>
                    <button type="button" class="btn-danger" @click=${() => this.executeImport('replace')}>
                      Replace All Local Data
                    </button>
                    <button type="button" class="btn-ghost" @click=${() => (this.importPreview = null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              `
            : null}

          ${this.exportHistory.length > 0
            ? html`
                <div style="margin-top:0.5rem;">
                  <div style="font-weight:600; font-size:0.9rem; margin-bottom:0.4rem;">Recent export history</div>
                  <div style="overflow-x:auto;">
                    <table class="history-table">
                      <thead>
                        <tr>
                          <th>Type</th>
                          <th>Date</th>
                          <th class="num">Projects</th>
                          <th class="num">Entries</th>
                          <th class="num">Photos</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${this.exportHistory.slice(0, 6).map(
                          (h) => html`
                            <tr>
                              <td>${h.mode === 'full' ? 'Complete' : 'Incremental'}</td>
                              <td class="mono">${formatDateTime(h.exportedAt)}</td>
                              <td class="num">${h.counts.projects}</td>
                              <td class="num">${h.counts.journalEntries}</td>
                              <td class="num">${h.counts.media}</td>
                            </tr>
                          `,
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              `
            : null}
        </section>

        <!-- Tag Manager -->
        <section class="surface panel" aria-labelledby="tags-heading">
          <h2 id="tags-heading">Tag Library</h2>
          <p class="muted small">
            Includes <span class="mono">${builtInCount}</span> built-in ceramic studio tags and <span class="mono">${customTags.length}</span> custom tag(s).
          </p>

          <form @submit=${this.handleAddTag} class="btn-row" style="align-items:end;">
            <div class="field" style="flex:1 1 200px;">
              <label for="new-custom-tag">Create custom tag</label>
              <input
                id="new-custom-tag"
                type="text"
                .value=${this.newTagName}
                @input=${(e: Event) => (this.newTagName = (e.target as HTMLInputElement).value)}
                placeholder="e.g., Studio Batch 4, Commission"
              />
            </div>
            <div class="field" style="flex:0 1 200px;">
              <label for="new-custom-cat">Category</label>
              <select
                id="new-custom-cat"
                .value=${this.newTagCategory}
                @change=${(e: Event) => (this.newTagCategory = (e.target as HTMLSelectElement).value as TagCategory)}
              >
                ${TAG_CATEGORIES.map((c) => html`<option value=${c}>${c}</option>`)}
              </select>
            </div>
            <button type="submit" class="btn-secondary">${icons.plus(16)} Add Tag</button>
          </form>

          ${customTags.length > 0
            ? html`
                <div>
                  <div style="font-weight:600; font-size:0.9rem; margin-bottom:0.45rem;">Your custom tags</div>
                  <div class="tag-row">
                    ${customTags.map(
                      (tag) => html`
                        <span class="custom-tag-item">
                          <span>${tag.name} <span class="muted small">(${tag.category})</span></span>
                          <button
                            type="button"
                            class="btn-ghost"
                            aria-label=${`Delete custom tag ${tag.name}`}
                            @click=${() => this.handleDeleteTag(tag)}
                          >
                            ${icons.trash(14)}
                          </button>
                        </span>
                      `,
                    )}
                  </div>
                </div>
              `
            : null}

          <hr class="divider" />

          <div class="field" style="max-width:300px;">
            <label for="browse-tags">Browse built-in tags</label>
            <input
              id="browse-tags"
              type="search"
              .value=${this.tagSearch}
              @input=${(e: Event) => (this.tagSearch = (e.target as HTMLInputElement).value)}
              placeholder="Search built-in tags..."
            />
          </div>

          <div class="tag-groups">
            ${[...groupedBuiltIn.entries()].map(
              ([cat, list]) => html`
                <div>
                  <div style="font-weight:600; font-size:0.84rem; color:var(--text-muted); margin-bottom:0.25rem;">${cat}</div>
                  <p class="small" style="color:var(--text-secondary);">${list.map((t) => t.name).join(' · ')}</p>
                </div>
              `,
            )}
          </div>
        </section>
      </div>

      <np-confirm-dialog></np-confirm-dialog>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-data-view': NpDataView;
  }
}
