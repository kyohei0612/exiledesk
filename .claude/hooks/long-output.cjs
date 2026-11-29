// G-54 ⑥ 長い出力を止める (オーナー 11-29「重い順に出してくれ」「9万使ってるのもそもそも改善すべきでは」「おｋ 決まりに入れて」)。
// 1 手の出力は後の全部の手で読み直されるので、cat・sed -n・git show / diff・Read・Grep の丸ごと出しを止める。
// 呼び手は exiledesk-guard.cjs (PreToolUse)。why(tool, tool_input, cwd) が止める訳の文を返す (通すなら "")
const fs = require("fs");
const os = require("os");
const path = require("path");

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

// 語に分ける (引用は 1 語)
const words = (s) => (s.match(/"[^"]*"|'[^']*'|\S+/g) || []);

// 1 つの区切り (パイプの頭の段) を見る
function stageWhy(stage, piped, vars, cwd, ps) {
  const s = stage.trim();
  if (/(^|[^>&2])>{1,2}(?!&)/.test(s.replace(/2>\s*(&1|\/dev\/null|\$null)/g, ""))) return ""; // 書き込み先がある = 会話へは出ない
  if (piped) return ""; // | head・| grep・| wc などで絞っている
  const w = words(s);
  const head = (w[0] || "").replace(/^.*[\\/]/, "");

  // cat <ファイル> (heredoc・stdin は通す。200 行以下は通す)
  if (/^(cat|Get-Content|gc)$/i.test(head) && !(ps === false && /^(Get-Content|gc)$/i.test(head))) {
    if (/<</.test(s)) return "";
    if (/^(Get-Content|gc)$/i.test(head) && /\s-(TotalCount|Head|Tail|First|Last)\b/i.test(s)) return "";
    const files = w.slice(1).filter((a) => !/^-/.test(a));
    if (!files.length) return "";
    const n = total(files, vars, cwd);
    return n != null && n > MAX ? `${WHY}: ${head} が約 ${n} 行分 (50 字で 1 行)。| head・sed -n a,b・Read の limit で要る所だけ` : "";
  }

  // sed -n a,bp (幅の和が 200 を超える物)
  if (head === "sed" && w.slice(1).some((a) => /^-[a-zA-Z]*n/.test(a))) {
    const rest = w.slice(1);
    const script = rest.filter((a) => !/^-/.test(a)).map((a) => a.replace(/^["']|["']$/g, ""));
    const files = script.slice(1);
    let width = 0;
    for (const m of (script[0] || "").matchAll(/(\d+)\s*,\s*(\d+|\$)\s*p/g)) {
      if (m[2] === "$") {
        const n = files.length ? total(files, vars, cwd) : null;
        if (n != null) width += Math.max(0, n - Number(m[1]) + 1);
      } else width += Math.max(0, Number(m[2]) - Number(m[1]) + 1);
    }
    return width > MAX ? `${WHY}: sed -n の幅が ${width} 行。1 回 ${MAX} 行まで` : "";
  }

  // git show / git diff (--stat・--name-only などは通す。-- <ファイル> や rev:path で小さい物は通す)
  const g = s.match(/^git((?:\s+(?:-C\s+\S+|-c\s+\S+|--no-pager|--git-dir=\S+|--work-tree=\S+))*)\s+(show|diff)\b(.*)$/s);
  if (g) {
    const rest = g[3];
    if (/\s(--stat|--shortstat|--numstat|--name-only|--name-status|--summary|--dirstat|--quiet|--exit-code|--no-patch|--check|-s)\b/.test(` ${rest}`)) return "";
    let base = cwd;
    const c = g[1].match(/-C\s+(\S+)/);
    if (c) base = resolve(c[1], vars, cwd) || cwd;
    const rw = words(rest);
    const dd = rw.indexOf("--");
    let files = dd >= 0 ? rw.slice(dd + 1) : [];
    if (!files.length) files = rw.filter((a) => /^[^-][^:]*:[^/\\]/.test(a) && !/^[A-Za-z]:[\\/]/.test(a)).map((a) => a.slice(a.indexOf(":") + 1));
    if (files.length) {
      const n = total(files, vars, base);
      if (n != null && n <= MAX) return "";
    }
    return `${WHY}: git ${g[2]} は --stat・--name-only・| head -200 か、-- <1 ファイル> で`;
  }
  return "";
}

function bashWhy(cmd, cwd, ps) {
  const vars = varsOf(cmd);
  // heredoc とヒア文字列の中身は読まない
  const body = cmd
    .replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2\s*(?=\n|$)/g, "<<HEREDOC")
    .replace(/@'[\s\S]*?\n'@/g, "''").replace(/@"[\s\S]*?\n"@/g, "''");
  for (const seg of body.split(/\n|;|&&|\|\|/)) {
    const stages = seg.split(/\|(?!\|)/);
    const why = stageWhy(stages[0], stages.length > 1, vars, cwd, ps);
    if (why) return why;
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
    if (ti.limit != null || ti.pages || BIN.test(fp)) return "";
    const n = lines(fp);
    return n != null && n > READ_MAX ? `${WHY}: 約 ${n} 行分 (50 字で 1 行) のファイル。offset・limit で要る所だけ (Grep で行を探してから)` : "";
  }
  if (tool === "Grep") {
    if (ti.output_mode === "content" && ti.head_limit != null && Number(ti.head_limit) === 0) return `${WHY}: Grep の head_limit 0 (無制限) はやめて、幅を付けて`;
  }
  return "";
}

module.exports = { why };
