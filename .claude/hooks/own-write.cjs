// own-write.cjs — 持ち場 (G-41) の部品 (exiledesk-guard.cjs・tree-checks-guard.cjs から呼ぶ)。
// realPath … 道の実の形 (8.3 の短い名前・junction を解く、1215-B-6)
// writeTargets … Bash / PowerShell のコマンドが書く先を字から解く (sed -i・cp・mv・rm・tee・> ・git checkout / restore・node -e / python -c の書く呼び、1215-B-4)。
//   返り = 絶対の道か、頭の分からない道の「src/…」からの残り。台本のファイルの中身 (node x.mjs) と字で追えない組み立ては読まない
// commitFiles … git commit に入るファイル (-- なしの道・フォルダーの add・cwd が下の時の相対、1215-B-5)
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const org = require(path.join(__dirname, "org-guard.cjs"));
const fixonly = require(path.join(__dirname, "fixonly.cjs"));
const cr = require(path.join(__dirname, "cmd-read.cjs"));

const slash = (p) => String(p).replace(/\\/g, "/");
const winPath = (p) => cr.winPath(String(p).replace(/^["']|["']$/g, "")); // 長い道の頭も剥ぐ (1215-R1-1)
const DIRS = /(?:^|[\\/])((?:src|server|scripts)[\\/][^\s"'`]*)$/;
const REPO = slash(path.resolve(__dirname, "../..")).replace(/\/+$/, "");
// 1215-R6-1: 字そのままの道が持ち物の表で引ける形 (repo の中の絶対の道・頭の語が根の直下の置き場 = admin/src/…・/tests/scripts/…) なら、その道を返す。
//   途中の src/… だけを抜いて読まない (admin/src/components/… をデザインの src/components/… と読み違えない)。頭が src・server・scripts の道と、根に無い頭の道は null (= 途中の合わせで見る)
function rooted(p) {
  const t = slash(winPath(p));
  if (/^[A-Za-z]:\//.test(t)) return t.toLowerCase().startsWith(`${REPO.toLowerCase()}/`) ? t : null;
  const rel = path.posix.normalize(t.replace(/^(?:\.?\/)+/, "")), first = rel.split("/")[0];
  if (!first || first === ".." || /^(?:src|server|scripts)$/i.test(first)) return null;
  try { return fs.statSync(`${REPO}/${first}`).isDirectory() ? `${REPO}/${rel}` : null; } catch { return null; }
}

function realPath(p) {
  let cur = path.resolve(winPath(p));
  const tail = [];
  for (let i = 0; i < 40; i++) {
    try { return slash(path.join(fs.realpathSync.native(cur), ...tail)); } catch {}
    const up = path.dirname(cur);
    if (up === cur) break;
    tail.unshift(path.basename(cur));
    cur = up;
  }
  return slash(path.resolve(winPath(p)));
}

// 語に分ける。raw = 引用つきのまま、val = 外側の引用を外した中身 (node -e "…" の台本を取り出すため)
function toks(text) {
  return (String(text).match(/(?:[^\s"']+|"(?:[^"\\]|\\.)*"|'[^']*')+/g) || []).map((raw) => {
    if (/^"(?:[^"\\]|\\.)*"$/.test(raw)) return { raw, val: raw.slice(1, -1).replace(/\\(["$`\\])/g, "$1") };
    if (/^'[^']*'$/.test(raw)) return { raw, val: raw.slice(1, -1) };
    return { raw, val: raw.replace(/["']/g, "") };
  });
}
const INTERP = /^(?:node|python[\d.]*|py|perl|ruby|deno|bun)$/i;
const SHELL = /^(?:bash|sh|zsh|pwsh|powershell|cmd)$/i;
const bin = (s) => String(s || "").replace(/^.*[\\/]/, "").replace(/\.(?:exe|cmd)$/i, "");

// ── 台本の字 (node -e・python -c・heredoc) の書く呼び ──
// 1218 (監査 12-18): Path のメソッド (.unlink・.rename・.touch・.rmdir) は受け手が書く先 (.replace は JS の字の置き換えと同じ名前なので数えない)
const CALL = /\b((?:write|append|copy)File(?:Sync)?|(?:rm|cp|rmdir|unlink|rename|truncate|open)Sync|createWriteStream|open)\s*\(|\bfs\w*(?:\.promises)?\.(rm|cp|rmdir|unlink|rename|truncate|writeFile|appendFile|copyFile)\s*\(|\.(write_text|write_bytes|unlink|rename|touch|rmdir)\s*\(|\bshutil\.(copy2?|copyfile|copytree|move|rmtree)\s*\(|\bos\.(remove|unlink|rename|replace)\s*\(|\[(?:System\.)?IO\.File\]::(Write\w*|Append\w*|Copy|Move|Delete)\s*\(/g;
const LIT = /^(["'`])((?:(?!\1)[^\\\n]|\\.)*)\1$/;
// かっこの中の引数を上の段のコンマで分ける (start = 開きかっこの次)
function argsAt(code, start) {
  const out = [];
  let depth = 0, q = "", cur = "";
  for (let i = start; i < code.length && i < start + 600; i++) {
    const ch = code[i];
    if (q) { cur += ch; if (ch === "\\") cur += code[++i] || ""; else if (ch === q) q = ""; continue; }
    if (ch === '"' || ch === "'" || ch === "`") { q = ch; cur += ch; }
    else if (ch === "(" || ch === "[" || ch === "{") { depth++; cur += ch; }
    else if (ch === ")" || ch === "]" || ch === "}") { if (depth === 0) { out.push(cur.trim()); return out; } depth--; cur += ch; }
    else if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}
// 式を道の字に (字そのもの・字を入れた変数・字のつなぎ)。追えなければ null。open = 追えない部分が混じる
// 上の段 (かっこと引用の外) の字 sep で割る
function splitTop(e, sep) {
  const out = [];
  let depth = 0, q = "", cur = "";
  for (let i = 0; i < e.length; i++) {
    const ch = e[i];
    if (q) { cur += ch; if (ch === "\\") cur += e[++i] || ""; else if (ch === q) q = ""; continue; }
    if (ch === '"' || ch === "'" || ch === "`") { q = ch; cur += ch; }
    else if ("([{".includes(ch)) { depth++; cur += ch; }
    else if (")]}".includes(ch)) { depth--; cur += ch; }
    else if (ch === sep && depth === 0) { out.push(cur.trim()); cur = ""; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}
// open のかっこ (at) と組の閉じかっこの位置 (無ければ -1)
function closeAt(e, at) {
  let depth = 0, q = "";
  for (let i = at; i < e.length; i++) {
    const ch = e[i];
    if (q) { if (ch === "\\") i++; else if (ch === q) q = ""; continue; }
    if (ch === '"' || ch === "'" || ch === "`") q = ch;
    else if ("([{".includes(ch)) depth++;
    else if (")]}".includes(ch) && --depth === 0) return i;
  }
  return -1;
}
const PYSTR = /^[rRbBuU]{0,2}(["'`])((?:(?!\1)[^\\\n]|\\.)*)\1$/; // python の r"…"・b'…' も字
function exprPath(expr, code, depth = 0) {
  let e = String(expr || "").trim();
  if (!e) return null;
  if (/^\([\s\S]*\)$/.test(e) && closeAt(e, 0) === e.length - 1) e = e.slice(1, -1).trim(); // (ROOT / "src") の外のかっこ
  const py = e.match(PYSTR);
  if (py && /^[rRbBuU]/.test(e)) return { s: py[2], open: false };
  // python の Path のつなぎ (ROOT / "src" / "x.json"、監査 12-18)。字が 1 つも無い割り算は道でない
  const segs = splitTop(e, "/");
  if (segs.length > 1 && segs.every(Boolean) && segs.some((x) => PYSTR.test(x))) {
    const parts = [];
    let open = false;
    for (const x of segs) {
      const r = depth > 3 ? null : exprPath(x.replace(/^(?:\w+\.)*(?:Path|PurePath|PosixPath|WindowsPath)\s*\(([\s\S]*)\)$/, "$1"), code, depth + 1);
      if (r) { parts.push(r.s); open = open || r.open; } else open = true;
    }
    return parts.length ? { s: parts.join("/").replace(/\/{2,}/g, "/"), open } : null;
  }
  const lit = e.match(LIT);
  if (lit && !/\$\{/.test(lit[2])) return { s: lit[2], open: false };
  if (/^[A-Za-z_$][\w$]*$/.test(e)) {
    if (depth > 3) return null;
    const m = code.match(new RegExp(`(?:^|[\\s;,({])(?:const\\s+|let\\s+|var\\s+)?${e.replace(/\$/g, "\\$")}\\s*=(?!=)\\s*([^;\\n]+)`));
    // 1215-R2-4: 値は上の段のコンマまで (let f = "…", s = fs.readFileSync(f, "utf8") の後ろの決めを道に混ぜない)
    return m ? exprPath(argsAt(m[1], 0)[0].replace(/[,)]\s*$/, ""), code, depth + 1) : null;
  }
  // つなぎ ('a' + b・path.join(a, 'b')・`${a}/b`): 字と、字に追える変数だけを並べる
  const join = /\b(?:join|resolve)\s*\(/.test(e) ? "/" : "";
  const parts = [];
  let open = false;
  for (const m of e.matchAll(/(["'`])((?:(?!\1)[^\\\n]|\\.)*)\1|\$\{\s*([A-Za-z_$][\w$]*)\s*\}|(?<![\w$.])([A-Za-z_$][\w$]*)(?![\w$]*\s*[.(])/g)) {
    if (m[1]) {
      if (m[1] === "`") parts.push(m[2].replace(/\$\{\s*([A-Za-z_$][\w$]*)\s*\}/g, (a, id) => { const r = depth > 3 ? null : exprPath(id, code, depth + 1); if (!r) { open = true; return ""; } return r.s; }));
      else parts.push(m[2]);
    } else {
      const r = depth > 3 ? null : exprPath(m[3] || m[4], code, depth + 1);
      if (r) { parts.push(r.s); open = open || r.open; } else open = true;
    }
  }
  if (!parts.length) return null;
  return { s: parts.join(join).replace(/\/{2,}/g, "/"), open: open || /[^\s"'`+,()\w$.{}\\/-]/.test(e.replace(/(["'`])(?:(?!\1)[^\\\n]|\\.)*\1/g, "")) };
}
// 台本のファイル (監査 G-41 12-17): python s.py・bash s.sh で書くと中身が見えず素通しだった。
//   同じコマンドで heredoc から作った物はその中身、ほかは repo の外か追跡していない置いてある物だけ読む (追跡している台本は持ち主の道具なので読まない)
const tracked = (f) => { try { execFileSync("git", ["-C", path.dirname(f), "ls-files", "--error-unmatch", "--", f], { stdio: "ignore", windowsHide: true, timeout: 5000 }); return true; } catch { return false; } };
function scriptText(file, made) {
  const abs = path.resolve(file);
  const h = made.get(slash(abs).toLowerCase());
  if (h != null) return h;
  try {
    const st = fs.statSync(abs);
    if (!st.isFile() || st.size > 200000) return null;
    const real = realPath(abs);
    if (real.toLowerCase().startsWith(`${REPO.toLowerCase()}/`) && tracked(real)) return null;
    return fs.readFileSync(abs, "utf8");
  } catch { return null; }
}
// 通訳の引数のうち台本のファイル ("-" は標準入力、-m はモジュールなので無し)
function scriptArg(vals) {
  for (let i = 0; i < vals.length; i++) {
    const a = vals[i];
    if (a === "-") return { file: "-", rest: vals.slice(i + 1) };
    if (/^\d*[<>]/.test(a)) break;
    if (a === "-m") return null;
    if (/^(?:-X|-W|-r|--require|--import|--loader)$/.test(a)) { i++; continue; }
    if (/^-/.test(a)) continue;
    return { file: a, rest: vals.slice(i + 1) };
  }
  return { file: "-", rest: [] };
}
// 台本のファイルで書く先が追えない時、読むだけの呼びと取り込みに渡した字は書く先に数えない
const READ_BEFORE = /(?:\bimport\b[^'"`;\n]*|\bfrom\s*|\b(?:require|import|readFile|readFileSync|readdirSync|existsSync|statSync)\s*\(\s*(?:[\w$.]+\s*\+\s*)?)$/;
function readOnlyLiteral(code, m) {
  const before = code.slice(Math.max(0, m.index - 120), m.index), after = code.slice(m.index + m[0].length, m.index + m[0].length + 60);
  if (READ_BEFORE.test(before)) return true;
  if (/\bopen\s*\(\s*(?:[\w$.]+\s*\+\s*)?$/.test(before)) return !/^\s*,\s*(?:mode\s*=\s*)?["'][rbt]*[wax+]/.test(after);
  return /\bPath\s*\(\s*$/.test(before) && /^\s*\)\s*\.read_/.test(after);
}
// 台本のファイルの字は、空白の無い道の字で、repo に今ある物だけ (試しの件の文・作り物の名前・repo の外の写しの道は数えない)
function inRepo(lit, rest) {
  const s = slash(winPath(lit));
  if (/\s/.test(s) || (/^(?:[A-Za-z]:|\/)/.test(s) && !s.toLowerCase().startsWith(`${REPO.toLowerCase()}/`))) return false;
  // 監査 12-18: 新しく作るファイル (名前に拡張子があり、置き場のフォルダーは今ある) も数える
  return fs.existsSync(`${REPO}/${slash(rest)}`) || (/\.\w{1,6}$/.test(rest) && fs.existsSync(path.posix.dirname(`${REPO}/${slash(rest)}`)));
}
function codeTargets(code, cwd, add, file = false) {
  code = String(code);
  let lost = false;
  const put = (expr) => {
    const r = exprPath(expr, code);
    if (!r) { lost = true; return; }
    add(r.s);
    // 台本のファイルで道の後ろが追えない (R + path) 時も、下の「道の字を数える」へ回す
    if (file && r.open && !slash(r.s).match(DIRS) && `${slash(winPath(r.s))}/`.toLowerCase().startsWith(`${REPO.toLowerCase()}/`)) lost = true;
    // 頭が追えない (REPO + '/src/…') 時は「src/…」からの残りで照らす
    const t = r.open && slash(r.s).match(DIRS);
    if (t) { const w = rooted(r.s); if (w) add(w); else add(t[1], null); }
  };
  const WMODE = /^[rwaxbt+]*[wax+][rwaxbt+]*$/;
  for (const m of code.matchAll(CALL)) {
    const name = m[1] || m[2] || m[3] || m[4] || m[5] || m[6] || "";
    const all = argsAt(code, m.index + m[0].length);
    // python の名前つきの引数 (open(file=p, mode="w")、監査 12-18)
    const kw = (k) => { const x = all.find((y) => new RegExp(`^${k}\\s*=(?!=)`).test(y)); return x == null ? null : x.replace(/^\w+\s*=\s*/, ""); };
    const a = all.filter((y) => !/^\w+\s*=(?!=)/.test(y));
    const lit = (x) => (String(x || "").match(PYSTR) || [])[2];
    // 受け手のメソッドの形 (Path(…).open("w")・p.open("a")。io.open・codecs.open・os.open などは関数の形)
    const asMethod = m[3] != null || (name === "open" && code[m.index - 1] === "." && !/(?:^|[^\w.])(?:io|codecs|os|builtins|gzip|bz2|lzma|webbrowser|tarfile|zipfile|fs|promises|fsp)\s*\.$/.test(code.slice(Math.max(0, m.index - 30), m.index)));
    if (asMethod) {
      const r = recvOf(code, m.index);
      const modes = [kw("mode"), ...a].map(lit).filter((x) => x != null);
      if (name === "open" && !modes.some((x) => WMODE.test(x))) continue;
      if (r) put(r); else lost = true;
      if (name === "rename") put(a[0]);
    } else if (/^open(Sync)?$/.test(name)) {
      // 書く開き方 (python / node の 'w'・'a'・'x'・'+'、perl の '>'・'>>'・'>道') の時だけ
      const mode = [...a.slice(1), kw("mode")].map(lit).filter((x) => x != null);
      const perl = mode.find((x) => /^>>?\s*\S/.test(x));
      if (perl) add(perl.replace(/^>>?\s*/, ""));
      else if (mode.some((x) => /^>>?$/.test(x))) put(a[a.length - 1]);
      else if (mode.some((x) => WMODE.test(x))) put(kw("file") || a[0]);
    } else if (/^(rename|move|replace|Move)/.test(name)) { put(a[0]); put(a[1]); }
    else if (/^(copy|cp|Copy)/.test(name)) put(a[1]);
    else put(a[0]);
  }
  // 台本の中から回すコマンド (subprocess.run(["sed", "-i", …])・os.system("…")・execSync("…")、監査 12-18) はコマンドとして読む
  if (subDepth < 2) for (const m of code.matchAll(SUBP)) {
    const a = argsAt(code, m.index + m[0].length).filter((y) => !/^\w+\s*=(?!=)/.test(y));
    const words = [];
    for (const x of /execFile|spawn/.test(m[0]) ? a.slice(0, 2) : a.slice(0, 1)) {
      const items = /^\[[\s\S]*\]$/.test(x) ? splitTop(x.slice(1, -1), ",") : [x];
      for (const it of items) { const r = exprPath(it, code); if (r) words.push(/\s/.test(r.s) && items.length > 1 ? `"${r.s}"` : r.s); else lost = true; }
    }
    if (!words.length) continue;
    subDepth++;
    try { writeTargets(words.join(" "), cwd, 2).forEach((p) => add(p)); } finally { subDepth--; }
  }
  // 「"src" / "i18n" / "x.json"」のように字を / でつないだ物も 1 つの道の字と見る (python の Path)
  const chains = [...code.matchAll(/(?:[rRbBuU]{0,2}(["'])(?:(?!\1)[^\\\n$]|\\.)*\1\s*\/\s*)+[rRbBuU]{0,2}(["'])(?:(?!\2)[^\\\n$]|\\.)*\2/g)].map((m) => ({ 0: m[0], 2: splitTop(m[0], "/").map((x) => (x.match(PYSTR) || [])[2]).join("/"), index: m.index }));
  // 書く先が字で追えない (回しの変数など) 時は、台本の中の src・server・scripts の道の字を全部書く先と数える (止める側)
  if (lost) for (const m of [...code.matchAll(/(["'`])((?:(?!\1)[^\\\n$]|\\.)*)\1/g), ...chains]) { const t = slash(m[2]).match(DIRS); if (t && !(file && (readOnlyLiteral(code, m) || !inRepo(m[2], t[1])))) { add(m[2]); const w = rooted(m[2]); if (w) add(w); else add(t[1], null); } }
  return lost;
}
let subDepth = 0;
const SUBP = /\b(?:subprocess\.(?:run|call|check_call|check_output|Popen)|os\.(?:system|popen)|(?:child_process\.|\bcp\.)?(?:execSync|execFileSync|spawnSync|execFile|spawn))\s*\(/g;
// 受け手 (メソッドの点の前の式)。at = 点の位置か、点の次の名前の頭
function recvOf(code, at) {
  let j = (code[at] === "." ? at : at - 1) - 1;
  while (j >= 0 && /\s/.test(code[j])) j--;
  if (code[j] === ")") {
    for (let s = j - 1; s >= Math.max(0, j - 400); s--) {
      if (code[s] !== "(" || closeAt(code, s) !== j) continue;
      const head = code.slice(0, s).match(/[A-Za-z_][\w.]*$/);
      return code.slice(head ? s - head[0].length : s, j + 1);
    }
    return null;
  }
  const id = code.slice(0, j + 1).match(/[A-Za-z_][\w]*$/);
  return id ? id[0] : null;
}
// 台本が読み込む隣の自前の物 (python の import helper・JS の require("./x"))。追跡していない物と repo の外の物だけ scriptText が返す
function localMods(src, file) {
  const dir = path.dirname(path.resolve(file)), out = [];
  for (const m of src.matchAll(/^\s*(?:from\s+(\.?[\w.]+)\s+import|import\s+([\w.]+(?:\s*,\s*[\w.]+)*))/gm))
    for (const n of (m[1] || m[2]).split(/\s*,\s*/)) { const b = n.replace(/^\.+/, "").replace(/\./g, "/"); if (b) out.push(`${dir}/${b}.py`, `${dir}/${b}/__init__.py`); }
  for (const m of src.matchAll(/(?:\brequire\s*\(\s*|\bimport\s*\(\s*|\bfrom\s+|^\s*import\s+)["'](\.{1,2}\/[^"']+)["']/gm))
    for (const ext of ["", ".js", ".mjs", ".cjs", ".ts"]) out.push(path.resolve(dir, m[1] + ext));
  return out.filter((f) => { try { return fs.statSync(f).isFile(); } catch { return false; } });
}

/** Bash / PowerShell のコマンドが書く先 */
function writeTargets(cmd, cwd0, depth = 0, ps = false) {
  const out = [];
  let cwd = winPath(cwd0 || process.cwd());
  // base = null は「src/…」からの残り (頭の分からない道) をそのまま返す
  const loops = new Map(); // for f in a b; do … $f
  const add = (p, base = cwd) => {
    const v = String(p || "").trim().match(/^\$\{?(\w+)\}?$/);
    if (v && loops.has(v[1])) { for (const w of loops.get(v[1])) if (!w.startsWith("$")) add(w, base); return; }
    let s = winPath(String(p || "").trim());
    if (!s || /^[-$&]|^(?:\/dev\/null|nul|\$null)$/i.test(s)) return;
    if (/[*?[]/.test(s)) s = s.replace(/[^\\/]*[*?[][\s\S]*$/, ""); // glob は当たる前の場所まで
    if (s) out.push(base === null ? slash(s) : slash(path.resolve(base, s)));
  };
  // 差分の紙が変えるファイル (+++ b/<道>) を書く先に数える (git apply・git am・patch)
  const diffFiles = (pf, base) => { try { for (const m of fs.readFileSync(path.resolve(base, winPath(pf)), "utf8").matchAll(/^\+\+\+ (?:b\/)?(\S+)/gm)) if (m[1] !== "/dev/null") add(m[1], base); } catch {} };
  // heredoc: 通訳 (node・python・シェル) に食わせる中身は台本として読む。ほかの中身は読まない
  const docs = [];
  const made = new Map(); // 同じコマンドで heredoc から作るファイル (cat > s.py <<EOF … && python s.py)
  const body = cr.tidy(String(cmd), ps) // 行の継ぎ・注・>| は土台でそろえる
    .replace(/([^\n;&|]*)<<-?\s*(["']?)(\w+)\2([^\n]*)\n([\s\S]*?)\n[ \t]*\3(?=\s|$)/g, (all, head, q, tag, rest, doc) => {
      const who = toks(head).map((t) => bin(t.val)).find((x) => INTERP.test(x) || SHELL.test(x));
      if (who) docs.push({ shell: SHELL.test(who), doc });
      else {
        const line = `${head} ${rest}`, to = line.match(/(?:>{1,2}|\btee\s+(?:-a\s+)?)\s*(["']?)([^\s"'<>|;&]+)\1/);
        if (to) made.set(slash(path.resolve(cwd, winPath(to[2]))).toLowerCase(), doc);
      }
      return `${head} ${rest}`;
    })
    .replace(/(?:-m|--message)(?:\s+|=)("(?:[^"\\]|\\.)*"|'[^']*')/g, '-m ""');
  for (const m of body.matchAll(/(?:^|[;&|\n]\s*)for\s+(\w+)\s+in\s+([^;\n]+)/g)) loops.set(m[1], toks(m[2]).map((t) => t.val));
  // 台本のファイルの中身を読んで書く先を足す
  const seen = new Set();
  const runScript = (file, rest, shell) => {
    const abs = path.resolve(cwd, winPath(file));
    if (seen.has(abs.toLowerCase()) || seen.size > 8) return;
    seen.add(abs.toLowerCase());
    const src = scriptText(abs, made);
    if (src == null) return;
    if (shell) { if (depth < 2) out.push(...writeTargets(src, cwd, depth + 1, false)); return; }
    if (codeTargets(src, cwd, add, true)) rest.filter((a) => DIRS.test(a)).forEach((a) => add(a));
    localMods(src, abs).forEach((f) => runScript(f, rest, false)); // 監査 12-18: import した隣の自前の物の中の書き
  };
  let piped = []; // | で前から流れてくる区切りの語
  for (const { text, sep } of org.segs(body)) {
    const from = piped;
    piped = sep === "|" ? [...from, ...toks(text).map((t) => t.val)] : [];
    const all = toks(text);
    // 向け先 (> >>) は先に抜く。引用の中の > ・2>&1・>/dev/null は数えない
    const t = [];
    for (let k = 0; k < all.length; k++) {
      const x = all[k];
      const m = /^["']/.test(x.raw) ? null : x.raw.match(/^([^"']*?)>{1,2}([^>]*)$/);
      if (!m || /[=<-]$/.test(m[1])) { t.push(x); continue; }
      const to = m[2] ? m[2].replace(/["']/g, "") : (all[++k] || {}).val || "";
      if (to && !/^&/.test(to)) add(to);
      if (m[1] && !/^[12&]$/.test(m[1])) t.push({ raw: m[1], val: m[1] });
    }
    let i = 0;
    while (i < t.length && (/^(?:nohup|time|exec|command|sudo|env|npx|bunx|\(|\{|&|do|then|else|elif|if|while|until|!)$/.test(t[i].val) || /^\w+=/.test(t[i].raw))) i++;
    if (/^(?:pnpm|yarn|npm)(?:\.cmd)?$/i.test((t[i] || {}).val || "") && /^(?:exec|dlx|x)$/.test((t[i + 1] || {}).val || "")) i += 2;
    // uv run・poetry run など (監査 12-18): 後ろの通訳か台本をそのまま見る (--with x・-p 3.12 の値は飛ばす)
    if (/^(?:uv|poetry|pdm|rye|hatch|pipx)(?:\.exe)?$/i.test((t[i] || {}).val || "") && (t[i + 1] || {}).val === "run") { i += 2; while (i < t.length && /^-/.test(t[i].val)) i += /^(?:--with|-w|--python|-p|--project|--directory|--env-file)$/.test(t[i].val) ? 2 : 1; }
    let xargs = false;
    if (bin((t[i] || {}).val) === "xargs") { xargs = true; i++; while (i < t.length && /^-/.test(t[i].val)) i += /^-[InPLd]$/.test(t[i].val) ? 2 : 1; }
    const verb = bin((t[i] || {}).val), v = verb.toLowerCase();
    const args = t.slice(i + 1), vals = args.map((a) => a.val);
    // xargs で書き換える時の先は、前から流れてくる区切りの道
    if (xargs && ((/^(?:sed|perl)$/.test(v) && vals.some((a) => /^-[a-zA-Z]*i|^--in-place/.test(a))) || /^(?:rm|mv|truncate|tee)$/.test(v))) from.filter((a) => /^(?:\.\/)?(?:src|server|scripts)\//.test(slash(a)) || /[\\/](?:src|server|scripts)[\\/]/.test(a)).forEach((a) => add(a));
    const plain = vals.filter((a) => a && !/^-/.test(a) && !/^\d*</.test(a));
    if (/^(?:cd|pushd|set-location|sl)$/.test(v) && plain[0]) { cwd = path.resolve(cwd, winPath(plain[0])); continue; }
    const flag = (re) => vals.some((a) => re.test(a));
    const after = (re) => { const k = vals.findIndex((a) => re.test(a)); return k >= 0 ? vals[k + 1] : ""; };
    if ((v === "sed" && flag(/^-[a-zA-Z]*i|^--in-place/)) || (v === "perl" && flag(/^-[a-zA-Z]*i/))) plain.forEach((a) => add(a));
    else if (/^(?:tee|rm|del|erase|rmdir|unlink|truncate|remove-item|ri|set-content|add-content|out-file|clear-content|new-item|ni)$/.test(v)) plain.forEach((a) => add(a));
    else if ((/^(?:prettier|biome)$/.test(v) && flag(/^--write$/)) || (v === "eslint" && flag(/^--fix$/))) plain.forEach((a) => add(a));
    else if (/^(?:cp|copy|copy-item|cpi|install|rsync|xcopy|robocopy|ln|mv|move|move-item|mi|ren|rename-item)$/.test(v)) {
      const named = after(/^-(?:Destination|t)$|^--target-directory$/i);
      const dest = named || (v === "robocopy" ? plain[1] : plain.length >= 2 ? plain[plain.length - 1] : "");
      const srcs = plain.filter((a) => a !== dest);
      if (dest) { add(dest); if (v !== "robocopy") srcs.forEach((s) => add(`${slash(winPath(dest)).replace(/\/+$/, "")}/${slash(s).split("/").pop()}`)); }
      if (/^(?:mv|move|move-item|mi|ren|rename-item)$/.test(v)) srcs.forEach((s) => add(s));
    } else if (v === "dd") { const of = vals.find((a) => /^of=/.test(a)); if (of) add(of.slice(3)); }
    else if (v === "curl" || v === "wget") { const o = after(v === "curl" ? /^(?:-o|--output)$/ : /^(?:-O|--output-document)$/); if (o) add(o); }
    else if (v === "git") {
      let base = cwd, k = 0;
      while (k < vals.length && /^-/.test(vals[k])) { if (/^(?:-C|-c)$/.test(vals[k])) { if (vals[k] === "-C") base = path.resolve(base, winPath(vals[k + 1] || "")); k += 2; } else k++; }
      const sub = vals[k] || "", rest = vals.slice(k + 1), paths = rest.filter((a) => a && !/^-/.test(a) && !/^\d*[<>]/.test(a));
      const staged = rest.some((a) => /^(?:--staged|-S|--cached)$/.test(a)) && !rest.some((a) => /^(?:--worktree|-W)$/.test(a));
      if (/^(?:checkout|restore|rm|mv|clean)$/.test(sub) && !staged) paths.forEach((a) => add(a, base));
      else if (/^(?:apply|am)$/.test(sub) && !rest.some((a) => /^--(?:check|stat|numstat|summary)$/.test(a))) paths.forEach((pf) => diffFiles(pf, base));
    } else if (v === "patch" && !flag(/^--dry-run$/)) {
      // 1215-R2-9: patch -p1 -i <差分>・patch < <差分> も、差分の中の道で見る
      const src = after(/^(?:-i|--input)$/) || (vals.find((a) => /^--input=/.test(a)) || "").slice(8) || (text.match(/<\s*(?!<)["']?([^\s"'<>|;&]+)/) || [])[1];
      if (src) diffFiles(src, cwd);
    } else if (v === "sort") { const o = after(/^(?:-o|--output)$/); if (o) add(o); }
    else if (/^g?awk$/.test(v) && after(/^-i$/) === "inplace") plain.slice(2).forEach((a) => add(a));
    else if (v === "find" && (flag(/^-delete$/) || (flag(/^-exec(?:dir)?$/) && flag(/^(?:rm|mv|truncate)$|^-[a-zA-Z]*i$|^--in-place/)))) {
      const k = vals.findIndex((a) => /^-/.test(a)), name = after(/^-i?name$/);
      vals.slice(0, k).forEach((d) => add(name && !/[*?[]/.test(name) ? `${d.replace(/\/+$/, "")}/${name}` : d));
    } else if (INTERP.test(verb)) {
      const k = vals.findIndex((a) => /^(?:-e|-p|-pe|-E|--eval|--print|-c)$/.test(a));
      const eq = vals.find((a) => /^--(?:eval|print)=/.test(a));
      if (k >= 0 && vals[k + 1]) codeTargets(vals[k + 1], cwd, add);
      else if (eq) codeTargets(args[vals.indexOf(eq)].raw.replace(/^--\w+=/, "").replace(/^(["'])([\s\S]*)\1$/, "$2"), cwd, add);
      else {
        const s = scriptArg(vals);
        const stdin = (text.match(/(?<![<\d])<\s*(?!<)["']?([^\s"'<>|;&]+)/) || [])[1];
        if (s && s.file !== "-") runScript(s.file, s.rest, false);
        else if (s && stdin) runScript(stdin, s.rest, false);
        else if (s && from[0] === "cat") from.slice(1).filter((a) => !/^-/.test(a)).forEach((a) => runScript(a, s.rest, false));
      }
    } else if (SHELL.test(verb) && depth < 2) {
      const k = vals.findIndex((a) => /^(?:-c|-lc|-Command|\/c)$/i.test(a));
      if (k >= 0 && vals[k + 1]) out.push(...writeTargets(vals.slice(k + 1).join(" "), cwd, depth + 1, /^(?:pwsh|powershell)$/i.test(verb)));
      else { const f = vals.find((a) => /^-File$/i.test(a)) ? after(/^-File$/i) : plain[0]; if (f) runScript(f, [], true); }
    } else if ((v === "source" || v === ".") && plain[0]) runScript(plain[0], [], true);
    else if (/\.sh$/i.test(verb)) runScript((t[i] || {}).val, [], true);
    else if (/\.py$/i.test(verb)) runScript((t[i] || {}).val, vals, false); // 台本を直に (uv run s.py・./s.py、監査 12-18)
  }
  for (const d of docs) { if (d.shell) { if (depth < 2) out.push(...writeTargets(d.doc, cwd, depth + 1, false)); } else codeTargets(d.doc, cwd, add); }
  return [...new Set(out)];
}

/** git commit に入るファイル (作業場の頭からの相対)。root = commit を打つ場所 (-C の先か cwd) */
function commitFiles(ecmd, root, ps) {
  const re = (sub, f = "") => new RegExp(fixonly.GITP + sub, f);
  const run = (...a) => { try { return execFileSync("git", ["-C", root, ...a], { encoding: "utf8", windowsHide: true, timeout: 5000, maxBuffer: 1 << 24, stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } };
  const rows = (s) => s.split(/\r?\n/).filter(Boolean);
  const top = run("rev-parse", "--show-toplevel").trim();
  const abs = (f) => path.resolve(root, winPath(f));
  // 道は commit を打つ場所から解く (cwd が src の下でも同じ名前に)
  const rel = (f) => { if (!top) return slash(winPath(f)); const r = slash(path.relative(top, abs(f))); return r && !r.startsWith("..") && !path.isAbsolute(r) ? r : slash(abs(f)); };
  const files = new Set(), pending = [];
  const body = org.bare(ecmd, ps);
  const at = body.search(re(String.raw`commit\b`));
  const seg = at >= 0 ? ((org.segs(body.slice(at))[0] || {}).text || "") : "";
  const w = org.words(seg.replace(re(String.raw`commit\b`), ""));
  const VAL = /^(?:--message|--file|--reuse-message|--reedit-message|--template|--author|--date|--cleanup|--fixup|--squash|--trailer|--pathspec-from-file|-[a-zA-Z]*[mFCct])$/;
  // `git commit … -- <道>` と `git commit … <道>` (= --only) はその道だけ入れる。フォルダーは中の書きかけに開く
  const only = [];
  for (let i = 0, dd = false; i < w.length; i++) {
    const t = w[i];
    if (dd) only.push(t);
    else if (t === "--") dd = true;
    else if (/^\d*[<>]/.test(t)) { if (/^\d*[<>]+$/.test(t)) i++; }
    else if (/^-/.test(t)) { if (VAL.test(t)) i++; }
    else only.push(t);
  }
  const names = only.filter(Boolean);
  if (names.length) { names.forEach((f) => files.add(rel(f))); rows(run("diff", "HEAD", "--name-only", "--", ...names.map(abs))).forEach((f) => files.add(f)); }
  else rows(run("diff", "--cached", "--name-only")).forEach((f) => files.add(f));
  const all = /(?:^|\s)(?:-[b-zA-Z]*a[a-zA-Z]*|--all)(?=\s|$)/.test(seg.replace(re(String.raw`commit\b`), ""));
  if (all) rows(run("diff", "HEAD", "--name-only")).forEach((f) => files.add(f));
  // 同じコマンドの中の git add <道> (フォルダーは中の書きかけ・新しいファイルに開く)
  for (const m of body.matchAll(re(String.raw`add\s+([^;&|\n]+)`, "g"))) {
    const adds = org.words(m[1]).filter((a) => a && !a.startsWith("-") && !/^\d*[<>]/.test(a));
    adds.forEach((f) => { files.add(rel(f)); pending.push(winPath(f)); });
    if (adds.length) rows(run("ls-files", "-m", "-o", "-d", "--exclude-standard", "--full-name", "--", ...adds.map(abs))).forEach((f) => files.add(f));
  }
  return { files: [...files], pending, all, amend: /--amend\b/.test(ecmd) };
}

module.exports = { realPath, writeTargets, commitFiles };
