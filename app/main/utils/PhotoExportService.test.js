import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import canvas from 'canvas';
import { registerAccessionsHandlers } from '../ipc/accessionsHandlers.js';
import { computeFaceOverlayLayout, resolveSavedFaceOverlayMode } from '../../render/vue/shared/faceOverlayEngine.js';
import {
  exportCollectionSlides,
  getCollectionExportOptionsForSave,
  normalizeCollectionExportOptions,
  renderPhotoSnapshotBuffer
} from './PhotoExportService.js';

async function createSourcePhoto(directory, name = 'photo.png') {
  await fs.mkdir(directory, { recursive: true });
  const filePath = path.join(directory, name);
  const image = canvas.createCanvas(640, 480);
  const context = image.getContext('2d');
  context.fillStyle = '#6f8791';
  context.fillRect(0, 0, image.width, image.height);
  await fs.writeFile(filePath, image.toBuffer('image/png'));
  return filePath;
}

function createFakeAccessionClass(archiveRoot, itemView) {
  return {
    accessionFilename: path.join(archiveRoot, 'accessions.json'),
    collections: { getCollection: () => ({ getLinks: () => [itemView.getLink()] }) },
    getItemView: () => itemView,
    getMediaPath: (_type, link) => path.join(archiveRoot, 'photo', link)
  };
}

test('face mode restoration honors explicit off and falls back to legacy settings', () => {
  assert.equal(resolveSavedFaceOverlayMode('off', true), 'off');
  assert.equal(resolveSavedFaceOverlayMode('all', false), 'all');
  assert.equal(resolveSavedFaceOverlayMode('smart', false), 'regions');
  assert.equal(resolveSavedFaceOverlayMode(undefined, true), 'regions');
  assert.equal(resolveSavedFaceOverlayMode('invalid', false), 'off');
});

test('face-control hover highlights matched and unassigned regions while mode stays off', () => {
  const faces = [
    { faceIndex: 0, label: 'Example Person', state: 'matched', region: { x: 0.3, y: 0.3, w: 0.15, h: 0.15 } },
    { faceIndex: 1, label: null, state: 'unmatched', region: { x: 0.7, y: 0.6, w: 0.15, h: 0.15 } }
  ];
  const options = { faces, renderWidth: 640, renderHeight: 480, mode: 'off' };

  const matchedHover = computeFaceOverlayLayout({ ...options, hoveredFaceIndex: 0, highlightHoveredRegion: true });
  assert.equal(matchedHover[0].regionVisible, true);
  assert.equal(matchedHover[0].labelVisible, true);
  assert.equal(matchedHover[1].regionVisible, false);

  const unassignedHover = computeFaceOverlayLayout({ ...options, hoveredFaceIndex: 1, highlightHoveredRegion: true });
  assert.equal(unassignedHover[1].regionVisible, true);
  assert.equal(unassignedHover[1].labelVisible, false);

  for (const mode of ['on', 'regions', 'all']) {
    const hover = computeFaceOverlayLayout({ ...options, mode, hoveredFaceIndex: 0, highlightHoveredRegion: true });
    assert.equal(hover[0].regionVisible, true, `${mode} should highlight the hovered face`);
    assert.equal(hover[0].labelVisible, true, `${mode} should show the hovered name`);
    assert.equal(hover[1].regionVisible, false, `${mode} should isolate the hovered face`);
  }

  const afterHover = computeFaceOverlayLayout(options);
  assert.ok(afterHover.every(face => !face.regionVisible && !face.labelVisible));
});

test('normalizeCollectionExportOptions defaults to Shoebox only with slide metadata selected', () => {
  assert.deepEqual(normalizeCollectionExportOptions(), {
    exportArchive: true,
    exportSlides: false,
    metadata: { peopleLabels: true, date: true, location: true, description: true }
  });
  assert.deepEqual(normalizeCollectionExportOptions({ exportArchive: false, exportSlides: true, metadata: { date: false } }), {
    exportArchive: false,
    exportSlides: true,
    metadata: { peopleLabels: true, date: false, location: true, description: true }
  });
});

test('only successful Slides exports update saved annotation choices', () => {
  const previous = { peopleLabels: true, date: false, location: false, description: true };
  const requested = { exportArchive: true, exportSlides: true, metadata: { peopleLabels: false, date: true, location: true, description: false } };
  assert.deepEqual(getCollectionExportOptionsForSave(requested, false, previous).metadata, previous);
  assert.deepEqual(getCollectionExportOptionsForSave({ ...requested, exportSlides: false }, true, previous).metadata, previous);
  assert.deepEqual(getCollectionExportOptionsForSave(requested, true, previous).metadata, requested.metadata);
});

test('JPEG snapshots flatten transparent photos onto white', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'shoebox-transparent-'));
  try {
    const sourcePath = path.join(tempDir, 'transparent.png');
    await fs.writeFile(sourcePath, canvas.createCanvas(64, 64).toBuffer('image/png'));
    const imageBytes = await renderPhotoSnapshotBuffer({ sourcePath, faceMode: 'off', metadataOptions: { date: false, location: false, description: false }, format: 'jpeg' });
    const image = await canvas.loadImage(imageBytes);
    const result = canvas.createCanvas(64, 64);
    result.getContext('2d').drawImage(image, 0, 0);
    assert.ok(result.getContext('2d').getImageData(32, 32, 1, 1).data[0] > 240);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test('renderPhotoSnapshotBuffer creates a labelled JPEG and respects metadata switches', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'shoebox-render-'));
  const sourcePath = await createSourcePhoto(tempDir);
  const itemView = {
    itemJSON: {
      date: { year: 1900 },
      location: [{ city: 'Sample City', state: 'ST' }],
      description: 'A sample description'
    },
    getFaceRegionsData: () => [{ index: 1, name: 'Example Person', region: { x: 0.5, y: 0.4, w: 0.2, h: 0.2 } }]
  };

  try {
    const sourceBefore = await fs.readFile(sourcePath);
    const labelled = await renderPhotoSnapshotBuffer({ sourcePath, itemView, metadataOptions: { peopleLabels: true, date: true, location: true, description: true }, format: 'jpeg' });
    const clean = await renderPhotoSnapshotBuffer({ sourcePath, itemView, metadataOptions: { peopleLabels: false, date: false, location: false, description: false }, format: 'jpeg' });

    assert.equal(labelled.subarray(0, 2).toString('hex'), 'ffd8');
    assert.notDeepEqual(labelled, clean);
    assert.deepEqual(await fs.readFile(sourcePath), sourceBefore);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test('snapshot face mode is independent of the Slides people-label choice', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'shoebox-snapshot-modes-'));
  const sourcePath = await createSourcePhoto(tempDir);
  const faces = [{ faceIndex: 0, numberText: '1', label: 'Example Person', state: 'matched', region: { x: 0.5, y: 0.4, w: 0.2, h: 0.2 } }];
  const metadataOptions = { peopleLabels: false, date: false, location: false, description: false };

  try {
    const render = faceMode => renderPhotoSnapshotBuffer({ sourcePath, faces, metadataOptions, faceMode, format: 'jpeg' });
    const off = await render('off');
    const on = await render('on');
    const regions = await render('regions');
    const all = await render('all');
    const offWithSlideLabels = await renderPhotoSnapshotBuffer({
      sourcePath,
      faces,
      metadataOptions: { ...metadataOptions, peopleLabels: true },
      faceMode: 'off',
      format: 'jpeg'
    });
    assert.equal(off.subarray(0, 2).toString('hex'), 'ffd8');
    assert.deepEqual(off, offWithSlideLabels);
    assert.notDeepEqual(off, on);
    assert.notDeepEqual(off, regions);
    assert.notDeepEqual(on, all);
    assert.notDeepEqual(regions, all);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test('snapshot IPC writes JPEGs using the caller face mode and saved metadata choices', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'shoebox-snapshot-ipc-'));
  const previousCache = process.env.XDG_CACHE_HOME;
  process.env.XDG_CACHE_HOME = path.join(tempDir, 'cache');

  try {
    const sourcePath = await createSourcePhoto(tempDir);
    const itemView = {
      itemJSON: { date: { year: 1900 }, location: [], description: '' },
      getType: () => 'photo',
      getFaceRegionsData: () => []
    };
    const accessionClass = {
      getItemView: () => itemView,
      getMediaPath: () => sourcePath
    };
    const handlers = new Map();
    const ipcMain = { handle: (name, handler) => handlers.set(name, handler) };
    const config = { get: () => ({ peopleLabels: false, date: true, location: false, description: false }) };
    registerAccessionsHandlers(ipcMain, {}, () => accessionClass, () => {}, () => {}, () => {}, config, { openPath: async () => '' });

    const faces = [{ faceIndex: 0, numberText: '1', label: 'Example Person', state: 'matched', region: { x: 0.5, y: 0.4, w: 0.2, h: 0.2 } }];
    const snapshot = handlers.get('media:openSnapshotExternal');
    const off = await snapshot(null, { type: 'photo', link: 'photo.png', overlaySnapshot: { faces, mode: 'off' } });
    const on = await snapshot(null, { type: 'photo', link: 'photo.png', overlaySnapshot: { faces, mode: 'on' } });
    assert.equal(off.success, true);
    assert.equal(on.success, true);
    assert.equal(path.extname(off.filePath), '.jpg');
    const offBytes = await fs.readFile(off.filePath);
    const onBytes = await fs.readFile(on.filePath);
    assert.equal(offBytes.subarray(0, 2).toString('hex'), 'ffd8');
    assert.notDeepEqual(offBytes, onBytes);
  } finally {
    if (previousCache === undefined) delete process.env.XDG_CACHE_HOME;
    else process.env.XDG_CACHE_HOME = previousCache;
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test('exportCollectionSlides replaces only slides and exports photos as JPEG', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'shoebox-slides-'));
  const archiveRoot = path.join(tempDir, 'archive');
  const destinationRoot = path.join(tempDir, 'exports');
  const collectionDirectory = path.join(destinationRoot, 'family');
  const slidesDirectory = path.join(collectionDirectory, 'slides');
  const sourcePath = await createSourcePhoto(path.join(archiveRoot, 'photo'));
  await fs.mkdir(slidesDirectory, { recursive: true });
  await fs.writeFile(path.join(slidesDirectory, 'old.jpg'), 'old-slide');
  await fs.writeFile(path.join(collectionDirectory, 'unrelated.txt'), 'preserve');

  const itemView = {
    itemJSON: {
      type: 'photo',
      link: 'photo.png',
      date: { year: 1900 },
      location: [{ city: 'Sample City' }],
      description: 'A sample description'
    },
    getType: () => 'photo',
    getLink: () => 'photo.png',
    getFaceRegionsData: () => [{ index: 1, name: 'Example Person', region: { x: 0.5, y: 0.4, w: 0.2, h: 0.2 } }]
  };
  const accessionClass = createFakeAccessionClass(archiveRoot, itemView);
  const progress = [];

  try {
    const result = await exportCollectionSlides({
      accessionClass,
      collectionKey: 'family',
      accessionsPath: path.join(archiveRoot, 'accessions.json'),
      destinationRoot,
      metadataOptions: { peopleLabels: true, date: true, location: true, description: true },
      onProgress: update => progress.push(update)
    });

    assert.equal(result.success, true);
    assert.equal(result.exported, 1);
    assert.equal((await fs.readdir(slidesDirectory)).includes('old.jpg'), false);
    assert.deepEqual((await fs.readdir(collectionDirectory)).sort(), ['slides', 'unrelated.txt']);
    assert.equal(await fs.readFile(path.join(collectionDirectory, 'unrelated.txt'), 'utf8'), 'preserve');
    assert.equal((await fs.readFile(path.join(slidesDirectory, 'photo.jpg'))).subarray(0, 2).toString('hex'), 'ffd8');
    assert.equal(progress.at(-1).completed, 1);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test('exportCollectionSlides preserves the old slides folder when every photo fails', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'shoebox-slides-fail-'));
  const archiveRoot = path.join(tempDir, 'archive');
  const slidesDirectory = path.join(tempDir, 'family', 'slides');
  await fs.mkdir(path.join(archiveRoot, 'photo'), { recursive: true });
  await fs.mkdir(slidesDirectory, { recursive: true });
  await fs.writeFile(path.join(slidesDirectory, 'old.jpg'), 'keep-existing');

  const itemView = {
    itemJSON: { type: 'photo', link: 'missing.png' },
    getType: () => 'photo',
    getLink: () => 'missing.png',
    getFaceRegionsData: () => []
  };
  const accessionClass = createFakeAccessionClass(archiveRoot, itemView);

  try {
    await assert.rejects(
      exportCollectionSlides({
        accessionClass,
        collectionKey: 'family',
        accessionsPath: path.join(archiveRoot, 'accessions.json'),
        metadataOptions: {}
      }),
      /No slides were exported/
    );
    assert.equal(await fs.readFile(path.join(slidesDirectory, 'old.jpg'), 'utf8'), 'keep-existing');
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});
