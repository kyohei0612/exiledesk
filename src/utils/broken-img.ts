/**
 * broken-img.ts — 読めなかった絵の URL を覚えて、もう出さない (U-13、2026-12-30 オーナー「シンプルに画像がはてなマーク」)。
 * よその絵 (相場の assets.poe.ninja) が届かない時、iPhone の Chrome は壊れた「?」の絵を出すので、その <img> を消す (枠と名前・値段は残る)。
 * 覚えるのはページの間だけ (読み直せばまた試す)
 */
import { reactive } from "vue";

const broken = reactive(new Set<string>());
/** 出してよい絵 (空・読めなかった物は false) */
export const imgOk = (url: string | null | undefined): url is string => !!url && !broken.has(url);
/** <img @error> から呼ぶ */
export const markBroken = (url: string | null | undefined): void => { if (url) broken.add(url); };
