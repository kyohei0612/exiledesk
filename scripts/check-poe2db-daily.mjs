#!/usr/bin/env node
/**
 * check-poe2db-daily.mjs — poe2db の毎日の写し (Y-53b) の見張り。読むだけ。
 *
 * 台本 scripts/poe2db-daily.mjs の中身を読んで、設計図 Y-53b から外れていないかを見る:
 *   ① 写しを残す日付の数の既定が 3
 *   ② 外へ読みに行くのはうちの /boot.json だけ (poe2scout・poe.ninja・公式トレードの口が無い、Y-52・Y-42b)
 *   ③ D1・KV・Discord に書かない (wrangler・webhook の字が無い)
 *   ④ 日報に載せる 1 行を progress/poe2db-daily-last.json に書く
 *   ⑥ (Y-53b) 予定のタスクの SKILL.md に段 0 (poe2db-daily.mjs を裏で回す) があり、Windows のタスクスケジューラに exiledesk-poe2db-daily が残っていない (二重に取らない)
 *   ⑤ (Y-53c) 9:00 の予定のタスクの SKILL.md に、差の照らしと直しの段 B2 の要 (照らし済みの見分け・60 分・量の上限・push しない) が残っている
 * 手元の progress/poe2db-daily-last.json が 48 時間より古い時は知らせるだけ (止めない。PC が点いていない日がある)。
 * 落ちた所があれば exit 1。
 */
import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { homedir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(resolve(ROOT, "scripts/poe2db-daily.mjs"), "utf8");
const bad = [];

// ① 残す日付の数 (Y-53b)
if (!/argOf\("keep",\s*"3"\)/.test(src)) bad.push("① 写しを残す日付の数の既定が 3 でない (Y-53b)");
// ② 外へ読む口 (Y-53b・Y-52)
const urls = [...src.matchAll(/https?:\/\/[^\s"'`)]+/g)].map((m) => m[0]);
const outside = urls.filter((u) => /poe2scout|poe\.ninja|pathofexile\.com\/api/.test(u));
if (outside.length) bad.push(`② 外の API の口がある: ${outside.join(" ")} (Y-52・Y-42b)`);
// ③ 書かない先 (Y-53b)
if (/wrangler|webhook|discord\.com\/api/i.test(src.replace(/^\s*(\*|\/\/).*$/gm, ""))) bad.push("③ wrangler・webhook・Discord への口がある (Y-53b は D1・KV・Discord に書かない)");
// ④ 日報の 1 行 (Y-53b)
if (!src.includes("poe2db-daily-last.json")) bad.push("④ progress/poe2db-daily-last.json を書いていない (Y-53b)");

// ⑤ 毎朝の照らしと直し (Y-53c): 9:00 の予定のタスクの SKILL.md (git の外、~/.claude/scheduled-tasks) に段 B2 の要が残っているか。
//    無い PC (予定のタスクが入っていない) は知らせるだけ。
const skill = resolve(homedir(), ".claude/scheduled-tasks/scheduled-task/SKILL.md");
if (existsSync(skill)) {
  const s = readFileSync(skill, "utf8");
  const need = [
    ["段 B2", "段 B2 が無い"],
    ["Y-53c", "Y-53c の札が無い"],
    ["poe2db-crawl-<D>/", "照らし済みの見分け (紙の中の poe2db-crawl-<D>/) が無い"],
    ["60 分で打ち切る", "60 分の上限が無い"],
    ["直す物 3 つまで", "量の上限 (3 物・MOD 150・ベース 10 品) が無い"],
    ["push しない", "push しないの断りが無い"],
    ["## 段 0", "⑥ 段 0 (poe2db を取る) が無い (Y-53b)"],
    ["scripts/poe2db-daily.mjs", "⑥ 段 0 が poe2db-daily.mjs を回していない (Y-53b)"],
    ["段 B2 の 7 以外の git の commit", "してはいけない事に commit の例外の範囲が無い"],
  ];
  for (const [w, msg] of need) if (!s.includes(w)) bad.push(msg.startsWith("⑥") ? `${msg}` : `⑤ 予定のタスクの SKILL.md: ${msg} (Y-53c)`);
  // ⑥ 取りの二重: Windows のタスクスケジューラに前の登録が残っていないか (Windows だけ。読むだけ)
  if (process.platform === "win32") {
    const q = spawnSync("schtasks", ["/query", "/tn", "exiledesk-poe2db-daily"], { encoding: "utf8", windowsHide: true, timeout: 15000 });
    if (q.status === 0) bad.push("⑥ タスクスケジューラに exiledesk-poe2db-daily が残っている = 段 0 と二重に取る (Y-53b、schtasks /delete で消す)");
  }
} else {
  console.log("知らせ: 予定のタスク「毎朝の日報」(scheduled-task) の SKILL.md が無い (この PC では Y-53c の照らしは回らない)");
}

for (const b of bad) console.log(`× ${b}`);
const last = resolve(ROOT, "progress/poe2db-daily-last.json");
if (existsSync(last)) {
  try {
    const j = JSON.parse(readFileSync(last, "utf8"));
    const h = (Date.now() - Date.parse(j.finishedAt)) / 3600e3;
    console.log(`${h > 48 ? "知らせ: 48 時間より古い" : "○"} 最後の回 ${j.finishedLocal ?? j.date}: ${j.line ?? "(line 無し)"}`);
  } catch (e) {
    console.log(`知らせ: last.json が読めない (${String(e).slice(0, 80)})`);
  }
} else {
  console.log("知らせ: progress/poe2db-daily-last.json がまだ無い (この PC では回っていない)");
}
if (!bad.length) console.log("○ poe2db-daily の台本は Y-53b のまま・予定のタスクの段 B2 は Y-53c のまま");
process.exit(bad.length ? 1 : 0);
