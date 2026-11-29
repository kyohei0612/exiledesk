/**
 * use-tree-run-split.ts — 普段の 100 人回し・試走を作業員 (Web Worker、services の tree-run-worker) に 1 人ずつ配って回す (S-71i、スイッチ runWorkers)。
 * 1 人目を最初に、次に 1 人目の挑戦 (S-72c)、後は空いた作業員から次の番号。受けた人は番号の順に並べ、今と同じ数え (tree-run の summarize) にする。
 * 運の列は人ごとに独り立ち (perBox "field") なので、手分けしても画面の側の 1 本の回し (同じ種・perBox "field") と同じ数。
 * 値段の表に無い鍵・作業員の失敗の時は SplitFall を投げる → 呼ぶ側 (use-tree-run) が 1 本の回しでやり直す
 */
import { DEV_BUILD } from "../../../web/release-flags";
import { noteStopAimed, summarize, type Person, type TreeRunOpts, type TreeRunResult } from "../../../services/simulator/tree/tree-run";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import type { StageItem } from "../../../services/craft-stage/engine";
import type { SplitIn, SplitOut } from "../../../services/simulator/tree/tree-run-worker";
import { ESSENCE_KEYS, PRICE_KEYS } from "../../../services/craft-stage/engine";
import { CRAFT_RUNE_KEYS } from "../../../state/for-share/craft-stage-shelf";
import { lang } from "../../../i18n/lang";
import { devLog } from "../../../web/dev-log";

/** 作業員に任せられない (表に無い鍵・作れない・落ちた)。呼ぶ側は 1 本の回しでやり直す */
export class SplitFall extends Error {}

/** 作業員の数 = CPU の数 − 1 (2〜4) */
const poolSize = (): number => Math.min(4, Math.max(2, (typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 2 : 2) - 1));
/** 作業員は使い回す (エンジンのデータを読むのは 1 回)。中止・失敗の時は止めて捨てる */
let pool: Worker[] = [];
let runId = 0;
function workers(k: number): Worker[] {
  while (pool.length < k) pool.push(new Worker(new URL("../../../services/simulator/tree/tree-run-worker.ts", import.meta.url), { type: "module" }));
  return pool.slice(0, k);
}
function dropPool(): void { for (const w of pool) w.terminate(); pool = []; }

/** 手分けで回せるか (Worker がある・開発版の ?off= が無い = 作業員の側でスイッチが同じになる) */
export function splitOk(): boolean {
  if (typeof Worker === "undefined") return false;
  if (DEV_BUILD && typeof location !== "undefined" && new URLSearchParams(location.search).get("off")) return false;
  return true;
}

/** 値段の表 (神建て) = 棚の鍵全部 + 木の中の文字 (手の鍵・お告げ)。表に無い鍵が回しで出たら作業員が miss で返す */
function priceTable(doc: TreeDoc, price: (k: string) => number): Record<string, number> {
  const keys = new Set<string>(["divine", "mirror"]);
  const named = PRICE_KEYS as unknown as Record<string, Record<string, unknown>>;
  for (const g of Object.values(named)) for (const k of Object.keys(g)) keys.add(k);
  for (const k of Object.keys(ESSENCE_KEYS as unknown as Record<string, unknown>)) keys.add(k);
  for (const k of CRAFT_RUNE_KEYS) keys.add(k);
  const walk = (v: unknown): void => {
    if (typeof v === "string") { if (v.length < 200) keys.add(v); return; }
    if (Array.isArray(v)) { for (const x of v) walk(x); return; }
    if (v && typeof v === "object") for (const x of Object.values(v)) walk(x);
  };
  for (const b of Object.values(doc.boxes)) walk(b.hand);
  const out: Record<string, number> = {};
  for (const k of keys) out[k] = price(k);
  return out;
}

export interface SplitArgs { doc: TreeDoc; seed: number; n: number; price: (k: string) => number; capDiv: number; startCost: number; firstTry: boolean; /** 運の列 (無ければ "field"。デイリーの ALIGN_FROM からのお題は "align" = D-58d) */ perBox?: "field" | "align" }
/** 1 人目の挑戦の返り */
export type SplitFirst = { f: NonNullable<TreeRunResult["firstTry"]>; item?: StageItem; at?: string };
export interface SplitSrc {
  /** i 人目 (番号の順) が届くまで待つ */
  person(i: number): Promise<Person>;
  /** 1 人目の挑戦 (firstTry の時だけ)。完成で終わった時は品と箱も (デイリーの doneOk をかける、S-71i ⑤) */
  first(): Promise<SplitFirst>;
  /** 止める (作業員を捨てる) */
  stop(): void;
}

/** 回し始める。作業員が作れなければ SplitFall */
export function splitStart(a: SplitArgs): SplitSrc {
  const id = ++runId;
  let ws: Worker[];
  try { ws = workers(Math.min(poolSize(), Math.max(1, a.n))); } catch (e) { dropPool(); throw new SplitFall(String(e)); }
  const t0 = performance.now();
  const people: (Person | undefined)[] = new Array(a.n);
  const wait = new Map<number | "first", { res: (v: never) => void; rej: (e: unknown) => void }>();
  let firstVal: SplitFirst | undefined, failed: SplitFall | null = null, stopped = false;
  const jobs: Array<number | "first"> = [0, ...(a.firstTry ? ["first" as const] : []), ...Array.from({ length: a.n - 1 }, (_, k) => k + 1)];
  const fail = (why: string): void => {
    if (failed || stopped) return;
    failed = new SplitFall(why); devLog("tree-run-split", { fall: why });
    dropPool();
    for (const w of wait.values()) w.rej(failed);
    wait.clear();
  };
  const give = (w: Worker): void => {
    const j = jobs.shift();
    if (j === undefined) return;
    w.postMessage((j === "first" ? { t: "first", id } : { t: "one", id, i: j }) satisfies SplitIn);
  };
  const run: SplitIn = { t: "run", id, doc: JSON.parse(JSON.stringify(a.doc)) as TreeDoc, seed: a.seed, price: priceTable(a.doc, a.price), capDiv: a.capDiv, startCost: a.startCost, lang: lang.value, ...(a.perBox === "align" ? { perBox: "align" as const } : {}) };
  for (const w of ws) {
    w.onmessage = (e: MessageEvent<SplitOut>): void => {
      const m = e.data;
      if (m.id !== id || stopped || failed) return;
      if (m.t === "miss") return fail(`値段の表に無い鍵: ${m.keys.join(",")}`);
      if (m.t === "err") return fail(m.msg);
      if (m.t === "one") {
        const p = m.p as Person;
        if (m.aimed && p.why) noteStopAimed(p.why.item, new Set(m.aimed));
        people[m.i] = p;
        const h = wait.get(m.i); if (h) { wait.delete(m.i); h.res(p as never); }
      } else {
        firstVal = { f: m.f as SplitFirst["f"], ...(m.item ? { item: m.item as StageItem, at: m.at } : {}) };
        const h = wait.get("first"); if (h) { wait.delete("first"); h.res(firstVal as never); }
      }
      if (!jobs.length && people.every(Boolean) && (!a.firstTry || firstVal)) devLog("tree-run-split", { n: a.n, workers: ws.length, ms: Math.round(performance.now() - t0) });
      give(w);
    };
    w.onerror = (e: ErrorEvent): void => { e.preventDefault(); fail(e.message || "作業員が落ちた"); };
    w.onmessageerror = (): void => fail("作業員の返事が読めない");
    try { w.postMessage(run); } catch (e) { fail(String(e)); break; }
    give(w);
  }
  const await1 = <T>(key: number | "first", have: () => T | undefined): Promise<T> => {
    if (failed) return Promise.reject(failed);
    const v = have();
    if (v !== undefined) return Promise.resolve(v);
    return new Promise<T>((res, rej) => { wait.set(key, { res: res as (v: never) => void, rej }); });
  };
  return {
    person: (i) => await1(i, () => people[i]),
    first: () => await1("first", () => firstVal),
    stop: () => { if (stopped) return; stopped = true; if (people.every(Boolean) && (!a.firstTry || firstVal)) return; dropPool(); },
  };
}

/** 届いた人の数え (tree-run の runTreeSteps の最後と同じ summarize) */
export const splitSum = (doc: TreeDoc, people: readonly Person[], startCost: number, capDiv: number, capSteps: number): TreeRunResult => summarize(doc, people, startCost, { div: capDiv, steps: capSteps });

/**
 * デイリーの完成の物差し (S-71i ⑤): 作業員は doneOk 無しで回すので、完成の箱に着いた人に画面の側で doneOk をかける。
 * 足りない人は tree-run の runOne の doneOk と同じ形 (その箱の失敗・unmet、品は持たない) に直す。doneOk が無ければそのまま
 */
export function splitDoneOk(p: Person, ok: TreeRunOpts["doneOk"]): Person {
  if (!ok || p.end !== "done" || !p.why || ok(p.why.item, p.at)) return p;
  const { why: _why, ...rest } = p;
  return { ...rest, end: "failed", unmet: true };
}
/** 1 人目の挑戦に同じ物差しをかける */
export const splitFirstOk = (x: SplitFirst, ok: TreeRunOpts["doneOk"]): SplitFirst["f"] =>
  ok && x.f.end === "done" && x.item && x.at !== undefined && !ok(x.item, x.at) ? { ...x.f, end: "failed" } : x.f;
