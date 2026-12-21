/**
 * 売値の通貨 (取引所の id: exalted・annul・regal など) の名前 (2026-12-21)
 *
 * 守る決まり: A-24 (通貨の名前はジンのデータから日本語で)
 * 高貴・カオス・神は共通の短い名前 (display-currency の currencyJa)。ほかは
 * 取引所の id = poe2scout の ApiId (換算の rates.others と同じ当て方) → 英語名 (Text) → ジンのデータ
 * (src/i18n/currency-hover-ja.json、currency-hover.ts) の名前。引けない時は id のまま。
 */
import { currencyJa } from "../../state/display-currency";
import { marketStore } from "../../state/market-store";
import { currencyHoverOf } from "../currency/currency-hover";

export function currencyName(id: string | null | undefined): string {
  if (!id) return "";
  const short = currencyJa(id);
  if (short !== id) return short;
  const en = marketStore.items.value.find((it) => it.ApiId === id)?.Text;
  return (en && currencyHoverOf(en)?.n) || id;
}
