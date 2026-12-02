/**
 * tree-lost.ts — 箱に狙いを持って着く人がいるか (木の形だけで見る。2026-10-24 モンキー初めての人の回 6: スタートに付いていない狙いでも
 * カオスに「狙いが消えた」の箱ができ、何が消えるのか分からなかった)。消せる狙い (✦ でない当たりの箱の札) を 1 つも持たずに着くなら、
 * 狙いが消えた結果は起きないので箱を作らない (tree-model の setHand)。後で戻りの線が足されて持って着く人ができても足し直さない (人は中身の同じ箱にしか入らない。足し直す healLost は何もしないので 12-03 に消した)。
 * 数え方は tree-run の heldSets と同じ: 道の当たりの箱で 1 つ増え、狙いが消えた箱を通ると 1 つ減る (エッセンスの消えたは付いた MOD が残る)
 */
import { effectOf } from "./tree-hands";
import { keepCut, type Aim, type TreeDoc } from "./tree-model";

const keyOf = (a: { modId: string; tier: number }): string => `${a.modId}/${a.tier}`;
/** 始めのアイテムに付いている完成の狙い (どの道でも持って着く。tree-sample の startGoalAims と同じ、循環を避けて木の形から直に読む) */
function startHeld(d: TreeDoc): Array<{ modId: string; tier: number }> {
  const goals = (d.memoAims ?? []).filter((g) => !g.fractured);
  // 「いずれか」は借りた元素の modId で比べない (S-10h2 ①): 部位の同じ「いずれか」の札の modId のどれかなら、まだ取られていない本 1 つに数える
  // (データを持たない数えなので、完成形が借りていない元素は見えない。手の窓から置く時は見本で見る holds が先、tree-model の setHand)
  const any = goals.filter((g) => g.anyEle).sort((a, b) => a.anyEle! - b.anyEle!), taken = new Set<unknown>();
  const anyBy = new Map(any.map((g) => [g.modId, g] as const)), plainBy = new Map<string, Aim>();
  for (const g of goals) if (!g.anyEle && !plainBy.get(g.modId)) plainBy.set(g.modId, g);
  return (d.start?.mods ?? []).filter((m) => !m.fractured).flatMap((m) => {
    const e = anyBy.get(m.modId) ? any.find((g) => !taken.has(g) && m.tier <= g.tier) : undefined;
    if (e) { taken.add(e); return [{ modId: e.modId, tier: e.tier }]; }
    const g = plainBy.get(m.modId);
    return g ? [{ modId: g.modId, tier: g.tier }] : [];
  });
}

/** この箱の道で持っている狙いの数 (多い方の組。始まりの ✦ は当たりの箱ではないので数えない) */
function heldOnPath(d: TreeDoc, id: string): number {
  const path: string[] = [];
  for (let x: string | null = id; x; x = d.boxes[x]?.parent ?? null) path.unshift(x);
  const seen = new Set<string>(startHeld(d).map(keyOf));
  let n = seen.size;
  for (const x of path) {
    const c = d.boxes[x];
    // 残したい MOD を決めた消去の後は、その MOD だけ持っている (ほかは外れ MOD、10-27)
    const keep = c ? keepCut(d, c) : null;
    if (keep) { seen.clear(); for (const a of keep) seen.add(keyOf(a)); n = c!.out === "lost" ? Math.max(0, keep.length - 1) : keep.length; continue; }
    // フラクチャーの手の当たりは ✦ (消えない) なので数えない
    const fr = c?.parent ? d.boxes[c.parent]?.hand : null;
    if (c?.out === "hit" && c.aim && !seen.has(keyOf(c.aim)) && !(fr && effectOf(fr.currency) === "fracture")) { seen.add(keyOf(c.aim)); n++; }
    else if (c?.out === "lost") {
      n = Math.max(0, n - 1);
      // エッセンスの「狙いが消えた」は、エッセンスで付いた MOD (同じ手の当たりの箱の札) が付いている
      const p = c.parent ? d.boxes[c.parent] : undefined;
      const ess = p?.hand && effectOf(p.hand.currency) === "essence" ? p.outs.map((o) => d.boxes[o]).find((o) => o?.out === "hit" && o.aim)?.aim : undefined;
      if (ess && !seen.has(keyOf(ess))) { seen.add(keyOf(ess)); n++; }
    }
  }
  return n;
}

/** この箱に、消せる狙いを持って着く人がいうるか (自分の道 = 箱の形だけ。戻ってくる人の混ざりでは見ない。10-26 オーナー「その選択肢が出てくるのは前提狙いMODの状態でなんかする時やろ」。
 * 形の違う箱へ戻す矢印は戻り先の選びで選べず、精査で出す = tree-shape の shapeFits) */
export function mayHoldAim(d: TreeDoc, id: string): boolean {
  return heldOnPath(d, id) > 0;
}
