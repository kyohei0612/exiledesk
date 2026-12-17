/**
 * tree-chip-tags.ts — 手の札の下の枠の札に文を付ける (S-142s2)。
 * どの札を出すかは services の tree-chip-under の underKinds 1 か所 (段の間の広げも同じ物を見る)。ここは種類ごとの文だけ。
 * 11-26 オーナー「札は全部下ruleで統一させてくれ散らばってたら１管理にまとめて」。
 * スマホの道の選んだ枝 (choice) は札の中の続きの文なので今のまま札の中。
 */
import type { Hand, TreeDoc } from "../../../services/simulator/tree/tree-model";
import { tr } from "../../../i18n/lang";
import { veilKeep } from "../../../services/simulator/tree/tree-veil";
import { parseRuneKey } from "../../../services/craft-stage/engine";
import { type LvClass } from "../../../services/simulator/tree/tree-whittle";
import { noteParts, underKinds, whittleNoAim, type UnderKind } from "../../../services/simulator/tree/tree-chip-under";
import { handName, mixWord } from "./tree-names";
import { isFixedHand } from "../../../services/simulator/tree/tree-hands";

export type ChipTag = { kind: UnderKind; text: string; title?: string; lane?: LvClass };

const LANE: Record<LvClass, [string, string]> = { lo: ["▼ 低い", "▼ Lower"], eq: ["＝ 同じ", "= Same"], hi: ["▲ 高い", "▲ Higher"] };

/** 狙い無しの札の文 (無ければ null)。骨は 2 択 (S-37): 未発現のまま = 「未発現」、発現 = 札なし。ほか (後から打つ発現も) は「狙い無し」。
 * (hand E0b) 結果が打つ前に決まる手 (フラックス・ルーン) は ☑ を写すだけなので札なし (前の保存の free が残っていても) */
export const freeWord = (doc: TreeDoc, id: string, h: Hand | null): string | null => {
  if (!h || !(h.free || veilKeep(h) || whittleNoAim(doc, id, h))) return null;
  if (isFixedHand(h.currency)) return null;
  return veilKeep(h) ? tr("未発現", "unrevealed") : tr("狙い無し", "no target");
};

/** ルーンの手の名前 (札に小さく「ルーン」。木の側で自動に嵌めるルーンは無い) */
export const runeOf = (h: Hand | null): string | null => (h && parseRuneKey(h.currency) ? handName(h.currency) : null);

/** ↩ の戻り先の文 (S-146d ②)。段の番号が無い時だけ「↩ 前の段へ (n)」 */
export const backWord = (backs: number, steps: readonly number[]): string =>
  steps.length ? tr(`↩ ${steps.join("・")} 段目へ`, `↩ To step${steps.length > 1 ? "s" : ""} ${steps.join(", ")}`) : tr(`↩ 前の段へ (${backs})`, `↩ Earlier step (${backs})`);

/** (view C14) 箱の下の行から寄せた手の付け足しの文 (tree-names の handTail・handLines と同じ言葉) */
const noteWords = (h: Hand): string[] => noteParts(h).map((p) =>
  p === "skip" ? tr("打たない", "Skip")
  : p === "cat" ? (h.catalystCount ? tr(`先に ${handName(h.catalyst!)} ${h.quality}% (${h.catalystCount} 個)`, `First ${handName(h.catalyst!)} ${h.quality}% (×${h.catalystCount})`) : tr(`先に ${handName(h.catalyst!)} 最大まで`, `First ${handName(h.catalyst!)} to max`))
  : p === "keep" ? (h.keep!.length ? tr(`${h.keep!.length} MOD 残す`, `Keep ${h.keep!.length}`) : tr("どれが消えてもよい", "Any mod may go"))
  : p === "reforge" ? mixWord(h).replace(/^ /, "") + (mixWord(h) ? " " : "") + tr(`→ リフォージ (${h.marks!.length} MOD)`, `→ Reforge (${h.marks!.length} mod${h.marks!.length === 1 ? "" : "s"})`)
  : p === "max" ? tr("品質を最大まで", "To max quality")
  : tr("発現", "Reveal"));
/** 手の札の下の枠に並べる札 (種類は underKinds、文をここで付ける) */
export const chipTags = (doc: TreeDoc, id: string, h: Hand | null, o: { lane?: LvClass | null; backs?: number; backSteps?: readonly number[] }): ChipTag[] =>
  underKinds(doc, id, h, o).map((kind): ChipTag => {
    if (kind === "lane") return { kind, text: tr(LANE[o.lane!][0], LANE[o.lane!][1]), lane: o.lane! };
    if (kind === "hold") return { kind, text: tr("持つ", "Hold"), title: tr("予見の箱: まだ使わずに持って結果を見る", "Foresight: held, not used yet") };
    if (kind === "free") return { kind, text: freeWord(doc, id, h) ?? "" };
    if (kind === "rune") { const r = runeOf(h); return { kind, text: tr("ルーン", "Rune"), title: tr(`この手でルーンが嵌まる: ${r} (一度嵌まったら戻っても嵌まったまま)`, `A rune is socketed at this step: ${r} (stays socketed on return paths)`) }; }
    if (kind === "note") return { kind, text: noteWords(h!).join(tr("・", " · ")) };
    return { kind, text: backWord(o.backs ?? 0, o.backSteps ?? []), title: tr("乗せると戻り先へ線が出る", "Hover to show where it goes back") };
  });
