/**
 * tree-merge.ts — 戻りの矢印だけの箱 (↩ 行き先の箱の名前・↩ 始めに戻る) から行き先へ流れ込む線 (2026-10-22 オーナー「やってる事が同じ枠ってあるじゃん、
 * 統合できないの? 枠も線も減るでしょ」)。中のデータ (木の形・精査・100 人回し・消した時に下が消える動き) は変えず、見え方だけ。
 *
 * 戻りの矢印だけの箱 = 次の手が無く、戻りの矢印だけの箱。その先は「今のアイテムの形と同じ箱」= もうある箱なので、箱の下の真ん中から
 * 行き先の箱の打つ手の札へ線を流し込む。行き先が同じ線は途中で 1 本に束ねる (tree-lines の bundle)。
 * 行き先の判定は回す時と同じ「箱どうし」の判定 (tree-judge の fitsBox、同じ形の決まりは docs/spec/sim-tree.md の S-60〜S-64)。
 * 戻りの線は既定で出さず、乗せた箱の線だけ (帯の「線を全部表示」で全部)。オーナー 10-22 に案 A を選んだ (いつも淡く出す案 B は消した)。
 * 結果の見せ方は 10-22 オーナーが「全部普通の箱」を選んだ (前は箱を描かず小さな札にしていた。「何で表示が違うんですか」で札を消した)
 */
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { mergedAway, mergedSameRow } from "../../../services/simulator/tree/tree-merge-open";
import { MATCH, RESTART } from "../../../services/simulator/tree/tree-shape";
import { effectOf } from "../../../services/simulator/tree/tree-hands";
import { judgeOf } from "./tree-hand-plan";
import type { BackReq, Pos } from "./tree-lines";

/** 戻りの行き先の箱 (決めた箱 1 つ。前の版の形の合う箱へ = 行きうる形の箱を全部、作り直しは無し) */
export function backTargetsOf(doc: TreeDoc, id: string): string[] {
  const b = doc.boxes[id];
  if (!b?.back || b.back === RESTART) return [];
  // 前の版の「形の合う箱へ」の行き先は、中身の同じ手のある箱 (箱どうしの判定。データを読み込む前は判定が無いので行き先なし)
  const j = b.back === MATCH ? judgeOf(doc) : null;
  const to = b.back === MATCH ? (j ? Object.values(doc.boxes).filter((t) => !!t.hand && j.fitsBox(id, t.id)).map((t) => t.id) : []) : [b.back];
  return [...new Set(to)].filter((x) => !!doc.boxes[x]);
}

/**
 * 完成の箱に次の手を付けた時、同じ形 (付いている狙いの組。tree-shape の heldSets が 1 通りに決まる物、S-60) の完成の箱はその箱へ戻す (完成の印は外す)。
 * 10-22 オーナー「サフィに 3 MOD 付いた時点で、そこから先は全て同じルート…どれか 1 つから伸ばす時に自動でつながるように」。
 * 見本の 3 つの完成の枝は、300 人で完成の時点のプレフィックス・空きが全員同じ (scripts/_tree-done-shape-probe)
 */
export function joinSameShape(doc: TreeDoc, id: string): void {
  const b = doc.boxes[id];
  // 完成だった当たりの箱から伸ばした時だけ (前はどの箱に手を付けても動き、消去を付けた外れの箱へ完成の箱が黙ってつながった、10-22 靴・手袋を白紙から組んで見つけた)
  if (!b?.hand || !b.done || b.out !== "hit") return;
  // 完成の印を外すだけ。同じ形の完成の箱をここへつなぐのはやめた (当たりの箱には自動の矢印を引かない、10-26 オーナー「狙いがついたら再挑戦おかしくね、狙いついたらシンプルにプラスボタンじゃない？」)
  b.done = null;
}

/** 戻りの矢印だけの箱 (始まりは除く)。合流の線の出元 */
function mergeIds(doc: TreeDoc): Set<string> {
  // 同じ段の同じ枠へまとめた箱 (S-66) からは引かない (描かない箱は親の線がまとめ先へ入り、描く箱は下の札「→ 同じ枠へ (n 段目)」で示す。11-11)
  // 描いているまとめた箱からも引く (乗せた時だけ緑で出す、S-145)
  return new Set(Object.values(doc.boxes).filter((b) => b.back && !b.hand && !b.outs.length && b.parent && (!mergedSameRow(doc, b) || !mergedAway(doc, b))).map((b) => b.id));
}

/**
 * 合流の線 1 本 (箱 → 行き先)。fwd = 同じ段のまとめ (→ 同じ枠へ、緑)、back = ↩ (当たり・打った後も、青。sim-rules-layout E9 ⚠7 勧)、
 * join = 当たりの箱を同じ状態の当たりの箱へまとめた「同じ MOD 群のため統合」(いつも実線・つながりの印、道は joinPath。10-27 オーナー)
 */
export interface MergeLine { id: string; from: string; to: string; parent: string; kind: "fwd" | "back" | "join"; /** join の印を置く所 */ mark?: { x: number; y: number }; /** 出元の親が全部消えてよい消去の手の箱 (消去の直線の途中。親に乗せても光らせない) */ viaStrip?: boolean }

/**
 * 合流の線の頼み (tree-lines の routeBacks へ)。戻りの矢印だけの箱の下の真ん中から出て、行き先の箱の枠 (横の辺の真ん中) へ入る。
 * 出元が行き先より右なら右の辺 (flip)、左なら左の辺。10-25 オーナー「枠に返すような線じゃなかったっけ」(前は行き先の打つ手の札の左の端へ入れ、札の高さまで上って箱を囲んで見えた)。
 * pos = 箱の位置と大きさ (引っ張り中はその位置)
 */
export function mergeReqs(doc: TreeDoc, pos: (id: string) => Required<Pos>): { reqs: BackReq[]; lines: MergeLine[] } {
  const reqs: BackReq[] = [], lines: MergeLine[] = [];
  for (const id of mergeIds(doc)) {
    const b = doc.boxes[id]!, p = pos(id);
    for (const t of backTargetsOf(doc, id)) {
      const to = pos(t);
      const lid = `${id}>${t}`;
      // 統合 (当たり → 当たり) は戻りの線の道でなく、向き合う辺どうしを箱を避けて結ぶ (joinPath を呼ぶ側で)
      if (b.out === "hit" && doc.boxes[t]?.out === "hit") { lines.push({ id: lid, from: id, to: t, parent: b.parent!, kind: "join" }); continue; }
      const flip = p.x + p.w / 2 > to.x + to.w / 2;
      // 行き先へは箱の上の、段の間の空いた高さ (箱の上 24) で入る。箱の上の端の高さは同じ段のほかの箱で塞がり、木の外を大回りした (10-28 夜オーナー「水色の…ふるい感じのきょどう」)。前は箱の横の辺の真ん中 = MOD の行に刺さった
      reqs.push({ id: lid, from: p, to, end: { x: flip ? to.x + to.w - 24 : to.x + 24, y: to.y - 24 }, start: { x: p.x + p.w / 2, y: p.y + p.h }, flip });
      const ph = doc.boxes[b.parent!]?.hand;
      lines.push({ id: lid, from: id, to: t, parent: b.parent!, kind: mergedSameRow(doc, b) ? "fwd" : "back", ...(ph && effectOf(ph.currency) === "remove" && ph.keep && !ph.keep.length ? { viaStrip: true } : {}) });
    }
  }
  return { reqs, lines };
}

// 統合の線の道 (joinPath) は裏の作業員でも読むので、重い読み込みの無い tree-join-path.ts に分けた (12-04、スイッチ lineWorker)
export { joinPath } from "./tree-join-path";
