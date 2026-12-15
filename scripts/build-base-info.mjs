// ベースのカード (ゲームのアイテム画面と同じ中身) に出す物をクライアントの表から作る (2026-10-10)。
// オーナー「ベースについてるスキルとか暗黙とか色々足りてなくね、手抜きやめてくれ」「ゲームで表示通りに」。
// 元: data-cache/client-export-baseinfo (npx pathofexile-dat、config.json) の BaseItemTypes / AttributeRequirements / ItemSpirit /
//     WeaponTypes / ShieldTypes / ItemInherentSkills / SkillGems。数値の防御 (アーマー等) と暗黙は今までの所 (stage-bases / htcBaseInfo)
// 出力: src/data/base-info.json { 英語名: { lv, str, dex, int, spirit, reload, range, block, skills: [ジェムの英語名] } }
// 2026-12-15 クライアント 1.0.0.1 の表に替えた (スイッチ client100 は本番に出ている。0.4 の表のままで、poe2db の品の頁とタージ・鎧など 200 品ほどの
//   レベル・能力値の要求が違っていた = 2026-12-15-poe2db-diff.md の 4)。同じ英語名の行が 2 つ以上ある物 (1.0 で Steeltoe Boots が Studded Boots に
//   名前替えして Cruel 版の Studded Boots と 2 つ、Runemastered Venerable Defender の能力値違い 4 つなど) は 1 行だけを読む: エミュのベースのレベル
//   (htcBaseInfo の lvl = 札のレベルの出どころ) と同じ DropLevel の最初の行、無ければ表の最初の行 (poe2db の頁の最初の品と同じ)。
//   前は最初の行のレベルと後の行の能力値が混ざっていた (Venerable Defender の Str 67・Dex 67・Int 107)。
//   1.0 に無い 0.4 の名前 (消えたベース・名前の替わる前の名前) は前の書き出しの値を残す (1.0 より前のレシピの札用)。
//   DM=C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11 node scripts/build-base-info.mjs (DM の既定はこの場所、build-client-100-bases.mjs と同じ)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bundleEntry } from "./_bundle-ts.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const DM = process.env.DM ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11";
const OLD = join(root, "data-cache/client-export-baseinfo/tables");
process.env.CLIENT100 = "1";
const { loadPatchSync, htcBaseInfo } = await bundleEntry("scripts/_audit-poe2db-entry.ts");
loadPatchSync();
const emuLvl = htcBaseInfo(); // 英語名 → { lvl, … } (1.0 を当てた後。BaseItemHoverCard の htc と同じ)

/** 表のフォルダー (…/tables) から札の表を作る */
function build(dir) {
  const T = (name) => JSON.parse(readFileSync(join(dir, "English", `${name}.json`), "utf8"));
  const bit = T("BaseItemTypes");
  const first = new Map(); // 英語名 → 読む 1 行 (エミュのレベルと同じ DropLevel の最初の行、無ければ最初の行)
  bit.forEach((b, i) => {
    if (!b.Name) return;
    const cur = first.get(b.Name);
    if (cur == null) { first.set(b.Name, i); return; }
    const lv = emuLvl[b.Name]?.lvl;
    if (lv != null && bit[cur].DropLevel !== lv && b.DropLevel === lv) first.set(b.Name, i);
  });
  const out = {};
  const row = (i) => {
    const n = bit[i]?.Name;
    if (!n || first.get(n) !== i) return null;
    return (out[n] ??= { lv: bit[i].DropLevel ?? 0 });
  };
  for (const r of T("AttributeRequirements")) {
    const o = row(r.BaseItemType);
    if (!o) continue;
    if (r.ReqStr) o.str = r.ReqStr;
    if (r.ReqDex) o.dex = r.ReqDex;
    if (r.ReqInt) o.int = r.ReqInt;
  }
  for (const r of T("ItemSpirit")) { const o = row(r.BaseItemType); if (o && r.SpiritGranted) o.spirit = r.SpiritGranted; }
  for (const r of T("WeaponTypes")) {
    const o = row(r.BaseItemType);
    if (!o) continue;
    if (r.ReloadTime) o.reload = r.ReloadTime;
    if (r.RangeMax) o.range = r.RangeMax;
  }
  for (const r of T("ShieldTypes")) { const o = row(r.BaseItemType); if (o && r.Block) o.block = r.Block; }
  const gems = T("SkillGems");
  for (const r of T("ItemInherentSkills")) {
    const o = row(r.BaseItemType);
    if (!o) continue;
    const skills = (r.SkillsGranted ?? []).map((g) => bit[gems[g]?.BaseItemType]?.Name).filter(Boolean);
    if (skills.length) o.skills = skills;
  }
  return out;
}
const out = build(join(DM, "bases100/tables"));
let kept = 0;
for (const [n, v] of Object.entries(build(OLD))) if (!out[n]) { out[n] = v; kept++; }
// 種類全体に付くスキル (スピアの「スピアスロー」など) はベースごとの表 (ItemInherentSkills) に無い。前に poe2db から集めた表で埋める
// (data-cache/poe2db-granted-skills.json、scripts/build-granted-skills-poe2db.mjs。2026-10-10 スピア 36 件が抜けていた)
try {
  const g = JSON.parse(readFileSync(join(root, "data-cache/poe2db-granted-skills.json"), "utf8")).granted ?? {};
  for (const [n, list] of Object.entries(g)) {
    const o = out[n];
    if (o && !o.skills?.length && list.length) o.skills = list.map((x) => x.en);
  }
} catch { /* 無くてもよい */ }
// 何も足さない (装備条件も無い) 物は外す
for (const [k, v] of Object.entries(out)) if (Object.keys(v).length <= 1 && !v.lv) delete out[k];
writeFileSync(join(root, "src/data/base-info.json"), JSON.stringify(out) + "\n");
// 付与スキルの名前と説明 (ジェムのカードの表に無いスキル = スピアスロー・レイズシールドなど用。GemHoverCard が引く)
// 1.0 のスキルの表が先、1.0 に無い名前 (0.4 だけのスキル) は前の書き出し
const want = new Set(Object.values(out).flatMap((v) => v.skills ?? []));
const skills = {};
for (const dir of [join(DM, "tables"), join(root, "data-cache/client-export/tables")]) {
  const AS = (lang) => JSON.parse(readFileSync(join(dir, lang, "ActiveSkills.json"), "utf8"));
  const asE = AS("English"), asJ = AS("Japanese");
  asE.forEach((r, i) => {
    if (!want.has(r.DisplayedName) || skills[r.DisplayedName]) return;
    skills[r.DisplayedName] = { ja: asJ[i]?.DisplayedName || r.DisplayedName, dja: asJ[i]?.Description || "", den: r.Description || "" };
  });
}
writeFileSync(join(root, "src/data/granted-skills.json"), JSON.stringify(skills) + "\n");
console.log(`granted-skills: ${Object.keys(skills).length} / ${want.size}`);
console.log(`base-info: ${Object.keys(out).length} 件 (0.4 から残した名前 ${kept}、スキル付き ${Object.values(out).filter((v) => v.skills).length}、スピリット ${Object.values(out).filter((v) => v.spirit).length})`);
