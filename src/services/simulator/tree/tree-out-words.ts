/**
 * tree-out-words.ts — 木の箱の結果の種類の名前 (日本語・英語) の表 1 つ (整理 ③-6、11-16。前は木の画面・100 人回しの止まり・最終チェック・畳みの札に 5 つあり、英語が場所ごとに違った)。
 * 英語は木の画面の箱の題 (tree-names の OUT_LOOK) に揃えた (11-16 オーナー「おけ」、ブラック 124 経由)。スマホの全体図の略した名前 (「外れ消」など) はわざと短いので別
 */
import type { TreeBox } from "./tree-model";

// (view C10) 結果の箱の種類の名前はここ 1 つ
export const OUT_WORDS: Record<TreeBox["out"], readonly [ja: string, en: string]> = {
  start: ["スタート", "Start"],
  hit: ["当たり", "Hit"],
  junk: ["外れ", "Miss"],
  junkGone: ["外れが消えた", "Miss removed"],
  lost: ["狙いが消えた", "Target lost"],
  any: ["打った後", "After"],
  pass: ["品質を上げた後", "Quality raised"],
  branch: ["分かれ目の先", "Branch"],
  // 鍵の分かる所は blockedWords で 3 つに分ける。鍵を見ない所の名前は今作る打てない枝の箱 (鍵 ec:) の物
  blocked: ["打てない枝", "Can't-use branch"],
};
/**
 * (sim-rules-hand G10・SG-08、sim-dict) 種類 blocked の名前を鍵で 3 つに: ec: = 打てない枝の箱 (S-33e2)、lt: = 低ティアの枝の箱 (古い木、S-33g)、
 * 鍵無し = 打てず止まり (前の版の「エッセンスと同じ MOD」の箱。今は作らない、S-33e ⑧)。保存の形は変えない
 */
export const blockedWords = (junkKey: string | undefined): readonly [ja: string, en: string] =>
  junkKey?.startsWith("ec:") ? OUT_WORDS.blocked : junkKey?.startsWith("lt:") ? ["低ティアの枝", "Low-tier branch"] : ["打てず止まり", "Stopped: can't use"];
/** 結果の種類の名前 (blocked は鍵で分ける) */
export const outWords = (out: TreeBox["out"], junkKey?: string): readonly [ja: string, en: string] | undefined => (out === "blocked" ? blockedWords(junkKey) : OUT_WORDS[out]);
