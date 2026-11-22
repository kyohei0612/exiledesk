/**
 * daily-save.ts — 挑戦の木をシミュのレシピ一覧に写しで保存する (D-36b) と、レシピに保存していない変更があるか (D-36c)。
 * 保存はシミュのレシピの保存 (saveTreeRecipe) をそのまま使い、シミュで今開いているレシピは替えない (挑戦の木とレシピはつながらない)。
 * 保存した時の打ち方は挑戦の控え (DailyTry.saved) に覚え、離れる時の窓はそれと比べる
 */
import { ref } from "vue";
import { tr } from "../../i18n/lang";
import { toRecipeV1 } from "../../services/simulator/tree/tree-recipe-v1";
import { toEleSlots } from "../../services/simulator/tree/tree-ele-slot";
import type { TreeDoc } from "../../services/simulator/tree/tree-model";
import { currentTreeRecipe, saveTreeRecipe, setCurrentTreeRecipe } from "../../state/simulator/tree-recipes";
import { withRoom } from "../../state/simulator/tree-room";
import { track } from "../../utils/track";
import { packJson } from "../../services/craft-stage/share";
import { BUILT_Z_MAX, DAILY_BUILT, getTry, updateTry, type DailyTopic } from "./daily-api";

const v1Of = (d: TreeDoc): string => JSON.stringify(toRecipeV1(d));

/** 最初の名前「デイリー MM-DD <お題の品>」(英語 "Daily MM-DD <item>")。日付はお題の日 (id = dYYYY-MM-DD) */
export function dailyRecipeName(topic: DailyTopic): string {
  const md = topic.id.slice(6, 11);
  return tr(`デイリー ${md} ${topic.baseJa}`, `Daily ${md} ${topic.base}`);
}

/** 保存した直後の印 (S-03b と同じく、次に木を変えるまで残す)。どの挑戦の木を保存したかの打ち方 */
export const dailySavedNow = ref<string | null>(null);

/** 写しを 1 つ足す。もう一度押せばもう 1 つ (前の写しは上書きしない) */
export function saveDailyCopy(topic: DailyTopic, name: string, d: TreeDoc): void {
  // レシピが 15 個ある時は一覧の窓で 1 つ消してから続ける (D-36d・S-101b ①、スイッチ saveCap15。切れている・15 個未満はすぐ)
  withRoom(() => {
    const keep = currentTreeRecipe.value?.id ?? null;
    saveTreeRecipe(name.trim() || dailyRecipeName(topic), d);
    setCurrentTreeRecipe(keep);
    const v1 = v1Of(d);
    updateTry(topic.id, { saved: v1 });
    dailySavedNow.value = v1;
    track("daily:save-recipe");
  });
}

/** 帯の「保存」を押した時の打ち方 (D-36e ①、スイッチ dailySaveSplit)。次に木を変えるまで「✓ 保存済み」 */
export const dailyKeptNow = ref<string | null>(null);

/** 帯の「保存」(D-36e ①): 今の木をデイリーの中だけ (端末の控え = 読み直しで続きから開く物、D-32) に今すぐ書く。名前の窓もレシピ一覧も無し。開発の見本 (dev) は書かず印だけ */
export function keepDailyNow(topicId: string, d: TreeDoc, dev: boolean): void {
  const v1 = v1Of(d);
  if (!dev) { updateTry(topicId, { tree: JSON.stringify(toEleSlots(toRecipeV1(d))) }); void keepDailyBuilt(topicId, d); } // 控え = 提出の写しの形 (いずれかは ①② の名札、S-10h2 ⑪)
  dailyKeptNow.value = v1;
  track("daily:keep");
}

/** レシピに保存していない変更があるか。保存したことが無ければ手を 1 つ以上置いた木、保存した後はその時の打ち方と違う木 */
export function dailyUnsaved(topicId: string, d: TreeDoc): boolean {
  const saved = getTry(topicId)?.saved;
  if (saved) return v1Of(d) !== saved;
  return !!d.memoAims?.length && Object.keys(d.boxes).length > 1;
}


/**
 * 画面の組み上がった木の写しを縮めて挑戦の控えに覚える (D-50h)。提出で打ち方に足して送る (daily-api の recipeToSend)。
 * 例のアイテム・前の写しは抜く。縮めて BUILT_Z_MAX を超える木は覚えない (前の写しも消す = 古い形を送らない)
 */
let builtSeq = 0;
export async function keepDailyBuilt(topicId: string, d: TreeDoc): Promise<void> {
  if (!DAILY_BUILT) return;
  const seq = ++builtSeq;
  const { examples: _e, built: _b, ...doc } = d;
  let z: string | undefined;
  try { z = await packJson(doc); } catch { z = undefined; }
  if (seq !== builtSeq) return; // 縮める間に木が替わった = 新しい方が覚える
  updateTry(topicId, { builtZ: z && z.length <= BUILT_Z_MAX ? z : undefined });
}
