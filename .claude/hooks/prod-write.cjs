// 本番に効くファイルの書き (12-15 総点検)。動かす物は無い (読むだけの部品。exiledesk-guard・holes・admin-guard が使う)。
//   releasedWhy(tool, ti, fp) … G-38 ② src/web/release-flags.ts の Edit / Write を「書いた後の中身」で比べる (1215-E-12)。印が要る書きならその訳、要らなければ null
//     前は二重引用符の名前の出入りだけを見ていたので、塊の頭に ...別の一覧・単引用符の名前・塊の外の flag / DEV_BUILD の行の書き換えが通っていた
//   releasedChange(cur, after, listNow) … 上の比べの中身 (前と後の中身を渡す)。commit の見張り (scripts/commit-index.cjs) も同じ読みで HEAD と index を比べる
//   signalWhy(tool, ti, cwd, repo) … Y-116・Y-118 止めるスイッチ maint.txt・全体アナウンス announce.json (server/signal/public/) を道具で書く・消す時の訳 (1215-E-6)。返事の合図 reply.txt は見ない
//   isSignal(p, repo)・SIGNAL_NAME … patch の中の道を照らす時に holes が使う
//   nonceRead(tool, ti)・nonceWord(t, dirs) … Y-114 管理画面の合言葉のファイル ~/.claude/exiledesk-admin-nonce を読む道具・語 (1215-F-6)
const fs = require("fs");
const path = require("path");
const cr = require(path.join(__dirname, "cmd-read.cjs"));
const keep = require(path.join(__dirname, "keep.cjs")); // 書く・写す道具の語と、台本の字の中の書く呼び

const lc = (p) => cr.slash(String(p || "")).replace(/\/+$/, "").toLowerCase();
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const tidyPath = (p) => cr.filePath(cr.resolveAt(null, String(p || "")) || p);

// ---- RELEASED (G-38 ②) ----
const names = (s) => new Set((String(s).replace(/\/\/.*$/gm, "").match(/"[A-Za-z0-9_]+"/g) || []).map((x) => x.slice(1, -1)));
// 塊 = const RELEASED … から ]); の手前まで。前 (head)・塊 (blk)・後ろ (tail) に分ける
const parts = (s) => { const a = s.indexOf("const RELEASED"), b = a < 0 ? -1 : s.indexOf("]);", a); return b < 0 ? null : { head: s.slice(0, a), blk: s.slice(a, b), tail: s.slice(b) }; };
// 塊の外のコード (コメントと空白の違いは数えない)
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
const BLK_HEAD = /^const RELEASED: ReadonlySet<Flag> = new Set<Flag>\(\[\s*(\/\/.*)?$/;
const BLK_LINE = /^(\/\/.*|"[A-Za-z0-9_]+"(\s*,\s*"[A-Za-z0-9_]+")*\s*,?\s*(\/\/.*)?)$/; // 塊の中は "名前", の行とコメントだけ
const blkLines = (blk) => blk.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

function releasedWhy(tool, ti, fp) {
  const cur = (() => { try { return fs.readFileSync(fp, "utf8"); } catch { return ""; } })();
  let after = cur;
  if (ti.content != null) after = String(ti.content);
  else {
    const eds = Array.isArray(ti.edits) ? ti.edits : ti.old_string != null ? [ti] : [];
    for (const e of eds) {
      const o = String(e.old_string || ""), nw = String(e.new_string || "");
      if (!o) continue;
      const at = after.includes(o) ? after : after.replace(/\r\n/g, "\n");
      // 今の中身に当たらない Edit は書いた後を作れない: 名前の出入りを字で比べる (前からの読み) + 塊の外の語に触る書きは印
      if (!at.includes(o.replace(/\r\n/g, "\n"))) {
        const [b, a] = [names(eds.map((x) => x.old_string).join("\n")), names(eds.map((x) => x.new_string).join("\n"))];
        return [...a].some((n) => !b.has(n)) || [...b].some((n) => !a.has(n)) || /RELEASED|DEV_BUILD|\bOFF\b|\bflag\b/.test(`${o}\n${nw}`) ? "今の中身に当たらない書き換え (RELEASED・flag・DEV_BUILD・OFF に触る)" : null;
      }
      after = e.replace_all ? at.split(o.replace(/\r\n/g, "\n")).join(nw) : at.replace(o.replace(/\r\n/g, "\n"), () => nw);
    }
  }
  const listNow = (() => { try { return fs.readFileSync(fp.replace(/release-flags\.ts$/i, "release-flags-list.ts"), "utf8"); } catch { return null; } })();
  return releasedChange(cur, after, listNow);
}
/** 前の中身 cur と書いた後の中身 after を比べ、印が要る書きならその訳、要らなければ null。listNow = 書いた後の表 (release-flags-list.ts) の中身 (無ければ null)。
 *  道具の書き (上の releasedWhy) と commit の見張り (scripts/commit-index.cjs の releasedDiff = HEAD と index) が同じ読みを使う */
function releasedChange(cur, after, listNow) {
  cur = String(cur || ""); after = String(after || "");
  if (after === cur) return null;
  const B = parts(cur), A = parts(after);
  if (!A) return "RELEASED の塊 (const RELEASED … ]);) が読めなくなる";
  const why = [];
  const [nb, na] = [names(B ? B.blk : ""), names(A.blk)];
  const added = [...na].filter((n) => !nb.has(n)), dropped = [...nb].filter((n) => !na.has(n));
  // 名前だけ残ったスイッチの片付け (G-56 ②): 足す名前が無く、消す名前がどれも表 (release-flags-list.ts) から先に消えていれば印なしで通す (本番の動きは変わらない)
  const safeDrop = !added.length && listNow != null && dropped.every((n) => !new RegExp(`^\\s{2}${n}\\s*:`, "m").test(listNow));
  if ((added.length || dropped.length) && !safeDrop) why.push(`名前の出入り (${[...added.map((n) => "+" + n), ...dropped.map((n) => "-" + n)].slice(0, 4).join(" ")})`);
  const was = new Set(B ? blkLines(B.blk) : []);
  const odd = blkLines(A.blk).filter((l, i) => !was.has(l) && !(i === 0 ? BLK_HEAD : BLK_LINE).test(l));
  if (odd.length) why.push(`塊の中に "名前", とコメントでない行 (「${odd[0].slice(0, 40)}」)`);
  if (!B || code(B.head) !== code(A.head) || code(B.tail) !== code(A.tail)) why.push("塊の外のコード (flag・DEV_BUILD・OFF の行など) の書き換え");
  return why.length ? why.join("・") : null;
}

// ---- 止めるスイッチ・全体アナウンス (Y-116・Y-118) ----
const SIGNAL_NAME = /(?:^|[\\/"'`])server[\\/]+signal[\\/]+public[\\/]+(?:maint\.txt|announce\.json)(?![\w.-])/i;
const rootRe = (repo) => new RegExp(`^${esc(lc(repo))}(-[^/]+)?/(.*/)?server/signal/public`);
const isSignal = (p, repo) => !!p && new RegExp(`${rootRe(repo).source}/(maint\\.txt|announce\\.json)$`).test(lc(p));
const SIGNAL_WHY = "止めるスイッチ (server/signal/public/maint.txt、Y-116) と全体アナウンス (announce.json、Y-118) は、オーナーが管理画面で押した時に管理画面のサーバーが書く。Edit・Write・Bash・台本で書く・消す時は、オーナーの言葉の後にブラックが置く印 d1 が要る (Y-96・G-38b。返事の合図 reply.txt は印なし = R-20)";

function signalWhy(tool, ti, cwd, repo) {
  if (tool === "Edit" || tool === "Write" || tool === "MultiEdit") return isSignal(tidyPath(ti.file_path), repo) ? SIGNAL_WHY : null;
  if (tool !== "Bash" && tool !== "PowerShell") return null;
  const ps = tool === "PowerShell", cmd = cr.tidy(String(ti.command || ""), ps);
  if (!/maint\.txt|announce\.json/i.test(cmd.replace(/["'`+\s]+/g, ""))) return null; // 名前が無ければ見ない
  // 台本の字 (node -e・python -c・heredoc で食わせる台本) の中の書く呼び
  if (cr.splitOutside(cr.bare(cmd, ps)).concat(cr.inners(cmd, ps)).some((s) => SIGNAL_NAME.test(s) && keep.codeWrites(s, (t) => SIGNAL_NAME.test(`/${t}`)))) return SIGNAL_WHY;
  return cr.walk(cmd, { cwd, ps }, (info) => {
    // 1215-R1-1: 解けない道 ($( )・$X の頭) は名前の尻で止める側
    const at = (t) => info.dirs.some((d) => { const r = cr.resolveAt(d, t); return r ? isSignal(r, repo) : SIGNAL_NAME.test(t); });
    const pub = (t) => info.dirs.some((d) => new RegExp(`${rootRe(repo).source}$`).test(lc(cr.resolveAt(d, t))));
    if (info.all.some((w) => w.redir && /^>/.test(w.redir) && at(w.t))) return SIGNAL_WHY; // > ・>> の向け先
    if ((cr.toolOut(info) || []).some(at)) return SIGNAL_WHY; // 1215-R1-5: 一覧に無い書く道具 (sort -o・vim -es・curl -o など) の書く先
    const args = info.rest.filter((w) => !/^-/.test(w.t)).map((w) => w.t);
    // 写しの道具は行き先 (最後の語) だけ。行き先が置き場なら元の名前で落ちる
    if (keep.COPY.test(info.name)) return args.length && (at(args[args.length - 1]) || (pub(args[args.length - 1]) && args.slice(0, -1).some((s) => /(^|[\\/])(maint\.txt|announce\.json)$/i.test(s)))) ? SIGNAL_WHY : null;
    if (keep.WRITER.test(info.name) || (/^(sed|perl)$/.test(info.name) && info.rest.some((w) => /^-[a-zA-Z]*i|^--in-place/.test(w.t)))) return info.rest.some((w) => at(w.t)) ? SIGNAL_WHY : null;
    return null;
  });
}

// ---- 管理画面の合言葉 (Y-114) ----
const NONCE = "/.claude/exiledesk-admin-nonce";
const globRe = (g) => new RegExp("^" + g.split("").map((ch) => (ch === "*" ? "[^/]*" : ch === "?" ? "[^/]" : esc(ch))).join("") + "$", "i");
/** 語が合言葉のファイルを道として指すか (glob も。grep の模様の字 "exiledesk-admin-nonce" だけは道でない) */
function nonceWord(t, dirs) {
  const home = lc(cr.homeDir());
  return (dirs && dirs.length ? dirs : [null]).some((d) => {
    const r = cr.resolveAt(d, t);
    if (!r) return /exiledesk-admin-n/i.test(t) && /[\\/]/.test(t); // 読めない道 ($X/…) は名前があれば止める側
    if (lc(r).endsWith(NONCE)) return true;
    if (!/[*?]/.test(r)) return false;
    try { return globRe(lc(r)).test(`${home}${NONCE}`); } catch { return true; }
  });
}
const NONCE_WHY = "管理画面の合言葉 (~/.claude/exiledesk-admin-nonce) は読まない (Y-114)。管理画面の書き込みはオーナーが画面で押した時だけ";
function nonceRead(tool, ti) {
  const p = tool === "Read" ? ti.file_path : tool === "Grep" ? ti.path : null;
  return p && lc(tidyPath(p)).endsWith(NONCE) ? NONCE_WHY : null;
}

module.exports = { releasedWhy, releasedChange, signalWhy, isSignal, SIGNAL_NAME, SIGNAL_WHY, nonceWord, nonceRead, NONCE_WHY };
