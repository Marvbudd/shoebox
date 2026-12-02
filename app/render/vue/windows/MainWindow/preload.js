const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Get list of items with specified sort order
  getItemsList: (requestParams) => ipcRenderer.invoke('items:getList', requestParams),
  
  // Get details for a specific item by link
  getItemDetail: (link) => ipcRenderer.invoke('item:getDetail', link),
  
  // Toggle item's membership in currently selected collection
  toggleItemInCollection: (link) => ipcRenderer.invoke('item:setCollection', link),

  // Toggle multiple items' membership in currently selected collection
  toggleItemsInCollectionBatch: (links) => ipcRenderer.invoke('items:setCollectionBatch', links),
  
  // Update filter controls (photo/audio/video checkboxes, collection selection)
  updateControls: (controls) => ipcRenderer.invoke('items:collection', controls),
  
  // Play media item
  playItem: (entry) => ipcRenderer.invoke('item:Play', entry),
  
  // Edit item (opens MediaManager window)
  editItem: (link, collectionKey, includeQueue, sortBy) => ipcRenderer.invoke('item:Edit', link, collectionKey, includeQueue, sortBy),

  // Open media file in the system default external application
  openMediaExternal: (type, link) => ipcRenderer.invoke('media:openExternal', type, link),

  // Open media snapshot (photo + face tags) in external browser window
  openMediaSnapshotExternal: (payload) => ipcRenderer.invoke('media:openSnapshotExternal', payload),

  // Open a renderer-generated snapshot image via OS default app
  openMediaSnapshotImageExternal: (payload) => ipcRenderer.invoke('media:openSnapshotImageExternal', payload),

  // Open the shared collection export workflow from the application menu
  onCollectionExportRequested: (callback) => {
    const listener = (_event, request) => callback(request);
    ipcRenderer.on('collection:exportRequested', listener);
    return () => ipcRenderer.removeListener('collection:exportRequested', listener);
  },

  exportCollection: (options) => ipcRenderer.invoke('collection:export', options),
  chooseCollectionExportDestination: (currentRoot, collectionKey) => ipcRenderer.invoke('collection:exportDestination:choose', currentRoot, collectionKey),
  getCollectionSlidePreview: (collectionKey, metadataOptions) => ipcRenderer.invoke('collection:slidePreview', collectionKey, metadataOptions),
  onCollectionExportProgress: (callback) => {
    const listener = (_event, progress) => callback(progress);
    ipcRenderer.on('collection:exportProgress', listener);
    return () => ipcRenderer.removeListener('collection:exportProgress', listener);
  },

  onDuplicatePhotoProgress: (callback) => {
    const listener = (_event, progress) => callback(progress);
    ipcRenderer.on('duplicatePhotos:progress', listener);
    return () => ipcRenderer.removeListener('duplicatePhotos:progress', listener);
  },

  // Prevent display sleep/screensaver during slideshow
  setSlideshowDisplaySleepBlock: (shouldBlock) => ipcRenderer.invoke('slideshow:setDisplaySleepBlock', shouldBlock),
  
  // Open website/tree window
  openWebsite: () => ipcRenderer.invoke('open:Website'),
  
  // Open person link in genealogy website
  openPersonLink: (tmgid) => ipcRenderer.invoke('open:PersonLink', tmgid),
  
  // Open documentation website
  openDocumentation: () => ipcRenderer.invoke('open:Documentation'),
  
  // Listen for item detail messages (e.g., photo references from MediaPlayer)
  onItemDetail: (callback) => {
    ipcRenderer.on('item:detail', (event, data) => {
      callback(data);
    });
  },
  
  // Listen for items reload/refresh messages (e.g., when accessions change)
  onItemsRender: (callback) => {
    ipcRenderer.on('items:render', (event, data) => {
      callback(data);
    });
  },
  
  // Listen for person saved event (to refresh person names in nav)
  onPersonSaved: (callback) => {
    ipcRenderer.on('person:saved', (event, personID) => {
      callback(personID);
    });
  },
  
  // Listen for menu-triggered edit media command
  onEditMedia: (callback) => {
    ipcRenderer.on('menu:editMedia', () => {
      callback();
    });
  }
});
