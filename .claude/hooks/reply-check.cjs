// G-59 要望の返事は強制で届ける (11-24 オーナー「返事をただ置くだけルートは削除しておk　返事は強制で固定にしよう」)
// `kv key put "fbr:<id>"` (返事を置く、R-20) は、本線の public/force.txt の 2 行目「返事 …」にその id (頭 8 字) が無ければ止める。
// 手順: force.txt の 2 行目に id を足して commit → 返事を置く → 最終チェック長が本番を同じ中身で置き直す (U-36、出しの印が要る)。
const fs = require("fs");
const path = require("path");

/** 止める理由 (通すなら null)。cmd は変数を広げた後のコマンド、repo は本線の道 */
function replyBlock(raw, repo) {
  const cmd = String(raw)
    .replace(/<<-?\s*["']?(\w+)["']?[^\n]*\n[\s\S]*?\n\1(?=\s|$)/g, "")
    .replace(/(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g, "");
  const ids = [];
  for (const s of cmd.split(/[;&|\n]+/)) {
    if (!/\bkv\s+key\s+put\b/.test(s)) continue;
    const m = s.match(/["']?fbr:([0-9a-f]{8})/i);
    if (m) ids.push(m[1].toLowerCase());
  }
  if (!ids.length) return null;
  let line2 = "";
  try { line2 = fs.readFileSync(path.join(repo, "public", "force.txt"), "utf8").split(/\r?\n/)[1] || ""; } catch {}
  const miss = ids.filter((id) => !line2.toLowerCase().includes(id));
  if (!miss.length) return null;
  return `要望の返事は強制で届ける (G-59・R-20・U-36): 先に本線の public/force.txt の 2 行目「返事 …」に ${miss.join(",")} を足して (1 週間を過ぎた id は消す) commit し、それから返事を置く。置いた後は最終チェック長が本番を同じ中身で置き直す (出しの印が要る。返事だけの時はオーナーの「置いて」が「出して」を兼ねる、画面のコードを出す時は「出して」)`;
}

module.exports = { replyBlock };
