/**
 * check-post-plus.mjs — 人の記事の 12-11 の強化の見張り (post.md P-28・P-29・P-77b)。
 *   P-28: 記事へのリンク `[題](https://exiledesk.com/blog/u/<id>/)` は同じタブの .ugc-post-link (nofollow・target 無し)、
 *         1 本だけの段落は .ugc-post-card、それ以外の先・形の崩れた先はふつうの外へのリンク。外へのリンクの数 (gates.ts の postMaxLinks) に数えない
 *   P-29: 端末の時刻 (exiledesk.blog.seen) より後の記事だけ新しい・初めての端末は光らせない・同じページで 2 回呼んでも同じ・時刻は戻らない
 *   P-77b: 投稿の窓の「X にポスト」はいつも出す (スイッチ postShareX は 12-18 に片付けた、G-56)・公開した時だけ・x.com/intent/post に text = 題・url = 読むページ (P-77 の帯の X と同じ形)
 *   node scripts/check-post-plus.mjs
 */
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const require_ = createRequire(import.meta.url);
function findEsbuild() {
  try { return require_.resolve("esbuild"); } catch {
    const store = "node_modules/.pnpm";
    const dir = readdirSync(store).find((d) => d.startsWith("esbuild@"));
    return require_.resolve("esbuild", { paths: [join(store, dir, "node_modules")] });
  }
}
const { build } = await import(pathToFileURL(findEsbuild()).href);
const dir = mkdtempSync(join(tmpdir(), "postplus-"));
let k = 0;
const bundle = async (entry) => {
  const out = join(dir, `m${k++}.mjs`);
  await build({ entryPoints: [entry], outfile: out, bundle: true, format: "esm", platform: "neutral", logLevel: "error", external: ["@tiptap/*"] });
  return import(pathToFileURL(out).href);
};

let ng = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "[OK]  " : "[NG]  "} ${name}${detail ? `\n    ${detail}` : ""}`); if (!ok) ng++; };

// ── P-28 記事へのリンク ──
const { blogHtml } = await bundle("src/services/blog/blog-md.ts");
const { linkCount, postLinkCount } = await bundle("src/views/post/post-md.ts");
const html = (md) => blogHtml(md, () => "", "ja", { ugc: true });
const card = html("[カオスの記事](https://exiledesk.com/blog/u/AbC123xYz0/)\n");
check("P-28 1 本だけの段落は箱の札・同じタブ", card === '<p class="ugc-post-card"><a href="https://exiledesk.com/blog/u/AbC123xYz0/" class="ugc-post-link">カオスの記事</a></p>', card);
const inl = html("文の中の[別の記事](https://exiledesk.com/blog/u/Zz99/)と[外](https://example.com)\n");
check("P-28 文の中は札にしない・外のリンクは nofollow のまま", inl.startsWith("<p>") && inl.includes('class="ugc-post-link"') && inl.includes('href="https://example.com" rel="ugc nofollow noopener" target="_blank"'), inl);
const bad = html("[偽](https://exiledesk.com/blog/u/x/?a=1)\n\n[偽2](https://evil.example/blog/u/AbC/)\n");
check("P-28 形の違う先は記事へのリンクにしない", !bad.includes("ugc-post-link") && (bad.match(/nofollow/g) ?? []).length === 2, bad);
const two = html("[a](https://exiledesk.com/blog/u/A1/)\n[b](https://exiledesk.com/blog/u/B2/)\n");
check("P-28 2 本の段落は札にしない", !two.includes("ugc-post-card"), two);
const md = "[a](https://exiledesk.com/blog/u/A1/) [b](https://example.com) ![x](i/1)";
check("P-28 外へのリンクの数に数えない (別に数える)", linkCount(md) === 1 && postLinkCount(md) === 1, `links=${linkCount(md)} post=${postLinkCount(md)}`);

// ── P-29 新しい記事の印 ──
const store = () => { const m = new Map(); return { getItem: (x) => (m.has(x) ? m.get(x) : null), setItem: (x, v) => m.set(x, String(v)), removeItem: (x) => m.delete(x) }; };
const fresh = async () => { globalThis.localStorage = store(); globalThis.sessionStorage = store(); return bundle("src/views/post/post-seen.ts"); };
const posts = [{ id: "c", publishedAt: 300 }, { id: "b", publishedAt: 200 }, { id: "a", publishedAt: 100 }];
{
  const { markNew } = await fresh();
  const s = markNew(posts);
  check("P-29 初めての端末は光らせず時刻だけ置く", s.size === 0 && localStorage.getItem("exiledesk.blog.seen") === "300", `fresh=${[...s]} seen=${localStorage.getItem("exiledesk.blog.seen")}`);
}
{
  const { markNew } = await fresh();
  localStorage.setItem("exiledesk.blog.seen", "150");
  const s1 = markNew(posts), s2 = markNew(posts);
  check("P-29 前に見た時より後だけ・同じページで 2 回でも同じ", [...s1].join() === "c,b" && [...s2].join() === "c,b", `1回目=${[...s1]} 2回目=${[...s2]}`);
  check("P-29 時刻を一番新しい記事へ進め、回の控えに id", localStorage.getItem("exiledesk.blog.seen") === "300" && sessionStorage.getItem("exiledesk.blog.newIds") === '["c","b"]', `${localStorage.getItem("exiledesk.blog.seen")} ${sessionStorage.getItem("exiledesk.blog.newIds")}`);
  markNew([{ id: "a", publishedAt: 100 }]);
  check("P-29 古い並びで時刻を戻さない", localStorage.getItem("exiledesk.blog.seen") === "300");
}
{
  const { markNew } = await fresh();
  localStorage.setItem("exiledesk.blog.seen", "300");
  check("P-29 次に開いた時はもう光らない", markNew(posts).size === 0);
}

// ── P-77b 投稿の後の X にポスト ──
{
  const src = readFileSync("src/views/post/PostSubmitDialog.vue", "utf8");
  const btn = src.match(/<a [^>]*data-post-share-x[^>]*>/)?.[0] ?? "";
  check("P-77b ボタンは公開した時だけ (スイッチ無し)", btn.includes("done.status === 'published'") && !btn.includes("flag("), btn);
  check("P-77b 新しいタブで開く", btn.includes('target="_blank"') && btn.includes('rel="noopener"'), btn);
  const x = src.match(/const xUrl = [^\n]*/)?.[0] ?? "";
  check("P-77b X の形は P-77 の帯と同じ (x.com/intent/post・text = 題・url = 読むページ)", x.includes("https://x.com/intent/post?text=${encodeURIComponent(d.title.value.trim())}&url=${encodeURIComponent(url())}"), x);
}

console.log(ng ? `\nNG ${ng} 件` : "\n全部 OK");
process.exit(ng ? 1 : 0);
