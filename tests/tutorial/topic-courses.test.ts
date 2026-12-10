// 動作を学ぶコース (topic-courses.ts、上級・クラフト手順も): 並べた手を順に打つと、どの手も続きの手 (chain) まで必ず打てる (200 回)
// 12-09: 続きの手と連打の手も回す (前は手の頭だけで、上級の「フラクチャーを 33% に」が 1.0 で最後の手で止まるのを素通りしていた)
import { beforeAll, describe, expect, it } from "vitest";
import { loadHtcPatch } from "../../src/services/htc/patch";
import { freshItem, startFrom } from "../../src/services/craft-stage/run-plan";
import { applyCurrency, useReason } from "../../src/services/craft-stage/apply-currency";
import { fractureCandidates } from "../../src/services/craft-stage/stage-core";
import type { StageItem } from "../../src/services/craft-stage/engine";
import { mulberry32 } from "../../src/services/htc/rng";
import { fullSockets } from "../../src/state/for-share/stage-steps";
import { TOPIC_COURSES, topicKey, type TopicCourse, type TopicStep } from "../../src/services/tutorial/topic-courses";
import { prepItem, revealSeed } from "../../src/state/tutorial/prep-step";
import type { PatchData } from "../../src/vendor/poe2htc/engine/types";

let data: PatchData;
beforeAll(async () => { data = await loadHtcPatch(); });

/** 1 回分のコースを頭から打つ。each = 手を打ち終えた所 (手の番号・打った後の品) */
function runCourse(c: TopicCourse, seed: number, fails: Record<string, number>, each?: (i: number, it: StageItem) => void): void {
  const g = mulberry32(seed);
  let it: StageItem = fullSockets(freshItem(data, c.base, c.itemLevel));
  let prevOk = true;
  const usable = (st: TopicStep, x: StageItem): boolean => { const k = topicKey(st, data, x); return !!k && useReason(data, x, k, st.omens ?? []) === null; };
  const fail = (at: string, st: TopicStep, why: string): void => { const k = `${at}:${st.use} ${why}`; fails[k] = (fails[k] ?? 0) + 1; };
  /** 1 つの手を打つ。連打の手 (untilMax・untilQuality) は打てる間 / 決めた品質まで続ける。発現の候補は画面と同じ revealSeed で決める (top = その手の頭、1 周目) */
  const hit = (at: string, st: TopicStep, top?: TopicStep): boolean => {
    const key = topicKey(st, data, it);
    const rs = st.use === "reveal" && top ? revealSeed(data, top, it, 1, g) : null;
    let r = key ? applyCurrency(data, it, key, rs != null ? mulberry32(rs) : g, st.omens ?? []) : null;
    // 決めた MOD が付く例を見せる手 (want) は、画面 (craft-lesson の want) と同じく付く種を選ぶ。選ばないと画面に出ない外れの道
    // (adv-jewel-five の軽蔑の外れ = プレフィックス +1 個) を回し、後の発現の種探しが上限まで回って 120 秒を越えた (12-10)
    const want = st.want;
    for (let n = 0; want && key && n < 3000 && !r?.added?.some((m) => m.modId === want.mod && (!want.tier || m.tierName === want.tier)); n++) r = applyCurrency(data, it, key, g, st.omens ?? []);
    if (!r?.applied) { fail(at, st, r?.reason ?? "キーが無い"); return false; }
    it = r.item;
    for (let n = 0; n < 40 && (st.untilMax || (st.untilQuality != null && (it.quality ?? 0) < st.untilQuality)) && key && useReason(data, it, key, st.omens ?? []) === null; n++) it = applyCurrency(data, it, key, g, st.omens ?? []).item;
    return true;
  };
  c.steps.forEach((st, i) => {
    if (st.use === "reset") { it = fullSockets(freshItem(data, st.base ?? c.base, c.itemLevel)); return; }
    // 続けて作る手 (cont) は、前の手が打てて今の手も打てるなら前の品のまま (画面の「次へ」)。ほかは craft-lesson.ts の prepareStep と同じ用意
    const keep = !!st.cont && prevOk && usable(st, it);
    if (!keep) {
      // 付ける手は MOD 0 個のそのレア度から、ほかは打てない時に prep の手で打てる状態を作る
      if (st.start && !st.prep) it = fullSockets(st.startMods ? startFrom(data, st.base ?? c.base, c.itemLevel, { rarity: st.start, mods: st.startMods }, seed) : freshItem(data, st.base ?? c.base, c.itemLevel, st.start));
      // 用意は画面と同じ関数 (prep-step の prepItem = 打てない品ができたら用意し直す、T-05)
      if (st.prep && (st.prepAlways || !usable(st, it))) it = prepItem(data, st, st.base ?? c.base, c.itemLevel, g);
    }
    prevOk = hit(`${i + 1}`, st) && (st.chain ?? []).every((sub, j) => hit(`${i + 1}-${j + 1}`, sub, st));
    if (prevOk) each?.(i, it);
  });
}

describe("動作を学ぶコース", () => {
  for (const c of TOPIC_COURSES) {
    it(`${c.id}: 順に打つと、どの手も続きの手まで必ず打てる`, () => {
      const fails: Record<string, number> = {};
      for (let seed = 1; seed <= 200; seed++) runCourse(c, seed, fails);
      expect(fails).toEqual({});
    }, 120000);
  }
});

describe("上級「冒涜はフラクチャーに数えない」(adv-fracture、E-42 の 1.0 の行)", () => {
  it("手 1 の後 (普通 3 + 冒涜 1) はフラクチャーが打てず、手 2 の高貴の後はフラクチャーできる MOD が 4 つ", () => {
    const c = TOPIC_COURSES.find((x) => x.id === "adv-fracture")!;
    const fails: Record<string, number> = {};
    for (let seed = 1; seed <= 200; seed++) {
      runCourse(c, seed, fails, (i, it) => {
        if (i === 0) {
          expect([...it.prefixes, ...it.suffixes].filter((m) => m.desecrated)).toHaveLength(1);
          expect(useReason(data, it, "fracture")).not.toBeNull();
        }
      });
      // 手 2 の高貴まで打った品は、別に頭から作って候補の数を見る (フラクチャーは 4 つから等しく 1 つ = 1/4)
      const g = mulberry32(seed);
      const st = c.steps[1]!;
      const made = prepItem(data, st, c.base, c.itemLevel, g);
      const ex = applyCurrency(data, made, "exalt", g, []);
      expect(ex.applied).toBe(true);
      expect(fractureCandidates(data, ex.item)).toHaveLength(4);
    }
    expect(fails).toEqual({});
  }, 120000);
});
