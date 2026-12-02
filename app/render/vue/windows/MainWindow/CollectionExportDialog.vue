<template>
  <div v-if="open" class="export-overlay" @click.self="close" @keydown.stop @keydown.esc.prevent="confirmingReplacement ? cancelReplacement() : close()">
    <section class="export-dialog" role="dialog" aria-modal="true" aria-labelledby="export-title">
      <header class="export-header">
        <h2 id="export-title">Export Collection</h2>
        <button class="export-close" type="button" title="Close" aria-label="Close" :disabled="running" @click="close">×</button>
      </header>

      <p class="export-collection">{{ collectionText }}</p>
      <p class="export-warning">Slides and Shoebox files are managed separately. Re-exporting replaces only the selected output.</p>

      <div class="destination-control">
        <div class="destination-copy">
          <strong>Export location</strong>
          <span>{{ destinationRoot || 'Choose a destination folder' }}</span>
          <small>Collection output: {{ destinationCollectionPath }}</small>
        </div>
        <button type="button" class="export-secondary destination-button" :disabled="running || Boolean(result) || confirmingReplacement" @click="chooseDestination">Choose folder…</button>
      </div>
      <p v-if="destinationError" class="destination-error" role="alert">{{ destinationError }}</p>

      <div class="export-layout">
        <div class="export-options">
          <label class="export-choice">
            <input v-model="exportArchive" type="checkbox" :disabled="running || Boolean(result) || confirmingReplacement" />
            <span><strong>Shoebox collection</strong><small>Archive data and audio, photo, and video folders</small></span>
          </label>

          <label class="export-choice">
            <input v-model="exportSlides" type="checkbox" :disabled="running || Boolean(result) || confirmingReplacement" @change="emitPreviewOptions" />
            <span><strong>Slides</strong><small>Labelled JPEGs in a separate slides folder</small></span>
          </label>

          <fieldset v-if="exportSlides" class="metadata-options" :disabled="running || Boolean(result) || confirmingReplacement">
            <legend>Include on slides</legend>
            <label><input v-model="metadata.peopleLabels" type="checkbox" @change="emitPreviewOptions" /> People labels</label>
            <label><input v-model="metadata.date" type="checkbox" @change="emitPreviewOptions" /> Date</label>
            <label><input v-model="metadata.location" type="checkbox" @change="emitPreviewOptions" /> Location</label>
            <label><input v-model="metadata.description" type="checkbox" @change="emitPreviewOptions" /> Description</label>
          </fieldset>

          <div v-if="running" class="export-progress" role="status" aria-live="polite">
            <p>{{ progressText }}</p>
            <progress v-if="progress?.total" :value="progress.completed" :max="progress.total"></progress>
            <progress v-else></progress>
          </div>

          <div v-if="result" class="export-result" role="status">
            <strong>{{ result.success ? 'Export complete' : result.cancelled ? 'Export cancelled' : 'Export failed' }}</strong>
            <p v-if="result.collectionDirectory">Destination: {{ result.collectionDirectory }}</p>
            <p v-if="result.archiveResult">Shoebox collection: {{ result.archiveResult.message }}</p>
            <p v-if="result.archiveResult?.error">Shoebox export: {{ result.archiveResult.error }}</p>
            <p v-if="result.slidesResult">Slides: {{ result.slidesResult.exported }} of {{ result.slidesResult.total }} photos exported.</p>
            <p v-if="result.slidesResult?.warnings?.length">{{ result.slidesResult.warnings.length }} photo(s) could not be exported.</p>
            <ul v-if="result.slidesResult?.warnings?.length" class="export-warnings-list">
              <li v-for="warning in result.slidesResult.warnings.slice(0, 5)" :key="warning.link">
                {{ warning.link }}: {{ warning.error }}
              </li>
            </ul>
            <p v-if="result.slidesResult?.error">Slides export: {{ result.slidesResult.error }}</p>
            <p v-if="result.error">{{ result.error }}</p>
          </div>
        </div>

        <aside v-if="exportSlides" class="export-preview" aria-label="Slide preview">
          <div class="preview-heading">Preview</div>
          <img v-if="preview?.dataUrl" :src="preview.dataUrl" alt="Preview of exported slide" />
          <div v-else class="preview-empty">{{ preview?.loading ? 'Preparing preview…' : (preview?.error || 'This collection has no photos to preview.') }}</div>
          <small v-if="preview?.link" class="preview-filename">{{ preview.link }}</small>
        </aside>
      </div>

      <div v-if="confirmingReplacement" class="replace-confirm" role="alertdialog" aria-modal="true">
        <strong>Replace existing export?</strong>
        <p>The selected {{ replacementDescription }} will be removed and regenerated. The other output will be preserved.</p>
      </div>

      <footer class="export-footer">
        <button v-if="!result" type="button" class="export-secondary" :disabled="running" @click="confirmingReplacement ? cancelReplacement() : close">{{ confirmingReplacement ? 'Back' : 'Cancel' }}</button>
        <button v-if="confirmingReplacement" type="button" class="export-primary" :disabled="running" @click="confirmReplacement">Replace and Export</button>
        <button v-else-if="!result" type="button" class="export-primary" :disabled="running || !destinationRoot || (!exportArchive && !exportSlides)" @click="submit">
          {{ running ? 'Exporting…' : 'Export' }}
        </button>
        <button v-else type="button" class="export-primary" @click="close">Close</button>
      </footer>
    </section>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';

const props = defineProps({
  open: { type: Boolean, default: false },
  collectionKey: { type: String, default: '' },
  collectionText: { type: String, default: '' },
  defaultRoot: { type: String, default: '' },
  defaults: { type: Object, default: () => ({}) },
  existing: { type: Object, default: () => ({ archive: false, slides: false }) },
  preview: { type: Object, default: null },
  progress: { type: Object, default: null },
  running: { type: Boolean, default: false },
  result: { type: Object, default: null }
});

const emit = defineEmits(['close', 'submit', 'preview-options-change']);
const exportArchive = ref(true);
const exportSlides = ref(false);
const metadata = reactive({ peopleLabels: true, date: true, location: true, description: true });
const confirmingReplacement = ref(false);
const pendingOptions = ref(null);
const destinationRoot = ref('');
const existingOutputs = ref({ archive: false, slides: false });
const destinationError = ref('');
const destinationCollectionPath = computed(() => destinationRoot.value && props.collectionKey
  ? `${destinationRoot.value.replace(/[\\/]$/, '')}${destinationRoot.value.includes('\\') ? '\\' : '/'}${props.collectionKey}`
  : '');
const replacementDescription = computed(() => {
  const outputs = [];
  if (pendingOptions.value?.exportArchive) outputs.push('Shoebox export');
  if (pendingOptions.value?.exportSlides) outputs.push('Slides');
  return outputs.join(' and ');
});

const progressText = computed(() => {
  if (!props.progress) return 'Preparing export…';
  if (props.progress.total) return `Exporting ${props.progress.completed} of ${props.progress.total}: ${props.progress.current || ''}`;
  return props.progress.message || 'Preparing export…';
});

watch(() => [props.open, props.defaults, props.defaultRoot], ([open, defaults, defaultRoot]) => {
  if (!open) return;
  confirmingReplacement.value = false;
  pendingOptions.value = null;
  exportArchive.value = defaults?.exportArchive !== false;
  exportSlides.value = defaults?.exportSlides === true;
  Object.assign(metadata, {
    peopleLabels: defaults?.metadata?.peopleLabels !== false,
    date: defaults?.metadata?.date !== false,
    location: defaults?.metadata?.location !== false,
    description: defaults?.metadata?.description !== false
  });
  destinationRoot.value = defaults?.destinationRoot || defaultRoot || '';
  existingOutputs.value = { ...props.existing };
  destinationError.value = '';
  if (exportSlides.value) emitPreviewOptions();
}, { deep: true, immediate: true });

watch(exportSlides, (enabled) => {
  if (enabled) emitPreviewOptions();
});

function emitPreviewOptions() {
  emit('preview-options-change', { ...metadata });
}

function submit() {
  const options = {
    exportArchive: exportArchive.value,
    exportSlides: exportSlides.value,
    destinationRoot: destinationRoot.value,
    metadata: { ...metadata }
  };
  const replacingArchive = options.exportArchive && existingOutputs.value.archive;
  const replacingSlides = options.exportSlides && existingOutputs.value.slides;
  if (replacingArchive || replacingSlides) {
    pendingOptions.value = options;
    confirmingReplacement.value = true;
    return;
  }
  emit('submit', options);
}

function confirmReplacement() {
  if (!pendingOptions.value) return;
  confirmingReplacement.value = false;
  emit('submit', pendingOptions.value);
  pendingOptions.value = null;
}

function cancelReplacement() {
  confirmingReplacement.value = false;
  pendingOptions.value = null;
}

async function chooseDestination() {
  try {
    const choice = await window.electronAPI.chooseCollectionExportDestination(
      destinationRoot.value,
      props.collectionKey
    );
    if (choice?.canceled) return;
    if (choice?.error) {
      destinationError.value = choice.error;
      return;
    }
    destinationRoot.value = choice.destinationRoot;
    existingOutputs.value = { ...choice.existing };
    destinationError.value = '';
  } catch (error) {
    destinationError.value = error.message || String(error);
  }
}

function close() {
  if (!props.running) emit('close');
}
</script>

<style scoped>
.export-overlay {
  position: fixed;
  inset: 0;
  z-index: 100000;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(15, 20, 24, 0.62);
}

.export-dialog {
  width: min(940px, 100%);
  max-height: min(90vh, 840px);
  overflow: auto;
  color: #202a30;
  background: #f7f8f6;
  border: 1px solid #87949b;
  border-radius: 6px;
  box-shadow: 0 18px 56px rgba(0, 0, 0, 0.36);
  padding: 22px;
}

.export-header,
.export-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.export-header h2 {
  margin: 0;
  font-size: 21px;
  font-weight: 650;
}

.export-close {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #34434a;
  font-size: 26px;
  cursor: pointer;
}

.export-collection {
  margin: 10px 0 4px;
  font-weight: 650;
}

.export-warning {
  margin: 0 0 18px;
  color: #77551c;
  font-size: 13px;
}

.destination-control {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 16px;
  padding: 11px 12px;
  background: #ffffff;
  border: 1px solid #c5cdd0;
  border-radius: 4px;
}

.destination-copy {
  display: grid;
  min-width: 0;
  gap: 3px;
}

.destination-copy span,
.destination-copy small {
  overflow-wrap: anywhere;
}

.destination-copy small {
  color: #57666d;
  font-size: 12px;
}

.destination-error {
  margin: -8px 0 14px;
  color: #9c2c27;
  font-size: 13px;
}

.destination-button {
  flex: 0 0 auto;
}

.export-layout {
  display: grid;
  grid-template-columns: minmax(250px, 0.8fr) minmax(320px, 1.2fr);
  gap: 22px;
  align-items: start;
}

.export-options {
  display: grid;
  gap: 10px;
}

.export-choice {
  display: grid;
  grid-template-columns: 20px 1fr;
  gap: 10px;
  align-items: start;
  padding: 12px;
  background: #ffffff;
  border: 1px solid #c5cdd0;
  border-radius: 4px;
  cursor: pointer;
}

.export-choice input,
.metadata-options input {
  margin: 3px 0 0;
  accent-color: #286d73;
}

.export-choice span {
  display: grid;
  gap: 4px;
}

.export-choice small,
.preview-filename {
  color: #57666d;
  font-size: 12px;
}

.metadata-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 14px;
  padding: 12px;
  border: 1px solid #c5cdd0;
  border-radius: 4px;
}

.metadata-options legend {
  padding: 0 5px;
  font-size: 13px;
  font-weight: 650;
}

.metadata-options label {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  font-size: 13px;
}

.export-preview {
  min-width: 0;
  padding: 10px;
  border: 1px solid #c5cdd0;
  border-radius: 4px;
  background: #e8ebea;
}

.preview-heading {
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 650;
}

.export-preview img {
  display: block;
  width: 100%;
  max-height: 48vh;
  object-fit: contain;
  background: #222;
}

.preview-empty {
  display: grid;
  min-height: 180px;
  place-items: center;
  color: #57666d;
  background: #fff;
  font-size: 13px;
}

.preview-filename {
  display: block;
  margin-top: 7px;
  overflow-wrap: anywhere;
}

.export-progress,
.export-result,
.replace-confirm {
  padding: 11px;
  border: 1px solid #c5cdd0;
  border-radius: 4px;
  background: #fff;
  font-size: 13px;
}

.replace-confirm {
  margin-top: 16px;
  border-color: #b38331;
  background: #fffaf0;
}

.export-progress p,
.export-result p {
  margin: 0 0 7px;
}

.export-warnings-list {
  max-height: 120px;
  overflow: auto;
  margin: 0 0 7px;
  padding-left: 20px;
  color: #704b16;
  font-size: 12px;
}

.export-progress progress {
  width: 100%;
}

.export-footer {
  justify-content: flex-end;
  margin-top: 20px;
}

.export-footer button {
  min-height: 36px;
  padding: 7px 15px;
  border: 1px solid #65757c;
  border-radius: 4px;
  font: inherit;
  cursor: pointer;
}

.export-secondary {
  color: #28363d;
  background: #fff;
}

.export-primary {
  color: #fff;
  background: #286d73;
  border-color: #205a5f !important;
}

.export-footer button:disabled,
.export-close:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

@media (max-width: 720px) {
  .export-overlay { padding: 10px; }
  .export-dialog { padding: 15px; }
  .export-layout { grid-template-columns: 1fr; }
  .export-preview img { max-height: 34vh; }
}
</style>
