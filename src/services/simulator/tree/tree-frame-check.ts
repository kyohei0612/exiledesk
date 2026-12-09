/**
 * tree-frame-check.ts — 最終チェックの木のチェック (end A11 ②、11-06 オーナー「全パターン通しで1回回してみてループするところないかとかのチェックを最終チェックにしたらいいんじゃね…何人とかじゃなくてツリーのチェックって名目で」)。
 * 打たずに配置の木 (tree-frame の代表の品と枝) を 1 回辿って、精査の人が通らなかった所も箱ごとに出す: 行き先の無い結果・代表の品で打てない手・完成の箱の代表が完成の条件に届かない。
 * 輪・完成に着かない道は精査の 2) (矢印を逆に辿る) がもう見ている。11-11 から最終チェックは人を回さずこれと精査の形の見方だけ (end A11 ②)。前の 30 人を残していた間の書き置き: 精査で確かめられない物 (行き先の無い結果・完成の条件) は合格を止めない知らせ (frameMiss・frameDone) だった。12-03 から frameMiss も未設定に数え合格を止める (sim-rules-end A8 ⚠3 決)
 */
import { allMods, mulberry32, type PatchData, type StageItem } from "../../craft-stage/engine";
import { frameOfDoc } from "./tree-frame"; import { runeSkip } from "./tree-rune-held";
import { handProblem, playHand } from "./tree-sample";
import { fracHand, sureFracWhy, sureFracWhyText } from "./tree-sure-frac";
import type { TreeDoc } from "./tree-model";
import { tr } from "../../../i18n/lang";
import { outWords } from "./tree-out-words";
import { effectOf } from "./tree-hands";
import { drawnBackOf } from "./tree-strip-fold";

export interface FrameIssue { boxId: string; kind: "frameMiss" | "cantUse" | "frameMix"; text: string }

/**
 * 箱の代表の品に打てない手の理由 (エンジンが断る手。打てるなら null)。お告げが効かないだけ (打てば進む) は精査と同じく打てる扱い。
 * 開いた時の組み直しは保存の手を打てるか見ずに置き直すので、箱にも出す (recipe E15、11-07 ブラック 54 の頼み 7: 手袋の木の左の道のプリズム)
 */
export function cantHandOf(data: PatchData, doc: TreeDoc, id: string): string | null {
  const b = doc.boxes[id], f = b?.hand ? frameOfDoc(data, doc).frames.get(id) : undefined;
  if (!b?.hand || !f || f.note || runeSkip(data, f.item, b.hand.currency)) return null; // もう刺さったルーンの手は素通り (box D7、tree-rune-held)
  const why = handProblem(data, f.item, b.hand);
  if (why && !playHand(data, f.item, { ...b.hand, repeat: null }, mulberry32(1)).applied) return fracHand(b.hand) && wallLeft(f.item) ? `${why} ${WALL_100()}` : why;
  // デイリーの確定フラクチャーが置けない品 (選んだ MOD が無い・冒涜で付いた) に残っている手 = 直す前に置いた木を開いた時 (S-43a)
  const sf = sureFracWhy(data, doc, f.item, b.hand);
  return sf ? sureFracWhyText(sf) : null;
}


/** (hand H10c) 冒涜・未発現の MOD (骨の壁) を持つ品 = 0.4 の骨の壁のフラクチャーの形。1.0 は壁を 4 つに数えない (E-42) */
const wallLeft = (it: StageItem): boolean => allMods(it).some((m) => !!m.desecrated || !!m.unrevealed);
/** 骨の壁の木のフラクチャーで止まる箱の直し方 (1.0、木は書き換えない。オーナー 12-09「決まってる奴は変えておkパッチに合わせようか」) */
const WALL_100 = (): string => tr("→ 1.0 では骨の壁 (冒涜・未発現の MOD) は 4 つに数えない。壁の骨の手を高貴のオーブに替えて組み直すと打てる", "→ In 1.0, Desecrated and Unrevealed mods (bone walls) don't count toward the 4. Replace the bone with an Exalted Orb and rebuild");

export function frameIssues(data: PatchData, doc: TreeDoc): FrameIssue[] {
  const fr = frameOfDoc(data, doc), out: FrameIssue[] = [];
  const add = (x: FrameIssue): void => { if (!out.some((y) => y.boxId === x.boxId && y.kind === x.kind)) out.push(x); };
  for (const m of fr.miss) {
    // 当たるまでの手は外れでも同じ手を打ち直すので、当たり以外の行き先は要らない
    if (!doc.boxes[m.box] || doc.boxes[m.box]!.hand?.repeat) continue;
    // エッセンス / 合金の手の「エッセンスと同じ MOD」は箱を作らない。打てない人は「打てない」の枝 (S-33e2 ④) が受け、枝の無い形は予測不可で止めて作り直す (S-33e ⑧) ので未設定に数えない
    // (11-16 オーナー「なんで未設定なのあそこ」、r/VeImcb7b のヒステリーの箱: 前の狙い無しの高貴で普通のクリティカルが付いた人)
    if (m.oc.out === "blocked" && effectOf(doc.boxes[m.box]!.hand?.currency ?? "") === "essence") continue;
    const w = outWords(m.oc.out, m.oc.junkKey), ja = w?.[0] ?? m.oc.out, en = w?.[1] ?? m.oc.out; // 名前の表は tree-out-words (整理 ③-6。blocked は鍵で 3 つ、G-08)
    // from がその箱自身 = ↩ でなく、この箱に入る形の違う枝 (狙い無しの結果を 1 箱にした any など)
    add({ boxId: m.box, kind: "frameMiss", text: m.from && m.from !== m.box
      ? tr(`↩ で着く人がこの手で「${ja}」になると行く箱が無い (回すとここで止まる)`, `Runs arriving by ↩ can end up "${en}" here with no box to go to (they stop here)`)
      : m.from
        ? tr(`この箱に来る形の一部がこの手で「${ja}」になると行く箱が無い (回すとここで止まる)`, `Some shapes reaching this box can end up "${en}" here with no box to go to (they stop here)`)
        : tr(`この手で「${ja}」になると行く箱が無い (回すとここで止まる)`, `This craft can end up "${en}" with no box to go to (runs stop here)`) });
  }
  // 代表のほかの形 (↩ で着く人・外れが狙いの系統を塞いでいる枝 = S-200 ② の (g)) で手が打てない・当たるまでが当たらない
  for (const c of fr.cant) {
    if (!doc.boxes[c.box]) continue;
    // 代表の品でも打てない箱は、その理由 (下の cantHandOf、recipe E16 のルーンの一言つき) を先に出す
    if (c.why === "cant" && cantHandOf(data, doc, c.box)) continue;
    add({ boxId: c.box, kind: "cantUse", text: c.why === "noHit"
      ? tr("この形では当たるまで打っても当たらない (外れが狙いの系統を塞いでいる・狙いが ☑ 無しで付いているなど。回すとここで止まる)", "Repeating this craft never hits in this shape (a miss blocks the target's family, or the target is on without ☑; runs stop here)")
      : tr("この箱へ来る形の一部で手が打てない (外れが狙い・エッセンスの系統を塞いでいるなど。回すとここで止まる)", "Some shapes reaching this box can't use the craft (a miss blocks the target's or essence's family; runs stop here)") });
  }
  // 1 つの箱に中身 (枠) の違う形が着く = 結果を分けきれていない (S-27d (ア)、11-11 ごめんね 41 人)。合格を止める (tree-check の blocksRun。最終チェックでは要確認、tree-confirm の ONE)
  // スイッチ treeEndNoMix (run B2): 終わりの箱 (② 用語の「戻る箱の表」= 完成 / 失敗の印の箱と、完成 / 失敗の箱へ戻るだけの戻る箱。下に手も分かれ目も無い) は、
  // 混ざってもその先で打つ手が無く止まらないので出さない (未設定に数えない。完成の箱へ戻る箱は F5、12-02)
  const endBox = (id: string): boolean => { const b = doc.boxes[id]; if (!b || b.hand || b.split) return false; if (b.done) return !b.back; const to = b.back ? drawnBackOf(doc, id) : null; return !!(to && doc.boxes[to]?.done && !doc.boxes[to]?.hand); };
  for (const id of fr.mixed) if (doc.boxes[id] && !endBox(id)) add({ boxId: id, kind: "frameMix", text: tr("この箱に中身の違う形の人が着く (結果が 2 通り以上なのに箱が 1 つ。下の手が片方の形にしか合わないと止まる)", "Runs with different contents arrive at this box (two or more outcomes share one box; the next craft may fit only one of them)") });
  for (const b of Object.values(doc.boxes)) {
    const why = cantHandOf(data, doc, b.id);
    if (why) add({ boxId: b.id, kind: "cantUse", text: tr(`この箱の形では手が打てない: ${why}`, `The craft can't be used in this box's shape: ${why}`) });
  }
  return out;
}
