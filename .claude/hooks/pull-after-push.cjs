// G-57 main へ push したら本線の手元 (main の作業場) を最新にする (PostToolUse、Bash / PowerShell)。
// どのセッション (最終チェック長の出しの push も) でも、git push の行に main があれば、本線の手元を origin/main へ早送りする。
// 本線の手元が main でない・追跡しているファイルに書きかけがある・早送りできない時は触らず一言だけ。vite の口が変わったら 1440 の立て直しを知らせる。
// オーナー 11-23「pullしてってなんかいいえばいいのこれ」→ 案ア「アで」、「これは最終チェックが動いて完了後自動でやるようにフックしといって」
const { execFileSync } = require("child_process");

let raw = "";
process.stdin.on("data", (d) => { raw += d; });
process.stdin.on("end", () => {
  let input = {};
  try { input = JSON.parse(raw || "{}"); } catch { return; }
  const cmd = String(input?.tool_input?.command || "");
  // git push の後 (--dry-run は除く)。push が git の次の言葉の物だけ (commit の文の中の「push」で動かない)
  // 1215-B-24: 行に「main」の字が無い push (git push・git push origin HEAD・変数の行き先) も見る。main へ出たかは字でなく実物 (本線の手元が origin/main より後ろか) で決める
  const push = cmd.split(/\r?\n|&&|\|\||;/).find((l) => /\bgit(\s+-[Cc]\s+("[^"]*"|\S+))*\s+push\b/.test(l));
  if (!push || /--dry-run|\s-n\b/.test(push)) return;
  const named = /\bmain\b/.test(push);
  const git = (dir, ...a) => execFileSync("git", ["-C", dir, ...a], { encoding: "utf8", windowsHide: true, timeout: 20000, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const say = (msg) => process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: msg } }));
  try {
    const here = String(input.cwd || process.cwd());
    const main = (git(here, "worktree", "list", "--porcelain").match(/^worktree (.+)$/m) || [])[1]?.trim();
    if (!main) return;
    const before = git(main, "rev-parse", "HEAD");
    const after = git(main, "rev-parse", "origin/main");
    // main の字の無い push は、本線の手元が origin/main より後ろの時だけ先へ進む (ほかの枝への push で一言を出さない)
    if (!named) { if (before === after) return; try { git(main, "merge-base", "--is-ancestor", "HEAD", "origin/main"); } catch { return; } }
    if (git(main, "rev-parse", "--abbrev-ref", "HEAD") !== "main") return say(`【pull】本線の手元が main でないので最新にしなかった (G-57)`);
    if (git(main, "status", "--porcelain", "-uno")) return say(`【pull】本線の手元に書きかけがあるので最新にしなかった (G-57)。中身を見てから pull する`);
    if (before === after) return;
    // 手元が origin/main より先 (push 前の commit がある) なら黙る
    try { git(main, "merge-base", "--is-ancestor", "origin/main", "HEAD"); return; } catch {}
    try { git(main, "merge-base", "--is-ancestor", "HEAD", "origin/main"); } catch { return say(`【pull】本線の手元が origin/main から分かれているので最新にしなかった (G-57)`); }
    git(main, "merge", "--ff-only", "-q", "origin/main");
    const files = git(main, "diff", "--name-only", before, after).split(/\r?\n/);
    const vite = files.some((f) => /^vite[^/]*\.config\.|^scripts\/vite-/.test(f));
    say(`【pull】本線の手元を ${after.slice(0, 9)} に最新にした (G-57、開発版は読み直される)。${vite ? "vite の口が変わったので 1440 の開発サーバーを立て直す。" : ""}`);
  } catch { /* 見張りで手を止めない */ }
});
