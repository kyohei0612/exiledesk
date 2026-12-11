#!/usr/bin/env node
/**
 * check-ja-terms.mjs — 画面に出す日本語がゲーム公式の言い回しか見る (2026-09-22)
 *
 * オーナー指示:「そのルールブック、クライアントの日本語とずれてるところあるね。辞書引き直して
 * 全部正しい日本語に直さんと直訳のままいくぞ」。
 *
 * ## 何を見るか
 *   1. **禁止語** … 直訳と分かっている言い回し。公式の語に直させる (ここが落ちる = 直訳が混ざった)
 *   2. **生成物の突き合わせ** … price-keys / catalysts の ja が、いま手元のクライアント辞書と一致するか
 *   3. **見慣れない語** (参考) … クライアントの日本語コーパスに 1 度も出てこない語。
 *      うちの言い回し (「出品」「取引所」) も混ざるので**落としません**。増えたら目で見る用。
 *
 * ## 分かったこと (2026-09-22 の初回)
 *   接頭辞 / 接尾辞 → **プレフィックス / サフィックス**。
 *   **ゲームは両方使っています。**クライアントの日本語表を全部数えると:
 *     カタカナ … PassiveSkills 9 件 + カレンシー / お告げの効果文 10〜12 件
 *     漢字     … ActiveSkills のスキル説明 1 件 + Mods の名前 2 件 (「接頭辞の」「接尾辞付き」)
 *   **クラフトの文脈 (カレンシー・お告げ・パッシブ) はカタカナ**なので、こちらに揃える。
 *   お告げの効果文が「次に使用する消去のオーブはサフィックスモッドをのみを取り除く」。
 *
 *   触媒 → **カタリスト**。ただし「触媒の高貴のお告げ」(Omen of Catalysing Exaltation) は
 *   公式にこの字なので、そこだけは触らない。
 *
 * ## corpus に入れていない物
 * `data-cache/client-export/tables/Japanese/` の生の表は**入れていません** (リポジトリに
 * 無い環境がある)。上の件数はそれを直接数えた結果で、`src/i18n/` の抽出物だけでは
 * ActiveSkills / Mods の名前は見えません。**「corpus に無い = 公式に無い」ではない**ことに注意。
 *
 *   node scripts/check-ja-terms.mjs
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let failed = 0;
const fail = (m) => { console.log(`   NG: ${m}`); failed++; };

/** 直訳と分かっている言い回し。`allow` に入る文脈だけは見逃す */
const BANNED = [
  { bad: "接頭辞", good: "プレフィックス", why: "ゲームのお告げ文面が「プレフィックスモッド」" },
  { bad: "接尾辞", good: "サフィックス", why: "ゲームのお告げ文面が「サフィックスモッド」" },
  {
    bad: "触媒", good: "カタリスト", why: "アイテムは「肉体のカタリスト」等",
    // 「触媒の高貴のお告げ」は公式名 (略して「触媒の高貴」「触媒のお告げ」も同じお告げ)。オーナーの発言の引用は書き換えない (言った通りを残す)
    // 行をまたぐ引用 (「オーナー」と「「…」」が別の行) は下の OWNER_QUOTE で拾えないので、言った通りの文をここに置く
    allow: ["触媒の高貴", "触媒のお告げ", "触媒の品質、生贄の高貴", "品質上げた際の触媒成功率", "宝飾品で触媒を使える時", "ここ (ツリー) でも、触媒などの設定"],
  },
];
/** オーナーの言葉の引用 (オーナー 12-10「…」の形)。言った通りを残すので禁止語を見ない */
const OWNER_QUOTE = /オーナー[^「」]{0,16}「[^」]*」/g;
/** 許す語と引用を抜いた残り (前は許す語が 1 つでもある行を丸ごと見逃していた。12-10) */
const rest = (line, allow) => (allow ?? []).reduce((s, a) => s.split(a).join(""), line.replace(OWNER_QUOTE, ""));

/** 走査するディレクトリ (画面に出る物だけ。i18n の辞書そのものは対象外) */
const DIRS = ["src/services", "src/views", "src/components", "src/state"];
const files = [];
const walk = (d) => {
  let entries;
  try { entries = readdirSync(d); } catch { return; }
  for (const f of entries) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|vue)$/.test(p)) files.push(p);
  }
};
for (const d of DIRS) walk(join(ROOT, d));
const rel = (f) => f.slice(ROOT.length + 1).split(String.fromCharCode(92)).join("/");

// ---- 1. 禁止語 ----
console.log(`禁止語 (走査 ${files.length} ファイル):`);
for (const b of BANNED) {
  const hits = [];
  for (const f of files) {
    readFileSync(f, "utf8").split("\n").forEach((line, i) => {
      if (!line.includes(b.bad)) return;
      if (!rest(line, b.allow).includes(b.bad)) return;
      hits.push(`${rel(f)}:${i + 1}`);
    });
  }
  console.log(`  ${hits.length === 0 ? "○" : "×"} ${b.bad} → ${b.good}  (${b.why})`);
  for (const h of hits) fail(`${h} に「${b.bad}」(「${b.good}」のはず)`);
}

// ---- 1b. 画面の文の言い方 (文字列の中だけ。コメントは見ない、12-11 ジン) ----
// 上の禁止語はコメントも見るが、ここの語はコメント (経緯・オーナーの言葉) に多く残るので、コメントを抜いた文字列の中だけを見る。
// アプリだけの画面 (src/views/htc-craft/) は見ない (アプリは廃止予定で直さない)。1.0 のデータの入れ替えで名前がずれないよう、名前はデータの表から引く (E-90・E-91)
const OMEN_NAMES = Object.values(JSON.parse(readFileSync(join(ROOT, "src/i18n/currency-hover-ja.json"), "utf8")))
  .map((v) => v.n).filter((n) => typeof n === "string" && n.endsWith("お告げ"));
const TEXT_RULES = [
  { row: "E-95", re: /普通の ?MOD/g, good: "一般 MOD" },
  { row: "U-62", re: /木/g, good: "ツリー", trOnly: true }, // tr() の日本語の文だけ (「木」はコード・ほかの文の語に混ざる)
  { row: "T-08", re: /古びた骨/g, good: "古代の骨 (データは 古代の顎骨 / 肋骨 / 鎖骨。名前は jaOfPriceKey)" },
  // お告げの名前を指す形 (左・右・偉大・大いなる で始まる物と、アビスの無い「反響のお告げ」) がデータ (currency-hover-ja.json) の名前と同じか。
  // 「結晶化のお告げ」「勢力のお告げ」のような種類の呼び方は見ない。名前を出す所は engine の jaOfOmen で引く
  { row: "T-08", re: /(?:左側?|右側?|左手|右手|偉大なる?|大いなる)の?[^\s「」『』()（）、。・:：,，!！?？*[\]{}"'`$/]*?のお告げ|(?<!アビスの)反響のお告げ/g,
    // 通す: データの名前・「左右の…」(両方の側の呼び方)・「左のお告げ」(側だけ)・「A と B のお告げ」(2 つの名前をまとめた形。どちらもデータの名前なら)
    good: "データのお告げの名前 (jaOfOmen)", ok: (w) => OMEN_NAMES.includes(w) || /^左右の|^(左|右)(側|手)?のお告げ$/.test(w)
      || (w.includes("と") && w.slice(0, -"のお告げ".length).split("と").every((p) => OMEN_NAMES.includes(`${p}のお告げ`))) },
];
/**
 * 控え: 持ち主が直すまでの、今ある所 (行・ファイルごとの数。12-11 の数)。数が増えたら落ちる。直って減ったら数を下げる・0 なら行を消す
 * (控えの数より少ないのも落とす = 消し忘れを残さない)。持ち主は `node scripts/owner-of.mjs <path>`
 */
const PENDING = {
  // E-95「普通の MOD」→「一般 MOD」
  "E-95 src/components/for-share/item/StageItemCard.vue": 1, // デザイン
  "E-95 src/state/for-share/craft-stage-help-mods.ts": 2, // デザイン
  "E-95 src/state/for-share/craft-stage-help.ts": 2, // デザイン
  "E-95 src/views/craft-stage/StageModList.vue": 1, // エミュ
  "E-95 src/views/daily/daily-rows-table.ts": 2, // デイリー
  "E-95 src/services/tutorial/course-recipes.ts": 1, // チュートリアル
  "E-95 src/services/tutorial/quiz-tutorials.ts": 2, // チュートリアル
  "E-95 src/services/tutorial/topic-courses.ts": 1, // チュートリアル
  "E-95 src/views/tutorial/StageTopicGuide.vue": 1, // チュートリアル
  "E-95 src/views/simulator/tutorial/tut-route.ts": 1, // シミュ
  // T-08 お告げ・骨の名前をデータの名前に (jaOfOmen・jaOfPriceKey)
  "T-08 src/services/tutorial/course-recipes.ts": 2, // チュートリアル
  "T-08 src/services/tutorial/craft-courses.ts": 1, // チュートリアル
  "T-08 src/services/tutorial/quiz-tutorials.ts": 10, // チュートリアル
  "T-08 src/services/tutorial/topic-courses.ts": 4, // チュートリアル
  "T-08 src/state/for-share/craft-stage-help.ts": 2, // デザイン
  "T-08 src/views/craft-stage/RevealPanel.vue": 1, // エミュ
  "T-08 src/views/craft-stage/StageRoutesPage.vue": 1, // エミュ
  // U-62 tr の日本語の「木」→「ツリー」
  "U-62 src/views/daily/DailyBandTip.vue": 1, // デイリー
  "U-62 src/views/daily/DailyPlayBar.vue": 1, // デイリー
  "U-62 src/views/daily/DailySubmitAsk.vue": 1, // デイリー
  "U-62 src/views/simulator/tree/TreeEleAnyPick.vue": 1, // シミュ
  "U-62 src/views/simulator/tree/TreeGoalPage.vue": 1, // シミュ
  "U-62 src/views/simulator/tree/TreeHandFind.vue": 2, // シミュ
  "U-62 src/views/simulator/tree/TreeHandShelf.vue": 1, // シミュ
  "U-62 src/views/simulator/tree/TreeLoadingCover.vue": 2, // シミュ
  "U-62 src/views/simulator/tree/TreeOldRecipe.vue": 1, // シミュ
  "U-62 src/views/simulator/tree/TreeRunReport.vue": 1, // シミュ
  "U-62 src/views/simulator/tree/tree-stop-words.ts": 3, // シミュ
};
const blankComments = (s) => s.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, " ")).replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
const STR = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g;
const TR = /\btr\(\s*(["'`])((?:(?!\1)[^\\]|\\.)*)\1/g;
const textHits = new Map(); // "行 ファイル" → 場所の一覧
for (const f of files) {
  const r = rel(f);
  if (r.startsWith("src/views/htc-craft/")) continue;
  blankComments(readFileSync(f, "utf8")).split("\n").forEach((line, i) => {
    const strs = [...line.matchAll(STR)].map((m) => m[0]);
    const trs = [...line.matchAll(TR)].map((m) => m[2]);
    for (const t of TEXT_RULES) {
      for (const s of t.trOnly ? trs : strs) for (const m of s.replace(OWNER_QUOTE, "").matchAll(t.re)) {
        if (t.ok?.(m[0])) continue;
        const k = `${t.row} ${r}`;
        textHits.set(k, [...(textHits.get(k) ?? []), `${r}:${i + 1}「${m[0]}」(${t.good})`]);
      }
    }
  });
}
console.log("\n画面の文の言い方 (文字列の中だけ):");
for (const t of new Set(TEXT_RULES.map((x) => x.row))) {
  const keys = [...new Set([...textHits.keys(), ...Object.keys(PENDING)])].filter((k) => k.startsWith(`${t} `));
  let left = 0;
  for (const k of keys) {
    const at = textHits.get(k) ?? [], allow = PENDING[k] ?? 0;
    left += Math.min(at.length, allow);
    if (at.length > allow) for (const a of at) fail(`${t}: ${a} 控え ${allow}`);
    else if (at.length < allow) fail(`${t}: ${k.slice(t.length + 1)} は控え ${allow} → 今 ${at.length}。scripts/check-ja-terms.mjs の PENDING を ${at.length || "消す"} に`);
  }
  console.log(`  ${keys.some((k) => (textHits.get(k)?.length ?? 0) > (PENDING[k] ?? 0)) ? "×" : "○"} ${t}  (控えの残り ${left} か所。持ち主が直す)`);
}

// ---- 2. 生成物がクライアント辞書と合っているか ----
const cl = JSON.parse(readFileSync(join(ROOT, "src/i18n/items-ja-client.json"), "utf8"));
const ja2 = JSON.parse(readFileSync(join(ROOT, "src/i18n/items-ja.json"), "utf8"));
const look = (en) => cl[en] ?? ja2[en] ?? null;
console.log("\n生成物とクライアント辞書:");
// 名前の正 price-keys.json がクライアントの辞書と同じか (R-33 名前はデータと同じ、E-90)
const pk = JSON.parse(readFileSync(join(ROOT, "src/services/htc/price-keys.json"), "utf8"));
let checked = 0, missing = 0;
for (const sec of ["currency", "bones", "omens"]) {
  for (const [k, v] of Object.entries(pk[sec] ?? {})) {
    const c = look(v.en);
    if (c == null) { missing++; continue; }
    checked++;
    if (c !== v.ja) fail(`price-keys ${sec}.${k}: 「${v.ja}」 (クライアントは「${c}」)`);
  }
}
console.log(`  price-keys  ${checked} 件を突き合わせ (辞書に無い ${missing} 件は飛ばした)`);
const cat = JSON.parse(readFileSync(join(ROOT, "src/services/htc/catalysts.json"), "utf8"));
let cc = 0;
for (const c of cat.catalysts ?? []) {
  const j = look(c.en);
  if (j == null) continue;
  cc++;
  if (j !== c.ja) fail(`catalysts ${c.en}: 「${c.ja}」 (クライアントは「${j}」)`);
}
console.log(`  catalysts   ${cc} 件を突き合わせ`);

// ---- 3. 見慣れない語 (参考、落とさない) ----
const CORPUS = [
  "items-ja-client.json", "items-ja.json", "items-ja-poe2db.json", "mod-text-ja.json",
  "mod-text-ja-manual.json", "currency-effects-ja.json", "poe2-flavour-ja.json",
  "gems-client.json", "skills-ja-client.json", "base-item-classes.json",
].map((f) => { try { return readFileSync(join(ROOT, "src/i18n", f), "utf8"); } catch { return ""; } }).join("|");
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/^\s*\*.*$/gm, "");
const seen = new Map();
for (const f of files) {
  strip(readFileSync(f, "utf8")).split("\n").forEach((line, i) => {
    for (const m of line.matchAll(/["'`]([^"'`]*[ぁ-んァ-ヶ一-龠][^"'`]*)["'`]/g)) {
      for (const w of m[1].matchAll(/[一-龠]{2,}|[ァ-ヶー]{3,}/g)) {
        if (!seen.has(w[0])) seen.set(w[0], `${rel(f)}:${i + 1}`);
      }
    }
  });
}
const unknown = [...seen].filter(([w]) => !CORPUS.includes(w));
console.log(`\n参考: クライアントの日本語に出てこない語 ${unknown.length} / ${seen.size} 種`);
console.log("  (うちの言い回しも混ざるので落としません。ゲーム用語が混ざっていないか目で見る用)");

console.log(failed ? `\nNG: ${failed} 件` : "\n全部 OK");
process.exit(failed ? 1 : 0);
