/**
 * budget-split.ts — ヴァールの天秤の答えの「先に買う 24.9 神 · 当たり用に残す 25.1 神」と、その ? の説明 (A-31、12-28)
 * オーナー 12-28「品質23％結晶コースの予算にコラプト結晶が含まれてないから予算オーバーする時ある」→ ブラックの案「先に買う分と、当たり用に残す分を分けて出す」に「分けて出して」。
 * 助言はオーナー 12-28「レベル20の原石2個分は予算調整で残しておくといい」(予算の数は変えない、字だけ)。
 * 計算はしない: 先に買う = runUpfront (n × その回数の道の確定費用)、残す = 予算 − 先 (回数で計算の時は runCost − 先)。回数・収支・最も得は今のまま
 */
import { tr } from "../../i18n/lang";
import { rateOf } from "../../state/display-currency";
import { runUpfront } from "../../views/gem-corrupt/model";
import { inUnit, unitFor } from "./one-unit";
import { isBase } from "./route-text";
import type { RouteView, VaalWeb } from "./use-vaal-web";

/** 先に買う分と残す分 (高貴、和は予算か n 回の費用の見込み)。完成品を買う道・不足・予算が 1 回分に届かない時は null */
export function budgetSplit(v: VaalWeb, x: RouteView | null | undefined): { first: number; rest: number } | null {
  if (!x || !x.r.ok || isBase(x) || x.short || !x.run) return null;
  const first = runUpfront(x.r, x.run.attempts);
  const whole = v.compareMode.value === "budget" ? v.budgetExalted.value : x.run.cost;
  if (!Number.isFinite(first) || !Number.isFinite(whole)) return null;
  return { first, rest: Math.max(0, whole - first) };
}

/** 答えの下の 1 行「先に買う 24.9 神 · 当たり用に残す 25.1 神」(2 つの額は 1 つの単位にそろえる)。出さない時は "" */
export function splitText(v: VaalWeb, x: RouteView | null | undefined): string {
  const s = budgetSplit(v, x);
  if (!s) return "";
  const u = unitFor([s.first, s.rest]);
  return tr(`先に買う ${inUnit(s.first, u)} · 当たり用に残す ${inUnit(s.rest, u)}`, `Buy first ${inUnit(s.first, u)} · keep for hits ${inUnit(s.rest, u)}`);
}

/**
 * 残す額 = レベル 20 の原石 2 個分に 2 割の余裕を足し、その額の単位で切り上げた額 (高貴)。原石の値段が無ければ null。
 * 原石 × 2 × 1.2 (3 神 → 8 神、3.33 神 → 8 神 = オーナー 12-28「原石3神なら8神くらい」「50神あったら42神」、動画も 42 神)。字は「2 個分くらい」のまま
 */
function spareOf(v: VaalWeb): { ex: number; u: ReturnType<typeof unitFor> } | null {
  const uncut = v.g.materials.value.uncut20;
  if (uncut == null || !(uncut > 0)) return null;
  const two = 2 * uncut * 1.2;
  const u = unitFor([two]);
  const inU = two / rateOf(u);
  const up = inU >= 1 ? Math.ceil(inU - 1e-9) : Math.ceil(inU * 10 - 1e-9) / 10;
  return { ex: up * rateOf(u), u };
}

/** ? の説明 (結晶と仕上げの原石は当たりの後に買う + 原石 2 個分を残す助言)。予算が残す額より少ない時は助言の数を出さない */
export function splitHelp(v: VaalWeb): string {
  const base = tr(
    "結晶と仕上げの原石は、当たりが出てから残した分で買う。足りない時は、先に仕上げた物を売ってから。",
    "Buy the crystals and the finishing Uncut Gems from the kept part once hits come in. If it runs short, sell what you have finished first.",
  );
  const sp = spareOf(v);
  if (!sp) return base;
  const spare = inUnit(sp.ex, sp.u);
  const b = v.budgetExalted.value;
  if (v.compareMode.value === "budget") {
    if (!(b > sp.ex)) return base;
    return `${base} ${tr(
      `当たりが多い時のために、レベル 20 の原石 2 個分くらい (${spare}) を別に残しておくと安心。${inUnit(b, sp.u)} あるなら、予算は ${inUnit(b - sp.ex, sp.u)} で入れる。`,
      `In case of many hits, keeping about two Level 20 Uncut Gems (${spare}) aside is safer: with ${inUnit(b, sp.u)}, enter a budget of ${inUnit(b - sp.ex, sp.u)}.`,
    )}`;
  }
  return `${base} ${tr(
    `当たりが多い時のために、レベル 20 の原石 2 個分くらい (${spare}) を別に残しておくと安心。`,
    `In case of many hits, keeping about two Level 20 Uncut Gems (${spare}) aside is safer.`,
  )}`;
}
