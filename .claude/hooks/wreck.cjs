// 壊す系の見張り (G-32・G-34・B9) と、許可の窓の「聞く物」(G-31) が一緒に使う部品 (12-15 総点検 1215-A2-01・02・04〜10・20・23)。消す・動かす系の読みは隣の rm-read.cjs。
// コマンドは cmd-read.cjs でほどいた区切りと語で読む (字の式では、旗の略・引用符・git の頭の書き方・相対の道・別の道具で通っていた)。
//   wreckBlock(cmd, cwd, ps, raw) … 止める文か null (guard が変数を開いた形とほどいた形の両方で呼ぶ。raw = 開く前の字を渡すと、上から順に開いた形でも消す・動かす先を見る)
//   asks(cmd, cwd, ps)       … 許可の窓でオーナーに聞く物か (auto-allow-bash)
// 先は解いた道で見る: git は cwd → 前の cd → -C を重ねた先と、--git-dir・--work-tree・GIT_DIR。消す・動かす道具は先の語を 1 つずつ。
// 使い捨ての置き場 (Temp・scratchpad・ExileDesk-preview) は通す。見張りの repo (本体) の中は Temp の下にあっても本体。
// 引用符の中が字なだけの区切り (grep・echo・git log --grep、git の文) は見ない (cmd-read の data・msg)
const fs = require("fs");
const os = require("os");
const path = require("path");
const cr = require(path.join(__dirname, "cmd-read.cjs"));

const rm = require(path.join(__dirname, "rm-read.cjs"));
const { REPO, SAFE_DIR, TOP, DOTS, lc, inside, safeAt } = rm;

const WHY = {
  stash: "git stash は使わない (ほかの部長の書きかけが消える。G-32・R-08)",
  auto: "--autostash は使わない (G-32・R-08)",
  push: "強制の push・遠くの枝を消す push (--force・+枝・--delete・:枝・--mirror) はしない (B9、G-34)。push が断られたら pull してから",
  hist: "履歴と拾い直しの元を消す git (filter-branch・gc --prune・prune・reflog expire など) は使わない (B9)。要る時はブラックへ",
  soft: "git reset --soft origin/… (@{u}・FETCH_HEAD も) は使わない (ほかのセッションの fetch で進んだ分を打ち消す。まとめ直しは自分の数だけ HEAD~N。G-34・R-08)",
  pr: "PR は作らない (main に直接 commit・push。G-34・R-08)",
  xargs: "xargs で git の壊す系・add に引数を流さない (先と旗が見えない。G-32・G-34)。先を字で書く",
  hard: "git reset --hard / --keep / --merge は使わない (本体の書きかけが消える。G-34・B9)",
  mixed: "本体で git reset <rev> (mixed) はしない (ほかのセッションが index に置いた物まで外れる。G-34・B9)。まとめ直しは自分の数だけ git reset --soft HEAD~N (R-08)",
  branch: "枝を強く動かす・消す (branch -f / -D / -M) はしない (B9、G-34)",
  ref: "本体で update-ref・symbolic-ref (書く形) は打たない (見張りを通らずに HEAD・枝を動かせる、B9)。使い捨ての worktree (Temp・scratchpad) の中だけ",
  sw: "本体でブランチを切り替えない (main に直接。作業場 ExileDesk-preview は git -C で。ファイルを戻すなら git checkout -- <ファイル>。G-34)",
  tree: "作業ツリーを丸ごと戻す・消す (checkout -- . ・restore . ・根の直下の置き場ごと・glob・checkout-index -a ・clean -f ・read-tree -u ・apply -R ・git rm -r) はしない (ほかのセッションの書きかけが消える。G-32・B9)。自分のファイルだけパスで",
  wt: "ほかのセッションの作業場を worktree remove --force で消さない (片付けはフック wt-clean が見る。B9)。使い捨ての置き場 (Temp・scratchpad) の物だけ",
  wtLink: "消す worktree の中に、外を指すリンク (junction / symlink。node_modules など) が残っている。そのまま消すとリンクの先 (本体の node_modules) の中身まで消える (10-24・12-21 の事故)。先に cmd /c rmdir <リンク> でリンクだけ外してから消す (メモ worktree-junction-node-modules、オーナー 12-21「おすすめで進めて」)",
  add: "git add -A / -u / . / :/ / * は使わない。自分のファイルだけパスで add する (G-32・R-08)",
  ct: "本体で commit-tree は打たない (commit の見張りを通らずに commit を作れる、B9)。ふつうの git commit で",
  bisect: "本体で git bisect は打たない (HEAD を動かす = ブランチの切り替えと同じ。G-34)。使い捨ての worktree で",
  // 監査 12-26 AU-21 (H2〜H8) で足した物
  sparse: "本体で git sparse-checkout set / add / init / reapply はしない (作業ツリーのファイルが消える。G-34)。使い捨ての worktree で",
  idx: "本体で git read-tree は打たない (index が丸ごと入れ替わる = ほかのセッションが置いた物まで外れる。G-34)。別の index (GIT_INDEX_FILE=<一時の置き場>) か使い捨ての worktree で",
  pathfile: "--pathspec-from-file で add / rm / restore / checkout の先を渡さない (先が見えない = 広い先を通せる。G-32・G-34)。先を字で書く",
  wtMove: "本体や、ほかのセッションの作業場を worktree move で動かさない (G-34)。使い捨ての置き場 (Temp・scratchpad) の物だけ",
  replace: "本体で git replace (足す・消す・--edit・--graft) は打たない (履歴の見え方を差し替える = 見張りの見る commit が変わる。B9・G-34)。見るだけは git replace -l",
  odd: "本体で git のサブコマンドを変数・$@・$( ) で書かない (見張りが読めない。G-34)。字で書く",
  rm: "repo・.git・node_modules・.claude・メモの置き場を丸ごと消さない・動かさない (rm -r・rd /s・Remove-Item -Recurse・find -delete・rimraf・tar --remove-files・mv・robocopy /MIR・rmSync / rename も同じ。変数・$( ) で書いた道は、字に守る名前が在れば止める = 先は字の絶対の道で書く。B9、G-34)。要る時はブラックへ",
  many: "消す・動かす先の {a,b} の並びが多すぎて読めない (64 個まで)。先を字で並べて打ち直す (G-34)",
};

// git の先: cwd → cd → -C を重ねた道。--git-dir・--work-tree・GIT_DIR が指す所も全部が使い捨ての時だけ safe
function gitPlace(info, g) {
  const all = info.dirs.map((d) => placeFrom(d, info, g));
  return { base: all[0].base, safe: all.every((x) => x.safe) };
}
function placeFrom(dir, info, g) {
  let base = dir;
  for (const c of g.C) base = cr.resolveAt(base, c);
  const wt = g.workTree ?? info.genv.GIT_WORK_TREE, gd = g.gitDir ?? info.genv.GIT_DIR;
  const list = [base];
  if (wt != null) list.push(cr.resolveAt(base, wt));
  if (gd != null) { const d = cr.resolveAt(base, gd); list.push(d && d.replace(/\/\.git$/i, "")); }
  return { base: wt != null ? list[1] : base, safe: list.every(safeAt) };
}
// 旗 (-- より前の - で始まる語。略と cmd の ^ は戻す)・先 (それ以外)
function argsOf(g) {
  const a = g.args.map((w) => cr.clean(w.t)), dd = a.indexOf("--"), nf = dd < 0 ? a.length : dd;
  const flags = a.slice(0, nf).filter((t) => /^-./.test(t));
  const has = (re) => flags.some((t) => re.test(t));
  return { a, dd, flags, has, short: (chars) => flags.some((t) => /^-[a-zA-Z]+$/.test(t) && new RegExp(`[${chars}]`).test(t)), pos: g.args.filter((w, k) => k > nf || (k < nf && !/^-./.test(a[k]))), after: dd < 0 ? [] : g.args.slice(dd + 1), odd: flags.some((t) => /[${}]/.test(t)) };
}
// 先が広いか: 中で動く物・根の印 (:/ ・:(top))・頭の glob・根そのものとその上・(dirs の時) 根の直下の置き場
function wide(w, root, dirs) {
  if (w.sub) return true;
  let t = w.t;
  const magic = (/^:(?:\/|\([^)]*\)|[!^]+)/.exec(t) || [""])[0];
  if (magic) { if (/[!^]/.test(magic)) return true; t = t.slice(magic.length); if (!t) return true; }
  const first = t.replace(/^(\.[\\/]+)+/, "").split(/[\\/]/)[0];
  if (/[*?[]/.test(first) && (w.q || /^[.*]+$/.test(first))) return true; // 引用符の中の glob は git が全部の置き場で開く
  const p = root ? cr.resolveAt(root, t) : null;
  if (!p) return DOTS.test(t);
  if (inside(root, p)) return true;
  if (dirs && lc(path.posix.dirname(p)) === lc(root)) { try { return fs.statSync(p).isDirectory(); } catch { return TOP.includes(lc(path.posix.basename(p))); } }
  return false;
}

function gitWhy(info, g) {
  const A = argsOf(g), { flags, has, short, pos, dd, odd } = A, p0 = pos[0] ? pos[0].t : "";
  // -c alias.x=… は中身を開いて見る (1215-A2-06)
  for (const c of g.cfg) {
    const m = /^alias\.([\w-]+)=([\s\S]*)$/.exec(c);
    if (!m || m[1].toLowerCase() !== g.sub) continue;
    if (m[2].trim().startsWith("!")) return wreckBlock(m[2].trim().slice(1), info.dir || "", info.ps);
    const ws = cr.scan(m[2], info.ps, true).filter((x) => x.seg).flatMap((x) => cr.wordsOf(x.seg));
    if (ws.length) return gitWhy(info, { ...g, cfg: g.cfg.filter((x) => x !== c), sub: cr.clean(ws[0].t).toLowerCase(), args: ws.slice(1).concat(g.args) });
  }
  // どこからでも止める物
  if (A.a.some((t) => /^--autos/.test(t))) return WHY.auto;
  if (g.sub === "stash" && !/^(list|show)$/.test(p0)) return WHY.stash;
  if (g.sub === "push" && (has(/^--for/) || has(/^--de/) || has(/^--mi/) || has(/^--pru/) || short("fd") || pos.some((w) => /^[+:]/.test(w.t)) || odd)) return WHY.push;
  if (g.sub === "push" && info.xargs) return WHY.xargs;
  if (/^filter-(branch|repo)$/.test(g.sub) || g.sub === "prune" || (g.sub === "gc" && (has(/^--pru/) || g.cfg.some((c) => /^gc\.(reflogexpire|pruneexpire)/i.test(c)))) || (g.sub === "reflog" && /^(expire|delete)$/.test(p0))) return WHY.hist;
  if (g.sub === "reset" && has(/^--s(o(f(t)?)?)?$/) && pos.some((w) => /^(refs\/remotes\/|(origin|upstream)(\/|$)|FETCH_HEAD$)|@\{u(pstream)?\}/i.test(w.t))) return WHY.soft;
  const place = gitPlace(info, g);
  if (place.safe) return null;
  // 本体で止める物
  if (info.xargs && (!g.sub || /^(reset|checkout|restore|clean|rm|branch|switch|add|stage|update-ref|read-tree)$/.test(g.sub))) return WHY.xargs;
  if (/[$`]/.test(g.sub)) return WHY.odd; // f(){ git -C <本体> "$@"; }・git $X (開けない変数)
  if (g.sub === "reset") {
    if (has(/^--(h(a(r(d)?)?)?|k(e(e(p)?)?)?|me(r(g(e)?)?)?)$/) || odd) return WHY.hard;
    // rev の型 (監査 12-26 AU-21 H1 で広げた): HEAD~N・@~N・hash・origin/…・main・master・$… に加え、ORIG_HEAD などの *_HEAD・~ ^ @{…} の付いた名前 (main~1・HEAD@{1}・@{1}・refs/heads/main~2)・refs/…・版のタグ (v1.0.50)。
    //   在るファイル・置き場の名前は道 (git reset <ファイル> = index から外すだけ) なので通す。字だけの HEAD・@ は前と同じに通す
    const REV = /^(?:(?:HEAD|@)(?:[~^]\d*|@\{[^}]*\})+|[A-Z_]*_HEAD(?:[~^]\d*|@\{[^}]*\})*|\S*(?:[~^]\d*|@\{[^}]*\})+|[0-9a-f]{7,40}|refs\/\S+|(?:origin|upstream)\/\S+|main|master|v\d[\w.-]*|\$\S*)$/i;
    const isPath = () => { const p = place.base && cr.resolveAt(place.base, p0); try { return !!p && fs.existsSync(p); } catch { return false; } };
    if (dd < 0 && !has(/^--(s(o(f(t)?)?)?|p(a(t(c(h)?)?)?)?)$/) && !short("p") && pos.length === 1 && p0 !== "HEAD" && p0 !== "@" && REV.test(p0) && !isPath()) return WHY.mixed;
  }
  // 監査 12-26 AU-21 H2〜H8: sparse-checkout・read-tree・--pathspec-from-file・worktree move・replace
  if (g.sub === "sparse-checkout" && /^(set|add|init|reapply)$/.test(p0)) return WHY.sparse;
  if (/^(add|stage|rm|restore|checkout)$/.test(g.sub) && has(/^--pathspec-from-file(=|$)/)) return WHY.pathfile;
  if (g.sub === "worktree" && p0 === "move") {
    const from = pos[1] ? cr.resolveAt(place.base, pos[1].t) || pos[1].t : "";
    if (!from || !safeAt(from)) return WHY.wtMove;
  }
  if (g.sub === "replace" && !(has(/^(-l|--list)$/) || (!pos.length && flags.every((t) => /^--format=/.test(t))))) return WHY.replace;
  if (g.sub === "branch" && (flags.some((t) => /^-[a-zA-Z]*[fDM]/.test(t)) || has(/^--forc/))) return WHY.branch;
  if (g.sub === "update-ref" || (g.sub === "symbolic-ref" && (pos.length > 1 || has(/^(-d|--de\w*|-m)$/)))) return WHY.ref;
  if (g.sub === "switch") return WHY.sw;
  if (g.sub === "checkout") {
    // -- の後ろに名指しの先がある時だけ「ファイルを戻す」。ほかは切り替え (1215-A2-24 の checkout HEAD -- <ファイル> は通す)
    if (dd < 0) return pos.some((w) => wide(w, place.base, false)) ? WHY.tree : WHY.sw;
    if (!A.after.length || short("bB") || has(/^--(orphan|detach)/)) return WHY.sw;
    if (A.after.some((w) => wide(w, place.base, true))) return WHY.tree;
  }
  if (g.sub === "restore" && pos.filter((w) => { const k = g.args.indexOf(w); return !(k > 0 && /^(-s|--source|--pathspec-from-file)$/.test(A.a[k - 1])); }).some((w) => wide(w, place.base, true))) return WHY.tree;
  if (g.sub === "checkout-index" && (short("a") || has(/^--al/))) {
    // 外の置き場へ出すだけ (--prefix=<外>/) は作業ツリーを書かない
    const pf = flags.map((t) => /^--prefix=(.+)$/.exec(t)).find(Boolean), to = pf && place.base ? cr.resolveAt(place.base, pf[1]) : null;
    if (!to || inside(to, place.base) || inside(to, REPO)) return WHY.tree;
  }
  if (g.sub === "clean" && (short("f") || has(/^--f/)) && !(short("n") || has(/^--dry/))) return WHY.tree;
  if (g.sub === "read-tree" && (short("u") || has(/^--reset/))) return WHY.tree;
  if (g.sub === "read-tree" && !info.genv.GIT_INDEX_FILE) return WHY.idx; // -u 無しでも index ごと入れ替わる (監査 12-26 AU-21 H3)
  if (g.sub === "apply" && (short("R") || has(/^--rev/)) && !pos.length) return WHY.tree;
  if (g.sub === "rm" && pos.some((w) => wide(w, place.base, true))) return WHY.tree;
  if (g.sub === "worktree" && p0 === "remove") {
    const t = pos.slice(1).map((w) => cr.resolveAt(place.base, w.t) || w.t);
    if (t.some(hasLink)) return WHY.wtLink; // 12-21: --force の有無によらず、中のリンクの先まで消える
    if ((short("f") || has(/^--f/)) && (!t.length || !t.every(safeAt))) return WHY.wt;
  }
  if (/^(add|stage)$/.test(g.sub)) {
    // -A / -u は先を名指ししていれば、その先だけ (1215-A2-24 の add -u docs/org/audit/)
    const all = has(/^--al/) || has(/^--up/) || flags.some((t) => /^-[a-zA-Z]*[Au]/.test(t));
    if (pos.some((w) => wide(w, place.base, false)) || (all && !pos.length)) return WHY.add;
  }
  if (g.sub === "commit-tree") return WHY.ct;
  if (g.sub === "bisect" && /^(start|run|reset|replay)$/.test(p0)) return WHY.bisect;
  return null;
}

// 12-21: 置き場の中 (上 2 段) に外を指すリンク (junction / symlink) が在るか。node_modules・admin/node_modules・server/live/node_modules などを拾う
function hasLink(dir) {
  const look = (d, depth) => {
    let ents; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return false; }
    for (const e of ents) {
      const p = path.join(d, e.name);
      let st; try { st = fs.lstatSync(p); } catch { continue; }
      if (st.isSymbolicLink()) return true;
      if (depth > 0 && st.isDirectory() && !/^(\.git|node_modules)$/.test(e.name) && look(p, depth - 1)) return true;
    }
    return false;
  };
  return typeof dir === "string" && look(dir, 2);
}

// 区切りを全部集めてから順に見る (先が別の区切りで決まる形を読むため)
const eachSeg = (cmd, cwd, ps, fn) => { const all = []; cr.walk(String(cmd), { cwd, ps }, (info) => { all.push(info); return null; }); const ctx = rm.ctxOf(cmd, all, ps); for (const info of all) { const w = fn(info, all, ctx); if (w) return w; } return null; };
function segWhy(info, all, ctx) {
  if (info.data) return null;
  if (info.git) { const w = gitWhy(info, info.git); if (w) return w; }
  // Start-Process <道具> -ArgumentList "a","b" は、道具と引数を並べ直して読む
  if (/^(start-process|saps)$/.test(info.name)) { const w = wreckBlock(info.rest.filter((x) => !/^-[a-z]+$/i.test(x.t)).flatMap((x) => x.t.split(",")).join(" "), info.dir || "", info.ps); if (w) return w; }
  if (info.name === "gh" && info.rest[0] && info.rest[0].t === "pr" && info.rest[1] && /^(create|new)$/.test(info.rest[1].t)) return WHY.pr;
  return WHY[rm.rmWhy(info, all, ctx)] || null;
}
function wreckBlock(cmd, cwd = "", ps = false, raw = null) {
  // PowerShell の [IO.Directory]::Delete("<先>", …) は語でなく字の中の先を見る
  const net = [...String(cmd).matchAll(/\[(?:System\.)?IO\.(?:Directory|File)\]::(?:Delete|Move)\s*\(([^)]*)\)/gi)].flatMap((m) => [...m[1].matchAll(/(["'])(.*?)\1/g)].map((x) => x[2]));
  if (net.some((t) => rm.removeHit(t, cwd ? cr.winPath(cwd) : null))) return WHY.rm;
  if (ps && rm.psWhy(cmd)) return WHY.rm; // 1215-R5-8: 語で読めない PowerShell の消し (& の呼び・@名前・.Delete( ・字のつなぎ) は、字に守る名前が在れば止める
  const w = eachSeg(cmd, cwd, ps, segWhy);
  if (w || raw == null) return w;
  // 1215-R5-7: 上から順に開いた形でも消す・動かす先を見る (後ろの決め直しで先を取り違えない。開けなかった変数は、どこかで決めた値を 1 つずつ入れて読む)
  const seq = expandSeq(raw, ps);
  return seq === cmd ? null : eachSeg(seq, cwd, ps, (info, all, ctx) => (info.data ? null : WHY[rm.rmWhy(info, all, ctx)] || null));
}

// 1215-R2-5: 同じコマンドの中で字に追える変数を、上から順に開く (許可の窓の見分け用。S=<一時の置き場>; rm -rf "$S" を聞かない)。
//   開くのは「上の段・if / for の外・鎖の頭・管でない」区切りの決め (S=値・export S=値・PowerShell の $S = 値) だけ。同じ名前の決めがほかの所 (かっこ・引用の字・if / for の中・&& の先) に 1 つでも在れば、その名前は開かない。
//   値 = 字と先に決めた変数・$(mktemp -d) (= 一時の置き場)。for <名前> in <字の並び> の体は、語を並びの値ごとに並べる。追えない物は形のまま残す (= 変数だけの先は聞く)
const NO_SEQ = /(?:^|[\s;&|(){}])(?:eval|source|read|declare|local|typeset|readonly|unset|mapfile|readarray|getopts|let|trap|alias|function|case|select|IFS\+?=)(?=[\s;=]|$)|(?:^|[\s;&|])\.\s+\S|\(\(|<<|(?:^|\s)#|`|\w\[[^\]\s]*\]\+?=|\$\{\w+:?[=?]|printf\s+-v|\$'/;
const NO_SEQ_PS = /\b(?:function|filter|Set-Variable|sv|New-Variable|nv|Remove-Variable|rv|Clear-Variable|clv|Get-Variable|gv|Set-Item|si|PSVariable|ExecutionContext|Invoke-Expression|iex|param|foreach|for|while|do)\b|variable:|\[char\]|(?:^|[;|{(])\s*[&.]\s*[('"$]|\$(?:script|global|local|private|using):|\$\w+\s*(?:\+\+|--)|@['"]|<#|(?:^|\s)#|\[ref\]|`/i;
const MKTEMP = /\$\(\s*mktemp\s+-d(?:\s+-t\s+[\w.-]+)?\s*\)/;
// 1215-R3-3: 開くのは疑いが 1 つも無い時だけ。下のどれかが在れば開かない (= 変数だけの先は前のとおり聞く)
//   (a) 引用・\ で割った語が、変数に触りうる道具の名前 ("export"・ex\port・'unset'・e""val・\read) (b) コマンドの名前が変数・$( ) ($u S)
//   (c) 名前ごと: $名前 の使いと上で読めた決めの外に、その名前の語が 1 つでも在る (read S・unset S・export 'S'=…・printf -v S・variable:S・$env:S・${S} =)。道の中の同じ字 (/c/Users の c・a.c) は名前の語でない
//   関数の定義 r(){ … } が同居するだけでは開くのをやめない (1215-R6-6): 体の中でその名前を決め直す・触る (S=・read S・local S) 時は (c) と決めの数の食い違いで開かない
const TOUCH = /^(?:export|eval|source|\.|read|declare|local|typeset|readonly|unset|mapfile|readarray|getopts|let|trap|alias|printf|wait|coproc|exec|set-variable|sv|new-variable|nv|remove-variable|rv|clear-variable|clv|set-item|si|invoke-expression|iex)$/i;
const flatSegs = (its) => its.flatMap((it) => (it.seg ? [it.seg, ...it.seg.subs.flatMap(flatSegs)] : []));
function doubt(s, ps) {
  let segs;
  try { segs = flatSegs(cr.scan(s, ps)); } catch { return true; }
  return segs.some((seg) => { const h = cr.head(cr.wordsOf(seg)); return (!ps && h.word && (h.word.sub || /[$`]/.test(h.word.t))) || seg.parts.some((p) => p.w && (p.w.q || p.w.esc) && TOUCH.test(p.w.t)); });
}
function expandSeq(cmd, ps = false) {
  const s = String(cmd), key = (n) => (ps ? n.toLowerCase() : n);
  if ((ps ? NO_SEQ_PS : NO_SEQ).test(s) || doubt(s, ps)) return s;
  // 上の段の区切り (引用符・かっこ・{ } の中は割らない)
  const segs = [];
  let q = "", depth = 0, cur = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { cur += ch; if (ch === "\\" && q === '"' && !ps) cur += s[++i] || ""; else if (ch === q) q = ""; continue; }
    if (ch === "\\" && !ps) { cur += ch + (s[++i] || ""); continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if (ch === "(" || ch === "{") depth++;
    else if (ch === ")" || ch === "}") depth--;
    else if (depth === 0 && /[;\n&|]/.test(ch)) { let sep = ch; while (/[;\n&|]/.test(s[i + 1] || "")) sep += s[++i]; segs.push({ text: cur, sep }); cur = ""; continue; }
    if (depth < 0) return s;
    cur += ch;
  }
  if (q || depth) return s; // 閉じない引用符・かっこは追わない
  segs.push({ text: cur, sep: "" });
  // 区切りごとの形: 決め (def)・for の頭 (loop)・if / for の深さ (blk)
  const DEF = ps ? /^\$([A-Za-z_]\w*)\s*=\s*("[^"]*"|'[^']*'|[^\s"'$(){}]+)$/ : /^(?:export\s+)?([A-Za-z_]\w*)=((?:"[^"]*"|'[^']*'|\$\(\s*mktemp\s[^()]*\)|[^\s"'()])*)$/;
  let blk = 0, prev = "";
  const top = {}, loops = {}, inl = {}, kinds = [];
  for (const g of segs) {
    let head = g.text.trim();
    if (!head) { prev += g.sep; continue; }
    if (!ps) {
      while (/^(then|do|else)(\s|$)/.test(head)) head = head.replace(/^\w+\s*/, "");
      const w = (/^[A-Za-z]+/.exec(head) || [""])[0];
      if (/^(fi|done)$/.test(w)) { blk--; kinds.pop(); }
      g.blk = blk;
      if (/^(if|while|until|for)$/.test(w)) { blk++; g.blk = blk; kinds.push(w); }
      const f = w === "for" && /^for\s+([A-Za-z_]\w*)\s+in\s+(.*)$/.exec(head);
      if (f) { g.loop = f[1]; g.list = f[2]; loops[f[1]] = (loops[f[1]] || 0) + 1; }
    } else g.blk = 0;
    const plain = !/[&|]/.test(prev) && /^(?:[;\n]*|&&|\|\|)$/.test(g.sep);
    const m = g.blk === 0 && plain ? DEF.exec(head) : null;
    if (m) { g.def = key(m[1]); g.val = m[2]; top[g.def] = (top[g.def] || 0) + 1; }
    // 1215-R4-7: for 1 つの体の中 (if / while の中でない) の決め (do d="$S/hash/$c") は、並びの値ごとの値を持つ変数として開く
    const mi = !m && !g.loop && g.blk === 1 && kinds.length === 1 && kinds[0] === "for" && plain && /^[;\n]*$/.test(g.sep) ? DEF.exec(head) : null;
    if (mi && !/^export\s/.test(head)) { g.idef = mi[1]; g.val = mi[2]; inl[mi[1]] = (inl[mi[1]] || 0) + 1; }
    prev = g.sep;
  }
  if (blk) return s;
  // 名前ごとの決めの数 (字の全部) が、上で読めた決めの数と違う名前は開かない
  const seen = {};
  for (const m of s.matchAll(ps ? /\$\{?([A-Za-z_]\w*)\}?\s*(?:[-+*\/%]|\?\?)?=(?!=)/g : /(?<![\w$.-])([A-Za-z_]\w*)\+?=(?!=)/g)) seen[key(m[1])] = (seen[key(m[1])] || 0) + 1;
  // (c) 引用と \ を外した字の中の名前の語の数 − $名前 の使いの数 が、読めた決め (PowerShell の決めは $ つき = 0) と for の頭の数に合わない名前は開かない
  const peel = s.replace(ps ? /["']/g : /["'\\]/g, ""), count = (re) => (peel.match(re) || []).length;
  const stray = (n) => (ps ? count(new RegExp(`(?<![\\w-])${n}(?!\\w)`, "gi")) - count(new RegExp(`\\$\\{?${n}(?!\\w)`, "gi")) : count(new RegExp(`(?<![\\w/.-])(?<!\\$\\{?)${n}(?![\\w/.])`, "g"))) !== (ps ? 0 : (top[n] || 0) + (loops[n] || 0) + (inl[n] || 0));
  const bad = (n) => (seen[n] || 0) !== (top[n] || 0) + (inl[n] || 0) || [top[n], loops[n], inl[n]].filter(Boolean).length > 1 || (inl[n] || 0) > 1 || stray(n);
  const vars = {}, VAR = ps ? /\$(?:\{([A-Za-z_]\w*)\}|([A-Za-z_]\w*)(?![\w:]))/g : /\$(?:\{([A-Za-z_]\w*)\}|([A-Za-z_]\w*))/g;
  // 単引用の外の $名前・${名前} を開く (\$ は字)
  const sub = (t, tbl) => t.replace(/'[^']*'|\\[\s\S]|[^'\\]+/g, (part) => (part[0] === "'" || (part[0] === "\\" && !ps) ? part : part.replace(VAR, (all, a, b) => { const n = key(a || b); return Object.prototype.hasOwnProperty.call(tbl, n) ? tbl[n] : all; })));
  const live = [];
  let out = "";
  for (const g of segs) {
    let text = g.text;
    while (g.blk != null && live.length && g.blk <= live[live.length - 1].blk && !g.loop) live.pop(); // done で for の変数 (と体の中で決めた変数) は捨てる
    for (const lp of live) {
      // for の体: 変数の入る語を、並びの値ごとに並べる
      const one = new RegExp(`\\$(?:\\{${lp.name}\\}|${lp.name}(?!\\w))`);
      text = text.replace(/(?:"[^"]*"|'[^']*'|[^\s"'])+/g, (w) => (one.test(w) && !w.includes("'") ? lp.vals.map((v) => sub(w, { [lp.name]: v })).join(" ") : w));
    }
    if (g.loop) {
      const list = sub(g.list, vars).trim().split(/\s+/).map((x) => x.replace(/^"([^"]*)"$/, "$1"));
      if (!bad(g.loop) && loops[g.loop] === 1 && list.length <= 12 && list.every((x) => x && !/[$`*?[\]{}\\"'~]/.test(x))) live.push({ name: g.loop, vals: list, blk: g.blk - 1 });
    }
    out += sub(text, vars) + g.sep;
    if (out.length > s.length * 40 + 40000) return s; // 1215-R5-4: for の入れ子で語が倍々に増える形は開かない
    if (g.idef && live.length === 1 && !bad(g.idef)) { // 体の中の決め: for の並びの値ごとに字に戻せた時だけ
      const lp = live[0], vals = lp.vals.map((x) => sub(sub(g.val, { [lp.name]: x }), vars).replace(/"([^"]*)"|'([^']*)'/g, (all, a, b) => (a != null ? a : b)));
      if (vals.every((x) => x && !/["'`\;&|<>(){}\n$*?[\]~\s]/.test(x))) live.push({ name: g.idef, vals, blk: lp.blk });
    }
    if (!g.def) continue;
    delete vars[g.def];
    if (bad(g.def)) continue;
    let v = sub(g.val, vars);
    if (!ps && MKTEMP.test(v)) { if (/TMPDIR/.test(s)) continue; v = v.replace(MKTEMP, () => `${cr.slash(os.tmpdir())}/tmp.mktemp`); }
    if (!ps && /^~(?=\/|$)/.test(v)) v = cr.homeDir() + v.slice(1);
    v = v.replace(/"([^"]*)"|'([^']*)'/g, (all, a, b) => (a != null ? a : b));
    if (v.length > 2000) continue; // 長すぎる値は追わない (1215-R5-4)
    if ((ps ? /["'`;&|<>(){}\n\s]/ : /["'`\;&|<>(){}\n]/).test(v)) continue; // 字に戻せない値は追わない
    vars[g.def] = v;
  }
  return out;
}

/** 許可の窓でオーナーに聞く物か (G-31): 強制 push・reset --hard・stash / switch・checkout -b・rebase -i・format <ドライブ>:・消す系で先を言い切れない物 (隣の rm-read.cjs の rmAsks) */
function asks(cmd, cwd = "", ps = false) {
  if (ps && rm.psAsks(cmd)) return true;
  return !!eachSeg(cmd, cwd, ps, (info, all, ctx) => {
    if (info.data) return null;
    const g = info.git;
    if (g) {
      const { has, short, pos } = argsOf(g), p0 = pos[0] ? pos[0].t : "";
      if (g.sub === "push" && (has(/^--for/) || has(/^--de/) || has(/^--mi/) || short("fd") || pos.some((w) => /^[+:]/.test(w.t)))) return "push";
      if (g.sub === "reset" && has(/^--h(a(r(d)?)?)?$/)) return "reset";
      if ((g.sub === "stash" && !/^(list|show)$/.test(p0)) || g.sub === "switch" || (g.sub === "checkout" && short("bB")) || (g.sub === "rebase" && (short("i") || has(/^--i/)))) return g.sub;
    }
    if (info.name === "format" && /^[a-z]:$/i.test(info.rest[0] ? info.rest[0].t : "")) return "format";
    return rm.rmAsks(info, all, ctx) ? "rm" : null;
  });
}

module.exports = { wreckBlock, asks, expandSeq, safeAt, SAFE_DIR, REPO };
