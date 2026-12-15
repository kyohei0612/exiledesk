/**
 * mod-words.ts — MOD 一覧の文の言葉に印 ([Tag|表示]) を付ける (U-12u、スイッチ modWords。オーナー 12-15「破線でカーソルで詳細db仕様で」「スキルとかはスキル表示して」)。
 * 一覧の文は訳の表で引くので印が無い。言葉の表 mod-terms.json (クライアントの印付きの MOD の文から作った「表示の言葉 → 説明の Tag」。
 * 文に出た時に印が付いている割合が半分以上の言葉だけ。台本は共有メモの modhover1215-build-mod-terms.mjs → scripts/ の案) で当てて、
 * 長い言葉が先・英語は語の境目だけ。印を付けた文は RichText が破線とカーソルの説明にする。
 * 「スキルを付与: 〇〇」(Grants Skill: 〇〇) の行はスキル名を分けて返す (ModSkillName がスキルの札を開く)。
 */
import terms from "./mod-terms.json";
import grants from "../../../i18n/skill-grants.json";
import { lang, type Lang } from "../../../i18n/lang";
import { flag } from "../../../web/release-flags";

const TERMS = terms as { ja: Record<string, string>; en: Record<string, string> };
const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const res: Partial<Record<Lang, RegExp>> = {};
function reOf(l: Lang): RegExp {
  if (res[l]) return res[l]!;
  const alt = Object.keys(TERMS[l]).sort((a, b) => b.length - a.length).map(esc).join("|");
  res[l] = l === "en" ? new RegExp(`(?<![A-Za-z])(?:${alt})(?![A-Za-z])`, "g") : new RegExp(alt, "g");
  return res[l]!;
}

/**
 * 文の中のスキル名 (スイッチ skillWords、skillwordsui1216。オーナー 12-16「○○をトリガーするやらスキル名の表記なの洗って」)。
 * 表はジン部長の skill-grants.json の words (文に出た形 → 札の鍵)。印は [gem:鍵|名前] = RichText がスキルの札を開く。
 * 英語は語の境目、日本語はカタカナの続きの中では当てない (「スキル」の前は切れ目)。
 */
const WORDS = (grants as unknown as { words?: { en: Record<string, string>; ja: Record<string, string> } }).words;
const sres: Partial<Record<Lang, RegExp | null>> = {};
function skillReOf(l: Lang): RegExp | null {
  if (sres[l] !== undefined) return sres[l]!;
  const names = Object.keys(WORDS?.[l] ?? {}).sort((a, b) => b.length - a.length).map(esc);
  sres[l] = !names.length ? null
    : l === "en" ? new RegExp(`(?<![A-Za-z'-])(?:${names.join("|")})(?![A-Za-z'-])`, "g")
    : new RegExp(`(?<![\\u30A0-\\u30FF])(?:${names.join("|")})(?!(?!スキル)[\\u30A0-\\u30FF])`, "g");
  return sres[l]!;
}
const SKILL_ON = flag("skillWords");

/** 文 (印なし) の言葉に印を付ける。スキル名が先 ([gem:鍵|名前]、スイッチ skillWords)、残りにキーワード。印の [ ] | を含む文はそのまま (二重に付けない) */
export function markTerms(text: string, l: Lang = lang.value): string {
  if (!text || /[[\]|]/.test(text)) return text;
  const dict = TERMS[l];
  const words = (s: string): string => s.replace(reOf(l), (w) => `[${dict[w]}|${w}]`);
  const sre = SKILL_ON ? skillReOf(l) : null;
  if (!sre) return words(text);
  let out = "", last = 0;
  for (const m of text.matchAll(sre)) {
    out += words(text.slice(last, m.index)) + `[gem:${WORDS![l][m[0]]}|${m[0]}]`;
    last = m.index! + m[0].length;
  }
  return out + words(text.slice(last));
}

/** 「スキルを付与: 〇〇」/「Grants Skill: 〇〇」の行 → 前の文と、その後ろ (「レベル18 ハートオブアイス」のレベル込み。ゲームの文の形。ブラッド MOD など) */
export function grantedSkillLine(text: string): { head: string; name: string } | null {
  const m = /^((?:スキルを付与|Grants Skill)\s*[:：]\s*)(.+)$/.exec(text.trim());
  return m ? { head: m[1]!, name: m[2]!.trim() } : null;
}

type Grant = { key: string; ja: string; art: string };
const GRANTS = grants as unknown as { en: Record<string, Grant>; ja: Record<string, string>; miss?: string[] };
/** 名前 (頭の「レベル18」「Level 20」は外す) → スキル (ジン部長の skill-grants.json。key = gemHoverOf の英語名、art = 絵)。札の無い名前 (miss)・表に無い名前は null */
export function skillOfGrant(name: string): Grant | null {
  const n = name.replace(/^(?:レベル\s*\S+\s+|Level \S+ )/, "").trim();
  const en = GRANTS.en[n] ? n : GRANTS.ja[n];
  if (!en || GRANTS.miss?.includes(en)) return null;
  return GRANTS.en[en] ?? null;
}
