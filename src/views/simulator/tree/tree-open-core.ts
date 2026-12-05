/**
 * tree-open-core.ts — 木を開く口 (ここだけ。画面・見張りの probe・scripts の木の台本はみなここから開く、12-05 穴の案 v3.1 の 1)。
 * 訳: 見張り・調べの台本が画面と違う道で木を組み (setMateData・craftStage.data の入れ忘れ、stepped の違い)、数えを誤った (12-04〜05 のいとこの件)。
 * - prepTreeData: 手を置く (applyPick・judgeOf は craftStage.data を読む) と重ね (mateKeys は setMateData の getter を読む) を画面と同じにそろえる。
 *   画面では既に同じなので何も変えない
 * - openTree copies "none" = 同期。写しを使わず打ち方から今の決まりで組む。stepped = レシピの開き方の順 (完成の道を先に打つ) を最後まで一気に
 * - openTree copies "screen" = 画面のレシピの開き方 (use-tree-open の openStepped)。デイリーの提出の写し → 組み上がりの写し → 古いレシピの裏の組み →
 *   段に分けた組み直しの順。live が偽になったら捨てて null (別の木を開いた)
 * 画面の操作 (覆い・輪・縦の案内の待ち・置く) は use-tree-open / use-tree に残す
 */
import type { PatchData } from "../../../services/craft-stage/engine";
import { TREE_SCHEMA_N, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { craftStage } from "../../../state/craft-stage";
import { mateData, setMateData } from "../../../services/simulator/tree/tree-mates";
import { fromBuilt, fromDailyPast, markDailyPast } from "../../../services/simulator/tree/tree-built";
import { premiseOf, toRecipeV1 } from "../../../services/simulator/tree/tree-recipe-v1";
import { fromEleSlots } from "../../../services/simulator/tree/tree-ele-slot";
import { rebuildInSteps, rebuildSteppedNow, rebuildTree } from "./tree-rebuild";
import { takeRenewed } from "./tree-old-same";
import { staleAnnulOuts } from "./tree-stale-outs";

/** 木を組む前のデータをそろえる (画面の use-tree-surface・読み込みと同じ形。同じなら何もしない) */
export function prepTreeData(data: PatchData): void {
  if (craftStage.data.value !== data) craftStage.data.value = data;
  if (mateData() !== data) setMateData(() => craftStage.data.value);
}

export interface OpenNone { copies: "none"; stepped?: boolean }
export interface OpenScreen { copies: "screen"; fresh?: boolean; live: () => boolean }

/** 写しを使わず打ち方から組む (stepped = レシピの開き方の順) */
export function openTree(data: PatchData, saved: TreeDoc, opt: OpenNone): TreeDoc;
/** 画面のレシピの開き方 (写しがあれば使う)。fresh = 写しを使わず今の決まりで組み直す (古いレシピの組み直し S-104e) */
export function openTree(data: PatchData, saved: TreeDoc, opt: OpenScreen): Promise<TreeDoc | null>;
export function openTree(data: PatchData, saved: TreeDoc, opt: OpenNone | OpenScreen): TreeDoc | Promise<TreeDoc | null> {
  prepTreeData(data);
  if (opt.copies === "none") return opt.stepped ? rebuildSteppedNow(data, saved) : rebuildTree(data, saved);
  return openScreen(data, saved, opt);
}

async function openScreen(data: PatchData, tree0: TreeDoc, { fresh = false, live }: OpenScreen): Promise<TreeDoc | null> {
  const tree = fresh ? (({ built: _b, oldBuilt: _o, builtZ: _z, dailyPast: _p, ...r }) => r as TreeDoc)(tree0) : tree0;
  // 同じ組み方の版・同じ打ち方の組み上がった木の写しがあれば組み直さない (S-104b、開く速さの案 E)。無ければ・違えば今どおり組み直す
  // デイリーの順位から開く木 (提出の数 dailyPast がある木) は提出した時の写し builtZ で、版を比べず組み直さない (D-50h・recipe C1)
  const past = live() ? await fromDailyPast(tree) : null;
  // 写しに消去の誰も来ない古い結果の箱 (順に組んだ時だけ残った箱、end D12 ⑧) があれば写しを使わず組み直す (下の決めは recipe E10 の帯の数で外す)
  const copy0 = live() && !past ? fromBuilt(tree) : null;
  const copy = copy0 && !staleAnnulOuts(data, copy0).length ? copy0 : null;
  // (スイッチ oldOnce、recipe C9) 古いレシピの組み直しは、開いた時の裏の比べで組んだ (組んでいる) 木を使う。無ければ今どおり組む
  const pre = live() && fresh ? takeRenewed(tree0.oldBuilt) : null;
  let done: TreeDoc | null = null;
  if (live()) done = past ?? copy ?? (pre ? await pre : null) ?? (live() ? await rebuildInSteps(data, tree, () => {}, live) : null);
  if (done) markDailyPast(tree, done, !past);
  return done;
}

/** 開く木の形 (use-tree の open の段に分けない道 = デイリーの枠・チュートリアル): 打ち方から組み直す。データがまだ無ければ前提だけ (wait = データが来たら開き直す) */
export function openForm(tree: TreeDoc, data: PatchData | null | undefined): { doc: TreeDoc; wait: boolean } {
  return data ? { doc: openTree(data, tree, { copies: "none" }), wait: false } : { doc: premiseOf(toRecipeV1(fromEleSlots(tree)), `exiledesk-tree/${TREE_SCHEMA_N}`), wait: true };
}
