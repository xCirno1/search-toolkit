const SITE_LENS_BADGE_CLASS = "site-lens-serp-badge";
const SITE_LENS_PLACEHOLDER_CLASS = "site-lens-serp-placeholder";
const SITE_LENS_OVERLAY_ID = "site-lens-serp-overlay-root";
const SITE_LENS_DETAIL_ID = "site-lens-detail-panel";
const SITE_LENS_TOOLBAR_ID = "site-lens-filter-toolbar";
const SITE_LENS_BACKGROUND_ID = "search-toolkit-search-background";
const SITE_LENS_BACKGROUND_TINT_ID = "search-toolkit-search-background-tint";
const SITE_LENS_ANNOTATED = "siteLensAnnotated";
const SITE_LENS_AUTOCOMPLETE_ACTIVE_CLASS = "search-toolkit-autocomplete-active";

const FALLBACK_SETTINGS = {
  inline: {
    enabled: true,
    maxResults: 40,
    showEmptySites: true,
    emphasizeStats: true,
    showHoverPanel: true,
    showFilterToolbar: true,
    fields: {
      knownStatus: true,
      exactUrlVisits: true,
      domainVisits: true,
      trackedVisits: true,
      firstVisit: true,
      lastVisit: true,
      frequency: true,
      mostVisitedPage: true,
      trust: true,
      tags: true,
      notes: true,
      riskFlags: true,
      searchContext: true,
      reputationScore: true,
      category: true,
      domainAge: false
    }
  },
  tracking: {
    recordSearchClicks: true
  },
  searchBackground: {
    enabled: false,
    imageUrl: "",
    imageOpacity: 0.28,
    tintOpacity: 0.72
  }
};

const TRUST_LABELS = {
  none: "Unrated",
  trusted: "Trusted",
  watch: "Watch",
  research: "Research",
  shopping: "Shopping",
  avoid: "Avoid"
};

const CATEGORY_LABELS = {
  auto: "Auto",
  docs: "Docs",
  dev: "Dev",
  news: "News",
  shopping: "Shopping",
  finance: "Finance",
  social: "Social",
  media: "Media",
  learning: "Learning",
  search: "Search",
  reference: "Reference",
  work: "Work",
  other: "Other"
};

const FILTERS = [
  ["all", "All"],
  ["visited", "Visited"],
  ["new", "New To You"],
  ["trusted", "Trusted"],
  ["risky", "Risky"],
  ["notes", "Notes"],
  ["high-rep", "High Rep"]
];
