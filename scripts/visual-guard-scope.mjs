#!/usr/bin/env node
/**
 * visual-guard-scope.mjs — 出しの中の見た目の見張り (shared-ui U-87・U-88 ②) を回すかを決める
 * (12-05 オーナー「5 分以内に毎回出したいけど良い塩梅ないかな」→ ブラック 263 の案ア「見た目の見張りも前の出しから画面のファイルが変わった時だけ・台本が決める」に「ア」)。
 * 回すかは台本だけが決める (AI・係が決める道は無い。手本 = release.md R-06e の scripts/recipe-guards.mjs):
 *   ① 前の出し = git log の「release: v」の commit のうち、今の版 (package.json) でない一番新しい物 (recipe-guards・pre-deploy-guard と同じ探し方)
 *   ② 画面のファイル = Web の入口 (src/web/main.ts) と見張りの台本が読み込む物全部 (esbuild の metafile で機械で出す。.vue は script の import と <style src> と
 *      import.meta.glob を辿る。手で選ばない) + ALWAYS の置き場 (CSS・i18n・public・入口の HTML・作りの設定・見張りの台本と見本)
 *   ③ 前の出しから今の作業中のファイルまでに ② が 1 つでも変わっていれば回す。0 なら飛ばす。迷う所は回す側に倒す (取り込みの一覧が作れない時も回す)
 *   ただし IGNORE の行だけの変わりは数えない (出しの commit が毎回触る版の番号・強制更新の合図・更新内容の文。訳は表の注釈)
 *   node scripts/visual-guard-scope.mjs [--since <commit>]   … 決めた 1 行を出す (回さない。確かめ用)
 *   import { screenScope } from "./visual-guard-scope.mjs"   … pre-deploy-guard.mjs が使う ({ run, prev, changed, seen, ignored, why })
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/** esbuild で辿る入口: Web の入口・作りの設定 (define の木の組み方の版)・見張りの表と見本の木の読み */
const ENTRIES = ["src/web/main.ts", "vite.web.config.ts", "src/web/visual-scene-table.ts", "scripts/_visual-guard-tree-entry.ts"];
/** 取り込みの一覧に出ないが画面に効く置き場 (頭がこれで始まるファイル) */
const ALWAYS = [
  "web.html", "index.html", "public/", "src/i18n/", "src/style.css", "src/styles/", "pnpm-lock.yaml",
  "scripts/visual-guard", "scripts/sim-watch/cdp.mjs", "scripts/_bundle-ts.mjs", "scripts/pre-deploy-guard.mjs",
];
/** 変わった行がこの形だけなら数えないファイル。true = ファイルごと数えない */
const IGNORE = {
  // 画面が読むのは版の番号だけ (force-update.ts)。字は桁が同じなら幅が変わらないので、桁が変わった時だけ数える (下の verDigits)。
  // 台本の行の変わりは画面に効かない。入れ物の変わりは pnpm-lock.yaml (ALWAYS) に出る
  "package.json": "version",
  // 強制更新の合図 (U-35)。見張りは同じ作りの /force.txt を読むので窓は出ない (2 行目は 0.1.804 以下の人の返事の合図で、今の画面は読まない)
  "public/force.txt": true,
  // 更新内容の文。起動直後の窓は ?rec=1 で出ず (WebApp.vue)、更新内容の窓を開く場面は表に無い
  "src/data/changelog.json": true, "src/data/changelog-notes.json": true, "src/data/changelog-notes-en.json": true,
};

const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 << 20 });

/** esbuild を探す (pnpm の store の下も)。pre-deploy-scope.mjs も使う */
export function esbuildOf() {
  const req = createRequire(join(ROOT, "package.json"));
  try { return req("esbuild"); } catch {
    const store = join(ROOT, "node_modules/.pnpm");
    const dir = readdirSync(store).find((d) => d.startsWith("esbuild@"));
    if (!dir) throw new Error("esbuild が見つからない (pnpm install)");
    return req(req.resolve("esbuild", { paths: [join(store, dir, "node_modules")] }));
  }
}

/** .vue は script の import・<style src>・import.meta.glob (字のままの道だけ) を side-effect の import に直して辿る (中身は要らない) */
const vuePlugin = {
  name: "vg-vue-deps",
  setup(b) {
    b.onLoad({ filter: /\.vue$/ }, (a) => {
      const src = readFileSync(a.path, "utf8");
      const deps = new Set();
      for (const m of src.matchAll(/\bimport\s+(?:type\s+)?(?:[\w*{}\s,$]+?\s+from\s+)?["']([^"']+)["']/g)) deps.add(m[1]);
      for (const m of src.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)) deps.add(m[1]);
      for (const m of src.matchAll(/import\.meta\.glob(?:<[^>]*>)?\(\s*["']([^"'*]+)["']/g)) deps.add(m[1]);
      for (const m of src.matchAll(/<style[^>]*\bsrc=["']([^"']+)["']/g)) deps.add(m[1]);
      return { contents: [...deps].map((d) => `import ${JSON.stringify(d)};`).join("\n") + "\nexport default {};", loader: "js", resolveDir: dirname(a.path) };
    });
    // JS・TS・JSON・.vue 以外 (絵・音・.lua など) は中身を読まない (一覧に載れば足りる)
    b.onLoad({ filter: /.*/ }, (a) => (/\.([cm]?[jt]sx?|json|vue)$/.test(a.path) ? undefined : { contents: "", loader: "empty" }));
    // ?raw・?url などの後ろは外して同じファイルを指す。/ で始まる道 (public の物) と virtual: は外 (public は ALWAYS で見る)
    b.onResolve({ filter: /\?/ }, (a) => ({ path: resolve(a.resolveDir, a.path.replace(/\?.*$/, "")) }));
    b.onResolve({ filter: /^(\/|virtual:|https?:|data:)/ }, (a) => ({ path: a.path, external: true }));
  },
};

/** ② 画面のファイル (取り込みの一覧)。作れない時は null (= 回す) */
async function screenFiles() {
  const empty = Object.fromEntries([".svg", ".png", ".webp", ".jpg", ".jpeg", ".gif", ".woff", ".woff2", ".ttf", ".mp3", ".ogg", ".wav", ".txt", ".md", ".html", ".wasm"].map((x) => [x, "empty"]));
  const r = await esbuildOf().build({
    absWorkingDir: ROOT, entryPoints: ENTRIES, bundle: true, write: false, outdir: "out", platform: "browser", format: "esm",
    packages: "external", metafile: true, logLevel: "silent", plugins: [vuePlugin], loader: { ...empty, ".css": "empty" },
  });
  return new Set(Object.keys(r.metafile.inputs).map((f) => f.replace(/\\/g, "/")).filter((f) => !f.startsWith("..") && !/^[a-z-]+:/.test(f)));
}

/** ① 前の出し */
export function prevRelease(since) {
  if (since) return since;
  const ver = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
  const relRe = new RegExp(`^\\w+ release: v${ver.replace(/\./g, "\\.")}(?![\\d.])`);
  return git("log", "--format=%H %s", "--grep=^release: v", "-20").split(/\r?\n/).find((l) => l && !relRe.test(l))?.split(" ")[0];
}

const verDigits = (v) => String(v ?? "").replace(/\d+/g, (d) => "9".repeat(d.length));
/** そのファイルの変わりが数えない行だけか */
function onlyIgnorable(prev, f) {
  const re = IGNORE[f];
  if (re === true) return true;
  if (re === "version") {
    // 版の番号の桁が変わった (0.1.99 → 0.1.100 など) 時は字の幅が変わり得るので数える
    const was = (() => { try { return JSON.parse(git("show", `${prev}:package.json`)).version; } catch { return null; } })();
    return verDigits(was) === verDigits(JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version);
  }
  if (!re) return false;
  const lines = git("diff", "-U0", ...createRequire(import.meta.url)("../.claude/hooks/gitplain.cjs").TEXT, prev, "--", f).split(/\r?\n/).filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---) /.test(l)).map((l) => l.slice(1));
  return lines.every((l) => l.trim() === "" || re.test(l));
}

/** 回すか決める。{ run, prev, changed (数えた変わり), seen (見たファイルの数), ignored (数えない変わり), why (1 行) } */
export async function screenScope({ since } = {}) {
  const prev = prevRelease(since);
  if (!prev) return { run: true, prev: null, changed: [], seen: 0, ignored: [], why: "前の出しの commit が見つからない → 回す" };
  const short = prev.slice(0, 9);
  let files;
  try { files = await screenFiles(); } catch (e) {
    return { run: true, prev, changed: [], seen: 0, ignored: [], why: `回す: 画面のファイルの一覧が作れない (${(e?.errors?.[0] ? `${e.errors[0].text} ${e.errors[0].location?.file ?? ""}` : String(e?.message ?? e).split("\n")[0]).slice(0, 200)})` };
  }
  const hit = (f) => files.has(f) || ALWAYS.some((p) => f === p || f.startsWith(p));
  const touched = [...new Set([...git("diff", "--name-only", prev).split(/\r?\n/), ...git("ls-files", "--others", "--exclude-standard").split(/\r?\n/)]
    .map((f) => f.trim()).filter((f) => f && hit(f)))];
  const changed = touched.filter((f) => !onlyIgnorable(prev, f));
  const ignored = touched.filter((f) => !changed.includes(f));
  const ign = ignored.length ? ` (版の番号・強制更新の合図・更新内容だけの変わり ${ignored.length} は数えない)` : "";
  if (!changed.length) return { run: false, prev, changed, seen: files.size, ignored, why: `飛ばした: 前の出し ${short} から画面の変わり 0 (見たファイル ${files.size} + 置き場 ${ALWAYS.length})${ign}` };
  return { run: true, prev, changed, seen: files.size, ignored, why: `回す: 前の出し ${short} から画面の変わり ${changed.length} (${changed.slice(0, 8).join("・")}${changed.length > 8 ? " ほか" : ""})${ign}` };
}

// 直に呼ばれた時: 決めた 1 行を出すだけ
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const at = a.indexOf("--since");
  const t = Date.now();
  const s = await screenScope({ since: at >= 0 ? a[at + 1] : undefined });
  console.log(`[見た目の見張りの範囲] ${s.why} (${Date.now() - t} ms、--dry なので回さない)`);
  if (a.includes("--list")) console.log(`見たファイル ${s.seen}\n数えた: ${s.changed.join(" ")}\n数えない: ${s.ignored.join(" ")}`);
}
