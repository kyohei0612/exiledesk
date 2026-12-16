// G-58 動画の章を作る前の読みの確かめ (11-24 オーナー「動画前に読み方チェック編集長のフックに追加しといてめっちゃ大事」、11-29 撤回、12-09 戻した)
// 12-09 足し: 印の consist (整合の数え = 全行を読ませ直し、言葉ごとに期待のカナとの違い) がその章で 0 でなければ止める。印 {"sections":[0],"consist":{"0":0}}
// video/scripts/build_chapter.py (と build_chapters を直に呼ぶ物) は、作る章の番号が
// 印 ~/.claude/exiledesk-reading-ok/<台本の名前>.json の sections に無ければ止める。
// 印はオーナーが読みの確かめ表に OK を出した後にブラックが足す ({"sections":[0,1]})。
const fs = require("fs");
const os = require("os");
const path = require("path");

const DIR = path.join(os.homedir(), ".claude", "exiledesk-reading-ok");
const org = require(path.join(__dirname, "org-guard.cjs"));
// 1215-B-18: 台本の名前 (build_chapter.py) のほか、モジュールの形 (python -m scripts.build_chapter)・python3.12・行の継ぎも
const BUILD = /\bbuild_chapters?\b/;
const PYTHON = /(^|[\s"'\/\\])(python[\d.]*w?|py|uv|poetry|pipx)(\.exe)?["']?\s|^\s*\S*build_chapter\.py(?=["'\s]|$)/i;

/** 止める理由 (通すなら null)。cmd は変数を広げた後のコマンド、repo は本線の道 */
function readingBlock(raw, repo, ps) {
  // commit の文・heredoc の中身・echo / grep などの字は見ない (動かすコマンドだけ)。行の継ぎは畳む
  const cmd = org.bare(raw, ps);
  if (!org.segs(cmd).some((s) => BUILD.test(s.text) && PYTHON.test(s.text) && !org.readOnly(s.text))) return null;
  const m = cmd.match(/([\w.-]+)\.json\b/);
  if (!m) return "動画の章を作る前の読みの確かめ (G-58): どの台本を作るか読めなかった。data/scripts/<名前>.json をコマンドに書いてもう一度";
  const name = m[1];
  const mw = require(path.join(__dirname, "marks.cjs")).readingWhy(name);
  if (mw && mw !== "印が無い") return `動画の章を作る前の読みの確かめ (G-58): 読みの印 ${name}.json が使えない (${mw})。オーナーの OK を受けたセッションが {"引用":"<オーナーの言葉>","sections":[…],"consist":{…}} を Write で丸ごと置き直す (G-38b)`;
  let ok = [], consist = {};
  try { const j = JSON.parse(fs.readFileSync(path.join(DIR, `${name}.json`), "utf8")); ok = j.sections || []; consist = j.consist || {}; } catch {}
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
  if (!miss.length) {
    const bad = want.filter((i) => consist[String(i)] !== 0);
    return bad.length ? `動画の章を作る前の読みの確かめ (G-58): ${name} の章 ${bad.join("・")} は整合の数えが 0 になっていない (印の consist)。辞書を直した後に全行を読ませ直し、言葉ごとに期待のカナとの違いを数えて 0 にしてからブラックへ` : null;
  }
  return `動画の章を作る前の読みの確かめ (G-58): ${name} の章 ${miss.join("・")} (0 始まり) は読みの OK がまだ。台詞を VOICEVOX に読ませた「読みの確かめ表」(読みが違う物 → 直す案 / 辞書に無い漢字の言葉 → 今の読み) をブラックへ出し、オーナーの OK の後にブラックが印 ${path.join(DIR, `${name}.json`)} の sections に番号を足すのを待つ`;
}

module.exports = { readingBlock, DIR };
