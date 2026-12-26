<!--
  StageBasePicker.vue — クラフトステージのベース選び (2026-09-29 作り直し)

  オーナー:「ベースのプルダウンの UI があまりにも悪い。全部一緒になってるからシンプルに使いやすく再設計」。
  今のベースを 1 行で出し、押すと下に開く。中身の一覧は共通の部品 [[BaseCatalog.vue]] (クラフト計算機と同じ)。
  種類は poe2db どおり STR / DEX / INT ごと、素の数値つき、ルーンフォージ等は出さない。フラスコ・スキルジェムは 2026-10-09 から出さない。選ぶと閉じる。
-->
<script setup lang="ts">
import { classLabel, type PatchData, baseCatalog } from "../../services/craft-stage/engine";
import { baseArt } from "../../components/art/base-art";
import { computed, ref, watch } from "vue";
import BaseCatalog from "../../components/items/BaseCatalog.vue";
import Icon from "../../components/ui/Icon.vue";
import { tr } from "../../i18n/lang";
import { logRecord } from "../../utils/log-record";
import { glideBy, scrollBoxOf } from "../../utils/keep-place";

const props = defineProps<{ base: string; data: PatchData | null; /** まだ選んでいない (開いた状態で始まり、今のベースは出さない) */ unpicked?: boolean; /** Web: 「ベースを変える」は下に開かず、ベース選びのページへ (openPage、StageBasePage.vue。2026-10-18) */ page?: boolean }>();
const emit = defineEmits<{ pick: [en: string]; openPage: [] }>();

const current = computed(() => (props.data ? (baseCatalog(props.data, true, { tablets: true, waystones: true }).find((b) => b.en === props.base) ?? null) : null));
const open = ref(!!props.unpicked);
// ベースを選ぶ画面を開いた (広告を入れ替えられる所の数え、src/web/track.ts の screen。2026-10-17)
watch(open, (v) => { if (v) logRecord("screen", { to: "picker" }); });
// ベースが決まったら閉じる (レシピを呼んだ時も。2026-10-09 レビュー: 一覧が開いたままで打ち方の段が画面の下に隠れた)
watch(() => props.unpicked, (v) => { open.value = !!v; });
const everOpen = ref(open.value);
const catalog = ref<InstanceType<typeof BaseCatalog> | null>(null);
// 開いたら (初めての時も)、伸び切ってから (0.3 秒) 今のベースの一覧の下 (もっと見る / たたむの帯 + 少し) が見えるまで送る
// (2026-10-12 オーナー「今のベースが埋まる」、2026-10-13「ベースの選び直しならもっと見るは一番下に来るでしょ」: 前は開き直しの 2 回目からだけ送っていた)。
// ベースが未選択で開いている時 (初めての人) は送らない
watch(open, (v) => {
  if (v) { everOpen.value = true; if (!props.unpicked) setTimeout(() => catalog.value?.reveal(), 320); }
  else catalog.value?.release();
});
const head = ref<HTMLElement | null>(null);
/**
 * 選んだら閉じる。ベースの行が画面の上に隠れていたら、先にそこまでぬるっと送ってから一覧を縮める
 * (2026-10-10 オーナー「ベース選んでから移る時がワープしてるように見える」: 縮むのと同時にページの高さが減り、スクロールの位置が切り詰められて一気に飛んでいた)。
 * 行が見えていれば送らずに縮める (行は一覧の上にあるので動かない)
 */
async function choose(en: string): Promise<void> {
  // 先にクラフトの位置 (ベースの枠の外枠の少し上、data-craft-top の scroll-mt) までぬるっと送ってから縮める (2026-10-10 オーナー「ベース選択後もここでおｋ」)
  const el = head.value?.closest<HTMLElement>("[data-craft-top]") ?? head.value;
  const box = el ? scrollBoxOf(el) : null;
  if (el) {
    const mt = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    const want = (box ? box.getBoundingClientRect().top : 0) + 8 + mt;
    await glideBy(box, el.getBoundingClientRect().top - want, 320);
  }
  open.value = false;
  if (en !== props.base || props.unpicked) emit("pick", en);
}
</script>

<template>
  <div class="w-full">
    <!-- 今のベース (押すと開く) -->
    <button ref="head" type="button" data-rec="base-toggle" class="group flex h-10 max-md:h-auto max-md:min-h-10 max-md:flex-wrap max-md:gap-y-1 max-w-full items-center gap-3 rounded-md max-md:w-full max-md:gap-2 max-md:px-0 px-2 text-left transition hover:bg-white/5" :class="open ? 'bg-white/[0.04]' : ''" :aria-expanded="open" @click="page && !unpicked ? emit('openPage') : (open = !open)">
      <template v-if="unpicked"><b class="text-[15px] text-[var(--exile-color-accent-focus)]">{{ tr("ベースを選ぶ", "Choose a base") }}</b></template>
      <template v-else>
        <img v-if="baseArt(base)" :src="baseArt(base)!" alt="" class="size-8 shrink-0 object-contain" draggable="false" />
        <!-- 狭い時は種類の字は出さない (2026-10-13 スマホで名前が 1 字ずつ縦に折れていた)。スマホは「…」で切らず折り返す (U-51・U-84、10-29) -->
        <b class="min-w-0 md:truncate max-md:flex-auto max-md:break-words max-md:py-1 max-md:leading-snug font-display text-[15px] tracking-wide max-md:tracking-normal text-[var(--color-rarity-rare)]">{{ tr(current?.ja ?? base, base) }}</b>
        <span v-if="current" class="min-w-0 truncate text-[12px] text-[var(--exile-color-text-secondary)] max-md:hidden">{{ classLabel(current.cls) }}</span>
      </template>
      <!-- ゲームの絵のボタンで目立たせる (2026-10-10 オーナー「ベース変更見づらいよね」: 灰色の小さい「変える」だった) -->
      <span class="g-btn sm ml-2 inline-flex shrink-0 items-center gap-1 max-md:ml-0">{{ open ? tr("閉じる", "Close") : tr("ベースを変える", "Change base") }}<Icon :name="open ? 'chevron-up' : 'chevron-down'" class="size-3.5" /></span>
    </button>
    <!-- 開け閉めは高さを 0.3 秒で伸び縮み (パッと消える・出るのが「ワープみたい」。2026-10-10 オーナー「ぬるっと動かして、特にベース選択後」)。
         一度開いたら中身は残す (閉じる動きの間も見えるように) -->
    <div class="grid transition-[grid-template-rows,opacity] duration-300 ease-out" :class="open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'" :inert="!open">
      <div class="min-h-0 overflow-hidden">
        <div v-if="everOpen" class="mt-2 rounded-lg bg-black/30 p-4">
          <!-- 未選択の時は前のベース・種類を選んだ状態にしない (2026-10-05 オーナー「リセットの時ベース未選択から始めんかい」) -->
          <!-- フラスコ・スキルジェムは出さない (2026-10-09 オーナー「フラスコとスキルジェムはいらんね」) -->
          <BaseCatalog ref="catalog" :data="data" :selected="unpicked ? '' : base" :popular="unpicked" tablets @pick="choose" />
        </div>
      </div>
    </div>
  </div>
</template>
