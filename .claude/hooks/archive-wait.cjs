// アーカイブの前に係の裏の見張りを止めさせて 20 秒待つ (G-69、オーナー 12-14「おｋならモニターも切るでついかでアーカイブ時。んで閉じるのは20秒後にしよう」「アーカイブｒｕｌｅのフックにいれてくれ」)。
// いつ: PreToolUse の SendMessage・mcp__ccd_session_mgmt__send_message (TaskStop で止めてと頼む送りを覚える) と mcp__ccd_session_mgmt__archive_session (覚えが無い・20 秒たっていない・10 分より古いなら止める)。
// 覚え: ~/.claude/exiledesk-stopasks.json = { "<local_… の id>": 送った時刻 (ms) }。値は数だけ、効くのは送ってから 10 分 (古い物は捨てる)。
// 通す: "self" (自分を片付ける)・id の無い呼び。入口 run.cjs の STRICT (落ちた・壊れた入力は、アーカイブなら止める)。
const fs = require("fs");
const path = require("path");
const os = require("os");

const WAIT_MS = 20e3;
const KEEP_MS = 600e3; // 1215-B-16: 古い覚えは効かせない (頼んだ後に係がまた見張りを立てているかもしれない)
const FILE = path.join(os.homedir(), ".claude", "exiledesk-stopasks.json");
const read = () => { try { const o = JSON.parse(fs.readFileSync(FILE, "utf8")); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch { return {}; } };
const write = (o) => { try { fs.writeFileSync(FILE, JSON.stringify(o)); } catch {} };
const block = (why) => { process.stderr.write(`[ExileDesk の見張り] 止めました: ${why} (G-69・G-26b (g))\n`); process.exit(2); };
const idOf = (s) => (String(s || "").match(/local_[0-9a-f-]{8,}/) || [""])[0];
// 止めてと頼む文か (1215-B-16: 「TaskStop は要りません」「TaskStop で止めなくてよい」は頼みではない)
const asksStop = (text) => /TaskStop[^。\n]{0,30}(?:止め|とめ|切っ|切り|して|する|実行|願|頼)/.test(text) && !/TaskStop[^。\n]{0,30}(?:要りません|要らな|いりません|いらな|不要|止めな|とめな|止めず|しない|しなくて|せずに)/.test(text);

let input;
// 1215-B-22: 壊れた入力は黙って通さない (入口 run.cjs が止める)
try { input = JSON.parse(fs.readFileSync(0, "utf8")); } catch { throw new Error("入力を読めない (壊れた JSON・空)"); }
if (!input || typeof input !== "object") throw new Error("入力を読めない (形が違う)");
const tool = String(input.tool_name || "");
global.__exiledeskTool = tool; // 入口 run.cjs が、落ちた時に送り (SendMessage) なら通す
const ti = input.tool_input || {};
const now = Date.now();
// 効く覚え = 数で、今より後でなく、10 分以内
const live = (t) => typeof t === "number" && Number.isFinite(t) && t <= now && now - t <= KEEP_MS;

if (/^(SendMessage|mcp__ccd_session_mgmt__send_message)$/.test(tool)) {
  const id = idOf(tool === "SendMessage" ? ti.to : ti.session_id || ti.to);
  const text = String(ti.message || ti.text || ti.prompt || "");
  if (id && asksStop(text)) {
    const o = read();
    for (const k of Object.keys(o)) if (!live(o[k])) delete o[k];
    o[id] = now;
    write(o);
  }
  process.exit(0);
}

if (tool === "mcp__ccd_session_mgmt__archive_session") {
  const raw = String(ti.session_id || "");
  if (!raw || raw === "self") process.exit(0);
  const id = idOf(raw) || raw;
  const t = read()[id];
  if (!live(t)) block(`アーカイブの前に、その係へ「Monitor など裏の作業を全部 TaskStop で止めて、番を終えて」と SendMessage で送る (宛先 ${id})。送ってから 20 秒たったらアーカイブする (頼みが効くのは送ってから 10 分。古い時は送り直す)`);
  const left = Math.ceil((t + WAIT_MS - now) / 1000);
  if (left > 0) block(`TaskStop を頼んでからまだ 20 秒たっていない (あと ${left} 秒)。待ってからアーカイブする`);
  process.exit(0);
}
process.exit(0);
