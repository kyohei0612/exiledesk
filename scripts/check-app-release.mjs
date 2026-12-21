// check-app-release.mjs — アプリ (Tauri) のリリースの形の見張り (R-40〜R-44、12-21 アプリ部長)。外へは何も送らない。
//   R-40 版: tauri.conf.json・Cargo.toml・Cargo.lock の exiledesk の版が同じ
//   R-41 署名: updater の公開鍵があり、作りが updater の札 (.sig) を作る設定。署名の鍵 (*.key) を repo に入れていない
//   R-42 画像の束: asset-packs.mjs が束のリリースを「一番新しい」にしない (--prerelease --latest=false)
//   R-43 latest.json: 作る台本 scripts/app-latest-json.mjs があり、置き場の repo が updater の見る先と同じ
//   R-44 置き場: updater の見る先が GitHub の一番新しいリリースの latest.json
// 使い方: node scripts/check-app-release.mjs [--root <dir>]   (落ちがあれば exit 1)
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const argRoot = process.argv.indexOf("--root");
const root = path.resolve(argRoot >= 0 ? process.argv[argRoot + 1] : path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
const read = (f) => readFileSync(path.join(root, f), "utf8");
const bad = [];

const conf = JSON.parse(read("src-tauri/tauri.conf.json"));
const cargo = read("src-tauri/Cargo.toml").match(/^version\s*=\s*"([^"]+)"/m)?.[1];
const lock = read("src-tauri/Cargo.lock").match(/name = "exiledesk"\r?\nversion = "([^"]+)"/)?.[1];
// R-40
if (!(conf.version && conf.version === cargo && cargo === lock)) bad.push(`R-40 版が合わない: tauri.conf.json ${conf.version} / Cargo.toml ${cargo} / Cargo.lock ${lock}`);
// R-41
const up = conf.plugins?.updater;
if (!up?.pubkey) bad.push("R-41 updater の公開鍵 (plugins.updater.pubkey) が無い");
if (conf.bundle?.createUpdaterArtifacts !== true) bad.push("R-41 bundle.createUpdaterArtifacts が true でない (.sig が作られない)");
try {
  const keys = execFileSync("git", ["-C", root, "ls-files", "*.key", "**/*.key", "*.key.password"], { encoding: "utf8", windowsHide: true }).trim();
  if (keys) bad.push(`R-41 署名の鍵が repo に入っている: ${keys.split(/\r?\n/).join(", ")}`);
} catch { bad.push("R-41 git ls-files を回せなかった"); }
// R-42
const packs = read("scripts/asset-packs.mjs");
if (!/"--prerelease",\s*"--latest=false"/.test(packs)) bad.push("R-42 asset-packs.mjs の束のリリースが --prerelease --latest=false で作られない (自動の更新の見る先を奪う)");
// R-44
const ep = up?.endpoints || [];
const m = ep.length === 1 && /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/releases\/latest\/download\/latest\.json$/.exec(ep[0]);
if (!m) bad.push(`R-44 updater の見る先が GitHub の一番新しいリリースの latest.json 1 つでない: ${JSON.stringify(ep)}`);
// R-43
if (!existsSync(path.join(root, "scripts/app-latest-json.mjs"))) bad.push("R-43 scripts/app-latest-json.mjs が無い");
else if (m && !read("scripts/app-latest-json.mjs").includes(`"${m[1]}"`)) bad.push(`R-43 app-latest-json.mjs の置き場の repo が updater の見る先 (${m[1]}) と違う`);

if (bad.length) { for (const b of bad) console.log(`[アプリのリリース] ${b}`); process.exit(1); }
console.log(`[アプリのリリース] 落ち 0 (v${conf.version})`);
