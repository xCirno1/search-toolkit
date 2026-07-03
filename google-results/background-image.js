function applySearchBackground() {
  const settings = state.settings.searchBackground || {};
  const imageUrl = normalizeBackgroundImageUrl(settings.imageUrl || "");
  removeLegacySearchBackgroundLayers();
  if (!settings.enabled || !imageUrl) {
    removeSearchBackgroundLayers();
    return;
  }

  const imageOpacity = clampRatio(settings.imageOpacity, FALLBACK_SETTINGS.searchBackground.imageOpacity);
  const tintOpacity = clampRatio(settings.tintOpacity, FALLBACK_SETTINGS.searchBackground.tintOpacity);
  const surface = findSurfaceColor(document.body || document.documentElement);
  const isDark = surface ? isDarkColor(surface) : window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;

  if (state.currentBlobUrl) {
    URL.revokeObjectURL(state.currentBlobUrl);
    state.currentBlobUrl = null;
  }

  let resolvedUrl = imageUrl;
  if (imageUrl.startsWith("data:image/")) {
    state.currentBlobUrl = dataUrlToBlobUrl(imageUrl);
    resolvedUrl = state.currentBlobUrl || imageUrl;
  }

  document.documentElement.style.setProperty("--search-toolkit-bg-image", `url("${cssStringEscape(resolvedUrl)}")`);
  document.documentElement.style.setProperty("--search-toolkit-bg-image-opacity", String(imageOpacity));
  document.documentElement.style.setProperty("--search-toolkit-bg-tint-opacity", String(tintOpacity));
  document.documentElement.classList.add("search-toolkit-has-background");
  document.documentElement.classList.toggle("search-toolkit-bg-dark", Boolean(isDark));
}

function removeSearchBackgroundLayers() {
  removeLegacySearchBackgroundLayers();
  document.documentElement.style.removeProperty("--search-toolkit-bg-image");
  document.documentElement.style.removeProperty("--search-toolkit-bg-image-opacity");
  document.documentElement.style.removeProperty("--search-toolkit-bg-tint-opacity");
  document.documentElement.classList.remove("search-toolkit-has-background", "search-toolkit-bg-dark");
  if (state.currentBlobUrl) {
    URL.revokeObjectURL(state.currentBlobUrl);
    state.currentBlobUrl = null;
  }
}

function removeLegacySearchBackgroundLayers() {
  document.getElementById(SITE_LENS_BACKGROUND_ID)?.remove();
  document.getElementById(SITE_LENS_BACKGROUND_TINT_ID)?.remove();
}

function dataUrlToBlobUrl(dataUrl) {
  try {
    const comma = dataUrl.indexOf(",");
    if (comma === -1) return null;
    const header = dataUrl.slice(0, comma);
    const base64 = dataUrl.slice(comma + 1);
    const mime = (header.match(/:(.*?);/) || [])[1] || "image/jpeg";
    const bytes = atob(base64);
    const arr = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
    return URL.createObjectURL(new Blob([arr], { type: mime }));
  } catch {
    return null;
  }
}
