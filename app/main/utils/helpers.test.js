import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildCollection,
  assertCollectionExportDestinationSafe,
  buildDateParts,
  enrichExistingDateWithTime,
  getCollectionExportDirectory,
  normalizeDateValue,
  resolveAccessionsFilePath,
  sameCalendarDate,
  validateMediaDirectory
} from './helpers.js';

test('getCollectionExportDirectory rejects keys that escape the export root', () => {
  const accessionsPath = path.join(os.tmpdir(), 'archive', 'accessions.json');
  assert.equal(
    getCollectionExportDirectory(accessionsPath, 'family'),
    path.join(os.tmpdir(), 'family')
  );
  assert.throws(() => getCollectionExportDirectory(accessionsPath, '../outside'), /outside the export directory/);
});

test('assertCollectionExportDestinationSafe rejects the source archive even for an empty collection', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shoebox-export-archive-'));
  const archiveRoot = path.join(tempDir, 'archive');
  fs.mkdirSync(archiveRoot);
  const accessionClass = { collections: { getCollection: () => ({ getLinks: () => [] }) } };

  try {
    await assert.rejects(
      assertCollectionExportDestinationSafe(accessionClass, 'archive', path.join(archiveRoot, 'accessions.json'), tempDir),
      /overlaps source archive directory/
    );
    await assert.rejects(
      assertCollectionExportDestinationSafe(accessionClass, 'nested', path.join(archiveRoot, 'accessions.json'), archiveRoot),
      /overlaps source archive directory/
    );
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('assertCollectionExportDestinationSafe rejects an output inside symlink media sources', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shoebox-export-safe-'));
  const archiveRoot = path.join(tempDir, 'archive');
  const sourceDirectory = path.join(tempDir, 'source-photos');
  const mediaDirectory = path.join(archiveRoot, 'photo');
  fs.mkdirSync(sourceDirectory, { recursive: true });
  fs.mkdirSync(archiveRoot, { recursive: true });
  fs.writeFileSync(path.join(sourceDirectory, 'photo.jpg'), 'photo');
  fs.symlinkSync(sourceDirectory, mediaDirectory);

  const itemView = { getType: () => 'photo' };
  const accessionClass = {
    collections: { getCollection: () => ({ getLinks: () => ['photo.jpg'] }) },
    getItemView: () => itemView,
    getMediaPath: (_type, link) => path.join(mediaDirectory, link)
  };

  try {
    await assert.rejects(
      assertCollectionExportDestinationSafe(
        accessionClass,
        'slideset',
        path.join(archiveRoot, 'accessions.json'),
        sourceDirectory
      ),
      /overlaps source media directory/
    );
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('destination protection includes archive media outside the selected collection', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shoebox-export-other-'));
  const archiveRoot = path.join(tempDir, 'archive');
  const mediaDirectory = path.join(archiveRoot, 'photo');
  const outsideMedia = path.join(tempDir, 'exports', 'family');
  fs.mkdirSync(mediaDirectory, { recursive: true });
  fs.mkdirSync(outsideMedia, { recursive: true });
  fs.writeFileSync(path.join(outsideMedia, 'photo.jpg'), 'photo');
  fs.symlinkSync(path.join(outsideMedia, 'photo.jpg'), path.join(mediaDirectory, 'photo.jpg'));
  const accessionClass = {
    accessionJSON: { accessions: { item: [{ type: 'photo', link: 'photo.jpg' }] } },
    collections: { getCollection: () => ({ getLinks: () => [] }) },
    getMediaPath: (_type, link) => path.join(mediaDirectory, link)
  };

  try {
    await assert.rejects(
      assertCollectionExportDestinationSafe(accessionClass, 'family', path.join(archiveRoot, 'accessions.json'), path.join(tempDir, 'exports')),
      /overlaps source media directory/
    );
    assert.equal(fs.readFileSync(path.join(outsideMedia, 'photo.jpg'), 'utf8'), 'photo');
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('buildCollection replaces Shoebox output but preserves the independent slides folder', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shoebox-export-'));
  const archiveRoot = path.join(tempDir, 'archive');
  const destinationRoot = path.join(tempDir, 'exports');
  const collectionDirectory = path.join(destinationRoot, 'family');
  fs.mkdirSync(path.join(archiveRoot, 'photo'), { recursive: true });
  fs.mkdirSync(path.join(archiveRoot, 'audio'));
  fs.mkdirSync(path.join(archiveRoot, 'video'));
  fs.writeFileSync(path.join(archiveRoot, 'photo', 'photo.jpg'), 'photo-data');
  fs.mkdirSync(path.join(collectionDirectory, 'slides'), { recursive: true });
  fs.writeFileSync(path.join(collectionDirectory, 'slides', 'existing.jpg'), 'slides-data');
  fs.writeFileSync(path.join(collectionDirectory, 'stale.txt'), 'stale-data');

  const itemView = {
    itemJSON: { type: 'photo', link: 'photo.jpg' },
    getType: () => 'photo',
    getLink: () => 'photo.jpg'
  };
  const accessionClass = {
    accessionFilename: path.join(archiveRoot, 'accessions.json'),
    collections: { getCollection: () => ({ getLinks: () => ['photo.jpg'] }) },
    getItemView: () => itemView,
    getMediaPath: (_type, link) => path.join(archiveRoot, 'photo', link),
    getAccessions: () => ({ accessions: { item: [itemView.itemJSON] }, persons: {} })
  };

  try {
    const result = await buildCollection(accessionClass, 'family', accessionClass.accessionFilename, destinationRoot);
    assert.equal(result.success, true);
    assert.equal(fs.existsSync(path.join(collectionDirectory, 'stale.txt')), false);
    assert.equal(fs.readFileSync(path.join(collectionDirectory, 'slides', 'existing.jpg'), 'utf8'), 'slides-data');
    assert.ok(fs.existsSync(path.join(collectionDirectory, 'accessions.json')));
    assert.ok(fs.existsSync(path.join(collectionDirectory, 'photo', 'photo.jpg')));
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('normalizeDateValue accepts common date strings and Date objects', () => {
  const fromExif = normalizeDateValue('2024:01:02 03:04:05');
  assert.ok(fromExif instanceof Date);
  assert.equal(fromExif.getFullYear(), 2024);

  const fromIso = normalizeDateValue('2024-01-02T03:04:05');
  assert.ok(fromIso instanceof Date);
  assert.equal(fromIso.getUTCFullYear(), 2024);

  const fromDate = normalizeDateValue(new Date('2024-01-02T03:04:05Z'));
  assert.ok(fromDate instanceof Date);
  assert.equal(fromDate.getUTCFullYear(), 2024);
});

test('buildDateParts includes time only when requested', () => {
  const dateParts = buildDateParts(new Date(2024, 0, 2, 3, 4, 5), { includeTime: true });
  assert.equal(dateParts.year, 2024);
  assert.equal(dateParts.month, 'Jan');
  assert.equal(dateParts.day, 2);
  assert.equal(dateParts.time, '03:04:05');
});

test('enrichExistingDateWithTime adds time only when the calendar date matches', () => {
  const updatedDate = enrichExistingDateWithTime(
    { year: 2024, month: 'Jan', day: 2 },
    new Date(2024, 0, 2, 3, 4, 5),
    true
  );

  assert.deepEqual(updatedDate, {
    year: 2024,
    month: 'Jan',
    day: 2,
    time: '03:04:05'
  });

  assert.equal(
    sameCalendarDate({ year: 2024, month: 'Jan', day: 2 }, new Date(2024, 0, 3, 3, 4, 5)),
    false
  );

  assert.equal(
    enrichExistingDateWithTime(
      { year: 2024, month: 'Jan', day: 2 },
      new Date(2024, 0, 3, 3, 4, 5),
      true
    ),
    null
  );
});

test('resolveAccessionsFilePath uses the selected directory as the archive root', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shoebox-helpers-'));
  const archiveRoot = path.join(tempDir, 'archive');
  fs.mkdirSync(archiveRoot, { recursive: true });

  const accessionsPath = path.join(archiveRoot, 'accessions.json');
  fs.writeFileSync(accessionsPath, '{}');
  assert.equal(resolveAccessionsFilePath(archiveRoot), accessionsPath);
});

test('resolveAccessionsFilePath preserves an explicit accessions.json file path', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shoebox-helpers-'));
  const archiveRoot = path.join(tempDir, 'archive');
  fs.mkdirSync(archiveRoot, { recursive: true });

  const accessionsPath = path.join(archiveRoot, 'accessions.json');
  fs.writeFileSync(accessionsPath, '{}');
  assert.equal(resolveAccessionsFilePath(accessionsPath), accessionsPath);
});

test('validateMediaDirectory reports missing media folders clearly', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shoebox-media-'));
  const result = validateMediaDirectory(tempDir);
  assert.equal(result.valid, false);
  assert.match(result.reason, /photo|audio|video/);
});

test('validateMediaDirectory succeeds when all required media folders exist', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shoebox-media-'));
  for (const folder of ['photo', 'audio', 'video']) {
    fs.mkdirSync(path.join(tempDir, folder), { recursive: true });
  }

  const result = validateMediaDirectory(tempDir);
  assert.equal(result.valid, true);
  assert.match(result.reason, /Found media folders/);
});
