/**
 * チュートリアル・コースで使うお告げの鍵 (2026-12-11 tut-jimae。前は各ファイルが "OmenofSinistralExaltation" などの名前を文字で書いていた = 見張り check-engine-entry の F ③)。
 * 名前は持たず、側のあるお告げはエンジンの omenFor(手の種類, 側)、勢力のお告げはエンジンの FACTION_TAG (お告げ → 勢力の MOD のタグ) から引く。
 * 1.0 でお告げの名前が変わってもエンジンのデータの直し 1 か所で効く。引けない時は読み込みで落とす (テストで気づく)
 */
import { FACTION_TAG, jaOfOmen, omenFor, type StageSide } from "../craft-stage/engine";
import { enOf } from "../../state/for-share/craft-stage-shelf";

const side = (kind: string, s: StageSide): string => {
  const key = omenFor(kind, s);
  if (!key) throw new Error(`tut-omens: ${kind} の ${s} のお告げがエンジンに無い`);
  return key;
};
const faction = (tag: string): string => {
  const key = Object.keys(FACTION_TAG).find((k) => FACTION_TAG[k] === tag);
  if (!key) throw new Error(`tut-omens: 勢力 ${tag} のお告げがエンジンに無い`);
  return key;
};

/** 側のあるお告げ (左 = プレフィックス・右 = サフィックス) と勢力のお告げ */
export const TUT_OMEN = {
  /** 左側 / 右側の高貴 (高貴で付ける側) */
  sinExalt: side("exalt", "prefix"),
  dexExalt: side("exalt", "suffix"),
  /** 左側 / 右側の消去 (消去で消す側) */
  sinAnnul: side("annul", "prefix"),
  dexAnnul: side("annul", "suffix"),
  /** 左側 / 右側の抹消 (カオスで消す側) */
  sinErase: side("chaos", "prefix"),
  dexErase: side("chaos", "suffix"),
  /** 左側 / 右側の結晶化 (パーフェクトエッセンスで消す側) */
  sinCrystal: side("essence_perfect", "prefix"),
  dexCrystal: side("essence_perfect", "suffix"),
  /** 左手 / 右手のネクロマンシー (冒涜で付ける側) */
  sinNecro: side("desecrate", "prefix"),
  dexNecro: side("desecrate", "suffix"),
  /** 勢力のお告げ (発現の候補をその勢力の MOD だけに) */
  ulaman: faction("ulaman_mod"),
  amanamu: faction("amanamu_mod"),
  kurgal: faction("kurgal_mod"),
} as const;

/** お告げの日本語名 (エンジンの jaOfOmen = データ currency-hover-ja と同じ名前)。文の中で縮めた呼び名を書かず、ここから入れる (T-08、12-16)。引けない時は読み込みで落とす */
export const omenJa = (key: string): string => {
  const name = jaOfOmen(key);
  if (!name) throw new Error(`tut-omens: お告げ ${key} の日本語名がエンジンに無い`);
  return name;
};
/** お告げの英語名 (ゲームの英語名、棚と同じ enOf)。英語の文の中もここから (T-08、12-16) */
export const omenEn = (key: string): string => {
  const name = enOf(key, null);
  if (name === key) throw new Error(`tut-omens: お告げ ${key} の英語名が無い`);
  return name;
};
