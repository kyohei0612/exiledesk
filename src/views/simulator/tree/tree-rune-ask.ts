/**
 * tree-rune-ask.ts — 最終チェックで刺し忘れのルーンが見つかった時の窓 (S-201d、11-24 オーナー「ポップでアストリッドの刺し忘れがあるため止まる前にアストリッドを入れますか？」)。
 * 窓 (TreeRuneAsk.vue) の中身と「入れる」の動き。入れる = 入る元の箱ごとに ↩ を外してそのルーンの手を置く (呼ぶ側が 1 つの編集で包む = 1 つ戻すで丸ごと戻る)。
 * 結果の箱は今どおりの整理 (自動の ↩) でつなぐ
 */
import { ref } from "vue";
import { tr } from "../../../i18n/lang";
import type { PatchData } from "../../../services/craft-stage/engine";
import { RUNE_PREFIX } from "../../../services/craft-stage/stage-runes";
import { setBack, type Hand, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { runeMisses, runeName, type RuneMiss } from "../../../services/simulator/tree/tree-rune-miss";
import { applyPick, holdLinks, kindOf, onlyOf } from "./tree-hand-plan";

/** 聞いている間の中身 (null = 聞いていない)。go = 「入れる」でやる事 */
export const runeAsk = ref<{ n: number; names: string; go: () => void } | null>(null);

/** 窓の本文 */
export const runeAskText = (n: number, names: string): string => tr(`${names}の刺し忘れがあるため、${n} か所で止まります。止まる前に${names}を入れますか？`,
  `${names} is missing, so runs stop at ${n} place${n === 1 ? "" : "s"}. Socket ${names} before they stop?`);

/** 刺し忘れの箱ごとに ↩ を外して、足りないルーンの手を置く (1 つ目のルーン。手のある箱・もう ↩ の無い箱は飛ばす) */
export function putRunes(data: PatchData, d: TreeDoc, list: readonly RuneMiss[]): void {
  for (const m of list) {
    const b = d.boxes[m.from], en = m.runes[0];
    if (!b || b.hand || !b.back || !en) continue;
    setBack(d, m.from, null, true);
    const h: Hand = { currency: `${RUNE_PREFIX}${en}`, omens: [], catalyst: null, quality: 0, repeat: null };
    holdLinks(() => applyPick(d, m.from, h, kindOf(h), [], null, onlyOf(data, d, m.from, h, null, [])));
  }
}

/** 最終チェックの後に呼ぶ口: 刺し忘れがあれば窓を出し、「入れる」で put (呼ぶ側の編集) を回す。無ければ何もしない */
export function askRunes(data: PatchData, doc: TreeDoc, put: (list: RuneMiss[]) => void): void {
  const list = runeMisses(data, doc);
  if (!list.length) return;
  const names = [...new Set(list.flatMap((m) => m.runes))].map((en) => runeName(en, list[0]!.item)).join(tr("・", ", "));
  runeAsk.value = { n: list.length, names, go: () => put(list) };
}

/** 窓の答え (true = 入れる、false = そのまま = 印は残る) */
export function answerRune(ok: boolean): void {
  const a = runeAsk.value;
  runeAsk.value = null;
  if (ok) a?.go();
}
