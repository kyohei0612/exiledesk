/**
 * tree-jewel-lock.ts — シミュでジュエルを選べない・前のジュエルの木を開かない (S-12f、スイッチ jewelLock、11-25 オーナー「グレーアウトが良いね　MODの重みが全て非公表の為　としてホバー時に書いてくれ」)。
 * ジュエルか = エンジンの始まりのレアリティの表 (E-18b の startRarityOf が magic の 9 種) をそのまま使う (自前の一覧は持たない)。エミュはそのまま。
 * 前に作ったジュエルの木・レシピは消さず、開こうとした時に理由を出して開かない (blocked に入れ、SimTreePage の上の帯 TreeJewelNote が出す)
 */
import { ref } from "vue";
import { tr } from "../../../i18n/lang";
import { flag } from "../../../web/release-flags";
import { freshItem, type PatchData } from "../../../services/craft-stage/engine";
import { startRarityOf } from "../../../services/craft-stage/spec/judge";

/** 灰色の理由の文 (ベースの並びのホバー・開かない時の帯) */
export const jewelLockText = (): string => tr("MOD の重みが全て非公表の為", "Mod weights are not public");

/** そのベースをシミュで使えない理由 (使えれば null)。データがまだ・知らないベースは null */
export function jewelLockOf(data: PatchData | null | undefined, base: string): string | null {
  if (!flag("jewelLock") || !data || !base) return null;
  try {
    const it = freshItem(data, base, 1);
    return startRarityOf(base, it.cls.category) === "magic" ? jewelLockText() : null;
  } catch { return null; }
}

/** 開かなかった木のベース (無ければ null)。帯の × で消す */
export const jewelBlocked = ref<string | null>(null);
