#!/usr/bin/env node
/**
 * admin/release-log.mjs — 出しの記録を書く口 1 本 (設計図 system.md Y-117・release.md R-09)。出す係 (最終チェック長) は run.log を手で書かずこれを呼ぶ。
 *   形 (行・ファイルの名前・始まりと済みの文) は release-format.mjs 1 か所から取り、管理画面の出しの帯 (release.mjs) が同じ所で読む。
 *   12-11 の失敗: 0.1.902 で行の頭に日付を付けて帯が全部落とした・deploy の出力を run.log に混ぜた。
 *
 *   node scripts/admin/release-log.mjs <版> "<中身>"        … run.log に「HH:MM 中身」を 1 行 (時刻は台本が付ける。頭の日付・時刻は落とす)
 *   node scripts/admin/release-log.mjs <版> deploy [訳]     … 「HH:MM deploy:web 開始 (訳)」→ pnpm deploy:web を回し、出力は release-<版>-deploy[n].txt へ (回すごとに n)
 *                                                             → 「HH:MM deploy:web 済み rc=0」か「HH:MM 止まり: deploy:web rc=n <止めの行>」。終わりの番号は deploy:web の物
 *   node scripts/admin/release-log.mjs <版> done <commit> [中身] … 「HH:MM 済み: 版確認・push (<commit>、中身)」(帯が緑の「出し済み」に替わる)
 *   node scripts/admin/release-log.mjs <版> tidy [中身]       … 後片付け (R-03 ②) の最後に「HH:MM 後片付け 済み (印を消した・中身)」(帯の後片付けの段が済みに。
 *                                                             出しの印が残っていれば書かずに止める = 印を先に消す。12-26 1.0.51 で書かずに終わり帯が 87% のまま)
 *   node scripts/admin/release-log.mjs <版> path          … 置き場 (run.log のパス) を出すだけ
 * 置き場は本体の repo の progress/ (作業場 worktree から回しても本体へ書く。帯は本体の progress/ を読む)。deploy:web は今の場所で回す。
 */
import { spawn, execFileSync } from "node:child_process";
import { appendFileSync, createWriteStream, existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { markPath, markWhy } from "../_marks.mjs";
import { DEPLOY_NAME_RE, DONE_RE, LINES, RUN_LINE_RE, TIDY_DONE_RE, VER_RE, WEB_OK_RE, WEB_START_RE, deployName, hmNow, runLogName } from "./release-format.mjs";

const [ver, cmd, ...rest] = process.argv.slice(2);
const die = (s) => { console.error(`[出しの記録] ${s}`); process.exit(2); };
if (!ver || !VER_RE.test(ver)) die(`版は 0.1.904 の形で (今: ${ver ?? "無し"})。使い方は台本の頭`);
if (!cmd) die("中身が無い");

/** 本体の repo の progress/ (worktree の中からでも本体) */
function realProgress() {
  try {
    const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8", windowsHide: true }).trim();
    return join(dirname(common), "progress");
  } catch { return resolve("progress"); }
}
const DIR = process.env.EXILEDESK_RELEASE_REPO || realProgress();
mkdirSync(DIR, { recursive: true });
const RUN = join(DIR, runLogName(ver));

/** 1 行足す。読む正規表現に合わない形は書かない */
function write(text, check) {
  const body = String(text).replace(/\r?\n[\s\S]*$/, "").replace(/^(?:\d{1,2}-\d{1,2}\s+)?\d{1,2}:\d{2}(?::\d{2})?\s+/, "").trim();
  if (!body) die("中身が空");
  if (String(text).includes("\n")) console.error("[出しの記録] 2 行目から後は落とした (deploy の出力は deploy で release-<版>-deploy*.txt へ)");
  const line = `${hmNow()} ${body}`;
  const m = RUN_LINE_RE.exec(line);
  if (!m || m[3] !== body || (check && !check.test(body))) die(`帯が読めない形になる: ${line}`);
  appendFileSync(RUN, `${line}\n`);
  console.log(`[出しの記録] ${RUN} ← ${line}`);
}

if (cmd === "path") { console.log(RUN); process.exit(0); }

if (cmd === "done") {
  const [commit, ...more] = rest;
  if (!commit || !/^[0-9a-f]{7,40}$/.test(commit)) die("done には push した commit (7 桁から) を");
  write(LINES.done(commit, more.join(" ")), DONE_RE);
  process.exit(0);
}

if (cmd === "tidy") {
  // 後片付けの最後の 1 行。出しの印 (G-38) が残っている間は書かない (帯は印が外れるまで「出し済み・印が残っている」を出す)。確かめ用に置き場を替えた時は見ない
  const fake = resolve(DIR).toLowerCase() !== resolve(realProgress()).toLowerCase();
  if (!fake && existsSync(markPath("release"))) die(`出しの印が残っている (${markPath("release")})。印を消してから tidy を書く (R-03 ②)`);
  write(LINES.tidy(rest.join(" ")), TIDY_DONE_RE);
  process.exit(0);
}

if (cmd === "deploy") {
  // 12-15 総点検 1215-F-1: EXILEDESK_RELEASE_DEPLOY_CMD は確かめ用 (本物の deploy を回さずに書き方だけ試す)。記録の置き場を EXILEDESK_RELEASE_REPO で
  // 本体の progress/ の外に替えた時だけ受ける (本物の run.log に「deploy:web 済み」を書く道にしない)。本物の出しは出しの印が先 (G-38。無ければ回す前に止める)
  const fakeCmd = process.env.EXILEDESK_RELEASE_DEPLOY_CMD || "";
  if (fakeCmd && resolve(DIR).toLowerCase() === resolve(realProgress()).toLowerCase()) die("EXILEDESK_RELEASE_DEPLOY_CMD は確かめ用。記録の置き場 EXILEDESK_RELEASE_REPO を本体の progress/ の外にして一緒に付ける");
  if (!fakeCmd) { const why = markWhy("release"); if (why) die(`出しの印が使えない (${why})。deploy:web はオーナーの「出して」の後にブラックが置く印が要る (G-38)`); }
  const re = DEPLOY_NAME_RE(ver);
  const n = readdirSync(DIR).filter((f) => re.test(f)).length + 1;
  const out = join(DIR, deployName(ver, n));
  write(LINES.webStart([rest.join(" "), n > 1 ? `${n} 回目` : ""].filter(Boolean).join("・")), WEB_START_RE);
  const file = createWriteStream(out);
  console.log(`[出しの記録] deploy:web の出力 → ${out}`);
  let tail = "";
  const child = spawn(fakeCmd || "pnpm deploy:web", [], { shell: true, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  for (const s of [child.stdout, child.stderr]) s.on("data", (b) => { file.write(b); process.stdout.write(b); tail = (tail + b.toString()).slice(-20000); });
  child.on("close", (rc) => file.end(() => {
    // 出力を書き切ってから run.log に終わりの行
    if (rc === 0) write(LINES.webOk(), WEB_OK_RE);
    else {
      // eslint-disable-next-line no-control-regex
      const why = [...tail.replace(/\x1b\[[0-9;]*m/g, "").matchAll(/^.*(止めました|止め \d|落ちた|×).*$/gm)].at(-1)?.[0]?.trim().slice(0, 160) ?? "";
      write(LINES.webStop(rc ?? 1, why));
    }
    process.exit(rc ?? 1);
  }));
} else {
  if (!existsSync(RUN)) console.log(`[出しの記録] 新しく作る: ${RUN}`);
  write([cmd, ...rest].join(" "));
}
