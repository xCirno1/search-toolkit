function mergeSettings(existing) {
  return mergeDeep(clone(DEFAULT_SETTINGS), existing || {});
}

function mergeDeep(target, source) {
  Object.entries(source || {}).forEach(([key, value]) => {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      target[key] = mergeDeep(target[key] && typeof target[key] === "object" ? target[key] : {}, value);
      return;
    }
    target[key] = value;
  });
  return target;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function parseHttpUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

function normalizeHost(hostname) {
  return String(hostname || "").replace(/^www\./i, "").toLowerCase();
}

function getProfileKey(hostname) {
  return normalizeHost(hostname);
}

function getLookupDomain(hostname) {
  const labels = normalizeHost(hostname).split(".").filter(Boolean);
  if (labels.length < 2) return "";
  const last = labels[labels.length - 1];
  const secondLast = labels[labels.length - 2];
  if (labels.length >= 3 && last.length === 2 && COMMON_SECOND_LEVEL_TLDS.has(secondLast)) {
    return labels.slice(-3).join(".");
  }
  return labels.slice(-2).join(".");
}

function minNonZero(...values) {
  return values.filter(Boolean).reduce((min, value) => (!min || value < min ? value : min), 0);
}
