<script setup lang="ts">
/**
 * 次のお題を大きく出す (オーナー 12-06「基本ここって次のお題を修正に使うから次のお題をばーんと表示させてくれ」)。
 * 品・ilvl・品質・狙い (段・聖別 = フラクチャー禁止の印)・投稿者 / 予定・出る時刻までの残り。
 * small = 入口のカードに入れる詰めた形 (狙いは 2 列)。
 */
import { computed } from "vue";
import { useNow } from "@vueuse/core";
import Tag from "../Tag.vue";
import type { Topic } from "../../api/types";
import { app } from "../../stores/app";
import { nextEmpty, topicFrom, topicName, topicWhen } from "../../stores/topic";

const props = defineProps<{ t: Topic | null; small?: boolean }>();
const now = useNow({ interval: 1000 });
const left = computed(() => {
  if (!props.t) return "";
  const s = Math.round((Date.parse(props.t.startsAt) - now.value.getTime() - app.skew) / 1000);
  if (s <= 0) return "出ています";
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return `あと ${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(x).padStart(2, "0")}`;
});
const QJA: Record<string, string> = { attack: "攻撃", caster: "キャスター", defence: "防御", elemental: "元素", resistance: "耐性", life: "ライフ", mana: "マナ" };
const quality = computed(() => (props.t?.quality ? `品質 ${QJA[props.t.quality.tag] ?? props.t.quality.tag} +${props.t.quality.value}%` : ""));
</script>

<template>
  <div class="ntop" :class="{ small }">
    <div class="nl">
      <span class="lab">次のお題</span>
      <template v-if="t"><span v-if="small" class="from">{{ topicFrom(t) }}</span><template v-else><span class="font-mono">{{ t.day }}</span><span class="when">{{ topicWhen(t) }} に出る</span></template><b class="left">{{ left }}</b></template>
    </div>
    <template v-if="t">
      <div class="nv" :title="t.base">{{ topicName(t) }}<small> ilvl {{ t.ilvl }}</small><span v-if="quality" class="q">{{ quality }}</span></div>
      <ol class="naims">
        <li v-for="a in t.aims" :key="a.modId">
          <span class="tier">{{ a.tier ? `T${a.tier}` : "—" }}</span>
          <span class="t" :title="a.en || a.modId">{{ a.ja || a.en || a.modId }}</span>
          <Tag v-if="a.noFrac" tone="info" text="聖別" />
        </li>
        <li v-if="!t.aims.length" class="text-ink-2">狙いなし</li>
      </ol>
      <div v-if="!small" class="nf">{{ topicFrom(t) }}<template v-if="t.boxId"> · <span class="font-mono">{{ t.boxId }}</span></template> · 狙い {{ t.aims.length }}<template v-if="t.tries"> · 挑戦 {{ t.tries }}</template></div>
    </template>
    <div v-else class="nv dim">{{ nextEmpty }}</div>
  </div>
</template>

<style scoped>
.ntop { border: 1px solid rgba(92, 242, 224, .45); background: rgba(4, 9, 12, .7); padding: 12px 16px; min-width: 0; }
.nl { display: flex; align-items: baseline; gap: 10px; font-size: 13px; color: var(--ui-ink-2); }
.nl .lab { color: var(--ui-accent); font-weight: 700; letter-spacing: .08em; }
.nl .left { margin-left: auto; font-family: var(--ui-mono); font-size: 18px; color: var(--ui-ink); }
.nv { font-size: 30px; font-weight: 700; line-height: 1.2; margin: 4px 0 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nv small { font-size: 15px; font-weight: 400; color: var(--ui-ink-2); }
.nv .q { margin-left: 12px; font-size: 15px; font-weight: 400; color: var(--ui-warn); }
.nv.dim { font-size: 18px; font-weight: 400; color: var(--ui-ink-2); }
.naims { display: grid; grid-template-columns: 1fr 1fr; gap: 3px 24px; margin: 0; padding: 0; list-style: none; font-size: 15px; }
.naims li { display: flex; align-items: center; gap: 8px; min-width: 0; }
.naims .tier { font-family: var(--ui-mono); color: var(--ui-warn); width: 2.2em; flex: none; }
.naims .t { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nf { margin-top: 8px; font-size: 13px; color: var(--ui-ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.small { padding: 6px 10px; border-color: var(--ui-line); }
.small .nv { font-size: 20px; margin: 2px 0 4px; }
.small .nl .left { font-size: 14px; }
.small .naims { font-size: 13px; gap: 1px 14px; }
.small .from { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
</style>
