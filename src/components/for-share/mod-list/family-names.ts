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
import { flag } from "../../../web/release-flags";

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
  // 同じ MOD (別の段・別の出どころの行) は別の MOD に数えない (オーナー 12-01「そのMOD以外のMODで」)。同じ MOD = sameModOf (段の文の形)
  const own = new Set(mine.map((r) => r.id)), same = sameModOf(mine);
  return rows
    .filter((r) => !own.has(r.id) && [...rowFamilyKeys(data, r)].some((k) => keys.has(k)) && !modTiers(r).every(([, ts]) => same(ts)))
    .map((r) => r.text).filter((t, i, a) => a.indexOf(t) === i);
}

/** 段の文の形: 数字と値の幅 (「(13-19)」「35」「-10」) を # にした文。段違い・出どころ違いの同じ MOD は同じ形 (「1から(13-19)」も「(1-12)から(202-234)」も「#から#」) */
const shapeOf = (text: string): string => text.replace(/\([^()]*\d[^()]*\)|[+-]?\d+(?:\.\d+)?/g, "#");

/** 行の段を MOD ごとに (まとめた行は段ごとの MOD の id) */
function modTiers(r: Pick<ListRow, "id" | "tiers">): Array<[string, ListRow["tiers"]]> {
  const by = new Map<string, ListRow["tiers"][number][]>();
  for (const t of r.tiers) { const id = t.modId ?? r.id; by.set(id, [...(by.get(id) ?? []), t]); }
  return [...by.entries()];
}

/**
 * 自分と同じ MOD か (U-12q): 自分の行 (畳む行は仲間の行) のどれかの段と文の形が同じ段を持つ MOD。系統名 (ListRow.family) では比べない
 * (12-02: 系統名は別の MOD でも同じ = ウートレドの「移動スピード (30-32)% / 減速のデバフ…」の札から一般の「移動スピードが35%増加する」が消えた)。
 * 文の型 (template) でも比べない (12-02: 弓の「(1-12)から(202-234)の雷ダメージ」にエッセンスの低い段「1から(13-19)…」が並んだ。型が「1から#」と「#から#」で違う)
 */
function sameModOf(mine: readonly ListRow[]): (tiers: readonly { text: string }[]) => boolean {
  const shapes = new Set(mine.flatMap((r) => r.tiers.map((t) => shapeOf(t.text))));
  return (tiers) => tiers.some((t) => shapes.has(shapeOf(t.text)));
}

/** 同一ファミリーの 1 行 = MOD 1 つ (段の値の幅まで) と出どころの節 (絵は ModSrcIcon)。ess = エッセンスの段 (文の代わりにエッセンスの名前と絵) */
export interface SameRow { text: string; g: ModGroup; rune?: string; jewel?: boolean; ess?: { en: string; ja: string }; /** 段の数 (一般の MOD を一般以外の行の札に出す時だけ。文はティア 1、後ろに「(ティア1-N)」、U-12q3) */ tierCount?: number; /** 乗せた行自身の MOD (上の「同一ファミリー」の欄、U-12r3 ④ スイッチ essFamilyRows) */ own?: boolean }
/**
 * スイッチ modJumpHint2 (U-12q2 仮、オーナー 12-02「1 MOD 1 行で」「頭に出どころのアイコン」「3 段にしようか」): sameFamilyTexts の行を、
 * 同じ系統をまとめた行 (「A / B」) は MOD ごとに分けて 1 行ずつ、行の出どころの節 (冒涜など) を付ける。
 * エッセンスの行は数字の文でなく、その系統を出すエッセンスの段の名前 (レッサー → 普通 → グレーター → パーフェクト) を 1 段 1 行。
 * 札の MOD 自身の系統を出すエッセンスも並べる (どのエッセンスで付くかを見せる。一般・冒涜などの同じ MOD の別の段は出さない = U-12q)
 */
export function sameFamilyRows(data: PatchData | null | undefined, rows: readonly ListRow[], mine: readonly ListRow[], jewel = false): SameRow[] {
  const keys = new Set<string>();
  for (const r of mine) for (const k of rowFamilyKeys(data, r)) keys.add(k);
  if (!keys.size && !flag("essFamilyRows")) return [];
  const own = new Set(mine.map((r) => r.id)), same = sameModOf(mine);
  // 一般以外 (エッセンス・冒涜など) の行の札では、一般の MOD に段の幅の補足を付ける (オーナー 12-02「移動速度が35％増加する（ティア１-６） みたいなかんじで」、U-12q3)
  const span = mine.every((r) => r.group !== "normal");
  const hits = (id: string): boolean => { const m = data?.mods.get(id); return !m || familiesOf(m).some((k) => keys.has(k)); };
  const out: SameRow[] = [];
  const push = (x: SameRow): void => { if (!out.some((o) => o.text === x.text && o.g === x.g)) out.push(x); };
  // 乗せた行自身の MOD も下の欄と同じ決まり (1 MOD 1 行・頭に出どころの絵) で上の欄に (まとめた行の「A / B / …」を分ける。オーナー 12-02「ルール同じで始まりをそろえて」、U-12r3 ④)
  if (flag("essFamilyRows")) for (const r of mine) for (const [, ts] of modTiers(r)) push({ text: ts[0]!.text, g: r.group, own: true, ...(r.runeJa ? { rune: r.runeJa } : {}), ...(jewel ? { jewel } : {}) });
  for (const r of rows) {
    if (own.has(r.id) || ![...rowFamilyKeys(data, r)].some((k) => keys.has(k))) continue;
    const essTiers = isEssenceGroup(r.group) ? r.tiers.filter((t) => t.essence && hits(t.modId ?? r.id)) : [];
    if (essTiers.length) {
      for (const t of [...essTiers].sort((a, b) => a.ilvl - b.ilvl)) push({ text: t.essence!.en, g: r.group, ess: t.essence!, ...(jewel ? { jewel } : {}) });
      continue;
    }
    // 段はまとめた MOD ごとに上の段から並ぶ。MOD ごとに最初の段 = 一番上の段の文。同じ MOD の別の段・別の出どころは出さない (U-12q)
    for (const [id, ts] of modTiers(r)) {
      const t = ts[0]!;
      if (hits(id) && !same(ts)) push({ text: t.text, g: r.group, ...(r.runeJa ? { rune: r.runeJa } : {}), ...(jewel ? { jewel } : {}), ...(span && r.group === "normal" ? { tierCount: ts.length } : {}) });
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
