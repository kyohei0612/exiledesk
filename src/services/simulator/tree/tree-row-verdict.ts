/**
 * tree-row-verdict.ts — (S-33n9) ツリーの MOD の行の札の入口 1 つ (オーナー 12-02「今日のルールで一回フルチェック…整理しやすい形でやってくれ」)。
 * 行の見せ方は「種類 × 印」の行と「場面」の列の表 ROW_RULES 1 枚だけで決まる。箱のカード (tree-row-tags)・手を持った時 (tree-gone-tags)・
 * ☑ を外した手の次の箱 (tree-gone-named)・全部消えてよい消去の箱・残したい MOD の候補 (keepablesOf → use-hand-keep) は答えを字に直すだけ。
 * 新しい手・場面を足す時は Scene と表の列を 1 本足す (表に無い場面は作らない)。
 *   種類 = tree-mod-kind の modKindOf (ネームドの元の札は tree-family-mark の namedSourcesOf の 1 本)。
 *   印 = その品の ☑ の印 (tree-judge の aimedOfCard / nextAimed。印の足し引きはそこ 1 本) を中身の鍵と同じ札 (aimedGoalsOf) で当てた物。手を持った時は ☑ した候補。
 * 中身の鍵・兄弟の鍵・数えは変えない (ここは見せ方だけ。数えは S-33n3・S-33n8、箱の分け方は S-33n4・S-161)
 */
import type { PatchData, StageItem, StageMod } from "../../craft-stage/engine";
import { isMissMod, missAims, type MissAims } from "./tree-miss";
import { aimedGoalsOf } from "./tree-judge";
import { modKindOf, type ModWhy } from "./tree-mod-kind";
import type { TreeDoc } from "./tree-model";
import { ROW_RULES, type RowCell, type RowClass, type Scene } from "./tree-row-table";

/**
 * 場面 (表の列): box = ふつうの箱 (付いている間) / held = 窓ありの消える手を持った時 / lone = 窓の出ない消える手 (候補 1 つ・確定の削減、S-27i) /
 * light = 光のお告げの消去を持った時 (残したい MOD を見ず、消える冒涜 MOD だけ名前 + 外れの色 = 橙。ほかの MOD は札を替えない、S-27d) /
 * chain = 全部消えてよい消去の箱 / afterUncheck = ☑ を外した手の次の箱 / merged = まとめ・↩ 先とその下 / fixed = ✦ で固定 (品の MOD が ✦ なら場面に関わらずこれ) / route = スマホの道の画面。
 * 表そのもの (種類・場面・ます・紙の行) は import を持たない tree-row-table.ts (台本と見本帳が直に読む)
 */
export { ROW_CLASSES, ROW_RULES, SCENES, type RowCell, type RowClass, type Scene } from "./tree-row-table";
/** 台本 _tree-rowtags-probe の数え (種類 × 場面ごとに引いた数)。ふだんは null で数えない */
let hits: Map<string, number> | null = null;
export const countRowHits = (on: boolean): Map<string, number> | null => (hits = on ? new Map() : null);
export const rowHitsNow = (): Map<string, number> | null => hits;
/** 表を引く 1 か所 (数えもここ) */
export function cellOf(cls: RowClass, scene: Scene): RowCell {
  if (hits) hits.set(`${cls}×${scene}`, (hits.get(`${cls}×${scene}`) ?? 0) + 1);
  return ROW_RULES[cls][scene];
}

export interface RowCtx {
  readonly data: PatchData; readonly doc: TreeDoc;
  /** 行の品 (無い時は種類を MOD だけで見る) */ readonly it: StageItem | null;
  /** 品の箱 id (エッセンスの同系統はその道だけ、S-33n ②) */ readonly at?: string;
  /** その品の ☑ の印 (無ければ印なしと見る) */ readonly marks: ReadonlySet<string> | null;
  readonly scene: Scene;
  /** held / lone: 残したい MOD に ☑ した候補か (☑ した = 印ありと同じ見せ方) */ readonly kept?: (m: StageMod) => boolean;
}
export interface RowVerdict { readonly kind: "named" | "nameless" | "veiled"; readonly why: ModWhy; readonly mark: boolean; readonly cls: RowClass; readonly scene: Scene; readonly cell: RowCell }

const MARK_MISS = new WeakMap<ReadonlySet<string>, { doc: TreeDoc; miss: MissAims }>();
/** 印の札の外れの式 (中身の鍵 contentParts と同じ札 = aimedGoalsOf)。同じ印の組は 1 回だけ作る */
function markMissOf(data: PatchData, doc: TreeDoc, marks: ReadonlySet<string>): MissAims {
  const had = MARK_MISS.get(marks);
  if (had && had.doc === doc) return had.miss;
  const miss = missAims(data, aimedGoalsOf(data, doc, marks));
  MARK_MISS.set(marks, { doc, miss });
  return miss;
}
/** (S-33n9) 品の MOD m の行の答え = 表 ROW_RULES[種類 × 印][場面] を引くだけ */
export function rowVerdictOf(ctx: RowCtx, m: StageMod): RowVerdict {
  const scene: Scene = m.fractured ? "fixed" : ctx.scene;
  if (m.unrevealed) return { kind: "veiled", why: "veiled", mark: false, cls: "veiled", scene, cell: cellOf("veiled", scene) };
  const k = modKindOf(ctx.data, ctx.doc, m, ctx.it, ctx.at);
  const named = k.kind === "named"; // 同じ系統も名前で出す (box B3。スイッチ simFamily は 12-03 に片付け)
  if (!named) return { kind: "nameless", why: k.why, mark: false, cls: "nameless", scene, cell: cellOf("nameless", scene) };
  const mark = scene === "held" || scene === "lone" ? !!ctx.kept?.(m) : !!ctx.marks && !!ctx.it && !isMissMod(m, markMissOf(ctx.data, ctx.doc, ctx.marks), ctx.it);
  const cls: RowClass = k.why === "lowTier" ? "lowTier" : mark ? "marked" : k.why === "family" ? "family" : "unmarked";
  return { kind: "named", why: k.why, mark, cls, scene, cell: cellOf(cls, scene) };
}
/** (S-33n3 ②) 品のネームド (✦・未発現の外) の modId = 残したい MOD の候補に出せる物 (既定で ☑) */
export function namedModIdsOf(data: PatchData, doc: TreeDoc, it: StageItem, at?: string): Set<string> {
  const out = new Set<string>();
  for (const m of [...it.prefixes, ...it.suffixes]) if (!m.fractured && rowVerdictOf({ data, doc, it, at, marks: null, scene: "box" }, m).kind === "named") out.add(m.modId);
  return out;
}
