/**
 * tree-breach-q.ts — ブリーチのエッセンスの手の箱へ入る比べだけ品質を見る (S-60b の例外 = S-60b のブリーチの例外、オーナー 12-01「ブリーチエッセンスで戻る処理だけ違う処理に変えようか特殊だからね」)。
 * 見るのは「品質が今の上限を超えているか」1 つ = ブリーチの MOD が消えても品質は残る (E-70a) ので、品質を上げた後に MOD が消えた品は品質が上限 (エンジンの maxQualityOf) を超えたまま。
 * その品はもう一度ブリーチを打っても品質が上がらないので、ブリーチの手の箱と同じ枠にしない (同じ枠が無ければ未設定、人が決めた箱が 2 つ目からの戻り先)。
 * 品質を上げる前に MOD が消えた品 (品質が上限以下) は今のままブリーチの手の箱へ戻る。値と上限はエンジンの物を読むだけ (G-06)
 */
import { catalystOf, maxQualityOf, parseKey, type StageItem } from "../../craft-stage/engine";
import type { TreeDoc } from "./tree-model";

/** 箱 to の手がブリーチのエッセンス (鍵 essence:breach、お告げ込み) か */
const breachHandAt = (doc: TreeDoc, to: string): boolean => { const c = doc.boxes[to]?.hand?.currency; if (!c) return false; const k = parseKey(c); return k.type === "essence" && !!k.breach; };
/** 品質が今の上限を超えている (上限を上げた MOD が消えて品質が残った) */
const qualityKept = (it: StageItem): boolean => catalystOf(it).pct > maxQualityOf(it);
/** 箱 to へ入る比べの品質の見方: to がブリーチの手の箱なら、来る品 it と to の代表の品 rep で「品質が上限を超えているか」が同じ時だけ真。ほかの箱は品質を見ない (S-60b) */
export const breachQualityFits = (doc: TreeDoc, to: string, it: StageItem | undefined, rep: StageItem | undefined): boolean =>
  !it || !rep || !breachHandAt(doc, to) || qualityKept(it) === qualityKept(rep);
