import {LitElement, css, html} from 'lit';
import {customElement, query, state} from 'lit/decorators.js';
import {
  deleteJournalEntry,
  deleteProject,
  getThemePreference,
  listAllJournalEntries,
  listFiringLogs,
  listJournalEntries,
  listProjects,
  listTags,
  listTestLogs,
  nextJournalIndex,
  saveProject,
  setThemePreference,
  swapJournalEntryOrder,
} from './db/database.ts';
import {sharedStyles} from './styles/shared.ts';
import type {
  AppRoute,
  FiringLog,
  JournalEntry,
  JournalEntryKind,
  Project,
  ProjectStage,
  Tag,
  TestLog,
  ThemePreference,
} from './types/models.ts';
import {icons} from './utils/icons.ts';
import './components/np-confirm-dialog.ts';
import type {NpConfirmDialog} from './components/np-confirm-dialog.ts';
import './components/np-entry-dialog.ts';
import type {NpEntryDialog} from './components/np-entry-dialog.ts';
import './components/np-project-dialog.ts';
import type {NpProjectDialog} from './components/np-project-dialog.ts';
import './views/np-data-view.ts';
import type {NpDataView} from './views/np-data-view.ts';
import './views/np-firings-view.ts';
import type {NpFiringsView} from './views/np-firings-view.ts';
import './views/np-project-detail-view.ts';
import './views/np-projects-view.ts';
import './views/np-tests-view.ts';
import type {NpTestsView} from './views/np-tests-view.ts';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

@customElement('nerdy-potter-app')
export class NerdyPotterApp extends LitElement {
  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
        min-height: 100dvh;
        background: var(--bg-canvas);
      }

      .skip-link {
        position: fixed;
        top: -80px;
        left: 12px;
        z-index: 200;
        padding: 0.65rem 1rem;
        background: var(--accent);
        color: var(--text-on-accent);
        font-weight: 600;
        border-radius: var(--radius-sm);
        text-decoration: none;
        transition: top var(--dur-fast) var(--ease-out);
      }
      .skip-link:focus {
        top: 12px;
      }

      .app-shell {
        display: grid;
        grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
        min-height: 100dvh;
      }

      /* Desktop Left Navigation Rail */
      aside.sidebar {
        position: sticky;
        top: 0;
        height: 100dvh;
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
        padding: 1.25rem 1rem;
        background: var(--bg-surface);
        border-right: 1px solid var(--border);
      }

      .brand {
        font-family: var(--font-display);
        font-size: 1.22rem;
        font-weight: 700;
        letter-spacing: -0.015em;
        color: var(--text-primary);
        text-decoration: none;
        white-space: nowrap;
        padding: 0.25rem 0.5rem;
        display: inline-flex;
        align-items: center;
        gap: 0.55rem;
      }
      .brand-mark {
        width: 26px;
        height: 26px;
        flex-shrink: 0;
        border-radius: var(--radius-xs);
      }

      nav.side-nav {
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
        flex: 1;
      }

      .nav-item {
        width: 100%;
        justify-content: flex-start;
        padding: 0.6rem 0.8rem;
        font-size: 0.92rem;
        font-weight: 500;
        color: var(--text-secondary);
        border-radius: var(--radius-sm);
        border: 1px solid transparent;
        background: transparent;
      }
      .nav-item:hover {
        background: var(--bg-subtle);
        color: var(--text-primary);
      }
      .nav-item[aria-current='page'] {
        background: var(--accent-subtle);
        color: var(--accent-text);
        font-weight: 600;
      }

      .sidebar-footer {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        padding-top: 0.85rem;
        border-top: 1px solid var(--border);
      }

      /* Main Area */
      .main-col {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      /* 3-zone top bar contract */
      header.topbar {
        position: sticky;
        top: 0;
        z-index: 30;
        height: var(--topbar-height);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1.25rem;
        padding: 0 2rem;
        background: var(--bg-canvas);
        border-bottom: 1px solid var(--border);
      }

      .topbar-title-zone {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        min-width: 0;
      }
      .mobile-brand-mark {
        display: none;
        width: 24px;
        height: 24px;
        border-radius: var(--radius-xs);
        flex-shrink: 0;
      }
      .topbar-title-zone h1 {
        font-size: 1.25rem;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .topbar-center {
        font-size: 0.85rem;
        color: var(--text-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .topbar-action {
        flex-shrink: 0;
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }

      main.content {
        width: 100%;
        max-width: var(--content-max);
        margin: 0 auto;
        padding: 1.75rem 2rem 3.5rem;
      }

      /* Mobile bottom tab bar — hidden on desktop */
      nav.mobile-nav {
        display: none;
      }

      /* Status toast & offline indicator */
      .toast {
        position: fixed;
        right: 1rem;
        bottom: 1rem;
        z-index: 120;
        padding: 0.65rem 1rem;
        background: var(--text-primary);
        color: var(--bg-canvas);
        border-radius: var(--radius-sm);
        box-shadow: var(--shadow-lg);
        font-size: 0.88rem;
        font-weight: 500;
        max-width: min(360px, calc(100vw - 2rem));
      }

      .offline-banner {
        position: fixed;
        left: 1rem;
        bottom: 1rem;
        z-index: 110;
        padding: 0.5rem 0.9rem;
        background: var(--warning-bg);
        color: var(--warning);
        border: 1px solid var(--warning);
        border-radius: var(--radius-sm);
        font-size: 0.82rem;
        font-weight: 600;
      }

      @media (max-width: 860px) {
        .app-shell {
          grid-template-columns: 1fr;
        }
        aside.sidebar {
          display: none;
        }
        header.topbar {
          height: 54px;
          padding: 0 1rem;
          gap: 0.75rem;
        }
        .mobile-brand-mark {
          display: block;
        }
        .topbar-center {
          display: none;
        }
        main.content {
          padding: 1.15rem 1rem calc(var(--mobile-nav-height) + env(safe-area-inset-bottom, 0px) + 1.5rem);
        }
        nav.mobile-nav {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 40;
          height: calc(var(--mobile-nav-height) + env(safe-area-inset-bottom, 0px));
          padding-bottom: env(safe-area-inset-bottom, 0px);
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          background: var(--bg-surface);
          border-top: 1px solid var(--border);
        }
        .mobile-tab {
          flex-direction: column;
          gap: 0.2rem;
          font-size: 0.7rem;
          font-weight: 500;
          min-height: 48px;
          padding: 0.35rem 0.25rem;
          border-radius: 0;
          border: 0;
          color: var(--text-muted);
        }
        .mobile-tab[aria-current='page'] {
          color: var(--accent-text);
          font-weight: 700;
        }
        .toast,
        .offline-banner {
          bottom: calc(var(--mobile-nav-height) + env(safe-area-inset-bottom, 0px) + 0.75rem);
        }
      }
    `,
  ];

  @query('np-project-dialog') private projectDialog!: NpProjectDialog;
  @query('np-entry-dialog') private entryDialog!: NpEntryDialog;
  @query('np-confirm-dialog') private confirmDialog!: NpConfirmDialog;
  @query('np-tests-view') private testsView?: NpTestsView;
  @query('np-firings-view') private firingsView?: NpFiringsView;
  @query('np-data-view') private dataView?: NpDataView;
  @query('#ios-install-dialog') private iosDialog?: HTMLDialogElement;
  @query('#main-content') private mainEl?: HTMLElement;

  @state() private route: AppRoute = 'projects';
  @state() private activeProjectId: string | null = null;
  @state() private projects: Project[] = [];
  @state() private allEntries: JournalEntry[] = [];
  @state() private activeEntries: JournalEntry[] = [];
  @state() private tags: Tag[] = [];
  @state() private testLogs: TestLog[] = [];
  @state() private firingLogs: FiringLog[] = [];
  @state() private themePreference: ThemePreference = 'system';
  @state() private loading = true;
  @state() private loadError = '';
  @state() private toastMsg = '';
  @state() private isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  // PWA install state
  @state() private deferredPrompt: BeforeInstallPromptEvent | null = null;
  @state() private isInstalled = false;
  @state() private isIOS = false;

  private toastTimer?: number;

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener('hashchange', this.handleHashChange);
    window.addEventListener('online', this.handleOnline);
    window.addEventListener('offline', this.handleOffline);
    window.addEventListener('beforeinstallprompt', this.handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', this.handleAppInstalled);

    this.isInstalled =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as {standalone?: boolean}).standalone === true;
    this.isIOS = /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());

    this.initApp();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener('hashchange', this.handleHashChange);
    window.removeEventListener('online', this.handleOnline);
    window.removeEventListener('offline', this.handleOffline);
    window.removeEventListener('beforeinstallprompt', this.handleBeforeInstallPrompt);
    window.removeEventListener('appinstalled', this.handleAppInstalled);
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
  }

  private handleOnline = () => {
    this.isOnline = true;
  };
  private handleOffline = () => {
    this.isOnline = false;
  };
  private handleBeforeInstallPrompt = (e: Event) => {
    e.preventDefault();
    this.deferredPrompt = e as BeforeInstallPromptEvent;
  };
  private handleAppInstalled = () => {
    this.isInstalled = true;
    this.deferredPrompt = null;
    this.showToast('The Nerdy Potter installed for offline use.');
  };

  private async initApp() {
    try {
      const pref = await getThemePreference();
      this.applyTheme(pref);
      this.syncRouteFromHash();
      await this.reloadAll();
    } catch {
      this.loadError = 'Could not open your local IndexedDB database. Please verify browser storage is allowed.';
    } finally {
      this.loading = false;
    }
  }

  private applyTheme(pref: ThemePreference) {
    this.themePreference = pref;
    const root = document.documentElement;
    if (pref === 'light' || pref === 'dark') {
      root.dataset.theme = pref;
      root.style.colorScheme = pref;
    } else {
      delete root.dataset.theme;
      root.style.colorScheme = 'light dark';
    }
  }

  private async handleThemeChange(pref: ThemePreference) {
    this.applyTheme(pref);
    await setThemePreference(pref);
  }

  private cycleThemeQuick() {
    const order: ThemePreference[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(this.themePreference) + 1) % order.length];
    this.handleThemeChange(next);
    this.showToast(`Theme: ${next.charAt(0).toUpperCase() + next.slice(1)}`);
  }

  private async triggerInstall() {
    if (this.deferredPrompt) {
      await this.deferredPrompt.prompt();
      const {outcome} = await this.deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        this.isInstalled = true;
        this.deferredPrompt = null;
      }
      return;
    }
    if (this.isIOS) {
      this.iosDialog?.showModal();
    }
  }

  private syncRouteFromHash() {
    const hash = window.location.hash.replace(/^#\/?/, '');
    if (hash.startsWith('project/')) {
      const id = decodeURIComponent(hash.slice('project/'.length));
      if (id) {
        this.route = 'project';
        this.activeProjectId = id;
        return;
      }
    }
    if (hash === 'tests' || hash === 'firings' || hash === 'data' || hash === 'projects') {
      this.route = hash;
      this.activeProjectId = null;
      return;
    }
    this.route = 'projects';
    this.activeProjectId = null;
  }

  private handleHashChange = () => {
    this.syncRouteFromHash();
    if (this.route === 'project' && this.activeProjectId) {
      this.loadActiveEntries(this.activeProjectId);
    }
    this.updateDocumentTitle();
  };

  private navigate(nextRoute: AppRoute, projectId?: string) {
    const apply = () => {
      this.route = nextRoute;
      this.activeProjectId = nextRoute === 'project' ? projectId || null : null;
      window.location.hash =
        nextRoute === 'project' && projectId
          ? `#/project/${encodeURIComponent(projectId)}`
          : `#/${nextRoute}`;
      if (nextRoute === 'project' && projectId) {
        this.loadActiveEntries(projectId);
      }
      if (nextRoute === 'data') {
        this.updateComplete.then(() => this.dataView?.refreshMeta());
      }
      this.updateDocumentTitle();
      window.scrollTo({top: 0});
      this.updateComplete.then(() => this.mainEl?.focus({preventScroll: true}));
    };

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as Document & {startViewTransition?: (cb: () => void) => void};
    if (doc.startViewTransition && !prefersReduced) {
      doc.startViewTransition(apply);
    } else {
      apply();
    }
  }

  private updateDocumentTitle() {
    const activeProject = this.projects.find((p) => p.id === this.activeProjectId);
    const label =
      this.route === 'project' && activeProject
        ? activeProject.title
        : this.route === 'tests'
          ? 'Tests'
          : this.route === 'firings'
            ? 'Firings'
            : this.route === 'data'
              ? 'Data & Settings'
              : 'Projects';
    document.title = `${label} — The Nerdy Potter`;
  }

  private async reloadAll() {
    const [projects, allEntries, tags, testLogs, firingLogs] = await Promise.all([
      listProjects(),
      listAllJournalEntries(),
      listTags(),
      listTestLogs(),
      listFiringLogs(),
    ]);
    this.projects = projects;
    this.allEntries = allEntries;
    this.tags = tags;
    this.testLogs = testLogs;
    this.firingLogs = firingLogs;

    if (this.route === 'project' && this.activeProjectId) {
      const exists = projects.some((p) => p.id === this.activeProjectId);
      if (exists) {
        this.activeEntries = await listJournalEntries(this.activeProjectId);
      } else {
        this.route = 'projects';
        this.activeProjectId = null;
        this.activeEntries = [];
      }
    }
    this.updateDocumentTitle();
    await this.updateComplete;
    this.dataView?.refreshMeta();
  }

  private async loadActiveEntries(projectId: string) {
    this.activeEntries = await listJournalEntries(projectId);
  }

  private showToast(message: string) {
    this.toastMsg = message;
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastMsg = '';
    }, 3200);
  }

  // Project & Journal handlers
  private async handleNewProject() {
    const saved = await this.projectDialog.open();
    if (saved) {
      await this.reloadAll();
      this.showToast(`Created "${saved.title}".`);
      this.navigate('project', saved.id);
    }
  }

  private async handleEditProject(project: Project) {
    const saved = await this.projectDialog.open(project);
    if (saved) {
      await this.reloadAll();
      this.showToast(`Updated "${saved.title}".`);
    }
  }

  private async handleDeleteProject(project: Project) {
    const ok = await this.confirmDialog.ask({
      title: 'Delete project?',
      message: `Delete "${project.title}" along with all of its journal entries and attached photos? This is recorded for incremental backup sync.`,
      confirmLabel: 'Delete Project',
      danger: true,
    });
    if (!ok) return;
    await deleteProject(project.id);
    await this.reloadAll();
    this.navigate('projects');
    this.showToast(`Deleted "${project.title}".`);
  }

  private async handleChangeProjectStage(project: Project, stage: ProjectStage) {
    if (project.stage === stage) return;
    await saveProject({...project, stage});
    await this.reloadAll();
    this.showToast(`Stage updated to "${stage}".`);
  }

  private async handleAddEntry(kind: JournalEntryKind = 'note', defaultIndex?: number) {
    if (!this.activeProjectId) return;
    const project = this.projects.find((p) => p.id === this.activeProjectId);
    const saved = await this.entryDialog.open({
      projectId: this.activeProjectId,
      projectStage: project?.stage,
      defaultKind: kind,
      defaultIndex: defaultIndex ?? nextJournalIndex(this.activeEntries),
    });
    if (saved) {
      await this.reloadAll();
      this.showToast('Journal entry saved.');
    }
  }

  private async handleEditEntry(entry: JournalEntry) {
    const project = this.projects.find((p) => p.id === entry.projectId);
    const saved = await this.entryDialog.open({
      projectId: entry.projectId,
      projectStage: project?.stage,
      entry,
    });
    if (saved) {
      await this.reloadAll();
      this.showToast('Journal entry updated.');
    }
  }

  private async handleDeleteEntry(entry: JournalEntry) {
    const ok = await this.confirmDialog.ask({
      title: 'Delete journal entry?',
      message: `Delete entry at index ${entry.index} and any photos attached to it?`,
      confirmLabel: 'Delete Entry',
      danger: true,
    });
    if (!ok) return;
    await deleteJournalEntry(entry.id);
    await this.reloadAll();
    this.showToast('Journal entry deleted.');
  }

  private async handleMoveEntry(entryId: string, direction: 'up' | 'down') {
    if (!this.activeProjectId) return;
    const idx = this.activeEntries.findIndex((e) => e.id === entryId);
    const neighborIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx === -1 || neighborIdx < 0 || neighborIdx >= this.activeEntries.length) return;
    await swapJournalEntryOrder(this.activeProjectId, entryId, this.activeEntries[neighborIdx].id);
    await this.reloadAll();
    this.showToast('Timeline order updated.');
  }

  private handlePrimaryTopAction() {
    if (this.route === 'projects') {
      this.handleNewProject();
    } else if (this.route === 'project') {
      this.handleAddEntry('note');
    } else if (this.route === 'tests') {
      this.testsView?.openForm();
    } else if (this.route === 'firings') {
      this.firingsView?.openForm();
    }
  }

  private getTopbarMeta(): {title: string; context: string; ctaLabel: string | null} {
    if (this.route === 'project') {
      const p = this.projects.find((item) => item.id === this.activeProjectId);
      return {
        title: p?.title || 'Project',
        context: `${this.activeEntries.length} ${this.activeEntries.length === 1 ? 'entry' : 'entries'}`,
        ctaLabel: 'Add Entry',
      };
    }
    if (this.route === 'tests') {
      return {
        title: 'Tests',
        context: `${this.testLogs.length} material ${this.testLogs.length === 1 ? 'test' : 'tests'}`,
        ctaLabel: 'New Test',
      };
    }
    if (this.route === 'firings') {
      return {
        title: 'Firings',
        context: `${this.firingLogs.length} kiln ${this.firingLogs.length === 1 ? 'run' : 'runs'}`,
        ctaLabel: 'New Firing',
      };
    }
    if (this.route === 'data') {
      return {
        title: 'Data & Settings',
        context: 'Offline IndexedDB storage',
        ctaLabel: null,
      };
    }
    return {
      title: 'Projects',
      context: `${this.projects.length} studio ${this.projects.length === 1 ? 'project' : 'projects'}`,
      ctaLabel: 'New Project',
    };
  }

  render() {
    const meta = this.getTopbarMeta();
    const activeProject = this.projects.find((p) => p.id === this.activeProjectId);
    const navItems: {route: AppRoute; label: string; icon: () => unknown}[] = [
      {route: 'projects', label: 'Projects', icon: () => icons.projects(18)},
      {route: 'tests', label: 'Tests', icon: () => icons.tests(18)},
      {route: 'firings', label: 'Firings', icon: () => icons.firings(18)},
      {route: 'data', label: 'Data & Settings', icon: () => icons.data(18)},
    ];

    const isRouteActive = (r: AppRoute) =>
      this.route === r || (r === 'projects' && this.route === 'project');

    return html`
      <a class="skip-link" href="#main-content">Skip to main content</a>

      <div class="app-shell">
        <aside class="sidebar" aria-label="Studio navigation">
          <a
            class="brand"
            href="#/projects"
            @click=${(e: Event) => {
              e.preventDefault();
              this.navigate('projects');
            }}
          >
            <img class="brand-mark" src="/icon.svg" alt="" width="26" height="26" />
            The Nerdy Potter
          </a>

          <nav class="side-nav" aria-label="Primary modes">
            ${navItems.map(
              (item) => html`
                <button
                  type="button"
                  class="nav-item"
                  aria-current=${isRouteActive(item.route) ? 'page' : 'false'}
                  @click=${() => this.navigate(item.route)}
                >
                  ${item.icon()}
                  ${item.label}
                </button>
              `,
            )}
          </nav>

          <div class="sidebar-footer">
            ${!this.isInstalled && (this.deferredPrompt || this.isIOS)
              ? html`
                  <button type="button" class="btn-secondary btn-sm" @click=${this.triggerInstall}>
                    ${icons.install(16)}
                    ${this.isIOS && !this.deferredPrompt ? 'Install on iOS' : 'Install App'}
                  </button>
                `
              : null}
            <button
              type="button"
              class="btn-ghost btn-sm"
              style="justify-content:flex-start;"
              aria-label=${`Color theme is ${this.themePreference}. Activate to cycle theme.`}
              @click=${this.cycleThemeQuick}
            >
              ${this.themePreference === 'dark' ? icons.moon(16) : icons.sun(16)}
              Theme: ${this.themePreference === 'system' ? 'System' : this.themePreference === 'light' ? 'Light' : 'Dark'}
            </button>
          </div>
        </aside>

        <div class="main-col">
          <header class="topbar">
            <div class="topbar-title-zone">
              <img class="mobile-brand-mark" src="/icon.svg" alt="" width="24" height="24" />
              <h1>${meta.title}</h1>
            </div>
            <div class="topbar-center mono">${meta.context}</div>
            <div class="topbar-action">
              ${meta.ctaLabel
                ? html`
                    <button type="button" class="btn-primary btn-sm" @click=${this.handlePrimaryTopAction}>
                      ${icons.plus(16)} ${meta.ctaLabel}
                    </button>
                  `
                : html`
                    <button
                      type="button"
                      class="btn-ghost btn-sm"
                      @click=${this.cycleThemeQuick}
                      aria-label=${`Switch theme from ${this.themePreference}`}
                    >
                      ${this.themePreference === 'dark' ? icons.moon(16) : icons.sun(16)}
                      ${this.themePreference === 'system' ? 'System' : this.themePreference === 'light' ? 'Light' : 'Dark'}
                    </button>
                  `}
            </div>
          </header>

          <main
            id="main-content"
            class="content"
            tabindex="-1"
            @tags-updated=${async () => {
              this.tags = await listTags();
            }}
            @data-changed=${async (e: CustomEvent<string>) => {
              await this.reloadAll();
              if (e.detail) this.showToast(e.detail);
            }}
            @theme-change=${(e: CustomEvent<ThemePreference>) => this.handleThemeChange(e.detail)}
            @request-install=${this.triggerInstall}
          >
            ${this.loading
              ? html`<div class="notice" role="status">Loading your local studio notebook...</div>`
              : this.loadError
                ? html`<div class="notice notice-danger" role="alert">${this.loadError}</div>`
                : this.route === 'projects'
                  ? html`
                      <np-projects-view
                        .projects=${this.projects}
                        .allEntries=${this.allEntries}
                        .tags=${this.tags}
                        @open-project=${(e: CustomEvent<string>) => this.navigate('project', e.detail)}
                        @new-project=${this.handleNewProject}
                      ></np-projects-view>
                    `
                  : this.route === 'project' && activeProject
                    ? html`
                        <np-project-detail-view
                          .project=${activeProject}
                          .entries=${this.activeEntries}
                          .tags=${this.tags}
                          @back-to-projects=${() => this.navigate('projects')}
                          @edit-project=${(e: CustomEvent<Project>) => this.handleEditProject(e.detail)}
                          @change-project-stage=${(e: CustomEvent<ProjectStage>) =>
                            this.handleChangeProjectStage(activeProject, e.detail)}
                          @delete-project=${(e: CustomEvent<Project>) => this.handleDeleteProject(e.detail)}
                          @add-entry=${(e: CustomEvent<{kind: JournalEntryKind; defaultIndex?: number}>) =>
                            this.handleAddEntry(e.detail.kind, e.detail.defaultIndex)}
                          @edit-entry=${(e: CustomEvent<JournalEntry>) => this.handleEditEntry(e.detail)}
                          @delete-entry=${(e: CustomEvent<JournalEntry>) => this.handleDeleteEntry(e.detail)}
                          @move-entry=${(e: CustomEvent<{entryId: string; direction: 'up' | 'down'}>) =>
                            this.handleMoveEntry(e.detail.entryId, e.detail.direction)}
                        ></np-project-detail-view>
                      `
                    : this.route === 'tests'
                      ? html`
                          <np-tests-view
                            .testLogs=${this.testLogs}
                            .tags=${this.tags}
                          ></np-tests-view>
                        `
                      : this.route === 'firings'
                        ? html`
                            <np-firings-view
                              .firingLogs=${this.firingLogs}
                              .tags=${this.tags}
                            ></np-firings-view>
                          `
                        : html`
                            <np-data-view
                              .tags=${this.tags}
                              .themePreference=${this.themePreference}
                              .canInstall=${Boolean(this.deferredPrompt)}
                              .isIOS=${this.isIOS}
                              .isInstalled=${this.isInstalled}
                            ></np-data-view>
                          `}
          </main>
        </div>
      </div>

      <!-- Mobile Bottom Navigation -->
      <nav class="mobile-nav" aria-label="Mobile studio navigation">
        ${navItems.map(
          (item) => html`
            <button
              type="button"
              class="mobile-tab"
              aria-current=${isRouteActive(item.route) ? 'page' : 'false'}
              @click=${() => this.navigate(item.route)}
            >
              ${item.icon()}
              <span>${item.route === 'data' ? 'Data' : item.label}</span>
            </button>
          `,
        )}
      </nav>

      <!-- Shared Root Dialogs -->
      <np-project-dialog .tags=${this.tags}></np-project-dialog>
      <np-entry-dialog .tags=${this.tags}></np-entry-dialog>
      <np-confirm-dialog></np-confirm-dialog>

      <dialog id="ios-install-dialog" data-size="narrow" aria-labelledby="ios-install-title">
        <div class="dialog-header">
          <h2 id="ios-install-title">Install on iPhone or iPad</h2>
          <button
            type="button"
            class="btn-ghost btn-icon"
            aria-label="Close install instructions"
            @click=${() => this.iosDialog?.close()}
          >
            ${icons.close(18)}
          </button>
        </div>
        <div class="dialog-body">
          <p>To install The Nerdy Potter for full-screen offline use on Safari:</p>
          <ol style="margin:0; padding-left:1.3rem; display:flex; flex-direction:column; gap:0.4rem;">
            <li>Tap the <strong>Share</strong> button in the Safari toolbar.</li>
            <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
            <li>Tap <strong>Add</strong> to finish installing.</li>
          </ol>
        </div>
        <div class="dialog-footer">
          <button type="button" class="btn-primary" @click=${() => this.iosDialog?.close()}>Done</button>
        </div>
      </dialog>

      ${!this.isOnline
        ? html`<div class="offline-banner" role="status">Offline mode — changes are saved locally.</div>`
        : null}

      <div aria-live="polite" aria-atomic="true">
        ${this.toastMsg ? html`<div class="toast">${this.toastMsg}</div>` : null}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'nerdy-potter-app': NerdyPotterApp;
  }
}
