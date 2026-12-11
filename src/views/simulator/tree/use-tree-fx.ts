/**
 * use-tree-fx.ts — 木の中から木の動き (web/tree-fx.ts = デザイン部長の部品) を呼ぶ所 (スイッチ treeFx、sim-rules-view G7・G8・sim-rules-run C13・C14)。
 * オーナー 12-11「しっかりツリーとして使える形で、アニメーションフル活用で作り込んでくれ」「ダメだったら戻せるように」= 全部スイッチの下。
 * - 育つ: use-tree の grown (手の組み替えで足した箱、8 以下) だけ。開く・タブを戻す・1 つ戻す / やり直し・畳みを開くは通らない = 今ある箱は消えない・出直さない
 * - 道をたどる: 箱に 350ms 乗せる (指の端末は 400ms 押したまま、動かさない) と根からの道が灯る。外れる (指は木の地を押す) と消す。カメラは動かさない
 * - 流れる: 100 人回すを押した時。結果の札の脈 = 回し終えた時 (結果の窓は開かない)
 * 部品は動的に読む (本番の作りではスイッチが閉じているので読まない)。タブごとの描き面 (tabKeep) は隠れた面を動かさない
 */
import { nextTick, onBeforeUnmount, watch, type Ref } from "vue";
import { flag } from "../../../web/release-flags";
import { dailyPage } from "../../../state/web-page";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { grown } from "./use-tree";

type Fx = typeof import("../../../web/tree-fx");
let fxP: Promise<Fx> | null = null;
/** 部品 (スイッチ treeFx の時だけ読む。閉じていれば null)。デイリーの中の木は今のまま (treeLookB と同じ線) */
export const treeFx = (): Promise<Fx> | null => (flag("treeFx") && !dailyPage.value ? (fxP ??= import("../../../web/tree-fx")) : null);
/** 見えている木の描き面 (タブごとの面のうち隠れていない物) */
const shownPane = (): HTMLElement | null => [...document.querySelectorAll<HTMLElement>("[data-tree-page] .vue-flow__transformationpane")].find((p) => p.offsetParent !== null) ?? null;
/** 一度に育てる箱の上限 (これより多く増えた時は木ごと替わったと見て動かさない、card-motion の MANY_NEW と同じ) */
const GROW_MAX = 8;

/** 100 人回す: 始めた時に線を点が流れ、回し終えた時に結果の札が脈打つ (C13。窓を開かない形はスイッチの有無を呼ぶ側が見る) */
export async function runFx(on: boolean): Promise<void> {
  const fx = treeFx(); if (!fx) return;
  const m = await fx;
  if (on) { m.unlitChip(); const p = shownPane(); if (p) m.flow(m.readShape(p)); return; }
  await nextTick();
  m.pulseChip([...document.querySelectorAll<HTMLElement>("[data-tree-run-sum]")].find((e) => e.offsetParent !== null) ?? null);
}

/** 結果の札の金の縁を外す (木を変えた・結果が替わった時、C13) */
export async function unlitFx(): Promise<void> { const fx = treeFx(); if (fx) (await fx).unlitChip(); }
/** 木の描き面ごとに 1 回 (TreeCanvas) */
export function useTreeFx(root: Ref<HTMLElement | null>, pane: Ref<HTMLElement | null>, hoverBox: Ref<string | null>, doc: Ref<TreeDoc>): void {
  const fx = treeFx(); if (!fx) return;
  const shown = (): HTMLElement | null => (pane.value && pane.value.offsetParent !== null ? pane.value : null);
  // 育つ: 足した箱が描かれてから (Vue Flow が置くまで数コマ待つ。箱がまだ無ければ次のコマ)
  watch(grown, async (g) => {
    if (!g || g.doc !== doc.value || g.ids.length > GROW_MAX) return;
    const m = await fx; await nextTick();
    for (let i = 0; i < 4; i++) {
      const p = shown(); if (!p) return;
      const s = m.readShape(p);
      if (s && g.ids.some((id) => s.box[id])) { m.grow(g.ids.filter((id) => s.box[id]), s); return; }
      await new Promise((r) => requestAnimationFrame(r));
    }
  });
  // 道をたどる
  const coarse = (): boolean => matchMedia("(pointer: coarse)").matches;
  let timer = 0, lit = false, down: { x: number; y: number; t: number } | null = null, moved = false;
  const off = async (): Promise<void> => { if (!lit) return; lit = false; (await fx).untrace(); };
  watch(hoverBox, (id) => {
    clearTimeout(timer);
    if (id) {
      moved = false;
      timer = window.setTimeout(async () => {
        const p = shown(); if (!p || hoverBox.value !== id || (coarse() && moved)) return;
        const m = await fx; m.trace(id, m.readShape(p)); lit = true;
      }, coarse() ? 400 : 350);
    } else if (!coarse()) timer = window.setTimeout(() => void off(), 200); // 指は離しても残す (木の地を押すと消す)
  });
  watch(doc, () => { clearTimeout(timer); void off(); void unlitFx(); }); // 木が変わったら道の形が古い・結果の札の縁も外す
  const onDown = (e: PointerEvent): void => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; if (!(e.target as Element | null)?.closest?.("[data-tree-box]")) void off(); };
  const onMove = (e: PointerEvent): void => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) moved = true; };
  // (view G7、ブラック 12-11 の決め) 指の長押しは道をたどるだけ: 400ms 以上押して動かさなかった後の押しは止める (箱の大写しを出さない。さっと押すと今のまま大写し)
  const onUp = (e: PointerEvent): void => { const long = !!down && e.pointerType !== "mouse" && !moved && performance.now() - down.t >= 400 && !!(e.target as Element | null)?.closest?.("[data-tree-box]"); down = null; if (!long) return; const el = root.value, eat = (c: Event): void => { c.stopPropagation(); c.preventDefault(); }; el?.addEventListener("click", eat, { capture: true, once: true }); window.setTimeout(() => el?.removeEventListener("click", eat, true), 500); };
  watch(root, (el, was) => {
    was?.removeEventListener("pointerdown", onDown, true); was?.removeEventListener("pointermove", onMove, true); was?.removeEventListener("pointerup", onUp, true);
    el?.addEventListener("pointerdown", onDown, true); el?.addEventListener("pointermove", onMove, true); el?.addEventListener("pointerup", onUp, true);
  }, { immediate: true });
  onBeforeUnmount(() => { clearTimeout(timer); void off(); const el = root.value; el?.removeEventListener("pointerdown", onDown, true); el?.removeEventListener("pointermove", onMove, true); el?.removeEventListener("pointerup", onUp, true); });
}
