/**
 * client-100.ts — クライアント 1.0.0.1 の MOD の値・段のレベルを重ねる (E-10 の 1.0 の行のクライアントの分、スイッチ client100)
 *
 * 表 client-100.json は scripts/build-client-100.mjs が 9 月と 1.0 のクライアントの書き出しから作る (手で書かない)。
 * 当てるのは「MOD の id・段の名前・レベル・前の値」がみな合う段だけで、値 (と変わった物はレベル) を 1.0 の物にする。
 * ジュエルの文に書き込まれた範囲「(3-7)」も直す。段の名前は 1.0 で綴りが直った物 (表の names) を 1.0 の物に。重み・置き場は触らない
 * (重みは poe2db 待ち、杖・スタッフ・フォーカスの作り替えは表の rebuilt に数えるだけ。紙 docs/org/emulator/notes/2026-12-11-client-100-diff.md)。
 * 言い回しの変わった MOD (表の texts、弓の追加の投射物など) は文も 1.0 の物に (オーナー 12-11「説明すべて同じにして」)。
 * 合わない段 (前の 1.0 の直し pools-100.ts と重なる段など) は飛ばす。patch.ts の applyExtras の最後で当てる。
 * スイッチ client100 (release-flags) が入っている時だけ。テストは環境変数 CLIENT100=1 の時だけ (golden を 0.4 の値のままにする)
 */
import type { ItemBase, Mod, PatchData } from "../../vendor/poe2htc/engine/types";
import { client100On } from "./client-100-on";
import { basesOfRow100 } from "./client-100-bases";
import table from "./client-100.json";
import dbJson from "./db-100.json";
import weightsJson from "./weights-100.json";
import { applySpellTags100 } from "./spell-tags";

type Row = [name: string, ilvl: number, from: number[][], to: number[][], toIlvl: number, text: 0 | 1];
const MODS = (table as unknown as { mods: Record<string, Row[]> }).mods;

export { client100On };

const same = (a: readonly (readonly number[])[], b: readonly (readonly number[])[]) => JSON.stringify(a) === JSON.stringify(b);

/** 当てた段の数・当たらなかった段の数 (報告・テスト用。最後に当てた時の物) */
export const client100Stats = { hit: 0, miss: 0 };

/** poe2db の 1.0 の表 (db-100.json、scripts/build-db-100.mjs)。値・段・置き場・重み・文の正 (オーナー 12-11「dbに全て形合わせてくれ」) */
type Pool = { prefixes: readonly string[]; suffixes: readonly string[] };
const DB = dbJson as unknown as { noPage?: string[]; rows?: Record<string, ItemBase>; mods: Mod[]; pools: Record<string, Record<string, { add: { prefixes: string[]; suffixes: string[] }; remove: string[] }>> };

/**
 * 重みが未公開 (poe2db の 1) の段に、重ね表 weights-100.json の重み (0.4 から推した仮・後で測った数) を当てる (E-10 の client100 の行)。
 * 鍵 = MOD の id|段の MOD レベル|段の名前。poe2db が重みを出した段 (1 でない) は poe2db のまま。ジュエルは表に無いので 1 のまま
 */
const W100 = (weightsJson as unknown as { rows: Record<string, { w: number }> }).rows;
function withWeights100(m: Mod): Mod {
  let hit = false;
  const tiers = m.tiers.map((t) => { const r = t.weight === 1 ? W100[`${m.id}|${t.ilvl}|${t.name}`] : undefined; if (!r) return t; hit = true; return { ...t, weight: r.w }; });
  return hit ? { ...m, tiers } : m;
}

/** MOD の表に 1.0 を重ねる (スイッチが切れていれば data のまま) */
export function applyClient100(data: PatchData): PatchData {
  if (!client100On()) return data;
  client100Stats.hit = 0;
  client100Stats.miss = 0;
  const mods = new Map(data.mods);
  for (const m of DB.mods) { if (mods.has(m.id)) client100Stats.hit++; mods.set(m.id, withWeights100(m)); }
  // poe2db に頁の無い部位 (キャノン・3 属性の兜 / 手袋 / 靴) は、1.0 の値をクライアントの表で (db-100.json の noPage)
  const noPage = new Set(DB.noPage ?? []);
  for (const [id, m] of clientValues100({ ...data, mods })) if (noPage.has(id.split("/")[0])) mods.set(id, m);
  // 1.0 の MOD が品に足すタグで付かなくなる組 (E-11i の 1.0 の行。db-100 の MOD は丸ごと替わるので spell-tags.ts の型の表が当たらない)
  applySpellTags100(mods);
  const bases = new Map(data.bases);
  // 1.0 で出た部位で行の無い物 (片手剣・両手剣・ダガー・トラップ、db-100.json の rows)。ベースの名前は client-100-bases.json の row
  for (const [cls, r] of Object.entries(DB.rows ?? {})) if (!bases.has(cls)) bases.set(cls, { ...r, bases: basesOfRow100(cls) });
  const edit = (p: Pool | undefined, x: { add: { prefixes: string[]; suffixes: string[] }; remove: string[] }): Pool => {
    const drop = new Set(x.remove);
    const cur = p ?? { prefixes: [], suffixes: [] };
    return { prefixes: [...new Set([...cur.prefixes.filter((id) => !drop.has(id)), ...x.add.prefixes])], suffixes: [...new Set([...cur.suffixes.filter((id) => !drop.has(id)), ...x.add.suffixes])] };
  };
  for (const [cls, groups] of Object.entries(DB.pools)) {
    const b = bases.get(cls);
    if (!b) { client100Stats.miss++; continue; }
    const pools = { ...b.pools } as unknown as Record<string, Pool>;
    for (const [g, x] of Object.entries(groups)) pools[g] = edit(pools[g], x);
    bases.set(cls, { ...b, pools: pools as unknown as typeof b.pools });
  }
  return { ...data, mods, bases };
}

/** クライアント 1.0.0.1 の値の表 (client-100.json) を当てた MOD (正は poe2db。画面で使うのは poe2db に頁の無い部位 = db-100.json の noPage だけ、ほかは照らし用) */
export function clientValues100(data: PatchData): Map<string, Mod> {
  const out = new Map<string, Mod>();
  for (const [id, rows] of Object.entries(MODS)) {
    const m = data.mods.get(id);
    if (!m) continue;
    let next: Mod = m;
    for (const [name, ilvl, from, to, toIlvl] of rows) {
      const i = next.tiers.findIndex((t) => t.name === name && t.ilvl === ilvl && same(t.ranges, from));
      if (i < 0) continue;
      next = { ...next, tiers: next.tiers.map((t, k) => (k === i ? { ...t, ranges: to, ...(toIlvl ? { ilvl: toIlvl } : {}) } : t)) };
    }
    out.set(id, next);
  }
  return out;
}
