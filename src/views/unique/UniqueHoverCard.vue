<!--
  UniqueHoverCard.vue — タブ「ユニーク」の名前にカーソルを乗せた時のカード (app.md A-19b)。
  元は 12-21 に消した components/unique-trend/UniqueHoverCard.vue (09-26 オーナー「ゲーム内のホバーと同じで、アイテム画像と MOD の効果を表示」
  「クライアントのデータベースにのっとって日本語に全て訳して」「武器なのか防具なのか…も」)。
  12-24 に 1.0 の形で戻した: MOD の英語の行は poe.ninja (1.0 のリーグの出品)、訳は 1.0 のクライアントから作った辞書
  (i18n/unique-hover-ja.json = scripts/build-unique-hover-ja.mjs の 12-18 の書き出し) を services/mods/unique-mod-ja.ts で引く。
  枠と位置は GameItemCard (カレンシーと共通)、重なりは hover-stack の kind "unique" (描くのは HoverStack.vue)。数字の幅は「(100-150)」のまま、
  「どれかが付く」行 (poe.ninja の optional) は薄く出す。防御値・要求の見出しはゲームの MOD 文に出る語だけ日本語。
-->
<script setup lang="ts">
import { computed, onMounted, watch } from "vue";
import { lang, tr } from "../../i18n/lang";
import GameItemCard from "../../components/decor/GameItemCard.vue";
import RichText from "../../components/decor/RichText.vue";
import { jaItemClass, jaUniqueText, loadUniqueHoverDict } from "../../services/mods/unique-mod-ja";
import { stripRichTextMarkers } from "../../services/mods/normalize";
import { kindId, kindLabel, type UniqueShown } from "./unique-table";

const props = defineProps<{ row: UniqueShown; x: number; y: number; layerKey: number; pinned: boolean; z: number }>();
// 訳の辞書は日本語の時だけ読む (英語はゲームの英語の文のまま、U-60)
const en = computed(() => lang.value === "en");
onMounted(() => { if (!en.value) void loadUniqueHoverDict(); });
watch(en, (v) => { if (!v) void loadUniqueHoverDict(); });
const say = (t: string) => (en.value ? t : jaUniqueText(t));

/** 防御値・要求の見出し (ゲームの MOD 文で使われている語) */
const LABEL: Record<string, string> = {
  "Energy Shield": "エナジーシールド",
  Armour: "アーマー",
  "Evasion Rating": "回避力",
  "Runic Ward": "ルーンワード",
  "Block chance": "ブロック率",
  "Chance to Block": "ブロック率",
  "Physical Damage": "物理ダメージ",
  "Critical Hit Chance": "クリティカルヒット率",
  Spirit: "スピリット",
  Level: "レベル",
  Str: "筋力",
  Dex: "器用さ",
  Int: "知性",
  Strength: "筋力",
  Dexterity: "器用さ",
  Intelligence: "知性",
};
function labelLine(text: string): { label: string; value: string } {
  const plain = stripRichTextMarkers(text);
  const i = plain.indexOf(": ");
  if (i < 0) return { label: "", value: say(text) };
  const head = plain.slice(0, i);
  return { label: en.value ? head : (LABEL[head] ?? head), value: plain.slice(i + 2) };
}

/** 種類 (「武器 · ワンド」)。部位が種類の字を含む時 (ジュエル・チャーム・レリック・「マナフラスコ」) は部位だけ */
const kindLine = computed(() => {
  const kind = kindLabel(kindId(props.row.type));
  const cls = en.value ? null : jaItemClass(props.row.base);
  if (cls && kind && cls.includes(kind)) return cls;
  return [kind, cls].filter(Boolean).join(" · ");
});
const card = computed(() => props.row.card);
const properties = computed(() => card.value.prop.map(labelLine));
const requirements = computed(() => card.value.req.map((t) => { const l = labelLine(t); return l.label ? `${l.label} ${l.value}` : l.value; }));
const lines = (m: { t: string; o?: 1 }[]) => m.map((x) => ({ text: say(x.t), optional: !!x.o }));
const implicits = computed(() => lines(card.value.imp));
const explicits = computed(() => lines(card.value.exp));
const skills = computed(() => card.value.skill.map(say));
const utils = computed(() => card.value.util.map(say));
const flavour = computed(() => (card.value.flav ? say(card.value.flav).split(/\r?\n/) : []));
</script>

<template>
  <GameItemCard :show="true" :x="x" :y="y" :name="row.nameShown" :sub="row.baseShown || row.base" tone="unique" :layer-key="layerKey" :pinned="pinned" :z="z">
    <p v-if="kindLine" class="g-dim text-[12px] mb-1">{{ kindLine }}</p>
    <img v-if="row.icon" :src="row.icon" :alt="row.name" class="mx-auto max-h-36 object-contain mb-2" :style="row.iconSize ? { width: `${row.iconSize.w}px`, height: `${row.iconSize.h}px` } : undefined" referrerpolicy="no-referrer" />
    <p v-for="(p, i) in properties" :key="'p' + i" class="g-dim">
      <template v-if="p.label">{{ p.label }}: </template><span class="g-white">{{ p.value }}</span>
    </p>
    <p v-if="requirements.length" class="g-dim">{{ tr("要求", "Requires") }} <span class="g-white">{{ requirements.join(", ") }}</span></p>
    <template v-if="skills.length">
      <div class="g-sep" />
      <p v-for="(t, i) in skills" :key="'s' + i" class="g-mod"><RichText :text="t" /></p>
    </template>
    <template v-if="implicits.length">
      <div class="g-sep" />
      <p v-for="(m, i) in implicits" :key="'i' + i" class="g-mod" :class="m.optional ? 'opacity-60' : ''"><RichText :text="m.text" /></p>
    </template>
    <div class="g-sep" />
    <p v-for="(m, i) in explicits" :key="'e' + i" class="g-mod" :class="m.optional ? 'opacity-60' : ''"><RichText :text="m.text" /></p>
    <template v-if="utils.length">
      <div class="g-sep" />
      <p v-for="(t, i) in utils" :key="'u' + i" class="g-mod"><RichText :text="t" /></p>
    </template>
    <p v-if="row.corrupted" class="g-mod mt-1 text-red-400">{{ tr("コラプト", "Corrupted") }}</p>
    <template v-if="flavour.length">
      <div class="g-sep" />
      <p v-for="(l, i) in flavour" :key="'f' + i" class="g-flavour">{{ l }}</p>
    </template>
    <p v-if="explicits.some((m) => m.optional)" class="g-dim text-[10px] mt-2">{{ tr("薄い行はどれかが付く MOD", "Faded lines: one of them rolls") }}</p>
  </GameItemCard>
</template>
