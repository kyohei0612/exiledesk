#!/usr/bin/env node
/**
 * build-mtx-web.mjs — Web の「PoE2 で使える PoE1 のスキン」の一覧のデータ (2026-10-25)
 *
 * オーナー「スキン PoE2 で使える PoE1 スキン一覧みたいな奴、それだけでいいから。DB 調べって話と責任持てませんって話で」。
 * 元はアプリの src/services/mtx/mtx.json (クライアントの MtxTypes の列 19 = PoE1 / 20 = PoE2、build-mtx-from-client.mjs) のうち両方で使える物 (p = 3)。
 * 裏取りは poe2db の Microtransactions の一覧 (PoE2 で使える物だけが載る。英 /us・日 /jp の 2 ページ):
 *   一覧に英語名がある物だけ出す (名前は poe2db の日英)。無い物は出さない (10-25 オーナー)。PoE2 で出た物も外す (下の poe2Born)。
 *   PoE1 で使えるかは poe2db に書いていないのでクライアントの列 19 だけ。
 * 種類 k はクライアントの MicrotransactionCategory (日本語名は kinds)。英語名は poe2db の一覧の種類の札がその種類の 6 割以上で同じ時だけ、それ以外は null。
 *   種類ではない札 (シリーズの Race Rewards・別の種類の Pet) は英語名にしない (NOT_KIND)。
 *   node scripts/build-mtx-web.mjs [--fetch]   (--fetch で poe2db の 2 ページを取り直す、ふだんは data-cache/poe2db-mtx の写し)
 *   out: src/data/mtx-poe1-in-poe2.json (items[].r = ExileDesk に登録した回。前の出力から引き継ぐので、出力を消してから回さない)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = resolve(ROOT, "data-cache/poe2db-mtx");
const OUT = resolve(ROOT, "src/data/mtx-poe1-in-poe2.json");
const UA = { "User-Agent": "ExileDesk/0.1 mtx-check (+https://github.com/kyohei0612/exiledesk)" };

async function page(lang) {
  const file = resolve(CACHE, `mtx-${lang}.html`);
  if (process.argv.includes("--fetch") || !existsSync(file)) {
    mkdirSync(CACHE, { recursive: true });
    const r = await fetch(`https://poe2db.tw/${lang}/Microtransactions`, { headers: UA });
    if (!r.ok) throw new Error(`poe2db ${lang} ${r.status}`);
    writeFileSync(file, await r.text());
    await new Promise((ok) => setTimeout(ok, 2000));
  }
  return readFileSync(file, "utf8");
}

const unescape = (s) => s.replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();

/** 一覧の 1 件 = <a class="MTXTypes" href="slug">名前</a> の後に種類・シリーズの札 (無い物もある) */
function parse(html) {
  const out = new Map();
  const re = /<div class="fw-bold"><a class="MTXTypes" href="([^"]+)">([^<]*)<\/a><\/div><div>(<div class="property">(.*?)<\/div>)?/g;
  for (const m of html.matchAll(re)) {
    const tags = [...(m[4] ?? "").matchAll(/<a href="[^"]+">([^<]*)<\/a>/g)].map((x) => unescape(x[1]));
    out.set(m[1], { name: unescape(m[2]), tags });
  }
  return out;
}

/** poedb (PoE1 の DB) のページ。写しは data-cache/poe2db-mtx/packs (--fetch で取り直す) */
async function poedb(name) {
  const file = resolve(CACHE, "packs", `${name}.html`);
  if (process.argv.includes("--fetch") || !existsSync(file)) {
    mkdirSync(dirname(file), { recursive: true });
    const r = await fetch(`https://poedb.tw/us/${name}`, { headers: UA });
    if (!r.ok) throw new Error(`poedb ${name} ${r.status}`);
    writeFileSync(file, await r.text());
    await new Promise((ok) => setTimeout(ok, 2000));
  }
  return readFileSync(file, "utf8");
}
const mtxNames = (html) => [...html.matchAll(/<a class="MTXTypes"[^>]*>([^<]+)<\/a>/g)].map((m) => unescape(m[1]).toLowerCase());

/**
 * PoE2 で出た物 (外す。2026-10-25 オーナー「PoE2 産の物は表示無しで OK、持ってる PoE1 のスキンを PoE2 で使いたいってだけ」)。
 * クライアントの列 19 は PoE2 で出た物にも立つので、出どころで分ける:
 *   ① poedb の PoE2 のサポーターパック 4 つの中身 (PoE1 のパックは Mercenaries of Trarthus 3.26・Keepers of the Flame 3.27・Mirage 3.28・Curse of the Allflame 3.29、どれもページに PoE1 の版)
 *   ② poedb の Supporter pack のページの、PoE2 の版の Launch / Livestream の報酬の表 (The Game Awards 2025 はドルイドの物)
 *   ③ クライアントの札 (ShopTag) が PoE2 の版の名前の物
 *   ④ 名前に Dodge Roll (ドッジロールは PoE2 だけの動き。PoE1 の同じ種類は水銀フラスコのエフェクト)
 *   ⑤ ①の名前の言い方が違うだけの物 (poedb の Return of the Ancients の店の説明に Storm of Divinity の portal・Bloodreaver の charges)
 */
const P2_PACKS = ["Path_of_Exile_2_Early_Access", "Rise_of_the_Abyssal", "Last_of_the_Druids", "Return_of_the_Ancients", "Full_Release"];
const P2_REWARD = /^(Path of Exile 2|Dawn of the Hunt|The Third Edict|The Last of the Druids|Return of the Ancients|The Game Awards)/i;
const P2_TAGS = new Set(["Path of Exile 2 早期アクセス", "Dawn of the Hunt", "サードエディクト", "ラストオブドルイド", "Return of the Ancients", "Path of Exile 2 正式リリース"]);
const P2_NAMES = new Set(["storm of divinity portal effect", "bloodreaver charges effect"]);
const p2Pack = new Set();
for (const p of P2_PACKS) for (const n of mtxNames(await poedb(`${p}_supporter_pack`))) p2Pack.add(n);
for (const row of (await poedb("Supporter_pack")).match(/<tr.*?<\/tr>/gs) ?? []) {
  const head = unescape((row.match(/<td[^>]*>(.*?)<\/td>/s)?.[1] ?? "").replace(/<[^>]+>/g, ""));
  if (P2_REWARD.test(head)) for (const n of mtxNames(row)) p2Pack.add(n);
}
const poe2Born = (it) => (p2Pack.has(it.en.toLowerCase()) ? "pack" : P2_TAGS.has(it.t) ? "tag" : /Dodge Roll/i.test(it.en) ? "dodge" : P2_NAMES.has(it.en.toLowerCase()) ? "store" : null);

/**
 * 出どころ (2026-10-25 オーナー「札と絞り込み付けて」)。強い順に 1 つ (一覧に出すのは c がある物だけ、下の buyable。ショップのまとめ売り sh も残す):
 *   c = ショップの値段 (poedb (PoE1) → 無ければ poe2db の一覧の Cost。店は PoE1 と PoE2 で共通で、両方に値段のある 739 件中 733 件が同じ)
 *   pk = サポーターパックの名前 (poedb のパックのページ 52 枚の中身、または一覧の札「〜 Supporter Packs」「〜 Supporter」)
 *   bx = ミステリーボックスの名前 (poedb の箱のページ 52 枚 packs/box-*.html。10-25 に読んだが箱の値段と説明だけで中身の一覧が無く、今は 0 件。中身の出どころが見つかれば足す)
 *   rr = レースの報酬 (一覧の札 Race Rewards)
 *   上のどれも無い物は scripts/mtx-origin-1216.json (12-16 に外のページで確かめた表)。そこの印: sh = 今もショップのまとめ売り (値段無し)・ch = チャレンジの報酬 (リーグ名)・
 *   vp = Kirac's Vault Pass のシーズン・gv = 配布・イベント・lim = 昔の限定販売・fr = 無料の飾り。表にも無い物は出どころ不明
 */
const listInfo = new Map();
for (const html of [await poedb("Microtransactions"), await page("us")]) {
  for (const m of html.matchAll(/<a class="MTXTypes" href="[^"]+">([^<]*)<\/a><\/div>(.*?)<div class="separator">/gs)) {
    const key = unescape(m[1]).toLowerCase();
    if (listInfo.has(key) && listInfo.get(key).cost != null) continue;
    const cost = m[2].match(/Cost: <span[^>]*>(\d+)<\/span>/);
    const tags = [...(m[2].match(/<div class="property">(.*?)<\/div>/s)?.[1] ?? "").matchAll(/<a href="[^"]+">([^<]*)<\/a>/g)].map((x) => unescape(x[1]));
    listInfo.set(key, { cost: cost ? +cost[1] : null, tags });
  }
}
const packOf = new Map();
for (const f of readdirSync(resolve(CACHE, "packs")).filter((x) => /_(supporter_pack|Starter_Pack)\.html$/i.test(x))) {
  const name = f.replace(/_(supporter_pack|Starter_Pack)\.html$/i, "").replace(/_/g, " ");
  for (const n of mtxNames(readFileSync(resolve(CACHE, "packs", f), "utf8"))) if (!packOf.has(n)) packOf.set(n, name);
}
const boxOf = new Map();
for (const f of readdirSync(resolve(CACHE, "packs")).filter((x) => /^box-.*_Mystery_Box\.html$/.test(x))) {
  const name = f.replace(/^box-/, "").replace(/_Mystery_Box\.html$/, "").replace(/_/g, " ");
  for (const n of mtxNames(readFileSync(resolve(CACHE, "packs", f), "utf8"))) if (!/mystery box/.test(n) && !boxOf.has(n)) boxOf.set(n, name);
}
/** 12-16 に外のページ (公式ショップ・poedb の個別ページ・poewiki) で確かめた出どころ。名前 → 印 1 つ (元と件数は progress/owner-snaps/skins-origin-1216/diff.md) */
const origin1216 = JSON.parse(readFileSync(resolve(ROOT, "scripts/mtx-origin-1216.json"), "utf8"));
const checked = new Map(Object.entries(origin1216.items).map(([en, v]) => [en.toLowerCase(), v]));
/** 一覧の値段が公式ショップの定価と違う物の今の値段 (一覧より先)。同じ名前で色の違う物は絵の番号で */
const priceNow = new Map(Object.entries(origin1216.price).map(([en, c]) => [en.toLowerCase(), c]));
/** 一覧に値段があっても単品で売っていない物 (箱の中身など)。一覧の値段は使わない */
const unsold = new Set(origin1216.unsold.map((en) => en.toLowerCase()));
function originOf(en, a) {
  const key = en.toLowerCase();
  const info = listInfo.get(key);
  if (origin1216.priceByArt[a] != null) return { c: origin1216.priceByArt[a] };
  if (priceNow.has(key)) return { c: priceNow.get(key) };
  if (info?.cost != null && !unsold.has(key)) return { c: info.cost };
  const tag = info?.tags.find((t) => / Supporter( Packs)?$/.test(t));
  if (packOf.has(key) || tag) return { pk: packOf.get(key) ?? tag.replace(/ Supporter( Packs)?$/, "") };
  if (boxOf.has(key)) return { bx: boxOf.get(key) };
  if (info?.tags.includes("Race Rewards")) return { rr: 1 };
  return checked.get(key) ?? {};
}

const us = parse(await page("us"));
const jp = parse(await page("jp"));
const mtx = JSON.parse(readFileSync(resolve(ROOT, "src/services/mtx/mtx.json"), "utf8"));
/**
 * 1.0 で PoE2 でも使えるようになった PoE1 の物 (2026-12-16 スキン部長、オーナー「コスメティックも差分で出して」)。
 * 1.0 のクライアントの MtxTypes で列 20 が true になった 176 件 (mtx.json の 09-29 の表では PoE1 だけ)。
 * mtx.json (アプリの物) と絵は作り直さない (1.0 の表は行の番号がずれ、絵の名前 <行番号>.webp が全部変わるため)。前からある行なので絵はそのまま使える。
 * 1.0 の表で増えた 93 件は出どころ (PoE1 / PoE2) の見分けがまだなので出さない (progress/owner-snaps/skins-diff-1216/diff.md)。
 */
const ok1216 = JSON.parse(readFileSync(resolve(ROOT, "scripts/mtx-poe2-ok-1216.json"), "utf8"));
const nowBoth = new Set(ok1216.items.map((x) => x.toLowerCase()));
for (const it of mtx.items) {
  if (it.p !== 1 || !nowBoth.has(it.en.toLowerCase())) continue;
  it.p = 3;
  // 9-29 の表で種類も絵も無かった 27 件 (PoE2 の側の行が無かった) は 1.0 の表の種類と、1.0 から作った絵 (<前の行番号>.webp)
  const fill = ok1216.fill.items[it.en];
  if (fill && it.c === -1) { it.c = fill.c; it.a = fill.a; }
}
// 1.0 の表で増えた行のうち PoE1 産と見分けた物 (12-16 オーナー「見分けて出す」)。名前・種類・札は 1.0 の表、i は 1.0 の行番号、
// 絵は 1.0 から作り public/mtx-art/<100000 + 1.0 の行番号>.webp (前の行番号の絵と名前がぶつからないように)。見分けの元は diff.md
for (const x of ok1216.add?.items ?? []) if (!mtx.items.some((it) => it.en.toLowerCase() === x.en.toLowerCase())) mtx.items.push({ ...x, p: 3 });
const slugOf = new Map([...us].map(([slug, v]) => [v.name.toLowerCase(), slug]));

/** シリーズの札 → クライアントの表に初めて出た行 (PoE1 だけの物も含めた全部で) */
const seriesFirst = new Map();
for (const it of mtx.items) if (it.t) seriesFirst.set(it.t, Math.min(seriesFirst.get(it.t) ?? Infinity, it.i));

/** 名前か絵が同じ行の分け方 (12-17 オーナー「調べてくれ」): 二重の行は出さない (drop)、別物は名前に添える (add)。行番号の名前が変わったら止める */
const same = JSON.parse(readFileSync(resolve(ROOT, "scripts/mtx-same-1217.json"), "utf8"));
for (const x of [...same.drop, ...same.add, ...same.noArt, ...(same.artFix ?? [])]) {
  const it = mtx.items.find((m) => m.i === x.i);
  if (it?.en !== x.en) throw new Error(`mtx-same-1217.json の行 ${x.i} が ${x.en} でない (${it?.en})`);
}
const dropSame = new Set(same.drop.map((x) => x.i));
const addName = new Map(same.add.map((x) => [x.i, x]));
/** ゲームの表の絵が別の品の物で、正しい絵が無い行は絵を出さない */
const noArt = new Set(same.noArt.map((x) => x.i));
/** ゲームの表の絵が別の品の物で、外 (poedb・公式ショップ) で正しい絵を見つけた行は、その絵 (<a>.webp) に替える */
const artFix = new Map((same.artFix ?? []).map((x) => [x.i, x.a]));
const items = [];
/** items と同じ並びのクライアントのシリーズの札 (ShopTag、一式の見分けに使う。出力には入れない) */
const series = [];
const tagCount = {};
/** 外した物 (理由ごと) */
const dropped = { pack: [], tag: [], dodge: [], store: [], noDb: [] };
for (const it of mtx.items) {
  if (it.p !== 3 || dropSame.has(it.i)) continue;
  const why = poe2Born(it);
  if (why) { dropped[why].push(it.en); continue; }
  const slug = slugOf.get(it.en.toLowerCase()) ?? null;
  // poe2db の一覧に無い物は出さない (2026-10-25 オーナー「DB に無ければそもそも表示無くていい」)
  if (!slug) { dropped.noDb.push(it.en); continue; }
  const row = { en: us.get(slug).name, ja: jp.get(slug)?.name ?? it.ja, k: it.c, slug };
  if (it.a != null && !noArt.has(it.i)) row.a = it.a;
  // 発売の順の目安 (大きいほど新しい。2026-10-25 オーナー「上から発売日が近い順」): シリーズの札がある物は、そのシリーズがクライアントの表に初めて出た行 + 自分の行の小数。
  // 表の行は後から足された物が後ろに付くので、行そのままより札の初めの行の方が発売の順に合う (poedb の 7 つのパックの発売日の順と合うのを見た)。札の無い物は日付が分からないので無し (最後)
  if (it.t) row.o = seriesFirst.get(it.t) + it.i / 100000;
  Object.assign(row, originOf(it.en, it.a));
  if (artFix.has(it.i)) row.a = artFix.get(it.i); // 札は元の絵の番号で引いた後に替える
  const add = addName.get(it.i); // 出どころは元の名前で引いた後に添える
  if (add) { row.ja += ` (${add.ja})`; row.en += ` (${add.enAdd})`; }
  items.push(row);
  series.push(it.t ?? "");
  {
    const t = (tagCount[it.c] ??= {});
    const key = `${us.get(slug).tags[0] ?? ""}\t${jp.get(slug)?.tags[0] ?? ""}`;
    t[key] = (t[key] ?? 0) + 1;
  }
}

/**
 * 登録の回 r (2026-12-16 オーナー「エグザイルデスクに登録された順に」)。値 = YYMMDD のあとにその日の何回目 (1 始まり) の 1 桁。大きいほど新しい。
 * 前の出力にある物 (鍵 slug|k) は前の値のまま、無い物は今回の回。今日の回がもう前の出力にあれば、その次の番号。
 * 一度一覧から消えて戻った物と、poe2db でページ名が変わった物は、今回の回になる。
 */
const keyOf = (x) => `${x.slug}|${x.k}`;
const before = new Map(existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")).items.map((x) => [keyOf(x), x.r]) : []);
const now = new Date();
const today = ((now.getFullYear() % 100) * 10000 + (now.getMonth() + 1) * 100 + now.getDate()) * 10;
const round = Math.max(today, ...[...before.values()].filter((r) => r > today && r < today + 10)) + 1;
for (const it of items) it.r = before.get(keyOf(it)) ?? round;

const NOT_KIND = new Set(["Race Rewards", "Pet"]);
const kinds = {};
for (const c of [...new Set(items.map((x) => x.k))].sort((a, b) => a - b)) {
  const t = tagCount[c] ?? {};
  const total = Object.values(t).reduce((a, b) => a + b, 0);
  const [top, n] = Object.entries(t).sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  const tag = top.split("\t")[0];
  const en = total && n / total >= 0.6 && tag && !NOT_KIND.has(tag) ? tag : null;
  kinds[c] = { ja: mtx.cats[c] ?? null, en };
}

/**
 * 一式 (2026-10-25 オーナー「同じ種類の一式はもう一式としてまとめちゃっていい」「インシネレーターの幻影ポータル・武器・翼・フレーム・武器エフェクトも一式で」)。
 * poe2db に一式の分けは無いので、英語名の頭 (語の区切り) が同じで、クライアントのシリーズの札 (ShopTag) も同じ物が 3 つ以上で一式。
 * 札の無い物 (隠れ家の家具など) と札の違う物 (Arcane の防具と Arcane Golem のポータルなど) は混ぜない。頭は長い方を先に取る (Sin と Sin and Innocence は別)。
 * 種類が 2 つ以上ある物だけ (同じ種類の段違い・色違いは一式にしない)。
 * 出力: sets = [{ en, ja, main (代表の items の番号: 鎧 → 背面 → 初めの物) }]、items[].s = 入っている一式の番号、items[].o = 発売の順の目安 (無い物は日付不明)
 */
/** 一式の頭にしない言葉 (Alternate Art = レースの報酬の別絵で、一式ではない) */
const STOP = new Set(["The", "A", "An", "Alternate", "Alternate Art"]);
const prefixes = (en) => { const w = en.split(" "); return w.slice(0, -1).map((_, i) => w.slice(0, i + 1).join(" ")).reverse(); };
const count = new Map();
items.forEach((x, i) => { if (!series[i]) return; for (const p of prefixes(x.en)) { const key = `${series[i]}\t${p}`; count.set(key, (count.get(key) ?? 0) + 1); } });
const setOf = new Map();
items.forEach((x, i) => {
  if (!series[i]) return;
  const p = prefixes(x.en).find((q) => !STOP.has(q) && (count.get(`${series[i]}\t${q}`) ?? 0) >= 3);
  if (p) setOf.set(i, `${series[i]}\t${p}`);
});
// 長い頭に取られて 3 つ未満になった一式は外す
const members = new Map();
for (const [i, key] of setOf) (members.get(key) ?? members.set(key, []).get(key)).push(i);
const lcp = (a) => { let s = a[0]; for (const t of a) while (!t.startsWith(s)) s = s.slice(0, -1); return s; };
const sets = [];
for (const [key, idx] of members) {
  // 種類が 1 つだけ (フレームの段違い・同じペットの色違い・隠れ家の家具など) は一式にしない
  if (idx.length < 3 || new Set(idx.map((i) => items[i].k)).size < 2) continue;
  const en = key.split("\t")[1];
  // 日本語は部品の名前の頭 (日本語の付け方がばらばらで 1 文字しか揃わない時はシリーズの札の名前。例 Celestial = 天体)
  const head = lcp(idx.map((i) => items[i].ja)).replace(/[の・\s-]+$/, "");
  const ja = head.length >= 2 ? head : key.split("\t")[0];
  for (const i of idx) items[i].s = sets.length;
  sets.push({ en, ja, tag: key.split("\t")[0], idx });
}
// 別のシリーズで英語の頭が同じ一式 (Verdant と Verdant Magus) は、シリーズの札の名前を持つ方を長い頭で呼ぶ
for (const t of sets) {
  if (t.tag === t.ja || !sets.some((u) => u !== t && u.en === t.en)) continue;
  const longer = new Map();
  for (const i of t.idx) for (const p of prefixes(items[i].en)) if (p.startsWith(`${t.en} `)) longer.set(p, (longer.get(p) ?? 0) + 1);
  const best = [...longer].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0];
  if (best) { t.en = best[0]; t.ja = t.tag; }
}

/**
 * 一覧に出すのは店で買える物 (ショップの値段 c がある物と、今もショップのまとめ売り sh の物) だけ (2026-12-17 オーナー「一覧から外す」)。
 * 一式の分け方と名前・種類の英語名は外す前の全部で決めてから、一式は買える部品だけ残す (部品が 0 の一式は外す)。
 * 外した物の名前は REMOVED に書く (札の名前は originOf の印)
 */
const buyable = (x) => x.c != null || x.sh != null;
const shop = items.filter(buyable);
const shopSets = [];
const goneSets = [];
for (const t of sets) {
  const parts = t.idx.map((i) => items[i]).filter(buyable);
  if (!parts.length) { goneSets.push(t); continue; }
  // 代表の部品 = 鎧 → 背面 → 絵のある初めの物 → 初めの物
  const main = parts.find((x) => x.k === 4) ?? parts.find((x) => x.k === 5) ?? parts.find((x) => x.a != null) ?? parts[0];
  for (const x of parts) x.s = shopSets.length;
  shopSets.push({ en: t.en, ja: t.ja, main: shop.indexOf(main) });
}
const shopKinds = Object.fromEntries(Object.entries(kinds).filter(([c]) => shop.some((x) => x.k === +c)));

const REMOVED = resolve(ROOT, "progress/owner-snaps/skins-shop-only/removed.md");
const LABELS = [["pk", "サポーターパック"], ["bx", "ミステリーボックス"], ["rr", "レースの報酬"], ["ch", "チャレンジ報酬"], ["vp", "ヴォールトパス"], ["gv", "配布"], ["lim", "限定販売"], ["fr", "無料"], [null, "札なし (出どころ不明)"]];
const labelOf = (x) => LABELS.find(([k]) => k === null || x[k] != null)[1];
const gone = items.filter((x) => !buyable(x));
const groups = LABELS.map(([, label]) => [label, gone.filter((x) => labelOf(x) === label).map((x) => x.en).sort()]).filter(([, names]) => names.length);
mkdirSync(dirname(REMOVED), { recursive: true });
writeFileSync(REMOVED, [
  "# スキンの一覧から外した物 (店で買えない物、scripts/build-mtx-web.mjs が書く。ショップのまとめ売りも残す)",
  "",
  `外す前 ${items.length} 件 → 残り ${shop.length} 件 (外した ${gone.length} 件)。一式 ${sets.length} → ${shopSets.length} (部品が 0 になって外した ${goneSets.length})。`,
  "",
  "| 札 | 数 |",
  "|---|---|",
  ...groups.map(([label, names]) => `| ${label} | ${names.length} |`),
  ...groups.flatMap(([label, names]) => ["", `## ${label} (${names.length})`, "", ...names.map((n) => `- ${n}`)]),
  "",
  `## 外した一式 (${goneSets.length})`,
  "",
  ...goneSets.map((t) => `- ${t.en} Set`),
  "",
].join("\n"));

const data = {
  generated: new Date().toISOString().slice(0, 10),
  source: "client MtxTypes c19 (PoE1) & c20 (PoE2) via src/services/mtx/mtx.json, only items listed in poe2db Microtransactions (us / jp), without PoE2-born items (poedb supporter packs / rewards, PoE2 shop tags, dodge roll), only items sold in the shop (with a price, or in a bundle)",
  url: { ja: "https://poe2db.tw/jp/", en: "https://poe2db.tw/us/" },
  art: "public/mtx-art/<a>.webp",
  kinds: shopKinds,
  sets: shopSets,
  items: shop,
};
writeFileSync(OUT, JSON.stringify(data));
console.log(`${shop.length} 件 → ${OUT} (poe2db の一覧 ${us.size} 件、PoE2 のパックの名前 ${p2Pack.size} 件)`);
console.log(`店で買えないので外した ${gone.length} 件 → ${REMOVED}: ${groups.map(([label, names]) => `${label} ${names.length}`).join("・")}`);
console.log(`外した: PoE2 のパック・報酬 ${dropped.pack.length}・PoE2 の札 ${dropped.tag.length}・ドッジロール ${dropped.dodge.length}・店の説明 ${dropped.store.length}・poe2db に無い ${dropped.noDb.length}`);
for (const [c, k] of Object.entries(shopKinds)) console.log(c, k.ja, "/", k.en ?? "(英語名なし)", shop.filter((x) => x.k === +c).length);
console.log(`一式 ${shopSets.length} (部品 ${shop.filter((x) => x.s != null).length})、例: ${shopSets.slice(0, 8).map((t, n) => `${t.en} / ${t.ja} (${shop.filter((x) => x.s === n).length})`).join("、")}`);
console.log("ドッジロール:", dropped.dodge.join(", "), "/ 店の説明:", dropped.store.join(", "));
console.log("poe2db に無い:", dropped.noDb.join(", "));
