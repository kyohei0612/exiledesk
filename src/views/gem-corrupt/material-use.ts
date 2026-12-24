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
import type { DisplayCurrency } from "../../state/display-currency";

/** 数は千の区切り (答え・札の回数と同じ tidyMoney) */
const q = (x: number | null): string => tidyMoney(fmtQty(x));

/** 収支の使った物の行 (今の道) のうち、ここで読む物 */
export interface MaterialUseRow { key: string; perAttempt: number | null; auto: number; qty: number; unit: number | null; cost: number | null }

/** 今の道の行に無いか、1 回の数も n 回の数も 0 (自作して品質 23% かレベル +1 を売る道の結晶) = この道では使わない */
const unused = (r: { perAttempt: number | null; auto: number } | undefined): boolean => !r || ((r.perAttempt ?? 0) === 0 && r.auto === 0);

/**
 * 「155 回で計 620 個 · 計 1,730 高貴」(費用は単価と同じ通貨 (オーナー 12-25、cur = 欄に出ている単位)、収支の費用の欄と同じ数。単価が無い時は個数だけ)・「この道では使わない」。
 * n = 0 (予算不足などで答えが出ない時) は空 (収支も数を出さない、A-35)
 */
export function materialTotalText(rows: readonly MaterialUseRow[], key: string, n: number, sockets: 5 | 2 = 5, cur?: DisplayCurrency): string {
  const r = rows.find((x) => x.key === key);
  // 2 ソケットで売る自作の道の宝飾職人のオーブ (完全) は「2 ソケットでは使わない」(A-31s、12-24)
  if (r && unused(r) && key === "perfectJeweller" && sockets === 2) return tr("2 ソケットでは使わない", "Not used with 2 sockets");
  if (!r || unused(r)) return tr("この道では使わない", "Not used on this route");
  if (!(n > 0)) return "";
  const cnt = tr(`${q(n)} 回で計 ${q(r.qty)} 個`, `${q(r.qty)} in ${q(n)} ${n === 1 ? "try" : "tries"}`);
  return r.cost == null ? cnt : `${cnt} · ${tr("計", "total")} ${inUnit(r.cost, cur ?? unitFor([r.unit]))}`;
}

