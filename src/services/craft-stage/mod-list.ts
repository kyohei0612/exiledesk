/**
 * mod-list.ts — クラフトステージの「このベースに付く MOD」一覧の中身 (2026-09-29)
 *
 * オーナー「そのベースに付く MOD 全て、アイテムレベルは無視して、重み付きで。DB (poe2db) にならって。
 * ただ DB は海外向けで見づらいので、UI はシンプルに色や形にこだわって」。
 * 中身は計算機のエンジンの行 (item.cls.pools) そのまま = クラフトステージの抽選と同じ。
 *   - 種類: 普通 / エッセンス / 冒涜 / 異界 (変質した鎖骨)
 *   - 1 行 = 1 系統の MOD。重みは全段の合計、出やすさは同じ種類・同じ側の合計に対する割合
 */
import { weightedMod } from "./stage-tuning";
import { inGroup } from "../mods/item-classes";
import { ESSENCE_KIND, essenceKindOf } from "../mods/essence-kind";
import type { Mod, PatchData } from "../../vendor/poe2htc/engine/types";
import { fillModText, jaOfMod } from "../htc/mod-text";
import type { StageItem, StageSide } from "./types";
import { allMods, effectiveCls, oneOfMod, stageRuneIds, takenFamilies } from "./stage-core";
import { RUNES } from "./stage-runes";
import { RUNE_BY_ID } from "../../vendor/poe2htc/engine/runes";
import { TAG_STYLE } from "../mods/tag-ja";
import { familyBlocked, familyKeysOf, fillShares, tierWeight } from "../mods/mod-rules";
import { tierDisplayRanges } from "../mods/stat-scale";
import { tr } from "../../i18n/lang";
import { jewelEmotionsOf } from "../htc/patch";
import { jaTypeName } from "../../i18n/item-names-ja";
import { tierRankLabel } from "./tier-rank";
import { anyEleMod } from "./any-ele";
import { sameModId } from "./mod-swap";
import { bloodModIdsFor } from "./blood-mods";
import { flag } from "../../web/release-flags";

/** エッセンスはパーフェクト (合金も) とそれ以外を分ける (使い道が違う、[[essence-kind.ts]]) */
export type ModGroup = "normal" | "rune" | "essence" | "perfect_essence" | "desecrated" | "otherworldly" | "special" | "blood";
/** エッセンスの節 (エッセンス + パーフェクトエッセンス = 付け方はエッセンスの手) */
export const isEssenceGroup = (g: ModGroup): boolean => g === "essence" || g === "perfect_essence";
/**
 * special = 創生の樹・ハンドラップ専用の MOD (ベースの special の置き場、重み 0)。カレンシーでは付かないが MOD としてはあるので、手で付ける分だけ出す
 * (2026-10-09 オーナー「創生の樹産の奴がクラフトでは付かないけど MOD としては存在する。カレンシーで出ちゃだめだけど、手動で付ける分はいる。分かりやすいように置いといて」)
 */
const GROUP_JA: Record<ModGroup, string> = {
  // 英語の画面に切り替えた時も変わるように getter (2026-10-10 英語版)
  // 一般 / 冒涜専用 (2026-10-21 オーナー「普通の奴は一般 MOD で統一、冒涜 MOD は冒涜専用」。② の札と同じ言い方) // E-95
  get normal() { return tr("一般", "Regular"); },
  get rune() { return tr("ルーンの特殊 MOD (重みは Craft of Exile の実測)", "Rune special mods (weights measured by Craft of Exile)"); },
  get essence() { return tr(ESSENCE_KIND.essence.label, "Essence"); },
  get perfect_essence() { return tr(ESSENCE_KIND.perfect_essence.label, "Essence"); },
  get desecrated() { return tr("冒涜専用", "Desecrated-only"); },
  get otherworldly() { return tr("異界 (変質した鎖骨)", "Otherworldly (Altered Collarbone)"); },
  get special() { return tr("創生の樹など (カレンシーでは付かない)", "Genesis Tree etc. (not from currency)"); },
  // 血の小瓶の専用 MOD (blood-mods.ts、一般の置き場に無い。12-14 オーナー「MOD 一覧で表示させてなくね？」)
  // スイッチ modTabStone の下は短い名前 (重みの断りは節の見出しの青の札 U-18 へ。オーナー 12-15「ブラッドMOD（血の小瓶で付与）だけでいいよ」)
  get blood() { return flag("modTabStone") ? tr("ブラッド MOD (血の小瓶で付与)", "Blood mods (from Bloodvials)") : tr("ブラッド MOD (血の小瓶のリフォージだけ・重みは仮)", "Blood mods (Bloodvial reforge only; weights provisional)"); },
};

/** 種類の見出し。ジュエルの「エッセンス」の置き場は液化した感情の MOD なので「デリリウム」(2026-10-11 オーナー「デリリウムに変えて」) */
export const groupLabelOf = (g: ModGroup, item: StageItem | null | undefined): string =>
  (g === "essence" || g === "perfect_essence") && !!item && inGroup(item.cls.category, "jewel") ? tr("デリリウム", "Delirium") : GROUP_JA[g];

/**
 * modId = その段の MOD (同じ系統をまとめた行では段ごとに違う、2026-10-05)。tier = rank の数 (T2 → 2、その段の MOD の中で数える)。
 * essence = エッセンス・完全エッセンス (合金も) の行の段で、その段を付けるアイテムの名前 (英語はゲームの名前、日本語は items-ja。段の MOD レベルは ilvl。2026-10-24 オーナー)
 */
export interface ListTier {
  rank: string; tier: number; name: string; ilvl: number; weight: number; text: string; modId?: string; essence?: { en: string; ja: string };
  /** 束ねた行の段で、その段の MOD が今付かない訳 (行の blockedBy と同じ値。weight は生のまま、M-43a) */
  blockedBy?: "family" | "tag";
}

/**
 * エッセンスの段の名前 (vendor の tiers[].name) → 付けるアイテムの名前。vendor の名前とゲームの名前がずれる物は直す:
 * コラプトのエッセンスは「Perfect」が付かない (Perfect Essence of Hysteria → Essence of Hysteria)、合金はアポストロフィ (The Runebinders Alloy → The Runebinder's Alloy)
 */
function essenceItemOf(tierName: string): { en: string; ja: string } | null {
  for (const en of [tierName, tierName.replace(/^Perfect /, ""), tierName.replace(/s Alloy$/, "'s Alloy")]) {
    const ja = jaTypeName(en);
    if (ja !== en) return { en, ja };
  }
  return null;
}
export interface ListRow {
  id: string;
  /** 系統 (URL の mod= で id の代わりに使える) */
  family: string;
  /** 文面 (数値は #) */
  template: string;
  side: StageSide;
  group: ModGroup;
  /** 一番上の段の数値で埋めた文面 */
  text: string;
  tags: string[];
  tiers: ListTier[];
  /** 全段の重みの合計 */
  weight: number;
  /** 今付く段だけの重みの和 (M-43a。付かない行は 0、束ねていない付く行は weight と同じ。束ねた行の段の % = share × 段の重み / これ) */
  liveWeight: number;
  /** 一番上の段の MOD レベル */
  topLevel: number;
  /** 同じ種類・同じ側の重みの合計に対する割合 (0〜1)。重みが 0 の種類 (エッセンス) は 0 */
  share: number;
  /** 今のアイテムに付いている / 同じ系統が付いていて付かない */
  on: boolean;
  blocked: boolean;
  /** 付かない訳 (blocked の時だけ): family = 同じ系統が付いている (E-11a)、tag = 付いている MOD が足すタグで止まる (E-11i) */
  blockedBy?: "family" | "tag";
  /** ルーンの特殊 MOD: どのルーンの物か (日本語名) と、今差しているか */
  runeJa?: string;
  socketed?: boolean;
}

/**
 * 特殊 MOD のルーンの色 (アイコンのメインカラー、2026-10-05 オーナー「カトラは紫でコルは緑、アイコンのメインカラーに」)。
 * tab = 節の見出し・切り替え、bar = 出やすさの帯、badge = 狙う MOD の左の札。日本語名で引く
 */
const RUNE_TONE_EN: Record<string, { tab: string; bar: string; badge: string }> = {
  "Kolr's Hunt": { tab: "bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-400/60", bar: "bg-emerald-500/15", badge: "border-emerald-400/60 text-emerald-200" },
  "Katla's Gloom": { tab: "bg-purple-500/20 text-purple-100 ring-1 ring-purple-400/60", bar: "bg-purple-500/15", badge: "border-purple-400/60 text-purple-200" },
  "Thrud's Might": { tab: "bg-orange-500/20 text-orange-100 ring-1 ring-orange-400/60", bar: "bg-orange-500/15", badge: "border-orange-400/60 text-orange-200" },
  "Medved's Tending": { tab: "bg-slate-300/20 text-slate-100 ring-1 ring-slate-300/60", bar: "bg-slate-300/15", badge: "border-slate-300/60 text-slate-100" },
  "Uhtred's Sidereus": { tab: "bg-violet-400/20 text-violet-100 ring-1 ring-violet-300/60", bar: "bg-violet-400/15", badge: "border-violet-300/60 text-violet-200" },
  "Vorana's Carnage": { tab: "bg-red-500/20 text-red-100 ring-1 ring-red-400/60", bar: "bg-red-500/15", badge: "border-red-400/60 text-red-200" },
};
const RUNE_TONE = new Map(Object.entries(RUNE_TONE_EN).map(([en, t]) => [RUNES[en]?.ja ?? en, t]));
export const runeToneOf = (ja: string | null | undefined): { tab: string; bar: string; badge: string } | null => (ja ? RUNE_TONE.get(ja) ?? null : null);

/** 特殊 MOD のルーンの英語名 (日本語名から。クライアントの英語の原文、stage-runes の表の鍵) */
export const runeEnOf = (ja: string): string => Object.keys(RUNES).find((en) => RUNES[en]?.ja === ja) ?? ja;
/** 特殊 MOD のルーンの日本語名 (エンジンの id → ステージの表。名前の ’ は ' に) */
export function runeJaOf(id: string): string {
  const en = RUNE_BY_ID.get(id)?.name.replace(/’/g, "'") ?? id;
  return RUNES[en]?.ja ?? en;
}

/**
 * 「このベースに付く MOD」(2026-10-04 オーナー「差したら見えるとかじゃなくて、MOD は全て最初から見える状態がいい、異界とかも含め全部」)。
 * 普通 / エッセンス / 冒涜 / 異界 (このベースに有る物全部) に加えて、このベースに差せる特殊 MOD のルーンの MOD を全部
 * 「ルーンの特殊 MOD」に出す。差していないルーンの行は runeJa (「○○を差すと」) 付きで、出やすさはそのルーンを差した時の割合
 */
/** 行の段 → その段の MOD とエンジンの段の番号 (同じ系統をまとめた行は段ごとに MOD が違う。見つからなければ idx -1) */
export function tierIdOf(data: PatchData | null | undefined, r: ListRow, t: ListTier): { modId: string; idx: number } {
  const modId = t.modId ?? r.id;
  return { modId, idx: data?.mods.get(modId)?.tiers.findIndex((x) => x.name === t.name && x.ilvl === t.ilvl) ?? -1 };
}

/** 行の段のうち、その MOD (modId) の段だけ (同じ系統をまとめた行は段ごとに MOD が違う。麻痺のスタッフの「全てのスペル」と「全ての雷スペル」など)。
 * 行のまとめ方は変えない。11-20 デイリーの段そろえ (daily-gen.ts の floorTierOf) の頼み */
export const tiersOfMod = (r: ListRow, modId: string): ListTier[] => r.tiers.filter((t) => (t.modId ?? r.id) === modId);
/** データにその MOD があるか */
export const modKnown = (data: PatchData, modId: string): boolean => data.mods.has(modId);
/** その MOD の行 (束ねた行は段ごとに modId が違うので、行の id か段の modId で引く) */
export const rowOfModId = (rows: readonly ListRow[], modId: string): ListRow | undefined =>
  rows.find((x) => sameModId(x.id, modId) || x.tiers.some((t) => t.modId !== undefined && sameModId(t.modId, modId)));
/** 白の品にその行が自然に付く割合 = 行の重み ÷ 同じ側の一般 MOD (group normal) の重みの合計 (合計 0 は 1 で割る) */
export function sideShareOf(rows: readonly ListRow[], r: ListRow): number {
  const total = rows.filter((x) => x.group === "normal" && x.side === r.side).reduce((n, x) => n + x.weight, 0) || 1;
  return r.weight / total;
}

/** withoutAnyEle = 品に付いている一般の火・冷気・雷耐性 (aim-odds の anyEleMod) を付いていない物として数える (「いずれかの元素耐性」の行の出やすさ = 置いた後も変わらない数、E-80) */
/** blood = その部位のブラッド MOD (blood-mods.ts) の行も足す (一般の置き場に無いので 0%。エミュの MOD 一覧だけが頼む、12-14) */
export interface ModListOpts { withoutAnyEle?: boolean; blood?: boolean }

export function modListFor(data: PatchData, item: StageItem, o: ModListOpts = {}): ListRow[] { // E-10 MOD を並べる口
  if (o.withoutAnyEle) item = { ...item, prefixes: item.prefixes.filter((m) => !anyEleMod(data, m.modId)), suffixes: item.suffixes.filter((m) => !anyEleMod(data, m.modId)) };
  // 普通の置き場は差した特殊 MOD のルーンの MOD 込み (要望 ㉙)。出やすさは普通と一緒に引くので一緒に割る
  const eff = effectiveCls(item);
  const pools = eff.pools as typeof item.cls.pools & { otherworldly?: { prefixes: readonly string[]; suffixes: readonly string[] } };
  const onIds = new Set(allMods(item).map((m) => m.modId));
  const taken = takenFamilies(data, item);
  const socketed = new Set(stageRuneIds(item));
  const out: ListRow[] = [];
  const rowOf = (raw: Mod, side: StageSide, group: ModGroup): ListRow => {
    const m = weightedMod(oneOfMod(raw)); // 使う人が直した重み (stage-tuning.ts) を段に入れて出す
    const ja = jaOfMod(m);
    const n = m.tiers.length;
    // 数値は画面の単位に (1 万分率の 400 → 4%。決まりは services/mods/stat-scale.ts、2026-10-03 に生の値が出ていた)
    const ess = group === "essence" || group === "perfect_essence";
    const tiers = [...m.tiers].reverse().map((t, i): ListTier => {
      const e = ess ? essenceItemOf(t.name) : null;
      return { rank: `T${i + 1}`, tier: i + 1, name: t.name, ilvl: t.ilvl, weight: t.weight, text: fillModText(m, tierDisplayRanges(t)), ...(e ? { essence: e } : {}) };
    });
    const weight = tierWeight(m, 0, Infinity); // アイテムレベルは見ない (全部の段)
    const on = onIds.has(m.id);
    const blocked = !on && familyBlocked(m, taken);
    return {
      id: m.id, family: m.family, template: ja, side, group, text: tiers[0]?.text ?? ja, tags: [...new Set([...(m.displayTags ?? m.tags), ...m.tags.filter((t) => FACTION_TAGS.includes(t))])], tiers, weight,
      topLevel: n ? m.tiers[n - 1]!.ilvl : 0, share: 0, on, blocked, liveWeight: on || blocked ? 0 : weight,
      ...(blocked ? { blockedBy: familyKeysOf(m).some((f) => taken.has(f)) ? "family" as const : "tag" as const } : {}),
    };
  };
  const modsOf = (ids: readonly string[]) => ids.map((id) => data.mods.get(id)).filter((m): m is Mod => !!m);
  const groups: Array<[ModGroup, { prefixes: readonly string[]; suffixes: readonly string[] } | undefined]> = [
    ["normal", pools.normal], ["essence", pools.essence], ["desecrated", pools.desecrated], ["otherworldly", pools.otherworldly], ["special", pools.special],
  ];
  for (const [group, pool] of groups) {
    if (!pool) continue;
    for (const side of ["prefix", "suffix"] as const) {
      const rows = modsOf(side === "prefix" ? pool.prefixes : pool.suffixes).map((m) => rowOf(m, side, group === "essence" ? essenceKindOf(m) ?? "essence" : group));
      // 割合を普通と一緒に出してから、差したルーンの MOD の行を「ルーン」の種類に。
      // 今付かない行 (付いている・同じ系統・タグで止まる) は分子・分母に入れない = 側ごとに付く物の合計が 100% (M-43a)
      out.push(...fillShares(rows, rows, (r) => !r.on && !r.blocked).map((r) => {
        const rune = group === "normal" ? data.mods.get(r.id)?.rune : undefined;
        return rune ? { ...r, group: "rune" as const, runeJa: runeJaOf(rune), socketed: true } : r;
      }));
    }
  }
  // 差していないルーン: 付かないので 0% (2026-10-09 オーナー「刺してないのに確率が出るのはおかしい、出ない奴は 0%」)。行は出す (手で付ければルーンも差す)
  for (const [id, pool] of Object.entries(item.cls.pools.rune ?? {})) {
    if (socketed.has(id)) continue;
    for (const side of ["prefix", "suffix"] as const) {
      const k = side === "prefix" ? "prefixes" : "suffixes";
      const own = new Set(pool[k]);
      const rows = modsOf([...pools.normal[k], ...pool[k]]).map((m) => rowOf(m, side, "normal"));
      out.push(...fillShares(rows).filter((r) => own.has(r.id)).map((r) => ({ ...r, share: 0, liveWeight: 0, group: "rune" as const, runeJa: runeJaOf(id), socketed: false })));
    }
  }
  // ジュエルの液化した感情の MOD (デリリウム、抽選の置き場には無い)。付けるのは感情だけなので重み 0 で出す (11-03 シミュの完成の MOD に選べるように)
  const has = new Set(out.flatMap((r) => [r.id, ...r.tiers.map((t) => t.modId ?? r.id)]));
  for (const e of jewelEmotionsOf(item.cls.id)) {
    const m = data.mods.get(e.modId);
    if (!m || has.has(m.id)) continue;
    has.add(m.id);
    const r = rowOf(m, e.side as StageSide, "essence");
    out.push({ ...r, weight: 0, liveWeight: 0, share: 0, tiers: r.tiers.map((t) => ({ ...t, weight: 0 })) });
  }
  // ブラッド MOD (血の小瓶のリフォージだけ、サフィックス)。一般の抽選に出ないので行の % は 0、重みは表の仮置きのまま見せる (pools・抽選は変えない)
  if (o.blood) for (const m of modsOf(bloodModIdsFor(item.cls))) if (!has.has(m.id)) out.push({ ...rowOf(m, "suffix", "blood"), share: 0, liveWeight: 0 });
  return mergeFamilies(out);
}

/**
 * 同じ系統 (どちらか片方しか付かない) の MOD を 1 行にまとめる (2026-10-05 オーナー「この表示だとスキルレベルが 2 個被って付くんじゃねってなる、
 * 同じグループ内では共存できないから」)。poe2db と同じく行の文は「呪印スキルのレベル # / 投射物スキルのレベル #」、重み・出やすさは合計、
 * 段の表に全部の段 (段ごとの MOD の id つき = 「付ける」はその段の MOD)。抽選は段ごとの重みのまま (rune-split.ts で分けた物もここで見た目だけ戻す)
 */
const short = (xs: string[]): string => (xs.length > 4 ? `${xs.slice(0, 2).join(" / ")} / ${tr(`ほか ${xs.length - 2} 種`, `and ${xs.length - 2} more`)}` : xs.join(" / "));
function mergeFamilies(rows: ListRow[]): ListRow[] {
  const groups = new Map<string, ListRow[]>();
  for (const r of rows) {
    const k = `${r.group}|${r.side}|${r.runeJa ?? ""}|${r.family}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const out: ListRow[] = [];
  for (const g of groups.values()) {
    if (g.length === 1) { out.push(g[0]!); continue; }
    const first = g[0]!;
    out.push({
      ...first,
      // 多い時 (ジュエルの冒涜は 29 個が 1 つの系統) は頭の 2 つ + 「ほか N 種」。全部は段の表に出る (2026-10-11)
      template: short(g.map((r) => r.template)),
      text: short(g.map((r) => r.text)),
      tags: [...new Set(g.flatMap((r) => r.tags))],
      tiers: g.flatMap((r) => r.tiers.map((t) => ({ ...t, modId: r.id, ...(r.blocked && r.blockedBy ? { blockedBy: r.blockedBy } : {}) }))),
      weight: g.reduce((a, r) => a + r.weight, 0),
      liveWeight: g.reduce((a, r) => a + r.liveWeight, 0),
      share: g.reduce((a, r) => a + r.share, 0),
      topLevel: Math.max(...g.map((r) => r.topLevel)),
      on: g.some((r) => r.on),
      blocked: g.every((r) => r.blocked),
      // 出やすさは付く MOD の分だけ (付かない MOD の share は 0)。訳は止まった物の 1 つ目 (同じ系統なら全部同じ系統で止まる)
      ...(g.every((r) => r.blocked) ? { blockedBy: g.find((r) => r.blockedBy)?.blockedBy } : { blockedBy: undefined }),
    });
  }
  return out;
}

/** タグの日本語と色 (表は services/mods/tag-ja.ts に 1 つ) */
export { TAG_STYLE };
/** 冒涜の勢力のタグ (アマナム・クルガル・ウラマン)。行の頭に札で出す (2026-10-16 オーナー「全ての MOD に、1 ページ目に。開かんと分からん」) */
export const FACTION_TAGS: readonly string[] = ["amanamu_mod", "kurgal_mod", "ulaman_mod"];
export const factionOf = (tags: readonly string[]): string | null => tags.find((t) => FACTION_TAGS.includes(t)) ?? null;
/** 出すタグ (細かすぎる物・重なる物は省く。勢力は別に札で出すので外す) */
export const shownTags = (tags: readonly string[]): string[] => tags.filter((t) => TAG_STYLE[t] && !FACTION_TAGS.includes(t));

/** aimLabel の後ろの段の札「(T3 以上)」「(T3+)」(覚えていた文から外す時もこの書式 1 つ) */
const RANK_TAG = / \(T\d+( 以上|\+)?\)$/;
/**
 * 狙う MOD の札の文 (段の文 + 「T3 以上」、段の札は tierRankLabel = T1 は「T1」、D-04 と同じ)。選んだ時に文を固めず、出すたびに今の言語で作る
 * (2026-10-13 ランダム操作の確かめ: 英語の画面で選んだ狙いが、日本語に戻しても英語のままだった)。引けない時は覚えていた文。
 * rank: false = 段の札なし (段を問わない狙い・候補の一覧。前はチュートリアルが出来上がった文から札を剥がしていた、11-07 J-46)
 */
export function aimLabel(data: PatchData | null, a: { modId: string; minTierIndex: number; label: string }, o: { rank?: boolean } = {}): string {
  const raw = data?.mods.get(a.modId);
  const tier = raw?.tiers[a.minTierIndex];
  if (!raw || !tier) return o.rank === false ? a.label.replace(RANK_TAG, "") : a.label;
  const text = fillModText(oneOfMod(raw), tierDisplayRanges(tier));
  if (o.rank === false) return text;
  return `${text} (${tierRankLabel(raw.tiers.length - a.minTierIndex)})`;
}

/**
 * 「T8 以上」の狙いの文を、当たりになる値の幅全部で出す (12-11 エミュの頼みで画面の aim-text.ts から移した。2026-10-23 モンキーテストの 6:
 * 「最大ライフ (100-119)」にチェックすると狙いが「最大ライフ (10-19) T8 以上」と出て選び間違えたと思われた)。
 * 幅 = 一番下の段の下の値から、このアイテムレベルで付く一番上の段の上の値まで
 */
export function aimRangeText(m: Mod, minTierIndex: number, ilvl: number): string {
  const lo = m.tiers[minTierIndex];
  if (!lo) return fillModText(m, []);
  let top = minTierIndex;
  for (let i = m.tiers.length - 1; i > minTierIndex; i--) if (m.tiers[i]!.ilvl <= ilvl) { top = i; break; }
  const a = tierDisplayRanges(lo), b = tierDisplayRanges(m.tiers[top]!);
  return fillModText(m, a.map(([x, y], i) => [Math.min(x!, b[i]?.[0] ?? x!), Math.max(y!, b[i]?.[1] ?? y!)]));
}
