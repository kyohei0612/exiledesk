/**
 * material-names.ts — ヴァールの天秤の素材の名前を、英語の画面ではジンのデータの英語で出す (U-60、A-35、2026-12-21)
 *
 * 英語の名前は src/i18n/currency-hover-en.json (currency-hover.ts の currencyHoverOf) から鍵で引く (G-05。名前を直書きしない)。
 * 日本語の画面とアプリ (日本語だけ) は、呼ぶ側が渡した今までの日本語をそのまま返す (字を 1 字も変えない。辞書も読まない)。
 * 英語の辞書は使う時に読む。読み終わるまでの一瞬は日本語のまま、読めたら画面が作り直される (shallowRef)。
 */
import { isEn } from "../../i18n/lang";
import { currencyHoverOf } from "../../services/currency/currency-hover";

/** 素材の鍵 → ジンのデータの鍵 (英語名の英数字だけを小文字で、currencyHoverOf と同じ潰し方) */
export const MATERIAL_DATA_KEY = {
  gcp: "gemcuttersprism",
  perfectJeweller: "perfectjewellersorb",
  vaal: "vaalorb",
  crystal: "crystallisedcorruption",
} as const;
export type NamedMaterial = keyof typeof MATERIAL_DATA_KEY;

/** ジンのデータの鍵から今の言語の名前。日本語の画面は ja のまま */
export function dataName(key: string, ja: string): string {
  if (!isEn.value) return ja;
  return currencyHoverOf(key)?.n || ja;
}

/** 素材 (プリズム・宝飾職人 (完全)・ヴァール・結晶) の名前 */
export const materialName = (k: NamedMaterial, ja: string): string => dataName(MATERIAL_DATA_KEY[k], ja);

/** 素材の名前をデータだけから (日英とも。読み込み前は …)。文の中に名前を入れる時に使う (G-05) */
export const materialDataName = (k: NamedMaterial): string => currencyHoverOf(MATERIAL_DATA_KEY[k])?.n ?? "…";

/** 原石 (スキル / スピリット) のレベル付きの鍵 */
export const uncutKey = (spirit: boolean, level: number): string => `uncut${spirit ? "spirit" : "skill"}gemlevel${level}`;
/** 仕上げのソーマタージ・フラックス (レベル 20) の鍵 */
export const FLUX20_KEY = "thaumaturgicfluxlevel20";
/** 名前の後ろの「(Level N)」を外す (Uncut Skill Gem (Level 15) → Uncut Skill Gem) */
export const withoutLevel = (name: string): string => name.replace(/\s*\((?:Level|レベル)\s*\d+\)$/, "");
