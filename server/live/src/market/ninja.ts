/**
 * 相場を poe.ninja の economy (取引所の値) から取って表にする (engine.md E-07〜09、2026-12-21 ジン部長。案 B)。
 *
 * - リーグ: `/poe2/api/data/index-state` の economyLeagues で 索引あり・HC でない・Standard でない物 (今のリーグ、E-08)
 * - 値: 種類ごとの `/poe2/api/economy/exchange/current/overview?league=…&type=<種類>` (15 本)。神建ての primaryValue、
 *   高貴・カオスは同じ応答の core.rates で換える。取引の本数 (量 ÷ 値) が 10 未満の品は入れない (E-09)
 * - 表の形 NinjaEconomy はアプリの views/currency/ninja-economy.ts と同じ (アプリ・Web のランキングがそのまま読む = /ranking.json)
 * - 種類は 12-21 に 15 本とも 1 本ずつ取れるのを確かめた (アプリの NINJA_TYPES と同じ並び)
 * - 通貨別の値 (app.md A-33 12-27、ヴァールの天秤の素材だけ): `/poe2/api/economy/exchange/current/details?league=…&type=<種類>&id=<detailsId>` の pairs
 *   (通貨ごとの rate = その通貨で 1 個いくら・volumePrimaryValue = 神建ての取引量) を行の pays に足す。取れない品は pays を抜く (画面は今の値に落ちる)
 */
import type { Fetch } from "../types";

const API = "https://poe.ninja/poe2/api";
/** poe.ninja の種類 (取る単位)。見せる分類はアプリの ninja-categories.ts の SHOWN_CATEGORIES */
export const NINJA_TYPES = ["Currency", "Fragments", "Abyss", "UncutGems", "LineageSupportGems", "Essences", "SoulCores", "Idols", "Runes", "Ritual", "Expedition", "Delirium", "Breach", "Verisium", "Forgemarks"] as const;
/**
 * 通貨別の値を足す品 (ヴァールの天秤の素材 = app.md A-33。overview の id)。原石は Lv15〜20 のスキル・スピリット、仕上げのフラックスは Lv20。
 * 1 時間に 1 回 17 本、4 本ずつ (overview の 15 本の後)
 */
export const PAY_IDS: readonly string[] = [
  ...[15, 16, 17, 18, 19, 20].flatMap((lv) => [`uncut-skill-gem-${lv}`, `uncut-spirit-gem-${lv}`]),
  "gcp", "perfect-jewellers-orb", "vaal", "crystallised-corruption", "thaumaturgic-flux-20",
];
const PAY_CURS = new Set(["divine", "exalted", "chaos"]);
/** 取引された本数 (取引の量 ÷ 1 個の値) がこれより少ない品は値段を出さない (E-09) */
export const NINJA_MIN_UNITS = 10;
const UA = { accept: "application/json", "user-agent": "ExileDesk-web/0.1 (https://github.com/kyohei0612/exiledesk)" };

interface OvItem { id: string; name: string; image?: string; detailsId?: string }
interface Details { pairs?: { id: string; rate?: number; volumePrimaryValue?: number }[] }
interface Overview {
  core?: { primary?: string; rates?: { exalted?: number; chaos?: number }; items?: OvItem[] };
  lines?: { id: string; primaryValue?: number; volumePrimaryValue?: number; maxVolumeCurrency?: string; maxVolumeRate?: number; sparkline?: { totalChange?: number; data?: (number | null)[] } }[];
  items?: OvItem[];
}

export interface NinjaRow {
  id: string;
  name: string;
  image: string;
  /** poe.ninja の種類 */
  type: string;
  /** 1 個 = ? 神 */
  divine: number;
  /** 一番よく取引される通貨とレート (その通貨 1 個で買える数) */
  maxCurrency: string | null;
  maxRate: number | null;
  /** 7 日の変化 (日ごと、最初の日の前 = 1 の倍率) */
  spark: number[];
  change: number;
  /** 通貨別の今の値 (天秤の素材だけ、A-33)。c = 通貨、rate = その通貨で 1 個いくら、n = 取引された個数 (その通貨の取引の量 ÷ 1 個の神の値)。取れない時は無い */
  pays?: NinjaPay[];
}
export interface NinjaPay { c: "chaos" | "divine" | "exalted"; rate: number; n: number }
export interface NinjaEconomy {
  league: string;
  /** 取った時刻 (ミリ秒) */
  at: number;
  /** 1 神 = ? 高貴 / カオス */
  exalted: number;
  chaos: number;
  rows: NinjaRow[];
  /** 取れなかった種類 (前の表の行を残した物、画面の帯に出す) */
  failed: string[];
  icons: { divine: string; chaos: string; exalted: string };
}

const sparkOf = (data: (number | null)[] | undefined): number[] => {
  const d = (data ?? []).filter((x): x is number => typeof x === "number" && x > -100);
  return d.length ? [1, ...d.map((x) => 1 + x / 100)] : [];
};

/** details の応答 → pays (神・高貴・カオスで値の正しい物だけ。1 つも無ければ null)。divine = その行の 1 個の神の値 */
export function paysOf(d: Details, divine: number): NinjaPay[] | null {
  if (!(divine > 0)) return null;
  const out: NinjaPay[] = [];
  for (const p of d.pairs ?? []) {
    if (!PAY_CURS.has(p.id) || !(typeof p.rate === "number" && p.rate > 0)) continue;
    out.push({ c: p.id as NinjaPay["c"], rate: p.rate, n: Math.floor((p.volumePrimaryValue ?? 0) / divine) });
  }
  return out.length ? out : null;
}

/** 1 本の応答 → 行 (10 本未満は入れない)。形が違えば投げる */
export function rowsOf(o: Overview, type: string): NinjaRow[] {
  if (o.core?.primary !== "divine" || !o.lines || !o.items) throw new Error("返りの形が違う");
  const item = new Map(o.items.map((x) => [x.id, x]));
  const rows: NinjaRow[] = [];
  for (const l of o.lines) {
    const it = item.get(l.id);
    const v = l.primaryValue ?? 0;
    if (!it || !(v > 0) || (l.volumePrimaryValue ?? 0) / v < NINJA_MIN_UNITS) continue;
    rows.push({ id: l.id, name: it.name, image: it.image ?? "", type, divine: v, maxCurrency: l.maxVolumeCurrency ?? null, maxRate: l.maxVolumeRate ?? null, spark: sparkOf(l.sparkline?.data), change: l.sparkline?.totalChange ?? 0 });
  }
  return rows;
}

/**
 * poe.ninja から今のリーグの表を作る。取れなかった種類は前の表 (同じリーグ) の行を残して failed に入れる。
 * リーグが無い・神のレートが取れない・全部の種類が取れない時は投げる (KV の前の値は残る)
 */
export async function fetchNinjaEconomy(fetchFn: Fetch, prev: NinjaEconomy | null, now: Date): Promise<NinjaEconomy> {
  const get = async <T>(url: string): Promise<T> => {
    const r = await fetchFn(url, { headers: UA, signal: AbortSignal.timeout(15_000) });
    if (!r.ok) throw new Error(`${r.status}`);
    return (await r.json()) as T;
  };
  const s = await get<{ economyLeagues?: { name: string; indexed?: boolean; hardcore?: boolean }[] }>(`${API}/data/index-state`);
  const league = s.economyLeagues?.find((l) => l.indexed && !l.hardcore && l.name !== "Standard" && !/early access/i.test(l.name))?.name;
  if (!league) throw new Error("index-state に今のリーグが無い");
  const rows: NinjaRow[] = [];
  const failed: string[] = [];
  let exalted = 0, chaos = 0;
  const icons = { divine: "", chaos: "", exalted: "" };
  /** 通貨別の値を足す品の details の口 (overview の items の detailsId) */
  const payAt = new Map<string, { type: string; detailsId: string }>();
  // 4 本ずつ (15 本)。cron の 1 回の中で外へ行くのはこれと index-state だけ
  for (let i = 0; i < NINJA_TYPES.length; i += 4) {
    await Promise.all(NINJA_TYPES.slice(i, i + 4).map(async (type) => {
      try {
        const o = await get<Overview>(`${API}/economy/exchange/current/overview?league=${encodeURIComponent(league)}&type=${type}`);
        rows.push(...rowsOf(o, type));
        for (const it of o.items ?? []) if (it.detailsId && PAY_IDS.includes(it.id)) payAt.set(it.id, { type, detailsId: it.detailsId });
        if (!(exalted > 0)) { exalted = o.core?.rates?.exalted ?? 0; chaos = o.core?.rates?.chaos ?? 0; }
        for (const it of o.core?.items ?? []) if (it.id in icons) icons[it.id as keyof typeof icons] = it.image ?? "";
      } catch (e) {
        failed.push(`${type} (${String(e).slice(0, 60)})`);
        if (prev?.league === league) rows.push(...prev.rows.filter((r) => r.type === type));
      }
    }));
  }
  if (failed.length === NINJA_TYPES.length) throw new Error(`全部の種類が取れない: ${failed[0]}`);
  if (!(exalted > 0) || !(chaos > 0)) throw new Error("神のレートが取れない");
  // 天秤の素材の通貨別の値 (A-33)。取れない品は pays を抜くだけ (表は出す、failed にも入れない)
  const payRows = rows.filter((r) => payAt.has(r.id));
  for (let i = 0; i < payRows.length; i += 4) {
    await Promise.all(payRows.slice(i, i + 4).map(async (r) => {
      const at = payAt.get(r.id)!;
      try {
        const d = await get<Details>(`${API}/economy/exchange/current/details?league=${encodeURIComponent(league)}&type=${at.type}&id=${encodeURIComponent(at.detailsId)}`);
        const pays = paysOf(d, r.divine);
        if (pays) r.pays = pays;
      } catch { /* 抜く */ }
    }));
  }
  // 並びを種類の順にそろえる (取れた順でばらつかないように)
  const order = new Map<string, number>(NINJA_TYPES.map((t, i) => [t, i]));
  rows.sort((a, b) => (order.get(a.type) ?? 99) - (order.get(b.type) ?? 99));
  return { league, at: now.getTime(), exalted, chaos, rows, failed, icons };
}

/** /boot.json の相場の形 (相場ストア・デイリーが読む今の形 = リーグ + 品の id・英語名・高貴建ての値段)。アプリの ninjaMarket と同じ */
export interface MarketLeague {
  Value: string; IsCurrent: boolean; DivinePrice: number; ChaosDivinePrice: number;
  BaseCurrencyApiId: string; BaseCurrencyText: string; BaseCurrencyIconUrl: string;
  ExaltedCurrencyText: string; ExaltedCurrencyIconUrl: string; DivineCurrencyText: string; DivineCurrencyIconUrl: string; ChaosCurrencyText: string; ChaosCurrencyIconUrl: string;
}
export interface MarketItem { ItemId: 0; CategoryApiId: string; Text: string; Name: null; Type: null; ApiId: string; CurrentPrice: number; IconUrl: string }

export function marketOf(e: NinjaEconomy): { leagues: MarketLeague[]; items: MarketItem[] } {
  const league: MarketLeague = {
    Value: e.league, IsCurrent: true, DivinePrice: e.exalted, ChaosDivinePrice: e.chaos,
    BaseCurrencyApiId: "exalted", BaseCurrencyText: "Exalted Orb", BaseCurrencyIconUrl: e.icons.exalted,
    ExaltedCurrencyText: "Exalted Orb", ExaltedCurrencyIconUrl: e.icons.exalted,
    DivineCurrencyText: "Divine Orb", DivineCurrencyIconUrl: e.icons.divine,
    ChaosCurrencyText: "Chaos Orb", ChaosCurrencyIconUrl: e.icons.chaos,
  };
  // ItemId は poe2scout の番号でないので 0 (取引所のペアのレートは引かない、services/trade2/exchange)
  const items: MarketItem[] = e.rows.map((r) => ({ ItemId: 0, CategoryApiId: r.type, Text: r.name, Name: null, Type: null, ApiId: r.id, CurrentPrice: r.divine * e.exalted, IconUrl: r.image }));
  return { leagues: [league], items };
}
