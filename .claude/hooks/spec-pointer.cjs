// G-61 コードを直す前に、そのファイルを指す設計図の決まりを見せる (止めない)。
// 設計図 docs/spec/*.md の行のうち、`...` の中にこのファイルの名前 (拡張子なし) を含む決まりの番号と見出しを出す。
// 同じセッションの同じファイルは 1 回だけ。撤回の行は出さない。オーナー 11-29「やろうか、わりともうつかうことばはきまってるからな」。
const fs = require("fs");
const path = require("path");
const os = require("os");

let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  try {
    main(JSON.parse(raw || "{}"));
  } catch {
    process.exit(0);
  }
});

function main(j) {
  const tool = j.tool_name || "";
  if (!/^(Edit|Write|MultiEdit)$/.test(tool)) return;
  const fp = String((j.tool_input && j.tool_input.file_path) || "").replace(/\\/g, "/");
  if (!/\/(src|server|scripts)\//.test(fp)) return;
  if (!/\.(ts|vue|js|mjs|cjs|tsx)$/.test(fp)) return;
  const base = path.basename(fp).replace(/\.[^.]+$/, "");
  if (base.length < 4 || /^(index|types?|main|utils?)$/.test(base)) return;

  const sid = String(j.session_id || "x").replace(/[^a-z0-9-]/gi, "");
  const seenFile = path.join(os.tmpdir(), "exiledesk-spec-pointer-" + sid + ".json");
  let seen = {};
  try { seen = JSON.parse(fs.readFileSync(seenFile, "utf8")); } catch {}
  if (seen[base]) return;

  const root = findRoot(j.cwd || process.cwd());
  if (!root) return;
  const dir = path.join(root, "docs", "spec");
  let files = [];
  try { files = fs.readdirSync(dir).filter((f) => f.endsWith(".md")); } catch { return; }

  const esc = base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const tick = new RegExp("`[^`]*\\b" + esc + "\\b[^`]*`");
  const head = /^- \*\*([A-Z]+-[0-9]+[a-z0-9]*)\s*([^*]*)\*\*/;
  const hits = [];
  for (const f of files) {
    let text = "";
    try { text = fs.readFileSync(path.join(dir, f), "utf8"); } catch { continue; }
    for (const line of text.split(/\r?\n/)) {
      if (!tick.test(line)) continue;
      const m = line.match(head);
      if (!m) continue;
      if (/\(撤回\)|— 撤回/.test(line.slice(0, 200))) continue;
      hits.push(m[1] + " " + m[2].trim().slice(0, 60) + " (" + f + ")");
    }
  }
  seen[base] = 1;
  try { fs.writeFileSync(seenFile, JSON.stringify(seen)); } catch {}
  if (!hits.length) return;

  const shown = hits.slice(0, 12);
  const more = hits.length > shown.length ? "\n…ほか " + (hits.length - shown.length) + " 本 (grep で `" + base + "` を探す)" : "";
  const msg =
    "【決まりの指し (G-61)】" + path.basename(fp) + " を指す設計図の決まり。直す前に読み、ぶつかる決まりはその行を直す (横に足さない):\n- " +
    shown.join("\n- ") + more;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: msg } }));
}

function findRoot(start) {
  let d = start;
  for (let i = 0; i < 8; i++) {
    if (fs.existsSync(path.join(d, "docs", "spec"))) return d;
    const up = path.dirname(d);
    if (up === d) break;
    d = up;
  }
  return null;
}
