# The Nerdy Potter

An offline-first Progressive Web App for potters and ceramic artists to systematically document pottery projects, glaze/clay/slip tests, and kiln firings in a durable, accessible local studio notebook. It runs entirely in the browser with IndexedDB storage, Lit Element web components, native modern CSS, webcam photo capture, and complete or incremental backup import/export.

## User Review & Critical Decisions

> [!IMPORTANT] Confirm the scope and transition below before building begins. Your Phase 1 answers already lock in the stack, scope, visual mood, and depth for Test and Firing modes.

- **Confirmed — Scope**: Phase 1 core features plus Phase 2 complete and incremental data import/export. (Phase 3 cloud connectors, hosted storage, and arbitrary custom color palettes are excluded from this build.)
- **Confirmed — Stack**: Switch from the starter React setup to **Lit Element**, **TypeScript**, **Vite**, and **native modern CSS** with minimal external dependencies.
- **Confirmed — Test & Firing Modes**: Clean, functional, simple studio logs for Test mode and Firing mode, keeping the deepest multi-entry journal workflow focused on Project mode.
- **Confirmed — Visual Mood**: Warm stoneware and kiln-amber studio notebook supporting Light, Dark, and System-preferred themes (defaulting to the browser/OS preference).
- **Recommended Default — Empty Start**: Opens to clean, actionable empty states (no fabricated projects polluting your real notebook) while shipping a rich built-in ceramic tag library ready for immediate use.
- **Recommended Default — Backup Format**: Self-contained versioned JSON bundle containing structured records, deletion tombstones (for incremental sync), and embedded photo blobs.

## 1. Overview & Core Concept

- **What It Does**: A tactile, keyboard- and touch-friendly studio notebook where ceramicists track projects from raw clay idea through bisque, glazing, and final firing, record simple glaze/clay/slip test tile results, log kiln firings, capture studio photos directly from a webcam or device camera, organize work with built-in and custom tags, and move data cleanly between devices with full or incremental exports.
- **Target Audience / Persona**: Independent potters, community studio members, and ceramic researchers working at the wheel, glaze bucket, or kiln room—often on phones, tablets, or laptops with spotty Wi-Fi and dusty hands.
- **Key Value**: Fast, structured, private record-keeping that never loses data offline, keeps photos tied directly to journal steps (even when inserted out of order), and meets **WCAG 2.2 AA** accessibility standards throughout.

## 2. User Experience & Visual Design

### Key User Flows

1. **First Launch & Installability**: Users land directly in **Projects** with a quiet orientation prompt, a primary **New Project** action, and an accessible **Install App** button when supported (plus Safari iOS instructions when on WebKit). Built-in tags are already seeded in IndexedDB; no mock projects clutter the workspace.
2. **Project Creation & Journal Timeline**:
   - Create/edit a project with title, clay type(s), specific clay(s) used, built-in and custom tags, and overview notes (CommonMark).
   - Add journal entries in any order using a numeric **Index** field (e.g., insert `15` between `10` and `20`, or use quick move up/down & drag-free accessible reorder controls so keyboard users can reorder effortlessly).
   - Choose an entry kind—**General Note**, **Source / Inspiration** (image blob + optional Source URL & Website URL), **Glaze / Slip** (layer number + glaze/slip name), or **Firing** (firing type, top temperature with unit toggle, cone number, cone state, and X/Y/Z kiln position `0–100` with both exact number inputs and a synchronized top-down + elevation SVG kiln map).
   - Every entry supports date/time, tags, CommonMark notes with live Preview toggle, and multiple photos stored as binary blobs in IndexedDB.
3. **Webcam Still Photo Capture**:
   - Triggered from any journal entry, source/inspiration entry, test log, or firing log inside a native `<dialog>` modal.
   - Supports device camera selection (e.g., front/rear/USB studio webcam), live viewfinder preview, shutter capture, retake, optional compression preset, accessible status announcements, and instant fallback to file upload/drop when camera permissions are declined or unavailable.
4. **Tag Library & Filtering**:
   - Wide built-in taxonomy grouped by category (Forming, Stage, Clay Body, Firing, Glaze & Surface, Vessel Form, Observations & Defects).
   - Create, rename, re-categorize, or delete custom user-defined tags and filter Projects, Tests, and Firings live by search text, tag combination, and mode metadata.
5. **Simple Test Mode & Firing Mode Logs**:
   - **Tests**: Log glaze, clay, or slip test tiles with name, medium type, clay body, firing target/cone, tags, CommonMark notes, and photos. Filter by medium or tag.
   - **Firings**: Log kiln runs with title/batch, date/time, firing type, atmosphere, top temperature, cone number, cone state, kiln notes, tags, and photos.
6. **Complete & Incremental Data Import / Export**:
   - **Complete Export**: Downloads a full versioned backup file including all projects, journal entries, tags, test logs, firing logs, and image blobs.
   - **Incremental Export**: Exports only records created, updated, or deleted (tombstones) since the last recorded export checkpoint or a user-chosen timestamp.
   - **Import**: File picker opens a summary preview before writing (record counts, new vs. updated vs. skipped/conflicted, embedded media count). Users choose **Merge** (newest `updatedAt` wins, non-destructive) or **Replace All** (explicit confirmation dialog).

### Visual Identity & Theme

- **Aesthetic Direction**: Warm stoneware and kiln-amber studio notebook—calm, editorial, utilitarian, and grounded in physical ceramic materials rather than generic software dashboards.
- **Color Palette & Mood** *(verified ≥ 4.5:1 contrast for body/muted text and ≥ 3:1 for large text/UI boundaries, expressed via native CSS `light-dark()` tokens with manual theme override)*:
  - **Light Mode (60 / 30 / 10)**: Warm raw-stoneware canvas (`#F6F3EE`), bisque structural surface (`#EFEAE2`), crisp hairline dividers (`#D6CEC2`), espresso ink text (`#241E1A`), muted slip metadata (`#5C5248`), kiln-amber accent (`#A34A1F`, hover `#893C17`), semantic states always paired with explicit text labels (Success `#2E6642`, Warning `#8A5300`, Danger `#A62626`).
  - **Dark Mode (60 / 30 / 10)**: Deep charcoal-kiln canvas (`#1A1715`), muted iron surface (`#231F1C`), hairline dividers (`#3A332D`), warm porcelain text (`#F2ECE4`), muted ash metadata (`#B8ABA0`), glowing kiln-amber accent (`#E58952`, hover `#EE9C6B`), with subtle optical weight/tracking compensation on dark surfaces.
- **Typography & Hierarchy**:
  - **Display / Headings**: `Fraunces` (warm, expressive editorial serif with studio character).
  - **Body / UI Controls**: `DM Sans` (clean, open readability at 15–16px, 1.55 line height, 65–75ch note measure).
  - **Data / Measurements**: `IBM Plex Mono` with `font-variant-numeric: tabular-nums` for temperatures, cones, X/Y/Z kiln coordinates, entry indices, and timestamps.
- **Component Styling & Spatial Rhythm**:
  - **Desktop (1440px baseline)**: Clean left navigation rail (`248px`) + single-row three-zone top bar (Wordmark/Section Title · quiet breadcrumbs/search · single primary action) + spacious fluid workspace (`max-width: 1120px`, outer padding ≥ inner gaps).
  - **Mobile (375–430px)**: Compact sticky top header + fixed bottom tab bar (`Projects`, `Tests`, `Firings`, `Data & Settings`) staying under 15% aggregate viewport height, with ≥ 44×44px touch targets everywhere.
  - **Zero-Pill Metadata**: Tags, timestamps, clay bodies, and cones inside lists and cards render as quiet inline text separated by `·` or `/`, reserving button styling strictly for interactive filter controls and actions. Single-level elevation with hairline borders (no nested cards-within-cards, no thick left accent stripes, no decorative pulsing dots).

### Interactive Feedback & Motion

- Smooth ≤ 200ms transitions using only compositor-friendly properties (`transform`, `opacity`), wrapped in `@media (prefers-reduced-motion: reduce)` guards.
- Native `<dialog>` modals for webcam capture, entry creation/editing, tag management, and destructive confirmations (providing native focus trapping, Escape dismissal, and backdrop handling).
- Subtle View Transitions (progressive enhancement when supported) on mode/view changes.
- Accessible `aria-live="polite"` toast notifications for saves, reorders, exports, imports, and offline transitions.
- Complete **Loading**, **Empty**, **Filtered-Empty**, and **Error** states on every view.

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Lit Element + Native Modern CSS (Zero React Runtime)**
  - *Chosen Approach*: Build the UI as custom elements with **Lit**, TypeScript, and modern CSS (`light-dark()`, CSS custom properties, container queries, native `<dialog>`, Popover API, native validation), while removing React from the runtime bundle.
  - *Why*: Directly fulfills the brief's Lit Element and minimal-dependency requirements and keeps the offline precache bundle small and fast.
  - *Alternatives Considered*: Keeping React (smaller initial scaffold change, but conflicts with the requested stack and adds unnecessary runtime weight).

- **Decision 2 — Normalized IndexedDB Store with Separate Media Blobs**
  - *Chosen Approach*: Keep structured metadata (`projects`, `journalEntries`, `tags`, `testLogs`, `firingLogs`, `tombstones`, `meta`) separate from binary `media` blobs in IndexedDB, reading thumbnails lazily and revoking object URLs when detached.
  - *Why*: Keeps project lists, filters, and timelines instantaneous even with hundreds of high-resolution studio photos, and supports incremental exports without re-reading unchanged blobs.
  - *Alternatives Considered*: Embedding base64 photos inside project objects (bloats RAM and stalls every list query).

- **Decision 3 — Safe CommonMark Rendering**
  - *Chosen Approach*: Use `marked` paired with `DOMPurify` (tiny, battle-tested, zero framework lock-in) to render CommonMark journal notes safely with a Write / Preview toggle.
  - *Why*: Delivers full CommonMark compliance (headings, lists, tables, links, emphasis, code blocks, quotes) without rolling a fragile regex parser or risking HTML injection.
  - *Alternatives Considered*: Custom regex Markdown parser (misses CommonMark edge cases and risks XSS).

- **Decision 4 — Portable JSON Archive with Tombstones for Phase 2**
  - *Chosen Approach*: Complete and incremental export/import use a versioned JSON envelope containing typed records, deletion tombstones, an export cursor (`lastExportedAt`), and base64-encoded image blobs with SHA-256 or ID deduplication on import.
  - *Why*: Zero extra compression dependencies, human-inspectable backups, reliable cross-device incremental sync without silently resurrecting deleted items.
  - *Alternatives Considered*: Binary ZIP library (adds extra dependency weight for modest gain on already-compressed JPEG/WebP photos).

- **Decision 5 — Modern Web Guidance & WCAG 2.2 AA Standards**
  - *Chosen Approach*: Follow native web-platform primitives throughout: semantic landmarks, skip link, roving keyboard focus for tabs/lists, visible high-contrast `:focus-visible` rings, `color-scheme` + `light-dark()`, native `<dialog>`, `<input type="datetime-local">`, `prefers-reduced-motion`, and automated color/size discipline (no hue-only state indicators, ≥ 44px touch targets on mobile).
  - *Why*: Maximizes resilience, browser accessibility tree fidelity, and long-term maintainability with fewer dependencies.

## 4. Technical Architecture & Data Strategy

### System Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│                   Browser Runtime & PWA Layer                        │
│  Service Worker (vite-plugin-pwa) · Manifest · Offline Precaching    │
│  MediaDevices Camera API · File System Download/Upload · Theme Pref  │
└────────────────────────────────┬─────────────────────────────────────┘
                                 │
┌────────────────────────────────▼─────────────────────────────────────┐
│                 <nerdy-potter-app>  (Lit Shell)                      │
│  Skip Link · Live Announcer · Router · Theme Controller · PWA Prompt │
│  Sidebar (Desktop) / Bottom Tab Bar (Mobile) · Top Bar (3 Zones)     │
└───────┬────────────────┬────────────────┬────────────────┬───────────┘
        │                │                │                │
┌───────▼───────┐ ┌──────▼──────┐ ┌───────▼───────┐ ┌──────▼──────────┐
│ Project Mode  │ │  Test Mode  │ │  Firing Mode  │ │  Data & Studio  │
│ · Project List│ │ · Simple    │ │ · Simple      │ │ · Tag Manager   │
│ · Detail View │ │   Test Logs │ │   Firing Logs │ │ · Full/Inc      │
│ · Journal     │ │ · Add/Edit  │ │ · Add/Edit    │ │   Import/Export │
│   Timeline    │ │   Dialog    │ │   Dialog      │ │ · Theme Switch  │
│ · Kiln X/Y/Z  │ └──────┬──────┘ └───────┬───────┘ │ · App Install   │
│   Map Input   │        │                │         └──────┬──────────┘
└───────┬───────┘        │                │                │
        └────────────────┴────────┬───────┴────────────────┘
                                  │
┌─────────────────────────────────▼────────────────────────────────────┐
│               Shared Components & Utility Services                   │
│  <camera-capture-dialog> · <tag-selector> · <markdown-editor>        │
│  <kiln-position-picker> · <photo-strip> · <confirm-dialog>           │
│  CommonMark Renderer (marked + DOMPurify) · Import/Export Engine     │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │
┌─────────────────────────────────▼────────────────────────────────────┐
│              IndexedDB Repository (Native Promise Wrapper)           │
│  projects · journalEntries · media (Blobs) · tags · testLogs         │
│  firingLogs · tombstones · meta (theme, exportHistory, schemaVer)    │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Model & Entities

- **Project**: `id`, `title`, `clayTypes[]`, `claysUsed[]`, `tagIds[]`, `notes` (CommonMark), `coverMediaId?`, `createdAt`, `updatedAt`.
- **JournalEntry**: `id`, `projectId`, `kind` (`note` | `source` | `glaze` | `firing`), `occurredAt` (ISO date-time), `index` (numeric sort key supporting decimal insertion or renumbering), `title?`, `tagIds[]`, `notes` (CommonMark), `mediaIds[]`, plus kind-specific fields:
  - *Source / Inspiration*: `sourceUrl?`, `websiteUrl?` (paired with image blob(s)).
  - *Glaze / Slip*: `layerNumber` (int), `glazeName`.
  - *Firing*: `firingType`, `topTemp`, `tempUnit` (`C` | `F`), `coneNumber`, `coneState` (`Standing` | `Softening` | `Self-Supporting` | `Bent` | `Flat` | `Overfired`), `kilnPosition` (`{ x: 0–100, y: 0–100, z: 0–100 }`).
- **MediaBlob**: `id`, `blob` (binary `Blob`), `mimeType`, `width`, `height`, `sizeBytes`, `caption?`, `altText`, `createdAt`, `updatedAt`.
- **Tag**: `id`, `name`, `category`, `isBuiltIn`, `createdAt`, `updatedAt`.
- **TestLog**: `id`, `title`, `medium` (`Glaze` | `Clay` | `Slip` | `Underglaze` | `Engobe` | `Other`), `clayBody`, `coneTarget`, `firingType`, `tagIds[]`, `notes` (CommonMark), `mediaIds[]`, `testedAt`, `createdAt`, `updatedAt`.
- **FiringLog**: `id`, `title`, `firingType`, `atmosphere` (`Electric` | `Oxidation` | `Reduction` | `Neutral` | `Wood` | `Raku` | `Pit` | `Soda/Salt`), `topTemp`, `tempUnit`, `coneNumber`, `coneState`, `durationHours?`, `kilnName?`, `tagIds[]`, `notes` (CommonMark), `mediaIds[]`, `firedAt`, `createdAt`, `updatedAt`.
- **Tombstone**: `id`, `store`, `recordId`, `deletedAt` (enables accurate incremental deletion sync).
- **Meta**: `key`/`value` store holding `themePreference` (`system` | `light` | `dark`), `lastFullExportAt`, `lastIncrementalExportAt`, `exportHistory[]`, and `schemaVersion`.

### Interactive Component & State Mapping

- **Navigation & Shell**: Switches cleanly between `Projects`, `Tests`, `Firings`, and `Data & Settings`, updating document `<title>`, focus management (`main` heading focus on route switch for screen readers), and URL hash routing so back/forward works offline.
- **Projects List & Filter Bar**: Live text search + multi-tag filter + sort (Recently Updated / Title / Clay Type) directly querying IndexedDB state with immediate client-side reactivity.
- **Project Detail & Journal Timeline**: Displays project summary, inline edit/delete actions, entry-type filter bar, and chronologically-indexed journal entries ordered by `index` (tie-broken by `occurredAt`). Includes one-click **Insert Between** actions (assigns midpoint index and opens editor) plus accessible **Move Up / Move Down** renumbering.
- **Kiln Position Picker**: Synchronizes `X`, `Y`, `Z` numeric inputs (`0–100` integer validation) with an interactive SVG kiln chamber cross-section (top-down X/Y shelf grid and side Z height bar) supporting both pointer click/drag and keyboard arrow adjustments.
- **Camera Capture Dialog**: Opens camera stream on demand, lets users switch cameras, capture a still frame onto `<canvas>` -> `Blob`, inspect/retake/add alt text, and immediately stops all video tracks when closed or cancelled. Falls back cleanly to standard file input when webcam hardware or permissions are absent.
- **Tag Manager**: Lists built-in tags (protected from accidental deletion) and custom user tags with create, edit, delete (cleaning references across projects/entries/logs), and search.
- **Import / Export Console**: Generates full or incremental JSON downloads with progress feedback and updates `meta.lastIncrementalExportAt` only after download triggers successfully. On import, validates JSON structure and schema version, reports exact diff counts, warns before destructive replace, and writes atomically in an IndexedDB transaction while respecting `updatedAt` and tombstones.
- **PWA & Theme Controls**: Detects `prefers-color-scheme` on first run, lets users toggle `System / Light / Dark` anytime, manages `beforeinstallprompt` + iOS install guidance, and displays a quiet offline notice when `navigator.onLine` is `false`.
