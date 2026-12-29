# The Nerdy Potter App requirements

## Purpose

Provides a way to systematically document:
* pottery/ceramics projects (project mode)
* glaze, clay and slip development test results (test mode)
* Record firing data and observations (firing mode)

## Phase 1 
### Essential requirements
1. Offline first SPA
2. Meets WCAG 2.2 AA compliance standards
3. Built on Vite, Lit Element & TypeScript
4. Uses IndexedDB for local storage
5. Minimal external dependencies
6. Uses [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance)
7. Light/Dark mode (defaults to user/browser preferred mode)

### General requirements
1. Has a wide variety of built-in/predefined tags
2. User defined tags
4. Still photo web cam UI (photos stored as blobs in IndexedDB)

### Project mode
Project mode is used for documenting all aspects of a ceramics/pottery project

#### Primary project data
* Clay type(s)
* Clay(s) used
* Tags
* Notes
* Journal entries

#### All journal entries
* Date & Time of journal entry
* Index (relative position of journal entry in project history - allows journal entries to be inserted out of order but displayed in order)
* Tags
* Notes (CommonMark)
* Photos (Image blobs)

### Source/Inspiration journal entry
  * Image blob data
  * Source URL (optional)
  * Website URL (optional)

#### Glaze journal entry
* Layer number
* Glaze/Slip name 

#### Firing journal entry
* Firing type
* Top temperature
* Cone number
* Cone state
* Position in kiln 
  * X (left to right) `int: 0 - 100`
  * Y (front to back) `int: 0 - 100`
  * Z (top to bottom) `int: 0 - 100`

## Phase 2 
### Essential requirements
1. Provides both complete and incremental, data import and export functionality

## Phase 3 
### Nice to have features
* Fully customisable colour scheme
* Connectors for
  * Google drive
  * One drive
  * iCloud
* Hosted data storage

