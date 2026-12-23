/**
 * gem-list.ts — ジェムコラプト収支のジェム一覧と売値の 3 条件 (定数と型だけ)
 *
 * useGemCorrupt.ts から切り出し (2026-09-26)。呼ぶ側は今まで通り useGemCorrupt から取れる。
 *   ジェム一覧: i18n/gems-client.json (GGG クライアント SkillGems + BaseItemTypes + GemTags)
 */
import gemsRaw from "../../i18n/gems-client.json";
import { tr } from "../../i18n/lang";
import type { SalePrices, SocketPlan } from "./model";

export interface GemInfo {
  en: string;
  ja: string;
  kind: "skill" | "meta";
  spirit: boolean;
  minLevel: number;
  /** 原石から作れない (クライアントの CraftingLevel が 0)。元のジェムはトレードで現物を買う */
  buyOnly?: boolean;
}

export const GEMS: readonly GemInfo[] = gemsRaw as GemInfo[];

export type SaleKey = keyof SalePrices;

export interface SaleRow {
  key: SaleKey;
  label: string;
  /** 検索条件の説明 */
  condition: string;
}

/** 名前と条件は英語の画面で英語に (U-60)。言語を替えたら作り直されるよう、読む時に tr する */
export const SALE_ROWS: readonly SaleRow[] = [
  {
    key: "level21",
    get label() { return tr("レベル 21 (品質 20%)", "Level 21 (20% quality)"); },
    get condition() { return tr("レベル 21 · 品質 20% · コラプト済 · 二重コラプトなし", "Level 21 · 20% quality · Corrupted · not Twice Corrupted"); },
  },
  {
    key: "quality23",
    get label() { return tr("品質 23%", "23% quality"); },
    get condition() { return tr("品質 23% · コラプト済 · 二重コラプトなし (レベル不問)", "23% quality · Corrupted · not Twice Corrupted (any level)"); },
  },
  {
    key: "finished",
    get label() { return tr("完成品 (21 · 23%)", "Finished (21 · 23%)"); },
    get condition() { return tr("レベル 21 · 品質 23% · 二重コラプト済", "Level 21 · 23% quality · Twice Corrupted"); },
  },
];

/** 売るソケット (A-31s) の選べる数と、売値・トレードの条件の字 (アプリの ① 売値と Web の値段の段で同じ字) */
export const SOCKET_PLANS: readonly SocketPlan[] = [5, 2];
export const socketCondition = (s: SocketPlan): string => tr(`${s} ソケット以上`, `${s}+ sockets`);
