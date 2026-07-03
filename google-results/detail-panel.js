function showDetailForBadge(badge) {
  if (!state.settings.inline.showHoverPanel) return;
  const stats = siteLensCache.get(badge.dataset.siteLensUrl);
  if (!stats) return;
  window.clearTimeout(state.detailHideTimer);
  state.activeDetailBadge = badge;

  const panel = ensureDetailPanel();
  panel.classList.toggle("is-dark-surface", badge.classList.contains("is-dark-surface"));
  renderDetailPanel(panel, stats);
  positionDetailPanel(panel, badge);
  panel.hidden = false;
}

function ensureDetailPanel() {
  let panel = document.getElementById(SITE_LENS_DETAIL_ID);
  if (!panel) {
    panel = document.createElement("section");
    panel.id = SITE_LENS_DETAIL_ID;
    panel.className = "site-lens-detail-panel";
    panel.hidden = true;
    panel.addEventListener("mouseenter", () => window.clearTimeout(state.detailHideTimer));
    panel.addEventListener("mouseleave", scheduleHideDetailPanel);
    document.documentElement.append(panel);
  }
  return panel;
}

function renderDetailPanel(panel, stats) {
  const profile = stats.profile || {};
  panel.textContent = "";

  const title = document.createElement("div");
  title.className = "site-lens-detail-title";
  title.textContent = stats.hostname || "Search Toolkit";
  panel.append(title);

  const rows = [
    ["Reputation", stats.reputation ? `${stats.reputation.score} - ${stats.reputation.label}` : "Unavailable"],
    ["Category", stats.category?.label || "Other"],
    ["Status", stats.knownDomain ? "Known to your local history" : "New to your local history"],
    ["Visits", `${formatCount(stats.exactUrlVisits || 0)} URL, ${formatCount(stats.domainVisits || 0)} domain, ${formatCount(stats.trackedVisits || 0)} tracked`],
    ["First visit", stats.firstVisit ? formatShortDate(stats.firstVisit) : "Not found"],
    ["Last visit", stats.lastVisit ? formatShortDate(stats.lastVisit) : "Not found"],
    ["Frequency", stats.frequency?.label || "Unavailable"],
    ["Trust", TRUST_LABELS[profile.trust] || "Unrated"],
    ["Tags", profile.tags?.length ? profile.tags.join(", ") : "None"],
    ["Top page", stats.mostVisitedPage?.title || "Unavailable"],
    ["Flags", stats.riskFlags?.length ? stats.riskFlags.join(", ") : "None"],
    ["Search", profile.searchContext?.lastQuery || "None"],
    ["Notes", profile.notes || "None"]
  ];

  rows.forEach(([label, value]) => {
    const row = document.createElement("div");
    const key = document.createElement("span");
    const val = document.createElement("span");
    row.className = "site-lens-detail-row";
    key.textContent = label;
    val.textContent = value;
    row.append(key, val);
    panel.append(row);
  });
}

function positionDetailPanel(panel, badge) {
  const rect = badge.getBoundingClientRect();
  const width = Math.min(360, window.innerWidth - 24);
  panel.style.width = `${width}px`;
  const left = Math.min(Math.max(12, rect.left), window.innerWidth - width - 12);
  const top = rect.bottom + 8 + 280 > window.innerHeight
    ? Math.max(12, rect.top - 288)
    : rect.bottom + 8;
  panel.style.left = `${left}px`;
  panel.style.top = `${top}px`;
}

function scheduleHideDetailPanel(event) {
  const nextTarget = event?.relatedTarget;
  const panel = document.getElementById(SITE_LENS_DETAIL_ID);
  if (nextTarget && (panel?.contains(nextTarget) || state.activeDetailBadge?.contains?.(nextTarget))) return;

  window.clearTimeout(state.detailHideTimer);
  state.detailHideTimer = window.setTimeout(hideDetailPanel, 420);
}

function hideDetailPanel() {
  const panel = document.getElementById(SITE_LENS_DETAIL_ID);
  if (panel) panel.hidden = true;
  state.activeDetailBadge = null;
}
