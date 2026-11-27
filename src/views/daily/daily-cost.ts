/**
 * daily-cost.ts — 提出の費用と完成率の数え方 (D-34・D-58)。16:00 の検算の台本 (scripts/_daily-roll-entry.ts の Verify) がこれを呼ぶ。
 * 画面の木の帯 (use-tree-run → recipe-card) と同じ数え方 (run-price.ts の runShown): 費用 = runTree の perItem (withStartCost の後) を 0.1 神に丸め、完成率 = round(finished / n × 100)。
 * 種と値段はお題に固定した物 (start の返りの seed・prices)。挑戦の画面も同じ種と値段の引き方 (topicPrice) で回す (S-70c の treeRunRig、11-10 から)
 */
import type { PatchData } from "../../services/craft-stage/engine";
import { healRecipeV1 } from "../../services/simulator/tree/tree-recipe-v1";
import { runTree, withStartCost } from "../../services/simulator/tree/tree-run";
import { runPrice, runShown } from "../../services/simulator/tree/run-price";
import { sampleOf } from "../../services/simulator/tree/tree-sample";
import { aimModHit, unmetAims } from "../../services/simulator/tree/tree-hit";
import type { StageItem, StageMod } from "../../services/craft-stage/engine";
import { DEV_BUILD, flag } from "../../web/release-flags";
import { newJudgeNow, setJudgeDay } from "./daily-judge-day";
import type { TreeDoc } from "../../services/simulator/tree/tree-model";
import { rebuildTree } from "../simulator/tree/tree-rebuild";
import { tidyJunk } from "../simulator/tree/tree-hand-plan";
import { NO_FRAC, fillTopicDoc } from "./daily-aims";
import { eleAim, eleSlotPrefer, setEleTopic } from "./daily-ele";
import { fillBothAims } from "./daily-both-aims";
import { eleSlotsBack } from "../../services/simulator/tree/tree-ele-slot";
import type { GenAim } from "./daily-gen";
import { freshItem } from "../../services/craft-stage/engine";
import { marketStore } from "../../state/market-store";
import { priceOfKey } from "../../state/for-share/craft-stage-shelf";
import type { TopicQuality } from "./daily-quality";

/** 回す人数 (S-70 の RUN_N と同じ) */
export const RUN_N = 100;
/** 回す人数を 50 人にする最初のお題の日 (D-58e、スイッチ dailyFifty)。乱数は全員で同じ (D-58d) なので 50 人でも順位は公平。門より前の日は 100 人のまま。開発版はどの日も 50 人 */
export const FIFTY_FROM = "2026-11-27";
/** その日 ("YYYY-MM-DD"、お題の id "dYYYY-MM-DD" も可) のお題を回す人数。挑戦の画面・提出の確かめ・16:00 の検算が同じここを見る */
export const runNOf = (day?: string): number => (flag("dailyFifty") && (DEV_BUILD || (day ?? "").replace(/^d/, "") >= FIFTY_FROM) ? 50 : RUN_N);

/** 乱数を「何人目 × どの箱」で決める最初のお題の日 (D-58b、11-11 オーナー「乱数同じの方が良いのやっぱり　この動きの後はこの乱数で統一的な」)。前の日は全員で 1 本の列のまま。11-11 の提出は出した後に保存のレシピで回し直して差し替える (11-11 オーナー「ランキングも今の奴に乱数同じでそのレシピで回して本物のランキングにしてあげるか全部入ったら」) */
export const BOX_SEED_FROM = "2026-11-11";
/**
 * 運を「打つ前の品の場 × 打つ手」で引く最初のお題の日 (D-58d、スイッチ dailyField)。本番に入った後の最初の 16:00 のお題にする = 日付は出す時に決める (今は仮で閉じている)。
 * 門より前の日は道筋の鍵 (D-58b) のまま。開発版はどの日のお題でも効く (newJudgeOn と同じ扱い)
 */
export const LUCK_FIELD_FROM = "2026-11-26";
/** その日のお題が場の鍵で回す日か */
export const luckFieldOn = (day: string): boolean => flag("dailyField") && (DEV_BUILD || day.replace(/^d/, "") >= LUCK_FIELD_FROM);
/** その日 ("YYYY-MM-DD"、お題の id "dYYYY-MM-DD" も可) が箱ごとの乱数で回す日か ("field" = 場の鍵、D-58d)。挑戦の画面・提出・16:00 の検算が同じここを見る */
export const perBoxOn = (day: string): boolean | "field" => day.replace(/^d/, "") >= BOX_SEED_FROM && (luckFieldOn(day) ? "field" : true);
/** 始め方を (b) 白から確定フラクチャーだけにする最初のお題の日 (D-03・D-37j、11-11 オーナー「２だねフラクチャー時の挙動は失敗費用含めたら絶対いいわ」)。前の日は (a) も選べたまま */
export const FOUR_ONLY_FROM = "2026-11-12";
/** その日のお題が (b) だけか (始め方の窓は (a) を出さない) */
export const fourOnlyOn = (day: string): boolean => day.replace(/^d/, "") >= FOUR_ONLY_FROM;
/**
 * お題ごとにフラクチャー予定に選べない MOD と注意書き (D-03g、11-24 オーナー「単純にこのお題では聖別視野に入れたクラフトです的な注意書きから、フラクチャー禁止したいんよねミニオン4」)。
 * キーはお題の日 "YYYY-MM-DD"。始め方の 2 段目 (DailyFracPick) はこの MOD の行を出さず注意書きを出し、検算 (runCost) はこの MOD を ✦ にした提出を数えない
 */
export const NO_FRAC_AIMS: Readonly<Record<string, { mods: readonly string[]; note: readonly [string, string] }>> = {
  "2026-11-24": {
    mods: ["Sceptres/GlobalIncreaseMinionSpellSkillGemLevelWeapon"],
    note: ["このお題は聖別を入れて組むクラフトです。ミニオンのレベルはフラクチャーできません。", "This topic is meant to be crafted with Sanctification. Minion skill levels cannot be fractured."],
  },
  // 11-25 オーナー「今日のお題はこっちが任意で調整しよ。昨日と同じく聖別お題でスキル４不可にしてティア１オールで」(ブラック 167 経由)
  "2026-11-25": {
    mods: ["Wands/GlobalIncreaseSpellSkillGemLevelWeapon"],
    note: ["このお題は聖別を入れて組むクラフトです。スペルスキルのレベル +4 はフラクチャーできません。", "This topic is meant to be crafted with Sanctification. The +4 Spell Skill level mod cannot be fractured."],
  },
};
/**
 * そのお題でフラクチャーできない MOD の決まり (無ければ null)。日付の表 (NO_FRAC_AIMS) が先、無ければお題の狙いの印 (箱の投稿の「聖別あり難易度」、D-14f) から作る。
 * 印の注意書きは「このお題は聖別を入れて組むクラフトです。<MOD の文> はフラクチャーできません。」
 */
export const noFracOf = (day: string | undefined, aims?: readonly { modId: string; ja: string; en: string; noFrac?: 1 }[] | null): (typeof NO_FRAC_AIMS)[string] | null => {
  const byDay = day ? NO_FRAC_AIMS[day.replace(/^d/, "")] : undefined;
  if (byDay) return byDay;
  const marked = aims?.filter((a) => a.noFrac) ?? [];
  if (!marked.length) return null;
  return {
    mods: marked.map((a) => a.modId),
    note: [`このお題は聖別を入れて組むクラフトです。${marked.map((a) => a.ja).join("・")} はフラクチャーできません。`, `This topic is meant to be crafted with Sanctification. ${marked.map((a) => a.en).join(", ")} cannot be fractured.`],
  };
};
/** その MOD をそのお題でフラクチャーできないか (日付の表か、お題の狙いの印) */
export const fracBanned = (day: string | undefined, modId: string, aims?: readonly { modId: string; ja: string; en: string; noFrac?: 1 }[] | null): boolean => !!noFracOf(day, aims)?.mods.includes(modId);
/** 完成の物差しの日の門 (新しい物差しは NEW_JUDGE_FROM の日のお題から。中身は daily-judge-day.ts) */
export { NEW_JUDGE_FROM, newJudgeOn, setJudgeDay } from "./daily-judge-day";

/**
 * その MOD がお題の狙い a に当たるか (D-35b)。判定はシミュの当たりの置き場 tree-hit の aimModHit (オーナー 11-22、spec-fix-decisions.md の 3)。
 * デイリーが決めるのは段の下の端で比べるか (D-35b ⑤。日の門 NEW_JUDGE_FROM の日のお題から) だけ
 */
export const dailyHit = (data: PatchData, m: StageMod, a: { modId: string; tier: number }): boolean => aimModHit(data, m, a, newJudgeNow());
/**
 * 品の MOD で埋まらないお題の狙い。忍者産のお題の火・冷気・雷耐性 (D-06c、daily-ele の eleAim) は違う元素で数える割り当て、ほかは 1 つずつ dailyHit (tree-hit の unmetAims)。
 * 完成の物差しはここ 1 つ (holdsAll・missingAims)
 */
const unmetOf = <A extends { modId: string; tier: number }>(data: PatchData, mods: readonly StageMod[], aims: readonly A[]): A[] =>
  unmetAims(data, mods, aims, { low: newJudgeNow(), ele: (a) => eleAim(data, a) });
/**
 * 初心者コースの完成を完成形との完全一致だけにする最初のお題の日 (D-39j、スイッチ dailyEasyExact)。出す時に本番に入った後の最初の 16:00 のお題に直す (今は仮)。
 * 門より前の日のお題と、ハードのコースは今までどおり (狙いを全部持てば外れ MOD があっても完成)。開発版はどの日のお題でも効く
 */
export const EASY_EXACT_FROM = "2026-11-29";
/** その挑戦 (お題の id か日付・コース) が完全一致で完成を見るか (D-39j) */
export const exactOn = (day: string, course?: string | null): boolean =>
  course === "easy" && flag("dailyEasyExact") && (DEV_BUILD || day.replace(/^d/, "") >= EASY_EXACT_FROM);
/** 完全一致の時、品の MOD のうち完成形の狙いのどれにも当たらない物 (外れ MOD、D-39j)。狙いより MOD が多い時は当たっていても多い分を外れに数える */
const extraOf = (data: PatchData, mods: readonly StageMod[], aims: readonly { modId: string; tier: number }[]): StageMod[] => {
  const off = mods.filter((m) => !aims.some((a) => dailyHit(data, m, a)));
  return off.length || mods.length <= aims.length ? off : mods.slice(aims.length);
};
const holdsAll = (data: PatchData, mods: readonly StageMod[], aims: readonly { modId: string; tier: number }[], exact = false): boolean =>
  unmetOf(data, mods, aims).length === 0 && (!exact || !extraOf(data, mods, aims).length);
/** その箱の見本の品の外れ MOD (完全一致の挑戦だけ、D-39j。それ以外と見本が読めない箱は無し) */
export function extraMods(data: PatchData, doc: TreeDoc, boxId: string, aims: readonly { modId: string; tier: number }[], exact: boolean): StageMod[] {
  if (!exact) return [];
  try { const it = sampleOf(data, doc, boxId, 1).item; return extraOf(data, [...it.prefixes, ...it.suffixes], aims); } catch { return []; }
}

/**
 * 品がお題の品質 (D-03d) に届いているか = カタリストの種類が同じで % がお題以上。品質の無いお題 (q = null) はいつも届いている (今までどおり)。
 * 指輪・アミュレット・ジュエルは品質がそのままカタリストの品質 (StageItem.quality)、別の欄を持つベースは catalystQuality
 */
export const qualityMet = (item: StageItem, q: TopicQuality | null | undefined): boolean =>
  !q || (item.qualityTag === q.tag && (item.catalystQuality ?? item.quality ?? 0) >= q.value);
/** その箱の見本の品がお題の品質に足りないか (D-03d)。見本が読めない箱は足りない扱い */
export function qualityShort(data: PatchData, doc: TreeDoc, boxId: string, q: TopicQuality | null | undefined): boolean {
  if (!q) return false;
  try { return !qualityMet(sampleOf(data, doc, boxId, 1).item, q); } catch { return true; }
}

/**
 * 回す時に完成の箱へ着いた人の品を見る物差し (D-35b ④。シミュの回しの口 doneOk = S-05b へ渡す)。
 * お題の狙いを段の下限まで全部持つ人だけ完成に数え、足りない人はその箱の失敗と同じ数え (そこで終わり・費用は合計に入る)。
 * 完成の精査 (missingAims) は箱の見本の品 1 つを見るので、見本は満たすが着く人の一部は満たさない箱 (最後の手の ☑ の段がお題より緩い時など) を回す所で受ける。
 * 挑戦の画面 (DailyPlay の treeRunRig) と 16:00 の検算 (runCost) が同じここを呼ぶ。日の門 (NEW_JUDGE_FROM) より前の日のお題は undefined = 今までどおり全員完成
 */
export const doneOkOf = (data: PatchData, aims: readonly { modId: string; tier: number }[], q?: TopicQuality | null, exact = false): ((item: StageItem) => boolean) | undefined =>
  // 品質のあるお題 (D-03d) は品質も見る (品質つきのお題は日の門 QUALITY_FROM の後にしか無いので、日の門に関係なく)。完全一致の挑戦 (D-39j) は外れ MOD の付いた人も完成に数えない
  newJudgeNow() || q || exact ? (item) => holdsAll(data, [...item.prefixes, ...item.suffixes], aims, exact) && qualityMet(item, q) : undefined;

/**
 * 完成の箱のうち、お題の狙いを段の下限まで全部持っていない物の id (D-35b)。シミュでは完成は人が決める (S-05) が、デイリーで完成に数えるのは狙いを満たした品だけ。
 * 箱の見本の品 (sampleOf) で見る。当たりの判定は dailyHit (シミュの isAimMod + 同じ文のエッセンスの版)
 */
export function unmetDone(data: PatchData, doc: TreeDoc, aims: readonly { modId: string; tier: number }[], q?: TopicQuality | null, /** 完全一致の挑戦 (D-39j、exactOn) は外れ MOD の付いた完成も満たさない */ exact = false): string[] {
  return Object.values(doc.boxes).filter((b) => b.done === "main").filter((b) => missingAims(data, doc, b.id, aims).length > 0 || qualityShort(data, doc, b.id, q) || extraMods(data, doc, b.id, aims, exact).length > 0).map((b) => b.id);
}
/**
 * その箱の見本の品に足りないお題の狙い (D-35b)。完成の判定の物差しはここ 1 つ = unmetDone (提出・16:00 の検算) と、完成を押した時の精査 (D-35b ③、DailyPlay) が同じ物を呼ぶ。
 * 見本が読めない箱は全部足りない扱い
 */
export function missingAims<A extends { modId: string; tier: number }>(data: PatchData, doc: TreeDoc, boxId: string, aims: readonly A[]): A[] {
  let mods: StageMod[];
  try { const it = sampleOf(data, doc, boxId, 1).item; mods = [...it.prefixes, ...it.suffixes]; } catch { return [...aims]; }
  return unmetOf(data, mods, aims);
}

/**
 * 完成形と同じ形の箱 (D-35b ②、オーナー 11-09「デイリーだけは完成形と同じ形でおｋにさせよう。提出は」)。
 * 手も戻りも分かれ目も無く、印がまだ無い (null) 結果の箱のうち、見本の品がお題の狙いを全部持つ物。見方は unmetDone と同じ isAimMod。
 * 人が「失敗」を付けた箱は触らない
 */
export function metBoxes(data: PatchData, doc: TreeDoc, aims: readonly { modId: string; tier: number }[], q?: TopicQuality | null): string[] {
  return Object.values(doc.boxes).filter((b) => b.out !== "start" && b.done == null && !b.hand && !b.back && !b.split?.length).filter((b) => {
    let it: StageItem;
    try { it = sampleOf(data, doc, b.id, 1).item; } catch { return false; }
    return holdsAll(data, [...it.prefixes, ...it.suffixes], aims) && qualityMet(it, q); // 品質のあるお題は品質も (D-03d)
  }).map((b) => b.id);
}
/**
 * 完成形と同じ形の箱に完成の印を付ける (16:00 の検算だけ。新しい木では付ける物が無い)。付けた数。
 * 挑戦の木では自動で完成を付けず、「完成にする」を押した箱だけ完成 (D-35b ②、11-16 オーナー「デイリーもそうだね完成ボタン押してからかな完成は」。前の門 DONE_BY_PRESS は 11-22 に畳んだ)
 */
export function markMet(data: PatchData, doc: TreeDoc, aims: readonly { modId: string; tier: number }[], q?: TopicQuality | null): number {
  const ids = metBoxes(data, doc, aims, q);
  for (const id of ids) doc.boxes[id]!.done = "main";
  return ids.length;
}

/**
 * 提出の木 (exiledesk-recipe/1 の JSON) をお題の形で組み直して 100 人回す。price は相場のまま (高貴建て、priceOfKey の値) を渡す。神に直すのと見せる数の丸めは画面の木の帯と同じ runPrice・runShown (run-price.ts、写さない)。
 * 狙い・段の下限・始めの値段 0 はお題から入れ直す (始め方 = フラクチャー済みから / 白から確定フラクチャーは提出の木のまま、D-37j) (提出の木の書き換えを効かせない)。
 * ベースが違う・フラクチャーが無い木・お題の狙いを満たさない完成の箱がある木 (D-35b) は null
 */
export function runCost(data: PatchData, topic: { base: string; ilvl: number; aims: readonly GenAim[]; seed: number; perBox?: boolean | "field"; /** 箱の投稿のお題か (false = 忍者産。火・冷気・雷を「いずれか」で数える D-06c。無ければ元素ごと) */ fromBox?: boolean; /** お題の日 (日の門を見る。無ければ前の物差し) */ day?: string; /** お題の品質 (D-03d、無ければ品質を見ない) */ quality?: TopicQuality | null }, recipe: string | Record<string, unknown>, price: (key: string) => number): { cost: number; rate: number } | null {
  setJudgeDay(topic.day);
  setEleTopic(topic.fromBox, data, topic.aims);
  const raw = typeof recipe === "string" ? (JSON.parse(recipe) as Record<string, unknown>) : structuredClone(recipe);
  // 順位から開く道 (daily-open) と同じく、「2 つとも付いた」箱の手の ☑ が保存で落ちた提出を補ってから組み直す (D-50b・D-58、11-23。補わないと木が途中で切れて完成 0)
  fillBothAims(raw as { picks?: unknown; memoAims?: unknown });
  // シミュの「いずれかの元素耐性」(S-10h ④) に読み替えさせない印 (daily-open.ts と同じ)。お題の判定は元素ごと
  // 写しの「いずれか ①②」の名札 (S-10h2 ⑨) はお題の元素へ戻す (決まった順の火・冷気で戻すと、冷気・雷のお題で完成の箱が合わず数えられない)
  const doc = rebuildTree(data, healRecipeV1(eleSlotsBack({ ...raw, eleAny: 1 } as unknown as TreeDoc, eleSlotPrefer(topic.aims, data)) as unknown as Record<string, unknown>));
  const frac = doc.memoAims?.find((a) => a.fractured)?.modId;
  // ✦ の無い木 = フラクチャー無し (11-12 のお題から選べる、D-03)。✦ があればお題の狙いの物だけ
  if (doc.base !== topic.base || (frac && !topic.aims.some((a) => a.modId === frac))) return null;
  if (frac && fracBanned(topic.day, frac, topic.aims)) return null; // そのお題でフラクチャーできない MOD (D-03g、箱の投稿で選んだ物 D-14f も)
  doc.itemLevel = topic.ilvl;
  fillTopicDoc(doc, topic.aims, frac ?? NO_FRAC, doc.start?.from === "four" ? "four" : "fractured", topic.quality); // 始め方は提出の木のまま (D-37j)。完成形の品質はお題から (D-03d)
  tidyJunk(doc, true, data); // 画面の木と同じ整理を 1 回 (組み直しの後に残る打てない先への ↩・つなぎを画面と同じに外す、D-35b 11-17)
  markMet(data, doc, topic.aims, topic.quality); // 完成形と同じ形の箱は完成 (D-35b ②、挑戦の木と同じ)
  if (unmetDone(data, doc, topic.aims, topic.quality).length) return null;
  return runShown(withStartCost(runTree(data, doc, { n: runNOf(topic.day), seed: topic.seed, price: runPrice(price), startCost: 0, perBox: topic.perBox || false, doneOk: doneOkOf(data, topic.aims, topic.quality) }), 0));
}

/**
 * お題の相場の写し (daily_topics.prices = /boot.json の market と同じ JSON、start の返りの prices) で 1 個の値段を引く (高貴建て、priceOfKey と同じ形)。
 * 挑戦の画面 (DailyPlay が treeRunRig に入れる) と 16:00 の検算 (makeVerify) が同じ物を呼ぶ。写しが無ければ null。
 * 引く間だけ相場の控えを写しに差し替えて priceOfKey を呼び、すぐ戻す (引き方を写さないため。回す側の runPrice が 1 物 1 回に覚えるので差し替えは数回)
 */
export function topicPrice(data: PatchData, topic: { base: string; ilvl: number; prices: unknown }): ((key: string) => number) | null {
  const snap = (typeof topic.prices === "string" ? JSON.parse(topic.prices) : topic.prices) as { items?: unknown[] } | null;
  if (!snap?.items?.length) return null;
  const items = snap.items as typeof marketStore.items.value;
  const item = freshItem(data, topic.base, topic.ilvl, "rare");
  return (key) => {
    const was = marketStore.items.value;
    marketStore.items.value = items;
    try { return priceOfKey(key, item); } finally { marketStore.items.value = was; }
  };
}
