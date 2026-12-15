// G-54 ⑥ 長い出力を止める (オーナー 11-29「重い順に出してくれ」「9万使ってるのもそもそも改善すべきでは」「おｋ 決まりに入れて」)。
// 1 手の出力は後の全部の手で読み直されるので、cat・sed・head / tail・git show / diff / log・Read・Grep の丸ごと出しを止める。
// 呼び手は exiledesk-guard.cjs (PreToolUse)。why(tool, tool_input, cwd) が止める訳の文を返す (通すなら "")
// 見方 (1215-B-11・1215-B-13): 引用の外で区切り (; && || & 改行、{ } ( ) は外す)、| の後ろに絞る段 (head・grep・wc など) があれば通す。
//   素通しの段 (cat・sort・awk 1・sed ''・grep ""・head -n 99999・tail -n +1) は絞りと数えない。git show / diff / log は実の出力の行数を測る。
//   字で追えない読み (node -p・python -c の readFileSync・open) は追わない
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const org = require(path.join(__dirname, "org-guard.cjs"));
const cr = require(path.join(__dirname, "cmd-read.cjs"));

const WHY = "⑥: 長い出力。行の幅を付けて (G-54 ⑥)";
const MAX = 200; // Bash / PowerShell の 1 回の出力の目安
const READ_MAX = 500; // Read の limit 無しで通す行数
const BIN = /\.(png|jpe?g|gif|webp|bmp|ico|pdf|ipynb|zip|gz|wasm|woff2?|ttf|mp[34]|wav|webm)$/i;

// ファイルの行数 (読めなければ null = 通す)。長い行の多い物 (設計図など) は 50 字を 1 行として数える
// = Bash は 1 万字、Read は 2 万 5 千字を超えると止まる
function lines(p) {
  const r = rawLines(p);
  return r == null ? null : Math.max(r.n, Math.ceil(r.c / 50));
}
function rawLines(p) {
  try {
    const st = fs.statSync(p);
    if (!st.isFile()) return null;
    if (st.size > 8 * 1024 * 1024) return { n: Infinity, c: Infinity };
    const s = fs.readFileSync(p, "utf8");
    let n = 0;
    for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) === 10) n++;
    return { n: s.length && !s.endsWith("\n") ? n + 1 : n, c: s.length };
  } catch { return null; }
}

// 同じコマンドの中で決めた変数 (Bash の R=…、PowerShell の $R = "…") を集める
function varsOf(cmd) {
  const v = {};
  for (const m of cmd.matchAll(/(?:^|[;&\s])([A-Za-z_]\w*)=("[^"]*"|'[^']*'|[^\s;&|]+)/g)) v[m[1]] = m[2].replace(/^["']|["']$/g, "");
  for (const m of cmd.matchAll(/\$([A-Za-z_]\w*)\s*=\s*("[^"]*"|'[^']*')/g)) v[m[1]] = m[2].slice(1, -1);
  return v;
}

// コマンドの中の道を実の道に (変数・~・/c/…・相手の場所)
function resolve(arg, vars, cwd) {
  let p = String(arg).replace(/^["']|["']$/g, "");
  p = p.replace(/\$\{?([A-Za-z_]\w*)\}?/g, (s, k) => (k in vars ? vars[k] : k === "HOME" ? os.homedir() : s));
  if (/[$*?`]/.test(p)) return null;
  p = p.replace(/^~(?=[\\/]|$)/, os.homedir()).replace(/^\/([A-Za-z])(\/|$)/, (s, d, t) => `${d.toUpperCase()}:${t || "/"}`);
  return path.resolve(cwd || process.cwd(), p);
}
// 道の全部の行数の和 (1 つでも読めなければ null)
function total(args, vars, cwd) {
  let n = 0;
  for (const a of args) {
    const p = resolve(a, vars, cwd);
    const c = p && lines(p);
    if (c == null) return null;
    n += c;
  }
  return n;
}

// 語に分ける (引用は 1 語。--format="%h %s" のように途中に引用のある語も 1 語)
const words = (s) => (s.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || []);
const isDir = (a, vars, cwd) => { try { const p = resolve(a, vars, cwd); return !!p && fs.statSync(p).isDirectory(); } catch { return false; } };
const unq = (a) => String(a).replace(/^["']|["']$/g, "");
const headOf = (w) => unq(w[0] || "").replace(/^.*[\\/]/, "").replace(/\.exe$/i, "");
// 向け先 (2>/dev/null・2>&1・< f) を外す。返り { w: 残りの語, input: `<` の先 }
function redirects(w) {
  const out = [], input = [];
  for (let i = 0; i < w.length; i++) {
    const a = w[i];
    if (/^\d*>{1,2}&\d$|^&>/.test(a)) continue;
    if (/^\d*>{1,2}$/.test(a)) { i++; continue; }
    if (/^\d*>{1,2}\S/.test(a)) continue;
    if (a === "<") { if (w[i + 1]) input.push(w[++i]); continue; }
    if (/^<[^<(]/.test(a)) { input.push(a.slice(1)); continue; }
    out.push(a);
  }
  return { w: out, input };
}
// 口でない語 (値を取る口の値は除く)
const plain = (w, valued) => { const out = []; for (let i = 0; i < w.length; i++) { if (/^-/.test(w[i])) { if (valued && valued.test(w[i])) i++; continue; } out.push(w[i]); } return out; };
const numOpt = (w, re) => { for (let i = 0; i < w.length; i++) { const m = w[i].match(re); if (m) return Number(m[1] != null && m[1] !== "" ? m[1] : unq(w[i + 1] || "")); } return null; };
// 全部の行に当たる模様 (grep "" ・ grep . ・ grep '^')
const ALL_PAT = /^(?:|\.|\^|\$|\.\*|\^\.\*\$?)$/;
const GREP = /^(?:grep|egrep|fgrep|rg|findstr|Select-String|sls)$/i;
const GREP_VAL = /^(?:-[efABCmdD]|--regexp|--file|--max-count|--include|--exclude|--exclude-dir|-g|--glob|-t|--type|-Pattern|-Path|-Context)$/;
// grep の模様と道
function grepParts(w) {
  const i = w.findIndex((a) => /^(?:-e|--regexp|-Pattern)$/.test(a));
  const p = plain(w.slice(1), GREP_VAL).map(unq);
  return i >= 0 ? { pat: unq(w[i + 1] || ""), files: p } : { pat: p[0], files: p.slice(1) };
}
const grepBounded = (w) => w.some((a) => /^(?:-[a-zA-Z]*[clLq][a-zA-Z]*|--count|--files-with-matches|--files-without-match|--quiet|-Quiet|-List)$/.test(a)) || (() => { const m = numOpt(w, /^(?:-m|--max-count)(?:=?(\d+))?$/); return m != null && m <= MAX; })();
// sed の台本の出す行数 (n = -n つき)。返り: 数 (行数)・"all" (全部)・"from:N" (N 行目から終わりまで)・null (絞っている・分からない)
function sedSpan(script, n) {
  const s = String(script || "").trim();
  if (!n) return /^\d+q$/.test(s) ? Number(s.slice(0, -1)) : /(?:^|[;}\s\d$/!])d\s*(?:;|}|$)/.test(s) ? null : "all";
  if (/^(?:1,\$|\$!)?p$/.test(s)) return "all";
  let width = 0, from = null, any = false;
  for (const m of s.matchAll(/(\d+)\s*,\s*(\d+|\$|\/(?:[^/\\]|\\.)*\/)\s*p/g)) {
    any = true;
    if (/^\d+$/.test(m[2])) width += Math.max(0, Number(m[2]) - Number(m[1]) + 1);
    else from = from == null ? Number(m[1]) : Math.min(from, Number(m[1]));
  }
  if (from != null) return `from:${from}`;
  return any ? width : null;
}
const sedScript = (w) => { const i = w.findIndex((a) => /^(?:-e|--expression)$/.test(a)); const p = plain(w.slice(1), /^(?:-e|-f|--expression|--file)$/).map(unq); return i >= 0 ? { script: unq(w[i + 1] || ""), files: p } : { script: p[0], files: p.slice(1) }; };
const AWK_ALL = /^(?:1|\{\s*print(?:\s+\$0)?\s*;?\s*\}|\/\/|\/\.\*\/|\/\^\/)$/;

// | の後ろの段が素通し (行を減らさない) か。分からない段 (node・python・自前の台本) は絞りと見る
function passThrough(stage) {
  const { w } = redirects(words(stage.trim().replace(/^[({]\s*/, "").replace(/\s*[)}]$/, "")));
  const h = headOf(w);
  if (/^(?:cat|tee|less|more|sort|uniq|tac|nl|tr|cut|column|fold|rev|expand|iconv|Out-String|Out-Host|Write-Output|Write-Host|Format-Table|Format-List|ft|fl|Sort-Object)$/i.test(h)) return !(h === "uniq" && w.some((a) => /^-[a-z]*[du]/.test(a)));
  if (h === "head" || h === "tail") {
    if (w.some((a) => /^-c|^--bytes/.test(a))) return false;
    const n = numOpt(w, /^(?:-n|--lines=?)(\+?\d+)?$/), short = (w.slice(1).find((a) => /^-\d+$/.test(a)) || "").slice(1);
    if (h === "tail" && w.some((a, i) => /^\+\d+$/.test(a) || (/^(?:-n|--lines)$/.test(a) && /^\+/.test(w[i + 1] || "")) || /^(?:-n|--lines=)\+/.test(a))) return true;
    return (short ? Number(short) : n != null && !Number.isNaN(n) ? n : 10) > MAX;
  }
  if (GREP.test(h)) return !grepBounded(w) && ALL_PAT.test(grepParts(w).pat == null ? "x" : grepParts(w).pat) && !w.some((a) => /^-[a-zA-Z]*v/.test(a));
  if (h === "sed") { if (w.some((a) => /^-[a-zA-Z]*i|^--in-place/.test(a))) return false; const sp = sedSpan(sedScript(w).script, w.some((a) => /^-[a-zA-Z]*n/.test(a))); return sp === "all" || (typeof sp === "string" && /^from:/.test(sp)) || (typeof sp === "number" && sp > MAX); }
  if (/^g?awk$/.test(h)) return AWK_ALL.test(unq(plain(w.slice(1), /^(?:-F|-v|-f)$/)[0] || ""));
  if (/^(?:Select-Object|select)$/i.test(h)) { const n = numOpt(w, /^-(?:First|Last)$/i); return n == null || n > MAX; }
  return false;
}

// 1215-R6-4: 後ろの段の cut -c<a>-<b> (-b も) は 1 行の字の数を切る。その幅を 1 行の字の上限として数えに入れる (幅の読めない形・終わりの無い a- は上限なし)
function cutWidth(stages) {
  let cap = Infinity;
  for (const st of stages) {
    const { w } = redirects(words(st.trim().replace(/^[({]\s*/, "").replace(/\s*[)}]$/, "")));
    if (headOf(w) !== "cut") continue;
    const i = w.findIndex((a) => /^-[cb]/.test(a) || /^--(?:characters|bytes)(?:=|$)/.test(a));
    if (i < 0) continue;
    const own = /^-[cb](.+)$/.exec(w[i]) || /^--\w+=(.*)$/.exec(w[i]), spec = unq(own ? own[1] : w[i + 1] || "");
    let sum = 0;
    for (const part of spec.split(",")) { const m = /^(\d*)-(\d+)$/.exec(part); if (m) sum += Math.max(0, Number(m[2]) - Number(m[1] || 1) + 1); else if (/^\d+$/.test(part)) sum += 1; else { sum = Infinity; break; } }
    cap = Math.min(cap, sum);
  }
  return cap;
}
// git の実の出力の行数 (50 字を 1 行)。測れない (口が分からない・git が落ちた) は null、あふれた・時間切れは Infinity
const REV = /^[\w./~^@{}:-]+$/;
function gitLines(base, sub, args, vars, opts, cap = Infinity) {
  const safe = [];
  let dd = false;
  for (const raw of args) {
    const a = unq(raw);
    if (dd) { const p = resolve(a, vars, base); if (!p) return null; safe.push(p); continue; }
    if (a === "--") { dd = true; safe.push(a); continue; }
    if (/^-/.test(a)) { if (!opts.test(a)) return null; safe.push(a); continue; }
    if (!REV.test(a) || /\$/.test(a)) return null;
    safe.push(a);
  }
  try {
    const out = execFileSync("git", ["-C", base, "--no-pager", sub, ...(sub === "cat-file" ? [] : ["--no-color"]), ...(sub === "log" || sub === "cat-file" ? [] : ["--no-ext-diff"]), ...safe], { encoding: "utf8", windowsHide: true, timeout: 4000, maxBuffer: 1 << 20, stdio: ["ignore", "pipe", "ignore"] });
    let n = 0, chars = 0, row = 0;
    for (let i = 0; i < out.length; i++) { if (out.charCodeAt(i) === 10) { n++; row = 0; } else if (row < cap) row++; else continue; chars++; }
    return Math.max(n, Math.ceil(chars / 50));
  } catch (e) { return e && (e.code === "ENOBUFS" || e.code === "ETIMEDOUT" || e.killed) ? Infinity : null; }
}
const DIFF_OPTS = /^(?:--cached|--staged|-w|-b|--ignore-all-space|--ignore-space-change|-U\d+|--unified=\d+|-W|--function-context|-M|-R|-a|--text|-p|-u|--patch|--stat|--format=.*|--pretty=.*|--oneline|-\d+|-n\d*|--max-count=\d+|--no-color|--color(?:=\w+)?|--no-renames|--diff-filter=.*|--minimal|--patience|--histogram|--no-prefix|--word-diff(?:=\w+)?|--color-words)$/;
const LOG_OPTS = /^(?:-\d+|-n\d*|--max-count=\d+|--oneline|--stat|--shortstat|--numstat|--name-only|--name-status|--summary|--graph|--all|--decorate(?:=\w+)?|--no-decorate|--format=.*|--pretty=.*|--since=.*|--until=.*|--after=.*|--before=.*|--author=.*|--grep=.*|--merges|--no-merges|--first-parent|--reverse|--follow|-p|-u|--patch|--date=.*|--abbrev-commit|-i|-E|-F|--diff-filter=.*|-M|-U\d+|--no-color|--raw|--compact-summary)$/;
const NO_PATCH = /^(?:--stat|--shortstat|--numstat|--name-only|--name-status|--summary|--dirstat|--quiet|--no-patch|--check|-s|--compact-summary|--raw)$/;
const PATCH = /^(?:-p|-u|--patch|--patch-with-stat|--patch-with-raw|-U\d*|--unified(?:=\d+)?|-W|--function-context)$/;

// 1 つの区切り (パイプの頭の段) を見る
function stageWhy(stage, vars, cwd, ps, cap = Infinity) {
  let s = stage.trim().replace(/^[({]\s*/, "").replace(/\s*[)}]$/, "");
  // cmd /c type f は type f と同じ
  const viaCmd = /^cmd(?:\.exe)?\s+\/c\s+/i.test(s);
  if (viaCmd) s = unq(s.replace(/^cmd(?:\.exe)?\s+\/c\s+/i, "").trim());
  const { w, input } = redirects(words(s));
  const head = headOf(w);
  const rest = w.slice(1);
  const over = (n, what) => (n != null && n > MAX ? `${WHY}: ${what} が約 ${n === Infinity ? "数えきれない" : n} 行分 (50 字で 1 行)。| head・sed -n a,b・Read の limit で要る所だけ` : "");

  // cat <ファイル> (heredoc・stdin は通す。200 行以下は通す)。less・more・nl・tac、cmd /c type、PowerShell の type も同じ
  const isGc = /^(Get-Content|gc)$/i.test(head) || (/^type$/i.test(head) && (ps || viaCmd));
  if (/^(cat|less|more|nl|tac|bat)$/i.test(head) || (isGc && (ps !== false || viaCmd))) {
    if (/<</.test(s)) return "";
    if (isGc && /\s-(TotalCount|Head|Tail|First|Last)\b/i.test(s)) return "";
    const files = plain(rest, isGc ? /^-(?:Path|LiteralPath|Encoding)$/i : null).concat(input);
    if (!files.length) return "";
    return over(total(files, vars, cwd), head);
  }
  // head -n N <ファイル>・tail -n N / +K <ファイル> (N が 200 を超え、ファイルもそれだけある時)
  if (head === "head" || head === "tail") {
    if (rest.some((a) => /^-c|^--bytes|^-f$|^--follow/.test(a))) return "";
    const files = plain(rest, /^(?:-n|--lines)$/).filter((a) => !/^\+\d+$/.test(a)).concat(input);
    if (!files.length) return "";
    const all = total(files, vars, cwd);
    if (all == null) return "";
    const plus = (s.match(/(?:-n\s*|--lines[=\s]\s*|\s)\+(\d+)/) || [])[1];
    const short = (rest.find((a) => /^-\d+$/.test(a)) || "").slice(1), n = numOpt(rest, /^(?:-n|--lines=?)(\d+)?$/);
    const cnt = short ? Number(short) : n != null && !Number.isNaN(n) ? n : 10;
    const want = head === "tail" && plus ? all - Number(plus) + 1 : cnt < 0 ? all + cnt : Math.min(all, cnt);
    return over(want, `${head} の幅`);
  }
  // grep "" <ファイル>・rg "" <置き場> (全部の行に当たる模様)
  if (GREP.test(head) && !grepBounded(w) && !w.some((a) => /^-[a-zA-Z]*v/.test(a))) {
    const g = grepParts(w);
    if (g.pat != null && ALL_PAT.test(g.pat)) {
      const files = g.files.concat(input);
      if (!files.length) return w.some((a) => /^-[a-zA-Z]*r/i.test(a)) || /^rg$/i.test(head) ? `${WHY}: ${head} の模様が全部の行に当たる (置き場ごと)。模様を絞るか | head で` : "";
      return over(files.some((a) => isDir(a, vars, cwd)) ? Infinity : total(files, vars, cwd), `${head} (全部の行に当たる模様)`);
    }
    return "";
  }
  // awk 1 <ファイル>・awk '{print}' <ファイル>
  if (/^g?awk$/.test(head)) {
    const p = plain(rest, /^(?:-F|-v|-f)$/);
    if (!AWK_ALL.test(unq(p[0] || "x"))) return "";
    const files = p.slice(1).concat(input);
    return files.length ? over(total(files, vars, cwd), "awk (全部の行)") : "";
  }
  // sed -n a,bp (幅の和が 200 を超える物)・sed -n p・sed -n 'a,/模様/p'・-n の無い sed (全部の行を出す)
  if (head === "sed" && !rest.some((a) => /^-[a-zA-Z]*i|^--in-place/.test(a))) {
    const { script, files: f0 } = sedScript(w);
    const files = f0.concat(input);
    const sp = sedSpan(script, rest.some((a) => /^-[a-zA-Z]*n/.test(a)));
    if (sp == null) return "";
    if (typeof sp === "number") return sp > MAX ? `${WHY}: sed の幅が ${sp} 行。1 回 ${MAX} 行まで` : "";
    if (!files.length) return "";
    const all = total(files, vars, cwd);
    if (all == null) return "";
    const width = sp === "all" ? all : Math.max(0, all - Number(sp.slice(5)) + 1);
    return width > MAX ? `${WHY}: sed の幅が ${width} 行。1 回 ${MAX} 行まで (sed -n a,bp で)` : "";
  }

  // git show / diff / log / cat-file -p / blame (--stat・--name-only などは通す。ほかは実の出力の行数を測る)
  const g = s.match(/^git((?:\s+(?:-C\s+\S+|-c\s+\S+|--no-pager|-P|-p|--paginate|--no-optional-locks|--literal-pathspecs|--git-dir(?:=|\s+)\S+|--work-tree(?:=|\s+)\S+))*)\s+(show|diff|log|cat-file|blame)\b(.*)$/s);
  if (g) {
    const sub = g[2];
    let base = cwd || process.cwd();
    const c = g[1].match(/-C\s+(\S+)/);
    if (c) base = resolve(c[1], vars, base) || base;
    const rw = redirects(words(g[3])).w, args = rw.map(unq);
    const dd = args.indexOf("--");
    if (sub === "blame") {
      if (args.some((a) => /^-L/.test(a))) return "";
      const files = (dd >= 0 ? args.slice(dd + 1) : plain(args).slice(-1));
      return files.length ? over(total(files, vars, base), "git blame") : "";
    }
    if (sub === "cat-file") {
      if (!args.some((a) => /^-p$|^blob$/.test(a))) return "";
      const n = gitLines(base, sub, rw, vars, /^-p$/, cap);
      return n != null && n > MAX ? over(n, "git cat-file") : "";
    }
    const patch = args.slice(0, dd >= 0 ? dd : args.length).some((a) => PATCH.test(a));
    const quiet = args.slice(0, dd >= 0 ? dd : args.length).some((a) => NO_PATCH.test(a)) && !patch;
    if (sub === "log") {
      // 字で幅を追わず、実の行数で決める (-5・範囲 A..B・-- <道> の短い物は通る)。測れない口 (-S・-G・-L など) は通す
      const n = gitLines(base, sub, rw, vars, LOG_OPTS, cap);
      return n != null && n > MAX ? `${WHY}: git log が約 ${n === Infinity ? "数えきれない" : n} 行分。-n <数> (-5 など)・範囲 A..B・--oneline・| head -200 で` : "";
    }
    if (quiet) return "";
    let files = dd >= 0 ? args.slice(dd + 1) : [];
    if (!files.length) files = args.filter((a) => /^[^-][^:]*:[^/\\]/.test(a) && !/^[A-Za-z]:[\\/]/.test(a)).map((a) => a.slice(a.indexOf(":") + 1));
    if (files.length) {
      const n = total(files, vars, base);
      if (n != null && n <= MAX) return "";
    }
    // 1215-B-13: 字で決めず、実の差分の行数で決める (git diff -- <長いファイル> でも差が小さければ通る)
    const real = gitLines(base, sub, rw, vars, DIFF_OPTS, cap);
    if (real != null && real <= MAX) return "";
    return `${WHY}: git ${sub} ${real != null ? `が約 ${real === Infinity ? "数えきれない" : real} 行分。` : "は "}--stat・--name-only・| head -200 か、-- <1 ファイル> で`;
  }
  return "";
}

function bashWhy(cmd, cwd, ps) {
  const vars = varsOf(cmd);
  // 行の継ぎを畳み、heredoc とヒア文字列の中身は読まない (heredoc の行の残りは残す)
  const body = cr.tidy(cmd, !!ps) // 行の継ぎ・注は読みの土台でそろえる
    .replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2\s*(?=\n|$)/g, "<<HEREDOC$3")
    .replace(/@'[\s\S]*?\n'@/g, "''").replace(/@"[\s\S]*?\n"@/g, "''");
  // 引用の外で区切る (commit の文・echo の字の中の ; は区切りでない)。| でつないだ段は 1 つの組
  let stages = [];
  for (const seg of org.segs(body)) {
    stages.push(seg.text);
    if (seg.sep === "|") continue;
    const last = stages[stages.length - 1];
    const toFile = /(^|[^>&2])>{1,2}(?!&)/.test(last.replace(/2>\s*(&1|\/dev\/null|\$null)/g, "").replace(/"[^"]*"|'[^']*'/g, '""')); // 書き込み先がある = 会話へは出ない
    // | の後ろに絞る段 (head・grep・wc など) が 1 つも無ければ、頭の段の出力がそのまま出る
    if (!toFile && stages.slice(1).every(passThrough)) {
      const why = stageWhy(stages[0], vars, cwd, ps, cutWidth(stages.slice(1)));
      if (why) return why;
    }
    stages = [];
  }
  return "";
}

function why(tool, ti, cwd) {
  ti = ti || {};
  if (tool === "Bash" || tool === "PowerShell") return bashWhy(String(ti.command || ""), cwd, tool === "PowerShell");
  if (tool === "Read") {
    const fp = String(ti.file_path || "");
    // G-54 ⑦ (b): 設計図 (docs/spec/ の .md、history は除く) と docs/org/ の README.md は limit 無しで丸ごと読まない
    const norm = fp.replace(/\\/g, "/");
    if (ti.limit == null && !/\/docs\/spec\/history\//.test(norm) && (/\/docs\/spec\/.+\.md$/i.test(norm) || /\/docs\/org\/.+\/README\.md$/i.test(norm) || /\/docs\/org\/README\.md$/i.test(norm))) {
      return "⑦ (b) 紙は丸ごと読まない。Grep で節を拾い、offset と limit を付けて読む (G-54 ⑦)";
    }
    if (ti.pages || BIN.test(fp)) return "";
    // 1215-B-12: limit を付けても 500 行を超えて読む形 (limit 99999) は丸ごと読むのと同じ
    if (ti.limit != null) {
      const r = Number(ti.limit) > READ_MAX ? rawLines(fp) : null;
      if (!r || !r.n) return "";
      // offset から後ろで limit までの分を、limit 無しと同じ数え方 (50 字で 1 行) で
      const part = Math.min(Number(ti.limit), Math.max(0, r.n - Math.max(0, Number(ti.offset || 1) - 1)));
      const est = r.n === Infinity ? Infinity : Math.ceil(Math.max(r.n, Math.ceil(r.c / 50)) * (part / r.n));
      return est > READ_MAX ? `${WHY}: limit ${ti.limit} で約 ${est === Infinity ? "数えきれない" : est} 行分 (50 字で 1 行) を読む形。limit は ${READ_MAX} 行まで (Grep で行を探して offset で)` : "";
    }
    const n = lines(fp);
    return n != null && n > READ_MAX ? `${WHY}: 約 ${n} 行分 (50 字で 1 行) のファイル。offset・limit で要る所だけ (Grep で行を探してから)` : "";
  }
  if (tool === "Grep") {
    // 1215-B-12: head_limit 0 (無制限) と、500 行を超える幅
    if (ti.output_mode === "content" && ti.head_limit != null && (Number(ti.head_limit) === 0 || Number(ti.head_limit) > READ_MAX)) return `${WHY}: Grep の head_limit ${ti.head_limit} はやめて、幅を付けて (${READ_MAX} 行まで)`;
  }
  return "";
}

module.exports = { why };
