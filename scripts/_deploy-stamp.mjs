/**
 * _deploy-stamp.mjs — 出しの門 (scripts/deploy-gate.mjs) と出す前の見張り (scripts/pre-deploy-guard.mjs) が同じに読む部品 (G-65 ⑤)。
 * 通った印 data-cache/pre-deploy-pass.json の置き場・dist-web の中身の sha・送る置き場と作りの版の照らし。読むだけ (印を書く口はここに置かない。
 * 書くのは pre-deploy-guard.mjs の終わりだけ、置き場は G-48 の守りの一覧)。
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const DIST = resolve(ROOT, "dist-web");
export const STAMP = resolve(ROOT, "data-cache", "pre-deploy-pass.json");

/** dist-web の中身の sha (道と中身。並びは名前順)。無ければ null */
export function distSha(dir = DIST) {
  const h = createHash("sha256");
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else { h.update(relative(dir, p).replace(/\\/g, "/") + "\0"); h.update(readFileSync(p)); }
    }
  };
  if (!existsSync(dir)) return null;
  walk(dir);
  return h.digest("hex");
}
export const headOf = () => { try { return execFileSync("git", ["-C", ROOT, "rev-parse", "HEAD"], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };

/** 1215-E-9: 送る置き場。server/web/wrangler.jsonc の assets.directory が ../../dist-web (門が見る dist-web) でなければその訳、合えば null。読めない時も訳 */
export function assetsDirWhy(file = resolve(ROOT, "server", "web", "wrangler.jsonc")) {
  let dir;
  try {
    // JSONC: 文字列の外のコメントと、閉じの前の余りのカンマを落として読む
    const bare = readFileSync(file, "utf8").replace(/"(?:[^"\\]|\\.)*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m) => (m[0] === '"' ? m : "")).replace(/,(\s*[}\]])/g, "$1");
    dir = JSON.parse(bare)?.assets?.directory;
  } catch (e) { return `server/web/wrangler.jsonc が読めない (${String(e?.message ?? e).slice(0, 80)})`; }
  if (typeof dir !== "string" || resolve(dirname(file), dir) !== DIST) return `server/web/wrangler.jsonc の assets.directory が ${JSON.stringify(dir ?? null)} (門が見るのは ../../dist-web だけ。送る置き場を替えない)`;
  return null;
}

/** 1215-E-15: dist-web が今の版の作りか。入口の塊 (version.txt の指す /assets/web-*.js) に package.json の version の字が無ければその訳、有れば null */
export function distVersionWhy(dir = DIST) {
  try {
    const version = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8")).version;
    const entry = readFileSync(join(dir, "version.txt"), "utf8").trim();
    if (!/^\/assets\/[\w.-]+\.js$/.test(entry)) return `dist-web/version.txt が入口の塊の道でない (${entry.slice(0, 60)})`;
    if (!readFileSync(join(dir, entry), "utf8").includes(`"${version}"`)) return `dist-web の入口の塊 (${entry}) に今の版 ${version} が無い = 前の版の作り (build:web をやり直す)`;
    return null;
  } catch (e) { return `dist-web の版が読めない (${String(e?.message ?? e).slice(0, 80)})`; }
}

/** 1215-E-15: dist-web が HEAD の commit より後に作った物か (index.html の時刻と HEAD の commit の時刻)。古ければその訳 */
export function distAgeWhy(dir = DIST) {
  try {
    const built = statSync(join(dir, "index.html")).mtimeMs;
    const ct = Number(execFileSync("git", ["-C", ROOT, "log", "-1", "--format=%ct", "HEAD"], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }).trim()) * 1000;
    if (!(ct > 0)) return "HEAD の commit の時刻が読めない";
    return built < ct ? `dist-web は HEAD の commit より前の作り (作り ${new Date(built + 9 * 3600e3).toISOString().slice(5, 16).replace("T", " ")} < commit ${new Date(ct + 9 * 3600e3).toISOString().slice(5, 16).replace("T", " ")}。build:web をやり直す)` : null;
  } catch (e) { return `dist-web の時刻が読めない (${String(e?.message ?? e).slice(0, 80)})`; }
}
