/**
 * item-text-hybrid.ts — 貼り付けの読み (item-text.ts) の、2 行で 1 つのエッセンス / 合金 (ハイブリッド) の扱い。item-text.ts が 500 行に届いたので分けた (11-25)。
 * 例: Celestial Alloy「+# to maximum Mana / +1 to Level of all Spell Skills」・Transcendent Alloy「#% increased Cast Speed / Gain #% of Elemental Damage as Extra Cold Damage」。
 * 2 行の文と同じ普通の MOD は無いので、前は能力値が空になり「どの組み合わせでも説明できない」に落ちた (デイリーのクラフト box、11-25 デイリー部長の調べ)。
 * ① 値のある行 (#) ごとに 1 行の文の MOD (どのクラスでも、能力値の名前は共通) から能力値を借りる。1 行の MOD が無い行は文そのものを名札にする (同じ文の行どうしでだけ合う)
 * ② 値の無い固定の行 (「+1 to Level of all Spell Skills」) は能力値に数えず、読んだ後でその行に当たった 1 行の MOD を合金の行に吸わせる (absorbFixed)
 */
import type { Mod, PatchData } from "../../../vendor/poe2htc/engine/types";
import { matchKey } from "../../htc/bridge-index";

const ownStats = (m: Mod): readonly string[] => (m.tiers[0] as { stats?: string[] } | undefined)?.stats ?? [];
const valueLines = (m: Mod): string[] => (m.text ?? "").split("\n").filter((l) => l.includes("#"));

/** 2 行の MOD の能力値 (値のある行の数 = 段の幅の数の時だけ。2 行でない・合わない時は空) を引く口を作る */
export function hybridStatsOf(data: PatchData): (m: Mod) => readonly string[] {
  const byLine = new Map<string, string>();
  for (const m of data.mods.values()) { const s = ownStats(m); if (m.text && !m.text.includes("\n") && s.length === 1 && !byLine.has(m.text)) byLine.set(m.text, s[0]!); }
  return (m) => {
    if (!m.text?.includes("\n")) return [];
    const s = valueLines(m).map((l) => byLine.get(l) ?? `text:${l}`);
    return s.length && s.length === (m.tiers[0]?.ranges.length ?? -1) ? s : [];
  };
}

/** 行の能力値: 2 行の MOD の 1 行だけに当たった行 (束ねていない) は、その行の分だけ。それ以外は MOD の能力値のまま */
export function lineStatsOf(mod: Mod, template: string | null, values: readonly number[], s: readonly string[]): readonly string[] {
  if (s.length === values.length || !mod.text?.includes("\n") || !template) return s;
  const k = matchKey(template), at = valueLines(mod).findIndex((l) => matchKey(l) === k);
  return at >= 0 && s[at] ? [s[at]!] : s;
}

/** 2 行の合金の値の無い固定の行に当たった 1 行の MOD を、その合金の行に吸わせる (list から抜いた物を返す)。読みの template は頭の符号を外しているので固定の行も外して比べる */
export function absorbFixed<E extends { mod: Mod; b: { template: string | null; values: number[] } }>(list: E[]): E[] {
  const out: E[] = [];
  for (const e of [...list]) {
    if (!e.mod.text?.includes("\n")) continue;
    for (const l of e.mod.text.split("\n").filter((x) => !x.includes("#")).map((x) => x.replace(/^[+-]/, ""))) {
      const k = list.findIndex((x) => x !== e && !x.mod.text?.includes("\n") && !!x.b.template && x.b.values.length === 1 && x.b.template.replace("#", String(x.b.values[0])) === l);
      if (k >= 0) out.push(...list.splice(k, 1));
    }
  }
  return out;
}
