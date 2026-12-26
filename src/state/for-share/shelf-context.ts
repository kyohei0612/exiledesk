/**
 * shelf-context.ts — 棚 (CurrencyShelf / ShelfButton) が見るアイテム・お告げ・持っている物 (2026-10-09)。
 * 既定は手で打つ画面 (craftStage)。シミュレーションのクイズ (StageQuizEditor) は自分のアイテムで provide して、
 * 手打ちと同じ棚 (今のアイテムに打てる物を前に、使えない物は畳む) をそのまま使う
 * (2026-10-09 オーナー「イメージは完全に手打ちの UI」「クラフトに使えるカレンシーは全部出さんとあかん」)
 */
import type { PatchData, StageItem } from "../../services/craft-stage/engine";
import { inject, provide, type InjectionKey, type Ref } from "vue";
import { craftStage } from "../craft-stage";
import { waystoneHidden } from "./craft-stage-shelf";

interface ShelfCtx {
  data: Ref<PatchData | null>;
  item: Ref<StageItem | null>;
  omens: Ref<string[]>;
  held: Ref<string | null>;
  /** 打てない理由 (打てるなら null) */
  usable(key: string): string | null;
  /** お告げを抜きにした時の打てない理由 (無ければ usable と同じ扱い) */
  usableBare?(key: string): string | null;
  toggleOmen(id: string): void;
  /** 棚に出さない物 (シミュレーションに要らない物。無ければ全部) */
  hidden?: (key: string) => boolean;
  /** お告げを掛けると進めない・意味が無い理由 (無ければエンジンの omenBlock。渡した画面では omenNote の一言を出さない。シミュの木 2026-11-03) */
  omenBlock?: (held: string | null, omens: string[], omen: string) => string | null;
  /** ルーンの節の先頭に「使用ルーン」として並べるルーンのキー (シミュの完成形の使用ルーン hand E20。無ければ節を出さない) */
  runeFirst?: () => readonly string[];
  /** 止めた札 (止めるスイッチ Y-116・U-37b ②) を止めない間。エミュの棚はチュートリアルのコースの間 (チュートリアルは止めない)。無ければいつも止める */
  maintFree?: () => boolean;
}
/**
 * シミュレーションの棚に出さない物 (2026-10-09 オーナー「基本的な動きはエンジン産、品質とか必要ないクラフトアイテムはそもそも削るってだけ」)。
 * MOD に関わらない品質上げ (砥石・端材・ガラス玉・宝石細工・エッチャー)、識別・チャンス、鏡・髪束・抽出、解呪・サルベージ。指輪のカタリストは残す
 */
export const SIM_HIDDEN = new Set(["whetstone", "scrap", "bauble", "gemcutter", "etcher", "wisdom", "mirror", "hinekora", "extraction", "disenchant", "salvage", "transmute_shard", "regal_shard", "artificer_shard"]);
export const simHidden = (key: string): boolean => SIM_HIDDEN.has(key);
const KEY: InjectionKey<ShelfCtx> = Symbol("shelf");
const handCtx = (): ShelfCtx => ({
  data: craftStage.data, item: craftStage.item, omens: craftStage.omens, held: craftStage.held,
  usable: (k) => craftStage.usable(k), usableBare: (k) => craftStage.usableBare(k), toggleOmen: (id) => craftStage.toggleOmen(id),
  maintFree: () => craftStage.play.value === "lesson",
  // ウェイストーンの時は品質・フラックスを棚に出さない (M-16d、craft-stage-shelf の waystoneHidden)
  hidden: (k) => waystoneHidden(craftStage.item.value, k),
});
export const provideShelf = (ctx: ShelfCtx): void => provide(KEY, ctx);
export const useShelf = (): ShelfCtx => inject(KEY, handCtx, true);
