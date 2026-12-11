/**
 * ベースの絵 (ゲーム内と同じ画像、2026-09-29)。scripts/build-base-art-from-client.mjs がクライアントから取り出して
 * public/base-art/*.webp に置く。本番のアプリは画像パック (asset-packs.ts、1 回だけ落とす) から読む。
 * 絵の無いベース (スキルジェムなど) と、画像パックがまだ無い時は null
 */
import art from "./base-art.json";
import { runeforgedOf } from "../../services/craft-stage/engine";
import { assetUrl } from "../../services/assets/asset-packs";
import { baseArt100 } from "../../services/htc/client-100-bases";

const MAP = art as Record<string, string>;
/**
 * ルーンフォージ版のベース (Runeforged / Runemastered / Runefather's ○○) → 元のベースの名前 (U-19b。ブラック 263 の頼み、オーナー 12-04「おすすめでおｋ」)。
 * 台本はルーンフォージ版を絵から外しているので、元のベースの絵を使う。元の名前は先頭の語を外した物 (そのベースの絵があれば先に使う。Runeforged Gladiatorial Helm は Gladiatorial Helm と Cassis Helm の両方の変種の名前で、名前では見分けられない)、
 * 外した名前のベースが無い物は
 * エンジンの対応 runeforgedOf (元のベース → 変種の名前、stage-runeforged.json) を絵の表のベースごとに引いて逆にする (最初に要った時に 1 回)
 */
let runeBase: ReadonlyMap<string, string> | null = null;
const runeBaseOf = (en: string): string | undefined =>
  (runeBase ??= new Map(Object.keys(MAP).flatMap((base) => runeforgedOf(base).map((v) => [v.name, base] as const)))).get(en);
const RUNE_HEAD = /^(Runeforged|Runemastered|Runefather's) /;
/** 絵の鍵: MAP に無いルーンフォージ版は元のベースへ戻す */
const keyOf = (en: string): string | undefined => {
  const c100 = baseArt100(en); // クライアント 1.0.0.1 の絵 (スイッチ client100、名前の入れ替わったベース・新しいベース)
  if (c100) return c100;
  if (MAP[en] || !RUNE_HEAD.test(en)) return MAP[en];
  const plain = en.replace(RUNE_HEAD, "");
  return MAP[plain] ?? MAP[runeBaseOf(en) ?? ""];
};
export const baseArt = (en: string): string | null => { const k = keyOf(en); return k ? assetUrl("base-art", `${k}.webp`) : null; };
/** 絵のファイル名 (拡張子なし)。シェアのカード (server/web/og-card.js の public/og-art/<名前>.png) に渡す */
export const baseArtFile = (en: string): string | null => keyOf(en) ?? null;
