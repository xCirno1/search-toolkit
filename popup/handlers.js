import { DEFAULT_SETTINGS } from './constants.js';
import { state } from './state.js';
import { elements } from './elements.js';
import { mergeSettings, defaultProfile, parseHttpUrl, clampNumber, percentToRatio } from './utils.js';
import { getActiveTab, sendMessage, loadPageMetadata } from './messaging.js';
import {
  setStatus, resetNumbers, renderAll, renderEmptyState,
  renderFieldToggles, renderSettings
} from './render.js';

export async function init() {
  renderFieldToggles();
  await refresh();
}

export async function refresh() {
  setStatus("");
  resetNumbers();
  try {
    state.tab = await getActiveTab();
    state.tabUrl = parseHttpUrl(state.tab?.url);

    if (!state.tabUrl) {
      elements.host.textContent = "Unsupported page";
      setStatus("Open an http or https website to inspect it with Search Toolkit.");
      renderEmptyState();
      return;
    }

    elements.host.textContent = state.tabUrl.hostname;
    const [popupState, metadata] = await Promise.all([
      sendMessage({ type: "SITE_LENS_GET_POPUP_STATE", url: state.tabUrl.href }),
      loadPageMetadata(state.tab.id).catch(() => null)
    ]);

    state.settings = mergeSettings(popupState.settings || {});
    state.result = popupState.result || null;
    state.profile = popupState.profile || defaultProfile(state.tabUrl.hostname);
    state.metadata = metadata;
    renderAll();
  } catch (error) {
    setStatus(error?.message || "Site data could not be loaded.");
    renderEmptyState();
  }
}

export function activateTab(name) {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.tab === name);
  });
  document.querySelectorAll(".panel").forEach((panel) => {
    panel.classList.toggle("is-active", panel.dataset.panel === name);
  });
}

export async function saveProfile(event) {
  event.preventDefault();
  if (!state.tabUrl) return;
  const profile = {
    trust: elements.profileTrust.value,
    category: elements.profileCategory.value,
    tags: elements.profileTags.value.split(",").map((tag) => tag.trim()).filter(Boolean),
    notes: elements.profileNotes.value.trim()
  };
  const response = await sendMessage({ type: "SITE_LENS_SAVE_PROFILE", url: state.tabUrl.href, profile });
  state.profile = response.profile;
  setStatus("Profile saved. Google result rows will update on refresh or settings change.");
  renderAll();
}

export async function clearProfile() {
  if (!state.tabUrl) return;
  const response = await sendMessage({ type: "SITE_LENS_CLEAR_PROFILE", url: state.tabUrl.href });
  state.profile = response.profile;
  setStatus("Profile cleared for this domain.");
  renderAll();
}

export async function clearSiteStats() {
  if (!state.tabUrl) return;
  await sendMessage({ type: "SITE_LENS_CLEAR_SITE_STATS", url: state.tabUrl.href });
  setStatus("Tracked stats cleared for this exact origin. Chrome history is unchanged.");
  await refresh();
}

export async function saveSettings(event) {
  event.preventDefault();
  const settings = collectSettings();
  const response = await sendMessage({ type: "SITE_LENS_SAVE_SETTINGS", settings });
  state.settings = mergeSettings(response.settings || {});
  setStatus("Settings saved. Open Google results update after refresh or the next page change.");
  renderSettings();
}

export async function resetSettings() {
  const response = await sendMessage({ type: "SITE_LENS_RESET_SETTINGS" });
  state.settings = mergeSettings(response.settings || {});
  setStatus("Settings restored to defaults.");
  renderSettings();
}

export function collectSettings() {
  const settings = mergeSettings(state.settings || {});
  collectInlineSettings(settings);
  collectTrackingSettings(settings);
  collectRdapSettings(settings);
  collectSearchBackgroundSettings(settings);
  collectLimitSettings(settings);
  return settings;
}

function collectInlineSettings(settings) {
  settings.inline.enabled = elements.inlineEnabled.checked;
  settings.inline.showEmptySites = elements.showEmptySites.checked;
  settings.inline.emphasizeStats = elements.emphasizeStats.checked;
  settings.inline.showHoverPanel = elements.showHoverPanel.checked;
  settings.inline.showFilterToolbar = elements.showFilterToolbar.checked;
  elements.fieldToggles.querySelectorAll("input[data-field]").forEach((input) => {
    settings.inline.fields[input.dataset.field] = input.checked;
  });
}

function collectTrackingSettings(settings) {
  settings.tracking.recordSearchClicks = elements.recordSearchClicks.checked;
}

function collectRdapSettings(settings) {
  settings.rdap.enabled = elements.rdapEnabled.checked;
}

function collectSearchBackgroundSettings(settings) {
  settings.searchBackground.enabled = elements.searchBgEnabled.checked;
  settings.searchBackground.imageUrl = elements.searchBgUrl.dataset.localFile || elements.searchBgUrl.value.trim();
  settings.searchBackground.imageOpacity = percentToRatio(elements.searchBgOpacity.value, DEFAULT_SETTINGS.searchBackground.imageOpacity);
  settings.searchBackground.tintOpacity = percentToRatio(elements.searchBgTint.value, DEFAULT_SETTINGS.searchBackground.tintOpacity);
}

function collectLimitSettings(settings) {
  settings.inline.maxResults = clampNumber(elements.maxResults.value, 1, 80, DEFAULT_SETTINGS.inline.maxResults);
  settings.maxPagesPerSite = clampNumber(elements.maxPages.value, 5, 200, DEFAULT_SETTINGS.maxPagesPerSite);
}

export async function exportData() {
  const data = await chrome.storage.local.get(null);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `site-lens-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  setStatus("Search Toolkit data exported as JSON.");
}

export function handleSearchBgFileChange() {
  const file = elements.searchBgFile.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    elements.searchBgUrl.value = "";
    elements.searchBgUrl.dataset.localFile = e.target.result;
    elements.searchBgUrl.placeholder = `Local: ${file.name}`;
    elements.searchBgFileClear.hidden = false;
    elements.searchBgEnabled.checked = true;
  };
  reader.readAsDataURL(file);
}

export function clearSearchBgFile() {
  delete elements.searchBgUrl.dataset.localFile;
  elements.searchBgUrl.placeholder = "https://example.com/image.jpg";
  elements.searchBgFile.value = "";
  elements.searchBgFileClear.hidden = true;
}
