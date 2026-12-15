#!/usr/bin/env node
// 設計図の散らばりの見張り (G-29、フック G-46 が commit の時に呼ぶ)。読むだけ。
//   C (G-46 ①) 番号と状態の食い違い: 同じ番号が 2 行・どの紙にも無い番号を指す・⑦ の表が「仮」なのに本文は「有効」・状態の語が無い
//   A (G-46 ②) 経緯を項目に足した: 足した文に「前は」「以下は…の形」・撤回でない項目の「撤回」・2 つ目からのオーナーの「」・不具合の話
//   D 向き: エンジンの紙に足した文が画面の紙の番号 (M・S・D・T・U) を指す (「遊びごとの上書き」の一覧 E-100 番台の表は除く)
//   E 向き: シミュ・デイリー・チュートリアルの紙に足した文が「エミュと同じ」で決まりを指す (E か U の番号を一緒に書けば通す)
//   写しの知らせ (止めない): エンジン以外の紙に足した文にゲームの数があり E 番号が無い。控えは <tmp>/exiledesk-spec-copy-notes.log
//   R シミュのツリーの紙の形 (話の紙の原則の数・例外の表の列とマスの字数・使わない言葉・索引と古い番号の行き先) = scripts/check-sim-rules.mjs (12-03)
//   N 足すのでなく直す: 新しい番号には commit の文の「置き換え: / 新規:」、直しで足すだけは止める (環境変数 SPEC_TIDY_MSG = commit の文がある時だけ)
// 見るのは base (既定 HEAD) から「増えた分」だけ。前からある物では止めない (直す・短くする・移すは通る)。
// 使い方: [SPEC_TIDY_MSG=<文>] node scripts/check-spec-tidy.mjs [--root <dir>] [--base <rev>] [--index [--worktree a.md,b.md]] [--only A|C|N|R] [--warn]
//   落ちる時は 1 行ずつ訳を出して exit 1。--warn は出すだけで exit 0。
import { readFileSync, readdirSync, existsSync, appendFileSync } from "node:fs";
import os from "node:os";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { createRequire } from "node:module";
import { simRulesCheck } from "./check-sim-rules.mjs";

const arg = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
const root = path.resolve(arg("--root") || process.cwd());
const base = arg("--base") || "HEAD";
const only = arg("--only");
const warn = process.argv.includes("--warn");
const SPEC = "docs/spec";
// 番号の書き方はフックの部品 (.claude/hooks/fixonly.cjs の NUM) 1 つ
const { NUM, isFix } = createRequire(import.meta.url)("../.claude/hooks/fixonly.cjs");
const DEF = new RegExp(`^\\s*(?:- \\*\\*|\\| ?\\*{0,2})(${NUM})(?![\\w〜])`);
const REF = new RegExp(`(?<![A-Za-z0-9])${NUM}`, "g");
const STATE = /有効|オーナー OK 済み|仮|未決|撤回|開発版だけ|開発用の道具/;
// 状態の頭の語 (README ③ の 6 つ)。状態の書き方は紙ごとに 3 つ (11-22 から 3 つとも読む):
//   末尾「 — 有効 …」(daily・engine・sim-tree・tutorial) / 文中「状態 有効。」(README・release) / 次の行「  - 有効。出どころ …」(system・emu・shared-ui)
const STATE_HEAD = "(?:有効|開発用の道具|オーナー OK 済み|仮|未決|撤回)";

// git は設定に左右されない env で打つ (.claude/hooks/gitplain.cjs の plainEnv、1215-C-02。core.quotePath で日本語の名前の紙が一覧から落ちない)
const GIT_ENV = createRequire(import.meta.url)("../.claude/hooks/gitplain.cjs").plainEnv();
const git = (...a) => { try { return execFileSync("git", ["-C", root, ...a], { encoding: "utf8", maxBuffer: 1 << 27, windowsHide: true, stdio: ["ignore", "pipe", "ignore"], env: GIT_ENV }); } catch { return null; } };
// --head <rev> = 作業場でなく、その commit の中身を見る (過去の commit への当て直し用)
// --index = commit する中身 (index) を見る (フック G-46 の既定、11-22。作業中のファイルを見るとほかの書きかけで止まり、add の後の直しで通っていた)。
//   --worktree a.md,b.md = 同じコマンドの git add / commit -- で入れる紙。まだ index に無いので、その紙だけ作業中のファイルを読む
const head = arg("--head");
const useIndex = !head && process.argv.includes("--index");
const wt = new Set((arg("--worktree") || "").split(",").filter(Boolean).map((f) => path.basename(f.replace(/\\/g, "/"))));
const onDisk = (f) => existsSync(path.join(root, SPEC, f));
const files = head
  ? (git("ls-tree", "--name-only", `${head}:${SPEC}`) || "").split(/\r?\n/).filter((f) => f.endsWith(".md"))
  : useIndex
    ? [...new Set([
        ...(git("ls-files", "--", SPEC) || "").split(/\r?\n/).map((f) => f.slice(SPEC.length + 1)).filter((f) => f && !f.includes("/") && f.endsWith(".md")),
        ...[...wt].filter((f) => f.endsWith(".md") && onDisk(f)),
      ])]
    : onDisk("") ? readdirSync(path.join(root, SPEC)).filter((f) => f.endsWith(".md")) : [];
const read = (f) => {
  if (head) return git("show", `${head}:${SPEC}/${f}`) ?? "";
  if (useIndex && !wt.has(f)) return git("show", `:${SPEC}/${f}`) ?? "";
  return onDisk(f) ? readFileSync(path.join(root, SPEC, f), "utf8") : "";
};
const now = new Map(), old = new Map();
for (const f of files) {
  now.set(f, read(f));
  old.set(f, git("show", `${base}:${SPEC}/${f}`) ?? "");
}
const changed = files.filter((f) => now.get(f) !== old.get(f));
// 地図 (CLAUDE.md・docs/ARCHITECTURE.md) とフックの文 (.claude/hooks/*.cjs) も、どの紙にも無い番号を指したら止める (C-2、11-22 再レビュー 2)
const hookList = head ? (git("ls-tree", "--name-only", `${head}:.claude/hooks`) || "").split(/\r?\n/).filter(Boolean).map((f) => `.claude/hooks/${f}`) : (git("ls-files", "--", ".claude/hooks") || "").split(/\r?\n/);
const MAPS = ["CLAUDE.md", "docs/ARCHITECTURE.md", ...hookList.filter((f) => f.endsWith(".cjs"))];
const readAny = (f) => head ? git("show", `${head}:${f}`) ?? "" : useIndex && !wt.has(path.basename(f)) ? git("show", `:${f}`) ?? "" : existsSync(path.join(root, f)) ? readFileSync(path.join(root, f), "utf8") : "";
const mapNow = new Map(MAPS.map((f) => [f, readAny(f)])), mapOld = new Map(MAPS.map((f) => [f, git("show", `${base}:${f}`) ?? ""]));
const mapsChanged = MAPS.filter((f) => mapNow.get(f) !== mapOld.get(f));
if (!changed.length && !mapsChanged.length && !process.argv.includes("--list-f")) process.exit(0);

/** 紙を項目に割る: 番号の付いた行 = 1 項目 (同じ番号の 2 行目は「番号'」)。⑦ の章の中かも持つ */
const parse = (text) => {
  const items = new Map(); const dup = []; let sec7 = false; const rows7 = []; const subs = new Map();
  let last = null; // 直前の「- **」の項目 (次の行の字下げの「  - 有効」をその項目の状態として持つ)
  for (const ln of text.split(/\r?\n/)) {
    if (/^## /.test(ln)) sec7 = /^## ⑦/.test(ln);
    const m = ln.match(DEF);
    if (sec7) { const r = ln.match(new RegExp(`^\\|[^|]*\\|\\s*(${NUM})\\s*\\|.*\\|\\s*([^|]*)\\|\\s*$`)); if (r) rows7.push({ id: r[1], state: r[2] }); continue; }
    if (last && /^\s{2,}- /.test(ln) && !m) { subs.set(last, [...(subs.get(last) || []), ln]); continue; }
    last = null;
    if (!m || !/^\s*- /.test(ln) && !/^\|/.test(ln)) continue;
    let id = m[1];
    if (items.has(id)) { dup.push(id); while (items.has(id)) id += "'"; }
    items.set(id, ln);
    if (/^- \*\*/.test(ln)) last = id;
  }
  return { items, dup, rows7, subs };
};
const P = (map) => { const o = new Map(); for (const [f, t] of map) o.set(f, parse(t)); return o; };
const pn = P(now), po = P(old);
const defs = (pm) => { const s = new Set(); for (const p of pm.values()) for (const id of p.items.keys()) s.add(id.replace(/'+$/, "")); return s; };
const tail = (ln) => { const i = ln.lastIndexOf(" — "); return i < 0 ? "" : ln.slice(i); };
/** 項目の状態の段 (「有効 (…)」など、頭の語から)。3 つの書き方のどれでも返す。無ければ "" */
const stateOf = (ln, sub = []) => {
  const t = tail(ln);
  if (new RegExp(`^ — \`?${STATE_HEAD}`).test(t)) return t.slice(3).replace(/`/g, "");
  // 「状態 有効」のようにかぎ括弧で引いた字は状態でない (書き方の説明の文)
  const inl = ln.match(new RegExp(`(?<!「)状態[:：]?\\s*\`?(${STATE_HEAD}[^。]*)`));
  if (inl) return inl[1].replace(/`/g, "");
  for (const s of sub) {
    const m = s.match(new RegExp(`^\\s+-\\s*(?:状態[:：]?\\s*)?\`?(${STATE_HEAD}[^。]*)`));
    if (m) return m[1].replace(/`/g, "");
  }
  return "";
};
/** 項目の全文 (見出しの行と、続く字下げの行) */
const full = (p, id) => [p.items.get(id) || "", ...(p.subs.get(id) || [])].join("\n");
/** 紙の項目の状態 (id → 状態の段) */
const stOf = (p, id) => stateOf(p.items.get(id) || "", p.subs.get(id) || []);
const retracted = (ln, sub = []) => /^\s*(?:- \*\*|\|)[^*|]*\(撤回/.test(ln) || /^撤回/.test(stateOf(ln, sub));
const out = [];
const notes = [];

if (!only || only === "C") {
  // C-1 同じ番号が 2 行 (増えた分)
  for (const f of changed) {
    const before = new Set(po.get(f).dup);
    for (const id of new Set(pn.get(f).dup)) if (!before.has(id)) out.push(`[番号] ${f}: ${id} が 2 行ある。後から足した方を空いている枝番に (G-29)`);
  }
  // C-2 どの紙にも無い番号を指す (増えた分)
  const dn = defs(pn), dold = defs(po);
  const missOf = (map, d) => { const s = new Map(); for (const [f, t] of map) for (const r of t.match(REF) || []) if (!d.has(r)) s.set(r, f); return s; };
  const mo = missOf(old, dold);
  for (const [r, f] of missOf(now, dn)) if (!mo.has(r) && changed.includes(f)) out.push(`[番号] ${f}: ${r} を指しているが、どの紙にもその番号の項目が無い`);
  // 地図とフックの文: 前から無い番号は数えず、増えた分だけ
  for (const f of mapsChanged) {
    const before = new Set((mapOld.get(f).match(REF) || []).filter((r) => !dold.has(r)));
    for (const r of new Set(mapNow.get(f).match(REF) || [])) if (!dn.has(r) && !before.has(r)) out.push(`[番号] ${f}: ${r} を指しているが、どの紙にもその番号の項目が無い (地図・フックの文も設計図の番号で指す)`);
  }
  // C-3 ⑦ の表は「仮」なのに本文は「有効」(増えた分)
  const clash = (p) => p.rows7.filter((r) => /仮|未決/.test(r.state) && /^有効/.test(stOf(p, r.id))).map((r) => r.id);
  for (const f of changed) { const b = new Set(clash(po.get(f))); for (const id of clash(pn.get(f))) if (!b.has(id)) out.push(`[状態] ${f}: ${id} は ⑦ の表では仮・未決、本文は有効。どちらかを直す`); }
  // C-4 触った項目に状態が無い。状態は 3 つの書き方のどれでも読む (11-22 まで末尾の形の紙だけ見ていた)。
  //   ほぼ全部の項目 (90%) に状態がある紙だけ見る (書き直しの途中の紙では止めない)
  for (const f of changed) {
    const p = pn.get(f), q = po.get(f);
    const has = (id, ln) => !!stOf(p, id) || STATE.test(ln);
    const its = [...p.items].filter(([, ln]) => /^\s*- \*\*/.test(ln));
    if (its.length < 10 || its.filter(([id, ln]) => has(id, ln)).length / its.length < 0.9) continue;
    for (const [id, ln] of its) if (full(q, id) !== full(p, id) && !has(id, ln)) out.push(`[状態] ${f}: ${id} に状態 (有効 / 開発用の道具 / オーナー OK 済み・本番待ち / 仮 / 未決 / 撤回) が無い (末尾「 — 有効」・文中「状態 有効」・次の行「  - 有効」のどれか、README ③)`);
  }
}

if (!only || only === "A") {
  // A 経緯を項目に足した。文 (。区切り) のうち base のどの紙にも無かった文だけを「足した文」と数える (項目の間で移した文は数えない)
  // 行をまたいで文をつながない (項目の全文は見出しの行と字下げの行を改行でつなぐ)
  const sents = (ln) => ln.split(/(?<=。)|(?<=\) )(?=[^\s])|\n/).map((s) => s.trim()).filter((s) => s.length >= 8);
  const had = new Set();
  for (const t of old.values()) for (const ln of t.split(/\r?\n/)) for (const s of sents(ln)) had.add(s);
  // 出どころの引用 = 「オーナー + 日付 +「」と、続けて並ぶ「」「」。決まりの文の中の「オーナーの『たてて』」のような言葉は数えない
  const quotes = (s) => (s.match(/オーナー \d{1,2}-\d{1,2}[^「」。]{0,20}「/g) || []).length + (s.match(/」「/g) || []).length;
  for (const f of changed) {
    for (const [id, head] of pn.get(f).items) {
      if (!/^\s*- \*\*/.test(head)) continue;
      // 項目の全文 (次の行の「  - 有効。出どころ …」も入れる、11-22)
      const ln = full(pn.get(f), id);
      const before = po.get(f).items.has(id) ? full(po.get(f), id) : "";
      if (before === ln) continue;
      const add = sents(ln).filter((s) => !had.has(s) && !/記録の紙|docs\/spec\/history\//.test(s)); // 「前の形は記録の紙」と指すだけの文は数えない
      if (!add.length) continue;
      // 「前の形 (…) は記録の紙」は、括弧で文が切れても指すだけの文として外す
      const ptr = ln.match(/前の(?:形|決め)[^。]{0,90}(?:記録の紙|docs\/spec\/history\/)/g) || [];
      const txt = add.filter((s) => !ptr.some((p) => p.includes(s.slice(0, 12)))).join(" ");
      const why = [];
      const m1 = txt.match(/(?<![名手直目])前は[^。]{0,24}|以下は[^。]{0,24}(?:形|見方)|前の決め[^。]{0,16}|前の形[^。]{0,16}/);
      if (m1 && !/前の形は記録の紙|経緯は記録の紙/.test(m1[0])) why.push(`「${m1[0].slice(0, 22)}…」`);
      if (!retracted(head, pn.get(f).subs.get(id)) && /[はをに]撤回(?!し)|撤回 \(\d|\(撤回/.test(txt)) why.push("撤回の話 (撤回は撤回の項目の 1 行に)");
      if (quotes(ln) - quotes(before) >= 2 || (!before && quotes(ln) >= 2)) why.push("オーナーの言葉が 2 つ以上 (出どころは 1 つ)");
      const m2 = txt.match(/\d+ 人中 \d+ 人/);
      if (m2) why.push(`不具合の話「${m2[0]}」`);
      if (why.length) out.push(`[経緯] ${f}: ${id.replace(/'+$/, "")} に経緯を足している = ${why.join("・")}。項目には今の決まりと出どころ 1 つだけ、経緯は記録の紙 (docs/spec/history/<紙>.md) へ (G-29)`);
    }
  }

  // D・E・写しの知らせ: 「挙動の正はエンジンの紙、指す向きは下から上だけ」(オーナー 11-12)。見るのは足した文だけ
  const SCREEN = /(?<![A-Za-z0-9])[MSDTU]-\d{2,3}[a-z]?/;
  const EMU = /エミュと同じ|エミュで[^。]{0,30}と同じ|エミュどおり|エミュで動く物/;
  const GAME_NUM = /\d+(?:\.\d+)?\s?%|×\s?\d|\d+ 倍|1 品 1 つ|\d+\/\d+/;
  const idOf = (ln) => (ln.match(DEF) || [])[1] || "番号の無い行";
  for (const f of changed) {
    const oldLines = new Set(old.get(f).split(/\r?\n/));
    for (const ln of now.get(f).split(/\r?\n/)) {
      if (oldLines.has(ln)) continue;
      const add = sents(ln).filter((s) => !had.has(s));
      if (!add.length) continue;
      if (f === "engine.md") {
        // D エンジンの紙は画面の紙を指さない。「遊びごとの上書き」の一覧 (E-100 番台の表) だけは指してよい
        if (/^\|\s*E-1\d\d\s*\|/.test(ln)) continue;
        const hit = add.map((s) => (s.match(SCREEN) || [])[0]).filter(Boolean);
        if (hit.length) out.push(`[向き] engine.md: ${idOf(ln)} に足した文が画面の紙の番号 (${[...new Set(hit)].join("・")}) を指している。エンジンの紙は画面の紙を指さない (画面の決まりは画面の紙へ。指してよいのは「遊びごとの上書き」の一覧だけ)`);
        continue;
      }
      // E 挙動の出どころにエミュを書かない (シミュ・デイリー・チュートリアルの紙)。画面の並びの話は共通の部品の番号 (U-xx) かエンジンの番号を一緒に書けば通す
      if (/^(sim-tree|daily|tutorial)/.test(f)) {
        const e = add.find((s) => EMU.test(s) && !/(?<![A-Za-z0-9])[EU]-\d{2,3}/.test(s));
        if (e) out.push(`[向き] ${f}: ${idOf(ln)} に足した文が「エミュと同じ」で決まりを指している。挙動はエンジンの番号 (E-xx)、画面の並びは共通の部品の番号 (U-xx) で指す`);
      }
      // 写しの知らせ (止めない): エンジン以外の紙に足した文にゲームの数があり、同じ文に E 番号が無い
      if (/^\s*- \*\*/.test(ln)) {
        const g = add.find((s) => GAME_NUM.test(s) && !/(?<![A-Za-z0-9])E-\d{2,3}/.test(s));
        if (g) notes.push(`[知らせ・止めない] ${f}: ${idOf(ln)} に足した文にゲームの数らしき物 (${(g.match(GAME_NUM) || [])[0]}) があり、E 番号が無い。エンジンの決まりの写しなら番号で指す`);
      }
    }
  }
}

// F 撤回の指し・状態の型・RELEASED の突き合わせ (G-46)。増えた分を止める。--list-f は増えた分でなく全部を出す
if (!only || only === "C") {
  const retractedIds = new Set();
  for (const p of pn.values()) for (const [id, ln] of p.items) if (retracted(ln, p.subs.get(id))) retractedIds.add(id.replace(/'+$/, ""));
  const readSrc = (f) => head ? git("show", `${head}:${f}`) ?? "" : useIndex ? git("show", `:${f}`) ?? "" : existsSync(path.join(root, f)) ? readFileSync(path.join(root, f), "utf8") : "";
  const relSrc = readSrc("src/web/release-flags.ts");
  const relBody = (relSrc.match(/const RELEASED[^[]*\[([\s\S]*?)\]\s*\)/) || [])[1] || "";
  const released = new Set([...relBody.replace(/\/\/[^\n]*/g, "").matchAll(/"([A-Za-z]\w*)"/g)].map((m) => m[1]));
  const flagNames = new Set([...readSrc("src/web/release-flags-list.ts").matchAll(/^\s{2}([A-Za-z]\w*):/gm)].map((m) => m[1]));
  const SOFT = /撤回|置き換|替え|前の|前は|やめ|上書き|消し|代わり|history|記録の紙|古い|無くし|戻す/;
  const findF = (pm) => {
    const res = new Map(); // key → 文
    for (const [f, p] of pm) for (const [id0, ln] of p.items) {
      const id = id0.replace(/'+$/, "");
      const sub = p.subs.get(id0) || [];
      if (retracted(ln, sub)) continue;
      // F-1 有効な項目の文が撤回の番号を今の決まりとして指す (同じ文に撤回・置き換えなどの言葉があれば通す)
      for (const s of full(p, id0).split(/(?<=。)|\n/)) {
        if (SOFT.test(s)) continue;
        for (const r of new Set(s.match(REF) || [])) if (r !== id && retractedIds.has(r)) res.set(`${f}:${id}:撤回:${r}`, `[止め] ${f}: ${id} は撤回した ${r} を今の決まりとして指している。置き換えた番号に指し替える (G-29)`);
      }
      // F-2 状態の型: 「有効 (開発版だけ…)」は README 3 の型の外 / F-3 RELEASED との突き合わせ (状態の段の「スイッチ X」だけ見る)
      // 状態は 3 つの書き方のどれでも読む (11-22 まで末尾「 — 」の形だけ = system・emu・shared-ui・README・release が素通りだった)
      const seg = stateOf(ln, sub).split(" / ")[0]; if (!seg) continue;
      if (/^有効/.test(seg) && /開発版だけ/.test(seg) && !/本番待ち/.test(seg))
        res.set(`${f}:${id}:型`, `[止め] ${f}: ${id} の状態「${seg.slice(0, 30)}」は型の外。出す物なら「オーナー OK 済み・本番待ち (スイッチ X)」、本番に入れない道具なら「開発用の道具 (本番に入らない)」(README 3)`);
      if (!released.size) continue;
      // F-4 (12-10 監査 B8): 題 (項目の行) に書いたスイッチの名前が RELEASED (本番) にあるのに、状態が仮・未決 か「本番待ち」(スイッチの名指し無し)。
      //   前は状態の段の「スイッチ X」しか見ず、本番なのに仮の行 9 が素通りだった (audit-mapdrift-1210 10.)
      if (/^(仮|未決)/.test(seg) || (/本番待ち/.test(seg) && !/スイッチ/.test(seg)))
        for (const n of new Set(ln.match(/(?<![\w-])[a-z][A-Za-z0-9]+(?![\w-])/g) || []))
          if (flagNames.has(n) && released.has(n)) res.set(`${f}:${id}:題の出た:${n}`, `[止め] ${f}: ${id} の題のスイッチ ${n} は RELEASED (本番) にあるのに、状態が「${seg.slice(0, 16)}」。「有効」に直す (R-03 ②)`);
      for (const m of seg.matchAll(/スイッチ\s*((?:`?[A-Za-z]\w*`?\s*[・、,]?\s*)+)/g)) {
        const wait = /本番待ち/.test(seg.slice(Math.max(0, m.index - 40), m.index));
        for (const n of m[1].match(/[A-Za-z]\w*/g) || []) {
          if (!flagNames.has(n)) continue;
          if (wait && released.has(n)) res.set(`${f}:${id}:出た:${n}`, `[止め] ${f}: ${id} は本番待ちと書くが、スイッチ ${n} は RELEASED (本番) にある。「有効」に直す (R-03 ②)`);
          if (!wait && /^有効/.test(seg) && !released.has(n)) res.set(`${f}:${id}:出ていない:${n}`, `[止め] ${f}: ${id} は有効と書くが、スイッチ ${n} は RELEASED に無い (本番に出ていない)。「オーナー OK 済み・本番待ち (スイッチ ${n})」に`);
        }
      }
    }
    return res;
  };
  const fNow = findF(pn);
  const fOld = process.argv.includes("--list-f") ? new Map() : findF(po);
  const fNew = [...fNow].filter(([k]) => !fOld.has(k) && (process.argv.includes("--list-f") || changed.includes(k.split(":")[0]))).map(([, v]) => v);
  out.push(...fNew);
}

// N 足すのでなく直す (案 A、G-29 ③ と同じねらい・オーナー 11-23)。commit の文 (フックが SPEC_TIDY_MSG で渡す。無ければ見ない) と合わせて見る:
//   N-1 新しい番号の項目 (どの紙にも前に無かった番号) を足したら、文に「置き換え: <古い番号>」(その番号を同じ変更で消す・撤回の印・中身を直す。
//       空白・句読点だけの差は直しに数えない) か「新規: 似た決まりは無い (探した言葉: …)」が要る。置き換えと書いた番号を消しも直しもしていなければ止める
//   N-2 直し (文の 1 行目が fix / hotfix) で設計図に足すだけ (消した・直した行が 0) は、「書き足し: <番号> (<訳>)」か「新規: … (探した言葉: …)」が
//       無ければ止める。行を書き換えても、古い行の字が全部順に、頭も同じで新しい行に残る (行の中に書き足しただけ) なら直しに数えない
const msg = process.env.SPEC_TIDY_MSG;
if (msg !== undefined && (!only || only === "N")) {
  const NEW_WORD = /新規[:：][^\n]*探した(?:言葉|語)\s*[:：]?\s*[^\s:：)）]/.test(msg);
  const dNow = defs(pn), dOld = defs(po);
  const textOf = (pm, id) => [...pm.values()].flatMap((p) => [...p.items.keys()].filter((k) => k.replace(/'+$/, "") === id).map((k) => full(p, k))).join("\n");
  const retractedNow = (id) => [...pn.values()].some((p) => [...p.items].some(([k, ln]) => k.replace(/'+$/, "") === id && retracted(ln, p.subs.get(k))));
  const added = [];
  for (const f of changed) for (const k of pn.get(f).items.keys()) { const id = k.replace(/'+$/, ""); if (!dOld.has(id) && !added.some(([, i]) => i === id)) added.push([f, id]); }
  // 一言はかぎ括弧で引いた物 (「置き換え: <番号>」のような言葉の説明) を読まない。読むのは引用の閉じ (」) まで
  const repl = [...new Set([...msg.matchAll(/(?<!「)置き換え[:：]([^\n。」]*)/g)].flatMap((m) => m[1].match(REF) || []))];
  const bare = (t) => t.replace(/[\s、。・,.:：;()（）「」『』[\]`*|—-]/g, "");
  const replOk = repl.filter((id) => dOld.has(id) && (!dNow.has(id) || retractedNow(id) || bare(textOf(pn, id)) !== bare(textOf(po, id))));
  const replBad = repl.filter((id) => !replOk.includes(id) && !added.some(([, i]) => i === id));
  for (const id of replBad) out.push(`[足すだけ] ${id} を「置き換え」と書いたが、この変更でその番号を消す・撤回の印を付ける・直すのどれもしていない。古い決まりを同じ commit で消すか直してから書き直す (G-29)`);
  if (added.length && !replOk.length && !NEW_WORD)
    out.push(`[足すだけ] ${added.slice(0, 3).map(([f, id]) => `${f}: ${id}`).join("・")} を新しい番号で足した。古い決まりを直す時は、古い方を同じ commit で消すか撤回の印を付け、commit の文に「置き換え: <古い番号>」。本当に似た決まりが無いなら「新規: 似た決まりは無い (探した言葉: <grep した言葉>)」の 1 行を書く (G-29)`);
  // 「書き足し: <番号> (<前の文はそのまま正しい訳>)」= 同じ項目への言い足し (N-2 だけで通す)。番号はこの変更で中身を触った項目に限る
  const touched = (id) => dOld.has(id) && bare(textOf(pn, id)) !== bare(textOf(po, id));
  const addWords = [...msg.matchAll(/(?<!「)書き足し[:：]([^\n」]*)/g)];
  const addIds = [...new Set(addWords.flatMap((m) => m[1].match(REF) || []))];
  for (const id of addIds.filter((id) => !touched(id))) out.push(`[足すだけ] ${id} を「書き足し」と書いたが、この変更でその項目を触っていない。言い足した項目の番号を書く (G-29)`);
  const ADD_WORD = addIds.length > 0 && addIds.every(touched) && addWords.some((m) => /[(（]\s*[^\s)）][^)）]*[)）]/.test(m[1]));
  if (isFix(msg) && !NEW_WORD && !ADD_WORD) { // 直しの見分けは fixonly.cjs の isFix 1 つ (頭の fixup! / squash! / amend! は読み飛ばす、1215-C-06)
    // 古い行 a の字が全部順に新しい行 b に残り、行の頭 (10 字まで) も同じ = その行の中に書き足しただけ
    const kept = (a, b) => { if (!b.startsWith(a.slice(0, 10))) return false; let i = 0; for (const ch of b) if (ch === a[i]) i++; return i === a.length; };
    // 行の差を塊 (hunk) に割る (同じ行の並びを最長に取る)。塊ごとに、消した行と足した行を並びの順に組にする
    const hunks = (a, b) => {
      const n = a.length, m = b.length, w = m + 1, L = new Uint32Array((n + 1) * w), res = [];
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * w + j] = a[i] === b[j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
      let cur = null, i = 0, j = 0;
      while (i < n || j < m) {
        if (i < n && j < m && a[i] === b[j]) { if (cur) res.push(cur); cur = null; i++; j++; }
        else if (j < m && (i >= n || L[i * w + j + 1] >= L[(i + 1) * w + j])) { (cur ??= { minus: [], plus: [] }).plus.push(b[j]); j++; }
        else { (cur ??= { minus: [], plus: [] }).minus.push(a[i]); i++; }
      }
      if (cur) res.push(cur);
      return res.map((h) => ({ minus: h.minus.filter((s) => s.trim()), plus: h.plus.filter((s) => s.trim()) })).filter((h) => h.minus.length || h.plus.length);
    };
    // 足すだけ = 書き足されただけの行の組 (隣の行を言い直しても、その行の組は足すだけ) と、言い直しの無い塊で増えた行。
    //   直しと数えるのは行を丸ごと消した (消した行が足した行より多い) 塊だけ (ほかの所を 1 字言い換えても、足すだけは通さない)
    let plus = 0, removed = false;
    for (const f of changed) for (const h of hunks(old.get(f).split(/\r?\n/), now.get(f).split(/\r?\n/))) {
      if (h.minus.length > h.plus.length) { removed = true; continue; }
      const pairs = h.minus.map((ln, k) => kept(ln, h.plus[k]));
      plus += pairs.filter(Boolean).length + (pairs.every(Boolean) ? h.plus.length - h.minus.length : 0);
    }
    if (plus && !removed) out.push(`[足すだけ] 直し (fix) の commit で設計図に ${plus} 行足しただけで、元の行を直しても消してもいない (行の中への書き足しも足すだけと数える)。① 間違っていた決まりの文を同じ commit で言い直す・消す (まずこれ)。② 前の文はそのまま正しく言い足しだけが要るなら、commit の文に「書き足し: <番号> (前の文はそのまま正しい: <訳>)」。③ 本当に無かった決まりなら「新規: 似た決まりは無い (探した言葉: …)」(G-29)`);
  }
}

// R シミュのツリーの紙の形 (辞書 sim-dict.md + 話の紙 sim-rules-*.md + 索引 sim-tree.md、12-03 オーナー「すすめて」)。増えた分だけ
if (!only || only === "R") out.push(...simRulesCheck({ now, old, changed, root }));
// SR-8・SR-12 札の表と行の長さ (scripts/check-sim-rows.mjs、段 1 12-03 夜)。紙 box を変えた時は B 節が表から作った物か (止める)、話の紙を変えた時は 1 行 300 字超えを知らせる (止めない)
if ((!only || only === "R") && changed.some((f) => /^sim-rules-.*\.md$/.test(f)) && existsSync(path.join(root, "scripts/check-sim-rows.mjs"))) {
  const rows = await import(new URL("./check-sim-rows.mjs", import.meta.url).href);
  const long = rows.longRows(root, changed);
  if (long.length) notes.push(`[知らせ 紙の形] SR-12 例外の表の 1 行が ${rows.ROW_LIMIT} 字を超える: ${long.slice(0, 4).join("・")} (止めない。原則か別の行へ分ける)`);
  if (changed.includes("sim-rules-box.md")) out.push(...(await rows.rowsCheck(root)).stop.filter((l) => /SR-8/.test(l)));
}

// 知らせは止めない。数えるために 1 行ずつ控える (過去の commit への当て直し --head の時は控えない)
if (notes.length) {
  console.log(notes.join("\n"));
  if (!head) { try { appendFileSync(path.join(os.tmpdir(), "exiledesk-spec-copy-notes.log"), notes.map((n) => `${new Date().toISOString().slice(0, 16)} ${n}`).join("\n") + "\n"); } catch {} }
}
if (out.length) { console.log(out.join("\n")); process.exit(warn ? 0 : 1); }
