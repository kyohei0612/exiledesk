/**
 * material-use.ts — 素材ごとに n 回で合計いくつ・いくら使うかを、収支の使った物の行と同じ数で言う口 (A-35・U-49g、12-23 ジェム部長)
 * オーナー 12-23「あと素材は何個なのか表示してくれ　値段だけで分からん」→「1回にとかはいらんな結局合計いくら使うかだけ知れたらおk」。
 * 数と費用は収支の使った物の行 (web/vaal/ledger-exact.ts の rows = 帳簿の行の数 (結晶・原石は runMaterialCounts の整数、
 * ほかは 1 回の数 × n、手で直した数があればその数) × 答えと同じ単価) をそのまま読む。今の道で使わない素材は「この道では使わない」。
 */
import { tr } from "../../i18n/lang";
import { fmtQty } from "./ledger-book";
import { tidyMoney } from "./ui";
import { inUnit, unitFor } from "../../web/vaal/one-unit";
import { currencyJa, rateOf, type DisplayCurrency } from "../../state/display-currency";
import type { PayPick } from "./model-types";

/** 数は千の区切り (答え・札の回数と同じ tidyMoney) */
const q = (x: number | null): string => tidyMoney(fmtQty(x));

/** 収支の使った物の行 (今の道) のうち、ここで読む物 */
export interface MaterialUseRow { key: string; perAttempt: number | null; auto: number; qty: number; unit: number | null; cost: number | null; hand?: boolean; pick?: PayPick | null }

/** 今の道の行に無いか、1 回の数も n 回の数も 0 (自作して品質 23% かレベル +1 を売る道の結晶) = この道では使わない */
const unused = (r: { perAttempt: number | null; auto: number } | undefined): boolean => !r || ((r.perAttempt ?? 0) === 0 && r.auto === 0);

/**
 * 「60 回で計 60 個 · 計 25.4 神」(費用は合計の額の適正 = 1 以上の一番大きい単位 (カオスか神)。下の「払い カオス 635 個」と 2 つで、要る個数と適正 (オーナー 12-27、12-25 の「単価と同じ通貨」を置き換え)。収支の費用の欄と同じ数・同じ単位。単価が無い時は個数だけ)・「この道では使わない」。
 * n = 0 (予算不足などで答えが出ない時) は空 (収支も数を出さない、A-35)
 */
export function materialTotalText(rows: readonly MaterialUseRow[], key: string, n: number, sockets: 5 | 2 = 5): string {
  const r = rows.find((x) => x.key === key);
  // 2 ソケットで売る自作の道の宝飾職人のオーブ (完全) は「2 ソケットでは使わない」(A-31s、12-24)
  if (r && unused(r) && key === "perfectJeweller" && sockets === 2) return tr("2 ソケットでは使わない", "Not used with 2 sockets");
  if (!r || unused(r)) return tr("この道では使わない", "Not used on this route");
  if (!(n > 0)) return "";
  const cnt = tr(`${q(n)} 回で計 ${q(r.qty)} 個`, `${q(r.qty)} in ${q(n)} ${n === 1 ? "try" : "tries"}`);
  return r.cost == null ? cnt : `${cnt} · ${tr("計", "total")} ${inUnit(r.cost, unitFor([r.cost]))}`;
}

/**
 * 払う通貨での合計「払い カオス 607 個」(オーナー 12-27「高貴180個必要なら180高貴って書いて適正で表示の2つにしようか」、A-33)。
 * 通貨は答えの道が選んだ物 (使う個数を買える一番安い通貨、収支の行の pick)。その通貨で 1 個いくら × 個数 を整数に切り上げる。
 * 通貨別の値が無い素材は今の相場の値を一番よく取引される通貨に直す。手で打った単価の行は打った単位 (handCur) で。
 * 使わない素材・回数 0・単価や通貨が分からない時は空 (欄の高さは画面が先に取る)
 */
/** 1 行を払う通貨と個数に (materialPayText・収支の行と合計が読む)。出せない時は null */
export function materialPayOf(r: MaterialUseRow | undefined, handCur: DisplayCurrency): { cur: DisplayCurrency; count: number } | null {
  if (!r || unused(r) || r.cost == null || !(r.qty > 0)) return null;
  const p = r.hand ? null : r.pick;
  const cur = r.hand ? handCur : p?.currency;
  if (!cur) return null;
  const count = p?.perUnit != null ? Math.ceil(r.qty * p.perUnit - 1e-9) : Math.ceil(r.cost / rateOf(cur) - 1e-9);
  return { cur, count };
}

/** 「払い カオス 607 個」の字 */
export function payWords(x: { cur: DisplayCurrency; count: number }): string {
  return tr(`払い ${currencyJa(x.cur)} ${q(x.count)} 個`, `pay ${q(x.count)} ${currencyJa(x.cur)}`);
}

export function materialPayText(rows: readonly MaterialUseRow[], key: string, n: number, handCur: DisplayCurrency): string {
  if (!(n > 0)) return "";
  const x = materialPayOf(rows.find((y) => y.key === key), handCur);
  return x ? payWords(x) : "";
}

/** 費用合計の行の「払い 高貴 1,200 個 · カオス 56 個 · 神 1 個」(行ごとの払う個数を通貨ごとに足す。収支、オーナー 12-27「収支のとこも何個いるか見れるようにしてくれ　適正と2つ表示で」) */
export function payTotalText(list: readonly ({ cur: DisplayCurrency; count: number } | null)[]): string {
  const sum = new Map<DisplayCurrency, number>();
  for (const x of list) if (x) sum.set(x.cur, (sum.get(x.cur) ?? 0) + x.count);
  const order: DisplayCurrency[] = ["chaos", "divine"]; // 天秤では高貴を使わない (12-27)
  const parts = order.filter((c) => sum.has(c)).map((c) => tr(`${currencyJa(c)} ${q(sum.get(c)!)} 個`, `${q(sum.get(c)!)} ${currencyJa(c)}`));
  return parts.length ? `${tr("払い", "pay")} ${parts.join(" · ")}` : "";
}
