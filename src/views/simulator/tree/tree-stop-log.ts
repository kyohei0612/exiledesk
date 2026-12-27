/**
 * tree-stop-log.ts — 100 人回しが終わった時、サイトの不具合の止まり (stuckWhy の印 bug、run D14) があれば解析の記録 `tree_stop` を 1 件 (run D14b・D14c・Y-60b)。
 * 組み忘れ (未設定 open)・沼・予測不可 (tree_odd)・打てない・当たらない は混ぜない。どの木のどの手で不具合が出ているかを、要望が来なくても数える
 * (オーナー 12-27「止まった人いる他にも」→「たてて」)。logRecord の 1 便に乗るので D1 の行・Worker の回数は増えない。名前・IP・木の全体は入れない (run D14c)。
 * 解析をあふれさせない: 同じ木 (t) の同じ止まり (段・手・種類) は端末から 1 回、1 端末で SENT_MAX 件まで (tree_odd の「同じ人からは1回だけ」(オーナー 11-29) を、
 * 別の不具合も数えられるよう止まりごとに緩めた物)
 */
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { STOP, type TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { stepOf } from "../../../services/simulator/tree/tree-goal-stop";
import { logRecord } from "../../../utils/log-record";
import { routeKeyOf } from "./use-tree-check";
import { fnv } from "./tree-odd-log";

/** 1 件に載せる止まりは多い順 3 つまで・短い訳は 80 字まで・1 端末で送るのは 5 件まで */
const CARD_MAX = 3, SHORT_MAX = 80, SENT_MAX = 5;
/** 送った止まりの鍵 (端末に残す)。localStorage が使えない時も 1 訪問の中では同じ物を送らない */
const SENT_KEY = "exiledesk.treeStop.sent";
const sentHere = new Set<string>();
let countHere = 0;

type Why = TreeRunResult["stuckWhy"][string];
/** 止まり方の種類 (言語に依らない札)。shape = 行き先と中身が違う / noOut = 手の結果の行き先が無い / backDiff・noBack = 戻り先 / split = 分かれ目 / noBox = 行き先の箱が無い */
function kindOf(w: Why): string {
  if (w.from || w.diff) return "shape";
  const s = w.short ?? "";
  return s === STOP.noBox() ? "noBox" : s === STOP.split() ? "split" : s === STOP.backDiff() ? "backDiff" : s === STOP.noBack() ? "noBack" : "noOut";
}

/** 記録の中身 (不具合の止まりが無ければ null)。keys = 送った印の鍵 (止まりごと、記録には入れない) */
export function stopRecordOf(doc: TreeDoc, r: TreeRunResult): { rec: Record<string, unknown>; keys: string[] } | null {
  const rows = Object.entries(r.stuckWhy).filter(([, w]) => w.bug).map(([at, w]) => ({ at, w, n: r.stuckAt[at] ?? 0 })).filter((x) => x.n > 0).sort((a, z) => z.n - a.n);
  if (!rows.length) return null;
  const t = fnv(routeKeyOf(doc));
  const cards = rows.map(({ at, w, n }) => {
    // 止まりの付け先 (at) は行き先の箱のことがある (中身の違い)。段と手は打った箱 (from) で読む
    const box = w.from ?? at, hand = doc.boxes[box]?.hand;
    return { kind: kindOf(w), step: doc.boxes[box] ? stepOf(doc, box) : null, ...(hand ? { hand: hand.currency, ...(hand.omens.length ? { omens: [...hand.omens] } : {}) } : {}), n, s: (w.short ?? w.reason).slice(0, SHORT_MAX) };
  });
  const keys = cards.map((c) => `${t}|${c.kind}|${c.step ?? ""}|${c.hand ?? ""}|${(c.omens ?? []).join(",")}`);
  return { rec: { v: 1, n: r.n, stuck: r.stuck, bug: rows.reduce((a, x) => a + x.n, 0), cards: cards.slice(0, CARD_MAX), base: doc.base, t }, keys };
}

/** 端末に残した印 (c = 送った件数、k = 送った止まりの鍵。読めなければ空) */
function sentOf(): { c: number; k: string[] } {
  try {
    const v = JSON.parse(localStorage.getItem(SENT_KEY) ?? "{}") as { c?: unknown; k?: unknown };
    return { c: typeof v.c === "number" ? v.c : 0, k: Array.isArray(v.k) ? v.k.filter((x): x is string => typeof x === "string") : [] };
  } catch { return { c: 0, k: [] }; }
}

/** 100 人回しの終わりに呼ぶ (中止・試走・10 人回しは呼ばない)。新しい止まりが 1 つも無ければ送らない */
export function noteStopRun(doc: TreeDoc, r: TreeRunResult): void {
  try {
    const got = stopRecordOf(doc, r);
    if (!got) return;
    const sent = sentOf();
    if (countHere >= SENT_MAX || sent.c >= SENT_MAX) return;
    if (got.keys.every((k) => sentHere.has(k) || sent.k.includes(k))) return;
    for (const k of got.keys) sentHere.add(k);
    countHere++;
    try { localStorage.setItem(SENT_KEY, JSON.stringify({ c: sent.c + 1, k: [...new Set([...sent.k, ...got.keys])] })); } catch { /* 端末に残せなくても 1 訪問の中は sentHere で止める */ }
    logRecord("tree_stop", got.rec);
  } catch { /* 記録は落としてよい */ }
}
