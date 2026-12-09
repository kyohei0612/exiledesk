/**
 * apply-mark.ts — 1.0 (スイッチ patch100a) のフォージマーク・ブラッドマーク (E-43、ジン部長 12-09)。
 * 「選んだ MOD 1 つを、印の MOD (フラクチャー = 固定) に置き換える」手。素材 6 種は marks-100.json (poe2db の札の文)。
 * 置き換わって付く MOD (pool) は poe2db に無い (12-09) ので空 = 打てない・棚に出さない。12-11 以降の取り込みで pool を入れると動く。
 * 選ぶ MOD は手のキーに持たせず、カオスの指名と同じ ApplyHint.remove (MOD の id か系統) で受ける (選ぶ操作はエミュの画面)。
 */
import marksRaw from "./marks-100.json";
import { patch100On } from "./patch100";
import { allMods, makeStageMod, skip, without, withMod } from "./stage-core";
import { inAny, type ItemGroup } from "../mods/item-classes";
import { tr } from "../../i18n/lang";
import type { StageApply, StageItem, StageMod } from "./types";
import type { PatchData } from "../../vendor/poe2htc/engine/types";

export interface MarkRow {
  ja: string | null;
  mark: "forgemark" | "bloodmark";
  /** 対象の部位のまとまり (item-classes.ts の ItemGroup) */
  groups: ItemGroup[];
  /** 品のアイテムレベルの上限 (フォージマーク「Maximum Item Level 64」) */
  maxItemLevel: number | null;
  /** 付く MOD のレベルの下限 (ブラッドマーク「Minimum Modifier Level 65」。どちらの MOD を指すかは仮 = engine.md ⑦) */
  minModLevel: number | null;
  /** 選べるのはサフィックスだけ (ブラッドマーク) */
  suffixOnly: boolean;
  text: string;
  /** 付く MOD の候補 (modId・重み)。空 = poe2db 待ち */
  pool: Array<{ modId: string; w: number }>;
}
const MARKS = (marksRaw as unknown as { marks: Record<string, MarkRow> }).marks;

export const MARK_PREFIX = "mark:";
export const markKey = (en: string): string => `${MARK_PREFIX}${en}`;
const markOf = (key: string): MarkRow | null => (key.startsWith(MARK_PREFIX) ? MARKS[key.slice(MARK_PREFIX.length)] ?? null : null);
/** 印の手か (スイッチが切れていれば無い手) */
export const isMark = (key: string): boolean => patch100On() && !!markOf(key);
/** 棚に並べる印の手 (スイッチの時だけ、付く MOD が分かっている物だけ) */
export const markKeys = (): string[] => (patch100On() ? Object.entries(MARKS).filter(([, r]) => r.pool.length).map(([en]) => markKey(en)) : []);
/** 素材の表 (名前・札の文を見せる時に) */
export const markRow = (key: string): MarkRow | null => markOf(key);

/** 置き換えられる MOD (固定・未発現でない。ブラッドマークはサフィックスだけ) */
export const markTargets = (item: StageItem, key: string): StageMod[] => {
  const r = markOf(key);
  if (!r) return [];
  return allMods(item).filter((m) => !m.fractured && !m.unrevealed && (!r.suffixOnly || m.side === "suffix"));
};

/**
 * 品で打てない理由 (選ぶ前に分かる物、E-21)。null = 打てる。選んだ MOD の可否は applyMark で見る。
 * 「固定がもうある品には付けられない」は攻略サイトの話で未確認なので見ない (engine.md ⑦)
 */
export function markBlock(item: StageItem, key: string): string | null {
  const r = markOf(key);
  if (!r || !patch100On()) return tr("この手は無い", "Unknown currency");
  if (item.rarity !== "rare") return tr("レアにだけ使える", "Can only be used on a Rare item");
  if (!inAny(item.cls.category, r.groups)) return tr("この部位には使えない", "Can't be used on this item class");
  if (r.maxItemLevel != null && item.itemLevel > r.maxItemLevel) return tr(`アイテムレベル ${r.maxItemLevel} までの品にだけ使える`, `Maximum Item Level ${r.maxItemLevel}`);
  if (!markTargets(item, key).length) return tr(r.suffixOnly ? "置き換えられるサフィックスが無い" : "置き換えられる MOD が無い", r.suffixOnly ? "No suffix modifier to replace" : "No modifier to replace");
  if (!r.pool.length) return tr("付く MOD が分からない (poe2db の 1.0 の取り込み待ち)", "Mark modifiers are not known yet (waiting for poe2db 1.0 data)");
  return null;
}

/** 選んだ MOD (remove = MOD の id か系統、カオスの指名と同じ) を印の MOD に置き換える。付く MOD は pool から重みで 1 つ、固定にする */
export function applyMark(data: PatchData, item: StageItem, key: string, rng: () => number, remove?: string): StageApply {
  const blocked = markBlock(item, key);
  if (blocked) return skip(item, blocked);
  const r = markOf(key)!;
  if (!remove) return skip(item, tr("置き換える MOD を選ぶ", "Choose a modifier to replace"));
  const old = markTargets(item, key).find((m) => m.modId === remove || m.modId.endsWith(`/${remove}`) || m.family === remove);
  if (!old) return skip(item, tr("選んだ MOD は置き換えられない", "The chosen modifier can't be replaced"));
  const rest = without(item, old);
  const cands = r.pool.flatMap((p) => {
    const mod = data.mods.get(p.modId);
    if (!mod) return [];
    const tiers = mod.tiers.map((t, i) => ({ t, i })).filter(({ t }) => r.minModLevel == null || t.ilvl >= r.minModLevel);
    const side = mod.type === "suffix" ? "suffix" : "prefix";
    // 印の MOD は選んだ MOD と同じ側に付く (ブラッドマークはサフィックス)。同じ系統が残る品には付けない (E-11a)
    if (side !== old.side || !tiers.length || allMods(rest).some((m) => m.family === mod.family)) return [];
    return [{ mod, side, tiers, w: p.w }] as const;
  });
  const total = cands.reduce((s, c) => s + c.w, 0);
  if (!cands.length || total <= 0) return skip(item, tr("この品に付く印の MOD が無い", "No mark modifier can roll on this item"));
  let x = rng() * total;
  const c = cands.find((k) => (x -= k.w) < 0) ?? cands[cands.length - 1]!;
  const t = c.tiers[Math.floor(rng() * c.tiers.length)]!;
  const added: StageMod = { ...makeStageMod(c.mod, c.side, t.i, rng), fractured: true };
  return { applied: true, item: withMod(rest, added), added: [added], removed: [old] };
}
