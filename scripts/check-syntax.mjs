import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const root = join(scriptDirectory, "..");
const ignoredDirectories = new Set([".git", "node_modules", "dist", "build"]);

function collectJavaScriptFiles(directory) {
  return readdirSync(directory)
    .flatMap((entry) => {
      const path = join(directory, entry);
      const stats = statSync(path);
      if (stats.isDirectory()) {
        return ignoredDirectories.has(entry) ? [] : collectJavaScriptFiles(path);
      }
      return entry.endsWith(".js") || entry.endsWith(".mjs") ? [path] : [];
    });
}

const files = collectJavaScriptFiles(root).sort();
files.forEach((file) => {
  execFileSync(process.execPath, ["--check", file], { stdio: "inherit" });
  console.log(`checked ${relative(root, file)}`);
});

console.log(`Syntax check passed for ${files.length} JavaScript files.`);
