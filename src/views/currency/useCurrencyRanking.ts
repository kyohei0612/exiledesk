/**
 * カレンシーランキングの取得・状態 (poe2scout)
 *
 * CurrencyRanking.vue から切り出し (2026-09-07)。
 *   - refresh(): リーグ一覧 → 価格 / 24h 履歴 / スナップショット時刻 → 基準レート 7 日 → 表示中の 7 日
 *   - filteredRanking: カテゴリ + 検索で絞り、神換算降順
 *   - 前回表示の保存 / カテゴリ集計 / 絞り込み / 7 日の並列取得は [[currency-ranking-cache.ts]] (2026-09-26 分割)
 * 決まり: A-11 (取り直しと保存)・A-12 (リーグは今のリーグだけ)・A-17 (7 日は見える分だけ・1 時間使い回す)
 * リーグは今のリーグ (IsCurrent かつ HC でない) だけ。選びは無い (オーナー 2026-12-21「旧リーグは削除しておk」)
 */
import { recordHistory } from "../../services/history";
import { computed, reactive, ref, watch } from "vue";
import {
  fetchItems,
  buildRankedItems,
  fetchSnapshotPairs,
  bestPayByApiId,
  fetchLeagues,
  fetchPriceTrends,
  fetchItemTrend7d,
  fetchLatestSnapshotEpoch,
  type RankedItem,
  type ItemTrend,
  type League,
} from "../../api/poe2scout";
import { adoptMarket } from "../../state/market-store";
import {
  buildCategoryDisplayList,
  fetchTrends7dPooled,
  filterRanking,
  dropSnapshot,
  readSnapshot,
  snapshotRates,
  writeSnapshot,
  type CategoryDisplay,
} from "./currency-ranking-cache";

import { regroupNinja } from "./ninja-categories";
export type { CategoryDisplay } from "./currency-ranking-cache";

export function useCurrencyRanking() {
  const leagues = ref<League[]>([]);
  // 今のリーグ (IsCurrent 非HC) だけ。初期値は空で、保存分 (今のリーグの物だけ) か refresh() が決める
  const league = ref<string>("");
  const divinePrice = ref<number>(1);
  const chaosDivinePrice = ref<number>(1); // 1 神 = X カオス (通常 >1)
  const divineIcon = ref<string>("");
  const chaosIcon = ref<string>("");
  const exaltedIcon = ref<string>("");
  const ranking = ref<RankedItem[]>([]);
  // ItemId → 直近 24 時間トレンド (一括 PriceHistory)。即時フォールバック用。
  const trends = ref<Map<number, ItemTrend>>(new Map());
  // ItemId → 本物の 7 日トレンド (個別履歴を表示中アイテムだけ取得)。reactive で逐次反映。
  const trend7d = reactive(new Map<number, ItemTrend>());
  // 7 日を取りに行った時刻 (取れなかった物も)。同じリーグで 1 時間は取り直さない (A-17)。リーグが替わったら捨てる
  const trend7dAt = new Map<number, number>();
  let trend7dLeague = "";
  /** 画面の取り直しの番号 (後から始めた取り直しがあれば、前の結果は捨てる) */
  let refreshSeq = 0;
  /** 今の表 (ranking) がどのリーグの物か (7 日を取る時、表と違うリーグで取らない) */
  let rankingLeague = "";
  const loading7d = ref(false);
  // 基準レートは「本物の 7 日」を個別履歴から取得 (一括は ~24 時間しか無いため)。
  // 神→高貴 / 神→カオス / カオス→高貴 をそれぞれ別グラフで表示 (オーナー指示 2026-06-04)。
  const divineVsExalted = ref<ItemTrend | null>(null);
  const divineVsChaos = ref<ItemTrend | null>(null);
  const chaosVsExalted = ref<ItemTrend | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const lastUpdated = ref<Date | null>(null);
  // poe2scout の最新スナップショット実時刻 (Epoch 秒)。鮮度の可視化用 (取得 = PC 時刻とは別)。
  const snapshotEpoch = ref<number | null>(null);
  // リーグ自動判定に失敗した時の警告 (前リーグのまま黙って表示する事故を防ぐ)。
  const leagueWarning = ref<string | null>(null);
  // 初期表示は「通貨 (currency)」固定 (オーナー指示 2026-05-22: 通貨欄はルーン/ジェム/エッセンスを混ぜない)
  // 2026-09-09: 既定はゲーム内取引所の「カレンシー」(x:Currency)
  const categoryFilter = ref<string>("n:Currency");
  const searchQuery = ref<string>("");

  /** 表示中の内容が前回の保存分か (更新が終わるまで true)。画面に「前回のデータ」と出す */
  const fromCache = ref(false);
  /** 自動更新を見送った理由 (画面に出す) */
  const autoNote = ref("");

  /**
   * タブを開いた時の自動更新の最短間隔 (オーナー指示 2026-09-17: 取引履歴と同じ作りに)。
   *
   * poe2scout は公開されている制限が無いので、こちらで礼儀として間隔を決める。
   * 1 回の更新でリーグ一覧 + 価格表 + 履歴 + 基準レート 3 本と、それなりに叩くため。
   */
  const AUTO_MIN_GAP_MS = 5 * 60_000;
  /** 前回の取得結果を保存する (中身は currency-ranking-cache.ts の writeSnapshot) */
  function saveSnapshot() {
    writeSnapshot({
      league: league.value,
      leagues: leagues.value,
      ranking: ranking.value,
      snapshotEpoch: snapshotEpoch.value,
      divinePrice: divinePrice.value,
      chaosDivinePrice: chaosDivinePrice.value,
    });
  }

  /**
   * タブを開いた時に呼ぶ。前回の取得から AUTO_MIN_GAP_MS 経っていれば更新し、
   * 経っていなければ理由だけ出して何もしない。手動の「更新」ボタンはこの制限を受けない。
   */
  async function refreshIfStale(): Promise<void> {
    if (loading.value) return;
    const last = lastUpdated.value?.getTime() ?? 0;
    const waitMs = AUTO_MIN_GAP_MS - (Date.now() - last);
    if (last > 0 && waitMs > 0) {
      const m = Math.ceil(waitMs / 60_000);
      autoNote.value = `自動更新は見送り (前回から 5 分空けます · あと ${m} 分)`;
      return;
    }
    autoNote.value = "";
    await refresh();
  }

  /** 起動直後に前回の内容を出す (この後 refresh() が上書きする) */
  function hydrateFromCache() {
    try {
      // リーグの選びを外した (2026-12-21)。前の版が覚えていた「選んだ時の今のリーグ」の鍵は消す
      localStorage.removeItem(LEAGUE_AT_KEY_OLD);
    } catch {
      /* 消せなくても使わない */
    }
    try {
      const snap = readSnapshot();
      if (!snap) return;
      const list = Array.isArray(snap.leagues) ? snap.leagues : [];
      // 保存した時の今のリーグの物だけ使う (前のリーグの写しは捨てる)
      const sel = currentOf(list);
      if (!sel || sel.Value !== snap.league) {
        dropSnapshot();
        return;
      }
      leagues.value = list;
      league.value = sel.Value;
      applyLeagueIcons(sel);
      // 換算はこの保存分のリーグのレートで (A-14)。保存に無ければ行から作る。作れなければ出さない
      const rates = snapshotRates(snap);
      if (!rates) return;
      divinePrice.value = rates.divine;
      chaosDivinePrice.value = rates.chaosDivine;
      ranking.value = regroupNinja(snap.ranking); // 分類は poe.ninja の 15 個 (A-18)
      rankingLeague = snap.league ?? "";
      snapshotEpoch.value = snap.snapshotEpoch ?? null;
      lastUpdated.value = new Date(snap.savedAt);
      fromCache.value = true;
    } catch {
      /* 壊れていたら無視して普通に取得する */
    }
  }

  /** 表示用: 7 日があれば優先、無ければ 24 時間にフォールバック。 */
  function rowTrend(p: RankedItem): ItemTrend | undefined {
    return trend7d.get(p.itemId) ?? trends.value.get(p.itemId);
  }
  /** その行の線が本物の 7 日か (false = 直近 24 時間で描いている) */
  function rowTrendIs7d(p: RankedItem): boolean {
    return trend7d.has(p.itemId);
  }

  function applyLeagueIcons(l: League) {
    divineIcon.value = l.DivineCurrencyIconUrl || "";
    chaosIcon.value = l.ChaosCurrencyIconUrl || "";
    exaltedIcon.value = l.ExaltedCurrencyIconUrl || l.BaseCurrencyIconUrl || "";
  }

  /** 前の版のリーグの選びの控え (起動時に消すだけ) */
  const LEAGUE_AT_KEY_OLD = "exiledesk.currency.league-at";

  /** 今のリーグ (ソフトコア) */
  function currentOf(list: League[]): League | undefined {
    return list.find((l) => l.IsCurrent && !l.Value.startsWith("HC"));
  }
  /**
   * リーグ一覧を取り直し、今のリーグ (現行非HC) を返す。レートは結果を出す時に反映 (A-14)。
   * 一覧が取れない時は undefined (league は保存分の今のリーグのまま)。今のリーグが無い時は league を空にする
   */
  async function syncLeagues(): Promise<League | undefined> {
    let list: League[] = [];
    try {
      list = await fetchLeagues();
      leagues.value = list;
    } catch (e) {
      console.warn("Failed to load leagues:", e);
      leagueWarning.value = "リーグ一覧を取得できませんでした。表示中のデータは前回リーグの可能性があります。";
    }
    if (!list.length) return undefined;
    const cur = currentOf(list);
    if (!cur) {
      league.value = "";
      leagueWarning.value = "今のリーグを判定できませんでした (poe2scout のリーグ一覧に今のソフトコアのリーグがありません)。";
      return undefined;
    }
    // 新しいリーグ (1.0 など) が始まったら付け替える。前のリーグの表と写しは捨てる (2026-12-21 G-07)
    if (league.value && league.value !== cur.Value) clearRanking();
    league.value = cur.Value;
    leagueWarning.value = null;
    applyLeagueIcons(cur);
    return cur;
  }

  /** 前のリーグの表と写しを捨てる (今のリーグが替わった時) */
  function clearRanking() {
    ranking.value = [];
    rankingLeague = "";
    fromCache.value = false;
    divineVsExalted.value = null;
    divineVsChaos.value = null;
    chaosVsExalted.value = null;
    dropSnapshot();
  }

  /** 基準レート 3 本の「本物 7 日」を個別履歴から取得。任意表示なので失敗は無視。 */
  function loadBaseRateTrends(lg: string, dId: number | null, cId: number | null) {
    void Promise.all([
      dId != null ? fetchItemTrend7d(lg, dId) : Promise.resolve(null),
      dId != null ? fetchItemTrend7d(lg, dId, "chaos") : Promise.resolve(null),
      cId != null ? fetchItemTrend7d(lg, cId) : Promise.resolve(null),
    ]).then(([dve, dvc, cve]) => {
      // リーグが切り替わっていなければ反映 (古い応答の取り違え防止)
      if (league.value === lg) {
        divineVsExalted.value = dve;
        divineVsChaos.value = dvc;
        chaosVsExalted.value = cve;
      }
    });
  }

  /**
   * 起動時・更新ボタン・リーグ切替の全経路で呼ぶ。毎回リーグ一覧 → 価格 / 履歴を取り直す
   * (「立ち上げ時」も「更新」も常に最新を取得する、no-store と併用)。
   */
  async function refresh() {
    const seq = ++refreshSeq;
    let lg = league.value;
    /** 後から別の取り直しが始まった・リーグを替えた時は、この取り直しの結果を捨てる */
    const stale = () => seq !== refreshSeq || league.value !== lg;
    loading.value = true;
    error.value = null;
    try {
      const sel = (await syncLeagues()) ?? leagues.value.find((l) => l.Value === league.value);
      if (seq !== refreshSeq) return;
      lg = league.value;
      // 今のリーグが分からない時は取らない (帯は syncLeagues が出す)
      if (!lg) {
        if (!leagueWarning.value) leagueWarning.value = "今のリーグを判定できませんでした。";
        return;
      }
      // 換算はこのリーグのレートで (A-14)。一覧が取れずリーグも分からなければ今の値のまま
      const dp = sel ? sel.DivinePrice || 1 : divinePrice.value;
      const cdp = sel ? sel.ChaosDivinePrice || 1 : chaosDivinePrice.value;
      // 履歴 / 時刻は任意なので失敗しても本体は出す
      const [items, trendMap, snapEpoch, pairs] = await Promise.all([
        fetchItems(lg),
        fetchPriceTrends(lg).catch((e) => {
          console.warn("Failed to load price trends:", e);
          return new Map<number, ItemTrend>();
        }),
        fetchLatestSnapshotEpoch(lg),
        // 一番安く交換できる通貨 (取れなければ相場の値段で出す)
        fetchSnapshotPairs(lg).catch((e) => {
          console.warn("Failed to load snapshot pairs:", e);
          return [];
        }),
      ]);
      // 取っている間にリーグを替えた・別の取り直しが始まった → 古い結果は表にも保存にも書かない
      if (stale()) return;
      snapshotEpoch.value = snapEpoch;
      // 2026-09-12: 取った価格表を相場ストアに流し、ヴァールの天秤の素材価格に流用する (二重取得しない)
      adoptMarket(leagues.value, lg, items);
      const ranked = buildRankedItems(items, dp, cdp);
      const rates = { chaos: cdp > 0 ? dp / cdp : 0, divine: dp };
      const exMap = new Map(ranked.map((r) => [r.apiId, r.exaltedPrice]));
      const best = bestPayByApiId(pairs, exMap, rates);
      const bestAny = bestPayByApiId(pairs, exMap, rates, true);
      for (const r of ranked) {
        r.bestPay = best.get(r.apiId) ?? null;
        r.bestPayAny = bestAny.get(r.apiId) ?? null;
      }
      divinePrice.value = dp;
      chaosDivinePrice.value = cdp;
      ranking.value = regroupNinja(ranked);
      rankingLeague = lg;
      trends.value = trendMap;
      lastUpdated.value = new Date();
      // 履歴 (2026-09-30): 取った相場 (件数が多いので ID・値段・一番安い払い方だけ)
      recordHistory("currency-ranking", "refresh", { league: lg, divine: dp, chaosDivine: cdp, items: ranked.map((r) => ({ id: r.apiId, ex: r.exaltedPrice, pay: r.bestPay })) });
      fromCache.value = false;
      saveSnapshot();

      // 神 / カオス の ItemId はリーグごとに異なるため動的に控える
      const dId = items.find((x) => x.ApiId === "divine")?.ItemId ?? null;
      const cId = items.find((x) => x.ApiId === "chaos")?.ItemId ?? null;
      loadBaseRateTrends(lg, dId, cId);
      void load7dForVisible();
    } catch (e) {
      if (!stale()) error.value = e instanceof Error ? e.message : String(e);
    } finally {
      if (seq === refreshSeq) loading.value = false;
    }
  }

  /** 7 日を取り直さない間 (A-17) */
  const TREND7D_TTL_MS = 60 * 60_000;
  /** 「すべて」の時に 7 日を取るのは上から何品まで (A-17) */
  const TREND7D_ALL_MAX = 50;

  /**
   * 見えている行 (選んだ分類の行。「すべて」の時は上から 50 品) の「本物 7 日」を個別履歴から並列取得し reactive Map へ逐次反映。
   * 同じリーグで 1 時間以内に取りに行った物は取り直さない (refresh でも捨てない)。リーグが替わったら捨てる・中断。
   */
  async function load7dForVisible() {
    const lg = league.value;
    if (!lg || lg !== rankingLeague) return;
    if (trend7dLeague !== lg) {
      trend7d.clear();
      trend7dAt.clear();
      trend7dLeague = lg;
    }
    const now = Date.now();
    const rows = categoryFilter.value === "all" ? filteredRanking.value.slice(0, TREND7D_ALL_MAX) : filteredRanking.value;
    const todo = rows.map((p) => p.itemId).filter((id) => now - (trend7dAt.get(id) ?? 0) >= TREND7D_TTL_MS);
    if (!todo.length) return;
    for (const id of todo) trend7dAt.set(id, now);
    loading7d.value = true;
    await fetchTrends7dPooled(
      lg,
      todo,
      () => league.value === lg,
      // 取れなかった物も取りに行った時刻は残す (1 時間は叩き直さない)
      (id, t) => {
        if (t) trend7d.set(id, t);
      },
    );
    if (league.value === lg) loading7d.value = false;
  }

  /** カテゴリ別の表示用リスト (集計は currency-ranking-cache.ts) */
  const categoryDisplayList = computed<CategoryDisplay[]>(() => buildCategoryDisplayList(ranking.value));

  const filteredRanking = computed(() => filterRanking(ranking.value, categoryFilter.value, searchQuery.value));

  // カテゴリ切替時、新たに表示されるアイテムの 7 日トレンドを取得 (取得済みはスキップ)
  watch(categoryFilter, () => {
    void load7dForVisible();
  });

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
    loading7d,
    divineVsExalted,
    divineVsChaos,
    chaosVsExalted,
    loading,
    error,
    lastUpdated,
    snapshotEpoch,
    leagueWarning,
    categoryFilter,
    searchQuery,
    categoryDisplayList,
    filteredRanking,
    rowTrend,
    rowTrendIs7d,
    refresh,
  };
}
