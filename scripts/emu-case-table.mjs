// emu-case-table.mjs — 紙 docs/spec/emu.md の ③ H 節の「場面 → 答え」(M-43・M-63・M-51) を、表 src/state/emulator/emu-case-table.ts から作り、
// コードが表どおりかを本物の関数・本番のデータで回して見る (12-04 決まりの機械管理を強くする、ブラック 263・オーナー「あ」)。
//   node scripts/emu-case-table.mjs          紙の EMU_CASES の印の間を書き直す (無ければ EMU_RULES の印の後ろに足す)
//   node scripts/emu-case-table.mjs --check  書き直さず、次のどれかがあれば「[エミュの場面]」で知らせて 1 で終わる
//     - 紙の EMU_CASES の節が表と違う / 紙の行 (M-43・M-43a〜c・M-51・M-63) の文に表の言い回しが無い
//     - M-43: use-held-shares (for-share) を本番のデータで回した出し方が表の HELD_SHOW と違う / 表のマスで回らなかった物がある
//     - M-63: routeFromBlockKey (route-race) の答えが表の ROUTE_FROM_CHECKS の順の答えと違う / 理由の鍵に文が無い
//     - M-51: StageQualityBar (for-share) の長押しの間・幅が表の QUALITY_HOLD と違う
//     - M-43 ブラッド MOD の節 (12-14): 全部の部位で節の行・0%・持った時に出さない・表の無い部位は節なし・見出しの日英・赤が表の BLOOD_SECTION と違う /
//       src で blood を頼む所が BLOOD_SECTION の passOnly (StageModList) と via (ModTable) 以外にある / 紙の M-43 の文に見出しの日英・言い回しが無い
// 正は表のファイル。答えを出すコードは持ち場の外なので、答えを変える時は持ち主に頼み、同じ commit で表と紙の行の文を直す。
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAPER = "docs/spec/emu.md";
const TABLE = "src/state/emulator/emu-case-table.ts";
const ENTRY = "scripts/_emu-case-entry.ts";
const QBAR = "src/components/for-share/item/StageQualityBar.vue";
export const BEGIN = `<!-- EMU_CASES から作る (node scripts/emu-case-table.mjs)。手で書き換えない。正は ${TABLE} (答えを出すコードは use-held-shares・route-race・StageQualityBar で、--check が回して比べる) -->`;
export const END = "<!-- ここまで EMU_CASES -->";
const AFTER = "<!-- ここまで EMU_RULES -->";

export const loadTable = async (root = ROOT) => import(pathToFileURL(path.join(root, TABLE)).href);

/** M-51 StageQualityBar の長押しの数 (コードの形が変わって読めなければ null) */
export function qualityHoldOf(root = ROOT) {
  const text = readFileSync(path.join(root, QBAR), "utf8");
  const every = /\{\s*step\(d\);\s*rep = setTimeout\(tick, (\d+)\);\s*\}/.exec(text);
  const first = /^\s*rep = setTimeout\(tick, (\d+)\);/m.exec(text);
  const minus = /hold\(-(\d+)\)/.exec(text), plus = /hold\((\d+)\)/.exec(text);
  return {
    firstMs: first ? Number(first[1]) : null,
    everyMs: every ? Number(every[1]) : null,
    step: minus && plus && minus[1] === plus[1] ? Number(plus[1]) : null,
  };
}

const sec = (ms) => String(ms / 1000);
const holdWords = (t, k) => t.QUALITY_HOLD_WORDS[k].replace("{sec}", sec(t.QUALITY_HOLD[k])).replace("{v}", String(t.QUALITY_HOLD[k]));

/** 紙の EMU_CASES の中身 (印の間) */
export function blockOf(t) {
  const out = [BEGIN, ""];
  out.push("M-43 MOD 一覧の 1 行の出し方 (持っていない / 持っている × 行の状態):", "");
  out.push("| 行の状態 | 持っていない | 持っている |", "|---|---|---|");
  for (const s of t.HELD_STATES) out.push(`| ${t.HELD_STATE_WORDS[s]} | ${t.SHOW_WORDS[t.HELD_SHOW.free[s]].text} | ${t.SHOW_WORDS[t.HELD_SHOW.held[s]].text} |`);
  out.push("", `- M-63 今のアイテムから始められない理由 (上から順に確かめる。どれかに当たれば「始めの状態」の選びごと出さない): ${t.ROUTE_FROM_CHECKS.map((c, i) => `${i + 1} ${c.when} (${c.key})`).join(" → ")}。どれにも当たらなければ選べる。`);
  out.push(`- M-51 品質の − / +: ${t.QUALITY_HOLD.step}% ずつ、長押しは押した時に 1 つ、${sec(t.QUALITY_HOLD.firstMs)} 秒後から ${sec(t.QUALITY_HOLD.everyMs)} 秒ごと。`);
  out.push("", END);
  return out.join("\n");
}

/** 紙の行の文 (箇条の 1 行目) */
function rowText(text, id) {
  const m = new RegExp(`^\\s*- \\*\\*${id.replace(/-/g, "\\-")}\\b[^\\n]*`, "m").exec(text);
  return m ? m[0] : null;
}

/** 紙の行の文に表の言い回しが無い所 */
export function wordGaps(t, text) {
  const want = [];
  const used = new Set([...Object.values(t.HELD_SHOW.free), ...Object.values(t.HELD_SHOW.held)]);
  for (const k of t.SHOW_KINDS) { const w = t.SHOW_WORDS[k]; if (used.has(k) && w.row && w.words) want.push([w.row, w.words, `M-43 の出し方 ${k}`]); }
  for (const c of t.ROUTE_FROM_CHECKS) want.push(["M-63", c.words, `M-63 の ${c.key}`]);
  for (const k of Object.keys(t.QUALITY_HOLD)) want.push(["M-51", holdWords(t, k), `M-51 の ${k} = ${t.QUALITY_HOLD[k]}`]);
  for (const w of t.TABLET_EMU.words) want.push([t.TABLET_EMU.row, w, "M-16c の石板"]);
  for (const w of t.WAYSTONE_EMU.words) want.push([t.WAYSTONE_EMU.row, w, "M-16d のウェイストーン"]);
  for (const w of t.SAVE_EMU.words) want.push([t.SAVE_EMU.row, w, "M-15c のアイテムの保存"]);
  const B = t.BLOOD_SECTION;
  for (const w of [`「${B.ja}」`, `"${B.en}"`, ...B.words]) want.push([B.row, w, "M-43 のブラッド MOD の節"]);
  const bad = [];
  for (const [row, w, what] of want) {
    const line = rowText(text, row);
    if (line === null) bad.push(`${row} の行が紙に無い (${what})`);
    else if (!line.includes(w)) bad.push(`${row} の文に「${w}」が無い (${what}。表を変えたら紙の行の文も直す)`);
  }
  return bad;
}

/** コードを回して表と比べる (違い・回らなかったマスの文) */
export async function codeGaps(t, root = ROOT) {
  const bad = [], note = [];
  // M-51
  const q = qualityHoldOf(root);
  for (const k of Object.keys(t.QUALITY_HOLD)) {
    if (q[k] === null) bad.push(`M-51 ${QBAR} から ${k} が読めない (コードの形が変わった。台本の読み方を直すか、持ち主のデザインに聞く)`);
    else if (q[k] !== t.QUALITY_HOLD[k]) bad.push(`M-51 ${k}: コード ${q[k]} ≠ 表 ${t.QUALITY_HOLD[k]} (${QBAR})`);
  }
  // M-43・M-63 は束ねて回す
  const { bundleEntry } = await import(pathToFileURL(path.join(root, "scripts/_bundle-ts.mjs")).href);
  const M = await bundleEntry(path.join(root, ENTRY));
  const h = M.heldCases();
  for (const s of h.scenes) if (s.includes(":")) bad.push(`M-43 ${s}`);
  const seen = new Set();
  for (const [key, n] of Object.entries(h.cells)) {
    const [side, st, show] = key.split("|");
    seen.add(`${side}|${st}`);
    const want = t.HELD_SHOW[side]?.[st];
    if (want !== show) bad.push(`M-43 ${side === "held" ? "持っている" : "持っていない"}・${st}: 画面 ${show} ≠ 表 ${want ?? "(表に無い状態)"} (${n} 行)`);
  }
  for (const side of ["free", "held"])
    for (const st of t.HELD_STATES)
      if (t.HELD_SHOW[side][st] !== "none" && !seen.has(`${side}|${st}`)) bad.push(`M-43 ${side}・${st} の場面が回らなかった (scripts/_emu-case-entry.ts の SCENES に足す)`);
  note.push(`M-43 ${h.scenes.length} 場面・${h.rows} 行・持った時の段 ${h.tiers}`);
  const r = M.routeFromCases(t.ROUTE_FROM_RARITIES);
  for (const c of r) {
    const hit = t.ROUTE_FROM_CHECKS.find((x) => (x.key === "notRare" && c.rarity !== "rare") || (x.key === "corrupted" && c.corrupted) || (x.key === "noMods" && c.mods === "無し"));
    const want = hit ? hit.key : null;
    if (want !== c.key) bad.push(`M-63 ${c.rarity}・コラプト ${c.corrupted ? "有" : "無"}・MOD ${c.mods}: エンジン ${c.key ?? "選べる"} ≠ 表 ${want ?? "選べる"}`);
  }
  for (const x of t.ROUTE_FROM_CHECKS) if (!M.hasOffWords(x.key)) bad.push(`M-63 理由の鍵 ${x.key} に文が無い (route-race の OFF_WORDS)`);
  note.push(`M-63 ${r.length} 組`);
  // M-43 ブラッド MOD の節 (全部の部位・持たない / エクザルト / カオス)
  const B = t.BLOOD_SECTION, b = M.bloodCases(["exalt", "chaos"]);
  for (const x of b.bad) bad.push(`M-43 ブラッド ${x}`);
  if (b.label.ja !== B.ja) bad.push(`M-43 ブラッドの見出し (日): コード「${b.label.ja}」≠ 表「${B.ja}」(mod-list の groupLabelOf)`);
  if (b.label.en !== B.en) bad.push(`M-43 ブラッドの見出し (英): コード "${b.label.en}" ≠ 表 "${B.en}" (mod-list の groupLabelOf)`);
  if (!b.tone.includes(B.tone)) bad.push(`M-43 ブラッドの節の色: toneOf の札「${b.tone}」に ${B.tone} が無い (stage-mod-list-look)`);
  const bseen = new Set();
  for (const [key, n] of Object.entries(b.cells)) {
    const [side, show] = key.split("|");
    bseen.add(side);
    if (B.show[side] !== show) bad.push(`M-43 ブラッド ${side === "held" ? "持っている" : "持っていない"}: 画面 ${show} ≠ 表 ${B.show[side]} (${n} 行)`);
  }
  for (const side of ["free", "held"]) if (!bseen.has(side)) bad.push(`M-43 ブラッド ${side} の場面が回らなかった`);
  if (!b.withTable) bad.push("M-43 ブラッドの表のある部位が 1 つも無い (blood-mods の bloodModIdsFor)");
  note.push(`M-43 ブラッド ${b.withTable}/${b.classes} 部位・${b.rows} 行`);
  bad.push(...bloodPassGaps(B, root));
  // M-16c 石板 (12-25): エミュのベース選びに 8 種・シミュは 0・ノーマルから・品質の帯なし・棚は石板の時だけ古代のインフューザー
  const T = t.TABLET_EMU, tc = M.tabletCases();
  if (tc.emu !== T.kinds) bad.push(`M-16c エミュのベース選びの石板 ${tc.emu} ≠ 表 ${T.kinds} (baseCatalog の tablets)`);
  if (tc.sim !== 0) bad.push(`M-16c tablets を渡さない一覧 (シミュ) に石板が ${tc.sim} (0 のはず)`);
  if (tc.start.join() !== T.start) bad.push(`M-16c 選んだ時のレアリティ ${tc.start.join("・")} ≠ 表 ${T.start} (freshItem)`);
  if (tc.quality.join() !== String(T.quality)) bad.push(`M-16c 品質の帯 (hasQuality) ${tc.quality.join("・")} ≠ 表 ${T.quality}`);
  if (tc.shelf.join() !== T.shelf.join()) bad.push(`M-16c 石板の棚 ${tc.shelf.join("・") || "(無し)"} ≠ 表 ${T.shelf.join("・")} (tabletShelf)`);
  if (tc.ringShelf !== 0) bad.push(`M-16c 石板でない品 (金の指輪) にも石板の棚が出る (tabletShelf)`);
  note.push(`M-16c 石板 ${tc.emu} 種`);
  // M-16d ウェイストーン (12-26): エミュに 16 ティア・シミュは 0・ノーマルから・品質の帯なし・棚はウェイストーンの時だけヴァール・骨は背骨だけ・カオスのお告げ 4 つ・MOD を足すとご褒美が上がる
  const W = t.WAYSTONE_EMU, wc = M.waystoneCases();
  if (wc.emu !== W.kinds) bad.push(`M-16d エミュのベース選びのウェイストーン ${wc.emu} ≠ 表 ${W.kinds} (baseCatalog の waystones)`);
  if (wc.sim !== 0) bad.push(`M-16d waystones を渡さない一覧 (シミュ) にウェイストーンが ${wc.sim} (0 のはず)`);
  if (wc.start.join() !== W.start) bad.push(`M-16d 選んだ時のレアリティ ${wc.start.join("・")} ≠ 表 ${W.start} (freshItem)`);
  if (wc.quality.join() !== String(W.quality)) bad.push(`M-16d 品質の帯 (hasQuality) ${wc.quality.join("・")} ≠ 表 ${W.quality}`);
  if (wc.shelf.join() !== W.shelf.join()) bad.push(`M-16d ウェイストーンの棚 ${wc.shelf.join("・") || "(無し)"} ≠ 表 ${W.shelf.join("・")} (waystoneShelf)`);
  if (wc.ringShelf !== 0) bad.push(`M-16d ウェイストーンでない品 (金の指輪) にもウェイストーンの棚が出る (waystoneShelf)`);
  if (wc.bones.join() !== W.bones.join()) bad.push(`M-16d ウェイストーンの骨 ${wc.bones.join("・")} ≠ 表 ${W.bones.join("・")} (bonesFor)`);
  if (wc.chaosOmens !== W.chaosOmens || wc.ringChaosOmens !== 0) bad.push(`M-16d カオスのお告げ ウェイストーン ${wc.chaosOmens}・金の指輪 ${wc.ringChaosOmens} ≠ 表 ${W.chaosOmens}・0 (omensAllowedFor)`);
  const up = wc.sums.every((v, i) => i === 0 || v > wc.sums[i - 1]);
  if (up !== W.rewardsUp) bad.push(`M-16d 変成 → 王者 → 高貴 のご褒美の合計 ${wc.sums.join(" → ")} が上がり続けない (waystoneRewardsOf)`);
  note.push(`M-16d ウェイストーン ${wc.emu} ティア・ご褒美 ${wc.sums.join("→")}`);
  // M-15c アイテムの保存 (12-26): 置き場の鍵・15 個 (シミュのレシピと同じ数) をファイルの字で
  bad.push(...saveGaps(t.SAVE_EMU, root));
  note.push(`M-15c アイテムの保存 ${t.SAVE_EMU.cap} 個`);
  return { bad, note };
}

/** M-15c: stage-saves.ts の KEY・SAVE_CAP とシミュの RECIPE_CAP (tree-room.ts) が表と同じか */
export function saveGaps(S, root = ROOT) {
  const bad = [];
  const src = readFileSync(path.join(root, "src/state/emulator/stage-saves.ts"), "utf8");
  const sim = readFileSync(path.join(root, "src/state/simulator/tree-room.ts"), "utf8");
  const key = /const KEY = "([^"]+)"/.exec(src)?.[1], cap = Number(/SAVE_CAP = (\d+)/.exec(src)?.[1]), simCap = Number(/RECIPE_CAP = (\d+)/.exec(sim)?.[1]);
  if (key !== S.key) bad.push(`M-15c 置き場の鍵 ${key} ≠ 表 ${S.key} (stage-saves.ts の KEY)`);
  if (cap !== S.cap) bad.push(`M-15c 保存できる数 ${cap} ≠ 表 ${S.cap} (SAVE_CAP)`);
  if (simCap !== S.cap) bad.push(`M-15c シミュのレシピの数 ${simCap} とアイテムの保存の数 ${S.cap} が違う (RECIPE_CAP、M-15c はシミュと同じ数)`);
  return bad;
}

/** src のどこが modListFor に blood を頼むか (vue の :blood= と modListFor(…blood…))。passOnly と via 以外にあれば・passOnly / via に無ければ違い */
export function bloodPassGaps(B, root = ROOT) {
  const hits = new Set();
  const walk = (dir) => {
    for (const e of readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(rel);
      else if (/\.(vue|ts)$/.test(e.name)) {
        const s = readFileSync(path.join(root, rel), "utf8");
        if (/:blood="/.test(s) || /modListFor\([^)]*\bblood\s*:/.test(s)) hits.add(rel);
      }
    }
  };
  walk("src");
  const ok = new Set([...B.passOnly, ...B.via]), bad = [];
  for (const f of hits) if (!ok.has(f)) bad.push(`M-43 ブラッドの節を ${f} が頼んでいる (紙は ${B.passOnly.join("・")} だけ。広げるなら紙の行と表を直す)`);
  for (const f of ok) if (!hits.has(f)) bad.push(`M-43 ブラッドの節を ${f} が頼んでいない (表の passOnly / via と違う)`);
  return bad;
}

/** 紙の今の印の間 (無ければ null) */
export function paperBlockOf(text) {
  const a = text.indexOf(BEGIN), b = text.indexOf(END);
  return a < 0 || b < a ? null : text.slice(a, b + END.length).split(/\r?\n/).join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const t0 = Date.now();
  const t = await loadTable();
  const want = blockOf(t);
  const file = path.join(ROOT, PAPER), text = readFileSync(file, "utf8"), nl = text.includes("\r\n") ? "\r\n" : "\n";
  const have = paperBlockOf(text);
  if (process.argv.includes("--check")) {
    const bad = [];
    if (have === null) bad.push(`紙 ${PAPER} に EMU_CASES の印が無い (node scripts/emu-case-table.mjs で作る)`);
    else if (have !== want) bad.push(`紙の EMU_CASES の節が表 ${TABLE} と違う (node scripts/emu-case-table.mjs で作り直す。手で書き換えない)`);
    bad.push(...wordGaps(t, text));
    const c = await codeGaps(t);
    bad.push(...c.bad);
    for (const b of bad) console.log(`[エミュの場面] ${b}`);
    if (!bad.length) console.log(`[エミュの場面] 紙の節・行の文・コードの答えは表と同じ (${c.note.join("・")}、${((Date.now() - t0) / 1000).toFixed(1)} 秒)`);
    process.exit(bad.length ? 1 : 0);
  }
  let next;
  if (have !== null) next = text.slice(0, text.indexOf(BEGIN)) + want.split("\n").join(nl) + text.slice(text.indexOf(END) + END.length);
  else {
    const at = text.indexOf(AFTER);
    if (at < 0) { console.log("[エミュの場面] 紙の EMU_RULES の終わりの印が見つからない"); process.exit(1); }
    const end = at + AFTER.length;
    next = text.slice(0, end) + nl + nl + want.split("\n").join(nl) + text.slice(end);
  }
  writeFileSync(file, next);
  console.log(`紙の EMU_CASES を作った (M-43 の状態 ${t.HELD_STATES.length}・M-63 の確かめ ${t.ROUTE_FROM_CHECKS.length}・M-51)`);
  for (const g of wordGaps(t, readFileSync(file, "utf8"))) console.log(`[エミュの場面] ${g}`);
}
