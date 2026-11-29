/**
 * tree-ess-clash-sync.ts — 「<エッセンス> と同じ系統が付いた」予測不可の枝 (S-33e2、鍵 ec:) をそろえる。整理 (S-201 ①) のたび・開いた時に、
 * 手のある箱ごとに要る箱 (services の tree-ess-clash-need が決める) を ↩ 作り直し (自動) で足し、要らない物は人の決め (手・人が付けた ↩・完成 / 失敗) が無ければ消す。
 * 先に本線 (エッセンス以外の手の箱) をそろえ、配置を出し直してから網 (エッセンス / 合金の箱) を見る = 本線へ行った人の形を網で 2 重に数えない。
 * オーナー 11-30「ハズレMODの枠の横に枝として枠増やすしかないよなまず」
 */
import type { PatchData } from "../../../services/craft-stage/engine";
import { drop, type TreeBox, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { addOut } from "../../../services/simulator/tree/tree-model-ops";
import { RESTART } from "../../../services/simulator/tree/tree-shape";
import { frameOfDoc } from "../../../services/simulator/tree/tree-frame";
import { effectOf } from "../../../services/simulator/tree/tree-hands";
import { clashKey, isClashBox } from "../../../services/simulator/tree/tree-ess-clash";
import { clashNeeds } from "../../../services/simulator/tree/tree-ess-clash-need";

/** 箱 b の下の鍵 ec: の箱を keys にそろえる。木を変えたら true */
function syncOne(d: TreeDoc, b: TreeBox, keys: ReadonlySet<string>): boolean {
  let changed = false;
  for (const o of [...b.outs]) {
    const c = d.boxes[o];
    if (!c || !isClashBox(c) || keys.has(c.junkKey!) || c.hand || (c.back && !c.autoBack) || c.done) continue;
    drop(d, [c.id]); b.outs = b.outs.filter((x) => x !== c.id); changed = true;
  }
  for (const k of keys) {
    if (b.outs.some((o) => isClashBox(d.boxes[o]) && d.boxes[o]!.junkKey === k)) continue;
    const c = d.boxes[addOut(d, b.id, "blocked", k)]!;
    c.back = RESTART; c.autoBack = true; changed = true;
  }
  return changed;
}
/** 本線 (ess = false) か網 (ess = true) の箱を全部そろえる (見る間は木を変えない) */
function syncPart(data: PatchData, d: TreeDoc, ess: boolean): boolean {
  const fr = ess ? frameOfDoc(data, d) : null, want = new Map<string, Set<string>>();
  for (const b of Object.values(d.boxes)) if (b.hand && (effectOf(b.hand.currency) === "essence") === ess) want.set(b.id, new Set(clashNeeds(data, d, b.id, fr?.frames.get(b.id)?.alts ?? []).map((x) => clashKey(x.ess))));
  let changed = false;
  for (const b of Object.values(d.boxes)) {
    if (b.hand && (effectOf(b.hand.currency) === "essence") !== ess) continue;
    if (!b.hand && ess) continue; // 手の無い箱に残った物は本線の回で消す
    if (syncOne(d, b, want.get(b.id) ?? new Set())) changed = true;
  }
  return changed;
}
/** 木を変えたら true */
export function syncEssClash(data: PatchData, d: TreeDoc): boolean {
  const a = syncPart(data, d, false);
  return syncPart(data, d, true) || a;
}
