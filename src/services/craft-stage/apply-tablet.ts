/**
 * apply-tablet.ts — 石板 (Precursor Tablet) だけの手: 古代のインフューザー (2026-12-25 ジン、要望 d5d9e213、E-18f)。
 *
 * 説明文 (currency-hover-ja・poe2db Ancient_Infuser): 「石板を予測不可能に変化させ、コラプト化する」。石板にヴァールオーブは打てない
 * (クライアントの ItemClasses で TowerAugmentation は CanBeCorrupted false。コラプトはこの手だけ)。
 * 結果の表は poe2db に無い。CoE (coe-beta-package_poe2.js の CORRUPTED_TABLET_OUTCOMES) の 4 通りを等しく引く:
 *   add_modifier = 普通の MOD を 1 つ足す (空きが無ければ足さない) / add_uses = 使える回数 +10 /
 *   random_tablet = ランダムな種類の石板 (8 種から等しく、同じ種類もありうる) に変え、MOD を全部消して同じ数を付け直す / destroy = 壊れる。
 * 手順の再生では hint.outcome で結果を決められる (可能性のオーブ・アーキテクトと同じ)。
 */
import type { PatchData } from "../../vendor/poe2htc/engine/types";
import type { StageApply, StageItem, StageMod } from "./types";
import { inGroup } from "../mods/item-classes";
import { htcBaseInfo } from "../htc/patch";
import { itemBaseFor } from "../htc/bridge";
import { addOne } from "./stage-draw";
import { allMods, skip } from "./stage-core";
import { jaTypeName } from "../../i18n/item-names-ja";
import { tr } from "../../i18n/lang";

/** 手の鍵 (price-keys.json の currency の鍵) */
export const ANCIENT_INFUSER = "ancient_infuser";
export const isAncientInfuser = (key: string): boolean => key === ANCIENT_INFUSER;
/** 結果の 4 通り (CoE の並び)。等しく引く */
export const TABLET_INFUSER_OUTCOMES = ["add_modifier", "add_uses", "random_tablet", "destroy"] as const; // E-18f
export type TabletInfuserOutcome = (typeof TABLET_INFUSER_OUTCOMES)[number];
/** add_uses で増える使える回数 (CoE の corrupted_add_tablet_uses(10)) */
export const TABLET_ADD_USES = 10;

/**
 * 石板の使える回数 (暗黙の「残り使用可能回数 N 回」)。古代のインフューザーで増えた後は item.tabletUses。石板でなければ null。
 * 画面は暗黙の行の数をこれで出す (ベースの暗黙の文の数は始めの値)
 */
export function tabletUsesOf(item: StageItem): number | null {
  if (!inGroup(item.cls.category, "tablet")) return null;
  if (item.tabletUses != null) return item.tabletUses;
  const line = (htcBaseInfo()[item.base]?.implicits ?? []).map((l) => l.en).find((t) => /uses remaining/.test(t));
  const n = line ? Number(line.match(/(\d+)\s+uses remaining/)?.[1]) : NaN;
  return Number.isFinite(n) ? n : null;
}

/** 石板の種類 (ベース名) の一覧。tablet-bases.json の 8 行 */
export function tabletBases(data: PatchData): string[] {
  const out: string[] = [];
  for (const cls of data.bases.values()) if (inGroup(cls.category, "tablet")) out.push(...(cls.bases ?? []));
  return out;
}

const done = (item: StageItem, added: StageMod[] = [], removed: StageMod[] = []): StageApply => ({ applied: true, item, added, removed });

/** 古代のインフューザーを 1 個打つ。打った後はコラプト (壊れた時を除く) */
export function applyAncientInfuser(data: PatchData, item: StageItem, rng: () => number, outcome?: string): StageApply {
  if (!inGroup(item.cls.category, "tablet")) return skip(item, tr("石板にだけ使える", "Tablets only"));
  const forced = (TABLET_INFUSER_OUTCOMES as readonly string[]).includes(outcome ?? "") ? (outcome as TabletInfuserOutcome) : null;
  const pick = forced ?? TABLET_INFUSER_OUTCOMES[Math.floor(rng() * TABLET_INFUSER_OUTCOMES.length)]!;
  switch (pick) {
    case "destroy":
      return done({ ...item, destroyed: true });
    case "add_uses":
      return done({ ...item, tabletUses: (tabletUsesOf(item) ?? 0) + TABLET_ADD_USES, corrupted: true });
    case "add_modifier": {
      const r = addOne(data, item, 0, rng);
      return r ? done({ ...r.item, corrupted: true }, [r.mod]) : done({ ...item, corrupted: true });
    }
    case "random_tablet": {
      const list = tabletBases(data);
      const base = list[Math.floor(rng() * list.length)] ?? item.base;
      const cls = itemBaseFor(data, base) ?? item.cls;
      const removed = allMods(item);
      let cur: StageItem = { ...item, base, baseJa: htcBaseInfo()[base]?.ja ?? jaTypeName(base), cls, prefixes: [], suffixes: [], tabletUses: undefined };
      const added: StageMod[] = [];
      for (let i = 0; i < removed.length; i++) {
        const r = addOne(data, cur, 0, rng);
        if (!r) break;
        cur = r.item;
        added.push(r.mod);
      }
      return done({ ...cur, corrupted: true }, added, removed);
    }
  }
}
