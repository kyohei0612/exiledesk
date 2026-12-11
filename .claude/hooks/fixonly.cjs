// 足すのでなく直す (G-29 ③ と同じねらい、オーナー 11-23「間違ったコードやルールは削除してから修正したルールで書き直す」)。
// exiledesk-guard.cjs が commit の時に呼ぶ部品と、見張りで共通の式 (このファイルだけでは動かない)。
//   NUM: 設計図の番号の書き方 (guard・scripts/check-spec-tidy.mjs もここを読む)。GITP: git の前の全体の口
//   commitText: commit の文 (here-string・heredoc・-m・-F) を取り出す。設計図の見張り (check-spec-tidy の N) にも渡す
//   fixGaps (案 B): 直し (fix) の commit で、新しい部品 (ファイル・一番外の関数) やスイッチを足すだけで古い道を消していなければ、足した物の一覧を返す
const fs = require("fs");
const path = require("path");
const cp = require("child_process");

// 12-11: AU-xx (audit.md)・P-xx (post.md) も読む (監査部長の知らせ、「書き足し: AU-11」が効かなかった)
const NUM = String.raw`(?:AU|[GYEMSURTDP])-\d{2,3}[a-z]?\d*x?`;
const numRe = (flags = "") => new RegExp(String.raw`(?<![A-Za-z0-9])${NUM}`, flags);
// git の前の全体の口 (-C <場所>・-c k=v・--no-pager など) を挟んだ git <sub> を読む
const GITP = String.raw`\bgit(?:\s+(?:-C\s+(?:"[^"]+"|'[^']+'|\S+)|-c\s+\S+|--no-pager|-P|--git-dir(?:=|\s+)\S+|--work-tree(?:=|\s+)\S+))*\s+`;

// commit の文。commit の位置より後ろだけを見る (前の別の heredoc を取り違えない):
//   PowerShell の here-string (@'…'@・@"…"@) → heredoc → -m / --message (いくつでも、空行でつなぐ) → -F / --file の紙。
//   { text, unreadable } を返す。unreadable = -F - に流した・-m の中身が読めないなど、文があるのに取れなかった
function commitText(ecmd, root) {
  const at = ecmd.search(new RegExp(GITP + String.raw`commit\b`));
  if (at < 0) return { text: "", unreadable: false };
  const rest = ecmd.slice(at);
  const ps = rest.match(/@(['"])\r?\n([\s\S]*?)\r?\n\1@/);
  if (ps) return { text: ps[2], unreadable: false };
  const doc = rest.match(/<<-?\s*["']?(\w+)["']?[^\n]*\n([\s\S]*?)\n\1(?=\s|$|\))/);
  if (doc) return { text: doc[2], unreadable: false };
  // -m は -am のようにまとめた口でも読む
  const ms = [...rest.matchAll(/(?:^|\s)(?:-[a-zA-Z]*m|--message)(?:\s+|=)("(?:[^"\\]|\\.)*"|'[^']*'|[^\s;&|]+)/g)].map((m) => m[1].replace(/^(["'])([\s\S]*)\1$/, "$2"));
  const good = ms.filter((m) => !/^@["']?$|^\$\(/.test(m));
  if (good.length) return { text: good.join("\n\n"), unreadable: false };
  if (ms.length) return { text: "", unreadable: true };
  const f = (rest.match(/(?:^|\s)(?:-F|--file)(?:\s+|=)("[^"]+"|'[^']+'|[^\s;&|]+)/) || [])[1];
  if (f === "-") return { text: "", unreadable: true };
  if (f) try { return { text: fs.readFileSync(path.resolve(root, f.replace(/^["']|["']$/g, "")), "utf8"), unreadable: false }; } catch { return { text: "", unreadable: true }; }
  return { text: "", unreadable: false };
}
// 文の 1 行目が fix / hotfix で始まる = 不具合の直し
const isFix = (text) => /^(?:fix|hotfix)\b/i.test((String(text).split(/\r?\n/).map((s) => s.trim()).find(Boolean) || ""));
// 通す一言: 「消した古い道: …」か「古い道は無い: …」と、同じ行に設計図の番号
const FIX_WORD = new RegExp(String.raw`(?:消した古い道|古い道は無い)[:：][^\n]*?(?<![A-Za-z0-9])${NUM}`);

// 見るコード: src・server の .ts / .vue / .js (テストは除く)
const CODE = (f) => /^(src|server)\//.test(f) && /\.(ts|tsx|js|mjs|cjs|vue)$/.test(f) && !/(^|\/)(tests?|__tests__|__mocks__)\/|\.(test|spec)\.[a-z]+$/.test(f);
// 一番外 (字下げ 0) の関数: function f / const f = (…) => / const f = <T>(…) => / const f = function
const FN = /^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)|^(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*(?::[^=]*)?=\s*(?:async\s+)?(?:function\b|(?:<[^>]*>\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*(?::[^=]*?)?=>)/;
// スイッチ = release-flags-list.ts の 2 字下げの鍵と、一番外の大文字の切り替え (const X_MODE = true / false)
const FLAG_FILE = /(^|\/)src\/web\/release-flags-list\.ts$/;
const FLAG = /^ {2}([A-Za-z]\w*):/;
const TOGGLE = /^(?:export\s+)?(?:const|let)\s+([A-Z][A-Z0-9_]*)\s*(?::\s*boolean\s*)?=\s*(?:true|false)\b/;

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
  const pick = (re, k, only = () => true) => new Set(files.filter(only).flatMap((f) => (diffs.get(f)?.[k] || []).map((l) => { const m = l.match(re); return m && (m[1] || m[2]); }).filter(Boolean)));
  const plusFn = pick(FN, "plus"), minusFn = pick(FN, "minus");
  const plusFlag = new Set([...pick(FLAG, "plus", (f) => FLAG_FILE.test(f)), ...pick(TOGGLE, "plus")]);
  const minusFlag = new Set([...pick(FLAG, "minus", (f) => FLAG_FILE.test(f)), ...pick(TOGGLE, "minus")]);
  const added = [
    ...files.filter((f) => status.get(f) === "A").map((f) => `ファイル ${f}`),
    ...[...plusFn].filter((n) => !minusFn.has(n)).map((n) => `関数 ${n}`),
    ...[...plusFlag].filter((n) => !minusFlag.has(n)).map((n) => `スイッチ ${n}`),
  ];
  // 消した古い道がどこかに 1 つあれば通す (止めすぎを避ける。足した物と消した物の組までは見ない)
  const removed = files.some((f) => status.get(f) === "D") || [...minusFn].some((n) => !plusFn.has(n)) || [...minusFlag].some((n) => !plusFlag.has(n));
  return removed ? [] : added;
}
const fixWhy = (added) => `足すのでなく直す (案 B、G-29 ③ と同じねらい): 直し (fix) の commit で ${added.slice(0, 4).join("・")}${added.length > 4 ? " ほか" : ""} を足したが、古い道 (前の関数・ファイル・スイッチ) を消していない。間違った古い道は同じ commit で消してから書き直す。消した物が関数の中だけ・本当に古い道が無いなら、commit の文に「消した古い道: <何を消したか> (設計図の番号)」か「古い道は無い: <理由> (設計図の番号)」の 1 行を書く (例「古い道は無い: 新しい種類のお告げで前の扱いが無かった (E-33)」)`;
const unreadWhy = "commit の文を見張りが読めない (-F - に流した・-m の中身が $(…) など)。直し (fix) の commit は、文を -m \"…\"・heredoc (-F - <<'EOF')・PowerShell の here-string (-m @'…'@) のどれかで書く (案 B の一言を読むため)";

module.exports = { NUM, numRe, GITP, commitText, isFix, FIX_WORD, fixGaps, fixWhy, unreadWhy };
