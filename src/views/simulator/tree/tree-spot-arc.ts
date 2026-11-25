/**
 * tree-spot-arc.ts — 手の札に乗せた時の「ここへ行く」弧の矢印 (S-146b、スイッチ linkChipHover、開発版だけ・実験)。
 * 木の線の通り道を通らず、手の札の上の辺から行き先の箱の下の辺へ弧を描く。色は ↩ = 青・同じ枠 = 緑。
 * 11-14 オーナー「ホバー時にグレーアウトでツリー内関係なく飛行機とかの説明よく使われる矢印？弧を描いた矢印でアニメーションつけてここにいくよーみたいな感じで」
 */
import { BOX_W } from "../../../services/simulator/tree/tree-model";

export interface SpotArc { id: string; back: boolean; d: string; /** (S-51g) 同じ枠へ 2 本以上の時の何本目 (0 から) と色 */ nth?: number; tone?: string }

/**
 * (S-51g、スイッチ sameOnce) 同じ枠 (重ねた兄弟の表と裏) へ 2 本以上の線を引く時の色: 1 本目 水色・2 本目 緑、3 本目から 黄・桃 を順に
 * (11-25 オーナー「色分けもしたい水色と緑」)。1 本だけの時は今どおりの緑
 */
export const SAME_TONES = ["#67d4f5", "#6fd08c", "#f3d36b", "#f08fb8"] as const;

/**
 * 手の札の上の辺の出口 (sx, sy) から箱 (左上 q・高さ h) への弧 (11-14 オーナー「弧のルールもうちょい練った方が良いかもね」→ 決まり 1〜5、ブラック 107 経由):
 * 着く所はいつも行き先の箱の一番下の真ん中 (箱が札より下にある時だけ上の辺の真ん中)。3 次の曲線で、出口は真上 (下の箱へは真下) へ出て、
 * 着く所では辺に直角に入る (矢じりがいつも箱へ真っすぐ)。ふくらみの強さは縦の差の 0.4 倍 (40〜160) で全部同じ決まり。
 * 出口を行き先の左右の順に並べるので (呼ぶ側)、同じ札から出る弧どうしは交わらない
 */
export function spotArc(sx: number, sy: number, q: { x: number; y: number }, h: number): string {
  const down = q.y > sy, ex = q.x + BOX_W / 2, ey = down ? q.y : q.y + h;
  const d = Math.max(40, Math.min(160, Math.abs(ey - sy) / 2.5)) * (down ? 1 : -1);
  return `M ${sx} ${sy} C ${sx} ${sy + d} ${ex} ${ey - d} ${ex} ${ey}`;
}

/** 照らす物 (箱の id と色。back = ↩ の青、そうでなければ同じ枠の緑) */
export interface SpotLit { id: string; back: boolean }

const glow = (back: boolean): string => `drop-shadow(0 0 10px ${back ? "rgba(95,208,224,0.95)" : "rgba(111,208,140,0.95)"}) brightness(1.15)`;
/** 照らした箱の縁 (画面で 2px、札の色に合わせる: ↩ = 青・同じ枠 = 緑)。木は倍率で縮むので k = 倍率の逆数を掛ける */
const rim = (back: boolean, k: number): string => `outline: ${2 * k}px solid ${back ? "#5fd0e0" : "#6fd08c"}; outline-offset: ${2 * k}px; border-radius: ${6 * k}px;`;
/** 行き先の写し (縮めて見ている時に箱の上に重ねる) にも同じ光りと縁。w = 縁の太さ (写しの中の px、画面で 2px になる値) */
export const spotZoomRim = (back: boolean, w: number): Record<string, string> => ({
  filter: glow(back), outline: `${w}px solid ${back ? "#5fd0e0" : "#6fd08c"}`, outlineOffset: `${w}px`,
});
/** 関わらない物の暗さ (11-14 オーナー「任せるかな、みやすさをもっとーに」→ 25% から 12% へ) */
const DIM = 0.12;
/**
 * 乗せた手の札に関わる物を照らし、ほかを暗くする CSS (描き面 key の中だけ)。
 * boxes = 照らす箱 (乗せた札の元の箱・行き先の箱・同じ行き先を指すほかの手の札の元の箱)、chips = 照らす手の札 (乗せた札と、同じ行き先を指すほかの札。札の印は元の箱の id)。
 * 11-14 オーナー「その範囲で全部ライトアップして」(前は行き先の箱だけ光らせ、元の箱は暗くしないだけ・同じ行き先を指すほかの札は暗くしていた)
 */
export function spotCss(key: string, boxes: readonly SpotLit[], chips: readonly SpotLit[], k = 1): string {
  if (!boxes.length) return "";
  const root = `[data-tree-canvas][data-spot="${key}"]`;
  const keepB = boxes.map((b) => `:not([data-id="${b.id}"])`).join(""), keepC = chips.map((c) => `:not([data-hand-of="${c.id}"])`).join("");
  return [
    `${root} .vue-flow__node${keepB} { opacity: ${DIM}; }`,
    `${root} [data-tree-lines] { opacity: ${DIM}; }`,
    `${root} [data-hand-of]${keepC} { opacity: ${DIM}; }`,
    ...boxes.map((b) => `${root} .vue-flow__node[data-id="${b.id}"] { filter: ${glow(b.back)}; ${rim(b.back, k)} }`),
    ...chips.map((c) => `${root} [data-hand-of="${c.id}"] { filter: ${glow(c.back)}; }`),
  ].join("\n");
}
