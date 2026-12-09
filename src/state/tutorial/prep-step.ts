/**
 * prep-step.ts — 動作を学ぶコースの手の用意 (T-05)。用意の手 (prep = 変成・錬金など) を打って、今の手を打てる品を作る。
 * 用意でランダムに付いた MOD が今の手と同じ系統だと打てない回があった (「エッセンスを学ぶ」のオパレンス・肉体・適応の合金・ヒステリー、E-11a)。
 * 打てるかはエンジンの useReason で見て、打てなければ乱数を替えて用意し直す (PREP_TRIES 回まで。だめなら最後の品)。
 * 画面 (craft-lesson の prepareStep) とテスト (tests/tutorial/topic-courses.test.ts) が同じこの関数を呼ぶ
 */
import { aimHits, applyCurrency, freshItem, mulberry32, revealKey, revealOffers, startFrom, useReason, type PatchData, type StageItem } from "../../services/craft-stage/engine";
import { topicKey, type TopicCourse } from "../../services/tutorial/topic-courses";
import { fullSockets } from "../for-share/stage-steps";

/** 用意し直す回数の上限 */
export const PREP_TRIES = 20;

/** rand = 0 以上 1 未満の乱数 (画面は Math.random、テストは種のある乱数)。rollSeed = 台の品の振りの種 (画面だけ) */
export function prepItem(data: PatchData, st: TopicCourse["steps"][number], base: string, itemLevel: number, rand: () => number, rollSeed?: StageItem["rollSeed"]): StageItem {
  const keep = (x: StageItem): StageItem => (rollSeed === undefined ? x : { ...x, rollSeed });
  let next: StageItem | null = null;
  for (let n = 0; n < PREP_TRIES; n++) {
    const g = mulberry32(Math.floor(rand() * 1e9));
    // startMods があれば決まった MOD から用意の手を打つ (カタリストは決まった MOD の指輪に火の品質 20%。2026-10-18)
    const from = st.startMods ? startFrom(data, base, itemLevel, { rarity: st.start ?? "rare", mods: st.startMods }, Math.floor(rand() * 1e9)) : freshItem(data, base, itemLevel, st.start);
    let made = keep(fullSockets(from));
    for (const k of st.prep ?? []) { const r = applyCurrency(data, made, k, g, []); if (r.applied) made = keep(r.item); }
    next = made;
    const key = topicKey(st, data, made);
    if (!key || useReason(data, made, key, st.omens ?? []) === null) break;
  }
  return next!;
}

/** 発現の候補の種を探す回数の上限 */
export const REVEAL_TRIES = 20000;

/**
 * 骨の後の発現の候補を決める種 (発現の乱数 = この種そのまま、craft-stage の seedOfRoll)。決めないでよい手・見つからない時は null。
 * ① 狙いの発現 (wantReveal): round が from 以上なら狙いの MOD が候補に出る・前の周なら出ない (2026-10-18 オーナー「2 周目でお目当て」)。
 * ② 発現の後に続きの手がある時: どの候補を選んでも続きの手が打てる (adv-essence-desecrate で防御の系統を発現すると強化のエッセンスが
 *    「同じ系統の MOD が付いている」で打てなかった。12-09 200 回中 6 回、T-05)。
 * 画面 (craft-lesson の骨の後) とテスト (tests/tutorial/topic-courses.test.ts) が同じこの関数を呼ぶ
 */
export function revealSeed(data: PatchData, st: TopicCourse["steps"][number], it: StageItem, round: number, rand: () => number): number | null {
  const want = st.wantReveal;
  const seq = [st, ...(st.chain ?? [])];
  const at = seq.findIndex((x) => x.use === "reveal");
  const after = at >= 0 ? seq[at + 1] : undefined;
  if (!want && !after) return null;
  const same = { data, sameText: true };
  const isWant = (m: StageItem["prefixes"][number]): boolean => !!want && aimHits(m, { modId: want.mod, minTierIndex: 0 }, same);
  for (let n = 0; n < REVEAL_TRIES; n++) {
    const roll = Math.floor(rand() * 2_147_483_647);
    const o = revealOffers(data, it, mulberry32(roll));
    if (want) {
      const got = o.first.some((m) => isWant(m) && (want.value == null || m.values[0] === want.value));
      if (round >= want.from ? !got : o.first.some(isWant)) continue;
    }
    if (after && !o.first.every((_, i) => {
      const r = applyCurrency(data, it, revealKey(i + 1), mulberry32(roll), []);
      const k = r.applied ? topicKey(after, data, r.item) : null;
      return !!k && useReason(data, r.item, k, after.omens ?? []) === null;
    })) continue;
    return roll;
  }
  return null;
}
