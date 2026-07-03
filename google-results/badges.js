function ensureBadge(slot, url) {
  const placeholder = ensurePlaceholder(slot, url);
  const overlay = ensureOverlayRoot();
  let badge = overlay.querySelector(`[data-site-lens-placeholder-id="${cssEscape(placeholder.dataset.siteLensPlaceholderId)}"]`);

  if (!badge) {
    badge = document.createElement("div");
    badge.className = SITE_LENS_BADGE_CLASS;
    badge.dataset.siteLensPlaceholderId = placeholder.dataset.siteLensPlaceholderId;
    badge.addEventListener("mouseenter", () => showDetailForBadge(badge));
    badge.addEventListener("mouseleave", scheduleHideDetailPanel);
    badge.addEventListener("focus", () => showDetailForBadge(badge));
    badge.addEventListener("blur", scheduleHideDetailPanel);
    badge.tabIndex = 0;
    overlay.append(badge);
  }

  badge.dataset.siteLensPlaceholderId = placeholder.dataset.siteLensPlaceholderId;
  badge.dataset.siteLensUrl = url;
  placeholder.dataset.siteLensUrl = url;
  const entry = getRegistryEntry(placeholder.dataset.siteLensPlaceholderId);
  entry.id = placeholder.dataset.siteLensPlaceholderId;
  entry.url = url;
  entry.badge = badge;
  entry.placeholder = placeholder;
  return badge;
}

function ensurePlaceholder(slot, url) {
  const adjacent = slot.position === "beforebegin"
    ? slot.target.previousElementSibling
    : slot.target.nextElementSibling;

  if (adjacent?.classList?.contains(SITE_LENS_PLACEHOLDER_CLASS)) {
    adjacent.dataset.siteLensUrl = url;
    return adjacent;
  }

  const placeholder = document.createElement("div");
  placeholder.className = SITE_LENS_PLACEHOLDER_CLASS;
  placeholder.dataset.siteLensPlaceholderId = String(++state.placeholderId);
  placeholder.dataset.siteLensUrl = url;
  slot.target.insertAdjacentElement(slot.position, placeholder);
  return placeholder;
}

function ensureOverlayRoot() {
  let overlay = document.getElementById(SITE_LENS_OVERLAY_ID);
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = SITE_LENS_OVERLAY_ID;
    (document.body || document.documentElement).append(overlay);
  }
  return overlay;
}

function renderLoadingLine(badge) {
  badge.removeAttribute("title");
  badge.classList.remove("has-visits", "is-empty");
  badge.classList.add("is-loading");
  badge.dataset.siteLensHiddenBySettings = "false";
  renderMetadataLine(badge, [
    { text: "Checking local history", className: "site-lens-serp-muted" }
  ]);
}

function renderResultLine(badge, stats) {
  badge.removeAttribute("title");
  const settings = state.settings;
  const fields = settings.inline.fields || {};
  const parts = buildInlineParts(stats, settings, fields);
  const hasProfileSignals = Boolean(
    stats.profile?.trust !== "none" ||
    stats.profile?.tags?.length ||
    stats.profile?.notes ||
    stats.profile?.searchContext?.lastQuery
  );
  const hideEmpty = !settings.inline.showEmptySites && !stats.hasLocalHistory && !hasProfileSignals;

  badge.dataset.siteLensHiddenBySettings = hideEmpty ? "true" : "false";
  if (hideEmpty) {
    badge.hidden = true;
    return;
  }

  if (badge.dataset.siteLensHiddenByFilter !== "true") {
    badge.hidden = false;
    badge.style.display = "";
  }
  badge.classList.remove("is-loading", "has-visits", "is-empty", "no-emphasis");
  badge.classList.add(stats.hasLocalHistory ? "has-visits" : "is-empty");
  badge.classList.toggle("no-emphasis", !settings.inline.emphasizeStats);

  renderMetadataLine(badge, parts.length ? parts : [
    { text: "No local visits found", className: "site-lens-serp-muted" }
  ]);
  scheduleBadgePositionSync();
}

function buildInlineParts(stats, settings, fields) {
  const parts = [];
  const profile = stats.profile || {};

  if (fields.knownStatus) {
    addPart(parts, "Status", stats.knownDomain ? "Known to you" : "New to you", stats.knownDomain ? "known" : "new");
  }
  if (fields.reputationScore && stats.reputation) {
    addPart(parts, "Rep", `${stats.reputation.score} ${stats.reputation.label}`, `reputation-${stats.reputation.key}`);
  }
  if (fields.category && stats.category?.label) {
    addPart(parts, "Category", stats.category.label, `category-${stats.category.key}`);
  }
  if (fields.exactUrlVisits && stats.exactUrlVisits) {
    addPart(parts, "URL visits", formatCount(stats.exactUrlVisits), "url");
  }
  if (fields.domainVisits && stats.domainVisits) {
    addPart(parts, "Domain visits", formatCount(stats.domainVisits), "domain");
  }
  if (fields.trackedVisits && stats.trackedVisits) {
    addPart(parts, "Tracked", formatCount(stats.trackedVisits), "tracked");
  }
  if (fields.firstVisit && stats.firstVisit) {
    addPart(parts, "First visit", formatShortDate(stats.firstVisit), "date");
  }
  if (fields.lastVisit && stats.lastVisit) {
    addPart(parts, "Last visit", formatShortDate(stats.lastVisit), "last");
  }
  if (fields.frequency && stats.frequency?.label) {
    addPart(parts, "Frequency", stats.frequency.label, "frequency");
  }
  if (fields.mostVisitedPage && stats.mostVisitedPage?.title) {
    addPart(parts, "Top page", truncate(stats.mostVisitedPage.title, 42), "page");
  }
  if (fields.trust && profile.trust && profile.trust !== "none") {
    addPart(parts, "Trust", TRUST_LABELS[profile.trust] || profile.trust, `trust-${profile.trust}`);
  }
  if (fields.tags && profile.tags?.length) {
    addPart(parts, "Tags", profile.tags.slice(0, 3).join(", "), "tags");
  }
  if (fields.notes && profile.notes) {
    addPart(parts, "Notes", "Saved", "notes");
  }
  if (fields.riskFlags && stats.riskFlags?.length) {
    addPart(parts, "Flags", stats.riskFlags.join(", "), "risk");
  }
  if (fields.searchContext && profile.searchContext?.lastQuery) {
    addPart(parts, "Search", truncate(profile.searchContext.lastQuery, 42), "search");
  }
  if (fields.domainAge && stats.domainAge?.ageYears !== null && stats.domainAge?.ageYears !== undefined) {
    addPart(parts, "Domain age", `${stats.domainAge.ageYears}y`, "age");
  }

  return parts;
}

function addPart(parts, label, value, kind) {
  if (value === undefined || value === null || value === "") return;
  parts.push({ label, value: String(value), kind });
}

function renderMetadataLine(container, parts) {
  container.textContent = "";

  const source = document.createElement("span");
  source.className = "site-lens-serp-source";
  source.textContent = "Search Toolkit";
  container.append(source);

  parts.forEach((part) => {
    appendSeparator(container);

    if (part.text) {
      const text = document.createElement("span");
      text.className = part.className || "site-lens-serp-text";
      text.textContent = part.text;
      container.append(text);
      return;
    }

    const group = document.createElement("span");
    group.className = "site-lens-serp-stat";

    const label = document.createElement("span");
    label.className = "site-lens-serp-label";
    label.textContent = `${part.label}: `;

    const value = document.createElement("span");
    value.className = `site-lens-serp-value site-lens-serp-value-${cssClassPart(part.kind)}`;
    value.textContent = part.value;

    group.append(label, value);
    container.append(group);
  });
}

function appendSeparator(container) {
  const separator = document.createElement("span");
  separator.className = "site-lens-serp-separator";
  separator.textContent = " | ";
  container.append(separator);
}
