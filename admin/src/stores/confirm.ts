/**
 * 確かめの窓 (Y-112 ①)。書く手は全部ここを通すか、8 秒の待ち (queue.ts) を通す。
 * ask() は窓を開いて、[置く] で { ok: true }、やめると { ok: false } を返す。
 * reason を渡すと訳の欄が出て、空のままでは置けない (記事を消す・箱を消す)。
 */
import { reactive } from "vue";

export interface DiffLine { sign: "-" | "+" | " "; text: string }
export interface ConfirmReq {
  title: string;
  /** どこへ (KV の鍵・D1 の表と id) */
  where: string[];
  /** 前 → 後 (全文。切らない) */
  diff: DiffLine[];
  note?: string;
  okLabel?: string;
  danger?: boolean;
  reason?: { label: string; placeholder?: string };
}
export interface ConfirmRes { ok: boolean; reason?: string }

export const confirmState = reactive({
  open: false,
  req: null as ConfirmReq | null,
  openedAt: 0,
  resolve: null as ((r: ConfirmRes) => void) | null,
});

export function ask(req: ConfirmReq): Promise<ConfirmRes> {
  confirmState.resolve?.({ ok: false });
  return new Promise((resolve) => {
    confirmState.req = req;
    confirmState.open = true;
    confirmState.openedAt = performance.now();
    confirmState.resolve = resolve;
  });
}

export function settle(r: ConfirmRes) {
  const fn = confirmState.resolve;
  confirmState.resolve = null;
  confirmState.open = false;
  fn?.(r);
}

/** 前の値を - の行、後の値を + の行に (複数行の文は行ごとに) */
export function lines(sign: "-" | "+", label: string, value: unknown): DiffLine[] {
  if (value === null || value === undefined || value === "") return [{ sign, text: `${label}(無し)` }];
  const s = typeof value === "string" ? value : JSON.stringify(value, null, 1);
  return s.split("\n").map((t, i) => ({ sign, text: i === 0 ? `${label}${t}` : `   ${t}` }));
}

/** 離れる前の確かめ (直している欄を捨てるか) */
export async function askLeave(what: string): Promise<boolean> {
  const r = await ask({
    title: "直している途中です",
    where: [what],
    diff: [{ sign: "-", text: "直した中身は捨てます (本番には何も書いていません)" }],
    okLabel: "捨てて移る",
    danger: true,
  });
  return r.ok;
}
