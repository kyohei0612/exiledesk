<!--
  PostNick.vue — 人が書く記事の名前の窓 (post.md P-03)。名前はデイリーの名前 (D-51・D-51a・D-52) そのもの: 作る口 createNick と端末の控えはデイリーの物を使い、別の控えは作らない。
  デイリーの窓 (views/daily/DailyNick.vue、デイリー部長の持ち場) と同じ形で、上の文だけ「記事でもデイリーと同じ名前」と分かる文 (オーナー 12-05「ええな」の後のブラック 264 の頼み)
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { tr } from "../../i18n/lang";
import ModalShell from "../../components/ui/ModalShell.vue";
import { createNick, NICK_WIDTH_MAX, nickWidth, type DailyNick, type NickError } from "../daily/daily-api";

const emit = defineEmits<{ done: [DailyNick]; close: [] }>();
const name = ref("");
const fail = ref<NickError | null>(null);

// 断りの文はデイリーの窓と同じ (サーバーの訳のコード D-51)
const WHY: Record<NickError, () => string> = {
  empty: () => tr("名前を入れる", "Enter a name"),
  long: () => tr("全角 10 字 (半角 20 字) まで", "Up to 20 characters (10 for Japanese/CJK)"),
  url: () => tr("URL は使えない", "URLs aren't allowed"),
  reserved: () => tr("運営に見える名前は使えない", "This name looks official"),
  bad: () => tr("使えない言葉が入っている", "This name has a banned word"),
  taken: () => tr("もう使われている名前。別の名前にする", "That name is taken. Pick another"),
  wrong: () => tr("この名前は使えない。別の名前にする", "This name can't be used. Pick another"),
  busy: () => tr("名前を作りすぎた。1 時間待ってから決める", "Too many names made. Wait an hour and try again"),
  net: () => tr("サーバーにつながらない。少し待ってもう一度押す", "Couldn't reach the server. Try again in a moment"),
};
const why = computed(() => (fail.value ? WHY[fail.value]() : ""));

async function decide(): Promise<void> {
  if (nickWidth(name.value.trim()) > NICK_WIDTH_MAX) { fail.value = "long"; return; }
  const r = await createNick(name.value);
  if (typeof r === "string") { fail.value = r; return; }
  fail.value = null;
  emit("done", r);
}
</script>

<template>
  <ModalShell :open="true" :title="tr('ニックネーム', 'Nickname')" width="w-[440px] max-w-[94vw]" @close="emit('close')">
    <div data-post-nick class="flex flex-col gap-3 p-4 text-[14px]">
      <p>{{ tr("記事に載る名前を決める。デイリークラフトチャレンジと同じ名前で、このブラウザでずっと同じ名前を使えて、同じ名前の人は出ない。", "Choose the name shown on your posts. It's the same name as in the Daily Craft Challenge, stays yours in this browser, and no one else can take it.") }}</p>
      <input v-model="name" data-post-nick-name type="text" :maxlength="NICK_WIDTH_MAX + 4" spellcheck="false" autocomplete="off" class="h-9 rounded-md px-2" :aria-label="tr('ニックネーム', 'Nickname')" :placeholder="tr('ニックネーム', 'Nickname')" @input="fail = null" @keydown.enter.prevent="decide" />
      <p v-if="why" class="text-[13px] text-[var(--exile-color-signal-down)]">{{ why }}</p>
      <div class="flex items-center justify-end gap-2">
        <button type="button" class="g-btn-red sm" data-post-nick-ok @click="decide">{{ tr("この名前にする", "Use this name") }}</button>
      </div>
    </div>
  </ModalShell>
</template>
