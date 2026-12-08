/**
 * admin/release-copy.mjs — 出しが止まった時に帯の「コピー」で渡す 1 まとまりの文 (設計図 system.md Y-117)。
 *   オーナー 12-08「これエラー吐いたらコピーボタンあってここに貼ったら原因直して完了までいけるようにしたいな」
 *   Claude に貼れば原因を直して出しを最後まで進められる中身: 版・止まった段・WHY・run.log の最後の数行・
 *   deploy の出力の止まった所 (止めました・× の行・ELIFECYCLE など)・見張りの記録の × の行 (止まりの文が記録の置き場を指す時)・
 *   置き場のパス・頼みの 1 行。材料は手元のファイルだけ (本番の取り物 0、Y-101)。
 */
import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";

// eslint-disable-next-line no-control-regex
const plain = (s) => s.replace(/\x1b\[[0-9;]*m/g, "").replace(/\r/g, "");
const read = (p) => { try { return plain(readFileSync(p, "utf8")); } catch { return ""; } };
const cut = (s, n = 300) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** deploy の出力の止まった所: 止めの行 (止めました・止め n・ELIFECYCLE・error。「打ち止め n」は数えない) と最後の数行 */
function deployStop(text) {
  const L = text.split("\n").map((l) => l.trimEnd()).filter(Boolean);
  const STOP = /止めました|(?<!打ち)止め [1-9]|ELIFECYCLE|Command failed|error TS\d|✘ \[ERROR\]|^\s*(Error|TypeError|SyntaxError)\b|落ちた(?!\s*0)/;
  const hits = L.map((l, i) => (STOP.test(l) ? i : -1)).filter((i) => i >= 0);
  // 止めの行みな (最後の 10 本) と、最後の止めの行の 4 行前から (無ければ最後の 12 行)、最後の 3 行
  const from = hits.length ? Math.max(0, hits.at(-1) - 4) : Math.max(0, L.length - 12);
  const keep = new Set([...hits.slice(-10), ...L.map((_, i) => i).slice(from, hits.length ? hits.at(-1) + 1 : L.length)]);
  for (const i of [L.length - 3, L.length - 2, L.length - 1]) if (i >= 0) keep.add(i);
  return [...keep].sort((a, b) => a - b).map((i) => cut(L[i]));
}

/** 止まりの文が「(progress/xxx.log)」を指す時、その記録の止まった回の × の行 */
function guardCrosses(stopped, repoRoot) {
  const m = /\(((?:progress|data-cache)[\\/][^\s)]+\.log)\)/.exec(stopped ?? "");
  if (!m) return null;
  const p = isAbsolute(m[1]) ? m[1] : join(repoRoot, m[1]);
  if (!existsSync(p)) return { path: p, lines: [] };
  const L = read(p).split("\n");
  // 止まりの文の「HH:MM:SS … 済み: × n」の行 (無ければ最後の「済み: × 1 以上」の行)
  const stamp = /(\d\d:\d\d:\d\d) \[[^\]]+\] 済み: × [1-9]/.exec(stopped)?.[1];
  let end = -1;
  for (let i = L.length - 1; i >= 0; i--) if ((stamp ? L[i].startsWith(stamp) : true) && /済み: × [1-9]/.test(L[i])) { end = i; break; }
  if (end < 0) return { path: p, lines: [] };
  let start = 0;
  for (let i = end - 1; i >= 0; i--) if (/\] 始め/.test(L[i])) { start = i; break; }
  const lines = L.slice(start, end + 1).filter((l) => / × /.test(l) && !/×\s*0\b/.test(l) && !/済み: ×/.test(l)).map((l) => cut(l.trim(), 220));
  return { path: p, lines: lines.length > 30 ? [...lines.slice(0, 30), `… ほか ${lines.length - 30} 行 (記録の全文は上のパス)`] : lines };
}

/** 返り = 貼る文 (止まっていない時は null) */
export function releaseCopy({ ver, stopped, stageJa, runLines = [], runPath, mdPath, deployPath, deployText = "", board, tries = 0, dir, repoRoot = process.cwd() }) {
  if (!stopped) return null;
  deployText = plain(deployText);
  const out = [];
  out.push(`ExileDesk の本番の出し v${ver} が止まりました (管理画面の出しの帯からのコピー、Y-117)。`);
  out.push("ブラックとして原因を直して、出しを完了 (版の確認・済みの行・push) まで進めてください。決まりは docs/spec/release.md (R-06・R-08・R-10)・shared-ui.md (U-87・U-88)。出しの印は今のまま使う。");
  out.push("");
  out.push(`- 版: ${ver}`);
  out.push(`- 止まった段: ${stageJa ?? "—"}${tries > 1 ? ` (deploy:web ${tries} 回目)` : ""}`);
  out.push(`- WHY: ${stopped}`);
  if (board?.stuck && !/^なし/.test(board.stuck)) out.push(`- 板の詰まり: ${board.stuck}`);
  out.push("");
  out.push("## run.log の最後");
  for (const l of runLines.slice(-8)) out.push(`${l.hm} ${l.text}`);
  if (!runLines.length) out.push("(行なし)");
  if (deployText) {
    out.push("");
    out.push(`## deploy の出力の止まった所 (${deployPath ?? "—"})`);
    out.push(...deployStop(deployText));
  }
  // 見張りの × の行: 止まりの文か、deploy の出力の止めの行が記録の置き場を指す時
  const stopLine = [...deployText.matchAll(/^.*止めました.*\(progress[\\/][^\s)]+\.log\).*$/gm)].at(-1)?.[0] ?? "";
  const g = guardCrosses(/\(progress[\\/]/.test(stopped) ? stopped : stopLine, repoRoot);
  if (g) {
    out.push("");
    out.push(`## 見張りの記録の × の行 (${g.path})`);
    out.push(...(g.lines.length ? g.lines : ["(この回の × の行が見つからない。記録の全文を読む)"]));
  }
  out.push("");
  out.push("## 置き場");
  out.push(`- 進みの板: ${mdPath ?? "—"}`);
  out.push(`- run.log: ${runPath ?? "—"}`);
  if (deployPath) out.push(`- deploy の出力: ${deployPath}`);
  if (dir) out.push(`- 置き場: ${dir}`);
  return out.join("\n");
}
