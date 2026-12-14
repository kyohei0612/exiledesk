// アーカイブの前に係の裏の見張りを止めさせて 20 秒待つ (G-69、オーナー 12-14「おｋならモニターも切るでついかでアーカイブ時。んで閉じるのは20秒後にしよう」「アーカイブｒｕｌｅのフックにいれてくれ」)。
// いつ: PreToolUse の SendMessage・mcp__ccd_session_mgmt__send_message (TaskStop を頼む送りを覚える) と mcp__ccd_session_mgmt__archive_session (覚えが無い・20 秒たっていないなら止める)。
// 覚え: ~/.claude/exiledesk-stopasks.json = { "<local_… の id>": 送った時刻 (ms) }。7 日より古い物は捨てる。
// 通す: "self" (自分を片付ける)・id の無い呼び。
const fs = require("fs");
const path = require("path");
const os = require("os");

const WAIT_MS = 20e3;
const FILE = path.join(os.homedir(), ".claude", "exiledesk-stopasks.json");
const read = () => { try { return JSON.parse(fs.readFileSync(FILE, "utf8")) || {}; } catch { return {}; } };
const write = (o) => { try { fs.writeFileSync(FILE, JSON.stringify(o)); } catch {} };
const block = (why) => { process.stderr.write(`[ExileDesk の見張り] 止めました: ${why} (G-69・G-26b (g))\n`); process.exit(2); };
const idOf = (s) => (String(s || "").match(/local_[0-9a-f-]{8,}/) || [""])[0];

let input = {};
try { input = JSON.parse(fs.readFileSync(0, "utf8")); } catch { process.exit(0); }
const tool = String(input.tool_name || "");
const ti = input.tool_input || {};
const now = Date.now();

if (/^(SendMessage|mcp__ccd_session_mgmt__send_message)$/.test(tool)) {
  const id = idOf(tool === "SendMessage" ? ti.to : ti.session_id || ti.to);
  const text = String(ti.message || ti.text || ti.prompt || "");
  if (id && /TaskStop/.test(text)) {
    const o = read();
    for (const k of Object.keys(o)) if (now - o[k] > 7 * 864e5) delete o[k];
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
  if (!t) block(`アーカイブの前に、その係へ「Monitor など裏の作業を全部 TaskStop で止めて、番を終えて」と SendMessage で送る (宛先 ${id})。送ってから 20 秒たったらアーカイブする`);
  const left = Math.ceil((t + WAIT_MS - now) / 1000);
  if (left > 0) block(`TaskStop を頼んでからまだ 20 秒たっていない (あと ${left} 秒)。待ってからアーカイブする`);
  process.exit(0);
}
process.exit(0);
