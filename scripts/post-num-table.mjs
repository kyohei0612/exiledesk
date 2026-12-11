// post-num-table.mjs — 紙 docs/spec/post.md の ⑧ 数の表を、live の受け口の表 server/live/src/gates.ts の LIMITS (rule が P-xx の行) から作る (12-05 記事編集長。オーナー 12-05「これも開発に当たって機械的に管理するからその実装で」)。
//   正は gates.ts の数。紙の ⑧ の印の間は手で書き換えない (engine-num-table.mjs と同じ形)。
//   N1 紙の ⑧ が表から作った物と違う → 止める (gates.ts を直したら --write で作り直す)
//   N2 決まりの行 (③ の P-37・P-40・P-41) の文が gates.ts の数を書いていない (数を変えたのに文が古い) → 止める
//   N3 gates.ts に P-xx の数の行が増えたのに、この台本に言い方 (SAY) が無い → 止める (文と突き合わせない数を作らない)
// 使い方: node scripts/post-num-table.mjs [--root <dir>] [--write] [--check]
//   何も付けなければ数えだけ。--write = 紙の ⑧ を作り直す (N2・N3 があれば書かずに 1)。--check = N1〜N3 (止める行は「[表 post]」、あれば exit 1)
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const ROOT = argv.includes("--root") ? path.resolve(argv[argv.indexOf("--root") + 1]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAPER = "docs/spec/post.md";
const GATES = "server/live/src/gates.ts";
export const BEGIN = "<!-- 人の記事の数の表 から作る (node scripts/post-num-table.mjs --write)。手で書き換えない。正は server/live/src/gates.ts の LIMITS -->";
export const END = "<!-- ここまで 人の記事の数の表 -->";
const HEAD = "## ⑧ 数の表 (gates.ts から作る)";

const n = (v) => v.toLocaleString("en-US");
/** 数の名前 → [決まりの行, その行の文に要る言い方] の列。gates.ts の値から言い方を作るので、値を変えて文が古いと N2 で止まる */
const SAY = {
  postPerMinute: (v) => [["P-40", `1 分 ${v} 回`]],
  postNewPerHour: (v) => [["P-40", `1 時間 ${v} 本`]],
  postOpenMax: (v) => [["P-40", `${v} 本まで`]],
  postSaveGapMs: (v) => [["P-40", `${v / 1000} 秒に 1 回`], ["P-40", `${v / 1000} 秒たって`]],
  postSubmitGapMs: (v) => [["P-40", `前の投稿から ${v / 1000} 秒たって`]],
  postMaxBody: (v) => [["P-40", `${v / 1024}KB`]],
  postTitleWidth: (v) => [["P-37", `全角 ${v / 2} 字 (半角 ${v})`]],
  postMinChars: (v) => [["P-37", `${n(v)} 字以上`]],
  postMaxChars: (v) => [["P-37", `${n(v)} 字まで`]],
  postMaxLinks: (v) => [["P-37", `リンクが ${v} 本まで`]],
  postLinks: (v) => [["P-28", `別に 1 記事 ${v} 本まで`], ["P-37", `別に ${v} 本まで`]],
  postImagesPerPost: (v) => [["P-41", `1 記事 ${v} 枚`], ["P-37", `画像が ${v} 枚まで`]],
  postImagesPerDay: (v) => [["P-41", `24 時間 ${v} 枚`]],
  postImageMaxBytes: (v) => [["P-41", `${n(v)} バイト`]],
  postOgMaxBytes: (v) => [["P-98", `${n(v)} バイト`]],
  postImagesTotalBytes: (v) => [["P-41", `${v / 1e6} MB`]],
  // いいね・コメント (H、12-06)
  likePerMinute: (v) => [["P-76", `1 IP 1 分 ${v} 回`]],
  likePerDay: (v) => [["P-76", `1 端末 1 日 ${v} 回`]],
  commentGapMs: (v) => [["P-76", `1 名前 ${v / 60e3} 分 1 回`]],
  commentPerDay: (v) => [["P-76", `1 日 ${v} 回`]],
  commentPerHourIp: (v) => [["P-76", `1 IP 1 時間 ${v} 回`]],
  commentPerPost: (v) => [["P-76", `1 記事 ${v} 件まで`]],
  commentMaxChars: (v) => [["P-73", `1〜${v} 字`]],
  commentMaxBreaks: (v) => [["P-73", `改行は ${v} つまで`]],
  commentMaxUrls: (v) => [["P-73", `URL は ${v} つまで`]],
  commentRepeatMs: (v) => [["P-73", `${v / 60e3} 分以内の繰り返し`]],
};

const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

/** gates.ts は TS なので typescript で JS にしてから読む (import の無いデータだけのファイル、gates-table.mjs と同じ読み方) */
async function loadLimits() {
  const ts = createRequire(path.join(ROOT, "package.json"))("typescript");
  const js = ts.transpileModule(read(GATES), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = await import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
  return Object.entries(mod.LIMITS).filter(([, x]) => /^P-\d+/.test(String(x.rule || "")));
}

/** 紙の決まりの行の文: `- **P-xx …` の行から、次の箇条・見出し・空行の手前まで (P-37 の下の訳の表も入る) */
function rowText(lines, id) {
  const i = lines.findIndex((l) => l.startsWith(`- **${id} `));
  if (i < 0) return null;
  let j = i + 1;
  while (j < lines.length && lines[j].trim() && !/^(- \*\*|#)/.test(lines[j])) j++;
  return lines.slice(i, j).join("\n");
}

const esc = (s) => String(s).replace(/\|/g, "\\|");
function section(rows) {
  return [
    BEGIN, "",
    "| 数の名前 (gates.ts) | 値 | 決まり | 何の数 |", "|---|---|---|---|",
    ...rows.map(([k, x]) => `| \`${k}\` | ${n(x.v)} ${x.unit} | ${x.rule} | ${esc(x.what)} |`),
    "", END,
  ].join("\n");
}

const limits = await loadLimits();
const text = read(PAPER), lines = text.split(/\r?\n/);
const stop = [];
for (const [k, x] of limits) {
  if (!SAY[k]) { stop.push(`[表 post] N3 gates.ts の ${k} (${x.rule}) の言い方がこの台本の SAY に無い。post.md の ${x.rule} の文に数を書き、SAY に 1 行足す`); continue; }
  for (const [rule, say] of SAY[k](x.v)) {
    const t = rowText(lines, rule);
    if (t === null) stop.push(`[表 post] N2 紙に ${rule} の行が無い (gates.ts の ${k} の決まり)`);
    else if (!t.includes(say)) stop.push(`[表 post] N2 ${rule} の文に「${say}」が無い (gates.ts の ${k} = ${n(x.v)} ${x.unit})。文を今の数に直す`);
  }
}
const want = section(limits);
const a = text.indexOf(BEGIN), b = text.indexOf(END);
const now = a >= 0 && b > a ? text.slice(a, b + END.length) : null;

if (argv.includes("--write")) {
  if (stop.length) { for (const l of stop) console.log(l); process.exit(1); }
  const nl = text.includes("\r\n") ? "\r\n" : "\n";
  const body = want.replace(/\n/g, nl);
  const next = now !== null ? text.replace(now, body) : `${text.replace(/\s*$/, "")}${nl}${nl}${HEAD}${nl}${nl}${body}${nl}`;
  if (next !== text) writeFileSync(path.join(ROOT, PAPER), next);
  console.log(next !== text ? `post.md の ⑧ を書き直した (${limits.length} 行)` : `post.md の ⑧ は今のまま (${limits.length} 行)`);
} else if (argv.includes("--check")) {
  if (now === null) stop.push(`[表 post] N1 post.md に ⑧ 数の表の印が無い (node scripts/post-num-table.mjs --write)`);
  else if (now.replace(/\r\n/g, "\n") !== want) stop.push(`[表 post] N1 post.md の ⑧ 数の表が gates.ts と違う (gates.ts を直したら node scripts/post-num-table.mjs --write。紙を手で直さない)`);
  for (const l of stop) console.log(l);
  if (!stop.length) console.log(`表 post 落ち 0 (数 ${limits.length})`);
  process.exit(stop.length ? 1 : 0);
} else {
  console.log(JSON.stringify({ limits: limits.length, stop: stop.length, section: now === null ? "無し" : now.replace(/\r\n/g, "\n") === want ? "同じ" : "違う" }));
}
