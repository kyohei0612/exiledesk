// スキルジェムのホバー用の日本語辞書をクライアント原本から作る (2026-09-26)
//
// オーナー:「スキルジェム関連にも同じように、名前の下に下線で詳細カード、仕組み同じにして」
//   「ゲーム内のジェムの説明と同じくらい詳しく (タグ・装備条件・コスト・クールダウン・効果の数値・品質)」
//   「品質の効果と追加品質 (別の種類の品質) の効果は分けて出して」。
// 元: data-cache/client-export-gems-detail/ (npx pathofexile-dat、config.json 参照)
//     tables/{English,Japanese}/  SkillGems / GemEffects / GemTags / SupportGems / GrantedEffects /
//       GrantedEffectsPerLevel / GrantedEffectStatSets / GrantedEffectStatSetsPerLevel / GrantedEffectLabels /
//       GrantedEffectQualityStats / Stats / CostTypes / ActiveSkills / BaseItemTypes / FlavourText / ClientStrings
//     files/Data@StatDescriptions@*.csd  (stat の文言。スキル専用ファイル → include をたどる → 一般のファイル)
//     + src/i18n/gems-client.json (コラプト対象のジェム一覧と種類・必要レベル)
// 出力: src/i18n/gem-hover-ja.json  (画面側は使う時に読み込む)。文言は [Tag|表示] の印を残す
//   キー: 英語名
//   値: { n: 日本語名, d: 説明, k: skill|meta|support, s: スピリットか, lv: 必要レベル,
//         lineage?: true, tags: [タグ], req: { lv, str, dex, int } (属性は % の配分),
//         fl?: フレーバー, at: [レベルごと], q?: [品質の効果], qh?: 見出し, q2?: [追加品質の効果], qq: 品質 %,
//         sub?: [{ n, d, at }] (付随スキル) }
//   at の 1 件: { g: ジェムレベル, req?: 必要レベル (スキルは PoB と同じ表、サポートは MinLevelReq), cost?: "8 マナ",
//         mult?: コスト倍率 %, cd?: 秒, uses?: 回数, res?: "30 スピリット", cast?: 秒, as?: アタックスピード %,
//         atk?: アタックタイム 秒, dmg?: アタックダメージ %, crit?: クリティカルヒット率 %,
//         tb?: ["項目: 値"] (ゲームの表の行), stats: [効果の行], sets?: [{ l: 見出し, crit?, dmg?, tb?, stats }] }
//   品質は 20% の時の値で書く (ゲームは今の品質で計算した値を出す。0% だと全部 0 になるため)。
// --en で英語版 (src/i18n/gem-hover-en.json、2026-10-10 Web の英語版)。同じ形で、文言は全部クライアントの English の表と
//   csd の English (ゲームの原文のまま、手で訳さない)。日本語の側の出力は今までと 1 バイトも変わらない
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeCsd } from "./_gem-csd.mjs";
import { tradeJa } from "./_gem-names-trade.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// 12-15 ジン部長: data-cache/client-export-gems-detail はクライアント 1.0 の書き出し (表は npx pathofexile-dat、csd は同じフォルダーの get-csd.mjs。
//   1.0 の道具は files があると止まるので config の files は空)。9 月の物は client-export-gems-detail-0.4。GEM_EXP = 別の書き出しのフォルダー
const EXP = process.env.GEM_EXP || join(root, "data-cache/client-export-gems-detail");
const T = (lang, name) => JSON.parse(readFileSync(join(EXP, "tables", lang, `${name}.json`), "utf8"));
const EN = process.argv.includes("--en");
const L = EN ? "English" : "Japanese";
/** [英語の表, 出力の言語の表] (--en の時は両方 English) */
const both = (name) => [T("English", name), T(L, name)];
const NL = String.fromCharCode(10);
const QUALITY = 20;

const [bitE, bitJ] = both("BaseItemTypes");
const [sgE] = both("SkillGems");
const [geE, geJ] = both("GemEffects");
const [tagE, tagJ] = both("GemTags");
const [supE] = both("SupportGems");
const [, flJ] = both("FlavourText");
const [gfE] = both("GrantedEffects");
const [gplE] = both("GrantedEffectsPerLevel");
const [ssE] = both("GrantedEffectStatSets");
const [sslE] = both("GrantedEffectStatSetsPerLevel");
const [lblE, lblJ] = both("GrantedEffectLabels");
const [qsE] = both("GrantedEffectQualityStats");
const [statE] = both("Stats");
const [costE, costJ] = both("CostTypes");
const [asE, asJ] = both("ActiveSkills");
const [csE, csJ] = both("ClientStrings");
const gemsClient = JSON.parse(readFileSync(join(root, "src/i18n/gems-client.json"), "utf8"));

const clientString = (id) => {
  const i = csE.findIndex((r) => r.Id === id);
  return i < 0 ? null : (csJ[i]?.Text ?? "");
};
const SPIRIT_FMT = clientString("SkillPopupCostValueSpirit") || (EN ? "{0} Spirit" : "{0} スピリット");
const QUALITY_HEAD = (clientString("ItemDescriptionGemQualityStatDivider") || "")
  .replace(/<[^>]*>\{([^}]*)\}/g, "$1")
  .trim()
  .replace(/[:：]$/, "");
const clean = (t) => (t ?? "").replace(/\r/g, "").trim();
const plain = (t) => clean(t).replace(/\[([^\]|]+)\|([^\]]+)\]/g, "$2").replace(/\[([^\]]+)\]/g, "$1");

// stat の文言 (.csd) は [[_gem-csd.mjs]]
const { loadCsd, describe, stats, missingFiles } = makeCsd({ EXP, L, EN, NL });

// ---------------------------------------------------------------------------
// ジェム 1 つ分
// ---------------------------------------------------------------------------
const perLevelByGe = new Map();
for (const r of gplE) {
  if (!perLevelByGe.has(r.GrantedEffect)) perLevelByGe.set(r.GrantedEffect, new Map());
  perLevelByGe.get(r.GrantedEffect).set(r.Level, r);
}
const setLevels = new Map();
for (const r of sslE) {
  if (!setLevels.has(r.StatSet)) setLevels.set(r.StatSet, new Map());
  setLevels.get(r.StatSet).set(r.GemLevel, r);
}
const qualityByGe = new Map(qsE.map((q) => [q.GrantedEffect, q]));
const statId = (i) => statE[i]?.Id;

/** stat set i 番目の csd。statset_0 の形なら statset_i に置き換え (無ければ 0 のまま) */
function csdFor(ge, setIndex) {
  const as = asE[ge.ActiveSkill];
  let p = as?.StatDescription || (ge.IsSupport ? "Data/StatDescriptions/gem_stat_descriptions.csd" : "Data/StatDescriptions/skill_stat_descriptions.csd");
  if (setIndex > 0 && /statset_0\.csd$/.test(p)) {
    const q = p.replace(/statset_0\.csd$/, `statset_${setIndex}.csd`);
    if (loadCsd(q)) p = q;
  }
  return p;
}

/** stat set のレベル lv の stat 一覧 (固定 + レベル別 + 小数)。追加の stat set は基本の set に上書き */
function statsOf(setIdx, lv, baseIdx) {
  const m = new Map();
  const flags = new Set();
  const add = (si) => {
    const ss = ssE[si];
    if (!ss) return;
    for (const s of ss.ImplicitStats) {
      m.set(statId(s), 1);
      flags.add(statId(s));
    }
    ss.ConstantStats.forEach((s, k) => m.set(statId(s), ss.ConstantStatsValues[k] ?? 0));
    const row = setLevels.get(si)?.get(lv);
    if (!row) return;
    row.AdditionalStats.forEach((s, k) => m.set(statId(s), row.AdditionalStatsValues[k] ?? 0));
    row.FloatStats.forEach((s, k) => {
      const r = row.BaseResolvedValues[k];
      m.set(statId(s), r !== undefined ? r : Math.round(row.FloatStatsValues[k] ?? 0));
    });
    for (const s of row.AdditionalFlags) {
      m.set(statId(s), 1);
      flags.add(statId(s));
    }
  };
  if (baseIdx !== undefined && baseIdx !== setIdx) add(baseIdx);
  add(setIdx);
  for (const [k, v] of m) if (!v) m.delete(k);
  return { m, flags, row: setLevels.get(setIdx)?.get(lv) };
}

function costText(ge, pl) {
  const out = [];
  (ge.CostTypes ?? []).forEach((ct, k) => {
    const amt = pl.CostAmounts?.[k];
    if (!amt) return;
    const c = costE[ct];
    const fmt = costJ[ct]?.FormatText || c?.FormatText || "{0}";
    const v = amt / (c?.Divisor || 1);
    out.push(fmt.replace("{0}", String(Number(v.toFixed(2)))).trim());
  });
  return out.length ? out.join(", ") : undefined;
}

// ジェムレベルごとの必要キャラクターレベル。クライアントの ActorLevel は 15 までこれと同じだが 16 から離れる
// (20 で 97)。PoB-PoE2 の Data/Skills (levelRequirement) と同じ表を使う (0 は条件なし、21 以上は 90)
const GEM_LEVEL_REQ = [0, 3, 6, 10, 14, 18, 22, 26, 31, 36, 41, 46, 52, 58, 64, 66, 72, 78, 84, 90];
const NO_DAMAGE = ["display_statset_no_hit_damage", "base_deal_no_damage"];
const dealsNoDamage = (m) => NO_DAMAGE.some((s) => m.has(s));

function levelEntry(ge, g, attackTag, fixedReq) {
  const pl = perLevelByGe.get(ge._index)?.get(g);
  const e = { g };
  const req = fixedReq ?? GEM_LEVEL_REQ[Math.min(g, GEM_LEVEL_REQ.length) - 1];
  if (req) e.req = req;
  // アタックのタグがあってもダメージを与えない物 (ウォークライなど) はキャストタイムで出す
  const isAttack = attackTag && !ge.IsSupport && !dealsNoDamage(statsOf(ge.StatSet, g).m);
  if (pl) {
    const cost = costText(ge, pl);
    if (cost) e.cost = cost;
    if (pl.CostMultiplier && pl.CostMultiplier !== 100) e.mult = pl.CostMultiplier;
    if (pl.Cooldown) e.cd = pl.Cooldown / 1000;
    if (pl.StoredUses > 1) e.uses = pl.StoredUses;
    if (pl.Reservation) e.res = SPIRIT_FMT.replace("{0}", String(pl.Reservation));
    if (isAttack) {
      if (pl.AttackSpeedMultiplier) e.as = 100 + pl.AttackSpeedMultiplier;
      if (pl.AttackTime) e.atk = pl.AttackTime / 1000;
    }
  }
  if (!ge.IsSupport && !isAttack && ge.CastTime) e.cast = ge.CastTime / 1000;
  const sets = [ge.StatSet, ...(ge.AdditionalStatSets ?? [])];
  sets.forEach((si, k) => {
    const { m, flags, row } = statsOf(si, g, k === 0 ? undefined : ge.StatSet);
    const { lines, table } = describe(m, csdFor(ge, k), "normal", flags);
    const part = {};
    if (row) {
      const crit = row.AttackCritChance || row.SpellCritChance;
      if (crit) part.crit = crit / 100;
      if ((isAttack && !dealsNoDamage(m)) || row.BaseMultiplier) part.dmg = 100 + Math.round(row.BaseMultiplier / 100);
    }
    if (table.length) part.tb = table;
    // [DNT-UNUSED] などの作りかけの行はゲームに出ないので札に出さない (12-16 Mana Burst の 1 行、ジン部長 jin-10-data)
    part.stats = lines.filter((x) => !/\[DNT/.test(x));
    if (k === 0) Object.assign(e, part);
    else {
      const li = ssE[si]?.Label;
      const l = li != null ? clean(lblJ[li]?.Text || lblE[li]?.Text) : "";
      (e.sets ??= []).push({ l, ...part });
    }
  });
  return e;
}

function levelsFor(ge) {
  const lv = [...(perLevelByGe.get(ge._index)?.keys() ?? [])].sort((a, b) => a - b);
  if (!lv.length) return [1];
  const pick = [1, 20, 21].filter((x) => lv.includes(x));
  if (!pick.includes(lv[0])) pick.unshift(lv[0]);
  const top = lv.filter((x) => x <= 20).at(-1);
  if (top && !pick.includes(top)) pick.push(top);
  return [...new Set(pick)].sort((a, b) => a - b);
}

function qualityLines(ge, alt) {
  const q = qualityByGe.get(ge._index);
  if (!q) return [];
  const ids = alt ? q.AltStats : q.Stats;
  const vals = alt ? q.AltStatValuesPermille : q.StatsValuesPermille;
  const setsTo = alt ? q.AltApplyToStatSets : q.ApplyToStatSets;
  const m = new Map();
  ids.forEach((s, k) => {
    const v = Math.floor(((vals[k] ?? 0) * QUALITY) / 1000);
    if (v) m.set(statId(s), v);
  });
  if (!m.size) return [];
  const setIdx = setsTo?.[0] ?? 0;
  const { lines, table } = describe(m, csdFor(ge, setIdx), "quality");
  return [...lines, ...table];
}

const tagNames = (ids) =>
  ids
    .map((t) => plain(tagJ[t]?.Name || ""))
    .filter(Boolean);

function isAttackEffect(gemEffect) {
  return (gemEffect?.GemTags ?? []).some((t) => tagE[t]?.Id === "attack");
}

function buildGem(sg, base) {
  const gemEff = geE[sg.GemEffects[0]];
  const gemEffJ = geJ[sg.GemEffects[0]];
  const ge = gfE[gemEff?.GrantedEffect];
  const out = { ...base };
  out.tags = tagNames(gemEff?.GemTags ?? []);
  const req = { lv: sg.MinLevelReq };
  if (sg.StrengthRequirementPercent) req.str = sg.StrengthRequirementPercent;
  if (sg.DexterityRequirementPercent) req.dex = sg.DexterityRequirementPercent;
  if (sg.IntelligenceRequirementPercent) req.int = sg.IntelligenceRequirementPercent;
  out.req = req;
  if (!ge) return out;
  const isAttack = isAttackEffect(gemEff);
  if (ge.IsSupport) {
    const d = clean(gemEffJ?.SupportText);
    if (d) out.d = d;
  } else if (!out.d) {
    const d = clean(asJ[ge.ActiveSkill]?.Description);
    if (d) out.d = d;
  }
  const fixedReq = ge.IsSupport ? sg.MinLevelReq : undefined;
  out.at = levelsFor(ge).map((g) => levelEntry(ge, g, isAttack, fixedReq));
  out.qq = QUALITY;
  const q = qualityLines(ge, false);
  if (q.length) {
    out.q = q;
    if (QUALITY_HEAD) out.qh = QUALITY_HEAD;
  }
  const q2 = qualityLines(ge, true);
  if (q2.length) out.q2 = q2;
  const subs = (gemEff.AdditionalGrantedEffects ?? []).map((gi) => gfE[gi]).filter(Boolean);
  if (subs.length) {
    out.sub = subs.map((s) => {
      const lv = out.at.map((a) => a.g).filter((g) => perLevelByGe.get(s._index)?.has(g));
      const e = { n: clean(asJ[s.ActiveSkill]?.DisplayedName) || "", d: clean(asJ[s.ActiveSkill]?.Description) };
      if (!e.d || /\[DNT/.test(e.d)) delete e.d;
      if (/\[DNT/.test(e.n)) e.n = "";
      e.at = (lv.length ? lv : levelsFor(s)).map((g) => levelEntry(s, g, isAttack, fixedReq));
      return e;
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// 対象: gems-client.json の 427 件 + サポートジェム全部 (リネージュは印つき)
// ---------------------------------------------------------------------------
const supBySg = new Map(supE.map((s) => [s.SkillGem, s]));
// 同じ英語名のサポートとスキル (Elemental Discharge・Bone Shrapnel・Crater・Accelerated Growth) は一覧 (スキル / メタ) の札なのでスキルの行を先に (12-21 ジン)
const sgByName = new Map();
for (const sg of sgE) {
  const n = bitE[sg.BaseItemType]?.Name;
  if (!n || /\[|DNT|UNUSED/i.test(n)) continue;
  const key = n.toLowerCase();
  const cur = sgByName.get(key);
  if (!cur || (supBySg.has(cur._index) && !supBySg.has(sg._index))) sgByName.set(key, sg);
}

// 旧方式の説明 (ActiveSkills の表示名で引く) — SkillGems に無い名前の保険
const oldDesc = new Map();
asE.forEach((e, i) => {
  const d = clean(asJ[i]?.Description);
  if (!e.DisplayedName || !d) return;
  const k = e.DisplayedName.toLowerCase();
  const cur = oldDesc.get(k);
  if (!cur || d.length > cur.d.length) oldDesc.set(k, { n: clean(asJ[i].DisplayedName) || e.DisplayedName, d });
});

const out = {};
let noSg = 0;
for (const g of gemsClient) {
  const sg = sgByName.get(g.en.toLowerCase()) ?? sgByName.get(`${g.en} minion`.toLowerCase());
  const hit = oldDesc.get(g.en.toLowerCase()) ?? oldDesc.get(`${g.en} minion`.toLowerCase());
  const n = EN ? (sg ? clean(bitJ[sg.BaseItemType]?.Name) : "") || hit?.n || g.en : g.ja || (sg ? clean(bitJ[sg.BaseItemType]?.Name) : "") || hit?.n || g.en;
  const base = { n, d: "", k: g.kind, s: !!g.spirit, lv: g.minLevel ?? 0 };
  if (!sg) {
    noSg++;
    out[g.en] = { ...base, d: hit?.d ?? "" };
    continue;
  }
  const e = buildGem(sg, base);
  if (!e.d && hit?.d) e.d = hit.d;
  if (/\[DNT/.test(e.d)) e.d = ""; // 作りかけの英語の仮文は出さない
  out[g.en] = e;
}
// gems-client.json (9 月) に無いアクティブのジェム (1.0 で増えた物・MOD が与えるスキル)。GemType 2 = メタ、サポート (1) は下の段
let added = 0;
for (const sg of sgE) {
  const en = bitE[sg.BaseItemType]?.Name;
  if (!en || /\[|DNT|UNUSED/i.test(en) || out[en] || supBySg.has(sg._index) || sg.GemType === 1) continue;
  const n = clean(bitJ[sg.BaseItemType]?.Name);
  if (!n) continue;
  const e = buildGem(sg, { n, d: "", k: sg.GemType === 2 ? "meta" : "skill", s: false, lv: sg.MinLevelReq ?? 0 });
  if (/\[DNT/.test(e.d)) e.d = "";
  e.s = !!e.at?.some((a) => a.res);
  out[en] = e;
  added++;
}
let lineage = 0;
let dnt = 0;
let supports = 0;
for (const sg of sgE) {
  const sup = supBySg.get(sg._index);
  if (!sup) continue;
  const en = bitE[sg.BaseItemType]?.Name;
  if (!en || /\[|DNT|UNUSED/i.test(en) || out[en]) continue;
  const n = clean(bitJ[sg.BaseItemType]?.Name);
  if (!n) continue;
  const base = { n, d: "", k: "support", s: false, lv: sg.MinLevelReq ?? 0 };
  if (sup.IsLineage) base.lineage = true;
  // 説明が [DNT...] の物はゲームに出ていない作りかけ
  if (/\[DNT/.test(clean(geE[sg.GemEffects[0]]?.SupportText)) || /\[DNT/.test(clean(bitE[sg.BaseItemType]?.Name))) {
    dnt++;
    continue;
  }
  const e = buildGem(sg, base);
  const fl = sup.FlavourText != null ? clean(flJ[sup.FlavourText]?.Text) : "";
  if (fl) e.fl = fl;
  out[en] = e;
  supports++;
  if (sup.IsLineage) lineage++;
}

// 1.0 で消えた・名前が変わったジェムは前の札を残す (保存した手順・ツリー・PoB の古い名前で引くため。12-15 ジン部長、カレンシーの重ねと同じ考え)
const OUT_FILE = join(root, EN ? "src/i18n/gem-hover-en.json" : "src/i18n/gem-hover-ja.json");
let kept = 0;
{
  for (const [k, v] of Object.entries(JSON.parse(readFileSync(OUT_FILE, "utf8")))) if (!out[k] || (!out[k].at && v.at)) { out[k] = v; kept++; } // 名前が 1.0 の表に無く中身が空になった物 (Spiraling Conspiracy など) も前の札
}
// 日本語の札の名前はトレードに違う名前があればそれ (オーナー 12-25「トレード優先で合わせて欲しい」、説明文はクライアントのまま)
if (!EN) for (const [k, v] of Object.entries(out)) if (v?.n) v.n = tradeJa(k, v.n);
const json = JSON.stringify(out);
writeFileSync(OUT_FILE, json + NL);
if (kept) console.log(`前の札を残した (書き出しに無い) ${kept} 件`);

// ---------------------------------------------------------------------------
// 集計
// ---------------------------------------------------------------------------
const vals = Object.values(out);
const withStats = vals.filter((v) => v.at?.some((a) => a.stats?.length || a.sets?.some((s) => s.stats.length))).length;
const asciiLines = [];
const scan = (v, where) => {
  if (typeof v === "string") {
    const p = plain(v);
    // 英語版は逆に仮名漢字の混ざった行を数える
    if (EN ? /[぀-ヿ一-鿿]/.test(p) : /[A-Za-z]{3,}/.test(p) && !/[぀-ヿ一-鿿]/.test(p)) asciiLines.push(`${where}: ${v}`);
  } else if (Array.isArray(v)) v.forEach((x, i) => scan(x, where));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (k !== "k") scan(x, where);
};
for (const [k, v] of Object.entries(out)) scan(v, k);
console.log(`ジェム ${vals.length} 件 (一覧 ${gemsClient.length}、一覧に無いアクティブ ${added}、SkillGems に無い ${noSg}、サポート追加 ${supports}、うちリネージュ ${lineage}、作りかけ [DNT] で除外 ${dnt})`);
console.log(`効果の行あり ${withStats} 件 / 英語のままの行 ${stats.english.length} / 仮名漢字の無い行 ${asciiLines.length}`);
console.log(`文言の無い stat (延べ) ${[...stats.skipped.values()].reduce((a, b) => a + b, 0)} (種類 ${stats.skipped.size}) / 非表示指定 ${stats.hidden}`);
console.log(`出力 ${(json.length / 1024 / 1024).toFixed(2)} MB、見つからない csd ${missingFiles.size}`);
if (process.argv.includes("--verbose")) {
  console.log("英語:", stats.english.slice(0, 40));
  console.log("仮名漢字なし:", asciiLines.slice(0, 40));
  console.log("文言なし上位:", [...stats.skipped.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40));
  console.log("csd なし:", [...missingFiles]);
}
