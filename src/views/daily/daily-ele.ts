/**
 * daily-ele.ts — 忍者産のお題の火・冷気・雷耐性を「いずれかの元素耐性」で狙う (D-06c、スイッチ dailyEleAny、オーナー 11-20 夜「Aで」)。
 *
 * お題の狙いの JSON は変えない (印も持たせない)。お題が箱の投稿でない (忍者の週の型・予定から出た) 時だけ、
 * ① 挑戦の木の完成形の一般の火・冷気・雷の狙いを、シミュの「いずれかの元素耐性」(S-10h、tree-ele-any の tidyGoals) にする (✦ を付けた狙いは元素のまま)
 * ② 完成の判定 (daily-cost の holdsAll・missingAims) を、その狙いは違う元素で数える割り当てにする (段の厳しい狙いから順に、まだ使っていない元素耐性で段に届く物を 1 つずつ)。
 * カオス耐性・全ての元素耐性・2 元素・冒涜の耐性は今のまま (まとめるのはエンジンの anyEleMod の系統だけ)。
 * 今のお題がどちらか (と、木を組む時のデータ) は挑戦の画面・16:00 の検算が setEleTopic で置く (daily-judge-day の setJudgeDay と同じ置き方)
 */
import { ANY_ELE_FAMILIES, anyEleIds, anyEleMod, modListFor, type ListRow, type PatchData, type StageItem, type StageMod } from "../../services/craft-stage/engine";
import type { ModFold } from "../../components/for-share/mod-list/ModTable.vue";
import { eleAnyText, setEleSinglesOff, tidyGoals } from "../../services/simulator/tree/tree-ele-any";
import type { Aim } from "../../services/simulator/tree/tree-model";
import { flag, type Flag } from "../../web/release-flags";
import { tr } from "../../i18n/lang";
import type { RowTag } from "../../components/for-share/item/stage-item-row-tag";

let on = false;
let topicData: PatchData | null = null;
/**
 * 今 判定・組み立てをしているお題が「いずれか」で狙うお題か: 箱の投稿でない (fromBox が false) か、取り込みで「いずれか」の印 (anyEle) を持った狙いがある (D-06e、箱のお題も)。
 * 分からない時は今までどおり元素ごと
 */
export function setEleTopic(fromBox: boolean | null | undefined, data?: PatchData | null, aims?: readonly { anyEle?: 1 }[] | null): void {
  on = eleTopicOf(fromBox, aims);
  if (data) topicData = data;
  setEleSinglesOff(on && flag("dailyEleAll" as Flag)); // 手の窓の火・冷気・雷の単体の行を出さない (D-06d ② = 案 A、シミュの口 S-10h3)
}
export const eleTopicNow = (): boolean => on;
/** そのお題を「いずれか」で見せるか (setEleTopic と同じ決め。今のお題でないカード = 一覧・締めた日のお題のカードが使う) */
export const eleTopicOf = (fromBox: boolean | null | undefined, aims?: readonly { anyEle?: 1 }[] | null): boolean => flag("dailyEleAny" as Flag) && (fromBox === false || !!aims?.some((a) => a.anyEle));
/** クラフト箱の投稿の画面: 投稿はお題にする時に「いずれか」で持つので、カードも「いずれか」で見せる (D-06e ②⑤、スイッチ dailyEleAll) */
export const elePostOn = (): boolean => flag("dailyEleAny" as Flag) && flag("dailyEleAll" as Flag);
/**
 * 挑戦の帯の「MOD 一覧」: 一般の火・冷気・雷耐性を「いずれかの元素耐性」の 1 行に畳み、開かせない (D-06e ⑤。出やすさは 3 行の合計、表の foldShut)。
 * 今のお題を「いずれか」で見せる時 (eleAllOn) だけ。行が 2 つ未満なら畳まない
 */
export function eleListFolds(data: PatchData, item: StageItem): ModFold[] {
  if (!eleAllOn()) return [];
  const all = modListFor(data, item);
  // 一般の行 (anyEleMod) と、エッセンスの節の火・冷気・雷の行 (系統で見る。デザイン部長 11-21 の気づき) を節ごとに 1 つ
  const famOf = (r: ListRow): string | undefined => data.mods.get(r.tiers[0]?.modId ?? r.id)?.family;
  const sets: [string, ListRow[]][] = [
    ["eleAny", all.filter((r) => r.group === "normal" && anyEleMod(data, r.tiers[0]?.modId ?? r.id))],
    ...(["essence", "perfect_essence"] as const).map((g): [string, ListRow[]] => [`eleAny-${g}`, all.filter((r) => r.group === g && ANY_ELE_FAMILIES.includes(famOf(r) ?? ""))]),
  ];
  return sets.filter(([, rs]) => rs.length >= 2).map(([key, rs]) => {
    const tags = ["fire", "cold", "lightning"].filter((g) => rs.some((r) => r.tags.includes(g)));
    return { key, members: rs.map((r) => r.id), text: eleAnyText(rs[0]!.text), tags, share: rs.reduce((n, r) => n + r.share, 0) };
  });
}
/** 今のお題のデータ (setEleTopic が置いた物) */
export const eleTopicData = (): PatchData | null => topicData;

/** その狙いを「いずれか」で数えるか (今のお題が忍者産で、狙いが一般の火・冷気・雷耐性) */
export const eleAim = (data: PatchData, a: { modId: string }): boolean => on && anyEleMod(data, a.modId);

/**
 * お題を取り込む時 (16:00 の台本) に一般の火・冷気・雷耐性の狙いを「いずれか」で持つ (D-06e、スイッチ dailyEleAll。オーナー 11-21「自動で取得した瞬間にいずれか　に変えてね」)。
 * 印 anyEle を足し、字も「いずれかの元素耐性 (幅)%」に。modId は元の元素のまま (段の幅の鍵・古い画面の読み)。カオス・全て・2 元素・冒涜は今のまま。スイッチが切れている間はそのまま
 */
export function eleAnyAims<A extends { modId: string; ja: string; en: string; anyEle?: 1 }>(data: PatchData, aims: readonly A[]): A[] {
  if (!flag("dailyEleAll" as Flag)) return [...aims];
  return aims.map((a) => (!a.anyEle && anyEleMod(data, a.modId) ? { ...a, anyEle: 1 as const, ja: eleAnyText(a.ja), en: eleAnyText(a.en) } : a));
}

/**
 * 「いずれか」で数える狙いのうち、品の MOD で埋まらない物 (段の厳しい順に割り当て。段が入れ子なので、厳しい狙いから届く MOD を 1 つずつ取れば足りるかが決まる)。
 * hit = 1 つの MOD が 1 つの元素の狙いに当たるか (daily-cost の dailyHit)。同じ元素の MOD を 2 つの狙いに使わない
 */
export function eleUnmet<A extends { modId: string; tier: number }>(data: PatchData, mods: readonly StageMod[], aims: readonly A[], hit: (m: StageMod, a: { modId: string; tier: number }) => boolean): A[] {
  const used = new Set<number>(), miss: A[] = [];
  for (const a of [...aims].sort((x, y) => x.tier - y.tier)) {
    const ids = anyEleIds(data, a.modId);
    const i = mods.findIndex((m, k) => !used.has(k) && ids.some((id) => hit(m, { modId: id, tier: a.tier })));
    if (i < 0) miss.push(a);
    else used.add(i);
  }
  return aims.filter((a) => miss.includes(a));
}

/**
 * 完成を押した時の訳 (D-35b ③) の狙いの名前: 「いずれか」で数える狙いは元素の語を「いずれかの元素耐性」に (完成形のカードと同じ字、番号は付けない。D-06c ⑥、スイッチ dailyEleReason)。
 * text = 木の狙いの短い名前 (aimShort)。それ以外の狙い・スイッチが切れている間はそのまま
 */
export const eleMissText = (data: PatchData, a: { modId: string }, text: string): string => (flag("dailyEleReason" as Flag) && eleAim(data, a) ? eleAnyText(text) : text);

/**
 * D-06d (スイッチ dailyEleAll、オーナー 11-21「…それぞれ耐性を選ばせる必要ないよ」): フラクチャーを選ぶ画面も「いずれか」で見せ、押した行はそのまま ✦ (元素は選ばせない)。
 * 品に固める MOD はその行のお題の元の元素、木の完成形の ✦ は「いずれか」の ✦ (eleGoals)
 */
export const eleAllOn = (): boolean => on && flag("dailyEleAll" as Flag);

/**
 * お題の完成形のカード (一覧・締めた日の DailyAimCard、フラクチャーを選ぶ画面) の「いずれか」の行の札 (D-06c ④・D-06d ①)。カードの行は 1 か所ここで作る。
 * ✦ の狙い (fractured) と「いずれか」で数えない狙いは元素のまま。行が無ければ null
 */
export function eleCardTags(data: PatchData, aims: readonly { modId: string; tier: number; ja: string; en: string }[], fractured?: readonly boolean[]): Map<string, RowTag> | null {
  const rows = aims.filter((a, i) => !fractured?.[i] && anyEleMod(data, a.modId)).sort((x, y) => x.tier - y.tier);
  const n = rows.length;
  if (!n) return null;
  const title = n > 1 ? tr(`火・冷気・雷耐性のうち違う元素 ${n} つが段以上で完成`, `${n} different elements among fire / cold / lightning at this tier or better`) : tr("火・冷気・雷耐性のどれか 1 つが段以上で完成", "Any one of fire / cold / lightning at this tier or better");
  return new Map(rows.map((a): [string, RowTag] => [a.modId, { text: eleAnyText(tr(a.ja, a.en)), replace: true, tone: "info", title }]));
}

/**
 * お題の木の完成形の狙いを「いずれか」に (冒涜で付ける物は元素のまま)。✦ の狙いは D-06d (dailyEleAll) の間は「いずれか」の ✦
 * (シミュで「いずれか」を ✦ で付けた形 = S-10h ①、品に固める MOD はお題の元の元素のまま)、スイッチが切れている間は元素のまま (D-06c ②)。
 * 今のお題が忍者産でない・データが無い時はそのまま
 */
export function eleGoals(list: Aim[], data: PatchData | null | undefined = topicData): Aim[] {
  if (!on || !data) return list;
  const fr = eleAllOn();
  const conv = list.map((a) => ((fr || !a.fractured) && a.via !== "desecrated" && anyEleMod(data, a.modId) ? { ...a, anyEle: 1 } : a));
  return conv.some((a) => a.anyEle) ? tidyGoals(data, conv) : list;
}
