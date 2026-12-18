#!/usr/bin/env node
/**
 * audit-poe2db-runes.mjs — ルーン・ソウルコア・タリスマンの効果をエンジンの名簿と poe2db の強化のページで照らす (2026-10-20 J4)
 *
 * poe2db の強化のページ (一覧 Augment。毎朝の取り poe2db-crawl-all.mjs が data-cache/poe2db-lists-<日付>/jp/Augment.html に写す) はカードごとに
 * <a class="whiteitem …" href="英語の鍵">名前</a> と <div class="implicitMod">部位: 効果</div> が効果の数だけ並ぶ。
 * こちらはエンジンが読む 1.0 の表 (craft-stage の RUNES_RAW = 元の表に 1.0 の重ね stage-runes-100.json を当てた物) の「catJa: ja」。
 * 比べる物: どちらかに無い / 効果の数 / 部位と文 (数字を除いた形) / 数字。違いは推し量らず並べる。
 * 12-18 (#17、解析君): 0.4 の表 (stage-runes.json をじかに) と 11-05 の写し (data-cache/poe2db-extra) を読んでいたのを 1.0 に。
 *
 *   node scripts/audit-poe2db-runes.mjs [--page <Augment.html>]   既定は一番新しい data-cache/poe2db-lists-<日付>/jp/Augment.html
 *   → data-cache/poe2db-rune-audit.json と標準出力の集計
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundleEntry } from "./_bundle-ts.mjs";
import { argOf } from "./_poe2db-common.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const newestList = () => readdirSync(resolve(ROOT, "data-cache")).filter((d) => /^poe2db-lists-\d{4}-\d{2}-\d{2}$/.test(d)).sort().reverse()
  .map((d) => `data-cache/${d}/jp/Augment.html`).find((f) => existsSync(resolve(ROOT, f)));
const PAGE = resolve(ROOT, argOf("page", newestList() ?? ""));
const OUT = resolve(ROOT, "data-cache/poe2db-rune-audit.json");
if (!PAGE.endsWith(".html") || !existsSync(PAGE)) { console.log("回らなかった: poe2db の Augment の写しが無い (pnpm poe2db:crawl で data-cache/poe2db-lists-<日付>/jp/Augment.html を取るか --page)"); process.exit(1); }
const { RUNES_RAW: RUNES } = await bundleEntry("scripts/_audit-poe2db-runes-entry.ts");
const html = readFileSync(PAGE, "utf8");
const plain = (s) => String(s).replace(/<br\s*\/?>/g, " / ").replace(/<[^>]+>/g, "").replace(/&#039;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const shape = (s) => plain(s).replace(/[0-9.()+\-%—\s]+/g, "").replace(/：/g, ":");
const nums = (s) => [...plain(s).matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
/** poe2db の隠れた stat の行 (英小文字の内部名 + [値]) */
const hidden = (t) => /^[a-z][a-z0-9_ %+\-]*\[[^\]]*\]$/.test(t);
const nameOfHref = (h) => decodeURIComponent(h).replace(/_/g, " ");

const db = new Map();
for (const p of html.split('<div class="flex-grow-1 ms-2"><a class="whiteitem').slice(1)) {
  const a = /href="([^"]+)">([^<]+)<\/a>/.exec(p);
  if (!a) continue;
  const end = p.indexOf('<div class="col">');
  const body = end > 0 ? p.slice(0, end) : p;
  const lines = [...body.matchAll(/<div class="implicitMod">([\s\S]*?)<\/div>/g)].map((m) => plain(m[1]));
  if (!lines.length) continue;
  db.set(nameOfHref(a[1]), { ja: plain(a[2]), lines });
}

/** 部位の札: こちらの catJa は英語のままの物がある (Boots)。poe2db の日本語に揃えて比べる (札の中身の照らしではない) */
const CAT_JA = { "Boots": "靴", "Gloves": "手袋", "Helmet": "兜", "Body Armour": "鎧", "Shield": "盾", "Buckler": "バックラー", "Sceptre": "セプター", "Focus": "フォーカス", "Quiver": "矢筒", "Ring": "指輪", "Amulet": "アミュレット", "Belt": "ベルト", "Wand": "ワンド", "Staff": "スタッフ", "Bow": "弓", "Crossbow": "クロスボウ", "Spear": "スピア", "Quarterstaff": "クォータースタッフ", "One Hand Mace": "片手メイス", "Two Hand Mace": "両手メイス", "Talisman": "タリスマン" };
const catOf = (c) => CAT_JA[c] ?? c;
const r = { onlyEngine: [], onlyDb: [], count: [], text: [], values: [], hidden: 0, same: 0 };
const byJa = new Map(Object.entries(RUNES).map(([en, x]) => [x.ja, en]));
const seen = new Set();
for (const [en, d] of db) {
  const key = RUNES[en] ? en : byJa.get(d.ja);
  if (!key) { r.onlyDb.push(`${en} (${d.ja}) | ${d.lines.join(" / ")}`); continue; }
  seen.add(key);
  // 「部位: 効果, 効果」を「部位 | 効果」の粒に分けて順を問わず比べる (区切りは「、」「, 」「 / 」・改行で揺れる。並びも揺れる)
  const atoms = (lines) => lines.flatMap((l) => {
    const i = l.indexOf(": ");
    const cat = i > 0 ? l.slice(0, i) : "", rest = i > 0 ? l.slice(i + 2) : l;
    return rest.split(/、|, | \/ |\n/).map((x) => x.trim()).filter(Boolean).map((x) => ({ cat, x }));
  });
  const dbAtoms = atoms(d.lines);
  const hiddenAtoms = dbAtoms.filter((a) => hidden(a.x));
  r.hidden += hiddenAtoms.length;
  const left = dbAtoms.filter((a) => !hidden(a.x));
  const ours = atoms(RUNES[key].effects.map((e) => `${catOf(e.catJa)}: ${e.ja}`));
  let bad = false;
  const miss = [];
  for (const o of ours) {
    const i = left.findIndex((a) => a.cat === o.cat && shape(a.x) === shape(o.x));
    if (i < 0) { miss.push(`${o.cat}: ${o.x}`); continue; }
    const a = left.splice(i, 1)[0];
    if (nums(a.x).join(",") !== nums(o.x).join(",")) { r.values.push(`${key} | db: ${a.cat}: ${a.x} | こちら: ${o.cat}: ${o.x}`); bad = true; }
  }
  if (miss.length || left.length) { r.text.push(`${key} | こちらだけ: ${miss.join(" / ") || "—"} | db だけ: ${left.map((a) => `${a.cat}: ${a.x}`).join(" / ") || "—"}`); bad = true; }
  if (!bad) r.same++;
}
for (const [en, x] of Object.entries(RUNES)) if (!seen.has(en)) r.onlyEngine.push(`${en} (${x.ja}, ${x.kind}${x.available === false ? "、今のゲームに無い" : ""})`);
const total = { db: db.size, engine: Object.keys(RUNES).length, same: r.same, onlyEngine: r.onlyEngine.length, onlyDb: r.onlyDb.length, count: r.count.length, text: r.text.length, values: r.values.length, hidden: r.hidden };
const page = relative(ROOT, PAGE).replace(/\\/g, "/");
writeFileSync(OUT, JSON.stringify({ generated: new Date().toISOString(), page, total, ...r }, null, 1));
console.log(`写し ${page}`, total, `→ ${OUT}`);
