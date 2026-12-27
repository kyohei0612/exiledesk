/**
 * 相場ストア — アプリ全体で 1 つ (2026-09-12)。値はランキングの表 1 つから作る (engine.md E-07、12-21 オーナー「ウェブ相場はランキングを参照するから
 * 参照先がちがうね整理しようか」): 既定はサーバーの /ranking.json (services/market/ranking.ts) を ninjaMarket で今の形に。
 * アプリの読み口 (setMarketLoader、src/main.ts) も同じ表 (ninja-economy.ts の getNinjaEconomy = /ranking.json) を渡す (12-21 に直の取りを消した)
 *
 * カレンシーランキングと「ヴァールの天秤」の各ツールが同じリーグ一覧 / 価格表を共有する。
 *   - 現行リーグ (IsCurrent かつ非 HC) の全アイテム価格 (高貴建て) を保持
 *   - ensureMarket(): 未取得か 30 分より古ければ取り直す (各画面は起動時にこれを呼ぶだけ)
 *   - adopt(): カレンシーランキングが同じリーグを取った時にその結果を流用する (二重取得しない)
 *   - priceOf(apiId) / uniquePriceOf(nameEn) / rates: ツール側の素材価格・換算に使う
 * オーナー指示 (2026-09-12): 「カレンシーの管理がそのまま素材に自動反映される」ように、手入力は相場が無い物だけにする。
 */
import { computed, ref } from "vue";
import type { CurrencyItem, League, PayOption } from "../api/poe2scout";
import { fetchRankingTable } from "../services/market/ranking";
import { ninjaMarket } from "../services/market/ninja-table";
import type { ExaltedRates } from "../services/trade2/pricing";

export const MARKET_MAX_AGE_MS = 30 * 60 * 1000;

const leagues = ref<League[]>([]);
const league = ref<League | null>(null);
const items = ref<CurrencyItem[]>([]);
const fetchedAt = ref<number | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);
let inFlight: Promise<void> | null = null;

function pickCurrent(list: League[]): League | null {
  return list.find((l) => l.IsCurrent && !l.Value.startsWith("HC")) ?? list[0] ?? null;
}

/**
 * 相場をよそから受け取る仕組み (2026-10-10)。null を返したら既定 = ランキングの表 (/ranking.json → 控え /ranking-fallback.json)。
 * poe2scout へは落ちない (12-21 に消した。取るのはサーバーだけ = Y-42)
 */
type MarketLoader = () => Promise<{ leagues: League[]; items: CurrencyItem[] } | null>;
let loader: MarketLoader | null = null;
export function setMarketLoader(fn: MarketLoader): void { loader = fn; }

async function load(): Promise<void> {
  loading.value = true;
  try {
    const got = loader ? await loader() : null;
    if (got && got.items.length) {
      leagues.value = got.leagues;
      league.value = pickCurrent(got.leagues);
      items.value = got.items;
      fetchedAt.value = Date.now();
      error.value = null;
      return;
    }
    const t = await fetchRankingTable();
    if (!t) throw new Error("相場の表 (/ranking.json) が取れません");
    const m = ninjaMarket(t);
    leagues.value = m.leagues;
    league.value = pickCurrent(m.leagues);
    items.value = m.items;
    fetchedAt.value = Date.now();
    error.value = null;
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  } finally {
    loading.value = false;
  }
}

/** 未取得 or 古ければ取得。同時に呼ばれても 1 回しか走らない。 */
export function ensureMarket(maxAgeMs = MARKET_MAX_AGE_MS): Promise<void> {
  const fresh = fetchedAt.value != null && Date.now() - fetchedAt.value < maxAgeMs && items.value.length > 0;
  if (fresh) return Promise.resolve();
  if (!inFlight) {
    inFlight = load().finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}

/** 強制再取得 (ツール側の「更新」用) */
export function refreshMarket(): Promise<void> {
  fetchedAt.value = null;
  return ensureMarket();
}

/**
 * 他画面 (カレンシーランキング) が取った結果を流用する。現行リーグと同じリーグの時だけ採用。
 * ランキングは別リーグも選べるので、リーグ名が違えば無視する。
 */
export function adoptMarket(list: League[], leagueValue: string, fetched: CurrencyItem[]): void {
  if (list.length) leagues.value = list;
  const cur = pickCurrent(list.length ? list : leagues.value);
  if (!cur || cur.Value !== leagueValue) return;
  league.value = cur;
  items.value = fetched;
  fetchedAt.value = Date.now();
  error.value = null;
}

/** poe2scout の ApiId → ItemId (取引所ペアの問い合わせに使う) */
export function itemIdOf(apiId: string): number | null {
  const hit = items.value.find((it) => it.ApiId === apiId);
  return hit ? hit.ItemId : null;
}

/** 見つけた行の相場 (無い / 0 以下は null) */
const positivePrice = (hit: { CurrentPrice?: unknown } | undefined): number | null => (hit && typeof hit.CurrentPrice === "number" && hit.CurrentPrice > 0 ? hit.CurrentPrice : null);

export function priceOf(apiId: string): number | null {
  return positivePrice(items.value.find((it) => it.ApiId === apiId));
}

/** 通貨別の今の値 (天秤の素材の行だけ。無ければ空、A-33 12-27) */
export function paysOf(apiId: string | null | undefined): PayOption[] {
  if (!apiId) return [];
  return items.value.find((it) => it.ApiId === apiId)?.Pays ?? [];
}

/** 英語名そのままで相場を引く (services/htc/prices.ts のエンジンの価格表)。見つからない / 0 以下は null */
export function priceByText(textEn: string): number | null {
  return positivePrice(items.value.find((it) => it.Text === textEn));
}

/**
 * 英語表記そのままで ApiId を引く。poe2scout の ApiId のスラッグが分からない物に使う
 * (2026-09-19: "Thaumaturgic Flux (Level 20)" の ApiId が不明だったため)。
 */
export function apiIdByText(textEn: string): string | null {
  const hit = items.value.find((it) => it.ApiId && it.Text === textEn);
  return hit?.ApiId ?? null;
}

/** ユニーク (ApiId 無し) を英名の先頭一致で引く。poe2scout の Text は "名前 ベース" 形式 */
export function uniquePriceOf(nameEn: string | null): number | null {
  if (!nameEn) return null;
  const hit = items.value.find((it) => !it.ApiId && it.Text.startsWith(nameEn));
  return hit && typeof hit.CurrentPrice === "number" && hit.CurrentPrice > 0 ? hit.CurrentPrice : null;
}

const rates = computed<ExaltedRates>(() => {
  const l = league.value;
  const divine = l?.DivinePrice || 1;
  const chaos = l && l.ChaosDivinePrice ? divine / l.ChaosDivinePrice : 1;
  const others: Record<string, number> = {};
  for (const it of items.value) {
    if (it.ApiId && typeof it.CurrentPrice === "number") others[it.ApiId] = it.CurrentPrice;
  }
  return { divine, chaos, others };
});

const fetchedLabel = computed<string>(() => {
  const t = fetchedAt.value;
  if (!t) return "未取得";
  const d = new Date(t);
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")} 取得`;
});

/** 取引所 (trade2) に渡すリーグ名。未取得なら Standard (アプリ全体でこれ) */
const tradeLeague = computed(() => league.value?.Value ?? "Standard");

export const marketStore = {
  leagues,
  league,
  tradeLeague,
  items,
  fetchedAt,
  fetchedLabel,
  loading,
  error,
  rates,
  ensureMarket,
  refreshMarket,
  adoptMarket,
  priceOf,
  paysOf,
  itemIdOf,
  apiIdByText,
  uniquePriceOf,
};
