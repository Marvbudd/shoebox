---
audience: general
---

# Collections

> Audience: General users

Collections allow you to create themed subsets of your archive for organizing, sharing, or presentations.

## Overview

A collection is a **reference** to items in your archive, not a duplicate. When you create a collection:

- Items stay in the main archive
- Collection contains only references (by accession number and file link)
- Deleting a collection doesn't delete the items
- One item can appear in multiple collections
- No limit to collection size

See [Archives vs Collections](../guide/archives-vs-collections.md) for conceptual explanation.

## Creating a Collection

### Using Collection Manager

1. Open **Collections > Create Collection**
2. Fill in the collection details:
   - **Key**: Short filename with no spaces (e.g., `vacation2024`)
   - **Text**: Display name for dropdowns (keep under 15 characters)
   - **Title**: Full descriptive title (used when exported)
3. Click **Create**

The collection is immediately created and ready to use. You can now add items to it.

## Adding Items to Collections

### Double-Click Method

1. Load a collection from the collection dropdown at the bottom of the main window
2. Browse your full archive (or limit to collection items only—see Loading Collections below)
3. **Double-click** an individual item to toggle it in/out of the loaded collection
   - Items in the collection appear with **green background** in the navigation column
   - Items also show their collection membership in the metadata panel

### Multi-Select Method

Use the Main Window navigation list to update several items efficiently:

1. Click the first item to set the selection anchor.
2. Use **Shift+Click** to select a contiguous range, or **Ctrl+Click** (Windows/Linux) / **Cmd+Click** (macOS) to add or remove individual items.
3. Use **Ctrl+A** / **Cmd+A** to select all visible items when appropriate.
4. With the collection selected, double-click any selected row to toggle the entire selection in or out of the collection.

Selected rows remain visibly highlighted while you move the mouse. The dashed outline identifies the current preview row, while the solid background identifies the multi-selection. The selection count appears beside the main controls and clears after the batch toggle.

### Manual Selection

When viewing items, you can see which collections they belong to in the item details panel.

## Managing Collections

### Viewing Collections

All collections are stored as JSON files in the `collections/` subdirectory next to your `accessions.json` file. Each collection has:
- **Key**: The filename (without `.json` extension)
- **Text**: Short display name
- **Title**: Full descriptive title
- **Items**: Array of accession numbers and file links

### Deleting Collections

1. Open **Collections > Delete Collection**
2. Select the collection to delete
3. Confirm deletion

::: info Archive, Not Delete
Deleting a collection doesn't actually delete the file—it renames it with a timestamp instead of the `.json` extension. This prevents it from being loaded but preserves it for recovery. You can manually restore it by renaming it back to `.json`.
:::

### Loading Collections

Use the collection dropdown at the **bottom of the main window** to:
- View all available collections
- Select a collection to work with
- Return to full archive view (select "All Items" or equivalent)

**Limit Checkbox:**
The **Limit to Collection** checkbox (Ctrl+Shift+L) controls what appears in the navigation list:
- **Checked**: Only items in the loaded collection appear in navigation (filtered view)
- **Unchecked**: All archive items appear, with collection items shown in green

This allows you to either focus on the collection or browse your full archive while adding items to the collection.

## Exporting Collections

Export a collection as a Shoebox archive, a folder of labelled photos, or both. Slides can be viewed in an ordinary photo viewer or slideshow without Shoebox.

### How Export Works

1. Select the collection you want to export.
2. Choose **Collections > Export Collection...**. The command appears when a collection is active.
3. Choose an export location, or keep the default: the parent of the directory containing the current `accessions.json` file. Shoebox creates a subdirectory named for the collection key there.
4. Select **Shoebox collection**, **Slides**, or both. For Slides, choose whether to include people labels, date, location and description, and check the preview.
5. Click **Export**. Confirm replacement if requested. For a Shoebox collection, you may also validate it before export.

Shoebox displays progress and reports missing or failed items. If the destination overlaps a source-media directory, choose a different folder.

::: warning Replacing an existing export
When **Shoebox collection** is selected, re-exporting removes everything already in the collection output directory except its `slides` folder, including any unrelated files you placed there. When **Slides** is selected, its existing `slides` folder is replaced. Selecting both replaces both outputs. Confirm the destination before proceeding and keep other files elsewhere.
:::

### What Gets Exported

When **Shoebox collection** is selected, the export directory contains:

#### 1. `accessions.json`
A complete, standalone archive file containing:
- Only the items in the collection
- All metadata for those items
- Person library entries referenced by those items
- Proper structure for opening as a Shoebox archive

#### 2. Media Files (automatic)
Shoebox automatically creates the media file structure using the best method for your platform:

**Cross-Platform Export Strategy:**

1. **Symbolic Links** (default, best option)
   - Works on Linux and macOS automatically
   - Works on Windows 10+ with Developer Mode enabled
   - Saves disk space by referencing original files
   - Instant export, no file copying needed

2. **Hard Links** (automatic fallback)
   - Used if symbolic links aren't available
   - Works on all platforms when source and destination are on the same filesystem
   - Still saves disk space (same file, multiple directory entries)
   - No file duplication

3. **File Copies** (final fallback)
   - Used if links aren't supported or cross-filesystem export
   - Duplicates files but guaranteed to work everywhere
   - Slower for large collections but creates fully independent copy

Shoebox automatically tries each method in order and uses the first one that succeeds. The success dialog shows which method was used.

**Missing Items**: If any items in the collection are no longer in the archive, they are skipped and reported in the warnings section of the export dialog.

### Slides

When **Slides** is selected, Shoebox renders collection photos as full-resolution JPEGs in the output directory's `slides/` folder. Audio and video are not included. The selected annotations are drawn onto the image: location at the upper left, date at the lower left, description centered at the bottom, and people labels near their faces. The original photos are not modified.

After a successful Slides export, the date, location and description choices are also used for Shift-click photo snapshots in the Main Window and Media Manager. A snapshot's face labels and regions follow that window's **Face Labels** mode; the Slides **People labels** checkbox controls Slides only. The two windows save their Face Labels modes separately. Previewing or cancelling the export does not save new annotation choices.

Shift-click snapshots are high-quality JPEGs. JPEG is lossy and transparent areas are rendered white; originals are not modified. The text is visible on the JPEG itself; this does not promise that it is stored as editable EXIF or other embedded metadata.

Slides-only export does not create a Shoebox archive or its media folders. If no photos can be rendered, an existing `slides/` folder is left unchanged. If some fail, the export reports warnings and replaces the folder with the successfully rendered slides.

### Directory Structure

When both options are selected, the result looks like this:
```
chosen-export-folder/
   collection-key/
      accessions.json    (Shoebox collection subset)
      audio/             (linked or copied media)
      photo/             (linked or copied media)
      video/             (linked or copied media)
      slides/            (rendered JPEG photos)
```

Open the exported `accessions.json` in Shoebox to browse the archive, or open the JPEGs in `slides/` with a photo viewer.

### Sharing Collections

To share a collection with others:

**Slides:** Share the `slides/` folder directly. Its JPEGs are independent rendered files and do not require Shoebox.

**Shoebox collection:** Open the exported `accessions.json` in Shoebox. Media may be symlinks or hard links rather than copies. Symlinks can point back to the original archive and may break on another computer; copying tools do not all follow them. Ensure the shared copy contains the actual media files, and test it independently before sharing.

The Shoebox archive and Slides can be exported independently or together. Re-exporting the Shoebox archive preserves `slides/` unless Slides is also selected.

## Use Cases

### Event Collections

Create collections for specific events:
- "Family Reunion 2024"
- "Grandma's 90th Birthday"
- "Europe Vacation 2019"

### People Collections

Group all media featuring specific people:
- "All Photos of Grandpa"
- "Dad's Childhood"
- "The Smith Siblings"

Use the "Sort by Person" dropdown to find all items featuring someone, then add them to a collection.

### Theme Collections

Organize by theme or topic:
- "Holiday Celebrations"
- "Military Service"
- "School Photos"
- "Weddings"

### Presentation Collections

Curate highlights for slideshows or sharing:
- "Best of 2024"
- "Family History Highlights"
- "Favorites for Digital Frame"

Load the collection and press **Space** to start a slideshow with only those items.

## Maintenance Collections

Maintenance collections are automatically generated collections that help identify items needing data completion. These system-created collections use the `_` prefix to appear first in collection dropdowns.

### Creating Maintenance Collections

1. Go to **Collections > Create Maintenance Collections**
2. If existing maintenance collections exist, confirm replacement
3. View the summary showing how many items were found for each category

The system scans your entire archive and creates collections for items missing data or requiring attention:
- **Location data** (`_nolocation`) - Items with no location information
- **Person data** (`_nopersons`) - Items with no people identified
- **Source data** (`_nosource`) - Items with no source attribution
- **Description** (`_nodescription`) - Items with no description text
- **Living people** (`_living`) - Items containing people marked as living
- **Same date/time** (`_samedatetime`) - Items that share the same recorded date/time - they may be duplicates

### Using Maintenance Collections

**Workflow for Data Completion:**
1. Create maintenance collections to identify gaps
2. Load a maintenance collection (e.g., "Missing Loc") from the dropdown
3. Enable **Limit to Collection** to focus only on those items
4. Work through items adding missing data
5. Re-run **Create Maintenance Collections** to refresh and track progress

**Key Features:**
- Empty collections are not created (if all items have location data, `_no-location.json` won't exist)
- Collections are replaced each time you run the command (always current)
- Use collection checkboxes to see which items still need work
- Combine with sorting to prioritize (e.g., sort by date to fill in chronological order)

**Collection Properties:**
| Collection ID | Display Text | Description |
|--------------|--------------|-------------|
| `_nolocation` | Missing Loc | Items with empty or missing location array |
| `_nopersons` | Missing Person | Items with empty or missing person array |
| `_nosource` | Missing Source | Items with empty or missing source array |
| `_nodescription` | Missing Desc | Items with empty, missing, or whitespace-only description |
| `_living` | Living People | Items with at least one person marked as living |
| `_samedatetime` | Same Date/Time | Items where two or more entries have the same date/time; items without a time value are excluded |

::: tip Use Case: Archive Quality Control
Before releasing or sharing your family archive, run Create Maintenance Collections to find all items still needing metadata. Work through each collection systematically until all are empty, then you'll know your archive is complete.
:::

::: tip Use Case: Privacy & Permissions
The **Living People** collection helps identify items containing people who are still alive. Use this collection to:
- Review items before sharing publicly to respect privacy
- Identify items requiring permission before publication
- Apply appropriate access restrictions or watermarks
- Manage sensitive content in compliance with privacy regulations
:::

### Deleting Maintenance Collections

Maintenance collections are regular collections and can be deleted using **Collections > Delete Collection**. However, it's often easier to simply re-run **Create Maintenance Collections** to replace them with updated data.

## Symlink-Named Collections

Symlink-named collections are generated from directory groupings represented by symlink-backed archive items.

### When to Use This

Use this immediately after **Archive > Add Media Metadata** creates `accessions.json` when your archive items are symlink-backed and you want Shoebox collections that mirror existing source folder groupings.

This helps operators apply bulk metadata by group, especially when source directory names carry useful context such as date, activity, or location.

### Creating Symlink-Named Collections

1. Go to **Collections > Create Symlink Named Collections**
2. Shoebox checks for `mklinks.conf` next to `accessions.json`
3. Shoebox reads line 2 of `mklinks.conf` as the source directory root
4. For each top-level directory represented by symlink targets under that root, Shoebox creates or updates one collection

Rules:
- Only symlink-backed archive items are considered
- Non-symlink items are ignored
- Items outside the configured source root are ignored
- Collection `text` and `title` are set to the source directory name
- Collection key is derived from the source directory name with spaces removed
- If a collection already exists, items are added without duplicating existing links

If `mklinks.conf` is missing or line 2 is missing/invalid, Shoebox warns the operator and does not create symlink-named collections.

## Validation

Validate collections to check for issues:

1. Go to **Collections > Validate Collection**
2. Select the collection to validate
3. Review the validation report

Checks include:
- All referenced items exist in the archive
- All referenced files exist on disk
- Accession numbers are valid
- Collection structure is correct

Results are saved to a timestamped log file in the archive directory.

## Backup

Backup all collections at once:

1. Go to **Collections > Backup All Collections**
2. Timestamped copies are created for each collection

## Related Documentation

- [Collection Set Operations Implementation](./collection-set-operations.md)
- [Managing Multiple Archives](../guide/managing-multiple-archives.md)
- [Archive Data Structure](../guide/data-structure.md)

Backup files have the same name as the collection with a timestamp appended (no `.json` extension to prevent them from being loaded as active collections).

## Collections Menu Reference

- **Create Collection**: Create a new collection
- **Delete Collection**: Archive a collection (rename with timestamp)
- **Update Collection**: Save changes to loaded collection
- **Validate Collection**: Check collection integrity
- **Backup All Collections**: Create timestamped backups
- **Create Maintenance Collections**: Generate collections for items with missing data
- **Create Symlink Named Collections**: Generate collections from symlink source directories (using `mklinks.conf` line 2)
- **Export Collection**: Create shareable directory (only visible when collection loaded)

## Best Practices

### Naming

- **Key**: Short, no spaces, lowercase recommended (e.g., `vacation2024`, `wedding_photos`)
- **Text**: Brief but descriptive, under 15 characters (shows in dropdown)
- **Title**: Full descriptive title (shows when exported or in reports)

### Organization

- Create collections for specific purposes (events, people, themes)
- Use meaningful names that explain the collection's purpose

### Workflow

1. Create collection with descriptive key/text/title
2. Load the collection in main window
3. Browse archive and double-click items to add them
4. Validate collection to ensure all items exist
5. Export collection if sharing with others
6. Backup collections periodically

## Technical Details

- Collections stored in `collections/` subdirectory next to `accessions.json`
- Each collection is a separate JSON file: `<key>.json`
- Collections reference items by accession number and file link
- Export creates parent-level directory named after collection key
- Deleted collections renamed with timestamp (recoverable)
- No limit to number of items in a collection

## Related

- [Archives vs Collections](../guide/archives-vs-collections.md) - Conceptual differences
- [Creating Your Archive](../guide/creating-archive.md) - Building your archive
- [Slideshow Mode](./slideshow.md) - Present collections as slideshows
- [Keyboard Shortcuts](../guide/keyboard-shortcuts.md) - Navigation shortcuts
