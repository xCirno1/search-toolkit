import { deflateRawSync } from "node:zlib";
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const root = join(scriptDirectory, "..");
const distDirectory = join(root, "dist");

const RUNTIME_FILES = [
  "manifest.json",
  "background.js",
  "google-results.css",
  "google-results.js",
  "popup.css",
  "popup.html",
  "popup.js"
];
const RUNTIME_DIRECTORIES = ["background", "google-results", "icons", "popup"];
const ALLOWED_EXTENSIONS = new Set([".css", ".html", ".js", ".json", ".png", ".svg"]);
const EXCLUDED_NAMES = new Set([".DS_Store", "Thumbs.db"]);
const CRC_TABLE = createCrcTable();

const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
const packageName = sanitizeArchivePart(manifest.name || basename(root));
const packageVersion = sanitizeArchivePart(manifest.version || "0.0.0");
const archiveName = `${packageName}-${packageVersion}.zip`;
const archivePath = join(distDirectory, archiveName);

const files = collectPackageFiles();
validateManifestReferences(files);
mkdirSync(distDirectory, { recursive: true });
rmSync(archivePath, { force: true });
writeFileSync(archivePath, createZip(files));

console.log(`Packaged ${files.length} files into ${relative(root, archivePath)}`);
files.forEach((file) => console.log(`  ${file}`));

function collectPackageFiles() {
  const files = new Set(RUNTIME_FILES);
  RUNTIME_DIRECTORIES.forEach((directory) => {
    collectFiles(join(root, directory)).forEach((file) => files.add(toArchivePath(file)));
  });
  return Array.from(files).sort();
}

function collectFiles(directory) {
  return readdirSync(directory)
    .flatMap((entry) => {
      if (EXCLUDED_NAMES.has(entry)) return [];
      const path = join(directory, entry);
      const stats = statSync(path);
      if (stats.isDirectory()) return collectFiles(path);
      return ALLOWED_EXTENSIONS.has(extname(entry)) ? [path] : [];
    });
}

function validateManifestReferences(files) {
  const packaged = new Set(files);
  const required = new Set([
    manifest.background?.service_worker,
    manifest.action?.default_popup,
    ...Object.values(manifest.action?.default_icon || {}),
    ...Object.values(manifest.icons || {})
  ].filter(Boolean));

  (manifest.content_scripts || []).forEach((script) => {
    (script.css || []).forEach((file) => required.add(file));
    (script.js || []).forEach((file) => required.add(file));
  });

  const missing = Array.from(required).filter((file) => !packaged.has(file));
  if (missing.length) {
    throw new Error(`Package is missing manifest-referenced files: ${missing.join(", ")}`);
  }
}

function createZip(files) {
  const localRecords = [];
  const centralRecords = [];
  let offset = 0;

  files.forEach((archivePath) => {
    const sourcePath = join(root, ...archivePath.split("/"));
    const input = readFileSync(sourcePath);
    const compressed = deflateRawSync(input, { level: 9 });
    const name = Buffer.from(archivePath, "utf8");
    const crc = crc32(input);
    const modified = getDosDateTime(statSync(sourcePath).mtime);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(modified.time, 10);
    localHeader.writeUInt16LE(modified.date, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(input.length, 22);
    localHeader.writeUInt16LE(name.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localRecords.push(localHeader, name, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(modified.time, 12);
    centralHeader.writeUInt16LE(modified.date, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(input.length, 24);
    centralHeader.writeUInt16LE(name.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    centralRecords.push(centralHeader, name);

    offset += localHeader.length + name.length + compressed.length;
  });

  const centralDirectory = Buffer.concat(centralRecords);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...localRecords, centralDirectory, end]);
}

function getDosDateTime(date) {
  const year = Math.max(1980, date.getFullYear());
  return {
    date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2)
  };
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createCrcTable() {
  return Array.from({ length: 256 }, (_, index) => {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    return value >>> 0;
  });
}

function sanitizeArchivePart(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "search-toolkit";
}

function toArchivePath(path) {
  return relative(root, path).split(sep).join("/");
}

