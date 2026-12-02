import fs from 'node:fs/promises';
import path from 'node:path';
import { setImmediate as yieldToEventLoop } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import canvas from 'canvas';
import { ssim } from 'ssim.js';
import { generateTimestamp } from './helpers.js';

const THUMBNAIL_SIZE = 64;
const MAX_HASH_DISTANCE = 8;
const MIN_SIMILARITY = 0.95;
const MAX_ASPECT_DIFFERENCE = 0.02;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function differenceHash(image) {
  const thumbnail = canvas.createCanvas(9, 8);
  const context = thumbnail.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, 9, 8);
  context.drawImage(image, 0, 0, 9, 8);
  const pixels = context.getImageData(0, 0, 9, 8).data;
  let hash = 0n;
  for (let row = 0; row < 8; row++) {
    for (let column = 0; column < 8; column++) {
      const left = (row * 9 + column) * 4;
      const right = left + 4;
      const leftValue = pixels[left] * 0.299 + pixels[left + 1] * 0.587 + pixels[left + 2] * 0.114;
      const rightValue = pixels[right] * 0.299 + pixels[right + 1] * 0.587 + pixels[right + 2] * 0.114;
      hash = (hash << 1n) | (leftValue - rightValue > 3 ? 1n : 0n);
    }
  }
  return hash;
}

function hashDistance(first, second) {
  let difference = first ^ second;
  let count = 0;
  while (difference) {
    difference &= difference - 1n;
    count++;
  }
  return count;
}

async function fingerprintPhoto(accessionClass, item) {
  const mediaPath = accessionClass.getMediaPath('photo', item.link);
  const linkStats = await fs.lstat(mediaPath);
  const fileStats = await fs.stat(mediaPath);
  const targetPath = linkStats.isSymbolicLink() ? await fs.realpath(mediaPath) : null;
  const image = await canvas.loadImage(mediaPath);
  if (!image.width || !image.height) throw new Error('Image dimensions are unavailable.');

  const thumbnail = canvas.createCanvas(THUMBNAIL_SIZE, THUMBNAIL_SIZE);
  const context = thumbnail.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE);
  context.drawImage(image, 0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE);
  const imageData = context.getImageData(0, 0, THUMBNAIL_SIZE, THUMBNAIL_SIZE);
  const previewScale = Math.min(1, 160 / Math.max(image.width, image.height));
  const preview = canvas.createCanvas(Math.max(1, Math.round(image.width * previewScale)), Math.max(1, Math.round(image.height * previewScale)));
  const previewContext = preview.getContext('2d');
  previewContext.fillStyle = '#ffffff';
  previewContext.fillRect(0, 0, preview.width, preview.height);
  previewContext.drawImage(image, 0, 0, preview.width, preview.height);

  return {
    link: item.link,
    accession: item.accession ?? '',
    mediaPath,
    targetPath,
    width: image.width,
    height: image.height,
    size: fileStats.size,
    aspectRatio: image.width / image.height,
    hash: differenceHash(image),
    imageData,
    thumbnail: preview.toBuffer('image/jpeg', { quality: 0.8 }).toString('base64')
  };
}

function formatPhoto(photo) {
  const fileUrl = escapeHtml(pathToFileURL(photo.mediaPath).href);
  const target = photo.targetPath
    ? `<div><strong>Symlink target:</strong> ${escapeHtml(photo.targetPath)}</div>`
    : '';
  return `<div class="photo"><img src="data:image/jpeg;base64,${photo.thumbnail}" alt="Thumbnail"><div><div><strong>Link:</strong> ${escapeHtml(photo.link)}</div><div><strong>Accession:</strong> ${escapeHtml(photo.accession)}</div><div><strong>Archive path:</strong> <a href="${fileUrl}">${escapeHtml(photo.mediaPath)}</a></div>${target}<div><strong>Image:</strong> ${photo.width} x ${photo.height}, ${photo.size.toLocaleString('en-US')} bytes</div></div></div>`;
}

function groupMatchingPairs(matches) {
  const parents = new Map();
  const root = key => {
    if (!parents.has(key)) parents.set(key, key);
    let current = key;
    while (parents.get(current) !== current) current = parents.get(current);
    return current;
  };
  for (const match of matches) {
    parents.set(root(match.first.mediaPath), root(match.second.mediaPath));
  }
  const groups = new Map();
  for (const match of matches) {
    const key = root(match.first.mediaPath);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(match);
  }
  return [...groups.values()];
}

export function buildDuplicatePhotoReport(matches, errors, photoCount) {
  let pairNumber = 0;
  const pairs = groupMatchingPairs(matches).map((group, index) => `<section><h2>Group ${index + 1}</h2>${group.map(match => `<article><h3>Match ${++pairNumber}</h3><p>Structural similarity: ${match.similarity.toFixed(3)}; fingerprint difference: ${match.hashDistance} of 64 bits</p>${formatPhoto(match.first)}${formatPhoto(match.second)}</article>`).join('')}</section>`).join('\n');
  const problems = errors.length
    ? `<section><h2>Photos not scanned (${errors.length})</h2><ul>${errors.map(error => `<li>${escapeHtml(error.link)}: ${escapeHtml(error.error)}</li>`).join('')}</ul></section>`
    : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Possible Duplicate Photos</title><style>body{font-family:sans-serif;max-width:1100px;margin:2rem auto;padding:0 1rem;color:#202b30;background:#f6f7f5}section{border-top:1px solid #aeb8b8;padding:1rem 0}article+article{border-top:1px dashed #c5cece}h1{font-size:1.6rem}h2{font-size:1.1rem}h3{font-size:1rem}.photo{display:flex;gap:1rem;align-items:center;margin:.75rem 0;overflow-wrap:anywhere}.photo img{width:128px;height:128px;object-fit:contain;background:#222;flex:none}.photo div{line-height:1.6}@media(max-width:600px){.photo{align-items:flex-start;flex-direction:column}}</style></head><body><h1>Possible Duplicate Photos</h1><p>${photoCount} photos scanned; ${matches.length} likely matching pairs. These are suggestions, not proof; review each photo before deleting anything. Crops or substantial edits may be missed. Groups connect pairs that share a photo; not every photo in a group necessarily matches every other.</p>${pairs || '<p>No likely matching pairs were found.</p>'}${problems}</body></html>`;
}

export async function findDuplicatePhotos(accessionClass, onProgress = () => {}) {
  const items = (accessionClass.accessionJSON?.accessions?.item || [])
    .filter(item => item?.type === 'photo' && item.link);
  const photos = [];
  const errors = [];
  const matches = [];

  for (const [index, item] of items.entries()) {
    try {
      photos.push(await fingerprintPhoto(accessionClass, item));
    } catch (error) {
      errors.push({ link: item.link, error: error.message || String(error) });
    }
    onProgress({ phase: 'scan', completed: index + 1, total: items.length });
    if (index % 10 === 0) await yieldToEventLoop();
  }

  for (let index = 0; index < photos.length; index++) {
    const first = photos[index];
    for (let otherIndex = index + 1; otherIndex < photos.length; otherIndex++) {
      const second = photos[otherIndex];
      if (Math.abs(Math.log(first.aspectRatio / second.aspectRatio)) > MAX_ASPECT_DIFFERENCE) continue;
      const distance = hashDistance(first.hash, second.hash);
      if (distance > MAX_HASH_DISTANCE) continue;
      const similarity = ssim(first.imageData, second.imageData).mssim;
      if (Number.isFinite(similarity) && similarity >= MIN_SIMILARITY) {
        matches.push({ first, second, similarity, hashDistance: distance });
      }
    }
    onProgress({ phase: 'compare', completed: index + 1, total: photos.length });
    await yieldToEventLoop();
  }

  matches.sort((first, second) => second.similarity - first.similarity || first.hashDistance - second.hashDistance);
  const report = buildDuplicatePhotoReport(matches, errors, photos.length);
  const reportDirectory = path.dirname(accessionClass.accessionFilename);
  const stem = `duplicate-photos-${generateTimestamp()}`;
  let reportPath;
  for (let index = 0; ; index++) {
    reportPath = path.join(reportDirectory, `${stem}${index ? `-${index + 1}` : ''}.html`);
    try {
      await fs.writeFile(reportPath, report, { flag: 'wx' });
      break;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
  }
  return { reportPath, photoCount: photos.length, matchCount: matches.length, errors };
}