/**
 * tree-bug-send.ts — 止まりのカードの「不具合を送る」を窓を開かずにその場で送る (S-72h、スイッチ stopCard。オーナー 11-25「要望を送るおしたら文章も表示させずに
 * 押した瞬間送りましたに代わってそのアカウントから同じボタン押せないようにしてくれ」「3回連続までおｋとして4回目以降は1分のインターバルにしようか　表示も出してあげて」)。
 * 印は kind "bug" + context.from "treeStop" (サーバーはこの印だけ別に数える = 3 件続けてまで・4 件目から前の 1 件から 60 秒、断ると 429 と retryAfter 秒、Y-43b)。
 * 画面でも同じ数えを先にして押せなくする (サーバーは最後の守り)。同じ木・同じ箱・同じ止まり方は、このブラウザでは 1 回だけ (送った鍵を覚える)。
 * 付ける画面の状態は要望の窓と同じ部品から組む (版・URL・端末の番号・画面のまとめ・直前の流れ・JS エラー・作りかけの木・置いた順の記録)
 */
import { ref } from "vue";
import pkg from "../../../../package.json";
import { WEB_API_BASE } from "../../../web/config";
import { diagNow, track, trailNow } from "../../../web/track";
import { sceneNow } from "../../../web/feedback-scene";
import { treeDraftNow } from "../../../web/feedback-tree";
import { rememberSent } from "../../../state/feedback-replies";
import { actLogCode } from "./act-log";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";

const KEY = "exiledesk.tree.bugSent";
/** 続けて送れる数と、その後にあける秒 (サーバーの Y-43b と同じ) */
const STREAK = 3, GAP = 60;
interface Saved { keys: string[]; times: number[] }
const load = (): Saved => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null; return { keys: s?.keys ?? [], times: s?.times ?? [] }; } catch { return { keys: [], times: [] }; } };
const save = (s: Saved): void => { try { localStorage.setItem(KEY, JSON.stringify({ keys: s.keys.slice(-200), times: s.times.slice(-10) })); } catch { /* 入らない端末は覚えない */ } };

/** 送った鍵 (画面が見る。押すと増える) */
export const sentKeys = ref<ReadonlySet<string>>(new Set(load().keys));
/** サーバーに断られた時の「この時まで待つ」(ms) */
const waitUntil = ref(0);

/** 同じ不具合の鍵 = 木の中身 + 止まった箱 + 止まり方 (短い数にする) */
export function bugKey(doc: TreeDoc, box: string, why: string): string {
  const s = `${JSON.stringify(doc.boxes)}|${doc.base}|${box}|${why}`;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `${box}:${(h >>> 0).toString(36)}`;
}

/** あと何秒待つか (0 = 送れる)。続けて 3 件送った後は前の 1 件から 60 秒。60 秒あいたら数え直し */
export function waitSec(now = Date.now()): number {
  const t = load().times;
  let n = 0;
  for (let i = t.length - 1; i >= 0; i--) { if (i < t.length - 1 && t[i + 1]! - t[i]! >= GAP * 1000) break; n++; }
  const last = t[t.length - 1] ?? 0, mine = n >= STREAK && now - last < GAP * 1000 ? Math.ceil((GAP * 1000 - (now - last)) / 1000) : 0;
  return Math.max(mine, Math.ceil((waitUntil.value - now) / 1000), 0);
}

export type SendResult = { ok: true } | { ok: false; wait: number } | { ok: false; error: string };
/** その場で送る。key = bugKey、text = 何が起きたか (stopReport の文) */
export async function sendTreeBug(key: string, box: string, text: string): Promise<SendResult> {
  const w = waitSec();
  if (w > 0) return { ok: false, wait: w };
  try {
    const sc = await sceneNow().catch(() => null), d = diagNow();
    const context = {
      from: "treeStop", stop: { box },
      version: pkg.version, url: location.href,
      uid: (() => { try { return localStorage.getItem("exiledesk.web.uid") ?? null; } catch { return null; } })(),
      summaryJa: sc?.summaryJa ?? [], ...(sc ? { scene: sc.scene } : {}),
      viewport: `${window.innerWidth}x${window.innerHeight}`, lang: navigator.language,
      trail: trailNow(), errors: d.errors, console: d.console,
      treeDraft: treeDraftNow(), actLog: await actLogCode(40_000).catch(() => null),
    };
    const r = await fetch(`${WEB_API_BASE}/feedback`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "bug", text, contact: "", website: "", context }) });
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; id?: string; retryAfter?: number };
    if (r.status === 429) { const s = Math.max(1, Math.round(Number(j.retryAfter) || GAP)); waitUntil.value = Date.now() + s * 1000; return { ok: false, wait: s }; }
    if (!r.ok || !j.ok) return { ok: false, error: j.error ?? `${r.status}` };
    if (j.id) rememberSent(j.id, text);
    const s = load(); s.keys.push(key); s.times.push(Date.now()); save(s);
    sentKeys.value = new Set(s.keys);
    track("feedback:sent");
    return { ok: true };
  } catch (e) { return { ok: false, error: String((e as Error).message ?? e) }; }
}
