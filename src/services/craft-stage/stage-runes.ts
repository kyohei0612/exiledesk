/**
 * stage-runes.ts — ルーン (オーグメント) をソケットにはめる (2026-09-29、POE2Tube 要望 ⑰-1)
 *
 * 表は stage-runes.json (scripts/build-stage-runes.mjs、クライアントの SoulCores / SoulCoreStats)。
 * 手順 JSON のキーは `rune:<英語名>` (例 `rune:Lesser Desert Rune`)。
 * 効き目は部位で違う (SoulCoreStatCategories: マーシャル武器 / ワンドまたはスタッフ / 防具 …)。1 つの部位に当てはまる行が複数ある時は、
 * 当てはまる部位が一番狭い行 (「弓」>「マーシャル武器」>「全ての装備品」) を使う。
 * はめる・置き換える・取り外すの決まりは src/services/craft-stage/augment-rules.ts (説明文から作った表 augment-rules.json) に通す (2026-10-03 オーナー
 *   「ソケットバウンド系と普通のルーンを確認しよう。アストリッドとか、ソケットバウンドじゃないのに付け替えできないとかある」)。
 *   2026-10-02 までは「はめたら外せない・空きが無ければ打てない」を全部に当てていて、普通のルーンもアストリッドも置き換えられなかった。
 *   - 空きがあれば空きにはめる。空きが無ければ、はまっている物を置き換える (置き換えた方は壊れて戻らない)
 *   - 手順のキー `rune:<英語名>@<n>` で n 番目 (1 から) のソケットを指す。@ が無く空きが無い時は、左から最初の置き換えられる物
 *   - ソケットバウンドの物 (セールの凱旋など) は置き換えられない (理由の札「○○はソケットバウンドなので置き換えられない」)
 *   - 部位の制限 (「靴の空のオーグメントソケットに」) と、1 つのアイテムにはめられる数 (SoulCoreLimits) も表どおり。
 *     説明文の部位と効き目の部位 (SoulCoreStats) が食い違う物 (5 件、tests/augment-rules.test.ts) は両方を満たす時だけはめる
 * 2026-09-29 オーナー「現行のバージョンでシステム正しいかデータ見ながら」で見直し (build-stage-runes.mjs):
 *   - 棚に出すのは今のゲームに有る物だけ (相場に値段がある、available)。Tempered のルーンなどはクライアントにあるが相場に無い
 *   - 1 つのアイテムにはめられる数 (SoulCores.Limit)、コラプト・聖別の後でもはめられるか (SoulCores.CanSocketInCorruptedSanctified)
 *   - ソケットの上限はベースごと (PoB の Data/Bases の socketLimit、胴・両手武器 4 / ほか 3)。熟練工で付けられるのは socketLimit − 2
 *     (胴・両手 2 / ほか 1)、規格外のベースは +1、コラプト (ヴァール) で +1 の読み。規格外はこのステージでは扱わない
 */
import { htcBaseInfo } from "../htc/patch";
// 表は 1.0 の差分を重ねて読む 1 か所 (ルーン系の 1.0 を入れるまで 0.4) (stage-runes-data.ts)
import { BONDED_RAW, RUNES_RAW } from "./stage-runes-data";
import basesPob from "./stage-bases-pob.json";
import { handsOf, inAny, inGroup, soulCoreFits, soulCoreSize } from "../mods/item-classes";
import type { StageApply, StageItem, StageAugment } from "./types";
import type { PatchData } from "../../vendor/poe2htc/engine/types";
import { RUNE_BY_ID, runeIdByName } from "../../vendor/poe2htc/engine/runes";
import { skip } from "./stage-core";
import { augmentRule, limitBlock, placeBlock, replaceBlock } from "./augment-rules";
import { tr } from "../../i18n/lang";
import { convertByTable } from "./element-convert";

export interface RuneEffect { cat: string; catJa: string; stats: Array<{ id: string; value: number }>; ja: string; en: string }
export interface RuneRow {
  ja: string;
  kind: "rune" | "soulcore" | "talisman";
  tier: string | null;
  level: number;
  drop: number | null;
  /**
   * 使わない: SoulCores.Limit の行番号のまま入っていて数ではない (遺産のルーンが 3 = AldursLegacyLimit1 の行)。
   * はめられる数は augment-rules.ts の limitBlock (SoulCoreLimits を引いた表) で見る
   */
  limit: number | null;
  bound: boolean;
  /** コラプト・聖別の後でもはめられる */
  corruptOk: boolean;
  /** 今のゲームに有るか (相場に値段がある。null = 分からない) */
  available: boolean | null;
  dds: string | null;
  effects: RuneEffect[];
}
export const RUNES = RUNES_RAW as unknown as Record<string, RuneRow>;
const SOCKET_LIMITS = (basesPob as unknown as { socketLimits: Record<string, number> }).socketLimits;

export const RUNE_PREFIX = "rune:";
/**
 * 手順のキー `rune:<英語名>` / `rune:<英語名>@<n>` (n 番目のソケットを指す、1 から) を分ける。
 * 名前に @ は無いので、最後の @ と数字だけをソケットの番号として読む
 */
export function parseRuneKey(key: string): { en: string; socket: number | null } | null {
  if (!key.startsWith(RUNE_PREFIX)) return null;
  const body = key.slice(RUNE_PREFIX.length);
  const m = /^(.*)@(\d+)$/.exec(body);
  return m ? { en: m[1]!, socket: Number(m[2]) } : { en: body, socket: null };
}
/** キーの英語名 (相場・絵を引く鍵。@n は外す) */
export const runeNameOf = (key: string): string => parseRuneKey(key)?.en ?? key;
export const isRune = (key: string): boolean => { const p = parseRuneKey(key); return !!p && !!RUNES[p.en]; };
export const runeOf = (key: string): RuneRow | null => { const p = parseRuneKey(key); return p ? RUNES[p.en] ?? null : null; };

/**
 * 部位は手で並べず、クライアントの表で引く (services/mods/item-classes.ts、2026-10-13 総点検)。
 * ソケットが付く部位 = 武器・防具。2 つ付く大きい部位 = 両手武器・ボディアーマー
 */
const isEquip = (category: string): boolean => inAny(category, ["weapon", "armour"]);
const isBig = (category: string): boolean => (inGroup(category, "weapon") && handsOf(category) === 2) || inGroup(category, "bodyArmour");

/**
 * 「ソケットの物の効果を兜 / 手袋 / 靴として得る」暗黙を持つベース (コロナのアミュレット・グラスピングリング・ストーキングベルト)。
 * 名前は書かず、ベースの暗黙の文 (クライアント、htcBaseInfo) から読む。2026-10-13 オーナー「ソケット系はデフォで必ず 1 個以上あいてる」
 */
const AS_THOUGH: Record<string, string> = { Helmet: "Helmets", Gloves: "Gloves", Boots: "Boots", "Body Armour": "Body_Armours", Shield: "Shields" };
const AS_THOUGH_JA: Record<string, string> = { Helmet: "兜", Gloves: "手袋", Boots: "靴", "Body Armour": "鎧", Shield: "盾" };
function socketAsOf(base: string): string | null {
  for (const l of htcBaseInfo()[base]?.implicits ?? []) {
    const m = /gains bonuses from Socketed Items as though it was (?:an? )?(.+?)\s*$/i.exec(l.en);
    if (m && AS_THOUGH[m[1]!]) return AS_THOUGH[m[1]!]!;
  }
  return null;
}
/** ルーンの効き目・はめられるかを見る部位 (「兜として得る」ベースはその部位) */
export const runeCategoryOf = (item: { base: string; cls: { category: string } }): string => socketAsOf(item.base) ?? item.cls.category;
/**
 * 部位を 1 つに指定した物 (E-75): 効き目の行の区分が 1 種類で、その区分が 1 つの部位だけ (コルの狩り = 手袋 など)。その行を返す。
 * 名前は書かずデータ (effects の cat、区分の広さは item-classes.ts の soulCoreSize) で決める
 */
export function singleSlotEffectOf(rune: RuneRow): RuneEffect | null {
  const cats = new Set(rune.effects.map((e) => e.cat));
  if (cats.size !== 1) return null;
  const e = rune.effects[0]!;
  return soulCoreSize(e.cat) === 1 ? e : null;
}
/**
 * 「兜 / 手袋 / 靴として得る」宝飾品に、部位を 1 つに指定した物ははめられない (E-75、オーナー 10-31「指定があるルーンは無理だね」)。
 * 理由の文を返す (はめられるなら null)。抽選はもともと変わらない (vendor の poolsWithRunes は base.pools.rune で見る)
 */
export function socketAsBlock(item: { base: string }, rune: RuneRow, en: string): string | null {
  if (!socketAsOf(item.base)) return null;
  const e = singleSlotEffectOf(rune);
  if (!e) return null;
  // 効き目の区分の日本語 (stage-runes.json の catJa は兜・手袋・靴が英語のまま)
  const ja = AS_THOUGH_JA[e.cat] ?? e.catJa;
  return tr(`${rune.ja}は${ja}を指定したルーンなので、${ja}として効く宝飾品にははめられない`, `${en} is restricted to ${e.cat}; it can't be socketed into jewellery that only counts as ${e.cat}`);
}
/** 白の時からあるソケットの数 (規格外 = 熟練工の上限 + 1。「兜として得る」ベースは 1、熟練工は宝飾品に使えないので増やせない) */
export function baseSocketsOf(base: string, category: string): number {
  if (socketAsOf(base)) return 1;
  const cap = socketCapOf(base, category);
  return cap > 0 ? cap + 1 : 0;
}
/** 品のソケットを白の時からある数 (baseSocketsOf) まで増やす (多ければそのまま)。12-11 デザインの頼みで state/for-share/stage-steps.ts の fullSockets から移した */
export const withBaseSockets = (it: StageItem): StageItem => {
  const want = baseSocketsOf(it.base, it.cls.category);
  return want > (it.sockets ?? 0) ? { ...it, sockets: want } : it;
};

/**
 * 熟練工のオーブで付けられるソケットの数 (0 = 付けられない部位)。PoB の socketLimit − 2 (胴・両手 2 / ほか 1)。
 * PoB に無いベースは部位で (胴・両手 4 / ほか 3 の − 2)。
 * 正は poe2db のベースのページの Sockets.socket_info (E-76)。2026-11-10 に 1,612 ベース全部で合わない数 0 を照らした
 */
export function socketCapOf(base: string, category: string): number {
  if (!isEquip(category)) return 0;
  const lim = SOCKET_LIMITS[base] ?? (isBig(category) ? 4 : 3);
  return Math.max(0, lim - 2);
}

/** そのルーンがその部位で持つ効き目 (当てはまる部位が一番狭い行)。無ければ null */
export function runeEffectFor(rune: RuneRow, category: string): RuneEffect | null {
  const hits = rune.effects.filter((e) => soulCoreFits(e.cat, category));
  return hits.sort((a, b) => soulCoreSize(a.cat) - soulCoreSize(b.cat))[0] ?? null;
}
/**
 * 絆 (Bonded) の行: シャーマンの「マジの叡智」を取った人だけに効く効き目 (2026-11-05、動画 G3pdLFAZxN0 の手袋の #18)。
 * 表は rune-bonded.json (scripts/build-rune-bonded-poe2db.mjs、poe2db の強化のページ)。部位は runeEffectFor と同じく一番狭い区分。
 * 見せるだけ (アイテムの値・MOD の判定には入れない。効くかはキャラクター次第)
 */
const BONDED = BONDED_RAW;
export function bondedFor(en: string, item: { base: string; cls: { category: string } }): { ja: string; en: string } | null {
  const rows = BONDED[en], category = runeCategoryOf(item);
  if (!rows) return null;
  const cat = Object.keys(rows).filter((c) => soulCoreFits(c, category)).sort((a, b) => soulCoreSize(a) - soulCoreSize(b))[0];
  return cat ? rows[cat]! : null;
}

/** 棚に並べるルーン (ルーンだけ、段 → ドロップレベル順)。tier を渡すとその段だけ。kind でソウルコア / アイドル (talisman) も */
export function runeKeys(tier?: string, kind: RuneRow["kind"] = "rune"): string[] {
  const order: Record<string, number> = { lesser: 0, normal: 1, greater: 2, perfect: 3, special: 4 };
  return Object.entries(RUNES)
    .filter(([, r]) => r.kind === kind && r.available !== false && (!tier || r.tier === tier))
    .sort(([, a], [, b]) => (order[a.tier ?? ""] ?? 9) - (order[b.tier ?? ""] ?? 9) || (a.drop ?? 0) - (b.drop ?? 0))
    .map(([en]) => `${RUNE_PREFIX}${en}`);
}

/**
 * ルーンを 1 つはめる。空きがあれば空きに、無ければ置き換え (augment-rules.ts の決まり)。
 * 置き換えた時は StageApply.augment.replaced に外れた物 (壊れて戻らない = replacedGoes "destroyed")
 */
/** 段の順 (傑作のルーンで 1 つ上へ) */
const TIER_UP: Record<string, string> = { lesser: "normal", normal: "greater", greater: "perfect" };
const TIER_PREFIX: Record<string, string> = { lesser: "Lesser ", normal: "", greater: "Greater ", perfect: "Perfect " };
/** そのルーンの 1 段上の英語名 (砂漠のグレータールーン → 砂漠のパーフェクトルーン)。段の無い物・最上段は null */
export function upgradedRuneOf(en: string): string | null {
  const r = RUNES[en];
  if (!r || r.kind !== "rune" || !r.tier || !TIER_UP[r.tier]) return null;
  const family = en.replace(/^(Lesser|Greater|Perfect) /, "");
  const next = `${TIER_PREFIX[TIER_UP[r.tier]!]}${family}`;
  return RUNES[next] ? next : null;
}

/**
 * 傑作のルーン (Masterwork Rune、POE2Tube 要望 ㉘ 2026-10-04): 説明文「ティアを持つルーンを持つオーグメントソケットにはめて、そのルーンを
 * アップグレードできる」。n 番目 (指していなければ左から最初に上げられる物) のソケットのルーンを 1 段上げる。傑作のルーンは残らない (使い切り)。
 * ティアの無い物 (ソウルコア・アイドル・特別なルーン) と最上段 (パーフェクト) には打てない
 */
function applyMasterwork(item: StageItem, socket: number | null): StageApply {
  const now = item.augments ?? [];
  const sockets = item.sockets ?? 0;
  if (!sockets) return skip(item, tr("ソケットが無い (先に熟練工のオーブ)", "No sockets (use an Artificer's Orb first)"));
  if (socket != null && (socket < 1 || socket > sockets)) return skip(item, tr(`ソケットは ${sockets} つ (${socket} 番目は無い)`, `Only ${sockets} socket${sockets === 1 ? "" : "s"} (no socket ${socket})`));
  const at = socket != null ? socket - 1 : now.findIndex((a) => !!upgradedRuneOf(a.en));
  const old = at >= 0 ? now[at] : undefined;
  if (!old) return skip(item, socket != null ? tr(`${socket} 番目のソケットは空 (ティアを持つルーンがはまったソケットにだけ使える)`, `Socket ${socket} is empty (only usable on a socketed tiered rune)`) : tr("ティアを持つルーンがはまったソケットが無い", "No socketed tiered rune"));
  const oldRow = RUNES[old.en];
  if (!oldRow || oldRow.kind !== "rune" || !oldRow.tier || oldRow.tier === "special") return skip(item, tr(`${old.ja}はティアを持たないので上げられない (ティアを持つルーンにだけ使える)`, `${old.en} has no tier and can't be upgraded`));
  if (oldRow.tier === "perfect") return skip(item, tr(`${old.ja}はもうパーフェクトなので上げられない`, `${old.en} is already Perfect`));
  const nextEn = upgradedRuneOf(old.en);
  const next = nextEn ? RUNES[nextEn] : null;
  if (!nextEn || !next) return skip(item, tr(`${old.ja}の 1 段上のルーンが表に無い`, `No higher tier of ${old.en}`));
  const eff = runeEffectFor(next, runeCategoryOf(item));
  if (!eff) return skip(item, tr("この部位には効き目が無い", "No effect on this item class"));
  const aug: StageAugment = { key: `${RUNE_PREFIX}${nextEn}`, en: nextEn, ja: next.ja, cat: eff.catJa, textJa: eff.ja, textEn: eff.en, stats: eff.stats };
  return {
    applied: true,
    item: { ...item, augments: now.map((a, i) => (i === at ? aug : a)) },
    added: [],
    removed: [],
    augment: { socket: at + 1, put: aug, replaced: old, replacedGoes: null, upgraded: true },
  };
}

/** アルダーのルーンの属性 (エンジンの表の element / eats) の日本語 */
export const EL_JA: Record<string, string> = { fire: "火", cold: "冷気", lightning: "雷", chaos: "混沌" };
/**
 * ルーンを外す (2026-10-09 オーナー「右クリックでソケットクリックしたら外せるように、ルーンの所クリックで外せるでもいい、どっちも」)。
 * ゲームでは外せない (置き換えると壊れる) が、ここは手で組む道具なので外せる。費用 0、1 手戻すで戻る。付いている MOD はそのまま
 */
export const UNSOCKET_PREFIX = "unrune:";
export const unsocketKey = (n: number): string => `${UNSOCKET_PREFIX}${n}`;
export const isUnsocket = (key: string): boolean => key.startsWith(UNSOCKET_PREFIX);
export function applyUnsocket(item: StageItem, key: string): StageApply {
  const n = Number(key.slice(UNSOCKET_PREFIX.length));
  const now = item.augments ?? [];
  const a = now[n - 1];
  if (!a) return skip(item, tr(`${n} 番目のソケットにルーンが無い`, `No rune in socket ${n}`));
  return { applied: true, item: { ...item, augments: now.filter((_, i) => i !== n - 1) }, added: [], removed: [], note: tr(`${a.ja} を外した`, `Removed ${a.en}`) };
}

/** 特殊 MOD のルーンの id (kolrs-hunt など) → はめる手のキー。無ければ null */
export function runeKeyForId(id: string): string | null {
  const name = RUNE_BY_ID.get(id)?.name;
  if (!name) return null;
  const en = Object.keys(RUNES).find((k) => runeIdByName(k) === id) ?? name;
  return `${RUNE_PREFIX}${en}`;
}

export function applyRune(item: StageItem, key: string, data?: PatchData): StageApply { // E-75
  const p = parseRuneKey(key)!;
  if (p.en === "Masterwork Rune") return applyMasterwork(item, p.socket);
  const rune = runeOf(key)!;
  const rule = augmentRule(p.en);
  const sockets = item.sockets ?? 0;
  const now = item.augments ?? [];
  if (rune.available === false) return skip(item, tr("今のゲームには無いルーン (相場に無い)", "This rune is no longer in the game"));
  const place = placeBlock(rule, { category: runeCategoryOf(item), rarity: item.rarity, corrupted: item.corrupted, sanctified: item.sanctified }, !!runeEffectFor(rune, runeCategoryOf(item)));
  if (place) return skip(item, place);
  const asGear = socketAsBlock(item, rune, p.en);
  if (asGear) return skip(item, asGear);
  if (!sockets) return skip(item, tr("ソケットが無い (先に熟練工のオーブ)", "No sockets (use an Artificer's Orb first)"));
  if (p.socket != null && (p.socket < 1 || p.socket > sockets)) return skip(item, tr(`ソケットは ${sockets} つ (${p.socket} 番目は無い)`, `Only ${sockets} socket${sockets === 1 ? "" : "s"} (no socket ${p.socket})`));
  // どのソケットに: 指した番号 > 空き > 左から最初の置き換えられる物
  let at: number;
  if (p.socket != null) at = Math.min(p.socket - 1, now.length);
  else if (now.length < sockets) at = now.length;
  else {
    at = now.findIndex((a) => replaceBlock(a) == null);
    // 全部置き換えられない: 一番左の物の理由 (ソケットバウンドなので … ) を出す
    if (at < 0) return skip(item, replaceBlock(now[0]!) ?? tr("置き換えられる物が無い", "Nothing can be replaced"));
  }
  const old = at < now.length ? now[at]! : null;
  if (old) {
    const why = replaceBlock(old);
    if (why) return skip(item, why);
    // アストリッドの創造性を外しても、付いているクラフト MOD はそのまま (上限を超えた状態になるだけ)。前は 2 つある間は置き換えさせなかったが、
    // ゲームの文に無いこちらの決まりだったのでやめた (2026-10-12 オーナー「書いてある通りに、こっちで決めない」)
  }
  const lim = limitBlock(p.en, now.filter((_, i) => i !== at).map((a) => a.en));
  if (lim) return skip(item, lim);
  const eff = runeEffectFor(rune, runeCategoryOf(item));
  if (!eff) return skip(item, tr("この部位には効き目が無い", "No effect on this item class"));
  // 手順のキーは @n を外して持つ (同じルーンなら同じキー。絵・相場もこれで引く)
  const aug: StageAugment = { key: `${RUNE_PREFIX}${p.en}`, en: p.en, ja: rune.ja, cat: eff.catJa, textJa: eff.ja, textEn: eff.en, stats: eff.stats };
  const augments = old ? now.map((a, i) => (i === at ? aug : a)) : [...now, aug];
  // アルダーのルーン: 差した瞬間に属性を変える。変える物が無ければ打てない (ClientStrings 9272 の文)
  const conv = RUNE_BY_ID.get(runeIdByName(p.en) ?? "")?.effect;
  if (conv?.kind === "convert" && data) {
    // 変え方はクライアントの変換表の耐性以外の行 (element-convert.ts)。表に無い MOD は変わらない (2026-10-16 Craft of Exile と同じ)
    const c = convertByTable(data, item, conv.element, conv.eats, false);
    if (!c.mods.length) return skip(item, tr("この変換で有効なモッドが対象のアイテムにありません", "No mods on this item can be converted"));
    return {
      applied: true,
      item: { ...c.item, augments },
      added: c.mods.map((x) => x.to),
      removed: c.mods.map((x) => x.from),
      augment: { socket: at + 1, put: aug, replaced: old, replacedGoes: old ? augmentRule(old.en)!.replacedGoes : null, converted: { element: conv.element, mods: c.mods } },
    };
  }
  return {
    applied: true,
    item: { ...item, augments },
    added: [],
    removed: [],
    augment: { socket: at + 1, put: aug, replaced: old, replacedGoes: old ? augmentRule(old.en)!.replacedGoes : null },
  };
}
