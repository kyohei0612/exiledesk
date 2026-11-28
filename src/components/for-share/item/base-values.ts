/**
 * base-values.ts — クラフト台の MOD の文 (2026-10-21 J11、オーナー「MOD の数字は上乗せを全部抜いた素の値と段で出す、盛った値は要る所でだけ小さく」)。
 * 上乗せはエンジンの入口 (stage-core の boostedMod) から取り、ここは画面の文にするだけ。
 */
import type { StageItem, StageMod } from "../../../services/craft-stage/engine";
import { craftStage } from "../../../state/craft-stage";
import { modText } from "../../../i18n/lang";
import { boostedMod } from "../../../services/craft-stage/stage-core";

/** 品の上で見える MOD の文 (聖別の後の値に品質・効果も掛けた値、E-96b) */
export function shownModText(item: StageItem, m: StageMod): string {
  return modText(boostedMod(item, m, craftStage.data.value ?? undefined) ?? m);
}

/** 工程の履歴・小さいカード・スマホの帯の MOD の文: oneValue は品 (item) の上で見える値、baseValues は素の値 (聖別の前)、ほかは今の文 (J11 ④) */
export const stageModText = (m: StageMod, item?: StageItem): string => (item ? shownModText(item, m) : modText(m));
