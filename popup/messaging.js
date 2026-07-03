export async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

export function sendMessage(message) {
  return new Promise((resolve, reject) => {
    const runtime = globalThis.chrome?.runtime;
    if (!runtime || typeof runtime.sendMessage !== "function") {
      reject(new Error("Search Toolkit runtime is not available. Reload the extension and try again."));
      return;
    }
    try {
      runtime.sendMessage(message, (response) => {
        if (runtime.lastError) {
          reject(new Error(runtime.lastError.message));
          return;
        }
        if (!response?.ok) {
          reject(new Error(response?.error || "Search Toolkit request failed."));
          return;
        }
        resolve(response);
      });
    } catch (error) {
      reject(error);
    }
  });
}

export async function loadPageMetadata(tabId) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: collectPageMetadata
  });
  return result;
}

function collectPageMetadata() {
  const meta = (name) =>
    document.querySelector(`meta[name="${CSS.escape(name)}" i]`)?.getAttribute("content")?.trim() || "";
  const allMetaByPrefix = (attribute, prefix) => {
    const selector = `meta[${attribute}^="${prefix}"]`;
    return Array.from(document.querySelectorAll(selector)).reduce((result, node) => {
      const rawKey = node.getAttribute(attribute);
      const content = node.getAttribute("content")?.trim();
      if (!rawKey || !content) return result;
      result[rawKey.replace(`${prefix}:`, "")] = content;
      return result;
    }, {});
  };

  const getStorageCount = (storageName) => {
    try { return window[storageName].length; } catch { return 0; }
  };

  const getCookieNames = () => {
    try {
      return document.cookie
        .split(";")
        .map((cookie) => cookie.trim().split("=")[0])
        .filter(Boolean)
        .sort();
    } catch { return []; }
  };

  const structuredDataTypes = Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
    .flatMap((node) => {
      try {
        const parsed = JSON.parse(node.textContent || "{}");
        const entries = Array.isArray(parsed) ? parsed : [parsed];
        return entries.flatMap((entry) => {
          if (Array.isArray(entry?.["@graph"])) {
            return entry["@graph"].map((graphEntry) => graphEntry?.["@type"]).filter(Boolean);
          }
          return entry?.["@type"] ? [entry["@type"]] : [];
        });
      } catch { return ["Invalid JSON-LD"]; }
    })
    .flat()
    .map((type) => Array.isArray(type) ? type.join(", ") : String(type));

  const resourceUrls = performance.getEntriesByType("resource")
    .map((entry) => entry.name)
    .filter(Boolean);
  const sameOriginResourceCount = resourceUrls.filter((url) => {
    try { return new URL(url).origin === location.origin; } catch { return false; }
  }).length;
  const mixedContentCandidateCount = location.protocol === "https:"
    ? resourceUrls.filter((url) => {
        try { return new URL(url).protocol === "http:"; } catch { return false; }
      }).length
    : 0;

  const cookieNames = getCookieNames();
  const canonical = document.querySelector('link[rel="canonical"]')?.href || "";
  const webManifest = document.querySelector('link[rel="manifest"]')?.href || "";
  const keywords = meta("keywords").split(",").map((k) => k.trim()).filter(Boolean);

  return {
    title: document.title,
    description: meta("description"),
    keywords,
    author: meta("author"),
    generator: meta("generator"),
    robots: meta("robots"),
    themeColor: meta("theme-color"),
    viewport: meta("viewport"),
    referrerPolicy: meta("referrer"),
    contentSecurityPolicy: document.querySelector('meta[http-equiv="content-security-policy" i]')?.getAttribute("content")?.trim() || "",
    charset: document.characterSet,
    language: document.documentElement.lang || "",
    canonical,
    webManifest,
    openGraph: allMetaByPrefix("property", "og"),
    twitter: allMetaByPrefix("name", "twitter"),
    structuredDataTypes: Array.from(new Set(structuredDataTypes)).sort(),
    iconCount: document.querySelectorAll('link[rel~="icon"]').length,
    h1Count: document.querySelectorAll("h1").length,
    h2Count: document.querySelectorAll("h2").length,
    imagesMissingAlt: Array.from(document.images).filter((img) => !img.hasAttribute("alt")).length,
    formCount: document.forms.length,
    iframeCount: document.querySelectorAll("iframe").length,
    scriptCount: document.scripts.length,
    cookieCount: cookieNames.length,
    cookieNames,
    localStorageCount: getStorageCount("localStorage"),
    sessionStorageCount: getStorageCount("sessionStorage"),
    resourceCount: resourceUrls.length,
    sameOriginResourceCount,
    crossOriginResourceCount: Math.max(resourceUrls.length - sameOriginResourceCount, 0),
    mixedContentCandidateCount,
    protocol: location.protocol.replace(":", ""),
    isSecureContext: window.isSecureContext,
    referrer: document.referrer,
    lastModified: document.lastModified
  };
}
