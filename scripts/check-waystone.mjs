// check-waystone.mjs — ウェイストーンの決まり (docs/spec/engine.md の E-18g〜E-18j・E-63 の背骨) の見張りの台本 (2026-12-26 ジン)。
// テストではない (G-26d、テストはオーナーの「テスト足して」の後)。本番と同じ関数・データで打って数え、外れたら「[ウェイストーン]」で知らせて 1 で終わる。
//   node scripts/check-waystone.mjs
// 外の正解ではない (G-22): 中身の出どころは engine.md の各行 (poe2db 12-26・CoE beta 12-24・currency-hover-ja)。
import { bundleEntry } from "./_bundle-ts.mjs";

const M = await bundleEntry(new URL("./_waystone-check-entry.ts", import.meta.url).pathname.replace(/^\/(\w:)/, "$1"));
const r = M.run();
const bad = [];
const want = (ok, msg) => { if (!ok) bad.push(msg); };

// E-18g: エミュだけに 16 ベース、ノーマルから、品質なし、打てる手と打てない手
want(r.catalog.withFlag === 16 && r.catalog.without === 0, `E-18g ベース選び: エミュ ${r.catalog.withFlag} (16 のはず)・既定 ${r.catalog.without} (0 のはず)`);
want(r.fresh.rarity === "normal" && r.fresh.tier === 16 && r.fresh.quality === false, "E-18g 段 16 の始め: ノーマル・段 16・品質なしのはず");
for (const k of ["transmute", "transmute_greater", "transmute_perfect", "alchemy", "vaal"]) want(r.reasons.normal[k] === "OK", `E-18g ノーマルに ${k} が打てない: ${r.reasons.normal[k]}`);
for (const k of ["exalt", "exalt_greater", "exalt_perfect", "chaos", "chaos_greater", "chaos_perfect", "annul", "divine", "desecrate", "vaal"]) want(r.reasons.rare[k] === "OK", `E-18g レアに ${k} が打てない: ${r.reasons.rare[k]}`);
for (const k of ["desecrate_ancient", "desecrate_gnawed", "essence_greater_haste", "artificer", "qset:10", "ancient_infuser"]) want(r.reasons.rare[k] !== "OK", `E-18g レアに ${k} が打ててしまう`);
// E-11e: レアは 3・3
want(r.full.p === 3 && r.full.s === 3, `E-11e レアの枠: 接頭 ${r.full.p}・接尾 ${r.full.s} (3・3 のはず)`);
// E-18h: ご褒美の足し算 (満杯の品は 5 つのどれかが 0 より大きい)、神のオーブで変わらない
want(Object.values(r.full.rewards).some((n) => n > 0), "E-18h 満杯のレアのご褒美が全部 0");
want(r.divine.applied && r.divine.same, "E-18h 神のオーブでご褒美が変わった");
// E-18i: お告げ 4 つ、外すご褒美の MOD が付かない・数が同じ・食う。装備では効かず減らない、棚は品を見て出す
for (const [k, o] of Object.entries(r.omens)) want(o.bad === 0 && o.wrongCount === 0 && o.used === 1000 && o.notApplied === 0, `E-18i ${k}: 外すご褒美の MOD ${o.bad}・数違い ${o.wrongCount}・食った ${o.used}/1000・打てず ${o.notApplied}`);
want(r.ringOmen.applied && r.ringOmen.used.length === 0, "E-18i 装備でカオスのお告げが食われた");
want(r.ringOmen.shelfRing === 0 && r.ringOmen.shelfNoItem === 0 && r.ringOmen.shelfWay === 4, `E-18i 棚: 指輪 ${r.ringOmen.shelfRing}・品なし ${r.ringOmen.shelfNoItem}・ウェイストーン ${r.ringOmen.shelfWay} (0・0・4 のはず)`);
// E-18j: 4 通りがおよそ等しく (4000 回で各 1000 ± 150)、みなコラプト、接尾の置き換えは接尾 0、足すのは 8 まで
const v = r.vaal;
const tier = (v["ヴァール: 段 5 → 4"] ?? 0) + (v["ヴァール: 段 5 → 6"] ?? 0);
for (const [name, n] of [["変化なし", v["ヴァール: 変化なし"] ?? 0], ["段", tier], ["接尾→接頭", v["ヴァール: 接尾を接頭に置き換えた"] ?? 0], ["足す", v["ヴァール: MOD を N 本足した"] ?? 0]]) want(Math.abs(n - 1000) <= 150, `E-18j ヴァールの ${name} が ${n}/4000 (およそ 1000 のはず)`);
want(!v.notCorrupt, `E-18j コラプトにならなかった回 ${v.notCorrupt}`);
want((v.suffix0 ?? 0) === (v["ヴァール: 接尾を接頭に置き換えた"] ?? 0), "E-18j 接尾の置き換えで接尾が残った");
want(!Object.keys(v).some((k) => /^n=(\d+)$/.test(k) && Number(k.slice(2)) > 8), "E-18j MOD が 8 を超えた");
want(r.vaalTier1.again !== null, "E-18j コラプトの後にまたヴァールが打てる");
// E-63: 背骨はレアのウェイストーンに打て、発現の候補に冒涜の MOD が出る
want(r.spine.applied && r.spine.desecratedSeen > 0 && r.spine.reveal1?.applied, `E-63 背骨: 打てた ${r.spine.applied}・冒涜の候補 ${r.spine.desecratedSeen}・発現 ${r.spine.reveal1?.applied}`);

if (bad.length) {
  for (const b of bad) console.log(`[ウェイストーン] ${b}`);
  process.exit(1);
}
console.log(`[ウェイストーン] 決まりどおり (お告げ 4 つ × 1000 回・ヴァール 4000 回・背骨・打てる手 ${Object.keys(r.reasons.rare).length} 個)`);
