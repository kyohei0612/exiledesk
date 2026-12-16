// オーナーへ送る物と問いの癖 (12-02 メモの整理で好みのメモからフックへ上げた。設計図 README ⑥ の G-53 ②③④・G-64)
// guard (PreToolUse) から sendChecks、habits (Stop) から recipeInReply を呼ぶ
const fs = require("fs");
const os = require("os");
const path = require("path");
const org = require(path.join(__dirname, "org-guard.cjs"));
const cr = require(path.join(__dirname, "cmd-read.cjs"));

// 動画の公開・書き込みの印 (H28、ブラックがオーナーの OK の後に置き、済んだら消す)
const VIDEO_MARK = path.join(os.homedir(), ".claude", "exiledesk-video-ok");
const PROMPT_MAX = 1500;
const PIC = /\.(png|jpe?g|webp|gif|bmp)$/i;
// 通訳で回す区切り (python・py・uv run・.py を直に)
const PY = /(?:^|[\s"'`;(=\/\\])(?:python[\d.]*w?|py|uv|pipx|poetry)(?:\.exe)?["']?(?=\s)|\.py(?=["'\s]|$)/i;

/** YouTube の書き込み (1215-B-17): python の区切りに --execute がある。行の継ぎ・変数・字の割りは開いてから見る。探す・並べるだけの区切りは数えない */
function videoExecute(cmd, expand, ps) {
  let c = cr.tidy(String(cmd), !!ps); // 行の継ぎは読みの土台でそろえる
  if (expand) c = expand(c);
  const forms = [c];
  try { forms.push(require(path.join(__dirname, "holes.cjs")).unsplit(c)); } catch {}
  return forms.some((f) => org.segs(org.bare(f, ps)).some((s) => /(?:^|[\s"'=])--execute(?=["'\s=]|$)/.test(s.text) && PY.test(s.text) && !org.readOnly(s.text)));
}

// 返り: { block: 止める訳 | null, notes: 知らせ[] }。ctx = { expand: 変数を開く関数, transcript: 会話の記録の道 }
function sendChecks(tool, ti, ctx = {}) {
  const notes = [];
  // F1・F2 (G-53 ③④): 共有ノートの絵はオーナーの側で開けない (11-08・11-21)・絵は render で (11-06「これこれ」)
  if (tool === "SendUserFile") {
    const files = (Array.isArray(ti.files) ? ti.files : []).map((f) => String(f).replace(/\\/g, "/"));
    if (files.some((f) => /side-session-notes/i.test(f)))
      return { block: "共有ノート (side-session-notes) の絵・ファイルはオーナーの側で開けない (G-53 ③)。ExileDesk/progress/owner-snaps/<題>/ へ写してから送る", notes };
    if (files.some((f) => PIC.test(f)) && ti.display !== "render")
      return { block: "絵は SendUserFile を display: \"render\" で送る (G-53 ④。付けないと画面に出ない・拡大できない)", notes };
    // 送る絵は先に見る (G-53 ②、オーナー 11-17「てか開発版めちゃくちゃやんUI」): 送る絵のどれかを、このセッションで Read で開いた跡 (同じファイル名) が無ければ止める。
    // 1215-B-19: 跡は Read の呼びだけ (同じ名前の Write / Edit は数えない)。会話の記録を読めない時は見た事にしない
    const pics = files.map((f) => f.split("/").pop()).filter((b) => PIC.test(b));
    if (pics.length) {
      const read = new Set();
      let ok = true;
      try {
        for (const l of fs.readFileSync(String(ctx.transcript || ""), "utf8").split("\n")) {
          if (!l.includes('"Read"')) continue;
          let j; try { j = JSON.parse(l); } catch { continue; }
          const c = j.type === "assistant" && j.message && j.message.content;
          for (const x of Array.isArray(c) ? c : []) if (x && x.type === "tool_use" && x.name === "Read" && x.input && x.input.file_path) read.add(String(x.input.file_path).replace(/\\/g, "/").split("/").pop().toLowerCase());
        }
      } catch { ok = false; }
      const unseen = pics.filter((b) => !read.has(b.toLowerCase()));
      if (!ok || unseen.length) return { block: `送る前に絵を Read で開いて、画面全体に崩れ (重なり・切れ・送り棒・小さすぎる字) が無いかを見る (G-53)${ok ? "" : "。会話の記録を読めず、Read の跡を確かめられない"}: ${(ok ? unseen : pics).slice(0, 4).join("・")}`, notes };
    }
  }
  // F4 (G-64 ①): 問いはポップでなく文で (11-05「文章で答えるからぽっぷいらん」、控えの問いも文 = G-26b (c))
  if (tool === "AskUserQuestion")
    return { block: "ポップ (AskUserQuestion) は使わない (G-64 ①)。問いは返事の文で 1 問ずつ、選ぶ物はア/イとおすすめを添えて書いて番を終える", notes };
  // D15 (G-64 ②、知らせ): 頼みの文は数行、中身は共有ノートの <名前>-brief.md (11-09「これも長くてスクロール必要」)
  if (tool === "mcp__ccd_session__start_session" && String(ti.prompt || "").length > PROMPT_MAX)
    notes.push(`立てる頼みの文が ${String(ti.prompt).length} 字 (G-64 ②、${PROMPT_MAX} 字まで): 中身は共有ノートの <名前>-brief.md に置き、文は数行で指す`);
  // H28 (G-64 ③): YouTube の公開・書き込み (--execute) はオーナーの OK の後 (動画の手引き 5)
  if (tool === "Bash" || tool === "PowerShell") {
    if (videoExecute(ti.command || "", ctx.expand, tool === "PowerShell") && !require(path.join(__dirname, "marks.cjs")).ok("video"))
      return { block: `YouTube の公開・書き込み (python の台本の --execute。publish_video・set_privacy・update_description・apply_channel・desc_head_all) はオーナーの OK の後にブラックが置く印 (${VIDEO_MARK}) が要る (G-64 ③・動画の手引き 5。置き方は G-38b = 引用の行・2 時間${require(path.join(__dirname, "marks.cjs")).tip("video")})。--execute なしの試しは通る`, notes };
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

module.exports = { sendChecks, recipeInReply, videoExecute };
