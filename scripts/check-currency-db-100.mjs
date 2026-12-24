#!/usr/bin/env node
/**
 * check-currency-db-100.mjs — カレンシーの説明 (英語) を poe2db 1.0 の品の頁と比べる (スイッチ client100 の紙用)
 *
 * オーナー 12-11「dbに全て形合わせてくれ」= 説明の形の正は poe2db、日本語はクライアント (ブラック 269 経由)。
 * 今の辞書 (currency-hover-en.json) に 1.0 の重ね (currency-hover-100-en.json) を足した物と、poe2db の品の頁 (us) の
 * スタック・説明・付く MOD の一覧を、言葉の印 ([a|b] → b)・ダッシュ・空白をならして比べる。違いは --out の JSON と標準出力へ。
 * --fix を付けると、違う品の英語の説明 (e)・スタック (s) を poe2db の文にして currency-hover-100-en.json に書く (日本語は替えない)。
 * 日本語の重ね (currency-hover-100-ja.json) の付く MOD の行に英語が残ると落ちる (12-17 ジン: 錯乱のエッセンスの「鎧に付く」が英語のまま出ていた)。
 * --fix は残った行を poe2db の jp の品の頁 (同じ日付の /jp、同じ並びの行) から入れる。開発用の品 ([DNT]) は見ない。
 * 写しの既定は控え (scripts/check-currency-db-100.baseline.json の dir)。--save を付けると、違う品が 0 の時だけ控えの dir を今の --dir にする。
 *   node scripts/check-currency-db-100.mjs [--dir data-cache/poe2db-currency-<日付>/us (既定は控えの dir)] [--out <json>] [--fix] [--save]
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { argOf } from "./_poe2db-common.mjs";

const ROOT = resolve(import.meta.dirname, "..");
// 写しの既定 = 控えの dir (日付を手で書かない。check-all.mjs も同じ所を読む、監査部長 12-14。check-poe2db-100 と同じ形 791ab4bba)
const BASE = resolve(ROOT, "scripts/check-currency-db-100.baseline.json");
const DIR_REL = argOf("dir", (() => { try { return JSON.parse(readFileSync(BASE, "utf8")).dir || ""; } catch { return ""; } })());
if (!DIR_REL) { console.log(`写しが決まらない (控え ${BASE} に dir が無い)。--dir data-cache/poe2db-currency-<日付>/us を付けて回す`); process.exit(1); }
const DIR = resolve(ROOT, DIR_REL);
if (!existsSync(DIR)) { console.log(`写しが無い (${DIR_REL})。poe2db の 1.0 の品の頁を取ってから回す`); process.exit(1); }
const J = (p) => JSON.parse(readFileSync(resolve(ROOT, p), "utf8"));
const OVER = "src/i18n/currency-hover-100-en.json";
const base = J("src/i18n/currency-hover-en.json"), over = existsSync(resolve(ROOT, OVER)) ? J(OVER) : {};
const now = { ...base };
for (const [k, v] of Object.entries(over)) now[k] = { ...(base[k] ?? {}), ...v };
const byName = new Map(Object.entries(now).map(([k, v]) => [v.n, k]));

const plain = (s) => s.replace(/\[([^\]|]*\|)?([^\]]*)\]/g, "$2").replace(/[—–]/g, "-").replace(/\s*-\s*/g, "-").replace(/\s+/g, " ").replace(/\s*%/g, "%").trim().toLowerCase();
const text = (h) => h.replace(/<br[^>]*>/g, "\n").replace(/<\/div>/g, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;?/g, " ").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
/** 品の頁 → { s, e[], g[] } (一番上の品の塊だけ) */
function parse(h) {
  const at = h.indexOf("Stack Size:");
  if (at < 0) return null;
  const end = h.indexOf('class="tab-content"', at);
  const block = h.slice(at, end > 0 ? Math.min(end, at + 40000) : at + 20000);
  const lines = text(block).split("\n").map((l) => l.trim()).filter(Boolean);
  const s = /^Stack Size: (.+)$/.exec(lines[0])?.[1]?.trim();
  const e = [], g = [];
  for (const l of lines.slice(1)) {
    if (/^(Place into|Right click|Shift click|Can be used|Item Level|Requires|Level \d)/i.test(l) && !e.length) continue;
    if (/^[A-Z][A-Za-z ]{1,24}: /.test(l) && !/^(Requires|Stack Size)/.test(l)) g.push(l);
    else if (!g.length && e.length < 8) e.push(l);
    else break;
  }
  return { s, e, g };
}
const res = { checked: 0, same: 0, noEntry: [], stack: [], desc: [], list: [] };
const fixes = {};
for (const f of readdirSync(DIR).filter((x) => x.endsWith(".html"))) {
  const h = readFileSync(resolve(DIR, f), "utf8");
  const name = /<title>([^<-]+?) - PoE2DB/.exec(h)?.[1]?.trim() ?? f.replace(/\.html$/, "").replace(/_/g, " ");
  const d = parse(h);
  if (!d) continue;
  const key = byName.get(name);
  if (!key) { res.noEntry.push(name); continue; }
  res.checked++;
  const cur = now[key];
  let differ = false;
  if (d.s && cur.s && plain(d.s) !== plain(cur.s)) { res.stack.push(`${name}: 今 ${cur.s} / poe2db ${d.s}`); differ = true; (fixes[key] ??= {}).s = d.s; }
  const ce = plain((cur.e ?? []).join(" ")), de = plain(d.e.join(" "));
  // 液体はマップに入れた時の効果の行が poe2db で前に付く = クラフトの文が末尾で同じなら同じ
  if (de && !de.startsWith(ce) && !ce.startsWith(de) && !de.endsWith(ce)) { res.desc.push(`${name}: 今「${(cur.e ?? []).join(" ").replace(/\[([^\]|]*\|)?([^\]]*)\]/g, "$2")}」 / poe2db「${d.e.join(" ")}」`); differ = true; (fixes[key] ??= {}).e = d.e; }
  if (d.g.length && cur.g) {
    const cg = new Set(cur.g.flatMap((x) => x.l.map((l) => plain(`${x.h}: ${l}`))));
    const miss = d.g.filter((l) => !cg.has(plain(l)));
    if (miss.length) { res.list.push(`${name}: poe2db にあって今に無い ${miss.length} 行 (例 ${miss[0]})`); differ = true; (fixes[key] ??= {}).g = d.g; }
  }
  if (!differ) res.same++;
}
console.log(`比べた ${res.checked}・同じ ${res.same}・スタック ${res.stack.length}・説明 ${res.desc.length}・一覧 ${res.list.length}・辞書に無い名前 ${res.noEntry.length}`);
for (const l of [...res.stack, ...res.desc, ...res.list].slice(0, 30)) console.log("  " + l.slice(0, 260));
const OVER_JA = "src/i18n/currency-hover-100-ja.json";
const HAS_JA = /[\u3040-\u30ff\u4e00-\u9fff]/;
/** 日本語の重ねで、付く MOD の行に日本語の無い所 (key・組・行の番号) */
const englishLines = (ja) => Object.entries(ja).flatMap(([k, v]) => ((v.n ?? "").startsWith("[DNT]") ? [] : (v.g ?? []).flatMap((g, gi) => g.l.flatMap((l, li) => (HAS_JA.test(l) ? [] : [{ k, gi, li, l }])))));
/** poe2db の jp の品の頁の「付く先: 行」を頁の並びで */
function jaListOf(k) {
  const name = now[k]?.n;
  const path = name && resolve(DIR, "../jp", `${name.replace(/ /g, "_")}.html`);
  if (!path || !existsSync(path)) return [];
  const h = readFileSync(path, "utf8"), at = h.indexOf("スタック数:");
  if (at < 0) return [];
  const lines = text(h.slice(at, at + 20000)).split("\n").map((l) => l.trim()).filter(Boolean).slice(1);
  const out = [];
  for (const l of lines) {
    const m = /^([^:：]{1,24})[:：] (.+)$/.exec(l);
    if (m) out.push(m[2].replace(/—/g, "-"));
    else if (out.length) break;
  }
  return out;
}
const out = argOf("out", "");
if (out) writeFileSync(out, JSON.stringify(res, null, 1));
if (process.argv.includes("--fix")) {
  // 一覧 (g) は poe2db の行で作り直す。日本語: 見出しは今の辞書の英語 ⇔ 日本語の組から、行はクライアント 1.0 の MOD の文 (英語の形が同じ物) に値を入れる
  const baseJa = J("src/i18n/currency-hover-ja.json"), overJa = existsSync(resolve(ROOT, OVER_JA)) ? J(OVER_JA) : {};
  const nowJa = { ...baseJa }; for (const [k, v] of Object.entries(overJa)) nowJa[k] = { ...(baseJa[k] ?? {}), ...v };
  const headJa = new Map();
  for (const [k, v] of Object.entries(now)) { const j = nowJa[k]; if (v.g && j?.g?.length === v.g.length) v.g.forEach((x, i) => headJa.set(x.h, j.g[i].h)); }
  const DM = "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11/mods100";
  const MEN = JSON.parse(readFileSync(`${DM}/mods.en.json`, "utf8")), MJA = JSON.parse(readFileSync(`${DM}/mods.ja.json`, "utf8"));
  const NUM = /\(?-?\d+(?:\.\d+)?(?:[-—]-?\d+(?:\.\d+)?)?\)?/g;
  const shape = (t) => t.replace(/\[([^\]|]*\|)?([^\]]*)\]/g, "$2").replace(NUM, "#").replace(/\s+/g, " ").trim().toLowerCase();
  const jaOf = new Map();
  for (const [id, v] of Object.entries(MEN)) if (v.domain === "item" && v.text && MJA[id]?.text && !v.text.includes("\n") && !jaOf.has(shape(v.text))) jaOf.set(shape(v.text), MJA[id].text);
  const noJa = [];
  const lineJa = (en) => {
    const ja = jaOf.get(shape(en));
    if (!ja) { noJa.push(en); return en; }
    const vals = en.match(NUM) ?? [];
    let i = 0;
    return ja.replace(NUM, (m) => (i < vals.length ? vals[i++] : m));
  };
  for (const [k, v] of Object.entries(fixes)) {
    const en = { ...v }, ja = {};
    if (v.g) {
      const groups = [];
      for (const l of v.g) {
        const at = l.indexOf(": "), h = l.slice(0, at), line = l.slice(at + 2).replace(/—/g, "-");
        const g = groups.find((x) => x.h === h) ?? (groups.push({ h, l: [] }), groups[groups.length - 1]);
        g.l.push(line);
      }
      en.g = groups;
      ja.g = groups.map((x) => ({ h: headJa.get(x.h) ?? `${x.h}に付く`, l: x.l.map(lineJa) }));
    }
    // 重ね表は品ごとに丸ごと置き換える (currency-hover.ts) = 今の品の全部に違う所を重ねて書く
    over[k] = { ...now[k], ...en };
    if (ja.g) overJa[k] = { ...(nowJa[k] ?? { n: now[k].n }), ...ja };
  }
  // クライアントに訳の無い行は jp の頁の同じ番目の行から (行の数が英語の一覧と同じ時だけ)
  for (const x of englishLines(overJa)) {
    const groups = overJa[x.k].g, ja = jaListOf(x.k);
    if (ja.length !== groups.reduce((n, g) => n + g.l.length, 0)) continue;
    const at = groups.slice(0, x.gi).reduce((n, g) => n + g.l.length, 0) + x.li;
    if (HAS_JA.test(ja[at])) groups[x.gi].l[x.li] = ja[at];
  }
  writeFileSync(resolve(ROOT, OVER), JSON.stringify(over) + "\n");
  writeFileSync(resolve(ROOT, OVER_JA), JSON.stringify(overJa) + "\n");
  console.log(`→ ${OVER}・${OVER_JA} に ${Object.keys(fixes).length} 品 (日本語の無い行 ${noJa.length}: ${noJa.slice(0, 8).join(" / ")})`);
}
// 見張り (check-all、監査部長 12-11 の案): --fix 無しで回した時、説明・スタック・一覧が poe2db 1.0 と違う品が 1 つでもあれば落ちる (今は 0。辞書に無い名前は知らせだけ)。直すのは --fix
if (!process.argv.includes("--fix") && res.stack.length + res.desc.length + res.list.length) { console.log(`NG: poe2db 1.0 と違う品 (--fix で直す)${process.argv.includes("--save") ? "。控えは進めない" : ""}`); process.exit(1); }
// 日本語の欠け: 上の --fix の後のファイルを読む
// jp にも訳が無い行 (英語のまま出すと決めた物、E-01)。訳が出たら外す
const JP_EN = new Set(["essenceofthesanguar Empowered Spells inflict Corrupted Blood on Hit equal to (20-30)% of Damage Dealt"]); // 12-24 poe2db jp も英語
const left = englishLines(existsSync(resolve(ROOT, OVER_JA)) ? J(OVER_JA) : {}).filter((x) => !JP_EN.has(`${x.k} ${x.l}`));
for (const x of left) console.log(`  日本語の欄が英語: ${x.k} ${x.l}`);
if (left.length) { console.log(`NG: 日本語の欄に英語の行 ${left.length} (--fix で poe2db jp から。jp に訳が無い行は台本に明かして外す)`); process.exit(1); }
// 控えを進める (違う品が 0 の時だけ。--fix と一緒の時は直した後に回し直してから)
if (process.argv.includes("--save") && !process.argv.includes("--fix")) {
  const rel = DIR_REL.replace(/\\/g, "/").replace(/\/+$/, "");
  const old = (() => { try { return JSON.parse(readFileSync(BASE, "utf8")); } catch { return {}; } })();
  writeFileSync(BASE, JSON.stringify({ ...old, saved: /(\d{4}-\d{2}-\d{2})/.exec(rel)?.[1] ?? new Date().toLocaleDateString("sv-SE"), dir: rel }, null, 1) + "\n");
  console.log(`控えを進めた: ${rel} (${BASE})`);
}
