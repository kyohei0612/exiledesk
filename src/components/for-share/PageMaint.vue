<!--
  PageMaint.vue — ページを止めた時のメンテナンス中の画面 (止めるスイッチ Y-116・shared-ui.md U-37b ①・daily.md D-104)。
  止めるページ (Web の上のタブの数だけ、一覧の正は web/web-tabs.json) で同じ物 (工具の絵 + 「<ページ>はただいまメンテナンス中です」+ 再開の目安)。目安は maint.txt の「再開 18:00」の行があれば「再開は 18:00 頃の予定です」、無ければ「再開まで少しお待ちください」。
  上の切り替えタブはそのまま出し、ほかのページへ移れるように (タブを押した後の片付けは使う側が @pick で)。止めの判定は web/maint.ts。
  デイリーは DailyMaint.vue がこれを包む。シミュ・エミュは WebApp.vue が中身の代わりに置く。12-06 デザイン部長 (DailyMaint.vue の絵を移した)
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import ModeTabs from "./ModeTabs.vue";
import { maint, pageStopped, type MaintPage } from "../../web/maint";
import WEB_TABS from "../../web/web-tabs.json";
import { flag, type Flag } from "../../web/release-flags";

const props = defineProps<{ page: MaintPage; active?: "hand" | "sim" | null }>();
const emit = defineEmits<{ pick: ["hand" | "sim"] }>();
/** ページの名前 (表の ja・en、並び = タブの並び)。スイッチで出していないタブは「使えます」に入れない */
const TABS = WEB_TABS.tabs.filter((t) => !t.flag || flag(t.flag as Flag));
const NAME = Object.fromEntries(WEB_TABS.tabs.map((t) => [t.stop, [t.ja, t.en] as const])) as Record<MaintPage, readonly [string, string]>;
const name = computed(() => tr(...(NAME[props.page] ?? [props.page, props.page])));
/** ほかの止めていないページ (「〜はこのまま使えます」。全部止めた時は出さない) */
const open = computed(() => TABS.map((t) => t.stop).filter((p) => p !== props.page && !pageStopped(p)));
const openLine = computed(() => {
  if (!open.value.length) return null;
  const names = open.value.map((p) => tr(...NAME[p]!));
  return tr(`${names.join("・")}はこのまま使えます。`, `${names.join(" and ")} ${names.length > 1 ? "are" : "is"} still available.`);
});
</script>

<template>
  <section data-maint-page :data-maint-for="page" class="min-w-0 flex-1 p-3">
    <ModeTabs class="mb-3" :active="active ?? null" @pick="(m) => emit('pick', m)" />
    <div data-maint class="g-panel mx-auto mt-10 flex max-w-lg flex-col items-center gap-3 px-6 py-10 text-center vo:mt-6">
      <div class="flex h-20 w-20 items-center justify-center rounded-full border border-[var(--exile-color-border-subtle)] text-[var(--exile-color-accent,#d4a64a)]">
        <svg viewBox="0 0 24 24" class="h-11 w-11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      </div>
      <h2 class="text-[18px] font-bold text-[var(--exile-color-text-primary)]">{{ tr(`${name}はただいまメンテナンス中です`, `${name} is under maintenance`) }}</h2>
      <p data-maint-resume :data-at="maint.resume ?? undefined" class="text-[14px] leading-relaxed text-[var(--exile-color-text-secondary)]">{{ maint.resume ? tr(`再開は ${maint.resume} 頃の予定です`, `Expected back around ${maint.resume} JST`) : tr("再開まで少しお待ちください", "Please check back shortly") }}</p>
      <p v-if="openLine" class="text-[12px] leading-relaxed text-[var(--exile-color-text-secondary)] opacity-80">{{ openLine }}</p>
    </div>
  </section>
</template>
