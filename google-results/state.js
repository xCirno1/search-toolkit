const siteLensCache = new Map();
const resultRegistry = new Map();

const state = {
  settings: mergeSettings({}),
  currentBlobUrl: null,
  activeFilter: sessionStorage.getItem("siteLensFilter") || "all",
  activeCategory: sessionStorage.getItem("siteLensCategory") || "all",
  scanTimer: 0,
  positionFrame: 0,
  autocompleteFrame: 0,
  requestToken: 0,
  placeholderId: 0,
  detailHideTimer: 0,
  activeDetailBadge: null
};

function getRegistryEntry(id) {
  if (!resultRegistry.has(id)) resultRegistry.set(id, { id });
  return resultRegistry.get(id);
}
