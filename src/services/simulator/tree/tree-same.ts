/**
 * tree-same.ts — 同じ中身の箱の「本体を指すだけの箱」の見分けを 1 か所に (S-51g、スイッチ sameOnce。11-25 オーナー「管理まとめれるならまとめたい」)。
 * 畳み (tree-strip-fold の chainsRaw)・箱の描き (TreeBox の ptrOnly)・札の文 (tree-fail の sameJoin) はここの答えだけを見る。
 * 木の中身 (↩ を付ける側の比べ・幹の選び) は触らない (残り = 案 3b、共有の tree-same-box-plan.md)
 */
import type { TreeBox } from "./tree-model";

/** 本体を指すだけの箱 = 行き先 (↩) があり、手・完成・下が無い箱 (通り抜け・スタートは除く) */
export const pointsOnly = (b: TreeBox | undefined): b is TreeBox => !!b && !!b.back && !b.done && !b.hand && !b.outs.length && b.out !== "pass" && b.out !== "start";
/** 当たり・打った後 (狙い無しの手の結果) の箱 */
export const hitSide = (b: TreeBox): boolean => b.out === "hit" || b.out === "any";
