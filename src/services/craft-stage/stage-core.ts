/**
 * クラフトステージ: 1 手の抽選で共通に使う物 (2026-09-27、ADR-001)
 *
 * 枠・MOD の候補・重みの抽選・数値の転がし・文面への数値の埋め込み。各アイテムの規則は
 * 説明文の分解 (spec/、ADR-004) と、まだ移していない物の [[apply-currency.ts]] に置く。
 * 候補の規則は計算機 (sim-route-helpers.ts の roll) と同じ: 付いている系統を除き、アイテムレベル以下・段の下限以上の段の重みで引く。
 */
import { inAny, inGroup } from "../mods/item-classes";
import type { ItemBase, Mod, PatchData } from "../../vendor/poe2htc/engine/types";
import { runeIdByName, withRunes } from "../../vendor/poe2htc/engine/runes";
import { RUNES_RAW as RUNE_STATS } from "./stage-runes-data"; // 1.0 の差分を重ねた表 (ルーン系の 1.0 を入れるまで 0.4 で答える) (ルーンシーカーの呼び声の 75 → 65% など)
import { occupiedKeysOf } from "../mods/mod-rules";
import { DEFAULT_LIMITS } from "../../vendor/poe2htc/engine/item";
import { jaOfModAlways, jaOfModLine } from "../htc/mod-text";
import { filledStatsOf, htcBaseLimits, implicitStatsOf } from "../htc/patch";
import { maxQualityForBase } from "../htc/catalysing-setup";
import { displayedValue } from "../htc/quality";
import { displayValue, tierDisplayRanges, type TierLike } from "../mods/stat-scale";
import { swapNums } from "./text-nums";
import type { StageApply, StageAugment, StageItem, StageMod, StageSide } from "./types";

export const SIDES: StageSide[] = ["prefix", "suffix"];
/** 噛み切られた骨が使えるアイテムレベルの上限 (クライアントの AbyssBenchTicketTypes.MaximumItemLevel、2026-09-29) */
export const GNAWED_MAX_ILVL = 64;
export const MAGIC_LIMIT = 1; // E-11e
export const SIDE_JA = { prefix: "プレフィックス", suffix: "サフィックス" } as const;
/** MOD の id → 側 (サフィックスでなければプレフィックス。データに無い id もプレフィックス) */
export const sideOfMod = (data: PatchData | null | undefined, modId: string): StageSide => (data?.mods.get(modId)?.type === "suffix" ? "suffix" : "prefix");

/**
 * はまっているルーンのうち、クラフトの決まりを変える物 (計算機のエンジンの id: serles-triumph / kolrs-hunt …)。
 * 名前の ' と ’ の違いはエンジンの runeIdByName が吸収する
 */
export const stageRuneIds = (item: StageItem): string[] =>
  (item.augments ?? []).flatMap((a) => { const id = runeIdByName(a.en); return id ? [id] : []; });
/**
 * ルーン込みのベース (POE2Tube 要望 ㉙ 2026-10-04): 計算機と同じ withRunes で、セールの凱旋はサフィックスの枠 +1、
 * 特殊 MOD のルーン (コルの狩りなど) はそのタグの MOD を普通の置き場 (高貴・カオス・エッセンス・骨の抽選と「付く MOD」) に混ぜる
 */
const EFFECTIVE = new WeakMap<StageItem, ItemBase>();
export function effectiveCls(item: StageItem): ItemBase { // E-10a ルーンの特殊 MOD は差していれば一般 MOD の置き場に入る
  // アイテムは書き換えないので 1 品 1 回だけ作る (1 回打つ間に枠・候補で何度も呼び、ルーンの効果を毎回 MOD の文から数えていた。シミュの見本作りの 1 割、run F11 ⑲)
  const had = EFFECTIVE.get(item);
  if (had) return had;
  const ids = stageRuneIds(item);
  const out = ids.length ? withRunes(item.cls, ids, runeEffectPct(item)) : item.cls;
  EFFECTIVE.set(item, out);
  return out;
}
/**
 * ソケットの効果の増加 % (2026-10-10 オーナー「データ確かめてから入れて」「固定値のものなんて存在しない」、Benton の動画)。
 *   - ルーンだけに効く: ルーンシーカーの呼び声の遺産 (ワンド、local_rune_effect_+% 75、stage-runes.json) と「ソケットのルーンの効果 #%」の MOD
 *   - ルーン・ソウルコア・アイドル全部に効く: 合金の「ソケットのオーグメントの効果 #%」の MOD
 * 100% 以上でセールの凱旋が +2 サフィ・アストリッドの創造性が +2 クラフト (切り捨て、engine の boostedPlus)。効き目の値も同じく伸ばす (scaledAugment)
 */
type RuneRow = { kind?: string; effects?: Array<{ stats: Array<{ id: string; value: number }> }> };
const runeRow = (en: string): RuneRow | undefined => (RUNE_STATS as Record<string, RuneRow>)[en];
function effectPcts(item: StageItem): { runes: number; augments: number } {
  let runes = 0, augments = 0;
  for (const m of allMods(item)) {
    const r = /^(\d+(?:\.\d+)?)% increased effect of Socketed (Augment Items|Runes)$/i.exec(m.textEn);
    if (r) { if (/Runes/i.test(r[2]!)) runes += Number(r[1]); else augments += Number(r[1]); }
  }
  for (const a of item.augments ?? []) for (const st of runeRow(a.en)?.effects?.flatMap((e) => e.stats) ?? []) if (st.id === "local_rune_effect_+%") runes += st.value;
  return { runes, augments };
}
/** ルーンに掛かる効果の増加 % (ルーンの効果 + オーグメントの効果) */
export function runeEffectPct(item: StageItem): number {
  const p = effectPcts(item);
  return p.runes + p.augments;
}
/** そのソケットの物に掛かる効果の増加 % (ルーンは両方、ソウルコア・アイドルはオーグメントの効果だけ) */
function augmentEffectPct(item: StageItem, a: StageAugment): number {
  const p = effectPcts(item);
  return p.augments + (runeRow(a.en)?.kind === "rune" ? p.runes : 0);
}
/**
 * 効果の増加を掛けた効き目 (stat の値と文面)。丸めは切り捨て (品質で MOD を伸ばす時と同じ、quality.ts の displayedValue。2026-10-18 から)。
 * 文面は stat の画面の値 (stat-scale の displayValue) を探して置き換える。効果の増加そのもの (local_rune_effect_+%) は伸ばさない
 */
export function scaledAugment(item: StageItem, a: StageAugment): StageAugment {
  const pct = augmentEffectPct(item, a);
  if (!(pct > 0)) return a;
  let textJa = a.textJa, textEn = a.textEn;
  const stats = a.stats.map((st) => {
    if (st.id === "local_rune_effect_+%") return st;
    const value = displayedValue(st.value, pct);
    const from = String(Math.abs(displayValue(st.id, st.value))), to = String(Math.abs(displayValue(st.id, value)));
    if (from !== to) {
      const re = new RegExp(`(?<![\\d.])${from.replace(".", "\\.")}(?![\\d.])`);
      textJa = textJa.replace(re, to);
      textEn = textEn.replace(re, to);
    }
    return { ...st, value };
  });
  return { ...a, stats, textJa, textEn };
}
/**
 * ベースの暗黙の「プレ / サフィ ±N 個」(local_maximum_prefixes_allowed_+ など。不在のアミュレットは -1 / -1、黄昏の指輪は +1 / -1)。
 * htcBaseLimits はその暗黙があるベースだけ 3 ± N で持つ
 */
function baseAllowedDelta(item: StageItem, side: StageSide): number {
  const l = htcBaseLimits()[item.base];
  return l ? (side === "prefix" ? l.prefixes : l.suffixes) - 3 : 0;
}
/**
 * 側の枠 (マジックは 1 / 1)。ベースの暗黙の増減はマジックにも効く
 * (2026-10-13 要望 19c7d2de: 不在のアミュレットに変成を打つとゲームでは MOD 無しのマジック。前はマジックを 1 / 1 で決め打ちして MOD が付いた)
 */
export function limitOf(item: StageItem, side: StageSide): number { // E-11e・E-24 枠の上限
  if (item.rarity === "magic") return Math.max(0, MAGIC_LIMIT + baseAllowedDelta(item, side));
  if (item.rarity === "normal") return 0;
  const lim = effectiveCls(item).limits ?? DEFAULT_LIMITS;
  return (side === "prefix" ? lim.prefixes : lim.suffixes) + extraAllowed(item, side);
}
/**
 * 侮蔑 (液化した感情) の「プレフィックス / サフィックス +1 個まで」が付いている間は、その側の枠が 1 つ増える
 * (2026-10-11 オーナーの参考動画 2 本: 付けるとサフィ 3 つになり、外してもサフィ 3 つは残る = 上限を超えた状態。その側は付け直せない)
 */
function extraAllowed(item: StageItem, side: StageSide): number {
  const id = side === "prefix" ? "AdditionalPrefixAllowed" : "AdditionalSuffixAllowed";
  return allMods(item).filter((m) => m.modId.endsWith(id)).length;
}
/** その側が上限を超えている (侮蔑を外した後の 3 つ目)。消してもそこへは付け直せない */
export const overLimit = (item: StageItem, side: StageSide): boolean => item.rarity === "rare" && listOf(item, side).length > limitOf(item, side);
export const listOf = (item: StageItem, side: StageSide): StageMod[] => (side === "prefix" ? item.prefixes : item.suffixes);
/**
 * その側に空きがあるか。limitFrom = 枠の上限を見る品 (E-30a: 1 つの手で消してから付ける時は打つ前の品。消えた MOD (ルーンの効果 % の合金・侮蔑) で
 * 上限が下がっても、その手は打つ前の上限で付け、超えた分は残る。カオス・骨・エッセンス・確率の表がみなここを通る)。
 * 上限は打つ前と今の大きい方: 同じ手の中でレアリティを上げた時 (変成・王者・アルケミー) は今の品の枠 (11-05 に打つ前だけで見て、変成が MOD 0 になっていた)
 */
export const room = (item: StageItem, side: StageSide, limitFrom: StageItem = item): boolean => listOf(item, side).length < Math.max(limitOf(item, side), limitOf(limitFrom, side));
export const allMods = (item: StageItem): StageMod[] => [...item.prefixes, ...item.suffixes];
/**
 * フラクチャーで選べない MOD: 未発現の枠と、冒涜で付いた MOD 全部 (発現した物。冒涜専用でも普通の MOD でも)。4 つの数には入る。
 * 2026-10-10 オーナーがゲームで実測: 4 MOD 中 1 つが発現した冒涜 MOD のレアに 24 回打って 1 回も選ばれない (1/4 なら 24 連続で外れる見込みは 0.1%)。
 * 要望・取引所 (冒涜専用の文面のフラクチャー品が無い) とも合う。CoE は発現済みも選ぶので違う
 */
export function unfracturable(_data: PatchData | null | undefined, _item: StageItem, m: StageMod): boolean { // E-41
  return !!(m.unrevealed || m.desecrated);
}
/** 固定 (フラクチャー) した MOD がある (E-40: 固定は 1 つの品に 1 つまで。オーナー 11-16「フラクチャーは今と同じ1つまで」) */
export const hasFractured = (item: StageItem): boolean => allMods(item).some((m) => m.fractured);
/** 固定 (フラクチャー) した MOD の数 */
export const fracturedCount = (item: StageItem): number => allMods(item).filter((m) => m.fractured).length;
/** 道具 (指名の手 force:…:f = エミュの MOD を付けるのフラクチャー・右クリック、シミュの木の始まり・完成形) で付けられる固定の数 (E-40 の道具の行、オーナー 12-18「最高6個まで」。オーブは hasFractured で 1 つまで) */
export const TOOL_FRACTURE_MAX = 6;
/** フラクチャーで次に固定されうる MOD (E-41: 未発現・冒涜・固定済みを除く) */
export const fractureCandidates = (data: PatchData | null | undefined, item: StageItem): StageMod[] => allMods(item).filter((m) => !m.fractured && !unfracturable(data, item, m));

/**
 * 品質を持つ品か (E-18e)。石板は品質が無い = 品質の上限 0・品質を手で決める手も打てない。画面は品質の帯をこれで出し分ける
 * (poe2db 12-25 の石板の頁に品質の行が無く、品質を上げるカレンシーの説明文 (currency-hover-ja) にも石板が無い)
 */
// ウェイストーンも無い扱い (E-18g、仮): poe2db の段の頁は max_quality 20 だが、1.0 にウェイストーンの品質を上げるカレンシーが無い (hover-ja の地図職人のチセルは PoE1 の行)
export const hasQuality = (item: StageItem): boolean => !inGroup(item.cls.category, "tablet") && !inGroup(item.cls.category, "waystone");
/**
 * 指輪・アミュレットの品質の上限 (POE2Tube 要望 ㉔-3、2026-10-02): ベースの最大品質 + MOD の「品質の最大値 +N%」
 * (ブリーチのエッセンス Perfect Essence of the Breach = "+20% to Maximum Quality"、ゲームの説明文「宝飾品に付く: 品質の最大値 +20%」)
 */
export function maxQualityOf(item: StageItem): number {
  if (!hasQuality(item)) return 0;
  let add = 0;
  for (const m of allMods(item)) {
    const r = /^\+?(\d+)% to Maximum Quality$/i.exec(m.textEn);
    if (r) add += Number(r[1]);
  }
  return maxQualityForBase(item.base) + add;
}
export const without = (item: StageItem, mod: StageMod): StageItem =>
  ({ ...item, prefixes: item.prefixes.filter((m) => m !== mod), suffixes: item.suffixes.filter((m) => m !== mod) });
export const withMod = (item: StageItem, mod: StageMod): StageItem =>
  (mod.side === "prefix" ? { ...item, prefixes: [...item.prefixes, mod] } : { ...item, suffixes: [...item.suffixes, mod] });
/** mod を next に差し替える (並びはそのまま) */
export const replaced = (item: StageItem, mod: StageMod, next: StageMod): StageItem =>
  ({ ...item, prefixes: item.prefixes.map((m) => (m === mod ? next : m)), suffixes: item.suffixes.map((m) => (m === mod ? next : m)) });

export const skip = (item: StageItem, reason: string): StageApply => ({ applied: false, reason, item, added: [], removed: [] }); // E-23・E-97 不成立はカレンシーが減らず理由を日英で
/** 当たり所で弾かれた (打つ前には分からない)。棚の判定では打てる扱い ([[feedback-game-rules-as-written]]) */
export const skipRandom = (item: StageItem, reason: string): StageApply => ({ ...skip(item, reason), random: true });
/**
 * 付いている MOD の系統 (except は除く。発現の時の未発現の枠など)。どの付け方で足す時もこれと familyBlocked で見る
 * (E-11 の基本動作、付け方に例外なし。2026-11-02 オーナー「ファミリーで被るはないな」)。未発現の枠は系統 "unrevealed" で何ともぶつからない
 */
export function takenFamilies(data: PatchData, item: StageItem, except?: StageMod): Set<string> {
  return new Set(allMods(item).filter((m) => m !== except).flatMap((m) => {
    const md = data.mods.get(m.modId);
    return md ? occupiedKeysOf(md) : [m.family];
  }));
}

const decimalsOf = (n: number): number => { const t = String(n); return t.includes(".") ? t.split(".")[1]!.length : 0; };
/**
 * 数値を 1 つ転がす (範囲の両端を含む)。小数の範囲は、範囲の数字の桁の刻み (0.1-0.2 なら 0.1 / 0.2 の 2 通り、0.75-1 なら 0.01 刻み)。
 * 前は小数なら一律 0.01 刻みで、冒涜の回避ロールの距離 (生の値 1〜2 = 0.1 / 0.2 m) に「+0.13 メートル」のような出ない値が出ていた
 * (2026-10-06 POE2Tube 要望 ㉝ の 10)。stats を持つ段はデータの整数のまま転がすのでここは通らない
 */
function rollValue(min: number, max: number, rng: () => number): number { // E-14 値は stat の値で持つ (固定値は無い)
  const lo = Math.min(min, max), hi = Math.max(min, max);
  if (Number.isInteger(lo) && Number.isInteger(hi)) return lo + Math.floor(rng() * (hi - lo + 1));
  const p = 10 ** Math.max(decimalsOf(lo), decimalsOf(hi));
  const a = Math.round(lo * p), b = Math.round(hi * p);
  return (a + Math.floor(rng() * (b - a + 1))) / p;
}
/**
 * 文面の # に数値を順に入れる (英語・日本語どちらも)。signs は英語の文面の各 # の前の符号 (「+# to Evasion Rating」の +)。
 * 日本語の文面は「回避力 #」のように符号を持たないので、ゲームの表示 (回避力 +151) に合わせて英語の符号を引き継ぐ
 */
function fillValues(text: string, values: readonly number[], signs: readonly string[] = []): string {
  let i = 0;
  return text.replace(/([+-]?)#/g, (_m, pre: string) => {
    const k = i++;
    const v = values[k];
    if (v == null) return `${pre}#`;
    const sign = pre || (signs[k] === "+" && v >= 0 ? "+" : "");
    return `${sign}${v}`;
  });
}
const signsOf = (text: string): string[] => [...text.matchAll(/([+-]?)#/g)].map((m) => m[1] ?? "");
/**
 * 英語文に値を入れる。元文は「#」の物のほか、最下段の数値や「(a-b)」で書かれた物 (約 470 個、例 "Loads an additional bolt")、
 * 一部だけ潰れた物 ("Adds 1 to # Cold damage" — 最小側の範囲が 1-1) がある。
 * 「#」・数値・「(a-b)」を合わせた並びが値の数と同じなら順に差し替える。合わなければ「#」だけ埋める。
 */
const RANGE = /#|\(-?\d+(?:\.\d+)?--?\d+(?:\.\d+)?\)/g;
const SLOT = /#|\(-?\d+(?:\.\d+)?--?\d+(?:\.\d+)?\)|\d+(?:\.\d+)?/g;
/**
 * 英語の「reduced」「less」の文も日本語 (NEGATIVE_WORDS) と同じく数字を正で出す (ゲームの表示は「24% reduced Flask Charges used」)。
 * 2026-10-28 engine.md ⑦8: 「-24% reduced」と二重に負になっていた (81 MOD、セプターも)
 */
export const NEGATIVE_WORDS_EN = /\b(reduced|less)\b/;
function fillEn(text: string, values: readonly number[]): string {
  if (NEGATIVE_WORDS_EN.test(text)) values = values.map((v) => Math.abs(v));
  // 「(41-59)% … in the last 8 seconds」のように固定の数値が混ざる物は、範囲と「#」だけで数が合えばそこを埋める
  const re = [RANGE, SLOT].find((r) => (text.match(r) ?? []).length === values.length);
  if (!re) return fillValues(text, values);
  let i = 0;
  return text.replace(re, () => String(values[i++]));
}

/**
 * カタリストの品質で伸びた後の数値と文 (POE2Tube 要望 ㉔-4、2026-10-02)。伸びない時は null。
 * 決まりは計算機の quality.ts と同じ (オーナーの実物で検算済み): 指輪・アミュレットだけ、品質の種類 (qualityTag) のタグを
 * MOD 自身が持っていれば 素の値 × (1 + 品質) を切り捨て (2026-10-18)。防具・武器の MOD は品質で数値が動かない。
 * タグは MOD に持たせた物 (無い古い物は data から引く)
 */
/**
 * ルーンで付く「明示 ○○ MOD の強さが N% 増加する」(破壊のルーン、stat heist_enchantment_<種類>_mod_effect_+% / local_explicit_elemental_damage_mod_effect_+%) が
 * その MOD に掛ける % (2026-10-21 J11 オーナー「書いてある効果どおりエンジンで掛ける」)。「明示 ○○ MOD」= その種類のタグを持つ明示 MOD
 * (critical・speed・chaos・physical・fire・cold・lightning・mana・elemental_damage)。自分自身 (強さの MOD) には掛けない
 */
const MAGNITUDE_TAG = /^(?:heist_enchantment_([a-z]+)_mod_effect|local_explicit_(elemental_damage)_mod_effect)_\+%$/;
/** stat が「明示 ○○ MOD の強さ」ならその種類のタグ (fire・speed・elemental_damage・resistance …)、違えば null */
export function magnitudeTagOf(stat: string | undefined): string | null {
  const hit = stat ? MAGNITUDE_TAG.exec(stat) : null;
  return hit ? hit[1] ?? hit[2] ?? null : null;
}
/**
 * MOD の段 (tierIndex) が「明示 ○○ MOD の強さ」ならその種類のタグ。段に stats の無い MOD (エッセンス・合金) はクライアントの表 (filledStatsOf) で見る。
 * 合金 Sovereign Alloy「#% increased Explicit Resistance Modifier magnitudes」(アミュレット・ベルト・指輪) = heist_enchantment_resistance_mod_effect_+% → resistance。
 * エミュの品の MOD (makeStageMod が stats を埋める) と貼り付けの読み取り (MOD の表のまま) が同じ物を引くための 1 本 (11-28、E-15a)
 */
export function magnitudeTagOfMod(mod: { id: string; tiers: readonly unknown[] }, tierIndex = 0): string | null {
  const own = (mod.tiers[tierIndex] as { stats?: string[] } | undefined)?.stats ?? [];
  return magnitudeTagOf((own.length ? own : filledStatsOf(mod.id, tierIndex)?.stats ?? [])[0]);
}
export function magnitudePct(item: StageItem, m: StageMod, data?: PatchData): number {
  const tags = data?.mods.get(m.modId)?.tags ?? m.tags ?? [];
  let pct = 0;
  for (const x of allMods(item)) {
    // 自分自身は数えない。幅の表示 (mod-range) は値を替えた写しで聞くので、同じ物かでなく id と側で見る (要望 8f450f4a、30(32-39))
    if (x === m || (x.modId === m.modId && x.side === m.side) || x.unrevealed || !x.values.length) continue;
    const mod = data?.mods.get(x.modId);
    const tag = x.stats?.length ? magnitudeTagOf(x.stats[0]) : mod ? magnitudeTagOfMod(mod, x.tierIndex) : null;
    if (tag && tags.includes(tag)) pct += x.values[0] ?? 0;
  }
  return pct;
}
export function boostedMod(item: StageItem, m: StageMod, data?: PatchData): { values: number[]; textJa: string; textEn: string } | null {
  if (!m.values.length) return null;
  const pct = qualityPctOf(item, m, data) + sideEffectPct(item, m.side) + magnitudePct(item, m, data);
  if (!(pct > 0)) return null;
  // 小数の値は 2 桁に丸める (6.45 × 1.2 = 7.739999… のような誤差を values に入れない。文と同じ丸め)。整数は displayedValue が四捨五入済み
  const values = m.values.map((v) => { const b = displayedValue(v, pct); return Number.isInteger(v) ? b : Math.round(b * 100) / 100; });
  if (values.every((v, i) => v === m.values[i])) return null;
  return { values, ...retext(m, values, data) };
}

/**
 * ベースの品質とは別にカタリストの品質を持てるベース (グラスピングメイル。暗黙「Catalysts can be applied to this item」=
 * item_can_have_catalyst_quality_in_addition_to_base_quality、2026-10-16 要望 a286ced8)。クライアントの暗黙の stat で見る
 */
export const hasExtraCatalyst = (base: string): boolean =>
  implicitStatsOf(base).some((l) => l.stats.some(([id]) => id === "item_can_have_catalyst_quality_in_addition_to_base_quality"));
/** カタリストの品質 (種類と %)。指輪・アミュレット・ジュエルは品質そのもの (種類が付くのはそこだけ)、上のベースは別の欄 (catalystQuality) */
export function catalystOf(item: StageItem): { tag: string | null; pct: number } {
  if (hasExtraCatalyst(item.base)) return { tag: item.qualityTag ?? null, pct: item.catalystQuality ?? 0 };
  return { tag: item.qualityTag ?? null, pct: item.quality };
}
/**
 * その種類 (tag) のカタリストをこの品に打つ時の品質 (打つ処理の catalyst と同じ数): now = 今の % (違う種類が入っていれば 0 から、「Replaces other quality types」)、
 * max = 入る上限 (maxQualityOf)、full = その種類でもう上限。「この品にこのカタリストで何 % まで入るか」はここ 1 本 (11-07、木の n % の箱・最大まで打つ手も同じ物)
 */
/** カタリストの品質が効く品か (指輪・アミュレット・ジュエル、暗黙でカタリストを許すベース = グラスピングメイル。catalystBoosts の頭と同じ、E-71) */
export const catalystQualityApplies = (item: StageItem): boolean => hasExtraCatalyst(item.base) || inAny(item.cls.category, ["ringAmulet", "jewel"]);
/** カタリストの品質があるか (種類と 1% 以上。触媒の高貴のお告げに要る、E-32)。打てるかの判定 (judge の hasCatalystQuality) とお告げの一言が同じ物 */
export const hasCatalystQuality = (item: StageItem): boolean => { const c = catalystOf(item); return !!c.tag && c.pct > 0; };
/** 両側の空きの数 (スパムの道の偉大な高貴・お告げの一言「1 つしか付かない」が同じ物) */
export const openSlots = (item: StageItem): number => SIDES.reduce((n, s) => n + Math.max(0, limitOf(item, s) - listOf(item, s).length), 0);
/** 神のオーブで値が変わる MOD (固定・未発現でなく、値の幅がある物、E-39)。打つ処理 (parts の reroll) と光らせる所 (use-preview) が同じ物 */
export const rerollableMods = (item: StageItem): StageMod[] => allMods(item).filter((m) => !m.fractured && !m.unrevealed && m.ranges.length);
/** 次の骨が置き換える紋章 (固定されていない物)。骨の側と段の下限 (E-61・E-65)・ネクロマンシーが効かない (E-67) が同じ物 */
export const liveAbyssMarkOf = (item: StageItem): StageMod | undefined => allMods(item).find((m) => m.abyssMark && !m.fractured);
/** 紋章が付いているか (固定も数える)。深淵のエッセンスを打てるか (noAbyssMark、E-52) の問い。骨が置き換えるかは liveAbyssMarkOf */
export const hasAbyssMark = (item: StageItem): boolean => allMods(item).some((m) => m.abyssMark);
export function catalystRoom(item: StageItem, tag: string): { now: number; max: number; full: boolean } {
  const max = maxQualityOf(item);
  const same = item.qualityTag === tag;
  const now = same ? catalystOf(item).pct : 0;
  return { now, max, full: same && now >= max };
}
/**
 * その MOD がカタリストの種類 tag で伸びるか。指輪・アミュレットは MOD 自身の tags、ジュエルと上のベースは中身のタグ (displayTags)。
 * 上のベースの MOD の tags は出る場所の札 (ring など) なので中身のタグで見る。どの MOD にも乗るか (指輪の MOD だけか) は確かめていない (仮)
 */
export function catalystBoosts(item: StageItem, m: { modId: string; tags?: readonly string[] }, tag: string, data?: PatchData): boolean {
  const modCls = m.modId.split("/")[0] ?? "";
  const extra = hasExtraCatalyst(item.base);
  // カタリストの品質が乗るのは指輪・アミュレット (普通のカタリスト) とジュエル (精製されたカタリスト) の MOD。MOD の id の頭が部位 (2026-10-13 総点検)
  if (!extra && !inAny(modCls, ["ringAmulet", "jewel"])) return false;
  // ジュエルの MOD の tags は出る場所の札 (strjewel など) なので、中身のタグ (displayTags = implicit_tags と poe2db の Crafting Tag) で見る (2026-10-12)
  const tags = extra || inGroup(modCls, "jewel") ? data?.mods.get(m.modId)?.displayTags ?? [] : m.tags ?? data?.mods.get(m.modId)?.tags ?? [];
  return tags.includes(tag);
}
/** カタリストの品質で伸びる % (品質の種類のタグを MOD が持つ時だけ) */
function qualityPctOf(item: StageItem, m: StageMod, data?: PatchData): number {
  const { tag, pct } = catalystOf(item);
  if (!tag || !(pct > 0)) return 0;
  return catalystBoosts(item, m, tag, data) ? pct : 0;
}
/**
 * 獰猛 (液化した感情) の「サフィックス / プレフィックスの効果が N% 増加する」がその側の MOD に掛ける % (2026-10-11 オーナーの参考動画 2 本の仕上げの手)。
 * 獰猛は反対側に付くので自分は伸ばさない。丸めは品質と同じ切り捨て (2026-10-18。獰猛は確かめていない)
 */
export function sideEffectPct(item: StageItem, side: StageSide): number {
  const id = side === "prefix" ? "PrefixEffect" : "SuffixEffect";
  return allMods(item).filter((m) => m.side !== side && m.modId.endsWith(id)).reduce((a, m) => a + (m.values[0] ?? 0), 0);
}

/**
 * MOD の数値を values に変えた時の文 (聖別・カタリストの品質で共通)。
 * データにその MOD があれば、作った時と同じ道 (withValues: 英語の雛形の「#」の位置と日本語の雛形) で文を作り直す = 「#」の位置だけ変わる。
 * 無い時 (テストの作り物など) は値の並び順で同じ数字を順に差し替える (text-nums.ts の swapNums)。
 * 「同じ数字をすべて置換」はしない: Rings/LightRadiusAndManaRegeneration「5% increased Light Radius / #% Mana Regen」で固定の 5 まで変わる
 */
export function retext(m: StageMod, values: readonly number[], data?: PatchData): { textJa: string; textEn: string } {
  const mod = data?.mods.get(m.modId);
  if (mod && mod.tiers[m.tierIndex]) {
    const re = withValues(m, mod, () => 0, values);
    return { textJa: re.textJa, textEn: re.textEn };
  }
  return { textJa: swapNums(m.textJa, m.values, values), textEn: swapNums(m.textEn, m.values, values) };
}

/** MOD の段を 1 つ確定させて表示に要る物を埋める */
export function makeStageMod(mod: Mod, side: StageSide, tierIndex: number, rng: () => number): StageMod { // E-92 MOD の文はエンジンが作る
  const tier = mod.tiers[tierIndex]!;
  return withValues({
    modId: mod.id,
    family: mod.family,
    side,
    tierIndex,
    tierName: `T${mod.tiers.length - tierIndex}`,
    affix: String(tier.name ?? ""),
    modLevel: tier.ilvl,
    values: [],
    ranges: [],
    textJa: "",
    textEn: "",
    ...(mod.rune ? { rune: mod.rune } : {}),
  }, mod, rng);
}
/** 説明文のまま入っている MOD の、付いた 1 つの英語文 (系統 → 文)。日本語は mod-text-ja の同じ文から */
const ONE_OF_TEXT: Record<string, string> = {
  PercentageStrength: "#% increased Strength",
  PercentageDexterity: "#% increased Dexterity",
  PercentageIntelligence: "#% increased Intelligence",
  // 無限のエッセンス (レッサー / 普通 / グレーター) も同じく「筋力、器用さまたは知性」の説明文 (2026-10-09)
  Strength: "+# to Strength",
  Dexterity: "+# to Dexterity",
  Intelligence: "+# to Intelligence",
};
const ONE_OF_SOURCE = new Set(["#% increased Strength, Dexterity or Intelligence", "+# to Strength, Dexterity or Intelligence"]);
/** 説明文のまま (「筋力、器用さまたは知性」) の MOD を、付いた 1 つの文の MOD にする。一覧で 3 行が同じ文に見えないように */
export const oneOfMod = (mod: Mod): Mod => (ONE_OF_TEXT[mod.family] && ONE_OF_SOURCE.has(mod.text ?? "") ? { ...mod, text: ONE_OF_TEXT[mod.family]! } : mod);
/** 付いた 1 つの文の日本語。表の鍵は「# to Intelligence」で「+# to Intelligence」の字そのままでは引けないので、ほかの MOD と同じ引き方 (jaOfModLine) で引く (スイッチ infiniteOneText、閉じている間は前の字そのまま引き = 筋力・知性は説明文に落ちる) */
const jaOfText = (en: string): string | undefined => (jaOfModLine(en) ?? undefined);
/**
 * 段はそのままで数値だけ転がし直す (神のオーブ)。段の範囲はデータから引き直す。
 * データの値の単位 → 画面の単位 (リーチ・クリティカル率は 1 万分率 645 → 6.45%、再生は毎分 60 → 毎秒 1) の決まりは
 * services/mods/stat-scale.ts に 1 つ (2026-10-03 にここから移した)。転がすのはデータの整数のまま (ゲームと同じ刻み) で、
 * 表示と values / ranges は画面の単位にする。stats を持たない段 (同梱の冒涜・エッセンス) の ranges は元から画面の単位
 * fixed: 数値を指名する (画面の単位、要望 ⑱ の pick.values / start.mods[].values)。無ければ転がす
 */
export function withValues(m: StageMod, mod: Mod, rng: () => number, fixed?: readonly number[]): StageMod {
  const tier = mod.tiers[m.tierIndex]!;
  const raw = (tier.ranges ?? []).map((r) => [Number(r[0]), Number(r[1])]);
  // stats は型に無いがデータには入っている (patch の段の stat の id)。stats の数が合う段だけ換算する (tierDisplayRanges と同じ決まり)
  const stats = (tier as { stats?: readonly string[] }).stats;
  const statOf = (i: number): string | undefined => (stats && stats.length === raw.length ? stats[i] : undefined);
  const values = raw.map(([a, b], i) => (fixed?.[i] != null ? fixed[i]! : displayValue(statOf(i), rollValue(a!, b!, rng))));
  const ranges = tierDisplayRanges(tier as TierLike);
  // 無限のパーフェクトエッセンスは 3 つの MOD とも文が説明文のまま (「筋力、器用さまたは知性」)。付いた 1 つの文にする (要望 ㉕-4)
  const one = ONE_OF_TEXT[mod.family];
  const en = one && ONE_OF_SOURCE.has(mod.text ?? "") ? one : mod.text ?? mod.id;
  const ja = one && en === one ? jaOfText(one) ?? jaOfModAlways(mod) : jaOfModAlways(mod);
  const textEn = fillEn(en, values);
  return { ...m, values, ranges, textJa: fillJa(ja, textEn, values, signsOf(en)), textEn, ...(stats?.length ? { stats: [...stats] } : filledStatsOf(mod.id, m.tierIndex) ? { stats: [...filledStatsOf(mod.id, m.tierIndex)!.stats] } : {}), ...(mod.tags?.length ? { tags: [...mod.tags] } : {}) };
}
/**
 * 日本語文に値を入れる。値の範囲の無い MOD (固定の「+1 to Level of all Minion Skills」、2 行目が固定の物) は日本語だけ「#」なので、
 * 値を入れた英語文の数値を順に使う (日本語に字で書いてある数値「最大ライフ 100 ごと」は除いて数を合わせる)
 */
/**
 * 「減少する」「低下する」の文は、ゲームの表示と同じく数字を正で出す (データの値は負: 要求能力値 -15 → 「要求能力値が15%減少する」)。
 * 2026-09-30 (要望 ㉑ の確認で見つけた): 「要求能力値が-15%減少する」と二重に負になっていた
 */
export const NEGATIVE_WORDS = /減少|低下/;
function fillJa(ja: string, en: string, values: readonly number[], signs: readonly string[]): string {
  if (NEGATIVE_WORDS.test(ja)) values = values.map((v) => Math.abs(v));
  const holes = (ja.match(/#/g) ?? []).length;
  if (holes <= values.length) return fillValues(ja, values, signs);
  let nums = [...en.matchAll(/([+-]?)(\d+(?:\.\d+)?)/g)];
  if (nums.length > holes) nums = nums.filter((n) => !ja.includes(n[2]!));
  if (nums.length !== holes) return fillValues(ja, values, signs);
  return fillValues(ja, nums.map((n) => Number(`${n[1] === "-" ? "-" : ""}${n[2]}`)), nums.map((n) => n[1] ?? ""));
}

// 候補・重みの抽選・足す / 消すは stage-draw.ts (呼ぶ側はここから読む)
export { addForced, addOne, candidates, pickWeighted, removeForced, removeOne, type Candidate, type Force, type Forced, type PoolOpts } from "./stage-draw";
