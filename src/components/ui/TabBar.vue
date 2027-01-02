<!--
  TabBar.vue — 画面の上の帯 (画面名 + タブ) (2026-10-03)

  オーナー「全て作成後に UI のブスさをまとめてきれいにシンプルに見やすい状態に整えてくれ」。
  それまで ヴァールの天秤 / カレンシーランキング / クラフト計算機 は同じ帯を 3 か所に書き写し、火力チェックだけ別の見た目だった。
  帯は 1 つの部品にして、画面名 (アイコン + 名前) は帯の左に 1 回だけ出す (本文の h1 と二重に出さない。帯の名前が h1)。

  使い方:
    - 画面の帯: <TabBar art="vaal" title="ヴァールの天秤" :tabs="…" v-model="tab" />   … 左右 24px、上 12px の余白つき
    - タブだけ (本文の中の切り替え。火力チェックの 装備 / ジェム …): title を渡さない。余白は無し、タブの見た目は同じ
    - タブが無い画面 (取引履歴 / スキン / 設定 …) は title だけ渡す = 画面名の帯
  タブは { id, label, icon?, hint? }。hint はツールチップ (title 属性)。disabled を渡すと全部押せなくする (読み込む前の火力チェック)
-->
<script setup lang="ts">
export interface TabItem {
  id: string;
  label: string;
  icon?: string;
  hint?: string;
}

withDefaults(
  defineProps<{
    /** 画面名 (帯の左)。無ければタブだけの行 */
    title?: string;
    /** 画面名の前のアイコン (文字)。art があればそちらを出す */
    icon?: string;
    /**
     * 画面名の前のゲームの絵 (サイドバーと同じ public/ui-art/nav-<art>-on.webp)。2026-10-09: 文字の絵文字 (🧪 など) が重厚な枠から浮いて
     * 「AI っぽい」と言われたので、帯もサイドバーと同じクライアントの絵にそろえた
     */
    art?: string;
    tabs?: readonly TabItem[];
    /** 選んでいるタブの id */
    modelValue?: string;
    /** タブを押せなくする (まだ中身が無い時) */
    disabled?: boolean;
    ariaLabel?: string;
  }>(),
  { title: undefined, icon: undefined, art: undefined, tabs: () => [], modelValue: undefined, disabled: false, ariaLabel: undefined },
);
const emit = defineEmits<{ "update:modelValue": [id: string] }>();
</script>

<template>
  <div
    class="flex shrink-0 items-center gap-1.5"
    :class="title ? 'g-tabbar px-8' : 'pb-1'"
    role="tablist"
    :aria-label="ariaLabel ?? title"
  >
    <!-- 画面名 (h1 はここだけ) -->
    <h1 v-if="title" class="g-brush mr-4 flex items-center gap-1.5 text-[20px] tracking-[0.14em] text-[var(--exile-color-text-title)] [text-shadow:0_2px_2px_#000,0_0_14px_rgba(255,200,110,0.3)]">
      <img v-if="art" :src="`/ui-art/nav-${art}-on.webp`" alt="" class="size-7 shrink-0 object-contain drop-shadow-[0_1px_2px_#000]" aria-hidden="true" draggable="false" />
      <span v-else-if="icon" class="inline-block w-5 text-center text-[var(--exile-color-accent-focus)]" aria-hidden="true">{{ icon }}</span>
      <span class="whitespace-nowrap">{{ title }}</span>
    </h1>
    <button :data-ui="`.tab=${t.id}`"
      v-for="t in tabs"
      :key="t.id"
      type="button"
      role="tab"
      :aria-selected="modelValue === t.id"
      :title="t.hint"
      :disabled="disabled"
      class="g-tab !inline-flex !min-h-[32px] gap-1.5 whitespace-nowrap !text-[13px] disabled:cursor-not-allowed"
      :class="modelValue === t.id ? 'on !text-[var(--exile-color-brand-1)] ![-webkit-text-stroke:0] ![text-shadow:0_1px_1px_#000,0_0_4px_rgba(0,0,0,0.85)]' : ''"
      @click="emit('update:modelValue', t.id)"
    >
      <!-- 選んだ札の字は金の地に明るい字 + 黒い影 (前の暗い字は金の地と差が 2.7 で読めない、オーナー 01-02、A-01)。太さ・大きさは変えない (札の幅が動く) -->
      <!-- タブの文字記号 (☉ 🜏 ◎ …) は出さない (2026-10-09 UI 見直し: 字体で形がばらばら。ゲームの倉庫のタブと同じく文字だけ) -->
      <span>{{ t.label }}</span>
    </button>
    <!-- 帯の右 (手動更新のボタンなど、画面全体の操作) -->
    <div v-if="$slots.right" class="ml-auto flex items-center gap-2">
      <slot name="right" />
    </div>
  </div>
</template>
