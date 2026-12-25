<!--
  StageRoutePick.vue — スパムシミュレーターの道の札の頭の「回す / 回さない」と人数 (30 / 100 / 500)。PC だけ (M-61、オーナー 12-26
  「これもここでオンオフできるようにとそれぞれ回す回数変えれるようにデフォは30とする」)。中身は state/emulator/spam-pick.ts
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import { SPAM_PEOPLE } from "../../state/emulator/emu-rule-table";
import { SPAM_ROUTES, setPickN, setPickOn, spamPick, type SpamRoute } from "../../state/emulator/spam-pick";

const props = defineProps<{ route: SpamRoute; disabled?: boolean }>();
const p = computed(() => spamPick.value[props.route]);
/** 最後の 1 つは切れない (押しても変わらない。灰色にすると入っていないように見えるので押せる見た目のまま) */
const lastOn = computed(() => p.value.on && !SPAM_ROUTES.some((r) => r !== props.route && spamPick.value[r].on));
</script>

<template>
  <span :data-route-pick="route" class="flex flex-wrap items-center gap-1 text-[12px]">
    <button type="button" data-route-pick-on class="g-tab !min-h-[28px] !px-2 !text-[12px]" :class="p.on ? 'on' : ''" :disabled="disabled" :title="lastOn ? tr('どちらか 1 つは回す', 'At least one route runs') : p.on ? tr('押すとこの道は回さない', 'Click to skip this route') : tr('押すとこの道も回す', 'Click to run this route')" @click="setPickOn(route, !p.on)">{{ p.on ? tr("回す", "On") : tr("回さない", "Off") }}</button>
    <span class="ml-1 flex items-center gap-0.5" :class="p.on ? '' : 'opacity-40'">
      <button v-for="n in SPAM_PEOPLE.pcChoices" :key="n" type="button" :data-route-pick-n="n" class="g-tab !min-h-[28px] !px-2 !text-[12px] tabular-nums" :class="p.n === n ? 'on' : ''" :disabled="disabled || !p.on" @click="setPickN(route, n)">{{ tr(`${n} 人`, `${n}`) }}</button>
    </span>
  </span>
</template>
