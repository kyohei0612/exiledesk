/**
 * confirm-focus.ts — 要確認のカード (S-201 ③、スイッチ checkCard) の言葉と、開いている間に木で照らす輪の箱。
 * オーナー 11-27「要確認のループも正直文章が死ぬほど分かりづらいからパッと見て分かるようにループの原因となってる枠だけ表示して
 * なんでここがループの原因となってるかしっかり分かるように出してあげてくれ」。
 * 言葉は 3 つに分ける: 輪の道 (どこで何を打ち → どの結果に入り → ↩ どこへ戻るか)・抜けられない訳・直し方。
 * 照らしは木の面 (TreeCanvas) が読む: 輪の箱と手の札だけ赤く残し、ほかを薄く、↩ を青い弧で引く (手の札に乗せた時の照らし spotCss と同じ作り)
 */
import { ref } from "vue";
import { tr } from "../../../i18n/lang";
import { backOf, type ConfirmGroup } from "../../../services/simulator/tree/tree-confirm";
import { stepOf } from "../../../services/simulator/tree/tree-goal-stop";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { handLabel, headOf, outName } from "./tree-names";
import { CATALYSING } from "../../../services/simulator/tree/tree-hands";
import { nameOfKey } from "../../../state/for-share/craft-stage-shelf";

/** 今カードを開いている要確認の輪の箱 (null = 照らさない)。look = 箱ごとの色と役の札 (スイッチ stopConfirm の道の照らし) */
export const confirmFocus = ref<{ key: string; boxes: readonly string[]; look?: Readonly<Record<string, SpotLook>> } | null>(null);
/** 「組むに戻る」で要確認のカードを閉じる合図 (数が変わったら閉じる。照らしも消えて木全体が明るく戻る、オーナー 11-28) */
export const confirmClose = ref(0);
export const closeConfirm = (): void => { confirmFocus.value = null; confirmClose.value++; };

/** 照らす箱 1 つの色と役の札 (lap = 何周目、stop = ここで止まる) */
export interface SpotLook { tone: "lap1" | "lap2" | "stop" | "back"; role: string }
/** スタートから id までの箱 (上から順、id も入れる) */
const upTo = (doc: TreeDoc, id: string): string[] => { const out: string[] = []; for (let b: TreeDoc["boxes"][string] | undefined = doc.boxes[id]; b; b = b.parent ? doc.boxes[b.parent] : undefined) out.unshift(b.id); return out; };
/**
 * (スイッチ stopConfirm) 要確認 1 つの通る道 (オーナー 11-28「それぞれ要確認でその枠表示して通った道全てライトアップ」)。
 * 1 周目 = スタートから頭の箱まで。止まる ↩ (stopAt) は ↩ の先から止まる手の箱までが 2 周目、止まる手の箱は赤。輪は輪の箱も足す
 */
export function confirmPath(doc: TreeDoc, g: ConfirmGroup): { boxes: string[]; look: Record<string, SpotLook> } {
  const look: Record<string, SpotLook> = {};
  for (const id of upTo(doc, g.head)) look[id] = { tone: "lap1", role: tr("1 周目", "Lap 1") };
  if (g.stopAt) {
    const to = backOf(doc, g.head)[0], down = upTo(doc, g.stopAt), i = to ? down.indexOf(to) : -1;
    look[g.head] = { tone: "back", role: tr("↩ ここから戻る", "↩ Returns from here") };
    for (const id of i >= 0 ? down.slice(i) : [to, g.stopAt].filter((x): x is string => !!x)) look[id] = { tone: "lap2", role: tr("2 周目", "Lap 2") };
    look[g.stopAt] = { tone: "stop", role: tr("2 周目はここで止まる", "Lap 2 stops here") };
  } else {
    for (const id of g.boxes) look[id] = { tone: "stop", role: g.kind ? tr("ここで止まる", "Stops here") : tr("輪の中", "In the loop") };
  }
  return { boxes: Object.keys(look), look };
}

export interface ConfirmWords {
  /** 頭の箱の段と手 (カードの左の大きな数字・主役) */
  step: number; hand: string;
  /** 輪の道 (1 行ずつ。打つ → 入る結果 → ↩ 戻る先) */
  path: string[];
  /** 抜けられない訳 */
  why: string;
  /** 直し方 (黄色の行) */
  fix: string;
  /** 見出しの手の後ろ (既定「から先が完成に進まない」。止まる ↩ は「で止まる人がいる」) */
  tail: string;
}

/** 箱の題 (木の札と同じ字)。スタートは「スタート」 */
const titleOf = (doc: TreeDoc, id: string, aimShort: (a: NonNullable<TreeDoc["boxes"][string]["aim"]>) => string): string => {
  const b = doc.boxes[id];
  if (!b) return id;
  if (id === "start") return tr("スタート", "Start");
  return headOf(b, aimShort) || outName(b.out);
};

/**
 * 頭の箱が木に描かれていない時 (重ねた兄弟の後ろの箱など) は、輪の中か ↩ の戻り先で同じ手を持ち描かれている箱を頭にする
 * (狙い無しのカオスの外れが左側 (P) ↔ 右側 (S) の外れの箱を行き来する時、カードが見えない右側の箱を指していた)
 */
export function shownGroup(doc: TreeDoc, g: ConfirmGroup, drawn: (id: string) => boolean): ConfirmGroup {
  if (drawn(g.head)) return g;
  const cur = doc.boxes[g.head]?.hand?.currency;
  const pool = [...new Set([...g.boxes, ...g.boxes.flatMap((id) => [...(doc.boxes[id]?.outs ?? []), id]).flatMap((id) => backOf(doc, id))])];
  const alt = pool.find((id) => drawn(id) && !!cur && doc.boxes[id]?.hand?.currency === cur);
  if (!alt) return g;
  return { ...g, head: alt, boxes: [alt, ...g.boxes.filter((id) => id !== alt)], ...(g.aimBox ? { aimBox: alt } : {}) };
}

/** 寄る箱 (照らす箱)。止まる ↩ (stopAt) の ↩ の箱が重ねた後ろで描かれていなければ、止まる手の箱へ */
export const goOf = (g: ConfirmGroup, drawn: (id: string) => boolean): string => (g.stopAt && !drawn(g.head) ? g.stopAt : g.head);

/** 要確認 1 つの言葉。drawn = 木に描かれている箱か (描かれていない戻り先は「重ねた後ろの箱」と書き添える) */
export function confirmWords(doc: TreeDoc, g: ConfirmGroup, aimShort: (a: NonNullable<TreeDoc["boxes"][string]["aim"]>) => string, drawn: (id: string) => boolean = () => true): ConfirmWords {
  const w = confirmWordsOf(doc, g, aimShort, drawn);
  return { ...w, tail: w.tail || tr(" から先が完成に進まない", ": nothing after it reaches done") };
}
function confirmWordsOf(doc: TreeDoc, g: ConfirmGroup, aimShort: (a: NonNullable<TreeDoc["boxes"][string]["aim"]>) => string, drawn: (id: string) => boolean): Omit<ConfirmWords, "tail"> & { tail?: string } {
  const box = (id: string) => doc.boxes[id];
  const head = box(g.head), step = stepOf(doc, g.head);
  const hand = head?.hand ? handLabel(head.hand) : tr("箱", "box");
  const at = (id: string): string => tr(`${stepOf(doc, id)} 段目「${titleOf(doc, id, aimShort)}」`, `step ${stepOf(doc, id)} "${titleOf(doc, id, aimShort)}"`)
    + (drawn(id) ? "" : tr(" (重ねた後ろの箱)", " (the box stacked behind)"));
  // 止まる ↩ (S-60f、11-28 オーナー「止まる枝があるなら要確認」): 品質を使い切った品が ↩ で戻り、下の触媒のお告げで止まる。見出しは止まる手
  if (g.stopAt) {
    const stop = box(g.stopAt), to = backOf(doc, g.head)[0], cat = nameOfKey(CATALYSING, null);
    const stopHand = stop?.hand ? handLabel(stop.hand) : tr("箱", "box");
    return {
      step: stepOf(doc, g.stopAt), hand: stopHand, tail: tr(" で止まる人がいる (↩ で戻った 2 周目)", ": runs that came back (↩) stop here"),
      path: [
        tr(`① 前の${cat}で品質を使った品が ${at(g.head)} に入る`, `① An item whose quality was used by the earlier ${cat} lands in ${at(g.head)}`),
        to ? tr(`② ↩ ${at(to)} へ戻る (品質は 0 のまま)`, `② ↩ Back to ${at(to)} (quality still 0)`) : tr("② ↩ で戻る (品質は 0 のまま)", "② ↩ Back (quality still 0)"),
        tr(`③ ${at(g.stopAt)} の ${stopHand} が品質が無くて打てず、そこで止まる`, `③ ${stopHand} at ${at(g.stopAt)} needs quality, so the run stops there`),
      ],
      why: tr(`1 周目は品質があるので通れるが、↩ で戻った 2 周目の人は品質が無く、${cat}が打てない`, `The first lap has quality and passes, but runs that come back (↩) have none, so ${cat} can't be used`),
      fix: "", // 直し方は出さない (オーナー 11-28「2週目って事は大多数最後の消去の所の戻り方間違ってるから手前にカタリスト置くアドバイスは違う。理由だけでおｋ」)
    };
  }
  // (スイッチ stopConfirm) 最終チェックで分かる止まり 1 つ (戻り先の手が打てない・ルーンの刺し忘れ・中身の違う形が着く)。文は知らせの文 (理由と直し方を分ける)
  if (g.kind) {
    const [why, fix] = g.why.split(/。(?=直し方|Fix)/);
    const tail = g.kind === "frameMix" ? tr(" に中身の違う形の人が着く", ": runs of different shapes arrive here")
      : g.kind === "runeMiss" ? tr(" で止まる人がいる (ルーンの刺し忘れ)", ": runs stop here (a missing rune)")
      : tr(" で止まる人がいる (↩ の先の手が打てない)", ": runs stop here (the craft after ↩ can't be used)");
    return {
      step, hand: head?.hand ? hand : titleOf(doc, g.head, aimShort), tail,
      path: [tr(`① スタートから ${at(g.head)} まで来る`, `① Runs reach ${at(g.head)} from the start`), tr(`② ${why ?? g.why}`, `② ${why ?? g.why}`)],
      why: why ?? g.why, fix: fix ?? "",
    };
  }
  // ↩ の行き先 (輪の中の箱から出る物。狙い無しのカオスは打った後の結果の箱から)
  const backs = (ids: readonly string[]): Array<{ from: string; to: string }> => ids.flatMap((id) => backOf(doc, id).map((to) => ({ from: id, to })));
  if (g.aimBox) {
    const outs = box(g.aimBox)?.outs ?? [];
    const b = backs(outs)[0];
    const into = outs[0] ? titleOf(doc, outs[0], aimShort) : tr("打った後", "after use");
    return {
      step, hand,
      path: [
        tr(`① ${at(g.aimBox)} の品に ${hand} を打つ`, `① Use ${hand} on ${at(g.aimBox)}`),
        tr(`② 何が付いても「${into}」の 1 箱に入る (当たりの箱が無い)`, `② Whatever rolls, it lands in the one "${into}" box (no hit box)`),
        b ? (b.to === g.aimBox ? tr(`③ ↩ ① の同じ箱へ戻り、また ${hand} を打つ`, `③ ↩ Back to the same box in ①, use ${hand} again`) : tr(`③ ↩ ${at(b.to)} へ戻る`, `③ ↩ Back to ${at(b.to)}`)) : tr("③ その先に完成の箱が無い", "③ No done box after that"),
      ],
      why: tr(`狙う MOD に ☑ が無いので、何回打っても当たりにならず、この輪から出られない`, `No target mod is ticked, so no roll ever counts as a hit and runs never leave this loop`),
      fix: tr(`直し方: 手を開いて狙う MOD に ☑ を付ける (当たりの箱ができ、完成へ進める)`, `Fix: open the craft and tick a target mod (a hit box appears and runs can reach done)`),
    };
  }
  const bs = backs(g.boxes);
  const hands = g.boxes.filter((id) => box(id)?.hand);
  if (bs.length) {
    const top = bs.slice().sort((a, z) => stepOf(doc, a.to) - stepOf(doc, z.to))[0]!;
    const walk = hands.map((id) => tr(`${stepOf(doc, id)} 段目 ${handLabel(box(id)!.hand!)}`, `step ${stepOf(doc, id)} ${handLabel(box(id)!.hand!)}`));
    return {
      step, hand,
      path: [
        tr(`① ${walk.join(" → ")} を打つ`, `① Use ${walk.join(" → ")}`),
        tr(`② 外れると ${at(top.from)} に入る`, `② A miss lands in ${at(top.from)}`),
        tr(`③ ↩ ${at(top.to)} へ戻り、また同じ手を打つ`, `③ ↩ Back to ${at(top.to)} and the same craft again`),
      ],
      why: hands.length > 1
        ? tr(`この ${hands.length} つの手の結果に完成へ進む箱が無く、戻っては同じ手を打つだけで輪から出られない`, `None of these ${hands.length} crafts has a result that leads to done, so runs keep returning and never leave the loop`)
        : tr(`この手の結果に完成へ進む箱が無く、戻っては同じ手を打つだけで輪から出られない`, `No result of this craft leads to done, so runs keep returning and never leave the loop`),
      fix: tr(`直し方: 輪の中の結果のどれかを完成にするか、完成へ進む手を置く`, `Fix: mark one of the results in the loop done, or add a craft that leads to done`),
    };
  }
  const ends = g.boxes.filter((id) => !box(id)?.hand && !box(id)?.split && !backOf(doc, id).length);
  return {
    step, hand,
    path: [
      tr(`① ${at(g.head)} から ${hand} を打つ`, `① Use ${hand} from ${at(g.head)}`),
      tr(`② 行き先は ${ends.slice(0, 2).map(at).join("・") || tr("失敗の箱", "a fail box")} で終わる`, `② Paths end at ${ends.slice(0, 2).map(at).join(", ") || "a fail box"}`),
    ],
    why: tr(`この先の箱は失敗か決めていない箱で終わり、完成の箱へ着く道が無い`, `Every path from here ends in a fail or undecided box; none reaches done`),
    fix: tr(`直し方: 終わりの箱を完成にするか、完成へ進む手を置く`, `Fix: mark an end box done, or add a craft that leads to done`),
  };
}
