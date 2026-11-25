/**
 * tree-fail.ts — 失敗した時 (外れ・狙いが消えた・外れが消えた・打った後) の箱の「どこへ・なぜ」の文と、回した結果の 1 行
 * (2026-10-26 オーナー「失敗時の挙動をかなりしっかり作りこまないとダメだね」の案 2。PC の箱・スマホの結果の行と重ね窓で同じ文)。
 * 木の作りと回し方は変えない (文はどれも今の setBack・autoBack・settle・stuckWhy を読むだけ)。決めは notes/2026-10-26-failure-behavior.md
 */
import { MATCH, RESTART } from "../../../services/simulator/tree/tree-shape";
import { boxAims, GAP_Y, type TreeBox, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import type { TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { backTargetsOf } from "./tree-merge";
import { tr } from "../../../i18n/lang";
import { depthRows } from "../../../services/simulator/tree/tree-row-tops";
import { mergedSameRow } from "../../../services/simulator/tree/tree-merge-open";
import { sampleOf } from "../../../services/simulator/tree/tree-sample";
import { craftStage as s } from "../../../state/craft-stage";
import { addsRandomMod } from "../../../services/simulator/tree/tree-hands";
import { veilPick } from "../../../services/simulator/tree/tree-veil";
import { flag } from "../../../web/release-flags";
import { hitSide, pointsOnly } from "../../../services/simulator/tree/tree-same";

/** 箱の段 (始まり = 1 段目、画面の段の並び。戻り方の文は全部「n 段目へ戻る」、10-26 オーナー「始めに戻るはなんかややこしい話だから普通にどこに戻るかいつも通り書く」「1段目へ戻るとかにするか？全て、矢印は違うから段が同じもどり方でも」) */
export function stepOf(doc: TreeDoc, id: string): number {
  // 画面の段 (箱の高さ ÷ 段の間)。親をたどる深さではない (整列は揃った狙いの数で段を分けるので、深さ 2 の箱が 3 段目に並ぶ)
  // 行の高さを詰めた後  は高さで割れないので、親からの深さ (行は深さ = tidyUnder) で数える
  { const r = depthRows(doc).get(id); if (r != null) return r + 1; }
  const b = doc.boxes[id], s = doc.boxes.start;
  return b && s ? Math.max(1, Math.round((b.y - s.y) / GAP_Y) + 1) : 1;
}
/**
 * 行き先が from の箱より前の段でない (同じ段・後ろの段・別の枝の先) = 「進む」(S-87d。10-29 深夜オーナー「戻るはその段の前へ戻るとき、それ以外は進むだね」)。
 * from が無い・始まりへ・スイッチが閉じている時は今までどおり「戻る」
 */
export const isForward = (doc: TreeDoc, from: string | undefined, to: string): boolean => !!from && to !== "start" && stepOf(doc, to) >= stepOf(doc, from);
/**
 * 戻りの箱の下の行 = いつも行き先の箱の名前 (10-22 オーナー「続きからって選択肢選べんでしょ、そもそも白紙の状態からこうなるはず」)。
 * 前の版の「形の合う箱へ」(MATCH) も行きうる箱の名前で出す (複数なら「○○ ほか n か所」)。PC の木と見るだけの全体図で同じ文
 */
export function backLabelOf(doc: TreeDoc, b: TreeBox): string {
  if (b.back === RESTART) return tr("作り直し", "Start over");
  const to = backTargetsOf(doc, b.id);
  if (!to.length) return b.back === MATCH ? tr("行き先の箱が無い", "No box to go to") : "";
  // 形の合う箱へで行き先が幾つか = 段を並べる (「1・2 段目へ戻る」、routeText と同じ文。10-27 オーナーの決め (a))
  if (b.back === MATCH && to.length > 1) return (routeText(doc, b.id) ?? "").replace(/^↩ /, "");
  const one = `${backText(doc, b.id, to[0]!)}${qualityNote(doc, b.id)}`;
  return to.length > 1 ? tr(`${one} ほか ${to.length - 1} か所`, `${one} +${to.length - 1} more`) : one;
}
/** 行き先の印: 戻る = ↩、進む = → (S-87d) */
export const routeArrow = (doc: TreeDoc, from: string | undefined, to: readonly string[]): string => (to.length && to.every((x) => isForward(doc, from, x)) ? "→" : "↩");
/** 「n 段目へ戻る」(英語は GLOSSARY に無いので案 Back to step n、notes/2026-10-26-failure-behavior.md)。from を渡すと前の段でない行き先は「n 段目へ進む」(S-87d) */
export const stepBackText = (doc: TreeDoc, to: string, from?: string): string => { const n = stepOf(doc, to); return isForward(doc, from, to) ? tr(`${n} 段目へ進む`, `Go to step ${n}`) : tr(`${n} 段目へ戻る`, `Back to step ${n}`); };
/** 再度挑戦 = 戻り先の箱の手が、この箱を出した手と同じ (同じ手をもう一度打ちに戻る。外れのカオスを打ち直す・狙いが残った消去など。10-26 オーナー「狙い残った時とかの日本語は、再度挑戦にしたら分かりやすいかな」) */
export function isRetry(doc: TreeDoc, id: string): boolean {
  const b = doc.boxes[id], p = b?.parent ? doc.boxes[b.parent] : undefined;
  // 形の合う箱へ (10-27 オーナーの決め (a)) は、行きうる箱が全部同じ手の時
  if (b?.back === MATCH) { const to = backTargetsOf(doc, id).map((x) => doc.boxes[x]); return !!p?.hand && !!to.length && to.every((x) => x?.hand?.currency === p.hand!.currency); }
  const to = b?.back ? doc.boxes[b.back] : undefined;
  return !!p?.hand && !!to?.hand && to.hand.currency === p.hand.currency;
}
/** 戻りの札の文: 「n 段目へ戻る」、再度挑戦なら「再度挑戦 · n 段目へ戻る」(英語の案は Retry · Back to step n、notes/2026-10-26-failure-behavior.md) */
export function backText(doc: TreeDoc, id: string, to: string): string {
  // (案 S-51g、スイッチ sameOnce) 同じ中身の本体を指すだけの札 (当たりの合流・同じ枠のまとめ) は文を 2 つに: 「n 段目の箱へ」(同じ段・先) /「n 段目へ戻る」(前の段、S-87d)
  if (flag("sameOnce") && sameJoin(doc, id, to)) { const n = stepOf(doc, to); return isForward(doc, id, to) ? tr(`${n} 段目の箱へ`, `To the box at step ${n}`) : tr(`${n} 段目へ戻る`, `Back to step ${n}`); }
  // 当たりの箱を別の道の同じ状態の当たりの箱へまとめた (tree-shape の joinSameHit、10-26 夜) は戻りでなく合流
  if (doc.boxes[id]?.out === "hit" && doc.boxes[id]?.back !== MATCH && doc.boxes[to]?.out === "hit") { const n = stepOf(doc, to); return tr(`同じ中身の箱の続きへ (${n} 段目)`, `Continues from the same-content box (step ${n})`); } // 11-12 に替えた (S-87。前の「同じ MOD 群のため統合」は削減の枠の「同じ」と同じ字で読み違えた)
  // 同じ段の同じ枠へまとめた箱 (S-66、11-11): 親の真下に描き「同じ枠へ (n 段目)」
  if (doc.boxes[id] && mergedSameRow(doc, doc.boxes[id]!)) { const n = stepOf(doc, to); return tr(`同じ枠へ (${n} 段目)`, `Same box (step ${n})`); }
  const step = stepBackText(doc, to, id);
  return isRetry(doc, id) ? tr(`再度挑戦 · ${step}`, `Retry · ${step}`) : step;
}
/** 箱の行き先の札の印: 当たりどうしの統合と前の段でない行き先は →、ほかは ↩ (PC の箱の札、S-87・S-87d) */
/** 同じ中身の本体への合流の札 (当たりどうしの統合 S-87・同じ段の同じ枠のまとめ S-66) */
function sameJoin(doc: TreeDoc, id: string, to: string): boolean {
  const b = doc.boxes[id];
  if (!b) return false;
  // (案 S-51g) 指すだけの当たり・打った後 (手・完成・下の無い ↩ だけの箱) も同じ中身の本体への合流
  if (flag("sameOnce") && hitSide(b) && b.back !== MATCH && pointsOnly(b)) return true;
  return (b.out === "hit" && b.back !== MATCH && doc.boxes[to]?.out === "hit") || mergedSameRow(doc, b);
}
export function boxArrow(doc: TreeDoc, id: string): string {
  const b = doc.boxes[id];
  if (flag("sameOnce") && b?.back && b.back !== RESTART && sameJoin(doc, id, b.back)) return isForward(doc, id, b.back) ? "→" : "↩"; // (案 S-51g) 前の段への合流は ↩
  if (b?.back && b.out === "hit" && doc.boxes[b.back]?.out === "hit") return "→";
  return b?.back === RESTART ? "↩" : routeArrow(doc, id, backTargetsOf(doc, id));
}
/** 戻りの種類 (戻り方 5 つのうち戻る 3 つと、自動・形の合う箱。次の手・完成は戻りでない) */
export type RouteKind = "retry" | "start" | "auto" | "other" | "match" | "restart" | "none";
export function routeKind(doc: TreeDoc, id: string): RouteKind {
  const b = doc.boxes[id];
  if (!b?.back) return "none";
  if (b.back === RESTART) return "restart";
  if (b.back === "start") return "start";
  if (b.back === MATCH) return "match";
  if (b.back === b.parent) return "retry";
  return b.autoBack ? "auto" : "other";
}

/** 行き先の見本と品質が違う箱の添え書き「 · 品質 40% のまま」(S-50c。品質は箱の比べに入らない S-60b ので、持ったまま行くと文で見せる)。同じなら空 */
export function qualityNote(doc: TreeDoc, id: string): string {
  const d = s.data.value;
  if (!d) return "";
  const q = (x: string): number => sampleOf(d, doc, x, 1).item?.quality ?? 0;
  const mine = q(id);
  return backTargetsOf(doc, id).some((x) => q(x) !== mine) ? tr(` · 品質 ${mine}% のまま`, ` · keeps ${mine}% quality`) : "";
}

/**
 * 箱の行き先の文 (戻りがある箱だけ。無ければ null)。名前は渡した name で (PC は箱の札の名前、スマホは道の名前)。
 * name を渡さなければ行き先の名前を省く (PC の箱は下の札に名前がある)。例: 「↩ 3 段目へ戻る」(スマホは「↩ 3 段目へ戻る: 当たり ライフ」)
 */
export function routeText(doc: TreeDoc, id: string, name?: (id: string) => string): string | null {
  const b = doc.boxes[id], k = routeKind(doc, id);
  if (!b || k === "none") return null;
  const to = backTargetsOf(doc, id);
  if (k === "restart") return tr("↩ ベースから作り直し", "↩ Start over from a new base");
  if (!to.length) return tr("↩ 形の合う箱が無い (回すとここで止まる)", "↩ No box of the same shape (runs stop here)");
  const note = qualityNote(doc, id);
  // 同じ段の同じ枠へまとめた箱 (S-66): 親の真下に描き、行き先は「→ 同じ枠へ (n 段目)」(11-11 オーナー「線がごちゃつくよりいいな　採用で」)
  if (mergedSameRow(doc, b)) return tr(`→ 同じ枠へ (${stepOf(doc, to[0]!)} 段目)${note}${name ? `: ${name(to[0]!)}` : ""}`, `→ Same box (step ${stepOf(doc, to[0]!)})${note}${name ? `: ${name(to[0]!)}` : ""}`);
  // 形の合う箱へ (10-27 (a)) は統合でなく「n 段目へ戻る」(来た道で形が違い、同じ MOD 群とは限らない)
  if (b.out === "hit" && k !== "match" && to.every((x) => doc.boxes[x]?.out === "hit")) return `→ ${backText(doc, id, to[0]!)}${note}${name ? `: ${to.map(name).join(tr("・", ", "))}` : ""}`;
  // 戻り方の文は全部「n 段目へ戻る」(同じ手をもう一度・始め・自動・選んだ箱も。どの箱かは矢印で分かる)。スマホは矢印が無いので行き先の名前を添える
  const steps = [...new Set(to.map((x) => stepOf(doc, x)))].sort((a, b) => a - b);
  const names = name ? `: ${to.map(name).join(tr("・", ", "))}` : "";
  const head = isRetry(doc, id) ? tr("再度挑戦 · ", "Retry · ") : "";
  // 行き先が全部前の段でない時は「→ n 段目へ進む」(S-87d)
  if (routeArrow(doc, id, to) === "→") return tr(`→ ${head}${steps.join("・")} 段目へ進む${note}${names}`, `→ ${head}Go to step ${steps.join(", ")}${note}${names}`);
  return tr(`↩ ${head}${steps.join("・")} 段目へ戻る${note}${names}`, `↩ ${head}Back to step ${steps.join(", ")}${note}${names}`);
}

/**
 * 回した結果のその箱の 1 行 (来た人・形の合う箱へ移った人・止まった人と理由)。回していない・誰も来ない箱は null。
 * moved = 着いてから形の合う別の箱へ移った人 (tree-run の settle、矢印の先と実際に進む箱が違う時)
 */
export function runText(r: TreeRunResult | null | undefined, id: string): string | null {
  const st = r?.boxes[id];
  if (!r || !st?.reach) return null;
  const parts = [tr(`回すと ${st.reach} 人が来た`, `${st.reach} runs reached`)];
  const mv = r.moved[id] ?? 0;
  if (mv) parts.push(tr(`${mv} 人は形の合う別の箱へ移った`, `${mv} moved on to a box of the same shape`));
  const s = r.stuckAt[id] ?? 0;
  if (s) { const w = r.stuckWhy[id], why = w?.short ?? w?.reason ?? ""; parts.push(tr(`${s} 人がここで止まった: ${why}`, `${s} stopped here: ${why}`)); }
  return parts.join(tr(" · ", " · "));
}

/** 「同じ手をもう一度」の行き先 = 打つ前の箱 (親)。始まり・つなげない箱 (use-tree-link の理由あり) なら null。PC の戻り先選びの帯とスマホの ② で同じ (10-26 戻り方 5 つを揃える) */
export function retryOf(doc: TreeDoc, id: string | null, link: ReadonlyMap<string, string | null>): string | null {
  const p = id ? doc.boxes[id]?.parent ?? null : null;
  return p && p !== "start" && link.get(p) === null ? p : null;
}

/** 完成の狙い (memoAims) に無い MOD を当たりにしている箱 (完成の MOD で狙いを外しても箱は残る。知らせと箱の札、10-26 モンキー 7 の 5)。完成の狙いが無い木は数えない */
/** stones = false で置き石 (普通の手の「狙いの MOD を足す」・発現で選んだ MOD の当たりの箱、S-33・S-33f) を数えない = 箱の札 (11-16 オーナー「1外す」) */
export function orphanHits(doc: TreeDoc, stones = true): string[] {
  const goals = doc.memoAims ?? [];
  if (!goals.length) return [];
  const stoneBox = (b: TreeBox): boolean => { const h = b.parent ? doc.boxes[b.parent]?.hand : null; return !!h && (addsRandomMod(h.currency) || veilPick(h)); };
  // 「いずれかの元素耐性」の使い回しの番号 (S-10h ⑧) は札の modId が完成形と違う元素を借りるが、完成形に「いずれか」があれば狙いのうち (11-16 の直し)。単体で ☑ した元素 (eleOne、S-10h ⑩) も同じ (前は冷気・雷だけ札が付いた)
  const anyGoal = goals.some((g) => g.anyEle);
  return Object.values(doc.boxes).filter((b) => b.out === "hit" && b.aim && (stones || !stoneBox(b)) && boxAims(b).every((x) => !(anyGoal && (x.anyEle || x.eleOne)) &&!goals.some((g) => g.modId === x.modId))).map((b) => b.id);
}

