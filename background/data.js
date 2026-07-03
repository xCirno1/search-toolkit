async function loadSettings() {
  const { [SETTINGS_KEY]: existing } = await chrome.storage.local.get(SETTINGS_KEY);
  return mergeSettings(existing || {});
}

async function ensureSettings() {
  const settings = await loadSettings();
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
  return settings;
}

async function loadProfile(hostname) {
  const { [PROFILES_KEY]: profiles = {} } = await chrome.storage.local.get(PROFILES_KEY);
  return sanitizeProfile({ ...profiles[getProfileKey(hostname)], hostname });
}

async function buildResultStats(rawUrls, settings) {
  const urls = Array.from(new Set(rawUrls))
    .map(parseHttpUrl)
    .filter(Boolean)
    .slice(0, settings.inline.maxResults || DEFAULT_SETTINGS.inline.maxResults);

  const [statsData, profileData, domainAgeData] = await Promise.all([
    chrome.storage.local.get(STORAGE_KEY),
    chrome.storage.local.get(PROFILES_KEY),
    chrome.storage.local.get(DOMAIN_AGE_CACHE_KEY)
  ]);
  const context = {
    settings,
    trackedStats: statsData[STORAGE_KEY] || {},
    profiles: profileData[PROFILES_KEY] || {},
    domainAgeCache: domainAgeData[DOMAIN_AGE_CACHE_KEY] || {},
    domainAgeCacheChanged: false
  };

  const resultEntries = await Promise.all(urls.map((url) => summarizeResultUrl(url, context)));

  if (context.domainAgeCacheChanged) {
    await chrome.storage.local.set({ [DOMAIN_AGE_CACHE_KEY]: context.domainAgeCache });
  }

  return Object.fromEntries(resultEntries.filter(Boolean).map((entry) => [entry.url, entry]));
}

async function summarizeResultUrl(url, context) {
  const [visits, domainItems, domainAge] = await Promise.all([
    chrome.history.getVisits({ url: url.href }),
    getDomainHistoryItems(url),
    getDomainAgeInfo(url, context)
  ]);
  const tracked = combineTrackedSites(url.hostname, context.trackedStats);
  const profile = sanitizeProfile({ ...context.profiles[getProfileKey(url.hostname)], hostname: url.hostname });
  const exactUrlVisitRange = getVisitRange(visits);
  const domainSummary = getDomainSummary(domainItems);
  const mostVisitedPage = getMostVisitedPage(domainItems, tracked.pages);
  const exactUrlFirstVisit = exactUrlVisitRange.firstVisit;
  const exactUrlLastVisit = exactUrlVisitRange.lastVisit;
  const domainVisits = domainSummary.visits;
  const domainLastVisit = domainSummary.lastVisit;
  const firstVisit = minNonZero(exactUrlFirstVisit, tracked.firstVisited);
  const lastVisit = Math.max(exactUrlLastVisit, domainLastVisit, tracked.lastVisited || 0, profile.searchContext?.lastClickedAt || 0);
  const hasLocalHistory = Boolean(visits.length || domainVisits || tracked.visits);
  const frequency = getFrequency(domainVisits, tracked.visits, lastVisit);
  const riskFlags = getRiskFlags(url, hasLocalHistory, profile);
  const category = getSiteCategory(url, profile, mostVisitedPage);
  const reputation = getReputationScore({ url, domainVisits, trackedVisits: tracked.visits, firstVisit, lastVisit, profile, riskFlags, domainAge, hasLocalHistory });

  return {
    url: url.href, origin: url.origin, hostname: url.hostname,
    profileKey: getProfileKey(url.hostname),
    exactUrlVisits: visits.length, exactUrlFirstVisit, exactUrlLastVisit,
    domainVisits, domainLastVisit, domainPageCount: domainItems.length,
    trackedVisits: tracked.visits, trackedFirstVisited: tracked.firstVisited, trackedLastVisited: tracked.lastVisited,
    trackedPages: getRecentTrackedPages(tracked.pages),
    firstVisit, lastVisit, knownDomain: hasLocalHistory, frequency, mostVisitedPage,
    profile, riskFlags, category, reputation, domainAge, hasLocalHistory
  };
}

async function getDomainHistoryItems(url) {
  const items = await chrome.history.search({ text: normalizeHost(url.hostname), startTime: 0, maxResults: 5000 });
  return items.filter((item) => {
    const itemUrl = parseHttpUrl(item.url);
    return itemUrl && normalizeHost(itemUrl.hostname) === normalizeHost(url.hostname);
  });
}

function getVisitRange(visits) {
  return visits.reduce((range, visit) => {
    const value = visit.visitTime || 0;
    if (!value) return range;
    return {
      firstVisit: !range.firstVisit || value < range.firstVisit ? value : range.firstVisit,
      lastVisit: Math.max(range.lastVisit, value)
    };
  }, { firstVisit: 0, lastVisit: 0 });
}

function getDomainSummary(historyItems) {
  return historyItems.reduce((summary, item) => ({
    visits: summary.visits + (item.visitCount || 0),
    lastVisit: Math.max(summary.lastVisit, item.lastVisitTime || 0)
  }), { visits: 0, lastVisit: 0 });
}

function getRecentTrackedPages(pages) {
  return Object.values(pages || {})
    .sort((a, b) => (b.lastVisited || 0) - (a.lastVisited || 0))
    .slice(0, 8);
}

function combineTrackedSites(hostname, trackedStats) {
  const normalizedHost = normalizeHost(hostname);
  const matches = Object.values(trackedStats || {}).filter((site) => normalizeHost(site?.hostname || "") === normalizedHost);
  const pages = {};
  let visits = 0, firstVisited = 0, lastVisited = 0;

  matches.forEach((site) => {
    visits += site.visits || 0;
    firstVisited = minNonZero(firstVisited, site.firstVisited || 0);
    lastVisited = Math.max(lastVisited, site.lastVisited || 0);
    Object.entries(site.pages || {}).forEach(([key, page]) => {
      const existing = pages[key] || { ...page, visits: 0 };
      existing.visits += page.visits || 0;
      existing.firstVisited = minNonZero(existing.firstVisited || 0, page.firstVisited || 0);
      existing.lastVisited = Math.max(existing.lastVisited || 0, page.lastVisited || 0);
      existing.title = page.title || existing.title;
      existing.url = page.url || existing.url || key;
      existing.path = page.path || existing.path || "/";
      pages[key] = existing;
    });
  });

  return { visits, firstVisited, lastVisited, pages };
}

function getMostVisitedPage(historyItems, trackedPages) {
  const candidates = [];
  historyItems.forEach((item) => {
    if (!item.url) return;
    candidates.push({ title: item.title || item.url, url: item.url, visits: item.visitCount || 0, source: "history" });
  });
  Object.values(trackedPages || {}).forEach((page) => {
    candidates.push({ title: page.title || page.path || page.url, url: page.url, visits: page.visits || 0, source: "tracked" });
  });
  return candidates.sort((a, b) => b.visits - a.visits)[0] || null;
}

async function recordSiteVisit(rawUrl, title) {
  const parsed = parseHttpUrl(rawUrl);
  if (!parsed) return;

  const now = Date.now();
  const [{ [STORAGE_KEY]: stats = {} }, settings] = await Promise.all([
    chrome.storage.local.get(STORAGE_KEY),
    loadSettings()
  ]);

  const site = stats[parsed.origin] || { origin: parsed.origin, hostname: parsed.hostname, firstVisited: now, lastVisited: 0, visits: 0, pages: {} };
  site.hostname = parsed.hostname;
  site.lastVisited = now;
  site.firstVisited = site.firstVisited || now;
  site.visits += 1;

  const page = site.pages[parsed.href] || { url: parsed.href, path: parsed.pathname || "/", title: "", visits: 0, firstVisited: now, lastVisited: 0 };
  page.title = title || page.title || parsed.hostname;
  page.lastVisited = now;
  page.firstVisited = page.firstVisited || now;
  page.visits += 1;
  site.pages[parsed.href] = page;

  site.pages = Object.fromEntries(
    Object.entries(site.pages)
      .sort(([, a], [, b]) => (b.lastVisited || 0) - (a.lastVisited || 0))
      .slice(0, settings.maxPagesPerSite || DEFAULT_SETTINGS.maxPagesPerSite)
  );
  stats[parsed.origin] = site;
  await chrome.storage.local.set({ [STORAGE_KEY]: stats });
}

function sanitizeProfile(profile) {
  const trust = TRUST_LABELS[profile?.trust] ? profile.trust : "none";
  const tags = Array.isArray(profile?.tags) ? profile.tags : String(profile?.tags || "").split(",");
  const category = CATEGORY_LABELS[profile?.category] ? profile.category : "auto";
  return {
    hostname: String(profile?.hostname || ""),
    trust, category,
    tags: tags.map((tag) => String(tag).trim()).filter(Boolean).slice(0, 8),
    notes: String(profile?.notes || "").trim().slice(0, 1000),
    searchContext: sanitizeSearchContext(profile?.searchContext),
    updatedAt: Number(profile?.updatedAt || 0)
  };
}

function sanitizeSearchContext(context) {
  if (!context || typeof context !== "object") return null;
  return {
    lastQuery: String(context.lastQuery || "").slice(0, 140),
    lastClickedAt: Number(context.lastClickedAt || 0),
    lastResultUrl: String(context.lastResultUrl || "").slice(0, 400),
    lastResultTitle: String(context.lastResultTitle || "").slice(0, 180)
  };
}

async function getDomainAgeInfo(url, context) {
  if (!context.settings.rdap.enabled || !context.settings.inline.fields.domainAge) return null;
  const domain = getLookupDomain(url.hostname);
  if (!domain) return null;
  const now = Date.now();
  const cacheDays = context.settings.rdap.cacheDays || DEFAULT_SETTINGS.rdap.cacheDays;
  const cached = context.domainAgeCache[domain];
  if (cached && now - cached.fetchedAt < cacheDays * 86400000) return cached.info || null;

  try {
    const response = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`);
    if (!response.ok) return null;
    const data = await response.json();
    const info = parseRdapInfo(domain, data);
    context.domainAgeCache[domain] = { fetchedAt: now, info };
    context.domainAgeCacheChanged = true;
    return info;
  } catch {
    return null;
  }
}

function parseRdapInfo(domain, data) {
  const events = Array.isArray(data?.events) ? data.events : [];
  const registration = events.find((event) => /registration|registered/i.test(event.eventAction || ""));
  const changed = events.find((event) => /last changed|last update|changed/i.test(event.eventAction || ""));
  const expires = events.find((event) => /expiration|expiry|expires/i.test(event.eventAction || ""));
  const createdAt = registration?.eventDate ? Date.parse(registration.eventDate) : 0;
  const ageYears = createdAt ? Math.max(0, Math.floor((Date.now() - createdAt) / 31557600000)) : null;
  return {
    domain, createdAt,
    changedAt: changed?.eventDate ? Date.parse(changed.eventDate) : 0,
    expiresAt: expires?.eventDate ? Date.parse(expires.eventDate) : 0,
    ageYears
  };
}
