#!/usr/bin/env node
/**
 * req-done.mjs — ブラックが要望を「済み」にして管理画面へ反映する口 (Y-120。手元の印だけで本番へは書かない = 印は要らない)
 *   node scripts/req-done.mjs <id> [<id> …] [--off] [--why "<一言>"]
 *   - 直しが済んだ・返事が要らないと決めた要望を済みに (返事を置いた物も、まだ返事なしの物も同じ)。--off で済みから外す
 *   - 返事を置いて済みにする時は reply-put.mjs の --done (置いて済みまで 1 本)
 *   書く所は本体の checkout の data-cache/admin/done.json・open.json と記録 log.jsonl (kind done、管理画面の記録から戻せる)。
 *   worktree から回しても本体の置き場に書く (EXILEDESK_ADMIN_DIR が無ければ git の共通の置き場の親を使う)。
 */
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ID_RE = /^[A-Za-z0-9-]{4,16}$/;
if (!process.env.EXILEDESK_ADMIN_DIR) { // worktree でも本体の data-cache/admin へ (管理画面が読む所)
  const here = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const g = spawnSync("git", ["-C", here, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8", windowsHide: true });
  if (g.status === 0) process.env.EXILEDESK_ADMIN_DIR = join(dirname(g.stdout.trim()), "data-cache", "admin");
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2);
  const off = args.includes("--off");
  const wi = args.indexOf("--why");
  const why = wi >= 0 ? String(args[wi + 1] ?? "").slice(0, 80) : "";
  const ids = args.filter((a, i) => !a.startsWith("--") && !(wi >= 0 && i === wi + 1));
  const bad = ids.filter((id) => !ID_RE.test(id));
  if (!ids.length || bad.length) {
    console.error(`止まった: 要望の id を 1 つ以上 (形が違う: ${bad.join(", ") || "なし"})。使い方: node scripts/req-done.mjs <id> … [--off] [--why "<一言>"]`);
    process.exit(1);
  }
  const { setDone } = await import("./admin/req-state.mjs");
  const { ADMIN_DIR } = await import("./admin/log.mjs");
  const what = `ブラックが要望 ${ids.length} 件を${off ? "済みから外す" : "済みに"}${why ? ` (${why})` : ""}`;
  const logId = setDone(ids, !off, "script", what);
  console.log(`済み: ${what} → ${ADMIN_DIR} (記録 ${logId}。管理画面は 10 秒の見張りで拾う)`);
}
