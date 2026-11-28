/**
 * tree-way-part.ts — 付き方の鍵 `w:` の部品の読み (S-60e2 ②、スイッチ hitWay)。tree-model が読むので、木の中の重い物を import しない
 * (前は tree-model → tree-hit-way → … → tree-shape の輪になり、開発の画面が「読み込み中」のまま止まった = MATCH_BACK を読む前に使った)。
 * 付き方の鍵は `w:<c>.<x>|<c>.<x>` (削減の古い順位の鍵 `w:` は数字と `=`・`,` だけ = 別物)。
 */
import { flag, type Flag } from "../../../web/release-flags";
import type { Aim, OutKind } from "./tree-model";

const WAY_PART = /^w:-?\d+\.-?\d+\|-?\d+\.-?\d+$/;
/** 鍵の中の付き方の部品 (無ければ undefined) */
export const wayPart = (k: string | undefined): string | undefined => k?.split(";").find((p) => WAY_PART.test(p));
/** 付き方の部品を外した鍵 */
export const withoutWay = (k: string | undefined): string | undefined => k?.split(";").filter((p) => !WAY_PART.test(p)).join(";") || undefined;
/** スイッチ */
export const hitWayOn = (): boolean => flag("hitWay" as Flag);

type Out = { out: OutKind; aim: Aim | null; junkKey?: string };
/** setHand の当たりの箱を鍵ごとに分ける時の鍵: 側 (s:) と付き方 (w:) だけの鍵。スイッチが閉じていれば側だけ (今のまま) */
export const hitSplitKey = (k: string | undefined): boolean => { const r = hitWayOn() ? withoutWay(k) : k; return (!!k && !r) || /^s:-?\d+\|-?\d+$/.test(r ?? ""); };
/** setHand: 鍵で分ける当たりの狙いに鍵の無い当たりも並ぶ時は、鍵の無い箱も作る (スイッチの間だけ。付き方の鍵の無い = 付き方の変わらなかった人の箱) */
export const plainToo = (ks: readonly string[], only: readonly Out[] | null, a: Aim, key: (x: Aim) => string): readonly (string | undefined)[] => (hitWayOn() && ks.length && (only ?? []).some((o) => o.out === "hit" && !!o.aim && key(o.aim) === key(a) && !o.junkKey) ? [undefined, ...ks] : ks);
