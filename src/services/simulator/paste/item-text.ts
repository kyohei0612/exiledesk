/**
 * item-text.ts — 貼り付けたアイテムの文を読む (2026-10-20 ジン部長、入口 engine.ts の `parseItemText`)。形は item-text-types.ts。
 *
 * 土台は計算機の貼り付け (htc/paste-parse.ts の行の型・ベース名、paste-targets.ts の `targetsFor` = MOD と段の割り出し)。
 * ここで足したのは貼り付けの「形」の読み分け:
 *   - トレード / poe.ninja のコピーは区切り線も暗黙の印も無い → ベースの暗黙 (エンジンのベースの行 `implicits`) と照らして暗黙を分け、
 *     それより前の行 (ルーン・エンチャント・コラプトの暗黙) も暗黙側に置く。MOD に数えない。
 *   - 「コラプト / 二重コラプト」は状態として読む (MOD の数え方は変えない)。
 *   - 「W」「P」の行・`~b/o` の値段・品質の種類・未発現のプレ / サフィ・武器の基本値の行・付与スキル・ソケット。
 *   - Ctrl+Alt+C の `{ Prefix Modifier "名前" (Tier: 3) }` の見出し (側はここが正)、poe.ninja の行末の注記。
 */
import { baseInText, baseOfLine, matchModLine, noteOfLine, stripMarkers, type LineKind, type PastedItem, type PastedLine } from "../../htc/paste-parse";
import { targetsFor } from "../../htc/paste-targets";
import { htcBaseInfo } from "../../htc/patch";
import { classOfBase, sideLimits } from "../../htc/bridge";
import { catalystTagFromLabel } from "../../htc/quality";
import { matchKey } from "../../htc/bridge-index";
import { tierDisplayRanges } from "../../mods/stat-scale";
import { catalystBoosts, magnitudeTagOfMod } from "../../craft-stage/stage-core";
import { RUNES, runeCategoryOf, runeEffectFor } from "../../craft-stage/stage-runes";
import { matchCorruption } from "../../mods/corruption";
import { anointOfLine } from "../../mods/anoint";
import { unboost } from "../../craft-stage/boosts";
import type { StageItem } from "../../craft-stage/types";
import type { Mod, PatchData } from "../../../vendor/poe2htc/engine/types";
import type { ItemTextBoost, ItemTextCorruption, ItemTextImplicit, ItemTextMod, ItemTextResult, ItemTextSkip, ItemTextSkipCode, ItemTextWords } from "./item-text-types";
import { lowTierOf, pairLines, solveLines, splitSums, tierOf, type SolveLine, type Solution } from "./item-text-solve"; 
import { SANCTIFY_MAX, SANCTIFY_MIN } from "../../craft-stage/stage-tuning";
import { addPoolRunes, readRuneSockets, runePoolMods } from "./item-text-runes";
import { absorbFixed, fromVirtual, hybridStatsOf, lineStatsOf, withFixedLines } from "./item-text-hybrid";

const REASON: Readonly<Record<ItemTextSkipCode, ItemTextWords>> = {
  noBase: { ja: "ベースが分からない (MOD の置き場が決まらない)", en: "Unknown base type (the mod pool cannot be chosen)" },
  unknownText: { ja: "MOD の文として読めない", en: "Not recognised as a modifier" },
  notInPool: { ja: "このベースのクラフトの MOD に無い (コラプト・ユニーク・ドロップ限定など)", en: "Not a craftable modifier on this base (corruption, unique, drop-only…)" },
  dropOnly: { ja: "創生の樹などドロップ限定の MOD (クラフトでは付かない、枠は使う)", en: "Drop-only modifier (cannot be crafted, still takes an affix slot)" },
  hybridPart: { ja: "2 行で 1 つの MOD のもう 1 行 (1 つに数えた)", en: "Second line of a two-line modifier (counted once)" },
  flaskCharmUnsupported: { ja: "フラスコ・チャームは未対応", en: "Flasks and charms are not supported" },
  corruptionUnknown: { ja: "コラプトした物で、クラフトの MOD にも poe2db のコラプトの表にも無い (不明)", en: "Corrupted item: not a craftable modifier and not in poe2db's corruption list (unknown)" },
  pseudoTotal: { ja: "トレードの合計の行 (MOD ではない)", en: "Trade site total line (not a modifier)" },
  unexplained: { ja: "このベースの MOD のどの組み合わせでも説明できない (段の幅・枠・系統)", en: "No combination of this base's modifiers explains this line (tier ranges, affix slots, groups)" },
};
const skip = (line: string, code: ItemTextSkipCode): ItemTextSkip => ({ line, code, reason: REASON[code] });

const RARITY: Readonly<Record<string, ItemTextResult["rarity"]>> = {
  normal: "normal", magic: "magic", rare: "rare", unique: "unique",
  ノーマル: "normal", マジック: "magic", レア: "rare", ユニーク: "unique",
};
const CORRUPTED_ONCE = new Set(["Corrupted", "コラプト", "コラプト済み", "コラプト状態"]);
const CORRUPTED_TWICE = new Set(["Twice Corrupted", "二重コラプト"]);
const FLAGS = new Set(["Mirrored", "Fractured Item", "Unidentified", "Unmodifiable", "Sanctified", "Split", "ミラー", "未鑑定"]);
/** `{ Prefix Modifier "Razor-sharp" (Tier: 3) — … }` (ゲームの Ctrl+Alt+C)。Desecrated / Fractured が前に付く物も */
const GROUP = /^\{\s*(?:(?:Desecrated|Fractured|Crafted)\s+)?(Prefix|Suffix|Implicit|Unique|Corrupted|Enchant|Rune)\b[^"(}]*(?:"([^"]*)")?(?:\s*\(Tier:\s*(\d+)\))?/i;
const UNREVEALED = /^(?:Unrevealed\s.*\b(Prefix|Suffix)|未発現.*(プレフィックス|サフィックス))$/i;
/** `Label: value` / `ラベル：値`。MOD の行は (付与スキルを除いて) コロンを持たない */
const PROPERTY = /^([^:：]{1,40})[:：]\s*(.*)$/;

/** Ctrl+Alt+C の `45(30-45)` は振った値の後に段の幅。値だけ残す */
const stripRangeHint = (line: string): string => line.replace(/(\d+(?:\.\d+)?)\((?:-?\d+(?:\.\d+)?)(?:-(?:\d+(?:\.\d+)?))?\)/g, "$1");
/** フラスコ・チャームの種類の名前・ベース名 */
const FLASK_CHARM = /\b(?:Flasks?|Charms?)\b|フラスコ|チャーム$/i;
const bare = (t: string): string => stripMarkers(t).replace(/[0-9.()+\-%\s]+/g, "");

interface Body {
  line: string; text: string; note: LineKind | null;
  template: string | null; values: number[];
  side?: "prefix" | "suffix"; group?: "implicit" | "enchant" | "rune"; tierName?: string;
  /** トレードのサイトの段の表記 (行頭の「P6 」「S0 」、または P6 だけの行の次の行)。0 はエッセンス・完全エッセンス・合金 */
  tradeTier?: number; /** 2 行以上で 1 つの MOD の行を束ねた行 (start D5) */ paired?: boolean;
}
/** トレードのサイトの段の表記: 「P6 文」「S0 文」、または「P6」だけの行 (2026-10-24 オーナーの見本、jp.pathofexile.com の画面) */
const TRADE_TIER = /^([PS])(\d+)(?:\s+(.+))?$/;

/**
 * アイテムの文を読む。data = loadHtcPatch() の物 (MOD・段はここから引く)。
 * 空や文でない物でも投げずに返す (base が null なら読めなかった)。
 */
export function parseItemText(data: PatchData, text: string): ItemTextResult {
  const raw = text.replace(/\r\n?/g, "\n").split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
  const out: ItemTextResult = {
    source: "unknown", lang: /[぀-ヿ一-鿿]/.test(text) ? "ja" : "en",
    name: null, base: null, cls: null, rarity: null, itemLevel: null, quality: null,
    implicits: [], mods: [], count: { prefix: 0, suffix: 0, limit: { prefix: 3, suffix: 3 } },
    corrupted: 0, flags: [], sockets: { count: null, runes: [] }, grants: [], properties: [], price: null, skipped: [],
  };
  let separators = false, gameHead = false, tradeMarks = false, noted = false, advanced = false;
  const names: string[] = [];
  /** 種類の名前 (Item Class: の値・トレードの「指輪」「Flask」の行) */
  const kindWords: string[] = [];
  const body: Body[] = [];
  /** 「スキルを付与」の行が来た時の body の数 (印の無いトレードのコピーは、それより前がルーン・オーグメントの段) */
  let grantAt = -1;
  const unrevealed: { line: string; side: "prefix" | "suffix" }[] = [];
  let group: Pick<Body, "side" | "group" | "tierName"> | null = null;
  let inBody = false;
  let tierNext: { side: "prefix" | "suffix"; tradeTier: number } | null = null;

  for (const line0 of raw) {
    // 段の表記 (P6・S0) は外して側と段に。表記だけの行は次の行に掛ける
    const tt = TRADE_TIER.exec(line0);
    const tier: { side: "prefix" | "suffix"; tradeTier: number } | null = tt ? { side: tt[1] === "P" ? "prefix" as const : "suffix" as const, tradeTier: Number(tt[2]) } : tierNext;
    if (tt && !tt[3]) { tierNext = tier; continue; }
    tierNext = null;
    const line = tt ? tt[3]! : line0;
    if (/^-{3,}$/.test(line)) { separators = true; group = null; continue; }
    if (/^[WP]$/.test(line)) { tradeMarks = true; continue; }
    const price = /^(?:Note:\s*)?~(?:b\/o|price)\s+(.+)$/i.exec(line);
    if (price) { out.price = price[1]!.trim(); tradeMarks = true; continue; }
    if (CORRUPTED_TWICE.has(line)) { out.corrupted = 2; continue; }
    if (CORRUPTED_ONCE.has(line)) { out.corrupted = Math.max(out.corrupted, 1) as 1 | 2; continue; }
    if (FLAGS.has(line)) { out.flags.push(line); continue; }
    const un = UNREVEALED.exec(line);
    if (un) { unrevealed.push({ line, side: /prefix|プレ/i.test(un[1] ?? un[2]!) ? "prefix" : "suffix" }); inBody = true; continue; }
    const g = GROUP.exec(line);
    if (g) {
      advanced = true; inBody = true;
      const w = g[1]!.toLowerCase();
      group = {
        ...(w === "prefix" || w === "suffix" ? { side: w } : {}),
        ...(w === "implicit" || w === "corrupted" ? { group: "implicit" as const } : w === "enchant" ? { group: "enchant" as const } : w === "rune" ? { group: "rune" as const } : {}),
        ...(g[2] ? { tierName: g[2] } : {}),
      };
      continue;
    }
    // 「Bonded: …」(アイドル・ルーンの絆の効果、poe.ninja は (rune) の印つき) はコロンがあっても属性ではなくルーンの行
    const prop = /^Bonded:/i.test(line) ? null : PROPERTY.exec(line);
    if (prop) {
      const [, label, value] = prop as unknown as [string, string, string];
      const l = label.trim();
      if (/^(Item Class|アイテムクラス)$/i.test(l)) { gameHead = true; kindWords.push(value.trim()); continue; }
      if (/^(Rarity|レアリティ)$/i.test(l)) { gameHead = true; out.rarity = RARITY[value.trim().toLowerCase()] ?? RARITY[value.trim()] ?? null; continue; }
      if (/^(Item Level|アイテムレベル)$/i.test(l)) { out.itemLevel = Number(/\d+/.exec(value)?.[0] ?? NaN) || null; inBody = true; continue; }
      if (/^(Quality|品質)/i.test(l)) {
        const q = /\+?(\d+)%/.exec(value);
        if (q) { out.quality = { value: Number(q[1]), tag: catalystTagFromLabel(l), label: l }; continue; }
      }
      if (/^(Grants Skill|スキルを付与)$/i.test(l)) { if (grantAt < 0) grantAt = body.length; out.grants.push(value.replace(/^Level \d+\s+/i, "").trim()); continue; }
      if (/^(Sockets|ソケット)$/i.test(l)) { out.sockets.count = value.trim().split(/\s+/).filter(Boolean).length; continue; }
      if (/^(Requires|Requirements|必要)/i.test(l) || /^(Note)$/i.test(l)) continue;
      out.properties.push(line);
      continue;
    }
    if (!out.base) {
      // マジックはベースを接辞で挟んだ 1 行
      const b = baseOfLine(line) ?? (out.rarity === "magic" ? baseInText(line) : null);
      if (b) { out.base = b; continue; }
      if (!inBody) { names.push(line); continue; }
    }
    const { text: t, kind, noted: n } = noteOfLine(stripRangeHint(line));
    if (n) noted = true;
    const hit = matchModLine(t);
    // ベースの後・属性の前の型に当たらない行は種類の名前 (「指輪」「Ring」)
    if (!inBody && !hit && !kind) { kindWords.push(t); continue; }
    inBody = true;
    // トレードの日本語の合計の行 (「最大マナ合計 +160」、見本 t3 10-25) は MOD ではない
    if (/合計\s*[+-]?\d/.test(t)) { out.skipped.push(skip(line, "pseudoTotal")); continue; }
    body.push({ line, text: t, note: kind, template: hit?.template ?? null, values: hit?.values ?? [], ...(group ?? {}), ...(tier ?? {}) });
  }

  if (!out.base) {
    // レアリティの行が無いマジック (トレードのコピー)
    for (const n of names) { const b = baseInText(n); if (b) { out.base = b; out.rarity ??= "magic"; break; } }
  }
  if (out.rarity === "magic") names.length = 0;
  out.source = advanced ? "game-advanced" : noted ? "ninja" : tradeMarks && !gameHead ? "trade" : separators || gameHead ? "game" : "unknown";
  out.name = names.length ? names[names.length - 1]! : null;
  if (!out.rarity && out.name) out.rarity = "rare";

  // フラスコ・チャームはエンジンに無い (オーナー 10-20 決定)。種類の名前の行・ベース名で見分け、行は全部「未対応」で返す
  // ベースが引けなかった時だけ名前の行も見る (レアの名前に「Charm」が付くことがあるため)
  if ([...kindWords, ...(out.base ? [out.base.en] : names)].some((w) => FLASK_CHARM.test(w))) {
    out.base = null;
    out.skipped.push(...body.map((b) => skip(b.line, "flaskCharmUnsupported")));
    return out;
  }
  if (!out.base) {
    out.skipped.push(...body.map((b) => skip(b.line, "noBase")));
    return out;
  }
  out.cls = htcBaseInfo()[out.base.en]?.cls ?? classOfBase(data, out.base.en)?.id ?? null;
  out.count.limit = sideLimits(data, out.base.en);
  const explicit = splitImplicits(data, out, body, grantAt);
  readRuneSockets(data, out); // ルーンの行から差していた物の名前と、その込みの枠 (S-08e、セールの凱旋 = サフィ +1)
  readMods(data, out, explicit);
  addPoolRunes(data, out); // ルーンの池の MOD を読んだら、そのルーンも差していた物に (start D3)
  for (const u of unrevealed) {
    out.mods.push({ text: u.line, modId: null, source: "desecrated", side: u.side, sideFrom: "paste", tier: null, values: [], shownValues: [], boosts: [], fractured: false, desecrated: true, crafted: false, unrevealed: true });
  }
  for (const m of out.mods) if (m.side) out.count[m.side]++;
  return out;
}

/** 暗黙側の行を out.implicits に移し、残り (明示の MOD の候補) を返す */
function splitImplicits(data: PatchData, out: ItemTextResult, body: Body[], grantAt = -1): Body[] {
  const implicit = (b: Body, from: ItemTextImplicit["from"]): void => {
    out.implicits.push({ text: b.text, from, template: b.template, values: b.values, ...(from === "corruption" ? { corruption: corruptionOf(out, b) } : {}) });
    if (from === "rune") out.sockets.runes.push(b.text);
  };
  // 注油 (Allocates <ノータブル>) はどの形でもエンチャント (アミュレットの注油、mods/anoint.ts の一覧と同じ名前の時だけ)
  body = body.filter((b) => { if (!anointOfLine(b.text)) return true; implicit(b, "enchant"); return false; });
  const rest: Body[] = [];
  const marked = body.some((b) => b.note || b.group || b.side);
  // トレードのサイトの段の表記がある時は、表記の無い行は暗黙側 (サイトは明示の MOD にだけ P・S を付ける)
  const tiered = body.some((b) => b.tradeTier !== undefined);
  if (marked) {
    // 注記・見出しがあれば推し量らない
    for (const b of body) {
      const g = b.group ?? (b.note === "implicit" ? "implicit" : b.note === "rune" ? "rune" : b.note === "enchant" ? "enchant" : tiered && b.tradeTier === undefined && !b.note ? "implicit" : null);
      if (g) implicit(b, g === "implicit" ? "base" : g);
      else rest.push(b);
    }
    return rest;
  }
  // 印が無い: ベースの暗黙 1 つにつき 1 行 (同じ文の明示の MOD を巻き込まない)。最後に当たった暗黙より前の行も暗黙側 (ルーン・エンチャント・コラプトの暗黙)
  // 同じ名前の別物 (implicitVariants) は、貼り付けの行に一番多く当たる組を使う
  const info = htcBaseInfo()[out.base!.en];
  const sets = [info?.implicits ?? [], ...(info?.implicitVariants ?? [])];
  const hits = (set: ReadonlyArray<{ en: string; ja: string }>): number => set.filter((im) => body.some((b) => bare(b.text) === bare(im.en) || bare(b.text) === bare(im.ja))).length;
  const chosen = sets.reduce((best, set) => (hits(set) > hits(best) ? set : best), sets[0]!);
  const quota = new Map<string, number>();
  for (const im of chosen) {
    for (const k of new Set([bare(im.en), bare(im.ja)])) quota.set(k, (quota.get(k) ?? 0) + 1);
  }
  const isBase: boolean[] = body.map((b) => {
    const k = bare(b.text);
    const left = quota.get(k) ?? 0;
    if (left <= 0) return false;
    quota.set(k, left - 1);
    return true;
  });
  // 絆の行 (「絆 …」「Bonded: …」) はルーンの効果。印の無いトレードの日本語でも、最後の絆の行までがルーン側 (見本 t3 10-25: 絆の前の「スピリットが15%増加する」はルーン)
  const bond = (b: Body): boolean => /^(絆\s|Bonded:)/i.test(b.text);
  // 「スキルを付与」より前の行もルーン側 (絆の行はアイドルなどにしか付かない。poe2db のセプターではめる物 76 のうち 30 は絆が無い、10-25 オーナー「絶対絆ってつくっけ」)
  // 暗黙より前の行: 差したルーン・ソウルコアの効果 (ソケットの数だけ値が足される) と文が同じなら rune。
  // 残りはコラプトした物ならエンチャント (コラプトの結果は poe2db の Vaal Orb で Corrupted Enchantment)、それ以外は見分けられない (extra)
  const cls = classOfBase(data, out.base!.en);
  const cat = cls ? runeCategoryOf({ base: out.base!.en, cls }) : null;
  const effects = cat ? Object.values(RUNES).flatMap((r) => { const e = runeEffectFor(r, cat); return e ? [e] : []; }) : [];
  const runeTexts = new Set(effects.flatMap((e) => [bare(e.en), bare(e.ja)]));
  // 頭から続くルーンの行 (暗黙・絆・スキルを付与の行が無い防具などで、絆の無いルーンだけ差した形。10-25 作った文: 胴の「筋力 +9」が明示に混ざり本物の「筋力 +24」が読めなかった)。
  // 文がそのベースに差せるルーンの効果と同じで、値がその効果の値の和 (ソケットの数まで、同じ文の行は足して出る) の時だけ (数字も見るので、ルーンの無い明示の「筋力 +24」は巻き込まない)
  const numOf = (t: string): number | null => { const m = /\d+(?:\.\d+)?/.exec(t); return m ? Number(m[0]) : null; };
  const sums = (vals: readonly number[], n: number): Set<number> => {
    let cur = new Set<number>([0]);
    const all = new Set<number>();
    for (let k = 0; k < n; k++) { const next = new Set<number>(); for (const c of cur) for (const v of vals) { const x = Math.round((c + v) * 100) / 100; next.add(x); all.add(x); } cur = next; }
    return all;
  };
  const slots = Math.max(1, out.sockets.count ?? 2);
  const runeLike = (b: Body): boolean => {
    const k = bare(b.text), v = b.values[0];
    if (v === undefined || !runeTexts.has(k)) return false;
    const vals = [...new Set(effects.filter((e) => bare(e.en) === k || bare(e.ja) === k).map((e) => numOf(e.ja) ?? numOf(e.en)).filter((x): x is number => x !== null))];
    return sums(vals, slots).has(v);
  };
  // 頭の 1 行だけで決めると、ルーンの無い明示の「筋力 +24」もルーンの値の和 (12 × 2) に見えるので、同じ文の行が後ろにもある時だけ (ルーンと明示の同じ能力値は分かれて出る、見本 t6 の 15% と 47%)
  const laterSame = (i: number): boolean => body.slice(i + 1).some((x) => bare(x.text) === bare(body[i]!.text));
  let lead = 0;
  while (lead < body.length && (isBase[lead] || bond(body[lead]!) || (runeLike(body[lead]!) && laterSame(lead)))) lead++;
  const last = Math.max(isBase.lastIndexOf(true), body.map(bond).lastIndexOf(true), grantAt - 1, lead - 1);
  body.forEach((b, i) => {
    if (isBase[i]) implicit(b, "base");
    else if (i <= last && bond(b)) implicit(b, "rune");
    else if (i <= last && (i < grantAt || i < lead) && !isBase.slice(i + 1).some(Boolean)) implicit(b, "rune");
    else if (i < last) implicit(b, runeTexts.has(bare(b.text)) || body.slice(i + 1, last + 1).some(bond) ? "rune" : out.corrupted > 0 ? "corruption" : "extra");
    else rest.push(b);
  });
  return rest;
}

/**
 * 明示の MOD の候補を、計算機と同じ繋ぎ方 (targetsFor) でエンジンの MOD に直し、段は打つ処理の表示の式を割り戻して引く。
 * 表示 = floor(素 × (1 + (品質 + 反対側の「側の効果」) / 100))。品質が効くかはクラフト台の catalystBoosts (指輪・アミュレットは MOD のタグ、ジュエルは中身のタグ)。
 */
function readMods(data: PatchData, out: ItemTextResult, rows: Body[]): void {
  // MOD の id の頭 (置き場の名前)。out.cls は部位の名前で、手袋・靴などは置き場が能力値ごとに分かれ (Gloves → Gloves_str/…) 一致しない (10-26、手袋のクラフト MOD が読めなかった)
  const modCls = classOfBase(data, out.base!.en)?.id ?? out.cls;
  const lines: PastedLine[] = [];
  const used: Body[] = [];
  for (const b of rows) {
    if (!b.template) { out.skipped.push(skip(b.line, "unknownText")); continue; }
    lines.push({ kind: b.note ?? "explicit", text: b.text, template: b.template, values: b.values });
    used.push(b);
  }
  const item: PastedItem = {
    baseType: out.base!.en, baseText: out.base!.ja, itemLevel: out.itemLevel, quality: out.quality?.value ?? null,
    catalystTag: out.quality?.tag ?? null, lines, unmatched: [], grantedSkill: null, annotated: true, corrupted: out.corrupted > 0,
  };
  const t = targetsFor(data, item);
  const taken = new Set<number>();
  const picked: { b: Body; mod: Mod; fixed?: { index: number; fits: boolean } }[] = [], parts: Body[] = [];
  const pick = (b: Body, i: number, aldur: boolean): void => {
    taken.add(i);
    const target = t.targets[i]!;
    let mod: Mod | undefined = data.mods.get(target.modId);
    if (!mod) return;
    // Ctrl+Alt+C の見出しの側が正。違えば同じ文の反対側の MOD に付け替える
    if (b.side && mod.type !== b.side) {
      const cls = mod.id.split("/")[0];
      const twin = [...data.mods.values()].find((x) => x.id.split("/")[0] === cls && x.type === b.side && x.source === mod!.source && x.text === mod!.text);
      if (twin) mod = twin;
    }
    // アルダーで重ねた 1 行は値が合計なので、段は targetsFor の割り方のまま
    picked.push({ b, mod, ...(aldur ? { fixed: { index: target.minTierIndex ?? 0, fits: t.fits?.[i] ?? true } } : {}) });
  };
  for (const b of used) {
    const i = t.texts.findIndex((x, k) => !taken.has(k) && x === b.text);
    if (i >= 0) { pick(b, i, false); continue; }
    if (t.aldur && t.aldur.text === b.text) {
      t.texts.forEach((x, k) => { if (!taken.has(k) && x.endsWith("(アルダーで重ねる)")) pick(b, k, true); });
      continue;
    }
     // スイッチ pasteDropOnly の間は下で同じ部位のエンジンの MOD (E-18a の special) として読む (start D7)
    if (!t.skipped.includes(b.text)) { parts.push(b); continue; }
    // 置き場の索引に無い (液化した感情の MOD など、プールではなく別の表で付く物)。同じクラスのエンジンの MOD を文で引く
    const k = matchKey(b.template!);
    const any = modCls ? [...data.mods.values()].find((m) => m.id.startsWith(modCls + "/") && matchKey(m.text ?? "") === k) : undefined;
    if (any) picked.push({ b, mod: any });
    else if (out.corrupted > 0) {
      // コラプトした物: コラプトの表にあれば暗黙側 (コラプトの行)、無ければ不明
      const c = corruptionOf(out, b);
      if (c.status === "table") out.implicits.push({ text: b.text, from: "corruption", template: b.template, values: b.values, corruption: c });
      else out.skipped.push(skip(b.line, "corruptionUnknown"));
    } else out.skipped.push(skip(b.line, "notInPool"));
  }
  // 2 行以上で 1 つの MOD の「もう 1 行」は、その MOD に当たった行と束ねて値を全部使う (start D5、スイッチ pasteHybridPair)。束ねられなかった行は今までどおり 1 つに数えた行
  for (const p of picked) {
    const got = p.fixed ? null : pairLines(p.mod, p.b, parts, matchKey, hybridStatsOf(data));
    if (got) { const b2: Body = { ...got.body, paired: true }; used[used.indexOf(p.b)] = b2; p.b = b2; for (const b of got.used) parts.splice(parts.indexOf(b), 1); }
  }
  for (const b of parts) out.skipped.push(skip(b.line, "hybridPart"));

  const level = out.itemLevel ?? 100;
  // 聖別の品は ✦ 以外の MOD が 0.78〜1.22 倍 (E-35、段の上限を超える)。段は倍率の幅で引き、値は段の幅に収めて素とする (E-96)
  const spread = (b: Body): [number, number] => (out.flags.includes("Sanctified") && b.note !== "fractured" ? [SANCTIFY_MIN / 100, SANCTIFY_MAX / 100] : [1, 1]);
  const stub = { base: out.base!.en } as StageItem;
  const sideEffect = (side: string): number => picked
    .filter((p) => p.mod.type !== side && p.mod.id.endsWith(side === "prefix" ? "PrefixEffect" : "SuffixEffect"))
    .reduce((a, p) => a + (p.b.values[0] ?? 0), 0);
  /** その MOD に掛かっている上乗せ (品質の種類・反対側の効果、boosts.ts と同じ決まり) */
  const boostsFor = (m: Mod, b: Body): ItemTextBoost[] => {
    const side = m.type === "prefix" || m.type === "suffix" ? m.type : (b.side ?? null);
    const out2: ItemTextBoost[] = [];
    if (out.quality && out.quality.tag && catalystBoosts(stub, { modId: m.id, tags: m.tags }, out.quality.tag, data)) out2.push({ kind: "quality", pct: out.quality.value });
    const se = side ? sideEffect(side) : 0;
    if (se > 0) out2.push({ kind: "sideEffect", pct: se });
    // ルーンの「明示 ○○ MOD の強さが N% 増加」(stage-core の magnitudePct と同じ決まり: その種類のタグを持つ明示 MOD に、自分自身には掛けない)
    const mg = picked.filter((p) => p.mod !== m).reduce((a, p) => {
      // 段に能力値の無い MOD (合金) もクライアントの表から種類を引く (エンジンの口 magnitudeTagOfMod、E-15a)
      const tag = magnitudeTagOfMod(p.mod);
      return tag && (m.tags ?? []).includes(tag) ? a + (p.b.values[0] ?? 0) : a;
    }, 0);
    if (mg > 0) out2.push({ kind: "magnitude", pct: mg });
    return out2;
  };
  const pctOf = (bs: readonly ItemTextBoost[]): number => bs.reduce((a, x) => a + x.pct, 0);
  // 「30% 減少する」(reduced) は文では正の数、MOD の段の値は負 (-30)。段の値が全部 0 以下なら文の数を負にして比べる (2026-10-24 タリスマンの要求能力値が段に収まらなかった)
  const signed = (m: Mod, vs: readonly number[]): number[] => (m.tiers.length && m.tiers.every((t) => t.ranges.length > 0 && t.ranges.every(([, hi]) => hi <= 0)) ? vs.map((v) => (v > 0 ? -v : v)) : [...vs]);
  const tierWith = (m: Mod, b: Body): { index: number; fits: boolean } =>
    // エッセンスの段はエッセンスの強さで決まり、アイテムレベルの縛りは無い (パーフェクトのエッセンスの段も同じ)
    tierOf(m, signed(m, b.values), pctOf(boostsFor(m, b)), /essence/.test(String(m.source)) ? Infinity : level, spread(b));
  // 明示の行を池の MOD の組み合わせで説明する (ハイブリッド・同じ能力値の和、item-text-solve.ts)。値の数と能力値の数が合わない行・アルダーの行はそのまま
  type Entry = { b: Body; mod: Mod; fixed?: { index: number; fits: boolean }; solved?: { index: number; values: number[]; shown: number[]; summed: boolean; range?: Array<[number, number]>; guess?: boolean }; at: number };
  // 能力値 (段の stats)。エッセンスの MOD は stats を持たないので、同じクラスの同じ文の MOD から借りる
  const ownStats = (m: Mod): readonly string[] => (m.tiers[0] as { stats?: string[] } | undefined)?.stats ?? [];
  const byText = new Map<string, readonly string[]>();
  for (const m of data.mods.values()) if (modCls && m.id.startsWith(modCls + "/") && m.text && ownStats(m).length && !byText.has(m.text)) byText.set(m.text, ownStats(m));
  // 2 行で 1 つのエッセンス / 合金 (ハイブリッド) は値のある行ごとに能力値を借りる (item-text-hybrid)
  const hybridStats = hybridStatsOf(data);
  const statsOf = (m: Mod): readonly string[] => (ownStats(m).length ? ownStats(m) : (m.text && byText.get(m.text)) || hybridStats(m));
  const lineStats = (p: { b: Body; mod: Mod }): readonly string[] => lineStatsOf(p.mod, p.b.template, p.b.values, statsOf(p.mod));
  const free =picked.filter((p) => !p.fixed && lineStats(p).length > 0 && lineStats(p).length === p.b.values.length);
  const rest: Entry[] = picked.filter((p) => !free.includes(p)).map((p) => ({ ...p, at: used.indexOf(p.b) }));
  const cls = classOfBase(data, out.base!.en);
  const poolIds = new Set([cls?.pools.normal, cls?.pools.essence, cls?.pools.desecrated, cls?.pools.otherworldly].flatMap((p) => (p ? [...p.prefixes, ...p.suffixes] : [])));
  for (const p of free) poolIds.add(p.mod.id);
  // エッセンス・合金・冒涜の MOD は置き場の池に無い物もある (クラスの表で付く、見本 n1 の火耐性 34% (crafted))。同じクラスの普通でない MOD も足す
  for (const m of data.mods.values()) if (modCls && m.id.startsWith(modCls + "/") && String(m.source ?? "normal") !== "normal") poolIds.add(m.id);
  const pool = [...[...poolIds].map((id) => data.mods.get(id)).filter((m): m is Mod => !!m && !/\/Rune_/.test(m.id)), ...runePoolMods(data, out.base!.en)].filter((m) => m.type === "prefix" || m.type === "suffix").map(withFixedLines);
  const linePct = (i: number, m: Mod): number => pctOf(boostsFor(m, free[i]!.b));
  const solveIn: SolveLine[] = free.map((p) => ({ stats: lineStats(p), values: p.b.values, note: p.b.note, own: p.mod, ...(p.b.side ? { side: p.b.side } : {}), ...(p.b.tradeTier !== undefined ? { tradeTier: p.b.tradeTier } : {}) }));
  const sols = free.length ? solveLines({
    lines: solveIn,
    pool, fixed: rest.map((p) => p.mod), limit: out.count.limit,
    levelOf: (m) => (/essence/.test(String(m.source)) ? Infinity : level), pctOf: linePct, statsOf, spreadOf: (i) => spread(free[i]!.b),
  }) : [];
  const absorb = (list: Entry[], skipped: ItemTextSkip[]): void => { for (const x of absorbFixed(list)) skipped.push(skip(x.b.line, "hybridPart")); };
  /** 割り当て 1 通り → 出す行の並び (2 行にまたがる MOD は「a / b」の 1 つ、和の行は MOD ごとに値を割る) と、MOD に数えなかった行 */
  const entriesOf = (sol: Solution): { list: Entry[]; skipped: ItemTextSkip[] } => {
    const list: Entry[] = [...rest], skipped: ItemTextSkip[] = [];
    const per = free.map(() => 0);
    for (const pk of sol.picks) for (const i of new Set(pk.lines)) per[i]!++;
    const split = splitSums(sol, solveIn, linePct, per, statsOf);
    for (const [n, pk] of sol.picks.entries()) {
      const ls = [...new Set(pk.lines)], main = free[pk.lines[0]!]!.b;
      const vals = statsOf(pk.mod).map((s, j) => { const l = free[pk.lines[j]!]!.b; return l.values[solveIn[pk.lines[j]!]!.stats.indexOf(s)] ?? 0; });
      const b: Body = ls.length > 1 ? { ...main, text: ls.map((i) => free[i]!.b.text).join(" / "), values: vals } : { ...main, values: vals };
      const summed = pk.lines.some((i) => per[i]! > 1);
      const one = (j: number): number => unboost(signed(pk.mod, [vals[j]!]), linePct(pk.lines[j]!, pk.mod))[0]!;
      const raw = statsOf(pk.mod).map((_, j) => split.get(`${n}:${j}`)?.v ?? one(j));
      // 和の行の分け方は仮: その MOD が取りうる幅 (ほかの MOD の段の幅を引いた残りと自分の段の幅の重なり)。和でない値は [v, v]
      const range = summed ? statsOf(pk.mod).map((_, j): [number, number] => { const x = split.get(`${n}:${j}`); return x ? [x.lo, x.hi] : [one(j), one(j)]; }) : undefined;
      const shown = summed ? raw.map((v, j) => Math.trunc(v * (1 + linePct(pk.lines[j]!, pk.mod) / 100))).map(Math.abs) : [...vals];
      list.push(fromVirtual({ b, mod: pk.mod, solved: { index: pk.tier, values: raw, shown, summed, ...(range ? { range } : {}), ...(summed && sol.tentative ? { guess: true } : {}) }, at: used.indexOf(main) }));
    }
    absorb(list, skipped);
    const primary = new Set(sol.picks.map((pk) => pk.lines[0]!));
    free.forEach((p, i) => { if (per[i]! > 0 && !primary.has(i)) skipped.push(skip(p.b.line, "hybridPart")); });
    // どの組み合わせでも説明できない行: コラプトした物は今までどおり段に収まらないの印 (コラプトで値が変わったかは推し量らない)、ほかは読めなかった行
    for (const i of sol.unexplained) {
      // 束ねた行の値が 1 つの段に収まらない時は、値ごとに入る段の低い方で読んで通す (start D5)
      const f = free[i]!, low = f.b.paired ? lowTierOf(f.mod, signed(f.mod, f.b.values), linePct(i, f.mod), level) : null;
      if (low !== null) list.push({ ...f, fixed: { index: low, fits: true }, at: used.indexOf(f.b) });
      else if (out.corrupted > 0) list.push({ ...free[i]!, at: used.indexOf(free[i]!.b) });
      else skipped.push(skip(free[i]!.b.line, "unexplained"));
    }
    return { list: list.sort((a, c) => a.at - c.at), skipped };
  };
  const emit = (list: readonly Entry[], into: ItemTextMod[]): void => { for (const pk of list) emitOne(pk, into); };
  if (!sols.length) { const list: Entry[] = picked.map((p) => ({ ...p, at: used.indexOf(p.b) })); absorb(list, out.skipped); emit(list, out.mods); }
  else {
    const first = entriesOf(sols[0]!);
    emit(first.list, out.mods);
    out.skipped.push(...first.skipped);
    // ほかの読み方の候補は、読めない行・枠に入らない読めない行・和の行・和に足した MOD の数が一番目と同じで、行の組み方 (どの行どうしが 1 つの MOD か) が違う物だけ。
    // 出どころだけの違い (印の無いコピーの普通の MOD ⇄ エッセンスの MOD) は候補にしない (印が無ければ見分けられず、組み合わせで増える)
    const groups = (s: Solution): string => s.picks.map((p) => [...new Set(p.lines)].sort().join("+")).sort().join(",");
    const same = sols.filter((s, k) => k === 0 || (s.score[0] === sols[0]!.score[0] && s.score[1] === sols[0]!.score[1] && s.score[2] === sols[0]!.score[2] && s.score[3] === sols[0]!.score[3] && groups(s) !== groups(sols[0]!)));
    // 出す形 (MOD・段・値) が同じ読み方は 1 つに (コラプトした物は説明できない行を今までどおり出すので、割り当てが違っても同じ形になる)
    const shape = (ms: readonly ItemTextMod[]): string => ms.map((m) => `${m.modId}@${m.tier?.index}:${m.values.join(",")}`).join("|");
    const readings = [{ mods: [...out.mods], skipped: [...first.skipped] }];
    for (const s of same.slice(1)) {
      const e = entriesOf(s), mods: ItemTextMod[] = [];
      emit(e.list, mods);
      if (!readings.some((r) => shape(r.mods) === shape(mods))) readings.push({ mods, skipped: e.skipped });
    }
    if (readings.length > 1) out.readings = readings;
  }
  /** 聖別の行の素の値は倍率が分からないので段の幅に収める */
  function inTier(m: Mod, t: number, b: Body, vs: number[]): number[] {
    const rs = spread(b)[0] !== 1 ? tierDisplayRanges(m.tiers[t]!) : [];
    return vs.map((v, k) => (rs[k] ? Math.min(Math.max(v, Number(rs[k]![0])), Number(rs[k]![1])) : v));
  }
  function emitOne(pk: Entry, into: ItemTextMod[]): void {
    const { b } = pk;
    const fixed = pk.fixed ?? (pk.solved ? { index: pk.solved.index, fits: true } : undefined);
    let mod = pk.mod;
    let t = fixed ?? tierWith(mod, b);
    // トレードの段 0 はエッセンス・完全エッセンス・合金の MOD (見本 t1・t2): 値の幅で普通の MOD に読まず、同じクラスの同じ文のエッセンスの MOD を先に (収まる物から)。
    // 冒涜専用の MOD も候補に並べる (オーナー 10-24「冒涜専用も 0 かな多分」、見本はまだ無いので決め打ちしない。両方収まればエッセンスが先)
    const zeroSrc = (src: unknown): number => (/essence/.test(String(src)) ? 2 : src === "desecrated" ? 1 : 0);
    if (!fixed && b.tradeTier === 0 && !zeroSrc(mod.source)) {
      const cls = mod.id.split("/")[0], text = mod.text;
      const ess = [...data.mods.values()].filter((x) => x.id.split("/")[0] === cls && x.text === text && zeroSrc(x.source) > 0 && (!b.side || x.type === b.side))
        .map((x) => ({ x, tx: tierWith(x, b) })).sort((p, q) => Number(q.tx.fits) - Number(p.tx.fits) || zeroSrc(q.x.source) - zeroSrc(p.x.source));
      if (ess[0]) { mod = ess[0].x; t = ess[0].tx; }
    }
    // ルーンの特殊 MOD (id に Rune_) は明示の MOD の行に当てない ((rune) の印の行だけ。2026-10-24 ブラック 9 代目: 胴の「+15% to Fire and Chaos Resistances」が Rune_soul に当たっていた)。
    // 同じクラスの同じ文の一般 → エッセンス系 → 冒涜専用の順で、値が段に収まる物を先に
    if (!fixed && /\/Rune_/.test(mod.id) && b.note !== "rune") {
      const cls = mod.id.split("/")[0], text = mod.text;
      const rank = (src: unknown): number => (src === "normal" ? 3 : /essence/.test(String(src)) ? 2 : src === "desecrated" ? 1 : 0);
      const alt = [...data.mods.values()].filter((x) => x.id.split("/")[0] === cls && x.text === text && !/\/Rune_/.test(x.id) && (!b.side || x.type === b.side))
        .map((x) => ({ x, tx: tierWith(x, b) })).sort((p, q) => Number(q.tx.fits) - Number(p.tx.fits) || rank(q.x.source) - rank(p.x.source));
      if (alt[0]) { mod = alt[0].x; t = alt[0].tx; }
    }
    // 値が段に収まらない時は、同じクラスの同じ文の別の MOD (エッセンス・冒涜・反対側) を見る。印が (crafted) ならエッセンス、(desecrated) なら冒涜を先に
    if (!fixed && !t.fits) {
      const cls = mod.id.split("/")[0];
      const want = b.note === "crafted" ? /essence/ : b.note === "desecrated" ? /desecrated/ : /^$/;
      const twins = [...data.mods.values()].filter((x) => x.id !== mod.id && x.id.split("/")[0] === cls && x.text === mod.text)
        .sort((x, y) => Number(want.test(String(y.source))) - Number(want.test(String(x.source))));
      for (const x of twins) { const tx = tierWith(x, b); if (tx.fits) { mod = x; t = tx; break; } }
    }
    const side = mod.type === "prefix" || mod.type === "suffix" ? mod.type : (b.side ?? null);
    const { index, fits } = t;
    const boosts = pk.fixed ? [] : boostsFor(mod, b);
    into.push({
      text: b.text, modId: mod.id, source: String(mod.source ?? "normal"), side, sideFrom: b.side ? "paste" : "engine",
      tier: { index, of: mod.tiers.length, label: `T${mod.tiers.length - index}`, name: String(mod.tiers[index]?.name ?? ""), fits },
      values: inTier(mod, index, b, pk.solved?.values ?? unboost(signed(mod, b.values), pctOf(boosts))), shownValues: pk.solved?.shown ?? [...b.values], boosts,
      ...(pk.solved?.summed ? { summed: true as const } : {}),
      ...(pk.solved?.range ? { valueRange: pk.solved.range } : {}),
      ...(pk.solved?.guess ? { guess: true as const } : {}),
      fractured: b.note === "fractured", desecrated: b.note === "desecrated" || mod.source === "desecrated", crafted: b.note === "crafted",
      unrevealed: false,
      ...(out.corrupted > 0 && !fits ? { corruption: { status: "unknown" as const } } : {}),
      ...(b.tierName ? { pasteTierName: b.tierName } : {}),
      ...(b.tradeTier !== undefined ? { pasteTier: b.tradeTier } : {}),
    });
  }
}

/** 1 行をそのクラスのコラプトの表 (エンジン部の mods/corruption.ts、poe2db) と照らす。無ければ unknown */
function corruptionOf(out: ItemTextResult, b: Body): ItemTextCorruption {
  const hit = out.cls ? matchCorruption(out.cls, b.text, b.template, b.values) : null;
  if (!hit) return { status: "unknown" };
  return { status: "table", kind: hit.row.kind, id: hit.row.id, range: hit.row.ranges, fits: hit.fits };
}

