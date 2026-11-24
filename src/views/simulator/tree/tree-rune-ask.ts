/**
 * tree-rune-ask.ts — 最終チェックで刺し忘れのルーンが見つかった時の窓 (S-201d、11-24 オーナー「ポップでアストリッドの刺し忘れがあるため止まる前にアストリッドを入れますか？」)。
 * 窓 (TreeRuneAsk.vue) の中身と「入れる」の動き。入れる = 入る元の箱ごとに ↩ を外してそのルーンの手を置く (呼ぶ側が 1 つの編集で包む = 1 つ戻すで丸ごと戻る)。
 * 結果の箱は今どおりの整理 (自動の ↩) でつなぐ
 */
import { ref } from "vue";
import { tr } from "../../../i18n/lang";
import type { PatchData } from "../../../services/craft-stage/engine";
import { RUNE_PREFIX } from "../../../services/craft-stage/stage-runes";
import { GAP_Y, makeRoom, setBack, shift, spread, subtree, type Hand, type TreeBox, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { runeMisses, runeName, type RuneMiss } from "../../../services/simulator/tree/tree-rune-miss";
import { applyPick, holdLinks, kindOf, onlyOf } from "./tree-hand-plan";

/** 聞いている間の中身 (null = 聞いていない)。go = 「入れる」でやる事 */
export const runeAsk = ref<{ n: number; names: string; aim?: boolean; go: () => void } | null>(null);

/** 窓の本文 */
export const runeAskText = (n: number, names: string, aim = false): string => aim
  ? tr(`${names}の刺し忘れがあるため、${n} か所で止まるか狙いの MOD が出ません。その手の前に${names}を入れますか？`,
    `${names} is missing, so runs stop or can't roll the target mod at ${n} place${n === 1 ? "" : "s"}. Socket ${names} before that craft?`)
  : tr(`${names}の刺し忘れがあるため、${n} か所で止まります。止まる前に${names}を入れますか？`,
    `${names} is missing, so runs stop at ${n} place${n === 1 ? "" : "s"}. Socket ${names} before they stop?`);

/** 刺し忘れの箱ごとに ↩ を外して、足りないルーンの手を置く (1 つ目のルーン。手のある箱・もう ↩ の無い箱は飛ばす) */
export function putRunes(data: PatchData, d: TreeDoc, list: readonly RuneMiss[]): void {
  for (const m of list) {
    const b = d.boxes[m.from], en = m.runes[0];
    if (!b || b.hand || !b.back || !en) continue;
    setBack(d, m.from, null, true);
    const h: Hand = { currency: `${RUNE_PREFIX}${en}`, omens: [], catalyst: null, quality: 0, repeat: null };
    holdLinks(() => applyPick(d, m.from, h, kindOf(h), [], null, onlyOf(data, d, m.from, h, null, [])));
  }
}

/** 最終チェックの後に呼ぶ口: 刺し忘れがあれば窓を出し、「入れる」で put (呼ぶ側の編集) を回す。無ければ何もしない */
export function askRunes(data: PatchData, doc: TreeDoc, put: (list: RuneMiss[]) => void): void {
  const list = runeMisses(data, doc);
  if (!list.length) return;
  const names = [...new Set(list.flatMap((m) => m.runes))].map((en) => runeName(en, list[0]!.item)).join(tr("・", ", "));
  runeAsk.value = { n: list.length, names, aim: list.some((m) => m.aim), go: () => put(list) };
}

/** 窓の答え (true = 入れる、false = そのまま = 印は残る) */
export function answerRune(ok: boolean): void {
  const a = runeAsk.value;
  runeAsk.value = null;
  if (ok) a?.go();
}

/**
 * 止まる 1 つ前にルーンの手を自動で置く (S-201d の自動、スイッチ checkMissOpen。11-24 オーナー「アストリッドは止まる1個前の枠で付けるように自動化したっていいけどね」)。
 * 止まる手 H の箱 X の手をルーンの手に替え、その結果の箱 R に H を置き、前の H の下 (手と枝ごと) を R の下へ 1 段下げる。もう刺さった人はルーンの手の箱に合わず R へ移る (S-60g3 の例外)
 */
/** 1 か所に挟む。挟めない (ルーンの結果が 1 箱にならない・↩ になった) 時は元の形に戻して false */
function insertAt(data: PatchData, d: TreeDoc, id: string, en: string): boolean {
  const x = d.boxes[id];
  if (!x?.hand || x.back || x.split) return false;
  const h0 = x.hand, outs = [...x.outs], keep = { handBack: x.handBack, touched: x.touched, autoAnnul: x.autoAnnul };
  // 前の結果の箱は下ごと木から外して持つ (ルーンの手を置く間に、つなぎ・まとめの見直しへ巻き込まない)
  const held = new Map<string, TreeBox>();
  for (const o of outs) for (const s of subtree(d, o)) { held.set(s, d.boxes[s]!); delete d.boxes[s]; }
  x.hand = null; x.outs = []; delete x.autoAnnul;
  const rh: Hand = { currency: `${RUNE_PREFIX}${en}`, omens: [], catalyst: null, quality: 0, repeat: null };
  applyPick(d, id, rh, kindOf(rh), [], null, onlyOf(data, d, id, rh, null, []));
  const r = x.outs.length === 1 && !x.back ? d.boxes[x.outs[0]!] : undefined;
  const now = (d.boxes[id]?.hand ?? null) as Hand | null; // 置いた後の手 (x.hand は上で null にしたので型が狭まる)
  if (!r || now?.currency !== rh.currency) {
    // 戻す: ルーンの手でできた物を消して、前の手と下をそのまま
    for (const o of x.outs) for (const s of subtree(d, o)) delete d.boxes[s];
    x.back = null; delete x.autoBack; delete x.handBack;
    x.hand = h0; x.outs = outs;
    for (const [k, b] of held) d.boxes[k] = b;
    Object.assign(x, keep);
    return false;
  }
  // R の下 (ルーンの手の後にできた物) は捨て、前の手と下を R へ
  for (const o of r.outs) for (const s of subtree(d, o)) delete d.boxes[s];
  r.back = null; delete r.autoBack; delete r.merged; delete r.handBack;
  for (const [k, b] of held) d.boxes[k] = b;
  r.hand = h0; r.outs = outs;
  if (keep.handBack) r.handBack = keep.handBack;
  if (keep.touched) r.touched = keep.touched;
  if (keep.autoAnnul) r.autoAnnul = true;
  for (const o of outs) { d.boxes[o]!.parent = r.id; shift(d, o, 0, GAP_Y); }
  x.autoRune = true; delete x.touched; // 自動で置いた印 (人の置いた時刻は付けない)
  spread(d, r.id);
  makeRoom(d, r.id);
  return true;
}

/** 刺し忘れの止まる箱ごとに 1 回 (同じ止まりへ合流する箱が多くても 1 か所)。返すのは挟めた数 */
export function runesBefore(data: PatchData, d: TreeDoc, list: readonly RuneMiss[]): number {
  const seen = new Set<string>();
  let n = 0;
  for (const m of list) {
    const en = m.runes[0];
    if (!en || seen.has(m.stopAt)) continue;
    seen.add(m.stopAt);
    if (insertAt(data, d, m.stopAt, en)) n++;
  }
  return n;
}
