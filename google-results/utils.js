function mergeSettings(settings) {
  return mergeDeep(JSON.parse(JSON.stringify(FALLBACK_SETTINGS)), settings || {});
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

function cssEscape(value) {
  if (window.CSS?.escape) return CSS.escape(value || "");
  return String(value || "").replace(/[^a-zA-Z0-9_-]/g, "\\$&");
}

function cssClassPart(value) {
  return String(value || "text").replace(/[^a-zA-Z0-9_-]/g, "-");
}

function cssStringEscape(value) {
  return String(value)
    .split("\\").join("\\\\")
    .split('"').join('\\"')
    .replace(/[\n\r\f]/g, "");
}

function toKebabCase(value) {
  return String(value).replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function formatCount(value) {
  return new Intl.NumberFormat(undefined, { notation: value > 999 ? "compact" : "standard" }).format(value);
}

function formatShortDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: new Date(value).getFullYear() === new Date().getFullYear() ? undefined : "numeric"
  }).format(new Date(value));
}

function truncate(value, length) {
  const text = String(value || "");
  return text.length > length ? `${text.slice(0, Math.max(0, length - 1))}...` : text;
}

function clampRatio(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(1, Math.max(0, number));
}

function resolveResultUrl(rawHref) {
  try {
    const url = new URL(rawHref, location.href);
    if (isGoogleRedirectUrl(url)) {
      const target = url.searchParams.get("q") || url.searchParams.get("url");
      return target ? normalizeHttpUrl(target) : null;
    }
    return normalizeHttpUrl(url.href);
  } catch {
    return null;
  }
}

function normalizeHttpUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

function normalizeBackgroundImageUrl(rawUrl) {
  const value = String(rawUrl || "").trim();
  if (!value) return "";
  if (/^data:image\//i.test(value)) return value;

  try {
    const url = new URL(value, location.href);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.href;
  } catch {
    return "";
  }
}

function isGoogleRedirectUrl(url) {
  return isGoogleHost(url.hostname) && (url.pathname === "/url" || url.pathname === "/interstitial");
}

function isGoogleInternalUrl(url) {
  if (!isGoogleHost(url.hostname)) return false;
  return !isGoogleRedirectUrl(url);
}

function isGoogleHost(hostname) {
  return /(^|\.)google\.[a-z.]+$/i.test(hostname);
}

function getRuntime() {
  return globalThis.chrome?.runtime && typeof globalThis.chrome.runtime.sendMessage === "function"
    ? globalThis.chrome.runtime
    : null;
}
