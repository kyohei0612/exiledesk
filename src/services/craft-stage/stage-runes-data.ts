/**
 * stage-runes-data.ts — ルーン・ソウルコア・アイドルの表 (stage-runes.json) と絆 (rune-bonded.json) に 1.0 の差分を重ねる 1 か所
 * (ジン部長 12-09、E-75・E-77 の 1.0 の行。紙 docs/org/emulator/notes/2026-12-09-patch100-plan.md の #23〜#35)。
 * 1.0 の差分は stage-runes-100.json (パッチノート 1.0.0 の数と文)。元の表は書き換えない。
 * ルーン系の 1.0 は 12-17 から本番で読み、12-18 夕からテストの中もいつも 1.0 (前のスイッチ runes100On と vitest の中の RUNES100 の 0.4 の道は外した。
 * client100 の片付けの続き、オーナー 12-18「db 通りでええ」、ブラック経由)。
 */
import runesRaw from "./stage-runes.json";
import bondedRaw from "./rune-bonded.json";
import patchRaw from "./stage-runes-100.json";

type Stat = { id: string; value: number };
type Effect = { cat: string; catJa: string; stats: Stat[]; ja: string; en: string };
type Row = { ja: string; available: boolean | null; effects: Effect[] } & Record<string, unknown>;
type Bonded = Record<string, Record<string, { ja: string; en: string }>>;
/**
 * 1.0 で増えた物 (元の表に無い鍵。アルダーの遺産の新しい 7 種など、poe2db の 1.0 の取り込みから入れる)。
 * row は元の表の行と同じ形。決まり (augment-rules.ts) は limitId と同じ種類の元の行を型にして、ja・slots だけ替える (augmentRuleIn100Added)
 */
export type AddedRune = { row: Row; rule: { limitId: string | null; slots: string[] | null; text: string } };
type Patch = {
  rows: Record<string, { ja?: string; available?: boolean; enNow?: string }>;
  effects: Record<string, Record<string, { stats: Stat[]; ja: string; en: string; catJa?: string }>>;
  bonded: Bonded;
  added?: Record<string, AddedRune>;
  soulMods?: SoulMod100[];
};
/**
 * 1.0 で値の変わった魂の MOD (ルーンを差すと置き場に入る MOD、E-10a の rune の置き場)。rune = 置き場の鍵、stats = 段の stat、
 * from → to = 段の値の幅 (段が 1 つで幅が from の物だけ差し替える)。当てるのは htc/soul-mods-100.ts
 */
export type SoulMod100 = { ref: string; rune: string; stats: string[]; from: [number, number]; to: [number, number] };

const BASE = (runesRaw as unknown as { runes: Record<string, Row> }).runes;
const BASE_BONDED = (bondedRaw as unknown as { bonded: Bonded }).bonded;
const P = patchRaw as unknown as Patch;
const ADDED = P.added ?? {};
/**
 * 画面・手順の文・値段の鍵に出す今の英語名。鍵 (en) は 0.4 の英語名のまま (手順・URL の鍵を変えない)。
 * 1.0 の名前 (解放のルーン = Rune of Liberation・ルーンファーザーの目の遺産 = Legacy of Eyes of the Runefather、パッチノート 1.0.0)、
 * 名前の変わらない物は en のまま。呼ぶ所: run-plan.ts の手の英語の文・棚 (craft-stage-shelf.ts の enOf・priceOfKey)・シミュ (TreeGoalRunes.vue)
 */
export const runeEnNow = (en: string): string => P.rows[en]?.enNow ?? en;
/** 1.0 で増えた物の行 */
export const addedIn100 = (en: string): AddedRune | null => ADDED[en] ?? null;
/** 1.0 で値の変わった魂の MOD */
export const soulMods100 = (): SoulMod100[] => P.soulMods ?? [];

const RUNES_100: Record<string, Row> = {
  ...Object.fromEntries(Object.entries(BASE).map(([en, r]) => {
    const row = P.rows[en], eff = P.effects[en];
    if (!row && !eff) return [en, r];
    const { enNow: _enNow, ...rest } = row ?? {};
    // 1.0 で増えた部位の効き目 (シルクのアイドルのバックラー、poe2db 1.0) は catJa を持つ行として後ろに足す
    const more = Object.entries(eff ?? {}).filter(([cat, v]) => v.catJa && !r.effects.some((e) => e.cat === cat))
      .map(([cat, v]) => ({ cat, catJa: v.catJa!, stats: v.stats, ja: v.ja, en: v.en }));
    return [en, { ...r, ...rest, effects: [...r.effects.map((e) => (eff?.[e.cat] ? { ...e, ...eff[e.cat]! } : e)), ...more] }];
  })),
  ...Object.fromEntries(Object.entries(ADDED).filter(([en]) => !BASE[en]).map(([en, a]) => [en, a.row])),
};
const BONDED_100: Bonded = {
  ...Object.fromEntries(Object.entries(BASE_BONDED).map(([en, rows]) => [en, P.bonded[en] ? { ...rows, ...P.bonded[en] } : rows])),
  ...Object.fromEntries(Object.entries(P.bonded).filter(([en]) => !BASE_BONDED[en])),
};

/**
 * 1.0 を重ねた表 (元の表と同じ鍵。1.0 で増えた行も鍵に出る = 棚・貼り付けの名前引き)。
 * 1.0 で手に入らなくなった物 (先見のルーン 4 段 [1335]・キングスガードの遺産) は重ね表の rows の available:false で、行は消さない (貼り付けの名前引きは読む)
 */
export const RUNES_RAW: Record<string, Row> = RUNES_100;
export const BONDED_RAW: Bonded = BONDED_100;
