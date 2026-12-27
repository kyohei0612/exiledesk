<!--
  CraftSteps.vue — ヴァールの天秤 (Web) の「作り方」= アイコン付きのクラフトの手順 3 段 (U-49g、オーナー 12-22 デザイン部長)
  オーナー「最初のページにざっとでいいからアイコン付きでクラフト方法を簡潔にかいて分かりやすく」「作り方ってボタンあると便利よねポップアップで」。
  最初の画面 (StepGem.vue) と見出しの「作り方」のポップアップ (HowToDialog.vue) の両方でこの 1 つを使う。
  用意 → 1 段目 (ヴァールオーブでコラプト。「自作して品質 23% かレベル +1 を売る」はここで止めて売る、12-22。「自作して、レベル +1 は売り、品質 23% は結晶」はレベル +1 だけここで売る、12-27) → 2 段目 (品質 23% の成功品にコラプトの結晶で二重コラプト。レベル 21 に結晶を打つ道は 12-27 に消した)。
  カレンシーの名前はジンのデータ (currency-hover-ja / en.json) を鍵で引くだけ、絵は相場の絵 (iconOfEn)。動きの字はデータの説明と照らした (12-22)
-->
<script setup lang="ts">
import { computed } from "vue";
import { tr } from "../../i18n/lang";
import { currencyHoverOf } from "../../services/currency/currency-hover";
import { marketStore } from "../../state/market-store";
import { withoutLevel } from "../../views/gem-corrupt/material-names";

defineProps<{ compact?: boolean }>();
/** データの鍵 (英語名を潰した形) で相場の行を引いて絵を取る。名前は画面に直書きしない (G-05) */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const iconOfDataKey = (key: string): string => marketStore.items.value.find((x) => norm(x.Text) === key)?.IconUrl ?? "";
/** 鍵 → 今の言語の名前 (読み込み前は …) と絵 */
const cur = (key: string) => ({ name: currencyHoverOf(key)?.n ?? "…", icon: iconOfDataKey(key) });
const c = computed(() => ({
  uncut: { ...cur("uncutskillgemlevel18"), name: withoutLevel(currencyHoverOf("uncutskillgemlevel18")?.n ?? "…") },
  jeweller: cur("perfectjewellersorb"),
  prism: cur("gemcuttersprism"),
  vaal: cur("vaalorb"),
  crystal: cur("crystallisedcorruption"),
}));
</script>

<template>
  <ol class="vw-how" :class="{ 'vw-how-s': compact }" data-vaal-howto>
    <li>
      <div class="vw-how-ic"><img v-for="k in (['uncut', 'jeweller', 'prism'] as const)" :key="k" :src="c[k].icon || undefined" :alt="c[k].name" :title="c[k].name" /></div>
      <b>{{ tr("用意", "Prepare") }}</b>
      <p>{{ c.uncut.name }}{{ tr("で安くジェムを作り、", " makes the gem cheaply, ") }}{{ c.jeweller.name }}{{ tr("で 5 ソケット、", " gives 5 sockets, ") }}{{ c.prism.name }}{{ tr("で品質 20% に", " brings it to 20% quality") }}</p>
    </li>
    <li>
      <div class="vw-how-ic"><img :src="c.vaal.icon || undefined" :alt="c.vaal.name" :title="c.vaal.name" /></div>
      <b>{{ tr("1 段目", "Step 1") }}</b>
      <p>{{ c.vaal.name }}{{ tr("でコラプト。レベル 21 か品質 23% になれば成功。それ以外は外れ (売らない前提で計算)", " corrupts it. Level 21 or 23% quality is a success; anything else is a miss (counted as unsold)") }}</p>
    </li>
    <li>
      <div class="vw-how-ic"><img :src="c.crystal.icon || undefined" :alt="c.crystal.name" :title="c.crystal.name" /></div>
      <b>{{ tr("2 段目", "Step 2") }}<small>{{ tr("完成品を狙うなら", "for the finished gem") }}</small></b>
      <p>{{ tr("品質 23% の成功品に", "On a 23% quality success, use ") }}{{ c.crystal.name }}{{ tr("を打って二重コラプトを賭ける。当たればレベル 21 · 品質 23% の完成品、壊れることもある (レベル 21 はそのまま売る)", " to gamble a double corruption. A hit is the finished level 21 / 23% gem; it can also be destroyed (level 21 gems are sold as they are)") }}</p>
    </li>
  </ol>
</template>
