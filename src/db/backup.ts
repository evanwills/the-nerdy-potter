import type {
  BackupArchive,
  FiringLog,
  ImportDiffSummary,
  JournalEntry,
  MediaRecord,
  Project,
  SerializedMedia,
  Tag,
  TestLog,
  Tombstone,
} from '../types/models.ts';
import {base64ToBlob, blobToBase64, generateId, nowIso} from '../utils/format.ts';
import {
  getAll,
  isLegacyStageTagId,
  normalizeJournalEntry,
  normalizeTestLog,
  normalizeProject,
  openDB,
  recordExportHistory,
} from './database.ts';

/**
 * Exports all records (full) or records updated/deleted after `since` (incremental).
 */
export async function buildBackupArchive(
  mode: 'full' | 'incremental',
  since?: string,
  onProgress?: (label: string) => void,
): Promise<BackupArchive> {
  onProgress?.('Reading local studio database...');
  const [projects, journalEntries, mediaRecords, tags, testLogs, firingLogs, tombstones] =
    await Promise.all([
      getAll<Project>('projects'),
      getAll<JournalEntry>('journalEntries'),
      getAll<MediaRecord>('media'),
      getAll<Tag>('tags'),
      getAll<TestLog>('testLogs'),
      getAll<FiringLog>('firingLogs'),
      getAll<Tombstone>('tombstones'),
    ]);

  const filterSince = <T extends {updatedAt: string}>(items: T[]): T[] => {
    if (mode === 'full' || !since) return items;
    return items.filter((item) => item.updatedAt > since);
  };

  const selProjects = filterSince(projects);
  const selEntries = filterSince(journalEntries);
  const selMedia = filterSince(mediaRecords);
  const selTags = filterSince(tags);
  const selTests = filterSince(testLogs);
  const selFirings = filterSince(firingLogs);
  const selTombstones =
    mode === 'full' || !since
      ? tombstones
      : tombstones.filter((t) => t.deletedAt > since);

  const serializedMedia: SerializedMedia[] = [];
  for (let i = 0; i < selMedia.length; i++) {
    const rec = selMedia[i];
    onProgress?.(`Encoding photo ${i + 1} of ${selMedia.length}...`);
    const dataBase64 = await blobToBase64(rec.blob);
    serializedMedia.push({
      id: rec.id,
      mimeType: rec.mimeType,
      width: rec.width,
      height: rec.height,
      sizeBytes: rec.sizeBytes || rec.blob.size,
      caption: rec.caption,
      altText: rec.altText,
      createdAt: rec.createdAt,
      updatedAt: rec.updatedAt,
      dataBase64,
    });
  }

  return {
    format: 'nerdy-potter-backup',
    schemaVersion: 1,
    mode,
    exportedAt: nowIso(),
    since: mode === 'incremental' ? since : undefined,
    data: {
      projects: selProjects,
      journalEntries: selEntries,
      media: serializedMedia,
      tags: selTags,
      testLogs: selTests,
      firingLogs: selFirings,
      tombstones: selTombstones,
    },
  };
}

export async function downloadBackupArchive(archive: BackupArchive): Promise<string> {
  const json = JSON.stringify(archive, null, 2);
  const blob = new Blob([json], {type: 'application/json'});
  const dateStamp = archive.exportedAt.slice(0, 10);
  const filename =
    archive.mode === 'full'
      ? `nerdy-potter-full-backup-${dateStamp}.json`
      : `nerdy-potter-incremental-${dateStamp}.json`;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  await recordExportHistory({
    id: generateId('exp'),
    mode: archive.mode,
    exportedAt: archive.exportedAt,
    since: archive.since,
    counts: {
      projects: archive.data.projects.length,
      journalEntries: archive.data.journalEntries.length,
      media: archive.data.media.length,
      tags: archive.data.tags.length,
      testLogs: archive.data.testLogs.length,
      firingLogs: archive.data.firingLogs.length,
      tombstones: archive.data.tombstones.length,
    },
  });

  return filename;
}

export function validateBackupArchive(raw: unknown): BackupArchive {
  if (!raw || typeof raw !== 'object') {
    throw new Error('The selected file is not a valid JSON object.');
  }
  const obj = raw as Partial<BackupArchive>;
  if (obj.format !== 'nerdy-potter-backup') {
    throw new Error('Unrecognized file format. Please select a Nerdy Potter backup JSON file.');
  }
  if (obj.schemaVersion !== 1) {
    throw new Error(`Unsupported backup schema version (${String(obj.schemaVersion)}).`);
  }
  if (!obj.data || typeof obj.data !== 'object') {
    throw new Error('Backup file is missing its data payload.');
  }
  const d = obj.data;
  const arrays = ['projects', 'journalEntries', 'media', 'tags', 'testLogs', 'firingLogs', 'tombstones'] as const;
  for (const key of arrays) {
    if (!Array.isArray(d[key])) {
      throw new Error(`Backup file is missing a valid "${key}" list.`);
    }
  }
  return obj as BackupArchive;
}

function diffByTimestamp<T extends {id: string; updatedAt: string}, U extends {id: string; updatedAt: string} = T>(
  incoming: T[],
  existing: U[],
): {total: number; added: number; updated: number; skipped: number} {
  const map = new Map(existing.map((e) => [e.id, e]));
  let added = 0;
  let updated = 0;
  let skipped = 0;
  for (const item of incoming) {
    const cur = map.get(item.id);
    if (!cur) {
      added++;
    } else if (item.updatedAt > cur.updatedAt) {
      updated++;
    } else {
      skipped++;
    }
  }
  return {total: incoming.length, added, updated, skipped};
}

export async function previewImportArchive(file: File): Promise<ImportDiffSummary> {
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Could not parse JSON. Make sure the file is not corrupted.');
  }
  const archive = validateBackupArchive(parsed);

  const [projects, journalEntries, media, tags, testLogs, firingLogs] = await Promise.all([
    getAll<Project>('projects'),
    getAll<JournalEntry>('journalEntries'),
    getAll<MediaRecord>('media'),
    getAll<Tag>('tags'),
    getAll<TestLog>('testLogs'),
    getAll<FiringLog>('firingLogs'),
  ]);

  return {
    archive,
    counts: {
      projects: diffByTimestamp(archive.data.projects, projects),
      journalEntries: diffByTimestamp(archive.data.journalEntries, journalEntries),
      media: diffByTimestamp(archive.data.media, media),
      tags: diffByTimestamp(archive.data.tags, tags),
      testLogs: diffByTimestamp(archive.data.testLogs, testLogs),
      firingLogs: diffByTimestamp(archive.data.firingLogs, firingLogs),
      tombstones: archive.data.tombstones.length,
    },
  };
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB request failed'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Import transaction failed'));
    tx.onabort = () => reject(tx.error || new Error('Import transaction aborted'));
  });
}

export async function applyImportArchive(
  archive: BackupArchive,
  strategy: 'merge' | 'replace',
): Promise<void> {
  const db = await openDB();
  const storeNames = ['projects', 'journalEntries', 'media', 'tags', 'testLogs', 'firingLogs', 'tombstones'] as const;

  // Pre-decode blobs outside IndexedDB transaction (transactions auto-commit on async gaps)
  const decodedMedia: MediaRecord[] = archive.data.media.map((m) => {
    const blob = base64ToBlob(m.dataBase64, m.mimeType);
    return {
      id: m.id,
      blob,
      mimeType: m.mimeType,
      width: m.width,
      height: m.height,
      sizeBytes: blob.size,
      caption: m.caption,
      altText: m.altText || 'Studio photograph',
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
    };
  });

  const normalizedTags = archive.data.tags
    .filter((tag) => !isLegacyStageTagId(tag.id) && !((tag.category as string) === 'Stage' && tag.isBuiltIn))
    .map((tag) =>
      (tag.category as string) === 'Stage' ? {...tag, category: 'Custom' as const} : tag,
    );
  const normalizedProjects = archive.data.projects.map((item) => normalizeProject(item));
  const normalizedEntries = archive.data.journalEntries.map((item) => normalizeJournalEntry(item));
  const normalizedTests = archive.data.testLogs.map((item) => ({
    ...normalizeTestLog(item),
    tagIds: (item.tagIds || []).filter((id) => !isLegacyStageTagId(id)),
  }));
  const normalizedFirings = archive.data.firingLogs.map((item) => ({
    ...item,
    tagIds: Array.isArray(item.tagIds) ? item.tagIds.filter((id) => !isLegacyStageTagId(id)) : [],
  }));

  const tx = db.transaction([...storeNames], 'readwrite');

  if (strategy === 'replace') {
    for (const name of storeNames) {
      tx.objectStore(name).clear();
    }
    for (const item of normalizedTags) tx.objectStore('tags').put(item);
    for (const item of normalizedProjects) tx.objectStore('projects').put(item);
    for (const item of normalizedEntries) tx.objectStore('journalEntries').put(item);
    for (const item of decodedMedia) tx.objectStore('media').put(item);
    for (const item of normalizedTests) tx.objectStore('testLogs').put(item);
    for (const item of normalizedFirings) tx.objectStore('firingLogs').put(item);
    for (const item of archive.data.tombstones) tx.objectStore('tombstones').put(item);
    await txDone(tx);
    return;
  }

  // Merge strategy: newest updatedAt wins + honor newer tombstones
  const mergeList = async <T extends {id: string; updatedAt: string}>(
    name: Exclude<(typeof storeNames)[number], 'tombstones'>,
    incoming: T[],
  ) => {
    const store = tx.objectStore(name);
    for (const item of incoming) {
      const existing = await requestToPromise<T | undefined>(store.get(item.id));
      if (!existing || item.updatedAt > existing.updatedAt) {
        store.put(item);
      }
    }
  };

  await mergeList('tags', normalizedTags);
  await mergeList('projects', normalizedProjects);
  await mergeList('journalEntries', normalizedEntries);
  await mergeList('media', decodedMedia);
  await mergeList('testLogs', normalizedTests);
  await mergeList('firingLogs', normalizedFirings);

  const tombStore = tx.objectStore('tombstones');
  for (const tomb of archive.data.tombstones) {
    tombStore.put(tomb);
    const target = tx.objectStore(tomb.store);
    const existing = await requestToPromise<{updatedAt?: string} | undefined>(target.get(tomb.recordId));
    if (existing && (!existing.updatedAt || tomb.deletedAt >= existing.updatedAt)) {
      target.delete(tomb.recordId);
    }
  }

  await txDone(tx);
}
