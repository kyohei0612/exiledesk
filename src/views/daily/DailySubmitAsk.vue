<!--
  DailySubmitAsk.vue — 提出の確かめの窓と、出した後の結果の窓 (D-35c)。提出は 1 回だけで、出したら挑戦は終わり (2 コースの日はそのコースだけ済み、もう片方は挑戦できる = D-39f)。
  確かめ: 「これで提出しますか?」+ 完成 1 個あたりの費用・完成率 → 「提出する」で POST /daily/submit。結果: 完成 1 個あたりの費用・完成率・今の順位 (D-02、1 人でも完成すれば順位に載る) → 「順位を見る」でお題のページへ
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { tr } from "../../i18n/lang";
import ModalShell from "../../components/ui/ModalShell.vue";
import { otherCourseOf, rankOf, SOLVE_RATE, SUBMIT_NOTE_MAX, submitTry } from "./daily-api";
import { liveFlush } from "./daily-live";
import { goDaily } from "./daily-open";
import { scoreOf, squaredDay, zeroRanked } from "./daily-score";
import { runNOf } from "./daily-cost";
import type { RunNums, TreeChoice } from "./daily-trees";
import type { RecipeLarge } from "./daily-recipe-size";

/** cost = null は完成 0 人 (費用が無い = —、D-35d)。サーバーには 0 で送り、完成率 0% なので順位には載らない */
const props = defineProps<{ id: string; open: boolean; cost: number | null; rate: number; /** 1 個あたりの運の幅 (D-56c、無ければ送らない) */ band?: [number, number]; /** 開発版の見本: 結果の窓から開く (dev=done) */ shown?: { cost: number | null; rate: number } | null; /** 開発版の見本: サーバーに送らない */ dev?: boolean;
  /** 3 本の木 (D-33b ⑤): あれば頭に木の番号を並べ、最終チェックを通った木から選ぶ (最初はどれも選ばれていない)。pickTree = 選んだ木を今の木にする (送るのは今の木) */ choices?: readonly TreeChoice[]; pickTree?: (i: number) => void }>();
const emit = defineEmits<{ close: []; done: [] }>();
const step = ref<"ask" | "sending" | "done">(props.shown ? "done" : "ask");
const failed = ref(false);
const note = ref("");
const badNote = ref(false);
/** 木が大きすぎて送れない (D-56、上限 1MB)。出ている間は一般の「届かなかった」を出さない */
const large = ref<RecipeLarge | null>(null);
const noteLen = computed(() => [...note.value.trim()].length);
/** 出した時の数 (出した後に木を見ても変わらない) */
const sent = ref<{ cost: number | null; rate: number } | null>(props.shown ?? null);
/** 選んだ木 (D-33b ⑤、null = まだ選んでいない) */
const picked = ref<number | null>(null);
const CIRCLED = "①②③④⑤";
const treeName = (i: number): string => tr(`ツリー${CIRCLED[i]}`, `Tree ${i + 1}`);
/** 2 コースの日 (D-35c・D-39f): 「片方は済み、もう片方は挑戦できる」。null = 2 コースでない日 (今までの「今日の挑戦は終わり」) */
const two = computed(() => otherCourseOf(props.id));
const cName = (c: "hard" | "easy"): string => (c === "easy" ? tr("初心者", "Beginner") : tr("ハード", "Hard"));
const askText = computed((): string => {
  const o = two.value;
  if (!o) return tr("提出すると今日の挑戦は終わり、出し直せません。", "Submitting ends today's challenge. You can't submit again.");
  const d = cName(o.done), n = cName(o.other);
  return o.open ? tr(`提出すると${d}は済み、出し直せません。${n}はこの後も挑戦できます。`, `Submitting finishes ${d}; you can't submit it again. You can still take ${n} afterwards.`) : tr(`提出すると${d}は済み、出し直せません。今日の挑戦はこれで終わり。`, `Submitting finishes ${d}; you can't submit it again. That ends today's challenge.`);
});
const doneText = computed((): string => {
  const o = two.value;
  if (!o) return tr("今日の挑戦はこれで終わり。ツリーは見るだけで開けます。", "Today's challenge is over. You can still view the tree.");
  const d = cName(o.done), n = cName(o.other);
  return o.open ? tr(`${d}は済み。ツリーは見るだけで開けます。${n}は一覧かお題のページのボタンからこの後も挑戦できます。`, `${d} is done. You can still view the tree. You can still take ${n} from the button on the list or the challenge page.`) : tr(`${d}は済み、今日の挑戦はこれで終わり。ツリーは見るだけで開けます。`, `${d} is done, and that ends today's challenge. You can still view the tree.`);
});
/** 送る数: 3 本の時は選んだ木の数、ほかは渡された数 */
const nums = computed((): RunNums | null => { if (!props.choices) return { cost: props.cost, rate: props.rate, ...(props.band ? { band: props.band } : {}) }; const c = props.choices.find((x) => x.i === picked.value); return c?.ok && c.run ? c.run : null; });
/** 行のスコア (D-02b、完成 0 は —) */
const scoreText = (r: { cost: number | null; rate: number }): string => { const v = r.cost != null && r.rate > 0 ? scoreOf(r.cost, r.rate, squaredDay(props.id)) : null; return v == null ? "—" : String(v); };
const whyText = (c: TreeChoice): string => (!c.started ? tr("始め方の前", "Not started") : tr(`${runNOf(props.id)} 人回すと出せる`, `Run ${runNOf(props.id)} crafters to submit`));
/** 上限の見せ方: 1024KB の倍は MB、ほかは KB (sp = 数と単位の間、日本語は詰める) */
const maxText = (kb: number, sp = ""): string => (kb >= 1024 && kb % 1024 === 0 ? `${kb / 1024}${sp}MB` : `${kb}${sp}KB`);
const solved = computed(() => (sent.value?.rate ?? 0) >= SOLVE_RATE);
/** 費用の見せ方 (完成 0 人は —) */
const costText = (c: number | null): string => (c == null ? "—" : `${c} ${tr("神", "div")}`);
/** 今の順位 (順位に載る時だけ。サーバーの表が古くても自分の記録は端末の物で入る) */
/** 0% の提出も順位に載せる日 (D-35g) */
const zeroOn = computed(() => zeroRanked(props.id));
const place = computed(() => { if (!solved.value && !zeroOn.value) return null; const i = rankOf(props.id).findIndex((r) => r.me); return i < 0 ? null : i + 1; });
async function send(): Promise<void> {
  failed.value = false;
  badNote.value = false;
  large.value = null;
  const n = nums.value;
  if (!n) return;
  if (props.choices && picked.value != null) props.pickTree?.(picked.value); // 選んだ木を今の木に (D-33b ⑤)
  step.value = "sending";
  if (!props.dev) await liveFlush(); // 終える前に最後の手を控えへ (D-57b)
  const r: { ok: boolean; badNote?: boolean; large?: RecipeLarge } = props.dev ? { ok: true } : await submitTry(props.id, n.cost ?? 0, n.rate, note.value, Date.now(), n.band ?? null);
  if (r.badNote) { step.value = "ask"; badNote.value = true; return; }
  if (r.large) { step.value = "ask"; large.value = r.large; return; }
  if (!r.ok) { step.value = "ask"; failed.value = true; return; }
  sent.value = { cost: n.cost, rate: n.rate };
  step.value = "done";
  emit("done");
}
function close(): void {
  if (step.value === "sending") return;
  emit("close");
  if (step.value === "done") step.value = "ask";
}
</script>

<template>
  <ModalShell :open="open" :title="step === 'done' ? tr('提出した', 'Submitted') : tr('これで提出しますか?', 'Submit this?')" width="w-[440px] max-w-[94vw]" @close="close">
    <div v-if="step !== 'done'" data-daily-submit-ask class="flex flex-col gap-3 p-4 text-[14px]">
      <p data-daily-submit-what>{{ askText }}</p>
      <div v-if="choices" class="daily-submit-trees" role="radiogroup" :aria-label="tr('出すツリー', 'Tree to submit')" data-daily-submit-trees>
        <p class="daily-submit-trees-head">{{ tr("出すツリーを選んでください (最終チェックを通ったツリーだけ選べます)", "Choose the tree to submit (only trees that passed the final check)") }}</p>
        <button v-for="c in choices" :key="c.i" type="button" role="radio" class="daily-submit-tree" :class="{ on: picked === c.i }" :aria-checked="picked === c.i" :disabled="!c.ok || step === 'sending'" :data-daily-submit-tree="c.i" @click="picked = c.i">
          <b>{{ treeName(c.i) }}</b>
          <template v-if="c.ok && c.run"><span>{{ costText(c.run.cost) }}</span><span>{{ c.run.rate }}%</span><span>{{ tr("スコア", "Score") }} {{ scoreText(c.run) }}</span></template>
          <small v-else>{{ whyText(c) }}</small>
        </button>
      </div>
      <p v-else class="daily-submit-nums"><b>{{ costText(cost) }}</b> <small>{{ tr("完成 1 個あたりの費用", "per finished item") }}</small> <b>{{ rate }}%</b> <small>{{ tr("完成率", "finished") }}</small></p>
      <p v-if="nums && nums.rate < SOLVE_RATE" data-daily-submit-zero>{{ zeroOn ? tr(`${runNOf(id)} 人とも完成まで届かない、とても難しい道でした。このまま提出でき、順位の表には完成した人の下に載ります。`, `None of the ${runNOf(id)} crafters finished, so this is a very hard route. You can still submit it; it's listed below those who finished.`) : tr(`${runNOf(id)} 人とも完成まで届かない、とても難しい道でした。このまま提出でき、今日の記録として残ります (順位には載りません)。`, `None of the ${runNOf(id)} crafters finished, so this is a very hard route. You can still submit it as today's record (it isn't ranked).`) }}</p>
      <label class="daily-submit-note" data-daily-submit-note>
        <span>{{ tr("ひとこと (なくてもよい・順位の行に出る)", "A word (optional, shown on your ranking row)") }}</span>
        <input v-model="note" type="text" class="daily-input w-full" :maxlength="SUBMIT_NOTE_MAX" spellcheck="false" autocomplete="off" :disabled="step === 'sending'" :placeholder="tr('例: フラクチャーで 2 回ミスった', 'e.g. Missed the fracture twice')" @input="badNote = false" />
        <small>{{ noteLen }} / {{ SUBMIT_NOTE_MAX }}</small>
      </label>
      <p v-if="badNote" data-daily-submit-note-bad class="text-[var(--exile-color-signal-down)]">{{ tr("ひとことに使えない言葉か URL が入っている。書き直すか、消して提出してください。", "Your note has a word or URL that isn't allowed. Change it or clear it to submit.") }}</p>
      <p v-if="large" data-daily-submit-large class="text-[var(--exile-color-signal-down)]">{{ tr(`ツリーが大きすぎて送れません (${large.kb} KB / 上限 ${maxText(large.maxKb)})。`, `This tree is too big to send (${large.kb} KB / limit ${maxText(large.maxKb, " ")}).`) }}</p>
      <p v-if="failed" class="text-[var(--exile-color-signal-down)]">{{ tr("提出が届かなかった (つながらない・時間切れ・もう出した)。", "The submission didn't go through (connection, time is up, or already submitted).") }}</p>
      <div class="flex justify-end gap-2">
        <button type="button" class="g-btn" data-daily-submit-cancel :disabled="step === 'sending'" @click="close">{{ tr("やめる", "Cancel") }}</button>
        <button type="button" class="g-btn-red" data-daily-submit-ok :disabled="step === 'sending' || !nums" :title="!nums ? tr('出すツリーを選ぶと提出できる', 'Choose a tree to submit') : ''" @click="send">{{ tr("提出する", "Submit") }}</button>
      </div>
    </div>
    <div v-else data-daily-submit-done class="flex flex-col gap-3 p-4 text-[14px]">
      <p class="daily-submit-nums"><b>{{ costText(sent!.cost) }}</b> <small>{{ tr("完成 1 個あたりの費用", "per finished item") }}</small> <b>{{ sent!.rate }}%</b> <small>{{ tr("完成率", "finished") }}</small></p>
      <p v-if="solved || zeroOn">{{ place ? tr(`今の順位は ${place} 位。`, `You're #${place} right now.`) : tr("順位は少し後に出ます。", "Your place shows up shortly.") }}</p>
      <p v-else>{{ tr("完成 0 の記録。順位には載りません。", "Nothing finished, so this isn't ranked.") }}</p>
      <p class="text-[13px] opacity-80" data-daily-submit-after>{{ doneText }}</p>
      <div class="flex justify-end gap-2">
        <button type="button" class="g-btn" data-daily-submit-close @click="close">{{ tr("ツリーを見る", "View the tree") }}</button>
        <button type="button" class="g-btn-red" data-daily-submit-rank @click="close(); goDaily({ view: 'detail', q: id })">{{ tr("順位を見る", "See the ranking") }}</button>
      </div>
    </div>
  </ModalShell>
</template>

<style scoped>
.daily-submit-nums { display: flex; align-items: baseline; gap: 6px; }
.daily-submit-nums b { font-size: 20px; }
.daily-submit-nums small { margin-right: 12px; opacity: 0.7; }
.daily-submit-note { display: flex; flex-direction: column; gap: 4px; }
.daily-submit-trees { display: flex; flex-direction: column; gap: 6px; }
.daily-submit-trees-head { font-size: 13px; opacity: 0.8; }
.daily-submit-tree { display: grid; grid-template-columns: 72px 1fr 52px 96px; align-items: baseline; gap: 8px; padding: 8px 10px; text-align: left; border: 1px solid var(--skin-line, rgba(255, 255, 255, 0.15)); border-radius: 6px; background: transparent; }
.daily-submit-tree small { grid-column: 2 / -1; opacity: 0.6; }
.daily-submit-tree:disabled { opacity: 0.5; cursor: not-allowed; }
.daily-submit-tree:not(:disabled):hover { background: rgba(255, 255, 255, 0.05); }
.daily-submit-tree:focus-visible { outline: 2px solid var(--skin-title, #d8b56a); outline-offset: 2px; }
.daily-submit-tree.on { border-color: var(--skin-title, #d8b56a); background: rgba(216, 181, 106, 0.12); }
.daily-submit-note > span { font-size: 13px; opacity: 0.8; }
.daily-submit-note > small { align-self: flex-end; font-size: 12px; opacity: 0.6; }
</style>
