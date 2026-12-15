// index の写し (12-10 監査の直し B1・B2、フック係 fix-hooks)。
// index (indexFile) の中身を一時の置き場 os.tmpdir()/exiledesk-index/<gitDir と tag の hash>/t に写す。前回の写し (manifest.json) との差だけ書く
// (初回 約 5 秒、次から 1 秒未満)。返す env で git を呼ぶと index の控えを読み、作業ツリー = 置き場 (ほかのセッションの書きかけは見えない)。
// node_modules は top か repo の物へ junction。使う所: commit の見張り precommit-guard.mjs (tag "")・main 全体の見張り check-all.mjs (tag "head")
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

/** { tree, env, changed (書いたファイルの数), git (env 付きで git を呼ぶ) } */
function mirrorIndex(gitDir, indexFile, { tag = "", top = "", repo = "" } = {}) {
  const key = crypto.createHash("sha1").update(gitDir.toLowerCase().replace(/\\/g, "/") + (tag ? `#${tag}` : "")).digest("hex").slice(0, 12);
  const base = path.join(os.tmpdir(), "exiledesk-index", key);
  const tree = path.join(base, "t"), copy = path.join(base, "index"), manFile = path.join(base, "manifest.json");
  fs.mkdirSync(base, { recursive: true });
  if (path.resolve(indexFile) !== path.resolve(copy)) fs.copyFileSync(indexFile, copy);
  const env = { ...process.env, GIT_DIR: gitDir, GIT_WORK_TREE: tree, GIT_INDEX_FILE: copy, GIT_OPTIONAL_LOCKS: "0" };
  const git = (args, opt = {}) => execFileSync("git", args, { encoding: "utf8", windowsHide: true, maxBuffer: 1 << 28, env, cwd: base, ...opt });
  let old = null;
  try { if (fs.existsSync(tree)) old = JSON.parse(fs.readFileSync(manFile, "utf8")); } catch { old = null; }
  if (!old) { fs.rmSync(tree, { recursive: true, force: true }); old = {}; }
  fs.mkdirSync(tree, { recursive: true });
  const now = {};
  for (const e of git(["ls-files", "-s", "-z"]).split("\0")) {
    if (!e) continue;
    const tab = e.indexOf("\t");
    const [mode, sha, stage] = e.slice(0, tab).split(" ");
    if (mode === "160000" || stage !== "0") continue;
    now[e.slice(tab + 1)] = `${mode} ${sha}`;
  }
  for (const p of Object.keys(old)) if (!(p in now)) fs.rmSync(path.join(tree, p), { force: true });
  // 前回の後に写しの中で書き換えられた・消されたファイル (見張りの台本が控えを書いた等) も写し直す。index が同じでも写しが index と違うと次の commit が止まる (12-10 エミュ部長の報告、監査部長)
  let manAt = 0;
  try { manAt = fs.statSync(manFile).mtimeMs; } catch {}
  const dirty = (p) => { try { return fs.statSync(path.join(tree, p)).mtimeMs > manAt + 1; } catch { return true; } };
  const changed = Object.keys(now).filter((p) => old[p] !== now[p] || dirty(p));
  // 書く前に manifest を消す (途中で落ちたら次は丸ごと書き直す)
  fs.rmSync(manFile, { force: true });
  if (changed.length) {
    git(["checkout-index", "-f", "-z", "--stdin", `--prefix=${tree.replace(/\\/g, "/")}/`], { input: changed.join("\0") });
    // 1215-C-02: 写した中身が index の blob と同じかを確かめる。属性 (.gitattributes・.git/info/attributes の filter・ident・working-tree-encoding) と設定の smudge で、
    //   見張りに見せる写しだけを別の中身にできる。改行の付け替え (autocrlf・eol) だけの差は同じと見て、違う物は blob をそのまま書く
    const sha = (buf) => crypto.createHash("sha1").update(`blob ${buf.length}\0`).update(buf).digest("hex");
    const lf = (buf) => Buffer.from(buf.toString("latin1").replace(/\r\n/g, "\n"), "latin1");
    for (const p of changed) {
      const want = now[p].split(" ")[1];
      let buf = null;
      try { buf = fs.readFileSync(path.join(tree, p)); } catch {}
      if (buf && (sha(buf) === want || (buf.includes(13) && sha(lf(buf)) === want))) continue;
      fs.writeFileSync(path.join(tree, p), git(["cat-file", "blob", want], { encoding: "buffer" }));
    }
  }
  fs.writeFileSync(manFile, JSON.stringify(now));
  const nm = path.join(tree, "node_modules");
  if (!fs.existsSync(nm)) {
    const src = [top, repo].filter(Boolean).map((d) => path.join(d, "node_modules")).find((p) => fs.existsSync(p));
    if (src) fs.symlinkSync(fs.realpathSync(src), nm, "junction");
  }
  return { tree, env, changed: changed.length, git };
}

module.exports = { mirrorIndex };
