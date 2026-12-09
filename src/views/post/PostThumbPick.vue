<!--
  PostThumbPick.vue — 記事のサムネの型と色を選ぶ格子 (post.md P-27、スイッチ postThumb)。
  「おまかせ」(id から決まる、記事の列 thumb = null) と 66 通りを「暗い / 明るい / 白 / 無地」の見出しの下に今の題で描いた小さな見本で並べ、押すと pick を返す。
  上の見出しの札を押すとその組へ飛ぶ。列は入れ物の幅で 5 (書く画面の窓、1 行 = 1 色)・3 (投稿の確かめの窓)・2 (スマホ)。窓の枠は呼ぶ側 (書く画面は ModalShell、投稿の確かめの窓はその中に開く)
-->
<script setup lang="ts">
import { ref } from "vue";
import { tr } from "../../i18n/lang";
import { THUMB_GROUPS, type ThumbLang } from "./post-thumb";
import PostThumb from "./PostThumb.vue";

const props = defineProps<{ id: string; title: string; tag?: string | null; lang?: ThumbLang; value: string | null }>();
const emit = defineEmits<{ pick: [v: string | null] }>();

const NAMES: Record<string, [string, string]> = {
  frame: ["額縁", "Frame"], band: ["斜めの帯", "Band"], ring: ["ルーンの輪", "Rune ring"], pillar: ["左の柱", "Pillar"], embers: ["火の粉", "Embers"], plain: ["無地", "Plain"],
  gold: ["金", "Gold"], ember: ["残り火", "Ember"], frost: ["冷気", "Frost"], amethyst: ["紫水晶", "Amethyst"],
  sky: ["水色", "Sky"], sakura: ["桃", "Peach"], leaf: ["若草", "Leaf"], yamabuki: ["山吹", "Marigold"],
  white: ["白", "White"], kinari: ["生成り", "Ivory"], mist: ["薄灰", "Light gray"],
};
const GROUP_NAMES: Record<string, [string, string]> = { dark: ["暗い", "Dark"], light: ["明るい", "Bright"], white: ["白", "White"], plain: ["無地", "Plain"] };
/** 見本の下の名前。無地の組は色だけ (型は見出しで分かる) */
const nameOf = (v: string, group: string): string => (group === "plain" ? v.split("-").slice(1) : v.split("-")).map((k) => tr(...(NAMES[k] ?? [k, k]))).join(" · ");

const secs = ref<Record<string, HTMLElement | null>>({});
function jump(key: string): void { secs.value[key]?.scrollIntoView({ block: "start", behavior: "smooth" }); }
const inGroup = (key: string): boolean => !!props.value && !!THUMB_GROUPS.find((g) => g.key === key)?.items.includes(props.value);
</script>

<template>
  <div data-post-thumb-pick class="@container flex flex-col gap-3 text-[12px]">
    <p class="opacity-75">{{ tr("一覧の札に出る絵の背景を選べます。題はそのまま絵に入り、字の色は背景の明るさに合わせて変わります。後から直しても選び直せます。", "Pick the background of the card image in the post list. Your title is drawn on it, and the text color follows the background. You can change it any time.") }}</p>
    <div class="sticky top-0 z-10 -mx-1 flex flex-wrap items-center gap-1.5 max-md:grid max-md:grid-cols-4 bg-[#16120d] px-1 py-1.5 shadow-[0_-16px_0_#16120d]" data-thumb-jumps>
      <button v-for="g in THUMB_GROUPS" :key="g.key" type="button" :data-thumb-jump="g.key" class="g-btn sm max-md:min-h-10 max-md:!px-1" :class="inGroup(g.key) ? 'on' : ''" @click="jump(g.key)">{{ tr(...GROUP_NAMES[g.key]) }} <span class="opacity-60">{{ g.items.length }}</span></button>
    </div>
    <div class="grid grid-cols-2 gap-2 @sm:grid-cols-3 @2xl:grid-cols-5">
      <button type="button" data-thumb-choice="auto" class="g-plain flex flex-col gap-1 rounded-md p-1 text-left hover:bg-white/5" :class="value === null ? 'ring-2 ring-amber-300' : 'ring-1 ring-white/10'" :aria-pressed="value === null" @click="emit('pick', null)">
        <PostThumb :id="id" :title="title" :tag="tag" :lang="lang" class="w-full rounded" />
        <span class="font-bold" :class="value === null ? 'text-amber-200' : ''">{{ tr("おまかせ", "Auto") }}</span>
      </button>
    </div>
    <section v-for="g in THUMB_GROUPS" :key="g.key" :ref="(el) => (secs[g.key] = el as HTMLElement | null)" :data-thumb-group="g.key" class="flex scroll-mt-12 flex-col gap-1.5 max-md:scroll-mt-16">
      <h3 class="text-[13px] font-bold text-amber-200/90">{{ tr(...GROUP_NAMES[g.key]) }}</h3>
      <div class="grid grid-cols-2 gap-2 @sm:grid-cols-3 @2xl:grid-cols-5">
        <button v-for="v in g.items" :key="v" type="button" :data-thumb-choice="v" class="g-plain flex flex-col gap-1 rounded-md p-1 text-left hover:bg-white/5" :class="value === v ? 'ring-2 ring-amber-300' : 'ring-1 ring-white/10'" :aria-pressed="value === v" @click="emit('pick', v)">
          <PostThumb :id="id" :title="title" :tag="tag" :lang="lang" :pick="v" class="w-full rounded" />
          <span :class="value === v ? 'font-bold text-amber-200' : 'opacity-75'">{{ nameOf(v, g.key) }}</span>
        </button>
      </div>
    </section>
  </div>
</template>
