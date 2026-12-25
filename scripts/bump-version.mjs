#!/usr/bin/env node
/**
 * bump-version.mjs — R-06 版上げの手順の 1 段目 (Web の版だけ)
 * --------------------------------------------------------------
 * package.json の version を Web の版の元にして patch/minor/major を bump し、
 * 更新履歴 (src/data/changelog.json) を作り直して、bump 後の値を stdout に返す。
 * src-tauri (アプリの版) には触らない。アプリの版上げは R-40 の別の道。
 *
 * Usage:
 *   node scripts/bump-version.mjs [patch|minor|major|1.2.3] [--dry-run] [--package <package.json の写し>]
 *   --dry-run  何も書かず、次の版だけ出す
 *   --package  版の元と書き先を、写しの package.json にする (確かめ用。更新履歴は作り直さない)
 *
 * 出力: 新バージョン文字列のみ
 * --------------------------------------------------------------
 */
import { readFile, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");

const argv = process.argv.slice(2);
const dry = argv.includes("--dry-run");
const pi = argv.indexOf("--package");
const customPkg = pi >= 0 ? resolve(argv[pi + 1] ?? "") : null;
const PACKAGE_JSON = customPkg ?? resolve(ROOT, "package.json");
const arg = argv.find((a, i) => !a.startsWith("--") && argv[i - 1] !== "--package") ?? "patch";

function bump(version, mode) {
  if (/^\d+\.\d+\.\d+$/.test(mode)) return mode;
  const [maj, min, pat] = version.split(".").map(Number);
  if (mode === "major") return `${maj + 1}.0.0`;
  if (mode === "minor") return `${maj}.${min + 1}.0`;
  return `${maj}.${min}.${pat + 1}`;
}

const txt = await readFile(PACKAGE_JSON, "utf8");
const oldVersion = JSON.parse(txt).version;
const newVersion = bump(oldVersion, arg);

if (oldVersion === newVersion) {
  console.error(`No change (already ${oldVersion})`);
  process.exit(1);
}
if (dry) {
  process.stdout.write(newVersion);
  process.exit(0);
}
await writeFile(PACKAGE_JSON, txt.replace(/"version"\s*:\s*"[^"]+"/, `"version": "${newVersion}"`), "utf8");
if (customPkg) {
  process.stdout.write(newVersion);
  process.exit(0);
}

// 更新履歴 (src/data/changelog.json) を新しい版の分まで作り直す (2026-10-10。画面の「更新内容」「更新履歴」の元)
const { execFileSync } = await import("node:child_process");
execFileSync(process.execPath, [resolve(HERE, "build-changelog.mjs"), newVersion], { windowsHide: true, cwd: ROOT, stdio: ["ignore", "ignore", "inherit"] });

// stdout は新バージョンだけ
process.stdout.write(newVersion);
