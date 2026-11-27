/**
 * daily-trees.ts — 挑戦の木を最初から 3 本 (D-33b、スイッチ dailyTrees。オーナー 11-23「最初から123用意しておけば良さそうだね」)。
 * 3 本はシミュの木のタブ 1〜3 (use-tree の tabDocs) にそのまま置く (タブの番号 = 木の番号)。替えても木は作り直さない (S-09c)、1 つ戻すも木ごと。
 * 端末の控えは今の木を DailyTry の上の欄に、ほかの 2 本を slots に持つ (daily-api の slotsOf・switchTreeSlot)。
 * 提出の窓は最終チェックを通った木 (100 人回した直後の結果があり、満たさない完成の箱が無い) の番号から選ぶ (D-33b ⑤)
 */
import type { PatchData } from "../../services/craft-stage/engine";
import type { TreeDoc } from "../../services/simulator/tree/tree-model";
import { useTree } from "../simulator/tree/use-tree";
import { toRecipeV1 } from "../../services/simulator/tree/tree-recipe-v1";
import { eleSlotsBack, toEleSlots } from "../../services/simulator/tree/tree-ele-slot";
import { fillTopicDoc, setGoalQuality } from "./daily-aims";
import { eleSlotPrefer } from "./daily-ele";
import { exactOn, unmetDone } from "./daily-cost";
import { slotsOf, TREE_N, type DailySlot, type DailyTry, type TreeRun } from "./daily-api";

/** 文字の短い印 */
function hashText(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `${s.length}:${(h >>> 0).toString(36)}`;
}
/** 控えに書く打ち方の文字 (DailyPlay が端末の控えの tree に書く物と同じ形) */
export const treeTextOf = (d: TreeDoc): string => JSON.stringify(toEleSlots(toRecipeV1(d)));
/**
 * 回した時の木の印 = 控えに書く打ち方の文字の短い印。木を変えると合わなくなり、その木の回した結果は使わない。
 * 読み直しで組み直した木も打ち方は同じなので、ほかの木は控えの文字 (slot.tree) そのもので比べる (組み直すと道の形の細部が変わる事がある)
 */
export const runKeyOf = (d: TreeDoc): string => hashText(treeTextOf(d));

/** 始め方を選んだ木か (創生の樹のお題は始めた時に選ぶので同じ) */
export const slotStarted = (sl: DailySlot): boolean => !!sl.fractured;
/** どれかの木が始め方を選んだか */
export const anyStarted = (x: DailyTry): boolean => slotsOf(x).some(slotStarted);

/** 木 1 本を今のタブに開く: 覚えた木があればそれ、始め方を選んだだけならお題から、選ぶ前ならお題のベースの空の木 (始め方の 2 段の画面が上に出る) */
export function loadSlot(x: DailyTry, sl: DailySlot, base: string, ilvl: number): void {
  const t = useTree();
  if (sl.tree) {
    const saved = eleSlotsBack(JSON.parse(sl.tree) as TreeDoc, eleSlotPrefer(x.aims)); // 「いずれか ①②」の名札はお題の元素へ (S-10h2 ⑨)
    setGoalQuality(saved, x.quality); // 完成形の品質はお題から (D-03d)
    t.open(saved);
    return;
  }
  t.startTreeWith(base, ilvl);
  if (sl.fractured) t.edit((d) => fillTopicDoc(d, x.aims, sl.fractured!, sl.from, x.quality));
}

/** 3 本をシミュのタブ 1〜3 に開き、今の木のタブへ (挑戦の木を開いた時・読み直しの時) */
export function openTrees(x: DailyTry, base: string, ilvl: number): void {
  const t = useTree();
  while (t.tabDocs.value.length > 1) t.closeTab(t.tabDocs.value.length - 1);
  const all = slotsOf(x);
  for (let i = 0; i < TREE_N; i++) { if (i) t.addTab(); loadSlot(x, all[i]!, base, ilvl); }
  t.switchTab(x.cur ?? 0);
  t.goalPage.value = 0;
}

/** 提出の窓の 1 行 (D-33b ⑤)。ok = 最終チェックを通った (選べる) */
export type TreeChoice = { i: number; started: boolean; run: { rate: number; cost: number | null } | null; unmet: number; ok: boolean };

/**
 * 3 本の木の提出の行。今の木は画面の回した結果 (curRun)、ほかの木は控えの回した結果を、木の形が回した時のままの時だけ使う。
 * docs = タブの木 (今の木は use-tree の doc)
 */
export function treeChoices(data: PatchData, x: DailyTry, docs: readonly (TreeDoc | undefined)[], curRun: { rate: number; cost: number | null } | null): TreeChoice[] {
  const cur = x.cur ?? 0;
  return slotsOf(x).map((sl, i) => {
    const d = docs[i], started = slotStarted(sl);
    const kept: TreeRun | undefined = sl.run;
    const run = !started || !d ? null : i === cur ? curRun : kept && sl.tree && kept.key === hashText(sl.tree) ? { rate: kept.rate, cost: kept.cost } : null;
    const unmet = started && d ? unmetDone(data, d, x.aims, x.quality, exactOn(x.topicId, x.course)).length : 0;
    return { i, started, run, unmet, ok: !!run && !unmet };
  });
}
