/**
 * reuse-template.ts — 同じ部品の中で、1 つの塊を 2 つの置き場のどちらかに描く (U-54。シミュの木の右の列を、前の置き場と区画の置き場の両方から指す)。
 *   const Side = reuseTemplate();
 *   <Side.Define><aside …/></Side.Define>   ← ここでは何も描かず、中身を覚えるだけ (使う所より前に置く)
 *   <Side.Use v-if="…" />                    ← 覚えた中身をここに描く (中身の値は元の部品の物をそのまま読む)
 * 包むか包まないかを切り替える Wrap も置く (on の時だけ div で包み、off の時は中身だけ = 前の DOM のまま)。
 */
import { defineComponent, h, shallowRef, type FunctionalComponent, type Slot } from "vue";

export function reuseTemplate() {
  const tpl = shallowRef<Slot | undefined>();
  const Define = defineComponent({ name: "ReuseDefine", setup(_, { slots }) { return () => { tpl.value = slots.default; return null; }; } });
  const Use = defineComponent({ name: "ReuseUse", setup() { return () => tpl.value?.(); } });
  return { Define, Use };
}

/** on の時だけ div (付けた属性・class はその div へ) で包む。off の時は中身だけを並べる */
export const Wrap: FunctionalComponent<{ on: boolean }> = (p, { slots, attrs }) => (p.on ? h("div", attrs, slots.default?.()) : slots.default?.());
Wrap.props = ["on"];
Wrap.inheritAttrs = false;
