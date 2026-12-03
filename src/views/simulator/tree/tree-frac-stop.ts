/**
 * tree-frac-stop.ts — フラクチャーが置けない時のポップアップ。
 * 確定フラクチャー (デイリーの「ベースから」の木、S-43a、スイッチ treeSureFracNeedMod): 選んだ MOD がこの品で固定されえないなら置かずに小さい窓で断る。
 * 訳は 2 通り (tree-sure-frac の sureFracWhy): 冒涜で付いた MOD として品にある / 品に無い。
 * 印の無い木の狙い無しのフラクチャー (sim-rules-hand H4、オーナー 12-03 夕): 打てるのに狙いの MOD が品に 1 つも無いなら置かずに断る (tree-frac-pick の fracNoAim)。
 * 窓は TreeFracStop.vue (TreeOverlays に 1 つ)
 */
import { ref, toRaw } from "vue";
import type { PatchData, StageItem } from "../../../services/craft-stage/engine";
import type { Hand, TreeDoc } from "../../../services/simulator/tree/tree-model";
import { sureFracWhy, sureFracWhyText } from "../../../services/simulator/tree/tree-sure-frac";
import { fracNoAim, fracNoAimText } from "../../../services/simulator/tree/tree-frac-pick";

type FracStopWhy = "desecrated" | "none" | "noaim";
/** 出している訳 (null = 出していない) */
export const fracStop = ref<FracStopWhy | null>(null);

/** 訳の字 (ポップアップ・手の窓の一言で同じ 1 つ) */
export const fracStopText = (why: FracStopWhy): string => (why === "noaim" ? fracNoAimText() : sureFracWhyText(why));

/** 置けない訳 (only = 起こりうる結果の一覧 possibleOutsOf。印の無い木の H4 を見るのに使う)。
 *  冒涜で付いた狙いの訳はそのまま先に。品に無い ("none") 時は H4 を先に見る: 印の無い木では sureFracWhy も "none" を返すが、オーナー 12-03 夕の字は H4 の物 */
function whyOf(data: PatchData, doc: TreeDoc, item: StageItem, h: Hand | null | undefined, only: readonly unknown[] | null | undefined): FracStopWhy | null {
  const sure = sureFracWhy(data, doc, item, h);
  if (sure === "desecrated") return sure;
  return fracNoAim(data, doc, item, h, only) ? "noaim" : sure;
}

/** 置こうとした時に通す口: 置けないなら窓を出して true (呼ぶ側は置かない)、置けるなら false */
export function stopSureFrac(data: PatchData, doc: TreeDoc, item: StageItem, h: Hand | null | undefined, only?: readonly unknown[] | null): boolean {
  const why = whyOf(data, doc, item, h, only);
  if (why) fracStop.value = why;
  return !!why;
}

/** 手の窓の一言: 置けない品では「選んだ MOD が必ず固定される…」の代わりに置けない訳 (ポップアップと同じ字)。置ける時は null */
export function fracStopNote(data: PatchData | null | undefined, doc: TreeDoc, item: StageItem | null | undefined, h: Hand | null | undefined, only?: readonly unknown[] | null): string | null {
  const why = data && item ? whyOf(data, toRaw(doc), item, h, only) : null;
  return why ? fracStopText(why) : null;
}
