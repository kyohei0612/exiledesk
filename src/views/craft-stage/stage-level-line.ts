/**
 * stage-level-line.ts — 棚のカードの頭の MOD レベルの帯を、骨と城塞の素材 (印の素材) にも出す (要望 c13faa5d、猫ごたつさん 12-17
 * 「保存骨やクリムゾンカッパー、クリムゾンアイアンなどについて、最高MODレベルを表記させないのでしょうか？」、スイッチ levelLine)
 *
 * M-21c。上級・完全のカレンシーの帯 (craft-stage-help.ts の stageFloor、要望 9c8a5f99) と同じ所・同じ形。値はエンジンの物だけ:
 * 古代の骨 = ANCIENT_BONE_FLOOR、印の素材 = markRow の minModLevel (グレーター 35・パーフェクト 50・血の小瓶 65)。
 * ゲームの札に下限の無い物 (保存された骨・噛み切られた骨・変質した鎖骨・クリムゾンアイアン等) は「下限なし」、
 * アップグレードの素材 (クリムゾンカッパー等) は段を 1 つ上げる (アイテムレベルまで、mark-help.ts の markHelp100 と同じ)。
 * ゲームの札に「最高 MOD レベル」の行はどの品にも無い (poe2db 1.0 の頁 12-17 の写し) ので、上はアイテムレベルと書く。
 */
import { ANCIENT_BONE_FLOOR, parseKey } from "../../services/craft-stage/engine";
import { markRow, markRules } from "../../services/craft-stage/apply-mark";
import { tr } from "../../i18n/lang";

/** 帯の中身。floor = 下限のある物 (黄色の帯)、plain = 下限の無い物・段を上げる物 (目立たない帯) */
export interface LevelLine { kind: "floor" | "plain"; text: string }

const floorLine = (n: number): LevelLine => ({ kind: "floor", text: tr(`MOD レベル ${n} 以上だけ付く`, `Only mod level ${n}+ tiers`) });
const noFloor = (): LevelLine => ({ kind: "plain", text: tr("MOD レベルの下限なし (アイテムレベルまでのティア)", "No mod level floor (tiers up to the Item Level)") });

/** 骨 (desecrate*) と印の素材 (mark:*) の帯。それ以外は null (カレンシーは今までの stageFloor) */
export function levelLineOf(key: string): LevelLine | null {
  if (key === "desecrate_ancient") return floorLine(ANCIENT_BONE_FLOOR);
  if (parseKey(key).type === "bone") return noFloor();
  const r = markRow(key);
  if (!r) return null;
  if (r.mark === "upgrade") return { kind: "plain", text: tr("印の MOD の段を 1 つ上げる (アイテムレベルまで)", "Raises the marked mod by one tier (up to the Item Level)") };
  if (r.minModLevel == null) return noFloor();
  // 血の小瓶の下限が「選ぶ MOD」に掛かる決まりの時は付く物ではなく選べる物の帯 (E-43a の bloodMinLevelOn)
  if (r.mark === "bloodmark" && markRules().bloodMinLevelOn === "chosen") return { kind: "floor", text: tr(`MOD レベル ${r.minModLevel} 以上の MOD にだけ印を付けられる`, `Only mods of mod level ${r.minModLevel}+ can be marked`) };
  return floorLine(r.minModLevel);
}
