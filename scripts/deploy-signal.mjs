// deploy-signal.mjs — 返事の合図だけの別サイト (server/signal、U-36・R-20・G-59) を置く。`pnpm deploy:signal`
// 置く前に server/signal/public が reply.txt と _headers (と止めるスイッチの maint.txt、Y-116) だけで、reply.txt が「返事 <頭 8 字,…>」の 1 行 (か空) かを見る。頭は英数 8 字 (要望の id と、クラフト箱の投稿の id = D-20d)。
// 違えば置かずに止める (本番のサイトの物が混ざらない)。--dry-run は形だけ見る。
import { readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "server", "signal", "public");
const files = readdirSync(dir).sort();
const want = ["_headers", "reply.txt"];
const allow = [...want, "maint.txt"]; // maint.txt = 止めるスイッチ (Y-116・D-104)、無くてよい
if (!want.every((f) => files.includes(f)) || files.some((f) => !allow.includes(f))) {
  console.error(`止めました: server/signal/public は ${want.join(" と ")} (と maint.txt) だけ (今は ${files.join(", ")})`);
  process.exit(1);
}
if (files.includes("maint.txt")) {
  // 1 行目「メンテ 0|1」、続けて「止める <シミュ,エミュ>」「札 <英数の id,…>」「再開 <HH:MM>」を 1 行ずつまで (Y-116)
  const m = readFileSync(join(dir, "maint.txt"), "utf8").trim().split(/\r?\n/).map((l) => l.trim());
  const rest = m.slice(1);
  const ok = /^メンテ\s*[01]$/.test(m[0] ?? "") && rest.length <= 3
    && rest.every((l) => /^止める\s+(シミュ|エミュ)(,(シミュ|エミュ))?$/.test(l) || /^札\s+[a-z0-9]{2,60}(,[a-z0-9]{2,60})*$/.test(l) || /^再開\s+([01]\d|2[0-3]):[0-5]\d$/.test(l))
    && new Set(rest.map((l) => l.split(/\s/)[0])).size === rest.length;
  if (!ok) { console.error("止めました: maint.txt は 1 行目「メンテ 0|1」、続けて「止める シミュ,エミュ」「札 <id,…>」「再開 18:00」を 1 行ずつまで (Y-116)"); process.exit(1); }
}
const lines = readFileSync(join(dir, "reply.txt"), "utf8").trim().split(/\r?\n/).filter(Boolean);
if (lines.length > 1 || (lines[0] && !/^返事\s+[0-9a-z]{8}(,[0-9a-z]{8})*$/i.test(lines[0].trim()))) {
  console.error("止めました: reply.txt は 1 行「返事 <要望・投稿の id の頭 8 字 (英数) をカンマで>」(合図なしは空)");
  process.exit(1);
}
const dry = process.argv.includes("--dry-run");
const args = ["--dir", join(root, "server", "live"), "exec", "wrangler", "deploy", "-c", join(root, "server", "signal", "wrangler.jsonc"), ...(dry ? ["--dry-run"] : [])];
const r = spawnSync("pnpm", args, { stdio: "inherit", shell: process.platform === "win32" });
process.exit(r.status ?? 1);
