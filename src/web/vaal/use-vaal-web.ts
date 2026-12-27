/**
 * use-vaal-web.ts — Web のヴァールの天秤 (ジェムコラプトの賭け) の画面の状態 (U-49g、12-21 デザイン部長)
 * 計算はジェム部長の部品をそのまま呼ぶだけ (app.md A-30〜A-35、案 F 13bc8cfa1)。ここは並べ方の手伝い:
 *   - 売値は手で打つ (useGemSaleManual)。取引所・門番には送らない
 *   - 道・回数 / 予算は ② の頭の「比べ方」1 か所 (帳簿の道 = 選んだ道、回数 = g.attempts。12-22 に ① から移した)
 *   - 12-22 オーナー: ジェムの値段の単位 (カオス / 神)・③ ④ はジェムの値段 3 つがそろうまで閉じ、そろった後は開いたまま
 *   - 右の札に出す 1 回の数と N 回の数 (やった場合の表の中身を札の中へ)
 *   - U1T (12-21): ジェムを開く 1 つの口 openGem (最近見た・回数・比べ方・前提・道を覚えた形で開く)、「この収支を履歴に残す」。
 *     覚える所はジェム部長の口 (gem-corrupt/vaal-memory.ts) だけを呼ぶ
 */
import { computed, nextTick, ref, shallowRef, watch, type Component, type ComputedRef } from "vue";
import type { RecordHistory, SaleSource } from "../../views/gem-corrupt/gem-sources";
import { useGemCorrupt } from "../../views/gem-corrupt/useGemCorrupt";
import { setManualBasePrice, useGemSaleManual } from "../../views/gem-corrupt/use-gem-sale-manual";
import { saleKeyOf, type EachKey, type RowKey } from "../../views/gem-corrupt/ledger-book";
import type { FavSaleOf, TypedSale } from "../../views/gem-corrupt/vaal-memory";
import { useGemLedger } from "../../views/gem-corrupt/ledger";
import { useExactLedger } from "./ledger-exact";
import { atRun, bestByRun, runProfit, runsOf, budgetRisk, roi, type BudgetRisk, type RouteId, type RouteResult, type SocketPlan } from "../../views/gem-corrupt/model";
import type { GemInfo, SaleKey } from "../../views/gem-corrupt/gem-list";
import { loadSetup, pushHistory, recent, saleCurPref, saveSaleCurPref, saveSetup, touchRecent } from "../../views/gem-corrupt/vaal-memory";
import { vaalCur, vaalTyped } from "./vaal-cur";
import { budgetExaltedOf, defaultBudget, inPick, openShape, type BudgetTyped, type CompareMode } from "../../views/gem-corrupt/open-shape";
import { GEMS } from "../../views/gem-corrupt/gem-list";
import { vaalTab } from "./vaal-tab";
import { displayCurrency, type DisplayCurrency } from "../../state/display-currency";

/** ジェムの値段 3 つを打つ単位 = 1 つずつ 高貴 / カオス / 神 (オーナー 12-22「高貴カオス神で選ばせてそれぞれ反映させてくれ」)。選んだ単位はブラウザに覚える (覚える所はジェム部長の口 vaal-memory の ⑥ だけ、U-49g ⑧) */
export type SaleCurs = Record<SaleKey, DisplayCurrency>;

/**
 * 比べ方・予算 (打った数と単位) の型、予算の既定 (100 神)、ジェムを開いた時の形の決め方は、お気に入りの札 (quickBest) と同じ
 * ジェム部長の口 open-shape.ts (A-36 12-23: 札の数字 = 札を押して開いた計算のタブの答え。前はここと札で別々に決めていてずれた)
 */
export type { BudgetTyped, CompareMode };

/** 結果の行の色分け (出品なしの物は売れないので外れと同じ色、A-34 12-27) */
export const kindOf = (o: { label: string; net: number; unlisted?: string }): OutcomeKind =>
  o.unlisted ? "miss" : outcomeKind(o.label, o.net);
/** 結果の行の色分け (札の細い帯と内訳の印)。hit = 完成品・lost = 破壊・mid = 売れて得・miss = 外れ */
export type OutcomeKind = "hit" | "mid" | "miss" | "lost";
export function outcomeKind(label: string, net: number): OutcomeKind {
  if (/破壊|destroy/i.test(label)) return "lost";
  if (/完成品|finished/i.test(label) && net >= 0) return "hit";
  return net > 0 ? "mid" : "miss";
}

export interface RouteView {
  r: RouteResult;
  per100: number | null;
  /** N 回 (回数で比べる) か予算でやった時。null = 計算できない・予算不足 */
  run: BudgetRisk | null;
  short: boolean;
  best: boolean;
  chosen: boolean;
}

/**
 * アプリが同じ画面を使う時の口 (12-25 アプリの統一、オーナー「違うのはトレードの検索が自動なところ以外は一緒なはず」)。
 * sale = 売値の出どころ (アプリ = 取引所から自動 + 手の値、use-gem-sale-app.ts)、record = 経路の比べを残す口、
 * extras = 取引所の自動検索から来る札だけ (値段の段の頭の「取り直す」・行ごとの捌き速度)。Web は何も渡さない (取引所・Tauri の物を読まない)
 */
export interface VaalAppOptions {
  sale?: SaleSource;
  record?: RecordHistory;
  /** アプリだけの札と、お気に入りの札の売値の出どころ (A-37。Web は渡さない = 覚えた売値) */
  /** gemSide = ジェムの名前の ★ の隣 (アプリの「監視へ +」= A-41、props は gem-en・name-ja) */
  extras?: { head?: Component; row?: Component; gemSide?: Component; favSale?: FavSaleOf; favAge?: (en: string, sockets: SocketPlan) => { at: number | null; stale: boolean } };
}
export function useVaalWeb(opts: VaalAppOptions = {}) {
  const g = useGemCorrupt({ sale: opts.sale ?? useGemSaleManual, record: opts.record });
  /** アプリだけの札 (Web は null) */
  const app = opts.extras ?? null;
  const attempts = g.attempts;
  /** Web の最も得 (n 回の収支の期待値が一番大きい道)。下の webBest を写す。帳簿の道の既定にも使う */
  const webBestId = ref<RouteId | null>(null);
  /** 既定は予算で計算 (覚えの無いジェム・初めての人。回数を選んで覚えている人はその覚えのまま、オーナー 12-23「デフォは予算だろうな」) */
  const compareMode = ref<CompareMode>("budget");
  /**
   * 収支 (帳簿) と「履歴に残す」の回数。回数で比べる時は回数のまま、予算で比べる時は選んだ道が予算でできる回数
   * (前は予算 50000 高貴で約 26 回なのに、収支は前の 100 回のままだった。12-22 総当たり C)。
   * 書く時 (帳簿がジェムの保存した回数を戻す・収支の回数欄) は回数の方へ。
   * ただし回数のプルダウンにある数 (5〜100) だけ。予算の時に帳簿へ残った「予算で回せる回数」(299 など) を
   * ジェムを開き直した時に回数へ戻すと「a299」になり、比べる量のプルダウンが空になっていた (12-22 総当たり2)
   */
  /** 選んだ道 (chosen) は帳簿の後で作るので、帳簿の回数はここから読む (既定が予算になって、作る前に読んで落ちた、12-23) */
  const lateChosen = shallowRef<ComputedRef<RouteView | null> | null>(null);
  /** ジェムを開いている間 (openGem の中と次の刻みまで)。覚える・手入力を消す・帳簿の回数の戻しを止める */
  let restoring = false;
  const ledgerAttempts = computed<number>({
    get: () => (compareMode.value === "budget" ? (lateChosen.value?.value?.run?.attempts ?? 0) : attempts.value),
    set: (n) => {
      // ジェムを開く間は帳簿 (ledger.ts) が残した回数で上書きしない。回数は覚えた設定 (open-shape) の 1 か所
      // (帳簿の回数が設定とずれていると、開いた計算のタブの答えがお気に入りの札と食い違った、A-36 12-23 総当たり)
      if (restoring) return;
      if (compareMode.value !== "budget" && inPick(n)) attempts.value = n;
    },
  });
  const ledger = useGemLedger(g, ledgerAttempts, webBestId);
  /** 収支の表と合計は答えと同じ数え方 (売れた数も期待値・丸めない。オーナー 12-23、ledger-exact.ts) */
  const exact = useExactLedger(g, ledger);

  /**
   * 予算は欄に打った数と単位 (高貴 / カオス / 神) のまま持ち、今のレートで高貴にして計算に入れる (ジェムの値段と同じ考え)。
   * 単位を替えても数はそのまま (20 神 → 20 カオス)。打った数と単位はジェムごとに覚える (vaal-memory の setup、ジェム部長の口)
   */
  const budgetTyped = ref<BudgetTyped>(defaultBudget());
  const budgetExalted = computed(() => budgetExaltedOf(budgetTyped.value));
  /** 予算が空・0 (計算は呼ばず「予算を入れてください」) */
  const budgetEmpty = computed(() => !(budgetExalted.value > 0));
  /**
   * 予算を自分で打った (欄か単位を触った) か、前に打った覚えがあるか。まだなら欄に入れる印 (U-31、既定の 100 神は入れたまま)。
   * 覚えるのは打った後だけ (触る前の既定は残さない = 次に開いても印が出る。オーナー 12-23「前のやつ覚えておくよーにな」)
   */
  const budgetTouched = ref(false);
  const budgetNeed = computed(() => compareMode.value === "budget" && (!budgetTouched.value || budgetEmpty.value));
  /** 表示通貨 100 を高貴にした額 (100 あたりの損益) */
  const hundredEx = computed(() => displayCurrency.fromDisplay(100) ?? 100);
  /** ジェムの値段の単位 (行ごと)。既定は表示通貨が 高貴 / カオス ならそれ、ほかは神 */
  // 天秤では高貴を使わない (表示通貨が高貴でもカオス、前に高貴で覚えた単位もカオスで出す、12-27 vaal-cur.ts)
  const c0: DisplayCurrency = displayCurrency.choice.value === "chaos" || displayCurrency.choice.value === "exalted" ? "chaos" : "divine";
  // 選んだ単位はブラウザに覚える (読み直しで既定に戻っていた、12-22 総当たり J。覚える所はジェム部長の口 vaal-memory)
  const pref = saleCurPref();
  const saleCurs = ref<SaleCurs>({ level21: vaalCur(pref.level21 ?? c0), quality23: vaalCur(pref.quality23 ?? c0), finished: vaalCur(pref.finished ?? c0) });
  watch(saleCurs, (c) => saveSaleCurPref(c));
  /** ジェムの値段が 3 つそろったか */
  const salesReady = computed(() => {
    const sv = g.calcSale.value; // 0 は未入力 (計算と同じ、12-22 2 回目の総当たり)
    const no = g.unlisted.value; // 出品なしの印も「入れた」扱い (A-34)
    return (["level21", "quality23", "finished"] as const).every((k) => sv[k] != null || no[k]);
  });
  /** ③ ④ を開いているか。そろうまで閉じ、そろったらそのジェムの間は開いたまま (1 つ消しても畳まない。オーナー 12-22「設定したらたたまずにそのまま開かせてて」) */
  const resultsOpen = ref(false);
  /** ③ の「他の結果も見る」(数字・内訳・ほかの道) と ④ 収支を開いているか。はじめ閉じる、ページの中だけ (12-22 練り直し「なるべく情報量減らして」) */
  const moreOpen = ref(false);
  const ledgerOpen = ref(false);
  watch(salesReady, (r) => {
    if (r) resultsOpen.value = true;
  });

  /** 最も得 = 選んだ回数 (か予算) の収支の期待値が一番大きい道 (オーナー 12-22「おすすめで」。計算・アプリの最も得は変えない) */
  const amount = computed(() => (compareMode.value === "budget" ? { budget: budgetExalted.value } : { attempts: attempts.value }));
  const webBest = computed(() => bestByRun(g.routes.value, amount.value));
  watch(() => webBest.value?.id ?? null, (id) => (webBestId.value = id), { immediate: true });
  /** 並びも n 回の収支 (売る数を切り捨てた runProfit = 答えの大きな数字、12-23) の大きい順 (計算できない・予算不足は後ろ) */
  const profitOf = (r: RouteResult): number => {
    const n = r.ok ? runsOf(r, amount.value) : null;
    return n == null ? Number.NEGATIVE_INFINITY : runProfit(r, n);
  };
  const views = computed<RouteView[]>(() =>
    [...g.routes.value]
      .sort((a, b) => profitOf(b) - profitOf(a))
      .map((r) => {
        const v = roi(r);
        const byBudget = compareMode.value === "budget";
        const short = byBudget && r.ok && (budgetEmpty.value || runsOf(r, amount.value) == null); // 1 回も回せない (runsOf と同じ線)
        const run = !r.ok || short ? null : budgetRisk(r, amount.value); // 予算は n 回の費用が予算に収まる最大の回数 (runsOf、12-23 オーナー「マックス回せる回数」)
        // 札と内訳は n 回の道 (素材は n 回の個数を買える一番安い通貨の値、A-33 12-27)。内訳の行の損益を足すと大きな数字になる
        const rr = run ? atRun(r, run.attempts) : r;
        const vv = run ? roi(rr) : v;
        return { r: rr, per100: vv == null ? null : vv * hundredEx.value, run, short, best: webBest.value?.id === r.id, chosen: ledger.ledgerRouteId.value === r.id };
      }),
  );
  const chosen = computed(() => views.value.find((v) => v.chosen) ?? views.value[0] ?? null);
  lateChosen.value = chosen;
  const others = computed(() => views.value.filter((v) => v !== chosen.value));

  /** 道を選ぶ (空 = 最も得に合わせる)。帳簿の道と同じ物 (A-35) */
  function chooseRoute(id: RouteId | ""): void {
    followBest.value = id === "";
    ledger.setRoute({ target: { value: id } } as unknown as Event);
  }
  /**
   * 「最も得に合わせる」を選んでいる間は、比べる量を替えても道を固定しない。帳簿は回数が変わるとその時の最も得で道を固定する
   * (ledger.ts の applyAttempts、アプリの帳簿の決まり) ので、Web では 回数を 1 度替えるだけで道が「選んだ道」に変わり、
   * 予算に替えて最も得が変わっても前の道のまま (完成品を買う道が残ると「どの道も損」と出る) だった (12-22 UX の総当たり)。帳簿の後に道の固定だけ外す
   */
  const followBest = ref(true);
  watch([attempts, compareMode, budgetExalted, ledgerAttempts], () => {
    if (followBest.value && ledger.ledger.value.route != null) ledger.setRoute({ target: { value: "" } } as unknown as Event);
  }, { flush: "post" }); // 比べ方 → 回数の順に変わると帳簿の固定より先に走るので、帳簿の後 (post) で見る

  /**
   * 素材の単価を手で入れる (② の素材の「直す」と、収支の単価の「直す」の 1 つの口。高貴で、null = 相場に戻す)。
   * 打った単価は ④ の帳簿と ③ の道 (最も得・内訳・お気に入りの札) の両方に使う (③ UX の 1、ジェム部長の口 setMaterialOverride)。
   * 現物を買う時の本体の値段は、現物の置き場へ (アプリの取引所の値と同じ所)。買うジェムの行 (buy…) は ② のジェムの値段へ
   * (答えの買値と同じ 1 か所。前は帳簿の単価だけで答えに効かず、収支とずれた。12-23 オーナー 品質 23% を買う道)
   */
  function setMaterial(key: RowKey, raw: number | null, typed?: TypedSale): void {
    // 0 以下は使えない = 相場に戻す (答えの側も 0 を使わない。収支だけ 0 が入って食い違っていた、12-22 総当たり D)
    const val = raw != null && raw > 0 ? raw : null;
    const sk = saleKeyOf(key);
    if (sk) {
      g.setSalePrice(sk, val, typed);
      ledger.setUnit(key, null); // 前の収支の中の上書きは使わない (残すと帳簿の部品の側にだけ残る)
    } else if (key === "baseGem" && g.baseSource.value === "buy" && g.selected.value) {
      setManualBasePrice(g.selected.value.en, val);
      ledger.clearTyped(); // 本体の値段も上の値段。置き場が取引所の値と同じで帳簿の見張りに掛からないので、ここで収支の手入力を消す (A-35 12-23 総当たり)
    }
    else {
      ledger.setUnit(key, val);
      g.setMaterialOverride(key, val);
    }
  }
  /** 収支の売値を直す: レベル 21・品質 23%・完成品は ② のジェムの値段へ (答えも動く)、「その他」だけ収支の中の上書き (A-35 12-23) */
  function setSale(key: EachKey, raw: number | null, typed?: TypedSale): void {
    const sk = saleKeyOf(key);
    if (sk) {
      g.setSalePrice(sk, raw, typed);
      ledger.setEach(key, null);
    } else ledger.setEach(key, raw);
  }

  /**
   * 収支の単価・売値の「直す」= 上のその欄を開いて直す口 (A-35 12-23、オーナー「上の奴を変えたら下の者が変わる仕組み」)。
   * 値段は上 (② のジェムの値段・「この答えに使った値」の素材) の 1 か所だけに持つので、収支の中では上書きしない。
   * 買うジェムの行・売値の行 → ② のジェムの値段 (StepPrices)、素材の行 → 素材の単価 (StepInputs)。「その他」は上に欄が無いので呼ばない。
   * n は同じ欄を 2 度押しても動くように数える
   */
  const editAbove = ref<{ sale: SaleKey | null; mat: RowKey | null; n: number } | null>(null);
  function goEditAbove(key: RowKey | EachKey): void {
    const sk = saleKeyOf(key);
    editAbove.value = { sale: sk ?? null, mat: sk ? null : (key as RowKey), n: (editAbove.value?.n ?? 0) + 1 };
  }
  /** 「売値を相場に戻す」(Web): 左で打った 3 つの売値を消す (A-35 の Web の意味) と、帳簿の売値の上書きも消す */
  function clearSale(): void {
    g.sale.value = { level21: null, quality23: null, finished: null };
    for (const k of ["level21", "quality23", "finished"] as const) g.setSaleNone?.(k, false);
    ledger.clearEach();
  }

  // ---- ジェムを開く (探し・お気に入り・履歴・前回のジェム、どこからでもここ 1 つ) ----
  function openGem(gem: GemInfo): void {
    restoring = true;
    vaalTab.value = "calc";
    g.select(gem);
    touchRecent(gem.en);
    // 形 (前提・回数・比べ方・予算・道) はお気に入りの札と同じ口で決める (open-shape.ts。回数はプルダウンにある数だけ = 299 などは 10 回、覚えが無ければ予算で計算)
    const sh = openShape(loadSetup(gem.en), attempts.value);
    g.params.value = sh.params;
    attempts.value = sh.attempts;
    compareMode.value = sh.mode;
    budgetTyped.value = vaalTyped(sh.budgetTyped); // 高貴で打って覚えた予算は今のレートでカオスに (額は変えない、12-27)
    budgetTouched.value = sh.budgetTouched; // 前に打った予算を入れた時も打った扱い (印は出さない、U-31)
    chooseRoute(sh.route ?? "");
    kept.value = false;
    resultsOpen.value = salesReady.value;
    void nextTick(() => {
      // ② は畳まない (12-22)。③ ④ は前回の値段が 3 つそろっていれば開いたまま
      resultsOpen.value = salesReady.value;
      restoring = false;
    });
  }
  /** ページを開いた時、前回のジェムがあればそのまま開く (無ければ ① の探しから) */
  function openLast(): void {
    const en = recent.value[0]?.en;
    const gem = en ? GEMS.find((x) => x.en === en) : undefined;
    if (gem && !g.selected.value) openGem(gem);
  }
  // 予算か比べ方を変えたら、収支の使った数・売れた数の手入力を消して期待値に戻す (回数が同じでも。回数・道は帳簿の側、A-35 12-23)
  watch([budgetTyped, compareMode], () => {
    if (!restoring) ledger.clearTyped();
  }, { deep: true });
  // 回数・比べ方・予算・前提・道を変えたら、間を置いてジェムごとに覚える
  let timer: ReturnType<typeof setTimeout> | null = null;
  watch([attempts, compareMode, budgetTyped, budgetTouched, g.params, () => ledger.ledger.value.route, g.sockets], () => { // 売るソケットも上 (A-31s・A-35)
    const gem = g.selected.value;
    if (!gem || restoring) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      saveSetup(gem.en, { attempts: attempts.value, mode: compareMode.value === "budget" ? "budget" : "count", budget: budgetExalted.value > 0 ? budgetExalted.value : undefined, budgetTyped: budgetTouched.value && budgetTyped.value.v != null && budgetTyped.value.v > 0 ? { v: budgetTyped.value.v, c: budgetTyped.value.c } : undefined, params: g.params.value, route: ledger.ledger.value.route ?? undefined });
    }, 400);
  }, { deep: true });

  // ---- 「この収支を履歴に残す」(④) ----
  const kept = ref(false);
  function keepRecord(): void {
    const gem = g.selected.value;
    const c = chosen.value;
    if (!gem || !c) return;
    // その他経費は収支に入った後の額 (profit) と、打った数と単位のまま (A-36 12-28)
    pushHistory({ en: gem.en, route: c.r.id, attempts: ledgerAttempts.value, profit: exact.totals.value.profit, sockets: g.sockets.value, otherCost: ledger.ledger.value.otherCost ?? undefined });
    kept.value = true;
  }
  watch([ledgerAttempts, () => exact.totals.value.profit], () => (kept.value = false));

  return { g, ledger, exact, attempts, ledgerAttempts, compareMode, budgetTyped, budgetExalted, budgetEmpty, budgetTouched, budgetNeed, saleCurs, salesReady, resultsOpen, moreOpen, ledgerOpen, views, chosen, others, chooseRoute, clearSale, setMaterial, setSale, editAbove, goEditAbove, openGem, openLast, keepRecord, kept, app };
}
export type VaalWeb = ReturnType<typeof useVaalWeb>;
