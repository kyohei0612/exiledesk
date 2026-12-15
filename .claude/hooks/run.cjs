// フックの入口 (登録はこの 1 本を呼ぶ: node .claude/hooks/run.cjs <名前>)。
// どの作業場 (worktree) から呼ばれても、main の作業場の .claude/hooks/<名前>.cjs を読む = 古い枝でも今の見張りが効く。
// main の作業場が見つからない時は、この置き場の物を読む。標準入力はそのまま中のフックが読む。
// 止める見張り (STRICT) は、ファイルが無い・読めない・途中で落ちた時に黙って通さず止める (12-10 監査 B5。前は落ちると終わりの値 1 = 通っていた)。
//   読むだけの道具 (Read・Grep など) は止めない (見張りが壊れても直す手順を読めるように)。書く道具と Bash・出しだけ止める
const path = require("path");
const fs = require("fs");
const name = String(process.argv[2] || "").replace(/[^a-z0-9-]/gi, "");
if (!name) process.exit(0);
// 値 = 中の切りの秒 (登録の時間切れより手前。登録の秒で切られると通ってしまう、1215-B-22): exiledesk-guard は登録 240 秒・tree-checks-guard は 30 秒・archive-wait は 10 秒
const STRICT = new Map([["exiledesk-guard", 220], ["tree-checks-guard", 25], ["archive-wait", 8]]);
if (STRICT.has(name)) {
  // 中のフックが標準入力を読んだ後で道具の名前を置く (global.__exiledeskTool)。読む前に落ちた時 (壊れた入力も) は止める側
  // archive-wait は送り (SendMessage) の覚えだけなので、落ちても送りは通す (止めるのはアーカイブ)
  const READ_ONLY_TOOLS = name === "archive-wait" ? /^(SendMessage|mcp__ccd_session_mgmt__send_message)$/ : /^(Read|Grep|Glob|Monitor|AskUserQuestion|SendUserFile)$/;
  const fail = (why) => {
    const tool = String(global.__exiledeskTool || "");
    if (READ_ONLY_TOOLS.test(tool)) { process.stderr.write(`[ExileDesk の見張り] 見張り ${name} が落ちた (${why})。読むだけなので通した。ブラックへ\n`); process.exit(0); }
    process.stderr.write(`[ExileDesk の見張り] 止めました: 見張り ${name} が落ちた・回らなかった (${why})。黙って通さない (B5)。ブラックへ (フックを直すのはオーナーの「あてて」の後)\n`);
    process.exit(2);
  };
  process.on("uncaughtException", (e) => fail(String(e && e.stack || e).split(/\r?\n/).slice(0, 2).join(" ").slice(0, 160)));
  process.on("unhandledRejection", (e) => fail(String(e && e.message || e).slice(0, 160)));
  // 登録の時間切れで切られると通ってしまうので、その手前で止める。同期で待つ間は鳴らないので、中の台本の待ちは各所で 150 秒まで (tree-checks-guard の git は 8 秒まで)
  setTimeout(() => fail(`${STRICT.get(name)} 秒で終わらなかった`), STRICT.get(name) * 1e3).unref();
}
let dir = __dirname;
try {
  const out = require("child_process").execFileSync("git", ["-C", __dirname, "worktree", "list", "--porcelain"], { encoding: "utf8", windowsHide: true, timeout: 4000, stdio: ["ignore", "pipe", "ignore"] });
  const main = (out.match(/^worktree (.+)$/m) || [])[1];
  if (main && fs.existsSync(path.join(main.trim(), ".claude", "hooks", name + ".cjs"))) dir = path.join(main.trim(), ".claude", "hooks");
} catch {}
const file = path.join(dir, name + ".cjs");
if (!fs.existsSync(file)) {
  if (STRICT.has(name)) {
    try { global.__exiledeskTool = JSON.parse(fs.readFileSync(0, "utf8")).tool_name; } catch {}
    process.emit("uncaughtException", new Error(`見張り ${file} が無い (消された・名前を変えた)`));
  }
  process.exit(0);
}
require(file);
