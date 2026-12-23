/** 損益の色は共通 (utils/ev-class) から (2026-09-21) */
export { evClass } from "../../utils/ev-class";
/**
 * ui.ts — ジェムコラプトの画面で使う小物 (2026-09-19 に GemCorrupt.vue 1033 行から切り出し)
 *
 * 画面を 6 つに割ったので、どの札からも使う短い書式と定数をここに集める。
 */
import { fmtPct } from "../../utils/format-pct";
import { displayCurrency } from "../../state/display-currency";

/**
 * 額の数の部分を読みやすく (12-22 総当たり I): 千の区切り (137,755)・末尾の 0 を落とす (37.0 → 37、1.50 → 1.5)・
 * マイナスは全角の「−」(画面の「(− は損)」とそろえる)。単位や「—」はそのまま。天秤の額はみなこれを通す (アプリと Web)
 */
export function tidyMoney(s: string): string {
  return s.replace(/^([+-]?)(\d+)(?:\.(\d+))?/, (_m, sign: string, int: string, dec?: string) => {
    const d = dec ? dec.replace(/0+$/, "") : "";
    return `${sign === "-" ? "−" : sign}${int.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${d ? `.${d}` : ""}`;
  });
}

/** 表示通貨で書く (符号付きにもできる) */
export const money = (n: number | null | undefined, signed = false): string => tidyMoney(displayCurrency.money(n, { signed }));

/**
 * 費用は切り上げ / 収入は切り下げで書く (オーナー指示 2026-09-20:
 * 「基本経費は多く、収入は厳しくのスタンス」)。1 未満は 1 つ下の通貨に落としてから丸める。
 */
export const cost = (n: number | null | undefined, signed = false): string => tidyMoney(displayCurrency.money(n, { signed, round: "up" }));
export const income = (n: number | null | undefined, signed = false): string => tidyMoney(displayCurrency.money(n, { signed, round: "down" }));
/** 今の表示通貨の名前 (神 / カオス / 高貴) */
export const unit = displayCurrency.label;

/**
 * 合計用の書式。**選んだ表示通貨で固定**して出す (1 未満でも 1 つ下の通貨に落とさない)。
 * オーナー指示 2026-09-20:「素材の行は取引所の 神 / カオス で見るけど、最終の合計だけは指定カレンシーで」。
 */
export const moneyFixed = (n: number | null | undefined, signed = false): string => tidyMoney(displayCurrency.money(n, { signed, fixed: true }));

/** 確率を % で (2026-10-10 動きの揃え 5: エミュレーターと同じ書き方。utils/format-pct.ts) */
export const pct = (p: number): string => fmtPct(p);


/** 取引所の単価 (桁に合わせて小数を減らす) */
export const fmtBuy = (n: number): string => (n >= 100 ? n.toFixed(0) : n >= 1 ? n.toFixed(2) : n.toFixed(3));

/** 取得時刻 (ミリ秒) を 09/19 22:04 の形に */
export const fmtStamp = (ms: number): string => {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** 「N 回やった場合」の N (5 刻み) (オーナー指示 2026-09-13) */
/**
 * 回数のプルダウン。5 ずつ 100 まで (オーナー指示 2026-09-20:
 * 「回数は 5 ずつプルダウンに出して 100 まで出せるように」)。
 * 一覧に無い数 (収支で手入力した 37 や 120) は AttemptsSelect が足して出す。
 */
export const ATTEMPT_OPTIONS = Array.from({ length: 20 }, (_, i) => (i + 1) * 5);

/** 素材の説明 (GGG クライアント CurrencyItems.Description の日本語、2026-09-12 書き出し) */
export const MATERIAL_DESC: Record<string, string> = {
  gcp: "スキルジェムの品質を向上させる。",
  perfectJeweller: "スキルジェムに5個のサポートジェムソケットをセットする。",
  vaal: "アイテムをコラプトし、予測不能な変化を与える。",
  crystal: "コラプト状態のスキルジェムを予測不可能に変化させるか、または破壊する。",
  uncut20: "ジェムを生成するか既存のジェムのレベルをレベル20に上げる",
  baseGem: "そのジェムを作る原石。レベル 15〜20 のうち一番安い物を使う",
};

/**
 * 自分で打つ欄の入れる印 (U-31、Web と同じ見せ方、12-23 デザイン部長): 既定で値が入らず、まだ一度も打っていない欄だけに付ける。
 * 2px の破線の縁 + 外に 4px の薄い光 + 横に「ここに入れる」(11px 太字)。色は Web の天秤と同じ赤 rgb(255,107,98) (U-31) (手で直した印は琥珀の実線なので破線と色で分かれる。12-23 オーナー「おｋ」で Web にそろえた)
 */
export const TYPE_HERE_CLASS = "rounded outline-2 outline-dashed outline-offset-1 outline-[rgb(255,107,98)] shadow-[0_0_0_4px_rgba(255,107,98,0.2)]";
export const TYPE_HERE_TEXT_CLASS = "ml-2 text-[11px] font-bold text-[rgb(255,107,98)] whitespace-nowrap";
