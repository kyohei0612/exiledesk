<!--
  PostThumbPick.vue — 記事のサムネの型と色を選ぶ格子 (post.md P-27、スイッチ postThumb)。
  「おまかせ」(id から決まる、記事の列 thumb = null) と 20 通り (型 5 × 色 4) を今の題で描いた小さな見本で並べ、押すと pick を返す。
  窓の枠は呼ぶ側 (書く画面は ModalShell、投稿の確かめの窓はその中に開く)
-->
<script setup lang="ts">
import { tr } from "../../i18n/lang";
import { THUMB_CHOICES, type ThumbLang } from "./post-thumb";
import PostThumb from "./PostThumb.vue";

defineProps<{ id: string; title: string; tag?: string | null; lang?: ThumbLang; value: string | null }>();
const emit = defineEmits<{ pick: [v: string | null] }>();

const NAMES: Record<string, [string, string]> = {
  frame: ["額縁", "Frame"], band: ["斜めの帯", "Band"], ring: ["ルーンの輪", "Rune ring"], pillar: ["左の柱", "Pillar"], embers: ["火の粉", "Embers"],
  gold: ["金", "Gold"], ember: ["残り火", "Ember"], frost: ["冷気", "Frost"], amethyst: ["紫水晶", "Amethyst"],
};
const nameOf = (v: string): string => v.split("-").map((k) => tr(...(NAMES[k] ?? [k, k]))).join(" · ");
</script>

<template>
  <div data-post-thumb-pick class="flex flex-col gap-2 text-[12px]">
    <p class="opacity-75">{{ tr("一覧の札に出る絵の背景を選べます。題はそのまま絵に入ります。後から直しても選び直せます。", "Pick the background of the card image in the post list. Your title is drawn on it. You can change it any time.") }}</p>
    <div class="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-2">
      <button type="button" data-thumb-choice="auto" class="g-plain flex flex-col gap-1 rounded-md p-1 text-left hover:bg-white/5" :class="value === null ? 'ring-2 ring-amber-300' : 'ring-1 ring-white/10'" :aria-pressed="value === null" @click="emit('pick', null)">
        <PostThumb :id="id" :title="title" :tag="tag" :lang="lang" class="w-full rounded" />
        <span class="font-bold" :class="value === null ? 'text-amber-200' : ''">{{ tr("おまかせ", "Auto") }}</span>
      </button>
      <button v-for="v in THUMB_CHOICES" :key="v" type="button" :data-thumb-choice="v" class="g-plain flex flex-col gap-1 rounded-md p-1 text-left hover:bg-white/5" :class="value === v ? 'ring-2 ring-amber-300' : 'ring-1 ring-white/10'" :aria-pressed="value === v" @click="emit('pick', v)">
        <PostThumb :id="id" :title="title" :tag="tag" :lang="lang" :pick="v" class="w-full rounded" />
        <span :class="value === v ? 'font-bold text-amber-200' : 'opacity-75'">{{ nameOf(v) }}</span>
      </button>
    </div>
  </div>
</template>
