#!/usr/bin/env node
/**
 * build-vaal-enchants-from-client.mjs
 * --------------------------------------------------------------
 * 「ユニークのコラプトの賭け」(ヴァールの天秤) 用に、ヴァールオーブで付く
 * コラプト付加 (Vaal enchantment = Mods.GenerationType "corrupted") のプールを
 * ユニークごとに作る (2026-09-13)。
 *
 *   in : data-cache/mods.en.json                       … クライアントの Mods (build-mods-from-client.mjs)
 *        src/i18n/mods-bundle.json                     … 同 MOD の EN / JA 文言
 *        data-cache/base_items.json                    … RePoE 形式のベース一覧 (継承タグ ring / weapon 等の元)
 *        data-cache/client-export/tables/English/{BaseItemTypes,Tags,ItemClasses}.json
 *                                                      … 最新ベースのクラスと属性タグ (str_armour 等)
 *        data-cache/trade2-items.json                  … trade2 data/items (ユニーク名 → ベース種別)
 *        src/i18n/trade2-stat-mapping.json             … GGG stat id → trade2 stat id
 *        src/i18n/unique-names-ja.json                 … ユニークの日本語名
 *   out: src/i18n/vaal-enchants.json
 *
 * 仕組み: 付加 MOD の spawn_weights は「タグ → 0/1」だけ (重みは無い)。ベースのタグは
 *   継承タグ (クラスで決まる: ring, armour, one_hand_weapon …) + ベース固有タグ (str_armour, karui_basetype …)
 * の和なので、クラスごとの継承タグは base_items.json の同クラス全ベースの共通部分として求め、
 * ベース固有タグは最新の BaseItemTypes.Tags から取る (0.5 の Runemastered ベースは base_items.json に無い)。
 * ジュエル用の付加 (domain "misc") はジュエルにだけ付く。
 *
 * 1.0 (12-18、監査 pre100 #12): 読む所の既定を 1.0 に替えた。MOD = DM/mods100 (1.0 のクライアント)、文 = 同じ所の mods.en/ja (1.0 で替わった言い回し。
 *   無い時だけ mods-bundle)、ベース・タグ・種類 = DM/dicts100、ユニーク名 → ベース = DM/others/trade2-www-items.json (12-11 の 1.0 のトレード)。
 *   トレードの写しに無いユニーク (1.0 で増えた物) は poe2db 1.0 の jp の頁のベース名で足す (12-18 夜、下の「1.0 (12-18)」の所)。
 *   9 月の物で作る時は DM=old (data-cache を読む)。base_items.json (継承タグ) と trade2-stat-mapping・unique-names-ja は前と同じ。
 *
 * Usage: node scripts/build-vaal-enchants-from-client.mjs
 * --------------------------------------------------------------
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");
const rd = async (p) => JSON.parse(await readFile(resolve(ROOT, p), "utf8"));
const rows = (j) => (Array.isArray(j) ? j : j.rows || Object.values(j));

const DM = process.env.DM === "old" ? null : (process.env.DM ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11");
const modsEn = await rd(DM ? `${DM}/mods100/mods.en.json` : "data-cache/mods.en.json");
const modsJa = DM ? await rd(`${DM}/mods100/mods.ja.json`) : {};
const bundle = await rd("src/i18n/mods-bundle.json");
const baseItems = await rd("data-cache/base_items.json");
const TB = DM ? `${DM}/dicts100/tables/English` : "data-cache/client-export/tables/English";
const bit = rows(await rd(`${TB}/BaseItemTypes.json`));
const tagRows = rows(await rd(`${TB}/Tags.json`));
const clsRows = rows(await rd(`${TB}/ItemClasses.json`));
const t2items = await rd(DM ? `${DM}/others/trade2-www-items.json` : "data-cache/trade2-items.json");
const statMap = await rd("src/i18n/trade2-stat-mapping.json");
const uniqueJa = await rd("src/i18n/unique-names-ja.json");

// [Token|表示] → 表示 (mod-translations.ts と同じ規則)
const strip = (s) => String(s ?? "").replace(/\[([^|\]]+)\|([^\]]+)\]/g, "$2").replace(/\[([^|\]]+)\]/g, "$1");

// ---- 1. 付加 MOD (domain item = 装備、misc = ジュエル) ----
const mods = {};
for (const [id, m] of Object.entries(modsEn)) {
  if (m.generation_type !== "corrupted" || !(m.domain === "item" || m.domain === "misc")) continue;
  const b = bundle[id] ?? {};
  // trade2 ではヴァール付加は enchant.* に載る (mapping は explicit / implicit で来るので付け替え、重複は除く)
  const trade = [...new Set(m.stats.map((s) => statMap[s.id]).filter(Boolean).map((t) => t.replace(/^(explicit|implicit)\./, "enchant.")))];
  mods[id] = {
    domain: m.domain === "misc" ? "jewel" : "item",
    group: m.groups?.[0] ?? id,
    en: strip(m.text && DM ? m.text.replace(/\n/g, " ") : (b.text_en ?? id)),
    // 1.0 の日本語が英語のまま (CorruptionChanceToPierce1 の「Surpassing chance」、12-18) の時は mods-bundle の日本語 (クライアントの 1.0 の訳 mod-text-ja-100 と同じ文)
    ja: strip(/[぀-ヿ一-鿿]/.test(modsJa[id]?.text ?? "") ? modsJa[id].text.replace(/\n/g, " ") : (b.text_ja ?? b.text_en ?? id)),
    stats: m.stats.map((s) => ({ id: s.id, min: s.min, max: s.max })),
    /** trade2 の stat フィルタ id (ヴァール付加は enchant.* に載る、2026-09-13 JP 実測) */
    trade,
    /** spawn_weights は順序付き: 最初に一致したタグの重みで決まる (bow:0 → two_hand_weapon:1 なら弓には付かない) */
    spawn: m.spawn_weights.map((w) => ({ t: w.tag, w: w.weight })),
  };
}

// ---- 2. クラスごとの継承タグ (base_items.json の共通部分) ----
const byCls = new Map();
for (const v of Object.values(baseItems)) {
  if (!v.tags?.length || !v.item_class) continue;
  const set = new Set(v.tags);
  const cur = byCls.get(v.item_class);
  byCls.set(v.item_class, cur ? new Set([...cur].filter((t) => set.has(t))) : set);
}
const classTags = Object.fromEntries([...byCls].map(([c, s]) => [c, [...s].filter((t) => t !== "default").sort()]));

// ---- 3. 最新ベース: クラス + 固有タグ ----
const tagId = tagRows.map((t) => t.Id);
const clsId = clsRows.map((c) => c.Id);
const bases = new Map();
// 1.0 で盾の種類が CrestShield・Targe・TowerShield に割れた (12-18)。継承タグ (base_items.json は 0.4) と 4 つ目の結果・画面の種類は 0.4 の Shield のまま
const CLS_04 = { CrestShield: "Shield", Targe: "Shield", TowerShield: "Shield" };
for (const x of bit) {
  if (!x.Name || bases.has(x.Name)) continue;
  const cls = clsId[x.ItemClass];
  bases.set(x.Name, { cls: CLS_04[cls] ?? cls, tags: (x.Tags ?? []).map((i) => tagId[i]) });
}

// ---- 4. 4 つ目の結果 (ソケット / 品質 / 何もなし) をクラスで決める (Maxroll 0.4 資料) ----
//   ソケット +1: 兜 / 手袋 / 靴 / 鎧 / 盾 / フォーカス / 近接・遠隔武器  /  品質 (最大 23%): ワンド / 杖
//   装飾品 (指輪 / アミュレット / ベルト) は「何もなし」。矢筒 / 王笏 / タリスマン は資料に無い → 何もなし扱い (要確認)
const SOCKET = new Set(["Body Armour", "Helmet", "Gloves", "Boots", "Shield", "Buckler", "Focus", "Bow", "Crossbow", "Spear", "Dagger", "One Hand Mace", "Two Hand Mace", "One Hand Sword", "Two Hand Sword", "One Hand Axe", "Two Hand Axe", "Warstaff", "Flail"]);
const QUALITY = new Set(["Wand", "Staff"]);
const fourthOf = (cls) => (SOCKET.has(cls) ? "socket" : QUALITY.has(cls) ? "quality" : "none");

// ---- 5. ユニーク → プール ----
//   同名ユニークが複数ベース (素 / Runeforged / Runemastered、まれに別ベース) で出るので、表示ベースは Rune* でない物を優先し、
//   プールは全ベースのタグの和で作る (どのベースで買っても付き得る付加を漏らさない)。
const GROUPS = new Set(["accessory", "armour", "weapon", "jewel"]);
const byName = new Map();
const skipped = [];
for (const g of t2items.result ?? t2items) {
  if (!GROUPS.has(g.id)) continue;
  for (const e of g.entries) {
    if (!e.flags?.unique || !e.name) continue;
    if (e.name === "INCOMPLETE" || !uniqueJa[e.name]) {
      skipped.push(`${e.name} (${e.type}: 未実装 / 日本語名なし)`);
      continue;
    }
    const base = bases.get(e.type);
    if (!base) {
      skipped.push(`${e.name} (${e.type}: ベース不明)`);
      continue;
    }
    const cur = byName.get(e.name) ?? { types: [], cls: base.cls, group: g.id, tags: new Set() };
    cur.types.push(e.type);
    for (const t of [...(classTags[base.cls] ?? []), ...base.tags]) cur.tags.add(t);
    byName.set(e.name, cur);
  }
}
// 1.0 (12-18): 12-11 のトレードの写しは 1.0 の全部ではない (Abyssus ほか 1.0 で増えたユニークが無い)。写しに無い物は
//   poe2db 1.0 の jp のユニークの頁 (data-cache/poe2db-unique-pages-2026-12-18、UNIQUE_PAGES= で替える) の 2 行目 (typeLine) の
//   日本語のベース名を、1.0 の BaseItemTypes の日本語の表の同じ行の英語名に戻して足す。名前の元は 1.0 のクライアントの
//   UniqueStashLayout (src/services/assets/unique-art.json の名前)。種類 (group) は写しの中の同じクラスの物から引き、無いクラス
//   (フラスコ・チャーム・お守りなど) は足さない。DM=old の時は足さない (9 月の作りのまま)
if (DM) {
  const PAGES = resolve(ROOT, process.env.UNIQUE_PAGES ?? "data-cache/poe2db-unique-pages-2026-12-18");
  const bitJa = rows(await rd(`${DM}/dicts100/tables/Japanese/BaseItemTypes.json`));
  const enOfJa = new Map();
  bitJa.forEach((x, i) => { const en = bit[i]?.Name; if (x?.Name && en && !enOfJa.has(x.Name)) enOfJa.set(x.Name, en); });
  const groupOf = new Map([...byName.values()].map((u) => [u.cls, u.group]));
  const { existsSync, readFileSync } = await import("node:fs");
  const slugOf = (n) => n.replace(/['’]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");
  // 12-18 jin-rest-1218: poe2db の頁の綴りがクライアントと違う物は別に取った頁 (scripts/_unique-page-alias.mjs)
  //   綴りが違うだけで前から入っている物 (SAME_AS) は重ねて足さない
  const { EXTRA_PAGES, SAME_AS, PAGE_SLUG } = await import("./_unique-page-alias.mjs");
  let added = 0;
  for (const name of Object.keys(await rd("src/services/assets/unique-art.json"))) {
    if (byName.has(name) || byName.has(SAME_AS[name])) continue;
    const f = PAGE_SLUG[name] ? resolve(ROOT, EXTRA_PAGES, `${PAGE_SLUG[name]}_jp.html`) : `${PAGES}/${slugOf(name)}_jp.html`;
    if (!existsSync(f)) { skipped.push(`${name} (poe2db の頁なし)`); continue; }
    const m = readFileSync(f, "utf8").match(/itemName typeLine">\s*<span class="lc">([^<]+)<\/span>/);
    const type = m ? enOfJa.get(m[1].trim()) : undefined;
    const base = type ? bases.get(type) : undefined;
    // 写しに 1 つも無いクラス (1.0 の両手剣など) は、受け継ぎ + ベースのタグに weapon があれば weapon
    const group = base ? (groupOf.get(base.cls) ?? ([...(classTags[base.cls] ?? []), ...base.tags].includes("weapon") ? "weapon" : undefined)) : undefined;
    if (!uniqueJa[name]) { skipped.push(`${name} (日本語名なし)`); continue; }
    if (!type || !base) { skipped.push(`${name} (${m?.[1] ?? "?"}: ベース不明)`); continue; }
    if (!group) { skipped.push(`${name} (${type}: ${base.cls} はヴァールの表の種類の外)`); continue; }
    const tags = new Set([...(classTags[base.cls] ?? []), ...base.tags]);
    byName.set(name, { types: [type], cls: base.cls, group, tags });
    added++;
  }
  console.log(`[build-vaal-enchants] poe2db 1.0 の頁から足したユニーク ${added}`);
}
const poolFor = (tags, isJewel) =>
  Object.entries(mods)
    .filter(([, m]) => {
      if (isJewel) return m.domain === "jewel";
      if (m.domain !== "item") return false;
      const hit = m.spawn.find((w) => w.t === "default" || tags.has(w.t));
      return !!hit && hit.w > 0;
    })
    .map(([id]) => id)
    .sort();
const uniques = {};
for (const [name, u] of byName) {
  const isJewel = u.cls === "Jewel";
  const pool = poolFor(u.tags, isJewel);
  if (pool.length === 0) skipped.push(`${name} (プール 0)`);
  const plain = u.types.find((t) => !/^Rune(forged|mastered) /.test(t)) ?? u.types[0];
  uniques[name] = { ja: uniqueJa[name], base: plain, cls: u.cls, group: u.group, fourth: fourthOf(u.cls), pool };
}

const out = {
  generatedAt: new Date().toISOString().slice(0, 10),
  note: "ヴァールオーブのコラプト付加プール (クライアント Mods.GenerationType=corrupted、spawn_weights は 0/1 のみ = 一様と仮定)",
  mods,
  uniques,
};
await writeFile(resolve(ROOT, "src/i18n/vaal-enchants.json"), JSON.stringify(out, null, 0) + "\n", "utf8");

const poolSizes = {};
for (const u of Object.values(uniques)) poolSizes[u.cls] = u.pool.length;
console.log(`[build-vaal-enchants] mods ${Object.keys(mods).length} / uniques ${Object.keys(uniques).length} / skipped ${skipped.length}`);
console.log("pool sizes:", JSON.stringify(poolSizes));
if (skipped.length) console.log("skipped:", skipped.join("; "));
const noTrade = Object.entries(mods).filter(([, m]) => m.trade.length === 0).map(([id]) => id);
if (noTrade.length) console.log("no trade2 stat id (価格は取れない、プール数には含む):", noTrade.join(", "));
