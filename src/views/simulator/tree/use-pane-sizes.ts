/**
 * use-pane-sizes.ts — 木の面の倍率と移動が掛かる層 (TreeCanvas の #zoom-pane) が描く時に読む、箱の本体と打つ手の札の大きさの控え (S-09c2、スイッチ paneHold、11-26)。
 * 前は描くたびに箱・札の大きさを DOM (offsetHeight・offsetWidth) から読み、木を動かすと 1 動きごとにスタイルの計算をやり直させていた
 * (大の木で 30 歩 5〜9 秒 / CPU 4 倍遅く、共有メモ progress/phone-heavy.md)。
 * 描いた後 (post) に面の中の箱・札を ResizeObserver で見て大きさを控え、描く時は控えを読む (大きさが替わった時だけ描き直す)。
 * 控えの無い物 (まだ見ていない・外れた要素) は前と同じく DOM から読む = 描く物は同じ
 */
import { onBeforeUnmount, shallowReactive, watch, type Ref, type WatchSource } from "vue";

type Size = { w: number; h: number };
const SEL = "[data-tree-box][data-box-id], [data-tree-hand][data-hand-of]";
const keyOf = (el: HTMLElement): string | null => (el.dataset.boxId && el.hasAttribute("data-tree-box") ? `b:${el.dataset.boxId}` : el.dataset.handOf && el.hasAttribute("data-tree-hand") ? `h:${el.dataset.handOf}` : null);

export function usePaneSizes(root: Ref<HTMLElement | null>, on: boolean, deps: WatchSource[]) {
  /** 鍵 (b:箱の id・h:札の箱の id) → 大きさ。描く所が読むので反応する */
  const sizes = shallowReactive(new Map<string, Size>());
  /** 鍵 → 見ている要素 (外れた要素の控えは使わない) */
  const els = new Map<string, HTMLElement>();
  const ro = on && typeof ResizeObserver !== "undefined"
    ? new ResizeObserver((es) => {
      for (const e of es) {
        const el = e.target as HTMLElement, k = keyOf(el);
        if (!k || els.get(k) !== el) continue;
        const v = { w: el.offsetWidth, h: el.offsetHeight }, o = sizes.get(k);
        if (!o || o.w !== v.w || o.h !== v.h) sizes.set(k, v);
      }
    })
    : null;
  /** 面の中の箱・札を見る (新しい要素だけ。替わった要素は前の物を外す) */
  function scan(): void {
    const r = root.value;
    if (!ro || !r) return;
    for (const el of r.querySelectorAll<HTMLElement>(SEL)) {
      const k = keyOf(el);
      if (!k) continue;
      const was = els.get(k);
      if (was === el) continue;
      if (was) ro.unobserve(was);
      els.set(k, el);
      sizes.delete(k);
      ro.observe(el);
    }
  }
  if (ro) watch(deps, scan, { flush: "post", immediate: true });
  onBeforeUnmount(() => { ro?.disconnect(); els.clear(); });
  /** 控え (見ている要素がまだ頁にある時だけ)。無ければ undefined = 呼ぶ側が DOM から読む */
  const held = (k: string): Size | undefined => {
    const v = sizes.get(k), el = els.get(k);
    return v && el?.isConnected ? v : undefined;
  };
  return { box: (id: string) => held(`b:${id}`), hand: (id: string) => held(`h:${id}`) };
}
