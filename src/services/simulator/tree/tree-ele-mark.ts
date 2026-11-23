/**
 * tree-ele-mark.ts — ☑ の印 (名前の印、S-60) の決め方 1 本 (S-10h2 ⑧、11-23 オーナー「ようは耐性系はなにもいじらずにいずれか耐性をしっかり独立したMODとして
 * 扱いをすべき。ただ中身はただの本物の3耐性としてあつかうってだけだけど印は独自のいずれ耐性の印にすべき。」)。
 *   「いずれかの元素耐性」= 自分の印 `ele:<番号>` (札の modId は借りた元素のままだが、印には使わない)
 *   単体で選んだ火・冷気・雷・置き石・ほかの MOD = 本物の modId (他の MOD と同じ。特別な印は無い)
 * 当たりの中身 (どの元素耐性が付けば当たりか) はエンジンの札 (aimTargetOf の anyEle) のまま。保存の形 (memoAims の modId・anyEle、箱の札) は変えない。
 * 前は「いずれか」が火耐性の modId を印に借り、単体で選んだ本物の火・冷気・雷だけ `<modId>#1` の別の印にして引く側ごとに読み替えた。読み替えの無い所
 * (カードの札・残したい MOD の窓など) で単体の 3 耐性だけ「外れ MOD」と出た (11-23 オーナー「他のMODとズレていた理由が知りたい」)
 */
import type { Aim, TreeBox, TreeDoc } from "./tree-model";

/** 「いずれか」の印の頭 (modId に `:` は無いので、本物の MOD の印とぶつからない) */
const ELE = "ele:";
/** 印が「いずれか」の物か */
export const isEleMark = (id: string): boolean => id.startsWith(ELE);
/** 「いずれか」の n 番の印 */
export const eleMark = (n: number): string => `${ELE}${n}`;
type MarkAim = Pick<Aim, "modId"> & Partial<Pick<Aim, "anyEle" | "eleOne" | "fractured" | "via" | "stone">>;
type MarkDoc = Pick<TreeDoc, "memoAims"> | null | undefined;
/**
 * 札の名前の索引 (名前 = 札の modId の文字、箱の鍵 a:/g: に書く文字と同じ) → 先に並んだ札。当たりの比べ (aimHits) ではなく、同じ名前の札を引くためだけ
 */
const byName = <G extends MarkAim>(aims: readonly G[]): Map<string, G> => new Map([...aims].reverse().map((a) => [a.modId, a] as const));
/**
 * 「いずれか」の写しの札 → 写した「いずれか」(完成形の札)。デイリーのお題の木は完成形だけに「いずれか」の印が付き、木の中の札 (当たりの箱・残したい MOD) は
 * 借りた元素の modId のまま (印 anyEle も単体の eleOne も無い) = その「いずれか」と同じ物 (S-10h2 ⑧、11-22 デイリー部)。✦・冒涜で付ける札・置き石は写しでない
 */
export function eleCopyOf<G extends MarkAim>(goals: readonly G[], a: MarkAim): G | undefined {
  if (a.anyEle || a.eleOne || a.fractured || a.via || a.stone) return undefined;
  return byName(goals.filter((g) => g.anyEle && !g.fractured)).get(a.modId);
}
/** 札 a の ☑ の印 (doc = 写しを見る木。完成形の札を渡す時も同じ) */
export function markOf(doc: MarkDoc, a: MarkAim): string {
  if (a.anyEle && !a.eleOne) return eleMark(a.anyEle);
  const g = doc ? eleCopyOf(doc.memoAims ?? [], a) : undefined;
  return g ? eleMark(g.anyEle!) : a.modId;
}
/** 札の並び → 印の組 */
export const marksOf = (doc: MarkDoc, aims: readonly MarkAim[]): Set<string> => new Set(aims.map((a) => markOf(doc, a)));
/**
 * 箱の鍵 (a: 2 つとも付いた・g: 狙いが付いた) の modId → 印。鍵は保存した箱と合わせるため書き方を変えず modId のまま (「いずれか」は借りた元素の modId)。
 * 箱の札 (box の aim・anyOf) にその modId の札があればその札の印 (単体で選んだ火は火の印)、無ければ同じ modId の完成形の「いずれか」の印、どちらも無ければ modId
 */
export function keyMarkOf(doc: MarkDoc, id: string, box?: Pick<TreeBox, "aim" | "anyOf"> | null): string {
  const own = box ? byName([...(box.aim ? [box.aim] : []), ...(box.anyOf ?? [])]).get(id) : undefined;
  if (own) return markOf(doc, own);
  const g = byName((doc?.memoAims ?? []).filter((x) => x.anyEle)).get(id);
  return g ? eleMark(g.anyEle!) : id;
}
/**
 * 印 → 札の modId (側・MOD の種類を引くためだけ。当たりの比べには使わない)。「いずれか」は完成形のその番号の札の借りた modId
 * (使い回しの番号 S-10h ⑧ は完成形に無いので 1 本目の札。どれも一般の元素耐性 = サフィ)、完成形に「いずれか」が無ければ undefined
 */
export function markModId(doc: MarkDoc, id: string): string | undefined {
  if (!isEleMark(id)) return id;
  const n = Number(id.slice(ELE.length)), any = (doc?.memoAims ?? []).filter((a) => a.anyEle);
  return (any.find((a) => a.anyEle === n) ?? any[0])?.modId;
}

