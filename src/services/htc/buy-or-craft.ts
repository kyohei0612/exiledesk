/**
 * buy-or-craft.ts — 「作るのと買うの、どっちが安いか」(2026-09-22)
 *
 * オーナー指示:「作る MOD 群で同じものを検索した時にその値段を予算として、期待値で計算後、
 * 完成品買ったほうがいいのかクラフトの方が良いか出せるとベスト」。
 *
 * **ここが HTC に無い部分です。**あちらは「作れるか / いくらかかるか」まで。こちらは同じ MOD 構成の
 * 完成品を取引所で引いて、**作成費と並べて判定**します。
 *
 * ## 検索は「素の値」で出す ── ここを間違えると全部ずれる
 * 取引所に並んでいる数値は**品質・カタリスト・ルーンで底上げされた表示値**です。一方こちらが持って
 * いるのは**素の抽選値** (ティア表の範囲)。底上げ後の値で検索すると、素で同じ物を作っても届かない
 * 個体ばかりが並び、値段が高く出ます。
 *
 * だからここは**ティアの下限 (素の値) をそのまま下限にします**。素の値で検索すれば、底上げ済みの
 * 個体も必ず引っかかる (向こうのほうが大きいので) ── オーナーの言う「底上げ前の値で検索したら
 * 必ずヒットする」がこれです。
 *
 * アノイント (パラゴン等) は装備してから乗せる物なので**勘定に入れません** (オーナー 2026-09-22)。
 *
 * ## 金額の出し方はアプリ共通の作法に合わせる
 * 中の計算は全部**高貴建て**。画面に出す時は `displayCurrency.money()` を通すので、
 * 選んでいる通貨で 1 を切ったら 1 つ下の通貨に落ちます (0.02 神 → 8.5 カオス)。
 * ジェムコラプトや捌き速度と同じ見え方になります (オーナー指示 2026-09-19 / 2026-09-22)。
 *
 * 作成費はこちらが計算した額なので、選んでいる通貨に換算して**切り上げ**ます。
 *
 * **出品価格は取引所の表記のまま出します** (オーナー指示 2026-09-22:「12 カオスとか表示されてても
 * 別に神にわざわざトレードの値段をなおさなくて良き」)。売り手が付けた通貨がそのまま情報なので、
 * 換算すると丸め誤差が乗るうえ、取引所と見比べた時に数字が違って見えます。
 * 比率の計算にだけ高貴建てを使います。
 *
 * ## 値段は呼び出し側から渡す
 * このファイルは**取引所を叩きません**。問い合わせの中身を組み立てて返すだけで、実際の取得と
 * レート制限 ([[trade2-rate-limit-testing]]) は呼び出し側の役目です。
 */
import { clientClassOf, inGroup } from "../mods/item-classes";
import { buildSpecQuery } from "../trade2/query";
import { currencyJa, displayCurrency } from "../../state/display-currency";
import { filledStatsOf, htcFamilyStats } from "./patch";
import { tierDisplayRanges } from "../mods/stat-scale";
import statMapping from "../../i18n/trade2-stat-mapping.json";
import statText from "../../i18n/trade2-stat-text.json";
/**
 * MOD の英語の文から取引所の stat を引く (行ごと)。全部の行が引けなければ null。
 * negative: 「reduced / less」を「increased / more」で引いた (取引所の値はマイナス)
 */
/**
 * 取引所の表の形の 1 行 (小文字、数は #、「+#」の + は外す)。クライアントから足した MOD (ジュエル・冒涜など) の文は
 * 「(40-60)% increased [Effect] of Suffixes」の形なので、印と幅を先に外す (2026-10-12 要望: 獰猛の「サフィックスの効果」が
 * 引けずに同じ系統の「プレフィックスの効果」の stat を借りて検索していた)
 */
export function normStatLine(line: string): string {
  return line
    .replace(/\[([^\]|]+)\|([^\]]+)\]/g, "$2").replace(/\[([^\]]+)\]/g, "$1")
    .replace(/\(-?\d+(?:\.\d+)?\s*[-—–]\s*-?\d+(?:\.\d+)?\)/g, "#")
    .toLowerCase().replace(/[+-]?\d+(?:\.\d+)?/g, "#").replace(/\+#/g, "#").replace(/\s+/g, " ").trim();
}
/** strict: 1 つの文が取引所の 2 つ以上の stat に当たる時は引かない (どれが MOD の物か決められない。武器のクリ・杖の more Spell Damage、12-18) */
function statsByText(text: string, modId = "", strict = false): Array<{ id: string; line: string; negative: boolean }> | null {
  if (strict) {
    const many = text.split(/\n/).map(normStatLine).map((l) => STAT_ALIAS[l] ?? l)
      .some((k) => (STAT_TEXT[k] ?? []).filter((x) => x.startsWith("explicit.")).length > 1);
    if (many) return null;
  }
  const out: Array<{ id: string; line: string; negative: boolean }> = [];
  for (const line of text.split(/\n/).map((x) => x.trim()).filter(Boolean)) {
    let key = normStatLine(line);
    // 「筋力・器用さ・知性のどれか」は付く物が MOD で決まる (Essence_Dexterity なら器用さ)。取引所は単独の stat
    const attr = /strength, dexterity or intelligence/.test(key) ? /Strength|Dexterity|Intelligence/.exec(modId)?.[0] : undefined;
    if (attr) key = key.replace("strength, dexterity or intelligence", attr.toLowerCase());
    key = STAT_ALIAS[key] ?? key;
    const pick = (k: string): string | undefined => STAT_TEXT[k]?.find((x) => x.startsWith("explicit."));
    const flip = key.replace(/\breduced\b/g, "increased").replace(/\bless\b/g, "more");
    const id = pick(key);
    if (id) { out.push({ id, line, negative: false }); continue; }
    const id2 = flip !== key ? pick(flip) : undefined;
    if (!id2) return joinedByText(text);
    out.push({ id: id2, line, negative: true });
  }
  return out.length ? out : null;
}
/**
 * 行ごとに引けない時、行をつないで 1 つの stat で引く。取引所は 1 つの文を改行で折って持つ物がある
 * (ブラッドの「Skills which can be boosted by Elemental Ground Surfaces can\nalso be Boosted by Blood Ground」、2026-12-17 1.0 の取り直し)
 */
function joinedByText(text: string): Array<{ id: string; line: string; negative: boolean }> | null {
  const lines = text.split(/\n/).map((x) => x.trim()).filter(Boolean);
  if (lines.length < 2) return null;
  const id = STAT_TEXT[normStatLine(lines.join(" "))]?.find((x) => x.startsWith("explicit."));
  return id ? [{ id, line: lines.join(" "), negative: false }] : null;
}
/** 取引所の stat の英語の文 (小文字、数は #) → id */
const STAT_TEXT = statText as unknown as Record<string, string[]>;
/** id → 文 (借りた stat が MOD の文と合うかを見る) */
let TEXT_OF: Map<string, string[]> | null = null;
/** 1.0 で番号はそのまま取引所の文だけ言い換わった物 (出血率の「on Hit」が取れた。trade-text-parity の REWORDED_100 と同じ) */
const REWORDED_100_IDS = new Set(["explicit.stat_2174054121"]);
/** 言い方だけ違う物を揃える (trade-text-parity の same と同じ: 増加 / 減少、遅い / 速い、単数 / 複数、「付く確率」の書き方、印) */
const sameWords = (k: string): string =>
  k.replace(/ \(local\)$/, "").replace(/ \(jewel\)$/, "")
    .replace(/\breduced\b/g, "increased").replace(/\bless\b/g, "more").replace(/\bslower\b/g, "faster")
    .replace(/\bseconds\b/g, "second")
    .replace(/^#% chance to daze on hit$/, "dazes on hit")
    .replace(/^#% chance for attack hits to apply incision$/, "attack hits apply incision");
/** loose: 言い方の違いと 1.0 の言い換えを許す (段の持つ stat が古いかを見る時。借り物の確かめは前のまま厳しく) */
function borrowedMatchesText(statIds: readonly string[], text: string, modId = "", loose = false): boolean {
  if (!TEXT_OF) {
    TEXT_OF = new Map();
    for (const [k, ids] of Object.entries(STAT_TEXT)) for (const id of ids) (TEXT_OF.get(id) ?? TEXT_OF.set(id, []).get(id)!).push(k.replace(/ \(local\)$/, ""));
  }
  const attr = loose ? /Strength|Dexterity|Intelligence/.exec(modId)?.[0]?.toLowerCase() : undefined;
  const lines = text.split(/\n/).map(normStatLine).map((l) => STAT_ALIAS[l] ?? l)
    .map((l) => (loose ? sameWords(attr ? l.replace("strength, dexterity or intelligence", attr) : l) : l));
  const flip = (k: string) => k.replace(/\breduced\b/g, "increased").replace(/\bless\b/g, "more");
  return statIds.every((sid) => {
    const id = STAT_MAP[sid];
    if (!id) return true;
    if (!loose) return (TEXT_OF!.get(id) ?? []).some((t) => lines.some((l) => l === t || flip(l) === t));
    const key = id.replace(/^[a-z]+\./, "explicit.");
    if (REWORDED_100_IDS.has(key)) return true;
    const texts = [...(TEXT_OF!.get(id) ?? []), ...(TEXT_OF!.get(key) ?? [])].map(sameWords);
    return texts.some((t) => lines.includes(t));
  });
}
/**
 * 取引所はジュエルだけ別の stat を持つ物がある (「Recover #% of maximum Mana on Kill (Jewel)」。2026-10-12 オーナー「一般 MOD とジュエルだと
 * 検索の仕方が違う」)。表の「… (jewel)」の行から、普通の id ⇔ ジュエルの id の対を作る (種類の頭 explicit. / desecrated. … は揃える)
 */
let JEWEL_PAIRS: { toJewel: Map<string, string>; toNormal: Map<string, string> } | null = null;
function jewelPairs(): { toJewel: Map<string, string>; toNormal: Map<string, string> } {
  if (JEWEL_PAIRS) return JEWEL_PAIRS;
  const toJewel = new Map<string, string>(), toNormal = new Map<string, string>();
  for (const [k, ids] of Object.entries(STAT_TEXT)) {
    if (!k.endsWith(" (jewel)")) continue;
    const base = STAT_TEXT[k.slice(0, -" (jewel)".length)] ?? [];
    for (const j of ids) {
      const kind = j.split(".")[0];
      const n = base.find((x) => x.split(".")[0] === kind);
      if (n) { toJewel.set(n, j); toNormal.set(j, n); }
    }
  }
  return (JEWEL_PAIRS = { toJewel, toNormal });
}
/** ジュエルの MOD ならジュエルの stat、それ以外は普通の stat に */
export function jewelAwareStat(id: string, modId: string): string {
  const p = jewelPairs();
  return inGroup(modId.split("/")[0] ?? "", "jewel") ? p.toJewel.get(id) ?? id : p.toNormal.get(id) ?? id;
}
/** 取引所の文の言い方が違う物 (MOD の文 → 取引所の文。2026-10-12 フルチェック) */
export const STAT_ALIAS: Record<string, string> = {
  "#% chance for attack hits to apply incision": "attack hits apply incision",
  // 1.0 で取引所の文と番号が変わった物 (2026-12-17 取り直し。前の番号は 1.0 の取引所に無い)
  "gain additional ailment threshold equal to #% of maximum energy shield": "add #% of maximum energy shield to your ailment threshold",
  "gain additional stun threshold equal to #% of maximum energy shield": "add #% of maximum energy shield to your stun threshold",
  "small passive skills in radius also grant gain additional ailment threshold equal to #% of maximum energy shield": "small passive skills in radius also grant add #% of maximum energy shield to your ailment threshold",
  "small passive skills in radius also grant gain additional stun threshold equal to #% of maximum energy shield": "small passive skills in radius also grant add #% of maximum energy shield to your stun threshold",
  "melee attack skills have # to maximum number of summoned totems": "# to maximum number of summoned totems which use melee attacks",
  "spell skills have # to maximum number of summoned totems": "# to maximum number of summoned totems which cast spells",
};
import type { ItemBase, Mod, PatchData } from "../../vendor/poe2htc/engine/types";
import type { TierTarget } from "../../vendor/poe2htc/optimizer/optimize";

const STAT_MAP = statMapping as Record<string, string>;

/**
 * エンジンのクラス -> 取引所のカテゴリ。
 *
 * 2026-10-03 (防具・武器への拡張 その 1): 取引所の日本語のフィルタ表 (data-cache/trade2-filters-jp.json の
 * type_filters → category の選択肢) から、エンジンの全クラス (base_items.json + extra-bases.json の 21 種) を埋めた。
 * 前は実物で確かめた 6 つ (指輪・アミュレット・兜・手袋・靴・鎧) だけで、残りは「未確認なので検索を組まない」で断っていた。
 * 対応: 弓 weapon.bow / クロスボウ weapon.crossbow / 片手メイス weapon.onemace / 両手メイス weapon.twomace /
 * クォータースタッフ weapon.warstaff / スピア weapon.spear / タリスマン weapon.talisman / ワンド weapon.wand /
 * セプター weapon.sceptre / スタッフ weapon.staff / 盾 armour.shield / バックラー armour.buckler / フォーカス armour.focus /
 * 矢筒 armour.quiver / ベルト accessory.belt (選択肢の日本語の名前と、エンジンのクラスの名前で 1 対 1)。
 *
 * **ただしクラフトの試算では使いません。**狙うベースは必ず 1 つに決まっているので、
 * `buildFinishedQuery` はベース名 (`type`) で引きます ── カテゴリより厳しい。
 * ここは、ベース名が分からない呼び出し向けの保険です。
 */
// 取引所の種類の名前 (取引所の言葉なのでここだけは表)。キーはクライアントの部位 Id (2026-10-13 総点検: 前はエンジンの部位の名前で、ジュエルが無かった)
const TRADE_CATEGORY: Record<string, string> = {
  Amulet: "accessory.amulet", Ring: "accessory.ring", Belt: "accessory.belt",
  Helmet: "armour.helmet", Gloves: "armour.gloves", Boots: "armour.boots", "Body Armour": "armour.chest",
  Shield: "armour.shield", Buckler: "armour.buckler", Focus: "armour.focus", Quiver: "armour.quiver",
  Bow: "weapon.bow", Crossbow: "weapon.crossbow", "One Hand Mace": "weapon.onemace", "Two Hand Mace": "weapon.twomace",
  Warstaff: "weapon.warstaff", Spear: "weapon.spear", Talisman: "weapon.talisman", Wand: "weapon.wand", Sceptre: "weapon.sceptre", Staff: "weapon.staff",
  Jewel: "jewel",
  // 1.0 の剣・短剣 (クライアントの部位 Id は item-classes の ENGINE_100)。取引所の値は data-cache/trade2-filters-jp.json の category の選択肢
  // (weapon.onesword「片手剣」・weapon.twosword「両手剣」・weapon.dagger「短剣」) で確かめた (12-17、エミュの取引所の検索にカテゴリーを入れる時、エミュ部長)
  "One Hand Sword": "weapon.onesword", "Two Hand Sword": "weapon.twosword", Dagger: "weapon.dagger",
  // 斧・爪・フレイルはエンジンの部位がまだ無い。取引所の名前を確かめてから足す (推測で書かない)。無い時は null = ベース名で引く
};

/** そのクラスを取引所で引けるか。引けなければ null (取引所のカテゴリが未確認なので、間違った値段を出さないよう検索を組まない) */
export function tradeCategoryOf(cls: ItemBase): string | null {
  return TRADE_CATEGORY[clientClassOf(cls.category) ?? ""] ?? null;
}

/** 取引所の条件 1 本 */
interface TradeStatFilter {
  /** trade2 の stat id (`explicit.stat_...`) */
  id: string;
  /** 下限。**素の抽選値** (ティアの下限) */
  min: number;
  /** どの MOD から来たか (画面の説明用) */
  modId: string;
  /** 元のゲーム内 stat id。min/max の対を畳んだ時は 2 本入る */
  statId: string;
  /** 畳んだ相方の stat id (「# から # のダメージ」の時だけ) */
  pairedStatId?: string;
}

/**
 * そのティアの stat id。
 *
 * 同梱の**冒涜 / エッセンス MOD は `tiers[].stats` を持っていません** (上流の既知の穴、1,527 件)。
 * その時は同じ family のクライアント MOD から借ります。ただし借りるのは
 * **範囲の数と stat の数が一致する時だけ**。数が違う並びを当てると範囲と stat の対応がずれて、
 * 下限が別の値になります (複合 MOD の 2 行目の範囲を 1 行目の stat に付けてしまう等)。
 */
function statsOf(mod: Mod, tier: Mod["tiers"][number]): string[] {
  const own = ((tier as { stats?: readonly string[] }).stats ?? []).filter(Boolean);
  if (own.length) return [...own];
  const borrowed = htcFamilyStats()[mod.family]?.[String(tier.ranges.length)] ?? [];
  return borrowed.length === tier.ranges.length ? [...borrowed] : [];
}

/**
 * 「# から # の火ダメージを追加する」のような **min/max の対**か。
 *
 * ゲーム内では `local_minimum_added_fire_damage` と `local_maximum_added_fire_damage` の
 * 2 stat ですが、取引所は 1 つの stat しか持っていません。名前が minimum / maximum しか
 * 違わなければ対と見ます (実測 2026-09-22: 対応表で同じ取引所 stat に落ちる 31 件のうち
 * 17 件がこの形。local / attack / allies_in_presence / thorns の各属性)。
 */
function isMinMaxPair(a: string, b: string): boolean {
  if (a === b) return false;
  const key = (x: string) => x.replace("minimum", "*").replace("maximum", "*");
  return key(a) === key(b) && key(a) !== a;
}

/**
 * 同じ取引所 stat に落ちた条件をまとめる。
 *
 * **畳まないと壊れます。**「# から # の火ダメージ」は範囲を 2 つ持つので、素直に回すと
 * 同じ id の条件が 2 本並び、しかも 2 本目の下限が**上限側の値** (T1 なら 205) になります。
 * 取引所はこの stat を**両者の平均**で持っているので、205 以上の平均を要求することになり、
 * 狙っている個体 (135-205 = 平均 170) が検索から落ちます。
 *
 * 平均にすると、そのティアで出うる**一番低い個体**がちょうど下限に乗ります。
 * min/max の対でない衝突 (別名が同じ stat に落ちている等) は**低いほうを残します** ──
 * 条件はゆるいほうが取りこぼしません。
 *
 * **未確認:** 「取引所の値は平均」は PoE1 からの踏襲で、trade2 で実測はしていません
 * ([[api-probing-policy]] の通り外から叩かないため)。武器の検索をアプリで 1 回通す時に
 * 併せて確かめてください。
 */
function collapseDuplicates(
  entries: readonly { id: string; min: number; statId: string }[],
  modId: string,
): TradeStatFilter[] {
  const byId = new Map<string, { id: string; min: number; statId: string }[]>();
  for (const e of entries) {
    const got = byId.get(e.id);
    got ? got.push(e) : byId.set(e.id, [e]);
  }
  const out: TradeStatFilter[] = [];
  for (const [id, group] of byId) {
    const [first, ...rest] = group;
    if (!first) continue;
    if (rest.length === 0) {
      out.push({ id, min: first.min, modId, statId: first.statId });
      continue;
    }
    const pair = rest.find((r) => isMinMaxPair(first.statId, r.statId));
    out.push(
      pair
        ? { id, min: (first.min + pair.min) / 2, modId, statId: first.statId, pairedStatId: pair.statId }
        : { id, min: Math.min(...group.map((g) => g.min)), modId, statId: first.statId },
    );
  }
  return out;
}

/** 狙う MOD のティア。`minTierIndex` 未指定なら最上位 (T1) を狙う扱い */
function tierOf(mod: Mod, t: TierTarget) {
  const i = t.minTierIndex ?? mod.tiers.length - 1;
  return mod.tiers[Math.max(0, Math.min(mod.tiers.length - 1, i))];
}

/**
 * 狙う MOD → 取引所の条件。
 *
 * 引けない MOD は `unmatched` に落とします。**黙って外さない**のが大事で、条件が 1 本抜けた検索は
 * 「もっと安い似た物」を拾ってしまい、買ったほうが得に見えます。
 */
export function tradeFiltersFor(
  data: PatchData,
  targets: readonly TierTarget[],
): { filters: TradeStatFilter[]; unmatched: string[] } {
  const filters: TradeStatFilter[] = [];
  const unmatched: string[] = [];
  for (const t of targets) {
    const mod = data.mods.get(t.modId);
    if (!mod) {
      unmatched.push(`${t.modId} (エンジンに無い)`);
      continue;
    }
    // ブリーチのエッセンスの「品質の最大値 +20%」はデータに stat も範囲も無い (ranges: [])。取引所ではクラフト MOD
    // (crafted.stat_2039822488「#% to Maximum Quality」、trade2-stats で確認)。無いと完成品の検索が組めなかった (2026-09-24 金の指輪)
    if (mod.family === "LocalMaximumQuality") {
      filters.push({ id: "crafted.stat_2039822488", min: 20, modId: t.modId, statId: "local_maximum_quality" });
      continue;
    }
    const tier = tierOf(mod, t);
    // stat を持たない MOD (パーフェクトエッセンスなど) は、family から借りる前に英語の文で取引所の stat を引く。family の借り物は
    // 同じ系統の別の MOD (マークスマンのルーンの「2m 以内の敵に対する」版など) になることがあり、違う MOD で検索していた
    // (2026-10-07 オーナー「変な MOD 付いてるな、合ってんのか」: 手袋のヒステリーのパーフェクトエッセンス)
    const ownStats = ((tier as { stats?: readonly string[] }).stats ?? []).filter(Boolean);
    // 文で引く: 数値は #、「+#」の + は外す (取引所の表は「# to strength」)、2 行の文は行ごと、「reduced / less」は取引所が
    // 「increased / more」のマイナスで持つので引き直す (その時は下限を付けない)。全部の行が引けた時だけ使う
    // (2026-10-07 オーナー「エッセンス系、トレードと相違あったら面倒だからフルチェック」: 引けずに family の別の MOD から借りて違う MOD で探していた)
    // 段の stat が取引所の表に無い時 (ジュエルの「切開」など) も文で引く
    // 段の stat が取引所で別の文の stat に結ぶ時 (1.0 で文が変わったのに stat の名前が前のまま: 武器のクリが increased に、
    // 杖・ワンド・フォーカスのスペルダメージが more に、db-100 の新しい MOD) も文で引く。文でも 1 つに決まらなければ探さない (12-18 trade-text-parity)
    const ownStale = ownStats.length > 0 && ownStats.every((x) => STAT_MAP[x]) && !!mod.text && !borrowedMatchesText(ownStats, mod.text, mod.id, true);
    const byText = (!ownStats.length || ownStats.some((x) => !STAT_MAP[x])) && mod.text ? statsByText(mod.text, mod.id) : ownStale ? statsByText(mod.text!, mod.id, true) : null;
    if (ownStale && !byText) {
      unmatched.push(`${t.modId} (段の stat が文と合わず、文でも 1 つの stat に決まらない)`);
      continue;
    }
    if (byText) {
      const shown0 = tierDisplayRanges(tier);
      byText.forEach((x, i) => {
        const r0 = shown0[i] ?? shown0[0];
        filters.push({ id: x.id, min: x.negative ? -9999 : r0 ? Math.min(r0[0]!, r0[1]!) : 0, modId: t.modId, statId: x.line });
      });
      continue;
    }
    // stat の id: 段の物 → クライアントの表から引いた物 (エッセンス・冒涜、mod-stats.json) → 同じ系統の普通の MOD から借りる。
    // 借りた物は文が合う時だけ使う (合わない物で探すより、探さない方がいい。2026-10-12 フルチェック: ジュエルのミニオンの MOD が「深淵の消耗」で探されていた)
    const filled = ownStats.length ? null : filledStatsOf(mod.id, mod.tiers.indexOf(tier));
    const statIds = filled && filled.stats.length === tier.ranges.length ? [...filled.stats] : statsOf(mod, tier);
    if (statIds.length && !ownStats.length && !filled && mod.text && !borrowedMatchesText(statIds, mod.text)) {
      unmatched.push(`${t.modId} (同じ系統から借りた stat が文と合わない)`);
      continue;
    }
    if (statIds.length === 0) {
      unmatched.push(`${t.modId} (取引所の条件にできる stat が見つからない)`);
      continue;
    }
    const entries: { id: string; min: number; statId: string }[] = [];
    const shown = tierDisplayRanges(tier);
    statIds.forEach((statId, i) => {
      const id = STAT_MAP[statId];
      if (!id) {
        unmatched.push(`${t.modId} の ${statId} (取引所の stat が不明)`);
        return;
      }
      // 範囲は stat と同じ並び。下限は**画面の単位**で (取引所の条件は表示値。毎分 1746 のままだと毎秒再生の下限が 1746 になって 0 件だった。services/mods/stat-scale.ts)
      const range = shown[i] ?? shown[0];
      const min = range ? Math.min(range[0]!, range[1]!) : 0;
      entries.push({ id, min: Number.isFinite(min) ? min : 0, statId });
    });
    // 同じ取引所 stat に落ちた物はここで 1 本にする
    for (const f of collapseDuplicates(entries, t.modId)) filters.push(f);
  }
  return { filters: filters.map((f) => ({ ...f, id: jewelAwareStat(f.id, f.modId) })), unmatched };
}

/** 完成品を引く検索。カテゴリが未確認のクラスは null */
export function buildFinishedQuery(
  data: PatchData,
  cls: ItemBase,
  targets: readonly TierTarget[],
  opts: { ilvlMin?: number; rarity?: "normal" | "magic" | "rare"; baseType?: string } = {},
): { query: ReturnType<typeof buildSpecQuery>; filters: TradeStatFilter[]; unmatched: string[] } | null {
  const category = tradeCategoryOf(cls);
  // ベース名があればそれで引く。無い時だけカテゴリに頼り、それも無ければ組まない
  if (!opts.baseType && !category) return null;
  const { filters, unmatched } = tradeFiltersFor(data, targets);
  const query = buildSpecQuery({
    ...(opts.baseType ? { baseType: opts.baseType } : {}),
    ...(category ? { category } : {}),
    // 取引所に「レア」の option は無く、ユニーク以外でまとめて引く
    rarity: opts.rarity === "magic" ? "magic" : opts.rarity === "normal" ? "normal" : "nonunique",
    ...(opts.ilvlMin != null ? { ilvlMin: opts.ilvlMin } : {}),
    stats: filters.map((f) => ({ id: f.id, min: f.min })),
  });
  return { query, filters, unmatched };
}

/** 判定 */
type BuyOrCraftVerdict = "buy" | "craft" | "unknown";

interface BuyOrCraftResult {
  verdict: BuyOrCraftVerdict;
  /** 作成費 ÷ 出品価格。1 より大きければ買ったほうが安い */
  ratio: number | null;
  /** 作成費 (選んでいる通貨、切り上げ)。出せなければ "—" */
  craftText: string;
  /** 出品価格。取引所の表記のまま (「600 神」「12 カオス」)。出せなければ "—" */
  listingText: string;
  /** 画面にそのまま出す 1 行 */
  note: string;
}

/**
 * 作成費と出品価格を並べて判定する。どちらも**高貴建て**。
 *
 * `unmatched` が 1 本でもあれば判定しません。条件が抜けた検索の値段は、狙っている物より
 * 安い個体の値段だからです。
 */
export function buyOrCraft(o: {
  /** ソルバの期待費用 (ex) */
  craftExpected: number | null;
  /** 取引所の最安を**高貴建てに直した額** (比率の計算用)。出品が無ければ null */
  listingPrice: number | null;
  /**
   * 取引所が出している**そのままの**値段 (`{ amount: 12, currency: "chaos" }`)。
   * 画面にはこれを出す。省くと高貴建てから換算して出す。
   */
  listingRaw?: { amount: number; currency: string } | null;
  /** 取引所の条件にできなかった MOD */
  unmatched?: readonly string[];
}): BuyOrCraftResult {
  // 作成費はこちらの計算なので換算して切り上げ。出品価格は取引所の表記のまま
  const craftText = displayCurrency.money(o.craftExpected, { round: "up" });
  const listingText = o.listingRaw
    ? `${o.listingRaw.amount} ${currencyJa(o.listingRaw.currency)}`
    : displayCurrency.money(o.listingPrice, { round: "up" });
  const base = { craftText, listingText };
  if (o.unmatched?.length) {
    return { ...base, verdict: "unknown", ratio: null, note: `条件にできなかった MOD が ${o.unmatched.length} 件あるので、値段は比べられません。` };
  }
  if (o.craftExpected == null || !Number.isFinite(o.craftExpected)) {
    return { ...base, verdict: "buy", ratio: null, note: "この構成は作れない (または費用が出ない) ので、買うしかありません。" };
  }
  if (o.listingPrice == null) {
    return { ...base, verdict: "craft", ratio: null, note: "同じ構成の出品がありません。作るか、条件を緩めて探し直してください。" };
  }
  const ratio = o.listingPrice > 0 ? o.craftExpected / o.listingPrice : null;
  if (ratio == null) return { ...base, verdict: "unknown", ratio: null, note: "出品価格が読めません。" };
  return ratio > 1
    ? { ...base, verdict: "buy", ratio, note: `買うほうが安い。作ると ${craftText} / 出品は ${listingText} (${ratio.toFixed(1)} 倍)。` }
    : {
        ...base,
        verdict: "craft",
        ratio,
        // 1% を切ると四捨五入で「0%」になって何も言っていないのと同じになる
        note: `作るほうが安い。作ると ${craftText} / 出品は ${listingText} (出品の ${ratio < 0.01 ? "1% 未満" : `${(ratio * 100).toFixed(0)}%`})。`,
      };
}
