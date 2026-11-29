/**
 * tree-ess-clash-sync.ts — 「<エッセンス> と同じ系統が付いた」予測不可の枝 (S-33e2、鍵 ec:) をそろえる。整理 (S-201 ①) のたび・開いた時に、
 * 手のある箱ごとに要る箱 (services の tree-ess-clash-need が決める) を未設定の箱で足し、要らない物は人の決め (手・人が付けた ↩・完成 / 失敗) が無ければ消す。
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
    const have = b.outs.map((o) => d.boxes[o]).find((c) => isClashBox(c) && c!.junkKey === k);
    if (have) { if (have.autoBack && have.back === RESTART && !have.hand) { have.back = null; delete have.autoBack; changed = true; } continue; } // 前の版の自動の ↩ スタートは外して未設定に戻す
    addOut(d, b.id, "blocked", k); changed = true; // 普通の未設定の箱 (他の外れの箱と同じ。100 人回しはここで止まる = tree-run)
  }
  return changed;
}
type Want = Map<string, Set<string>>;
/** 本線 (ess = false) か網 (ess = true) の箱を全部そろえる (見る間は木を変えない)。want = 前に数えた要る箱 (同じ木ならそのまま使う) */
function syncPart(data: PatchData, d: TreeDoc, ess: boolean, memo?: Want): { changed: boolean; want: Want } {
  let want = memo;
  if (!want) {
    const fr = ess ? frameOfDoc(data, d) : null;
    want = new Map<string, Set<string>>();
    for (const b of Object.values(d.boxes)) if (b.hand && (effectOf(b.hand.currency) === "essence") === ess) want.set(b.id, new Set(clashNeeds(data, d, b.id, fr?.frames.get(b.id)?.alts ?? []).map((x) => clashKey(x.ess))));
  }
  let changed = false;
  for (const b of Object.values(d.boxes)) {
    if (b.hand && (effectOf(b.hand.currency) === "essence") !== ess) continue;
    if (!b.hand && ess) continue; // 手の無い箱に残った物は本線の回で消す
    if (syncOne(d, b, want.get(b.id) ?? new Set())) changed = true;
  }
  return { changed, want };
}
/**
 * 同じ木 (署名が同じ) で数え直さない = 見本・エンジンの枝の数え・道の辿りは箱ごとに重く、作り直しと手を決めるたびに毎回やっていた (オーナー 11-30「ツリー重くなった」)。
 * 署名ごとに 2 回 (本線・網) の要る箱を覚え、同じ木ならそれをそのまま当てる (木の変え方は同じ)
 */
const memo = new WeakMap<PatchData, Map<string, [Want, Want]>>();
/** 木を変えたら true */
export function syncEssClash(data: PatchData, d: TreeDoc): boolean {
  const m = memo.get(data) ?? memo.set(data, new Map()).get(data)!, sig = JSON.stringify(d), hit = m.get(sig);
  const a = syncPart(data, d, false, hit?.[0]), b = syncPart(data, d, true, hit?.[1]);
  if (!hit) { if (m.size >= 8) m.delete(m.keys().next().value!); m.set(sig, [a.want, b.want]); }
  return a.changed || b.changed;
}
