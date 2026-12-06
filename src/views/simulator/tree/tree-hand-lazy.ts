/**
 * tree-hand-lazy.ts — 手の窓でカレンシー・お告げを持っただけの時は、結果の箱の数え (tree-hand-plan の onlyOf = possibleOutsOf) を回さない
 * (sim-rules-hand A9、スイッチ holdNoCount、オーナー 12-06 夜「カレンシーもった瞬間固まる。100歩譲って付けてからだろその計算」)。
 * 数えるのは置いた時 (使う・カードを押す) の 1 回だけ。持っている間の「結果の箱」の文は手の種類の既定の文、「替えると n 箱消える」は置く時に数える。
 * フラクチャーは数えが軽い (枝を数え上げない) うえ、持った時に打てるか (狙いの MOD が無い・確定で置けない) を数えで決めるので今までどおり
 */
import { effectOf } from "../../../services/simulator/tree/tree-hands";
import type { Hand } from "../../../services/simulator/tree/tree-model";
import { flag } from "../../../web/release-flags";

/** 持っている手 h の数えを置く時まで回さないか */
export const holdLazy = (h: Hand | null | undefined): boolean => !!h && flag("holdNoCount") && effectOf(h.currency) !== "fracture";
