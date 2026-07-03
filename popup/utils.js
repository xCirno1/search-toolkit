import { DEFAULT_SETTINGS } from './constants.js';

export function mergeSettings(settings) {
  return mergeDeep(JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), settings || {});
}

export function mergeDeep(target, source) {
  Object.entries(source || {}).forEach(([key, value]) => {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      target[key] = mergeDeep(target[key] && typeof target[key] === "object" ? target[key] : {}, value);
      return;
    }
    target[key] = value;
  });
  return target;
}

export function defaultProfile(hostname) {
  return {
    hostname,
    trust: "none",
    category: "auto",
    tags: [],
    notes: "",
    searchContext: null,
    updatedAt: 0
  };
}

export function parseHttpUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

export function formatNumber(value) {
  return new Intl.NumberFormat().format(value || 0);
}

export function formatDateTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

export function formatRelativeTime(value) {
  if (!value) return "never";
  const seconds = Math.round((value - Date.now()) / 1000);
  const absoluteSeconds = Math.abs(seconds);
  const units = [
    ["year", 31536000],
    ["month", 2592000],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60]
  ];
  const [unit, unitSeconds] = units.find(([, count]) => absoluteSeconds >= count) || ["second", 1];
  return new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(
    Math.round(seconds / unitSeconds),
    unit
  );
}

export function formatObjectPreview(value) {
  if (!value || !Object.keys(value).length) return "Not declared";
  return Object.entries(value)
    .slice(0, 5)
    .map(([key, item]) => `${key}: ${item}`)
    .join("; ");
}

export function clampNumber(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

export function percentToRatio(value, fallback) {
  return clampNumber(value, 0, 100, Math.round(fallback * 100)) / 100;
}

export function ratioToPercent(value, fallback) {
  const number = Number(value);
  return Math.round((Number.isFinite(number) ? number : fallback) * 100);
}
