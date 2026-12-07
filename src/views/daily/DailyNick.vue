<!--
  DailyNick.vue — ニックネームを決める窓 (D-51・D-52)。決めるまで挑戦できない。決めたらそのまま閉じて続きへ (引き継ぎコードの窓と、コードで名前を戻す道は 11-23 に消した。
  オーナー「引き継ぎコードいらんわ」。コードは端末の控えにだけ残り、始める・提出の本人の確かめに使う)。保存はサーバーの口 (daily-api) の形で。
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { tr } from "../../i18n/lang";
import ModalShell from "../../components/ui/ModalShell.vue";
import { flag } from "../../web/release-flags";
import { createNick, NICK_WIDTH_MAX, nickWidth, type DailyNick, type NickError } from "./daily-api";


const emit = defineEmits<{ done: [DailyNick]; close: [] }>();
const name = ref("");
const fail = ref<NickError | null>(null);

const WHY: Record<NickError, () => string> = {
  empty: () => tr("名前を入れる", "Enter a name"),
  long: () => tr("全角 10 字 (半角 20 字) まで", "Up to 20 characters (10 for Japanese/CJK)"),
  url: () => tr("URL は使えない", "URLs aren't allowed"),
  reserved: () => tr("運営に見える名前は使えない", "This name looks official"),
  bad: () => tr("使えない言葉が入っている", "This name has a banned word"),
  taken: () => tr("もう使われている名前。別の名前にする", "That name is taken. Pick another"),
  // 戻す道は消したので普段は来ない (サーバーの訳の写し)
  wrong: () => tr("この名前は使えない。別の名前にする", "This name can't be used. Pick another"),
  busy: () => tr("名前を作りすぎた。1 時間待ってから決める", "Too many names made. Wait an hour and try again"),
  net: () => tr("サーバーにつながらない。少し待ってもう一度押す", "Couldn't reach the server. Try again in a moment"),
};
const why = computed(() => (fail.value ? WHY[fail.value]() : ""));

async function decide(): Promise<void> {
  // 幅で数える (D-51a、スイッチ nickWidth): サーバーは出すまで 12 字でも受けるので、ここで幅 20 を越えたら断る
  if (nickWidth(name.value.trim()) > NICK_WIDTH_MAX) { fail.value = "long"; return; }
  const r = await createNick(name.value);
  if (typeof r === "string") { fail.value = r; return; }
  fail.value = null;
  emit("done", r);
}
</script>

<template>
  <ModalShell :open="true" :title="tr('ニックネーム', 'Nickname')" width="w-[440px] max-w-[94vw]" @close="emit('close')">
    <div data-daily-nick class="flex flex-col gap-3 p-4 text-[14px]">
      <p>{{ tr("順位に載る名前を決める。このブラウザでずっと同じ名前で遊べて、同じ名前の人は出ない。", "Choose the name shown on the rankings. It stays yours in this browser and no one else can take it.") }}</p>
      <p v-if="flag('dailyNickKeep')" data-daily-nick-where class="text-[13px] text-[var(--exile-color-text-secondary)]">{{ tr("名前はブラウザごとに覚えます。ホーム画面に置いたアプリとブラウザ、www の有る無しなど開き方が違うと別になり、前の名前は前に遊んだ開き方の方に残っています。", "Your name is saved per browser. A home-screen app and the browser, or the address with and without www, are kept apart; an earlier name stays where you played before.") }}</p>
      <input v-model="name" data-daily-nick-name type="text" :maxlength="NICK_WIDTH_MAX + 4" spellcheck="false" autocomplete="off" class="daily-input" :aria-label="tr('ニックネーム', 'Nickname')" :placeholder="tr('ニックネーム', 'Nickname')" @input="fail = null" @keydown.enter.prevent="decide" />
      <p v-if="why" data-daily-nick-why class="text-[13px] text-[var(--exile-color-signal-down)]">{{ why }}</p>
      <div class="flex items-center justify-end gap-2">
        <button type="button" class="g-btn-red sm" data-daily-nick-ok @click="decide">{{ tr("この名前にする", "Use this name") }}</button>
      </div>
    </div>
  </ModalShell>
</template>
