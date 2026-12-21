import { jaExchangeGroup } from "./currency-exchange";
import { jaNinjaGroup } from "../views/currency/ninja-categories";
/**
 * POE2 アイテムカテゴリ ID の日本語ローカライズ
 * poe2scout の CategoryApiId 値を日本語に変換する
 *
 * v0 段階の暫定マップ。POE2 公式日本語クライアントは **基本カタカナ語**を使うため、
 * 「遠征」ではなく「エクスペディション」のように転写する。
 *
 * **TODO**: 将来 RePoE fork (poe2) の正規 JA データに置換し、機械的に検証する。
 *   - https://github.com/repoe-fork/poe2
 */

const categoryJaMap: Record<string, string> = {
  // === 通貨基本 ===
  currency: "カレンシー",
  shard: "シャード",
  catalyst: "カタリスト",
  splinter: "スプリンター",
  fragment: "フラグメント",
  fragments: "フラグメント",

  // === 強化系（POE1 系譜） ===
  essence: "エッセンス",
  essences: "エッセンス",
  omen: "オーメン",
  rune: "ルーン",
  runes: "ルーン",
  jewel: "ジュエル",

  // === リーグ機構（POE2 公式日本語はカタカナ転写） ===
  expedition: "エクスペディション",
  sanctum: "サンクタム",
  ritual: "リチュアル",
  delirium: "デリリウム",
  breach: "ブリーチ",
  ultimatum: "アルティメイタム",
  abyss: "アビス",
  incursion: "インカージョン",

  // === POE2 固有 ===
  vaal: "ヴァール",
  bone: "ボーン",
  distilled: "蒸留した感情",
  soulcore: "ソウルコア",
  tablet: "タブレット",
  idol: "アイドル",
  lineagesupportgems: "リネージュサポート",
  uncutgems: "ジェムの原石",
  vaultkeys: "聖遺物の鍵",
  verisium: "ヴェリシウム",

  // === ユニーク装備 (poe2scout の Uniques のカテゴリ。2026-09-26 ユニーク装備価格推移用) ===
  accessory: "アクセサリー",
  armour: "防具",
  weapon: "武器",
  flask: "フラスコ",
  map: "マップ",
  relic: "レリック",
  charm: "チャーム",
  waystone: "ウェイストーン",
  favorites: "お気に入り",

  // === ジェム系（参考、Currency Exchange に通常無いが将来用） ===
  "skill-gem": "スキルジェム",
  "support-gem": "サポートジェム",
  "spirit-gem": "スピリットジェム",
};

export function jaCategory(apiId: string): string {
  // 2026-09-09: ゲーム内取引所の分類 (`x:Currency` 等) はクライアントの公式名で
  // 2026-12-21: poe.ninja の 15 分類 (`n:Currency` 等、A-18) が先
  return jaNinjaGroup(apiId) ?? jaExchangeGroup(apiId) ?? categoryJaMap[apiId] ?? apiId;
}
