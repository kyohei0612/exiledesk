/**
 * クラフトステージ: クラフトに使える物 1 個を打った結果を 1 回抽選する (2026-09-27、ADR-001)
 *
 * オーナー:「カレンシーっていうかクラフトに使える奴全部だねこのステージは」。
 * オーブ・骨・発現・消去・エッセンス・品質・カタリスト・アーティフィサー・ルーンは、説明文の分解 (spec/、ADR-004) で打つ。
 * 2026-10-16 に、ここに書き足していた例外の作り (オーブの switch・apply-other.ts・applyBone / applyEssence など) を外した。
 * ここに残るのは、まだ移していない物の振り分け: 指名で付ける手・アクト中の物・フラックス・聖別 ([[apply-vaal.ts]])・
 * 液化した感情・処分・手で決める品質や暗黙の値。
 * お告げは持っている物を渡し、その手に関係する物だけ食う (omensUsed)。
 */
import { parseKey, SET_PREFIX } from "./key";
import type { PatchData } from "../../vendor/poe2htc/engine/types";
import { allMods, hasExtraCatalyst, hasQuality, maxQualityOf, skip, type Force } from "./stage-core";
import { applyForce, isForce } from "./apply-force";
import { isAnyLevelMod } from "./tier-rank";
import { applySpam, isSpam } from "./apply-spam";
/** 品質を手で決める手 (`qset:15` = 品質 15%、`qset:34:caster` = 宝飾品の品質の種類も) */
const QUALITY_SET = SET_PREFIX.quality;
export const qualitySetKey = (n: number, tag?: string | null): string => `${QUALITY_SET}${n}${tag ? `:${tag}` : ""}`;
export const isQualitySet = (key: string): boolean => key.startsWith(QUALITY_SET);
/** カタリストの品質を手で決める手 (ベースの品質とは別に持つグラスピングメイル。指輪・アミュレットは qset のまま) */
const CATALYST_SET = SET_PREFIX.catalystQuality;
export const catalystSetKey = (n: number, tag: string): string => `${CATALYST_SET}${n}:${tag}`;
export const isCatalystSet = (key: string): boolean => key.startsWith(CATALYST_SET);
/**
 * 品質の欄の「最大」= 足し算: ベースの上限 (普通 20%、ブリーチの指輪 +20 / 洗練 +25) + 「品質の最大値 +#%」の MOD。
 * 2026-10-10 オーナー「上限を固定値にせず合計で伸びるように、マックス値を設定できるだけで、これ以上つけれないってしないで」。
 * インフューザーは棚に無い (2026-10-09 にヴァールの道具と一緒に外した、E-29a) ので +10 は足さない (2026-10-13 オーナー「インフューザー非表示じゃなかったっけ」)
 */
export function qualityFieldMax(item: StageItem): number {
  return maxQualityOf(item);
}
/** 暗黙の MOD の値を手で決める手 (`iset:0:5` = 1 行目を 5、範囲が 2 つなら `iset:0:2,4`)。暗黙の行の上下のボタン (2026-10-12 オーナー「暗黙はティアとかないから上下できるボタン」)。費用 0 */
export const IMPLICIT_SET = SET_PREFIX.implicit;
export const implicitSetKey = (line: number, values: readonly number[]): string => `${IMPLICIT_SET}${line}:${values.join(",")}`;
// ジュエルはアイテムレベルを見ない (E-11b の例外)。決まりは説明文の判定 spec/judge.ts の 1 か所
export { noIlvl } from "./spec/judge";
/** 品質の上限を手で決める手 (`qcap:40`)。品質の帯のプルダウン (2026-10-10 オーナー「エッセンス打つのが面倒な人はプルダウンで上限上げてね」) */
export const QUALITY_CAP = SET_PREFIX.qualityCap;
export const qualityCapKey = (n: number): string => `${QUALITY_CAP}${n}`;
/**
 * アイテムレベルを変える手 (`ilvl:84`)。カオススパム確率機で狙いごとにアイテムレベルを選んで回した時に、手順にこの手を入れる
 * (2026-10-16 オーナー「MOD 決めた時点で再度レベル変わるからそこ都度都度」。前は手順の始めのアイテムレベルを書き換えていて、前の手まで別物になった)。費用 0
 */
export const ITEM_LEVEL_SET = SET_PREFIX.itemLevel;
export const itemLevelKey = (n: number): string => `${ITEM_LEVEL_SET}${n}`;
/** 今の品質の上限: 手で決めた値があればそれ、無ければ足し算 (ベース + 品質の最大値の MOD + インフューザー) */
export function qualityCapOf(item: StageItem): number {
  return item.qualityCap ?? qualityFieldMax(item);
}
import { applyJeweller, applyWisdom, collectShard, isShard, shardReason } from "./apply-act";
import { uniqueBaseOf } from "./stage-bases";
import { itemBaseFor } from "../htc/bridge";
import { jaTypeName } from "../../i18n/item-names-ja";
import { OMEN_FOR } from "./omens";
import { omensOfKind, waystoneOnlyOmen } from "./spec/omen-layer";
import { itemStateBlock, lockedStateBlock, removedOmenBlock, sanctifiedReason, modlessBlock } from "./spec/judge";
import type { StageApply, StageItem, StageMod, StageSide } from "./types";
import { ANY_STATE, applyExtra, dropForesight, FOR_CORRUPTED, isExtra } from "./apply-extra";
import { applyDispose, isDispose } from "./apply-dispose";
import { applyUnsocket, isUnsocket } from "./stage-runes";
import { tr } from "../../i18n/lang";
import { mulberry32 } from "../htc/rng";

export { GNAWED_MAX_ILVL } from "./stage-core";
import { applyBySpec } from "./spec/run-spec";
import { applySanctifySet, isSanctifySet } from "./apply-vaal";
import { applyMark, applyReforge, isMark, REFORGE } from "./apply-mark";
import { applyAncientInfuser, isAncientInfuser } from "./apply-tablet";
import { applyWaystoneVaal, isWaystone } from "./apply-waystone";

/** その手の種類 (お告げの対応を引く鍵)。鍵の読みは key.ts の parseKey 1 か所 */
export const kindOf = (currency: string): string => parseKey(currency).kind;
export { parseKey, type ParsedKey } from "./key";
/**
 * 削減のお告げでカオスを打った時に消える候補: フラクチャー以外で MOD レベルが一番低い物 (同じなら全部、等しい確率)。
 * 左右の抹消のお告げも掛けていれば、その側の中で一番低い物 (side。2026-10-11 要望 aa132a4a: 併用できる)。
 * 打つ前に画面で色を付ける (ゲームと同じ、オーナー 2026-10-04) のにも使う
 */
export function whittleTargets(item: StageItem, side?: StageSide | null): StageMod[] {
  const rem = allMods(item).filter((m) => !m.fractured && (!side || m.side === side));
  if (!rem.length) return [];
  const low = Math.min(...rem.map(whittleLevel));
  return rem.filter((m) => whittleLevel(m) === low);
}
/**
 * 削減のお告げで比べる MOD レベル。未発現の冒涜 MOD は MOD レベル 1 として数える (poe2wiki Omen of Whittling・0.3.1、POE2Tube 要望 ㉞-6。modLevel も 1、要望 ㉟-3)。
 * 打つ処理 (whittleTargets) と木の削減の見方が同じ物 (11-07 jin-base4、シミュ部長の頼み)
 */
export const whittleLevel = (m: StageMod): number => (m.unrevealed ? 1 : m.modLevel);
/**
 * その手に掛かるお告げ (持っている中から、エンジンが食う物)。打つ処理の planSpec と同じお告げの層 (spec/omen-layer.ts の omensOfKind):
 * 腐食は単体で効く (2026-10-05 オーナー「腐食は単体だよね、属さないはず」)・光を使う時は左右の消去は効かない・一緒に効かない組は先の 1 つ。
 * item を渡すと状態で効かない物 (紋章がある骨のネクロマンシー、E-67) も落とす
 */
export function omensFor(currency: string, held: readonly string[], item?: StageItem): string[] {
  return omensOfKind(kindOf(currency), held, item).map((o) => o.key);
}
/**
 * その手に付けられるお告げ (OMEN_FOR の手の種類の物)。骨 (冒涜) の手には、後の発現で使うアビスの反響も並べる
 * (2026-10-05 オーナー「骨持った瞬間に反響のお告げも ON にできるように」。掛けるだけで、使われるのは発現の手、handOmens)
 */
export function omensAllowedFor(key: string | null | undefined, item?: StageItem | null): string[] {
  if (!key) return [];
  const kind = kindOf(key);
  // ウェイストーンだけで効くお告げ (カオスのお告げ 4 つ、E-18i) は、品を渡してそれがウェイストーンの時だけ並べる (品を渡さない棚 = 装備は今のまま)
  const way = !!item && isWaystone(item);
  return [...(OMEN_FOR[kind] ?? []), ...(kind === "desecrate" ? OMEN_FOR.reveal ?? [] : [])].filter((o) => way || !waystoneOnlyOmen(o));
}


/**
 * その手が今打てない理由 (打てるなら null)。打てるか = ゲームが右クリックを受け付けるか: 打つ前に分かる条件だけで決め、当たり所で弾かれる物 (random) は打てる扱い
 * (2026-10-12 オーナーの方針「結果をリークしない、ゲームと同じく自由に」)。クラフト台の棚とシミュの棚が同じ判定を使う (2026-10-23 核へ 1 つに)
 */
export function useReason(data: PatchData, item: StageItem, key: string, omens: readonly string[] = []): string | null {
  const r = applyCurrency(data, item, key, mulberry32(0), [...omens]);
  return r.applied || r.random ? null : (r.reason ?? tr("打てない", "Can't use"));
}

/**
 * 指名の手 (force:、始めの状態を組む窓も同じ鍵で聞く) が今付けられない理由と、それが付け方のせいか (way = 別の付け方なら付きうる、M-19)。付けられるなら null。
 * 決まり (冒涜の置き場は冒涜で・冒涜は 1 つまで E-60・フラクチャーは 6 つまで (E-40 の道具の行)・冒涜は固定できない) は apply-force.ts の 1 か所で、画面は自前で持たない
 */
export function forceReason(data: PatchData, item: StageItem, key: string): { text: string; way: boolean } | null {
  const r = applyCurrency(data, item, key, mulberry32(0), []);
  return r.applied || r.random ? null : { text: r.reason ?? tr("付けられない", "Can't add"), way: !!r.way };
}

/**
 * 1 個打つ。打てない状態なら applied:false と理由 (item はそのまま)。
 * rng は 1 手ごとに mulberry32(seed) を渡す (同じ seed なら同じ結果)。omens は持っているお告げ
 */
/**
 * hint: 手順の手の追加の指定 (要望 ⑧)。collect = シャードを拾う手 (手で打つ画面でアイテムに使う時は無し → 打てない)、
 * outcome = 確率で分かれる物の結果を指定 (apply-extra.ts)
 */
export interface ApplyHint {
  collect?: boolean;
  outcome?: string;
  /** 付く MOD の指名 (要望 ⑱-1)。足す順 (錬金・大いなる高貴は複数)。足りない分は乱数 */
  pick?: Force[];
  /** 消える MOD の指名 (カオス) */
  remove?: string;
  /** 手順の再生: カタリストは 1 手 = 1 個 +1% (手で打つ画面は 1 個 +1〜2%) */
  oneCatalyst?: boolean;
}

/**
 * ユニークになった (ヴァール培養) 時は、そのユニークのベースに変える (説明文「同じアイテムクラスのランダムなユニーク」
 * = そのユニークのベースになる。2026-10-06 POE2Tube 要望 ㉝ の 6: サファイアの指輪 → ベレクの山道 なのにカードがサファイアの指輪のままだった)。
 * 計算機のベースに無いベースならそのまま
 */
function toUniqueBase(data: PatchData, r: StageApply): StageApply {
  const u = r.applied ? r.item.unique : undefined;
  const to = u ? uniqueBaseOf(u.en) : null;
  if (!u || !to || to === r.item.base) return r;
  const cls = itemBaseFor(data, to);
  if (!cls) return r;
  return { ...r, item: { ...r.item, base: to, baseJa: jaTypeName(to), cls } };
}

/** 聖別済みのアイテムに打とうとした時の理由 (エンジンの入口と説明文の判定 spec/judge.ts で同じ文) */
export const SANCTIFIED_REASON = sanctifiedReason; // E-26 聖別済みの品には何も打てない

export function applyCurrency(data: PatchData, item: StageItem, currency: string, rng: () => number, omens: readonly string[] = [], hint: ApplyHint = {}): StageApply {
  // シャード: 手順では 1 個拾う (アイテムは変わらない)。アイテムに使おうとした時は打てない
  if (isShard(currency)) return hint.collect ? collectShard(item, currency) : skip(item, shardReason());
  // 品の状態の決まりは説明文で打つ手 (spec/judge.ts の stateBlock) と同じ関数
  const broken = itemStateBlock(item, ANY_STATE.includes(currency));
  if (broken) return skip(item, broken);
  // 未鑑定は先に鑑定の巻物 (MOD が見えないアイテムには打てない)
  // 解呪・サルベージ (要望 ⑰-5) は未鑑定・コラプトでもできる
  if (isDispose(currency)) return applyDispose(item, currency);
  // 聖別の後は何もできない (2026-10-22 オーナーのゲームでの確認「聖別の後は本当に何もできない」): 品質・カタリスト・オーブ・お告げ・エッセンス・骨・ルーンの差し替え、
  // 品質・アイテムレベルの欄も。通すのは聖別の数値の帯 (聖別そのものの値)・状態を問わない物 (鏡・抽出)・解呪・サルベージだけ
  const locked = lockedStateBlock(item, { sanctifiedOk: isSanctifySet(currency) || ANY_STATE.includes(currency), unidentifiedOk: currency === "wisdom" });
  if (locked) return skip(item, locked);
  // スパムシミュの当たった形を置く 1 手 (apply-spam.ts。乱数を使わない)
  if (isSpam(currency)) return applySpam(data, item, currency);
  // ADR-004 (2026-10-16): 説明文に移した手 (spec/run-spec.ts の resolveSpec が引ける鍵) は説明文の分解で打つ。まだ移していない手 (指名・手で決める欄など) は下で
  const bySpec = applyBySpec(data, item, currency, rng, omens, { oneCatalyst: hint.oneCatalyst, ...(hint.pick ? { pick: hint.pick } : {}), ...(hint.remove ? { remove: hint.remove } : {}) });
  if (bySpec) return bySpec;
  // コラプト・聖別の後は手を加えられない。腐食のお告げでコラプトした未発現の MOD の発現だけはできる (ゲームと同じ)
  // コラプトしたアイテムにだけ打つ物 (生贄のオーブ・アーキテクト等、apply-extra.ts) と、状態を問わない物 (鏡・抽出) は通す
 // ルーン (要望 ⑰-1) はコラプト・聖別の後でもはめられる物がある (クライアントの CanSocketInCorruptedSanctified、applyRune で見る)
  // 液化した感情 (デリリウム、ジュエル。2026-10-11)
  if (isUnsocket(currency)) return applyUnsocket(item, currency);
  // 品質を手で決める (アイテムのカードの品質の欄。2026-10-10 要望「品質欄を付けて防御値がシミュレーションできると便利」)。費用 0、コラプト後も試せる
  if (currency.startsWith(ITEM_LEVEL_SET)) {
    const lv = Math.max(1, Math.min(100, Number(currency.slice(ITEM_LEVEL_SET.length)) || 0));
    // そのアイテムレベルでは付かない段の MOD だけ消す (2026-10-18 オーナー「アイテムレベル変えたら全部やり直しになるのもおかしい、そのレベルで付かない MOD だけ消してあげるのが筋」)。
    // エッセンス (クラフト) と冒涜専用 (異界も、E-11b の例外) の MOD はレベルの制限が無いので残す。未発現の枠も残す (発現する時に今のアイテムレベルで引く)
    const over = (m: StageMod): boolean => {
      const mod = data.mods.get(m.modId);
      return !m.crafted && !m.unrevealed && !(mod && isAnyLevelMod(mod, item.cls)) && (mod?.tiers[m.tierIndex]?.ilvl ?? 0) > lv;
    };
    const removed = [...item.prefixes, ...item.suffixes].filter(over);
    return { applied: true, item: { ...item, itemLevel: lv, prefixes: item.prefixes.filter((m) => !over(m)), suffixes: item.suffixes.filter((m) => !over(m)) }, added: [], removed };
  }
  // 石板に品質は無い (E-18e): 品質と上限を手で決める手も打てない
  if ((currency.startsWith(QUALITY_CAP) || isQualitySet(currency)) && !hasQuality(item)) return skip(item, isWaystone(item) ? tr("ウェイストーンに品質は無い", "Waystones have no Quality") : tr("石板に品質は無い", "Tablets have no Quality"));
  if (currency.startsWith(QUALITY_CAP)) {
    const cap = Math.max(0, Number(currency.slice(QUALITY_CAP.length)) || 0);
    return { applied: true, item: { ...item, qualityCap: cap, quality: Math.min(item.quality, cap) }, added: [], removed: [] };
  }
  if (currency.startsWith(IMPLICIT_SET)) {
    const [line, vals] = currency.slice(IMPLICIT_SET.length).split(":");
    const values = (vals ?? "").split(",").map(Number).filter((v) => Number.isFinite(v));
    return { applied: true, item: { ...item, implicitFixed: { ...(item.implicitFixed ?? {}), [Number(line)]: values } }, added: [], removed: [] };
  }
  if (isCatalystSet(currency)) {
    const [num, tag] = currency.slice(CATALYST_SET.length).split(":");
    if (!hasExtraCatalyst(item.base) || !tag) return skip(item, tr("カタリストの品質を別に持てないベース", "This base has no separate Catalyst quality"));
    const n = Math.max(0, Math.min(maxQualityOf(item), Number(num) || 0));
    return { applied: true, item: { ...item, catalystQuality: n, qualityTag: tag }, added: [], removed: [] };
  }
  if (isQualitySet(currency)) {
    const [num, tag] = currency.slice(QUALITY_SET.length).split(":");
    const n = Math.max(0, Math.min(qualityCapOf(item), Number(num) || 0));
    return { applied: true, item: { ...item, quality: n, ...(tag ? { qualityTag: tag } : {}) }, added: [], removed: [] };
  }
  // 聖別の数値を手で決める (聖別の帯。聖別の後に打つ手、費用 0)
  if (isSanctifySet(currency)) return applySanctifySet(data, item, currency);
  if (item.corrupted && !FOR_CORRUPTED.includes(currency) && !ANY_STATE.includes(currency)) return skip(item, tr("コラプトしたアイテムには使えない", "Can't modify a Corrupted item"));
  // 今のゲームに無いお告げ (相場に値段が無い) を掛けていたら打てない (2026-09-29 オーナー「錬金術のお告げとかない、王者のお告げやら」。説明文で打つ手と同じ判定)
  const gone = removedOmenBlock(omens);
  if (gone) return skip(item, gone);
  const used = omensFor(currency, omens);
  const r = applyInner(data, item, currency, rng, hint);
  if (!r.applied) return r;
  // ヒネコラの予見は「アイテムを変えると消える」(説明文、決まりは apply-extra.ts の dropForesight 1 か所)
  const item2 = dropForesight(r.item, currency);
  return { ...r, item: item2, omensUsed: used };
}

function applyInner(data: PatchData, item: StageItem, currency: string, rng: () => number, hint: ApplyHint): StageApply {
  // 指名で付ける手 (手で打つ画面の「付ける」。apply-force.ts)
  if (isForce(currency)) return applyForce(data, item, currency, rng);
  // 1.0 のフォージマーク・ブラッドマーク (E-43): 選んだ MOD (hint.remove) を印の MOD に置き換える
  if (isMark(currency)) return applyMark(data, item, currency, rng, hint.remove);
  // 1.0 のリフォージ (E-43): 印の付いた MOD を固定に (冒涜の発現と同じく鍵で打つ手)
  if (currency === REFORGE) return applyReforge(data, item, rng);
  // アクト中に落ちる物 (要望 ⑧、apply-act.ts)
  if (currency === "wisdom") return applyWisdom(item);
  if (currency === "jeweller_lesser" || currency === "jeweller_greater" || currency === "jeweller_perfect") return applyJeweller(item, currency);
  if (isExtra(currency)) return toUniqueBase(data, applyExtra(item, currency, rng, hint.outcome));
  // 石板だけの手: 古代のインフューザー (E-18f、apply-tablet.ts)
  if (isAncientInfuser(currency)) return applyAncientInfuser(data, item, rng, hint.outcome);
  // ウェイストーンだけのヴァールオーブ (E-18j。装備のヴァールは E-28 のまま「まだ使えない」、apply-waystone.ts)
  if (currency === "vaal" && isWaystone(item)) return applyWaystoneVaal(data, item, rng, hint.outcome);
  // フラスコ・スキルジェム (MOD の置き場が無い) には、上の物と熟練工以外は打てない
  const modless = modlessBlock(item);
  if (modless) return skip(item, modless);
  // オーブ・骨・発現・消去・エッセンス・品質・カタリスト・アーティフィサー・ルーン・感情・フラックス・聖別は説明文の分解 (spec/) で打つ (ADR-004、2026-10-16〜17 に今の関数から外した)
  return skip(item, tr(`このアイテムはまだ使えない (${currency})`, `Not supported yet (${currency})`)); // E-28・E-29 棚に無い手・ヴァールは古い手順の再生だけ
}
