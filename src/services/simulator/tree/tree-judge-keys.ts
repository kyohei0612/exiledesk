/**
 * tree-judge-keys.ts — 箱の中身の鍵の見方 (ルーンの組・冒涜 / クラフト MOD の数を、入る箱の手に合わせて残す / 落とす)。tree-judge.ts から 500 行のため分けた (挙動はそのまま)。
 * 公開の名前は tree-judge が再び出すので、読む側の import は変わらない
 */
import { OMEN_KEY } from "../../craft-stage/engine";
import { isBone } from "./tree-hands";
import { onceRune } from "./tree-rune-held";
import { RUNE_PREFIX } from "../../craft-stage/stage-runes";
import type { TreeDoc } from "./tree-model";

/** 中身の鍵から冒涜の発現済みの数とクラフト MOD の数を落とした物 (ふだんの比べ。光のお告げ・骨・エッセンスの手のある箱と比べる時だけ keyAt で残す) */
export const looseKey = (k: string): string => k.replace(/#d\d+\.\d+#c\d+\.\d+#a\d+$/, "");
/** d = 冒涜の発現済みの数を残す、c = クラフト MOD (エッセンス) の数を残す */
/**
 * (S-60e) 失敗の箱 (外れ・狙いが消えた) へ入る比べでは刺さったルーンの組を見ない (ソケットの数は見る)。
 * ルーンは失敗で外れないので、失敗の道でルーン付きと無しの同じ形を別の箱にすると、ルーンの手をもう 1 回置かせることになる。当たり・打った後・完成の判定は今どおり見る。
 * 外れが消えたは狙い無しの手の結果と同じ扱いで外れの道に入れない (S-28f・sim-rules-hand D16・SG-07。前は入れていた)
 */
export const FAIL_OUTS: ReadonlySet<string> = new Set(["junk", "lost"]);
/** 失敗の箱か (box D12 の見本 = box-card の runeFirst は失敗の箱だけ) */
export const failRuneFreeAt = (doc: TreeDoc, to: string): boolean => FAIL_OUTS.has(doc.boxes[to]?.out ?? "") && !runeHandAt(doc, to);
/** ルーンを刺す手の箱 (手の鍵 rune:<名前>[@n])。この箱へ入る比べはルーンの組を見る = 刺さった人は刺した後の箱へ移る (飛ばす) */
export const runeHandAt = (doc: TreeDoc, to: string): boolean => !!doc.boxes[to]?.hand?.currency.startsWith(RUNE_PREFIX);
/**
 * (box D7 11-18) 箱の種類を問わず、ルーンを刺す手の箱以外へ入る比べでは刺さったルーンの組を見ない (ソケットの数は見る)。
 * 失敗の道でルーンの付いた人が本線の当たりの箱へ戻れず、同じ中身・同じ手の箱をルーン付きでもう 1 本組ませていた (r/ub6AAuwK の b90 → b91、300 人中 254 人が止まり)
 */
export const runeFreeAt = (doc: TreeDoc, to: string): boolean => !!doc.boxes[to] && !runeHandAt(doc, to);
/** 中身の鍵の枠の ~r<ルーンの組>.<ソケット数> からルーンの組を外す */
export const noRunes = (k: string): string => k.replace(/~r([^~#]*)\.(\d+)(?=~|#|$)/, "~r.$2");
/**
 * (box D7) ルーンを刺す手の箱へ入る比べは、その手のルーンが刺さっているかだけを見る (ほかのルーンは見ない。ソケットの数は見る)。
 * 前はルーンの組を全部見たので、外れの道で別のルーンを刺した人が本線のルーンの手の箱にも刺した後の箱にも合わず止まった (11-19 シミュ部長 sim-veil-named の 100 人中 49 人)
 */
export const ownRuneOf = (doc: TreeDoc, to: string): string | null => (runeHandAt(doc, to) ? doc.boxes[to]!.hand!.currency.slice(RUNE_PREFIX.length).replace(/@\d+$/, "") : null);
export const ownRunes = (k: string, r: string): string => k.replace(/~r([^~#]*)\.(\d+)(?=~|#|$)/, (_, set: string, n: string) => `~r${set.split("+").includes(r) ? r : ""}.${n}`);
/** 箱 to へ入る比べのルーンの見方 (見ない・その手のルーンだけ・全部 = null) */
export const runeCutAt = (doc: TreeDoc, to: string): ((k: string) => string) | null => { if (runeFreeAt(doc, to)) return noRunes; const r = ownRuneOf(doc, to); return r ? (onceRune(r) ? noRunes : (k) => ownRunes(k, r)) : null; }; // 1 つまでのルーンは刺さっているかも見ない (tree-rune-held)
export const runesAt = (doc: TreeDoc, to: string, k: string): string => runeCutAt(doc, to)?.(k) ?? k;
/** 中身の鍵の ☑ の狙いの札 (先頭から最初の枠 ~ まで) を数だけにした物 = 狙いが消えた箱はどの狙いが消えたかを見ない (回す時の fitsLost と最終チェックの mixed で 1 本、run B3) */
export const aimCount = (k: string): string => { const i = k.indexOf("~"), head = i < 0 ? k : k.slice(0, i); return `${head ? head.split(",").length : 0}${i < 0 ? "" : k.slice(i)}`; };
export const keyAt =(k: string, d: boolean, c: boolean, a = false): string => k.replace(/#d(\d+\.\d+)#c(\d+\.\d+)#a(\d+)$/, (_, xd: string, xc: string, xa: string) => `${d ? `#d${xd}` : ""}${c ? `#c${xc}` : ""}${a ? `#a${xa}` : ""}`);
/**
 * 冒涜の発現済みの外れの数も合わせる箱か: 光のお告げ (冒涜の MOD しか消さない) を含む手 (10-29 深夜オーナー「いいかな　それでなおるなら万々歳」) と、
 * 骨の手 (冒涜の MOD は 1 つまで E-60。発現済みの外れを持つ人は打てない、S-60d)
 */
export const needsDesecrated = (doc: TreeDoc, id: string): boolean => { const h = doc.boxes[id]?.hand; return !!h && (h.omens.includes(LIGHT) || isBone(h.currency)); };
/** 骨の手の箱か (冒涜の MOD は 1 品 1 つ E-60: 狙いとして発現した冒涜を持つ人も打てないので、その数も合わせる。11-11 枝のフルチェックの満杯 + 骨の発現) */
export const needsBoneFree = (doc: TreeDoc, id: string): boolean => { const h = doc.boxes[id]?.hand; return !!h && isBone(h.currency); };
export const LIGHT = OMEN_KEY.light;
