<!--
  StageRecipesPage.vue — レシピのページ (?page=recipes)。2026-10-21 オーナー 10-22「ツリー形式に変えてから無くなった物を足さないと」で、
  中身をクラフトの道 (ツリー) のレシピに替えた (前は工程ページ式のシミュレーターのレシピ、2026-10-21「しっかり作りこんでくれ」の作り)。

  保存した木を 1 枚ずつ: 開く・今の木で上書き・名前を変える・複製・URL をコピー・消す (2 回押し、消した後「元に戻す」)。
  上に 探す・並べ替え・今の木を新しく保存・URL を貼って開く (共有・管理は URL だけ、ファイルは作らない、オーナー 10-22)。一覧は state/simulator/tree-recipes.ts
  (ツリーの上の帯 TreeRecipeBar と同じ物)。前の工程式のレシピは 10-25 に消した (読み込んだ時にブラウザからも消す、tree-recipes.ts)。
  広告の決まりどおりページを移る形 ([[ads-page-model]])。両脇の縦長の枠は WebApp.vue
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { useDismiss } from "../../utils/use-dismiss";
import Icon from "../../components/ui/Icon.vue";
import { useViewOnly } from "../../utils/view-only";
import { quickSave, unsaved } from "./tree/tree-save";
import { useSimTabFresh } from "./tree/use-sim-tab-fresh";
import { currentTreeRecipe, currentTreeRecipeId, duplicateTreeRecipe, exportTreeRecipes, importTreeRecipes, overwriteTreeRecipe, removeTreeRecipe, renameTreeRecipe, restoreTreeRecipe, saveTreeRecipe, setCurrentTreeRecipe, touchedAtTree, treeRecipes, type TreeRecipe } from "../../state/simulator/tree-recipes";
import { askLeave, openTreePage, setLeaveGuard } from "../../web/page";
import { treePage } from "../../state/web-page";
import { LONG_COPIED, LONG_SAY_MS, copyRecipeUrl, fmtDate, seedDevRecipes, useRecipeUrl } from "./recipe-share";
import { noteOpenFrom, useTree } from "./tree/use-tree";
import { recipeSummary } from "./tree/recipe-summary";
import { useArmed, ARMED_CLASS } from "../../utils/use-armed";
import { track } from "../../utils/track";
import { simAct, simOp } from "../../web/track";
import { jaTypeName } from "../../services/trade2/localize";
import { tr } from "../../i18n/lang";
import { withRoom } from "../../state/simulator/tree-room";
import TreeRoomModal from "./tree/TreeRoomModal.vue";
import WebFooter from "../../web/WebFooter.vue";
import { flag, type Flag } from "../../web/release-flags";

const t = useTree();
/** シミュの見るだけの幅 (view F4): できるのは 開く・URL をコピー・URL を貼って開く・消すだけ */
const viewWidth = useViewOnly();
const view = computed(() => viewWidth.value);
const baseName = (r: TreeRecipe): string => tr(jaTypeName(r.tree.base), r.tree.base);
/** 1 枚の要約 (ベースの絵・完成の狙い・印・空の木か。帯の小窓と同じ) */
const sumOf = (r: TreeRecipe) => recipeSummary(r.tree);
const countOf = (r: TreeRecipe): { boxes: number; done: number } => {
  // 保存の形 v1 (打ち方だけ) は箱を持たないので、決めた箱の数を数える
  const bs = r.tree.picks ? r.tree.picks : Object.values(r.tree.boxes);
  return { boxes: bs.length, done: bs.filter((b) => b.done).length };
};
/** 今の木に、開いているレシピに無い変更があるか (開いていない時は箱が始まりだけでなければ) */
/** 作りかけ (保存していない狙いか手がある、tree-save の unsaved) */
const dirty = computed(() => !view.value && unsaved(t.doc.value));

// 探す・並べ替え (並べ替えは覚える)
const SORT_KEY = "exiledesk.recipes.sort";
type Sort = "new" | "name";
const query = ref("");
const sort = ref<Sort>((() => { try { return localStorage.getItem(SORT_KEY) === "name" ? "name" : "new"; } catch { return "new"; } })());
function setSort(v: Sort): void { sort.value = v; try { localStorage.setItem(SORT_KEY, v); } catch { /* 無くてよい */ } }
const shown = computed(() => {
  const q = query.value.trim().toLowerCase();
  const list = treeRecipes.value.filter((r) => !q || r.name.toLowerCase().includes(q) || baseName(r).toLowerCase().includes(q));
  return [...list].sort(sort.value === "name" ? (a, b) => a.name.localeCompare(b.name, "ja") : (a, b) => touchedAtTree(b) - touchedAtTree(a));
});

const note = ref<{ text: string; undo?: () => void } | null>(null);
let noteT = 0;
function say(text: string, undo?: () => void, ms = undo ? 10_000 : 3_000): void { note.value = { text, undo }; clearTimeout(noteT); noteT = window.setTimeout(() => { note.value = null; }, ms); }
const arm = useArmed();

/** レシピを開く。今の木が作りかけなら 3 択 (保存して進む = 今の木を保存してから開く、10-26 オーナー) */
function open(r: TreeRecipe): void {
  if (t.focusRecipeTab(r.id)) { openTreePage(); return; } // ほかのタブで開いていればそのタブへ (start A3 ②)
  if (dirty.value && currentTreeRecipeId.value !== r.id) { askLeave(() => openNow(r), () => void quickSave()); return; }
  openNow(r);
}
function openNow(r: TreeRecipe): void {
  simOp("open-recipe");
  track("tree-recipe:open");
  noteOpenFrom(currentTreeRecipeId.value); // 開いた直後の 1 つ戻すで今のレシピも戻す (run F8)
  setCurrentTreeRecipe(r.id);
  t.open(r.tree, true);
  openTreePage();
}
function overwrite(r: TreeRecipe): void {
  if (!arm.arm(`over:${r.id}`)) return;
  overwriteTreeRecipe(r.id, t.doc.value);
  setCurrentTreeRecipe(r.id);
  track("tree-recipe:overwrite");
}
function saveNow(): void {
  simAct("save");
  const d = t.doc.value, name = `${tr(jaTypeName(d.base), d.base)} ${fmtDate(Date.now())}`;
  withRoom(() => { saveTreeRecipe(name, d); track("tree-recipe:save"); }); // 15 個ある時は 1 つ消してから (S-101b ①)
  // 名前の欄には入らない (名前は決めなくてよい、後で ✎ で。10-26 オーナー「サクッと保存できるように」)
}
function duplicate(r: TreeRecipe): void {
  withRoom(() => { const x = duplicateTreeRecipe(r.id, tr(" のコピー", " (copy)")); if (x) track("tree-recipe:duplicate"); }); // 15 個ある時は 1 つ消してから (S-101b ①)
}
function remove(r: TreeRecipe): void {
  if (!arm.arm(`del:${r.id}`)) return;
  const wasCurrent = currentTreeRecipeId.value === r.id;
  const x = removeTreeRecipe(r.id);
  if (!x) return;
  track("tree-recipe:delete");
  say(tr(`「${r.name}」を消しました`, `Deleted "${r.name}"`), () => { restoreTreeRecipe(x); if (wasCurrent) setCurrentTreeRecipe(r.id); note.value = null; });
}

const renaming = ref<string | null>(null);
function startRename(r: TreeRecipe): void { renaming.value = r.id; void nextTick(() => (document.querySelector(`[data-recipe-rename="${r.id}"]`) as HTMLInputElement | null)?.select()); }
function endRename(r: TreeRecipe, v: string): void { if (renaming.value !== r.id) return; renaming.value = null; renameTreeRecipe(r.id, v); }

// 共有 = URL をコピー (共有・管理は URL が主、オーナー 10-22「URL で基本、共有・管理だね」。X に投稿は計算を繋いだ後)
async function copyUrl(r: TreeRecipe): Promise<void> {
  const { ok, tooLong } = await copyRecipeUrl(r); // 短い URL (だめなら長い URL、10-26 夜オーナー OK)
  track("tree-recipe:url");
  // 出来た事の知らせは出さない (11-07 オーナー「こういう通知いらない」)。できなかった時と、貼れない長さの長い URL になった時だけ (recipe B4)
  if (!ok) say(tr("コピーできませんでした", "Couldn't copy"));
  else if (tooLong) say(LONG_COPIED(), undefined, LONG_SAY_MS);
}

// URL を貼って開く
const { url, urlNote, openUrl, onPaste } = useRecipeUrl();

// ファイルへの書き出し・読み込み (このブラウザの外の控え、10-25 オーナー「レシピはユーザーによって貴重なデータ、絶対に消したくない」)
function exportFile(): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([exportTreeRecipes()], { type: "application/json" }));
  const d = new Date();
  a.download = `exiledesk-recipes-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  track("tree-recipe:export");
}
const fileIn = ref<HTMLInputElement | null>(null);
async function importFile(e: Event): Promise<void> {
  const el = e.target as HTMLInputElement, f = el.files?.[0];
  el.value = "";
  if (!f) return;
  const r = importTreeRecipes(await f.text());
  track("tree-recipe:import");
  if (!r) { say(tr("レシピのファイルではありませんでした", "Not a recipe file")); return; }
  if (r.bad) say(tr(`読めない ${r.bad} 件は控えに`, `${r.bad} unreadable kept aside`));
}

function back(): void { openTreePage(); }
// Esc でツリーへ戻る = 共通の useDismiss の積みの一番下 (U-21: 上に開いた物が先に閉じる。名前の欄の Esc は欄が止める)
useDismiss(() => true, [], () => { if (!renaming.value) back(); }, { escOnly: true });
let before = 0;
onMounted(() => { before = window.scrollY; window.scrollTo(0, 0); void seedDevRecipes(); });
// ツリーから来た作りかけの木を、ここからシミュの外へ出る時も聞く (ツリーのページと同じ。ツリーへ戻る時は聞かない。page.ts の mustAsk がツリーのページの間だけなので、今は効かない)。
// 外へ出たら木を白紙に戻す (10-24 夜、作業中の木は持ち越さない)。ただし聞けていない間は、未保存の変更がある木は黙って消さない
onMounted(() => setLeaveGuard((to) => !to.startsWith("page=sim-") && dirty.value, { save: () => void quickSave() }));
useSimTabFresh(() => dirty.value); // 上のタブ「シミュレーター」で初めての形 (ベース選びの空) へ、作りかけの木なら同じ窓で聞く (U-27)
onBeforeUnmount(() => { setLeaveGuard(null); if (!treePage.value) t.resetAll(); });
onBeforeUnmount(() => { clearTimeout(noteT); const y = before; requestAnimationFrame(() => window.scrollTo(0, y)); });
</script>

<template>
  <section data-recipes-page class="min-w-0 flex-1 p-4 max-md:px-2">
    <div class="mb-3 flex flex-wrap items-center gap-3">
      <h1 class="g-tabbar g-brush flex min-w-0 flex-1 items-center px-8 text-[22px] max-md:!min-h-[40px] max-md:px-6 max-md:text-[15px] tracking-[0.18em] max-md:tracking-[0.04em] text-[var(--exile-color-text-title)] [text-shadow:0_2px_2px_#000,0_0_16px_rgba(255,200,110,0.3)]"><span class="g-plate">{{ tr("レシピ", "Recipes") }}</span></h1>
      <!-- ツリーへ戻る道は題の横 (ここから戻る道がほかに無い。右上でなく題の横、10-24 オーナー)。Esc でも戻る -->
      <button type="button" data-recipes-back class="g-btn sm order-first" :title="tr('ツリーへ戻る (Esc)', 'Back to the tree (Esc)')" @click="back">{{ tr("← ツリーへ", "← Tree") }}</button>
    </div>

    <div class="g-panel px-4 py-3 text-[13px] max-md:px-3">
      <!-- 今の木 -->
      <div v-if="!view" data-recipes-now class="mb-3 flex flex-wrap items-center gap-2 rounded-md bg-white/[0.04] px-3 py-2">
        <span class="text-[var(--exile-color-text-secondary)]">{{ tr("今のツリー", "Current tree") }}:</span>
        <b class="min-w-0 truncate max-md:overflow-visible max-md:whitespace-normal max-md:break-words">{{ currentTreeRecipe ? currentTreeRecipe.name : tr("名前なし", "Untitled") }}</b>
        <span v-if="dirty" class="inline-flex items-center gap-1 text-[12px] text-amber-300"><span class="size-1.5 rounded-full bg-amber-400" />{{ tr("未保存の変更あり", "Unsaved changes") }}</span>
        <span v-else-if="currentTreeRecipe" class="text-[12px] text-emerald-300/80">{{ tr("保存済み", "Saved") }}</span>
        <button type="button" data-recipes-save-now class="g-btn sm ml-auto inline-flex items-center gap-1 max-md:min-h-10" @click="saveNow"><Icon name="plus" class="size-4" />{{ tr("今のツリーを新しく保存", "Save current as new") }}</button>
      </div>

      <!-- 探す・並べ替え・URL・ファイル -->
      <div class="flex flex-wrap items-center gap-2">
        <span class="relative min-w-0 flex-1 basis-56">
          <Icon name="search" class="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 opacity-50" />
          <input v-model="query" data-recipes-search type="search" class="h-8 w-full rounded-lg border border-white/15 bg-black/40 pl-8 pr-2 outline-none focus:border-amber-400/60 max-md:h-11" :placeholder="tr('名前・ベースで探す', 'Search by name or base')" />
        </span>
        <span class="flex items-center gap-1 text-[12px]" role="group" :aria-label="tr('並べ替え', 'Sort')">
          <button :data-ui="'recipes-sort=' + o[0]" v-for="o in ([['new', '更新順', 'Recent'], ['name', '名前順', 'Name']] as const)" :key="o[0]" type="button" class="h-8 rounded-md border px-2 max-md:h-10" :class="sort === o[0] ? 'border-amber-400/70 bg-amber-500/15 text-amber-100' : 'border-white/10 opacity-70 hover:opacity-100'" :aria-pressed="sort === o[0]" @click="setSort(o[0])">{{ tr(o[1], o[2]) }}</button>
        </span>
      </div>
      <div class="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
        <span class="flex min-w-0 flex-1 basis-72 items-center gap-1.5">
          <input v-model="url" data-recipes-url type="text" inputmode="url" spellcheck="false" autocomplete="off" class="h-8 min-w-0 flex-1 rounded-lg border border-white/15 bg-black/40 px-2 outline-none placeholder:opacity-45 focus:border-amber-400/60 max-md:h-11" :placeholder="tr('共有 URL を貼る', 'Paste shared URL')" :title="tr('共有されたレシピの URL を貼る (貼ると開く)', 'Paste a shared recipe URL (opens on paste)')" @paste="onPaste" @keydown.enter.prevent="openUrl" />
          <button data-ui="recipes-url-open" type="button" class="g-btn sm max-md:min-h-10" :disabled="!url.trim()" @click="openUrl">{{ tr("開く", "Open") }}</button>
        </span>
        <button v-if="!view" type="button" data-recipes-export class="g-btn sm max-md:min-h-10" :disabled="!treeRecipes.length" :title="tr('全部のレシピを 1 つのファイル (JSON) に書き出す (このブラウザの外の控え)', 'Save all recipes to one file (JSON), a backup outside this browser')" @click="exportFile">{{ tr("書き出す", "Export") }}</button>
        <button v-if="!view" type="button" data-recipes-import class="g-btn sm max-md:min-h-10" :title="tr('書き出したファイルからレシピを足す (同じ物は足さない)', 'Add recipes from an exported file (skips ones already here)')" @click="fileIn?.click()">{{ tr("読み込む", "Import") }}</button>
        <input ref="fileIn" data-recipes-import-file type="file" accept=".json,application/json" class="hidden" @change="importFile" />
      </div>
      <p v-if="urlNote" class="mt-1 text-[12px] text-amber-200">{{ urlNote }}</p>

      <p v-if="note" data-recipes-note class="mt-3 flex items-center gap-2 rounded-md bg-emerald-900/30 px-3 py-1.5 text-[12px] text-emerald-100">
        {{ note.text }}
        <button v-if="note.undo" type="button" data-recipes-undo class="g-btn sm ml-auto inline-flex items-center gap-1 max-md:min-h-10" @click="note.undo()"><Icon name="undo" class="size-4" />{{ tr("元に戻す", "Undo") }}</button>
      </p>

      <!-- 一覧 -->
      <p v-if="!treeRecipes.length" class="py-10 text-center text-[var(--exile-color-text-secondary)]">{{ tr("まだ保存したレシピはありません。クラフトの道で組んで、上の「保存」で残せます", "No saved recipes yet. Build a tree and use Save at the top") }}</p>
      <p v-else-if="!shown.length" class="py-6 text-center opacity-60">{{ tr("見つかりません", "No matches") }}</p>
      <ul v-else class="mt-3 grid gap-2 lg:grid-cols-2">
        <li v-for="r in shown" :key="r.id" data-recipe-card :data-recipe-id="r.id" class="relative flex min-w-0 items-start gap-3 rounded-md border bg-black/30 px-3 py-2.5 max-md:flex-wrap" :class="r.id === currentTreeRecipeId ? 'border-[var(--exile-color-border-brass)]' : 'border-white/10'">
          <!-- ベースの絵 (空の木は空の印)。要約は帯の「レシピ ▾」の小窓と同じ recipe-summary.ts (10-23 オーナー「視覚的に管理しやすく」) -->
          <img v-if="sumOf(r).art" :src="sumOf(r).art!" alt="" class="size-12 shrink-0 object-contain" draggable="false" />
          <span v-else data-recipe-empty class="flex size-12 shrink-0 items-center justify-center rounded bg-white/[0.06] text-[11px] opacity-60">{{ sumOf(r).empty ? tr("空", "Empty") : "" }}</span>
          <div class="min-w-0 flex-1">
            <input v-if="renaming === r.id" :data-recipe-rename="r.id" :value="r.name" class="h-8 w-full rounded border border-amber-400/60 bg-black/50 px-1.5 text-[14px] font-bold outline-none max-md:h-10" @keydown.enter.prevent="($event.target as HTMLInputElement).blur()" @keydown.esc.stop="renaming = null" @blur="endRename(r, ($event.target as HTMLInputElement).value)" />
            <p v-else class="flex min-w-0 items-center gap-1.5">
              <b class="min-w-0 break-words text-[14px] text-[var(--exile-color-text-primary)]">{{ r.name }}</b>
              <button v-if="!view" type="button" data-recipe-rename-btn class="grid size-7 shrink-0 place-items-center rounded opacity-50 hover:bg-white/10 hover:opacity-100 max-md:size-9" :title="tr('名前を変える', 'Rename')" @click="startRename(r)"><Icon name="pencil" class="size-3.5" /></button>
              <span v-if="r.id === currentTreeRecipeId" class="shrink-0 rounded-sm bg-amber-500/20 px-1.5 text-[11px] font-bold text-amber-200">{{ tr("開いている", "Open") }}</span>
            </p>
            <p data-recipe-sum class="mt-0.5 min-w-0 break-words text-[12px] text-[var(--exile-color-text-secondary)]">
              <template v-if="sumOf(r).empty">{{ tr("ベースなし", "No base") }}</template>
              <template v-else>{{ baseName(r) }} · {{ tr(`完成の狙い ${sumOf(r).aims} つ`, `${sumOf(r).aims} final target(s)`) }}<span v-if="sumOf(r).marks" class="text-mod-fractured"> · ✦ {{ sumOf(r).marks }}</span> · {{ r.tree.picks ? tr(`決めた箱 ${countOf(r).boxes}`, `${countOf(r).boxes} decided boxes`) : tr(`箱 ${countOf(r).boxes}`, `${countOf(r).boxes} boxes`) }} · {{ tr(`完成 ${countOf(r).done}`, `${countOf(r).done} done`) }}</template>
            </p>
            <p v-if="sumOf(r).first" class="min-w-0 truncate max-md:overflow-visible max-md:whitespace-normal max-md:break-words text-[12px] text-sim-crafted" :title="sumOf(r).first">{{ sumOf(r).first }}</p>
            <p class="text-[11px] opacity-50">{{ tr(`更新 ${fmtDate(touchedAtTree(r))}`, `Updated ${fmtDate(touchedAtTree(r))}`) }}<template v-if="r.updatedAt !== r.savedAt"> · {{ tr(`作成 ${fmtDate(r.savedAt)}`, `Created ${fmtDate(r.savedAt)}`) }}</template></p>
            <div class="mt-2 flex flex-wrap items-center gap-1.5">
              <button type="button" data-recipe-open class="g-btn sm max-md:min-h-10" :title="tr('このツリーをクラフトの道で開く', 'Open this tree in the crafting path')" @click="open(r)">{{ tr("開く", "Open") }}</button>
              <button v-if="dirty && r.id === currentTreeRecipeId" type="button" data-recipe-overwrite class="max-md:min-h-10" :class="arm.is(`over:${r.id}`) ? ARMED_CLASS : 'g-btn sm'" :title="tr('今のツリーでこのレシピを書き換える', 'Replace this recipe with the current tree')" @click="overwrite(r)">{{ arm.is(`over:${r.id}`) ? tr("もう一度押すと上書き", "Click again to overwrite") : tr("今のツリーで上書き", "Overwrite with current") }}</button>
              <button v-if="!view" type="button" data-recipe-duplicate class="g-btn sm inline-flex items-center gap-1 max-md:min-h-10" @click="duplicate(r)"><Icon name="copy" class="size-3.5" />{{ tr("複製", "Duplicate") }}</button>
              <button type="button" data-recipe-copy-url class="g-btn sm inline-flex items-center gap-1 max-md:min-h-10" :title="tr('このツリーの URL をコピー (URL にツリーが全部入っている)', 'Copy the URL of this tree (the whole tree is in it)')" @click="copyUrl(r)"><Icon name="link" class="size-3.5" />{{ tr("URL をコピー", "Copy URL") }}</button>
              <button type="button" data-recipe-delete class="ml-auto inline-flex items-center gap-1 max-md:min-h-10" :class="arm.is(`del:${r.id}`) ? ARMED_CLASS : 'g-btn sm hover:!text-rose-300'" :title="tr('このレシピを消す (2 回押す。消した後も「元に戻す」で戻せる)', 'Delete this recipe (click twice; Undo appears right after)')" @click="remove(r)"><Icon name="trash" class="size-3.5" />{{ arm.is(`del:${r.id}`) ? tr("もう一度押すと消す", "Click again to delete") : tr("消す", "Delete") }}</button>
            </div>
          </div>
        </li>
      </ul>
    </div>
    <!-- 15 個ある時に新しく保存しようとした時の一覧の窓 (S-101b ①) -->
    <TreeRoomModal />
    <!-- 一番下の決まり事 (U-39、スイッチ pageFooter): レシピの一覧は読むページなので出す -->
    <WebFooter v-if="flag('pageFooter' as Flag)" class="mt-10" />
  </section>
</template>
