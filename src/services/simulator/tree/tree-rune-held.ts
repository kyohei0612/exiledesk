/**
 * tree-rune-held.ts — もう刺さっているルーンを刺す手は素通り (S-60g3 の例外を見本でも。S-201d の自動で、合流の人のために止まる手の前へ置いたルーンの手)。
 * 回す時はもう刺さった人がルーンの手の箱に合わず結果の箱へ移る (routeOf) ので、配置の代表の品 (刺さった人) でも「打てない手」と数えず、品のまま結果の箱へ通す
 */
import type { StageItem } from "../../craft-stage/types";
import { RUNE_PREFIX } from "../../craft-stage/stage-runes";
import { mulberry32, type PatchData } from "../../craft-stage/engine";
import { applyHand } from "./tree-hand-core";
import { flag } from "../../../web/release-flags";
import { limitBlock } from "../../craft-stage/augment-rules";

/** このルーンの手のルーンが品にもう刺さっているか (ルーンの手でなければ false) */
export const runeHeld = (item: StageItem, currency: string): boolean => {
  if (!currency.startsWith(RUNE_PREFIX)) return false;
  const en = currency.slice(RUNE_PREFIX.length).replace(/@\d+$/, "");
  return (item.augments ?? []).some((a) => a.en === en);
};

/**
 * 1 つの品に 1 つまでのルーン (アストリッドの創造性など、エンジンの limitBlock で同じ物がもう 1 つ刺さっていると刺せない)。
 * この手の箱へ入る比べは、そのルーンが刺さっているかを見ない (tree-judge の runeCutAt): 刺さった人は素通り、無い人は刺して同じ結果の箱へ着くので 1 つの箱で受ける。
 * 前は刺さっているかを見たので、止まる手の前に自動で置いたアストリッドの箱 (代表の品は刺さった人) に刺さっていない合流の人が合わず、下の箱へ飛んで 2 つ目のエッセンスで止まった (ごめんね前の木 b51、100 人中 100 人)
 */
export const onceRune = (en: string): boolean => flag("checkMissOpen") && limitBlock(en, [en]) != null;

/** 素通りにする = もう刺さっていて、エンジンでもう 1 つは刺せない (アストリッドの「1 つのアイテムに 1 個まで」など)。刺せるルーンの手はふつうに打つ。
 *  1 つまでのルーン (onceRune) は刺さっていれば打ってみずに素通り: エンジンは同じルーンを同じ穴へ置き換えて刺せる (E-77a) ので「打てない」では見分けられず、
 *  前は ↩ で戻るたびに刺さったアストリッドへ新しいアストリッドを置き換えて 1 個ずつ数えた (r/VeImcb7b で 1 人 1971 個、オーナー 11-25「アストリッド刺しまくってない？」) */
export const runeSkip = (data: PatchData, item: StageItem, currency: string): boolean => {
  if (!flag("checkMissOpen") || !runeHeld(item, currency)) return false;
  if (onceRune(currency.slice(RUNE_PREFIX.length).replace(/@\d+$/, ""))) return true;
  return !applyHand(data, item, currency, mulberry32(1)).applied;
};
