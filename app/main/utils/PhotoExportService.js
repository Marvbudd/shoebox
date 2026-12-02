import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import canvas from 'canvas';
import { ItemViewClass } from './ItemViewClass.js';
import { assertCollectionExportDestinationSafe } from './helpers.js';
import {
  computeFaceOverlayLayout,
  drawFaceOverlaysToCanvas,
  FACE_OVERLAY_MODE,
  FACE_OVERLAY_STYLE,
  normalizeFaceOverlayMode
} from '../../render/vue/shared/faceOverlayEngine.js';

export const DEFAULT_COLLECTION_EXPORT_OPTIONS = {
  exportArchive: true,
  exportSlides: false,
  metadata: {
    peopleLabels: true,
    date: true,
    location: true,
    description: true
  }
};

export function normalizeCollectionExportOptions(options = {}) {
  const metadata = options.metadata || {};
  return {
    exportArchive: options.exportArchive !== false,
    exportSlides: options.exportSlides === true,
    metadata: {
      peopleLabels: metadata.peopleLabels !== false,
      date: metadata.date !== false,
      location: metadata.location !== false,
      description: metadata.description !== false
    }
  };
}

export function getCollectionExportOptionsForSave(options, slidesSucceeded, previousMetadata) {
  const savedOptions = normalizeCollectionExportOptions(options);
  if (!savedOptions.exportSlides || !slidesSucceeded) {
    savedOptions.metadata = normalizeCollectionExportOptions({ metadata: previousMetadata }).metadata;
  }
  return savedOptions;
}

function getPhotoMetadata(itemView) {
  const item = itemView.itemJSON;
  return {
    date: ItemViewClass.dateText(item.date || {}),
    location: (item.location || [])
      .map(location => ItemViewClass.locationText(location))
      .filter(Boolean)
      .join('; '),
    description: String(item.description || '')
  };
}

function getSnapshotFaces(itemView) {
  return itemView.getFaceRegionsData().map(face => ({
    faceIndex: Number(face.index) - 1,
    numberText: String(face.index),
    label: face.name || null,
    state: 'matched',
    region: face.region
  }));
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }

  if (line) lines.push(line);
  return lines;
}

function drawMetadataText(ctx, metadata, options, width, height, scale) {
  const values = normalizeCollectionExportOptions({ metadata: options }).metadata;
  if (!values.date && !values.location && !values.description) return;

  ctx.save();
  ctx.scale(scale, scale);

  const logicalWidth = width / scale;
  const logicalHeight = height / scale;
  const margin = Math.max(20, Math.round(Math.min(logicalWidth, logicalHeight) * 0.035));
  const fontSize = Math.max(18, Math.min(42, Math.round(logicalWidth * 0.025)));
  const lineHeight = Math.round(fontSize * 1.25);
  const paddingX = Math.round(fontSize * 0.48);
  const paddingY = Math.round(fontSize * 0.3);
  const textColor = '#ffffff';
  const background = 'rgba(0, 0, 0, 0.72)';

  ctx.font = `600 ${fontSize}px sans-serif`;
  ctx.textBaseline = 'alphabetic';

  if (values.location) {
    const locationLines = wrapText(ctx, metadata.location, logicalWidth * 0.72).slice(0, 3);
    if (locationLines.length) {
      const boxWidth = Math.max(...locationLines.map(line => ctx.measureText(line).width)) + paddingX * 2;
      const boxHeight = locationLines.length * lineHeight + paddingY * 2;
      ctx.fillStyle = background;
      ctx.fillRect(margin, margin, boxWidth, boxHeight);
      ctx.fillStyle = textColor;
      locationLines.forEach((line, index) => {
        ctx.fillText(line, margin + paddingX, margin + paddingY + fontSize + (index * lineHeight));
      });
    }
  }

  const dateText = values.date ? String(metadata.date || '').trim() : '';
  const descriptionText = values.description ? String(metadata.description || '').trim() : '';
  const dateMaxWidth = logicalWidth * 0.17;
  const descriptionMaxWidth = logicalWidth * 0.58;
  const dateLines = dateText ? wrapText(ctx, dateText, dateMaxWidth).slice(0, 2) : [];
  const descriptionLines = descriptionText
    ? wrapText(ctx, descriptionText, descriptionMaxWidth).slice(0, 3)
    : [];

  const bottomRows = Math.max(dateLines.length, descriptionLines.length, 1);
  const bottomTextHeight = bottomRows * lineHeight;
  const boxHeight = bottomTextHeight + paddingY * 2;
  const boxY = logicalHeight - margin - boxHeight;
  const dateWidth = dateLines.length
    ? Math.max(...dateLines.map(line => ctx.measureText(line).width)) + paddingX * 2
    : 0;
  const descriptionWidth = descriptionLines.length
    ? Math.min(descriptionMaxWidth, Math.max(...descriptionLines.map(line => ctx.measureText(line).width))) + paddingX * 2
    : 0;

  if (dateLines.length) {
    ctx.fillStyle = background;
    ctx.fillRect(margin, boxY, dateWidth, boxHeight);
    ctx.fillStyle = textColor;
    dateLines.forEach((line, index) => {
      ctx.fillText(line, margin + paddingX, boxY + paddingY + fontSize + (index * lineHeight));
    });
  }

  if (descriptionLines.length) {
    const boxX = (logicalWidth - descriptionWidth) / 2;
    ctx.fillStyle = background;
    ctx.fillRect(boxX, boxY, descriptionWidth, boxHeight);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    descriptionLines.forEach((line, index) => {
      ctx.fillText(line, logicalWidth / 2, boxY + paddingY + fontSize + (index * lineHeight));
    });
    ctx.textAlign = 'start';
  }

  ctx.restore();
}

export async function renderPhotoSnapshotBuffer({
  sourcePath,
  itemView,
  faces,
  metadata,
  metadataOptions,
  faceMode,
  maxDimension,
  format = 'png'
}) {
  const image = await canvas.loadImage(sourcePath);
  const dimensions = maxDimension && Math.max(image.width, image.height) > maxDimension
    ? {
        width: Math.round(image.width * (maxDimension / Math.max(image.width, image.height))),
        height: Math.round(image.height * (maxDimension / Math.max(image.width, image.height)))
      }
    : { width: image.width, height: image.height };
  const renderCanvas = canvas.createCanvas(dimensions.width, dimensions.height);
  const context = renderCanvas.getContext('2d');
  if (format === 'jpeg') {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, dimensions.width, dimensions.height);
  }
  context.drawImage(image, 0, 0, dimensions.width, dimensions.height);

  const resolvedOptions = normalizeCollectionExportOptions({ metadata: metadataOptions });
  const resolvedFaces = faces || (itemView ? getSnapshotFaces(itemView) : []);
  const resolvedMetadata = metadata || (itemView ? getPhotoMetadata(itemView) : {});
  const overlayScale = Math.max(dimensions.width, dimensions.height) / 1200;
  const layoutWidth = dimensions.width / overlayScale;
  const layoutHeight = dimensions.height / overlayScale;
  const resolvedMode = faceMode === undefined
    ? (resolvedOptions.metadata.peopleLabels ? FACE_OVERLAY_MODE.ON : FACE_OVERLAY_MODE.OFF)
    : normalizeFaceOverlayMode(faceMode);

  if (resolvedMode !== FACE_OVERLAY_MODE.OFF && resolvedFaces.length) {
    const faceLayout = computeFaceOverlayLayout({
      faces: resolvedFaces,
      renderWidth: layoutWidth,
      renderHeight: layoutHeight,
      mode: resolvedMode,
      measureText: text => {
        context.font = FACE_OVERLAY_STYLE.labelFont;
        return context.measureText(String(text || '')).width;
      }
    });
    drawFaceOverlaysToCanvas(context, faceLayout, { scale: overlayScale });
  }

  drawMetadataText(context, resolvedMetadata, resolvedOptions.metadata, dimensions.width, dimensions.height, overlayScale);

  if (format === 'jpeg') {
    return renderCanvas.toBuffer('image/jpeg', { quality: 0.94, chromaSubsampling: true });
  }
  return renderCanvas.toBuffer('image/png');
}

function getSafeSlideRelativePath(link, usedPaths) {
  const normalized = String(link || '').replace(/\\/g, '/');
  const segments = normalized.split('/').filter(Boolean);
  if (
    !segments.length
    || normalized.startsWith('/')
    || /^[a-zA-Z]:/.test(normalized)
    || segments.some(segment => segment === '.' || segment === '..' || segment.includes(':') || /[\0-\x1f]/.test(segment))
  ) {
    throw new Error(`Invalid photo link for slide export: ${link}`);
  }

  const parsed = path.posix.parse(segments.pop());
  const directory = segments.join('/');
  const base = `${directory ? `${directory}/` : ''}${parsed.name}.jpg`;
  let candidate = base;
  let index = 2;
  while (usedPaths.has(candidate.toLowerCase())) {
    candidate = `${directory ? `${directory}/` : ''}${parsed.name}-${index++}.jpg`;
  }
  usedPaths.add(candidate.toLowerCase());
  return candidate;
}

export async function getCollectionSlidePreview(accessionClass, collectionKey, metadataOptions) {
  const collection = accessionClass.collections.getCollection(collectionKey);
  if (!collection) throw new Error(`Collection "${collectionKey}" not found`);

  for (const link of collection.getLinks()) {
    const itemView = accessionClass.getItemView(null, link);
    if (!itemView || itemView.getType() !== 'photo') continue;
    const sourcePath = accessionClass.getMediaPath('photo', link);
    const buffer = await renderPhotoSnapshotBuffer({
      sourcePath,
      itemView,
      metadataOptions,
      maxDimension: 1200,
      format: 'jpeg'
    });
    return {
      link,
      dataUrl: `data:image/jpeg;base64,${buffer.toString('base64')}`
    };
  }

  return { link: null, dataUrl: null };
}

export async function exportCollectionSlides({
  accessionClass,
  collectionKey,
  accessionsPath,
  destinationRoot,
  metadataOptions,
  onProgress = () => {}
}) {
  const collection = accessionClass.collections.getCollection(collectionKey);
  if (!collection) throw new Error(`Collection "${collectionKey}" not found`);

  const collectionDirectory = await assertCollectionExportDestinationSafe(
    accessionClass,
    collectionKey,
    accessionsPath,
    destinationRoot
  );
  const slidesDirectory = path.join(collectionDirectory, 'slides');
  const photoViews = collection.getLinks()
    .map(link => accessionClass.getItemView(null, link))
    .filter(itemView => itemView && itemView.getType() === 'photo');
  const stageDirectory = path.join(path.dirname(slidesDirectory), `.slides-export-${crypto.randomUUID()}`);
  const usedPaths = new Set();
  const warnings = [];
  let exported = 0;

  await fs.mkdir(collectionDirectory, { recursive: true });
  const collectionDirectoryStats = await fs.lstat(collectionDirectory);
  if (!collectionDirectoryStats.isDirectory() || collectionDirectoryStats.isSymbolicLink()) {
    throw new Error('Collection export destination must be a real directory, not a symbolic link.');
  }
  await fs.mkdir(stageDirectory, { recursive: true });
  try {
    for (let index = 0; index < photoViews.length; index++) {
      const itemView = photoViews[index];
      const link = itemView.getLink();
      const sourcePath = accessionClass.getMediaPath('photo', link);
      const relativePath = getSafeSlideRelativePath(link, usedPaths);
      const outputPath = path.join(stageDirectory, ...relativePath.split('/'));

      try {
        await fs.mkdir(path.dirname(outputPath), { recursive: true });
        const imageBuffer = await renderPhotoSnapshotBuffer({
          sourcePath,
          itemView,
          metadataOptions,
          format: 'jpeg'
        });
        await fs.writeFile(outputPath, imageBuffer);
        exported++;
      } catch (error) {
        warnings.push({ link, error: error.message || String(error) });
      }

      onProgress({ completed: index + 1, total: photoViews.length, current: link });
    }

    if (photoViews.length > 0 && exported === 0) {
      throw new Error('No slides were exported; the existing slides folder was left unchanged.');
    }

    await fs.rm(slidesDirectory, { recursive: true, force: true });
    await fs.rename(stageDirectory, slidesDirectory);
    return { success: true, slidesDirectory, exported, total: photoViews.length, warnings };
  } catch (error) {
    await fs.rm(stageDirectory, { recursive: true, force: true });
    throw error;
  }
}
