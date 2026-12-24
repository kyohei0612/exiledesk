/**
 * ユニークの相場を poe.ninja の stash (出品の値) から取って表にする (app.md A-19b、2026-12-24 アプリ部長)。
 * オーナー 12-24「ならユニークアプリに合った奴復活させるか1.0仕様で　それよかったらウェブに導入する」→ 案を見て「たてて」。
 *
 * - リーグ: カレンシーの相場の表 (KV ranking、market/ninja.ts) のリーグ = 今のリーグ (E-08)。index-state は読み直さない
 * - 値: 種類ごとの `/poe2/api/economy/stash/current/item/overview?league=…&type=<種類>` (8 本)。神建ての primaryValue、
 *   高貴・カオスは同じ応答の core.rates。ルーンマスター (ベースが Runemastered …) の行は入れない
 * - CPU の枠 (無料の cron は 1 回 10ms): 8 本を 1 回で読むと手元で 約 12ms (読み + 行作り 5.0・前の表 1.8・書き出し 2.3・毎時の推移 3.0、12-24 に写しで測った)。
 *   そこで専用の cron 1 本 (UNIQUES_CRON、毎時 30 分と 45 分) で半分ずつ (UNIQUE_PARTS、手元で 4.7ms と 3.6ms) 取り、KV は半分ごと
 *   (`uniques:0`・`uniques:1`) に置く。前の表は取れなかった種類がある時だけ読む。値段の推移は貯めない (画面は応答の 7 日の線で描く = A-17b の埋め)
 * - 配り口 /uniques.json は 2 つの KV の字をそのまま並べるだけ (読み直さない): `{"parts":[<0>,<1>]}`。無い半分は null
 * - 外へ行くのはこの cron だけ (Y-42)。取引所の最安の見回りはしない (検索を開くリンクだけ、画面の側 = Y-42b)
 */
import type { Env, Fetch } from "../types";

const API = "https://poe.ninja/poe2/api";
/** poe.ninja の種類 (取る単位)。遺物は UniqueSanctumRelics (UniqueRelics は 404、09-26) */
export const UNIQUE_TYPES = ["UniqueWeapons", "UniqueArmours", "UniqueAccessories", "UniqueJewels", "UniqueFlasks", "UniqueCharms", "UniqueSanctumRelics", "UniqueTablets"] as const;
/** 1 回の cron で取る半分 (重い防具と武器を分ける。12-24 の写しで 4.7ms・3.6ms) */
export const UNIQUE_PARTS: readonly (readonly string[])[] = [
  ["UniqueArmours", "UniqueJewels", "UniqueFlasks", "UniqueSanctumRelics"],
  ["UniqueWeapons", "UniqueAccessories", "UniqueCharms", "UniqueTablets"],
];
/** 専用の cron (wrangler.jsonc の crons と同じ字)。30 分 = 半分 0、45 分 = 半分 1 */
export const UNIQUES_CRON = "30,45 * * * *";
export const UNIQUES_MINUTES = [30, 45] as const;
export const uniquesKey = (part: number): string => `uniques:${part}`;
const UA = { accept: "application/json", "user-agent": "ExileDesk-web/0.1 (https://github.com/kyohei0612/exiledesk)" };

interface NinjaMod { text: string; optional?: boolean }
interface StashLine {
  detailsId?: string; name?: string; baseType?: string; icon?: string; category?: string; levelRequired?: number;
  primaryValue?: number; listingCount?: number; corrupted?: boolean; flavourText?: string;
  sparkLine?: { totalChange?: number; data?: (number | null)[] };
  implicitModifiers?: NinjaMod[]; explicitModifiers?: NinjaMod[]; propertyModifiers?: NinjaMod[]; requirementModifiers?: NinjaMod[];
  grantedSkillModifiers?: NinjaMod[]; utilityModifiers?: NinjaMod[];
}
interface StashOverview { core?: { primary?: string; rates?: { exalted?: number; chaos?: number } }; lines?: StashLine[] }

/** MOD の 1 行 (英語、[Tag|表示] の印つき)。o = 「どれかが付く」行 */
export interface UniqueMod { t: string; o?: 1 }
export interface UniqueRow {
  /** poe.ninja の detailsId (コラプトの行も別の id) */
  id: string;
  name: string;
  base: string;
  icon: string;
  /** poe.ninja の種類 (UniqueWeapons …) */
  type: string;
  /** poe.ninja の分類 ("[Wand]"・"Body Armour" …) */
  cat: string;
  lvl: number;
  /** 1 個 = ? 神 */
  divine: number;
  listings: number;
  corrupted: boolean;
  /** 7 日の線 (最初の日 = 1 の倍率、欠けた日は前の日で埋める) と 7 日の変化 (%) */
  spark: number[];
  change: number;
  /** 名前のカード (アプリが 1.0 の辞書で訳す) */
  card: { imp: UniqueMod[]; exp: UniqueMod[]; prop: string[]; req: string[]; skill: string[]; util: string[]; flav: string };
}
/** 半分の表 (KV uniques:<半分>) */
export interface UniquePart {
  part: number;
  league: string;
  at: number;
  /** 1 神 = ? 高貴 / カオス */
  exalted: number;
  chaos: number;
  rows: UniqueRow[];
  /** 取れなかった種類 (前の表の行を残した物) */
  failed: string[];
}

/** 7 日の変化 (最初の日からの %、欠けは null) → 倍率の線 (欠けは前の日で埋める) */
export function sparkOf(data: (number | null)[] | undefined): number[] {
  const out: number[] = [];
  let last: number | null = null;
  for (const v of data ?? []) {
    if (typeof v === "number" && v > -100) last = 1 + v / 100;
    if (last != null) out.push(Number(last.toPrecision(4)));
  }
  return out;
}
const mods = (m: NinjaMod[] | undefined): UniqueMod[] => (m ?? []).map((x) => (x.optional ? { t: x.text, o: 1 as const } : { t: x.text }));
const texts = (m: NinjaMod[] | undefined): string[] => (m ?? []).map((x) => x.text);

/** 1 本の応答 → 行 (値の無い行・ルーンマスターは入れない)。形が違えば投げる */
export function uniqueRowsOf(o: StashOverview, type: string): UniqueRow[] {
  if (o.core?.primary !== "divine" || !Array.isArray(o.lines)) throw new Error("返りの形が違う");
  const rows: UniqueRow[] = [];
  for (const l of o.lines) {
    const v = l.primaryValue ?? 0;
    const base = l.baseType ?? "";
    if (!l.detailsId || !l.name || !(v > 0) || /^Runemastered /.test(base)) continue;
    rows.push({
      id: l.detailsId, name: l.name, base, icon: l.icon ?? "", type, cat: l.category ?? "", lvl: l.levelRequired ?? 0,
      divine: v, listings: l.listingCount ?? 0, corrupted: !!l.corrupted, spark: sparkOf(l.sparkLine?.data), change: l.sparkLine?.totalChange ?? 0,
      card: { imp: mods(l.implicitModifiers), exp: mods(l.explicitModifiers), prop: texts(l.propertyModifiers), req: texts(l.requirementModifiers), skill: texts(l.grantedSkillModifiers), util: texts(l.utilityModifiers), flav: l.flavourText ?? "" },
    });
  }
  return rows;
}

/**
 * 半分の表を作る。取れなかった種類は前の表 (同じリーグ、取れなかった時だけ読む) の行を残して failed に入れる。
 * 全部の種類が取れない・神のレートが取れない時は投げる (KV の前の値は残る)
 */
export async function fetchUniquePart(fetchFn: Fetch, league: string, part: number, readPrev: () => Promise<UniquePart | null>, now: Date): Promise<UniquePart> {
  const types = UNIQUE_PARTS[part] ?? [];
  const got = new Map<string, UniqueRow[]>();
  const failed: string[] = [];
  let exalted = 0, chaos = 0;
  await Promise.all(types.map(async (type) => {
    try {
      const r = await fetchFn(`${API}/economy/stash/current/item/overview?league=${encodeURIComponent(league)}&type=${type}`, { headers: UA, signal: AbortSignal.timeout(20_000) });
      if (!r.ok) throw new Error(`${r.status}`);
      const o = (await r.json()) as StashOverview;
      got.set(type, uniqueRowsOf(o, type));
      if (!(exalted > 0)) { exalted = o.core?.rates?.exalted ?? 0; chaos = o.core?.rates?.chaos ?? 0; }
    } catch (e) {
      failed.push(`${type} (${String(e).slice(0, 60)})`);
    }
  }));
  if (failed.length === types.length) throw new Error(`全部の種類が取れない: ${failed[0]}`);
  if (!(exalted > 0) || !(chaos > 0)) throw new Error("神のレートが取れない");
  if (failed.length) {
    const prev = await readPrev();
    if (prev?.league === league) for (const f of failed) { const t = f.split(" ")[0]!; got.set(t, prev.rows.filter((x) => x.type === t)); }
  }
  const rows = types.flatMap((t) => got.get(t) ?? []);
  return { part, league, at: now.getTime(), exalted, chaos, rows, failed };
}

/** その時刻の cron が受け持つ半分 (30 分台 = 0、45 分台 = 1) */
export const partOfMinute = (minute: number): number => (minute >= UNIQUES_MINUTES[1] ? 1 : 0);

/**
 * /uniques.json をブラウザと端が覚える秒: 次の半分の取り直し (毎時 30 分・45 分) の 7 分後まで、最低 60 秒
 */
export function secondsUntilNextUniques(now: Date): number {
  const sec = now.getUTCMinutes() * 60 + now.getUTCSeconds();
  const next = Math.min(...UNIQUES_MINUTES.map((m) => (m * 60 + 420 - sec + 3600) % 3600));
  return Math.max(60, next);
}

/**
 * cron (UNIQUES_CRON) から: その回の半分を KV ranking のリーグで取り直して KV uniques:<半分> に置く。
 * ranking がまだ無い (リーグが分からない) 時は取らない。一部が取れない時は前の行を残して控え (異常) に 1 行
 */
export async function refreshUniques(env: Env, fetchFn: Fetch, now: Date, alert: (what: string, msg: string) => Promise<unknown>): Promise<UniquePart | null> {
  const rk = await env.LIVE.get("ranking", { cacheTtl: 300 });
  // リーグ名だけ字で拾う (表を全部は読まない = CPU)
  const league = rk?.match(/"league":"((?:[^"\\]|\\.)*)"/)?.[1] ?? "";
  if (!league) return null;
  const part = partOfMinute(now.getUTCMinutes());
  const key = uniquesKey(part);
  const readPrev = async (): Promise<UniquePart | null> => {
    try { const raw = await env.LIVE.get(key); return raw ? (JSON.parse(raw) as UniquePart) : null; } catch { return null; }
  };
  const t = await fetchUniquePart(fetchFn, league, part, readPrev, now);
  if (t.failed.length) await alert("ユニークの相場 (ninja)", `取れなかった種類 (前の値のまま): ${t.failed.join(", ").slice(0, 200)}`);
  await env.LIVE.put(key, JSON.stringify(t));
  return t;
}

/** GET /uniques.json: 2 つの半分の字を読み直さずに並べる。どちらも無ければ null (道は 404) */
export async function uniquesBody(env: Env): Promise<string | null> {
  const raws = await Promise.all(UNIQUE_PARTS.map((_, i) => env.LIVE.get(uniquesKey(i), { cacheTtl: 300 })));
  if (raws.every((r) => !r)) return null;
  return `{"parts":[${raws.map((r) => r ?? "null").join(",")}]}`;
}
