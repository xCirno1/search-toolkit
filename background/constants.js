const STORAGE_KEY = "siteLensStats";
const SETTINGS_KEY = "siteLensSettings";
const PROFILES_KEY = "siteLensProfiles";
const DOMAIN_AGE_CACHE_KEY = "siteLensDomainAgeCache";

const DEFAULT_SETTINGS = {
  version: 2,
  maxPagesPerSite: 50,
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
  rdap: {
    enabled: false,
    cacheDays: 14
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

const COMMON_SECOND_LEVEL_TLDS = new Set([
  "ac", "co", "com", "edu", "gov", "net", "org"
]);
