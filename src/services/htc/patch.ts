/**
 * patch.ts — 取り込んだクラフトエンジンにデータを渡す (2026-09-22)
 *
 * エンジン本体 (src/vendor/poe2htc) は純粋な計算だけで、読み込みは持っていません
 * (node:fs を使う loader は取り込み時に外しました)。ここが唯一の入口です。
 *
 * MOD 表は 4 MB あるので**動的 import** にしてあります。クラフト計算の画面を開くまで
 * 落ちてこないので、起動と他の画面には効きません。
 *
 * 同梱データは patch 0.5.0 (2026-07-04 生成) なので、今リーグのベースを知りません。
 * `extra-bases.json` (クライアントから生成、`scripts/build-htc-bases-from-client.mjs`) を
 * ここで重ねて埋めます。上流の `data/` は触りません。
 */
import { inGroup } from "../mods/item-classes";
import { splitMixedRuneMods } from "./rune-split";
import { indexPatch } from "../../vendor/poe2htc/engine/indexPatch";
import { applyWeightOverrides } from "./weight-overrides";
import { noteFixMiss, resetFixMisses } from "./fix-misses";
import poolFixes from "./poe2db-pool-fixes.json";
import handFixes from "./poe2db-pool-fixes-hand.json";
import { applyPoe2dbTagFixes } from "./poe2db-tag-fixes";
import { applyAbyssSuffix } from "./poe2db-abyss-fix";
import { dropGoneIn100 } from "./gone-in-100";
import { jewels100, swapLines100, swapStats100 } from "./changed-in-100";
import { pools100, swapStatsPools100 } from "./pools-100";
import { genesisPools } from "./genesis-pools";
import { applySpellTags } from "./spell-tags";
import { applyEssenceFamilies } from "./essence-families";
import { withBloodMods } from "../craft-stage/blood-mods";
import { applyPoe2dbValueFixes } from "./poe2db-value-fixes";
import { applyPoe2dbImplicitFixes, implicitStatOrder } from "./poe2db-implicit-fixes";
import { applyImplicits100, implicitStats100 } from "./implicits-100";
import { applyBases100, implicitStatsBases100 } from "./client-100-bases";
import { applySoulMods100 } from "./soul-mods-100";
import { applyClient100 } from "./client-100";
import runeWeights from "./rune-weights.json"; // E-03 公開値の無い重みは CoE (ルーンの特殊 MOD)
import runeWeightsHand from "./rune-weights-hand.json"; // E-03b オーナーの決めた重み (コルの狩り 11-14)。CoE の後に重ねる
import modStats from "./mod-stats.json";
import implicitStats from "./implicit-stats.json";
import type { Mod, PatchData } from "../../vendor/poe2htc/engine/types";
// 型は 2026-09-26 に patch-types.ts へ分けた
import type { BaseInfo, DropOnlyInfo, ExtraBases, JewelBases, PatchExtras, PoolAdd, ReadonlyPool } from "./patch-types";
/** 石板の部位と MOD (`scripts/build-tablet-bases.mjs` の出力 tablet-bases.json。ジュエルと同じ形で、感情・コラプトの表は無い。E-18e) */
type TabletBases = Pick<JewelBases, "generated" | "source" | "items" | "mods" | "baseInfo">;
/** ウェイストーンの部位と MOD (`scripts/build-waystone-bases.mjs` の出力 waystone-bases.json。石板と同じ形。ご褒美の表 rewards は craft-stage/apply-waystone.ts が読む。E-18g) */
type WaystoneBases = TabletBases;
export type { BaseInfo, DropOnlyInfo, DropOnlyTier, PatchExtras } from "./patch-types";

let cached: Promise<PatchData> | null = null;

let extras: PatchExtras | null = null;

/** 直前の `loadHtcPatch()` が何を補ったか。読み込み前は null */
export function htcPatchExtras(): PatchExtras | null {
  return extras;
}

let familyTexts: Record<string, Record<string, string[]>> = {};
let modTags: Record<string, string[]> = {};
let modSides: Record<string, "P" | "S" | "?"> = {};
let dropOnly: Record<string, { tag: string; side: "P" | "S"; name: string }> = {};
let familyStats: Record<string, Record<string, string[]>> = {};
let baseLimits: Record<string, { prefixes: number; suffixes: number }> = {};
let baseInfo: Record<string, BaseInfo> = {};

/** ベース名 → 素性。知らないベースは undefined */
export function htcBaseInfo(): Record<string, BaseInfo> {
  return baseInfo;
}

/** ベース名 → 枠。素と同じベースは入っていない */
export function htcBaseLimits(): Record<string, { prefixes: number; suffixes: number }> {
  return baseLimits;
}

/** family → 個数ごとの stat id 並び。stat を持たない MOD に貸す */
export function htcFamilyStats(): Record<string, Record<string, string[]>> {
  return familyStats;
}

/** family → カタリストが見るタグ。`quality.ts` が「この MOD は底上げされるか」に使う */
export function htcModTags(): Record<string, string[]> {
  return modTags;
}

/**
 * 文面 (正規化済み) → どちら側の枠に入るか。
 *
 * **エンジンが知らない MOD でも引けます。**クラフトでは付かない MOD (ブリーチの樹の指輪など)
 * も枠は使うので、これが無いと「まだ空いている」と思い込んで、実際には入らない構成を
 * 「作れます」と言ってしまいます。両側に同じ文面がある物は `?`。
 */
export function htcModSides(): Record<string, "P" | "S" | "?"> {
  return modSides;
}

/**
 * 文面 (正規化済み) → 創生の樹 (ブリーチ) からしか出ない MOD の情報。
 *
 * **クラフトでは付きません。**狙いに入っていたら「買うしかない」と**理由つきで**断れます。
 * `tag` は 4 系統 (`genesis_tree_caster` / `genesis_tree_minion` / `breach_desecration` /
 * `tower_augment_breach`)。通常プールでも出る物は入っていません。
 */
export function htcDropOnly(): Record<string, DropOnlyInfo> { // E-13 創生の樹など落ちる物だけの MOD
  return dropOnly;
}

/**
 * クラス id → family → 今の文言。`bridge-index.ts` が同梱の古い文言を補うのに使う。
 *
 * ここに置いてあるのは **`extra-bases.json` を静的 import しないため**です。patch.ts の
 * 動的 import 1 か所だけが読み、他はこの関数越しに受け取る。そうしないと 192 KB が
 * 起動時のバンドルに入ります。
 */
export function htcFamilyTexts(): Record<string, Record<string, string[]>> {
  return familyTexts;
}

/**
 * MOD 表とベース表を読んで索引を作る (1 回だけ。2 回目からは同じ物を返す)。
 * 取り込んだ版は patch 0.5.0 + クライアント由来の追加分。
 */
export function loadHtcPatch(): Promise<PatchData> { // E-01・E-02・E-10・E-16 poe2db 由来の置き場を 1 か所で読む
  if (!cached) {
    cached = (async () => {
      const [mods, bases, extraRaw, jewelRaw, tabletRaw, waystoneRaw] = await Promise.all([
        import("../../vendor/poe2htc/data/mods.json"),
        import("../../vendor/poe2htc/data/base_items.json"),
        import("./extra-bases.json"),
        import("./jewel-bases.json"),
        import("./tablet-bases.json"),
        import("./waystone-bases.json"),
      ]);
      // JSON は上流の ModsFile / BasesFile の形。indexPatch がそのまま受ける
      const data = indexPatch(
        (mods.default ?? mods) as unknown as Parameters<typeof indexPatch>[0],
        (bases.default ?? bases) as unknown as Parameters<typeof indexPatch>[1],
      );
      const extra = (extraRaw.default ?? extraRaw) as unknown as ExtraBases;
      const out = applyExtras(data, extra, (jewelRaw.default ?? jewelRaw) as unknown as JewelBases, (tabletRaw.default ?? tabletRaw) as unknown as TabletBases, (waystoneRaw.default ?? waystoneRaw) as unknown as WaystoneBases);
      for (const cb of loadedCbs.splice(0)) cb(out);
      loadedNow = out;
      return out;
    })();
  }
  return cached;
}
let loadedNow: PatchData | null = null;
const loadedCbs: Array<(d: PatchData) => void> = [];
/**
 * 読み終わったら呼ぶ (読み終わっていればすぐ)。同期で引く所 (engine-mods・deboost) が、誰かが読んだ物をそのまま使うため
 * (2026-10-07 上位 MOD 一覧の集計を別の場所に移し、画面の側では起動時に読まなくなった)
 */
export function onHtcPatchLoaded(cb: (d: PatchData) => void): void {
  if (loadedNow) cb(loadedNow);
  else loadedCbs.push(cb);
}

/**
 * 追加分を PatchData に重ねる。同梱側の id とぶつかった時は**同梱を残す** (上流が正)。
 * 検算 (`scripts/_htc-bridge-entry.ts`) も同じ関数を通す。重ね方を 2 か所に書かないため。
 */
/** ジュエルの部位 → 液化した感情 (デリリウム) で付く物 / コラプトの付与 (jewel-bases.json) */
let jewelEmotions: JewelBases["emotions"] = {};
let jewelEmotionNames: Record<string, string> = {};
/** 液化した感情の日本語名 (クライアント)。無ければ null */
export const jewelEmotionJa = (en: string): string | null => jewelEmotionNames[en] ?? null;
export const jewelEmotionsOf = (cls: string): JewelBases["emotions"][string] => jewelEmotions[cls] ?? [];

/**
 * stat の id を持たない MOD (エッセンス・パーフェクトエッセンス・冒涜) の stat (2026-10-12、要望 6646644d
 * 「強化のエッセンス系を打ってもアーマー・回避・エナジーシールドの値が変化しない」)。scripts/build-mod-stats-from-client.mjs が
 * クライアントの Mods 表から作る。段の `stats` には入れない (その段の ranges は poe2db 由来の画面の値で、stats があると換算されてしまう。
 * services/mods/stat-scale.ts)。アイテムの上の数値 (stage-props.ts) と MOD の並び順に使う。fixed は幅の無い stat (生の値)
 */
type ModStatFill = { stats: string[][]; fixed?: Array<Array<[string, number]>>; text?: string; tags?: string[] };
const MOD_STATS = modStats as unknown as Record<string, ModStatFill>;
/**
 * 1.0 で出た部位 (db-100.json の rows) は表 mod-stats.json に行が無い。行は似た部位を写して作った (scripts/_db-100-new-rows.mjs の seed・like) ので、
 * 同じ MOD の名前の後ろ半分で写し元の部位の行を引く (12-18 夕、片手剣などでエッセンスの追加ダメージが上の数値に乗っていなかった)。
 * 段の数が違う時は写し元の一番上の段の stat (同じ MOD の段どうしは stat が同じ)
 */
const NEW_ROW_LIKE: Record<string, string[]> = {
  OneHand_Swords: ["Spears", "OneHand_Maces"], TwoHand_Swords: ["Spears", "TwoHand_Maces", "Quarterstaves"],
  Daggers: ["Quarterstaves", "Spears"], Traps: ["Quarterstaves", "Bows", "Crossbows"],
};
const modStatFill = (modId: string): { f: ModStatFill; via: boolean } | null => {
  if (MOD_STATS[modId]) return { f: MOD_STATS[modId]!, via: false };
  const [cls, rest] = [modId.slice(0, modId.indexOf("/")), modId.slice(modId.indexOf("/") + 1)];
  for (const like of NEW_ROW_LIKE[cls] ?? []) {
    const f = MOD_STATS[`${like}/${rest}`] ?? MOD_STATS[`${like}/${rest.replace(/_\d+$/, "")}`];
    if (f) return { f, via: true };
  }
  return null;
};
export function filledStatsOf(modId: string, tierIndex: number): { stats: string[]; fixed: Array<[string, number]> } | null {
  const hit = modStatFill(modId);
  if (!hit) return null;
  const i = hit.via ? Math.min(tierIndex, hit.f.stats.length - 1) : tierIndex;
  const stats = hit.f.stats[i];
  return stats?.length ? { stats: swapStatsPools100(modId, swapStats100(modId, stats)), fixed: hit.f.fixed?.[i] ?? [] } : null; // 1.0 で替わった行 (changed-in-100.ts)
}

/**
 * 暗黙の MOD の stat ([id, 最小, 最大] の生の値) と中身のタグ。baseInfo.implicits と同じ並び (scripts/build-mod-stats-from-client.mjs、2026-10-12)。
 * カタリストの品質で伸びる相手と、上の数値に足す stat を決める
 */
type ImplicitStat = { stats: Array<[string, number, number]>; tags: string[] };
export const implicitStatsOf = (base: string): ImplicitStat[] => {
  const c100 = implicitStatsBases100(base); // クライアント 1.0.0.1 (スイッチ client100、client-100-bases.ts)
  if (c100) return c100;
  const s100 = implicitStats100(base); // 1.0.0 で暗黙が替わったベース (implicits-100.ts、E-15 の 1.0 の行)
  if (s100) return s100;
  const raw = (implicitStats as unknown as Record<string, ImplicitStat[]>)[base] ?? [];
  // poe2db に合わせて暗黙の並びを変えたベースは、元の並びから引き直す (引き継げない行は stat 無し。poe2db-implicit-fixes.ts)
  const order = implicitStatOrder(base);
  return order ? order.map((k) => (k == null ? { stats: [], tags: [] } : raw[k] ?? { stats: [], tags: [] })) : raw;
};

/**
 * クライアントから足した MOD の文を、同梱の MOD と同じ形 (値は #、印なし) にする (2026-10-26、見本 t1 のタリスマンの要求能力値)。
 * クライアントの文は「15% reduced [Attributes|Attribute] Requirements」のまま入っていて、① [表示用の鍵|文] の印が英語のカードに残る、
 * ② 段の値が幅の無い 1 つの数 (-15 など) だと文に値がそのまま入り # が無いので、値を入れ直せず日本語の雛形も引けなかった
 * (タリスマン・3 属性の防具・キャノンの要求能力値、スキルレベル、移動速度など 23 個)。幅のある文「(6-10)%」はそのまま (値の入れ方は fillEn が読む)
 */
function extraModText(m: Mod): Mod["text"] {
  if (!m.text) return m.text;
  const text = m.text.replace(/\[([^\]|]*)\|([^\]]*)\]/g, "$2").replace(/\[([^\]]*)\]/g, "$1");
  const n = m.tiers?.[0]?.ranges?.length ?? 0;
  if (!n || text.includes("#") || /\(\s*-?\d/.test(text)) return text;
  let k = 0;
  return text.replace(/\d+(?:\.\d+)?/g, (d) => (k++ < n ? "#" : d));
}
export function applyExtras(data: PatchData, extra: ExtraBases, jewels?: JewelBases, tablets?: TabletBases, waystones?: WaystoneBases): PatchData {
  // 1.0.0 で付く物が変わった液化した感情 (E-73 の 1.0 の行、changed-in-100.ts)
  if (jewels) jewels = jewels100(jewels);
  resetFixMisses(); // 当たらずに飛ばした直しの控え (E-06、fix-misses.ts)
  const mods = new Map(data.mods);
  const bases = new Map(data.bases);
  // ジュエル (2026-10-11、poe2db が正。build-jewel-bases.mjs)・石板 (2026-12-25、E-18e、build-tablet-bases.mjs)・ウェイストーン (2026-12-26、E-18g、build-waystone-bases.mjs)。
  // 部位も MOD も同梱・クライアントの追加分とは別の id なので、そのまま足す
  for (const m of [...(jewels?.mods ?? []), ...(tablets?.mods ?? []), ...(waystones?.mods ?? [])]) if (!mods.has(m.id)) mods.set(m.id, m);
  for (const it of [...(jewels?.items ?? []), ...(tablets?.items ?? []), ...(waystones?.items ?? [])]) if (!bases.has(it.id)) bases.set(it.id, it);
  const placeholder: string[] = [];

  for (const m of extra.mods) {
    if (mods.has(m.id)) continue;
    mods.set(m.id, { ...m, text: extraModText(m) });
    if ((m as { weightSource?: string }).weightSource === "client-placeholder") placeholder.push(m.id);
  }
  for (const it of extra.items) {
    if (bases.has(it.id)) continue;
    bases.set(it.id, it);
  }

  // 既存クラスへのベース追加。クラスが同じならプールは同じなので、名前を足すだけでよい
  let added = 0;
  for (const [classId, names] of Object.entries(extra.addedBases ?? {})) {
    const cls = bases.get(classId);
    if (!cls) continue;
    const merged = new Set([...(cls.bases ?? []), ...names]);
    if (merged.size === (cls.bases ?? []).length) continue;
    added += merged.size - (cls.bases ?? []).length;
    bases.set(classId, { ...cls, bases: [...merged].sort() });
  }

  // 既存クラスの冒涜プールとルーンプールを埋める (同梱は patch 0.5.0 のままで、今リーグの分を知らない)
  let addedMods = 0;
  const merge = (cur: ReadonlyPool | undefined, add: PoolAdd): PoolAdd => {
    const base = cur ?? { prefixes: [], suffixes: [] };
    const prefixes = [...new Set([...base.prefixes, ...add.prefixes])];
    const suffixes = [...new Set([...base.suffixes, ...add.suffixes])];
    addedMods += prefixes.length - base.prefixes.length + (suffixes.length - base.suffixes.length);
    return { prefixes, suffixes };
  };
  for (const [classId, add] of Object.entries(extra.addedPools ?? {})) {
    const cls = bases.get(classId);
    if (!cls) continue;
    const pools = { ...cls.pools };
    if (add.desecrated) pools.desecrated = merge(cls.pools.desecrated, add.desecrated);
    if (add.otherworldly) pools.otherworldly = merge(cls.pools.otherworldly, add.otherworldly);
    // 通貨では付かないが上位プレイヤーの装備には付く MOD (創生の樹・ハンドラップ)。文面を引くだけの置き場 (2026-10-05)
    if (add.special) pools.special = merge(cls.pools.special, add.special);
    if (add.rune) {
      const rune: Record<string, ReadonlyPool> = { ...(cls.pools.rune ?? {}) };
      for (const [runeId, p] of Object.entries(add.rune)) rune[runeId] = merge(rune[runeId], p);
      pools.rune = rune;
    }
    bases.set(classId, { ...cls, pools });
  }

  familyTexts = extra.familyTexts ?? {};
  modTags = extra.modTags ?? {};
  modSides = (extra as { modSides?: Record<string, "P" | "S" | "?"> }).modSides ?? {};
  dropOnly = (extra as { dropOnly?: typeof dropOnly }).dropOnly ?? {};
  familyStats = extra.familyStats ?? {};
  baseLimits = extra.baseLimits ?? {};
  // 暗黙は poe2db に合わせる (ベルトのチャームスロット・同じ名前の別物など、poe2db-implicit-fixes.ts、2026-10-20 J5a)
  // その後に 1.0.0 の暗黙 (クロスボウ・メイス・矢筒・ベルト、implicits-100.ts、E-15 の 1.0 の行)
  baseInfo = applyImplicits100(applyPoe2dbImplicitFixes({ ...(extra.baseInfo ?? {}), ...(jewels?.baseInfo ?? {}), ...(tablets?.baseInfo ?? {}), ...(waystones?.baseInfo ?? {}) }));
  // クライアント 1.0.0.1 のベース (名前・レベル・暗黙・元から持つスキル・新しいベース、スイッチ client100。client-100-bases.ts)
  baseInfo = applyBases100(bases, baseInfo);
  jewelEmotions = jewels?.emotions ?? {};
  jewelEmotionNames = jewels?.emotionNames ?? {};
  extras = {
    generated: extra.generated,
    addedBases: added,
    addedPoolMods: addedMods,
    newClasses: extra.items.map((i) => i.id),
    placeholderWeightMods: placeholder,
  };
  fillJewelleryTags(mods);
  // エッセンスの文は説明文 (「アーマー、回避力およびエナジーシールド」) のままなので、実際に付く MOD の文にする
  // (胴 (筋力/器用さ) に付くのは「アーマーと回避力」。ゲームのアイテムの表示と同じ)
  for (const [id, f] of Object.entries(MOD_STATS)) {
    const m = mods.get(id);
    if (m && f.text && m.text !== f.text) mods.set(id, { ...m, text: f.text });
  }
  // 中身のタグ (implicit_tags) も無かったので、カタリストの品質で伸びず、カードにタグも出なかった (2026-10-12 オーナー「MOD にもタグないんじゃね」)。
  // 元のタグ (冒涜の主の札) は抽選に使うので残して足す
  for (const [id, f] of Object.entries(MOD_STATS)) {
    const m = mods.get(id);
    if (!m || !f.tags?.length) continue;
    const tags = [...new Set([...(m.tags ?? []), ...f.tags])];
    if (tags.length !== (m.tags ?? []).length || !m.displayTags) mods.set(id, { ...m, tags, displayTags: m.displayTags ?? f.tags });
  }
  // 画面用のタグ (中身のタグ) を同梱の MOD に付ける。足した MOD は自分で displayTags を持っている (2026-10-05)
  for (const [id, m] of mods) {
    const t = extra.modDisplayTags?.[id];
    if (t && !m.displayTags) mods.set(id, { ...m, displayTags: t });
  }
  // 重みが仮置きの 1 のままの MOD を埋める (キャストスピードなど)。**ここで掛けるのは、アプリと検算が
  // 同じ applyExtras を通るから**。別の場所で掛けると片方だけ直ることになる ([[weight-overrides.ts]])
  // 特殊 MOD のルーンの、中身の違う MOD が 1 つにまとめられていた物を分ける (2026-10-05、[[rune-split.ts]])
  // poe2db (今のページ) に合わせる直しは最後 (分けた後の id で作ってある。scripts/build-poe2db-fixes.mjs)
  // タグも poe2db に合わせる (陣営・札のタグ。scripts/audit-poe2db-tags.mjs、2026-10-18)
  // アビスの紋章のサフィックスは本番で隠す OK 待ち (スイッチ abyssSuffix)
  const abyss = applyAbyssSuffix;
  // MOD が品に足すタグで付かなくなる組 (E-11i、spell-tags.ts)。エッセンス・合金の系統をクライアントに揃える (E-11a、essence-families.ts)
  // 血の小瓶の専用 MOD (ブラッド MOD = poe2db の部位ごとの bloodmark の表、重みは仮置き。E-43・E-43a、オーナー 12-09「エンジンにいれちゃってよさそう」・12-14「表に替える」) は MOD の表にだけ足す。部位の置き場 (pools) には入れないので
  // カオス・高貴などの一般の抽選には出ず、血の小瓶のリフォージ (apply-mark.ts の fixMark) だけが付ける。× で外す・MOD 一覧などは id でここから引く。中身の差し替えは blood-mods.ts の 1 か所
  // 1.0.0 で無くなったエッセンス・合金の行は置き場から外す (E-51 の 1.0 の行、gone-in-100.ts)。付く物が変わった合金の行は差し替える (changed-in-100.ts)
  // 1.0.0 で置き場から無くなった MOD・段と、段が 1 つだけの MOD の値は表で当てる (E-10 の 1.0 の行、pools-100.ts)
  // 創生の樹の MOD は指輪・アミュレット・ベルトの置き場にだけ残す (E-18a、poe2db の Wombgifts、オーナー 12-11、genesis-pools.ts)
  // クライアント 1.0.0.1 の MOD の値・段のレベル (E-10 の 1.0 の行、スイッチ client100 の間だけ。client-100.ts)
  return applyClient100(genesisPools(pools100(swapLines100(dropGoneIn100(withBloodMods(applyEssenceFamilies(applySpellTags(applyPoe2dbValueFixes(abyss(applyPoe2dbTagFixes(applyPoe2dbFixes(splitMixedRuneMods(applyWeightOverrides({ patch: data.patch, mods, bases }).data, extra.statTags ?? {}).data))))))))))));
}

type Poe2dbFixes = {
  weights: Record<string, Record<string, number>>;
  mods: Mod[];
  pools: Record<string, Record<string, { add: { prefixes: string[]; suffixes: string[] }; remove: string[] }>>;
};
/**
 * poe2db (今のページ) に合わせる (2026-10-09。scripts/build-poe2db-fixes.mjs が poe2db-pool-fixes.json を作る)。
 * オーナー「最終確認は db」「食い違いの直す候補、1 から全部直して」。中身:
 *   - mods: 他の部位の同じ MOD を写した物 (足りない段) と、余計な段を外した物。同じ id があれば置き換える
 *   - pools: 部位ごと・置き場ごとに足す / 外す id (normal / desecrated / essence / rune:<id>)
 *   - weights: poe2db が数字を出していて違う段の重み (MOD id → 段の ilvl → 重み)
 */
function applyPoe2dbFixes(data: PatchData): PatchData {
  // 直しは 2 つのファイルを順に重ねる (E-06): 台本の出力 poe2db-pool-fixes.json (build-poe2db-fixes.mjs が毎回 0 から書く) →
  // 手の足し poe2db-pool-fixes-hand.json (グラスピングメイルなど。台本を回しても消えない)。後の方が同じ id を置き換え、置き場は足す
  const gen = poolFixes as unknown as Poe2dbFixes, hand = handFixes as unknown as Poe2dbFixes;
  const fx: Poe2dbFixes = { weights: { ...(gen.weights ?? {}), ...(hand.weights ?? {}) }, mods: [...(gen.mods ?? []), ...(hand.mods ?? [])], pools: gen.pools ?? {} };
  const mods = new Map(data.mods);
  for (const m of fx.mods ?? []) mods.set(m.id, m);
  applySoulMods100(mods); // 1.0.0 の魂の MOD の値 (メドヴェッドの世話、ルーン系の 1.0 の間だけ。soul-mods-100.ts)
  // ルーン (ソウルコア) の特殊 MOD の重みは Craft of Exile (beta) の Krakenbul の実測 (scripts/build-rune-weights-coe.mjs、2026-10-09)
  // 冒涜専用 MOD どうしの重みは公開されていないので全部等しい (2026-10-16 オーナー「不明につき MOD は全て均一」。指輪の Reddit の実測は使わない)
  const weightTables: Array<[string, Record<string, Record<string, number>>]> = [["poe2db-weights", fx.weights ?? {}], ["rune-weights", (runeWeights as { weights: Record<string, Record<string, number>> }).weights], ["rune-weights-hand", (runeWeightsHand as { weights: Record<string, Record<string, number>> }).weights]];
  for (const [step, table] of weightTables) for (const [id, byIlvl] of Object.entries(table)) {
    const m = mods.get(id);
    if (!m) { noteFixMiss(step, `MOD が無い ${id}`); continue; }
    for (const lv of Object.keys(byIlvl)) if (!m.tiers.some((t) => String(t.ilvl) === lv)) noteFixMiss(step, `段が無い ${id} Lv${lv}`);
    mods.set(id, { ...m, tiers: m.tiers.map((t) => (byIlvl[t.ilvl] != null ? { ...t, weight: byIlvl[t.ilvl]! } : t)) });
  }
  const bases = new Map(data.bases);
  const edit = (p: ReadonlyPool | undefined, x: { add: { prefixes: string[]; suffixes: string[] }; remove: string[] }): ReadonlyPool => {
    const drop = new Set(x.remove);
    const cur = p ?? { prefixes: [], suffixes: [] };
    return {
      prefixes: [...new Set([...cur.prefixes.filter((id) => !drop.has(id)), ...x.add.prefixes])],
      suffixes: [...new Set([...cur.suffixes.filter((id) => !drop.has(id)), ...x.add.suffixes])],
    };
  };
  for (const [cls, groups] of [...Object.entries(fx.pools ?? {}), ...Object.entries(hand.pools ?? {})]) {
    const b = bases.get(cls);
    if (!b) { noteFixMiss("poe2db-pools", `行が無い ${cls}`); continue; }
    const pools: { -readonly [K in keyof typeof b.pools]: (typeof b.pools)[K] } = { ...b.pools };
    let rune = b.pools.rune ? { ...b.pools.rune } : undefined;
    for (const [g, x] of Object.entries(groups)) {
      // 足す id が MOD の表に無い・置き場の名前が読めない物は、今まで通り当てるが控えに残す (E-06)
      for (const id of [...x.add.prefixes, ...x.add.suffixes]) if (!mods.has(id)) noteFixMiss("poe2db-pools", `足す MOD が無い ${cls} ${g} ${id}`);
      if (!g.startsWith("rune:") && g !== "normal" && g !== "desecrated" && g !== "essence") noteFixMiss("poe2db-pools", `置き場が読めない ${cls} ${g}`);
      if (g.startsWith("rune:")) {
        rune ??= {};
        rune[g.slice(5)] = edit(rune[g.slice(5)], x);
      } else if (g === "normal" || g === "desecrated" || g === "essence") pools[g] = edit(b.pools[g], x);
    }
    bases.set(cls, { ...b, pools: { ...pools, ...(rune ? { rune } : {}) } });
  }
  // 冒涜の置き場は冒涜の MOD だけ (2026-10-09 確率表の突き合わせで判明: 全能力値の兜・手袋・ブーツ・鎧の冒涜の置き場に普通の筋力・器用さなどが
  // 入っていて、エミュレーターが普通の置き場と 2 回分の重みで引いていた。クライアントから自前で作った部位の名残)
  for (const [cls, b] of bases) {
    const keep = (ids: readonly string[]) => ids.filter((id) => mods.get(id)?.source !== "normal");
    const d = b.pools.desecrated;
    if (d.prefixes.some((id) => mods.get(id)?.source === "normal") || d.suffixes.some((id) => mods.get(id)?.source === "normal")) {
      bases.set(cls, { ...b, pools: { ...b.pools, desecrated: { prefixes: keep(d.prefixes), suffixes: keep(d.suffixes) } } });
    }
  }
  return { ...data, mods, bases };
}

/**
 * 指輪・首飾りの**エッセンス / 冒涜の MOD にタグを付ける** (2026-09-23)。
 *
 * カタリストと装飾品の品質は MOD のタグで効く相手が決まる ([[quality.ts]])。同梱の普通 MOD は
 * 自分のタグを正しく持っているが、エッセンスと冒涜の MOD は空 (上流の穴)。以前は family ごとの表で
 * 補っていたが、family には別物 (アビス MOD・ライフとマナの複合・別部位の MOD) が同居していて
 * タグが混ざった (キャスピに `mana`、最大ライフに `mana` など)。
 *
 * 補い方: **同じクラスの同じ family の普通 MOD のタグ**を借りる。普通 MOD が無い時だけ family の表。
 */
function fillJewelleryTags(mods: Map<string, Mod>): void {
  const normalTags = new Map<string, readonly string[]>();
  for (const m of mods.values()) {
    const cls = m.id.split("/")[0];
    if (inGroup(cls, "ringAmulet") && m.source === "normal") normalTags.set(`${cls}|${m.family}`, m.tags ?? []);
  }
  for (const [id, m] of mods) {
    const cls = id.split("/")[0];
    if (!inGroup(cls, "ringAmulet") || m.source === "normal" || (m.tags ?? []).length) continue;
    const tags = normalTags.get(`${cls}|${m.family}`) ?? modTags[m.family] ?? [];
    if (tags.length) mods.set(id, { ...m, tags: [...tags] });
  }
}
