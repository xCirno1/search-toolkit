import { FIELD_LABELS, TRUST_LABELS, DEFAULT_SETTINGS } from './constants.js';
import { state } from './state.js';
import { elements } from './elements.js';
import { formatNumber, formatDateTime, formatRelativeTime, formatObjectPreview, defaultProfile, ratioToPercent } from './utils.js';

export function setStatus(message) {
  elements.status.hidden = !message;
  elements.status.textContent = message;
}

export function resetNumbers() {
  elements.urlVisits.textContent = "-";
  elements.urlLast.textContent = "Loading";
  elements.domainVisits.textContent = "-";
  elements.domainLast.textContent = "Loading";
  elements.trackedVisits.textContent = "-";
  elements.trackedLast.textContent = "Loading";
  elements.reputationScore.textContent = "-";
  elements.categoryStatus.textContent = "Loading";
}

export function emptyItem(message) {
  const item = document.createElement("li");
  item.className = "empty";
  item.textContent = message;
  return item;
}

export function updateSliderDisplay(slider, label) {
  const value = Number(slider.value);
  if (label) label.textContent = `${value}%`;
  slider.style.setProperty("--fill", `${value}%`);
}

export function renderAll() {
  renderMetrics();
  renderOverview();
  renderProfile();
  renderMetadata();
  renderSettings();
}

export function renderEmptyState() {
  renderDetails(elements.overviewList, [["Status", "No website data available."]]);
  renderDetails(elements.metadataList, [["Status", "No metadata available."]]);
  elements.riskList.textContent = "";
  elements.recentPages.textContent = "";
  elements.structuredData.textContent = "";
  elements.cookieList.textContent = "";
}

export function renderMetrics() {
  const result = state.result || {};
  elements.urlVisits.textContent = formatNumber(result.exactUrlVisits || 0);
  elements.urlLast.textContent = result.exactUrlLastVisit
    ? `Last ${formatDateTime(result.exactUrlLastVisit)}`
    : "No exact visits";

  elements.domainVisits.textContent = formatNumber(result.domainVisits || 0);
  elements.domainLast.textContent = result.domainLastVisit
    ? `Last ${formatDateTime(result.domainLastVisit)}`
    : "No domain history";

  elements.trackedVisits.textContent = formatNumber(result.trackedVisits || 0);
  elements.trackedLast.textContent = result.trackedLastVisited
    ? `Last ${formatRelativeTime(result.trackedLastVisited)}`
    : "Since install";

  elements.reputationScore.textContent = result.reputation?.score !== undefined ? String(result.reputation.score) : "-";
  elements.categoryStatus.textContent = result.category?.label || (result.knownDomain ? "Known to you" : "New to you");
}

export function renderOverview() {
  const result = state.result || {};
  const profile = state.profile || defaultProfile(state.tabUrl?.hostname || "");
  const rows = [
    ["Current URL", state.tabUrl?.href || "Unavailable"],
    ["Known status", result.knownDomain ? "Known to your local history" : "New to your local history"],
    ["Reputation", result.reputation ? `${result.reputation.score} - ${result.reputation.label}` : "Unavailable"],
    ["Category", result.category ? `${result.category.label} (${result.category.source})` : "Unavailable"],
    ["Frequency", result.frequency?.label || "Unavailable"],
    ["First visit", result.firstVisit ? formatDateTime(result.firstVisit) : "Not found"],
    ["Last visit", result.lastVisit ? formatDateTime(result.lastVisit) : "Not found"],
    ["Pages in history", formatNumber(result.domainPageCount || 0)],
    ["Top page", result.mostVisitedPage?.title || "Unavailable"],
    ["Trust", TRUST_LABELS[profile.trust] || "Unrated"],
    ["Tags", profile.tags?.length ? profile.tags.join(", ") : "None"],
    ["Search context", profile.searchContext?.lastQuery ? `${profile.searchContext.lastQuery} (${formatRelativeTime(profile.searchContext.lastClickedAt)})` : "None"],
    ["Domain age", result.domainAge?.ageYears !== null && result.domainAge?.ageYears !== undefined ? `${result.domainAge.ageYears} years` : "Not loaded"],
    ["Score reasons", result.reputation?.reasons?.length ? result.reputation.reasons.join(", ") : "None"]
  ];

  renderDetails(elements.overviewList, rows);
  renderChips(elements.riskList, result.riskFlags || [], "No risk flags detected.");
  renderRecentPages(result.trackedPages || []);
}

export function renderRecentPages(pages) {
  elements.recentPages.textContent = "";
  if (!pages.length) {
    elements.recentPages.append(emptyItem("No tracked pages yet. Reload this site to add one."));
    return;
  }
  pages.forEach((page) => {
    const item = document.createElement("li");
    const text = document.createElement("div");
    const title = document.createElement("div");
    const path = document.createElement("div");
    const count = document.createElement("span");
    title.className = "page-title";
    title.textContent = page.title || page.path || page.url;
    path.className = "page-path";
    path.textContent = page.path || page.url;
    count.className = "page-count";
    count.textContent = formatNumber(page.visits || 0);
    text.append(title, path);
    item.append(text, count);
    elements.recentPages.append(item);
  });
}

export function renderProfile() {
  const profile = state.profile || defaultProfile(state.tabUrl?.hostname || "");
  elements.profileTrust.value = profile.trust || "none";
  elements.profileCategory.value = profile.category || "auto";
  elements.profileTags.value = (profile.tags || []).join(", ");
  elements.profileNotes.value = profile.notes || "";
}

export function renderMetadata() {
  const metadata = state.metadata || {};
  const rows = [
    ["Page title", metadata.title || state.tab?.title || "Untitled"],
    ["Description", metadata.description || "Not declared"],
    ["Canonical", metadata.canonical || "Not declared"],
    ["Language", metadata.language || "Not declared"],
    ["Protocol", metadata.protocol || state.tabUrl?.protocol?.replace(":", "") || "Unknown"],
    ["Secure context", metadata.isSecureContext ? "Yes" : "No"],
    ["Robots", metadata.robots || "Not declared"],
    ["Generator", metadata.generator || "Not declared"],
    ["Open Graph", formatObjectPreview(metadata.openGraph)],
    ["Twitter cards", formatObjectPreview(metadata.twitter)],
    ["Viewport", metadata.viewport || "Not declared"],
    ["Theme color", metadata.themeColor || "Not declared"],
    ["Charset", metadata.charset || "Unknown"],
    ["Headings", `H1 ${metadata.h1Count || 0}, H2 ${metadata.h2Count || 0}`],
    ["Images missing alt", formatNumber(metadata.imagesMissingAlt || 0)],
    ["Forms", formatNumber(metadata.formCount || 0)],
    ["Iframes", formatNumber(metadata.iframeCount || 0)],
    ["Scripts", formatNumber(metadata.scriptCount || 0)],
    ["Local storage", `${formatNumber(metadata.localStorageCount || 0)} keys`],
    ["Session storage", `${formatNumber(metadata.sessionStorageCount || 0)} keys`],
    ["Resources", `${formatNumber(metadata.resourceCount || 0)} total, ${formatNumber(metadata.crossOriginResourceCount || 0)} cross-origin`],
    ["Mixed asset hints", formatNumber(metadata.mixedContentCandidateCount || 0)]
  ];
  renderDetails(elements.metadataList, rows);
  renderChips(elements.structuredData, metadata.structuredDataTypes || [], "No structured data detected.");
  renderChips(elements.cookieList, metadata.cookieNames || [], "No script-visible cookies.");
}

export function renderFieldToggles() {
  elements.fieldToggles.textContent = "";
  Object.entries(FIELD_LABELS).forEach(([key, label]) => {
    const wrapper = document.createElement("label");
    const input = document.createElement("input");
    wrapper.className = "toggle";
    input.type = "checkbox";
    input.dataset.field = key;
    wrapper.append(input, document.createTextNode(label));
    elements.fieldToggles.append(wrapper);
  });
}

export function renderSettings() {
  const settings = state.settings;
  elements.inlineEnabled.checked = Boolean(settings.inline.enabled);
  elements.showEmptySites.checked = Boolean(settings.inline.showEmptySites);
  elements.emphasizeStats.checked = Boolean(settings.inline.emphasizeStats);
  elements.showHoverPanel.checked = Boolean(settings.inline.showHoverPanel);
  elements.showFilterToolbar.checked = Boolean(settings.inline.showFilterToolbar);
  elements.recordSearchClicks.checked = Boolean(settings.tracking.recordSearchClicks);
  elements.rdapEnabled.checked = Boolean(settings.rdap.enabled);
  elements.searchBgEnabled.checked = Boolean(settings.searchBackground.enabled);

  const storedUrl = settings.searchBackground.imageUrl || "";
  if (storedUrl.startsWith("data:image/")) {
    elements.searchBgUrl.value = "";
    elements.searchBgUrl.dataset.localFile = storedUrl;
    elements.searchBgUrl.placeholder = "Local file loaded";
    elements.searchBgFileClear.hidden = false;
  } else {
    elements.searchBgUrl.value = storedUrl;
    delete elements.searchBgUrl.dataset.localFile;
    elements.searchBgUrl.placeholder = "https://example.com/image.jpg";
    elements.searchBgFileClear.hidden = true;
  }

  elements.searchBgOpacity.value = ratioToPercent(settings.searchBackground.imageOpacity, DEFAULT_SETTINGS.searchBackground.imageOpacity);
  elements.searchBgTint.value = ratioToPercent(settings.searchBackground.tintOpacity, DEFAULT_SETTINGS.searchBackground.tintOpacity);
  updateSliderDisplay(elements.searchBgOpacity, elements.searchBgOpacityVal);
  updateSliderDisplay(elements.searchBgTint, elements.searchBgTintVal);

  elements.maxResults.value = settings.inline.maxResults || DEFAULT_SETTINGS.inline.maxResults;
  elements.maxPages.value = settings.maxPagesPerSite || DEFAULT_SETTINGS.maxPagesPerSite;

  elements.fieldToggles.querySelectorAll("input[data-field]").forEach((input) => {
    input.checked = Boolean(settings.inline.fields[input.dataset.field]);
  });
}

export function renderDetails(container, rows) {
  container.textContent = "";
  rows.forEach(([label, value]) => {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    row.className = "detail-row";
    term.textContent = label;
    description.textContent = value || "Unavailable";
    row.append(term, description);
    container.append(row);
  });
}

export function renderChips(container, values, fallback) {
  container.textContent = "";
  if (!values.length) {
    container.append(emptyItem(fallback));
    return;
  }
  values.slice(0, 30).forEach((value) => {
    const item = document.createElement("li");
    item.textContent = value;
    container.append(item);
  });
}
