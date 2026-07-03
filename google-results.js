
resetAnnotations();
loadSettingsFromStorage();
applySearchBackground();
scheduleAutocompleteHighlightSync();
scheduleSiteLensScan();

new MutationObserver((mutations) => {
  if (mutations.length && mutations.every(isSiteLensOwnedMutation)) return;
  scheduleSiteLensScan();
  scheduleAutocompleteHighlightSync();
}).observe(document.documentElement, {
  childList: true,
  subtree: true
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (!changes.siteLensSettings && !changes.siteLensProfiles) return;
  if (changes.siteLensSettings) {
    state.settings = mergeSettings(changes.siteLensSettings.newValue || {});
    applySearchBackground();
    scheduleAutocompleteHighlightSync();
  }
  siteLensCache.clear();
  resultRegistry.clear();
  resetAnnotations();
  scheduleSiteLensScan();
});

document.addEventListener("click", recordSearchClick, true);
document.addEventListener("keydown", scheduleAutocompleteHighlightSync, true);
document.addEventListener("keyup", scheduleAutocompleteHighlightSync, true);
document.addEventListener("input", scheduleAutocompleteHighlightSync, true);
document.addEventListener("focusin", scheduleAutocompleteHighlightSync, true);
document.addEventListener("mouseover", scheduleAutocompleteHighlightSync, true);
window.addEventListener("pageshow", scheduleSiteLensScan);
window.addEventListener("popstate", scheduleSiteLensScan);
window.addEventListener("resize", () => {
  scheduleBadgePositionSync();
  syncToolbarWidth(document.getElementById(SITE_LENS_TOOLBAR_ID));
});
window.addEventListener("scroll", hideDetailPanel, { passive: true });

function scheduleSiteLensScan() {
  window.clearTimeout(state.scanTimer);
  state.scanTimer = window.setTimeout(scanGoogleResults, 180);
}


async function scanGoogleResults() {
  if (location.pathname !== "/search") return;
  if (!state.settings.inline.enabled) {
    resetAnnotations();
    return;
  }

  ensureFilterToolbar();
  const results = findSearchResults();
  const missingUrls = [];

  results.forEach(({ slot, url, resultContainer, anchor }) => {
    const badge = ensureBadge(slot, url.href);
    const entry = getRegistryEntry(badge.dataset.siteLensPlaceholderId);
    entry.url = url.href;
    entry.container = resultContainer;
    entry.anchor = anchor;
    entry.badge = badge;
    const cached = siteLensCache.get(url.href);

    if (cached) {
      entry.stats = cached;
      renderResultLine(badge, cached);
    } else {
      renderLoadingLine(badge);
      missingUrls.push(url.href);
    }
  });

  scheduleBadgePositionSync();
  applyFilters({ hideDetail: false });
  if (!missingUrls.length) return;

  const requestToken = ++state.requestToken;
  const response = await requestResultStats(Array.from(new Set(missingUrls)).slice(0, getInlineLimit()));
  if (requestToken !== state.requestToken) return;

  state.settings = mergeSettings(response.settings || {});
  applySearchBackground();
  if (!state.settings.inline.enabled) {
    resetAnnotations();
    return;
  }

  Object.entries(response.stats || {}).forEach(([url, value]) => {
    siteLensCache.set(url, value);
    resultRegistry.forEach((entry) => {
      if (entry.url === url) entry.stats = value;
    });
  });

  document.querySelectorAll(`.${SITE_LENS_BADGE_CLASS}`).forEach((badge) => {
    const value = siteLensCache.get(badge.dataset.siteLensUrl);
    if (value) renderResultLine(badge, value);
  });

  ensureFilterToolbar();
  applyFilters({ hideDetail: false });
  scheduleBadgePositionSync();
}

function findSearchResults() {
  const seen = new Set();
  const results = [];
  const limit = getInlineLimit();

  document.querySelectorAll('a[href] h3').forEach((heading) => {
    if (results.length >= limit) return;
    const anchor = heading.closest('a[href]');
    if (!anchor) return;

    const url = resolveResultUrl(anchor.href);
    if (!url || isGoogleInternalUrl(url)) return;
    if (anchor.dataset[SITE_LENS_ANNOTATED] === "true" && anchor.dataset.siteLensUrl === url.href) return;

    const resultContainer = anchor.closest('div.MjjYud, div.g, div[data-hveid]') || anchor.parentElement;
    const slot = findBadgeSlot(heading, anchor, resultContainer);
    const seenKey = slot.target || resultContainer || anchor;
    if (seen.has(seenKey)) return;

    seen.add(seenKey);
    anchor.dataset[SITE_LENS_ANNOTATED] = "true";
    anchor.dataset.siteLensUrl = url.href;
    results.push({ slot, url, resultContainer, anchor });
  });

  return results;
}

function findBadgeSlot(heading, anchor, resultContainer) {
  if (anchor.contains(heading)) {
    return { target: heading, position: "beforebegin" };
  }
  const titleBlock = findTitleBlock(anchor, resultContainer);
  return { target: titleBlock || anchor, position: "beforebegin" };
}

function findTitleBlock(anchor, resultContainer) {
  const preferredBlock = anchor.closest('div.yuRUbf, div.N54PNb, div[data-sokoban-container]');
  if (preferredBlock && resultContainer?.contains(preferredBlock)) return preferredBlock;

  let node = anchor;
  while (node.parentElement && node.parentElement !== resultContainer) {
    const parent = node.parentElement;
    if (parent.children.length > 1 && parent.getBoundingClientRect().height <= 140) return node;
    node = parent;
  }

  return node || anchor;
}

function resetAnnotations() {
  document.getElementById(SITE_LENS_OVERLAY_ID)?.remove();
  document.getElementById(SITE_LENS_DETAIL_ID)?.remove();
  document.querySelectorAll(`.${SITE_LENS_PLACEHOLDER_CLASS}`).forEach((placeholder) => placeholder.remove());
  document.querySelectorAll(`[data-${toKebabCase(SITE_LENS_ANNOTATED)}]`).forEach((anchor) => {
    delete anchor.dataset[SITE_LENS_ANNOTATED];
    delete anchor.dataset.siteLensUrl;
  });
  document.querySelectorAll("[data-site-lens-filter-hidden]").forEach((element) => {
    element.style.display = "";
    delete element.dataset.siteLensFilterHidden;
  });
  document.getElementById(SITE_LENS_TOOLBAR_ID)?.remove();
}

function loadSettingsFromStorage() {
  const storage = globalThis.chrome?.storage?.local;
  if (!storage?.get) return;
  try {
    storage.get("siteLensSettings", (result) => {
      if (globalThis.chrome?.runtime?.lastError) return;
      state.settings = mergeSettings(result?.siteLensSettings || {});
      applySearchBackground();
      scheduleSiteLensScan();
    });
  } catch {
    // Storage may be temporarily unavailable while the extension reloads.
  }
}

function isSiteLensOwnedMutation(mutation) {
  if (isSiteLensOwnedNode(mutation.target)) return true;
  const changedNodes = [...mutation.addedNodes, ...mutation.removedNodes];
  return changedNodes.length > 0 && changedNodes.every(isSiteLensOwnedNode);
}

function isSiteLensOwnedNode(node) {
  if (!node) return false;
  const selector = `#${SITE_LENS_OVERLAY_ID}, #${SITE_LENS_DETAIL_ID}, #${SITE_LENS_TOOLBAR_ID}, #${SITE_LENS_BACKGROUND_ID}, #${SITE_LENS_BACKGROUND_TINT_ID}, .${SITE_LENS_PLACEHOLDER_CLASS}, .${SITE_LENS_BADGE_CLASS}`;
  const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
  return Boolean(element?.matches?.(selector) || element?.closest?.(selector));
}

function recordSearchClick(event) {
  if (state.settings.tracking?.recordSearchClicks === false) return;
  const anchor = event.target?.closest?.('a[href]');
  if (!anchor || !anchor.querySelector('h3')) return;
  const url = resolveResultUrl(anchor.href);
  if (!url || isGoogleInternalUrl(url)) return;
  const runtime = getRuntime();
  if (!runtime) return;

  try {
    runtime.sendMessage({
      type: "SITE_LENS_RECORD_SEARCH_CLICK",
      url: url.href,
      query: new URLSearchParams(location.search).get("q") || "",
      title: anchor.querySelector('h3')?.textContent?.trim() || ""
    });
  } catch {
    // The extension context can disappear briefly after reloads.
  }
}

function requestResultStats(urls) {
  return new Promise((resolve) => {
    const runtime = getRuntime();
    if (!runtime) {
      resolve({ settings: mergeSettings({}), stats: {} });
      return;
    }

    try {
      runtime.sendMessage(
        { type: "SITE_LENS_RESULT_STATS", urls },
        (response) => {
          if (runtime.lastError || !response?.ok) {
            resolve({ settings: mergeSettings({}), stats: {} });
            return;
          }
          resolve({
            settings: mergeSettings(response.settings || {}),
            stats: response.stats || {}
          });
        }
      );
    } catch {
      resolve({ settings: mergeSettings({}), stats: {} });
    }
  });
}

function getInlineLimit() {
  return state.settings.inline.maxResults;
}
