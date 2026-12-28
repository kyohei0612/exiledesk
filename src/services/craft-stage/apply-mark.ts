/**
 * apply-mark.ts — 1.0 のフォージマーク・ブラッドマーク (E-43・E-43a、ジン部長 12-09)。
 * 2 手 (オーナー 12-09): 素材の手 `mark:<英語名>` で選んだ MOD に印だけ付ける (結果は変わらない、StageMod.mark・markBy)、
 * リフォージの手 `reforge` (鍵 REFORGE) で印の付いた MOD を固定 (フラクチャー) に置き換える。冒涜の発現 (`reveal`) と同じく鍵で打つ手。
 * 素材は marks-db-100.json の 17 品 (poe2db 1.0)。本番で常に有効 (前のスイッチ mark100 は 12-16、client100 は 12-18 に片付けた、G-56)。
 * 付く MOD の中身は未公開 (poe2db に無い) ので、リフォージで印の MOD を外してカオスオーブと同じ選び方でランダムな MOD を付け固定にする仮 (オーナー 12-09)。
 * 分からない決まりは marks-db-100.json の rules (E-43a のスイッチ)。
 * 選ぶ MOD は手のキーに持たせず、カオスの指名と同じ ApplyHint.remove (MOD の id か系統) で受ける (選ぶ操作はエミュの画面)。
 */
import marksDbRaw from "./marks-db-100.json";
import { allMods, effectiveCls, replaced, skip, skipRandom, withMod, withValues, without } from "./stage-core";
import { bloodModIdsFor, withBloodMods } from "./blood-mods";
import { addOne, type PoolOpts } from "./stage-draw";
import { modTierWeights } from "../../vendor/poe2htc/engine/pool";
import { inAny, type ItemGroup } from "../mods/item-classes";
import { tr } from "../../i18n/lang";
import type { StageApply, StageItem, StageMod, StageSide } from "./types";
import type { PatchData } from "../../vendor/poe2htc/engine/types";

/** upgrade = アップグレードフォージマーク (1.0、client100 の間だけ。リフォージで印の MOD の段を 1 つ上げて固定にする) */
export type MarkKind = "forgemark" | "bloodmark" | "upgrade";
export interface MarkRow {
  ja: string | null;
  /** 公式の日本語の札の文 (最高アイテムレベル / 最低モッドレベル・効果・使い方、改行入り) */
  textJa: string;
  mark: MarkKind;
  /** 対象の部位のまとまり (item-classes.ts の ItemGroup) */
  groups: ItemGroup[];
  /** 品のアイテムレベルの上限 (フォージマーク「Maximum Item Level 64」) */
  maxItemLevel: number | null;
  /** ブラッドマーク「Minimum Modifier Level 65」。選んだ MOD か付く MOD かは rules.bloodMinLevelOn (E-43a) */
  minModLevel: number | null;
  /** 選べるのはサフィックスだけ (ブラッドマーク) */
  suffixOnly: boolean;
  text: string;
  /** グレーター / パーフェクトのフォージマーク (client100 の間の poe2db の表) */
  tier?: "greater" | "perfect" | null;
  /** 英語の画面に出す名前 (鍵の英語名と違う時だけ。クライアント 12-18 で英語の名前だけ替わった Crimson Copper → Sanguar Resin など、鍵は替えない) */
  en?: string;
}
/** E-43a のスイッチ (分からない決まり。既定は marks-db-100.json の rules、オーナーが 12-11 にゲームで確かめて決め直す) */
export interface MarkRules {
  /** S1 印で固定になった MOD の 1 品の上限 (null = 制限なし。S2 が付かないなら 1 回リフォージした品には元々付かない) */
  markMaxPerItem: number | null;
  /** S6 1 回のリフォージの前に付けられる印の数 (bench の時。null = 上限無し = poe2db の Forgemarks の頁、client100 の間) */
  markMaxPerReforge: number | null;
  /** S2 固定 (フラクチャー) がもうある品にも付けられるか */
  markOnFractured: boolean;
  /** S3 冒涜で付いた MOD を選べるか */
  markDesecratedTarget: boolean;
  /** S4 ブラッドマークの MOD レベル 65 以上が指す物 = 選んだ MOD (chosen) / 付く MOD (rolled) */
  bloodMinLevelOn: "chosen" | "rolled";
  /** S5 印が固定になる時 = リフォージの手 (bench) / 素材を使ってすぐ (use、12-09 の初めの作り) */
  markApplyAt: "use" | "bench";
}
/** poe2db の 1.0 で作り直した表 (素材 17 品・印の数の上限無し。scripts/build-marks-db-100.mjs、E-43)。12-09 の仮の表 marks-100.json は 12-18 夕に消した */
const DB = marksDbRaw as unknown as { rules: MarkRules; marks: Record<string, MarkRow> };
const src = (): typeof DB => DB;
const MARKS_OF = (): Record<string, MarkRow> => src().marks;
let override: Partial<MarkRules> | null = null;
/** 今のスイッチ (E-43a) */
export const markRules = (): MarkRules => ({ ...src().rules, ...(override ?? {}) });
/** スイッチを差し替える (開発版で読みを試す時・確かめ用。null で既定に戻す) */
export const setMarkRules = (p: Partial<MarkRules> | null): void => { override = p; };

export const MARK_PREFIX = "mark:";
/** リフォージの手の鍵 (印の付いた MOD を固定にする。作業台 Reforging Bench) */
export const REFORGE = "reforge";
export const markKey = (en: string): string => `${MARK_PREFIX}${en}`;
const markOf = (key: string): MarkRow | null => (key.startsWith(MARK_PREFIX) ? MARKS_OF()[key.slice(MARK_PREFIX.length)] ?? null : null);
/** 印の手か */
export const isMark = (key: string): boolean => !!markOf(key);
/** 棚に並べる印の手 (17 品) */
export const markKeys = (): string[] => Object.keys(MARKS_OF()).map(markKey);
/** 素材の表 (名前・札の文を見せる時に) */
export const markRow = (key: string): MarkRow | null => markOf(key);
/** 素材の名前 (ja は marks-db-100.json = クライアント 1.0 の日本語名) */
export const markNameOf = (key: string): string => { const r = markOf(key); return r ? ((r.ja && tr(r.ja, "")) || r.en || key.slice(MARK_PREFIX.length)) : key; };
/** 印が付いてまだ固定になっていない MOD (リフォージを待つ物) */
export const pendingMarks = (item: StageItem): StageMod[] => allMods(item).filter((m) => m.mark && !m.fractured);

/** 選んだ MOD の側で MOD レベルを見るか (S4) */
const levelOnChosen = (r: MarkRow): boolean => r.minModLevel != null && markRules().bloodMinLevelOn === "chosen";

/** 品のアイテムレベルが素材の上限 (maxItemLevel、フォージマークの 3 品 = 64) を超える時の札。超えなければ null */
const overLevel = (item: StageItem, r: MarkRow): string | null =>
  r.maxItemLevel != null && item.itemLevel > r.maxItemLevel ? tr(`アイテムレベル ${r.maxItemLevel} までの品にだけ使える`, `Maximum Item Level ${r.maxItemLevel}`) : null;

/**
 * 印を付けられる MOD (B8: 固定・未発現でない。S3: 冒涜。ブラッドマークはサフィックスだけ・S4 の MOD レベル)。印の付いた MOD も入る (もう一度選ぶと外れる)。
 * アイテムレベルが上限を超える品は、印の付いた MOD (外すだけ) に絞る = 上限の前に付けた印が待っている品 (保存した品) でも外せる (ブラック 274 12-28)
 */
export const markTargets = (item: StageItem, key: string): StageMod[] => {
  const r = markOf(key);
  if (!r) return [];
  const rules = markRules();
  const unmarkOnly = !!overLevel(item, r);
  return allMods(item).filter((m) => !m.fractured && !m.unrevealed && (!unmarkOnly || !!m.mark) && (rules.markDesecratedTarget || !m.desecrated)
    && (!r.suffixOnly || m.side === "suffix") && (!levelOnChosen(r) || m.modLevel >= r.minModLevel!)
    // アップグレードはふつうの MOD の段を上げる物なので、エッセンス・クラフトで付いた MOD には付けない (段の数え方が違う、差の紙の 0 節)
    && (r.mark !== "upgrade" || !m.crafted));
};

/** 品で打てない理由 (選ぶ前に分かる物、E-21)。null = 打てる。選んだ MOD の可否・印の数は applyMark で見る */
export function markBlock(item: StageItem, key: string): string | null {
  const r = markOf(key);
  if (!r) return tr("この手は無い", "Unknown currency");
  if (item.rarity !== "rare") return tr("レアにだけ使える", "Can only be used on a Rare item");
  if (!inAny(item.cls.category, r.groups)) return tr("この部位には使えない", "Can't be used on this item class");
  // 上限を超える品は止める。ただし印が待っている品は外すだけ通す (markTargets が印の付いた MOD に絞る)
  const over = overLevel(item, r);
  if (over && !markTargets(item, key).length) return over;
  // 小瓶は付く MOD が MOD レベル 65 以上の保証 = アイテムレベル 65 未満の品には付く MOD が無い (オーナー 12-09、公開日にゲームで確かめる)
  if (r.mark === "bloodmark" && r.minModLevel != null && item.itemLevel < r.minModLevel) return tr(`アイテムレベル ${r.minModLevel} 以上の品にだけ使える`, `Requires Item Level ${r.minModLevel}+`);
  // 付くのはブラッド MOD だけなので、poe2db の部位の頁に表の無い部位 (矢筒・バックラー・フォーカス・セプターなど) には付く物が無いので使えない (E-43、オーナー 12-18「使えなくする」)
  if (r.mark === "bloodmark" && !bloodModIdsFor(item.cls).length) return tr("この部位に付くブラッド MOD が無い", "No Blood modifier can roll on this item class");
  const rules = markRules();
  const mods = allMods(item);
  if (!rules.markOnFractured && mods.some((m) => m.fractured)) return tr("固定の MOD がある品には使えない", "Can't be used on an item with a Fractured modifier");
  if (rules.markMaxPerItem != null && mods.filter((m) => m.mark && m.fractured).length >= rules.markMaxPerItem) return tr(`印の固定は 1 つの品に ${rules.markMaxPerItem} つまで`, `Up to ${rules.markMaxPerItem} marked modifier(s) per item`);
  if (!markTargets(item, key).length) {
    const lv = levelOnChosen(r) ? tr(` (MOD レベル ${r.minModLevel} 以上)`, ` (Modifier Level ${r.minModLevel}+)`) : "";
    return r.suffixOnly ? tr(`印を付けられるサフィックスが無い${lv}`, `No suffix modifier to mark${lv}`) : tr("印を付けられる MOD が無い", "No modifier to mark");
  }
  return null;
}

/**
 * 印の MOD を外してカオスオーブと同じ選び方 (stage-draw.ts の addOne = E-11f の置き場・重み・段の決まり・系統の重なり無し) で
 * ランダムな MOD を 1 つ付け、それを固定 (フラクチャー) にした物 (E-43、オーナー 12-09「ランダムなMODにカオスみたいな感じで変わってフラクチャーになる」)。
 * 付く側: 印を付けた MOD と同じ側の中だけ (オーナー 12-22「サフィをマークしたら抽選はサフィの中で決まる」)。フォージマークは一般の MOD だけ、ブラッドマークはその部位の専用のブラッド MOD だけ
 * (blood-mods.ts = poe2db の部位ごとの bloodmark の表、重みは仮置き。オーナー 12-14「表に替える」・12-18「ブラッドモッドのなかで確定やでブラッドマークは」)。
 * 引けなければ null
 */
function fixMark(data: PatchData, item: StageItem, old: StageMod, r: MarkRow, rng: () => number): { item: StageItem; added: StageMod } | null {
  const d = markDrawOf(data, item, old, r);
  const got = addOne(d.data, d.base, d.floor, rng, d.opts);
  return got ? markFixed(d.base, got.mod, old) : null;
}
/**
 * fixMark の引き方 (印の MOD を外した品 base から、data・下限 floor・opts で addOne / addChoices)。
 * 打つ処理 (fixMark) と全部の枝に分ける数え上げ (sim-engine/reforge-outcomes.ts の markReforgeOutcomes) の 1 か所 (12-17、シミュの頼み J1)
 */
export function markDrawOf(data: PatchData, item: StageItem, old: StageMod, r: MarkRow): { data: PatchData; base: StageItem; floor: number; opts: PoolOpts & { sides: readonly StageSide[] } } {
  // S4: MOD レベル 65 以上が付く MOD を指すなら段の下限に (選んだ MOD を指すなら選ぶ時に見終わっている)
  const floor = levelOnChosen(r) ? 0 : r.minModLevel ?? 0;
  const blood = r.mark === "bloodmark";
  const normal = effectiveCls(item).pools.normal;
  // ブラッドマークはその部位のブラッド MOD の表の中だけ (一般の MOD は混ぜない。オーナー 12-18「ブラッドモッドのなかで確定やでブラッドマークは」)
  // 付く側は印を付けた MOD と同じ側だけ (サフィックスの印 → サフィックスの中で引く。印が複数なら印ごとにその MOD の側。オーナー 12-22)
  const pools = (side: StageSide): readonly string[] => (blood ? (side === "suffix" ? bloodModIdsFor(item.cls) : []) : side === "prefix" ? normal.prefixes : normal.suffixes);
  return { data: blood ? withBloodMods(data) : data, base: without(item, old), floor, opts: { sides: [old.side], limitFrom: item, pools } };
}
/** 引いた MOD sm を固定 (フラクチャー) にして印の種類を写し、base に付けた品 */
export function markFixed(base: StageItem, sm: StageMod, old: StageMod): { item: StageItem; added: StageMod } {
  const added: StageMod = { ...sm, fractured: true, mark: old.mark, markBy: old.markBy };
  return { item: withMod(base, added), added };
}

/**
 * 素材の手: 選んだ MOD (remove = MOD の id か系統、カオスの指名と同じ) に印を付ける。印の付いた MOD をもう一度選ぶと外れる。
 * S5 = use の時は印を付けてすぐ固定にする (12-09 の初めの作り)
 */
export function applyMark(data: PatchData, item: StageItem, key: string, rng: () => number, remove?: string): StageApply {
  const blocked = markBlock(item, key);
  if (blocked) return skip(item, blocked);
  const r = markOf(key)!;
  // 選ぶ前は打てる扱い (棚の判定 = 打つ前に分かる条件だけ、useReason)。打つ時は画面が選んだ MOD を渡す
  if (!remove) return skipRandom(item, tr("印を付ける MOD を選ぶ", "Choose a modifier to mark"));
  const old = markTargets(item, key).find((m) => m.modId === remove || m.modId.endsWith(`/${remove}`) || m.family === remove);
  if (!old) return skip(item, overLevel(item, r) ?? tr("選んだ MOD には印を付けられない", "The chosen modifier can't be marked"));
  const rules = markRules();
  if (old.mark) {
    const plain: StageMod = { ...old };
    delete plain.mark;
    delete plain.markBy;
    // 印を外すのは費用 0 (オーナー 12-09「1 個で一旦選び放題」。素材の費用は次のリフォージまでに 1 回だけ)
    return { applied: true, item: replaced(item, old, plain), added: [], removed: [], count: 0 };
  }
  const marked: StageMod = { ...old, mark: r.mark, markBy: key.slice(MARK_PREFIX.length) };
  if (rules.markApplyAt === "use") {
    const f = r.mark === "upgrade" ? upgradeMark(data, replaced(item, old, marked), marked, rng) : fixMark(data, replaced(item, old, marked), marked, r, rng);
    return f ? { applied: true, item: f.item, added: [f.added], removed: [old] } : skip(item, tr("この品に付く印の MOD が無い", "No mark modifier can roll on this item"));
  }
  if (rules.markMaxPerReforge != null && pendingMarks(item).length >= rules.markMaxPerReforge) return skip(item, tr(`印は 1 回のリフォージの前に ${rules.markMaxPerReforge} つまで`, `Up to ${rules.markMaxPerReforge} marks before reforging`));
  // 同じ素材の印がもう待っているなら費用 0 (1 個目の時だけ素材 1 個。上限 3 つのまま。オーナー 12-09)
  const paid = pendingMarks(item).some((m) => m.markBy === marked.markBy);
  return { applied: true, item: replaced(item, old, marked), added: [], removed: [], ...(paid ? { count: 0 } : {}) };
}

/**
 * アップグレードフォージマーク (client100 の間): 印の MOD の段を 1 つ上げる (同じ MOD の、今より MOD レベルの高い段のうち一番低い物。品のアイテムレベルまで)。
 * 上げた MOD は固定 (フラクチャー) になる (フォージマークの 1 つ = Forgemarks の頁「リフォージで固定の MOD になる」、オーナー 12-11「固定だねフォージマークするって書いてあるからな」)。上の段が無ければ null
 */
export function upgradeMark(data: PatchData, item: StageItem, old: StageMod, rng: () => number): { item: StageItem; added: StageMod } | null {
  const mod = data.mods.get(old.modId);
  if (!mod) return null;
  const cur = mod.tiers[old.tierIndex]?.ilvl ?? old.modLevel;
  let j = -1;
  // 付く段 (重み 0 の段は外す = ほかの道の modTierWeights と同じ) のうち、今より MOD レベルの高い一番低い段
  for (const { index: i } of modTierWeights(mod, 0, item.itemLevel)) { const t = mod.tiers[i]!; if (t.ilvl > cur && (j < 0 || t.ilvl < mod.tiers[j]!.ilvl)) j = i; }
  if (j < 0) return null;
  const up = withValues({ ...old, tierIndex: j, modLevel: mod.tiers[j]!.ilvl, tierName: `T${mod.tiers.length - j}`, affix: String(mod.tiers[j]!.name ?? "") }, mod, rng);
  const added: StageMod = { ...up, fractured: true };
  delete added.mark;
  delete added.markBy;
  return { item: replaced(item, old, added), added };
}

/** リフォージの手が打てない理由 (null = 打てる) */
export function reforgeBlock(item: StageItem): string | null {
  if (markRules().markApplyAt !== "bench") return tr("印は素材を使った時に固定になる (リフォージの手は無い)", "Marks are fixed on use (no reforge step)");
  if (!pendingMarks(item).length) return tr("印の付いた MOD が無い", "No marked modifier to reforge");
  return null;
}

/** リフォージの手: 印の付いた MOD を全部固定 (フラクチャー) にする。付く MOD は印ごとにカオスと同じ選び方 (fixMark) */
export function applyReforge(data: PatchData, item: StageItem, rng: () => number): StageApply {
  const blocked = reforgeBlock(item);
  if (blocked) return skip(item, blocked);
  let cur = item;
  const added: StageMod[] = [], removed: StageMod[] = [];
  for (const old of pendingMarks(item)) {
    const r = MARKS_OF()[old.markBy ?? ""];
    const now = allMods(cur).find((m) => m === old);
    if (!r || !now) continue;
    const f = r.mark === "upgrade" ? upgradeMark(data, cur, now, rng) : fixMark(data, cur, now, r, rng);
    if (!f) return skip(item, r.mark === "upgrade" ? tr(`印の MOD (${now.textJa}) にこの品で上げられる段が無い`, `The marked mod (${now.textEn}) has no higher tier on this item`) : tr("この品に付く印の MOD が無い", "No mark modifier can roll on this item"));
    cur = f.item;
    added.push(f.added);
    removed.push(old);
  }
  return { applied: true, item: cur, added, removed };
}
