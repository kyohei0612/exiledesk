/**
 * pick-close.ts — 段の表の付け方を選び終えたら段の表を閉じる、の 1 つの決まり (U-12m、スイッチ pickClose)。
 * 全部の画面の MOD の表 (ModTable) で同じ。前は画面ごとの小窓の印 (エミュの data-mod-add-menu など) を並べた一覧で、
 * シミュの付け方の小窓 (data-mod-attach-ways・data-ele-any-ways) が入っておらず、シミュだけ開いたままだった。
 * 閉じる = 小窓 (role=menu) の押せる項目 (付け方・フラックス・外す)。
 * 閉じない = 灰色の項目 (aria-disabled、訳を出すだけ)・次の小窓へ進む項目 (aria-haspopup、フラックスの「›」= data-attach-flux)。
 * 段の表の中のボタン (発現の窓の「発現で選ぶ」S-32d・狙いの窓の「選ぶ」) は小窓でないので閉じない。
 */
export const PICK_CLOSE = '[role="menu"] [role="menuitem"]:not([aria-disabled="true"]):not([aria-haspopup]):not([data-attach-flux])';
