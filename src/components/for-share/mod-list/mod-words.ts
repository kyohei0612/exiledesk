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

const TERMS = terms as { ja: Record<string, string>; en: Record<string, string> };
const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const res: Partial<Record<Lang, RegExp>> = {};
function reOf(l: Lang): RegExp {
  if (res[l]) return res[l]!;
  const alt = Object.keys(TERMS[l]).sort((a, b) => b.length - a.length).map(esc).join("|");
  res[l] = l === "en" ? new RegExp(`(?<![A-Za-z])(?:${alt})(?![A-Za-z])`, "g") : new RegExp(alt, "g");
  return res[l]!;
}

/** 文 (印なし) の言葉に印を付ける。印の [ ] | を含む文はそのまま (二重に付けない) */
export function markTerms(text: string, l: Lang = lang.value): string {
  if (!text || /[[\]|]/.test(text)) return text;
  const dict = TERMS[l];
  return text.replace(reOf(l), (w) => `[${dict[w]}|${w}]`);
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
