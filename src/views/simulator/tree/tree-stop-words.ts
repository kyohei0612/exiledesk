/**
 * tree-stop-words.ts — 100 人回しの止まりのカード (S-72h、スイッチ stopCard) の言葉。
 * オーナー 11-25「止まりに関してはさっきの沼るや予測不可のようにUI直してないからこっちを止まるのUIに変えてくれ。分かりやすく原因もクレ」
 * 「しかも止まる理由も全然分かりづらいし意味ないこのわかりづらさだと」。
 * 前の行は「行き先と中身が違います (プレのエッセンスの外れ 1 (見本 0))」で、何が起きて・どこで・どうすれば先へ進むかが読めなかった。
 * カードは 主役 = どの段のどの手の後で止まるか、補足 = 何が起きたか (着いた品と行き先の箱の違いを遊びの言葉で)、黄色 = どうすれば先へ進むか。
 * 違いの元は判定と同じ部品 (tree-judge の contentDiff の文、tree-run が止まった時に残す diff)。
 */
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import type { TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { stepOf } from "../../../services/simulator/tree/tree-goal-stop";
import { outWords } from "../../../services/simulator/tree/tree-out-words";
import { handLabel } from "./tree-names";
import { tr } from "../../../i18n/lang";

type Why = TreeRunResult["stuckWhy"][string];
export type StopWords = { step: number; hand: string; head: string; cause: string; fix: string; bug: boolean };

/** 結果の箱の名前 (「外れが消えた」など) */
const outWord = (doc: TreeDoc, id: string): string => { const b = doc.boxes[id], w = b ? outWords(b.out, b.junkKey) : undefined; return w ? tr(w[0], w[1]) : ""; }; // blocked は鍵で 3 つ (hand SG-08)
/** 手のある箱 (止まりの付け先が結果の箱の時はその親) */
function handBoxOf(doc: TreeDoc, at: string, w: Why | undefined): string {
  if (w?.from && doc.boxes[w.from]) return w.from;
  return doc.boxes[at]?.hand ? at : doc.boxes[at]?.parent ?? at;
}
/** 中身の違いの 1 つ (contentDiff の文) を遊びの言葉に。合わない形は元の文のまま */
export function plainDiff(s: string): string {
  const side = (x: string): string => (/^(プレ|prefix)/.test(x) ? tr("プレフィックス", "prefix") : tr("サフィックス", "suffix"));
  let m = s.match(/^(プレ|サフィ)の(エッセンス|冒涜)の外れ (\d+) \(見本 (\d+)\)/) ?? s.match(/^(\d+) (essence|desecrated) (prefix|suffix) miss \(example (\d+)\)/);
  if (m) {
    const ja = /^\d/.test(m[1]!) ? null : m;
    const sd = ja ? side(ja[1]!) : side(m[3]!), kind = (ja ? ja[2] === "エッセンス" : m[2] === "essence") ? tr("エッセンス / 合金で付いた外れ", "misses added by an essence / alloy") : tr("冒涜で付いた外れ", "desecrated misses");
    const a = ja ? ja[3]! : m[1]!, b = ja ? ja[4]! : m[4]!;
    return tr(`${sd}の${kind}が ${a} 個 (行き先の箱は ${b} 個)`, `${a} ${kind} on the ${sd} (the next box has ${b})`);
  }
  m = s.match(/^(プレ|サフィ)の外れ (\d+) \(見本 (\d+)\)/) ?? s.match(/^(\d+) (prefix|suffix) miss \(example (\d+)\)/);
  if (m) return /^\d/.test(m[1]!) ? `${m[1]} miss mods on the ${side(m[2]!)} (the next box has ${m[3]})` : `${side(m[1]!)}の外れ MOD が ${m[2]} 個 (行き先の箱は ${m[3]} 個)`;
  m = s.match(/^狙い「(.+)」が付いている$/) ?? s.match(/^has the target "(.+)"$/);
  if (m) return tr(`狙いの「${m[1]}」が付いている`, `has the target "${m[1]}"`);
  m = s.match(/^狙い「(.+)」が無い$/) ?? s.match(/^lacks the target "(.+)"$/);
  if (m) return tr(`狙いの「${m[1]}」が無い`, `lacks the target "${m[1]}"`);
  return s;
}
/** カードの言葉。at = 止まりの付け先 (stuckAt の箱) */
export function stopWords(doc: TreeDoc, at: string, w: Why | undefined): StopWords {
  const hb = handBoxOf(doc, at, w), h = doc.boxes[hb]?.hand, step = stepOf(doc, hb), hand = h ? handLabel(h) : outWord(doc, hb);
  const bug = !!w?.bug, to = w?.to && doc.boxes[w.to] ? w.to : null;
  if (w?.diff?.length && to) {
    const what = w.diff.map(plainDiff).join(tr("・", ", ")), dest = tr(`${stepOf(doc, to)} 段目「${outWord(doc, to)}」`, `step ${stepOf(doc, to)} "${outWord(doc, to)}"`);
    return { step, hand, bug, head: tr(" の後、行く箱が無く止まる", ": runs stop with no box to go to"),
      cause: tr(`打った後の品が ${what} の形になる人がいる。行き先の ${dest}の箱はこの形ではなく、同じ形の箱もツリーに無い`, `Some runs end up with ${what}. The next box at ${dest} has a different shape, and no box in the tree matches`),
      fix: tr("ツリーの作り方では直せないサイトの不具合。「不具合を送る」で送ってください", "A site bug you can't fix by editing the tree. Use \"Send bug\"") };
  }
  const short = w?.short ?? w?.reason ?? "";
  return { step, hand, bug, head: tr(" の後で止まる", ": runs stop after this"), cause: short,
    fix: bug ? tr("ツリーの作り方では直せないサイトの不具合。「不具合を送る」で送ってください", "A site bug you can't fix by editing the tree. Use \"Send bug\"") : w?.open ? tr("この箱の次の手か ↩ を決めると先へ進む", "Set the next craft or a ↩ for this box to continue") : tr("この手を替えると先へ進む", "Change this craft to continue") };
}
/** 要望の窓へ入れる文 (何が起きたか・どこで・木の URL は要望に付く) */
export function stopReport(doc: TreeDoc, at: string, w: Why | undefined, n: number, all: number): string {
  const s = stopWords(doc, at, w);
  return tr(`${all} 人回すと ${n} 人が止まった: ${s.step} 段目「${s.hand}」${s.head.trimStart()}。${s.cause}。止まり方: ${w?.short ?? w?.reason ?? ""}`,
    `${n} of ${all} runs stopped: step ${s.step} "${s.hand}"${s.head}. ${s.cause}. How: ${w?.short ?? w?.reason ?? ""}`);
}
