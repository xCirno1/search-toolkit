function scheduleBadgePositionSync() {
  if (state.positionFrame) cancelAnimationFrame(state.positionFrame);
  state.positionFrame = requestAnimationFrame(() => {
    state.positionFrame = 0;
    syncBadgePositions();
  });
}

function syncBadgePositions() {
  document.querySelectorAll(`.${SITE_LENS_BADGE_CLASS}`).forEach((badge) => {
    const placeholderId = badge.dataset.siteLensPlaceholderId;
    const placeholder = document.querySelector(
      `.${SITE_LENS_PLACEHOLDER_CLASS}[data-site-lens-placeholder-id="${cssEscape(placeholderId)}"]`
    );

    if (!placeholder || !placeholder.isConnected) {
      badge.remove();
      resultRegistry.delete(placeholderId);
      return;
    }

    if (badge.dataset.siteLensHiddenBySettings === "true" || badge.dataset.siteLensHiddenByFilter === "true") {
      badge.hidden = true;
      badge.style.display = "none";
      return;
    }

    const rect = placeholder.getBoundingClientRect();
    const hasLayout = rect.width > 0 && rect.height > 0 && placeholder.getClientRects().length > 0;
    const hiddenByDom = placeholder.hidden || placeholder.closest('[hidden], [data-site-lens-filter-hidden="true"]');
    badge.hidden = !hasLayout || Boolean(hiddenByDom);
    badge.style.display = badge.hidden ? "none" : "";
    if (badge.hidden) return;

    const viewportLeft = Math.max(8, rect.left);
    const viewportRight = Math.min(window.innerWidth - 8, rect.right);
    const availableWidth = Math.max(0, window.innerWidth - viewportLeft - 16);
    const slotWidth = Math.max(0, viewportRight - viewportLeft);
    const badgeWidth = Math.max(160, Math.min(slotWidth || rect.width, availableWidth));
    badge.style.left = `${viewportLeft + window.scrollX}px`;
    badge.style.top = `${rect.top + window.scrollY}px`;
    badge.style.width = `${badgeWidth}px`;
    badge.style.maxWidth = `${badgeWidth}px`;
    applySurfaceTheme(badge, placeholder);
  });
}

function applySurfaceTheme(badge, element) {
  const background = findSurfaceColor(element);
  if (!background) return;
  badge.classList.toggle("is-dark-surface", isDarkColor(background));
}

function findSurfaceColor(element) {
  let current = element;
  while (current && current !== document.documentElement) {
    const color = parseRgbColor(getComputedStyle(current).backgroundColor);
    if (color && color.alpha > 0.1) return color;
    current = current.parentElement;
  }
  return parseRgbColor(getComputedStyle(document.body || document.documentElement).backgroundColor);
}

function parseRgbColor(value) {
  const match = String(value || "").match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
  if (!match) return null;
  return {
    red: Number(match[1]),
    green: Number(match[2]),
    blue: Number(match[3]),
    alpha: match[4] === undefined ? 1 : Number(match[4])
  };
}

function isDarkColor({ red, green, blue }) {
  const luminance = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
  return luminance < 0.42;
}

function syncToolbarWidth(toolbar) {
  if (!toolbar) return;
  const left = Math.max(8, toolbar.getBoundingClientRect().left);
  const width = Math.max(160, window.innerWidth - left - 16);
  toolbar.style.width = `${width}px`;
  toolbar.style.maxWidth = `${width}px`;
}
