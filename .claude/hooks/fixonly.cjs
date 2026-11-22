// 足すのでなく直す (G-29 ③ と同じねらい、オーナー 11-23「間違ったコードやルールは削除してから修正したルールで書き直す」)。
// exiledesk-guard.cjs が commit の時に呼ぶ部品 (このファイルだけでは動かない)。
//   commitText: commit の文 (heredoc・-m・-F) を取り出す。設計図の見張り (scripts/check-spec-tidy.mjs の N) にも渡す
//   fixGaps (案 B): 直し (fix) の commit で、新しい部品 (ファイル・一番外の関数) やスイッチを足すだけで古い道を消していなければ、足した物の一覧を返す
const fs = require("fs");
const path = require("path");
const cp = require("child_process");

// commit の文。heredoc の中身 → -m / --message (いくつでも、git と同じく空行でつなぐ) → -F / --file の中身。取れなければ ""
function commitText(ecmd, root) {
  const doc = ecmd.match(/<<-?\s*["']?(\w+)["']?[^\n]*\n([\s\S]*?)\n\1(?=\s|$|\))/);
  if (doc) return doc[2];
  const at = ecmd.search(/\bcommit\b/);
  const rest = at < 0 ? "" : ecmd.slice(at);
  const ms = [...rest.matchAll(/(?:^|\s)(?:-m|--message)(?:\s+|=)("(?:[^"\\]|\\.)*"|'[^']*'|[^\s;&|]+)/g)].map((m) => m[1].replace(/^(["'])([\s\S]*)\1$/, "$2"));
  if (ms.length) return ms.join("\n\n");
  const f = (rest.match(/(?:^|\s)(?:-F|--file)(?:\s+|=)("[^"]+"|'[^']+'|[^\s;&|]+)/) || [])[1];
  if (f && f !== "-") try { return fs.readFileSync(path.resolve(root, f.replace(/^["']|["']$/g, "")), "utf8"); } catch {}
  return "";
}
// 文の 1 行目が fix / hotfix で始まる = 不具合の直し
const isFix = (text) => /^(?:fix|hotfix)\b/i.test((String(text).split(/\r?\n/).map((s) => s.trim()).find(Boolean) || ""));
// 通す一言: 「消した古い道: …」か「古い道は無い: …」と、同じ行に設計図の番号
const FIX_WORD = /(?:消した古い道|古い道は無い)[:：][^\n]*?(?<![A-Za-z0-9])[GYEMSURTD]-\d{2,3}[a-z]?\d*/;

// 見るコード: src・server の .ts / .vue / .js (テストは除く)
const CODE = (f) => /^(src|server)\//.test(f) && /\.(ts|tsx|js|mjs|cjs|vue)$/.test(f) && !/(^|\/)(tests?|__tests__|__mocks__)\/|\.(test|spec)\.[a-z]+$/.test(f);
// 一番外 (字下げ 0) の関数: function f / const f = (…) => / const f = function
const FN = /^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)|^(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*(?::[^=]*)?=\s*(?:async\s+)?(?:function\b|(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*(?::[^=]*?)?=>)/;
// スイッチ = release-flags-list.ts の 2 字下げの鍵
const FLAG_FILE = /(^|\/)src\/web\/release-flags-list\.ts$/;
const FLAG = /^ {2}([A-Za-z]\w*):/;

// 差分 (-U0) を読んで、ファイルごとの足した行・消した行にする
function parseDiff(text, out) {
  let cur = null;
  for (const ln of String(text).split(/\r?\n/)) {
    const h = ln.match(/^diff --git a\/(.+?) b\/(.+)$/);
    if (h) { cur = h[2]; out.set(cur, { plus: [], minus: [] }); continue; }
    if (!cur || /^(\+\+\+|---) /.test(ln)) continue;
    if (ln.startsWith("+")) out.get(cur).plus.push(ln.slice(1));
    else if (ln.startsWith("-")) out.get(cur).minus.push(ln.slice(1));
  }
}
function parseStatus(text, out) {
  for (const ln of String(text).split(/\r?\n/)) {
    const m = ln.match(/^([ADMRC])\d*\t([^\t]+)(?:\t([^\t]+))?$/);
    if (m) out.set((m[3] || m[2]).replace(/\\/g, "/"), m[1]);
  }
}

// root = commit する作業ツリー、pending = 同じコマンドの git add / commit -- で入れるパス、all = commit -a、amend = --amend
function fixGaps(root, { pending = [], all = false, amend = false } = {}) {
  const git = (args) => { try { return cp.execFileSync("git", ["-C", root, ...args], { encoding: "utf8", windowsHide: true, timeout: 8000, maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } };
  const base = amend ? "HEAD~1" : "HEAD";
  const diffs = new Map(), status = new Map();
  const common = ["-U0", "--no-color", "--no-ext-diff", "-M"];
  if (all) { parseDiff(git(["diff", base, ...common]), diffs); parseStatus(git(["diff", base, "--name-status", "-M"]), status); }
  else { parseDiff(git(["diff", "--cached", ...common, ...(amend ? [base] : [])]), diffs); parseStatus(git(["diff", "--cached", "--name-status", "-M", ...(amend ? [base] : [])]), status); }
  for (const p of pending) {
    const rel = path.relative(root, path.resolve(root, p)).replace(/\\/g, "/");
    if (!rel || rel.startsWith("..")) continue;
    parseDiff(git(["diff", base, ...common, "--", rel]), diffs);
    parseStatus(git(["diff", base, "--name-status", "-M", "--", rel]), status);
    for (const f of git(["ls-files", "--others", "--exclude-standard", "--", rel]).split(/\r?\n/).filter(Boolean)) {
      status.set(f, "A");
      try { diffs.set(f, { plus: fs.readFileSync(path.join(root, f), "utf8").split(/\r?\n/), minus: [] }); } catch {}
    }
  }
  const files = [...new Set([...diffs.keys(), ...status.keys()])].filter(CODE);
  const names = (lines) => lines.map((l) => { const m = l.match(FN); return m && (m[1] || m[2]); }).filter(Boolean);
  const plusFn = new Set(files.flatMap((f) => names(diffs.get(f)?.plus || [])));
  const minusFn = new Set(files.flatMap((f) => names(diffs.get(f)?.minus || [])));
  const flagsOf = (k) => files.filter((f) => FLAG_FILE.test(f)).flatMap((f) => (diffs.get(f)?.[k] || []).map((l) => (l.match(FLAG) || [])[1]).filter(Boolean));
  const plusFlag = new Set(flagsOf("plus")), minusFlag = new Set(flagsOf("minus"));
  const added = [
    ...files.filter((f) => status.get(f) === "A").map((f) => `ファイル ${f}`),
    ...[...plusFn].filter((n) => !minusFn.has(n)).map((n) => `関数 ${n}`),
    ...[...plusFlag].filter((n) => !minusFlag.has(n)).map((n) => `スイッチ ${n}`),
  ];
  const removed = files.some((f) => status.get(f) === "D") || [...minusFn].some((n) => !plusFn.has(n)) || [...minusFlag].some((n) => !plusFlag.has(n));
  return removed ? [] : added;
}
const fixWhy = (added) => `足すのでなく直す (案 B、G-29 ③ と同じねらい): 直し (fix) の commit で ${added.slice(0, 4).join("・")}${added.length > 4 ? " ほか" : ""} を足したが、古い道 (前の関数・ファイル・スイッチ) を消していない。間違った古い道は同じ commit で消してから書き直す。消した物が関数の中だけ・本当に古い道が無いなら、commit の文に「消した古い道: <何を消したか> (設計図の番号)」か「古い道は無い: <理由> (設計図の番号)」の 1 行を書く (例「古い道は無い: 新しい種類のお告げで前の扱いが無かった (E-33)」)`;

module.exports = { commitText, isFix, FIX_WORD, fixGaps, fixWhy };
