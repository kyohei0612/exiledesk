/**
 * tree-run-worker.ts — 100 人回しの手分けの作業員 (Web Worker、S-71i・スイッチ runWorkers)。画面の側 (use-tree-run-split) が 1 人ずつ番号を配り、ここが回して返す。
 * 回すのは tree-run の personAt・firstTryOf (画面の側の 1 本の回しと同じ関数)。運の列は人ごとに独り立ち (perBox "field"・デイリーの "align") なので、どの作業員が何人目を回しても同じ数。
 * エンジンのデータはここで読む。値段は表で受け、表に無い鍵が出たら miss で返す (画面の側が 1 本の回しでやり直す)
 */
import { loadHtcPatch } from "../../htc/patch";
import { firstTryPerson, personAt, runSetup, stopAimedOf, type TreeRunOpts } from "./tree-run";
import { withTreeTune } from "./tree-tune";
import { lang, type Lang } from "../../../i18n/lang";
import type { TreeDoc } from "./tree-model";
import type { PatchData } from "../../craft-stage/engine";

/** 画面の側 → 作業員 */
export type SplitIn =
  | { t: "run"; id: number; doc: TreeDoc; seed: number; price: Record<string, number>; capDiv: number; startCost: number; lang: Lang; /** 運の列 (無ければ "field"、D-58d) */ perBox?: "field" | "align" }
  | { t: "one"; id: number; i: number }
  | { t: "first"; id: number };
/** 作業員 → 画面の側 (p は tree-run の Person の写し、aimed = 止まった人の ☑) */
export type SplitOut =
  | { t: "one"; id: number; i: number; p: unknown; aimed?: string[] }
  | { t: "first"; id: number; f: unknown; /** 完成で終わった時の品と箱 */ item?: unknown; at?: string }
  | { t: "miss"; id: number; keys: string[] }
  | { t: "err"; id: number; msg: string };

const data: Promise<PatchData> = loadHtcPatch();
let cur: { id: number; doc: TreeDoc; opts: TreeRunOpts; setup: ReturnType<typeof runSetup> } | null = null;
let miss = new Set<string>();

const post = (m: SplitOut): void => { (self as unknown as { postMessage: (m: SplitOut) => void }).postMessage(m); };

async function onJob(m: SplitIn): Promise<void> {
  const d = await data;
  if (m.t === "run") {
    lang.value = m.lang;
    const table = m.price;
    const price = (k: string): number => { const v = table[k]; if (v === undefined) { miss.add(k); return 0; } return v; };
    const opts: TreeRunOpts = { n: 0, seed: m.seed, perBox: m.perBox ?? "field", price, capDiv: m.capDiv, startCost: m.startCost };
    miss = new Set();
    cur = { id: m.id, doc: m.doc, opts, setup: withTreeTune(m.doc, () => runSetup(d, m.doc, opts)) };
    return;
  }
  const c = cur;
  if (!c || c.id !== m.id) return;
  if (m.t === "one") {
    const p = withTreeTune(c.doc, () => personAt(d, c.doc, c.opts, c.setup, m.i));
    if (miss.size) { post({ t: "miss", id: m.id, keys: [...miss] }); return; }
    const aimed = p.end === "stuck" && p.why ? stopAimedOf(p.why.item) : null;
    post({ t: "one", id: m.id, i: m.i, p, ...(aimed ? { aimed: [...aimed] } : {}) });
  } else {
    const p = withTreeTune(c.doc, () => firstTryPerson(d, c.doc, c.opts, c.setup));
    if (miss.size) { post({ t: "miss", id: m.id, keys: [...miss] }); return; }
    // 完成の人は品と箱も返す (デイリーの物差し doneOk は画面の側でかける、S-71i ⑤)
    post({ t: "first", id: m.id, f: { end: p.end, cost: p.cost, restarts: p.restarts }, ...(p.end === "done" && p.why ? { item: p.why.item, at: p.at } : {}) });
  }
}

// 受けた順に 1 つずつ (データを読む間に来た物も順のまま)
let chain: Promise<void> = Promise.resolve();
self.addEventListener("message", (e: MessageEvent<SplitIn>) => {
  const m = e.data;
  chain = chain.then(() => onJob(m)).catch((err: unknown) => { post({ t: "err", id: m.id, msg: err instanceof Error ? `${err.message}\n${err.stack ?? ""}` : String(err) }); });
});
