# Changelog

All notable changes to Shoebox will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [4.2.0] - 2026-12-01

### Added
- **Find Duplicate Photos**: Scan the archive for likely visually matching photos, including resized or recompressed copies, and create a timestamped review report with file paths and symlink targets. No photos are changed or deleted.
- **Combined Collection export**: Choose Shoebox archive export, labelled Slides export, or both from one dialog. Slides are full-resolution JPEGs in a separate `slides` folder, with selectable people labels, date, location and description. The dialog previews the selected annotations; the saved date, location and description choices are reused for Shift-click snapshots.
- **Choose Collection export location**: The combined export dialog lets operators choose an output folder, defaulting to the previous location. Export is blocked when the destination overlaps the source archive or source media directories.

### Security
- Updated `undici`, `glob` and `minimatch` resolutions to patched versions for advisories reported after the latest Dependabot sync.
- Updated build tooling to patched `cross-spawn` 7.1.2 and temporarily pinned `tar` to the unaffected 7.5.21 release to avoid a newly reported 7.5.22 extraction hang.

### Fixed
- **Face Labels and snapshots**: Main Window and Media Manager keep separate Face Labels settings, without automatic mode changes. Shift-click snapshots use the current window's face mode and are saved as JPEGs; cancelling or previewing a Slides export no longer changes saved annotation choices.
- **Media Manager face hover**: Hovering a face assignment highlights its region even when Face Labels is Off, without changing the saved setting.
- **Collection export replacement behavior**: Re-exporting a Shoebox collection clears existing destination contents except the separately exported `slides` folder; selecting Slides replaces that folder as well.

## [4.1.1] - 2026-10-16

### Changed
- **Larger first-open size for Main Window and Media Player**: With no saved size, these windows now open at 800x600 instead of 400x300. A saved size is still used once one exists.

### Fixed
- **Linux window position persistence**: On Wayland sessions Electron cannot read or set window positions, so every window was saved at the same fake position and reopened wherever the compositor chose. Shoebox now runs through XWayland on Linux Wayland sessions so positions are saved and restored. Set `SHOEBOX_NATIVE_WAYLAND=1` to opt out.
- **Person Manager window size persistence**: Person Manager could be resized below its 800x600 minimum, and the saved smaller size was then enlarged on the next open. The window now enforces that minimum, so the size you leave it at is the size it reopens with.
- **Detect Faces button busy state**: The Media Manager **Detect Faces (This Photo)** button now shows "Detecting Faces..." as soon as it is clicked, instead of only flashing it after detection finished.

## [4.1.0] - 2026-10-14

### Changed
- **Electron 44**: Upgraded from Electron 41.10.7 to 44.7.2 (Chromium 152, Node.js 24.21). Electron 41 was outside Electron's support window and no longer received security fixes.
- **macOS 13 (Ventura) or later is now required.** Electron 44 dropped macOS 12 support, so Shoebox 4.1.0 will not run on macOS 12 or earlier. Users on those systems should stay on 4.0.6.
- **Release builds use Node.js 24**: The release workflow moved from Node.js 20 to 24, which Electron 44 and its build tooling require (Node.js 22.12 or newer).

### Security
- Updated `handlebars` to 4.7.10 (fixes three advisories, two critical), `undici` to 7.30.0, `http-cache-semantics` to 4.3.0, `source-map-js` to 1.2.2 and `node-fetch` to 2.7.0, plus in-range updates to Vue, Vite and Algolia packages.
- Removed the unused `electron-builder-squirrel-windows` dev dependency (the Windows target is NSIS).

### Fixed
- **Choose Accessions.json dialog start folder**: The file picker read its start folder from a config key written with the wrong separator, so it never opened in the current archive's folder. It now does. This also keeps it from opening in Downloads, which is the new default for dialogs without a start folder in Electron 43 and later.
- **Add Media Metadata completion status**: Kept the window open long enough to show the success result and report the number of newly added items when updating an existing archive.
- **Media Manager deletion queue continuity**: After deleting an item, Media Manager now navigates to a remaining queue entry even when removing duplicate links shifts the current index. When the queue is empty, it stays open and shows a completion message instead of closing unexpectedly. Media Player also now shows "This item is missing from the archive's media folders." when an item's media file no longer exists, instead of trying to load it.

## [4.0.6] - 2026-09-25

### Fixed
- **Slideshow detail cleanup**: Hidden the Media Details heading, Pedigree Website button, and copyright line while Photo Frame/Slideshow mode is active so the slideshow detail panel starts with the description.
- **Collection export validation dialog**: Replaced long validation error lists with error and warning counts plus an **Open Log File** action; users can continue the export or cancel without the dialog growing beyond the screen.
- **Collection export retry behavior**: Re-running an export now skips media files already present in the destination instead of attempting to recreate existing symlinks and reporting each one as an error.
- **Collection export error reporting**: Full media-export error details are written to a log file while the completion dialog shows only a concise summary and offers to open the log.
- **Face-label placement**: Improved name-label positioning to search farther above, below, and around faces while avoiding face regions and previously placed labels whenever possible.
- **Collection-limited slideshow title**: The slideshow title now uses the collection's full **Title (Full Name)** value and returns to the archive title when the slideshow ends.

## [4.0.5] - 2026-09-16

### Added
- **Resume interrupted batch face detection**: A canceled or interrupted batch face detection run now leaves a per-collection checkpoint of completed items. Starting the batch again on the same collection prompts to either resume the remaining items or start over from the beginning, avoiding recomputation of already-processed photos.

### Fixed
- **Batch face detection hang/crash on large photos**: Large source photos (24MP+) could cause a `RangeError: Array buffer allocation failed` deep inside TensorFlow.js during batch face detection, which surfaced only as an unhandled promise rejection and left the entire batch operation (and its IPC reply) hung indefinitely, eventually failing with "reply was never sent". Images are now downscaled (longest edge capped at 1600px) before tensor conversion to bound peak memory use, and each per-item detection in the batch is now guarded by a 60-second timeout so a stuck or failing item is skipped and logged instead of blocking the rest of the batch.

## [4.0.4] - 2026-09-16

### Changed
- **Collection membership indicator in Main Window**: Replaced the plain green text used to mark items in the currently selected collection with a darker, bolder green plus a checkmark icon, improving visibility without relying on color alone.

### Fixed
- **Navigation position jumping under "By Person" sort**: Fixed an issue where toggling collection membership or returning from Edit Media could scroll the Main Window navigation list to an unrelated row (a different person or a married/maiden name variant of the same item) instead of staying on the exact row that was acted on. Position restoration now prefers the original row index and falls back to the closest matching row rather than always jumping to the first match.

## [4.0.3] - 2026-09-14

### Added
- **Multi-item selection and batch collection toggling in Main Window**: Supported Windows-style multi-selection on the main navigation table using `Shift+Click` for range selection, `Ctrl+Click` (or `Cmd+Click`) for toggling individual items, and `Ctrl+A` for selecting all visible items. Double-clicking any item in an active multi-selection toggles all selected items in the active collection in a single batch operation, with a live selection counter badge in the bottom controls and persistent selection across window focus and Media Manager updates.

### Fixed
- **Selection continuity when removing items from limited collection**: Fixed an issue in Main Window where removing an item from a limited collection view caused the selection/preview to jump to the row above instead of selecting the row that slid into place under the cursor.
- **Photo snapshot face label proportions and centralized overlay rendering**: Fixed an issue where opening a snapshot with face overlays on MainWindow produced disproportionately tall black label boxes on non-square preview containers by calculating uniform scaling based on actual displayed image dimensions. Centralized 2D canvas face overlay drawing across Media Manager and snapshot rendering for unified visuals and styling.
- **Face overlay redraw after removing person in Media Manager**: Fixed an issue where hovering over a person's face dropdown isolated that single face region on the preview, and subsequent removal of the person row or inline unassign left remaining face regions hidden until another hover event occurred.
- **Window position persistence and initial placement**: Restored exact window position restoration when reopening windows so saved coordinates are not shifted away from desktop edges, while ensuring safe initial placement on first launch.

## [4.0.2] - 2026-08-30

### Fixed
- **Linux Media Manager window positioning**: Prevented a Windows-only title-bar adjustment from moving Media Manager windows into the Ubuntu desktop panel area when they first open.

### Security
- **Electron, Undici, and native rebuild metadata updates**: Updated Electron to `41.10.7` and Undici to `7.29.0` to address reported vulnerabilities. Added a `node-abi` `4.35.0` resolution so native dependency rebuilds recognize the Electron 41 ABI.

## [4.0.1] - 2026-08-07

### Fixed
- **Batch phase 1 IPC reply reliability on Windows**: Hardened `face-detection:batchPhaseOne` progress/event delivery so renderer teardown or sender lifecycle changes do not break the invoke reply path with "reply was never sent" failures.
- **Assign Selected with excluded face candidates**: Fixed Media Manager bulk assignment so excluded faces can still be manually assigned (single assign and **Assign selected faces**) while exclusion continues to block only automated matching workflows.
- **Exclude control for newly detected faces**: Fixed Media Manager so fresh detections (before first save) can be marked **Exclude from matching** immediately by ensuring unresolved faces always have assignable/excludable candidate identity in UI state.
- **Media Manager duration tooltip clarity**: Clarified the playlist duration tooltip to explain that the field can be typed directly or filled by using **End** to calculate duration from the current playback position.
- **Linux window restore position**: Fixed window reopening on Linux so saved coordinates are restored without an extra title-bar offset adjustment that could push windows under the system launch bar.
- **MediaPlayer seek and reference start timing**: Fixed playback controls so skip buttons and referenced items seek after the media is ready, preventing starts at the beginning when a specific time was selected.
- **Main Window selection continuity after Media Manager**: Fixed nav-row restoration so returning from Edit Media keeps the current item selected, and when that item is deleted it selects the prior row for continuous up/down navigation.
- **Playlist cue collision validation**: Archive validation now warns when the same audio/video target at the same start time is referenced by multiple source item playlists, helping operators detect potentially conflicting playback choreography.
- **Edit Media behavior while viewing MediaPlayer references**: Main Window now prioritizes the displayed referenced photo as the edit target and can prompt to remove **Limit** so the navigation list can be synchronized to that displayed item.

## [4.0.0] - 2026-07-26

### Added
- **Optional time-of-day support for item dates**: Item dates now support an optional `HH:MM:SS` value in addition to year/month/day. Media Manager and Add Media Metadata now accept manual time entry, and main item details display time when present.
- **Date/time regression tests**: Added focused tests covering date parsing, time preservation, same-day time sorting, and safe enrichment of existing items from EXIF/XMP metadata.
- **Maintenance collection for duplicate date/time timestamps**: Maintenance collection creation now includes **Items with the same date/time**, grouping items that share the same date and time down. Items without a time value are excluded.
- **Phase 1 batch face matching workflow**: First use Media Manager Batch to detect faces for an entire collection unattended, choose collection, then Limit. Then added a descriptor-group based review flow for Face Matching. Person Manager now opens a dedicated Face Matching screen that processes one descriptor at a time, letting the operator assign groups of faces that match each descriptor for the selected person.
- **Media Manager face cleanup shortcut**: Added **Clear All Face Data and Persons**, which discards unresolved detected faces and removes person rows that do not currently have a matched face for the item. This is useful when a photo has false detections and you want to reset face work quickly.

### Changed
- **Date sorting now uses full date-time values**: Same-day items now sort by stored time when available, while compact navigation views continue to omit time from display to preserve space.
- **Main item details show symlink target when applicable**: The main detail pane now shows the symlink path for archive items that are stored as symlinks.
- **Create Accessions and Add Media Metadata date workflow**: Default item dates now support optional time values during import, while source received dates remain year/month/day.
- **Person Manager select-mode speedup**: In Media Manager selection flows, double-clicking a person now selects and confirms immediately (equivalent to pressing **Select This Person**).
- **Face hover preview labels**: In Media Manager, hover previews now show matched person names and remain available even when **Show Overlays** is disabled.
- **Face tagging workflow refinement**: Updated face-tag overlay and hover behavior across windows to improve consistency during assignment and unresolved-face review.
- **Face Labels mode behavior unified across windows**: Main Window and Media Manager now share one Face Labels interaction model with persisted mode selection (`Off`, `On`, `Regions`, `All`) and consistent hover-isolation behavior.
- **Preview interaction and snapshot workflow consolidated**: Main Window and Media Manager previews now use **single-click** to open media externally and **Shift+click** to open snapshot images. Similarity-search **View reference photo** also uses the shared snapshot path for consistent overlay rendering and file-opening behavior.
- **Snapshot cache lifecycle management**: Shoebox now clears prior run snapshot artifacts from its cache snapshot directory during app startup.
- **Phase 1 rematch controls exposed in Media Manager Advanced Settings**: Added persisted controls for **Phase 1 Match Threshold** (default `0.085`) and **Phase 1 Region Restore IoU** (default `0.72`) so strict descriptor matching and geometry fallback can be tuned without code changes.
- **Slideshow control refinements during active playback**: **↑/↓** now move previous/next slide without stopping playback, manual stepping resets autoplay timing, and random mode maintains history for stable previous/next navigation.
- **Slideshow discoverability and interaction updates**: Added **H** to re-show slideshow shortcuts and added swipe gestures (left/right) for next/previous slide navigation.

### Fixed
- **Existing item metadata enrichment**: When Add Media Metadata encounters an item already present in `accessions.json`, Shoebox now adds EXIF/XMP time only when the stored year/month/day matches the extracted date and the stored item lacks time. Manually changed dates are left untouched.
- **Archive creation path handling**: Fixed `accessions.json` path resolution so explicit file paths are not treated as directories, preventing errors such as `.../accessions.json/accessions.json` during archive creation.
- **Create Accessions validation and person lookup resilience**: Improved handling for missing media directories and missing archive paths so Create Accessions and existing-person lookup fail more clearly instead of crashing.
- **Vue build script under Yarn 4**: Updated the Vue build script to invoke Vite correctly with Yarn Berry, restoring `yarn run build:vue` after dependencies are installed.
- **Reference photo preview overlays**: Similarity-search reference previews now display the matched face region and person label when region metadata is available.
- **Reference snapshot file-open reliability**: Replaced browser HTML temp-file snapshot opening with generated PNG snapshots opened via OS file handlers to avoid intermittent `ERR_FILE_NOT_FOUND` failures.

### Documentation
- Updated archive schema and workflow docs to describe `date.time`, optional manual time entry, time-aware sorting, and current Add Media Metadata behavior.
- Updated face detection and Media Manager docs with the new batch phase 1 workflow, unresolved candidate queue behavior, and maintenance-collection review flow.
- Updated face detection docs to reflect current Face Labels mode behavior and hover interactions in Main Window and Media Manager.
- Updated face detection docs with persisted advanced controls for Phase 1 re-match thresholds and current preview interaction shortcuts (single-click external open, Shift+click snapshot).
- Documented select-mode double-click person selection and hover name labels for face previews with overlays off.
- Documented when and how to use **Clear All Face Data and Persons** to recover quickly from false-positive face detection runs.

## [3.2.2] - 2026-06-02

### Added
- **File > Open Recent** menu: Shoebox now remembers the last 15 opened `accessions.json` files in `nconf` and shows the most recent first.
- **Clear Recent Files** option under File > Open Recent so the recent list can be reset without needing to open a new file.
- **Native OS integration**: When supported on Windows/macOS, recent accessions are also registered with the system using Electron `app.addRecentDocument()` and cleared with `app.clearRecentDocuments()`.

### Fixed
- **Phase-2 face matching effectiveness distance**: Fixed face similarity search to use `effectiveDistance` (which includes model-mismatch penalty) for threshold checks, best-match selection, and result sorting. This prevents cross-model matches from being incorrectly rejected or ordered below worse same-model matches.
- **Phase-1 face model preservation**: Added `model` field to the phase-1 match payload so backend face re-matching correctly uses the detector model when computing adjusted distances, enabling proper cross-model fallback behavior.
- **Face overlay region mismatch**: Fixed type coercion on `faceIndex` values throughout face-selection handlers to prevent string/number type mismatches that could cause overlays to display wrong regions or assignments to target incorrect faces.

## [3.2.1] - 2026-05-19

### Added
- **Media Manager delete review for archive files and symlinks**: Media Manager now shows archive path, symlink information, file size, and file status before deletion. Symlinked items can be removed either as metadata plus symlink only, or metadata plus symlink plus target file.
- **Collection bulk-update synchronization**: When performing bulk collection updates (metadata, locations, sources), Media Manager now automatically re-renders the current item if it belongs to the updated collection, providing real-time feedback.

### Changed
- **Internal item identifier cleanup**: Shoebox now uses `link` more consistently for internal item lookup and maintenance workflows, while preserving `accession` as a user-facing archival field.
- **Safer item deletion rules in Media Manager**: Delete is now available directly from Media Manager for existing files, missing files, and symlinked archive entries, while still blocking deletion when photos have outbound playlist entries or audio/video items are referenced by playlists.
- **Queue-aware delete workflow**: When deleting from a collection-backed Media Manager queue, Shoebox now advances to the next queued item instead of always closing the window.
- **Unified source-person selection**: All source-person selection across CreateAccessions, UpdateCollection, and MediaManager windows now uses the Person Manager button interface instead of separate dropdown menus.
- **Universal Person Manager search focus**: Person Manager search field now receives focus whenever the window opens (not just from Media Manager), allowing immediate keyboard search in all contexts.
- **Media Manager scrolling improvements**: The Media Manager two-column layout now keeps the people list fully expanded and removes the inner scrollbar, relying on the left-hand column to handle overall scrolling. Face overlay rendering also now redraws correctly when the window is resized.

### Documentation
- Updated Media Manager cleanup documentation to describe file-status display, system-trash behavior, and symlink delete options.

### Security
- Updated dependencies:
  - `electron` from 40.2.3 to 40.8.5 (root and app)
  - `vite` from 8.0.3 to 8.0.7
  - `vue` from 3.5.31 to 3.5.32
  - `minimatch` from 10.2.4 to 10.2.5 (root and app)
  - `rollup` from 4.30.0 to 4.60.1

## [3.1.4] - 2026-03-29

### Fixed
- **View reference photo link in face similarity search**: Fixed "View reference photo" link in face similarity search modal. Was incorrectly calling `getMediaPath()` (which returns base64 data URLs) and passing to `openFile()`. Now directly uses `openMediaExternal('photo', link)` IPC to open photos in system viewer.

### Changed
- **Electron version pinned to 40.2.3** for build tooling compatibility. Dependabot configured to ignore Electron major version bumps to prevent breaking changes in development/build environment.
- **Person Manager search field autofocus**: When clicking "+ Add Person" in Media Manager, the Person Manager window now automatically focuses the search field, allowing immediate typing to search for people.
- **Face similarity search results limit increased**: Face similarity search now displays up to 20 potential matches instead of 10, providing better visibility into matching options when assigning faces.

### Security
- Updated dependencies:
  - `electron` from 41.0.3 to 41.0.4 (root and app)
  - `canvas` from 3.2.1 to 3.2.3 (root and app)
  - `@xmldom/xmldom` from 0.8.11 to 0.8.12 (root and app)
  - `handlebars` from 4.7.8 to 4.7.9 (root and app)
  - `brace-expansion` from 5.0.2 to 5.0.5 (root and app)
  - `vite` from 8.0.1 to 8.0.3
  - `vue` from 3.5.30 to 3.5.31
  - `picomatch` from 4.0.3 to 4.0.4 (root and app)
- Updated GitHub Actions:
  - `actions/configure-pages` from 5 to 6
  - `actions/deploy-pages` from 4 to 5

## [3.1.3] - 2026-03-23

### Fixed
- **Photo external open in main window**: Clicking a photo in the main window now correctly opens it in the system default viewer on all platforms, including Windows. Previously used `<a target="_blank">` which opened a blank Electron window. Now uses `shell.openPath()` via IPC.
- **Unsupported video codec detection**: Both Media Player and Media Manager now reliably detect and display a user-friendly error overlay for videos with unsupported codecs (HEVC/H.265)
  - Shared codec detection utility distinguishes audio-only files from unsupported video codecs
  - Uses track APIs and file extension heuristics for accurate detection
  - Error overlay includes "Open in External Player" button in both windows
  - Chromium/Electron only supports H.264 video codec (HEVC/H.265 not supported)
- **Media Player video loading**: Fixed videos not loading in Media Player on Linux. Refactored to use Vue template binding (`:src`) instead of v-html injection, matching Media Manager's architecture.
- **Filenames with spaces**: Fixed media files with spaces in filenames (e.g., "Sound clip 13.mp4") not loading. Protocol handler now properly decodes URL-encoded filenames.

### Changed
- **Consolidated MIME type detection** into single shared utility (`app/main/utils/mimeTypes.js`). Previously duplicated between protocol handler and ItemViewClass.
- **Unified media loading architecture**: Media Player and Media Manager now use identical code paths:
  - Both call `getMediaPath` IPC to obtain `media://` protocol URLs
  - Both use Vue template binding (`:src`) for media elements
  - Both import shared codec detection utility (`videoCodecDetection.js`)
  - Ensures consistent behavior across all windows and platforms
- **Added OS interface pattern guidelines** to copilot-instructions.md documenting why raw file paths fail in sandboxed renderer, why v-html doesn't work for media elements, and requirement for shared implementations.

## [3.1.2] - 2026-03-23

### Fixed
- Increased Media Manager preview pane size for better visibility
  - Changed max-height from `calc(100vh - 400px)` to `calc(100vh - 200px)`
  - Added min-height: 350px to ensure error overlays are fully visible

## [3.1.1] - 2026-03-23

### Fixed
- **Windows symlink support**: Fixed media display issues on Windows when using symlinked photo/video/audio directories:
  - Media Manager now displays all media types correctly on Windows with symlinks
  - Implemented custom `media://` protocol handler for secure audio/video streaming
  - Photos use base64 encoding (efficient for small files in sandboxed renderer)
  - Audio/Video use custom protocol (supports streaming, proper MIME types, no size limits)
  - Fixed MOV file playback with correct `video/quicktime` MIME type
  - Main window continues to use base64 for photos, file paths for audio/video

### Changed
- Moved utility scripts from main Shoebox repository to separate [shoebox-utilities](https://github.com/Marvbudd/shoebox-utilities) repository
- Updated documentation for source person tracking format

## [3.1.0] - 2026-03-20

### Added
- **Import Persons from Archive** feature (Archive > Import Persons from Archive...). Import person library from another archive while preserving UUIDs for person identity consistency across multiple archives. Features include:
  - UUID-strict matching: Automatically skips persons already in target archive
  - UUID collision detection: Detects rare cases where same UUID has different person data
  - TMGID conflict detection: Flags when different UUIDs share same genealogy ID
  - Face descriptor handling: Option to include or strip face descriptors during import
  - Import preview: Shows source archive title, person count, and import statistics
  - Automatic backup before import (optional, enabled by default)
  - Detailed results: Lists imported persons and any conflicts detected
  - Conflict resolution: Directs user to validation for TMGID conflicts
- Cleanup Unreferenced Persons feature in Archive Validation. When validation detects persons not referenced by any items, a "Cleanup Unreferenced Persons" button appears in the validation dialog. This helps maintain a clean Person Library after importing person data or reorganizing archives.
- **Person Manager Mode-Based Workflow** - Complete redesign of Person Manager for clearer, safer person management:
  - **Four distinct modes**:
    - **Browse mode** (default): View person details, navigate list, click "Edit This Person" to modify
    - **Edit mode**: Active form editing with person list disabled (prevents accidental navigation mid-edit)
    - **New Person mode**: Create new persons with UUID generation, form active, list disabled
    - **Select mode**: Choose persons from Media Manager with context-aware validation
  - **Visual mode indicators**: Color-coded banners (Yellow=Edit, Green=New, Blue=Select) show current mode
  - **Field disabling**: Person list disabled during Edit/New to prevent accidental navigation; form fields disabled during Browse/Select to prevent accidental edits
  - **Never auto-enter edit mode**: Explicit "Edit This Person" button required for editing
  - **Never auto-create persons**: Explicit "New Person" button required for creation
  - **Search functionality**: Real-time filtering at top of person list (works in Browse and Select modes)
  - **Selection validation**: In Select mode, warns if person is already assigned to the media item
- **Simplified Media Manager Person Selection**:
  - Replaced person dropdown with clickable field that opens Person Manager in Select mode
  - Removed complex dropdown filtering logic (now handled by Person Manager)
  - Person Manager handles all selection validation and duplicate prevention
  - Clickable field styled like dropdown with down arrow (▼) indicator
  - Field disabled when face already assigned (same behavior as before)
  - Already-assigned persons shown as context to Person Manager for validation

### Changed
- Person Manager workflow now requires explicit actions: click "Edit This Person" to edit, "New Person" to create. No more accidental edits by clicking person names.
- Person selection in Media Manager now leverages existing Person Manager with search capability instead of scrolling through long dropdown lists.
- Mode-based UI locks navigation during editing/creation to prevent accidental data loss.

### Removed
- Removed `getAvailablePersons()` function from Media Manager (filtering now handled by Person Manager validation)
- Removed person dropdown option generation in Media Manager (replaced with Person Manager integration)

### Fixed
- Fixed Collection Manager window (Create/Delete Collection) opening too small to show bottom buttons. Default height increased from 500px to 600px, and window size persistence now works correctly when closing via Cancel or Create Collection buttons (not just the window X button).
- Fixed "Add All Archive Items" preview showing zero items to add. Preview now correctly compares all archive items against target collection to show accurate count of items to be added and items already in collection.
- Fixed "Save and Next" button in Media Manager bypassing unassigned faces validation. Now shows same confirmation dialog as regular Save when unmatched faces are detected.
- Fixed Media Manager queue navigation showing videos with face detection UI. When working with photos (face detection active), Previous/Next/Save and Next buttons now automatically skip non-photo items to maintain workflow focus. Shows "No more photos in queue" message when reaching the end.
- Fixed Media Manager Add Person UX: newly added person row now automatically scrolls into view with smooth animation for better visibility when list contains many people.

## [3.0.12] - 2026-03-01

### Fixed
- Fixed sample archive data not being accessible on first launch of packaged application. Sample data (accessions.json and media files) now correctly packaged as extraResources for new user experience.

### Changed
- Reorganized application directory structure: moved face detection models from `app/resource/models` to `app/models` to separate application binaries from sample user data. This makes the sample archive cleaner when users reference or copy it as a template.
- Updated packaging configuration with proper file inclusion rules, resource extraction, and ASAR unpacking for native module compatibility.
- Application now correctly detects development vs production environment and uses appropriate paths for resources and models.

**Note:** This change is backwards compatible. Existing users with configured archives will not be affected, as these changes only impact default paths for new installations.

### Added
- Auto-fill current archive directory and title in Add Media Metadata window for faster workflow when adding new items to existing archive. Fields are visually indicated with blue highlighting and helpful hints. Users can still browse to select a different directory if needed.

## [3.0.11] - 2026-02-26

### Security
- Updated rollup from 4.54.0 to 4.59.0 to fix CVE-2024-56155 (arbitrary file write via path traversal)
- Updated minimatch from 10.2.2 to 10.2.4

## [3.0.10] - 2026-02-26

### Added
- Added "Clean Up Collection" button to collection validation results dialog when errors are detected. This allows automatic removal of items that no longer exist in the archive, with backup created before making changes.

### Fixed
- Fixed export collection validation dialog showing "undefined" instead of actual log file path when collection has errors or warnings.

### Updated
- Updated electron from 40.6.0 to 40.6.1
- Updated vue from 3.5.28 to 3.5.29

## [3.0.9] - 2026-02-22

### Fixed
- Fixed face detection confidence formula consistency between backend (Phase 1) and frontend (Phase 2) matching. Both now use `(1 - distance) * 100` for accurate confidence display.
- Improved Phase 2 face matching reliability and accuracy:
  - Faces now processed by detection confidence (highest first) to prioritize high-quality face descriptors
  - Phase 2 matches upgraded automatically when better match is found (e.g., 65% match replaced by 85% match for same person)
  - Prevented duplicate person assignments from Phase 2 matching
  - Phase 1 matches (95%+) protected from Phase 2 modifications
  - Newly-added persons displayed in left-to-right order by face position while preserving existing person order
- Added visual distinction between match confidence (green) and detection confidence (gray) in face assignment dropdowns.
- Fixed auto-assign threshold not being applied correctly in Phase 2 matching by adding distanceThreshold parameter to searchPersonLibrary function.

## [3.0.8] - 2026-02-21

### Fixed
- Fixed main window mouseover interaction issues during keyboard navigation:
  - Eliminated item selection under stationary mouse cursor when using PageUp/PageDown/arrow keys to scroll through items
  - Resolved coordinate tracking issues that caused stale position data during suppress periods
  - Improved suppress period logic to block all mouseover events for 300ms after keyboard navigation
  - Fixed rapid diagonal mouse movement where highlight would update but photo would not display
  - Enabled photo fetch to complete even after mouse leaves table area, ensuring highlighted item displays correctly
  - Added timer cancellation when switching from mouse to keyboard navigation for clean interaction mode transitions
- Removed debug console.log statements from person link handling.

## [3.0.7] - 2026-02-20

### Security
- Added resolution for minimatch ^10.2.2 to address security vulnerabilities in transitive dependencies (CVE-2024-37168, CVE-2024-37370). All packages now use secure minimatch 10.2.2.
- Resolved tar security vulnerabilities by upgrading from 6.2.1 to 7.5.9. The previous compatibility issue with @electron/rebuild has been fixed in upstream packages (electron-builder 26.8.1).

## [3.0.6] - 2026-02-20

### Changed
- Updated electron from 40.4.1 to 40.6.0.
- Updated electron-updater from 6.7.3 to 6.8.3.
- Updated electron-builder from 26.7.0 to 26.8.1.
- Removed all dependency resolutions to allow natural dependency resolution after upstream package updates.
- Changed electron-builder and electron-updater to use semver ranges (^) for automatic patch and minor updates.

### Fixed
- Fixed media player timer leak causing premature playback stops when navigating through playlist items.
- Fixed main window mouseover race condition where quickly moving mouse over items in left column would miss or display wrong item details. Implemented debouncing with element position checking to ensure the correct item displays when mouse movement stops.
- Fixed reference photo error handling in Media Manager to use non-blocking status messages instead of alert popups, preventing errors after window closes.
- Fixed file opening to properly detect and report errors from shell.openPath().

### Removed
- Removed legacy unused code files (media.html, media.js, index.html, index.js, preload.js, mediaPreload.js).

## [3.0.5] - 2026-02-16

### Fixed
- Downgraded tar from 7.5.3 to 6.2.1 to fix build compatibility with @electron/rebuild (tar 7.x removed default export causing "does not provide an export named 'default'" error).
- Added resolutions to app/package.json to force security updates for transitive dependencies (node-fetch ^2.7.0, @isaacs/brace-expansion ^5.0.1) used by face-api.js.
- Added explicit permissions to GitHub Actions workflows to address code scanning alert.
- Updated documentation copyright year to 2026.

### Security Note
- tar 6.2.1 has known vulnerabilities (CVE-2024-28863, CVE-2024-45590, CVE-2024-45591) related to path traversal and symlink attacks during archive extraction. These vulnerabilities are not exploitable in Shoebox because:
  - tar is a build-time dependency used by @electron/rebuild and electron-builder
  - No user-provided tar archives are extracted at runtime
  - The application does not process or extract tar files
  - Upgrading to tar 7.x breaks compatibility with required build tools
  - Risk is limited to build environment compromise, which is protected by CI/CD controls

## [3.0.4] - 2026-02-16

### Documentation
- Changed references to version 3.0.0 to be generic.
- Alerted users that since we are not signing code they will see warnings on install.
- Highlighted Playlists and references as a key feature.

### Fixed
- Resolved security vulnerabilities by upgrading: tar (7.5.7), esbuild (0.25.12), @isaacs/brace-expansion (5.0.1), node-fetch (2.7.0).
- Person Manager people list now uses the same name formatting as the main navigation column.
- Person Manager refreshes item usage counts when items are updated, without reopening.
- Person Manager input fields no longer become locked after confirm dialogs - replaced native confirm() with custom Vue modal to avoid Electron focus bug.
- Media Manager now properly saves and restores window size and position when closed via Cancel/Save buttons.
- Face detection overlay canvas now properly aligns with dynamically-sized, centered images.
- Right column scrolling limited to viewport height, only scrolls when Advanced settings expanded.
- Eliminated double borders by removing outer padding from layout container.
- Both left and right columns now have consistent spacing and styling.
- Person Manager icon (👤) now properly selects the person when clicked, using event-based timing instead of setTimeout for improved reliability.
- Face assignment "Face Not Found" error resolved by adding safety check when multiple people could select the same face concurrently.
- Person Manager living checkbox and label now appear on the same line (flexbox layout).
- Person Manager TMGID field width limited to 150px to prevent excessive stretching.
- Media Manager modal dialog buttons (Unassign/Cancel) now visible with proper styling instead of appearing as white shadows.
- MainWindow keyboard navigation: down arrow on last item no longer causes scroll position jump and selection to move backward.
- Update Collection menu item now properly opens collection metadata editor instead of showing "not yet implemented" message.
- Update Collection dialog now correctly refreshes main window after saving collection metadata changes.
- Add Media Metadata dialog now properly saves source person and date received information to newly added items.
- Person name display standardized across all dialogs (Add Media Metadata, Media Manager, Update Collection) using shared `formatPersonName` helper function.


### Changed
- Person Manager now keeps person selected after save for continued editing (removed auto-clear timeout).
- Person Manager warns about unsaved changes when switching between persons, creating new person, or closing window, using custom modal dialogs instead of native browser confirms.
- Media Manager layout reorganized to two-column design: form fields on left, media preview and face detection controls on right.
- Column proportions optimized: left column (0.75fr) for efficient form input, right column (1fr) for maximized preview size.
- Media preview now uses variable sizing with dynamic height calculation to maximize available space.
- Reduced vertical padding and margins throughout to eliminate wasted space and improve information density.
- Person list layout optimized: narrower face assignment column (185px), wider name field (2.5fr), narrower position field (1.25fr).
- Assign/Unassign face buttons now occupy the same position to save space and prevent overlap.
- Media Manager people list scrolling threshold increased from 3 to 5 people before scrollbar appears.
- Edit Media behavior: now uses Limit checkbox to determine queue mode.
- Limit checkbox enabled: Opens Media Manager with queue navigation through selected collection (sorted by current sort order).
- Limit checkbox disabled: Opens Media Manager for single item only.
- Media Manager queue navigation now matches Main Window sort order (supports all 6 sort methods: Date, Person, Location, File, Source, Accession).
- Person Manager person selection timing improved: replaced setTimeout with 'did-finish-load' event for more reliable cross-window communication.
- Date input fields standardized across all dialogs using new shared `DateInput.vue` component.
- Removed approximately 150+ lines of duplicate date input code by consolidating into single reusable component.
- Add Media Metadata dialog now uses consistent person name formatting including maiden names in parentheses and multiple last names.


### Added
- Prevent display sleep/screen saver while slideshow is running.
- Media Manager queue navigation: when editing items from a collection, navigate through items sequentially with Previous/Next buttons. Items are sorted by date (newest first), and unsaved changes are protected with confirmation prompts.
- Media Manager documentation added to metadata.md describing the two-pane layout, workflow, and features.
- Media Manager preview now opens media in external window when clicked (consistent with main window behavior).
- Archive menu now includes "Edit Media" item with keyboard accelerator (Alt+R, E) for quick access to Media Manager.
- Menu-triggered Edit Media: Archive > Edit Media opens Media Manager for currently selected item, shows alert if no item is selected.
- Person Manager now includes "Living" checkbox to mark people who are still alive.
  - Living attribute is optional: only stored in JSON when true, removed when false to keep file size minimal.
  - Always displays in Person Manager UI, defaulting to unchecked (false) when not present.
- Maintenance Collections: New "Living People" collection automatically created via Collections > Create Maintenance Collections.
  - Contains all items with at least one person marked as living.
  - Named "_living" with text "Living People" to match existing maintenance collection patterns.
  - Useful for identifying items that may require privacy considerations or permission before sharing.
- New shared `DateInput.vue` component for consistent date entry across the application.
  - Supports normal and small sizes, optional hint text, and v-model binding for year/month/day.


## [3.0.3] - 2026-01-28

### Fixed
- CI build reliability: install native deps for canvas in release builds.
- Docs build reliability: disable install scripts to avoid native module builds.

## [3.0.2] - 2026-01-28

### Fixed
- Bundled `canvas` in the app package to prevent missing-module errors in Windows face detection.

## [3.0.1] - 2026-01-27

### Fixed
- Bundled `face-api.js` with the app package to prevent missing-module errors after auto-update on Windows.
- Made Vue build scripts compatible with macOS default shell tools.

### CI
- Improved release build workflow reliability for Yarn 4 and cross-platform builds.

## [3.0.0] - 2026-01-20

### Code refactoring
- Claude Sonnet 4.5 was used to refactor all code using GITHUB Copilot in VS Code.
- All UI now migrated to Vue.
- Refactored code from AccessionClass to AccessionSorter, and AccessionHTMLBuilder.
- Main.js reduced drastically by moving code to appropriate helper classes.
- Changed AccessionClass to migrate person data to a new array in accessions.json using PersonLibraryMigrator. 
- Person Manager allows editing data for a person. Person data keyed by PersonID.
- Added TMGID field for linking with Second Site/The Master Genealogist websites.
- faceBioData attribute of a person saves all photo descriptors of their faces.
- Central place for face matching.
- Items now link to person data using PersonID avoiding duplication.

### Added

#### Slideshow & Photo Frame Mode
- Auto-cycling slideshow that automatically advances through photos at configurable intervals (1-30 seconds)
- Photos-only filtering - intelligently displays only images, skipping videos and audio
- Photo frame display mode - full-window immersive view with hidden navigation and headers
- Continuous looping through entire collection
- Real-time speed control using Left/Right arrow keys
- Direction reversal with Backspace key
- Random mode toggle (Ctrl+Shift+R key) for non-sequential photo display
- Auto-pause when window loses focus, auto-resume on return
- Visual status overlay showing slideshow state and current settings
- Context-sensitive keyboard shortcuts tooltip
- **Keyboard Shortcuts:**
  - Space: Start/Stop slideshow
  - Left/Right: Decrease/Increase speed
  - Up/Down: Navigate manually and stop slideshow
  - Backspace: Reverse direction
  - Ctrl+Shift+R: Toggle random mode
  - Ctrl+Shift+P/A/V/F: Toggle Photo/Audio/Video filters and Face tags
  - Ctrl+Shift+L: Toggle Limit to Collection filter
  - Escape: Exit photo frame mode

#### Backup & Safety
- Archive > Backup Archive - Creates timestamped backup of accessions.json
- Collections > Backup All Collections - Creates timestamped backups of all collections
- Backup files use `.timestamp` extension (not `.json`) to prevent accidental ingestion
- All backups stored alongside original files for easy access

#### Collection Export
- Collections > Export Collection - Exports collection with complete person library
- **Cross-platform automatic media export** - works on Linux, macOS, and Windows
  - Automatically creates symlinks (fastest, saves disk space)
  - Falls back to hard links if symlinks not available
  - Falls back to file copies if hard links not supported
  - No manual command file execution required
- Exported accessions.json includes persons referenced by items in the collection
- Person faceBioData filtered to only include face descriptors for items within the collection
- Optional validation workflow before export to check for missing items
- Success/error dialogs with detailed feedback (item count, person count, method used)
- Comprehensive error handling with user-friendly error messages
- Gracefully handles missing items by skipping and reporting them

#### Validation
- Collections > Validate Collection - Validates currently selected collection
- Validation reports saved in collections directory with collection key prefix
- Improved workflow: select collection in UI, then validate (no additional prompts)

#### Menu Organization
- New dedicated "Collections" menu in menu bar
- Centralized all collection operations in one location
- Improved discoverability of collection features

#### Documentation
- F1 key opens documentation website from anywhere in the app
- Help menu integration with Documentation and Keyboard Shortcuts links
- Comprehensive keyboard shortcuts documentation for slideshow mode
- Custom About dialog showing version, copyright, license, and links

#### Face Detection
- Optimized model distribution - SSD MobileNet v1 included by default
- Optional MTCNN and TinyFace Detector available via download script
- Instructions for downloading additional face detection models
- Build size reduced by ~2 MB (optional models not bundled)

### Changed
- Reorganized Collections menu - moved operations from File/Database menus to dedicated Collections menu
- Improved face tag overlay rendering for photos with many detected faces
- Metadata display state now persists across photo changes in slideshow
- Updated terminology: "Database" → "Archive" throughout menus and dialogs
- Slideshow random mode changed from R key to Ctrl+Shift+R to avoid menu conflicts
- Validate Collection now uses currently selected collection (no prompt required)

### Removed
- Help > Info menu item (replaced with comprehensive online documentation)
- Bundled MTCNN and TinyFace Detector models (now optional downloads)
- Old static help.html file
- Keyboard shortcuts for sort selection (1-6 keys) - use Sort dropdown instead

### Documentation
- Created VitePress documentation site with comprehensive guides
- Migrated AccessionDataStructure.md to docs/guide/data-structure.md
- Migrated KeyboardShortcuts.md to docs/guide/keyboard-shortcuts.md
- Added face detection guide with model download instructions
- Created OFFLINE-DOCS.md with instructions for bundling docs with app
- Updated .gitignore to exclude optional face detection models

---

## [2.2.6] - 2025-12-31

Previous stable release. For detailed history before 3.0.0, see git commit history.

---

[3.0.0]: https://github.com/Marvbudd/shoebox/releases/tag/v3.0.0
[2.2.6]: https://github.com/Marvbudd/shoebox/releases/tag/v2.2.6
