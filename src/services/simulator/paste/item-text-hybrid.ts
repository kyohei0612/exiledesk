/**
 * item-text-hybrid.ts — 貼り付けの読み (item-text.ts) の、2 行で 1 つのエッセンス / 合金 (ハイブリッド) の扱い。item-text.ts が 500 行に届いたので分けた (11-25)。
 * 例: Celestial Alloy「+# to maximum Mana / +1 to Level of all Spell Skills」・Transcendent Alloy「#% increased Cast Speed / Gain #% of Elemental Damage as Extra Cold Damage」。
 * 2 行の文と同じ普通の MOD は無いので、前は能力値が空になり「どの組み合わせでも説明できない」に落ちた (デイリーのクラフト box、11-25 デイリー部長の調べ)。
 * ① 値のある行 (#) ごとに 1 行の文の MOD から能力値を借りる。同じクラス (modId の前の部分) の MOD を先に、無ければどのクラスでも
 *    (武器の「+# to Accuracy Rating」は local_accuracy_rating、アミュレットの同じ文は accuracy_rating。11-25 ジンの洗い出しで命中・物理のエッセンスが読めなかった)。
 *    1 行の MOD が無い行は文そのものを名札にする (同じ文の行どうしでだけ合う)
 * ② 値の無い固定の行 (「+1 to Level of all Spell Skills」) は、解き方の池ではエンジンの写し (withFixedLines、E-57) で 1 点の段の幅として数える。
 *    同じ能力値の普通の MOD と並んでも (「+1」と「+4」の 2 行・足した「+5」の 1 行) 合金 + 普通で説明できる (11-25 デイリー部長の貼り文、決闘のワンド)。出す時は fromVirtual で元の MOD・値の数に戻す
 * ③ 解き方を通らずに読んだ合金だけ、その固定の行に当たった 1 行の MOD を合金の行に吸わせる (absorbFixed)。写しで解いた合金は固定の行も数え済みなので吸わせない
 *    (吸わせると「+1」の行が 2 つのワンドで 2 つ目の普通の MOD が消えた)
 */
import type { Mod, PatchData } from "../../../vendor/poe2htc/engine/types";
import { fixedLinesOf, realOfFixed, withFixedLines } from "../../craft-stage/engine";
import { matchKey } from "../../htc/bridge-index";

export { withFixedLines };

const ownStats = (m: Mod): readonly string[] => (m.tiers[0] as { stats?: string[] } | undefined)?.stats ?? [];
const valueLines = (m: Mod): string[] => (m.text ?? "").split("\n").filter((l) => l.includes("#"));
const clsOf = (id: string): string => id.split("/")[0]!;

const made = new WeakMap<PatchData, (m: Mod) => readonly string[]>();

/** 2 行の MOD の能力値 (値のある行の数 = 段の幅の数の時だけ。固定の行の写しはその行の分も。2 行でない・合わない時は空) を引く口 (データごとに 1 つ作って覚える) */
export function hybridStatsOf(data: PatchData): (m: Mod) => readonly string[] {
  const got = made.get(data);
  if (got) return got;
  const f = makeHybridStats(data);
  made.set(data, f);
  return f;
}

function makeHybridStats(data: PatchData): (m: Mod) => readonly string[] {
  const byLine = new Map<string, string>(), byClsLine = new Map<string, string>();
  for (const m of data.mods.values()) {
    const s = ownStats(m);
    if (!m.text || m.text.includes("\n") || s.length !== 1) continue;
    const k = clsOf(m.id) + "|" + m.text;
    if (!byClsLine.has(k)) byClsLine.set(k, s[0]!);
    if (!byLine.has(m.text)) byLine.set(m.text, s[0]!);
  }
  const statOf = (m: Mod, l: string): string => byClsLine.get(clsOf(m.id) + "|" + l) ?? byLine.get(l) ?? `text:${l}`;
  return (m) => {
    if (!m.text?.includes("\n")) return [];
    const s = valueLines(m).map((l) => statOf(m, l)), n = m.tiers[0]?.ranges.length ?? -1;
    if (s.length && s.length === n) return s;
    const o = realOfFixed(m);
    if (!o) return [];
    const all = [...s, ...fixedLinesOf(o).map((f) => statOf(o, f.line))];
    return s.length && all.length === n ? all : [];
  };
}

/** 行の能力値: 2 行の MOD の 1 行だけに当たった行 (束ねていない) は、その行の分だけ。それ以外は MOD の能力値のまま。
 *  能力値を借りる 2 行のエッセンス / 合金は、読みの template が頭の符号を外しているので MOD の行も外して比べる
 *  (「+# to all Attributes」が当たらず物理 + 全能力値のエッセンスだけの品が読めなかった、11-25。普通の 2 行の MOD は今までどおり) */
export function lineStatsOf(mod: Mod, template: string | null, values: readonly number[], s: readonly string[]): readonly string[] {
  if (s.length === values.length || !mod.text?.includes("\n") || !template) return s;
  const bare = (x: string): string => (ownStats(mod).length ? x : x.replace(/^[+-]/, ""));
  const k = matchKey(bare(template)), at = valueLines(mod).findIndex((l) => matchKey(bare(l)) === k);
  return at >= 0 && s[at] ? [s[at]!] : s;
}

/** 2 行の合金の値の無い固定の行に当たった 1 行の MOD を、その合金の行に吸わせる (list から抜いた物を返す)。写しで解いた合金 (viaFixed) は除く。読みの template は頭の符号を外しているので固定の行も外して比べる */
export function absorbFixed<E extends { mod: Mod; b: { template: string | null; values: number[] }; viaFixed?: boolean }>(list: E[]): E[] {
  const out: E[] = [];
  for (const e of [...list]) {
    if (!e.mod.text?.includes("\n") || e.viaFixed) continue;
    for (const l of e.mod.text.split("\n").filter((x) => !x.includes("#")).map((x) => x.replace(/^[+-]/, ""))) {
      const k = list.findIndex((x) => x !== e && !x.mod.text?.includes("\n") && !!x.b.template && x.b.values.length === 1 && x.b.template.replace("#", String(x.b.values[0])) === l);
      if (k >= 0) out.push(...list.splice(k, 1));
    }
  }
  return out;
}

/** 解き方が写し (withFixedLines) を選んだ時は、元の MOD と元の値の数 (値のある行の分だけ) に戻し、写しで解いた印 (viaFixed) を付ける */
export function fromVirtual<E extends { mod: Mod; b: { values: number[] }; solved?: { values: number[]; shown: number[]; range?: Array<[number, number]> }; viaFixed?: boolean }>(e: E): E {
  const o = realOfFixed(e.mod);
  if (!o) return e;
  const n = o.tiers[0]?.ranges.length ?? 0;
  const solved = e.solved ? { ...e.solved, values: e.solved.values.slice(0, n), shown: e.solved.shown.slice(0, n), ...(e.solved.range ? { range: e.solved.range.slice(0, n) } : {}) } : undefined;
  return { ...e, mod: o, viaFixed: true, b: { ...e.b, values: e.b.values.slice(0, n) }, ...(solved ? { solved } : {}) };
}
