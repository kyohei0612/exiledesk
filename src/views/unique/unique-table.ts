/**
 * unique-table.ts — カレンシー相場のタブ「ユニーク」の表を読む口 (app.md A-19b、2026-12-24 アプリ部長)。
 *
 * オーナー 12-24「ならユニークアプリに合った奴復活させるか1.0仕様で　それよかったらウェブに導入する」→ 案を見て「たてて」。
 * 取るのはサーバーだけ (server/live/src/market/uniques.ts、毎時 30 分と 45 分に poe.ninja の stash を 4 本ずつ)。ここは /uniques.json を読むだけ。
 * /uniques.json は半分 2 つ ({"parts":[<半分 0>,<半分 1>]}) で、ここで 1 つの表に合わせる (mergeParts)。値段の推移はサーバーが貯めない (推移の欄は 7 日の線で描く)
 * - 今のリーグだけ (サーバーがカレンシーの相場のリーグで取る、E-08)。ルーンマスターの行はサーバーが入れない
 * - 結果は 1 時間使い回す (A-11 と同じ)。前回の表は localStorage `exiledesk.unique.snapshot` に残し、起動直後に「(前回のデータ)」で先に出す。
 *   リーグが替わったら前の写しは使わない
 * - 名前は 1.0 のデータ (i18n/item-names-ja.ts の jaUniqueName・jaTypeName)、カードの MOD の訳は views/unique/UniqueHoverCard.vue
 */
import { ref, shallowRef } from "vue";
import { WEB_API_BASE } from "../../web/config";
import { jaTypeName, jaUniqueName } from "../../i18n/item-names-ja";
import { lang, tr } from "../../i18n/lang";

/** サーバーの行 (server/live/src/market/uniques.ts の UniqueRow と同じ形) */
export interface UniqueMod { t: string; o?: 1 }
export interface UniqueRow {
  id: string;
  name: string;
  base: string;
  icon: string;
  type: string;
  cat: string;
  lvl: number;
  divine: number;
  listings: number;
  corrupted: boolean;
  spark: number[];
  change: number;
  card: { imp: UniqueMod[]; exp: UniqueMod[]; prop: string[]; req: string[]; skill: string[]; util: string[]; flav: string };
}
export interface UniqueTable { league: string; at: number; exalted: number; chaos: number; rows: UniqueRow[]; failed: string[] }
/** サーバーの半分 (KV uniques:<半分>) */
interface UniquePart extends UniqueTable { part: number }

/** 画面の 1 行 (サーバーの行 + 名前と 3 つの通貨の値段) */
export interface UniqueShown extends UniqueRow {
  nameShown: string;
  baseShown: string;
  divinePrice: number;
  chaosPrice: number;
  exaltedPrice: number;
}

/** poe.ninja の種類 → 左の分類の名前 (並びもこの順)。ゲームの取引所のアイテムカテゴリーの言い方 */
export const UNIQUE_KINDS = [
  { type: "UniqueWeapons", ja: "武器", en: "Weapons" },
  { type: "UniqueArmours", ja: "防具", en: "Armour" },
  { type: "UniqueAccessories", ja: "装身具", en: "Accessories" },
  { type: "UniqueJewels", ja: "ジュエル", en: "Jewels" },
  { type: "UniqueFlasks", ja: "フラスコ", en: "Flasks" },
  { type: "UniqueCharms", ja: "チャーム", en: "Charms" },
  { type: "UniqueSanctumRelics", ja: "レリック", en: "Relics" },
  { type: "UniqueTablets", ja: "タブレット", en: "Tablets" },
] as const;
/** 左の分類の id (`u:<種類>`) */
export const kindId = (type: string): string => `u:${type}`;
export function kindLabel(id: string): string {
  const k = UNIQUE_KINDS.find((x) => kindId(x.type) === id);
  return k ? (lang.value === "en" ? k.en : k.ja) : id;
}

const TTL = 60 * 60_000;
const SNAP_KEY = "exiledesk.unique.snapshot";

const okTable = (t: unknown): t is UniqueTable =>
  !!t && typeof t === "object" && typeof (t as UniqueTable).league === "string" && Array.isArray((t as UniqueTable).rows) && (t as UniqueTable).exalted > 0 && (t as UniqueTable).chaos > 0;

const okPart = (t: unknown): t is UniquePart =>
  !!t && typeof t === "object" && typeof (t as UniquePart).league === "string" && Array.isArray((t as UniquePart).rows) && (t as UniquePart).exalted > 0 && (t as UniquePart).chaos > 0;

/**
 * 半分 2 つ → 1 つの表。リーグは新しい方の半分のリーグで、違うリーグの半分は捨てる (リーグの替わり目)。
 * レートは新しい方、時刻は古い方 (表のどこかがその時刻の値)。無い・捨てた半分の種類は failed に入れる (画面の黄色の帯)
 */
export function mergeParts(body: unknown, partTypes: readonly (readonly string[])[] = PART_TYPES): UniqueTable | null {
  const parts = (body && typeof body === "object" && Array.isArray((body as { parts?: unknown }).parts) ? (body as { parts: unknown[] }).parts : []).map((p) => (okPart(p) ? p : null));
  const have = parts.filter((p): p is UniquePart => !!p);
  if (!have.length) return null;
  const newest = have.reduce((a, b) => (b.at > a.at ? b : a));
  const use = have.filter((p) => p.league === newest.league);
  const failed = use.flatMap((p) => p.failed);
  partTypes.forEach((types, i) => { if (!use.some((p) => p.part === i)) failed.push(...types.map((t) => `${t} (まだ無い)`)); });
  return { league: newest.league, at: Math.min(...use.map((p) => p.at)), exalted: newest.exalted, chaos: newest.chaos, rows: use.flatMap((p) => p.rows), failed };
}
/** サーバーの半分の受け持ち (server/live/src/market/uniques.ts の UNIQUE_PARTS と同じ) */
const PART_TYPES: readonly (readonly string[])[] = [
  ["UniqueArmours", "UniqueJewels", "UniqueFlasks", "UniqueSanctumRelics"],
  ["UniqueWeapons", "UniqueAccessories", "UniqueCharms", "UniqueTablets"],
];

export function shownOf(t: UniqueTable): UniqueShown[] {
  const en = lang.value === "en";
  return t.rows.map((r) => ({
    ...r,
    nameShown: en ? r.name : jaUniqueName(r.name),
    baseShown: en ? r.base : r.base ? jaTypeName(r.base) : "",
    divinePrice: r.divine,
    chaosPrice: r.divine * t.chaos,
    exaltedPrice: r.divine * t.exalted,
  }));
}

/** 画面で 1 つの状態 (タブを切り替えても残す) */
export const uniqueTable = shallowRef<UniqueTable | null>(null);
export const uniqueLoading = ref(false);
export const uniqueError = ref<string | null>(null);
/** 前回の写しを出している (取り直すまで) */
export const uniqueFromCache = ref(false);
let fetchedAt = 0;
let inFlight: Promise<void> | null = null;

function readSnap(): UniqueTable | null {
  try {
    const t: unknown = JSON.parse(localStorage.getItem(SNAP_KEY) ?? "null");
    return okTable(t) ? t : null;
  } catch {
    return null;
  }
}
function writeSnap(t: UniqueTable): void {
  try {
    localStorage.setItem(SNAP_KEY, JSON.stringify(t));
  } catch {
    /* 入らなくても動く (容量) */
  }
}

/** 起動直後: 前回の写し (今のリーグが分かっていて違えば使わない) */
export function hydrateUnique(currentLeague: string | null): void {
  if (uniqueTable.value) return;
  const s = readSnap();
  if (!s || (currentLeague && s.league !== currentLeague)) return;
  uniqueTable.value = s;
  uniqueFromCache.value = true;
}

/** /uniques.json を読む。1 時間以内に読んだ物は使い回す (force で読み直す)。返り = 見送った分 (あと何分、読んだ時は null) */
export function loadUnique(force = false): Promise<number | null> {
  const left = TTL - (Date.now() - fetchedAt);
  if (!force && fetchedAt && left > 0) return Promise.resolve(Math.ceil(left / 60_000));
  inFlight ??= (async () => {
    uniqueLoading.value = true;
    uniqueError.value = null;
    try {
      const r = await fetch(`${WEB_API_BASE}/uniques.json`, { signal: AbortSignal.timeout(20_000) });
      if (r.status === 404) throw new Error(tr("サーバーにユニークの相場がまだありません (毎時 30 分と 45 分に作ります)", "The server has no unique prices yet (built at :30 and :45 every hour)"));
      if (!r.ok) throw new Error(tr(`ユニークの相場を読めませんでした (状態 ${r.status})`, `Could not load the unique prices (status ${r.status})`));
      const t = mergeParts(await r.json());
      if (!t || !okTable(t)) throw new Error(tr("ユニークの相場の形が違います", "The unique price table has an unexpected shape"));
      uniqueTable.value = t;
      uniqueFromCache.value = false;
      fetchedAt = Date.now();
      writeSnap(t);
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      uniqueError.value = /fetch|network|abort|timeout/i.test(m) ? tr("サーバーに繋がりませんでした (ネットの接続を確かめてください)", "Could not reach the server (check your connection)") : m;
    } finally {
      uniqueLoading.value = false;
    }
  })().finally(() => { inFlight = null; });
  return inFlight.then(() => null);
}
