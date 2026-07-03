export const DEFAULT_SETTINGS = {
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

export const FIELD_LABELS = {
  knownStatus: "Known/new status",
  exactUrlVisits: "URL visits",
  domainVisits: "Domain visits",
  trackedVisits: "Tracked visits",
  firstVisit: "First visit",
  lastVisit: "Last visit",
  frequency: "Frequency",
  mostVisitedPage: "Top page",
  trust: "Trust status",
  tags: "Tags",
  notes: "Notes marker",
  riskFlags: "Risk flags",
  searchContext: "Search context",
  reputationScore: "Reputation score",
  category: "Site category",
  domainAge: "Domain age"
};

export const CATEGORY_LABELS = {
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

export const TRUST_LABELS = {
  none: "Unrated",
  trusted: "Trusted",
  watch: "Watch",
  research: "Research",
  shopping: "Shopping",
  avoid: "Avoid"
};
