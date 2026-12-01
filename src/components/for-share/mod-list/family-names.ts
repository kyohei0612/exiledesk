/**
 * family-names.ts — MOD 一覧のホバーに出す系統 (family) の正式名 (2026-12-01、U-12o。オーナー「MOD一覧でホバーすると MOD 名が出るけど
 * 加えてファミリーの正式名も表示して欲しい」「ジンの中になければ poe2db から取得するように」「MOD一覧ページ全部」)
 *
 * 系統の名前はエンジンの MOD データ (PatchData の Mod.family / families = familiesOf、ゲームの正式名 Strength など) が正。
 * クライアントから足したルーンの特殊 MOD だけは系統の鍵が作った物 (`Rune_<タグ>_<系統>`、普通の MOD と塞ぎ合わないため) なので、
 * poe2db の ModFamilyList から取った正式名 (family-names.json、scripts/build-family-names.mjs) に引き直す。鍵は変えない (塞ぐ決まりはエンジンのまま)。
 */
import namesFile from "./family-names.json";
import { familiesOf, type ListRow, type PatchData } from "../../../services/craft-stage/engine";

const NAMES = (namesFile as { names: Record<string, string[]> }).names;

/** 系統の鍵 → 正式名 (足しに無い鍵はそのまま = エンジンのデータの名前) */
const namesOfKey = (key: string): string[] => NAMES[key] ?? [key];

/** 行の系統の鍵 (エンジンの familiesOf、E-11。まとめた行は段ごとの MOD を全部) */
function rowFamilyKeys(data: PatchData | null | undefined, r: Pick<ListRow, "id" | "tiers">): Set<string> {
  const out = new Set<string>();
  for (const id of new Set([r.id, ...r.tiers.map((t) => t.modId ?? r.id)])) {
    const m = data?.mods.get(id);
    if (m) for (const k of familiesOf(m)) out.add(k);
  }
  return out;
}

/** 同一ファミリー (オーナー 12-01、スイッチ modSameFamily): 今の一覧で、own (自分の行・畳む行なら仲間の行の id) 以外のうち系統の鍵が重なる行の文 (段の値の幅まで)。無ければ空 */
export function sameFamilyTexts(data: PatchData | null | undefined, rows: readonly ListRow[], mine: readonly ListRow[]): string[] {
  const keys = new Set<string>();
  for (const r of mine) for (const k of rowFamilyKeys(data, r)) keys.add(k);
  if (!keys.size) return [];
  // 同じ MOD (同じ文の型。別の段・別の出どころの行) は別の MOD に数えない (オーナー 12-01「そのMOD以外のMODで」)
  const own = new Set(mine.map((r) => r.id)), ownTpl = new Set(mine.map((r) => r.template));
  const out: string[] = [];
  for (const r of rows) {
    if (own.has(r.id) || ownTpl.has(r.template)) continue;
    for (const k of rowFamilyKeys(data, r)) if (keys.has(k)) { if (!out.includes(r.text)) out.push(r.text); break; }
  }
  return out;
}

/** MOD 一覧の 1 行 (同じ系統をまとめた行は段ごとの MOD を全部) の系統の正式名。重なりは 1 つ */
export function rowFamilyNames(data: PatchData | null | undefined, r: Pick<ListRow, "id" | "tiers">): string[] {
  const ids = new Set([r.id, ...r.tiers.map((t) => t.modId ?? r.id)]);
  const out = new Set<string>();
  for (const id of ids) {
    const m = data?.mods.get(id);
    if (m) for (const k of familiesOf(m)) for (const n of namesOfKey(k)) out.add(n);
  }
  return [...out];
}
