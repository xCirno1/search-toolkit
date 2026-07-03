importScripts(
  './background/constants.js',
  './background/utils.js',
  './background/scoring.js',
  './background/data.js'
);

const MESSAGE_HANDLERS = {
  SITE_LENS_RESULT_STATS: handleResultStats,
  SITE_LENS_RECORD_SEARCH_CLICK: handleRecordSearchClick,
  SITE_LENS_GET_POPUP_STATE: handleGetPopupState,
  SITE_LENS_SAVE_PROFILE: handleSaveProfile,
  SITE_LENS_CLEAR_PROFILE: handleClearProfile,
  SITE_LENS_SAVE_SETTINGS: handleSaveSettings,
  SITE_LENS_RESET_SETTINGS: handleResetSettings,
  SITE_LENS_CLEAR_SITE_STATS: handleClearSiteStats
};

chrome.runtime.onInstalled.addListener(() => {
  ensureSettings().catch(() => {});
});

chrome.runtime.onStartup.addListener(() => {
  ensureSettings().catch(() => {});
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete" || !tab.url) return;
  recordSiteVisit(tab.url, tab.title || "").catch(() => {});
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const handler = MESSAGE_HANDLERS[message?.type];
  if (!handler) return false;

  handler(message, sender)
    .then((result) => sendResponse({ ok: true, ...result }))
    .catch((error) => {
      sendResponse({
        ok: false,
        error: error?.message || "Search Toolkit could not complete the request."
      });
    });

  return true;
});

async function handleResultStats(message) {
  const settings = await loadSettings();
  if (!settings.inline.enabled) return { settings, stats: {} };
  const stats = await buildResultStats(message.urls || [], settings);
  return { settings, stats };
}

async function handleGetPopupState(message) {
  const parsed = parseHttpUrl(message.url);
  const settings = await loadSettings();
  if (!parsed) return { settings, result: null, profile: null };
  const stats = await buildResultStats([parsed.href], settings);
  return { settings, result: stats[parsed.href] || null, profile: await loadProfile(parsed.hostname) };
}

async function handleSaveProfile(message) {
  const parsed = requireHttpUrl(message.url);
  return updateProfiles((profiles) => {
    const key = getProfileKey(parsed.hostname);
    profiles[key] = sanitizeProfile({ ...profiles[key], ...message.profile, hostname: parsed.hostname, updatedAt: Date.now() });
    return { profile: profiles[key] };
  });
}

async function handleClearProfile(message) {
  const parsed = requireHttpUrl(message.url);
  return updateProfiles((profiles) => {
    delete profiles[getProfileKey(parsed.hostname)];
    return { profile: sanitizeProfile({ hostname: parsed.hostname }) };
  });
}

async function handleSaveSettings(message) {
  const settings = mergeSettings(message.settings || {});
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
  return { settings };
}

async function handleResetSettings() {
  const settings = clone(DEFAULT_SETTINGS);
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
  return { settings };
}

async function handleClearSiteStats(message) {
  const parsed = requireHttpUrl(message.url);
  const { [STORAGE_KEY]: stats = {} } = await chrome.storage.local.get(STORAGE_KEY);
  delete stats[parsed.origin];
  await chrome.storage.local.set({ [STORAGE_KEY]: stats });
  return {};
}

async function handleRecordSearchClick(message) {
  const settings = await loadSettings();
  if (!settings.tracking.recordSearchClicks) return {};

  const parsed = parseHttpUrl(message.url);
  if (!parsed) return {};

  return updateProfiles((profiles) => {
    const key = getProfileKey(parsed.hostname);
    const profile = sanitizeProfile({ ...profiles[key], hostname: parsed.hostname });
    profile.searchContext = {
      lastQuery: String(message.query || "").trim().slice(0, 140),
      lastClickedAt: Date.now(),
      lastResultUrl: parsed.href,
      lastResultTitle: String(message.title || "").trim().slice(0, 180)
    };
    profile.updatedAt = Date.now();
    profiles[key] = profile;
    return {};
  });
}

function requireHttpUrl(rawUrl) {
  const parsed = parseHttpUrl(rawUrl);
  if (!parsed) throw new Error("A normal http or https URL is required.");
  return parsed;
}

async function updateProfiles(updater) {
  const { [PROFILES_KEY]: profiles = {} } = await chrome.storage.local.get(PROFILES_KEY);
  const result = updater(profiles) || {};
  await chrome.storage.local.set({ [PROFILES_KEY]: profiles });
  return result;
}
