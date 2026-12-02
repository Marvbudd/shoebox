---
audience: general
---

# Metadata

> Audience: General users

## Overview

Metadata is the contextual information that makes your media meaningful. In Shoebox, you can add rich metadata to every item in your archive.

## Types of Metadata

### People

Link items to biographical person records:

- **Person Manager**: Centralized biographical database
- **Person Links**: Items are related to people, and Sources are people
- **Position**: Add descriptive info for position in photo (e.g., "holding baby")
- **Face Detection**: AI-powered face tagging - tagging optional
- **Audio/Video Descriptions**: Photo can be related to media by a playlist

See [Person Manager](#person-manager) below.

### Dates

Document when media was created:

- **Full dates**: Year, month, and day
- **Partial dates**: Year only, or year and month
- **Flexible entry**: Supports partial date formats (year, month, day)

### Locations

Multi-level hierarchy for places:

- **City**: Portland
- **State/Province**: Oregon
- **GPS Coordinates**: Click coordinates in Media Details to open location in Google Maps
- **Reverse Geocoding**: Use "Look up location" button in Media Manager to convert GPS to city/state names

### Descriptions

Free-text narratives:

- What's happening in the photo/video
- Who's present and what they're doing
- Stories and memories associated
- Transcriptions for audio recordings

### Sources

Document provenance:

- What person provided this item
- Date it was obtained - possible reference to email or source records
- List other people who provided this item, multiple sources accepted

### Playlists

Link related media together:

- Audio narration for a photo
- Scanned Photo related to people in a poor quality video with interesting story
- Audio/video items list related photos
- **Inverse Playlists**: Referenced audio/video automatically shows a “References” list back to the items that link to it

**How to Use Playlists:**
- When viewing a photo with playlist entries, click a playlist entry to jump to that specific segment of the referenced audio/video
- When viewing audio/video, the "References" section shows which photos are mentioned at specific timestamps (automatic inverse playlists)
- Example: A photo might have a playlist entry linking to a 90-second segment of an oral history where the photo is discussed

## Person Manager

### Centralized Person Database

The Person Manager maintains biographical data:

**Access**: **Archive > Person Manager**

**Features**:
- Add new people with names and biographical data
- Edit existing person information
- Link to genealogy software via TMGID
- Mark people as living for privacy management
- Accessed from main menu or Media Manager (👤 button)

For complete details on using Person Manager, see [Creating Your Archive - Managing People](../guide/creating-archive.md#managing-people).

### Managing Person Records at Scale

**Deleting Unused Person Records**

After reorganizing archives or removing items, you may have person records that aren't linked to any items:

- Run **Archive > Validate** to detect unreferenced persons
- Click **Cleanup Unreferenced Persons** button to remove them
- Backup created automatically before cleanup
- See validation log for list of removed persons

**Importing Persons from Another Archive**

For advanced workflows involving multiple archives, see [Managing Multiple Archives](../guide/managing-multiple-archives.md). This includes:
- Importing persons to maintain personID consistency
- Full archive import with conflict detection  
- Collaborative workflows and consolidation strategies

## Data Storage

All metadata is stored in the `accessions.json` file:

- **Person Library Pattern**: Person biographical data stored once, referenced by personID
- **Item Metadata**: Each photo/video/audio item stores dates, locations, descriptions, playlists
- **Relationships**: Items reference people via personID, not by storing names directly
- **Portability**: All paths relative to accessions.json location

For complete technical reference, see [Data Structure Guide](../guide/data-structure.md).

## Best Practices

### Be Consistent

- Use standard date formats
- Spell names consistently - they sort better
- Use same location hierarchy
- Develop naming conventions - sorts help locate related items

### Be Thorough

- Document what you know now (memory fades)
- Add sources (provenance is valuable)
- Include context (why this photo matters)
- Tag people systematically - start with recent clear photos - others identify properly

### Be Realistic

- Don't let perfect be the enemy of good
- Add basic metadata first (date, people)
- Enhance with details over time
- Batch similar items for efficiency

## Editing Metadata

### Adding New Items

**Archive > Add Media Metadata**:

1. Directory and title auto-fill if working with current archive (click Browse to change)
2. Fill in metadata that applies to all items - batches can have same metadata
3. Save - Shoebox scans and adds new items that aren't already in the database

See [Creating Your Archive - Adding Items](../guide/creating-archive.md#adding-items) for details.

### Editing Existing Items

**Collections** (Put items needing common updates in a collection):

1. Update Collection allows adding common metadata fields in a batch

### Media Manager

**Media Manager** provides a dedicated interface for editing individual item metadata with a two-pane layout optimized for efficient editing:

**Access**: 
- Select an item in the main window and click **Edit Media** button in the details pane
- Use **Archive > Edit Media** menu (Alt+R, E)

**Interface Layout**:

The Media Manager uses a two-column layout:

- **Left Column**: Metadata editing forms
  - People section with scrollable list (up to 5 people before scrolling)
  - Basic info (accession, file, type, archive path, file status)
  - Date entry (year, month, day, with optional time)
  - Location fields (city, state, GPS lookup)
  - Source information
  - Playlist entries
  - Action buttons (Save, Delete, Cancel)

- **Right Column**: Media preview and face detection
  - Large media preview (photo/video/audio)
  - Click preview to open media in external window
  - Reorganized face detection controls (for photos) with batch-first action grouping
  - Detected faces visualization
  - Face-to-person assignment

Recent usability updates emphasize queue-based throughput:

- Batch-related controls and status are grouped near the preview for faster review loops
- Queue navigation and save-and-navigate actions stay visible in a consistent position
- Progress and completion messaging are consolidated to reduce duplicate status text during batch work

**People Section Features**:

- **Person selection**: Dropdown populated from Person Manager database
- **Person Manager access**: Click 👤 button to open Person Manager
- **Select mode shortcut**: When Person Manager is opened from Media Manager for selection, double-click a person to select and confirm in one step (same result as **Select This Person**)
- **Position context**: Add descriptive text (e.g., "holding baby", "in back row")
- **Reorder controls**: Use ▲ ▼ buttons to change person order
- **Face assignment**: For photos, use "Assign Face" dropdown to match detected faces (shown with confidence %)
- **Add/Remove**: Use "+ Add Person" button for additional slots, × button to remove
- **Scrolling**: People list scrolls automatically when more than 5 people are added

**Face Detection Workflow** (for photos):

1. Click **Detect Faces** button in preview section
2. Select detection model (SSD recommended, defaults to previously used model)
3. Detected faces appear with numbered overlays
4. Select person from dropdown
5. Use "Assign Face" dropdown to match numbered faces
6. Click **Assign** button to link person to face
7. Confidence percentage shown for assignments

**False-positive cleanup shortcut:**

If detection produces many incorrect faces (for example, pattern-heavy photos with no real people), click **Clear** in the unresolved faces section in Media Manager. Use **Clear Unassigned** in the People section when you also want to remove person rows without current face matches for that item. Save, then run detection again with tighter settings if needed.

**Batch Face Processing (queue mode):**

1. Open Media Manager from a collection with **Limit** enabled
2. Click **Run Batch Face Phase 1**
3. Confirm the run to process queue items in order with progress and cancellation
4. Let Shoebox preserve existing assignments and store unmatched regions as unresolved candidates
5. Optional: create/refresh maintenance collections when prompted to build archive-wide unresolved review queues
6. Review items and finish assignments per photo from either:
  - your current working collection, or
  - **Face Candidates: Unresolved** (maintenance queue)
7. For person-centric review, open **Person Manager** and click **Match Unassigned** on a person with face descriptors
8. Face Matching will then present descriptor groups one at a time, ranking unresolved faces nearest to each descriptor so you can assign the best matches before moving on

**Navigation**:

- **Queue navigation**: Enable the **Limit** checkbox to activate queue mode when editing from a collection. With Limit enabled, Previous/Next buttons navigate through all items in the selected collection using the current sort order. With Limit disabled, only the selected item is edited (no queue)
- **Keyboard shortcuts**: Use arrow keys for quick navigation within the queue
- **Cancel**: Returns to main window without saving

**Saving**:

- Click **Save** to commit changes
- Unsaved changes warning appears if you navigate away
- All metadata saved to `accessions.json`

::: tip Efficient Workflow
1. Create a collection of similar items
2. Enable the **Limit** checkbox to activate queue mode
3. Open first item in Media Manager (Archive > Edit Media)
4. Fill in common metadata (people, locations)
5. Use Next button to move through queue
6. Modify only what's different for each item
7. Face detection pre-selects last-used model per photo
8. For large photo sets, run **Run Batch Face Phase 1** first, then review the generated **Face Candidates: Unresolved** collection
9. If you already know the person you want to refine, use **People > Manage Persons** and **Match Unassigned** to work descriptor-by-descriptor instead of reviewing the whole collection first
:::

## Metadata Display

### In Main Window

- **Preview Pane**: Shows photo/video/audio preview
- **Detail Pane**: Displays complete metadata for selected item
- **Person Links**: Click person names with TMGID to open genealogy website
- **GPS Coordinates**: Click location coordinates to open in Google Maps
- **Playlists**: Click playlist entries to jump to referenced audio/video segments

## Metadata Cleanup

### Deleting Items and Cleaning Up Metadata

When you need to remove duplicate, low-quality, or broken media references, Media Manager now handles both filesystem deletion and metadata cleanup in one place.

**Using Media Manager** (Archive > Edit Media):

1. Load the item in **Media Manager**
2. Review the file details shown in the left column:
  - Archive path
  - Symlink path (if the archive entry is a symlink)
  - File size
  - File status
3. Click **Delete Item** to open the delete review dialog
4. Choose the appropriate action:
  - **Missing file**: delete metadata only
  - **Regular file**: move the file to the system trash and delete metadata
  - **Symlink**: either delete metadata plus symlink only, or delete metadata plus symlink plus target file

**Safety Features:**
- Delete review dialog shows exact archive and symlink paths before anything is removed
- Physical files are moved to the system trash rather than deleted permanently
- Photos cannot be deleted if they contain playlist entries
- Audio and video items cannot be deleted if other items reference them in playlists
- Missing files can still be cleaned up by deleting metadata only
- File status is highlighted so broken archive entries are easy to spot

**Recommended Workflow:**
1. Review your media files and identify duplicates or poor quality items
2. Open items in Media Manager to verify archive path, symlink status, and file size before deleting
3. Use the delete review dialog to choose whether to remove metadata only, trash the file, or trash both symlink and target
4. If you are working from a collection queue, Shoebox advances to the next item after a successful delete

### Finding Duplicate Photos

Choose **Archive > Find Duplicate Photos** to scan all photos in the current archive. Shoebox displays reading and comparison progress, then writes a report named `duplicate-photos-<timestamp>.html` beside `accessions.json`. Choose **Open Report** in the completion dialog to view it in your browser.

The report groups related likely matching pairs and shows thumbnails, Shoebox links, archive paths, symlink targets when applicable, dimensions and file sizes. Click an archive path to open a photo. Groups connect pairs that share a photo; not every photo in a group necessarily matches every other photo in that group.

The comparison can find resized or recompressed copies without relying on filenames or dates. It does not modify or delete any photos. Matches are suggestions, not proof: review each pair before using Media Manager to remove an item. Unrelated photos may be suggested, and cropped or heavily edited copies can be missed. Photos that could not be read are listed in the report.

### Deleting Unused Person Records

Keep your Person Library clean by removing person records that are no longer referenced:

**Using Person Manager** (Archive > Person Manager):

1. Select a person from the list
2. A **Delete Person** button appears (only when no items reference this person)
3. Click to remove the person record

**Using Archive Validation** (Archive > Validate):

1. Run validation to detect:
  - unreferenced persons
  - orphaned face descriptors
  - orphaned/invalid unresolved face candidates (`candidatefaces`)
2. If issues are found, cleanup buttons appear (for example, **Cleanup Unreferenced Persons**, **Cleanup Orphaned Descriptors**, **Cleanup Orphaned Face Candidates**)
3. Click the relevant cleanup action to remove invalid/unreferenced data
4. A summary of removed records is shown for confirmation
5. Archive is automatically backed up before cleanup

**Safety Features:**
- Delete button only appears when itemCount is 0 (no references)
- Shows warning when person cannot be deleted: "Cannot delete: X item(s) reference this person"
- Item count displayed for each person in the library
- Prevents deletion of persons linked to your media
- Requires confirmation before deleting
- Automatic backup before batch cleanup via validation

**When to Delete Persons:**
- Test persons created during face detection experiments
- Duplicate person records that were consolidated
- Persons added by mistake
- After removing all items that referenced a specific person
- After importing person library and using only a subset

::: tip Cleanup Strategy
For large cleanup operations:
1. Create backups first (Archive > Backup Archive)
2. Delete poor quality media files in batches
3. Use Media Manager to review and clean metadata
4. Run Archive Validation (Archive > Validate) to identify cleanup opportunities
5. Use validation cleanup buttons for batch removal of orphaned data
6. Verify your archive integrity after major cleanups
:::

## Related

- [Data Structure](../guide/data-structure.md)
- [Creating Your Archive](../guide/creating-archive.md)
- [Face Detection](./face-detection.md)
