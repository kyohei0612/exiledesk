// G-58 動画の章を作る前の読みの確かめ (11-24 オーナー「動画前に読み方チェック編集長のフックに追加しといてめっちゃ大事」)
// video/scripts/build_chapter.py (と build_chapters を直に呼ぶ物) は、作る章の番号が
// 印 ~/.claude/exiledesk-reading-ok/<台本の名前>.json の sections に無ければ止める。
// 印はオーナーが読みの確かめ表に OK を出した後にブラックが足す ({"sections":[0,1]})。
const fs = require("fs");
const os = require("os");
const path = require("path");

const DIR = path.join(os.homedir(), ".claude", "exiledesk-reading-ok");
const BUILD = /build_chapter\.py|\bbuild_chapters\b/;

/** 止める理由 (通すなら null)。cmd は変数を広げた後のコマンド、repo は本線の道 */
function readingBlock(raw, repo) {
  // commit の文・heredoc の中身・echo / grep などの字は見ない (動かすコマンドだけ)
  const cmd = String(raw)
    .replace(/<<-?\s*["']?(\w+)["']?[^\n]*\n[\s\S]*?\n\1(?=\s|$)/g, "")
    .replace(/(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g, "");
  if (!cmd.split(/[;&|\n]+/).some((s) => BUILD.test(s) && /(^|[\s"'\/\\])(python3?|py|uv)(\.exe)?["']?\s/.test(s))) return null;
  const m = cmd.match(/([\w.-]+)\.json\b/);
  if (!m) return "動画の章を作る前の読みの確かめ (G-58): どの台本を作るか読めなかった。data/scripts/<名前>.json をコマンドに書いてもう一度";
  const name = m[1];
  let ok = [];
  try { ok = JSON.parse(fs.readFileSync(path.join(DIR, `${name}.json`), "utf8")).sections || []; } catch {}
  let want = null;
  const only = cmd.match(/--only((?:\s+\d+)+)/);
  if (only) want = only[1].trim().split(/\s+/).map(Number);
  else {
    try {
      const f = path.join(repo, "video", "data", "scripts", `${name}.json`);
      const n = (JSON.parse(fs.readFileSync(f, "utf8")).sections || []).length;
      want = Array.from({ length: n }, (_, i) => i);
    } catch { want = null; }
  }
  if (!want) return `動画の章を作る前の読みの確かめ (G-58): 台本 ${name}.json の章の数が読めなかった。--only <章の番号> を付けてもう一度`;
  const miss = want.filter((i) => !ok.includes(i));
  if (!miss.length) return null;
  return `動画の章を作る前の読みの確かめ (G-58): ${name} の章 ${miss.join("・")} (0 始まり) は読みの OK がまだ。台詞を VOICEVOX に読ませた「読みの確かめ表」(読みが違う物 → 直す案 / 辞書に無い漢字の言葉 → 今の読み) をブラックへ出し、オーナーの OK の後にブラックが印 ${path.join(DIR, `${name}.json`)} の sections に番号を足すのを待つ`;
}

module.exports = { readingBlock, DIR };
