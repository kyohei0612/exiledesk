/**
 * tree-mate-ask.ts — 手のある箱の手を替える時、手のある兄弟の箱があれば「ほかの同じ箱も変更しますか」を聞く (run E9、スイッチ mateAsk)。
 * オーナー 12-08 (r/dYJJubXB):「他の同じ箱も変更しますか？ではいいいえで、いいえ選んだらその箱だけ修正でいこうか」。
 * はい = 兄弟 (redoMatesOf) も生まれ直し (tree-junk-same の putRedo)。いいえ = その箱だけ。× は何も変えない。
 * 窓は TreeMateAsk.vue (TreeOverlays.vue に 1 つ)
 */
import { ref } from "vue";
import { tr } from "../../../i18n/lang";

/** 聞いている間の中身 (null = 聞いていない)。mates = 兄弟の数、hands = 兄弟の下で消える人の手の数、go = 答え (true = はい) でやる事 */
export const mateAsk = ref<{ mates: number; hands: number; go: (all: boolean) => void } | null>(null);

/** 窓の本文 */
export const mateAskText = (mates: number, hands: number): string => tr(
  `同じ形の兄弟の箱が ${mates} 箱あります。「はい」は兄弟の前の手と下の木${hands ? ` (下の手 ${hands} 個)` : ""}を消して同じ手に替えます (結果がそろわない箱は手なしに戻す)。「いいえ」はこの箱だけ替えます。`,
  `There ${mates === 1 ? "is 1 sibling box" : `are ${mates} sibling boxes`} of the same shape. Yes removes their crafts and trees${hands ? ` (${hands} craft${hands === 1 ? "" : "s"} below)` : ""} and switches them to this craft (boxes whose results differ are left without a craft). No changes only this box.`);

/** 兄弟が無ければ聞かずに go(false) */
export function askMates(mates: number, hands: number, go: (all: boolean) => void): void {
  if (mates) mateAsk.value = { mates, hands, go }; else go(false);
}

/** 窓の答え (true = はい、false = いいえ、null = やめる = 何も変えない) */
export function answerMates(all: boolean | null): void {
  const a = mateAsk.value;
  mateAsk.value = null;
  if (a && all !== null) a.go(all);
}
