<!--
  StepGem.vue — ヴァールの天秤 (Web) の段 ① ジェム (U-49g、U1T 12-21 デザイン部長)
  選ぶ前 = 大きな探し (最近見たジェムの札から開ける)。選んだ後 = 1 行 (ジェム名と ★・表示通貨・道・回数 / 予算)
  ★ と最近見たジェムはジェム部長の覚える口 (gem-corrupt/vaal-memory.ts、A-36) を呼ぶだけ
-->
<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { nameOf, tr } from "../../i18n/lang";
import GemName from "../../components/decor/GemName.vue";
import CurrencyPicker from "../../components/vaal-scales/CurrencyPicker.vue";
import { GEMS } from "../../views/gem-corrupt/gem-list";
import { isFav, recent, toggleFav } from "../../views/gem-corrupt/vaal-memory";
import { ATTEMPT_OPTIONS, unit } from "../../views/gem-corrupt/ui";
import type { RouteId } from "../../views/gem-corrupt/model";
import type { VaalWeb } from "./use-vaal-web";

const props = defineProps<{ v: VaalWeb }>();
const g = props.v.g;
const L = props.v.ledger;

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

// ---- 道 (帳簿の道と同じ。空 = 最も得に合わせる) ----
const routeValue = computed(() => L.ledger.value.route ?? "");
function onRoute(e: Event): void {
  props.v.chooseRoute((e.target as HTMLSelectElement).value as RouteId | "");
}
</script>

<template>
  <section id="vw-step-gem" class="vw-card vw-step" data-vaal-step="gem">
    <!-- 選ぶ前 -->
    <div v-if="!g.selected.value" class="vw-first">
      <h2 class="vw-first-h">{{ tr("まず、ジェムを選ぶ", "First, pick a gem") }}</h2>
      <p class="vw-first-p">{{ tr("レベル 21 · 品質 23% にする 5 つの道を、今の相場で比べます", "Compare 5 routes to level 21 / 23% at today's prices") }}</p>
      <div class="vw-first-in">
        <input ref="inputEl" v-model="g.query.value" type="text" role="combobox" aria-autocomplete="list" aria-controls="vw-gem-list" :aria-expanded="listOpen && g.matches.value.length > 0" :aria-activedescendant="listOpen && g.matches.value.length ? `vw-gem-opt-${hi}` : undefined" spellcheck="false" class="vw-in vw-in-l" :placeholder="tr('ジェムを探す (日本語 / 英語)', 'Search gems')" @input="onInput" @focus="listOpen = true" @blur="listOpen = false" @keydown="onKey" />
        <ul v-if="listOpen && g.matches.value.length > 0" id="vw-gem-list" ref="listEl" class="vw-list" role="listbox" :aria-label="tr('ジェムの候補', 'Gem matches')"><!-- 候補は listbox / option (③ UX の 11、↑↓ と Enter で選べる・読み上げで候補と分かる) -->
          <li v-for="(m, i) in g.matches.value" :id="`vw-gem-opt-${i}`" :key="m.en" role="option" :aria-selected="i === hi" :class="{ on: i === hi }" @mouseenter="hi = i" data-ui="vaal-gem-pick" @mousedown.prevent="v.openGem(m)">
            <span>{{ m.ja }}</span><span class="vw-dim">{{ m.en }}</span>
          </li>
        </ul>
      </div>
      <div v-if="recentGems.length" class="vw-chips">
        <span class="vw-dim">{{ tr("最近見た", "Recent") }}</span>
        <button v-for="m in recentGems" :key="m.en" type="button" class="vw-chip" data-ui="vaal-gem-recent" @click="v.openGem(m)">{{ nameOf(m) }}</button>
      </div>
      <p class="vw-first-p">{{ tr("次に ② ジェムの値段 3 つを入れると、道の比べと収支が出ます (素材の単価は相場で入っています)", "Then type the 3 gem prices in ② to see the routes and the ledger (material prices come from the market)") }}</p>
      <p class="vw-dim">{{ tr("ジェム名の横の ★ でお気に入りに入れると、次からは「お気に入り」のタブから前回の値段のまま開けます", "Star a gem to reopen it later from the Favorites tab with the same prices") }}</p>
    </div>

    <!-- 選んだ後 (1 行) -->
    <div v-else class="vw-gemrow">
      <span class="vw-n vw-n-f">1</span>
      <div class="vw-gem min-w-0">
        <div class="font-display vw-gem-name">
          <GemName :en="g.selected.value.en" :label="nameOf(g.selected.value)" />
          <button type="button" class="vw-star" :class="{ on: isFav(g.selected.value.en) }" :aria-pressed="isFav(g.selected.value.en)" :title="tr('お気に入り', 'Favorite')" data-ui="vaal-gem-fav" @click="toggleFav(g.selected.value.en)">{{ isFav(g.selected.value.en) ? "★" : "☆" }}</button>
        </div>
        <div class="vw-dim">
          {{ g.selected.value.en }} · {{ g.selected.value.spirit ? tr("スピリットジェム", "Spirit gem") : tr("スキルジェム", "Skill gem") }}<template v-if="g.selected.value.minLevel > 0"> · {{ tr("必要レベル", "Req. level") }} {{ g.selected.value.minLevel }}</template>
          · <button type="button" class="vw-lnk" data-ui="vaal-gem-repick" @click="repick">{{ tr("選び直す", "Change gem") }}</button>
        </div>
      </div>
      <div class="vw-ctl">
        <CurrencyPicker />
        <span class="vw-k">{{ tr("道", "Route") }}</span>
        <select class="num vw-sel" data-ui="vaal-route-pick" :value="routeValue" @change="onRoute">
          <option value="">{{ tr("最も得に合わせる", "Follow the best") }}</option>
          <option v-for="r in g.routes.value" :key="r.id" :value="r.id">{{ r.label }}</option>
        </select>
        <div class="vw-seg">
          <button type="button" :class="{ on: v.compareMode.value === 'attempts' }" data-ui="vaal-compare=attempts" @click="v.compareMode.value = 'attempts'">{{ tr("回数で比べる", "By attempts") }}</button>
          <button type="button" :class="{ on: v.compareMode.value === 'budget' }" data-ui="vaal-compare=budget" @click="v.compareMode.value = 'budget'">{{ tr("予算で比べる", "By budget") }}</button>
        </div>
        <select v-if="v.compareMode.value === 'attempts'" data-ui="vaal-attempts-pick" v-model.number="v.attempts.value" class="num vw-sel-s">
          <option v-for="n in ATTEMPT_OPTIONS" :key="n" :value="n">{{ n }} {{ tr("回", "times") }}</option>
        </select>
        <select v-else data-ui="vaal-budget-pick" v-model.number="v.budgetDisplay.value" class="num vw-sel-s">
          <option v-for="b in v.budgetOptions.value" :key="b" :value="b">{{ b }} {{ unit }}</option>
        </select>
      </div>
    </div>
  </section>
</template>
