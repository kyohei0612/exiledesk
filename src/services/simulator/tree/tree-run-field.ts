/**
 * tree-run-field.ts — デイリーの 100 人回しの運の列の鍵を「打つ直前の品の場 × 打つ手」にする (D-58d、スイッチ dailyField)。
 * 箱の名前・道筋・箱の分け方 (以上 / 未満の枝・同じ形の兄弟の左から何番目) は入れないので、木の形が違っても同じ場に同じ手なら同じ目。
 * 例: 冒涜の後に神を 1 手挟んでも、神の後の品は数値しか違わないので、次の手からは挟まない木と同じ列を引く。
 * 挑戦の画面・提出・検算・順位から開く木が同じここを見る。使うのはデイリーの回し (perBox = "field") だけで、シミュの普通の回しは触らない。
 * オーナー 11-26「ツリーが違えどそもそも狙いMODを出す割合が同じなら乱数は同じにすべきでは全て」「デイリーのみ回しは別乱数やろ明確に」
 */
import type { StageItem, StageMod } from "../../craft-stage/engine";
import type { Hand } from "./tree-model";
import { handSig } from "./tree-run-path";

/** MOD 1 つの場 (数値・文は入れない。付き方の確率に効く物だけ) */
const modSig = (m: StageMod): string =>
  [m.modId, m.tierIndex, m.side, m.fractured ? "F" : "", m.desecrated ? "D" : "", m.unrevealed ? JSON.stringify(m.unrevealed) : "", m.crafted ? "C" : "", m.abyssMark ? `A${m.markFrom ?? ""}` : "", m.rune ?? "", m.convertedBy ?? ""].join("~");

/** 品の場 = レア度・品質とその種類・付いている MOD (modId の順)・そのほか打てる物に効く状態。ベース・アイテムレベルはお題で同じなので入れない */
export function itemFieldSig(item: StageItem): string {
  const mods = [...item.prefixes, ...item.suffixes].map(modSig).sort();
  const misc = [item.corrupted ? "c" : "", item.sanctified ? "s" : "", item.sockets ?? "", (item.augments ?? []).map((a) => a.key).join("+"), item.foreseen ? "f" : ""].join("~");
  return [item.rarity, item.quality, item.qualityTag ?? "", item.catalystQuality ?? "", misc, mods.join("/")].join("|");
}

/** 列の鍵 = 品の場 × 手の中身 (見本で決まる品質・カタリストの個数の目安は除く、tree-run-path の handSig と同じ) */
export const fieldKeyOf = (item: StageItem, hand: Hand | null): string => `F/${itemFieldSig(item)}>${handSig(hand)}`;
