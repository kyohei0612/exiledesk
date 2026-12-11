/**
 * client-100.ts — クライアント 1.0.0.1 の MOD の値・段のレベルを重ねる (E-10 の 1.0 の行のクライアントの分、スイッチ client100)
 *
 * 表 client-100.json は scripts/build-client-100.mjs が 9 月と 1.0 のクライアントの書き出しから作る (手で書かない)。
 * 当てるのは「MOD の id・段の名前・レベル・前の値」がみな合う段だけで、値 (と変わった物はレベル) を 1.0 の物にする。
 * ジュエルの文に書き込まれた範囲「(3-7)」も直す。段の名前は 1.0 で綴りが直った物 (表の names) を 1.0 の物に。重み・置き場は触らない
 * (重みは poe2db 待ち、杖・スタッフ・フォーカスの作り替えは表の rebuilt に数えるだけ。紙 docs/org/emulator/notes/2026-12-11-client-100-diff.md)。
 * 合わない段 (前の 1.0 の直し pools-100.ts と重なる段など) は飛ばす。patch.ts の applyExtras の最後で当てる。
 * スイッチ client100 (release-flags) が入っている時だけ。テストは環境変数 CLIENT100=1 の時だけ (golden を 0.4 の値のままにする)
 */
import type { Mod, PatchData } from "../../vendor/poe2htc/engine/types";
import { client100On } from "./client-100-on";
import table from "./client-100.json";

type Row = [name: string, ilvl: number, from: number[][], to: number[][], toIlvl: number, text: 0 | 1];
const MODS = (table as unknown as { mods: Record<string, Row[]> }).mods;
/** 段の名前の綴りの直し (前 → 1.0。Galvanizing → Galvanising ほか) */
const NAMES = (table as unknown as { names: Record<string, string> }).names;

export { client100On };

const same = (a: readonly (readonly number[])[], b: readonly (readonly number[])[]) => JSON.stringify(a) === JSON.stringify(b);
const rangeText = ([a, b]: readonly number[]) => (a === b ? `${a}` : `(${a}-${b})`);
/** 文に書き込まれた範囲を新しい値に (ジュエル) */
const rewrite = (text: string | null | undefined, from: number[][], to: number[][]): string | null | undefined => {
  let out = text;
  from.forEach((r, k) => { out = out?.replace(rangeText(r), rangeText(to[k]!)); });
  return out;
};

/** 当てた段の数・当たらなかった段の数 (報告・テスト用。最後に当てた時の物) */
export const client100Stats = { hit: 0, miss: 0 };

/** MOD の表に 1.0 の値を重ねる (スイッチが切れていれば data のまま) */
export function applyClient100(data: PatchData): PatchData {
  if (!client100On()) return data;
  client100Stats.hit = 0;
  client100Stats.miss = 0;
  const mods = new Map(data.mods);
  for (const [id, rows] of Object.entries(MODS)) {
    const m = mods.get(id);
    if (!m) { client100Stats.miss += rows.length; continue; }
    let next: Mod = m;
    for (const [name, ilvl, from, to, toIlvl, text] of rows) {
      const i = next.tiers.findIndex((t) => t.name === name && t.ilvl === ilvl && same(t.ranges, from));
      if (i < 0) { client100Stats.miss++; continue; }
      client100Stats.hit++;
      const tiers = next.tiers.map((t, k) => (k === i ? { ...t, ranges: to, ...(toIlvl ? { ilvl: toIlvl } : {}) } : t));
      // レベルが変わった段があれば段の並び (ilvl の昇順) を保つ
      if (toIlvl) tiers.sort((a, b) => a.ilvl - b.ilvl);
      next = { ...next, tiers };
      if (text) next = { ...next, text: rewrite(next.text, from, to) ?? null, ...(next.textJa ? { textJa: rewrite(next.textJa, from, to)! } : {}) };
    }
    if (next !== m) mods.set(id, next);
  }
  // 段の名前の綴り (値を当てた後。表の段の名前は前の綴りで書いてある)
  for (const [id, m] of mods) {
    if (!m.tiers.some((t) => NAMES[t.name])) continue;
    mods.set(id, { ...m, tiers: m.tiers.map((t) => (NAMES[t.name] ? { ...t, name: NAMES[t.name]! } : t)) });
  }
  return { ...data, mods };
}
