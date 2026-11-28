/**
 * daily-show-item.ts — デイリーのお題の完成形のカード (見本) に見せる品だけから、自動で差したアストリッドの創造性を外す (D-37e5、スイッチ dailyRuneLine)。
 * 中の完成形 (placeMods → runeSocketed、2 つ目のクラフト MOD を付けるためのアストリッド)・完成の判定・木・シミュの見本は触らない。
 * ソケットはベースの規格外の数 (E-76a) に戻す (残ったルーンの数がそれより多ければその数)。DailyAimCard・DailyFracPick が同じここを呼ぶ
 */
import { ASTRID_EN } from "../../services/craft-stage/apply-essence";
import { baseSocketsOf } from "../../services/craft-stage/stage-runes";
import type { StageItem } from "../../services/craft-stage/types";
import { flag } from "../../web/release-flags";

export function withoutAutoAstrid(item: StageItem): StageItem {
  if (!flag("dailyRuneLine")) return item;
  const augs = item.augments ?? [];
  if (!augs.some((a) => a.en === ASTRID_EN)) return item;
  const left = augs.filter((a) => a.en !== ASTRID_EN);
  return { ...item, augments: left, sockets: Math.max(baseSocketsOf(item.base, item.cls.category), left.length) };
}
