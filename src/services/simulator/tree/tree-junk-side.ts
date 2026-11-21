/**
 * tree-junk-side.ts — 外れの結果を側で分ける鍵 (S-65、10-28 オーナー「狙いあり１なら3枝に増えることになるはず…ランダムなら全パターンだよね」)。
 * 外れ・打った後・外れが消えた の箱は、打つ前と後で側ごとの MOD の数がどう変わったか (プレ +1 / サフィ +1 / プレ −1・サフィ +1 …) ごとに別の箱 (TreeBox.junkKey)。
 * どの手も側で分け (変成もプレ / サフィに分かれる)、分けた後に形がまったく同じ箱は自動でまとめる (tree-merge-open、10-28 夜オーナー「あくまでも結果が同じなら統合」)
 * 鍵は `s:<プレの増減>|<サフィの増減>`。印の無い木の乱数のフラクチャーの鍵 (tree-frac-pick の junkKeyOf、`prefix|normal`) とは別の形
 */
import type { StageItem, StageMod } from "../../craft-stage/engine";

/** 打つ前 → 後の側の鍵 */
export function sideKeyOf(before: StageItem, after: StageItem): string | undefined {
  return `s:${after.prefixes.length - before.prefixes.length}|${after.suffixes.length - before.suffixes.length}`;
}
/**
 * 1 手の後の次の MOD 群の鍵 (S-65b の総則): 側の増減だけでは同じに見える差を足す。打った後の形が＝なら同じ鍵 = 1 枝 (オーナー 11-01「ようは＝ってはなしだからね」)。
 * `u:` 冒涜の未発現の増減 / `f:` 増えた ✦ の側と狙いか外れか (kept = 印)。
 * 消えた狙いの `x:` は 11-07 にやめた: ☑ の無い途中の狙いも外れになったので、消えた途中の狙いは外れの数で分かれる (S-27e・S-33c ④)
 */
/** aimOf = 増えた ✦ が狙いか (渡すと kept の modId の代わり。「いずれか」の木は取った本で見る = tree-outcome の starAimOf、S-10h2 ①) */
export function nextKeyOf(before: StageItem, after: StageItem, kept: ReadonlySet<string> | null | undefined, noVeil = false, aimOf?: (m: StageMod) => boolean): string | undefined {
  const all = (it: StageItem): StageMod[] => [...it.prefixes, ...it.suffixes];
  const veil = (l: StageMod[]): number => l.filter((m) => m.unrevealed).length;
  const up = veil(after.prefixes) - veil(before.prefixes), us = veil(after.suffixes) - veil(before.suffixes);
  const star = all(after).find((m) => m.fractured && !all(before).some((x) => x.fractured && x.modId === m.modId));
  const parts = [...((up || us) && !noVeil ? [`u:${up}|${us}`] : []), ...(star ? [`f:${star.side === "prefix" ? "p" : "s"}${(aimOf ? aimOf(star) : kept?.has(star.modId)) ? "a" : "j"}`] : [])];
  return parts.join(";") || undefined;
}
/** 名前の印の付いた完成形に無い MOD (エッセンス / 合金) が消えた鍵 `n:` を持つか (tree-outcome の namedGoneKey、箱の題の付け足し) */
export const namedGoneOf = (k: string | undefined): boolean => !!k && k.split(";").some((p) => p.startsWith("n:"));
/** 側の鍵か (フラクチャーの鍵と見分ける) */
export const isSideKey = (k: string | undefined): k is string => !!k && k.startsWith("s:");

/** 箱の題の付け足し (同じ種類の箱が側で 2 つ以上の時だけ)。例「プレフィックス」「プレフィックス → サフィックス」「同じ側」 */
export function sideKeyLabel(key: string): [string, string] {
  // 削減の順位の鍵 (`;w:`、S-65b) は rankLabel で
  const [p = 0, s = 0] = (key.split(";")[0] ?? "").slice(2).split("|").map(Number);
  const ja = (x: "p" | "s"): string => (x === "p" ? "プレフィックス" : "サフィックス"), en = (x: "p" | "s"): string => (x === "p" ? "prefix" : "suffix");
  // 3 つ以上足す手 (数え上げられない手、S-21) は同じ題が並ぶので数も出す
  if (p >= 0 && s >= 0 && p + s >= 3) return [[...(p ? [`プレフィックス ${p}`] : []), ...(s ? [`サフィックス ${s}`] : [])].join("・"), [...(p ? [`${p} prefix`] : []), ...(s ? [`${s} suffix`] : [])].join(", ")];
  const from = [...(p < 0 ? ["p" as const] : []), ...(s < 0 ? ["s" as const] : [])], to = [...(p > 0 ? ["p" as const] : []), ...(s > 0 ? ["s" as const] : [])];
  if (from.length && to.length) return [`${from.map(ja).join("・")} → ${to.map(ja).join("・")}`, `${from.map(en).join(", ")} → ${to.map(en).join(", ")}`];
  const one = to.length ? to : from;
  if (one.length) return [one.map(ja).join("・"), one.map(en).join(", ")];
  return ["同じ側", "same side"];
}

/** 全部消えてよい消去の結果の中身の鍵か (S-28d、tree-outcome の stripKeyOf `c:<プレ>|<サフィ>~<印>`) */
export const isStripKey = (k: string | undefined): k is string => !!k && k.startsWith("c:");
/** 消去の結果の箱の題の付け足し: 残った外れの数 (側ごと、エッセンス・冒涜があれば内訳)。例「残り プレ 1 (エッセンス 1)・サフィ 1」 */
export function stripKeyLabel(key: string): [string, string] {
  const [p = "", s = ""] = key.slice(2).split("~")[0]!.split("|");
  const side = (v: string, ja: string, en: string): [string, string] => {
    const [n = 0, c = 0, x = 0, u = 0] = v.split(".").map(Number), all = n + c + x + u;
    const sub: Array<[string, string]> = [...(c ? [[`エッセンス ${c}`, `essence ${c}`] as [string, string]] : []), ...(x + u ? [[`冒涜 ${x + u}`, `desecrated ${x + u}`] as [string, string]] : [])];
    return [`${ja} ${all}${sub.length ? ` (${sub.map((t) => t[0]).join("・")})` : ""}`, `${en} ${all}${sub.length ? ` (${sub.map((t) => t[1]).join(", ")})` : ""}`];
  };
  const a = side(p, "プレ", "prefix"), b = side(s, "サフィ", "suffix");
  return [`残り ${a[0]}・${b[0]}`, `left: ${a[1]}, ${b[1]}`];
}
