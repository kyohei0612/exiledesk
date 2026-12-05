/**
 * daily-topic-card.ts — お題の知らせ (D-85b) に付ける品の絵の元。クラフト箱の絵 (D-20c) と同じ形 (server/web の box-card.js が絵にする) で、
 * 16:00 の台本 (scripts/_daily-roll-entry.ts) がお題を組んだ時にエンジンのデータから作り、お題の写し (daily_topics.type_snap の card) に残す。
 * 画面のカードを読む投稿 (daily-post-card.ts) と違い、字はお題の狙いの文 (ja) と段のまま。札 = 側と段 (1 は「P1」、ほかは「P2 以上」)
 * オーナー 11-16「これもクラフト箱みたいに画像で欲しいなついでにMODは文字で入らないしベースもいらない本日のクラフトお題で画像だけでいい」
 */
import type { PatchData } from "../../vendor/poe2htc/engine/types";
import art from "../../components/art/base-art.json";
import { classJa } from "../../services/items/base-catalog";
import { classOfBase } from "./daily-gen";
import { jaTypeName } from "../../i18n/item-names-ja";
import type { TopicQuality } from "./daily-quality";
import { CATALYSTS } from "../../services/htc/quality";
import { anyEleMod } from "../../services/craft-stage/any-ele";
import { RUNES } from "../../services/craft-stage/stage-runes";
import { requiredRunes } from "../../services/simulator/sim-engine/start-fracture";

/** 「刺すルーン: …」の行を出すか (D-85b、オーナー 11-28 の OK で入れた。絵の元は 9:00 の台本が作るので Web の出しとは別) */
export const CARD_RUNE_ON = true;

/** n = 品の名前、a = ベースの絵のファイル名、h = 種類・アイテムレベル・品質の行、r = MOD の行 (s = 側、g = 札、t = 文)、l = 言語、k = 絵の見出しの種類 */
export type TopicCard = { n: string; a: string | null; h: string[]; r: Array<{ s: "P" | "S"; g: string; t: string }>; l: "ja"; k: "topic" };

/** 字の元素の語を「いずれか」に (tree-ele-any の eleAnyText と同じ字。台本の束ねで木の作りを引かないようここに) */
const eleAnyText = (t: string): string => t.replace(/(火|冷気|雷)耐性/, "いずれかの元素耐性").replace(/(Fire|Cold|Lightning) Resistance/, "any Elemental Resistance");
/**
 * fromBox = 箱から出たお題。忍者産のお題 (fromBox が false) は一般の火・冷気・雷耐性の行を「いずれかの元素耐性」の字に (D-06c・D-85b、スイッチ dailyEleAny。
 * 11-23 オーナーの決め 10 = ア、ブラック 150 経由。画面と同じく忍者産だけ。印 anyEle がもう付いた狙いは字も替え済み)
 */
export function topicCard(data: PatchData, base: string, ilvl: number, aims: ReadonlyArray<{ modId: string; tier: number; ja?: string; en?: string; anyEle?: 1 }>, quality: TopicQuality | null, fromBox = true): TopicCard | null {
  const any = !fromBox;
  const r = aims.slice(0, 12).map((a) => {
    const s: "P" | "S" = data.mods.get(a.modId)?.type === "suffix" ? "S" : "P";
    const raw = (a.ja || a.en || "").replace(/\s+/g, " ").trim();
    const t = (any && !a.anyEle && anyEleMod(data, a.modId) ? eleAnyText(raw) : raw).slice(0, 120);
    return t ? { s, g: `${s}${a.tier}${a.tier === 1 ? "" : " 以上"}`, t } : null;
  }).filter((x): x is TopicCard["r"][number] => !!x)
    // 画面の完成形のカードと同じく全部プレ → 全部サフィ (各側の中はお題の狙いの順のまま。オーナー 12-04「プレフィックスとサフィックス逆転してる」D-37e)
    .map((x, i) => ({ x, i })).sort((a, b) => Number(a.x.s === "S") - Number(b.x.s === "S") || a.i - b.i).map(({ x }) => x);
  if (!r.length) return null;
  const cls = classOfBase(base);
  // 完成に刺すルーン (狙いのルーンの MOD のルーンだけ。アストリッドの創造性は出さない、オーナー 11-28「カトラだけでええよ見せるの」)。画面の完成形のカードと同じ requiredRunes (D-85b、オーナー 11-28「ささんと完成しない」)
  const runes = !CARD_RUNE_ON ? [] : requiredRunes(data, base, ilvl, aims).filter((x) => x.why === "rune-mod").map((x) => RUNES[x.en]?.ja ?? x.en);
  // 品質はカタリストの種類が分かるゲームの品の欄の字 (「品質 (マナモッド): +40%」、画面の qualityLabelOf と同じ表。絵はいつも日本語なので ja を直に。オーナー 12-05「ただの品質じゃなくてカタリスト マナモッドで 40%」)
  const qLabel = quality ? (CATALYSTS.find((c) => c.tag === quality.tag)?.label?.ja ?? "品質") : "";
  const h = [cls ? classJa(cls, false) : "", `アイテムレベル: ${ilvl}`, quality ? `${qLabel}: +${quality.value}%` : "",runes.length ? `刺すルーン: ${runes.join("・")}` : ""].filter(Boolean);
  return { n: jaTypeName(base) || base, a: (art as Record<string, string>)[base] ?? null, h, r, l: "ja", k: "topic" };
}
