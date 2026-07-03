function getFrequency(domainVisits, trackedVisits, lastVisit) {
  const total = (domainVisits || 0) + (trackedVisits || 0);
  if (!total) return { key: "new", label: "New to your history" };
  if (total >= 50) return { key: "often", label: "Often visited" };
  if (total >= 15) return { key: "regular", label: "Regular" };
  if (total >= 3) return { key: "rare", label: "Rare" };
  const recently = lastVisit && Date.now() - lastVisit < 1000 * 60 * 60 * 24 * 14;
  return { key: recently ? "recent-once" : "once", label: recently ? "Recently found" : "Visited once" };
}

function getSiteCategory(url, profile, mostVisitedPage) {
  if (profile.category && profile.category !== "auto" && CATEGORY_LABELS[profile.category]) {
    return { key: profile.category, label: CATEGORY_LABELS[profile.category], source: "manual" };
  }

  const haystack = [
    url.hostname,
    url.pathname,
    mostVisitedPage?.title || "",
    ...(profile.tags || [])
  ].join(" ").toLowerCase();

  const rules = [
    ["docs", /docs?|documentation|manual|api|reference|guide|learn/],
    ["dev", /github|gitlab|stackoverflow|developer|npm|package|code|api|sdk|dev/],
    ["news", /news|times|post|journal|reuters|apnews|bbc|cnn|article/],
    ["shopping", /shop|store|cart|checkout|product|amazon|ebay|etsy|walmart/],
    ["finance", /bank|finance|invest|stock|crypto|wallet|billing|invoice|pay/],
    ["social", /social|reddit|twitter|x\.com|facebook|instagram|linkedin|discord/],
    ["media", /youtube|video|music|podcast|stream|netflix|spotify|soundcloud/],
    ["learning", /course|learn|academy|university|school|tutorial|lesson/],
    ["search", /google|bing|duckduckgo|search/],
    ["work", /workspace|dashboard|admin|jira|notion|slack|linear|asana|trello/]
  ];
  const match = rules.find(([, pattern]) => pattern.test(haystack));
  const key = match?.[0] || "other";
  return { key, label: CATEGORY_LABELS[key], source: "auto" };
}

function getReputationScore({ url, domainVisits, trackedVisits, firstVisit, lastVisit, profile, riskFlags, domainAge, hasLocalHistory }) {
  let score = 50;
  const reasons = [];
  const totalVisits = (domainVisits || 0) + (trackedVisits || 0);

  if (hasLocalHistory) {
    score += 8;
    reasons.push("known locally");
  } else {
    score -= 10;
    reasons.push("new domain");
  }

  if (totalVisits >= 50) score += 18;
  else if (totalVisits >= 15) score += 12;
  else if (totalVisits >= 3) score += 6;

  if (firstVisit) {
    const ageDays = (Date.now() - firstVisit) / 86400000;
    if (ageDays >= 365) score += 10;
    else if (ageDays >= 90) score += 6;
    else if (ageDays >= 14) score += 3;
  }

  if (lastVisit && Date.now() - lastVisit < 1000 * 60 * 60 * 24 * 30) score += 4;
  if (url.protocol === "https:") score += 4;
  else score -= 12;

  if (domainAge?.ageYears >= 10) score += 8;
  else if (domainAge?.ageYears >= 3) score += 4;

  const trustAdjustments = { trusted: 25, research: 10, shopping: 6, watch: -12, avoid: -35, none: 0 };
  score += trustAdjustments[profile.trust] || 0;
  if (profile.trust && profile.trust !== "none") reasons.push(`marked ${profile.trust}`);
  if (profile.notes) score += 3;
  if (profile.tags?.length) score += 2;

  const riskPenalty = (riskFlags || []).reduce((sum, flag) => {
    if (flag === "New to you") return sum + 8;
    if (flag === "HTTP") return sum + 12;
    if (flag === "Marked avoid") return sum + 30;
    return sum + 6;
  }, 0);
  if (riskPenalty) reasons.push(`${riskFlags.length} risk flag${riskFlags.length === 1 ? "" : "s"}`);
  score -= riskPenalty;

  const bounded = Math.max(0, Math.min(100, Math.round(score)));
  return { score: bounded, label: getReputationLabel(bounded), key: getReputationKey(bounded), reasons: reasons.slice(0, 5) };
}

function getReputationKey(score) {
  if (score >= 80) return "strong";
  if (score >= 65) return "good";
  if (score >= 45) return "neutral";
  if (score >= 25) return "caution";
  return "risk";
}

function getReputationLabel(score) {
  if (score >= 80) return "Strong";
  if (score >= 65) return "Good";
  if (score >= 45) return "Neutral";
  if (score >= 25) return "Caution";
  return "Risky";
}

function getRiskFlags(url, hasLocalHistory, profile) {
  const flags = [];
  const labels = url.hostname.split(".").filter(Boolean);
  const path = `${url.pathname} ${url.search}`.toLowerCase();

  if (url.protocol === "http:") flags.push("HTTP");
  if (url.hostname.includes("xn--")) flags.push("Punycode");
  if (labels.length >= 4) flags.push("Deep subdomain");
  if (url.href.length > 140) flags.push("Long URL");
  if (url.username || url.password) flags.push("Embedded credentials");
  if (/(redirect|return|target|next|continue|url)=/i.test(url.search)) flags.push("Redirect params");
  if (/(login|signin|account|checkout|payment|billing|wallet)/i.test(path)) flags.push("Sensitive path");
  if (!hasLocalHistory) flags.push("New to you");
  if (profile.trust === "avoid") flags.push("Marked avoid");

  return Array.from(new Set(flags)).slice(0, 5);
}
