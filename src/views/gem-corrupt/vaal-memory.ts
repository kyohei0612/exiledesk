/**
 * vaal-memory.ts — ヴァールの天秤 (Web) の覚える所 (U1T、A-36、形の案 docs/org/gem/notes/2026-12-21-vaal-web-memory.md)
 *
 * 画面 (src/web/vaal) は下の口だけを呼び、localStorage を直に読まない。書く関数はここ 1 か所。
 *   ① お気に入り favs / toggleFav / isFav            `exiledesk.gem.fav`     (英名、足した順、30 まで)
 *   ② 最近見たジェム recent / touchRecent / clearRecent `exiledesk.gem.recent`  (新しい順、10 まで)
 *   ③ ジェムごとの設定 loadSetup / saveSetup / forgetGem `exiledesk.gem.setup`   (50 ジェムまで、at の古い物から捨てる)
 *      ② で手で打った素材の単価 (高貴) も同じ行の materials に (saveMaterialOverrides、useGemCorrupt の Web が書く、A-33・A-36)
 *   ④ 売値と打った時刻 saleAge / SALE_STALE_MS          `exiledesk.gem.manualSale` (use-gem-sale-manual.ts が writeManualSale で書く)
 *   ⑤ 残した収支 history / pushHistory / removeHistory / clearHistory / summarizeHistory `exiledesk.gem.history` (500 まで)
 *   ⑥ ジェムの値段を打つ単位 saleCurPref / saveSaleCurPref `exiledesk.gem.saleCur` (行ごと、全ジェムで 1 つ)
 * ジェムは英名 (GemInfo.en) で引く。時刻は Date.now() のミリ秒。リーグ名も覚え、今のリーグと違う物は消さず古い扱い。
 * 画面は `import { … } from "views/gem-corrupt/vaal-memory"` の 1 本で読む (quickBest・routeLabel も下で出し直す)。
 * 読みは Vue の ref (同じタブの別の画面がすぐ替わる)、ほかのタブの書きは `storage` の知らせで読み直す。
 * 読めない JSON・形の違う物は黙って空 (投げない、ledger-book.ts と同じ)。アプリの画面はここを使わない。
 */
import { ref, type Ref } from "vue";
import { marketStore } from "../../state/market-store";
import { rateOf } from "../../state/display-currency";
import { DEFAULT_PARAMS, isRouteId, type CorruptParams, type MaterialPrices, type RetiredRouteId, type RouteId, type SalePrices, type SocketPlan, type Unlisted } from "./model";
import { saleBookKey } from "./gem-sockets";
import { cleanOtherCost, type OtherCost } from "./other-cost";

const VERSION_KEY = "exiledesk.gem.web.v";
const VERSION = "1";
export const FAV_KEY = "exiledesk.gem.fav";
export const RECENT_KEY = "exiledesk.gem.recent";
export const SETUP_KEY = "exiledesk.gem.setup";
/** 手で打った売値 (ジェムの英名 → 3 つの売値 + 打った時刻・リーグ、高貴) */
export const MANUAL_SALE_KEY = "exiledesk.gem.manualSale";
export const HISTORY_KEY = "exiledesk.gem.history";
/** ジェムの値段 3 つを打つ単位 (行 → 高貴 / カオス / 神) */
export const SALE_CUR_KEY = "exiledesk.gem.saleCur";
export const FAV_MAX = 30;
export const RECENT_MAX = 10;
export const SETUP_MAX = 50;
export const HISTORY_MAX = 500;
/** 売値が古いの線 (3 日)。画面はこれを読む */
export const SALE_STALE_MS = 3 * 24 * 60 * 60 * 1000;

// 覚えた道は今ある道だけ読む (消した craft・buy21 は読まない = 最も得へ、12-27)。残した履歴は消した道の行も名前のまま読む
const isHistoryRoute = (v: unknown): v is RouteId | RetiredRouteId => isRouteId(v) || v === "craft" || v === "buy21";
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === "string" && v !== "" ? v : null);
/** 今のリーグ名 (相場が読めていなければ空) */
const currentLeague = (): string => marketStore.league.value?.Value ?? "";

// ---- 読み書きの土台 ----
function readRaw(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? null : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}
function writeRaw(key: string, v: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* 保存できなくてもその場では使える */
  }
}
try {
  if (localStorage.getItem(VERSION_KEY) !== VERSION) localStorage.setItem(VERSION_KEY, VERSION);
} catch {
  /* localStorage の無い所 (検算の台本) */
}

/** 鍵 1 つ = ref 1 つ。parse は形の違う物を落として空にする */
function slot<T>(key: string, parse: (raw: unknown) => T): { data: Ref<T>; set: (v: T) => void; reload: () => void } {
  const data = ref(parse(readRaw(key))) as Ref<T>;
  return {
    data,
    set: (v) => {
      data.value = v;
      writeRaw(key, v);
    },
    reload: () => {
      data.value = parse(readRaw(key));
    },
  };
}

// ---- ① お気に入り ----
const favSlot = slot<string[]>(FAV_KEY, (v) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && x !== ""))].slice(0, FAV_MAX) : []));
/** ★ のジェム (英名、足した順) */
export const favs: Readonly<Ref<string[]>> = favSlot.data;
export function isFav(en: string): boolean {
  return favSlot.data.value.includes(en);
}
/** ★ を付け外す。30 を超えて足そうとした時は足さずに "full" */
export function toggleFav(en: string): "added" | "removed" | "full" {
  const cur = favSlot.data.value;
  if (cur.includes(en)) {
    favSlot.set(cur.filter((x) => x !== en));
    return "removed";
  }
  if (cur.length >= FAV_MAX) return "full";
  favSlot.set([...cur, en]);
  return "added";
}

// ---- ② 最近見たジェム ----
export interface RecentGem {
  en: string;
  at: number;
}
const recentSlot = slot<RecentGem[]>(RECENT_KEY, (v) => {
  if (!Array.isArray(v)) return [];
  const out: RecentGem[] = [];
  for (const x of v) {
    if (!isObj(x)) continue;
    const en = str(x.en);
    const at = num(x.at);
    if (en && at != null && !out.some((o) => o.en === en)) out.push({ en, at });
  }
  return out.sort((a, b) => b.at - a.at).slice(0, RECENT_MAX);
});
/** 最近見たジェム (新しい順) */
export const recent: Readonly<Ref<RecentGem[]>> = recentSlot.data;
/** ジェムを選んだ時に呼ぶ (同じジェムは前へ寄せる) */
export function touchRecent(en: string): void {
  if (!en) return;
  recentSlot.set([{ en, at: Date.now() }, ...recentSlot.data.value.filter((r) => r.en !== en)].slice(0, RECENT_MAX));
}
export function clearRecent(): void {
  recentSlot.set([]);
}

// ---- ③ ジェムごとの設定 ----
export type CompareBy = "count" | "budget";
export interface GemSetup {
  /** 回数 */
  attempts: number;
  /** 比べ方 (回数で / 予算で) */
  mode: CompareBy;
  /** 予算 (高貴、打った時のレート)。budgetTyped がある時はそちらが正 */
  budget?: number;
  /** 打った予算の数と単位 (高貴に直さず覚え、読む時に今のレートで直す = setupBudget。12-23 オーナー「予算は入力と単位さってできるようにかな」) */
  budgetTyped?: TypedSale;
  /** 前提のうち既定 (DEFAULT_PARAMS) と違う値だけ */
  params?: Partial<CorruptParams>;
  /** 選んだ道 (無ければ最も得) */
  route?: RouteId;
  /** ② で手で打った素材の単価 (高貴、鍵は MaterialPrices の鍵)。無い鍵は相場 (A-33) */
  materials?: MaterialOverrides;
  at: number;
}
export type MaterialKey = keyof MaterialPrices;
export type MaterialOverrides = Partial<Record<MaterialKey, number>>;
export const MATERIAL_KEYS: readonly MaterialKey[] = ["baseGem", "gcp", "perfectJeweller", "vaal", "crystal", "uncut20"];
export const isMaterialKey = (k: string): k is MaterialKey => (MATERIAL_KEYS as readonly string[]).includes(k);
/** 素材の上書きの単価を正の数だけにする (無ければ undefined) */
export function cleanMaterialOverrides(v: unknown): MaterialOverrides | undefined {
  if (!isObj(v)) return undefined;
  const out: MaterialOverrides = {};
  for (const k of MATERIAL_KEYS) {
    const x = num(v[k]);
    if (x != null && x > 0) out[k] = x;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}
type SetupBook = Record<string, GemSetup>;
const PARAM_KEYS = Object.keys(DEFAULT_PARAMS) as (keyof CorruptParams)[];

/** 前提を既定との違いだけにする (無ければ undefined) */
function paramDiff(p: Partial<CorruptParams> | undefined): Partial<CorruptParams> | undefined {
  if (!p) return undefined;
  const out: Partial<CorruptParams> = {};
  for (const k of PARAM_KEYS) {
    const v = num(p[k]);
    if (v != null && v !== DEFAULT_PARAMS[k]) out[k] = v;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}
/** 覚えた前提の違いを既定に重ねた前提 */
export function setupParams(s: Pick<GemSetup, "params"> | null | undefined): CorruptParams {
  return { ...DEFAULT_PARAMS, ...(paramDiff(s?.params) ?? {}) };
}
function cleanSetup(x: unknown): GemSetup | null {
  if (!isObj(x)) return null;
  const attempts = num(x.attempts);
  const at = num(x.at);
  if (attempts == null || attempts < 1 || at == null) return null;
  const s: GemSetup = { attempts: Math.round(attempts), mode: x.mode === "budget" ? "budget" : "count", at };
  const budget = num(x.budget);
  if (budget != null && budget > 0) s.budget = budget;
  const bt = isObj(x.budgetTyped) ? x.budgetTyped : null;
  const bv = bt ? num(bt.v) : null;
  if (bt && bv != null && bv > 0 && (bt.c === "exalted" || bt.c === "chaos" || bt.c === "divine")) s.budgetTyped = { v: bv, c: bt.c };
  const params = paramDiff(isObj(x.params) ? (x.params as Partial<CorruptParams>) : undefined);
  if (params) s.params = params;
  if (isRouteId(x.route)) s.route = x.route;
  const materials = cleanMaterialOverrides(x.materials);
  if (materials) s.materials = materials;
  return s;
}
/** 50 ジェムまで。超えたら at の古い物から捨てる */
function capSetup(book: SetupBook): SetupBook {
  const rows = Object.entries(book).sort((a, b) => b[1].at - a[1].at).slice(0, SETUP_MAX);
  return Object.fromEntries(rows);
}
const setupSlot = slot<SetupBook>(SETUP_KEY, (v) => {
  if (!isObj(v)) return {};
  const out: SetupBook = {};
  for (const [en, x] of Object.entries(v)) {
    const s = cleanSetup(x);
    if (s) out[en] = s;
  }
  return capSetup(out);
});
/** 覚えた予算 (高貴)。打った数と単位があれば今のレートで直す、無ければ前の高貴の値 (無ければ null) */
export function setupBudget(s: Pick<GemSetup, "budget" | "budgetTyped"> | null | undefined): number | null {
  if (s?.budgetTyped) return s.budgetTyped.v * rateOf(s.budgetTyped.c);
  return s?.budget != null && s.budget > 0 ? s.budget : null;
}
/** いちばん新しく打った予算 (どのジェムでも、at の新しい順。覚えの無いジェムの既定に。12-23 デザイン部長、無ければ null) */
/** アプリの前の予算の覚え (全ジェムで 1 つ = run-amount の appBudget) を、覚えの無い間の既定の種にする (12-25 アプリの統一。VaalAppPage が渡す) */
let budgetSeed: TypedSale | null = null; export const seedLastBudget = (t: TypedSale | null): void => void (budgetSeed = t);
export function lastBudgetTyped(): TypedSale | null {
  const rows = Object.values(setupSlot.data.value).filter((r) => r.budgetTyped).sort((a, b) => b.at - a.at);
  return rows[0]?.budgetTyped ? { ...rows[0].budgetTyped } : budgetSeed ? { ...budgetSeed } : null;
}
/** そのジェムで前に使った回数・比べ方・予算・前提・道 (無ければ null) */
export function loadSetup(en: string): GemSetup | null {
  return setupSlot.data.value[en] ?? null;
}
const SETUP_DELAY_MS = 400;
let setupTimer: ReturnType<typeof setTimeout> | null = null;
function flushSetup(): void {
  if (setupTimer != null) clearTimeout(setupTimer);
  setupTimer = null;
  writeRaw(SETUP_KEY, setupSlot.data.value);
}
function putSetup(en: string, row: GemSetup): void {
  setupSlot.data.value = capSetup({ ...setupSlot.data.value, [en]: row });
  if (setupTimer != null) clearTimeout(setupTimer);
  setupTimer = setTimeout(flushSetup, SETUP_DELAY_MS);
}
/**
 * 選び直し・回数・前提を変えた時に呼ぶ。ref はすぐ替わり、localStorage へは間を置いて書く
 * (前提は既定との違いだけ残す。全部の前提を渡してよい)。materials を渡さなければ前に覚えた素材の単価をそのまま残す
 */
export function saveSetup(en: string, s: Omit<GemSetup, "at" | "params"> & { params?: Partial<CorruptParams> }): void {
  if (!en) return;
  const row = cleanSetup({ ...s, materials: s.materials ?? setupSlot.data.value[en]?.materials, at: Date.now() });
  if (row) putSetup(en, row);
}
/** そのジェムで手で打った素材の単価 (高貴、無ければ空) */
export function materialOverridesOf(en: string): MaterialOverrides {
  return { ...(setupSlot.data.value[en]?.materials ?? {}) };
}
/**
 * 手で打った素材の単価を覚える (useGemCorrupt の setMaterialOverride が呼ぶ)。空なら消す。
 * そのジェムの設定がまだ無ければ予算で比べる (いちばん新しく打った予算、無ければ 100 神。回数は 10)、で作る (12-23 オーナー「デフォは予算だろうな」) (画面が saveSetup で上書きしても単価は残る)
 */
export function saveMaterialOverrides(en: string, m: MaterialOverrides): void {
  if (!en) return;
  const prev = setupSlot.data.value[en];
  const materials = cleanMaterialOverrides(m);
  if (!prev && !materials) return;
  const row = cleanSetup({ ...(prev ?? { attempts: 10, mode: "budget", budgetTyped: lastBudgetTyped() ?? { v: 100, c: "divine" } }), materials, at: Date.now() });
  if (row) putSetup(en, row);
}

// ---- ④ 売値と打った時刻 ----
/** 打った数と単位 (Web のジェムの値段。高貴に直さずそのまま覚える、12-22 2 回目の総当たり) */
export interface TypedSale {
  v: number;
  c: "exalted" | "chaos" | "divine";
}
type TypedRow = Partial<Record<keyof SalePrices, TypedSale>>;
const cleanTyped = (x: unknown): TypedSale | null => {
  if (!isObj(x)) return null;
  const v = num(x.v);
  const c = x.c;
  return v != null && v > 0 && (c === "exalted" || c === "chaos" || c === "divine") ? { v, c } : null;
};
export interface ManualSaleRow extends SalePrices {
  /** 打った数と単位 (あればこちらが正、高貴の 3 つは前の形と古い読み手のため)。無い行は前の形 = 高貴で打った扱い */
  typed?: TypedRow;
  /** 出品なしの印 (A-34、値段が空の行だけ) */
  none?: Unlisted;
  /** 最後にどれかを打った時刻。無い = 前の形 (いつか分からない、古い扱い) */
  at?: number;
  league?: string;
}
type ManualBook = Record<string, ManualSaleRow>;
const SALE_KEYS3 = ["level21", "quality23", "finished"] as const;
/** 出品なしの印を、値段が空の行だけに (値段を打った行は値段が正)。1 つも無ければ undefined */
export function cleanNone(x: unknown, s: SalePrices): Unlisted | undefined {
  if (!isObj(x)) return undefined;
  const on = SALE_KEYS3.filter((k) => x[k] === true && s[k] == null);
  return on.length ? Object.fromEntries(on.map((k) => [k, true])) : undefined;
}
/** 正の数だけ残す (空欄・0 以下・数でない物は null = 売値なし) */
export function cleanPrice(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : null;
}
const saleSlot = slot<ManualBook>(MANUAL_SALE_KEY, (v) => {
  if (!isObj(v)) return {};
  const out: ManualBook = {};
  for (const [en, x] of Object.entries(v)) {
    if (!isObj(x)) continue;
    const row: ManualSaleRow = { level21: cleanPrice(x.level21), quality23: cleanPrice(x.quality23), finished: cleanPrice(x.finished) };
    if (isObj(x.typed)) {
      const t: TypedRow = {};
      for (const k of ["level21", "quality23", "finished"] as const) {
        const tv = cleanTyped(x.typed[k]);
        if (tv) t[k] = tv;
      }
      if (Object.keys(t).length) row.typed = t;
    }
    const none = cleanNone(x.none, row);
    if (none) row.none = none;
    if (row.level21 == null && row.quality23 == null && row.finished == null && !row.typed && !none) continue;
    const at = num(x.at);
    if (at != null) row.at = at;
    const league = str(x.league);
    if (league) row.league = league;
    out[en] = row;
  }
  return out;
});
// 売値の 4 つの口 (savedSaleOf・manualSaleOf・writeManualSale・saleAge) は、そのジェムの今の売るソケットの行を読み書きする
// (A-31s: 5 = 英名の行 = 前の形、2 = 「英名#2」の行。5 と 2 を行き来しても両方残る)
/** そのジェムの 3 つの売値を高貴で (打った数と単位があれば今のレートで直す。quickBest が読む) */
export function savedSaleOf(en: string): SalePrices | null {
  const row = saleSlot.data.value[saleBookKey(en)];
  if (!row) return null;
  const of = (k: keyof SalePrices): number | null => {
    const t = row.typed?.[k];
    return t ? t.v * rateOf(t.c) : row[k];
  };
  return { level21: of("level21"), quality23: of("quality23"), finished: of("finished") };
}
/** そのジェムの出品なしの印 (quickBest が読む) */
export const savedNoneOf = (en: string): Unlisted => saleSlot.data.value[saleBookKey(en)]?.none ?? {};
/** そのジェムで手で打った 3 つの売値 (無ければ null) */
export function manualSaleOf(en: string): ManualSaleRow | null {
  return saleSlot.data.value[saleBookKey(en)] ?? null;
}
/**
 * 打った売値を残す (use-gem-sale-manual.ts だけが呼ぶ)。全部空ならそのジェムの行を消す。
 * 値が前と同じ (選んで戻しただけ) なら時刻・リーグは前のまま
 */
export function writeManualSale(gemEn: string, s: SalePrices, typed?: Partial<Record<keyof SalePrices, TypedSale | null>>, no?: Unlisted): void {
  if (!gemEn) return;
  const en = saleBookKey(gemEn);
  const row: ManualSaleRow = { level21: cleanPrice(s.level21), quality23: cleanPrice(s.quality23), finished: cleanPrice(s.finished) };
  if (typed) {
    const t: TypedRow = {};
    for (const k of ["level21", "quality23", "finished"] as const) {
      const tv = cleanTyped(typed[k]);
      if (tv) t[k] = tv;
    }
    if (Object.keys(t).length) row.typed = t;
  }
  const none = cleanNone(no, row);
  if (none) row.none = none;
  const book = { ...saleSlot.data.value };
  const prev = book[en];
  if (row.level21 == null && row.quality23 == null && row.finished == null && !row.typed && !none) {
    if (!prev) return;
    delete book[en];
  } else {
    // 打った数と単位が同じなら (レートが動いて高貴の値だけ替わった時も) 時刻・リーグは前のまま
    const sameTyped = JSON.stringify(prev?.typed ?? null) === JSON.stringify(row.typed ?? null);
    const same = !!prev && (row.typed ? sameTyped : prev.level21 === row.level21 && prev.quality23 === row.quality23 && prev.finished === row.finished);
    if (same && JSON.stringify(prev?.none ?? null) === JSON.stringify(none ?? null)) return;
    row.at = Date.now();
    const league = currentLeague();
    if (league) row.league = league;
    book[en] = row;
  }
  saleSlot.set(book);
}
/** 売値の古さ。at が無い・3 日を過ぎた・今のリーグと違う物は古い */
export function saleAge(en: string): { at: number | null; stale: boolean } {
  const row = saleSlot.data.value[saleBookKey(en)];
  const at = row?.at ?? null;
  if (at == null) return { at: null, stale: true };
  const league = currentLeague();
  const otherLeague = !!league && !!row?.league && row.league !== league;
  return { at, stale: otherLeague || Date.now() - at > SALE_STALE_MS };
}

// ---- ⑥ ジェムの値段 3 つを打つ単位 (全ジェムで 1 つ。読み直すと表示通貨の既定に戻っていた、12-22 総当たり J) ----
export type SaleCurPref = Partial<Record<keyof SalePrices, "exalted" | "chaos" | "divine">>;
const CURS = ["exalted", "chaos", "divine"] as const;
const saleCurSlot = slot<SaleCurPref>(SALE_CUR_KEY, (raw) => {
  const out: SaleCurPref = {};
  if (!isObj(raw)) return out;
  for (const k of ["level21", "quality23", "finished"] as const) {
    const v = raw[k];
    if (typeof v === "string" && (CURS as readonly string[]).includes(v)) out[k] = v as (typeof CURS)[number];
  }
  return out;
});
/** 覚えた単位 (無い行は画面の既定) */
export const saleCurPref = (): SaleCurPref => ({ ...saleCurSlot.data.value });
export function saveSaleCurPref(p: SaleCurPref): void {
  saleCurSlot.set({ ...p });
}

/** そのジェムの ③ 設定・④ 売値・② 最近を消す (★ と ⑤ 収支は残す) */
export function forgetGem(en: string): void {
  const setup = { ...setupSlot.data.value };
  if (setup[en]) {
    delete setup[en];
    setupSlot.set(setup);
  }
  const book = { ...saleSlot.data.value };
  if (book[en] || book[saleBookKey(en, 2)]) {
    delete book[en];
    delete book[saleBookKey(en, 2)]; // 2 ソケットの売値の行も (A-31s)
    saleSlot.set(book);
  }
  if (recentSlot.data.value.some((r) => r.en === en)) recentSlot.set(recentSlot.data.value.filter((r) => r.en !== en));
}

// ---- ⑤ 残した収支 ----
export interface HistoryRow {
  id: string; at: number; league: string;
  en: string;
  route: RouteId | RetiredRouteId; // 消した道の行は名前を読むだけ (12-27)
  attempts: number;
  profit: number; // 収支 (高貴、その他経費を引いた後)
  otherCost?: OtherCost; // その他経費 (打った数と単位のまま。無い = 0 = 前の履歴、A-36 12-28)
  /** 2 ソケットで残した収支 (A-31s。5 は書かない、履歴の字は 2 の時だけ「2 ソケット」) */
  sockets?: 2;
}
function cleanHistory(x: unknown): HistoryRow | null {
  if (!isObj(x)) return null;
  const id = str(x.id);
  const at = num(x.at);
  const en = str(x.en);
  const attempts = num(x.attempts);
  const profit = num(x.profit);
  if (!id || at == null || !en || !isHistoryRoute(x.route) || attempts == null || profit == null) return null;
  const otherCost = cleanOtherCost(x.otherCost);
  return { id, at, league: typeof x.league === "string" ? x.league : "", en, route: x.route, attempts, profit, ...(x.sockets === 2 ? { sockets: 2 as const } : {}), ...(otherCost ? { otherCost } : {}) };
}
const historySlot = slot<HistoryRow[]>(HISTORY_KEY, (v) =>
  Array.isArray(v)
    ? v
        .map(cleanHistory)
        .filter((r): r is HistoryRow => r != null)
        .sort((a, b) => b.at - a.at)
        .slice(0, HISTORY_MAX)
    : [],
);
/** 残した収支 (新しい順) */
export const history: Readonly<Ref<HistoryRow[]>> = historySlot.data;
/** 「この収支を履歴に残す」。id・時刻・リーグはここで付ける。500 を超えたら古い物から捨てる */
export function pushHistory(row: { en: string; route: RouteId; attempts: number; profit: number; sockets?: SocketPlan; otherCost?: OtherCost }): HistoryRow | null {
  const r = cleanHistory({
    ...row,
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    at: Date.now(),
    league: currentLeague(),
  });
  if (!r) return null;
  historySlot.set([r, ...historySlot.data.value].slice(0, HISTORY_MAX));
  return r;
}
export function removeHistory(id: string): void {
  historySlot.set(historySlot.data.value.filter((r) => r.id !== id));
}
export function clearHistory(): void {
  historySlot.set([]);
}

// ---- 画面はこの 1 本で全部取れる (お気に入りの札の最も得な道・道の名前・収支のまとめ・売るソケットも) ----
export { summarizeHistory, type HistorySummary } from "./vaal-history-sum";
export { quickBest, type QuickBest, type FavSaleOf } from "./quick-best";
export { routeLabel, type RouteId, type SocketPlan } from "./model";
export { socketsOf, setSockets } from "./gem-sockets";

// ---- ほかのタブの書き・閉じる時 ----
if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  const reloads: Record<string, () => void> = {
    [FAV_KEY]: favSlot.reload,
    [RECENT_KEY]: recentSlot.reload,
    [SETUP_KEY]: setupSlot.reload,
    [MANUAL_SALE_KEY]: saleSlot.reload,
    [HISTORY_KEY]: historySlot.reload,
    [SALE_CUR_KEY]: saleCurSlot.reload,
  };
  window.addEventListener("storage", (e) => {
    if (e.key == null) Object.values(reloads).forEach((f) => f());
    else reloads[e.key]?.();
  });
  // 間を置いて書く設定は、閉じる前に書き切る
  window.addEventListener("pagehide", () => {
    if (setupTimer != null) flushSetup();
  });
}
