/**
 * gem-sockets.ts — ヴァールの天秤の「売るソケット」(5 = 既定 / 2) をジェムごとに覚える所 (A-31s・A-36、12-24)
 *
 * 要望 88929ee4「CoEA 用のコメットは 2 スロで良く…2 スロで売るか 5 スロで売るかを選べるように」→ オーナー 12-24「進めて」。
 * アプリと Web で同じ置き場 (オーナー 12-23「アプリもウェブに合わせて同じ仕組みで」)。localStorage `exiledesk.gem.sockets`
 * = { 英名: 2 } (5 は書かない = 既定との違いだけ)。読めない JSON・形の違う物は黙って空 (vaal-memory.ts と同じ)。
 * 売値の置き場 (vaal-memory ④) は 2 の時だけ別の行 (saleBookKey) に持つので、5 と 2 を行き来しても両方残る。
 */
import { ref } from "vue";
import type { SocketPlan } from "./model";

export const SOCKETS_KEY = "exiledesk.gem.sockets";

function read(): Record<string, 2> {
  try {
    const raw = localStorage.getItem(SOCKETS_KEY);
    const v = raw == null ? null : (JSON.parse(raw) as unknown);
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: Record<string, 2> = {};
    for (const [en, n] of Object.entries(v)) if (en && n === 2) out[en] = 2;
    return out;
  } catch {
    return {}; // localStorage の無い所 (検算の台本)
  }
}
const book = ref<Record<string, 2>>(read());

/** そのジェムの売るソケット (覚えが無ければ 5) */
export function socketsOf(en: string | null | undefined): SocketPlan {
  return en && book.value[en] === 2 ? 2 : 5;
}

/** 売るソケットを覚える (5 は行を消す) */
export function setSockets(en: string, s: SocketPlan): void {
  if (!en || socketsOf(en) === s) return;
  const next = { ...book.value };
  if (s === 2) next[en] = 2;
  else delete next[en];
  book.value = next;
  try {
    localStorage.setItem(SOCKETS_KEY, JSON.stringify(next));
  } catch {
    /* 保存できなくてもその場では使える */
  }
}

/** 売値の置き場の行の鍵 (5 = 英名のまま = 前の形、2 = 「英名#2」) */
export const saleBookKey = (en: string, s: SocketPlan = socketsOf(en)): string => (s === 2 ? `${en}#2` : en);

if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  window.addEventListener("storage", (e) => {
    if (e.key == null || e.key === SOCKETS_KEY) book.value = read();
  });
}
