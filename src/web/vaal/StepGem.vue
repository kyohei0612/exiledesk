<!--
  StepGem.vue — ヴァールの天秤 (Web) の段 ① ジェム (U-49g、U1T 12-21 デザイン部長)
  選ぶ前 = 大きな探し (最近見たジェムの札から開ける)。選んだ後 = 1 行 (ジェム名と ★・選び直す、アプリは ★ の隣に「監視へ +」= extras.gemSide)。表示通貨・道・回数 / 予算は ② の頭の「比べ方」へ移した (オーナー 12-22「1 のここは 2 で設定させた方が良い」、CompareRow.vue)
  ★ と最近見たジェムはジェム部長の覚える口 (gem-corrupt/vaal-memory.ts、A-36) を呼ぶだけ
-->
<script setup lang="ts">
import CraftSteps from "./CraftSteps.vue";
import { computed, nextTick, ref } from "vue";
import { nameOf, tr } from "../../i18n/lang";
import GemName from "../../components/decor/GemName.vue";
import { GEMS } from "../../views/gem-corrupt/gem-list";
import { isFav, recent, toggleFav } from "../../views/gem-corrupt/vaal-memory";
import type { VaalWeb } from "./use-vaal-web";

const props = defineProps<{ v: VaalWeb }>();
const g = props.v.g;

// ---- ジェムの探し (↑↓ で選び Enter で決め Esc で閉じる、アプリと同じ) ----
const listOpen = ref(false);
const hi = ref(0);
const listEl = ref<HTMLUListElement | null>(null);
const inputEl = ref<HTMLInputElement | null>(null);
function onInput(): void {
  listOpen.value = true;
  hi.value = 0;
}
function onKey(e: KeyboardEvent): void {
  const n = g.matches.value.length;
  const shown = listOpen.value && n > 0;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (!shown) { listOpen.value = true; return; }
    hi.value = (hi.value + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
    void nextTick(() => (listEl.value?.children[hi.value] as HTMLElement | undefined)?.scrollIntoView({ block: "nearest" }));
  } else if (e.key === "Enter" && shown) {
    e.preventDefault();
    const m = g.matches.value[Math.min(hi.value, n - 1)];
    if (m) props.v.openGem(m);
  } else if (e.key === "Escape") listOpen.value = false;
}
/** 選び直す: ジェムを外して探しへ戻る (覚えた値段は消さない) */
function repick(): void {
  g.selected.value = null;
  g.query.value = "";
  void nextTick(() => inputEl.value?.focus());
}
/** 最近見たジェム (探しの下の札、5 つまで)。一覧に無い英名は出さない */
const recentGems = computed(() => recent.value.map((r) => GEMS.find((x) => x.en === r.en)).filter((x) => x != null).slice(0, 8));

</script>

<template>
  <section id="vw-step-gem" class="vw-card vw-step" data-vaal-step="gem">
    <!-- 選ぶ前 -->
    <div v-if="!g.selected.value" class="vw-first">
      <h2 class="vw-first-h">{{ tr("ジェム職人になろう！", "Become a Gem Crafter!") }}</h2>
      <p class="vw-first-p">{{ tr("レベル 21 · 品質 23% にする 4 つの道を、今の相場で比べます", "Compare 4 routes to level 21 / 23% at today's prices") }}</p>
      <div class="vw-first-in">
        <input ref="inputEl" v-model="g.query.value" type="text" role="combobox" aria-autocomplete="list" aria-controls="vw-gem-list" :aria-expanded="listOpen && g.matches.value.length > 0" :aria-activedescendant="listOpen && g.matches.value.length ? `vw-gem-opt-${hi}` : undefined" spellcheck="false" class="vw-in vw-in-l" :placeholder="tr('まず、作るジェムを選ぶ (名前で探す)', 'First, pick the gem to craft')" @input="onInput" @focus="listOpen = true" @blur="listOpen = false" @keydown="onKey" />
        <ul v-if="listOpen && g.matches.value.length > 0" id="vw-gem-list" ref="listEl" class="vw-list" role="listbox" :aria-label="tr('ジェムの候補', 'Gem matches')"><!-- 候補は listbox / option (③ UX の 11、↑↓ と Enter で選べる・読み上げで候補と分かる) -->
          <li v-for="(m, i) in g.matches.value" :id="`vw-gem-opt-${i}`" :key="m.en" role="option" :aria-selected="i === hi" :class="{ on: i === hi }" @mouseenter="hi = i" data-ui="vaal-gem-pick" @mousedown.prevent="v.openGem(m)">
            <span>{{ m.ja }}</span><span class="vw-dim">{{ m.en }}</span>
          </li>
        </ul>
        <!-- 探しても無い時は黙らず一言 (12-22 総当たり I) -->
        <ul v-else-if="listOpen && g.query.value.trim() !== ''" class="vw-list" data-ui="vaal-gem-none" aria-live="polite">
          <li class="vw-dim">{{ tr("見つかりません。名前の一部 (日本語か英語) で探せます", "No match. Try part of the name (English or Japanese)") }}</li>
        </ul>
      </div>
      <div v-if="recentGems.length" class="vw-chips">
        <span class="vw-dim">{{ tr("最近見た", "Recent") }}</span>
        <button v-for="m in recentGems" :key="m.en" type="button" class="vw-chip" data-ui="vaal-gem-recent" @click="v.openGem(m)">{{ nameOf(m) }}</button>
      </div>
      <CraftSteps compact />
      <p class="vw-first-p">{{ tr("次にジェムの値段 3 つを入れると、一番得な道と期待値が出ます (素材の単価は相場で入っています)", "Then type the 3 gem prices to see the best route and its expected value (material prices come from the market)") }}</p>
      <!-- アプリは売値を覚えない (取引所の値が正、お気に入りの札は監視の記録の最安 = A-36) ので字を分ける (監査 12-26 M19) -->
      <p v-if="v.app" class="vw-dim">ジェム名の横の ★ でお気に入りに入れると、次からは「お気に入り」のタブから開けます (札の値段は自動ジェム監視の記録の最安)</p>
      <p v-else class="vw-dim">{{ tr("ジェム名の横の ★ でお気に入りに入れると、次からは「お気に入り」のタブから前回の値段のまま開けます", "Star a gem to reopen it later from the Favorites tab with the same prices") }}</p>
    </div>

    <!-- 選んだ後 (1 行) -->
    <div v-else class="vw-gemrow">
      <div class="vw-gem min-w-0">
        <div class="font-display vw-gem-name">
          <GemName :en="g.selected.value.en" :label="nameOf(g.selected.value)" />
          <button type="button" class="vw-star" :class="{ on: isFav(g.selected.value.en) }" :aria-pressed="isFav(g.selected.value.en)" :title="tr('お気に入り', 'Favorite')" data-ui="vaal-gem-fav" @click="toggleFav(g.selected.value.en)">{{ isFav(g.selected.value.en) ? "★" : "☆" }}</button>
          <!-- アプリだけ: ★ の隣に「監視へ +」(いつも見える 1 か所、A-41。Web は渡さないので出ない) -->
          <component :is="v.app.gemSide" v-if="v.app?.gemSide" :gem-en="g.selected.value.en" :name-ja="g.selected.value.ja" class="vw-gemside" />
        </div>
        <div class="vw-dim">
          {{ g.selected.value.en }} · {{ g.selected.value.spirit ? tr("スピリットジェム", "Spirit gem") : tr("スキルジェム", "Skill gem") }}<template v-if="g.selected.value.minLevel > 0"> · {{ tr("必要レベル", "Req. level") }} {{ g.selected.value.minLevel }}</template>
          · <button type="button" class="vw-lnk" data-ui="vaal-gem-repick" @click="repick">{{ tr("選び直す", "Change gem") }}</button>
        </div>
      </div>
    </div>
  </section>
</template>
