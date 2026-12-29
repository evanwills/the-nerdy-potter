import {createBuiltInTags} from '../data/builtin-tags.ts';
import {
  getProjectStageIndex,
  PROJECT_STAGES,
  type ExportHistoryItem,
  type FiringLog,
  type JournalEntry,
  type MediaRecord,
  type MetaRecord,
  type Project,
  type ProjectStage,
  type RecipeIngredient,
  type Tag,
  type TestLog,
  type TestRecipe,
  type ThemePreference,
  type Tombstone,
  type TombstoneStore,
} from '../types/models.ts';
import {generateId, nowIso} from '../utils/format.ts';

const LEGACY_STAGE_TAG_MAP = new Map<string, ProjectStage>([
  ['tag-stage-idea', 'Planning'],
  ['tag-stage-wet', 'Wet / Fresh'],
  ['tag-stage-leather-hard', 'Leather hard'],
  ['tag-stage-bone-dry', 'Bone dry'],
  ['tag-stage-bisqued', 'Bisque'],
  ['tag-stage-glazed', 'Glaze firing'],
  ['tag-stage-seconds', 'Refiring'],
  ['tag-stage-finished', 'Finished'],
]);

export function normalizeProjectStage(value: unknown): ProjectStage {
  if (typeof value === 'string' && PROJECT_STAGES.includes(value as ProjectStage)) {
    return value as ProjectStage;
  }
  return 'Planning';
}

export function isLegacyStageTagId(id: string): boolean {
  return LEGACY_STAGE_TAG_MAP.has(id);
}

function resolveStageAndCleanTags(
  existingStage: unknown,
  tagIds: unknown,
): {stage: ProjectStage; tagIds: string[]; changed: boolean} {
  const safeIds = Array.isArray(tagIds) ? (tagIds as string[]) : [];
  let bestStage: ProjectStage = normalizeProjectStage(existingStage);
  let hasValidStage = typeof existingStage === 'string' && PROJECT_STAGES.includes(existingStage as ProjectStage);
  let changed = !hasValidStage;
  const cleanedIds: string[] = [];

  for (const id of safeIds) {
    const mappedStage = LEGACY_STAGE_TAG_MAP.get(id);
    if (mappedStage) {
      changed = true;
      if (!hasValidStage || getProjectStageIndex(mappedStage) > getProjectStageIndex(bestStage)) {
        bestStage = mappedStage;
        hasValidStage = true;
      }
    } else if (!cleanedIds.includes(id)) {
      cleanedIds.push(id);
    }
  }

  return {stage: bestStage, tagIds: cleanedIds, changed};
}

export function normalizeProject(project: Partial<Project> & {id: string}): Project {
  const resolved = resolveStageAndCleanTags(project.stage, project.tagIds);
  const ts = nowIso();
  return {
    id: project.id,
    title: project.title || '',
    stage: resolved.stage,
    clayTypes: Array.isArray(project.clayTypes) ? project.clayTypes : [],
    claysUsed: Array.isArray(project.claysUsed) ? project.claysUsed : [],
    tagIds: resolved.tagIds,
    notes: project.notes || '',
    coverMediaId: project.coverMediaId,
    createdAt: project.createdAt || ts,
    updatedAt: project.updatedAt || ts,
  };
}

export function normalizeJournalEntry(entry: Partial<JournalEntry> & {id: string; projectId: string}): JournalEntry {
  const resolved = resolveStageAndCleanTags(entry.stage, entry.tagIds);
  const ts = nowIso();
  return {
    ...(entry as JournalEntry),
    id: entry.id,
    projectId: entry.projectId,
    kind: entry.kind || 'note',
    stage: resolved.stage,
    occurredAt: entry.occurredAt || ts,
    index: typeof entry.index === 'number' && Number.isFinite(entry.index) ? entry.index : 10,
    tagIds: resolved.tagIds,
    notes: entry.notes || '',
    mediaIds: Array.isArray(entry.mediaIds) ? entry.mediaIds : [],
    createdAt: entry.createdAt || ts,
    updatedAt: entry.updatedAt || ts,
  };
}

export const DB_NAME = 'nerdy-potter-db';
export const DB_VERSION = 1;

export type StoreName =
  | 'projects'
  | 'journalEntries'
  | 'media'
  | 'tags'
  | 'testLogs'
  | 'firingLogs'
  | 'tombstones'
  | 'meta';

let dbPromise: Promise<IDBDatabase> | null = null;

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB request failed'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

export async function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;

      if (!db.objectStoreNames.contains('projects')) {
        const s = db.createObjectStore('projects', {keyPath: 'id'});
        s.createIndex('updatedAt', 'updatedAt', {unique: false});
      }
      if (!db.objectStoreNames.contains('journalEntries')) {
        const s = db.createObjectStore('journalEntries', {keyPath: 'id'});
        s.createIndex('projectId', 'projectId', {unique: false});
        s.createIndex('updatedAt', 'updatedAt', {unique: false});
      }
      if (!db.objectStoreNames.contains('media')) {
        const s = db.createObjectStore('media', {keyPath: 'id'});
        s.createIndex('updatedAt', 'updatedAt', {unique: false});
      }
      if (!db.objectStoreNames.contains('tags')) {
        const s = db.createObjectStore('tags', {keyPath: 'id'});
        s.createIndex('category', 'category', {unique: false});
        s.createIndex('name', 'name', {unique: false});
      }
      if (!db.objectStoreNames.contains('testLogs')) {
        const s = db.createObjectStore('testLogs', {keyPath: 'id'});
        s.createIndex('updatedAt', 'updatedAt', {unique: false});
      }
      if (!db.objectStoreNames.contains('firingLogs')) {
        const s = db.createObjectStore('firingLogs', {keyPath: 'id'});
        s.createIndex('updatedAt', 'updatedAt', {unique: false});
      }
      if (!db.objectStoreNames.contains('tombstones')) {
        const s = db.createObjectStore('tombstones', {keyPath: 'id'});
        s.createIndex('deletedAt', 'deletedAt', {unique: false});
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', {keyPath: 'key'});
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Could not open IndexedDB'));
    };
  });

  const db = await dbPromise;
  await seedBuiltInTagsIfNeeded(db);
  return db;
}

async function seedBuiltInTagsIfNeeded(db: IDBDatabase): Promise<void> {
  const tx = db.transaction(
    ['meta', 'tags', 'projects', 'journalEntries', 'testLogs', 'firingLogs'],
    'readwrite',
  );
  const metaStore = tx.objectStore('meta');
  const tagStore = tx.objectStore('tags');
  const seededV1 = await requestToPromise<MetaRecord | undefined>(metaStore.get('builtInTagsSeededV1'));
  const migratedV2 = await requestToPromise<MetaRecord | undefined>(metaStore.get('builtInTagsMigratedV2'));

  if (seededV1?.value !== true) {
    const seeds = createBuiltInTags();
    for (const tag of seeds) {
      const current = await requestToPromise<Tag | undefined>(tagStore.get(tag.id));
      if (!current) {
        tagStore.put(tag);
      }
    }
    metaStore.put({key: 'builtInTagsSeededV1', value: true});
  }

  if (migratedV2?.value !== true) {
    const replacementMap = new Map<string, string>([
      ['tag-firing-cone-04', 'tag-firing-earthenware'],
      ['tag-firing-cone-06', 'tag-firing-bisque'],
      ['tag-firing-cone-6', 'tag-firing-mid-fire'],
      ['tag-firing-cone-10', 'tag-firing-stoneware'],
    ]);

    const seeds = createBuiltInTags();
    const newIds = new Set(replacementMap.values());
    for (const tag of seeds) {
      if (newIds.has(tag.id)) {
        tagStore.put(tag);
      }
    }

    for (const oldId of replacementMap.keys()) {
      tagStore.delete(oldId);
    }

    const remapStore = async (storeName: StoreName) => {
      const store = tx.objectStore(storeName);
      const items = await requestToPromise<Array<{tagIds?: string[]; updatedAt?: string}>>(store.getAll());
      const ts = nowIso();
      for (const item of items) {
        if (!Array.isArray(item.tagIds) || item.tagIds.length === 0) continue;
        let changed = false;
        const nextIds: string[] = [];
        for (const id of item.tagIds) {
          const mapped = replacementMap.get(id);
          if (mapped) {
            changed = true;
            if (!nextIds.includes(mapped)) nextIds.push(mapped);
          } else if (!nextIds.includes(id)) {
            nextIds.push(id);
          }
        }
        if (changed) {
          item.tagIds = nextIds;
          item.updatedAt = ts;
          store.put(item);
        }
      }
    };

    await remapStore('projects');
    await remapStore('journalEntries');
    await remapStore('testLogs');
    await remapStore('firingLogs');

    metaStore.put({key: 'builtInTagsMigratedV2', value: true});
  }

  const migratedV3 = await requestToPromise<MetaRecord | undefined>(metaStore.get('builtInTagsMigratedV3'));
  if (migratedV3?.value !== true) {
    const seeds = createBuiltInTags();
    for (const tag of seeds) {
      const current = await requestToPromise<Tag | undefined>(tagStore.get(tag.id));
      if (!current) {
        tagStore.put(tag);
      }
    }
    metaStore.put({key: 'builtInTagsMigratedV3', value: true});
  }

  const migratedV4 = await requestToPromise<MetaRecord | undefined>(metaStore.get('builtInTagsMigratedV4'));
  if (migratedV4?.value !== true) {
    const ts = nowIso();

    // Migrate legacy Stage tags on projects and journal entries into explicit `stage` field
    const projectStore = tx.objectStore('projects');
    const allProjects = await requestToPromise<Project[]>(projectStore.getAll());
    for (const proj of allProjects || []) {
      const res = resolveStageAndCleanTags(proj.stage, proj.tagIds);
      if (res.changed) {
        proj.stage = res.stage;
        proj.tagIds = res.tagIds;
        proj.updatedAt = ts;
        projectStore.put(proj);
      }
    }

    const entryStore = tx.objectStore('journalEntries');
    const allEntries = await requestToPromise<JournalEntry[]>(entryStore.getAll());
    for (const entry of allEntries || []) {
      const res = resolveStageAndCleanTags(entry.stage, entry.tagIds);
      if (res.changed) {
        entry.stage = res.stage;
        entry.tagIds = res.tagIds;
        entry.updatedAt = ts;
        entryStore.put(entry);
      }
    }

    // Strip legacy built-in stage tag IDs from tests and firings
    for (const storeName of ['testLogs', 'firingLogs'] as const) {
      const store = tx.objectStore(storeName);
      const items = await requestToPromise<Array<{tagIds?: string[]; updatedAt?: string}>>(store.getAll());
      for (const item of items || []) {
        if (!Array.isArray(item.tagIds)) continue;
        const filtered = item.tagIds.filter((id) => !LEGACY_STAGE_TAG_MAP.has(id));
        if (filtered.length !== item.tagIds.length) {
          item.tagIds = filtered;
          item.updatedAt = ts;
          store.put(item);
        }
      }
    }

    // Remove built-in Stage tags; move any user-created Stage tags to Custom so nothing is lost
    for (const oldId of LEGACY_STAGE_TAG_MAP.keys()) {
      tagStore.delete(oldId);
    }
    const allTags = await requestToPromise<Tag[]>(tagStore.getAll());
    for (const tag of allTags || []) {
      if ((tag.category as string) === 'Stage') {
        if (tag.isBuiltIn) {
          tagStore.delete(tag.id);
        } else {
          tag.category = 'Custom';
          tag.updatedAt = ts;
          tagStore.put(tag);
        }
      }
    }

    metaStore.put({key: 'builtInTagsMigratedV4', value: true});
  }

  await txDone(tx);
}

// Generic helpers
export async function getAll<T>(storeName: StoreName): Promise<T[]> {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readonly');
  const res = await requestToPromise<T[]>(tx.objectStore(storeName).getAll());
  return res || [];
}

export async function getById<T>(storeName: StoreName, id: string): Promise<T | undefined> {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readonly');
  return requestToPromise<T | undefined>(tx.objectStore(storeName).get(id));
}

async function putRecord<T>(storeName: StoreName, record: T): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  tx.objectStore(storeName).put(record);
  await txDone(tx);
}

function makeTombstone(store: TombstoneStore, recordId: string): Tombstone {
  return {
    id: `tomb-${store}-${recordId}`,
    store,
    recordId,
    deletedAt: nowIso(),
  };
}

// Meta
export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const db = await openDB();
  const tx = db.transaction('meta', 'readonly');
  const rec = await requestToPromise<MetaRecord | undefined>(tx.objectStore('meta').get(key));
  return rec !== undefined ? (rec.value as T) : fallback;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await putRecord<MetaRecord>('meta', {key, value});
}

export async function getThemePreference(): Promise<ThemePreference> {
  return getMeta<ThemePreference>('themePreference', 'system');
}

export async function setThemePreference(pref: ThemePreference): Promise<void> {
  await setMeta('themePreference', pref);
  try {
    localStorage.setItem('np-theme-pref', pref);
  } catch {
    // ignore storage quota errors
  }
}

export async function getExportHistory(): Promise<ExportHistoryItem[]> {
  return getMeta<ExportHistoryItem[]>('exportHistory', []);
}

export async function recordExportHistory(item: ExportHistoryItem): Promise<void> {
  const history = await getExportHistory();
  history.unshift(item);
  await setMeta('exportHistory', history.slice(0, 25));
  await setMeta('lastExportAt', item.exportedAt);
  if (item.mode === 'full') {
    await setMeta('lastFullExportAt', item.exportedAt);
  }
}

// Tags
export async function listTags(): Promise<Tag[]> {
  const tags = await getAll<Tag>('tags');
  return tags.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}

export async function saveTag(tag: Tag): Promise<Tag> {
  const next: Tag = {...tag, updatedAt: nowIso()};
  await putRecord('tags', next);
  return next;
}

export async function createCustomTag(name: string, category: Tag['category'] = 'Custom'): Promise<Tag> {
  const ts = nowIso();
  const tag: Tag = {
    id: generateId('tag'),
    name: name.trim(),
    category,
    isBuiltIn: false,
    createdAt: ts,
    updatedAt: ts,
  };
  await putRecord('tags', tag);
  return tag;
}

export async function deleteTag(tagId: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(['tags', 'projects', 'journalEntries', 'testLogs', 'firingLogs', 'tombstones'], 'readwrite');
  const tag = await requestToPromise<Tag | undefined>(tx.objectStore('tags').get(tagId));
  if (!tag || tag.isBuiltIn) {
    await txDone(tx);
    return;
  }

  const ts = nowIso();
  const cleanStore = async <T extends {tagIds: string[]; updatedAt: string}>(name: StoreName) => {
    const store = tx.objectStore(name);
    const items = await requestToPromise<T[]>(store.getAll());
    for (const item of items) {
      if (item.tagIds?.includes(tagId)) {
        item.tagIds = item.tagIds.filter((id) => id !== tagId);
        item.updatedAt = ts;
        store.put(item);
      }
    }
  };

  await cleanStore<Project>('projects');
  await cleanStore<JournalEntry>('journalEntries');
  await cleanStore<TestLog>('testLogs');
  await cleanStore<FiringLog>('firingLogs');

  tx.objectStore('tags').delete(tagId);
  tx.objectStore('tombstones').put(makeTombstone('tags', tagId));
  await txDone(tx);
}

// Media (binary Blobs)
export async function saveMedia(record: Omit<MediaRecord, 'createdAt' | 'updatedAt'> & Partial<Pick<MediaRecord, 'createdAt' | 'updatedAt'>>): Promise<MediaRecord> {
  const ts = nowIso();
  const next: MediaRecord = {
    id: record.id || generateId('media'),
    blob: record.blob,
    mimeType: record.mimeType || record.blob.type || 'image/jpeg',
    width: record.width || 0,
    height: record.height || 0,
    sizeBytes: record.blob.size,
    caption: record.caption,
    altText: record.altText || 'Studio photograph',
    createdAt: record.createdAt || ts,
    updatedAt: ts,
  };
  await putRecord('media', next);
  return next;
}

export async function getMedia(id: string): Promise<MediaRecord | undefined> {
  return getById<MediaRecord>('media', id);
}

export async function deleteMedia(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(['media', 'tombstones'], 'readwrite');
  tx.objectStore('media').delete(id);
  tx.objectStore('tombstones').put(makeTombstone('media', id));
  await txDone(tx);
}

// Projects
export async function listProjects(): Promise<Project[]> {
  const projects = await getAll<Project>('projects');
  return projects
    .map((p) => normalizeProject(p))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getProject(id: string): Promise<Project | undefined> {
  const proj = await getById<Project>('projects', id);
  return proj ? normalizeProject(proj) : undefined;
}

export async function saveProject(project: Project): Promise<Project> {
  const next: Project = {...normalizeProject(project), updatedAt: nowIso()};
  await putRecord('projects', next);
  return next;
}

export async function deleteProject(projectId: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(['projects', 'journalEntries', 'media', 'tombstones'], 'readwrite');
  const entryStore = tx.objectStore('journalEntries');
  const tombStore = tx.objectStore('tombstones');
  const mediaStore = tx.objectStore('media');

  const entries = await requestToPromise<JournalEntry[]>(entryStore.index('projectId').getAll(projectId));
  for (const entry of entries) {
    for (const mid of entry.mediaIds || []) {
      mediaStore.delete(mid);
      tombStore.put(makeTombstone('media', mid));
    }
    entryStore.delete(entry.id);
    tombStore.put(makeTombstone('journalEntries', entry.id));
  }

  tx.objectStore('projects').delete(projectId);
  tombStore.put(makeTombstone('projects', projectId));
  await txDone(tx);
}

// Journal Entries
export async function listJournalEntries(projectId: string): Promise<JournalEntry[]> {
  const db = await openDB();
  const tx = db.transaction('journalEntries', 'readonly');
  const idx = tx.objectStore('journalEntries').index('projectId');
  const entries = await requestToPromise<JournalEntry[]>(idx.getAll(projectId));
  return (entries || [])
    .map((e) => normalizeJournalEntry(e))
    .sort((a, b) => a.index - b.index || a.occurredAt.localeCompare(b.occurredAt));
}

export async function listAllJournalEntries(): Promise<JournalEntry[]> {
  const entries = await getAll<JournalEntry>('journalEntries');
  return entries.map((e) => normalizeJournalEntry(e));
}

export interface SaveJournalEntryOptions {
  /** Explicitly overrides the parent project's stage when saved. */
  projectStage?: ProjectStage;
}

export async function saveJournalEntry(
  entry: JournalEntry,
  options?: SaveJournalEntryOptions,
): Promise<JournalEntry> {
  const ts = nowIso();
  const next: JournalEntry = {...normalizeJournalEntry(entry), updatedAt: ts};
  const db = await openDB();
  const tx = db.transaction(['journalEntries', 'projects'], 'readwrite');
  const entryStore = tx.objectStore('journalEntries');
  const projectStore = tx.objectStore('projects');

  const existingEntry = await requestToPromise<JournalEntry | undefined>(entryStore.get(next.id));
  const isNewEntry = !existingEntry;
  entryStore.put(next);

  const rawProject = await requestToPromise<Project | undefined>(projectStore.get(next.projectId));
  if (rawProject) {
    const project = normalizeProject(rawProject);
    project.updatedAt = ts;
    if (!project.coverMediaId && next.mediaIds.length > 0) {
      project.coverMediaId = next.mediaIds[0];
    }
    if (options?.projectStage) {
      project.stage = normalizeProjectStage(options.projectStage);
    } else if (
      isNewEntry &&
      getProjectStageIndex(next.stage) > getProjectStageIndex(project.stage)
    ) {
      project.stage = next.stage;
    }
    projectStore.put(project);
  }
  await txDone(tx);
  return next;
}

export async function deleteJournalEntry(entryId: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(['journalEntries', 'media', 'tombstones', 'projects'], 'readwrite');
  const entry = await requestToPromise<JournalEntry | undefined>(tx.objectStore('journalEntries').get(entryId));
  if (entry) {
    for (const mid of entry.mediaIds || []) {
      tx.objectStore('media').delete(mid);
      tx.objectStore('tombstones').put(makeTombstone('media', mid));
    }
    tx.objectStore('journalEntries').delete(entryId);
    tx.objectStore('tombstones').put(makeTombstone('journalEntries', entryId));
    const project = await requestToPromise<Project | undefined>(tx.objectStore('projects').get(entry.projectId));
    if (project) {
      project.updatedAt = nowIso();
      if (project.coverMediaId && entry.mediaIds.includes(project.coverMediaId)) {
        project.coverMediaId = undefined;
      }
      tx.objectStore('projects').put(project);
    }
  }
  await txDone(tx);
}

export async function swapJournalEntryOrder(
  projectId: string,
  entryIdA: string,
  entryIdB: string,
): Promise<JournalEntry[]> {
  const entries = await listJournalEntries(projectId);
  const idxA = entries.findIndex((e) => e.id === entryIdA);
  const idxB = entries.findIndex((e) => e.id === entryIdB);
  if (idxA === -1 || idxB === -1) return entries;

  const swapped = [...entries];
  [swapped[idxA], swapped[idxB]] = [swapped[idxB], swapped[idxA]];

  const ts = nowIso();
  const db = await openDB();
  const tx = db.transaction(['journalEntries', 'projects'], 'readwrite');
  const store = tx.objectStore('journalEntries');
  swapped.forEach((entry, i) => {
    const newIndex = (i + 1) * 10;
    if (entry.index !== newIndex) {
      entry.index = newIndex;
      entry.updatedAt = ts;
      store.put(entry);
    }
  });
  const project = await requestToPromise<Project | undefined>(tx.objectStore('projects').get(projectId));
  if (project) {
    project.updatedAt = ts;
    tx.objectStore('projects').put(project);
  }
  await txDone(tx);
  return swapped;
}

export function nextJournalIndex(entries: JournalEntry[]): number {
  if (entries.length === 0) return 10;
  const maxIdx = Math.max(...entries.map((e) => e.index));
  return Math.floor(maxIdx / 10) * 10 + 10;
}

/**
 * Enforces the cookbook recipe invariant:
 * - Every ingredient is measured by non-negative mass.
 * - The final ingredient is ALWAYS Water (`isWater: true`).
 */
export function normalizeRecipeIngredients(
  ingredients?: RecipeIngredient[],
): RecipeIngredient[] {
  const safeList = Array.isArray(ingredients) ? ingredients : [];
  const dry: RecipeIngredient[] = [];
  let waterMass = 0;
  let waterId: string | undefined;

  for (const item of safeList) {
    if (!item || typeof item !== 'object') continue;
    const rawMass = Number(item.mass);
    const mass = Number.isFinite(rawMass) && rawMass >= 0 ? rawMass : 0;
    const name = typeof item.name === 'string' ? item.name.trim() : '';

    if (item.isWater || name.toLowerCase() === 'water') {
      waterMass += mass;
      waterId = waterId || item.id;
    } else {
      dry.push({
        id: item.id || generateId('ing'),
        name,
        mass,
      });
    }
  }

  return [
    ...dry,
    {
      id: waterId || generateId('ing-water'),
      name: 'Water',
      mass: Math.round(waterMass * 1000) / 1000,
      isWater: true,
    },
  ];
}

export function createDefaultTestRecipe(): TestRecipe {
  return {
    unit: 'g',
    yieldLabel: '',
    ingredients: [
      {id: generateId('ing'), name: '', mass: 0},
      {id: generateId('ing-water'), name: 'Water', mass: 0, isWater: true},
    ],
    method: '',
  };
}

export function normalizeTestLog(log: Partial<TestLog> & {id: string}): TestLog {
  const rawRecipe = log.recipe;
  const unit = rawRecipe?.unit === 'kg' || rawRecipe?.unit === 'oz' || rawRecipe?.unit === 'lb' ? rawRecipe.unit : 'g';
  const recipe: TestRecipe = {
    unit,
    yieldLabel: typeof rawRecipe?.yieldLabel === 'string' ? rawRecipe.yieldLabel : '',
    ingredients: normalizeRecipeIngredients(rawRecipe?.ingredients),
    method: typeof rawRecipe?.method === 'string' ? rawRecipe.method : '',
  };

  return {
    id: log.id,
    title: log.title || '',
    medium: log.medium || 'Glaze',
    coneTarget: log.coneTarget || '6',
    firingType: log.firingType || 'Test Firing',
    recipe,
    tagIds: Array.isArray(log.tagIds) ? log.tagIds : [],
    notes: log.notes || '',
    mediaIds: Array.isArray(log.mediaIds) ? log.mediaIds : [],
    testedAt: log.testedAt || nowIso(),
    createdAt: log.createdAt || nowIso(),
    updatedAt: log.updatedAt || nowIso(),
  };
}

// Recipe Test Logs
export async function listTestLogs(): Promise<TestLog[]> {
  const items = await getAll<TestLog>('testLogs');
  return items
    .map((item) => normalizeTestLog(item))
    .sort((a, b) => b.testedAt.localeCompare(a.testedAt));
}

export async function saveTestLog(log: TestLog): Promise<TestLog> {
  const normalized = normalizeTestLog(log);
  const next: TestLog = {...normalized, updatedAt: nowIso()};
  await putRecord('testLogs', next);
  return next;
}

export async function deleteTestLog(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(['testLogs', 'media', 'tombstones'], 'readwrite');
  const log = await requestToPromise<TestLog | undefined>(tx.objectStore('testLogs').get(id));
  if (log) {
    for (const mid of log.mediaIds || []) {
      tx.objectStore('media').delete(mid);
      tx.objectStore('tombstones').put(makeTombstone('media', mid));
    }
  }
  tx.objectStore('testLogs').delete(id);
  tx.objectStore('tombstones').put(makeTombstone('testLogs', id));
  await txDone(tx);
}

// Simple Firing Logs
export async function listFiringLogs(): Promise<FiringLog[]> {
  const items = await getAll<FiringLog>('firingLogs');
  return items.sort((a, b) => b.firedAt.localeCompare(a.firedAt));
}

export async function saveFiringLog(log: FiringLog): Promise<FiringLog> {
  const next: FiringLog = {...log, updatedAt: nowIso()};
  await putRecord('firingLogs', next);
  return next;
}

export async function deleteFiringLog(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(['firingLogs', 'media', 'tombstones'], 'readwrite');
  const log = await requestToPromise<FiringLog | undefined>(tx.objectStore('firingLogs').get(id));
  if (log) {
    for (const mid of log.mediaIds || []) {
      tx.objectStore('media').delete(mid);
      tx.objectStore('tombstones').put(makeTombstone('media', mid));
    }
  }
  tx.objectStore('firingLogs').delete(id);
  tx.objectStore('tombstones').put(makeTombstone('firingLogs', id));
  await txDone(tx);
}

export async function getStorageSummary(): Promise<{
  projects: number;
  journalEntries: number;
  media: number;
  mediaBytes: number;
  tags: number;
  customTags: number;
  testLogs: number;
  firingLogs: number;
  tombstones: number;
}> {
  const [projects, journalEntries, media, tags, testLogs, firingLogs, tombstones] = await Promise.all([
    getAll<Project>('projects'),
    getAll<JournalEntry>('journalEntries'),
    getAll<MediaRecord>('media'),
    getAll<Tag>('tags'),
    getAll<TestLog>('testLogs'),
    getAll<FiringLog>('firingLogs'),
    getAll<Tombstone>('tombstones'),
  ]);
  const mediaBytes = media.reduce((sum, m) => sum + (m.sizeBytes || m.blob?.size || 0), 0);
  return {
    projects: projects.length,
    journalEntries: journalEntries.length,
    media: media.length,
    mediaBytes,
    tags: tags.length,
    customTags: tags.filter((t) => !t.isBuiltIn).length,
    testLogs: testLogs.length,
    firingLogs: firingLogs.length,
    tombstones: tombstones.length,
  };
}
