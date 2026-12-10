/**
 * quality.ts — 品質とカタリスト (2026-09-22)
 *
 * オーナー指示:「品質とカタリストも組み込んでね」。
 *
 * ## 何が起きているか
 * 装飾品の品質は**種類つき**です。ゲームの表示は「品質 (マナモッド): +20%」で、**その種類のタグを
 * 持つ MOD だけ**が `素の値 × (1 + 品質)` に押し上げられます。だから取引所や上位プレイヤーの装備に
 * 出ている数値は**素の抽選値ではありません**。
 *
 * オーナーの実物 (マナのカタリスト 20%) で検算済み:
 *   最大マナ +218 (T1 180-189)  mana タグあり → 182 × 1.2 = 218  ✓
 *   マナ 9%       (T1 7-8)      mana タグあり →   8 × 1.2 = 9.6 → 9  ✓
 *   スピリット +50 (T1 47-50)    mana タグ無し → 素のまま  ✓
 *   スペル +3 / クリダメ 36%      mana タグ無し → 素のまま  ✓
 *
 * ## 使いどころ
 *   - **検索するとき**は素の値を使う (底上げ済みの個体も必ず引っかかる)
 *   - **読むとき**は表示値を素に戻す (そうしないとティアを高く見積もる)
 *   - **作るとき**は「素で作って、あとからカタリストで乗せる」と分けて出す
 *
 * ## 上限
 * 素は 20%。ブリーチのエッセンスか `Legacy of Serle's Grit` で 40% まで上がる。
 * どちらも**使い切ってから消せる**ので、完成品に MOD が残らないことがあります。
 *
 * ## 防具・武器は対象外 ── **クラスで弾く必要があります**
 * 防具の品質は **MOD の数値を動かしません**。素の防御値 (白いベースに元から付いている
 * アーマー / 回避 / ES) のほうを上げ、`%増加` の MOD と同じ枠に入るだけです。
 * 実物で確認済み (2026-09-22): 品質 20% の兜で `P1 [39-42]` の MOD が **42** と表示されていた。
 * 品質が乗るなら 42 × 1.2 = 50 と出るはずで、出ていない。
 *
 * **ここが罠で、タグだけ見ると弾けません。**`defences` も `life` もカタリストの種類であり、
 * 同時に防具の MOD が持つタグでもあります。だから**アイテムのクラスで弾きます**
 * (カタリストは指輪とアミュレットにしか存在しない)。
 */
import catalystData from "./catalysts.json";
import { inGroup } from "../mods/item-classes";
import type { Mod } from "../../vendor/poe2htc/engine/types";
import { lang } from "../../i18n/lang";

/** 装飾品のカタリスト 1 種 */
export interface Catalyst {
  /** クライアントの `AlternateQualityTypes.Id` (`JewelleryQualityMana` 等) */
  id: string;
  /** 対象を決めるタグ。MOD 側の `implicit_tags` に入っていれば底上げされる */
  tag: string;
  en: string;
  /** ゲーム公式の日本語名 (「神経のカタリスト」) */
  ja: string;
  /**
   * 装備の品質欄にそのまま出る文言 (「品質 (マナモッド)」)。**貼り付けから種類を読むのはこれ。**
   * カタリストの**アイテム名ではありません**。
   */
  label: { en: string; ja: string };
  /** そのタグを持つ MOD の数 (目安) */
  mods: number;
}

export const CATALYSTS: readonly Catalyst[] = (catalystData as { catalysts: Catalyst[] }).catalysts;
const BY_TAG = new Map(CATALYSTS.map((c) => [c.tag, c]));

/** 素の最大品質 (%) */
export const BASE_MAX_QUALITY = 20;
/**
 * ブリーチのエッセンス / `Legacy of Serle's Grit` で届く最大品質 (%)。
 * どちらも「最大品質を 40% にする」なので、ここが**上限そのもの**。
 */
export const RAISED_MAX_QUALITY = 40;
/**
 * **インフューザーで超過できる幅 (%)**。
 *
 * オーナーの読み 2026-09-23:「多分神殿のインフューザーじゃね」── 当たり。クライアントの効果文:
 *   ヴァールカタリストのインフューザー
 *   「指輪またはアミュレットの品質を向上させる。**最大品質を最大 10% まで超過することができる**が、
 *     一定確率でコラプト化してしまう」
 * 武器 / 防具にも同じ物があります (ヴァール鍛冶 / 秘術 / 防具職人のインフューザー)。
 *
 * **代償がある**ので、超過ぶんは「狙って作る物」ではありません。コラプトすると
 * **もうクラフトできなくなります**。
 */
export const INFUSER_OVER_QUALITY = 10;
/** 倍率の頭打ちに使う最大品質 (%)。精製されたブリーチリングの 45 (素 20 + 25) + インフューザーの超過 10 (E-70a) */
export const ABSOLUTE_MAX_QUALITY = BASE_MAX_QUALITY + 25 + INFUSER_OVER_QUALITY;

/**
 * カタリストが存在するクラス。ゲームの文面が「指輪またはアミュレットに追加する」なので、
 * 防具や武器には**そもそも種類つきの品質が無い**。
 */

/** その MOD のクラス (id の頭。`Amulets/IncreasedMana` → `Amulets`) */
const classOf = (mod: Mod): string => mod.id.split("/")[0] ?? "";

/** そのクラスにカタリストがあるか */
export function hasCatalysts(mod: Mod): boolean {
  return inGroup(classOf(mod), "ringAmulet");
}

/**
 * その MOD がこのカタリストで底上げされるか。
 *
 * **MOD 自身のタグで見ます** (family の表ではない。family には別物が同居していてタグが混ざる。
 * 2026-09-23 にキャスピへ `mana` が混ざっていた)。エッセンス / 冒涜の MOD は [[patch.ts]] の
 * `fillJewelleryTags` で同じ family の普通 MOD のタグを借りています。
 *
 * **タグが合うだけでは不十分**です。`defences` や `life` は防具の MOD も持っているので、
 * クラスを見ないと兜の MOD を割り戻してしまいます。
 */
export function boostedBy(mod: Mod, catalystTag: string): boolean {
  if (!hasCatalysts(mod)) return false;
  return (mod.tags ?? []).includes(catalystTag);
}

/** その MOD を底上げできるカタリスト (無ければ空)。防具・武器は常に空 */
export function catalystsFor(mod: Mod): Catalyst[] {
  if (!hasCatalysts(mod)) return [];
  return (mod.tags ?? []).map((t) => BY_TAG.get(t)).filter((c): c is Catalyst => !!c);
}

/**
 * 素の値 → 画面に出る値。
 *
 * 整数の MOD は切り捨て (2026-10-18 オーナー: ゲームでは宝飾品のスキルレベル +3 が品質 34% でちょうど +4 = 33% では 3。
 * 10-16 に Craft of Exile の Math.round に合わせていたが、それだと 17% で +4 になってゲームと合わない)。小数を持つ MOD はそのまま。
 * 1e-9 は 3 × 1.34 = 4.0200…01 のような誤差で境目を落とさないため
 */
export function displayedValue(raw: number, qualityPct: number): number { // E-72 品質で伸びた整数は切り捨て
  const v = (raw * (100 + qualityPct)) / 100;
  return Number.isInteger(raw) ? Math.floor(v + 1e-9) : v;
}

/**
 * 画面に出ている値 → 素の値。
 *
 * **丸めた後なので完全には戻りません。**整数の表示は、切り捨てて同じ表示になる一番小さい整数を返します
 * (品質 20% の 12 → 10、品質 34% の +4 → 3)。当てはまる整数が無ければ割った値 (「素はこれ以上」の下限)
 */
export function rawValue(displayed: number, qualityPct: number): number { // E-96 素の値への割り戻し
  if (!(qualityPct > 0)) return displayed;
  // 整数の表示は、切り捨てて同じ表示になる一番小さい整数が素 (2026-10-03: 宝飾品のスキルレベル +3 は品質 34% で +4 と出る。
  // 4 / 1.34 = 2.985 のままだと T1 (3) に届かず T2 と判定していた。SaVeQ「品質 34% で +4」)
  if (displayed > 0 && Number.isInteger(displayed)) {
    const r = Math.ceil((displayed * 100) / (100 + qualityPct) - 1e-9);
    if (displayedValue(r, qualityPct) === displayed) return r;
  }
  return displayed / (1 + qualityPct / 100);
}

/**
 * 装備の品質を踏まえて、その MOD の表示値を素に戻す。
 *
 * **そのカタリストの対象でない MOD は戻しません。**全部を割ると、底上げされていない MOD を
 * 実際より低く見積もります。`catalystTag` が分からない時 (品質はあるが種類が読めない時) は
 * `null` を渡してください ── その時は戻さず、「戻せなかった」ことが呼び出し側に分かります。
 */
export function rawValueOfMod(
  mod: Mod,
  displayed: number,
  qualityPct: number,
  catalystTag: string | null,
): { raw: number; adjusted: boolean } {
  if (!qualityPct || !catalystTag || !boostedBy(mod, catalystTag)) return { raw: displayed, adjusted: false };
  return { raw: rawValue(displayed, qualityPct), adjusted: true };
}

/**
 * 「品質 (マナモッド): +20%」のような**品質欄の表示**から種類のタグを当てる。当たらなければ null。
 *
 * 合わせるのは `label` (品質欄の文言) で、**カタリストのアイテム名ではありません**。
 * 最初はアイテム名 (「神経のカタリスト」) と突き合わせていて、装備を貼り付けても 1 件も
 * 当たりませんでした (2026-09-22 に実物で発覚)。
 *
 * 空白は詰めて比べます。クライアントの文言が「品質 (マナモッド)」と「品質(防御力モッド)」で
 * **揺れている**ためです。
 */
const squash = (s: string): string => s.replace(/\s+/g, "");
export function catalystTagFromLabel(label: string): string | null {
  const k = squash(label);
  for (const c of CATALYSTS) {
    if (c.label && (k.includes(squash(c.label.ja)) || k.includes(squash(c.label.en)))) return c.tag;
  }
  // 古い呼び出し (カタリストのアイテム名を渡していた物) も拾う
  for (const c of CATALYSTS) if (k.includes(squash(c.ja)) || k.includes(squash(c.en))) return c.tag;
  return null;
}

/** 品質の表記 (『品質 (マナモッド)』)。種類が無ければ『品質』。計算機のカードとクラフトステージの両方でこれ */
export function qualityLabelOf(tag: string | null | undefined): string {
  const k = tag ? CATALYSTS.find((x) => x.tag === tag) : undefined;
  // 英語の画面ではゲームの英語の表記 (Quality (Life Modifiers)。2026-10-10 英語版)
  if (lang.value === "en") return k?.label?.en ?? "Quality";
  return k?.label?.ja ?? "品質";
}
