import { elements } from './popup/elements.js';
import {
  init, refresh, activateTab,
  saveProfile, clearProfile, clearSiteStats,
  saveSettings, resetSettings, exportData,
  handleSearchBgFileChange, clearSearchBgFile
} from './popup/handlers.js';
import { updateSliderDisplay } from './popup/render.js';

elements.refresh.addEventListener("click", refresh);
elements.profileForm.addEventListener("submit", saveProfile);
elements.clearProfile.addEventListener("click", clearProfile);
elements.clearSiteStats.addEventListener("click", clearSiteStats);
elements.settingsForm.addEventListener("submit", saveSettings);
elements.resetSettings.addEventListener("click", resetSettings);
elements.exportData.addEventListener("click", exportData);
elements.searchBgFile.addEventListener("change", handleSearchBgFileChange);
elements.searchBgFileClear.addEventListener("click", clearSearchBgFile);
elements.searchBgOpacity.addEventListener("input", () => updateSliderDisplay(elements.searchBgOpacity, elements.searchBgOpacityVal));
elements.searchBgTint.addEventListener("input", () => updateSliderDisplay(elements.searchBgTint, elements.searchBgTintVal));

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => activateTab(tab.dataset.tab));
});

init();
