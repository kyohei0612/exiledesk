/**
 * daily-both-aims.ts — 順位から開く提出の木の、「2 つとも付いた」箱の手の ☑ を補う (D-50b、11-23)。
 * シミュの保存は手の ☑ を当たりの箱の札から作るが、「2 つとも付いた」箱 (鍵 a:、hand C8) の札は先頭の狙いだけなので、
 * 単独の当たりの箱を持たない狙い (いずれかの元素耐性の 2 本目) が ☑ から落ちて保存される (例: 偉大なる高貴の手が「火・火」)。
 * 打ち方から組み直すとその手に 2 本目の狙いが無く「2 つとも付いた」箱ができず、そこに置いた決めが「前の版の決め」で外れ、箱が未設定になる
 * (11-23 オーナーの招来のベルトの提出)。開く前に、下の決めの道の札にある 2 つとも付いた鍵の MOD のうち ☑ に無い物を完成の狙いから足す。
 * 保存の側の直しはシミュの持ち物 (tree-recipe-v1 の hitAimsOf)
 */
import { bothOf, type Aim } from "../../services/simulator/tree/tree-model";

interface PickLike { at: string; hand?: unknown; aims?: Aim[] }

/** 道の札 rest の頭が当たりの箱で、2 つとも付いた鍵を持てばその MOD (無ければ [])。modId は # を含まない */
const bothIdsAt = (rest: string): string[] => { const m = /^hit:[^#]+#\d+\[([^\]]*)\]/.exec(rest); return m ? bothOf(m[1]) : []; };

/** 写し t (exiledesk-recipe/1) の picks の ☑ を直す。直した決めの数を返す (t をその場で書き換える) */
export function fillBothAims(t: { picks?: unknown; memoAims?: unknown }): number {
  const picks = Array.isArray(t.picks) ? (t.picks as PickLike[]).filter((p) => p && typeof p.at === "string") : [];
  // 鍵の MOD → 完成の狙い (先の物)
  const goals = new Map<string, Aim>();
  for (const g of (Array.isArray(t.memoAims) ? (t.memoAims as Aim[]) : []).filter(Boolean).reverse()) goals.set(g.modId, g);
  let n = 0;
  for (const p of picks) {
    if (!p.hand || !Array.isArray(p.aims) || !p.aims.length) continue;
    const head = `${p.at}/`, have = new Set(p.aims.map((a) => a.modId));
    const ids = new Set(picks.flatMap((q) => (q.at.startsWith(head) ? bothIdsAt(q.at.slice(head.length)) : [])));
    const add = [...ids].filter((id) => !have.has(id)).flatMap((id) => { const g = goals.get(id); return g ? [{ ...g }] : []; });
    if (add.length) { p.aims = [...p.aims, ...add]; n++; }
  }
  return n;
}
