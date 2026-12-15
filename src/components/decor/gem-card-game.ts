/**
 * gem-card-game.ts — スキルの札をゲームの札の形で出すための下ごしらえ (スイッチ gemCardGame、skillcard1216。shared-ui U-12u)。
 * オーナー 12-16「その破線のスキル、ゲーム仕様にしてくれ他と同じく」→「札の形をゲームに」。
 * ゲームの札は今のレベルの切り替えではなく、値を幅で出す (「レベル: (1—20)」「アタックダメージ: 基本の(110—343)%」「装備条件: レベル (1—90)」)。
 * 幅は一番低いレベルと 20 (無ければ 20 以下の一番上。21 = 穢れの上は入れない) の 2 つから作る。
 */
import type { GemLevelInfo, GemLevelStats } from "../../i18n/gem-hover";

type Val = number | string;
/** 札に出す 1 レベル分 (数は幅の字になる事がある)。GemLevelBlock が受ける形 */
export type ShownStats = Omit<GemLevelStats, "mult" | "cd" | "cast" | "atk" | "as" | "dmg" | "crit"> & {
  mult?: Val; cd?: Val; cast?: Val; atk?: Val; as?: Val; dmg?: Val; crit?: Val;
};

/** 幅の字 (ゲームの「(1—20)」の形)。同じなら 1 つ */
export function span(a: string, b: string): string {
  return a === b ? b : `(${a}—${b})`;
}
function num(a: number | undefined, b: number | undefined, fmt: (v: number) => string = String): string | undefined {
  if (a == null && b == null) return undefined;
  if (a == null || b == null) return fmt((a ?? b)!);
  return span(fmt(a), fmt(b));
}
/** 文の中の数を幅に (数の外の字が同じ時だけ。違えば上のレベルの文) */
export function mergeText(a: string | undefined, b: string | undefined): string | undefined {
  if (a == null || b == null) return b ?? a;
  if (a === b) return b;
  const pa = a.split(/(\d+(?:\.\d+)?)/), pb = b.split(/(\d+(?:\.\d+)?)/);
  if (pa.length !== pb.length || pa.some((p, i) => i % 2 === 0 && p !== pb[i])) return b;
  return pb.map((p, i) => (i % 2 ? span(pa[i]!, p) : p)).join("");
}
function mergeList(a: string[] | undefined, b: string[] | undefined): string[] | undefined {
  if (!a || !b || a.length !== b.length) return b ?? a;
  return b.map((t, i) => mergeText(a[i], t)!);
}
/** 秒はゲームの札と同じく小数 2 桁 (「5.00秒」) */
const s2 = (v: number): string => v.toFixed(2);

/** 2 つのレベルを 1 つの札の値に */
export function mergeStats(a: GemLevelStats, b: GemLevelStats): ShownStats {
  return {
    cost: mergeText(a.cost, b.cost),
    res: mergeText(a.res, b.res),
    mult: num(a.mult, b.mult),
    cd: num(a.cd, b.cd, s2),
    uses: b.uses ?? a.uses,
    cast: num(a.cast, b.cast, s2),
    atk: num(a.atk, b.atk, s2),
    as: num(a.as, b.as),
    dmg: num(a.dmg, b.dmg),
    crit: num(a.crit, b.crit),
    tb: mergeList(a.tb, b.tb),
    stats: mergeList(a.stats, b.stats),
  };
}

/** 幅の両端 (一番低いレベルと、20 か 20 以下の一番上) */
export function ends(at: GemLevelInfo[] | undefined): { lo: GemLevelInfo; hi: GemLevelInfo } | null {
  if (!at?.length) return null;
  const upTo20 = at.filter((l) => l.g <= 20);
  return { lo: at[0]!, hi: upTo20[upTo20.length - 1] ?? at[at.length - 1]! };
}

/**
 * ジェムのタグ → キーワードの札の Tag (破線にして説明の札を開く)。英語のタグはほぼそのまま、違う物だけ下の表。
 * 日本語のタグは英語のタグへ (gem-hover-ja と -en の同じジェムのタグを並べて作った表、12-16)。表に無いタグは字だけ。
 */
const EN_KEY: Record<string, string> = { AoE: "AoESkill", Duration: "DurationSkill", Chaining: "Chain" };
const NO_KEY = new Set(["Repeatable", "Staged", "Fragment", "Undead", "Bone", "Support", "Blocking", "Lineage"]);
const JA_EN: Record<string, string> = {
  スペル: "Spell", 投射物: "Projectile", 雷: "Lightning", 連鎖: "Chaining", バフ: "Buff", 永続: "Persistent", 維持: "Sustained",
  冷気: "Cold", ウォークライ: "Warcry", シェープシフト: "Shapeshift", ウェアウルフ: "Werewolf", 範囲効果: "AoE", 持続時間: "Duration",
  ノヴァ: "Nova", アタック: "Attack", 近接: "Melee", スラム: "Slam", トーテム: "Totem", 弾薬: "Ammunition", 物理: "Physical",
  ストライク: "Strike", ハザード: "Hazard", ペイオフ: "Payoff", ストーム: "Storm", トリガー: "Trigger", ミニオン: "Minion",
  コンパニオン: "Companion", 火: "Fire", メタ: "Meta", 条件: "Conditional", 混沌: "Chaos", チャネリング: "Channelling", マージ: "Merging",
  オーラ: "Aura", コマンド: "Command", プラント: "Plant", 呪い: "Curse", ワイバーン: "Wyvern", ウィンド: "Wind", クマ: "Bear",
  バナー: "Banner", グレネード: "Grenade", トラベル: "Travel", パック: "Pack", 起爆: "Detonator", インボケーション: "Invocation",
  オーブ: "Orb", レムナント: "Remnant", 呪印: "Mark", ヘラルド: "Herald", 剣: "Sword", リンク: "Link", トラップ: "Trap",
};
/** タグを印付きの字に ([Tag|表示]。キーワードの無いタグは字だけ) */
export function markTag(t: string): string {
  const en = JA_EN[t] ?? t;
  if (NO_KEY.has(en) || !/^[A-Z][A-Za-z]+$/.test(en)) return t;
  return `[${EN_KEY[en] ?? en}|${t}]`;
}
