/**
 * apply-mark.ts — 1.0 のフォージマーク・ブラッドマーク (E-43・E-43a、ジン部長 12-09)。
 * 2 手 (オーナー 12-09): 素材の手 `mark:<英語名>` で選んだ MOD に印だけ付ける (結果は変わらない、StageMod.mark・markBy)、
 * リフォージの手 `reforge` (鍵 REFORGE) で印の付いた MOD を固定 (フラクチャー) に置き換える。冒涜の発現 (`reveal`) と同じく鍵で打つ手。
 * 素材 6 種は marks-100.json (poe2db の札の文)。開発版だけ (release-flags の mark100。本番は棚に出さず打てない)。
 * 付く MOD (pool) は poe2db に無い (12-09) ので、pool が空の品は仮 = 印の MOD がそのまま固定 (同じ段・同じ値、オーナー 12-09 案 ア)。
 * pool を入れた品はそこから引く (差し込み口 = marks-100.json の各品の pool)。分からない決まりは marks-100.json の rules (E-43a のスイッチ)。
 * 選ぶ MOD は手のキーに持たせず、カオスの指名と同じ ApplyHint.remove (MOD の id か系統) で受ける (選ぶ操作はエミュの画面)。
 */
import marksRaw from "./marks-100.json";
import { allMods, makeStageMod, replaced, skip, skipRandom, without, withMod } from "./stage-core";
import { inAny, type ItemGroup } from "../mods/item-classes";
import { tr } from "../../i18n/lang";
import { flag } from "../../web/release-flags";
import type { StageApply, StageItem, StageMod } from "./types";
import type { PatchData } from "../../vendor/poe2htc/engine/types";

export type MarkKind = "forgemark" | "bloodmark";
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
  /** 付く MOD の候補 (modId・重み)。空 = 仮 (印の MOD がそのまま固定)。poe2db の取り込みで入れる */
  pool: Array<{ modId: string; w: number }>;
}
/** E-43a のスイッチ (分からない決まり。既定は marks-100.json の rules、オーナーが 12-11 にゲームで確かめて決め直す) */
export interface MarkRules {
  /** S1 印で固定になった MOD の 1 品の上限 (null = 制限なし。S2 が付かないなら 1 回リフォージした品には元々付かない) */
  markMaxPerItem: number | null;
  /** S6 1 回のリフォージの前に付けられる印の数 (bench の時) */
  markMaxPerReforge: number;
  /** S2 固定 (フラクチャー) がもうある品にも付けられるか */
  markOnFractured: boolean;
  /** S3 冒涜で付いた MOD を選べるか */
  markDesecratedTarget: boolean;
  /** S4 ブラッドマークの MOD レベル 65 以上が指す物 = 選んだ MOD (chosen) / 付く MOD (rolled) */
  bloodMinLevelOn: "chosen" | "rolled";
  /** S5 印が固定になる時 = リフォージの手 (bench) / 素材を使ってすぐ (use、12-09 の初めの作り) */
  markApplyAt: "use" | "bench";
}
const RAW = marksRaw as unknown as { rules: MarkRules; marks: Record<string, MarkRow> };
const MARKS = RAW.marks;
let override: Partial<MarkRules> | null = null;
/** 今のスイッチ (E-43a) */
export const markRules = (): MarkRules => ({ ...RAW.rules, ...(override ?? {}) });
/** スイッチを差し替える (開発版で読みを試す時・確かめ用。null で既定に戻す) */
export const setMarkRules = (p: Partial<MarkRules> | null): void => { override = p; };

export const MARK_PREFIX = "mark:";
/** リフォージの手の鍵 (印の付いた MOD を固定にする。作業台 Reforging Bench) */
export const REFORGE = "reforge";
export const markKey = (en: string): string => `${MARK_PREFIX}${en}`;
const markOf = (key: string): MarkRow | null => (key.startsWith(MARK_PREFIX) ? MARKS[key.slice(MARK_PREFIX.length)] ?? null : null);
/** 印の手か */
export const isMark = (key: string): boolean => !!markOf(key);
/** 棚に並べる印の手 (開発版 = flag mark100 の時だけ 6 品。本番は空) */
export const markKeys = (): string[] => (flag("mark100") ? Object.keys(MARKS).map(markKey) : []);
/** 素材の表 (名前・札の文を見せる時に) */
export const markRow = (key: string): MarkRow | null => markOf(key);
/** 素材の名前 (ja は marks-100.json = 公式の日本語名。Crimson Iron だけ公式も英語なのでカナ) */
export const markNameOf = (key: string): string => { const r = markOf(key); return r ? ((r.ja && tr(r.ja, "")) || key.slice(MARK_PREFIX.length)) : key; };
/** 印が付いてまだ固定になっていない MOD (リフォージを待つ物) */
export const pendingMarks = (item: StageItem): StageMod[] => allMods(item).filter((m) => m.mark && !m.fractured);

/** 選んだ MOD の側で MOD レベルを見るか (S4。pool が空の仮は結果 = 選んだ MOD なのでいつも選んだ側で見る) */
const levelOnChosen = (r: MarkRow): boolean => r.minModLevel != null && (!r.pool.length || markRules().bloodMinLevelOn === "chosen");

/** 印を付けられる MOD (B8: 固定・未発現でない。S3: 冒涜。ブラッドマークはサフィックスだけ・S4 の MOD レベル)。印の付いた MOD も入る (もう一度選ぶと外れる) */
export const markTargets = (item: StageItem, key: string): StageMod[] => {
  const r = markOf(key);
  if (!r) return [];
  const rules = markRules();
  return allMods(item).filter((m) => !m.fractured && !m.unrevealed && (rules.markDesecratedTarget || !m.desecrated)
    && (!r.suffixOnly || m.side === "suffix") && (!levelOnChosen(r) || m.modLevel >= r.minModLevel!));
};

/** 品で打てない理由 (選ぶ前に分かる物、E-21)。null = 打てる。選んだ MOD の可否・印の数は applyMark で見る */
export function markBlock(item: StageItem, key: string): string | null {
  const r = markOf(key);
  if (!r) return tr("この手は無い", "Unknown currency");
  if (!flag("mark100")) return tr("1.0 の印の素材はまだ使えない (開発中)", "Marks are not available yet");
  if (item.rarity !== "rare") return tr("レアにだけ使える", "Can only be used on a Rare item");
  if (!inAny(item.cls.category, r.groups)) return tr("この部位には使えない", "Can't be used on this item class");
  if (r.maxItemLevel != null && item.itemLevel > r.maxItemLevel) return tr(`アイテムレベル ${r.maxItemLevel} までの品にだけ使える`, `Maximum Item Level ${r.maxItemLevel}`);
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

/** 印の MOD を固定にした物 (pool が空なら同じ MOD・同じ段・同じ値のまま。pool があれば引く。引けなければ null) */
function fixMark(data: PatchData, item: StageItem, old: StageMod, r: MarkRow, rng: () => number): { item: StageItem; added: StageMod } | null {
  if (!r.pool.length) {
    const added: StageMod = { ...old, fractured: true };
    return { item: replaced(item, old, added), added };
  }
  const rest = without(item, old);
  const minRolled = levelOnChosen(r) ? null : r.minModLevel;
  const cands = r.pool.flatMap((p) => {
    const mod = data.mods.get(p.modId);
    if (!mod) return [];
    const tiers = mod.tiers.map((t, i) => ({ t, i })).filter(({ t }) => minRolled == null || t.ilvl >= minRolled);
    const side = mod.type === "suffix" ? "suffix" : "prefix";
    // B15: 印の MOD は選んだ MOD と同じ側に付く。同じ系統が残る品には付けない (E-11a)、段は条件に合う段から等しく (E-22)
    if (side !== old.side || !tiers.length || allMods(rest).some((m) => m.family === mod.family)) return [];
    return [{ mod, side, tiers, w: p.w }] as const;
  });
  const total = cands.reduce((s, c) => s + c.w, 0);
  if (!cands.length || total <= 0) return null;
  let x = rng() * total;
  const c = cands.find((k) => (x -= k.w) < 0) ?? cands[cands.length - 1]!;
  const t = c.tiers[Math.floor(rng() * c.tiers.length)]!;
  const added: StageMod = { ...makeStageMod(c.mod, c.side, t.i, rng), fractured: true, mark: old.mark, markBy: old.markBy };
  return { item: withMod(rest, added), added };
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
  if (!old) return skip(item, tr("選んだ MOD には印を付けられない", "The chosen modifier can't be marked"));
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
    const f = fixMark(data, replaced(item, old, marked), marked, r, rng);
    return f ? { applied: true, item: f.item, added: [f.added], removed: [old] } : skip(item, tr("この品に付く印の MOD が無い", "No mark modifier can roll on this item"));
  }
  if (pendingMarks(item).length >= rules.markMaxPerReforge) return skip(item, tr(`印は 1 回のリフォージの前に ${rules.markMaxPerReforge} つまで`, `Up to ${rules.markMaxPerReforge} marks before reforging`));
  // 同じ素材の印がもう待っているなら費用 0 (1 個目の時だけ素材 1 個。上限 3 つのまま。オーナー 12-09)
  const paid = pendingMarks(item).some((m) => m.markBy === marked.markBy);
  return { applied: true, item: replaced(item, old, marked), added: [], removed: [], ...(paid ? { count: 0 } : {}) };
}

/** リフォージの手が打てない理由 (null = 打てる) */
export function reforgeBlock(item: StageItem): string | null {
  if (!flag("mark100")) return tr("1.0 の印の素材はまだ使えない (開発中)", "Marks are not available yet");
  if (markRules().markApplyAt !== "bench") return tr("印は素材を使った時に固定になる (リフォージの手は無い)", "Marks are fixed on use (no reforge step)");
  if (!pendingMarks(item).length) return tr("印の付いた MOD が無い", "No marked modifier to reforge");
  return null;
}

/** リフォージの手: 印の付いた MOD を全部固定 (フラクチャー) にする。付く MOD は印を付けた素材ごと (fixMark) */
export function applyReforge(data: PatchData, item: StageItem, rng: () => number): StageApply {
  const blocked = reforgeBlock(item);
  if (blocked) return skip(item, blocked);
  let cur = item;
  const added: StageMod[] = [], removed: StageMod[] = [];
  for (const old of pendingMarks(item)) {
    const r = MARKS[old.markBy ?? ""];
    const now = allMods(cur).find((m) => m === old);
    if (!r || !now) continue;
    const f = fixMark(data, cur, now, r, rng);
    if (!f) return skip(item, tr("この品に付く印の MOD が無い", "No mark modifier can roll on this item"));
    cur = f.item;
    added.push(f.added);
    removed.push(old);
  }
  return { applied: true, item: cur, added, removed };
}
