// shared-ui-table.mjs — 紙 docs/spec/shared-ui.md の表の節を、コードの表から作る (段 3、12-04 デザイン部長。オーナー 12-03「機械的に管理しようルールを全て」)。
//   node scripts/shared-ui-table.mjs          紙の印の間を書き直す (初めては行の下に印ごと足す)
//   node scripts/shared-ui-table.mjs --check  書き直さず、紙と違う時・印が無い時・コードの字が表と合わない時に知らせて 1 で終わる
//   --root <dir>  別の作業ツリーで回す (既定はこの台本の上)
// 正は表のファイル。紙の印の間は手で書き換えない (書き換えても次に作り直すと消える)。
//   U-12e の帯 = src/state/for-share/shelf-band-table.ts の BAND_RULES・BAND_BONE_OUT
//   U-05e の送った画面 = src/web/feedback-scene-table.ts の SCENE_RULES
//   (12-04 昼 強くする、オーナー「あ、い」) U-13d の格の印 = src/state/for-share/tier-mark-table.ts (ShelfButton が引く)
//   U-12p の出どころ = src/components/for-share/mod-list/mod-source-table.ts (mod-source.ts が引く。色は mod-source.css の字と照らす)
//   U-12r2 ⑤ の小枠 = src/components/for-share/mod-list/mod-chip-table.ts (mod-source.css の字と照らす)
//   U-15・U-17 ④ の重なりの段 = src/components/ui/z-layer-table.ts (各ファイルの字と照らし、src の中の 1000 以上の段がみな表にあるかも見る)
//   U-27 の来方 = src/web/page-arrive-table.ts (page-memo.ts の cameBack・backNav が引く)
//   U-39 のフッター = src/web/footer-pages-table.ts (各ページの字と照らす)
//   U-49b の 12 か月の色 = src/state/site-skin-table.ts の MONTH_SKINS (site-skin.ts が引く)
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const argRoot = process.argv.indexOf("--root");
const ROOT = argRoot > 0 ? path.resolve(process.argv[argRoot + 1]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAPER = "docs/spec/shared-ui.md";
const load = (root, f) => import(pathToFileURL(path.join(root, f)).href);
const ok = (b) => (b ? "○" : "—");
const read = (root, f) => { try { return readFileSync(path.join(root, f), "utf8"); } catch { return null; } };
/** コードの字の照らし: ファイルに has が有る / not が無い。返り = 合わない物の文 */
const atProblems = (root, rows, name) => rows.flatMap(({ ja, at }) => {
  const s = read(root, at.file);
  if (s == null) return [`${name} の「${ja}」: ${at.file} が無い`];
  if (at.has && !s.includes(at.has)) return [`${name} の「${ja}」: ${at.file} に「${at.has}」が無い`];
  if (at.not && s.includes(at.not)) return [`${name} の「${ja}」: ${at.file} に「${at.not}」が有る`];
  return [];
});
/** src の中のファイル (.vue・.ts・.css) */
function srcFiles(root, dir = "src") {
  let out = [];
  for (const e of readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) out = out.concat(srcFiles(root, p));
    else if (/\.(vue|ts|css)$/.test(e.name) && !/-table\.ts$/.test(e.name)) out.push(p);
  }
  return out;
}

/** 表ごと: 名前・正のファイル・初めて置く所 (この行の下)・字下げ・中身・(あれば) コードの字の照らし */
export const BLOCKS = [
  {
    name: "BAND_RULES",
    src: "src/state/for-share/shelf-band-table.ts",
    after: /^\s*- \*\*U-12e /,
    indent: "    ",
    body: (t) => [
      "帯に並べる棚の種類 (並べる物は格ごと全部・いつも同じ場所・同じ並び。今の品に打てない物は場所を残して薄く):",
      "",
      "| 棚の種類 (kind) | 帯 | 訳 |",
      "|---|---|---|",
      ...t.ORB_KINDS.map((k) => `| ${t.BAND_RULES[k].ja} (${k}) | ${ok(t.BAND_RULES[k].band)} | ${t.BAND_RULES[k].why} |`),
      "| 骨 (bones) | ○ | ランダムで付ける (冒涜)。下の骨は除く |",
      ...t.BAND_BONE_OUT.map((b) => `| 　${b.ja} (${b.key}) | — | ${b.why} |`),
    ],
  },
  {
    name: "SCENE_RULES",
    src: "src/web/feedback-scene-table.ts",
    after: /^\s*- page: emu /,
    indent: "  ",
    body: (t) => [
      "送った画面ごとに添える物 (どの画面かの見分けの順は feedback-scene.ts の scenePage):",
      "",
      "| 送った画面 (page) | エミュの欄とまとめ | 木のまとめ (scene.tree・窓の下の一言も今の木) | デイリーの欄 (scene.daily) |",
      "|---|---|---|---|",
      ...t.SCENE_PAGES.map((p) => { const r = t.SCENE_RULES[p]; return `| ${r.ja} (${p}) | ${ok(r.emu)} | ${ok(r.tree)} | ${ok(r.daily)} |`; }),
    ],
  },
  {
    name: "TIER_MARKS",
    src: "src/state/for-share/tier-mark-table.ts",
    after: /^\s*- \*\*U-13d /,
    indent: "    ",
    body: (t) => [
      "格の印 (ShelfButton が引く。カレンシーは棒、骨とエッセンスは字の札):",
      "",
      "| 種類 | 格 (鍵) | 縦の棒 | 字の札 |",
      "|---|---|---|---|",
      ...t.CURRENCY_STRENGTHS.map((s) => { const b = t.TIER_BADGES[s]; return `| カレンシー | ${b ? b.ja : "ふつう"} (${s}) | ${t.CURRENCY_BARS[s] || "—"} | — |`; }),
      ...Object.entries(t.TIER_BADGES).filter(([, b]) => b.group !== "カレンシー").map(([k, b]) => `| ${b.group} | ${b.ja} (${k}) | — | ${b.ja} / ${b.en} (${b.cls}) |`),
    ],
  },
  {
    name: "MOD_SOURCE",
    src: "src/components/for-share/mod-list/mod-source-table.ts",
    after: /^\s*- \*\*U-12p /,
    indent: "    ",
    body: (t) => [
      "節の種類ごとの絵と色 (mod-source.ts が引く。絵は public/ui-art/mod-src/<名前>.webp):",
      "",
      "| 出どころ (節) | 絵 | ジュエルの時の絵 | 色の変数 | 色 |",
      "|---|---|---|---|---|",
      ...Object.entries(t.GROUP_SOURCE).map(([g, r]) => `| ${r.ja} (${g}) | ${r.icon ?? "—"} | ${r.jewelIcon ?? "—"} | ${r.color ?? "—"} | ${r.color ? t.SOURCE_COLORS[r.color].value : "—"} |`),
      ...Object.entries(t.RUNE_ICON).map(([en, icon]) => `| 　ルーン ${en} | ${icon} | — | — | — |`),
    ],
    verify: (t, root) => atProblems(root, Object.values(t.SOURCE_COLORS).map((c) => ({ ja: c.ja, at: { file: "src/styles/mod-source.css", has: c.css } })), "MOD_SOURCE"),
  },
  {
    name: "MOD_CHIPS",
    src: "src/components/for-share/mod-list/mod-chip-table.ts",
    after: /^\s*- \*\*U-12r2 /,
    indent: "        ",
    body: (t) => [
      `⑤ の小枠の色 (印は ModTable の data-chip、色は ${t.CHIP_CSS}):`,
      "",
      "| 小枠 | data-chip | 色 | RGB |",
      "|---|---|---|---|",
      ...t.CHIP_RULES.map((c) => `| ${c.ja} | ${c.chip} | ${c.color} | ${c.rgb} |`),
    ],
    verify: (t, root) => atProblems(root, t.CHIP_RULES.map((c) => ({ ja: c.ja, at: { file: t.CHIP_CSS, has: c.css } })), "MOD_CHIPS"),
  },
  {
    name: "Z_LAYERS",
    src: "src/components/ui/z-layer-table.ts",
    after: /^- \*\*U-15 /,
    indent: "  ",
    body: (t) => [
      "重なりの段 (U-15・U-17 ④。1000 以上はチュートリアル専用、例外は下の「例外」の行だけ。src の中の 1000 以上の段は台本がみな表にあるか見る):",
      "",
      "| 段 | 組 | 物 | 置き場 |",
      "|---|---|---|---|",
      ...t.Z_LAYERS.map((z) => `| ${z.z} | ${z.group} | ${z.ja} | ${z.at.file.replace(/^src\//, "")} |`),
    ],
    verify: (t, root) => {
      const probs = atProblems(root, t.Z_LAYERS, "Z_LAYERS");
      const re = new RegExp(t.Z_SCAN, "g");
      for (const f of srcFiles(root)) {
        const s = read(root, f);
        for (const m of s.matchAll(re)) {
          const n = m.slice(1).find(Boolean);
          const listed = t.Z_LAYERS.some((z) => z.at.file === f && z.z.split(" ")[0] === n);
          if (!listed) probs.push(`Z_LAYERS: ${f} の「${m[0]}」が表に無い (1000 以上はチュートリアルと表の例外だけ)`);
        }
      }
      return probs;
    },
  },
  {
    name: "ARRIVE_RULES",
    src: "src/web/page-arrive-table.ts",
    after: /^- \*\*U-27 /,
    indent: "  ",
    body: (t) => [
      "読み込んだ来方ごと (page-memo.ts の arriveKind で見分け、cameBack = 中身・backNav = 位置 がこの表を引く。戻さない時は最初の画面・一番上):",
      "",
      "| 来方 | 前の画面 (中身) | 前の送りの位置 |",
      "|---|---|---|",
      ...t.ARRIVE_KINDS.map((k) => { const r = t.ARRIVE_RULES[k]; return `| ${r.ja} (${k}) | ${ok(r.content)} | ${ok(r.place)} |`; }),
    ],
  },
  {
    name: "FOOTER_PAGES",
    src: "src/web/footer-pages-table.ts",
    after: /^- \*\*U-39 /,
    indent: "  ",
    body: (t) => [
      "ページごと (フッターは各ページが置く。台本が置き場の字を照らす):",
      "",
      "| ページ | フッター | 訳 | 置き場 |",
      "|---|---|---|---|",
      ...t.FOOTER_PAGES.map((p) => `| ${p.ja} | ${ok(p.footer)} | ${p.why} | ${p.at.file.replace(/^src\//, "")} |`),
    ],
    verify: (t, root) => atProblems(root, t.FOOTER_PAGES, "FOOTER_PAGES"),
  },
  {
    name: "MONTH_SKINS",
    src: "src/state/site-skin-table.ts",
    after: /^\s*- \*\*12 か月の色\*\* /,
    indent: "    ",
    body: (t) => [
      "| 月 | 名前 | 景色 | 地の色相 h | 鮮やかさ s | 暗さ d | 見出しの色相 a |",
      "|---|---|---|---|---|---|---|",
      ...t.MONTH_SKINS.map((k, i) => `| ${i + 1} | ${k.ja} | ${k.scene} | ${k.h} | ${k.s} | ${k.d} | ${k.a} |`),
    ],
  },
];

const beginOf = (b) => `<!-- ${b.name} から作る (node scripts/shared-ui-table.mjs)。手で書き換えない。正は ${b.src} -->`;
const endOf = (b) => `<!-- ここまで ${b.name} -->`;

/** 表 1 つの紙の行 (字下げ込み) */
export async function blockLines(b, root = ROOT) {
  const t = await load(root, b.src);
  return [beginOf(b), "", ...b.body(t), "", endOf(b)].map((l) => (l ? b.indent + l : ""));
}

/** 紙の今の印の間 [始め, 終わり] の行の番号 (無ければ null) */
function rangeOf(lines, b) {
  const a = lines.findIndex((l) => l.trim() === beginOf(b)), e = lines.findIndex((l) => l.trim() === endOf(b));
  return a < 0 || e < a ? null : [a, e];
}

/** 表の無い口の照らし。U-12t: ModTable の % の札 (data-chip="share") と行・畳む行の棒は、みな口 noShare で消える */
const MOD_TABLE = "src/components/for-share/mod-list/ModTable.vue";
function noShareProblems(root) {
  const s = read(root, MOD_TABLE);
  if (s == null) return [`U-12t: ${MOD_TABLE} が無い`];
  const out = [];
  if (!/noShare\?: boolean/.test(s)) out.push("U-12t: ModTable に口 noShare が無い");
  const tags = s.match(/<span[^>]*data-chip="share"[^>]*>/g) ?? [];
  const bars = s.match(/<span[^>]*:class="toneOf\(sec\)\.bar"[^>]*>/g) ?? [];
  const miss = [...tags, ...bars].filter((t) => !t.includes('v-if="!noShare"')).length;
  if (miss) out.push(`U-12t: ModTable の % の札・棒 ${miss} 個が noShare で消えない`);
  if (tags.length < 4) out.push(`U-12t: ModTable の % の札が ${tags.length} 個しか見つからない (見出し・畳む行・行・段の 4 つ)`);
  return out;
}

/** U-12u: MOD の表の文 (ModText の字の所・開いた段の表の文) はみな ModWords を通り、ModWords はスイッチ modWords で今の字だけに戻り、言葉の表が空でない */
function modWordsProblems(root) {
  const out = [];
  const text = read(root, "src/components/for-share/mod-list/ModText.vue") ?? "";
  if (!text.includes('<ModWords v-else :text="p.t" />')) out.push("U-12u: ModText の数でない字が ModWords を通らない");
  const table = read(root, MOD_TABLE) ?? "";
  if (!table.includes('<ModWords :text="t.text" />')) out.push("U-12u: ModTable の開いた段の表の文が ModWords を通らない");
  const words = read(root, "src/components/for-share/mod-list/ModWords.vue") ?? "";
  if (!words.includes('flag("modWords")') || !words.includes("<template v-else>{{ text }}</template>")) out.push("U-12u: ModWords がスイッチ modWords で今の字に戻らない");
  try {
    const t = JSON.parse(read(root, "src/components/for-share/mod-list/mod-terms.json") ?? "{}");
    if (!(Object.keys(t.ja ?? {}).length > 50 && Object.keys(t.en ?? {}).length > 50)) out.push("U-12u: 言葉の表 mod-terms.json の ja / en が 50 語に満たない");
  } catch { out.push("U-12u: 言葉の表 mod-terms.json が読めない"); }
  return out;
}
/** コードの字の照らし (verify のある表と、表の無い口)。返り = 合わない物の文 */
export async function verifyAll(root = ROOT) {
  const out = [];
  for (const b of BLOCKS) if (b.verify) out.push(...b.verify(await load(root, b.src), root));
  out.push(...noShareProblems(root));
  out.push(...modWordsProblems(root));
  return out;
}

/** 紙の文を作り直す。返り = { next, diffs: [表の名前の違い] , missing: [初めて置く所が無い] } */
export async function rebuild(text, root = ROOT) {
  const nl = text.includes("\r\n") ? "\r\n" : "\n";
  let lines = text.split(nl);
  const diffs = [], missing = [];
  for (const b of BLOCKS) {
    const want = await blockLines(b, root);
    const r = rangeOf(lines, b);
    if (r) {
      const have = lines.slice(r[0], r[1] + 1);
      if (have.join("\n") !== want.join("\n")) diffs.push(b.name);
      lines = [...lines.slice(0, r[0]), ...want, ...lines.slice(r[1] + 1)];
    } else {
      diffs.push(b.name);
      const i = lines.findIndex((l) => b.after.test(l));
      if (i < 0) { missing.push(b.name); continue; }
      lines = [...lines.slice(0, i + 1), ...want, ...lines.slice(i + 1)];
    }
  }
  return { next: lines.join(nl), diffs, missing };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = path.join(ROOT, PAPER);
  const text = readFileSync(file, "utf8");
  const { next, diffs, missing } = await rebuild(text);
  const probs = await verifyAll();
  for (const p of probs) console.log(`[一緒の部品の表] コードの字が表と合わない: ${p} (表とコードを一緒に直す)`);
  if (missing.length) { console.log(`[一緒の部品の表] 紙に置く所が見つからない: ${missing.join("・")}`); process.exit(1); }
  if (process.argv.includes("--check")) {
    for (const d of diffs) console.log(`[一緒の部品の表] 紙の ${d} の節が表と違う・無い (node scripts/shared-ui-table.mjs で作り直す。手で書き換えない)`);
    if (!diffs.length && !probs.length) console.log(`一緒の部品の表 落ち 0 (${BLOCKS.length} 表)`);
    process.exit(diffs.length || probs.length ? 1 : 0);
  }
  if (next !== text) writeFileSync(file, next);
  console.log(`紙の表の節を作った (${BLOCKS.map((b) => b.name).join("・")}、書き直し ${diffs.length})`);
  if (probs.length) process.exit(1);
}
