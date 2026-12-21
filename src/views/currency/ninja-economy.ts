/**
 * ninja-economy.ts — アプリの相場を poe.ninja の economy (取引所の値) から取る (A-10、2026-12-21 オーナー「おすすめで」= 段 3 の案 A)
 *
 * - リーグ: `/poe2/api/data/index-state` の economyLeagues で「索引あり・HC でない・Standard でない」物 (今のリーグ、② の用語)
 * - 値: 分類ごとの `/poe2/api/economy/exchange/current/overview?league=…&type=<種類>` (15 本、種類は ninja-categories.ts の NINJA_TYPES)。
 *   値は神建て (`primaryValue`)。高貴・カオスは `core.rates` で換える。取引の本数 (量 ÷ 値) が 10 未満の品は値段を出さない (A-13)。
 * - 7 日の線: 応答の `sparkline` (日ごとの変化 %) をそのまま使う。1 品ずつ取りに行かない (A-17)
 * - 取引の推奨: 一番よく取引される通貨 (`maxVolumeCurrency`・`maxVolumeRate` = その通貨 1 個で買える数)
 * - 取り直し: 値は 1 時間に 1 回くらいしか動かない (12-21 に 46 分で 0/53)。結果は 1 時間使い回し、ランキングと相場ストアが同じ物を読む (A-11)
 * 直に取るのはアプリ (Tauri) だけ。素のブラウザ (開発版 1440・Web) は CORS で取れないので、サーバーの表 /ranking.json (同じ形、
 * engine.md E-07) を読む。それも無ければ null で、相場ストアは今までの取り方のまま。
 * 段 3 の後はアプリもサーバーの表を読む (直の取りを消す、案 A の 6)。表の作りはサーバーの server/live/src/market/ninja.ts と同じ
 */
import { fetch as tauriFetch } from "@tauri-apps/plugin-http";
import { invoke } from "@tauri-apps/api/core";
import { isTauriRuntime } from "../../utils/isTauriRuntime";
import { exchangeSubJaOf } from "../../i18n/currency-exchange";
import type { BestPay, CurrencyItem, ItemTrend, League, RankedItem } from "../../api/poe2scout";
import { NINJA_TYPES, shownGroupOf } from "./ninja-categories";
import { fetchRankingTable } from "../../services/market/ranking";

const API = "https://poe.ninja/poe2/api";
/** 取引された本数がこれより少ない品は値段を出さない (サーバーの NINJA_MIN_UNITS と同じ) */
export const NINJA_MIN_UNITS = 10;
/** 同じ結果を使い回す間 (A-11) */
export const NINJA_TTL_MS = 60 * 60_000;
const HEADERS = { accept: "application/json", "user-agent": "ExileDesk-app (https://github.com/kyohei0612/exiledesk)" };

interface Overview {
  core?: { primary?: string; rates?: { exalted?: number; chaos?: number }; items?: OvItem[] };
  lines?: { id: string; primaryValue?: number; volumePrimaryValue?: number; maxVolumeCurrency?: string; maxVolumeRate?: number; sparkline?: { totalChange?: number; data?: (number | null)[] } }[];
  items?: OvItem[];
}
interface OvItem { id: string; name: string; image?: string }

export interface NinjaRow {
  id: string;
  name: string;
  image: string;
  /** poe.ninja の種類 (中。見せる分類は ninja-categories の shownGroupOf、A-18) */
  type: string;
  /** 1 個 = ? 神 */
  divine: number;
  maxCurrency: string | null;
  maxRate: number | null;
  /** 7 日の変化 (日ごと、最初の日の前 = 1 の倍率) */
  spark: number[];
  change: number;
}
export interface NinjaEconomy {
  league: string;
  at: number;
  /** 1 神 = ? 高貴 / カオス */
  exalted: number;
  chaos: number;
  rows: NinjaRow[];
  /** 取れなかった種類 (帯に出す、A-16) */
  failed: string[];
  icons: { divine: string; chaos: string; exalted: string };
}

/** アプリの記録 (exiledesk.log の [画面] [相場] の行) に 1 行。console は記録に残らないので */
const logNinja = (msg: string): void => {
  console.warn(`poe.ninja ${msg}`);
  void invoke("app_log_write", { msg: `[相場] poe.ninja ${msg}` }).catch(() => undefined);
};

const fetchJson = async <T>(url: string): Promise<T> => {
  const r = await tauriFetch(url, { headers: HEADERS, signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`poe.ninja ${r.status}`);
  return (await r.json()) as T;
};

/** 今のリーグの名前 (無ければ null) */
async function fetchLeague(): Promise<string | null> {
  const s = await fetchJson<{ economyLeagues?: { name: string; indexed?: boolean; hardcore?: boolean }[] }>(`${API}/data/index-state`);
  return s.economyLeagues?.find((l) => l.indexed && !l.hardcore && l.name !== "Standard")?.name ?? null;
}

const sparkOf = (data: (number | null)[] | undefined): number[] => {
  const d = (data ?? []).filter((x): x is number => typeof x === "number" && x > -100);
  return d.length ? [1, ...d.map((x) => 1 + x / 100)] : [];
};

async function fetchAll(): Promise<NinjaEconomy | null> {
  const league = await fetchLeague();
  if (!league) throw new Error("poe.ninja に今のリーグがありません");
  const rows: NinjaRow[] = [];
  const failed: string[] = [];
  let exalted = 0, chaos = 0;
  const icons = { divine: "", chaos: "", exalted: "" };
  // 4 本ずつ (15 本)。落ちた種類は最後に 1 本ずつ 1 回だけ取り直し、それでも駄目なら前の表 (同じリーグ) の行を残す
  // (サーバーの server/live/src/market/ninja.ts と同じ、E-07。12-21 オーナー「城塞カレンシーがとれてないかも？」)
  const one = async (type: string, retry: boolean): Promise<boolean> => {
    try {
      const o = await fetchJson<Overview>(`${API}/economy/exchange/current/overview?league=${encodeURIComponent(league)}&type=${type}`);
      if (o.core?.primary !== "divine" || !o.lines || !o.items) throw new Error("返りの形が違う");
      if (!(exalted > 0)) { exalted = o.core.rates?.exalted ?? 0; chaos = o.core.rates?.chaos ?? 0; }
      for (const it of o.core.items ?? []) if (it.id in icons) icons[it.id as keyof typeof icons] = it.image ?? "";
      const item = new Map(o.items.map((x) => [x.id, x]));
      for (const l of o.lines) {
        const it = item.get(l.id);
        const v = l.primaryValue ?? 0;
        if (!it || !(v > 0) || (l.volumePrimaryValue ?? 0) / v < NINJA_MIN_UNITS) continue;
        rows.push({ id: l.id, name: it.name, image: it.image ?? "", type, divine: v, maxCurrency: l.maxVolumeCurrency ?? null, maxRate: l.maxVolumeRate ?? null, spark: sparkOf(l.sparkline?.data), change: l.sparkline?.totalChange ?? 0 });
      }
      return true;
    } catch (e) {
      logNinja(`${type} が取れない${retry ? " (取り直しも)" : ""}: ${String(e).slice(0, 120)}`);
      return false;
    }
  };
  const types = NINJA_TYPES;
  const miss: string[] = [];
  for (let i = 0; i < types.length; i += 4) {
    const got = await Promise.all(types.slice(i, i + 4).map((t) => one(t, false)));
    types.slice(i, i + 4).forEach((t, k) => { if (!got[k]) miss.push(t); });
  }
  for (const type of miss) {
    if (await one(type, true)) continue;
    failed.push(type);
    if (last?.league === league) rows.push(...last.rows.filter((r) => r.type === type));
  }
  if (!(exalted > 0) || !(chaos > 0)) throw new Error("poe.ninja の神のレートが取れません");
  return { league, at: Date.now(), exalted, chaos, rows, failed, icons };
}

let last: NinjaEconomy | null = null;
let inFlight: Promise<NinjaEconomy | null> | null = null;

/** poe.ninja の相場。1 時間以内の結果は使い回す (force で取り直す)。アプリでなければサーバーの表 (無ければ null) */
export function getNinjaEconomy(force = false): Promise<NinjaEconomy | null> {
  if (!force && last && Date.now() - last.at < NINJA_TTL_MS) return Promise.resolve(last);
  const get = isTauriRuntime() ? fetchAll : () => fetchRankingTable<NinjaEconomy>();
  inFlight ??= get().then((e) => (last = e ?? last)).finally(() => { inFlight = null; });
  return inFlight;
}

const RATE_OF = (e: NinjaEconomy, cur: string): number | null => (cur === "divine" ? 1 : cur === "exalted" ? 1 / e.exalted : cur === "chaos" ? 1 / e.chaos : null);

/** 表の行 (A-13)。itemId は 7 日の線を結ぶ番号 (この結果の中だけ) */
export function ninjaRanked(e: NinjaEconomy): RankedItem[] {
  return e.rows
    .filter((r) => r.id !== "divine" && r.id !== "exalted" && r.id !== "chaos")
    .map((r, i) => {
      const div = RATE_OF(e, r.maxCurrency ?? "");
      // maxVolumeRate = その通貨 1 個で買える数 → 1 個 = 1/rate その通貨
      const pay: BestPay | null = div != null && r.maxRate && r.maxRate > 0 && (r.maxCurrency === "chaos" || r.maxCurrency === "divine" || r.maxCurrency === "exalted")
        ? { currency: r.maxCurrency, perUnit: 1 / r.maxRate, exalted: (div / r.maxRate) * e.exalted }
        : null;
      return {
        apiId: r.id, itemId: i + 1, text: r.name, icon: r.image, categoryApiId: r.type, groupId: shownGroupOf(r.name, r.type) ?? `n:${r.type}`, subJa: exchangeSubJaOf(r.name),
        exaltedPrice: r.divine * e.exalted, divinePrice: r.divine, chaosPrice: r.divine * e.chaos, bestPay: pay, bestPayAny: pay,
      };
    })
    .sort((a, b) => b.exaltedPrice - a.exaltedPrice);
}

/** 行の 7 日の線 (itemId → 線) */
export function ninjaTrends(e: NinjaEconomy, ranked: RankedItem[]): Map<number, ItemTrend> {
  const byId = new Map(e.rows.map((r) => [r.id, r]));
  const out = new Map<number, ItemTrend>();
  for (const p of ranked) {
    const r = byId.get(p.apiId);
    if (r && r.spark.length >= 2) out.set(p.itemId, { spark: r.spark, changePct: r.change });
  }
  return out;
}

/** 基準のレート 3 本の 7 日 (神→高貴 = 高貴の線の逆、神→カオス = カオスの線の逆、カオス→高貴 = カオス ÷ 高貴) */
export function ninjaBaseTrends(e: NinjaEconomy): { dve: ItemTrend | null; dvc: ItemTrend | null; cve: ItemTrend | null } {
  const sp = (id: string): number[] => e.rows.find((r) => r.id === id)?.spark ?? [];
  const ex = sp("exalted"), ch = sp("chaos");
  const mk = (s: number[]): ItemTrend | null => (s.length >= 2 ? { spark: s, changePct: (s[s.length - 1]! / s[0]! - 1) * 100 } : null);
  return {
    dve: mk(ex.map((v) => 1 / v)),
    dvc: mk(ch.map((v) => 1 / v)),
    cve: ex.length === ch.length ? mk(ch.map((v, i) => v / ex[i]!)) : null,
  };
}

/** 相場ストアの形 (今の形 = 品の id と高貴建ての値段、読む側は触らない、A-10) */
export function ninjaMarket(e: NinjaEconomy): { leagues: League[]; items: CurrencyItem[] } {
  const league: League = {
    Value: e.league, IsCurrent: true, DivinePrice: e.exalted, ChaosDivinePrice: e.chaos,
    BaseCurrencyApiId: "exalted", BaseCurrencyText: "Exalted Orb", BaseCurrencyIconUrl: e.icons.exalted,
    ExaltedCurrencyText: "Exalted Orb", ExaltedCurrencyIconUrl: e.icons.exalted,
    DivineCurrencyText: "Divine Orb", DivineCurrencyIconUrl: e.icons.divine,
    ChaosCurrencyText: "Chaos Orb", ChaosCurrencyIconUrl: e.icons.chaos,
  };
  // ItemId は poe2scout の番号でないので 0 (取引所のペアのレートは引かない、services/trade2/exchange)
  const items: CurrencyItem[] = e.rows.map((r) => ({ ItemId: 0, CategoryApiId: r.type, Text: r.name, Name: null, Type: null, ApiId: r.id, CurrentPrice: r.divine * e.exalted, IconUrl: r.image }));
  return { leagues: [league], items };
}
