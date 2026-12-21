/**
 * カレンシーランキングの取得・状態 (poe.ninja の economy、A-10。2026-12-21 に poe2scout から乗せ替え)
 *
 * CurrencyRanking.vue から切り出し (2026-09-07)。
 *   - refresh(): poe.ninja の今のリーグと分類ごとの値 (ninja-economy.ts、1 時間使い回し) → 表・7 日の線・基準のレート
 *   - filteredRanking: カテゴリ + 検索で絞り、神換算降順
 *   - 前回表示の保存 / カテゴリ集計 / 絞り込みは [[currency-ranking-cache.ts]]
 * 決まり: A-11 (取り直しは 1 時間空けて、前回を保存)・A-12 (リーグは今のリーグだけ)・A-17 (7 日の線は poe.ninja の線)
 * リーグは今のリーグ (poe.ninja の索引あり・HC でない・Standard でない) だけ。選びは無い (オーナー 2026-12-21「旧リーグは削除しておk」)
 * Web のランキング (2026-12-21、A-19) も同じ物を使う。Web はサーバーの表 (/ranking.json) を読み、相場ストアには流さない (adoptMarket: false。
 * Web の相場ストアは /boot.json の物のまま、付け替えは engine の相場の取り方の段取り。A-19)
 */
import { recordHistory } from "../../services/history";
import { computed, ref } from "vue";
import type { ItemTrend, League, RankedItem } from "../../api/poe2scout";
import { adoptMarket } from "../../state/market-store";
import { tr } from "../../i18n/lang";
import { isTauriRuntime } from "../../utils/isTauriRuntime";
import { buildCategoryDisplayList, filterRanking, dropSnapshot, readSnapshot, snapshotRates, writeSnapshot, type CategoryDisplay } from "./currency-ranking-cache";
import { regroupShown } from "./ninja-categories";
import { ninjaTypeLabel } from "./currency-ranking-cache";
import { getNinjaEconomy, ninjaBaseTrends, ninjaMarket, ninjaRanked, ninjaTrends, NINJA_TTL_MS } from "./ninja-economy";
export type { CategoryDisplay } from "./currency-ranking-cache";

export function useCurrencyRanking(opts: { /** 取った値を相場ストアにも流す (アプリ = true、Web = false) */ adoptMarket?: boolean } = {}) {
  const adopt = opts.adoptMarket ?? true;
  const leagues = ref<League[]>([]);
  // 今のリーグだけ。初期値は空で、保存分 (今のリーグの物だけ) か refresh() が決める
  const league = ref<string>("");
  const divinePrice = ref<number>(1);
  const chaosDivinePrice = ref<number>(1); // 1 神 = X カオス (通常 >1)
  const divineIcon = ref<string>("");
  const chaosIcon = ref<string>("");
  const exaltedIcon = ref<string>("");
  const ranking = ref<RankedItem[]>([]);
  // itemId → 7 日の線 (poe.ninja の sparkline、A-17)
  const trends = ref<Map<number, ItemTrend>>(new Map());
  /** 画面の取り直しの番号 (後から始めた取り直しがあれば、前の結果は捨てる) */
  let refreshSeq = 0;
  // 基準のレート 3 本の 7 日 (神→高貴 / 神→カオス / カオス→高貴。オーナー指示 2026-06-04)
  const divineVsExalted = ref<ItemTrend | null>(null);
  const divineVsChaos = ref<ItemTrend | null>(null);
  const chaosVsExalted = ref<ItemTrend | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const lastUpdated = ref<Date | null>(null);
  // 取れなかった分類・今のリーグが分からない時の帯 (前リーグのまま黙って表示する事故を防ぐ)
  const leagueWarning = ref<string | null>(null);
  // 既定は「カレンシー」(A-18)
  const categoryFilter = ref<string>("c:Currency");
  const searchQuery = ref<string>("");

  /** 表示中の内容が前回の保存分か (更新が終わるまで true)。画面に「前回のデータ」と出す */
  const fromCache = ref(false);
  /** 自動更新を見送った理由 (画面に出す) */
  const autoNote = ref("");

  /** 前回の取得結果を保存する (中身は currency-ranking-cache.ts の writeSnapshot) */
  function saveSnapshot() {
    writeSnapshot({
      league: league.value,
      leagues: leagues.value,
      ranking: ranking.value,
      snapshotEpoch: null,
      divinePrice: divinePrice.value,
      chaosDivinePrice: chaosDivinePrice.value,
    });
  }

  /**
   * タブを開いた時に呼ぶ。前回の取得から 1 時間経っていれば取り直す (A-11。poe.ninja の値は 1 時間に 1 回くらいしか動かない)。
   * 経っていなければ理由だけ出して何もしない。手動の「更新」ボタンはこの制限を受けない。
   */
  async function refreshIfStale(): Promise<void> {
    if (loading.value) return;
    const last = lastUpdated.value?.getTime() ?? 0;
    const waitMs = NINJA_TTL_MS - (Date.now() - last);
    if (last > 0 && waitMs > 0) {
      const min = Math.ceil(waitMs / 60_000);
      autoNote.value = tr(`自動更新は見送り (前回から 1 時間空けます · あと ${min} 分)`, `Auto refresh skipped (waits 1 hour since the last fetch · ${min} min left)`);
      return;
    }
    autoNote.value = "";
    await load(false);
  }

  /** 起動直後に前回の内容を出す (この後 refresh() が上書きする) */
  function hydrateFromCache() {
    try {
      const snap = readSnapshot();
      if (!snap) return;
      const list = Array.isArray(snap.leagues) ? snap.leagues : [];
      const sel = list.find((l) => l.Value === snap.league);
      if (!sel) {
        dropSnapshot();
        return;
      }
      leagues.value = list;
      league.value = sel.Value;
      applyLeagueIcons(sel);
      // 換算はこの保存分のレートで (A-14)。作れなければ出さない
      const rates = snapshotRates(snap);
      if (!rates) return;
      divinePrice.value = rates.divine;
      chaosDivinePrice.value = rates.chaosDivine;
      ranking.value = regroupShown(snap.ranking); // 見せる分類 (コンテンツごと、A-18)
      lastUpdated.value = new Date(snap.savedAt);
      fromCache.value = true;
    } catch {
      /* 壊れていたら無視して普通に取得する */
    }
  }

  /** 行の 7 日の線 (poe.ninja の線が無い品は無し) */
  function rowTrend(p: RankedItem): ItemTrend | undefined {
    return trends.value.get(p.itemId);
  }

  function applyLeagueIcons(l: League) {
    divineIcon.value = l.DivineCurrencyIconUrl || "";
    chaosIcon.value = l.ChaosCurrencyIconUrl || "";
    exaltedIcon.value = l.ExaltedCurrencyIconUrl || l.BaseCurrencyIconUrl || "";
  }

  /** 前のリーグの表と写しを捨てる (今のリーグが替わった時) */
  function clearRanking() {
    ranking.value = [];
    trends.value = new Map();
    fromCache.value = false;
    divineVsExalted.value = null;
    divineVsChaos.value = null;
    chaosVsExalted.value = null;
    dropSnapshot();
  }

  /** 「更新」ボタン: 使い回さずに取り直す */
  function refresh(): Promise<void> {
    return load(true);
  }

  async function load(force: boolean) {
    const seq = ++refreshSeq;
    loading.value = true;
    error.value = null;
    try {
      const e = await getNinjaEconomy(force);
      if (seq !== refreshSeq) return;
      if (!e) {
        // アプリは poe.ninja を直に、Web はサーバーの表 (/ranking.json) を読む。表がまだ無い・落ちている時
        error.value = isTauriRuntime() ? tr("相場はアプリでだけ取れます (poe.ninja)", "Prices are only available in the app (poe.ninja)") : tr("相場の表をサーバーから読めませんでした (まだ作られていないか、落ちています)", "Could not load the price table from the server (not built yet, or down)");
        return;
      }
      // 新しいリーグが始まったら付け替える。前のリーグの表と写しは捨てる (A-12)
      if (league.value && league.value !== e.league) clearRanking();
      league.value = e.league;
      leagueWarning.value = e.failed.length
        ? tr(`poe.ninja から取れなかった分類があります: ${e.failed.map(ninjaTypeLabel).join("・")} (その分類の品は出ていません)`, `Some categories could not be loaded from poe.ninja: ${e.failed.map(ninjaTypeLabel).join(", ")} (their items are not shown)`)
        : null;
      const m = ninjaMarket(e);
      leagues.value = m.leagues;
      applyLeagueIcons(m.leagues[0]!);
      // 相場ストアにも流す (ヴァールの天秤の素材の値段と同じ表、A-10)
      if (adopt) adoptMarket(m.leagues, e.league, m.items);
      const ranked = ninjaRanked(e);
      divinePrice.value = e.exalted;
      chaosDivinePrice.value = e.chaos;
      ranking.value = ranked;
      trends.value = ninjaTrends(e, ranked);
      const b = ninjaBaseTrends(e);
      divineVsExalted.value = b.dve;
      divineVsChaos.value = b.dvc;
      chaosVsExalted.value = b.cve;
      lastUpdated.value = new Date(e.at);
      // 履歴 (2026-09-30): 取った相場 (件数が多いので ID・値段・推奨の通貨だけ)
      recordHistory("currency-ranking", "refresh", { league: e.league, divine: e.exalted, chaosDivine: e.chaos, items: ranked.map((r) => ({ id: r.apiId, ex: r.exaltedPrice, pay: r.bestPay })) });
      fromCache.value = false;
      saveSnapshot();
    } catch (err) {
      if (seq === refreshSeq) error.value = err instanceof Error ? err.message : String(err);
    } finally {
      if (seq === refreshSeq) loading.value = false;
    }
  }

  /** カテゴリ別の表示用リスト (集計は currency-ranking-cache.ts) */
  const categoryDisplayList = computed<CategoryDisplay[]>(() => buildCategoryDisplayList(ranking.value));

  const filteredRanking = computed(() => filterRanking(ranking.value, categoryFilter.value, searchQuery.value));

  hydrateFromCache();

  return {
    fromCache,
    autoNote,
    refreshIfStale,
    league,
    divinePrice,
    chaosDivinePrice,
    divineIcon,
    chaosIcon,
    exaltedIcon,
    ranking,
    divineVsExalted,
    divineVsChaos,
    chaosVsExalted,
    loading,
    error,
    lastUpdated,
    leagueWarning,
    categoryFilter,
    searchQuery,
    categoryDisplayList,
    filteredRanking,
    rowTrend,
    refresh,
  };
}
