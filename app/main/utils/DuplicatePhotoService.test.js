import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import canvas from 'canvas';
import { buildDuplicatePhotoReport, findDuplicatePhotos } from './DuplicatePhotoService.js';

test('finds a resized renamed photo without matching an unrelated image', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'shoebox-duplicate-test-'));
  try {
    const photoDir = path.join(root, 'photo');
    await fs.mkdir(photoDir);
    const original = canvas.createCanvas(320, 240);
    const context = original.getContext('2d');
    context.fillStyle = '#7390ad';
    context.fillRect(0, 0, 320, 240);
    context.fillStyle = '#c85429';
    context.fillRect(40, 30, 110, 150);
    context.fillStyle = '#f0d978';
    context.beginPath();
    context.arc(230, 120, 55, 0, Math.PI * 2);
    context.fill();
    const originalBytes = original.toBuffer('image/jpeg', { quality: 0.96 });
    await fs.writeFile(path.join(photoDir, 'original.jpg'), originalBytes);

    const resized = canvas.createCanvas(160, 120);
    resized.getContext('2d').drawImage(original, 0, 0, 160, 120);
    await fs.writeFile(path.join(photoDir, 'renamed.jpg'), resized.toBuffer('image/jpeg', { quality: 0.8 }));
    const unrelated = canvas.createCanvas(160, 120);
    const otherContext = unrelated.getContext('2d');
    otherContext.fillStyle = '#111111';
    otherContext.fillRect(0, 0, 160, 120);
    otherContext.fillStyle = '#ffffff';
    otherContext.fillRect(85, 10, 55, 75);
    await fs.writeFile(path.join(photoDir, 'unrelated.jpg'), unrelated.toBuffer('image/jpeg'));

    const archive = {
      accessionFilename: path.join(root, 'accessions.json'),
      accessionJSON: { accessions: { item: ['original.jpg', 'renamed.jpg', 'unrelated.jpg'].map(link => ({ type: 'photo', link })) } },
      getMediaPath: (_type, link) => path.join(photoDir, link)
    };
    const progress = [];
    const result = await findDuplicatePhotos(archive, update => progress.push(update));
    assert.equal(result.photoCount, 3);
    assert.equal(result.matchCount, 1);
    assert.match(path.basename(result.reportPath), /^duplicate-photos-\d{7}-\d{6}\.html$/);
    const report = await fs.readFile(result.reportPath, 'utf8');
    assert.match(report, /original\.jpg/);
    assert.match(report, /renamed\.jpg/);
    assert.doesNotMatch(report, /unrelated\.jpg/);
    assert.deepEqual(await fs.readFile(path.join(photoDir, 'original.jpg')), originalBytes);
    assert.ok(progress.some(update => update.phase === 'compare'));
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('report escapes photo names and shows symlink targets', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'shoebox-duplicate-link-'));
  try {
    const photoDir = path.join(root, 'photo');
    await fs.mkdir(photoDir);
    const image = canvas.createCanvas(80, 80);
    image.getContext('2d').fillRect(5, 5, 40, 40);
    const target = path.join(root, 'source.jpg');
    await fs.writeFile(target, image.toBuffer('image/jpeg'));
    await fs.symlink(target, path.join(photoDir, '<one>.jpg'));
    await fs.copyFile(target, path.join(photoDir, 'two.jpg'));
    const archive = {
      accessionFilename: path.join(root, 'accessions.json'),
      accessionJSON: { accessions: { item: ['<one>.jpg', 'two.jpg'].map(link => ({ type: 'photo', link })) } },
      getMediaPath: (_type, link) => path.join(photoDir, link)
    };
    const result = await findDuplicatePhotos(archive);
    const report = await fs.readFile(result.reportPath, 'utf8');
    assert.equal(result.matchCount, 1);
    assert.match(report, /&lt;one&gt;\.jpg/);
    assert.match(report, /Symlink target:/);
    assert.ok(report.includes(target));
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('report keeps pairs sharing a photo together without implying transitive matches', () => {
  const photo = link => ({ link, mediaPath: path.join(os.tmpdir(), link), thumbnail: '', width: 100, height: 100, size: 100 });
  const first = photo('one.jpg');
  const second = photo('two.jpg');
  const third = photo('three.jpg');
  const fourth = photo('four.jpg');
  const fifth = photo('five.jpg');
  const report = buildDuplicatePhotoReport([
    { first, second, similarity: 0.99, hashDistance: 1 },
    { first: third, second: fourth, similarity: 0.98, hashDistance: 2 },
    { first, second: fifth, similarity: 0.97, hashDistance: 3 }
  ], [], 5);
  assert.ok(report.indexOf('five.jpg') < report.indexOf('three.jpg'));
  assert.match(report, /not every photo in a group necessarily matches every other/);
});

test('report includes missing photos without treating them as scanned matches', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'shoebox-duplicate-missing-'));
  try {
    const archive = {
      accessionFilename: path.join(root, 'accessions.json'),
      accessionJSON: { accessions: { item: [{ type: 'photo', link: 'missing.jpg' }] } },
      getMediaPath: (_type, link) => path.join(root, link)
    };
    const result = await findDuplicatePhotos(archive);
    assert.equal(result.photoCount, 0);
    assert.equal(result.matchCount, 0);
    assert.equal(result.errors.length, 1);
    assert.match(await fs.readFile(result.reportPath, 'utf8'), /Photos not scanned \(1\)/);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});