function ensureFilterToolbar() {
  if (!state.settings.inline.showFilterToolbar) {
    document.getElementById(SITE_LENS_TOOLBAR_ID)?.remove();
    return;
  }

  let toolbar = document.getElementById(SITE_LENS_TOOLBAR_ID);
  if (!toolbar) {
    toolbar = document.createElement("div");
    toolbar.id = SITE_LENS_TOOLBAR_ID;
    toolbar.className = "site-lens-filter-toolbar";

    const title = document.createElement("span");
    title.className = "site-lens-filter-title";
    title.textContent = "Search Toolkit";
    toolbar.append(title);

    FILTERS.forEach(([key, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.filter = key;
      button.textContent = label;
      button.addEventListener("click", () => {
        state.activeFilter = key;
        sessionStorage.setItem("siteLensFilter", state.activeFilter);
        updateFilterToolbar();
        applyFilters();
      });
      toolbar.append(button);
    });

    const category = document.createElement("select");
    category.dataset.categoryFilter = "true";
    Object.entries({ all: "All Categories", ...CATEGORY_LABELS })
      .filter(([key]) => key !== "auto")
      .forEach(([key, label]) => {
        const option = document.createElement("option");
        option.value = key;
        option.textContent = label;
        category.append(option);
      });
    category.addEventListener("change", () => {
      state.activeCategory = category.value;
      sessionStorage.setItem("siteLensCategory", state.activeCategory);
      updateFilterToolbar();
      applyFilters();
    });
    toolbar.append(category);

    const count = document.createElement("span");
    count.className = "site-lens-filter-count";
    count.dataset.filterCount = "true";
    toolbar.append(count);

    const target = document.querySelector("#search") || document.querySelector("#rso") || document.body;
    target.insertAdjacentElement("beforebegin", toolbar);
  }

  updateFilterToolbar();
  applyToolbarTheme(toolbar);
}

function updateFilterToolbar() {
  const toolbar = document.getElementById(SITE_LENS_TOOLBAR_ID);
  if (!toolbar) return;
  toolbar.querySelectorAll("button[data-filter]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.filter === state.activeFilter);
  });
  const select = toolbar.querySelector("select[data-category-filter]");
  if (select) select.value = state.activeCategory;
}

function applyToolbarTheme(toolbar) {
  syncToolbarWidth(toolbar);
  const background = findSurfaceColor(toolbar.parentElement || toolbar);
  const dark = background ? isDarkColor(background) : window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
  toolbar.classList.toggle("is-dark-surface", Boolean(dark));
}

function applyFilters({ hideDetail = true } = {}) {
  let visible = 0;
  let total = 0;
  const visiblePlaceholderIds = new Set();
  const hasActiveFilter = state.activeFilter !== "all" || state.activeCategory !== "all";

  resultRegistry.forEach((entry, id) => {
    if (!entry.badge || !entry.placeholder) return;
    const hasStats = Boolean(entry.stats);
    const passes = hasStats ? matchesActiveFilter(entry.stats) : !hasActiveFilter;

    if (hasStats) total += 1;
    setFilteredVisibility(entry.badge, passes);
    setFilteredVisibility(entry.placeholder, passes);

    if (entry.container?.isConnected) {
      entry.container.style.display = passes ? "" : "none";
      entry.container.dataset.siteLensFilterHidden = passes ? "false" : "true";
    }

    if (passes) {
      if (hasStats) visible += 1;
      visiblePlaceholderIds.add(id);
    }
  });

  document.querySelectorAll(`.${SITE_LENS_BADGE_CLASS}`).forEach((badge) => {
    if (!visiblePlaceholderIds.has(badge.dataset.siteLensPlaceholderId)) {
      setFilteredVisibility(badge, false);
    }
  });
  document.querySelectorAll(`.${SITE_LENS_PLACEHOLDER_CLASS}`).forEach((placeholder) => {
    if (!visiblePlaceholderIds.has(placeholder.dataset.siteLensPlaceholderId)) {
      setFilteredVisibility(placeholder, false);
    }
  });
  if (hideDetail || (hasActiveFilter && visible === 0)) hideDetailPanel();

  const count = document.querySelector(`#${SITE_LENS_TOOLBAR_ID} [data-filter-count]`);
  if (count) count.textContent = total ? `${visible}/${total}` : "";
  scheduleBadgePositionSync();
}

function setFilteredVisibility(element, visible) {
  if (!element) return;
  element.dataset.siteLensHiddenByFilter = visible ? "false" : "true";
  element.hidden = !visible;
  element.style.display = visible ? "" : "none";
}

function matchesActiveFilter(stats) {
  const profile = stats.profile || {};
  const riskFlags = stats.riskFlags || [];
  let passes = true;

  if (state.activeFilter === "visited") passes = Boolean(stats.hasLocalHistory);
  if (state.activeFilter === "new") passes = !stats.hasLocalHistory;
  if (state.activeFilter === "trusted") passes = profile.trust === "trusted" || stats.reputation?.score >= 75;
  if (state.activeFilter === "risky") passes = riskFlags.length > 0 || stats.reputation?.score < 45 || profile.trust === "avoid" || profile.trust === "watch";
  if (state.activeFilter === "notes") passes = Boolean(profile.notes || profile.tags?.length);
  if (state.activeFilter === "high-rep") passes = stats.reputation?.score >= 80;

  if (state.activeCategory !== "all") {
    passes = passes && stats.category?.key === state.activeCategory;
  }

  return passes;
}
