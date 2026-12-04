/**
 * rune-on.ts — MOD 一覧の窓 (ModListWin) の「特殊 MOD (ルーン) オン / オフ」(U-12n。0.1.845 で本番入り、スイッチ runeMix は 12-04 に道と名前を消した)。
 * 窓の見る品にルーンを 1 つ差した形を作るだけ。差すのはエンジンの applyRune (E-75。差せない時はエンジンの訳)、窓の外の品・木は変えない。
 * オーナー 11-28「MOD一覧にカトラルーンとかの特殊モッドを見たい時に表示されないから、特殊MODONができるようにして要はルーンONOFFだね特殊もっど」
 */
import { applyRune, baseSocketsOf, runeKeyForId } from "../../../services/craft-stage/stage-runes";
import { runeEnOf, runeJaOf } from "../../../services/craft-stage/mod-list";
import { applyCurrency, stageRuneIds, type PatchData, type StageItem } from "../../../services/craft-stage/engine";
import { runePrep } from "../../../services/emulator/emu-engine";
import { tr } from "../../../i18n/lang";

export interface RuneChip { id: string; ja: string; key: string; label: string; item: StageItem | null; why: string | null }

/** その品で特殊 MOD を足すルーン (まだ差していない物) と、差した形の品 (差せなければ訳) */
export function runeChipsOf(data: PatchData | null, item: StageItem | null): RuneChip[] {
  if (!data || !item) return [];
  const on = stageRuneIds(item);
  return Object.keys(item.cls.pools.rune ?? {}).filter((id) => !on.includes(id)).map((id): RuneChip => {
    const ja = runeJaOf(id);
    const key = runeKeyForId(id);
    // 素の品はソケットが無いので、差せない時はエンジンの熟練工のオーブでソケットを 1 つ足してから差す (見るだけの品。窓の外は変えない)
    const direct = key ? applyRune(item, key, data) : null;
    const socket = key && !direct?.applied ? applyCurrency(data, item, "artificer", () => 0) : null;
    const viaSocket = key && socket?.applied ? applyRune(socket.item, key, data) : null;
    const r = direct?.applied ? direct : viaSocket?.applied ? viaSocket : direct;
    return { id, ja, key: key ?? "", label: tr(ja, runeEnOf(ja)), item: r?.applied ? r.item : null, why: r?.applied ? null : (r?.reason ?? tr("ルーンが見つからない", "Rune not found")) };
  });
}

/** その品に差せるルーンの数 = ソケットの数 (木のスタートと同じ規格外 = 熟練工の上限 + 1、baseSocketsOf) − もう差してある数 (U-12n、スイッチ runeMulti) */
export function runeRoomOf(item: StageItem | null): number {
  if (!item) return 0;
  return Math.max(0, Math.max(item.sockets ?? 0, baseSocketsOf(item.base, item.cls.category)) - (item.augments?.length ?? 0));
}

/** 押した順にルーンを差した形の品 (エンジンの runePrep = ソケットを規格外まで開けて順に嵌める、スパムシミュの下ごしらえと同じ。差せない物は飛ばす。見るだけの品、窓の外は変えない) */
export function runeStackOf(data: PatchData | null, item: StageItem | null, ids: readonly string[]): StageItem | null {
  if (!data || !item) return item;
  return runePrep(data, ids)?.(item) ?? item;
}
