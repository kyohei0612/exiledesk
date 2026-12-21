// 足すのでなく直す (G-29 ③ と同じねらい、オーナー 11-23「間違ったコードやルールは削除してから修正したルールで書き直す」)。
// exiledesk-guard.cjs が commit の時に呼ぶ部品と、見張りで共通の式 (このファイルだけでは動かない)。
//   NUM: 設計図の番号の書き方 (guard・scripts/check-spec-tidy.mjs もここを読む)。GITP: git の前の全体の口
//   commitText: commit の文 (here-string・heredoc・-m・-F) を取り出す。設計図の見張り (check-spec-tidy の N) にも渡す
//   fixGaps (案 B): 直し (fix) の commit で、新しい部品 (ファイル・一番外の関数) やスイッチを足すだけで古い道を消していなければ、足した物の一覧を返す
const fs = require("fs");
const path = require("path");
const cp = require("child_process");
const gp = require(path.join(__dirname, "gitplain.cjs"));

// 12-21: A-xx (app.md、アプリ部長) も読む (AU が先なので AU-xx はそのまま)。12-11: AU-xx (audit.md)・P-xx (post.md) も読む (監査部長の知らせ、「書き足し: AU-11」が効かなかった)
const NUM = String.raw`(?:AU|[GYEMSURTDPA])-\d{2,3}[a-z]?\d*x?`;
const numRe = (flags = "") => new RegExp(String.raw`(?<![A-Za-z0-9])${NUM}`, flags);
// 1215-C-07: 文の番号のうち、設計図 (root の docs/spec/*.md。経緯の紙 history/ は見ない) に項目の行として在る物。項目の行の形は scripts/check-spec-tidy.mjs の DEF と同じ。
//   字面だけの番号 (どの紙にも無い番号) では「設計図が先」を満たさない。紙の置き場が読めない時は投げる (呼ぶ側が「落ちた」で止める)
function knownNums(root, text) {
  const nums = [...new Set(String(text).match(numRe("g")) || [])];
  if (!nums.length) return [];
  const dir = path.join(root, "docs", "spec"), defs = new Set();
  const DEF = new RegExp(String.raw`^[ \t]*(?:- \*\*|\| ?\*{0,2})(${NUM})(?![\w〜])`, "gm");
  for (const f of fs.readdirSync(dir)) if (f.endsWith(".md")) for (const m of fs.readFileSync(path.join(dir, f), "utf8").matchAll(DEF)) defs.add(m[1]);
  return nums.filter((n) => defs.has(n));
}
// git の前の全体の口を挟んだ git <sub> を読む。式はここ 1 つ (guard・holes が使う、12-15 総点検 1215-A2-04): git.exe・Git も、値つきの口 (-C・-c・--git-dir・--work-tree など) は = でも空白でも、ほかの口 (-P・--no-pager・--no-optional-locks など) は 1 語
const GITP = String.raw`\b[Gg][Ii][Tt](?:\.[Ee][Xx][Ee])?(?:\s+(?:(?:-[Cc]|--git-dir|--work-tree|--namespace|--super-prefix|--config-env|--attr-source)(?:=|\s+)(?:"[^"]+"|'[^']+'|\S+)|-(?![Cc]\s)[A-Za-z]\S*|--(?!(?:git-dir|work-tree|namespace|super-prefix|config-env|attr-source)[=\s])[A-Za-z][\w-]*(?:=\S*)?))*\s+`;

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
// 文の 1 行目が fix / hotfix で始まる = 不具合の直し。1215-C-06: 頭の fixup! / squash! / amend! は元の題を引き継ぐ前置きなので読み飛ばす (付ければ B を飛ばせた)
const isFix = (text) => /^(?:(?:fixup|squash|amend)!\s*)*(?:fix|hotfix)\b/i.test((String(text).split(/\r?\n/).map((s) => s.trim()).find(Boolean) || ""));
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

// 差分 (-U0) を読んで、ファイルごとの足した行・消した行にする (読みは部品 gitplain.cjs の parsePatch = 名前は ---/+++ の行で、1215-C-02)
function parseDiff(text, out) {
  for (const e of gp.parsePatch(text)) out.set(e.file.replace(/\\/g, "/"), { plus: e.plus, minus: e.minus });
}
// --name-status -z の並び (M⏎道⏎ / R100⏎前⏎後⏎)。-z なので名前に引用符が付かない。olds = 新しい名前 → 前の名前
function parseStatus(text, out, olds = new Map()) {
  const t = String(text).split("\0"), norm = (p) => p.replace(/\\/g, "/");
  for (let i = 0; i < t.length; i++) {
    const m = t[i].match(/^([ADMRC])\d*$/);
    if (!m) continue;
    const from = m[1] === "R" || m[1] === "C" ? t[++i] : "";
    const to = t[++i];
    if (!to) continue;
    out.set(norm(to), m[1]);
    if (from) olds.set(norm(to), norm(from));
  }
}

// root = commit する作業ツリー、pending = 同じコマンドの git add / commit -- で入れるパス、all = commit -a、amend = --amend
function fixGaps(root, { pending = [], all = false, amend = false } = {}) {
  // 1215-C-02: git が落ちた・時間切れ・出力があふれた時は空の差分にせず投げる (呼ぶ側 = commit の見張りが「落ちた」で止める。前は黙って通した)
  const env = gp.plainEnv();
  const git = (args) => cp.execFileSync("git", ["-C", root, ...args], { encoding: "utf8", windowsHide: true, timeout: 30000, maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"], env });
  const base = amend ? "HEAD~1" : "HEAD";
  const diffs = new Map(), status = new Map(), olds = new Map();
  // 設定と属性に左右されない口 (gitplain.cjs)。先に名前、次に見るコード (名前を変えた物は前の名前も) の中身だけ = 絵などの大きい物を字で出さない
  const read = (head, tail = []) => {
    const st = new Map();
    parseStatus(git(["diff", ...head, "--name-status", "-z", "-M", ...gp.FLAGS, ...tail]), st, olds);
    for (const [f, k] of st) status.set(f, k);
    const want = [...st.keys()].filter((f) => CODE(f) || CODE(olds.get(f) || "")).flatMap((f) => [f, olds.get(f)]).filter(Boolean).map((f) => `:(literal)${f}`);
    if (want.length) parseDiff(git(["diff", ...head, "-U0", ...gp.TEXT, "-M", "--", ...(want.join(" ").length < 20000 ? want : tail.slice(1))]), diffs);
  };
  read(all ? [base] : ["--cached", ...(amend ? [base] : [])]);
  for (const p of pending) {
    const rel = path.relative(root, path.resolve(root, p)).replace(/\\/g, "/");
    if (!rel || rel.startsWith("..")) continue;
    read([base], ["--", rel]);
    for (const f of git(["ls-files", "-z", "--others", "--exclude-standard", "--", rel]).split("\0").filter(Boolean)) {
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

module.exports = { NUM, numRe, knownNums, GITP, commitText, isFix, FIX_WORD, fixGaps, fixWhy, unreadWhy };
