// 出しの頼みの記録の名前 (設計図 system.md Y-117、オーナー 12-08「おｋ」)
// 12-08 にブラックが出しの係への頼みに release888-run.log と書かせ、管理画面の出しの帯が止まって見えた。
// 帯が読むのは release-<版>-run.log・release-<版>.md・release-<版>-deploy*.(txt|out|log) (版 = 0.1.889 の形) だけ。
// guard (PreToolUse) の start_session・hand_off_to_session から呼ぶ。頼みの文と、そこが指す *-brief.md の中身を見る。
const fs = require("fs");

const VER = String.raw`\d+\.\d+\.\d+`;
const OK = [
  new RegExp(`^release-(${VER}|<版>)-run\\.log$`),
  new RegExp(`^release-(${VER}|<版>)\\.md$`),
  new RegExp(`^release-(${VER}|<版>)-deploy[\\d*]*\\.(txt|out|log)$`),
];
// 記録の名前らしい物 (run.log・deploy の出力・板の .md)。頼みの紙 (-brief.md) と台本 (.sh) などは見ない
// 1215-B-23: 大文字 (Release888-run.log) と、版の数字つきの deploy の名前 (deploy-1.0.8-run.log) も出しの記録の名前と見る
const TOKEN = /(?<![\w-])(?:release[\w.\-<>版*]*|deploy[\w.\-<>版*]*\d+\.\d+\.\d+[\w.\-<>版*]*|deploy-?\d{3,}[\w.\-<>版*]*)\.(?:log|md|txt|out)\b/gi;
const isRecord = (n) => /run\.log$|deploy[^.]*\.(txt|out|log)$/i.test(n) || (/\.md$/i.test(n) && !/-brief\.md$|notes?\.md$/i.test(n) && !/release\.md$/i.test(n));

/** 頼みの文が指す *-brief.md (絶対パス) の中身 */
function briefs(text) {
  const out = [];
  for (const m of String(text).matchAll(/[A-Za-z]:[\\/][^\s"'`<>|]*?-brief\.md/g)) {
    try { out.push(fs.readFileSync(m[0], "utf8")); } catch { /* 無い・読めない */ }
  }
  return out;
}

/** 返り = 止める訳 | null */
function releaseNamesBlock(text) {
  const all = [String(text || ""), ...briefs(text)].join("\n");
  const bad = [...new Set([...all.matchAll(TOKEN)].map((m) => m[0]).filter((n) => isRecord(n) && !OK.some((re) => re.test(n))))];
  if (!bad.length) return null;
  return `出しの頼みの記録の名前が Y-117 の形でない: ${bad.slice(0, 4).join("・")}。管理画面の出しの帯が読むのは release-<版>-run.log・release-<版>.md・release-<版>-deploy*.(txt|out|log) (版は 0.1.889 の形) だけ (12-08 に release888-run.log で帯が止まって見えた)。名前を直してもう一度`;
}

module.exports = { releaseNamesBlock };
