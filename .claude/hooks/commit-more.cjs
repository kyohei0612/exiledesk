// commit の時の見張りの部品 (guard が 500 行を超えないよう分けた、フック係 11-23)。作業場 (root) の台本を回す。台本の無い古い作業場は見ない。
//   G-56 古いスイッチ: スイッチの表 (release-flags-list.ts の FLAGS) に新しい名前を足す commit で scripts/check-flag-age.mjs --gate
const fs = require("fs");
const path = require("path");
const { execFileSync, spawnSync } = require("child_process");

/** G-56: スイッチの表に新しい名前を足したか (比べ元は HEAD、--amend は HEAD~1、commit -a でなければ index の中身) */
function addedFlags(root, list, { all, amend, pending = [] }) {
  const F = "src/web/release-flags-list.ts";
  if (!list.some((f) => f.replace(/\\/g, "/").endsWith(F))) return [];
  const git = (...a) => { try { return execFileSync("git", ["-C", root, ...a], { encoding: "utf8", windowsHide: true, timeout: 5000, stdio: ["ignore", "pipe", "ignore"] }); } catch { return null; } };
  const keys = (t) => new Set([...String(t || "").matchAll(/^\s{2}([A-Za-z][A-Za-z0-9_]*)\s*:/gm)].map((m) => m[1]));
  const before = keys(git("show", `${amend ? "HEAD~1" : "HEAD"}:${F}`));
  // commit -a と、同じコマンドの git add・commit -- で入れる時は作業中のファイル (まだ index に無い)
  const wt = all || pending.some((p) => p.replace(/\\/g, "/").endsWith(F));
  let now = wt ? null : git("show", `:${F}`);
  if (now === null) { try { now = fs.readFileSync(path.join(root, F), "utf8"); } catch { now = ""; } }
  return [...keys(now)].filter((k) => !before.has(k));
}
function flagAgeBreaks(root, list, opts) {
  const added = addedFlags(root, list, opts);
  if (!added.length) return [];
  const sc = path.join(root, "scripts", "check-flag-age.mjs");
  if (!fs.existsSync(sc)) return [];
  const r = spawnSync(process.execPath, [sc, "--gate"], { cwd: root, encoding: "utf8", windowsHide: true, timeout: 30000 });
  if (r.status === 0) return [];
  const out = String(r.stdout || "").split(/\r?\n/).filter(Boolean);
  return [`新しいスイッチ ${added.slice(0, 3).join("・")} を足すなら、本番入りから何版も経ったスイッチの古い道も消す`, ...(out.length ? out : [`回らなかった (終わりの値 ${r.status})`])];
}

module.exports = { flagAgeBreaks };
