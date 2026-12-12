<!--
  ModalShell.vue — 窓 (モーダル) の共通の枠 (2026-10-10) (shared-ui U-40)

  オーナー「動きが統一されてない所」「エミュレーターに合わせてくれ、全部ここが原点」。
  原点は「次の手で狙う」の窓 (StageAimPicker.vue) の動き: .g-panel の枠・題の横に × (Icon)・Esc で閉じる・後ろのページは送らない。
  後ろ (幕) を押しても閉じない (U-15a、12-09 要望 44c34b52。スイッチ popupNoBackdropClose、閉じている間は前どおり後ろでも閉じる)。
  窓はみなこれで包む。重なった時は一番上の窓だけが Esc を受ける (下の窓まで閉じていた)。
  重なりの段: 窓 z-[300]、確認 (ConfirmDialog / WatchReplaceDialog) は窓の上に出す z-[310] (layer="confirm")。ホバーのカード・HelpTip の説明は 1400 以上 (チュートリアルの幕 1100 の上、U-17 の 4)。
  使い方: <ModalShell :open="x" :title="tr(...)" width="w-full max-w-[26rem]" @close="x = false"> 中身 <template #footer>ボタン</template></ModalShell>
  スロット: 既定 = 中身、#title = 題を差し替え、#header = 題の横 (× の手前)、#subheader = 題の下の行、#footer = 下の帯 (いつも見える所)
  下から出る形 (sheet、2026-11-07 U-15): スマホの窓。下寄せ・上の角丸・上につまみ・幅いっぱい。題も #title・#header も無ければ見出し (題と ×) を出さない
  (閉じるのは後ろを押す・Esc・#footer のボタン)。枠の色は panelClass で差し替え (既定 .g-panel)、上に空ける高さは sheetTop (vh で枠の高さを決めると html の拡大 = zoom の分だけはみ出す、普通の窓の max-h-full と同じ訳)。Esc・後ろ・ページを止めるのは普通の窓と同じ
-->
<script lang="ts">
// 開いている窓の積み (上ほど後に開いた物)。Esc は一番上だけ
const stack: symbol[] = [];
// 後ろのページを止めている窓の数 (重なっても最後の 1 つが閉じた時に戻す)
let locks = 0;
let prevOverflow = "";
let prevHtmlOverflow = "";
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useSlots, watch } from "vue";
import Icon from "./Icon.vue";
import { tr } from "../../i18n/lang";
import { cancelTopIn } from "../../utils/use-dismiss";
import { flag } from "../../web/release-flags";

/** 幕の上の窓は後ろを押しても閉じない (×・中のボタン・Esc だけ。U-15a、要望 44c34b52、スイッチ popupNoBackdropClose) */
const NO_BACKDROP = flag("popupNoBackdropClose");

const props = withDefaults(defineProps<{
  open: boolean;
  title?: string;
  /** 枠の幅 (max-w も含めて渡す)。既定はエミュレーターの窓と同じ */
  width?: string;
  /** 中身の余白など */
  bodyClass?: string;
  /** false なら × も Esc も後ろを押しても閉じない */
  closable?: boolean;
  /** × の説明 (既定「閉じる」) */
  closeTitle?: string;
  /** 録画用の固定の目印 (POE2Tube 要望 ㊶、data-rec) */
  rec?: string;
  /** 確認の窓は他の窓の上 */
  layer?: "modal" | "confirm";
  /** スマホの形 (1280 未満、木を組む画面の外 = vo:、U-53e ④) は画面いっぱい (MOD 一覧の窓) */
  fullOnPhone?: boolean;
  /** 重ねずに、置いた場所にそのまま出す (Web の要望・バグを送るのページ。後ろを暗くせず、ページも止めない。2026-10-18) */
  inline?: boolean;
  /** 下から出る形 (スマホの窓、上の注)。width は使わず幅いっぱい */
  sheet?: boolean;
  /** 枠の見た目 (既定 g-panel)。下から出る形でシミュの枠の色にする時など */
  panelClass?: string;
  /** 下から出る形の上に空ける高さ (枠はその下いっぱいまで) */
  sheetTop?: string;
  /** 題を出さない時の読み上げの名前 (既定は題) */
  label?: string;
}>(), { title: "", width: "w-[1000px] max-w-full", bodyClass: "px-3 py-2", closable: true, closeTitle: "", layer: "modal", fullOnPhone: false, sheet: false, panelClass: "g-panel", sheetTop: "pt-[12vh]", label: "" });
const emit = defineEmits<{ close: [] }>();
const slots = useSlots();
/** 見出し (題と ×) を出すか。下から出る形で題が無ければ出さない */
const showHeader = computed(() => !props.sheet || !!props.title || !!slots.title || !!slots.header);

const id = Symbol("modal");
const panel = ref<HTMLElement | null>(null);
let prevFocus: HTMLElement | null = null;
let active = false;

function close(): void { if (props.closable) emit("close"); }

// Esc: window で先に受け (capture)、一番上の窓だけ閉じる。下の画面の Esc (持っている物を離す など) には渡さない。
// 窓の中で開いている物 (段の表・段の欄など useDismiss の物) があれば、窓は閉じずにそれを先に閉じる (エミュのページの欄と同じ、2026-10-23)
function onKey(e: KeyboardEvent): void {
  if (e.key !== "Escape" || stack[stack.length - 1] !== id) return;
  e.stopPropagation();
  e.preventDefault();
  if (cancelTopIn(panel.value)) return;
  close();
}
// 後ろを押した時だけ閉じる (中で押して外で離した時 = 文字の選択などでは閉じない)
let downOnBackdrop = false;
const onDown = (e: MouseEvent): void => { downOnBackdrop = e.target === e.currentTarget; };
// 幕の上の窓は後ろでは閉じない (U-15a)。× の無い下から出る窓 (題の無い sheet) だけは後ろでも閉じる (閉じる手を残す)
const backdropCloses = computed(() => !NO_BACKDROP || !showHeader.value);
const onBackdrop = (e: MouseEvent): void => { if (downOnBackdrop && e.target === e.currentTarget && backdropCloses.value) close(); downOnBackdrop = false; };

/**
 * 閉じた直後の少しの間は、下に出てきた物にクリックを通さない (2026-10-23 モンキー 4: スマホで × を 2 回押すと、2 回目が真下のヘッダーの「ブログ」に当たってページを出ていた)。
 * 閉じたクリックはもう document を過ぎているので止まらない。止めるのは次のクリックから
 */
function guardClicks(ms = 350): void {
  const stop = (e: Event): void => { e.stopPropagation(); e.preventDefault(); };
  document.addEventListener("click", stop, true);
  setTimeout(() => document.removeEventListener("click", stop, true), ms);
}

function activate(): void {
  if (active) return;
  active = true;
  stack.push(id);
  // Web 版は html が送りの箱 (web-page) なので html も止める。body だけだと窓の上で回したホイールで後ろが送られていた (2026-10-11 オーナー)
  if (!props.inline && locks++ === 0) { prevOverflow = document.body.style.overflow; prevHtmlOverflow = document.documentElement.style.overflow; document.body.style.overflow = "hidden"; document.documentElement.style.overflow = "hidden"; }
  window.addEventListener("keydown", onKey, true);
  prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  // 開いたら窓に (autofocus の欄があればそこ)。Esc・Tab が窓から始まる
  void nextTick(() => {
    const el = panel.value;
    if (!el) return;
    const auto = el.querySelector<HTMLElement>("[autofocus]");
    (auto ?? el).focus({ preventScroll: true });
  });
}
function deactivate(): void {
  if (!active) return;
  active = false;
  const i = stack.indexOf(id);
  if (i >= 0) stack.splice(i, 1);
  if (!props.inline && --locks === 0) { document.body.style.overflow = prevOverflow; document.documentElement.style.overflow = prevHtmlOverflow; }
  window.removeEventListener("keydown", onKey, true);
  if (!props.inline) guardClicks();
  // 閉じたら前に居た所へ (消えていたらそのまま)
  const back = prevFocus;
  prevFocus = null;
  if (back && back.isConnected) back.focus({ preventScroll: true });
}
watch(() => props.open, (v) => (v ? activate() : deactivate()), { immediate: true });
onBeforeUnmount(deactivate);
</script>

<template>
  <Teleport to="body" :disabled="inline">
    <div
      v-if="open"
      :class="inline ? 'flex justify-center' : sheet ? ['fixed inset-0 flex flex-col justify-end overscroll-contain bg-black/55', sheetTop, layer === 'confirm' ? 'z-[310]' : 'z-[300]'] : ['fixed inset-0 flex items-center justify-center overscroll-contain bg-black/65 p-4', layer === 'confirm' ? 'z-[310]' : 'z-[300]', fullOnPhone ? 'vo:items-stretch vo:p-0' : '']"
      @mousedown="onDown"
      @click="onBackdrop"
    >
      <!-- 高さは窓の内側まで (max-h-full)。88vh だと html の拡大 (zoom) の分だけ下にはみ出していた (2026-10-11 オーナー) -->
      <!-- 窓自体の輪は消す (outline-none!): 開くと窓に focus を移すので、層の外の全体の :focus の輪 (style.css) が層の中の outline-none に勝ち、
           ?page=post の名前の窓に読み込み直後から細い金の線が出ていた (12-12 v1.0.2 の本番、最終チェック長)。中の欄・ボタンの輪はそのまま -->
      <div
        ref="panel"
        tabindex="-1"
        role="dialog"
        data-overlay
        :data-rec="rec || undefined"
        aria-modal="true"
        :aria-label="title || label || undefined"
        class="flex min-w-0 flex-col text-[12px] outline-none!"
        :class="sheet ? [panelClass, 'max-h-full w-full rounded-b-none rounded-t-2xl'] : [panelClass, 'max-h-full', width, fullOnPhone ? 'vo:max-h-none vo:w-full vo:max-w-none vo:rounded-none' : '']"
      >
        <!-- 見出し: 題・× (いつも見える所に) -->
        <header v-if="showHeader" class="border-b border-white/10 px-3 py-2">
          <div class="flex items-center gap-2">
            <!-- 題と横の物 (横の物に ml-auto を付けると × の隣に寄る) -->
            <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
              <b class="g-brush text-[18px] tracking-[0.12em] text-[var(--exile-color-text-title)] [text-shadow:0_2px_0_#000]"><slot name="title">{{ title }}</slot></b>
              <slot name="header" />
            </div>
            <button v-if="closable" type="button" class="tap g-plain ml-auto grid size-9 shrink-0 place-items-center rounded text-[var(--exile-color-text-tertiary)] hover:bg-white/10" :title="closeTitle || tr('閉じる', 'Close')" :aria-label="closeTitle || tr('閉じる', 'Close')" @click="close"><Icon name="x" class="size-5" /></button>
          </div>
          <slot name="subheader" />
        </header>
        <div class="min-h-0 flex-1 overflow-auto" :class="[bodyClass, sheet ? 'overscroll-contain' : '']">
          <!-- 下から出る形のつまみ (中身と一緒に送る) -->
          <div v-if="sheet" class="mx-auto mb-2 h-1.5 w-11 rounded-full bg-white/25" aria-hidden="true" />
          <slot />
        </div>
        <!-- 決める・閉じる (下に固定) -->
        <footer v-if="slots.footer" class="flex items-center gap-2 border-t border-white/10 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <slot name="footer" />
        </footer>
      </div>
    </div>
  </Teleport>
</template>
