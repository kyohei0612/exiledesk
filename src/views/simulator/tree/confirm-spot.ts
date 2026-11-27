/**
 * confirm-spot.ts — 要確認のカードを開いている間の木の照らし (S-201 ③、スイッチ checkCard)。
 * 手の札に乗せた時の照らし (tree-spot-arc の spotCss・spotArc) と同じ作りで、輪の箱と手の札だけを残してほかを暗くし、↩ を青い弧で引く。
 * 輪の箱の縁は要確認のカードと同じ赤、箱の上に役の札 (「ここで打つ」「↩ ここへ戻る」) を付ける (オーナー 11-27「ループの原因となってる枠だけ表示して」)
 */
import { tr } from "../../../i18n/lang";
import { BOX_W, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { spotArc, spotCss, type SpotArc } from "./tree-spot-arc";
import { flag } from "../../../web/release-flags";

type Edge = { id: string; jx: number; jy: number; backLines?: Array<{ id: string }> };
/** (スイッチ stopConfirm) 道の色: 1 周目 水色・2 周目 橙・止まる / 戻る箱 黄色 */
const TONE: Record<string, string> = { lap1: "56,189,248", lap2: "251,146,60", stop: "252,211,77", back: "252,211,77" }; // 止まる / 戻る箱は要確認の黄色 (オーナー 11-28「要確認の枠は黄色」)
type Pos = { x: number; y: number };

/** 照らしの中身 (TreeCanvas の spot と同じ形)。key は描き面の data-spot */
export function confirmSpot(doc: TreeDoc, boxes: readonly string[], edges: readonly Edge[], at: {
  posOf: (id: string) => Pos | null; bodyH: (id: string) => number; drawnBack: (id: string) => string | null; chipK: number; k: number;
  /** 役の札の倍率 = 木の画面での倍率の逆数 (50% 以下の見るだけの倍率でも札の字は画面で 13px のまま。無ければ k) */
  lk?: number;
  /** (スイッチ stopConfirm) 箱ごとの色と役の札 (無ければ今の赤と「ここで打つ」など) */
  look?: Readonly<Record<string, { tone: string; role: string }>>;
}): { key: string; arcs: SpotArc[]; css: string } | null {
  const ids = new Set(boxes.filter((id) => doc.boxes[id]));
  if (!ids.size) return null;
  const arcs: SpotArc[] = [], backTo = new Set<string>();
  // 手の札の ↩ (結果の箱が ↩ だけで描かれていない時、札の下の「↩ n 段目へ」) から戻り先へ
  for (const e of edges) {
    if (!ids.has(e.id)) continue;
    for (const l of e.backLines ?? []) {
      const q = at.posOf(l.id);
      if (!q) continue;
      backTo.add(l.id);
      arcs.push({ id: l.id, back: true, d: spotArc(e.jx, e.jy + (q.y > e.jy ? 14 : -14) * at.chipK, q, at.bodyH(l.id)) });
    }
  }
  // 描いた ↩ の箱から戻り先へ (箱の上の辺から)
  for (const id of ids) {
    const to = at.drawnBack(id), p = at.posOf(id), q = to ? at.posOf(to) : null;
    if (!to || to === id || !p || !q) continue;
    backTo.add(to);
    arcs.push({ id: to, back: true, d: spotArc(p.x + BOX_W / 2, q.y < p.y ? p.y - 14 : p.y + at.bodyH(id), q, at.bodyH(to)) });
  }
  const lit = [...new Set([...ids, ...backTo])].filter((id) => at.posOf(id)).map((id) => ({ id, back: true }));
  const chips = [...ids].filter((id) => doc.boxes[id]?.hand).map((id) => ({ id, back: true }));
  if (!lit.length) return null;
  const key = "confirm", root = `[data-tree-canvas][data-spot="${key}"]`, k = at.k, lk = at.lk ?? k;
  const role = (id: string): string => {
    if (at.look?.[id]) return at.look[id]!.role;
    if (at.look && flag("lapTwo" as never)) return ""; // (スイッチ lapTwo) 道の照らしの間は札を 3 種類だけ (戻り先の線の先の箱に既定の「↩ ここへ戻る」を足さない)
    const hand = ids.has(id) && !!doc.boxes[id]?.hand, back = backTo.has(id);
    return hand && back ? tr("ここで打つ → ↩ ここへ戻る", "Craft here → ↩ back here") : hand ? tr("ここで打つ", "Craft here") : back ? tr("↩ ここへ戻る", "↩ Back here") : tr("輪の中", "In the loop");
  };
  // (スイッチ lapTwo) 照らす箱は左の箱ほど前に (右の外の札が右隣の照らす箱の下に潜って「ここへ戻」で切れた = d-ff66 の 11 段目の兄弟)
  const lapZ = flag("lapTwo" as never) ? [...lit].sort((a, b) => at.posOf(b.id)!.x - at.posOf(a.id)!.x).reduce((m, b, i) => m.set(b.id, 1000 + i), new Map<string, number>()) : null;
  const rgbOf = (id: string): string => (at.look ? TONE[at.look[id]?.tone ?? "stop"]! : "248,113,113"); // 道の照らしでない時 (スイッチ stopConfirm の外) は今の赤
  const css = [
    spotCss(key, lit, chips, k),
    // 縁を赤に (要確認のカードと同じ色)。手の札も赤く光らせる
    // 輪の箱は前に出す (左の役の札が隣の薄い箱の下に潜らない)
    ...lit.map((b) => `${root} .vue-flow__node[data-id="${b.id}"] { z-index: ${lapZ?.get(b.id) ?? 1000} !important; outline-color: rgb(${rgbOf(b.id)}); filter: drop-shadow(0 0 10px rgba(${rgbOf(b.id)},0.9)) brightness(1.12); }`),
    ...chips.map((c) => `${root} [data-hand-of="${c.id}"] { filter: drop-shadow(0 0 8px rgba(${rgbOf(c.id)},0.95)); }`),
    // 役の札 (箱の左上の外、画面で 12px の字)。(スイッチ confirmTagIn) どの箱でも札を箱の枠の右の外に (札の左端を箱の右の線の 8px 外、左端の列の箱でも段の列の下に入らない。CSS だけ、測りなし)
    // (スイッチ lapTwo) 札の無い道の箱 (役が空) は札を描かない
    ...lit.filter((b) => role(b.id) !== "").map((b) => `${root} .vue-flow__node[data-id="${b.id}"]::before { content: ${JSON.stringify(role(b.id))}; position: absolute; ${flag("confirmTagIn") ? `left: calc(100% + ${8 * lk}px)` : `right: calc(100% + ${8 * lk}px)`}; top: ${36 * k}px; z-index: 30; white-space: nowrap; font-size: ${13 * lk}px; font-weight: 700; line-height: 1.5; padding: 0 ${6 * lk}px; border-radius: ${4 * lk}px; background: #b91c1c; color: #fff; box-shadow: 0 0 ${8 * lk}px rgba(248,113,113,0.8); }`),
  ].join("\n");
  return { key, arcs, css };
}
