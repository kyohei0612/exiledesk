<!--
  TreeRecipeBar.vue — ツリーの上の帯のレシピ (2026-10-21 オーナー 10-22「ツリー形式に変えてから無くなった物を足さないと」。工程式の SimRecipeBar と同じ役):
  1 行目 = 今のレシピの名前 (押すとレシピの窓)・● 未保存、2 行目 = 保存 (開いているレシピへ上書き、無ければ新しく)・名前を変える (1 行目がその場で欄)・シェア。
  レシピの窓 = 保存したレシピから開く・共有された URL を貼る・別名で保存・レシピのページへ。一覧は state/simulator/tree-recipes.ts
  12-11 オーナー「名前クリックでレシピ表示でいいのではわざわざレシピボタンつけんでも」「下行目余ってるならそこで名前変更ボタン追加したらいいかそっちに」
  「てなるとレシピはなくなるね、名前クリックでレシピ一覧が出る話になるから　導線考えて実装で」
  (帯の「レシピ ▾」は名前の無い形 = 完成形の設定の右端・ベースが無い空の形だけに残す)
  10-27 オーナー: 「1 行で行けるはず」(名前・保存・レシピ・シェアを 1 行)「名前を付けて保存だね」(保存前は「(未保存)」、保存で名前の窓 = 既定はベースの名前と日時)
  「シェアボタンも」(短い URL をコピー・X に出す。窓の中の「URL をコピー」はシェアへ寄せた)「レシピ一覧に行かなくても削除できるように」(窓の行の ×)「(窓が) 切れる。枠内で出すように」
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { flag } from "../../../web/release-flags";
import { useDismiss } from "../../../utils/use-dismiss";
import Icon from "../../../components/ui/Icon.vue";
import { canOverwrite, currentTreeRecipe, recipeWriteFailed, removeTreeRecipe, renameTreeRecipe, saveTreeRecipe, setCurrentTreeRecipe, touchedAtTree, treeRecipes, type TreeRecipe } from "../../../state/simulator/tree-recipes";
import { feedbackPage } from "../../../state/web-page";
import { askLeave, openRecipesPage } from "../../../web/page";
import { LONG_COPIED, LONG_NO_X, LONG_SAY_MS, longUrlTooLong, copyRecipeUrl, fmtDate, seedDevRecipes, closeNewer, sharedNewer, treeShortUrl, useRecipeUrl } from "../recipe-share";
import { xIntentUrl } from "../../../services/craft-stage/share";
import { noteOpenFrom, useTree } from "./use-tree";
import { autoName, quickSave, unsaved } from "./tree-save";
import { useViewOnly } from "../../../utils/view-only";
import { recipeSummary } from "./recipe-summary";
import { track } from "../../../utils/track";
import { simAct, simOp } from "../../../web/track";
import { tr } from "../../../i18n/lang";
import { toCss } from "../../../utils/zoom";
import { withRoom } from "../../../state/simulator/tree-room";
/** (スイッチ recipeFullNotice、S-101c ②) この端末に保存できなかった時の赤い 1 行。× で閉じる (次に書けなかった時にまた出る)、次に書けたら消える */
const fullNotice = computed(() => recipeWriteFailed.value);
const closeFull = (): void => { recipeWriteFailed.value = false; };

const t = useTree();
/** opened = 別の木を開いた (ツリーの側で全体に合わせる) */
const emit = defineEmits<{ opened: [] }>();
/** menuOnly = 「レシピ ▾」だけ (名前・保存・別名で保存・URL をコピーは出さない)。完成形の設定の段のタブの右端で使う (小窓は右寄せ、10-23 オーナー) */
/** flat = 保存・レシピ ▾ を絵 + 短い名前の平たいボタンにする時のボタンの class (スマホの上の帯、PC の操作の列 0b131904 と同じ形。10-26 夜オーナー「上の帯が太い」) */
/** view = スマホの見るだけの 1 画面 (view F4): 名前は読むだけ、保存・別名で保存は出さない。開く・シェア・URL を貼る・消すは残す */
const props = defineProps<{ menuOnly?: boolean; flat?: string; view?: boolean }>();
/** PC の右の列 (248px) で 1 行に入る平たい小さなボタン (操作の列 TreeTopTools と同じ形) */
const SMALL = "g-plain inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-white/15 bg-white/[0.04] px-1.5 text-[12px] text-sim-body hover:bg-white/10 hover:text-white aria-expanded:border-amber-400/60 aria-expanded:text-amber-100";
const btn = computed(() => props.flat ?? SMALL);
/** 小窓の置き場 (完成形の設定の右端は右寄せ 340px、スマホの上の帯は左寄せ 340px、PC の列は帯の幅いっぱい = 列の中) */
/**
 * (view A12c) 小窓の縦の置き場と最大の高さ (開く時に測る)。PC の右の列は overflow-hidden なので、列 (無ければ画面) の下までの空きと上までの空きを比べ、
 * 広い方へ開いてその空きまで (中は送る)。レシピが 8 つあると窓が 1254px になり、列の下で切れた (10-27 オーナー「切れる。枠内で出すように」)
 */
const popV = ref<{ up: boolean; max: number }>({ up: false, max: 9999 });
/** 窓を上へ開くのに要る上の空き (CSS px)。窓の題・一覧 1 行・URL の欄・下のボタンが入る高さ */
const POP_MIN = 200;
/** 帯を入れて縦に送れる一番近い入れ物 (右の列の送り)。無ければ null */
function scroller(el: HTMLElement | null | undefined): HTMLElement | null {
  for (let p = el?.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
}
function placePop(again = false): void {
  // スマホの帯では外枠が display: contents (大きさが 0) なので、押した「レシピ ▾」のボタンで測る (外枠で測ると空きが画面いっぱいになり、窓が画面の下へはみ出した、11-08)
  const r0 = root.value?.getBoundingClientRect(), menu = root.value?.querySelector("[data-tree-recipe-menu]")?.getBoundingClientRect();
  const r = r0 && (r0.width || r0.height) ? r0 : menu;
  if (!r) return;
  const box = root.value?.closest("[data-tree-side]")?.getBoundingClientRect();
  const bottom = Math.min(box?.bottom ?? innerHeight, innerHeight), top = Math.max(box?.top ?? 0, 0);
  // 測った空きは実ピクセル、窓の max-height は拡大前の CSS ピクセル (html の zoom、utils/zoom)。割らずに使うと zoom が 1 より大きい幅で窓が空きより高くなり、
  // 列 (overflow-hidden) の上で切れて一番上のレシピが上の帯に隠れた (11-08 オーナー「上枠下枠しっかり設定してないからだろうな」)
  const below = toCss(bottom - r.bottom - 8), above = toCss(r.top - top - 8);
  // 上も下も狭い時 (844 横 = 1280x592 で列を下まで送った) は、列を送って帯を列の下の端へ寄せてから測り直す。窓を 160 の高さで上へ開くと、
  // 題と一覧の 1 行目が列の上の端で切れた (12-11 デザイン部長。右の列は貼り付けをやめ、帯は札と一緒に列の 1 つの送りで動く)
  if (!again && above < POP_MIN && below < POP_MIN) {
    const sc = scroller(root.value), d = bottom - 8 - r.bottom;
    if (sc && d > 1 && sc.scrollTop > 0) { sc.scrollTop -= d; placePop(true); return; }
  }
  // 向きはそろえる (12-11 オーナー・デザイン部長: 1280・1440 は上、1920 は下とまちまちだった)。いつも上へ開き (開いている間は完成形の札に重なる)、
  // 上が狭く下の方が広い時だけ下へ。高さは空きまで (空きより高い下限を付けると列の端で切れる)
  popV.value = above >= POP_MIN || above >= below ? { up: true, max: Math.max(0, above) } : { up: false, max: Math.max(0, below) };
  // 窓は外の枠の端から出るので、ボタンで測った空きとずれる (スマホの帯で 21px 画面の下へ出た)。出した後に窓の実際の端から測り直す
  void nextTick(() => {
    const el = root.value?.querySelector<HTMLElement>("[data-tree-recipe-pop], [data-tree-recipe-save-pop], [data-tree-recipe-share-pop]");
    if (!el) return;
    const p = el.getBoundingClientRect(), room = toCss(popV.value.up ? p.bottom - top - 8 : bottom - p.top - 8);
    if (room < popV.value.max) popV.value = { ...popV.value, max: Math.max(0, room) };
  });
}
const popPlace = computed(() => `${props.menuOnly ? "right-0 w-[340px] max-w-[calc(100vw-2rem)]" : props.flat || bare.value ? "left-0 w-[340px] max-w-[calc(100vw-2rem)]" : "inset-x-0 min-w-0"} ${popV.value.up ? "bottom-full mb-1" : "top-full mt-1"}`);
/** 開いている木に保存の手が要らない時 (ベースが無い空の形・完成形の設定の右端) */
const bare = computed(() => t.needBase.value || !!props.menuOnly);
/** 一覧の 1 行の要約 (ベースの絵・狙い・印) */
const sum = (r: { tree: Parameters<typeof recipeSummary>[0] }) => recipeSummary(r.tree);
/** 作りかけ (保存していない狙いか手がある、tree-save の unsaved) */
const dirty = computed(() => !props.view && unsaved(t.doc.value));
const defaultName = (): string => autoName(t.doc.value);
/** 保存した印 (名前の横の ● の所に「✓ 保存しました」。次に木を変える・別のレシピを開くまで残す = 消える知らせにしない、11-08 オーナー「保存しましたは必要だね　保存されたか分からん」) */
const savedNow = ref(false);
watch(dirty, (d) => { if (d) savedNow.value = false; });
watch(() => currentTreeRecipe.value?.id, () => { savedNow.value = false; });

const note = ref("");
let noteT = 0;
function say(text: string, ms = 3_000): void { note.value = text; clearTimeout(noteT); noteT = window.setTimeout(() => { note.value = ""; }, ms); }

// 名前を変える = 帯の 2 行目の「名前を変える」で、1 行目の名前がその場で欄になる (保存したレシピの名前も変わる。保存していない木は名前を付けて保存)。
// 12-11 オーナー「下行目余ってるならそこで名前変更ボタン追加したらいいかそっちに」。名前を変えている間は窓を閉じ、窓を開くと名前の書き換えはやめる (取り合わない)
const renaming = ref(false);
const nameInput = ref<HTMLInputElement | null>(null);
/** (view A12b) 1 行目の名前をその場で欄にする */
function startRename(): void { pop.value = false; naming.value = false; share.value = false; askDel.value = null; renaming.value = true; void nextTick(() => nameInput.value?.select()); }
/** 2 行目のボタン: 名前を変えていない時は「名前を変える」、変えている時は「決める」 */
function onRenameBtn(): void { if (renaming.value) endRename(nameInput.value?.value ?? ""); else startRename(); }
/** 決めるのは Enter と「決める」だけ。外を押す・Esc は書き換える前に戻す (U-20) */
function endRename(v: string): void {
  if (!renaming.value) return;
  renaming.value = false;
  if (!v.trim()) return;
  if (currentTreeRecipe.value) renameTreeRecipe(currentTreeRecipe.value.id, v);
  else { const d = t.doc.value; withRoom(() => { saveTreeRecipe(v, d); track("tree-recipe:save"); void nextTick(() => { savedNow.value = true; }); }); } // 15 個ある時は 1 つ消してから (S-101b ①)。✓ は保存のボタンと同じ (recipe D9)
}
/**
 * (recipe A8) 保存: 開いているレシピがあれば上書き (名前は聞かない)。まだ名前が無ければ名前の窓 (欄には最初からベースの名前と日時、そのまま「保存」でその名前。
 * 10-27 オーナー「名前を付けて保存だね。基本何も決めずにだったらベースの名前で保存される感じで」)。離れる時の「保存して進む」は今まで通り聞かない (tree-save の quickSave)
 */
const naming = ref(false);
const saveName = ref("");
const saveInput = ref<HTMLInputElement | null>(null);
function save(): void {
  renaming.value = false; // 名前の書き換えの途中で保存を押した = 書き換えはやめて今の名前で保存
  // 開いているレシピが無い・別のタブが書き換えた (S-100b ②、スイッチ recipeFrozen) 時は名前の窓 (別名で保存)
  if (!currentTreeRecipe.value || !canOverwrite(currentTreeRecipe.value.id)) { saveName.value = defaultName(); naming.value = true; pop.value = false; share.value = false; void nextTick(() => saveInput.value?.select()); return; }
  simAct("save");
  quickSave();
  savedNow.value = true;
}
/** 名前の窓の「保存」 */
function saveNamed(): void {
  const v = saveName.value.trim() || defaultName();
  naming.value = false;
  simAct("save");
  const d = t.doc.value;
  withRoom(() => { saveTreeRecipe(v, d); track("tree-recipe:save"); void nextTick(() => { savedNow.value = true; }); }); // 15 個ある時は 1 つ消してから (S-101b ①)
}
/** 名前の押し口 = レシピの窓を開け閉めする (前の「レシピ ▾」の役。12-11 オーナー) */
function togglePop(): void { if (pop.value) closeAll(); else { renaming.value = false; pop.value = true; naming.value = false; share.value = false; } }
function saveAs(): void {
  simAct("save");
  const name = currentTreeRecipe.value ? `${currentTreeRecipe.value.name}${tr(" のコピー", " (copy)")}` : defaultName(), d = t.doc.value;
  pop.value = false;
  withRoom(() => { saveTreeRecipe(name, d); track("tree-recipe:save-as"); startRename(); }); // 15 個ある時は 1 つ消してから (S-101b ①)。保存の後は帯の名前がその場で欄になる
}
/**
 * (S-101b ③、スイッチ shareSaveAsk) 一度も保存していない木のシェアは、先に「保存して共有しますか？」。保存した後に変えた木は聞かない。
 * 保存して共有 = 名前は自動 (15 個なら 1 つ消してから) → シェアの小窓のボタンへ。保存せずに共有 = 今どおり
 */
const askShare = ref(false);
function openShare(): void {
  share.value = !share.value; pop.value = false; naming.value = false; renaming.value = false;
  askShare.value = share.value && !currentTreeRecipe.value && !props.view;
}
function saveThenShare(): void {
  simAct("save");
  const name = defaultName(), d = t.doc.value;
  share.value = false; askShare.value = false;
  // ✓ は次の描き替えの後に立てる (保存で開いているレシピが替わると上の watch が消すので、その後。前はここで立てても消えて出なかった、recipe D9)
  withRoom(() => { saveTreeRecipe(name, d); track("tree-recipe:save-share"); share.value = true; void nextTick(() => { savedNow.value = true; }); });
}

// 「レシピ ▾」の窓
const pop = ref(false);
const root = ref<HTMLElement | null>(null);
const recent = computed(() => [...treeRecipes.value].sort((a, b) => touchedAtTree(b) - touchedAtTree(a)).slice(0, 8));
/** レシピを開く。今の木が作りかけなら 3 択 (保存して進む = 今の木を保存してから開く。10-26 オーナー「レシピを開いて今の木を替える」も) */
function open(r: TreeRecipe): void {
  const go = (): void => { simOp("open-recipe"); noteOpenFrom(currentTreeRecipe.value?.id ?? null); setCurrentTreeRecipe(r.id); t.open(r.tree, true); pop.value = false; emit("opened"); track("tree-recipe:open"); };
  if (t.focusRecipeTab(r.id)) { pop.value = false; emit("opened"); return; } // ほかのタブで開いていればそのタブへ (start A3 ②)
  if (dirty.value && currentTreeRecipe.value?.id !== r.id) { pop.value = false; askLeave(go, () => void quickSave()); }
  else go();
}
const { url, urlNote, openUrl, onPaste } = useRecipeUrl({
  notUrl: ["レシピの URL ではありません", "Not a recipe URL"],
  unreadable: ["このレシピは読めませんでした", "Couldn't read this recipe"],
  onOpened: () => { pop.value = false; emit("opened"); },
});
async function copyUrl(): Promise<void> {
  const name = currentTreeRecipe.value?.name ?? defaultName();
  const { ok, tooLong } = await copyRecipeUrl({ name, tree: t.doc.value }); // 短い URL (だめなら長い URL、10-26 夜オーナー OK)
  track("tree-recipe:url");
  pop.value = false; share.value = false;
  // 出来た事の知らせは出さない (11-07 オーナー「こういう通知いらない」)。できなかった時と、貼れない長さの長い URL になった時だけ (recipe B4)
  if (!ok) say(tr("コピーできませんでした", "Couldn't copy"));
  else if (tooLong) say(LONG_COPIED(), LONG_SAY_MS);
}
/** レシピの行の × を押した行 (その行の中で「消しますか?」、別の画面へ行かない) */
const askDel = ref<string | null>(null);
function del(r: TreeRecipe): void {
  removeTreeRecipe(r.id); // 開いている木の行なら、木はそのままで (未保存) に戻る (removeTreeRecipe が今のレシピを外す)
  track("tree-recipe:delete");
  askDel.value = null;
}
/** シェアの小窓 (短い URL をコピー・X に出す) */
const share = ref(false);
async function shareX(): Promise<void> {
  // await の後に開くとブラウザに止められるので、押した時に開いてから行き先を入れる (スパムシミュの X シェアと同じ intent、share.ts の xIntentUrl)
  const w = window.open("", "_blank");
  const name = currentTreeRecipe.value?.name ?? defaultName();
  const url = await treeShortUrl({ name, tree: t.doc.value });
  track("tree-recipe:x");
  share.value = false;
  // 短い URL を作れず長い URL が X に乗らない長さの時は X を開かず 1 行 (recipe B4)
  if (longUrlTooLong(url)) { w?.close(); say(LONG_NO_X(), LONG_SAY_MS); return; }
  const to = xIntentUrl(url, tr(`ExileDesk のシミュレーターで組んだクラフトの道「${name}」\n#PoE2 #パスオブエグザイル2 #PathofExile2 #PoE2クラフト #ExileDesk`, `My craft route on ExileDesk Simulator: "${name}"\n#PoE2 #PathofExile2 #PoE2Crafting #ExileDesk`));
  if (w) w.location.href = to; else window.open(to, "_blank");
}
/** 小窓 (レシピ・名前・シェア) を全部閉じる */
function closeAll(): void {
  // 名前を書き換えている間に外を押した = 書き換える前に戻す (U-20)
  renaming.value = false; pop.value = false; naming.value = false; share.value = false; askDel.value = null;
}
// 小窓の外を押す・Esc で全部閉じる = 共通の useDismiss (U-21: Esc は一番後に開いた 1 つだけ。前は window の捕まえる段で先に取り、後から開いた窓より先に効いていた)。
// 押した物にはそのまま届ける (swallow: false、前と同じ)
useDismiss(() => pop.value || naming.value || share.value || renaming.value, [root], closeAll, { swallow: false });
/**
 * Ctrl+S (Mac は Cmd+S) = 保存 (ブラウザの「ページを保存」は止める。文字の欄に入力中でも効く)。PC のツリーの帯だけ (スマホ・完成形の設定の右端の「レシピ ▾」だけの帯では効かない)。
 * 10-26 オーナー「コントロールSだっけホットキー保存させよう」
 */
const phone = useViewOnly();
function onKey(e: KeyboardEvent): void {
  if (feedbackPage.value) return; // 要望のページの間は木が隠れているだけ (U-05c)
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "s" && !bare.value && !phone.value && !props.view && !t.goalInline.value && !t.goalPage.value) { e.preventDefault(); save(); }
}
// 小窓を開いた時に向きと高さを測る (placePop)
watch([pop, naming, share], ([a, b, c]) => { if (a || b || c) placePop(); });
onMounted(() => { window.addEventListener("keydown", onKey, true); void seedDevRecipes(); });
onBeforeUnmount(() => { window.removeEventListener("keydown", onKey, true); clearTimeout(noteT); });
</script>

<template>
  <span ref="root" data-tree-recipe-bar class="relative flex min-w-0 flex-wrap items-center gap-1.5">
    <!-- 名前を変えている間は名前の所がその場で欄 (2 行目の「名前を変える」から。Enter・「決める」で決める、Esc・外で前の名前のまま = U-20) -->
    <input v-if="renaming && !bare && !view" ref="nameInput" data-tree-recipe-name-input :value="currentTreeRecipe?.name ?? defaultName()" type="text" spellcheck="false" autocomplete="off" :aria-label="tr('レシピの名前', 'Recipe name')" class="h-8 min-w-0 flex-1 basis-full rounded border border-amber-400/60 bg-black/50 px-2 text-center text-[13px] font-bold outline-none" @keydown.enter.prevent="endRename(($event.target as HTMLInputElement).value)" @keydown.esc.stop="renaming = false" />
    <!-- (view A12) 名前 (保存前は「(未保存)」)。押すとレシピの窓 = 保存したレシピから開く・URL を貼る・別名で保存・一覧へ (12-11 オーナー「名前クリックでレシピ表示」「導線考えて」)。
         押せると分かるように左に本の絵・右に ▾・title に「レシピを開く・切り替える」と名前の全部。指の端末は縦に押せる所を広げる (tap-y、U-55) -->
    <b v-else-if="view" data-tree-recipe-name class="flex h-10 min-w-0 flex-1 items-center break-words px-1 text-[13px] text-amber-200">{{ currentTreeRecipe?.name ?? defaultName() }}</b>
    <button v-else-if="!bare" type="button" data-tree-recipe-name class="tap-y flex min-w-0 cursor-pointer items-center gap-1.5 rounded px-1 text-left text-[13px] hover:bg-white/[0.06]" :class="flat ? 'h-10 max-w-[240px] max-[359px]:max-w-none max-[359px]:basis-full max-[359px]:justify-center' : 'min-h-8'" aria-haspopup="dialog" :aria-expanded="pop" :title="`${currentTreeRecipe?.name ?? tr('(未保存)', '(Unsaved)')}\n${tr('押すとレシピを開く・切り替える', 'Click to open or switch recipes')}`" @click="togglePop">
      <Icon name="book" data-tree-recipe-name-icon class="size-3.5 shrink-0 opacity-70" />
      <b class="min-w-0 break-words" :class="currentTreeRecipe ? '' : 'font-normal opacity-70'">{{ currentTreeRecipe?.name ?? tr("(未保存)", "(Unsaved)") }}</b>
      <span data-tree-recipe-name-caret class="shrink-0 text-[11px] opacity-70" aria-hidden="true">▾</span>
      <span v-if="dirty" data-tree-recipe-dirty class="size-2 shrink-0 rounded-full bg-amber-400" :title="tr('保存していない変更がある', 'Unsaved changes')" />
      <span v-else-if="savedNow && !fullNotice" data-tree-recipe-saved class="shrink-0 whitespace-nowrap text-[12px] font-bold text-emerald-300">✓ {{ tr("保存しました", "Saved") }}</span>
    </button>
    <!-- 保存・名前を変える・シェア (名前の無い所はレシピ ▾。スマホは差し込みのメモ・白紙も) を 1 組にして一緒に折り返す (名前が長い・幅が狭い時は名前だけ 1 行目)。PC の列は平たい小さなボタン (SMALL) で 248px に 1 行 -->
    <span class="flex max-w-full shrink-0 flex-wrap items-center justify-center gap-1">
      <button v-if="!bare && !view" type="button" data-tree-recipe-save :class="btn" :aria-expanded="naming" :title="currentTreeRecipe ? tr('開いているレシピに上書き保存 (Ctrl+S)', 'Save to the open recipe (Ctrl+S)') : tr('名前を付けて保存 (Ctrl+S)', 'Save with a name (Ctrl+S)')" @click="save"><Icon v-if="flat" name="save" class="size-4" />{{ tr("保存", "Save") }}</button>
      <!-- 名前を変える (12-11 オーナー「下行目余ってるならそこで名前変更ボタン」)。押すと 1 行目の名前がその場で欄、その間はこのボタンが「決める」 -->
      <button v-if="!bare && !view" type="button" data-tree-recipe-rename :class="[btn, 'tap-y']" :aria-pressed="renaming" :title="renaming ? tr('この名前にする (Enter)', 'Use this name (Enter)') : tr('レシピの名前を変える', 'Rename this recipe')" @click="onRenameBtn"><Icon v-if="flat" name="pencil" class="size-4" />{{ renaming ? tr("決める", "OK") : tr("名前を変える", "Rename") }}</button>
      <button v-if="bare || view" type="button" data-tree-recipe-menu :class="menuOnly ? 'g-btn sm inline-flex shrink-0 items-center gap-1' : btn" :aria-expanded="pop" @click="pop = !pop; naming = false; share = false"><Icon v-if="flat" name="book" class="size-4" />{{ tr("レシピ", "Recipes") }} ▾</button>
      <button v-if="!bare" type="button" data-tree-recipe-share :class="btn" :aria-expanded="share" :title="tr('このツリーを人に見せる (短い URL をコピー・X に出す)', 'Share this tree (copy a short URL or post to X)')" @click="openShare"><Icon v-if="flat" name="share" class="size-4" />{{ tr("シェア", "Share") }}</button>
      <slot name="after" />
    </span>
    <!-- 開いたレシピにこの版に無い手 (本番で開くとそこから先を組めない。× で閉じる、S-103b) -->
    <span v-if="!bare && sharedNewer.length" data-tree-recipe-newer class="flex min-w-0 max-w-full items-start gap-1 break-words rounded bg-rose-950/90 px-2 py-0.5 text-[12px] text-rose-100">{{ tr(`このレシピにはまだこの版に無い手 (${sharedNewer.join("・")}) があり、そこから先は組めない (次の版で開ける)`, `This recipe uses a craft this version doesn't have yet (${sharedNewer.join(", ")}); the tree stops there (opens in a later version)`) }}<button type="button" data-tree-recipe-newer-close class="shrink-0 px-1 opacity-80 hover:opacity-100" :aria-label="tr('閉じる', 'Close')" @click="closeNewer">×</button></span>
    <span v-if="!menuOnly && fullNotice" data-tree-recipe-full class="flex min-w-0 max-w-full items-start gap-1 break-words rounded bg-rose-950/90 px-2 py-0.5 text-[12px] text-rose-100">⚠ {{ tr("この端末に保存できませんでした (ブラウザーの保存の枠が一杯です)。今のレシピは開いている間だけ残ります。閉じる前に「シェア」で URL をコピーしてください。", "Couldn't save on this device (the browser's storage is full). This recipe only lasts while the page is open. Before closing, use Share to copy its URL.") }}<button type="button" data-tree-recipe-full-close class="shrink-0 px-1 opacity-80 hover:opacity-100" :aria-label="tr('閉じる', 'Close')" @click="closeFull">×</button></span>
    <!-- 開いた時に外した前の版の決め (今の木に札の箱が無い物、recipe E10。× で閉じる) -->
    <span v-if="!bare && t.doc.value.droppedOld && !flag('treeRoom')" data-tree-recipe-dropped class="flex min-w-0 max-w-full items-start gap-1 break-words rounded bg-amber-950/90 px-2 py-0.5 text-[12px] text-amber-100">{{ tr(`前の版の決め ${t.doc.value.droppedOld} つは今のツリーに無いので外した`, `Removed ${t.doc.value.droppedOld} decision(s) from an older version that this tree no longer has`) }}<button type="button" data-tree-recipe-dropped-close class="shrink-0 px-1 opacity-80 hover:opacity-100" :aria-label="tr('閉じる', 'Close')" @click="t.edit((d) => { delete d.droppedOld; })">×</button></span>
    <span v-if="note" data-tree-recipe-note class="pointer-events-none min-w-0 max-w-full break-words rounded bg-emerald-900/90 px-2 py-0.5 text-[12px] text-emerald-100">{{ note }}</span>

    <!-- 小窓の置き場: PC の列では帯の幅 (列の 248px) に収める、スマホの上の帯・完成形の設定の右端は前の幅 (10-27 オーナー「切れる。枠内で出すように」) -->
    <!-- 名前を付けて保存 (欄には最初からベースの名前と日時、そのまま保存でその名前) -->
    <div v-if="naming" data-tree-recipe-save-pop :class="popPlace" :style="{ maxHeight: `${popV.max}px` }" class="absolute z-40 flex flex-col gap-1.5 overflow-y-auto rounded-lg border border-[var(--exile-color-border-brass)]/60 bg-[#14110d] p-2 text-[12px] shadow-[0_8px_24px_rgba(0,0,0,0.7)]">
      <p class="opacity-70">{{ tr("名前を付けて保存", "Save with a name") }}</p>
      <input ref="saveInput" v-model="saveName" data-tree-recipe-save-name type="text" spellcheck="false" autocomplete="off" class="h-8 min-w-0 rounded border border-amber-400/60 bg-black/50 px-2 text-[13px] outline-none" @keydown.enter.prevent="saveNamed" @keydown.esc.stop="naming = false" />
      <span class="flex justify-end gap-1.5">
        <button type="button" data-tree-recipe-save-cancel :class="SMALL" @click="naming = false">{{ tr("やめる", "Cancel") }}</button>
        <button type="button" data-tree-recipe-save-ok class="g-btn sm" @click="saveNamed">{{ tr("保存", "Save") }}</button>
      </span>
    </div>
    <!-- シェア: 短い URL をコピー・X に出す (窓の中の「URL をコピー」はここへ寄せた) -->
    <div v-if="share" data-tree-recipe-share-pop :class="popPlace" :style="{ maxHeight: `${popV.max}px` }" class="absolute z-40 flex flex-col gap-1.5 overflow-y-auto rounded-lg border border-[var(--exile-color-border-brass)]/60 bg-[#14110d] p-2 text-[12px] shadow-[0_8px_24px_rgba(0,0,0,0.7)]">
      <template v-if="askShare">
        <p data-tree-share-ask class="break-words text-[13px]">{{ tr("保存して共有しますか？", "Save before sharing?") }}</p>
        <span class="flex flex-wrap justify-end gap-1.5">
          <button type="button" data-tree-share-nosave :class="SMALL" @click="askShare = false">{{ tr("保存せずに共有", "Share without saving") }}</button>
          <button type="button" data-tree-share-save class="g-btn sm" @click="saveThenShare">{{ tr("保存して共有", "Save and share") }}</button>
        </span>
      </template>
      <p v-if="!askShare" class="opacity-70">{{ tr("開いた人はこのツリーで始まる", "Whoever opens it starts with this tree") }}</p>
      <span v-if="!askShare" class="flex flex-wrap gap-1.5">
        <button type="button" data-tree-recipe-copy-url class="g-btn sm inline-flex items-center gap-1" @click="copyUrl"><Icon name="link" class="size-3.5" />{{ tr("URL をコピー", "Copy URL") }}</button>
        <button type="button" data-tree-recipe-x class="g-btn sm" @click="shareX">{{ tr("X に出す", "Post to X") }}</button>
      </span>
    </div>
    <!-- 窓は 3 段: 題 (止まる)・レシピの一覧 (ここだけ送る)・URL と下のボタン (止まる)。前は窓ごと送り、題と下の欄が流れて上下の枠が無く見えた (11-08 オーナー) -->
    <div v-if="pop" data-tree-recipe-pop :class="popPlace" :style="{ maxHeight: `${popV.max}px` }" class="absolute z-40 flex flex-col gap-1.5 overflow-hidden rounded-lg border border-[var(--exile-color-border-brass)]/60 bg-[#14110d] p-2 text-[12px] shadow-[0_8px_24px_rgba(0,0,0,0.7)]">
      <p class="shrink-0 border-b border-white/10 pb-1.5 opacity-60">{{ tr("保存したレシピから開く", "Open a saved recipe") }}</p>
      <div data-tree-recipe-list-scroll class="-mx-1 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain px-1">
      <p v-if="!recent.length" class="py-1 opacity-50">{{ tr("まだありません", "None yet") }}</p>
      <!-- 1 行 = ベースの絵 (空の木は空の印)・名前・ベース · 狙いの数と主な狙い · ✦ の数・日時 (10-23 オーナー「視覚的に管理しやすく」、要約は recipe-summary.ts)。右の × で消す (その行の中で確かめる) -->
      <div v-for="r in recent" :key="r.id" data-tree-recipe-row class="flex min-w-0 flex-wrap items-center gap-1 rounded hover:bg-white/[0.06]">
        <template v-if="askDel === r.id">
          <span class="min-w-0 basis-full break-words px-1.5 pt-2 text-rose-100">{{ tr(`「${r.name}」を消しますか?`, `Delete "${r.name}"?`) }}</span>
          <button type="button" data-tree-recipe-del-ok class="g-btn-red mb-1.5 ml-auto min-h-8 shrink-0 px-2 text-[12px]" @click="del(r)">{{ tr("消す", "Delete") }}</button>
          <button type="button" data-tree-recipe-del-cancel class="mb-1.5 mr-1" :class="SMALL" @click="askDel = null">{{ tr("やめる", "Cancel") }}</button>
        </template>
        <template v-else>
          <button type="button" data-tree-recipe-open class="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-1.5 py-1 text-left" @click="open(r)">
            <img v-if="sum(r).art" :src="sum(r).art!" alt="" class="size-9 shrink-0 object-contain" draggable="false" />
            <span v-else data-tree-recipe-empty class="flex size-9 shrink-0 items-center justify-center rounded bg-white/[0.06] text-[10px] opacity-60">{{ sum(r).empty ? tr("空", "Empty") : "" }}</span>
            <span class="flex min-w-0 flex-1 flex-col">
              <span class="break-words" :class="r.id === currentTreeRecipe?.id ? 'font-bold text-amber-200' : ''">{{ r.name }}</span>
              <span data-tree-recipe-sum class="break-words text-[11px] opacity-70">{{ sum(r).empty ? tr("ベースなし", "No base") : [sum(r).base, sum(r).aims ? tr(`狙い ${sum(r).aims}`, `${sum(r).aims} target(s)`) : "", sum(r).first].filter(Boolean).join(" · ") }}</span>
              <span class="flex gap-2 text-[11px]"><span v-if="sum(r).marks" class="text-mod-fractured">✦ {{ sum(r).marks }}</span><span class="tabular-nums opacity-50">{{ fmtDate(touchedAtTree(r)) }}</span></span>
            </span>
          </button>
          <button type="button" data-tree-recipe-del class="flex size-8 shrink-0 items-center justify-center rounded text-white/40 hover:bg-rose-900/40 hover:text-rose-200" :title="tr('このレシピを消す', 'Delete this recipe')" @click="askDel = r.id"><Icon name="x" class="size-3.5" /></button>
        </template>
      </div>
      </div>
      <span class="flex shrink-0 items-center gap-1.5 border-t border-white/10 pt-1.5">
        <input v-model="url" data-tree-recipe-url type="text" inputmode="url" spellcheck="false" autocomplete="off" class="h-8 min-w-0 flex-1 rounded border border-white/15 bg-black/40 px-2 outline-none placeholder:opacity-45 focus:border-amber-400/60" :placeholder="tr('共有されたレシピの URL を貼る', 'Paste a shared recipe URL')" @paste="onPaste" @keydown.enter.prevent="openUrl" />
        <button type="button" class="g-btn sm" :disabled="!url.trim()" @click="openUrl">{{ tr("開く", "Open") }}</button>
      </span>
      <p v-if="urlNote" class="shrink-0 text-amber-200">{{ urlNote }}</p>
      <div class="flex shrink-0 flex-wrap gap-1.5">
        <button v-if="!bare && !view" type="button" data-tree-recipe-save-as class="g-btn sm" @click="saveAs">{{ tr("別名で保存", "Save as") }}</button>
        <button type="button" data-tree-recipe-list class="g-btn sm ml-auto" @click="pop = false; openRecipesPage()">{{ tr("レシピの一覧へ", "All recipes") }}</button>
      </div>
    </div>
  </span>
</template>
