/**
 * route-text.ts — ヴァールの天秤 (Web) の ③ の札 (RouteCards) と「他の結果」(RouteMore) で一緒に使う字 (U-49g、12-22 練り直し デザイン部長)
 * 計算はしない (数はジェム部長の budgetRisk・roi の結果を use-vaal-web の RouteView で受けるだけ)
 */
import { tr } from "../../i18n/lang";
import { tidyMoney } from "../../views/gem-corrupt/ui";
import { currencyJa } from "../../state/display-currency";
import { unlistedNeed, type RouteId, type RouteResult, type SaleSlot, type UnlistedNeed } from "../../views/gem-corrupt/model";
import { inUnit, unitFor } from "./one-unit";
import type { RouteView, VaalWeb } from "./use-vaal-web";

/**
 * 道の短い名前 (答えの下の道の一覧で、幅 560 以下だけ。長い名前は 1 行に入らず「…品…」で切れて違いが読めなかった、12-27)。
 * 長い名前は routeLabel (model-routes.ts) が正で、ここは言い換えだけ
 */
export function routeShort(id: RouteId): string {
  switch (id) {
    case "craft": return tr("自作 · 両方結晶", "Craft · crystal both");
    case "craftPlain": return tr("自作 · 両方売る", "Craft · sell both");
    case "craftMix": return tr("自作 · +1 売り · 23% 結晶", "Craft · sell +1 · crystal 23%");
    case "buy21": return tr("21 を買って結晶", "Buy 21 + crystal");
    case "buy23": return tr("23% を買って結晶", "Buy 23% + crystal");
    case "buyFinished": return tr("完成品を買う", "Buy finished");
  }
}
/** 完成品を買う道 = 0 の基準 (札は出さない、12-22) */
export const isBase = (x: RouteView): boolean => x.r.id === "buyFinished";
/** 予算が 1 回分に届かない時の言い方 (英語は "Not enough budget"、12-22 3 回目の確かめ)。予算が空・0 の時は「予算を入れてください」(12-23 予算を手で打つ形に) */
export const overBudget = (v?: VaalWeb): string => (v?.budgetEmpty.value ? tr("予算を入れてください", "Enter a budget") : tr("予算不足", "Not enough budget"));
/** 英語の回数の単数・複数 ("1 try" / "2 tries") */
export const triesEn = (n: number): string => (n === 1 ? "try" : "tries");
const byBudget = (v: VaalWeb): boolean => v.compareMode.value === "budget";
/** 回数・個数も千の区切り (予算が大きく単価が小さいと「約 32938 回」と出ていた、12-22 総当たり2) */
const cnt = (n: number): string => tidyMoney(String(n));
/** 「2,000 高貴」= 打った数と単位のまま (千の区切りは tidyMoney、12-22 総当たり2 = I と同じ)。空・0 は「—」 */
export const budgetText = (v: VaalWeb): string => {
  const t = v.budgetTyped.value;
  return t.v != null && t.v > 0 ? tidyMoney(`${t.v} ${currencyJa(t.c)}`) : "—";
};
/**
 * 「10 回やると」「予算 100 神 で 最大 6 回」(回数で計算 / 予算で計算。予算は道ごとに 1 回の費用が違うので、道ごとに回せる最大の回数 = 切り捨てを札ごとに出す。
 * オーナー 12-22「予算と回数どっちもいけるようにしてくれ」・12-23「期待値にはマックス回せる回数での期待値」)
 */
export function runLabel(v: VaalWeb, x?: RouteView | null): string {
  if (!byBudget(v)) return `${v.attempts.value} ${tr("回やると", triesEn(v.attempts.value))}`;
  // 道を渡したのに回数が無い = 予算が 1 回分に届かない (「… で」で切れないように、12-22 4 回目の確かめ)
  const n = x?.run
    ? tr(` で 最大 ${cnt(x.run.attempts)} 回`, `: up to ${cnt(x.run.attempts)} ${triesEn(x.run.attempts)}`)
    : x
      ? ` · ${overBudget(v)}`
      : "";
  return tr(`予算 ${budgetText(v)}${n}`, `Budget ${budgetText(v)}${n}`);
}
/**
 * n 回 (か予算の回数) でできる完成品の数 = 回数 × 完成の率 を小数点で切り捨てた整数 (budgetRisk の finishedFloor、A-31)。
 * オーナー 12-23「なら切り捨てで小数点。そしたら最低限の期待値出るやん」。0 個の時は 1 個になる回数を添える (回数が少ないと必ず赤字に出るので)。
 * 日本語はジェム部長の finishedFloorText (アプリ) と同じ字
 */
export function finishedText(x: RouteView): string {
  const k = x.run?.finishedFloor ?? 0;
  if (k > 0) return tr(`完成品 ${cnt(k)} 個 (切り捨て)`, `${cnt(k)} finished (rounded down)`);
  const one = x.run?.runsForOne;
  return one != null
    ? tr(`完成品 0 個 (切り捨て。1 個になるのは ${cnt(one)} 回から)`, `0 finished (rounded down; 1 from ${cnt(one)} ${triesEn(one)})`)
    : tr("完成品 0 個 (切り捨て)", "0 finished (rounded down)");
}
/** 計算できない道の理由 (買う物がトレードに無い = 出品なし、A-34 / 値段が欠けている = 不足) */
export const cantText = (r: RouteResult): string =>
  r.unlisted
    ? tr(`出品なし: ${r.missing.join("、")} がトレードに無いので買えない`, `Not listed: no ${r.missing.join(", ")} on trade to buy`)
    : `${tr("不足", "Missing")}: ${r.missing.join(tr("、", ", "))}`;
const SLOT_NAME: Record<SaleSlot, () => string> = {
  level21: () => tr("レベル 21", "level 21"),
  quality23: () => tr("品質 23%", "23% quality"),
  finished: () => tr("完成品", "finished"),
  other: () => tr("その他", "other"),
};
/**
 * 「ほかに値段不明の完成品 12 個 (収支に入れていない) · 1 個 41.7 神より高く売れれば黒字」
 * (出品なし、A-34。オーナー 12-25「トレードにないものはないとして扱いたいけど0神ではないから」→「この案で作る」)
 */
export function unlistedText(u: UnlistedNeed | null): string {
  if (!u) return "";
  if (u.qty === 0) {
    const names = u.parts.map((x) => SLOT_NAME[x.slot]()).join(tr("・", " / "));
    return tr(`値段不明の${names}は、この回数だと 0 個 (切り捨て)`, `Unpriced ${names}: 0 at this many tries (rounded down)`);
  }
  const what = u.parts.filter((x) => x.qty > 0).map((x) => tr(`${SLOT_NAME[x.slot]()} ${cnt(x.qty)} 個`, `${cnt(x.qty)} ${SLOT_NAME[x.slot]()}`)).join(tr("・", " + "));
  const head = tr(`ほかに値段不明の${what} (収支に入れていない)`, `Plus ${what} with no known price (not counted)`);
  const need = u.need ?? 0;
  return need > 0
    ? `${head} · ${tr(`1 個 ${inUnit(need, unitFor([need]))} より高く売れれば黒字`, `profit if each sells above ${inUnit(need, unitFor([need]))}`)}`
    : `${head} · ${tr("もう黒字なので、売れた分は上乗せ", "already in profit, so sales are extra")}`;
}
/** 道 1 つ分 (回数の無い = 予算不足の道は空) */
export const unlistedOf = (x: RouteView): string => (x.run ? unlistedText(unlistedNeed(x.r, x.run.attempts)) : "");
/** 値段不明の物が 1 個以上出来る (赤字の率が分からない) か。0 個なら売上は値段の分かる物だけなので率は出せる */
export const unpriced = (x: RouteView): boolean => !!x.run && (unlistedNeed(x.r, x.run.attempts)?.qty ?? 0) > 0;
/** 「10 回の費用」(予算の時は予算で回せる最大の回数 = 「最大 6 回の費用」) */
export function costLabel(x: RouteView, v?: VaalWeb): string {
  const n = x.run?.attempts ?? 0;
  const max = v && byBudget(v);
  return max ? tr(`最大 ${cnt(n)} 回の費用`, `Cost of up to ${cnt(n)} ${triesEn(n)}`) : tr(`${cnt(n)} 回の費用`, `Cost of ${cnt(n)} ${triesEn(n)}`);
}
/**
 * 答えの大きな数字の下の「15 回やると: 完成品 3 個 (切り捨て) · 収支の期待値」「予算 100 神 で 最大 6 回 · 完成品 1 個 (切り捨て) · 収支の期待値」
 * (オーナー 12-22「10回やって完成１つなのか２つなのかもわからんし」。1 回あたりの数は出さない)
 */
export function expLabel(v: VaalWeb, x: RouteView): string {
  const sep = byBudget(v) ? " · " : tr("", ": ");
  return `${runLabel(v, x)}${sep}${finishedText(x)} · ${tr("収支の期待値", "expected profit")}`;
}
/** 大きな数字の横の「/ 10 回」「/ 予算 100 神 (最大 6 回)」 */
export function perLabel(v: VaalWeb, x: RouteView): string {
  if (!byBudget(v)) return `/ ${v.attempts.value} ${tr("回", triesEn(v.attempts.value))}`;
  return `/ ${tr("予算", "budget")} ${budgetText(v)}${x.run ? tr(` (最大 ${cnt(x.run.attempts)} 回)`, ` (up to ${cnt(x.run.attempts)} ${triesEn(x.run.attempts)})`) : ""}`;
}
/**
 * 予算不足の理由の 1 行「予算 5 神 では レベル 21 のジェム 1 個 (…) も買えない」(買う道は買う物、自作は 1 回分の素材)。
 * 額は 1 回の期待費用 (買う物 + 結晶など)。完成品の道だけでなく全部の道で出す (12-22 3 回目の確かめ)
 */
export function shortReason(v: VaalWeb, x: RouteView, cost: string): string {
  const what: Record<string, [string, string]> = {
    buyFinished: ["完成品 1 個", "one finished gem"],
    buy21: ["レベル 21 のジェム 1 個と結晶", "one level 21 gem and a crystal"],
    buy23: ["品質 23% のジェム 1 個と結晶", "one 23% quality gem and a crystal"],
  };
  if (v.budgetEmpty.value) return tr("予算の欄に数を入れてください (0 や空では 1 回も回せない)", "Type a budget amount (0 or blank can't run a single try)");
  const [ja, en] = what[x.r.id] ?? ["1 回分の素材", "one try's materials"];
  return tr(`予算 ${budgetText(v)} では${ja} (${cost}) も買えない。予算を上げてください`, `A budget of ${budgetText(v)} can't buy ${en} (${cost}). Raise the budget`);
}
