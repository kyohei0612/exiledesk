// 見張りの台本 (12-08 ブラック 266 が下書きから写した)。呼ぶのは commit の見張り (.claude/hooks/tree-checks-guard.cjs の commit の所)。
// 見張り「木の全写しを増やさない」(オーナー 12-08「全写しの見張り欲しいよな絶対必要ないから」)。
// 経緯: 兄弟の鍵を箱ごとに作り直して 1 手 8 秒 (11-25 戦争屋の弓)、sibNext の copyToMates が兄弟ごとに木を丸ごと写し・木の全部の見本を作り直して 1 手 2.7 秒 (12-08)。
// 中身: commit に入る木のコード (src/services/simulator・src/views/simulator) の差分で、下の形の行が増えたファイルがあれば止める。
//   木を丸ごと写す = JSON.parse(JSON.stringify(  / structuredClone(  / clone(d) clone(doc) clone(tree)
//   木の全部の見本・鍵を作り直す = frameOfDoc(  / mateKeys(
// 減る・同じなら通す (今ある戻すの控え・保存・描く時の 1 回はそのまま)。どうしても要る時は commit の文に「全写しの訳: …」を書けば通す。
// 使い方: node scripts/full-copy-guard.mjs "<commit の文>"   (staged の差分を見る。止める時は 1 行目「[全写し]」で終わりの値 1)
// 差分の読み (1215-C-02): git の設定・属性に左右されない口と読み (.claude/hooks/gitplain.cjs)。git が落ちたら終わりの値 2 以上 = 呼ぶ側が「回らなかった」で止める
// 数え方 (1215-C-08): 足した行・消した行を (注釈の行を除いて) つないだ字で数える = 2 行に割った JSON.parse(⏎JSON.stringify( も、空白を挟んだ structuredClone ( も、
//   別名に入れる const sc = structuredClone も、clone(doc as Doc)・clone(doc.value)・clone(toRaw(tree)) も同じ 1 個
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const { TEXT, parsePatch, plainEnv } = createRequire(import.meta.url)("../.claude/hooks/gitplain.cjs");
const msg = process.argv[2] ?? "";
if (/全写しの訳\s*[:：]\s*\S/.test(msg)) process.exit(0);

const PAT = /\bJSON\s*\.\s*parse\s*\(\s*JSON\s*\.\s*stringify\s*\(|\bstructuredClone\b|\bclone\s*\(\s*(?:toRaw\s*\(\s*)?(?:[\w$]+\s*\.\s*)*(?:d|doc|tree)\b(?:\s*\.\s*value\b)?(?!\s*\.\s*[\w$])|\bframeOfDoc\s*\(|\bmateKeys\s*\(/g;
const SCOPE = /^src\/(services|views)\/simulator\//;
const isComment = (s) => /^\s*(\/\/|\*|\/\*)/.test(s);
const count = (lines) => (lines.filter((l) => !isComment(l)).join("\n").match(PAT) ?? []).length;

let diff = "";
try { diff = execFileSync("git", ["diff", "--cached", "-U0", "-M", ...TEXT, "--", "src/services/simulator", "src/views/simulator"], { encoding: "utf8", maxBuffer: 1 << 28, windowsHide: true, env: plainEnv() }); }
catch (e) { console.log(`[全写し] 差分を読めなかった (${String(e && e.message).split(/\r?\n/)[0].slice(0, 80)})。もう一度か、ブラックへ`); process.exit(1); }
const net = new Map();
for (const e of parsePatch(diff)) {
  if (!SCOPE.test(e.file)) continue;
  const n = count(e.plus) - count(e.minus);
  if (n) net.set(e.file, (net.get(e.file) ?? 0) + n);
}
const up = [...net].filter(([, n]) => n > 0);
if (!up.length) process.exit(0);
console.log(`[全写し] 木を丸ごと写す・木の全部を作り直す所が増えた: ${up.map(([f, n]) => `${f} +${n}`).join("・")}。` +
  "見るのは手を置いた箱の次の箱 (数箱) だけで足りる (オーナー 12-08「5箱くらいやろ見るの」)。箱ごと・兄弟ごとの繰り返しの中で木を写さない。" +
  "どうしても要るなら commit の文に「全写しの訳: …」");
process.exit(1);
