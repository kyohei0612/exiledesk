// オーナーへ送る物と問いの癖 (12-02 メモの整理で好みのメモからフックへ上げた。設計図 README ⑥ の G-53 ③④・G-64)
// guard (PreToolUse) から sendChecks、habits (Stop) から recipeInReply を呼ぶ
const fs = require("fs");
const os = require("os");
const path = require("path");

// 動画の公開・書き込みの印 (H28、ブラックがオーナーの OK の後に置き、済んだら消す)
const VIDEO_MARK = path.join(os.homedir(), ".claude", "exiledesk-video-ok");
const PROMPT_MAX = 1500;

// 返り: { block: 止める訳 | null, notes: 知らせ[] }
function sendChecks(tool, ti) {
  const notes = [];
  // F1・F2 (G-53 ③④): 共有ノートの絵はオーナーの側で開けない (11-08・11-21)・絵は render で (11-06「これこれ」)
  if (tool === "SendUserFile") {
    const files = (Array.isArray(ti.files) ? ti.files : []).map((f) => String(f).replace(/\\/g, "/"));
    if (files.some((f) => /side-session-notes/i.test(f)))
      return { block: "共有ノート (side-session-notes) の絵・ファイルはオーナーの側で開けない (G-53 ③)。ExileDesk/progress/owner-snaps/<題>/ へ写してから送る", notes };
    if (files.some((f) => /\.(png|jpe?g|webp|gif)$/i.test(f)) && ti.display !== "render")
      return { block: "絵は SendUserFile を display: \"render\" で送る (G-53 ④。付けないと画面に出ない・拡大できない)", notes };
  }
  // F4 (G-64 ①): 問いはポップでなく文で (11-05「文章で答えるからぽっぷいらん」、控えの問いも文 = G-26b (c))
  if (tool === "AskUserQuestion")
    return { block: "ポップ (AskUserQuestion) は使わない (G-64 ①)。問いは返事の文で 1 問ずつ、選ぶ物はア/イとおすすめを添えて書いて番を終える", notes };
  // D15 (G-64 ②、知らせ): 頼みの文は数行、中身は共有ノートの <名前>-brief.md (11-09「これも長くてスクロール必要」)
  if (tool === "mcp__ccd_session__start_session" && !ti.proposal_id && String(ti.prompt || "").length > PROMPT_MAX)
    notes.push(`立てる頼みの文が ${String(ti.prompt).length} 字 (G-64 ②、${PROMPT_MAX} 字まで): 中身は共有ノートの <名前>-brief.md に置き、文は数行で指す`);
  // H28 (G-64 ③): YouTube の公開・書き込み (--execute) はオーナーの OK の後 (動画の手引き 5)
  if (tool === "Bash" || tool === "PowerShell") {
    const cmd = String(ti.command || "");
    if (/\b(publish_video|youtube|upload)\w*(\.py)?\b[^\n;&|]*--execute\b/i.test(cmd) && !fs.existsSync(VIDEO_MARK))
      return { block: `YouTube の公開・書き込み (--execute) はオーナーの OK の後にブラックが置く印 (${VIDEO_MARK}) が要る (G-64 ③・動画の手引き 5)。--execute なしの試しは通る`, notes };
  }
  return { block: null, notes };
}

// F6 (G-64 ④、Stop): 最後の返事に長い #recipe= (500 字超) を貼った (11-29「次から短いURLで」)
function recipeInReply(transcriptText) {
  const lines = String(transcriptText || "").split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    let o;
    try { o = JSON.parse(lines[i]); } catch { continue; }
    if (o.type === "user" && o.message && typeof o.message.content === "string") return null; // オーナーの番より前は見ない
    if (o.type !== "assistant" || !o.message || !Array.isArray(o.message.content)) continue;
    const txt = o.message.content.filter((c) => c.type === "text").map((c) => c.text).join("\n");
    if (!txt) continue;
    return /#recipe=[^\s)>\]"']{500,}/.test(txt) ? "返事に長い #recipe= の URL がある (G-64 ④)。木は短い URL で渡す (1440 の /r/dev-new で作る、Y-70b)" : null;
  }
  return null;
}

module.exports = { sendChecks, recipeInReply };
