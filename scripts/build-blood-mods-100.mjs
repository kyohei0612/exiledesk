#!/usr/bin/env node
/**
 * build-blood-mods-100.mjs — 血の小瓶 (ブラッドマーク) のリフォージで付く専用の MOD の表を poe2db の部位の頁から作る (E-43、ジン部長 12-14)
 *
 * オーナー 12-14「表に替える」(poe2db us 12-14 に出た部位ごとの bloodmark の段 185、紙 docs/org/emulator/notes/2026-12-14-poe2db-diff-auto.md の 1・3)。
 * 前の仮ブラッド MOD 10 個 (marks-100.json の bloodMods) をやめ、この表 (src/services/craft-stage/blood-mods-100.json) に替える。
 * 形・値・置き場の正は poe2db (us)。日本語の文だけクライアント 1.0.0.1 (mods100 の mods.ja.json、段の名前・レベル・系統・文の形で当てた行)。
 * 重みは poe2db もクライアントも全部 1 (未公開) なので、表の中は同じ重み WEIGHT の仮置き (blood-mods.ts の決め)。
 * トラップの頁 (Traps) は取り込まない: 12-14 に両手武器の形の MOD が重み 1 で 120 段増えていて poe2db の表示の誤りの見立て
 * (猫ごたつさん 12-12「トラップの MOD は DB 側が間違っているので参照しないで」)。その頁の bloodmark 2 段のうち 1 つはクォータースタッフの MOD (クライアントの札 warstaff)、
 * もう 1 つ (ImpaleSurpassingChanceExtraction) はクライアント 1.0.0.1 に無い。
 *
 *   node scripts/build-blood-mods-100.mjs [--cache data-cache/poe2db-pages-us-2026-12-14] [--out src/services/craft-stage/blood-mods-100.json] [--dry]
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { argOf, famKey, modsView } from "./_poe2db-common.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const CACHE_ARG = argOf("cache", "data-cache/poe2db-pages-us-2026-12-14");
const CACHE = resolve(ROOT, CACHE_ARG);
const OUT = resolve(ROOT, argOf("out", "src/services/craft-stage/blood-mods-100.json"));
const DM = process.env.DM ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11";
const J = (p) => JSON.parse(readFileSync(p, "utf8"));
/** 取り込まない頁 (上の説明) */
const SKIP_PAGES = new Set(["Traps"]);

// 文の扱いは build-db-100.mjs と同じ (値の塊を # に・日本語の雛形)
const plain = (s) => String(s).replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/[ \t]+/g, " ").trim();
// poe2db の頁は 12-22 から印の引用符が " (前は ')。どちらも読む (12-24 ジン部長、G-48 の印 = オーナー 12-24「進めて」)
const dash = (str) => String(str).replace(/<span class=["']ndash["']>—<\/span>/g, "—");
function valuesOf(str) {
  const out = [];
  for (const m of dash(str).matchAll(/<span class=["']mod-value["']>([\s\S]*?)<\/span>(?=[^<]*(?:<|$))/g)) {
    const nums = [...m[1].replace(/<[^>]+>/g, "").matchAll(/-?\d+(?:\.\d+)?/g)].map((x) => Number(x[0]));
    if (nums.length) out.push(nums.length >= 2 ? [nums[0], nums[1]] : [nums[0], nums[0]]);
  }
  return out;
}
// poe2db が括弧のまま出す語 ([Impales]) も外す
const templateOf = (str) => strip(plain(dash(str).replace(/<span class=["']mod-value["']>([\s\S]*?)<\/span>/g, (_, t) => t.replace(/<[^>]+>/g, "").replace(/\(?-?\d+(?:\.\d+)?(?:—-?\d+(?:\.\d+)?)?\)?/, "#"))));
const strip = (x) => (x ?? "").replace(/\[([^\]|]*)\|([^\]]*)\]/g, "$2").replace(/\[([^\]]*)\]/g, "$1");
const shape = (s) => strip(s).replace(/\(?-?\d+(?:\.\d+)?(?:[-—]-?\d+(?:\.\d+)?)?\)?/g, "#").replace(/\s+/g, " ").trim().toLowerCase();
const jaTemplate = (ja, ranges) => {
  let out = strip(ja);
  for (const [a, b] of ranges) {
    // 負の幅はクライアントが「-(25-15)」と書く。符号ごと # にする (値が負で入るので、文に - を残すと二重になる)
    const neg = a < 0 && b < 0 ? [`-(${Math.abs(a)}-${Math.abs(b)})`, `-(${Math.abs(b)}-${Math.abs(a)})`] : [];
    const opts = a === b ? [String(a), String(Math.abs(a))] : [...neg, `(${a}-${b})`, `(${Math.abs(b)}-${Math.abs(a)})`, `(${Math.abs(a)}-${Math.abs(b)})`];
    const hit = opts.find((o) => out.includes(o));
    if (!hit) return null;
    out = out.replace(hit, "#");
  }
  return out;
};

// クライアント 1.0.0.1 のブラッドマークの行 (domain 30 = unknown_30、サフィックス)
const MEN = J(`${DM}/mods100/mods.en.json`), MJA = J(`${DM}/mods100/mods.ja.json`);
const CLIENT = Object.entries(MEN).filter(([, v]) => v.domain === "unknown_30" && v.generation_type === "suffix").map(([id, v]) => ({ id, v }));
/**
 * poe2db の段 → クライアントの行。名前・レベル・系統が同じ行のうち、文の形が同じ物 → 値の幅が同じ物 → 系統が 1 つでその行が 1 つだけならそれ
 * (クライアント 1.0.0.1 は poe2db より古く、言い回し (time / times・Slot / Slots) や値の幅が違う行がある。系統の無い「Grants Skill」の行はクライアントに無い)
 */
function clientOf(e) {
  const tpl = shape(templateOf(e.str)), vals = JSON.stringify(valuesOf(e.str));
  const cs = CLIENT.filter(({ v }) => v.name === e.Name && v.required_level === Number(e.Level) && famKey(v.groups ?? []) === famKey(e.ModFamilyList));
  const same = cs.filter(({ v }) => shape(v.text) === tpl);
  const hit = same.find(({ v }) => JSON.stringify(v.stats.map((s) => [s.min, s.max])) === vals) ?? same[0];
  if (hit) return { ...hit, sameShape: true };
  return e.ModFamilyList.length && cs.length === 1 ? { ...cs[0], sameShape: false } : undefined;
}

/**
 * クライアントの行に当たらない行の公式の日本語 (鍵は表の id)。クライアントの行の日本語が当たればそちらが勝つ。(ジン部長 12-14 夜 jin-bloodja1214)
 * - Grants Skill: 形「スキルを付与: 〜」とスキルの名前は src/i18n/unique-mods-ja.json の同じ英文の行 (無い 3 つは同じ形 + skills-ja-client.json の名前)
 *   (Purity of Fire は MOD の行・ジェムの名前とも「ファイヤー」、skills-ja-client だけ「ファイア」。MOD の行に合わせた)
 * - 呪いの持続時間: クライアントの日本語の文 (値の幅が poe2db (-50—30) とクライアント (30--50) で違って当たらないだけ) の値を # に
 */
const OFFICIAL_JA = {
  Poe2db_Amulets_GrantsSkillUnleash: "スキルを付与: アンリーシュ",
  Poe2db_Amulets_GrantsSkillImpurity: "スキルを付与: インピュリティ",
  Poe2db_Amulets_GrantsSkillSpellslinger: "スキルを付与: スペルスリンガー",
  Poe2db_Amulets_GrantsSkillSigilofPower: "スキルを付与: シギルオブパワー",
  Poe2db_Belts_GrantsSkillPurityofFire: "スキルを付与: ピュリティオブファイヤー",
  Poe2db_Belts_GrantsSkillPurityofIce: "スキルを付与: ピュリティオブアイス",
  Poe2db_Belts_GrantsSkillPurityofLightning: "スキルを付与: ピュリティオブライトニング",
  Poe2db_Body_Armours_dex_GrantsSkillWitheringPresence: "スキルを付与: ウィザリングプレゼンス",
  Poe2db_Body_Armours_dex_GrantsSkillHeartofIce: "スキルを付与: ハートオブアイス",
  Poe2db_Boots_dex_GrantsSkillDecompose: "スキルを付与: デコンポーズ",
  ConquerorsHelmetReducedCurseDuration1: "呪いスキルのスキル効果持続時間が#%減少する",
};

/**
 * 公式の日本語がどこにも無い行の自前の訳 (鍵は表の id)。言い回しはクライアントの似た行に、用語は keywords-ja.json に合わせる。公式の日本語が入ったらそちらが勝つ。
 * 串刺し: クライアントの「この武器による[Hit|ヒット]は[Impale|串刺し]を5回付与する」の形 (stat_descriptions にも日本語が無い、オーナー 12-14「全部進めて」)
 * ほか 10 行: オーナー 12-14「たてて」(ジン部長 jin-bloodja1214)。一覧と元にした行は docs/org/emulator/notes/2026-12-14-bloodmark-table.md の 3
 * (Haunted だけは用語の日本語も無く「ホーンテッド」と仮に書いた。Mage's Legacy はクライアントが「(1-14)の遺産」で poe2db が番号の所に名前を入れた形なので、用語の「メイジの遺産」だけに)
 */
const OUR_JA = {
  ConquerorsMaceSlamsInflictImpales1: "スラムスキルによるヒットは串刺しを#回付与する",
  ConquerorsBeltMagebloodLegacy1: "メイジの遺産",
  Poe2db_Bows_AlwaysPoisononHitwithAttacks: "アタックによるヒット時に常に毒を付与する",
  Poe2db_Bows_RepeatableAttackshavechancetoRepeatanadditionalt: "繰り返し可能アタックは#%の確率で追加で1回繰り返す",
  Poe2db_Crossbows_chancetodoubleProjectilesofMergingSkills: "#%の確率でマージスキルの投射物が2倍になる",
  ConquerorsCrossbowLastBoltBleeds1: "クロスボウアタックの最後のボルトはヒット時に出血を付与する",
  ConquerorsGlovesApplyHauntedOnBlind1: "敵を盲目にした時にホーンテッドを#秒間付与する",
  ConquerorsSpearCorruptedBlood1: "物理ヒットダメージの#%に等しい穢れた血を付与する",
  ConquerorsCasterPhysicalSpellsInflictBleed1: "物理スペルによるヒットは出血を付与する",
  ConquerorsTalismanAllFormsLunarBlessing1: "ルナーブレッシングはクマ形態およびワイバーン形態でも有効なままになる",
  ConquerorsTalismanAllFormsWalkingCalamity1: "ウォーキングカラミティはウェアウルフ形態およびワイバーン形態でも有効なままになる",
};

const mods = new Map(); // 鍵 (クライアントの id か文と値) → 行
const counts = { pages: 0, rows: 0, skipped: 0, noClient: [], noJa: [] };
for (const f of readdirSync(CACHE).filter((x) => x.endsWith(".html")).sort()) {
  const page = f.replace(/\.html$/, "");
  const rows = modsView(readFileSync(`${CACHE}/${f}`, "utf8"))?.bloodmark ?? [];
  if (!rows.length) continue;
  if (SKIP_PAGES.has(page)) { counts.skipped += rows.length; continue; }
  counts.pages++;
  for (const e of rows) {
    counts.rows++;
    if (String(e.ModGenerationTypeID) !== "2") throw new Error(`サフィックスでない bloodmark の段: ${page} ${e.str}`);
    const c = clientOf(e);
    const ranges = valuesOf(e.str);
    const text = templateOf(e.str);
    const key = c?.id ?? `${famKey(e.ModFamilyList)}|${text}|${JSON.stringify(ranges)}`;
    const had = mods.get(key);
    if (had) { if (!had.pages.includes(page)) had.pages.push(page); continue; }
    if (!c) counts.noClient.push(`${page} | ${text}`);
    // 日本語の雛形はクライアントの行の値で # を作る (poe2db と値の幅が違う行もあるので。値の数が合わない時は当てない)
    // (poe2db の値 → クライアントの値の順に試す。日本語が英語のままの行は当てない。値の無い文は、英語の形が同じ行だけそのまま)
    const cRanges = c?.v.stats.map((s) => [s.min, s.max]) ?? [];
    const jaRaw = c && MJA[c.id]?.text && MJA[c.id].text !== MEN[c.id]?.text ? MJA[c.id].text : null;
    const ja = !jaRaw ? null : !ranges.length ? (c.sameShape ? strip(jaRaw) : null)
      : jaTemplate(jaRaw, ranges) ?? (cRanges.length === ranges.length ? jaTemplate(jaRaw, cRanges) : null);
    // クライアントに無い行は頁と文から (並び順で変わらない id。木・共有の URL に残るので)
    const id = c?.id ?? `Poe2db_${page}_${text.replace(/[^A-Za-z0-9]+/g, "").slice(0, 48)}`;
    const textJa = ja ?? OFFICIAL_JA[id] ?? OUR_JA[id];
    if (!textJa) counts.noJa.push(`${page} | ${text}`);
    mods.set(key, {
      id,
      families: e.ModFamilyList, name: e.Name, level: Number(e.Level), text, ...(textJa ? { textJa } : {}), ranges,
      ...(c ? { stats: c.v.stats.map((s) => s.id) } : {}), pages: [page],
    });
  }
}

const list = [...mods.values()];
const out = {
  generated: new Date().toISOString().slice(0, 10),
  source: `poe2db us の部位の頁の bloodmark (${CACHE_ARG}、scripts/build-blood-mods-100.mjs)。日本語はクライアント 1.0.0.1 の mods.ja.json (当たらない行は台本の OFFICIAL_JA = src/i18n の公式の行、OUR_JA = 自前の訳)`,
  note: "重みは poe2db もクライアントも全部 1 (未公開)。表の中は同じ重みの仮置き (blood-mods.ts の BLOOD_WEIGHT)。トラップの頁は poe2db の表示の誤りの見立てで取り込まない。確定で専用の MOD が付くかは保留 (emulator/todo.md の ③)",
  counts: { pages: counts.pages, rows: counts.rows, mods: list.length, skippedTrapRows: counts.skipped, noClient: counts.noClient.length, noJa: counts.noJa.length },
  mods: list,
};
console.log(JSON.stringify(out.counts));
if (counts.noClient.length) console.log("クライアントに無い:\n  " + counts.noClient.join("\n  "));
if (counts.noJa.length) console.log("日本語の文が当たらない:\n  " + counts.noJa.join("\n  "));
const ids = list.map((m) => m.id);
if (new Set(ids).size !== ids.length) throw new Error("id が重なった");
// 1 MOD 1 行 (G-26d の 500 行に収める)
const body = `{\n${Object.entries(out).filter(([k]) => k !== "mods").map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join("\n")}\n "mods": [\n${list.map((m) => `  ${JSON.stringify(m)}`).join(",\n")}\n ]\n}\n`;
JSON.parse(body);
if (!process.argv.includes("--dry")) { writeFileSync(OUT, body); console.log("書いた", OUT); }
