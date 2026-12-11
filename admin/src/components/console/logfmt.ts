/** 記録の行の書き方 (計器と真ん中で同じ) */
import type { LogEntry } from "../../api/types";

/** 「どこへ」の id (KV fbr:<id>・daily_box:<id>・blog_posts:<id>・「D1 daily_box <id>」の形) */
export function targetId(l: LogEntry): string {
  const m = /(?:fbr:|daily_box[: ]|blog_posts[: ])\s*([A-Za-z0-9_-]+)/.exec(l.target);
  return m ? m[1] : "";
}
/** 何を + id (what に id が入っていなければ足す) */
export function logLabel(l: LogEntry): string {
  const id = targetId(l);
  return id && !l.what.includes(id) ? `${l.what} ${id}` : l.what;
}
/** 返事の記録で、強制ポップを外して置いた物 (after の中身の pop が false) */
export function quietReply(l: LogEntry): boolean {
  if (l.kind !== "reply") return false;
  const a = typeof l.after === "string" ? (() => { try { return JSON.parse(l.after as string); } catch { return null; } })() : l.after;
  return !!a && typeof a === "object" && (a as { pop?: unknown }).pop === false;
}
export const KIND_LOG_JA: Record<string, string> = { reply: "返事", box: "クラフト箱", post: "記事", done: "まとめて済み", topic: "お題", switch: "スイッチ", announce: "全体アナウンス" };
/** 戻すのに台本・置き直しを回す (時間がかかる) 記録 */
export const SLOW_UNDO: Record<string, string> = { topic: "お題を前の品で組み直しています (数十秒〜数分)", switch: "スイッチを前の形で置き直しています (10〜30 秒)", announce: "全体アナウンスを前の形で置き直しています (10〜30 秒)" };

/**
 * 止まった行の片付け (Y-119): 止まった行 (fail・途中) の後に「同じ種類・同じ先」へ通った行 (✓、戻しの行は除く) があれば「直して通過」。
 * 返り = 止まった行の id → 通った行 (一番早く通った物)。手の解決済みは l.resolved
 */
/** 記録から戻した行 (scripts/admin/write.mjs の undo はどの種類も what に「(戻す <元の記録の id>)」を入れる) */
export const isUndoRow = (l: LogEntry) => /\(戻す [^)\s]+\)/.test(l.what);
export function fixedMap(all: LogEntry[]): Map<string, LogEntry> {
  const m = new Map<string, LogEntry>();
  const oks = all.filter((x) => x.state === "ok" && !isUndoRow(x));
  for (const l of all) {
    if (l.state === "ok") continue;
    const later = oks.filter((x) => x.kind === l.kind && x.target === l.target && x.at > l.at).sort((a, b) => (a.at < b.at ? -1 : 1))[0];
    if (later) m.set(l.id, later);
  }
  return m;
}
/** まだ片付いていない止まり (上の「止まった n」・入口の札に数える物) */
export const isOpenStop = (l: LogEntry, fixed: Map<string, LogEntry>) => l.state !== "ok" && !fixed.has(l.id) && !l.resolved;

const LOG_PATH = "data-cache/admin/log.jsonl";
const clip = (v: unknown, n = 2500) => { const s = v === null || v === undefined ? "(無し)" : typeof v === "string" ? v : JSON.stringify(v, null, 1); return s.length > n ? `${s.slice(0, n)}… (以下略、記録に全部)` : s; };
/** 止まった行の「コピー」の文 (オーナーがブラックに貼って直させる 1 まとまり、Y-119) */
export function stopCopy(l: LogEntry, at: (iso: string) => string): string {
  return [
    `管理画面の「書いた事の記録」で止まった行です。ブラックとして止まった訳を調べ、原因を直してください (押し直しはオーナーが画面で。AI は管理画面の書く口を叩かない = Y-114)。`,
    `- 何を書こうとした: ${logLabel(l)} (種類 ${KIND_LOG_JA[l.kind] ?? l.kind} = ${l.kind}、${l.by === "script" ? "AI の台本" : "画面のオーナー"})`,
    `- どこへ: ${l.target}`,
    `- いつ: ${at(l.at)}${l.doneAt ? ` (止まった ${at(l.doneAt)})` : ""}`,
    `- 止まった訳: ${l.note || (l.state === "start" ? "(訳なし: 書き始めの後に結果の行が無い = 途中で落ちた)" : "(訳なし)")}`,
    ...(l.bookmark ? [`- D1 Time Travel の印: ${l.bookmark}`] : []),
    `- 記録の場所: ${LOG_PATH} (本体の checkout) の id "${l.id}" の行`,
    `- 前 (書く前の値):`, clip(l.before),
    `- 後 (書こうとした値):`, clip(l.after),
  ].join("\n");
}
/** 写す (clipboard の口が断った時は選んで写す予備) */
export async function copyText(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    const ta = Object.assign(document.createElement("textarea"), { value: t });
    ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove(); return ok;
  }
}
