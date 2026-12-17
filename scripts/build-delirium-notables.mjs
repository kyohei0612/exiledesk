#!/usr/bin/env node
/**
 * build-delirium-notables.mjs — 錯乱のエッセンスの「ランダムなノータブルを割り当てる」と注油 (anoint.ts) のノータブルの一覧 (src/data/delirium-notables.json)。
 *
 * 10-17 は poe2db /jp/Notable から手で作った (台本なし)。12-17 (監査 pre100 #10) に 1.0 の頁から作り直す台本にした:
 *   - poe2db の /us/Notable の「Notable Passive」の札 (タイムレスジュエルの札は外す) のうち、液化した感情 (Liquid Emotions) のレシピがある物
 *     (アセンダンシーのノータブルにはレシピが無いので、これで「アセンダンシー以外」になる)
 *   - 英語名は poe2db の us の表示名 (前の表はアポストロフィの抜けた名前が混ざっていた: Bears Roar → Bear's Roar)
 *   - 日本語名は poe2db の jp (同じ頁の slug で結ぶ)。jp に無い物はクライアント 1.0.0.1 の PassiveSkills (英日の同じ行) で 1 つに決まる物
 * 入力: data-cache/poe2db-notable-<日付>/{us,jp}.html (poe2db の /us/Notable・/jp/Notable の写し)、datamine の tables/{English,Japanese}/PassiveSkills.json
 * Usage: node scripts/build-delirium-notables.mjs [写しの所] [datamine の所]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = resolve(ROOT, process.argv[2] ?? "data-cache/poe2db-notable-2026-12-17");
const DM = (process.argv[3] ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11").replace(/\\/g, "/").replace(/\/$/, "");

/** 頁の最初の札 (Notable Passive) の項目: slug → { name, liquid } */
function parse(file) {
  let s = readFileSync(resolve(SRC, file), "utf8");
  const a = s.search(/<div id="[^"]*" class="tab-pane fade show active">/);
  const b = s.indexOf('class="tab-pane fade">', a + 1);
  s = s.slice(a, b > a ? b : undefined);
  const out = new Map();
  for (const c of s.split('<div class="col">').slice(1)) {
    const m = /<div class="flex-grow-1[^>]*>.*?<a [^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/s.exec(c);
    if (!m) continue;
    out.set(m[1].replace(/^\/(us|jp)\//, ""), { name: m[2].trim(), liquid: /Liquid_[A-Z]/.test(c) });
  }
  return out;
}
const us = parse("us.html");
const jp = parse("jp.html");
const E = JSON.parse(readFileSync(`${DM}/tables/English/PassiveSkills.json`, "utf8"));
const J = JSON.parse(readFileSync(`${DM}/tables/Japanese/PassiveSkills.json`, "utf8"));
const client = new Map();
E.forEach((r, i) => { if (!r.Name || !J[i]?.Name) return; if (!client.has(r.Name)) client.set(r.Name, new Set()); client.get(r.Name).add(J[i].Name); });

const list = [];
const noJa = [];
for (const [slug, v] of us) {
  if (!v.liquid) continue;
  const c = client.get(v.name);
  const ja = jp.get(slug)?.name ?? (c?.size === 1 ? [...c][0] : undefined);
  if (!ja) { noJa.push(v.name); continue; }
  list.push({ en: v.name, ja });
}
list.sort((x, y) => x.en.localeCompare(y.en));
const head = `錯乱のエッセンスの「ランダムなノータブルパッシブスキルを割り当てる」と注油で選ぶノータブル。poe2db の /us/Notable (${SRC.replace(/^.*poe2db-notable-/, "").replace(/[\\/].*$/, "")}、1.0) の Notable Passive のうち液化した感情のレシピがある物 (アセンダンシーには無い)。日本語は poe2db の /jp、無い物はクライアント 1.0.0.1。scripts/build-delirium-notables.mjs が作る (手で書かない)。どれが選ばれうるかは poe2db にも無いので仮 (等しく 1 つ)`;
writeFileSync(resolve(ROOT, "src/data/delirium-notables.json"), `{"_":${JSON.stringify(head)},"list":[${list.map((x) => JSON.stringify(x)).join(",\n")}]}\n`);
console.log(`delirium-notables: ${list.length} (日本語名が決まらず外した ${noJa.length}${noJa.length ? ": " + noJa.join(", ") : ""})`);
