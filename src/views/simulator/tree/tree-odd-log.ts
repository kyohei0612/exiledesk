/**
 * tree-odd-log.ts — 100 人回しが終わった時、予測不可 (S-33e ⑨) があれば解析の記録 `tree_odd` を 1 件 (S-33e ⑩・Y-60b)。
 * 予測不可は不具合でないので要望には送らず (前のカードの「不具合を送る」= スイッチ oddSend はやめた)、どの手・どの MOD で起きやすいかを解析で数える
 * (オーナー 11-29「Aでおｋ」、案 A)。logRecord の 1 便に乗るので D1 の行・Worker の回数は増えない。名前・IP・木の全体は入れない (Y-62)。
 * 1 人 (この端末) から 1 回きり。送ったら端末に印を残す (解析がパンクしないよう、オーナー 11-29)
 */
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import type { TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { stepOf } from "../../../services/simulator/tree/tree-goal-stop";
import { logRecord } from "../../../utils/log-record";
import { routeKeyOf } from "./use-tree-check";

/** カードは多い順 5 枚まで・1 枚の MOD は多い順 3 つまで */
const CARD_MAX = 5, MOD_MAX = 3;
/** 送った印 (端末に残す)。localStorage が使えない時も 1 訪問 1 回にする */
const SENT_KEY = "exiledesk.treeOdd.sent";
let sent = false;
/** 短い鍵 (FNV-1a 32bit)。木の形をそのまま入れない */
export function fnv(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

/** 記録の中身 (予測不可が無ければ null)。kind = goal (狙い無しの手で狙いが先に付いた) / ess (後のエッセンス・合金と同じ系統が先に付いた) / low (低いティアで付いた) */
export function oddRecordOf(doc: TreeDoc, r: TreeRunResult): Record<string, unknown> | null {
  const rows = Object.values(r.stopWin ?? {}).filter((w) => doc.boxes[w.at]?.hand && w.n > 0).sort((a, z) => z.n - a.n).slice(0, CARD_MAX);
  if (!rows.length) return null;
  const cards = rows.map((w) => ({
    kind: w.kind, step: stepOf(doc, w.at), hand: doc.boxes[w.at]!.hand!.currency, ...(w.kind === "ess" && w.hand ? { ess: w.hand } : {}),
    mod: Object.entries(w.mods).sort((a, z) => z[1] - a[1]).slice(0, MOD_MAX).map(([id, n]) => `${id}×${n}`), n: w.n,
  }));
  return { v: 1, n: r.n, cards, aims: (doc.memoAims ?? []).map((a) => `${a.modId}#${a.tier}`), base: doc.base, t: fnv(routeKeyOf(doc)) };
}

/** 100 人回しの終わりに呼ぶ (中止・試走・10 人回しは呼ばない)。1 人 (この端末) から 1 回きり (オーナー 11-29「同じ人からは1回だけでいい　パンクするでしょ解析」) */
export function noteOddRun(doc: TreeDoc, r: TreeRunResult): void {
  try {
    if (sent || localStorage.getItem(SENT_KEY)) return;
    const rec = oddRecordOf(doc, r);
    if (!rec) return;
    sent = true;
    localStorage.setItem(SENT_KEY, "1");
    logRecord("tree_odd", rec);
  } catch { /* 記録は落としてよい */ }
}
