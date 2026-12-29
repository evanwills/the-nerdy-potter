export type ThemePreference = 'system' | 'light' | 'dark';

export type AppRoute = 'projects' | 'project' | 'tests' | 'firings' | 'data';

export type JournalEntryKind = 'note' | 'source' | 'glaze' | 'firing';

export type TempUnit = 'C' | 'F';

export type ConeState =
  | 'Standing'
  | 'Softening'
  | 'Self-Supporting'
  | 'Bent'
  | 'Flat'
  | 'Overfired';

export type FiringType =
  | 'Bisque'
  | 'Glaze'
  | 'Luster / Overglaze'
  | 'Raku'
  | 'Saggar'
  | 'Pit'
  | 'Wood'
  | 'Soda / Salt'
  | 'Test Firing'
  | 'Once-Fire'
  | 'Other';

export type Atmosphere =
  | 'Electric'
  | 'Oxidation'
  | 'Reduction'
  | 'Neutral'
  | 'Wood'
  | 'Raku'
  | 'Pit'
  | 'Soda / Salt';

export type TestMedium = 'Glaze' | 'Clay' | 'Slip' | 'Underglaze' | 'Engobe' | 'Other';

export type ProjectStage =
  | 'Planning'
  | 'In progress'
  | 'Wet / Fresh'
  | 'Leather hard'
  | 'Trimming'
  | 'Bone dry'
  | 'Bisque'
  | 'Glaze firing'
  | 'Refiring'
  | 'Finished';

export type TagCategory =
  | 'Forming'
  | 'Clay Body'
  | 'Firing'
  | 'Glaze & Surface'
  | 'Vessel Form'
  | 'Observations & Defects'
  | 'Custom';

export interface KilnPosition {
  /** Left to right: integer 0–100 */
  x: number;
  /** Front to back: integer 0–100 */
  y: number;
  /** Top to bottom: integer 0–100 */
  z: number;
}

export interface Project {
  id: string;
  title: string;
  stage: ProjectStage;
  clayTypes: string[];
  claysUsed: string[];
  tagIds: string[];
  notes: string;
  coverMediaId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  projectId: string;
  kind: JournalEntryKind;
  stage: ProjectStage;
  occurredAt: string;
  index: number;
  title?: string;
  tagIds: string[];
  notes: string;
  mediaIds: string[];

  // Source / Inspiration fields
  sourceUrl?: string;
  websiteUrl?: string;

  // Glaze / Slip fields
  layerNumber?: number;
  glazeName?: string;

  // Firing fields
  firingType?: FiringType;
  topTemp?: number;
  tempUnit?: TempUnit;
  coneNumber?: string;
  coneState?: ConeState;
  kilnPosition?: KilnPosition;

  createdAt: string;
  updatedAt: string;
}

export interface MediaRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  caption?: string;
  altText: string;
  createdAt: string;
  updatedAt: string;
}

export interface Tag {
  id: string;
  name: string;
  category: TagCategory;
  isBuiltIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MassUnit = 'g' | 'kg' | 'oz' | 'lb';

export interface RecipeIngredient {
  id: string;
  name: string;
  /** Always measured by mass in the recipe's MassUnit */
  mass: number;
  /** Marks the mandatory final water ingredient */
  isWater?: boolean;
}

export interface TestRecipe {
  /** Mass unit shared by every ingredient in this recipe */
  unit: MassUnit;
  /** Optional batch/yield description (e.g., "100 g test batch" or "1 L bucket") */
  yieldLabel?: string;
  /**
   * Ordered list of recipe ingredients measured by mass.
   * Invariant: the final item is always Water (`isWater: true`).
   */
  ingredients: RecipeIngredient[];
  /** Preparation and mixing instructions (CommonMark) */
  method?: string;
}

export interface TestLog {
  id: string;
  title: string;
  medium: TestMedium;
  coneTarget: string;
  firingType: FiringType;
  recipe: TestRecipe;
  tagIds: string[];
  notes: string;
  mediaIds: string[];
  testedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface FiringLog {
  id: string;
  title: string;
  firingType: FiringType;
  atmosphere: Atmosphere;
  topTemp?: number;
  tempUnit: TempUnit;
  coneNumber: string;
  coneState: ConeState;
  durationHours?: number;
  kilnName?: string;
  tagIds: string[];
  notes: string;
  mediaIds: string[];
  firedAt: string;
  createdAt: string;
  updatedAt: string;
}

export type TombstoneStore =
  | 'projects'
  | 'journalEntries'
  | 'media'
  | 'tags'
  | 'testLogs'
  | 'firingLogs';

export interface Tombstone {
  id: string;
  store: TombstoneStore;
  recordId: string;
  deletedAt: string;
}

export interface ExportHistoryItem {
  id: string;
  mode: 'full' | 'incremental';
  exportedAt: string;
  since?: string;
  counts: {
    projects: number;
    journalEntries: number;
    media: number;
    tags: number;
    testLogs: number;
    firingLogs: number;
    tombstones: number;
  };
}

export interface MetaRecord {
  key: string;
  value: unknown;
}

export interface SerializedMedia {
  id: string;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  caption?: string;
  altText: string;
  createdAt: string;
  updatedAt: string;
  dataBase64: string;
}

export interface BackupArchive {
  format: 'nerdy-potter-backup';
  schemaVersion: 1;
  mode: 'full' | 'incremental';
  exportedAt: string;
  since?: string;
  data: {
    projects: Project[];
    journalEntries: JournalEntry[];
    media: SerializedMedia[];
    tags: Tag[];
    testLogs: TestLog[];
    firingLogs: FiringLog[];
    tombstones: Tombstone[];
  };
}

export interface ImportDiffSummary {
  archive: BackupArchive;
  counts: {
    projects: {total: number; added: number; updated: number; skipped: number};
    journalEntries: {total: number; added: number; updated: number; skipped: number};
    media: {total: number; added: number; updated: number; skipped: number};
    tags: {total: number; added: number; updated: number; skipped: number};
    testLogs: {total: number; added: number; updated: number; skipped: number};
    firingLogs: {total: number; added: number; updated: number; skipped: number};
    tombstones: number;
  };
}

export const CONE_STATES: ConeState[] = [
  'Standing',
  'Softening',
  'Self-Supporting',
  'Bent',
  'Flat',
  'Overfired',
];

export const FIRING_TYPES: FiringType[] = [
  'Bisque',
  'Glaze',
  'Test Firing',
  'Once-Fire',
  'Luster / Overglaze',
  'Raku',
  'Wood',
  'Soda / Salt',
  'Saggar',
  'Pit',
  'Other',
];

export const ATMOSPHERES: Atmosphere[] = [
  'Electric',
  'Oxidation',
  'Reduction',
  'Neutral',
  'Wood',
  'Raku',
  'Pit',
  'Soda / Salt',
];

export const TEST_MEDIA: TestMedium[] = [
  'Glaze',
  'Clay',
  'Slip',
  'Underglaze',
  'Engobe',
  'Other',
];

export const PROJECT_STAGES: ProjectStage[] = [
  'Planning',
  'In progress',
  'Wet / Fresh',
  'Leather hard',
  'Trimming',
  'Bone dry',
  'Bisque',
  'Glaze firing',
  'Refiring',
  'Finished',
];

export function getProjectStageIndex(stage?: string): number {
  if (!stage) return 0;
  const idx = PROJECT_STAGES.indexOf(stage as ProjectStage);
  return idx === -1 ? 0 : idx;
}

export const TAG_CATEGORIES: TagCategory[] = [
  'Forming',
  'Clay Body',
  'Firing',
  'Glaze & Surface',
  'Vessel Form',
  'Observations & Defects',
  'Custom',
];

export const CLAY_TYPE_SUGGESTIONS: string[] = [
  'Stoneware',
  'Porcelain',
  'Earthenware',
  'Terracotta',
  'Ball Clay',
  'Grogged Stoneware',
  'B-Mix',
  'Speckled Stoneware',
  'Black Stoneware',
  'Paper Clay',
  'Wild Clay',
  'Raku Clay',
];

export const MASS_UNITS: MassUnit[] = ['g', 'kg', 'oz', 'lb'];

export const CERAMIC_MATERIAL_SUGGESTIONS: string[] = [
  'Custer Feldspar',
  'Nepheline Syenite',
  'Minspar 200',
  'Silica (325 mesh)',
  'EPK Kaolin',
  'Grolleg Kaolin',
  'OM4 Ball Clay',
  'Whiting (Calcium Carbonate)',
  'Wollastonite',
  'Dolomite',
  'Talc',
  'Ferro Frit 3124',
  'Ferro Frit 3134',
  'Gerstley Borate',
  'Bentonite',
  'Zircopax',
  'Red Iron Oxide',
  'Black Iron Oxide',
  'Cobalt Carbonate',
  'Copper Carbonate',
  'Manganese Dioxide',
  'Rutile',
  'Chrome Oxide',
  'Wood Ash (Washed)',
  'Mason Stain',
];

export const CONE_NUMBER_SUGGESTIONS: string[] = [
  '022', '020', '018', '015', '010', '08', '06', '05', '04', '03', '02', '01',
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12',
];
