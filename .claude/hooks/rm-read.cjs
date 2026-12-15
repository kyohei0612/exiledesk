// 消す・動かす系の読み (G-31・G-34)。壊す系の見張り (wreck.cjs の wreckBlock) と許可の窓 (wreck.cjs の asks) が一緒に使う部品。動かす物は無い (読むだけ)。
//   止める側 rmWhy(info, all, ctx)  … 消す・動かす先のどれかが守る根に当たる、解けない道の字に守る名前が在る → "rm" (開きが多すぎて読めない時は "many")
//   許可の窓 rmAsks(info, all, ctx) … 消す系で、先が全部「字で解けて、実の道が通してよい置き場」と言い切れない → true (= 聞く)。
//     通してよい = 使い捨ての置き場の中・repo の中の作り物 (BUILT)・repo の中の書きかけでない 1 ファイル (G-31、12-15 rmwindow1215)
// 先は解いた道で見る (cwd・前の cd・.. ・glob・{a,b}・8.3 の短い名・junction の先)。使い捨ての置き場 (Temp・scratchpad・ExileDesk-preview) は通す。見張りの repo (本体) の中は Temp の下にあっても本体。
// 止める側の解けない道 (1215-R5-1・1215-R5-3・1215-R5-6・1215-R5-7): 同じコマンドで決めた値はどこで決めていても 1 つずつ入れて道として読み、
//   環境の変数 (APPDATA・HOMEDRIVE など) は実の値に開く。それでも解けない語は、字のどこかに守る名前 (.claude・.git・.githooks・node_modules・尻の ExileDesk・Users/<名前>) が在れば止める
const fs = require("fs");
const os = require("os");
const path = require("path");
const cr = require(path.join(__dirname, "cmd-read.cjs"));

const REPO = cr.slash(path.resolve(__dirname, "../..")).replace(/\/+$/, "");
const SAFE_DIR = /ExileDesk-preview|[\\/](Temp|tmp|scratchpad)([\\/]|$)/i;
const lc = (p) => String(p).toLowerCase();
const inside = (p, root) => lc(p) === lc(root) || lc(p).startsWith(lc(root) + "/");
const safeAt = (p) => !!p && SAFE_DIR.test(p) && !inside(p, REPO);
const real = (p) => cr.longName(p); // 在る所まで実の道に (junction・symlink・8.3 の短い名)。無い尻はそのまま
const globRe = (g, any = ".") => new RegExp("^" + String(g).replace(/\[(!?)([^\]]+)\]|[*?]|[.+^${}()|[\]\\]/g, (m, neg, body) => (body != null ? `[${neg ? "^" : ""}${body.replace(/[\\\]^]/g, "\\$&")}]` : m === "*" ? `${any}*` : m === "?" ? any : "\\" + m)) + "$", "i");
// 根の直下で、丸ごと消す・戻すのを止める名前
const TOP = [".git", ".claude", ".githooks", "node_modules", "src", "docs", "scripts", "tests", "server"];
// 守る根とその上・根の直下の守る名前 (glob の道はまずここに当てる = 実物に開く時の 64 本の切りで落とさない)
const guarded = () => { const home = cr.homeDir().replace(/\/+$/, ""), up = (p) => p.split("/").map((_, k, a) => a.slice(0, k + 1).join("/")); return [...up(REPO), ...up(home), ...TOP.map((x) => `${REPO}/${x}`), `${REPO}/.claude/hooks`, `${REPO}/.claude/worktrees`, `${home}/.claude`, `${home}/.claude/projects`]; };
// glob の入る絶対の道を、実物の名前 (と守る名前) に開く。64 本まで
function expandGlob(p) {
  let cur = [];
  for (const [k, seg] of p.split("/").entries()) {
    if (!k) { cur = [seg]; continue; }
    if (!/[*?[]/.test(seg)) { cur = cur.map((c) => `${c}/${seg}`); continue; }
    const re = globRe(seg), next = [];
    for (const c of cur) { let names = []; try { names = fs.readdirSync(`${c}/`); } catch { /* 無い置き場 */ } for (const n of new Set([...names, ...TOP])) if (re.test(n)) next.push(`${c}/${n}`); }
    cur = next.slice(0, 64);
  }
  return cur;
}

// {a,b} の並びを開く (rm -rf <repo>/{.git,src})。1215-R5-4: 開く前に数を見積もり、64 個を超える語は開かず null (= 止める・聞く側。全部開いてから切ると倍々で落ちる)
const BRACE = /\{([^{}]*,[^{}]*)\}/, MANY = "\u0000many";
function braces(t) {
  let n = 1;
  for (const m of String(t).matchAll(/\{([^{}]*,[^{}]*)\}/g)) { n *= m[1].split(",").length; if (n > 64) return null; }
  let out = [String(t)];
  while (out.some((x) => BRACE.test(x))) {
    const next = [];
    for (const x of out) { const m = BRACE.exec(x); if (!m) next.push(x); else for (const a of m[1].split(",")) next.push(x.slice(0, m.index) + a + x.slice(m.index + m[0].length)); if (next.length > 64) return null; }
    out = next;
  }
  return out;
}
// 語を開いた先の字。引用符の中の {a,b} は開かない (シェルも開かない)。引用符の外に並びが残る語 ({.git,"src"}) は開く
const bracesOf = (w) => (!BRACE.test(w.t) || (w.q && !BRACE.test(String(w.raw).replace(/"[^"]*"|'[^']*'/g, ""))) ? [w.t] : braces(w.t));
const both = (ws) => { const out = []; for (const w of ws) { for (const f of new Set([w.t, String(w.raw).replace(/^["']|["']$/g, "")])) out.push(...(bracesOf({ ...w, t: f }) || [MANY])); if (out.length > 2000) return [...out.slice(0, 2000), MANY]; } return out; };

// 消す・動かす道具の先の語 (1215-A2-02)。rm -r・rd /s・Remove-Item -Recurse・rimraf・find -delete / -exec rm・tar --remove-files・mv の元・robocopy /MIR の先・rsync --delete の先・台本の rmSync / rename の字
const PS_REC = /^-r(e(c(u(r(s(e)?)?)?)?)?)?(:.*)?$/i; // -Recurse:$true も (1215-R5-8)
const CMD_FLAG = /^\/\/?[a-z]{1,6}(:\S*)?$/i;
// 台本の字の消す呼び (丸ごと消せる物 = REC)・1 つ消す呼び・動かす呼び (1215-R5-9: remove_tree・rename・move)
const REC_CODE = /\b(?:rmSync|rmdirSync|rm|rmdir|rmtree|removedirs|remove_tree|remove_dir_all)\s*\(|Directory\]::Delete/g, RM_CODE = new RegExp(`${REC_CODE.source}|\\bunlinkSync\\s*\\(`), MV_CODE = /\b(?:rename\w*|move\w*|mv)\s*\(|\bos\.replace\s*\(|Directory\]::Move/;
const codeOf = (info) => info.rest.filter((w) => w.q).map((w) => w.t).concat(cr.REAL_SHELL.test(info.name) ? [] : info.seg.docs.map((d) => d.body)).join("\n"); // heredoc で食わせる台本 (node - <<'E') も
// 1215-R3-4: 管の頭が出すのが「中の名前だけ」か (= 消す道具は今の場所の同じ名前を消す)。ls・dir は Bash なら -d なし、PowerShell なら置き場の語なしの時。
//   strict (置き換えの語 -I{}・read の変数) は、道を出すと分かる頭 (echo・printf・find・道つきの ls) の外も名前だけと見る
//   1215-R4-7: 今の場所は "./." と書く (解いた道で見分けられる形に)
const HERE = "./.", LS_D = /^-[a-zA-Z]*d|^--directory$/, PS_SWITCH = /^-(path|literalpath|lp|r|s|recurse|fo|force|file|directory|hidden|name)$/i;
function namesOnly(pre, strict, ps) {
  const h = pre[0];
  if (!h) return !!strict;
  if (/^(ls|dir|get-childitem|gci)$/.test(h.name)) return ps ? !h.rest.some((w, k) => !/^-/.test(w.t) && (!k || !/^-/.test(h.rest[k - 1].t) || PS_SWITCH.test(h.rest[k - 1].t))) : !h.rest.some((w) => LS_D.test(w.t));
  return !!strict && !/^(echo|printf|find|write-output)$/.test(h.name);
}
// $( … )・` … ` の語の先: 中の道・根を出す呼び・名前だけを出す ls (= 今の場所)
function subTargets(t) {
  const s = /^["']?(?:\$\(([^()]*)\)|`([^`]*)`)(.*?)["']?$/.exec(t);
  if (!s) return [];
  const inner = s[1] ?? s[2], ws = inner.trim().split(/\s+/).map((x) => x.replace(/^["']|["']$/g, "")), bases = ws.filter((x) => /[\\/]|^[A-Za-z]:/.test(x));
  if (/rev-parse\b.*--show-(toplevel|cdup)/.test(inner)) bases.push(REPO, ".");
  if (/^(ls|dir)$/.test(ws[0]) && !ws.some((x) => LS_D.test(x))) bases.push(HERE);
  return bases.map((b) => b + s[3]);
}
// 1215-R5-5: 並びの変数 ${a[@]} の中身 = a=( … ) の語・mapfile -t a < <(ls) が出す名前
function arrayWords(name, ctx) {
  const out = [];
  for (const m of ctx.text.matchAll(new RegExp(`(?<![\\w$])${name}\\+?=\\(([^()]*)\\)`, "g"))) out.push(...m[1].trim().split(/\s+/).filter(Boolean).map((x) => x.replace(/^["']|["']$/g, "")));
  for (const m of ctx.text.matchAll(new RegExp(`(?:mapfile|readarray)\\b[^;\\n|&]*?\\b${name}\\b[^;\\n]*?<\\s*<\\(([^()]*)\\)`, "g"))) { const ws = m[1].trim().split(/\s+/); if (/^(ls|dir)$/.test(ws[0]) && !ws.some((x) => LS_D.test(x))) out.push(HERE); else out.push(...ws.filter((x) => /[\\/]/.test(x))); }
  return out.slice(0, 64);
}
// 先が後から決まる形も候補に足す: for の変数 (for d in <先>; do rm -rf $d)・関数の引数 ($1・$@ = ほかの区切りの道の形の語・set -- の語)・並びの変数・$( … ) の中の道と根を出す呼び
function removals(info, delOnly, all, ctx) {
  const ts = directRemovals(info, delOnly, all), out = [], others = () => (all || []).filter((x) => x !== info);
  for (const t0 of ts) {
    const t = String(t0).replace(/^["']|["']$/g, ""), v = /^\$\{?(\w+|[@*])\}?$/.exec(t), arr = /^\$\{([A-Za-z_]\w*)\[[@*]\]\}$/.exec(t);
    let opened = false; // 字の並びの for の変数は開いた形だけを見る (1215-R4-8: 開けた変数を「決めていない変数」と読まない)
    if (v && /^(\d|[@*])$/.test(v[1])) out.push(...others().flatMap((x) => (x.name === "set" ? x.rest.map((w) => w.t).filter((y) => y !== "--") : x.rest.map((w) => w.t).filter((y) => /[\\/]/.test(y) || TOP.includes(lc(y))))));
    if (arr && ctx) out.push(...arrayWords(arr[1], ctx));
    // 1215-R3-4: 回しの変数 (for <名前> in …・while read <名前>) の入る先。変数だけなら並びの語か管の頭が出す名前、道を足した形 (./$f・<根>/$f) は変数を抜いた道
    for (const m of t.matchAll(/\$\{?([A-Za-z_]\w*)\}?/g)) {
      const src = others().find((x) => (x.name === "for" && x.rest[0] && x.rest[0].t === m[1]) || (x.name === "read" && x.rest.some((w) => w.t === m[1])));
      if (!src) continue;
      const d = t.split(m[0]).join(""), list = src.name === "for" ? src.rest.slice(2).map((w) => w.t) : null, pre = list ? [] : src.pipe.slice(0, src.pipe.indexOf(src));
      // 開いた形だけにするのは、その名前がコマンドの中で for の頭の 1 回しか出ない時 (体の中で決め直す d=~・read d が在れば元の語も残す = 聞く)
      const once = (all || [info]).reduce((k, x) => k + x.words.filter((w) => new RegExp(`(?<![\\w-])${m[1]}(?!\\w)`).test(String(w.t).replace(/\$\{?\w+\}?/g, ""))).length, 0) === 1;
      if (list && list.every((x) => !/[$`]/.test(x))) { opened = once; out.push(...list.slice(0, 64).map((x) => t.split(m[0]).join(x))); }
      else if (d) out.push(d);
      else out.push(...(list ? list.flatMap((x) => [x, ...subTargets(x)]) : namesOnly(pre, true, info.ps) ? [HERE] : pre.flatMap((p) => p.words.map((w) => w.t))));
    }
    if (!opened) out.push(t0);
    out.push(...subTargets(t));
    if (out.length > 4000) return [...out.slice(0, 4000), MANY];
  }
  return out;
}
// 管で先が流れて来る元: 自分が xargs の時は自分、xargs の中のシェルの字 (xargs -I{} sh -c 'rm -rf {}'・xargs sh -c 'rm -rf "$@"' _) の時は外の xargs (1215-R5-5)
const feedOf = (info) => { let x = info; for (let k = 0; x && !x.xargs && k < 6; k++) x = x.up; return x && x.xargs ? x : null; };
const POSN = /^\$(?:\{?[@*\d]\}?)$/;
const recursive = (info) => { const n = info.name, t = info.rest.map((w) => w.t); return n === "rm" ? t.some((x) => /^-[a-zA-Z]*[rR]/.test(x) || /^--r/.test(x)) : /^(rd|rmdir|remove-item|ri|del|erase)$/.test(n) ? t.some((x) => /^\/\/?s$/i.test(x) || PS_REC.test(x)) : /^(rimraf|del-cli|trash)$/.test(n); };
const findKills = (t, mv) => t.includes("-delete") || t.some((x, k) => /^-(exec|execdir|ok|okdir)$/.test(x) && (mv ? /^(rm|rmdir|mv|shred)$/ : /^(rm|rmdir|shred)$/).test(cr.baseName(t[k + 1] || "")));
const tarArgs = (info) => info.rest.filter((w, k) => !/^-/.test(w.t) && !(k > 0 && /^(-[a-zA-Z]*f|--file)$/.test(info.rest[k - 1].t))); // tar --remove-files の入れる物 (-f の次は書庫)
function directRemovals(info, delOnly, all) {
  const n = info.name, r = info.rest, t = r.map((w) => w.t);
  // PowerShell で先が無く管でもない時は、次のかっこの中の呼びの語が先 (Remove-Item -Recurse (Join-Path <根> src))
  const nextSeg = (own) => { if (own.length || !info.ps || !all || info.pipe.indexOf(info) > 0) return []; const nx = all[all.indexOf(info) + 1], ws = nx ? nx.rest.map((w) => w.t).filter((x) => !/^-/.test(x)) : []; return [...ws, ws.join("/")].filter(Boolean).map((x) => ({ t: x, raw: x })); };
  const args = (cmdStyle) => r.filter((w) => !/^-/.test(w.t) && !(cmdStyle && CMD_FLAG.test(w.t)));
  // 管で先が流れて来る形 (xargs rm・PowerShell の … | Remove-Item) は、管の前の区切りの語を先として見る。
  //   1215-R2-10: 管の頭が中の名前だけを出す (ls・dir) 時は、今の場所の同じ名前を消す = 先は今の場所
  //   1215-R3-4: 置き換えの語つきの xargs (-I{}・-i・--replace) は、語の入る引数から語を抜いた道が先 (./{}・$PWD/{}・<根>/{} = その置き場の中身。語だけなら管の頭が出す名前)。置き場を語に書いた <一時の置き場>/{} は通る
  const fx = feedOf(info), src = fx || info, pre = src.pipe.slice(0, src.pipe.indexOf(src)), rep = fx ? fx.xrep : null, DOT = { t: HERE, raw: HERE };
  const flow = () => pre.flatMap((p) => p.words).concat(fx && all ? all.filter((x) => x.fed && x !== info).flatMap((x) => x.words) : []); // 管の前の語と、紙に書いて xargs -a で食わせる字 (1215-R3-6)
  const fromPipe = () => flow().concat(namesOnly(pre, false, info.ps) ? [DOT] : []);
  const piped = (always) => (!rep && (always || info.xargs) ? fromPipe() : []);
  const repl = (own) => (rep ? own.filter((w) => w.t.includes(rep)).flatMap((w) => { const d = w.t.split(rep).join(""); return d ? [{ t: d, raw: d }] : namesOnly(pre, true, info.ps) ? [DOT] : flow(); }) : []);
  const posn = (own) => (fx && fx !== info && own.some((w) => POSN.test(w.t)) ? fromPipe() : []); // xargs の中のシェルの "$@"・$1
  const fed = (own, always) => both(own.concat(piped(always), repl(own), posn(own), nextSeg(own)));
  const psPipe = (own) => info.ps && pre.length > 0 && own.every((w) => /^[$}]/.test(w.t)); // PowerShell の ls | rm -r・| % { Remove-Item $_ -Recurse }
  if (n === "rm") return recursive(info) ? fed(args(false), psPipe(args(false))) : [];
  if (/^(rd|rmdir|remove-item|ri|del|erase)$/.test(n)) return recursive(info) ? fed(args(true), args(true).every((w) => /^[$}]/.test(w.t))) : [];
  if (/^(rimraf|del-cli|trash)$/.test(n)) return fed(args(false), false);
  if (n === "tar" && t.includes("--remove-files")) return fed(tarArgs(info), false);
  if (n === "find" && findKills(t, !delOnly)) {
    const k = t.findIndex((x) => /^[-(!]/.test(x)), st = r.slice(0, k < 0 ? r.length : k);
    const starts = (st.length ? both(st.concat(repl(st))) : info.xargs && !rep ? both(fromPipe()) : ["."]);
    const names = t.map((x, j) => (/^-i?name$/.test(x) ? t[j + 1] : null)).filter(Boolean);
    if (!names.length) return starts;
    // -name で絞る時は、その名前 (glob なら当たる守る名前) が先
    return starts.flatMap((s) => names.flatMap((nm) => (/[*?[]/.test(nm) ? TOP.filter((x) => globRe(nm).test(x)) : [nm]).map((c) => `${s.replace(/[\\/]+$/, "")}/${c}`)));
  }
  if (cr.SHELL.test(n)) {
    const code = codeOf(info);
    // 字の先。頭が区切りで守る名前の字 ('/.claude' = 何かにつないだ尻) は、頭の解けない道として名前で見る
    if (RM_CODE.test(code) || (!delOnly && MV_CODE.test(code))) return [...code.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((m) => m[2]).filter((x) => /[\\/]|^[.~]/.test(x) || TOP.includes(lc(x))).slice(0, 400).map((x) => (/^[\\/]+(?:\.claude|\.git|\.githooks|node_modules)(?:[\\/]|$)/i.test(x) ? `$_${x}` : x));
  }
  if (delOnly) return [];
  if (/^(mv|move-item|move|mi|ren|rename-item)$/.test(n)) { const a = args(false), to = t.some((x) => /^(-t|--target-directory(=.*)?)$/.test(x)); return fed(to ? a : a.slice(0, -1), false); }
  if (n === "robocopy") { const p = args(true); return t.some((x) => /^\/\/?(mir|purge)$/i.test(x)) ? both(p.slice(1, 2)) : t.some((x) => /^\/\/?mov/i.test(x)) ? both(p.slice(0, 1)) : []; }
  if (n === "rsync" && t.some((x) => /^--(delete|remove-source)/.test(x))) return both(args(false).slice(-1));
  return [];
}

const DOTS = /^(?:\.{1,2}(?:[\\/]+|$))+$/; // . と .. だけの道。後ろは区切りか終わり = 読み方は 1 通り (1215-R1-4)
const DOTSEG = /(?:^|[\\/"'=:\s])\.\.(?:[\\/"'\s]|$)/; // 道の段としての ..
const DEV = /^[\\/]{2}[?.][\\/]/, TAIL = /(^|[\\/])ExileDesk([\\/](\.git|node_modules|\.claude|src|docs|scripts))?[\\/]*$/i;
const ANYNAME = /(?:^|[\\/])(?:\.claude|\.git|\.githooks|node_modules)(?:[\\/]|$)/i, USERS_TAIL = /(?:^|[\\/])Users(?:[\\/]+[^\\/$%*?]+)?[\\/]*$/i;
const named = (t) => ANYNAME.test(t) || TAIL.test(t) || USERS_TAIL.test(t);
const VAR_IN = /(?<=[^\\/\s])\$(?:\{\w+\}|[A-Za-z_]\w*)|\$(?:\{\w+\}|[A-Za-z_]\w*)(?=[^\\/\s])/g;
const VAR_LAST = /[\\/]+\$(?:\{[^{}]*\}|[A-Za-z_]\w*)[\\/]*$/; // 道の最後の語が変数だけ (<根>/$c)
const MKTEMP = /\$\(\s*mktemp\s+-d(?:\s+-t\s+[\w.-]+)?\s*\)/g;
// 家・repo・今の場所を指す変数 (頭に在って尻が無い・親に上がる形は止める)。%名前% は名前を問わない
const HOMEV = "HOME|USERPROFILE|APPDATA|LOCALAPPDATA|HOMEDRIVE|HOMEPATH|SYSTEMDRIVE|SYSTEMROOT|WINDIR|PROGRAMFILES|PROGRAMDATA|ALLUSERSPROFILE|PUBLIC|ONEDRIVE|CLAUDE_PROJECT_DIR|OLDPWD|PWD|INIT_CWD";
const HOME_HEAD = new RegExp(String.raw`^((?:\$\{(?:env:)?(?:${HOMEV})\}|\$(?:env:)?(?:${HOMEV})(?!\w)|%\w+%)+)([\s\S]*)$`, "i");
const homeHead = (t) => { const m = HOME_HEAD.exec(t); return !!m && (/^[\\/]*$/.test(m[2]) || DOTSEG.test(m[2])); };
// 実の値が分かる環境の変数は開いて道として読む。同じコマンドの中で決め直している名前は開かない (shadow = 解けない物として読む)
const ENVN = "APPDATA|LOCALAPPDATA|HOMEDRIVE|HOMEPATH|SYSTEMDRIVE|SYSTEMROOT|WINDIR|PROGRAMFILES|PROGRAMDATA|ALLUSERSPROFILE|PUBLIC|CLAUDE_PROJECT_DIR|USERPROFILE|HOME|TEMP|TMP|TMPDIR|PWD", OLD_ENV = /^(HOME|USERPROFILE|TEMP|TMP|TMPDIR|PWD)$/;
const ENV_RE = new RegExp(String.raw`\$\{(?:env:)?(${ENVN})\}|\$(?:env:)?(${ENVN})(?!\w)|%(${ENVN})%`, "gi");
function openEnv(t, dir, ctx, only) {
  let had = false, shadow = false;
  const out = String(t).replace(ENV_RE, (m, a, b, c) => {
    const N = (a || b || c).toUpperCase();
    if (ctx && ctx.set(N)) { shadow = true; return m; }
    if (only && (!only.test(N) || (/^T/.test(N) && !process.env[N]))) return m;
    const v = /^(HOME|USERPROFILE)$/.test(N) ? cr.homeDir() : /^(TEMP|TMP|TMPDIR)$/.test(N) ? cr.slash(os.tmpdir()) : N === "PWD" ? dir : process.env[N] ? cr.slash(process.env[N]) : null;
    if (!v) return m;
    if (!OLD_ENV.test(N)) had = true;
    return v.replace(/\/+$/, "");
  });
  return { t: out, had, shadow };
}
// 同じコマンドの字の読み (区切りを全部集めた後に 1 回)。vals = 名前ごとの、どこかで決めた字の値の全部
const ASSIGN = /(?:^|[\s;&|(){])\$?([A-Za-z_]\w*)\s*=\s*("[^"]*"|'[^']*'|\$\([^()]*\)[^\s;&|)]*|[^\s;&|)]+)/g;
function ctxOf(cmd, all, ps) {
  const text = String(cmd), vals = Object.create(null), memo = new Map();
  for (const m of text.matchAll(ASSIGN)) { const v = m[2].replace(/^(["'])([\s\S]*)\1$/, "$2"), a = vals[m[1]] || (vals[m[1]] = []); if (a.length < 8 && v.length < 2000 && !a.includes(v)) a.push(v); }
  const test = (k, re) => { if (!memo.has(k)) memo.set(k, re().test(text)); return memo.get(k); };
  // movesAt = その区切りと同じシェル (と外側のシェル) に、今の場所を言い切れなくする物が在るか (ほかの区切りの引用符の中の台本の字は別のシェル)
  const movesAt = (info) => { const ups = new Set(); for (let u = info.up || null, k = 0; k < 8; u = u.up || null, k++) { ups.add(u); if (!u) break; } return all.some((x) => x.moves && ups.has(x.up || null)); };
  return { text, ps, vals, depth: 0, movesAt, dots: all.some((x) => x.all.some((w) => DOTSEG.test(w.t))),
    set: (N) => test(`s:${N}`, () => new RegExp(`(?<![\\w$.-])${N}\\s*\\+?=|env:${N}\\s*=|\\b(?:read|unset|export|declare|local|typeset|printf\\s+-v|set|sv|set-variable|set-item|si)\\b[^;|&\\n]*\\b${N}\\b`, "i")),
    touched: (n) => test(`t:${n}`, () => new RegExp(`(?<![\\w$/\\\\.-])${n}(?![\\w/\\\\.]|\\s*\\+?=)`)) };
}
// ${変数%型}・${変数:-既定}・${変数:0:n}・${!名前} の形 (1215-R5-6): 家・repo・今の場所を指しうる変数を削る形と ${!名前} は止める。既定の値は道として読む。
//   返り = true (止める) か、形を外した読みの候補 (変数そのもの・既定の値)。その形が無ければ null
const PARAM = /\$\{(!?)((?:env:)?[A-Za-z_]\w*|[@*#?]|\d+)(\[[^\]]*\])?([^}]*)\}/g;
function paramForms(t, dir, ctx) {
  const outs = [""];
  let k = 0, odd = false;
  for (const m of t.matchAll(PARAM)) {
    const lit = t.slice(k, m.index), [all, bang, name, idx, op] = m, alt = [];
    k = m.index + all.length;
    if (!bang && !op && !idx) { alt.push(all); }
    else if ((odd = true) && bang) return true;
    else if (!op) alt.push(`$${name}`);
    else if (/^:?[-=+]/.test(op)) alt.push(`$${name}`, op.replace(/^:?[-=+]/, ""));
    else {
      if (new RegExp(`^(?:${HOMEV})$`, "i").test(name)) return true;
      // 字で決めた値を削る形: 値とその上の段のどれかが守る根なら止める (削った先は上の段のどれか)
      for (const v of ((ctx && ctx.vals[name]) || []).slice(0, 4)) { const p = /[$`]/.test(v) ? null : cr.resolveAt(dir, v); if (p && p.split("/").some((_, j, a) => j > 0 && hitPath(a.slice(0, j + 1).join("/")))) return true; }
      alt.push(`$${name}`);
    }
    const next = [];
    for (const o of outs) for (const a of alt) next.push(o + lit + a);
    outs.splice(0, outs.length, ...next.slice(0, 16));
  }
  return odd ? outs.map((o) => o + t.slice(k)) : null;
}
// 解いた道が守る根に当たるか (1215-A2-01): repo・家と同じか上 (/ ・C:/ ・~ ・..)、repo (と中の作業場) の .git・.claude の中と根の直下の置き場、家の .claude・会話の記録とメモの置き場
function hitPath(p) {
  const home = cr.homeDir().replace(/\/+$/, ""), hc = `${home}/.claude`;
  if (inside(REPO, p) || inside(home, p) || lc(p) === lc(hc)) return true;
  if (inside(p, REPO)) {
    let r = p.slice(REPO.length + 1).split("/");
    if (lc(r[0]) === ".claude" && lc(r[1] || "") === "worktrees" && r.length >= 3) { if (r.length === 3) return true; r = r.slice(3); } // 作業場の中は作業場を根として見る
    const top = lc(r[0]);
    if (top === ".git") return true;
    if (top === ".claude") return r.length <= 2 || lc(r[1]) === "hooks";
    return r.length === 1 && TOP.includes(top);
  }
  if (inside(p, hc)) { const r = p.slice(hc.length + 1).split("/"); return lc(r[0]) === "projects" && (r.length <= 2 || (r.length === 3 && /^memory/i.test(r[2]))); }
  return false;
}
// 解けない変数の入る語 (1215-R5-1・1215-R5-7)
function unresolved(t, et, dir, lit, ctx) {
  const names = [...new Set([...et.matchAll(/\$\{?([A-Za-z_]\w*)\}?/g)].map((m) => m[1]))].slice(0, 3);
  const known = !!ctx && names.length > 0 && names.every((n) => (ctx.vals[n] || []).length);
  // 同じコマンドの字で決めた値 (かっこ・if・for の体の中の決めも) を 1 つずつ入れて道として読む
  if (ctx && ctx.depth < 2) for (const n of names) for (const v of (ctx.vals[n] || []).slice(0, 4)) {
    ctx.depth++;
    const h = removeHit(et.replace(new RegExp(`\\$\\{${n}\\}|\\$${n}(?!\\w)`, "g"), () => v), dir, lit, ctx);
    ctx.depth--;
    if (h) return true;
  }
  // 値を字で追えない変数 (決めが無い・read / for などが触る・$1・$@・$( )): 字に守る名前が在る・家を指す変数が頭・コマンドのどこかに .. が在る (変数に .. を入れて上がれる) なら止める
  if (!known || names.some((n) => ctx.touched(n)) || /\$(?:\{?[@*\d]|\()|`/.test(et)) {
    if (named(t) || homeHead(t) || (ctx && ctx.dots)) return true;
  }
  // 名前の中の変数 (.git${Z}・s${Z}rc = 無ければ空) は空に開いた形でも見る (1215-R1-1)
  const e = et.replace(VAR_IN, "");
  if (e !== et && !/[$`]/.test(e) && removeHit(e, dir, true, ctx)) return true;
  // 1215-R4-8: 最後の語が決めていない変数だけの道 (<根>/$c・src/$d・$HOME/$c) は、変数が空なら親そのもの = 親で見る
  if (VAR_LAST.test(et)) return removeHit(et.replace(VAR_LAST, "") || "/", dir, lit, ctx);
  return TAIL.test(t) || (!/^([$%~\\/]|[A-Za-z]:)/.test(t) && (DOTS.test(t) || TOP.includes(lc(t.replace(/^\.[\\/]+/, "").replace(/[\\/]+$/, "")))));
}
// 先が守る根に当たるか。解けない道は止める側へ (名前で見る)
function removeHit(raw, dir, lit, ctx) {
  let t = String(raw).replace(/^["']|["']$/g, "");
  if (t === MANY || (t.length > 2000 && /[$`{*?[%]/.test(t))) return true; // 長すぎて開く物の入る語は読まずに止める側
  if (!(ctx && /TMPDIR/.test(ctx.text))) t = t.replace(MKTEMP, () => `${cr.slash(os.tmpdir())}/tmp.mktemp`);
  // 1215-R5-10: 尻が glob だけの語 (根/* ・根/*/ ・根/?* ・根/[!.]*) は根と同じ
  if (!lit) { const k = t.replace(/[\\/]+$/, ""), cut = Math.max(k.lastIndexOf("/"), k.lastIndexOf("\\")); if (/^(?:\*|\?|\[[^\]\\/]*\])+$/.test(k.slice(cut + 1))) t = k.slice(0, cut + 1) || "."; }
  if (!t) return false;
  // 1215-R1-1: 長い道の頭 (\\?\ ・\\.\) は剥いだ形で見る (頭の ? を glob と読まない)。解けない装置の道 (\\?\GLOBALROOT…) は止める側
  if (DEV.test(t)) { t = cr.devPath(t); if (DEV.test(t)) return true; }
  const alt = t.includes("${") ? paramForms(t, dir, ctx) : null;
  if (alt) return alt === true || alt.some((x) => x !== t && removeHit(x, dir, lit, ctx));
  const e = openEnv(t, dir, ctx);
  if (!lit && !e.shadow && /[*?[]/.test(e.t)) { // glob (.g*・s?c・[s]rc・置き場の所の *) は、当たる実物の名前と守る名前に開く
    const g = cr.resolveAt(dir, e.t);
    if (g) { const re = globRe(g, "[^/]"); return guarded().some((x) => re.test(x)) || expandGlob(g).some((x) => removeHit(x, null, true, ctx)); }
    const k = Math.max(t.lastIndexOf("/"), t.lastIndexOf("\\")), d = t.slice(0, k + 1), re = globRe(t.slice(k + 1));
    return (!/[*?[]/.test(d) && TOP.filter((x) => re.test(x)).some((x) => removeHit(d + x, dir, true, ctx))) || (/[$`]|%\w+%/.test(e.t) && named(t.replace(/[*?[\]]/g, "")));
  }
  const p = e.shadow ? null : cr.resolveAt(dir, e.t);
  if (!p) {
    if (cr.oddHead(t)) return true; // 1215-R3-1・1215-R3-5: 解けない頭の道 (~- ・知らない ~名前・/proc/…) は止める側
    if (e.shadow || /[$`]|%\w+%/.test(e.t)) return unresolved(t, e.t, dir, lit, ctx);
    // 1215-R5-3: 場所が分からない相対の道は名前で (字のどこかの守る名前・. と .. だけ・根の直下の守る名前)
    return named(t) || (!/^([~\\/]|[A-Za-z]:)/.test(t) && (DOTS.test(t) || TOP.includes(lc(t.replace(/^\.[\\/]+/, "").replace(/[\\/]+$/, "")))));
  }
  if (p.startsWith("//")) return TAIL.test(p); // ほかの PC・共有の道 (\\<名前>\<共有>\…) は名前の尻で
  const rp = real(p);
  if (hitPath(p) || (rp !== p && hitPath(rp))) return true;
  // 1215-R5-1: 環境の変数で書いた頭は、実の値で解けても字でも見る。変数そのもの・親に上がる形は止める。字の守る名前は、実の道が使い捨ての置き場の下で .. の無い時だけ道の結果のまま
  return e.had && (homeHead(t) || (!(safeAt(rp) && !DOTSEG.test(t)) && named(t)));
}

// G-31 の広い消し: 消す先が ~・.・..・*・$HOME・変数だけ・ドライブの根とその 1 段下・ユーザーの家とその 1 段下・それらの中の * 全部・node_modules
function wideRemove(raw, dir) {
  const t = String(raw).replace(/^["']|["']$/g, "").replace(/[\\/]\*$/, "").replace(/[\\/]+$/, "");
  if (!t || /^(~|\*|\.\.?|(\.\.[\\/])*\.\.|(?:\$\{?\w+\}?[\\/]*)+|\$env:\w+|%\w+%)$/i.test(t) || /(^|[\\/])node_modules$/i.test(t)) return true; // 変数だけを並べた道 ($S/$c) も変数だけの先 (1215-R4-8)
  const p = cr.resolveAt(dir, t);
  if (!p) return DEV.test(t) || cr.oddHead(t) || DOTS.test(t); // 解けない装置の道・解けない頭の道 (~- ・知らない ~名前・/proc/…) は聞く側 (1215-R1-1・1215-R3-1)
  const parts = p.split("/").filter(Boolean);
  return parts.length <= 1 || (/^users$/i.test(parts[1]) ? parts.length <= 4 : parts.length <= 2);
}

/** 止める側: この区切りが守る物を消す・動かすか ("rm"・開きが多すぎて読めない時は "many"・当たらなければ null) */
function rmWhy(info, all, ctx) {
  const ts = removals(info, false, all, ctx);
  if (!ts.length) return null;
  if (ts.includes(MANY)) return "many";
  return ts.some((t) => info.dirs.some((d) => removeHit(t, d, false, ctx))) ? "rm" : null;
}

// ---- 許可の窓 (G-31): 消す系は「言い切れる時だけ」許す (1215-R5-2・1215-R5-5〜1215-R5-8) ----
// 12-15 rmwindow1215: 丸ごと消しを自動で許す置き場は 2 つだけ。ほか (repo の中の data-cache・progress・書きかけ・repo の外の置き場) は聞く
//   ① 使い捨ての置き場の中 (TEMP_ROOTS より下。根そのもの = 置き場を丸ごと は聞く)・共有メモの local_<id>/<何か> より下 (noteBelow)
//   ② repo (と中の作業場) の中の作り直せる作り物 (builtAt: .gitignore の dist・dist-<名前>・node_modules 直下の .vite・.vite-temp、scratchAt: _tmp*・server/web/.wrangler)
//   ③ repo の中の書きかけでない 1 ファイル (fileWord・dirtyAny)
const BUILT_SEG = /^dist(?:-[\w.-]+)?$/i, VITE_SEG = /^\.vite(?:-temp)?$/i, KEEP_SEG = /^(?:data-cache|progress|\.git|\.claude|\.githooks)$/i;
// ① の根 = この PC の一時の置き場 (os.tmpdir()・LOCALAPPDATA の Temp・家の AppData/Local/Temp) と家の隣の ExileDesk-preview。名前に temp・tmp の段が在るだけの置き場 (~/Documents/temp) は外 (rmwindow1215 レビュー A-L1)
const TEMP_ROOTS = () => [os.tmpdir(), process.env.LOCALAPPDATA && `${process.env.LOCALAPPDATA}/Temp`, `${cr.homeDir()}/AppData/Local/Temp`, `${REPO}-preview`, `${path.dirname(REPO)}/ExileDesk-preview`, `${cr.homeDir()}/ExileDesk-preview`].filter(Boolean).map((x) => cr.slash(x).replace(/\/+$/, ""));
const tempBelow = (p) => !!p && safeAt(p) && TEMP_ROOTS().some((r) => inside(p, r) && lc(p) !== lc(r));
// repo の根 (中の作業場はその根) から見た段。repo の外は null
function workRel(p) {
  if (!inside(p, REPO) || lc(p) === lc(REPO)) return null;
  let r = p.slice(REPO.length + 1).split("/").filter(Boolean);
  if (lc(r[0]) === ".claude" && lc(r[1] || "") === "worktrees" && r.length >= 3) r = r.slice(3);
  return r;
}
function builtAt(p) {
  const r = workRel(p);
  if (!r || !r.length || r.some((x) => KEEP_SEG.test(x)) || /^(src|docs|scripts|tests)$/i.test(r[0])) return false; // 書いた物の置き場の下の dist は作り物と見ない (レビュー A-L2)
  const k = r.findIndex((x, j) => BUILT_SEG.test(x) || (j > 0 && VITE_SEG.test(x) && lc(r[j - 1]) === "node_modules"));
  if (k < 0) return false;
  const nm = r.findIndex((x) => lc(x) === "node_modules"); // 入れた包みの中の dist は作り物と見ない
  return nm < 0 || nm > k || (nm === k - 1 && VITE_SEG.test(r[k]));
}
// 自分の試しの置き場 (_tmp・_tmp6・_old.tmp の名前の段) と preview の組み (server/web/.wrangler) も作り物と同じに見る (レビュー B-3)
const SCRATCH_SEG = /^_(?:tmp[\w.-]*|old\.tmp)$/i;
const scratchAt = (p) => { const r = workRel(p); if (!r || r.some((x) => KEEP_SEG.test(x) || lc(x) === "node_modules")) return false; return r.some((x) => SCRATCH_SEG.test(x)) || (r.length >= 3 && lc(r[0]) === "server" && lc(r[1]) === "web" && lc(r[2]) === ".wrangler"); };
// 共有メモの置き場 (…/Claude/side-session-notes/local_<id>/<何か> より下)。置き場の根・local_<id> そのもの・戻しの控え (*backup*)・当てる束 (*payload*) は外 (レビュー B-2)
const NOTE_ROOTS = () => [process.env.APPDATA, `${cr.homeDir()}/AppData/Roaming`, process.env.LOCALAPPDATA && `${process.env.LOCALAPPDATA}/../Roaming`].filter(Boolean).map((x) => `${cr.slash(path.resolve(x))}/Claude/side-session-notes`);
const noteBelow = (p) => NOTE_ROOTS().some((root) => { if (!inside(p, root)) return false; const r = p.slice(root.length + 1).split("/").filter(Boolean); return r.length >= 2 && /^local_[\w-]+$/i.test(r[0]) && !/backup|payload/i.test(r[1]); });
const okAt = (p) => tempBelow(p) || builtAt(p) || scratchAt(p) || noteBelow(p);
// 字の道が、解いた道も実の道も、広い消し・守る根でなく、上の ①② と言い切れるか。glob は、glob より前の置き場が ①② と言い切れる時だけ (tempOnly = ① だけ)
const SURE_ENV = /^(HOME|USERPROFILE|TEMP|TMP|TMPDIR)$/;
function surePath(t0, dir, ctx, tempOnly) {
  let t = openEnv(String(t0), dir, ctx, SURE_ENV).t, glob = false;
  if (!t || t.length > 2000 || /[$`{}]|%\w+%/.test(t) || cr.oddHead(t) || DEV.test(t)) return false; // 解けない変数・${…}・$@・{ }・%名前%
  const g = t.search(/[*?[\]]/);
  // glob の後ろの .. (dist/*/../../data-cache・<Temp>/*/../../..) と尻の / (dist/*/ = junction の先の中身) は、glob の手前の置き場で言い切れない (rmwindow1215 レビュー A-H1・A-H2・A-M3)
  if (g >= 0 && (DOTSEG.test(t.slice(g)) || /[\\/]$/.test(t))) return false;
  if (g >= 0) { const cut = Math.max(t.lastIndexOf("/", g), t.lastIndexOf("\\", g)); t = cut < 0 ? "." : t.slice(0, cut) || "/"; glob = true; }
  const p = cr.resolveAt(dir, t);
  if (!p || p.startsWith("//")) return false;
  const rp = real(p);
  if (tempOnly) return tempBelow(p) && tempBelow(rp) && !hitPath(rp);
  return [p, rp].every((x) => (glob || !wideRemove(x, null)) && !hitPath(x) && okAt(x));
}
const sureWord = (w, dir, ctx, tempOnly) => { if (w.sub) return false; const b = bracesOf(w); return !!b && b.every((t) => !wideRemove(t, dir) && surePath(t, dir, ctx, tempOnly)); };
// ③ repo の中の 1 ファイル (丸ごと消しの旗つきでも、先が今在るふつうのファイル 1 つ) は、git の書きかけ (status に出る M・?? など) の時だけ聞く。
//   返り = repo の中の道の並び (書きかけを見る物)・[] (repo の外)・null (字で解けない・ファイルでない)。loose = 解けない語は飛ばす (旗なしの rm -f の今までの形)
function fileWord(w, dir, ctx, loose) {
  if (w.sub) return loose ? [] : null;
  const b = bracesOf(w); if (!b) return loose ? [] : null;
  const out = [];
  for (const t0 of b) {
    const t = openEnv(String(t0).replace(/^["']|["']$/g, ""), dir, ctx, SURE_ENV).t;
    const odd = !t || /[$`{}]|%\w+%/.test(t) || cr.oddHead(t) || DEV.test(t), p = odd ? null : cr.resolveAt(dir, t);
    if (!p || p.startsWith("//")) { if (loose) continue; return null; }
    const rp = real(p), rel = workRel(rp) || workRel(p);
    if (!rel) continue;
    if (/[*?[\]]/.test(t)) { if (loose) { out.push(p); continue; } return null; } // 旗なしの glob は git の pathspec のまま見る
    let st = null; try { st = fs.lstatSync(rp); } catch { /* 無い */ }
    if (!st || !st.isFile()) { if (loose) continue; return null; }
    out.push(rp);
  }
  return out;
}
// 作業場 (repo か .claude/worktrees/<名前>) ごとに git status を引き、どれかが書きかけなら true。読めない時も true (聞く側)。
//   自分の試しの新しいファイル (?? で名前が _ で始まる物) は書きかけと見ない (レビュー B-1)。同じ問いの答えは覚えて 2 回目は引かない (B-6)
const dirtyMemo = new Map();
function dirtyAny(ps) {
  if (!ps.length) return false;
  const key = ps.join("\n");
  if (!dirtyMemo.has(key)) dirtyMemo.set(key, dirtyRead(ps));
  return dirtyMemo.get(key);
}
function dirtyRead(ps) {
  const roots = new Map();
  for (const p of ps) { const m = new RegExp(`^(${REPO.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:/\\.claude/worktrees/[^/]+)?)/(.+)$`, "i").exec(p); if (!m) continue; const k = m[1]; if (!roots.has(k)) roots.set(k, []); roots.get(k).push(m[2]); }
  try {
    for (const [root, rels] of roots) {
      const out = require("child_process").execFileSync("git", ["-C", root, "status", "--porcelain", "-z", "--untracked-files=all", "--", ...rels.slice(0, 64).map((r) => (/[*?[]/.test(r) ? `:(glob)${r}` : `:(literal)${r}`))], { encoding: "utf8", windowsHide: true, timeout: 4000, stdio: ["ignore", "pipe", "ignore"] });
      if (rels.length > 64) return true;
      const ent = out.split("\0").filter(Boolean);
      for (let k = 0; k < ent.length; k++) {
        const xy = ent[k].slice(0, 2), f = ent[k].slice(3);
        if (/^[RC]/.test(xy)) k++; // 名前を変えた物は次の語が元の名前
        if (!(xy === "??" && /^_/.test(path.posix.basename(f)))) return true;
      }
    }
  } catch { return true; }
  return false;
}
const ONE_RM = /^(rm|unlink|del|erase|remove-item|ri)$/;
// PowerShell の、値を取る旗の次の語は消す先でない (Remove-Item -ErrorAction SilentlyContinue)。-Include / -Exclude / -Filter は消す物を狭める側なので落としてよい
const PS_VAL = /^-(erroraction|ea|warningaction|wa|informationaction|infa|errorvariable|ev|warningvariable|wv|outvariable|ov|include|exclude|filter|stream|credential)$/i;
// 中の名前だけを出すと言い切れる管の頭: Bash の ls・dir 1 つで、-d が無く、置き場の語が字 (glob・.. ・変数なし)。bare = 置き場の語も無い (今の場所の名前だけ)
const lsOnly = (pre, ps, bare) => !ps && pre.length === 1 && /^(ls|dir)$/.test(pre[0].name) && !pre[0].wrapped && pre[0].rest.every((w) => !w.sub && !LS_D.test(w.t) && (bare ? /^-/.test(w.t) : !/[$`*?[\]{}]|(?:^|[\\/])\.\.(?:[\\/]|$)/.test(w.t)));
function rmAsks(info, all, ctx) {
  const n = info.name, t = info.rest.map((w) => w.t), ps = info.ps;
  const code = cr.SHELL.test(n) ? codeOf(info) : "";
  const kind = recursive(info) ? "rm" : n === "tar" && t.includes("--remove-files") ? "tar" : n === "find" && findKills(t, false) ? "find" : code && RM_CODE.test(code) ? "code" : null;
  const dir = info.dirs.length === 1 ? info.dirs[0] : null; // 今の場所が疑いなく読めた時だけ相対の道を解く
  if (!kind) {
    // 旗なしの 1 ファイル消し: 今までどおり許す。ただし repo の中の書きかけ (③) は聞く。解けない語は今までどおり見ない
    if (!ONE_RM.test(n)) return false;
    // repo の中に居る時 (今の場所のどれかが repo の中・読めない) は、流し込み (xargs・PowerShell の管)・$( )・解けない語の先は言い切れない = 聞く (レビュー A-M1)
    const inRepo = !info.dirs.length || info.dirs.some((d) => !!d && (lc(d) === lc(REPO) || !!workRel(d)));
    if (feedOf(info) || (ps && info.pipe.indexOf(info) > 0)) return inRepo;
    // PowerShell の並べた先 (a,b・'a','b') は 1 つずつに割る (レビュー B-4)
    const ws1 = info.rest.filter((w, j) => !/^-/.test(w.t) && !CMD_FLAG.test(w.t) && !(ps && j > 0 && PS_VAL.test(info.rest[j - 1].t)))
      .flatMap((w) => (ps && !w.sub && /,/.test(String(w.raw)) ? String(w.raw).split(",").map((x) => x.trim().replace(/^["']|["']$/g, "")).filter(Boolean).map((x) => ({ t: x, raw: x })) : [w]));
    // 解けない = $( )・` `・%名前%・同じコマンドの字で値を決めていない (か read / for が触る) 変数。S=<道>; rm -f $S/x は解ける
    const odd1 = (w) => { if (w.sub) return true; const t = openEnv(String(w.t), dir, ctx, SURE_ENV).t; if (/`|%\w+%|\$\(/.test(t)) return true; return [...t.matchAll(/\$\{?([A-Za-z_]\w*|[@*\d])\}?/g)].some((m) => { const v = ctx.vals[m[1]] || []; return !v.length || v.some((x) => /[$`]/.test(openEnv(x, dir, ctx, SURE_ENV).t)) || ctx.touched(m[1]); }); };
    if (inRepo && ws1.some(odd1)) return true;
    const fs1 = ws1.flatMap((w) => fileWord(w, dir, ctx, true) || []);
    // glob で git の外の記録 (data-cache・progress) をまとめて消す形は聞く (status に出ないので書きかけと見られない、レビュー A-M2)
    //   data-cache は glob なら聞く。progress は名前を絞らない glob (尻の段が * ・*.png のように字が拡張子だけ) の時だけ聞く (progress/owner-snaps/box-*.png は許す)
    if (fs1.some((p) => { if (!/[*?[]/.test(p)) return false; const r = workRel(p) || []; return r.some((x) => /^data-cache$/i.test(x)) || (r.some((x) => /^progress$/i.test(x)) && /^[*?[\]]*(?:\.[\w*]+)?$/.test(r[r.length - 1])); })) return true;
    return dirtyAny(fs1);
  }
  if (ctx.movesAt(info)) return true; // 今の場所を言い切れない物 (pushd / popd・旗つきの cd・eval・source・trap・名前が変数のコマンドなど) が同居
  const sure = (w) => sureWord(w, dir, ctx), temp = (w) => sureWord(w, dir, ctx, true), tempAt = (p) => surePath(p, dir, ctx, true);
  const fx = feedOf(info);
  if (kind === "code") {
    // 丸ごと消せる呼びは、先が第 1 引数の字の道と言い切れる時だけ。1 つ消す呼び (unlinkSync) は字の道の候補で見る
    for (const m of code.matchAll(REC_CODE)) {
      const a = m[0].endsWith("(") && /^\s*(["'])((?:(?!\1)[^\\$`{}])*)\1\s*[,)]/.exec(code.slice(m.index + m[0].length, m.index + m[0].length + 600));
      if (!a || !surePath(a[2], dir, ctx)) return true;
    }
    return directRemovals(info, true, all).some((x) => info.dirs.some((d) => wideRemove(x, d) || removeHit(x, d, false, ctx)));
  }
  if (kind === "find") {
    // find は -delete だけ・リンクを辿らない・先が全部使い捨ての置き場の字の道、の時だけ
    if (fx || t.some((x) => /^-(exec|execdir|ok|okdir|L|H|follow)$/.test(x))) return true;
    const k = t.findIndex((x) => /^[-(!]/.test(x)), starts = info.rest.slice(0, k < 0 ? info.rest.length : k);
    return !(starts.length ? starts.every(temp) : tempAt("."));
  }
  const own = kind === "tar" ? tarArgs(info) : info.rest.filter((w, j) => !/^-/.test(w.t) && !(n !== "rm" && !/^(rimraf|del-cli|trash)$/.test(n) && CMD_FLAG.test(w.t)) && !(ps && j > 0 && PS_VAL.test(info.rest[j - 1].t)));
  if (fx) {
    if (fx !== info) return !(own.length && own.every(sure)); // xargs の中のシェルの字: {}・"$@" の入る先は言い切れない
    const pre = fx.pipe.slice(0, fx.pipe.indexOf(fx)), rep = fx.xrep;
    if (!lsOnly(pre, ps, !rep) || all.some((x) => x.fed)) return true;
    // 置き換えの語なし = 今の場所の名前を消す (今の場所が使い捨ての置き場と言い切れる時だけ)。-I{} = <使い捨ての置き場の字の道>/{} か、今の場所が使い捨ての置き場での {}・./{}
    if (!rep) return !(tempAt(".") && own.every(sure));
    return !own.every((w) => { if (!w.t.includes(rep)) return sure(w); const head = w.t.slice(0, -rep.length); return w.t.split(rep).length === 2 && w.t.endsWith(rep) && !w.sub && (head === "" || head === "./" ? tempAt(".") : /[^\\/][\\/]$/.test(head) && !/[*?[\]]/.test(head) && tempAt(head.slice(0, -1))); });
  }
  if (ps && info.pipe.indexOf(info) > 0) return true; // PowerShell の … | Remove-Item は流れて来る先を言い切れない
  if (!own.length) return true; // 先が語に無い (次のかっこの中の呼びなど) も言い切れない
  // ①② と言い切れない語は、repo の中の今在るファイル 1 つ (③) なら書きかけの時だけ聞く。ほかは聞く
  const files = [];
  for (const w of own) { if (sure(w)) continue; const f = kind === "rm" ? fileWord(w, dir, ctx, false) : null; if (!f || !f.length) return true; files.push(...f); }
  return dirtyAny(files);
}

// ---- PowerShell の、語で読めない消し (1215-R5-8): & の呼び・@名前 の splat・.Delete( ・字のつなぎ・-旗:$値・呼びで組んだ道 ----
const PS_DEL = /(?<![\w-])(?:Remove-Item|rm|del|rd|ri|erase|rmdir)(?![\w-])|\.Delete\s*\(|::Delete\s*\(/i;
const PS_ODD = /(?:^|[;|{(\n])\s*&\s*[('"$\w[]|(?<![\w@$])@[A-Za-z_]\w*(?![\w(])|\.Delete\s*\(|::Delete\s*\(|["']\s*\+|\+\s*["']|-\w+:\$|\biex\b|Invoke-Expression|GetFolderPath|Join-Path|\$\(|\s-f\s|-join\b|\[char\]|-replace\b|\.Replace\s*\(/i;
const PS_NAME = /(?<![\w.-])(?:\.claude|\.git|\.githooks|node_modules)(?![\w.-])|(?:^|[\s"'(=,\\/])(?:ExileDesk|Users(?:[\\/][^\\/\s"');,]+)?)[\\/]*(?=$|[\s"');,])/i;
const psJoin = (s) => String(s).replace(/(["'])\s*\+\s*\1/g, ""); // 字を割った 'a'+'b' はつないで読む
/** 許可の窓: PowerShell の消す系の語と、語で読めない形が同居 → 聞く */
const psAsks = (cmd) => { const s = psJoin(cmd); return PS_DEL.test(s) && PS_ODD.test(String(cmd)); };
/** 止める側: 上に加えて、字に守る名前が在る → 止める */
const psWhy = (cmd) => psAsks(cmd) && PS_NAME.test(psJoin(cmd));

module.exports = { REPO, SAFE_DIR, TOP, DOTS, lc, inside, safeAt, ctxOf, rmWhy, rmAsks, psAsks, psWhy, removeHit, wideRemove, removals, braces };
