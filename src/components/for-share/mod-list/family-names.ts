/**
 * family-names.ts — MOD 一覧のホバーに出す系統 (family) の正式名 (2026-12-01、U-12o。オーナー「MOD一覧でホバーすると MOD 名が出るけど
 * 加えてファミリーの正式名も表示して欲しい」「ジンの中になければ poe2db から取得するように」「MOD一覧ページ全部」)
 *
 * 系統の名前はエンジンの MOD データ (PatchData の Mod.family / families = familiesOf、ゲームの正式名 Strength など) が正。
 * クライアントから足したルーンの特殊 MOD だけは系統の鍵が作った物 (`Rune_<タグ>_<系統>`、普通の MOD と塞ぎ合わないため) なので、
 * poe2db の ModFamilyList から取った正式名 (family-names.json、scripts/build-family-names.mjs) に引き直す。鍵は変えない (塞ぐ決まりはエンジンのまま)。
 */
import namesFile from "./family-names.json";
import { familiesOf, type ListRow, type ModGroup, type PatchData } from "../../../services/craft-stage/engine";
import { isEssenceGroup } from "../../../services/craft-stage/mod-list";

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
  // 同じ MOD (別の段・別の出どころの行) は別の MOD に数えない (オーナー 12-01「そのMOD以外のMODで」)。
  // 同じ MOD の鍵は段違いを 1 行にまとめる鍵と同じ行の系統 (ListRow.family、mod-list.ts の mergeFamilies)。文の型では比べない
  // (12-02 オーナー: 弓の「(1-12)から(202-234)の雷ダメージ」にエッセンスの低い段「1から(13-19)…」が並んでいた。文の型が「1から#」と「#から#」で違った)
  return otherRows(data, rows, mine, keys).map((r) => r.text).filter((t, i, a) => a.indexOf(t) === i);
}

/** 自分と同じ MOD (行の系統 ListRow.family が同じ行) を除き、系統の鍵が重なる行 */
function otherRows(data: PatchData | null | undefined, rows: readonly ListRow[], mine: readonly ListRow[], keys: Set<string>): ListRow[] {
  const own = new Set(mine.map((r) => r.id)), ownFam = new Set(mine.map((r) => r.family));
  return rows.filter((r) => !own.has(r.id) && !ownFam.has(r.family) && [...rowFamilyKeys(data, r)].some((k) => keys.has(k)));
}

/** 同一ファミリーの 1 行 = MOD 1 つ (段の値の幅まで) と出どころの節 (絵は ModSrcIcon)。ess = エッセンスの段 (文の代わりにエッセンスの名前と絵) */
export interface SameRow { text: string; g: ModGroup; rune?: string; jewel?: boolean; ess?: { en: string; ja: string } }
/**
 * スイッチ modJumpHint2 (U-12q2 仮、オーナー 12-02「1 MOD 1 行で」「頭に出どころのアイコン」「3 段にしようか」): sameFamilyTexts の行を、
 * 同じ系統をまとめた行 (「A / B」) は MOD ごとに分けて 1 行ずつ、行の出どころの節 (冒涜など) を付ける。
 * エッセンスの行は数字の文でなく、その系統を出すエッセンスの段の名前 (レッサー → 普通 → グレーター → パーフェクト) を 1 段 1 行。
 * 札の MOD 自身の系統を出すエッセンスも並べる (どのエッセンスで付くかを見せる。一般・冒涜などの同じ MOD の別の段は出さない = U-12q)
 */
export function sameFamilyRows(data: PatchData | null | undefined, rows: readonly ListRow[], mine: readonly ListRow[], jewel = false): SameRow[] {
  const keys = new Set<string>();
  for (const r of mine) for (const k of rowFamilyKeys(data, r)) keys.add(k);
  if (!keys.size) return [];
  const own = new Set(mine.map((r) => r.id)), ownFam = new Set(mine.map((r) => r.family));
  const hits = (id: string): boolean => { const m = data?.mods.get(id); return !m || familiesOf(m).some((k) => keys.has(k)); };
  const out: SameRow[] = [];
  const push = (x: SameRow): void => { if (!out.some((o) => o.text === x.text && o.g === x.g)) out.push(x); };
  for (const r of rows) {
    if (own.has(r.id) || ![...rowFamilyKeys(data, r)].some((k) => keys.has(k))) continue;
    const essTiers = isEssenceGroup(r.group) ? r.tiers.filter((t) => t.essence && hits(t.modId ?? r.id)) : [];
    if (essTiers.length) {
      for (const t of [...essTiers].sort((a, b) => a.ilvl - b.ilvl)) push({ text: t.essence!.en, g: r.group, ess: t.essence!, ...(jewel ? { jewel } : {}) });
      continue;
    }
    if (ownFam.has(r.family)) continue; // 同じ MOD の別の出どころ (U-12q)
    const done = new Set<string>();
    for (const t of r.tiers) { // 段はまとめた MOD ごとに上の段から並ぶ。MOD ごとに最初の段 = 一番上の段の文
      const id = t.modId ?? r.id;
      if (done.has(id)) continue;
      done.add(id);
      if (hits(id)) push({ text: t.text, g: r.group, ...(r.runeJa ? { rune: r.runeJa } : {}), ...(jewel ? { jewel } : {}) });
    }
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
