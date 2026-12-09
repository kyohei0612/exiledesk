/**
 * apply-mark.ts — 1.0 のフォージマーク・ブラッドマーク (E-43・E-43a、ジン部長 12-09)。
 * 「選んだ MOD 1 つを、印の MOD (フラクチャー = 固定) に置き換える」手。素材 6 種は marks-100.json (poe2db の札の文)。
 * 開発版だけ (release-flags の mark100。本番は棚に出さず打てない)。
 * 付く MOD (pool) は poe2db に無い (12-09) ので、pool が空の品は仮 = 選んだ MOD がそのまま固定 (同じ段・同じ値、オーナー 12-09 案 ア)。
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
  /** 付く MOD の候補 (modId・重み)。空 = 仮 (選んだ MOD がそのまま固定)。poe2db の取り込みで入れる */
  pool: Array<{ modId: string; w: number }>;
}
/** E-43a のスイッチ (分からない決まり。既定は marks-100.json の rules、オーナーが 12-11 にゲームで確かめて決め直す) */
export interface MarkRules {
  /** S1 1 つの品に付けられる印の数 (null = 制限なし) */
  markMaxPerItem: number | null;
  /** S2 固定 (フラクチャー) がもうある品にも付けられるか */
  markOnFractured: boolean;
  /** S3 冒涜で付いた MOD を選べるか */
  markDesecratedTarget: boolean;
  /** S4 ブラッドマークの MOD レベル 65 以上が指す物 = 選んだ MOD (chosen) / 付く MOD (rolled) */
  bloodMinLevelOn: "chosen" | "rolled";
  /** S5 印が付く時 = 素材を使ってすぐ (use) / 作業台の作り直しの時 (bench、手がエンジンに無いので今は打てない) */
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
export const markKey = (en: string): string => `${MARK_PREFIX}${en}`;
const markOf = (key: string): MarkRow | null => (key.startsWith(MARK_PREFIX) ? MARKS[key.slice(MARK_PREFIX.length)] ?? null : null);
/** 印の手か */
export const isMark = (key: string): boolean => !!markOf(key);
/** 棚に並べる印の手 (開発版 = flag mark100 の時だけ 6 品。本番は空) */
export const markKeys = (): string[] => (flag("mark100") ? Object.keys(MARKS).map(markKey) : []);
/** 素材の表 (名前・札の文を見せる時に) */
export const markRow = (key: string): MarkRow | null => markOf(key);
/** 素材の名前 (ja は currency-hover-ja.json に出たら marks-100.json に差す。今は英語の仮) */
export const markNameOf = (key: string): string => { const r = markOf(key); return r ? ((r.ja && tr(r.ja, "")) || key.slice(MARK_PREFIX.length)) : key; };

/** 選んだ MOD の側で MOD レベルを見るか (S4。pool が空の仮は結果 = 選んだ MOD なのでいつも選んだ側で見る) */
const levelOnChosen = (r: MarkRow): boolean => r.minModLevel != null && (!r.pool.length || markRules().bloodMinLevelOn === "chosen");

/** 置き換えられる MOD (B8: 固定・未発現でない。S3: 冒涜。ブラッドマークはサフィックスだけ・S4 の MOD レベル) */
export const markTargets = (item: StageItem, key: string): StageMod[] => {
  const r = markOf(key);
  if (!r) return [];
  const rules = markRules();
  return allMods(item).filter((m) => !m.fractured && !m.unrevealed && (rules.markDesecratedTarget || !m.desecrated)
    && (!r.suffixOnly || m.side === "suffix") && (!levelOnChosen(r) || m.modLevel >= r.minModLevel!));
};

/** 品で打てない理由 (選ぶ前に分かる物、E-21)。null = 打てる。選んだ MOD の可否は applyMark で見る */
export function markBlock(item: StageItem, key: string): string | null {
  const r = markOf(key);
  if (!r) return tr("この手は無い", "Unknown currency");
  if (!flag("mark100")) return tr("1.0 の印の素材はまだ使えない (開発中)", "Marks are not available yet");
  if (item.rarity !== "rare") return tr("レアにだけ使える", "Can only be used on a Rare item");
  if (!inAny(item.cls.category, r.groups)) return tr("この部位には使えない", "Can't be used on this item class");
  if (r.maxItemLevel != null && item.itemLevel > r.maxItemLevel) return tr(`アイテムレベル ${r.maxItemLevel} までの品にだけ使える`, `Maximum Item Level ${r.maxItemLevel}`);
  const rules = markRules();
  if (rules.markApplyAt === "bench") return tr("作業台の作り直しの手はまだ無い", "Reforging Bench is not supported yet");
  const mods = allMods(item);
  if (!rules.markOnFractured && mods.some((m) => m.fractured)) return tr("固定の MOD がある品には使えない", "Can't be used on an item with a Fractured modifier");
  if (rules.markMaxPerItem != null && mods.filter((m) => m.mark).length >= rules.markMaxPerItem) return tr(`印は 1 つの品に ${rules.markMaxPerItem} つまで`, `Up to ${rules.markMaxPerItem} mark(s) per item`);
  if (!markTargets(item, key).length) {
    const lv = levelOnChosen(r) ? tr(` (MOD レベル ${r.minModLevel} 以上)`, ` (Modifier Level ${r.minModLevel}+)`) : "";
    return r.suffixOnly ? tr(`置き換えられるサフィックスが無い${lv}`, `No suffix modifier to replace${lv}`) : tr("置き換えられる MOD が無い", "No modifier to replace");
  }
  return null;
}

/** 選んだ MOD (remove = MOD の id か系統、カオスの指名と同じ) を印の MOD に置き換える。pool が空なら選んだ MOD をそのまま固定 (B7 の仮) */
export function applyMark(data: PatchData, item: StageItem, key: string, rng: () => number, remove?: string): StageApply {
  const blocked = markBlock(item, key);
  if (blocked) return skip(item, blocked);
  const r = markOf(key)!;
  // 選ぶ前は打てる扱い (棚の判定 = 打つ前に分かる条件だけ、useReason)。打つ時は画面が選んだ MOD を渡す
  if (!remove) return skipRandom(item, tr("置き換える MOD を選ぶ", "Choose a modifier to replace"));
  const old = markTargets(item, key).find((m) => m.modId === remove || m.modId.endsWith(`/${remove}`) || m.family === remove);
  if (!old) return skip(item, tr("選んだ MOD は置き換えられない", "The chosen modifier can't be replaced"));
  if (!r.pool.length) {
    const added: StageMod = { ...old, fractured: true, mark: r.mark };
    return { applied: true, item: replaced(item, old, added), added: [added], removed: [old] };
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
  if (!cands.length || total <= 0) return skip(item, tr("この品に付く印の MOD が無い", "No mark modifier can roll on this item"));
  let x = rng() * total;
  const c = cands.find((k) => (x -= k.w) < 0) ?? cands[cands.length - 1]!;
  const t = c.tiers[Math.floor(rng() * c.tiers.length)]!;
  const added: StageMod = { ...makeStageMod(c.mod, c.side, t.i, rng), fractured: true, mark: r.mark };
  return { applied: true, item: withMod(rest, added), added: [added], removed: [old] };
}
