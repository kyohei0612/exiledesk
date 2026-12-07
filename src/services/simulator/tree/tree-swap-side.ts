/**
 * tree-swap-side.ts — (スイッチ swapSide、sim-rules-hand-table A14・sim-rules-box E7、後でやる 24) 入れ替える手 (パーフェクトエッセンス・合金) の当たりも、
 * 消えた MOD の側で打った後の形が 2 通りなら側の鍵 (s:) で分ける。鍵は入れ替わりの鍵 (e:、tree-keep の swapKeyOf / veilSwapKeyOf) の後ろ `e:j;s:0|0`。
 * 訳: 12-07 デイリー (飛翔のスピア) で、外れがプレ・サフィに 1 つずつのレアに ☑ 無しの天体の合金を打つと、プレの外れが消えた形 (合金 + サフィ外れ) と
 * サフィの外れが消えた形 (プレ外れ + 合金、サフィ空き) が同じ `e:j` の 1 箱になり、最終チェックが「中身の違う形の人が着く」を出した (E7 が `e:` を側で分けていなかった)。
 * 付け方は当たりの側の鍵 (box E7) と同じ: 洗い出しは同じ狙い・同じ入れ替わりの鍵で 2 通り以上の時だけ残し、回す時は同じ鍵の箱がある時だけ使う (前の木は今のまま回る = box E8)
 */
import { flag, type Flag } from "../../../web/release-flags";

const SIDE = /^s:-?\d+\|-?\d+$/;
/** スイッチ swapSide が入っているか */
export const swapSideOn = (): boolean => flag("swapSide" as Flag);
/** 鍵が入れ替わりの鍵 (e:) だけでできているか (側の鍵を足してよい当たりの鍵) */
export const swapOnlyKey = (k: string | undefined): boolean => !!k && k.split(";").every((p) => p.startsWith("e:"));
/** 入れ替わりの鍵 + 側の鍵 `e:…;s:p|s` → [入れ替わりの鍵, 側の鍵]。その形でなければ null */
export function swapSideParts(k: string | undefined): [string, string] | null {
  const ps = k?.split(";") ?? [], s = ps[ps.length - 1] ?? "";
  if (ps.length < 2 || !SIDE.test(s) || !ps.slice(0, -1).every((p) => p.startsWith("e:"))) return null;
  return [ps.slice(0, -1).join(";"), s];
}
/** 組み直しの札 (tree-rebuild の savedKeyOf): 入れ替わりの鍵の後ろの側の鍵を外した札 (この直しより前の保存の `[e:j]` の決めを、側で分かれた箱の全部へ) */
export const swapSideBare = (tail: string): string | null => (/[[;]e:[^\];]*;s:-?\d+\|-?\d+/.test(tail) ? tail.replace(/(\[e:[^\]]*?);s:-?\d+\|-?\d+/, "$1") : null);
