function scheduleAutocompleteHighlightSync() {
  if (state.autocompleteFrame) cancelAnimationFrame(state.autocompleteFrame);
  state.autocompleteFrame = requestAnimationFrame(() => {
    state.autocompleteFrame = 0;
    syncAutocompleteHighlights();
    window.setTimeout(syncAutocompleteHighlights, 30);
  });
}

function syncAutocompleteHighlights() {
  document.querySelectorAll(`.${SITE_LENS_AUTOCOMPLETE_ACTIVE_CLASS}`).forEach((row) => {
    row.classList.remove(SITE_LENS_AUTOCOMPLETE_ACTIVE_CLASS);
  });

  if (!document.documentElement.classList.contains("search-toolkit-has-background")) return;

  const activeRows = new Set();
  document.querySelectorAll('input[name="q"][aria-activedescendant], textarea[name="q"][aria-activedescendant], [role="combobox"][aria-activedescendant]').forEach((control) => {
    const activeId = control.getAttribute("aria-activedescendant");
    const active = activeId ? document.getElementById(activeId) : null;
    const row = findAutocompleteRow(active);
    if (row) activeRows.add(row);
  });

  document.querySelectorAll('.aajZCb, .UUbT9, .erkvQe, .OBMEnb, .G43f7e, [role="listbox"]').forEach((container) => {
    container.querySelectorAll('.sbhl, [aria-selected="true"], [aria-current="true"]').forEach((active) => {
      const row = findAutocompleteRow(active);
      if (row) activeRows.add(row);
    });
  });

  activeRows.forEach((row) => row.classList.add(SITE_LENS_AUTOCOMPLETE_ACTIVE_CLASS));
}

function findAutocompleteRow(element) {
  if (!element?.closest) return null;
  const row = element.closest('.sbct, .PZPZlf, .pcTkSc, li, [role="option"], [role="presentation"]');
  if (!row || row.matches('[role="listbox"]')) return null;
  return row;
}
