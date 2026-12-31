/**
 * 棚の「使えない物も表示」(U-13、要望 470f833d 12-31「使えないカレンシーが棚に出ないので、初心者には どこ? なぜ無い? になる」)。
 * オーナー 12-31「デフォルトでは非表示でおけだけど表示もできるようにしてグレーアウトさせようか」: 既定は切、入れた事はその端末に覚える。
 * 入の間は今の品に打てない物も各節の打てる物の後ろに灰色で出す (押しても持たない、理由はいつもの説明のカード = エンジンの useReason)。
 * エミュの棚とシミュの手の棚は同じ部品 (CurrencyShelf) なので、どちらで入れても同じ覚え。スイッチ shelfUnusable の下 (U-70)
 */
import { computed, ref, watch } from "vue";
import { flag } from "../../../web/release-flags";

const KEY = "shelf-show-unusable";

function load(): boolean {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
}

/** 切り替えの中身 (覚え) */
export const showUnusable = ref(load());
/** 切り替えを出すか (スイッチ) */
export const unusableToggleOn = flag("shelfUnusable");
/** 今、打てない物も出しているか */
export const unusableShown = computed(() => unusableToggleOn && showUnusable.value);

watch(showUnusable, (on) => {
  try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch { /* 覚えられなくても動く */ }
});
