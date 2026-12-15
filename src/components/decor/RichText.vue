<!--
  RichText.vue — ゲームの文面の [Tag|表示] を下線付きで出し、カーソルでキーワードの説明を開く (2026-09-26) (shared-ui U-45)

  オーナー:「詳細にさらに下線の所の詳細みれるじゃん？ あんな感じで詳細の詳細みれるようにして」。
  説明のある Tag だけ下線にする ([[keywords.ts]])。開くのはこの文が載っているカードの 1 つ上の段 ([[hover-stack.ts]])。
  カードの段は親の [[GameItemCard.vue]] が provide する。段の外 (表など) で使った時は段 0 で開く。
  table = 表の中 (MOD 一覧、U-12u): 言葉は破線 (poe2db の形)、マウスを 0.7 秒乗せ続けたら段 0 を開く (なぞっただけで開かない。指・スマホの形では開かない)
-->
<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted } from "vue";
import { hoverStack } from "../../state/hover-stack";
import { keywordOf, loadKeywords } from "../../services/keywords";
import { toCss } from "../../utils/zoom";
import { isPhoneShape } from "../../utils/phone-shape";
import { flag } from "../../web/release-flags";

const props = defineProps<{ text: string; table?: boolean }>();
const layerKey = inject<number | null>("hoverLayerKey", null);

onMounted(() => void loadKeywords());

type Seg = { s: string; tag?: string };
const segs = computed<Seg[]>(() => {
  const out: Seg[] = [];
  const re = /\[([^\]|]+)(?:\|([^\]]+))?\]/g;
  let last = 0;
  for (const m of props.text.matchAll(re)) {
    if (m.index! > last) out.push({ s: props.text.slice(last, m.index) });
    out.push({ s: m[2] ?? m[1]!, tag: m[1] });
    last = m.index! + m[0].length;
  }
  if (last < props.text.length) out.push({ s: props.text.slice(last) });
  return out;
});

function open(seg: Seg, el: HTMLElement): void {
  // [gem:鍵|名前] = 文の中のスキル名 (スイッチ skillWords、mod-words.ts)。ゲームの形のスキルの札を開く
  const gem = seg.tag?.startsWith("gem:") ? seg.tag.slice(4) : null;
  if (!gem && (!seg.tag || !keywordOf(seg.tag))) return;
  const r = el.getBoundingClientRect();
  // カードは「x + 10」の所に出るので、下線の右端のすぐ横になるように引いておく
  const x = toCss(r.right) - 8;
  const y = toCss(r.top + r.height / 2);
  const payload = gem ? { kind: "gem" as const, en: gem } : { kind: "keyword" as const, id: seg.tag!, label: seg.s };
  if (layerKey == null) hoverStack.openRoot(payload, x, y);
  else hoverStack.openChild(layerKey, payload, x, y);
}

/**
 * 表の中 (table) の待ち。カードの中の下線と同じ 0.7 秒 (hover-stack.ts の CHILD_OPEN_DELAY)。
 * スイッチ modWordFast (U-12u、オーナー 12-15「1」) は 0.25 秒 = MOD の表の系統の吹き出し (use-name-tip) と同じ速さ。破線の上ではその吹き出しを出さない
 */
const TABLE_DELAY = flag("modWordFast") ? 250 : 700;
let timer: ReturnType<typeof setTimeout> | null = null;
const stop = (): void => { if (timer) clearTimeout(timer); timer = null; };
function enter(seg: Seg, ev: Event): void {
  const el = ev.currentTarget as HTMLElement;
  if (!props.table || layerKey != null) { if (ev.type === "mouseenter") open(seg, el); return; }
  if (ev.type !== "pointerenter" || (ev as PointerEvent).pointerType !== "mouse" || isPhoneShape()) return;
  stop();
  timer = setTimeout(() => { timer = null; open(seg, el); }, TABLE_DELAY);
}
function leave(): void { stop(); hoverStack.leave(); }
onBeforeUnmount(stop);
</script>

<template>
  <span class="whitespace-pre-line"
    ><template v-for="(g, i) in segs" :key="i"
      ><span
        v-if="g.tag && (g.tag.startsWith('gem:') || keywordOf(g.tag))"
        class="g-hover-name"
        :class="table ? 'g-dash-word' : ''"
        @mouseenter="(ev) => enter(g, ev)"
        @pointerenter="(ev) => enter(g, ev)"
        @mouseleave="leave"
        >{{ g.s }}</span
      ><template v-else>{{ g.s }}</template></template
    ></span
  >
</template>

<style scoped>
/* 表の中の言葉 (U-12u): poe2db の形の破線。乗せると字と線を明るく */
.g-dash-word { text-decoration: underline dashed; text-decoration-color: rgb(255 255 255 / 0.45); text-underline-offset: 3px; }
.g-dash-word:hover { text-decoration-color: currentColor; }
</style>
