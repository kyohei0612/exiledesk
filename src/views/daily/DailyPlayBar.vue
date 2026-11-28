<!--
  DailyPlayBar.vue — 挑戦の帯のボタン (D-37・D-37i、11-09 にお題の名前の右へ移した)。レシピに保存 (木を開いた後。スイッチ dailySaveSplit ではデイリーの中だけの「保存」、D-36e)・MOD 一覧・諦める・一覧へ戻る。
  MOD 一覧は共通の表 (ModTable) をお題のベース・アイテムレベルの何も付いていない品で開く (D-37d)。諦めるは確かめの窓から (D-37b)
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { tr } from "../../i18n/lang";
import { craftStage as s } from "../../state/craft-stage";
import { freshItem } from "../../services/craft-stage/engine";
import ModListWin from "../../components/for-share/mod-list/ModListWin.vue";
import { treeHidden } from "../simulator/use-sim-shelf";
import { pickedBoxItem } from "../simulator/tree/tree-picked";
import { goDaily } from "./daily-open";
import { eleListFolds } from "./daily-ele";
import type { DailyAim } from "./daily-api";
import { flag, type Flag } from "../../web/release-flags";
import DailyGiveUpAsk from "./DailyGiveUpAsk.vue";
import DailySaveRecipe from "./DailySaveRecipe.vue";
import DailyKeepHere from "./DailyKeepHere.vue";
import type { DailyTopic } from "./daily-api";

/** tree = 木を開いた後 (「レシピに保存」を出す、D-36b) */
const props = defineProps<{ id: string; base: string; ilvl: number; aims: readonly DailyAim[]; fractured?: string; ended: boolean; tree?: boolean; topic?: DailyTopic; /** 開発版の見本 (dev=giveup): 諦めるの窓を開いて出す */ devGiveUp?: boolean; /** 開発版の見本 (?dev=): 諦めてもサーバーに送らない */ dev?: boolean }>();
/** restart = 「スタートに戻す」(D-40c ④): 木の下の「スタートからやり直す」と同じ確かめの窓を開く (DailyPlay が持つ) */
const emit = defineEmits<{ restart: [] }>();
const listOpen = ref(false);
const asking = ref(!!props.devGiveUp);
/** 何も付いていない品 (MOD 一覧の中身、D-37d) */
const blank = computed(() => { const d = s.data.value; try { return d ? freshItem(d, props.base, props.ilvl, "rare") : null; } catch { return null; } });
/** 「いずれか」のお題では火・冷気・雷を「いずれかの元素耐性」の 1 行に畳み、開かせない (D-06e ⑤、表の口 U-12i2)。開いた時に読み直す (今のお題は setEleTopic が置く) */
const eleFolds = computed(() => { const d = s.data.value, b = blank.value; return listOpen.value && d && b ? eleListFolds(d, b) : []; });
</script>

<template>
  <div class="daily-band2" data-daily-band2>
    <!-- 狙いの文の札は出さない (始め方・フラクチャーの画面の完成形のカードで見える、D-37l) -->
    <div class="daily-band2-btns">
      <!-- スイッチ dailySaveSplit: 帯は「保存」= デイリーの中だけ (D-36e ①)。レシピに保存は完成形のカードの下 (DailyPlay) -->
      <DailyKeepHere v-if="tree" :id="id" :dev="dev" />
      <DailySaveRecipe v-else-if="tree && topic" :topic="topic" />
      <!-- (D-40b、スイッチ dailyBarTools) 木を開いた後は木の帯の MOD 一覧だけ (2 つ並んでいた、オーナー 11-28「なら上の保存の横のMOD一覧消して」)。フラクチャーを選ぶ画面は木の帯が無いのでここに残す -->
      <button v-if="!tree || !flag('dailyBarTools' as Flag)" type="button" class="g-btn sm" data-daily-modlist @click="listOpen = true">{{ tr("MOD 一覧", "Mod list") }}</button>
      <!-- 木を開いた後の「諦める」は完成形のカードの下 (DailyPlay、D-37m 11-10)。帯に残すのはフラクチャーを選ぶ画面だけ (右の欄が無い) -->
      <button v-if="!ended && !tree" type="button" class="g-btn sm" data-daily-giveup @click="asking = true">{{ tr("諦める", "Give up") }}</button>
      <!-- (D-40c ④、スイッチ dailyTopB) スタートに戻す: 木を開いた後・挑戦中だけ。動きは木のスタートの下の「スタートからやり直す」と同じ (オーナー 11-28「1手目のスタートに戻るボタンと一緒の挙動」) -->
      <button v-if="tree && !ended && flag('dailyTopB' as Flag)" type="button" class="g-btn sm" data-daily-restart-top :title="tr('今の木を消し、始め方とフラクチャーする MOD を選び直す (時間は止まらない)', 'Clear this tree and pick the start again (the clock keeps running)')" @click="emit('restart')">{{ tr("スタートに戻す", "Back to start") }}</button>
      <button type="button" class="g-btn sm" data-daily-leave :title="tr('時間は止まらない', 'The clock keeps running')" @click="goDaily({ view: 'list' })">{{ flag('dailyBarTools' as Flag) ? tr("ホームへ戻る", "Back to home") : tr("一覧へ戻る", "Back to the list") }}</button>
    </div>

    <!-- スイッチ simModList: シミュの帯と同じ窓 (棚 + 表)。品は今までどおり何も付いていない品 (D-37d)、棚は木の棚と同じ物 -->
    <ModListWin :open="listOpen" :blank="blank" :box-item="listOpen && tree ? pickedBoxItem : null" :hidden="treeHidden" :folds="eleFolds" fold-shut @close="listOpen = false" />
    <DailyGiveUpAsk :id="id" :open="asking" :dev="dev" @close="asking = false" @done="asking = false; goDaily({ view: 'list' })" />
  </div>
</template>
