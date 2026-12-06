/**
 * use-search-hit.ts — MOD の表 (ModTable) の検索で当たった字に色を付ける (U-12r5、スイッチ modSearchHit。要望 72ff8a12 猫ごたつさん「検索したものがハイライトされるとなおよし」)。
 * DOM は書き換えず CSS Custom Highlight API (CSS.highlights) で字の範囲だけ塗る (ModText の札・数字の分かれ目をまたいでも塗れる)。
 * 色は styles/mod-source.css の ::highlight(mod-search-hit)。対応しないブラウザーでは何もしない (絞るのは今のまま)。
 * 塗る所 = 系統の行・畳む行・開いた段の表の文と札 (タグ・エッセンス名など)。% ・ティア・Lv の数の欄 (data-chip) は塗らない。
 */
import { onBeforeUnmount, onMounted, watch, type Ref } from "vue";

const NAME = "mod-search-hit";
/** 画面に表が何枚あっても 1 つの Highlight にまとめる (表ごとの範囲) */
const perTable = new Map<symbol, Range[]>();
type HL = { set(n: string, h: unknown): void; delete(n: string): void };
const reg = (): HL | null => (typeof CSS !== "undefined" && "highlights" in CSS && typeof (globalThis as { Highlight?: unknown }).Highlight === "function" ? (CSS as unknown as { highlights: HL }).highlights : null);
function publish(): void {
  const h = reg();
  if (!h) return;
  const all = [...perTable.values()].flat();
  if (!all.length) { h.delete(NAME); return; }
  const Ctor = (globalThis as unknown as { Highlight: new (...r: Range[]) => unknown }).Highlight;
  h.set(NAME, new Ctor(...all));
}

/** 1 行 (行の枠) の中の字を繋いで探し、当たった所を Range に (大文字小文字は見ない) */
function rangesIn(block: Element, q: string): Range[] {
  const nodes: Text[] = [];
  const walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement?.closest("[data-chip]") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  for (let n = walk.nextNode(); n; n = walk.nextNode()) nodes.push(n as Text);
  if (!nodes.length) return [];
  const starts: number[] = [];
  let hay = "";
  for (const n of nodes) {
    starts.push(hay.length);
    const t = n.data, lo = t.toLowerCase();
    hay += lo.length === t.length ? lo : t; // 長さの変わる字 (ごくまれ) はそのまま
  }
  const at = (i: number): [Text, number] => {
    let k = 0;
    while (k + 1 < nodes.length && starts[k + 1] <= i) k++;
    return [nodes[k], i - starts[k]];
  };
  const out: Range[] = [];
  for (let i = hay.indexOf(q); i >= 0; i = hay.indexOf(q, i + q.length)) {
    const [sn, so] = at(i), [en, eo] = at(i + q.length - 1);
    const r = document.createRange();
    r.setStart(sn, so); r.setEnd(en, eo + 1);
    out.push(r);
  }
  return out;
}

/** root = 表の外枠 (ModTable の listEl)、query = 検索欄の字。on = スイッチ */
export function useSearchHit(root: () => HTMLElement | null, query: Ref<string>, on: boolean): void {
  if (!on || !reg()) return;
  const id = Symbol(NAME);
  let raf = 0, mo: MutationObserver | null = null;
  const paint = (): void => {
    raf = 0;
    const el = root(), q = query.value.trim().toLowerCase();
    perTable.set(id, el && q ? [...el.querySelectorAll("[data-row-key], [data-fold-key]")].flatMap((b) => rangesIn(b, q)) : []);
    publish();
  };
  const later = (): void => { if (!raf) raf = requestAnimationFrame(paint); };
  watch(query, later);
  onMounted(() => {
    const el = root();
    if (!el) return;
    // 段の表を開く・畳む行を開く・言葉の切り替えなど、表の中が変わったら塗り直す (塗りは DOM を変えないので自分では回らない)
    mo = new MutationObserver(() => { if (query.value.trim()) later(); });
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    later();
  });
  onBeforeUnmount(() => { mo?.disconnect(); if (raf) cancelAnimationFrame(raf); perTable.delete(id); publish(); });
}
