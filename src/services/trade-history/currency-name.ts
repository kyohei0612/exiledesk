/**
 * 売値の通貨 (取引所の id: exalted・annul・regal など) の名前 (2026-12-21)
 *
 * 守る決まり: A-24 (通貨の名前はジンのデータから日本語で)
 * currencyName: 高貴・カオス・神は共通の短い名前 (display-currency の currencyJa)。合計・売れた物の窓で使う。
 * currencyFullName: 取引履歴の一覧の売値。公式トレードの履歴と同じ正式名 (「カオスオーブ」「神のオーブ」、12-27)。
 * どちらも取引所の id = poe2scout の ApiId (換算の rates.others と同じ当て方) → 英語名 (Text) → ジンのデータ
 * (src/i18n/currency-hover-ja.json、currency-hover.ts) の名前。引けない時は id のまま。
 */
import { currencyJa } from "../../state/display-currency";
import { marketStore } from "../../state/market-store";
import { currencyHoverOf } from "../currency/currency-hover";

/** 相場の一覧に載らないこともある 3 つの英語名 (ジンのデータの鍵になる) */
const BASE_EN: Record<string, string> = { exalted: "Exalted Orb", chaos: "Chaos Orb", divine: "Divine Orb" };

function hoverName(id: string): string | null {
  const en = BASE_EN[id] ?? marketStore.items.value.find((it) => it.ApiId === id)?.Text;
  return (en && currencyHoverOf(en)?.n) || null;
}

export function currencyName(id: string | null | undefined): string {
  if (!id) return "";
  const short = currencyJa(id);
  if (short !== id) return short;
  return hoverName(id) ?? id;
}

/** 正式名 (ジンのデータが読めるまでは短い名前) */
export function currencyFullName(id: string | null | undefined): string {
  if (!id) return "";
  return hoverName(id) ?? currencyName(id);
}
