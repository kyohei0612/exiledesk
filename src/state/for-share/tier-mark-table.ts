/**
 * tier-mark-table.ts — 棚の札の格の印の表 (shared-ui U-13d。12-04 決まりの機械管理を強くする、デザイン部長。オーナー 12-04「あ、い」)。
 * 正はこの表 1 枚。ShelfButton.vue が引き、紙 shared-ui.md の U-13d の表は台本 scripts/shared-ui-table.mjs がここから作る (手で書き換えない)。
 * カレンシーの強さ (エンジンの parseKey の strength) を足すと、ここに棒の数を書くまで型が通らない。
 * import を持たない (台本が node で直に読むため。型は import type だけ)。
 */
import type { ParsedKey } from "../../services/craft-stage/engine";

type CurrencyStrength = Extract<ParsedKey, { type: "currency" }>["strength"];

/** カレンシーの強さの並び (紙の並び) */
export const CURRENCY_STRENGTHS = ["base", "greater", "perfect"] as const satisfies readonly CurrencyStrength[];

/** カレンシーの格の印 = マスの右下の縦の棒の数 (オーナー 11-12「上級は2縦完全は3縦」)。ふつうは無し */
export const CURRENCY_BARS: Record<CurrencyStrength, number> = { base: 0, greater: 2, perfect: 3 };

export interface TierBadge {
  /** 紙に出す種類 */
  group: "カレンシー" | "エッセンス" | "骨";
  ja: string;
  en: string;
  /** 字の色 (Tailwind の class) */
  cls: string;
}

/**
 * 字の札。鍵 = カレンシーは強さ・エッセンスは essence:<段>・骨は鍵そのもの。
 * カレンシーは棒を出す時は札を出さない (棒が 0 の時・nobadge / corner の時の扱いは ShelfButton)。骨とエッセンスは棒の形が無いので字の札のまま
 */
export const TIER_BADGES: Readonly<Record<string, TierBadge>> = {
  greater: { group: "カレンシー", ja: "上級", en: "Greater", cls: "text-sky-300" },
  perfect: { group: "カレンシー", ja: "完全", en: "Perfect", cls: "text-amber-300" },
  "essence:lesser": { group: "エッセンス", ja: "レッサー", en: "Lesser", cls: "text-white/60" },
  "essence:greater": { group: "エッセンス", ja: "グレーター", en: "Greater", cls: "text-sky-300" },
  "essence:perfect": { group: "エッセンス", ja: "パーフェクト", en: "Perfect", cls: "text-amber-300" },
  /*
   * レアに 1 つ足す物 (パーフェクトエッセンス・合金・ブリーチ・アビスのエッセンス) の字の札は、段 (パーフェクト) でなく付く MOD の側 = 鍵 side:<側>
   * (スイッチ shelfSide、U-13d。オーナー 12-04「パーフェクトじゃなくてサフィかプレかのどっちかがいい」「パーフェクトなのレアになった瞬間分かる」)。
   * 側はデータで決まる (鍵の MOD の種類。12-04 に全 67 ベースで数え、同じベースで同じ名前が両側になる物は 0)。英語は GLOSSARY の狭い所の形。色はステージの側の色。
   * 上の essence:perfect は側が分からない時とスイッチを閉じた時の札
   */
  "side:prefix": { group: "エッセンス", ja: "プレ", en: "Pre", cls: "text-stage-prefix" },
  "side:suffix": { group: "エッセンス", ja: "サフィ", en: "Suf", cls: "text-stage-suffix" },
  desecrate_ancient: { group: "骨", ja: "古びた", en: "Ancient", cls: "text-sky-300" },
  desecrate_altered: { group: "骨", ja: "変質", en: "Altered", cls: "text-fuchsia-300" },
};
