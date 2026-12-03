/**
 * tree-layout.ts — 兄弟の並び順 (OUT_ORDER・outRank)。tree-model.ts から分けた (2026-10-24、500 行の決まり)。
 * 古い整列 tidy() と段の目印 bandsOf は画面から呼ばれていなかったので 12-03 に消した (死蔵の片付け。今の置き場は tree-place.ts の placeTree)
 */
import { bothOf, type TreeBox } from "./tree-model";

/** 兄弟の並び = 狙いどおりが左 (S-142d、11-08 オーナー「狙い通りは基本左」): 当たり・打った後 → 外れが消えた (残したい MOD が残った) → 狙いが消えた → 外れ → 塞がった (S-33e) */
export const OUT_ORDER: Record<TreeBox["out"], number> = { start: 0, hit: 0, any: 0, pass: 0, branch: 0, junkGone: 1, lost: 2, junk: 3, blocked: 4 };
/** 兄弟の中の順 (OUT_ORDER) */
export const outRank = (b: Pick<TreeBox, "out" | "junkKey">): number => OUT_ORDER[b.out] + lvRank(b.junkKey) + hitRank(b);
/**
 * 当たりの箱どうしは、この手で付いた狙いの多い順に左から (S-142d、11-10 オーナー「ほんで完成品はいつも一番左端ルールは？偉大」)。
 * 「2 つとも付いた」の箱 (鍵 a:、hand C8) は付いた組の数、ほかの当たりは 1。数が同じなら今の順のまま
 */
const hitRank = (b: Pick<TreeBox, "out" | "junkKey">): number => (b.out === "hit" ? -0.001 * Math.max(1, bothOf(b.junkKey).length) : 0);
/** 削減の手前の枠 (S-65c、鍵 l:) は同じ種類の中で 低い → 同じ → 高い の順 (外れが消える方が左 = 狙いどおりが左) */
const lvRank = (k: string | undefined): number => { const c = k?.split(";").find((x) => x.startsWith("l:")); return c === "l:lo" ? 0.01 : c === "l:eq" ? 0.02 : c === "l:hi" ? 0.03 : 0; };
