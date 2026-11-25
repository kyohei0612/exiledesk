/**
 * fixed-lines.ts — 2 行の MOD の値の無い固定の行 (E-57)。
 *
 * 合金 Celestial Alloy (PerfectEssence_IncreasedMana「+# to maximum Mana / +1 to Level of all Spell Skills」) の「+1」は
 * 文に書いてあるだけで段の幅 (ranges) に入っていない。同じ能力値の一般 MOD と並ぶ品 (デイリー 11-25 の決闘のワンド) の貼り文を解くため、
 * 固定の行の数を 1 点の幅 [n, n] として段の幅の後ろに足した写しを返す。写しは解き方の池でだけ使い、出す時は realOfFixed で元に戻す。
 * 対象はクラフト MOD (CRAFTED_SOURCES = エッセンス・パーフェクト・合金) の、段に能力値 (stats) を持たず、値の行 (#) の数 = 段の幅の数の物だけ。
 */
import type { Mod } from "../../vendor/poe2htc/engine/types";
import { CRAFTED_SOURCES } from "../../vendor/poe2htc/engine/pool";

/** 値の無い固定の行: 文の数を # にした型 (1 行の MOD の文と同じ形)・その数・文の中の何行目か */
export interface FixedLine { readonly line: string; readonly n: number; readonly at: number }

const NUM = /\d+(?:\.\d+)?/g;
const virtualOf = new WeakMap<Mod, Mod>();
const realOf = new WeakMap<Mod, Mod>();

/** その MOD の値の無い固定の行 (数が 1 つだけの行)。対象外 (1 行・一般 MOD・能力値あり・値の行と段の幅が合わない) は空 */
export function fixedLinesOf(m: Mod): FixedLine[] {
  const text = m.text ?? "";
  if (!text.includes("\n") || !CRAFTED_SOURCES.has(m.source)) return [];
  if (((m.tiers[0] as { stats?: readonly string[] } | undefined)?.stats ?? []).length) return [];
  const lines = text.split("\n");
  if (lines.filter((l) => l.includes("#")).length !== (m.tiers[0]?.ranges.length ?? -1)) return [];
  return lines.flatMap((l, at) => {
    if (l.includes("#")) return [];
    const xs = [...l.matchAll(NUM)];
    if (xs.length !== 1) return [];
    const x = xs[0]!;
    return [{ line: l.slice(0, x.index) + "#" + l.slice(x.index! + x[0].length), n: Number(x[0]), at }];
  });
}

/** 固定の行を 1 点の段の幅として段の幅の後ろに (文の順で) 足した写し。足す物が無ければ同じ MOD。同じ MOD には同じ写し */
export function withFixedLines(m: Mod): Mod {
  const got = virtualOf.get(m);
  if (got) return got;
  const fx = fixedLinesOf(m);
  if (!fx.length) return m;
  const v: Mod = { ...m, tiers: m.tiers.map((t) => ({ ...t, ranges: [...t.ranges, ...fx.map((f): [number, number] => [f.n, f.n])] })) };
  virtualOf.set(m, v);
  realOf.set(v, m);
  return v;
}

/** withFixedLines の写しなら元の MOD (元の値の数 = 元の段の幅の数)。写しでなければ undefined */
export function realOfFixed(v: Mod): Mod | undefined {
  return realOf.get(v);
}
