// 見張りの台本 (12-08 ブラック 266 が下書きから写した)。呼ぶのは commit の見張り (.claude/hooks/tree-checks-guard.cjs の commit の所)。
// 見張り「木の全写しを増やさない」(オーナー 12-08「全写しの見張り欲しいよな絶対必要ないから」)。
// 経緯: 兄弟の鍵を箱ごとに作り直して 1 手 8 秒 (11-25 戦争屋の弓)、sibNext の copyToMates が兄弟ごとに木を丸ごと写し・木の全部の見本を作り直して 1 手 2.7 秒 (12-08)。
// 中身: commit に入る木のコード (src/services/simulator・src/views/simulator) の差分で、下の形の行が増えたファイルがあれば止める。
//   木を丸ごと写す = JSON.parse(JSON.stringify(  / structuredClone(  / clone(d) clone(doc) clone(tree)
//   木の全部の見本・鍵を作り直す = frameOfDoc(  / mateKeys(
// 減る・同じなら通す (今ある戻すの控え・保存・描く時の 1 回はそのまま)。どうしても要る時は commit の文に「全写しの訳: …」を書けば通す。
// 使い方: node scripts/full-copy-guard.mjs "<commit の文>"   (staged の差分を見る。止める時は 1 行目「[全写し]」で終わりの値 1)
import { execFileSync } from "node:child_process";

const msg = process.argv[2] ?? "";
if (/全写しの訳\s*[:：]\s*\S/.test(msg)) process.exit(0);

const PAT = /JSON\.parse\(\s*JSON\.stringify\(|structuredClone\(|\bclone\(\s*(d|doc|tree)\s*\)|\bframeOfDoc\(|\bmateKeys\(/g;
const SCOPE = /^src\/(services|views)\/simulator\//;
const isComment = (s) => /^\s*(\/\/|\*|\/\*)/.test(s);

const diff = execFileSync("git", ["diff", "--cached", "-U0", "--no-color", "--", "src/services/simulator", "src/views/simulator"], { encoding: "utf8" });
const net = new Map();
let file = "";
for (const line of diff.split(/\r?\n/)) {
  const m = /^\+\+\+ b\/(.+)$/.exec(line);
  if (m) { file = m[1]; continue; }
  if (line.startsWith("--- ") || !SCOPE.test(file)) continue;
  const sign = line.startsWith("+") ? 1 : line.startsWith("-") ? -1 : 0;
  if (!sign || isComment(line.slice(1))) continue;
  const n = (line.slice(1).match(PAT) ?? []).length;
  if (n) net.set(file, (net.get(file) ?? 0) + sign * n);
}
const up = [...net].filter(([, n]) => n > 0);
if (!up.length) process.exit(0);
console.log(`[全写し] 木を丸ごと写す・木の全部を作り直す所が増えた: ${up.map(([f, n]) => `${f} +${n}`).join("・")}。` +
  "見るのは手を置いた箱の次の箱 (数箱) だけで足りる (オーナー 12-08「5箱くらいやろ見るの」)。箱ごと・兄弟ごとの繰り返しの中で木を写さない。" +
  "どうしても要るなら commit の文に「全写しの訳: …」");
process.exit(1);
