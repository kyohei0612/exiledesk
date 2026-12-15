// シミュのツリーの紙の形の見張り (G-20 の続き・G-46、check-spec-tidy.mjs から呼ぶ。読むだけ)。オーナー 12-03「すすめて」・4 問ともア。
//   SR-1 話の紙 (sim-rules-*.md) の原則は 3 つまで。今 4 つ以上の紙は数を増やした時だけ止める (減らすのは通す)
//   SR-2 原則 1 つは 1 行・文 3 つまで (足した・書き換えた原則だけ)
//   SR-3 例外の表の頭は右の 2 列が「元」「コード」。行のマスの数が頭と同じ・「元」が空でない・「コード」の頭が ○ / 後 / 食 / 口 (話の紙の凡例と同じ。× は 12-03 夕に外した。口 = 言葉だけの決まりは 12-03 夜の段 2、地図 sim-rule-map の SR-11 の外)
//   SR-4 例外の表の 1 マスは 250 字まで
//   SR-5 辞書 (sim-dict.md) の「使わない言葉」の表の言葉を話の紙に新しく書いた (紙ごとの数が増えた) ら止める。「」の中・`` の中・通す形は数えない
//   SR-6 索引 (sim-tree.md。12-03 夕に sim-tree-i2.md・sim-tree-k.md の索引もここへ移した = 全部の番号) の S-xx: 「→ 紙 行」の行き先がその紙の表に無い・「要らない」でないのにどの話の紙の「元」にも無い
//   SR-7 古い 3 枚 (history/sim-tree-1203) の S-xx が、話の紙の行 (「元」の列) にも要らない (scripts/sim-dict-dispo.tsv) にも無い (数えは sim-dict-count.mjs)
// どれも base から「増えた分」だけ止める (前からある物では止めない)。
// 使い方: check-spec-tidy.mjs が simRulesCheck({ now, old, changed }) を呼ぶ (now / old = 紙の名前 → 中身)。
//   単体: node scripts/check-sim-rules.mjs [--root <dir>] [--all]  (--all = 今の紙の落ちを全部出す)
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { countSim, loadOld } from "./sim-dict-count.mjs";

export const LIMITS = { principles: 3, sentences: 3, cell: 250 };
const RULES = /^sim-rules-.*\.md$/;
const SID = /S-\d+[a-z0-9]*/g;
const cellsOf = (ln) => ln.split("|").slice(1, -1).map((c) => c.trim());
const isSep = (cells) => cells.every((c) => /^:?-+:?$/.test(c));

/** 話の紙を割る: 原則の行・例外の表 (頭と行) */
export const parseRules = (text) => {
  const principles = []; const tables = []; let sec = ""; let cur = null;
  for (const ln of text.split(/\r?\n/)) {
    if (/^## /.test(ln)) { sec = ln; cur = null; }
    if (/^## 原則/.test(sec)) {
      if (/^\d+\. /.test(ln)) principles.push({ text: ln, lines: 1 });
      else if (/^\s+\S/.test(ln) && principles.length) { const p = principles[principles.length - 1]; p.text += "\n" + ln; p.lines++; }
    }
    if (!/^## 例外の表/.test(sec)) continue;
    if (!/^\|/.test(ln)) { cur = null; continue; }
    const cells = cellsOf(ln);
    if (!cur) { cur = { head: cells, rows: [] }; tables.push(cur); continue; }
    if (isSep(cells)) continue;
    cur.rows.push({ id: cells[0], cells, line: ln });
  }
  return { principles, tables };
};

/** 辞書の「使わない言葉」の表: | 使わない言葉 | 言い換え | 通す形 (・区切り) | */
export const parseBanned = (dict) => {
  const out = []; let on = false;
  for (const ln of dict.split(/\r?\n/)) {
    if (/^## /.test(ln)) on = /使わない言葉/.test(ln);
    if (!on || !/^\|/.test(ln)) continue;
    const c = cellsOf(ln);
    if (c.length < 2 || isSep(c) || c[0] === "使わない言葉") continue;
    out.push({ word: c[0], say: c[1], allow: (c[2] || "").split("・").map((s) => s.trim()).filter((s) => s && s !== "—") });
  }
  return out;
};
const countWord = (text, b) => {
  let t = text.replace(/「[^」\n]*」/g, "").replace(/`[^`\n]*`/g, "");
  for (const a of b.allow) t = t.split(a).join("");
  return t.split(b.word).length - 1;
};

/** 索引の行: | S-xx | 題 | → 紙 行・… / 要らない: 訳 | */
const parseIndex = (text) => {
  const rows = [];
  for (const ln of text.split(/\r?\n/)) {
    const c = cellsOf(ln);
    if (c.length < 3 || !/^S-\d+[a-z0-9]*$/.test(c[0])) continue;
    const dest = c[c.length - 1];
    rows.push({ id: c[0], drop: /要らない/.test(dest), to: [...dest.matchAll(/(sim-rules-[\w-]+)\s+([A-Z]\d+)/g)].map((m) => [`${m[1]}.md`, m[2]]) });
  }
  return rows;
};

/** 落ちの一覧 (鍵 → 文)。紙の中身の Map から作る */
const findAll = (texts, old0, dict = texts.get("sim-dict.md") || "") => {
  const res = new Map();
  const rules = [...texts.keys()].filter((f) => RULES.test(f));
  const parsed = new Map(rules.map((f) => [f, parseRules(texts.get(f) || "")]));
  for (const [f, p] of parsed) {
    if (p.principles.length > LIMITS.principles) res.set(`${f}:原則の数`, { n: p.principles.length, msg: `[紙の形] ${f}: 原則が ${p.principles.length} 個。3 つまで (今より増やさない。言い直して減らすか、例外の表の行に)` });
    for (const pr of p.principles) {
      const s = pr.text.split("。").filter((x) => x.trim()).length;
      if (pr.lines > 1 || s > LIMITS.sentences) res.set(`${f}:原則:${pr.text}`, { msg: `[紙の形] ${f}: 原則「${pr.text.slice(0, 24)}…」は 1 行・文 3 つまで (今 ${pr.lines} 行・文 ${s} つ)。細かい事は例外の表へ` });
    }
    for (const t of p.tables) {
      const h = t.head; const okHead = h.length >= 3 && h[h.length - 2] === "元" && h[h.length - 1] === "コード";
      if (!okHead) res.set(`${f}:頭:${h.join("|")}`, { msg: `[紙の形] ${f}: 例外の表の頭「${h.join(" | ")}」の右の 2 列が「元」「コード」でない` });
      for (const r of t.rows) {
        const key = `${f}:行:${r.line}`;
        const bad = [];
        if (r.cells.length !== h.length) bad.push(`マスが ${r.cells.length} 個 (頭は ${h.length} 個)`);
        else if (okHead) {
          if (!r.cells[h.length - 2]) bad.push("「元」が空 (S-xx か —)");
          if (!/^[○後食口]/.test(r.cells[h.length - 1])) bad.push("「コード」の頭が ○ / 後 / 食 / 口 でない");
        }
        const long = r.cells.find((c) => c.length > LIMITS.cell);
        if (long) bad.push(`マスが ${long.length} 字 (${LIMITS.cell} 字まで。行を分けるか原則を言い直す)`);
        if (bad.length) res.set(key, { msg: `[紙の形] ${f}: 例外の表の ${r.id} = ${bad.join("・")}` });
      }
    }
  }
  // SR-5 使わない言葉 (紙ごとの数)
  //   表は今の辞書の物を前の紙にも当てる (表を足した・言葉を足した commit で、前からある分を新しく書いたと見ない)
  const banned = parseBanned(dict);
  for (const f of rules) for (const b of banned) {
    const n = countWord(texts.get(f) || "", b);
    if (n) res.set(`${f}:禁:${b.word}`, { n, msg: `[言葉] ${f}: 辞書で使わない言葉「${b.word}」を書いた → 「${b.say}」(辞書 sim-dict.md の 使わない言葉 の表)` });
  }
  // SR-6 索引の行き先
  const idx = parseIndex(texts.get("sim-tree.md") || "");
  if (idx.length) {
    const placed = new Set(); const rowsOf = new Map();
    for (const [f, p] of parsed) { const ids = new Set(); for (const t of p.tables) for (const r of t.rows) { ids.add(r.id); for (const s of r.cells.join(" ").match(SID) || []) placed.add(s); } rowsOf.set(f, ids); }
    for (const [f, t] of texts) if (RULES.test(f)) for (const s of (t.split(/^## 食い違い/m)[1] || "").match(SID) || []) placed.add(s);
    for (const r of idx) {
      if (r.drop) continue;
      for (const [f, id] of r.to) if (!rowsOf.get(f)?.has(id)) res.set(`索引:${r.id}:${f}:${id}`, { msg: `[索引] sim-tree.md: ${r.id} の行き先 ${f} ${id} がその紙の例外の表に無い (行の # を直したら索引も同じ commit で)` });
      if (!placed.has(r.id)) res.set(`索引:${r.id}:無し`, { msg: `[索引] sim-tree.md: ${r.id} がどの話の紙にも無い。話の紙の行の「元」に書くか、索引を「要らない: <訳>」に (消した決まりは行き先を残す)` });
    }
  }
  // SR-7 古い番号の行き先
  if (old0?.defs.size) for (const o of countSim(old0.defs, new Map(rules.map((f) => [f, texts.get(f) || ""])), old0.gone).open)
    res.set(`旧:${o.id}`, { msg: `[行き先] ${o.id} (${o.d.title}) がどの話の紙の行の「元」にも、要らないの表 (scripts/sim-dict-dispo.tsv) にも無い。消した決まりは訳を 1 行足す (node scripts/sim-dict-count.mjs --list)` });
  return res;
};

/** 増えた分だけ返す。now / old = 紙の名前 → 中身、changed = 変わった紙 */
export const simRulesCheck = ({ now, old, changed, root }) => {
  if (!changed.some((f) => RULES.test(f) || f === "sim-dict.md" || f === "sim-tree.md")) return [];
  const o = root ? loadOld(root) : null;
  const a = findAll(now, o), b = findAll(old, o, now.get("sim-dict.md") || "");
  const out = [];
  for (const [k, v] of a) {
    const f = k.split(":")[0];
    if (!/^(索引|旧):/.test(k) && !changed.includes(f) && !changed.includes("sim-dict.md")) continue;
    const was = b.get(k);
    if (!was || (v.n !== undefined && v.n > (was.n ?? 0))) out.push(v.msg);
  }
  return out;
};

// 単体で回す
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf("--root");
  const spec = path.join(path.resolve(i >= 0 ? process.argv[i + 1] : process.cwd()), "docs/spec");
  if (!existsSync(spec)) { console.log(`回らなかった: 紙の置き場が無い (${spec})`); process.exit(2); }
  const texts = new Map(readdirSync(spec).filter((f) => f.endsWith(".md")).map((f) => [f, readFileSync(path.join(spec, f), "utf8")]));
  const res = [...findAll(texts, loadOld(path.dirname(path.dirname(spec)))).values()].map((v) => v.msg);
  console.log(res.length ? res.join("\n") : "落ち 0");
  // 1215-D-3: 落ちを出したら終わりの値 1 (main 全体の見張り check-all の 1 本。出すだけで 0 だと赤にならなかった)
  process.exit(res.length ? 1 : 0);
}
