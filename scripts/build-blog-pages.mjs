#!/usr/bin/env node
/**
 * build-blog-pages.mjs — ブログ (クラフトで発見した事のエッセイ風のレポート) の静的なページを作る (2026-10-22 オーナー、AdSense の「有用性の低いコンテンツ」への答えも兼ねる)
 *
 * 記事の元は src/data/blog/<slug>.<ja|en>.md (書き方は src/data/blog/README.md)。読み方と Markdown の変換は src/services/blog/blog-md.ts の 1 か所。
 * 出す物: /blog/<slug>/ と /en/blog/<slug>/ (JS 無しで読める HTML・OGP・構造化データ Article・hreflang)、一覧 /blog/・/en/blog/、
 * クラフト台の右の列が読む /blog/index.json (新しい順)、絵 /blog/img/、サイトマップへの追記。見た目は読み物のページ (build-seo-pages.mjs) に合わせる。
 * 見た目は白い紙面 (2026-10-22 オーナー「記事は note 準拠、後ろが白い方が読みやすい」): 本文の幅 640px・18px・行間 2、本文の横には何も置かない。
 * 広告は note のように本文の下に横長のバナー 1 つ + 長い記事 (見出し 4 つ以上) は真ん中の見出しの前に 1 つ (--drafts = 開発版では見本の箱)。
 * 見本の記事 (slug sample) は一覧・関連・右の列・サイトマップに出さない (開発版で部品を見るためのページだけ作る)。
 * シェア (X・Reddit・リンクのコピー・Discord 向けのコピー) と、記事を 1 ページとして数える小さな JS (scripts/_blog-client.js → /blog/blog.js)。
 * よくある質問 /faq・/en/faq も同じ作り (元は src/data/faq/faq.<ja|en>.md、FAQ_SRC で写しを読める。構造化データ FAQPage)。
 * OGP の絵は 記事の image → img/<slug>-og.<言語>.png → 本文の 1 枚目の (svg でない) 図 → 題を描いた絵 (scripts/_blog-og.mjs、/blog/og/<言語>-<slug>.png) の順。記事の下にコメント欄の置き場 (#comments、中身はこれから)。
 *
 *   node scripts/build-blog-pages.mjs [出力先 (既定 dist-web)] [--drafts] [--as-published]
 * --as-published: 下書きを外した時と同じに作る (本番で draft を一度に外す前に、サイトマップ・一覧に全部入るかを確かめる用)
 * 本番の build:web の最後と、手元の本番環境 (scripts/preview-prod.mjs、開発版の作り -- --dev では --drafts 付き) で回す
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundleEntry } from "./_bundle-ts.mjs";
import { titleCard } from "./_blog-og.mjs";
import { curData, curIcons } from "./_blog-cur-data.mjs";
import { thumbJs } from "./_blog-thumb-build.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const DEV = args.includes("--drafts");
const AS_PUBLISHED = args.includes("--as-published");
const OUT = resolve(ROOT, args.find((a) => !a.startsWith("--")) ?? "dist-web");
// 記事の元 (確かめの時だけ BLOG_SRC で写しを読める)
const SRC = process.env.BLOG_SRC ? resolve(process.env.BLOG_SRC) : resolve(ROOT, "src/data/blog");
const SITE = "https://exiledesk.com";
const API = "https://exiledesk-live.exiledesk.workers.dev"; // 記録の受け口 (src/web/config.ts の WEB_API_BASE と同じ)
const VERSION = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8")).version;
const M = await bundleEntry(resolve(ROOT, "src/services/blog/blog-md.ts"));

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// 人が書く記事 (docs/spec/post.md): スイッチ blogPost = 開発版の作り (--drafts)、または src/web/release-flags.ts の RELEASED に blogPost がある時 (本番、読み方は pre-deploy-guard.mjs と同じ)。
// 一覧の「投稿」ボタン (P-01)・「みんなの記事」の欄 (P-09)・/blog/u.css (⑥-2)・投稿の決まりのページ (P-60)
const RELEASED = new Set([...(/const RELEASED[^=]*=\s*new Set<Flag>\(\[([\s\S]*?)\]\)/.exec(readFileSync(process.env.RELEASE_FLAGS_SRC ? resolve(process.env.RELEASE_FLAGS_SRC) : resolve(ROOT, "src/web/release-flags.ts"), "utf8"))?.[1] ?? "").replace(/\/\/.*$/gm, "").matchAll(/"(\w+)"/g)].map((m) => m[1]));
const POST = DEV || RELEASED.has("blogPost");
// 記事の中のカレンシー名に名前と動きの札 (P-26、スイッチ blogCurHover): /blog/cur.js・/blog/cur-{ja,en}.json。運営の記事は頭の <script>、人の記事は u-mine.js が読み込む
const CUR = DEV || RELEASED.has("blogCurHover");
// 人の記事のいいね・コメント欄 (post.md H、スイッチ postReact): /blog/u-react.js と、u.css の後ろに足す見た目 (web の Worker が POST_REACT の時に描く HTML に付く)
const REACT = DEV || RELEASED.has("postReact");
// 人の記事の自動のサムネ (P-27、スイッチ postThumb): 一覧の札の絵を題から描く /blog/u-thumb.js (src/views/post/post-thumb.ts から作る)
const THUMB = POST && (DEV || RELEASED.has("postThumb"));
// P-101: 運営の記事の slug に u を使わない (/blog/u/* は web の Worker の道)
if (readdirSync(SRC).some((f) => /^u\.(ja|en)\.md$/.test(f))) throw new Error("src/data/blog/u.*.md は置けない (/blog/u/* は人の記事の道、post.md P-101)");
const posts = readdirSync(SRC).filter((f) => f.endsWith(".md")).map((f) => M.parseBlogFile(f, readFileSync(resolve(SRC, f), "utf8"))).filter(Boolean)
  .map((p) => (AS_PUBLISHED ? { ...p, meta: { ...p.meta, draft: false } } : p))
  // 仕上がった印 (ready: true) が無い記事は出さない (ページも作らない)。部品の見本 (sample) だけは開発版で作る (一覧などには出ない)
  .filter((p) => p.meta.ready || (DEV && p.meta.slug === "sample"))
  .filter((p) => DEV || !p.meta.draft)
  .sort((a, b) => b.meta.date.localeCompare(a.meta.date) || a.meta.slug.localeCompare(b.meta.slug));
const has = (slug, lang) => posts.some((p) => p.meta.slug === slug && p.meta.lang === lang);
/** 本文の中の、出していない記事へのリンクは文字だけにする (リンク切れを作らない) */
const shownSlugs = new Set(posts.filter((p) => p.meta.slug !== "sample").map((p) => p.meta.slug));
const unlinkHidden = (html) => html.replace(/<a href="(?:\/en)?\/blog\/([a-z0-9-]+)\/(?:#[^"]*)?"[^>]*>([\s\S]*?)<\/a>/g, (all, slug, text) => (shownSlugs.has(slug) ? all : text));
/** 一覧・関連・右の列・サイトマップに出す記事 (見本 sample は出さない) */
const listed = (p) => p.meta.slug !== "sample";

/**
 * 色の決め (白い紙面。記事の部品と図はこの色に合わせる。README の「色」に同じ表)
 *   --ink 本文 #2b2b2b / --sub 補足 #6b6b6b / --line 線 #e6e6e6 / --link リンク #b5651d / --accent 見出しの印 #c8922a
 *   箱: まとめ 地 #fbf5e6・縁 #c8922a、注意 地 #fdeeee・縁 #d9534f、ヒント 地 #ecf6ee・縁 #4e9a5e
 *   図の系列: #c8922a #2f7fc1 #3c9a4e #c2507e #7b5cc4
 */
const CSS = `:root{--bg:#fff;--ink:#2b2b2b;--sub:#6b6b6b;--line:#e6e6e6;--link:#b5651d;--accent:#c8922a;--soft:#f6f6f4}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:18px/2 "Yu Gothic Medium","YuGothic","Hiragino Sans","Hiragino Kaku Gothic ProN","Meiryo",sans-serif;-webkit-text-size-adjust:100%}
header{border-bottom:1px solid var(--line);background:#fff}header .in{max-width:960px;margin:0 auto;padding:0 20px;display:flex;align-items:center;gap:12px;min-height:48px;flex-wrap:wrap}
header a{color:var(--ink);text-decoration:none;font-weight:700;letter-spacing:.04em;font-size:15px}header nav{margin-left:auto;display:flex;gap:14px;font-size:12px;flex-wrap:wrap}header nav a{color:var(--sub);font-weight:400;font-size:12px}
main{max-width:640px;margin:0 auto;padding:40px 20px 56px}
h1{font-size:30px;line-height:1.5;margin:0 0 14px;font-weight:700}h2{font-size:24px;line-height:1.6;margin:56px 0 18px;font-weight:700}
h3{font-size:20px;line-height:1.6;margin:40px 0 12px;font-weight:700}h4{font-size:18px;margin:28px 0 8px;font-weight:700}
a{color:var(--link)}p{margin:0 0 2em}ul,ol{margin:0 0 2em;padding-left:1.4em}
/* 折り返し: 行頭に 、。」を置かない (行頭禁則)・見出しは行をそろえる。英語は長い語のはみ出しだけ止める。
   本文の文節折り (auto-phrase)・最後の行の調整 (pretty) は 2026-10-22 オーナー「文の途中で折れると字が滑る」で外した (word-break は既定) */
html[lang=ja] main :is(p,li,figcaption,.bubble){word-break:normal;line-break:strict}html[lang=ja] main :is(h1,h2,h3,h4){word-break:auto-phrase;line-break:strict;text-wrap:balance}
html[lang=en] main{overflow-wrap:anywhere}html[lang=en] main :is(h1,h2,h3,h4){text-wrap:balance}li{margin:.2em 0}strong{font-weight:700}
.meta{color:var(--sub);font-size:14px;line-height:1.6;display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:0 0 14px}.tag{color:var(--sub);font-size:13px}.tag::before{content:"#"}
.draft{background:#fff1e0;color:#a5521a;border-radius:4px;padding:0 6px;font-size:12px}
.backlink{display:inline-block;margin:0 0 14px;font-size:14px;line-height:1.6;color:var(--ink);text-decoration:none;padding:4px 12px 4px 8px;border-radius:999px;background:var(--soft)}.backlink:hover{color:var(--link)}
.crumb{font-size:13px;line-height:1.6;color:var(--sub);margin:0 0 10px}.crumb a{color:var(--sub)}
.share{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 36px;font-size:13px;line-height:1.6;color:var(--sub)}
.share a,.share button{font:inherit;font-size:13px;padding:4px 12px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--ink);text-decoration:none;cursor:pointer}
.share a:hover,.share button:hover{border-color:#bbb}.share [data-done]{color:var(--accent);border-color:var(--accent)}
.cta{display:flex;flex-wrap:wrap;gap:10px;margin:40px 0 0;line-height:1.6}.cta a{display:inline-block;padding:12px 22px;border-radius:8px;background:#2b2b2b;color:#fff;text-decoration:none;font-weight:700;font-size:15px}.cta a+a{background:#fff;color:var(--ink);border:1px solid #cfcfcf}
.tbl{overflow-x:auto;margin:0 0 1.6em}table{width:100%;border-collapse:collapse;font-size:15px;line-height:1.7}th,td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
th{color:var(--sub);font-weight:700;font-size:13px}.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
code{background:var(--soft);border-radius:3px;padding:1px 5px;font-size:.88em}blockquote{margin:0 0 1.6em;padding:2px 0 2px 18px;border-left:3px solid var(--line);color:var(--sub)}
figure{margin:32px 0}figure img,main img{display:block;width:100%;height:auto}figcaption{color:var(--sub);font-size:13px;line-height:1.6;margin-top:8px;text-align:center}
.chart svg{display:block;width:100%;height:auto}
details.fold{margin:0 0 2em;border:1px solid var(--line);border-radius:8px;padding:0 18px}details.fold>summary{cursor:pointer;list-style:none;padding:12px 0;font-weight:700;color:var(--ink)}details.fold>summary::-webkit-details-marker{display:none}details.fold>summary::before{content:"▶";display:inline-block;width:1.4em;color:var(--sub);font-size:.8em}details.fold[open]>summary::before{content:"▼"}details.fold[open]>summary{border-bottom:1px solid var(--line);margin-bottom:12px}details.fold>:last-child{margin-bottom:16px}
details.box.fold{padding:4px 20px}details.box.fold>summary{border-bottom:0;margin-bottom:0;padding:10px 0;font-size:14px}details.box.fold[open]>summary{margin-bottom:6px}
.box{margin:0 0 1.6em;padding:16px 20px;border-radius:8px;border-left:4px solid;font-size:16px;line-height:1.9}.box>p.box-h{margin:0 0 6px;font-weight:700;font-size:14px;letter-spacing:.04em}.box>:last-child{margin-bottom:0}
.box.summary{background:#fbf5e6;border-color:#c8922a}.box.summary>.box-h{color:#9a6b12}.box.note{background:#fdeeee;border-color:#d9534f}.box.note>.box-h{color:#b8322d}.box.tip{background:#ecf6ee;border-color:#4e9a5e}.box.tip>.box-h{color:#2f7a3f}
.say{display:flex;gap:12px;align-items:flex-start;margin:0 0 1.6em}.say.right{flex-direction:row-reverse}.say img{flex:0 0 56px;width:56px;height:56px;border-radius:50%;background:var(--soft);object-fit:cover}
.bubble{max-width:82%;padding:10px 16px;border-radius:14px;background:var(--soft);font-size:16px;line-height:1.8}.bubble p,.bubble ul{margin:4px 0}.bubble .who{margin:0;font-size:12px;font-weight:700;line-height:1.4}
.say.metan .who{color:#b04a86}.say.zundamon .who{color:#3c8a2e}
.adbn{margin:48px 0;line-height:1.6}.adbn.dev{display:grid;place-items:center;min-height:120px;background:#f3f3f1;color:#9a9a9a;font-size:12px;border-radius:6px}
.author{display:flex;gap:14px;align-items:center;margin:32px 0;padding:18px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line);line-height:1.6}.author b{display:block;font-size:15px}.author span{color:var(--sub);font-size:13px}.author img{width:48px;height:48px;border-radius:50%}
.meta .author{display:inline;margin:0;padding:0;border:0;color:var(--ink);font-weight:700}
.ugc-write .postbtn{display:inline-block;padding:8px 20px;border-radius:999px;background:var(--ink);color:#fff;text-decoration:none;font-weight:700;font-size:14px;line-height:1.6}.ugc-write .postbtn:hover{background:#000}
.utitle{display:inline-block;padding:0 8px;border-radius:4px;background:var(--soft);border:1px solid var(--line);color:var(--sub);font-size:11px;font-weight:700;line-height:18px;white-space:nowrap}
.utitle:is(.top,.r10,.r11,.r12,.r13,.r14,.r15,.r16,.r17,.r18,.r19,.r20){background:#fbf5e6;border-color:#e3c98a;color:#9a6b12}
.credit{color:var(--sub);font-size:12px;line-height:1.6;margin:16px 0 0}
.more h2{font-size:18px;margin:48px 0 8px}ul.posts{list-style:none;padding:0;margin:0}ul.posts li{padding:16px 0;border-bottom:1px solid var(--line);line-height:1.6}
ul.posts a.t{font-size:17px;font-weight:700;text-decoration:none;color:var(--ink)}ul.posts a.t:hover{color:var(--link)}main.wide{max-width:1240px}
.lhead{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin:8px 0 20px;line-height:1.6}.sort{display:flex;gap:8px}.sort span{padding:4px 14px;border-radius:999px;background:var(--ink);color:#fff;font-size:13px;font-weight:700}
.tagf{margin-left:auto;display:flex;flex-wrap:wrap;gap:6px}.tagf a{padding:3px 12px;border-radius:999px;border:1px solid var(--line);color:var(--sub);font-size:13px;text-decoration:none}.tagf a.on,.tagf a:hover{border-color:var(--ink);color:var(--ink)}
.cards{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:40px 28px}.cards li{margin:0;line-height:1.6}
.cards a{display:block;text-decoration:none;color:var(--ink)}.cards img{display:block;width:100%;height:auto;aspect-ratio:1200/630;object-fit:contain;image-rendering:auto;border-radius:10px;background:var(--soft);border:1px solid var(--line)}
.cards .uthumb{display:block;width:100%;aspect-ratio:1200/630;overflow:hidden;border-radius:10px;border:1px solid var(--line);background:#0d0a06}.cards .uthumb svg{display:block}
.cards .ct{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin:14px 0 8px;font-size:18px;font-weight:700;line-height:1.55}.cards a:hover .ct{color:var(--link)}.cards time{color:var(--sub);font-size:13px}
@media (max-width:1023px){.cards{grid-template-columns:repeat(2,1fr);gap:32px 20px}}@media (max-width:767px){.cards{grid-template-columns:1fr;gap:32px}.cards .ct{font-size:17px}.tagf{margin-left:0}}
ul.posts p{margin:6px 0 0;color:var(--sub);font-size:14px}
#comments{margin-top:32px}
.faq-toc{margin:0 0 2em;padding:16px 20px 16px 2.6em;background:var(--soft);border-radius:8px;font-size:16px;line-height:1.8}.faq-toc a{color:var(--ink);text-decoration:none}.faq-toc a:hover{color:var(--link)}h2[id^=q]{scroll-margin-top:16px}
footer{border-top:1px solid var(--line);color:var(--sub);font-size:12px;line-height:1.7;background:#fafafa}footer .in{max-width:960px;margin:0 auto;padding:16px 20px 24px}footer .fnav{margin:0 0 6px}footer .fnav a{color:var(--sub)}@media (max-width:767px){footer a{display:inline-block;padding:12px 2px}}
@media (max-width:767px){body{font-size:16px;line-height:1.9}main{padding:28px 22px 48px}h1{font-size:24px}h2{font-size:21px;margin-top:44px}h3{font-size:18px}.say img{flex-basis:44px;width:44px;height:44px}}`;
/** 人の記事の入口の見た目 (スイッチ blogPost の時だけ足す): 題の右の「投稿」ボタン (P-01、note の形)・人の記事のカード (P-09: 名前・タグの札、P-25: 自分の記事の「編集」) */
const POST_CSS = `.bhead{display:flex;align-items:center;justify-content:space-between;gap:12px}.bhead h1{margin:0 0 14px}
.postbtn{flex:none;display:inline-block;padding:8px 20px;border-radius:999px;background:var(--ink);color:#fff;text-decoration:none;font-weight:700;font-size:14px;line-height:1.6;margin:0 0 14px}.postbtn:hover{background:#000}
.cards li.ugc{position:relative}.cards .um{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;color:var(--sub);font-size:13px}.cards .ut{padding:1px 10px;border-radius:999px;border:1px solid var(--line);font-size:12px}
.cards .ue{position:absolute;top:8px;right:8px;padding:4px 14px;border-radius:999px;background:var(--ink);color:#fff;font-size:13px;font-weight:700}.cards .ue:hover{background:#000}.cards .ue[hidden],.cards li[hidden]{display:none}
.ugc-empty{margin:24px 0;color:var(--sub)}`;

const L = {
  ja: {
    prefix: "", app: "/", blog: "ブログ",
    nav: `<a href="/">クラフトステージ</a><a href="/blog/">ブログ</a><a href="/craft-basics">クラフト入門</a><a href="/about">ExileDesk について</a>`,
    foot: `<p class="fnav"><a href="/">クラフトステージ</a> · <a href="/guide">使い方</a> · <a href="/craft-basics">クラフト入門</a> · <a href="/blog/">ブログ</a> · <a href="/about">ExileDesk について</a> · <a href="/privacy">プライバシーポリシー</a> · <a href="/contact">お問い合わせ</a> · <a href="/en/about" hreflang="en">English</a></p>ExileDesk は非公式のファンサイトです。Path of Exile 2 とゲーム内の画像・名称の権利は Grinding Gear Games に帰属します。記事の数字はゲームのデータ・poe2db・Craft of Exile とエンジンの計算を元にした物で、結果を保証するものではありません。`,
    listTitle: "ExileDesk のブログ — PoE2 のクラフトで分かった事", listDesc: "Path of Exile 2 のクラフトを ExileDesk のエンジンで回して分かった事のレポート。確率・重み・手の順番を、出どころと一緒に。",
    listIntro: "Path of Exile 2 のクラフトを、ExileDesk のエンジンで実際に回して分かった事を書いています。数字には台本と出どころ (poe2db・Craft of Exile) を添えています。",
    tree: "このツリーで試す", craft: "クラフト台で打つ", more: "ほかの記事", updated: "更新", draft: "下書き", none: "まだ記事はありません。", ad: "広告 (開発版だけ)", write: "投稿", ugcAll: "人の記事の一覧", ugcEmpty: "まだ記事はありません。最初の 1 本を「投稿」から書いてみませんか。", edit: "編集", tags: { beginner: "初心者向け", advanced: "上級者向け", farming: "稼ぎ紹介" },
    ugcTitle: "ExileDesk のブログ — みんなが書く PoE2 のクラフトの記事", ugcDesc: "Path of Exile 2 のクラフト・稼ぎ方・初心者向けの記事を、読者が書いて投稿しています。初心者向け・上級者向け・稼ぎ紹介のタグで探せます。",
    ugcIntro: "Path of Exile 2 のクラフトや稼ぎ方の記事を、読者のみんなが書いています。右上の「投稿」から誰でも書けます (名前はデイリーと同じ)。",
    author: "Path of Exile 2 のクラフトをエンジンで回して確かめています", backCraft: "← クラフトに戻る", backSim: "← シミュレーターに戻る", share: "シェア", copyLink: "リンクをコピー", copyDiscord: "Discord 用にコピー", copied: "コピーしました",
  },
  en: {
    prefix: "/en", app: "/?lang=en", blog: "Blog",
    nav: `<a href="/?lang=en">Craft Stage</a><a href="/en/blog/">Blog</a><a href="/en/craft-basics">Crafting basics</a>`,
    foot: `<p class="fnav"><a href="/?lang=en">Craft Stage</a> · <a href="/en/craft-basics">Crafting basics</a> · <a href="/en/blog/">Blog</a> · <a href="/en/about">About</a> · <a href="/en/privacy">Privacy Policy</a> · <a href="/en/contact">Contact</a> · <a href="/blog/" hreflang="ja">日本語</a></p>ExileDesk is an unofficial fan site. Path of Exile 2 and its images and names belong to Grinding Gear Games. Numbers in these posts come from game data, poe2db, Craft of Exile and the ExileDesk engine and are not guaranteed.`,
    listTitle: "ExileDesk blog — what we found crafting in PoE2", listDesc: "Reports on Path of Exile 2 crafting, run through the ExileDesk engine: chances, weights and step order, with sources.",
    listIntro: "Findings from running Path of Exile 2 crafts through the ExileDesk engine. Every number comes with its script and sources (poe2db, Craft of Exile).",
    tree: "Try it in the tree", craft: "Craft it on the Craft Stage", more: "More posts", updated: "Updated", draft: "Draft", none: "No posts yet.", ad: "Ad (dev only)", write: "Write", ugcAll: "All reader posts", ugcEmpty: "No posts yet. Why not write the first one with \"Write\"?", edit: "Edit", tags: { beginner: "Beginner", advanced: "Advanced", farming: "Farming" },
    ugcTitle: "ExileDesk blog — PoE2 crafting posts by players", ugcDesc: "Path of Exile 2 crafting, currency-making and beginner guides written by players. Browse by Beginner, Advanced and Farming tags.",
    ugcIntro: "Path of Exile 2 crafting and currency-making posts written by players. Anyone can write one with \"Write\" at the top right (same name as the Daily).",
    author: "Testing Path of Exile 2 crafting by running it through the engine", backCraft: "← Back to Craft Stage", backSim: "← Back to Simulator", share: "Share", copyLink: "Copy link", copyDiscord: "Copy for Discord", copied: "Copied",
  },
};
// よくある質問 (/faq・/en/faq、2026-10-22 オーナー)。元は src/data/faq/faq.<ja|en>.md (中身は記事編集長)、1 問 = 「## 質問」の見出し + 下に答え。
// 本番は頭に ready: true のある物だけ、開発版は全部。出す時だけ記事のヘッダー・フッターと About のフッターにリンクを足す (リンク切れを作らない)
const FAQ_SRC = process.env.FAQ_SRC ? resolve(process.env.FAQ_SRC) : resolve(ROOT, "src/data/faq");
const FAQ_NAME = { ja: "よくある質問", en: "FAQ" };
const faqs = ["ja", "en"].map((lang) => {
  const f = resolve(FAQ_SRC, `faq.${lang}.md`);
  return existsSync(f) ? M.parseBlogFile(`faq.${lang}.md`, readFileSync(f, "utf8")) : null;
}).filter((p) => p && (DEV || (p.meta.ready && !p.meta.draft)));
const hasFaq = (lang) => faqs.some((p) => p.meta.lang === lang);
for (const lang of ["ja", "en"]) {
  if (!hasFaq(lang)) continue;
  const a = `<a href="${L[lang].prefix}/faq">${FAQ_NAME[lang]}</a>`;
  L[lang].nav += a;
  L[lang].foot = L[lang].foot.replace(lang === "ja" ? "ExileDesk について</a>" : "About</a>", (s) => `${s} · ${a}`);
}

/** 横長のバナーの枠 (AdSense が通るまで本番は空、開発版は見本の箱)。ボタン・リンクから離す (上下 48px) */
const adBanner = (l) => (DEV ? `<aside class="adbn dev">${L[l].ad} · 728 × 90 / 320 × 100</aside>` : `<aside class="adbn"></aside>`);
/** 長い記事 (見出し 4 つ以上) は真ん中の見出しの前にもう 1 つ (Y-24) */
function withMidAd(html, lang) {
  const at = [...html.matchAll(/<h2>/g)].map((m) => m.index);
  if (at.length < 4) return html;
  const i = at[Math.floor(at.length / 2)];
  return html.slice(0, i) + adBanner(lang) + "\n" + html.slice(i);
}
const imgUrl = (src) => (/^(https?:|\/)/.test(src) ? src : `/blog/${src.replace(/^\.?\//, "")}`);

/** シェアの帯 (X・Reddit はリンク、コピーの 2 つは JS がある時だけ出る)。人の記事の読むページも同じ字と形 (post.md P-77) */
function shareBar(lang, title, url) {
  const l = L[lang];
  const q = encodeURIComponent;
  return `<p class="share"><span>${l.share}</span><a data-share="x" href="https://x.com/intent/post?text=${q(title)}&amp;url=${q(url)}" target="_blank" rel="noopener">X</a><a data-share="reddit" href="https://www.reddit.com/submit?url=${q(url)}&amp;title=${q(title)}" target="_blank" rel="noopener">Reddit</a><button type="button" data-share="copy" data-copy="${esc(url)}" hidden>${l.copyLink}</button><button type="button" data-share="discord" data-copy="${esc(`${title}\n${url}`)}" hidden>${l.copyDiscord}</button></p>`;
}
/** 記事の OGP の絵: 頭の image → 本文の 1 枚目の図 → 題を描いた絵 → サイトの既定 */
function ogImageOf(p) {
  const m = p.meta;
  // 記事編集長が作る目を引く絵 (img/<slug>-og.<言語>.png → img/<slug>-og.png)。X・Discord は SVG を出さないので、本文の図は svg 以外だけ
  const own = [`${m.slug}-og.${m.lang}.png`, `${m.slug}-og.png`].find((n) => existsSync(resolve(SRC, "img", n)));
  const first = [...p.body.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)].map((x) => x[1]).find((src) => !/\.svg$/i.test(src));
  const pick = m.image || (own ? `img/${own}` : null) || first;
  if (pick) return `${SITE}${imgUrl(pick)}`;
  mkdirSync(resolve(OUT, "blog", "og"), { recursive: true });
  const name = `${m.lang}-${m.slug}.png`;
  return titleCard({ title: m.title, date: m.date, lang: m.lang, out: resolve(OUT, "blog", "og", name) }) ? `${SITE}/blog/og/${name}` : `${SITE}/web/og.png`;
}
/** 数える・コピーの JS (scripts/_blog-client.js)。slug が空 = 一覧 */
const clientTag = (lang, slug) => `<script defer src="/blog/blog.js" data-slug="${esc(slug)}" data-lang="${lang}" data-api="${API}" data-v="${VERSION}" data-copied="${esc(L[lang].copied)}"${DEV ? ' data-dev="1"' : ""}></script>${CUR && slug ? '<script defer src="/blog/cur.js"></script>' : ""}`;

/** 広告のコードは記事 (og.type が article) だけ。一覧には置かない (system.md Y-26、オーナー 11-14「記事オンリーやな」) */
function page(lang, { title, desc, path, alt, og, ld, body, slug = "", wide = false, noindex = false }) {
  const l = L[lang];
  const other = lang === "ja" ? "en" : "ja";
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
${noindex ? `<meta name="robots" content="noindex" />\n` : ""}<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${SITE}${l.prefix}${path}" />
<link rel="alternate" hreflang="${lang}" href="${SITE}${l.prefix}${path}" />
${alt ? `<link rel="alternate" hreflang="${other}" href="${SITE}${L[other].prefix}${path}" />\n` : ""}<meta property="og:type" content="${og.type}" />
<meta property="og:site_name" content="ExileDesk" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${SITE}${l.prefix}${path}" />
<meta property="og:image" content="${esc(og.image)}" />
<meta property="og:locale" content="${lang === "ja" ? "ja_JP" : "en_US"}" />
<meta name="twitter:card" content="summary_large_image" />
${og.published ? `<meta property="article:published_time" content="${og.published}" />\n<meta property="article:modified_time" content="${og.modified}" />\n` : ""}<link rel="icon" href="/favicon.ico" sizes="any" />
<style>${CSS}${POST && wide ? POST_CSS : ""}</style>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>\n` : ""}${clientTag(lang, slug)}
${og.type === "article" ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1993030721214430" crossorigin="anonymous"></script>\n` : ""}</head>
<body>
<header><div class="in"><a href="${l.app}">ExileDesk</a><nav>${l.nav}</nav></div></header>
<main${wide ? ' class="wide"' : ""}>
<a class="backlink" data-backlink hidden href="${l.app}" data-craft="${l.backCraft}" data-sim="${l.backSim}">${l.backCraft}</a>
${body}
</main>
<footer><div class="in">${l.foot}</div></footer>
</body>
</html>
`;
}

/** 一覧の下のタグごとの節 (カテゴリ。2 本以上の記事が付いたタグだけ) */
function tagSections(lang, list) {
  const l = L[lang];
  const by = new Map();
  for (const p of list) for (const t of p.meta.tags) by.set(t, [...(by.get(t) ?? []), p]);
  const tags = [...by].filter(([, ps]) => ps.length >= 2).sort((a, b) => b[1].length - a[1].length);
  if (!tags.length) return "";
  return `<h2>${lang === "ja" ? "タグごと" : "By tag"}</h2>` + tags.map(([t, ps]) => `<h3 id="tag-${encodeURIComponent(t)}">#${esc(t)} (${ps.length})</h3><ul>${ps.map((x) => `<li><a href="${l.prefix}/blog/${x.meta.slug}/">${esc(x.meta.title)}</a></li>`).join("")}</ul>`).join("");
}

const urls = [];
/** サイトマップの lastmod (URL → 日付。記事は更新日、一覧はその言語の一番新しい更新日。2026-10-26 Search Console の「クロール済み - インデックス未登録」の手当て) */
const lastmod = new Map();
const index = { ja: [], en: [] };
/** 記事ごとのサムネ (OGP の絵のパス)。一覧のカードが使う */
const thumbs = new Map();
/** 一覧のカード (16:9 のサムネ・題 3 行・公開日)。data-tags は blog.js のタグの絞り込み用 (JS 無しでは全部出る) */
function cards(lang, list) {
  const l = L[lang];
  return `<ul class="cards">${list.map((x) => `<li data-tags="${esc(x.meta.tags.join("|"))}"><a href="${l.prefix}/blog/${x.meta.slug}/"><img src="${esc(thumbs.get(`${lang}:${x.meta.slug}`) ?? "/web/og.png")}" alt="" width="1200" height="630" loading="lazy" decoding="async" /><span class="ct">${esc(x.meta.title)}</span><time datetime="${x.meta.date}">${x.meta.date}</time>${x.meta.draft ? ` <span class="draft">${l.draft}</span>` : ""}</a></li>`).join("")}</ul>`;
}
/** 一覧の上の札: 並べ替えは「新着」だけ (人気・急上昇は数字が無い)、右にタグで絞る札 (3 本以上の記事が付いたタグ、多い順に 8 つ。JS 無しでは下のタグごとの節へ飛ぶ) */
function listHead(lang, list) {
  const by = new Map();
  for (const p of list) for (const t of p.meta.tags) by.set(t, (by.get(t) ?? 0) + 1);
  const tags = [...by].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 8);
  return `<div class="lhead"><div class="sort"><span>${lang === "ja" ? "新着" : "Latest"}</span></div>${tags.length ? `<nav class="tagf" aria-label="tags"><a href="#" class="on" data-tagf="">${lang === "ja" ? "すべて" : "All"}</a>${tags.map(([t]) => `<a href="#tag-${encodeURIComponent(t)}" data-tagf="${esc(t)}">#${esc(t)}</a>`).join("")}</nav>` : ""}</div>`;
}
/** 人の記事の一覧の上の札 (P-09・P-24): 並べ替えは「新着」だけ、右にタグ 3 つの絞り込み (押すと u-list.js がそのタグのカードだけ出す) */
function ugcHead(lang) {
  const l = L[lang];
  return `<div class="lhead"><div class="sort"><span>${lang === "ja" ? "新着" : "Latest"}</span></div><nav class="tagf" aria-label="tags"><a href="#" class="on" data-ugcf="">${lang === "ja" ? "すべて" : "All"}</a>${Object.entries(l.tags).map(([k, v]) => `<a href="#${k}" data-ugcf="${k}">#${esc(v)}</a>`).join("")}</nav></div>`;
}
for (const lang of ["ja", "en"]) {
  const l = L[lang];
  const mine = posts.filter((p) => p.meta.lang === lang);
  const dir = resolve(OUT, `${l.prefix.slice(1)}${l.prefix ? "/" : ""}blog`);
  mkdirSync(dir, { recursive: true });
  for (const p of mine) {
    const m = p.meta;
    const path = `/blog/${m.slug}/`;
    const image = ogImageOf(p);
    thumbs.set(`${lang}:${m.slug}`, image.replace(SITE, ""));
    const url = `${SITE}${l.prefix}${path}`;
    const cta = m.tree || m.craft ? `<p class="cta">${m.tree ? `<a href="${esc(m.tree)}">${l.tree}</a>` : ""}${m.craft ? `<a href="${esc(m.craft)}">${l.craft}</a>` : ""}</p>` : "";
    const others = mine.filter((x) => x.meta.slug !== m.slug && listed(x)).slice(0, 5);
    const ld = {
      "@context": "https://schema.org", "@type": "Article", headline: m.title, description: m.description, image: [image],
      datePublished: m.date, dateModified: m.updated, inLanguage: lang, mainEntityOfPage: `${SITE}${l.prefix}${path}`,
      author: { "@type": "Organization", name: "ExileDesk", url: SITE }, publisher: { "@type": "Organization", name: "ExileDesk", logo: { "@type": "ImageObject", url: `${SITE}/favicon.png` } },
      ...(m.tags.length ? { keywords: m.tags.join(", ") } : {}),
    };
    const body = `<p class="crumb"><a href="${l.prefix}/blog/">${l.blog}</a></p>
<article>
<h1>${esc(m.title)}</h1>
<p class="meta"><time datetime="${m.date}">${m.date}</time>${m.updated !== m.date ? `<span>${l.updated} <time datetime="${m.updated}">${m.updated}</time></span>` : ""}${m.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}${m.draft ? `<span class="draft">${l.draft}</span>` : ""}</p>
${shareBar(lang, m.title, url)}
${withMidAd(unlinkHidden(M.blogHtml(p.body, imgUrl, lang)), lang)}
${cta}
${adBanner(lang)}
${shareBar(lang, m.title, url)}
<div class="author"><img src="/favicon.png" alt="" width="48" height="48" /><div><b>ExileDesk</b><span>${l.author}</span></div></div>
${/^:::\s*(metan|zundamon)\b/m.test(p.body) ? `<p class="credit">${lang === "ja" ? "キャラの絵: 四国めたん・ずんだもん 立ち絵素材 (坂本アヒル)" : "Character art: Shikoku Metan / Zundamon standing art by Sakamoto Ahiru"}</p>` : ""}
</article>
<!-- コメント欄の置き場 (これから: Reddit 風、サーバーは分析君・画面はジン部長。前の掲示板 archive/board-2026-10-16 の作りを戻して使う) -->
<section id="comments" data-slug="${esc(m.slug)}" data-lang="${lang}"></section>
${others.length ? `<section class="more"><h2>${l.more}</h2><ul class="posts">${others.map((x) => `<li><a class="t" href="${l.prefix}/blog/${x.meta.slug}/">${esc(x.meta.title)}</a><p>${esc(x.meta.date)} · ${esc(x.meta.description)}</p></li>`).join("")}</ul></section>` : ""}`;
    mkdirSync(resolve(dir, m.slug), { recursive: true });
    writeFileSync(resolve(dir, m.slug, "index.html"), page(lang, { title: `${m.title} | ExileDesk`, desc: m.description, path, alt: has(m.slug, lang === "ja" ? "en" : "ja"), og: { type: "article", image, published: m.date, modified: m.updated }, ld, body, slug: m.slug }));
    if (!listed(p)) continue;
    if (!m.draft) { urls.push(`${l.prefix}${path}`); lastmod.set(`${l.prefix}${path}`, m.updated || m.date); }
    // 右の列 (src/web/SideReads.vue) が読む: 題・1 行の説明・タグ (関係する記事を選ぶ)・絵 (OGP の絵のパス)
    index[lang].push({ slug: m.slug, title: m.title, date: m.date, href: `${l.prefix}${path}`, draft: m.draft, description: m.description, tags: m.tags, image: image.replace(SITE, "") });
  }
  const shown = mine.filter(listed);
  const list = shown.length ? `${listHead(lang, shown)}${cards(lang, shown)}` : `<p>${l.none}</p>`;
  const ld = { "@context": "https://schema.org", "@type": "Blog", name: l.listTitle, url: `${SITE}${l.prefix}/blog/`, inLanguage: lang };
  const head = POST ? `<div class="bhead"><h1>${l.blog}</h1><a class="postbtn" href="${l.app}${lang === "ja" ? "?" : "&"}page=post&amp;new=1">${l.write}</a></div>` : `<h1>${l.blog}</h1>`;
  // P-09: blogPost の時の一覧は人の記事だけ (運営の記事のページ・サイトマップ・ほかの記事・右の列は残す、オーナー 12-06「ア」)。カードは u-list.js が list.json から描く
  const body = POST
    ? `${head}\n<p>${l.ugcIntro}</p>\n${ugcHead(lang)}<section data-ugc-list data-lang="${lang}" data-api="${API}" data-app="${l.app}" data-edit="${esc(l.edit)}" data-tags="${esc(JSON.stringify(l.tags))}"${THUMB ? " data-thumb" : ""}><ul class="cards" data-ugc-items></ul><p class="ugc-empty" data-ugc-empty hidden>${esc(l.ugcEmpty)}</p><noscript><p><a href="/blog/u/${lang === "en" ? "?lang=en" : ""}">${l.ugcAll}</a></p></noscript></section><script defer src="/blog/u-mine.js" data-api="${API}"></script>${THUMB ? `<script defer src="/blog/u-thumb.js"></script>` : ""}<script defer src="/blog/u-list.js"></script>`
    : `${head}\n<p>${l.listIntro}</p>\n${list}${tagSections(lang, shown)}`;
  writeFileSync(resolve(dir, "index.html"), page(lang, { title: POST ? l.ugcTitle : l.listTitle, desc: POST ? l.ugcDesc : l.listDesc, path: "/blog/", alt: true, og: { type: "website", image: `${SITE}/web/og.png` }, ld, body, wide: true }));
  urls.push(`${l.prefix}/blog/`);
  const newest = shown.filter((x) => !x.meta.draft).map((x) => x.meta.updated || x.meta.date).sort().at(-1);
  if (newest) lastmod.set(`${l.prefix}/blog/`, newest);
  console.log(`${lang}: 記事 ${shown.length} 本 + 一覧 (見本 ${mine.length - shown.length})`);
}
// よくある質問のページ: 質問 (h2) ごとにページ内リンク #q1… と目次、構造化データ FAQPage (答えは文字だけ)
const plain = (html) => html.replace(/<\/?(?:p|li|ul|ol|div|h\d|br|table|tr|th|td|summary|details|aside|figure|figcaption)\b[^>]*>/g, " ").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
for (const p of faqs) {
  const lang = p.meta.lang;
  const l = L[lang];
  let n = 0;
  const html = M.blogHtml(p.body, imgUrl, lang).replace(/<h2>/g, () => `<h2 id="q${++n}">`);
  const qs = [...html.matchAll(/<h2 id="(q\d+)">([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2 id="q\d+">|$)/g)].map(([, id, q, a]) => ({ id, q, a }));
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: lang, mainEntity: qs.map((x) => ({ "@type": "Question", name: plain(x.q), acceptedAnswer: { "@type": "Answer", text: plain(x.a) } })) };
  const toc = qs.length ? `<ol class="faq-toc">${qs.map((x) => `<li><a href="#${x.id}">${x.q}</a></li>`).join("")}</ol>` : "";
  const body = `<h1>${esc(p.meta.title)}</h1>\n${p.meta.description ? `<p>${esc(p.meta.description)}</p>\n` : ""}${toc}\n${html}\n${adBanner(lang)}`;
  const dir = resolve(OUT, l.prefix.slice(1));
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, "faq.html"), page(lang, { title: `${p.meta.title} | ExileDesk`, desc: p.meta.description, path: "/faq", alt: hasFaq(lang === "ja" ? "en" : "ja"), og: { type: "website", image: `${SITE}/web/og.png` }, ld, body, slug: "faq" }));
  if (p.meta.ready && !p.meta.draft) { urls.push(`${l.prefix}/faq`); if (p.meta.updated || p.meta.date) lastmod.set(`${l.prefix}/faq`, p.meta.updated || p.meta.date); }
  // About (public/ の手書き) のフッターにもリンク。今の版 (<span data-ver>) は package.json から入れる (手で書かない、10-31 AdSense の洗い直し)
  const about = resolve(dir, "about.html");
  if (existsSync(about)) writeFileSync(about, readFileSync(about, "utf8").replace(/<p class="fnav">[\s\S]*?<\/p>/, (fnav) => fnav.replace(lang === "ja" ? ">ExileDesk について</a>" : ">About</a>", (s) => `${s} · <a href="${l.prefix}/faq">${FAQ_NAME[lang]}</a>`)).replace(/(<span data-ver>)[^<]*(<\/span>)/g, `$1v${VERSION}$2`));
  console.log(`${lang}: よくある質問 ${qs.length} 問 → ${l.prefix}/faq`);
}
// 投稿の決まりのページ (post.md P-60、元は src/data/blog/post-rules.<ja|en>.md・記事編集長): /blog/post-rules/。FAQ と同じ形の固定ページ、広告なし (P-50)、
// 一覧・タグ・ほかの記事・サイトマップに出さない・今は noindex。スイッチ blogPost (開発版の作り) の時だけ作る
const RULES = "post-rules";
if (posts.some((p) => p.meta.slug === RULES)) throw new Error(`slug ${RULES} は記事にしない (投稿の決まりの固定ページ、post.md P-60)。頭の ready を外す`);
if (POST) {
  const rules = ["ja", "en"].map((lang) => { const f = resolve(SRC, `${RULES}.${lang}.md`); return existsSync(f) ? M.parseBlogFile(`${RULES}.${lang}.md`, readFileSync(f, "utf8")) : null; }).filter(Boolean);
  for (const p of rules) {
    const lang = p.meta.lang;
    const l = L[lang];
    let n = 0;
    const html = M.blogHtml(p.body, imgUrl, lang).replace(/<h2>/g, () => `<h2 id="r${++n}">`);
    const hs = [...html.matchAll(/<h2 id="(r\d+)">([\s\S]*?)<\/h2>/g)];
    const toc = hs.length ? `<ol class="faq-toc">${hs.map(([, id, h]) => `<li><a href="#${id}">${h}</a></li>`).join("")}</ol>` : "";
    const body = `<p class="crumb"><a href="${l.prefix}/blog/">${l.blog}</a></p>\n<h1>${esc(p.meta.title)}</h1>\n${toc}\n${html}`;
    const dir = resolve(OUT, `${l.prefix.slice(1)}${l.prefix ? "/" : ""}blog`, RULES);
    mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, "index.html"), page(lang, { title: `${p.meta.title} | ExileDesk`, desc: p.meta.description, path: `/blog/${RULES}/`, alt: rules.some((x) => x.meta.lang !== lang), og: { type: "website", image: `${SITE}/web/og.png` }, body, slug: RULES, noindex: true }));
    console.log(`${lang}: 投稿の決まり → ${l.prefix}/blog/${RULES}/`);
  }
}

// クラフト台の右の列が読む (新しい順、日本語・英語)
writeFileSync(resolve(OUT, "blog", "index.json"), JSON.stringify(index));
cpSync(resolve(ROOT, "scripts/_blog-client.js"), resolve(OUT, "blog", "blog.js"));
// 人の記事 (スイッチ blogPost): 読むページの紙面の CSS (運営の記事と同じ中身、web の Worker が <link> で読む ⑥-2)・一覧の JS (P-09)・読むページの「編集」の目印 (P-25)
if (POST) {
  writeFileSync(resolve(OUT, "blog", "u.css"), REACT ? `${CSS}\n${readFileSync(resolve(ROOT, "scripts/_blog-ugc-react.css"), "utf8")}` : CSS);
  cpSync(resolve(ROOT, "scripts/_blog-ugc-list.js"), resolve(OUT, "blog", "u-list.js"));
  cpSync(resolve(ROOT, "scripts/_blog-ugc-mine.js"), resolve(OUT, "blog", "u-mine.js"));
  if (REACT) cpSync(resolve(ROOT, "scripts/_blog-ugc-react.js"), resolve(OUT, "blog", "u-react.js"));
  if (THUMB) writeFileSync(resolve(OUT, "blog", "u-thumb.js"), thumbJs(ROOT));
}
if (CUR) {
  cpSync(resolve(ROOT, "scripts/_blog-cur.js"), resolve(OUT, "blog", "cur.js"));
  const cur = curData(ROOT, await curIcons(ROOT));
  for (const l of ["ja", "en"]) writeFileSync(resolve(OUT, "blog", `cur-${l}.json`), JSON.stringify(cur[l]));
  // 人の記事の読むページ (web の Worker が描く) には u-mine.js の後ろから読み込む (Worker を変えずに済む)
  if (POST) writeFileSync(resolve(OUT, "blog", "u-mine.js"), `${readFileSync(resolve(OUT, "blog", "u-mine.js"), "utf8")}\n(function () { var s = document.createElement("script"); s.src = "/blog/cur.js"; s.defer = true; document.head.appendChild(s); })();\n`);
}
cpSync(resolve(SRC, "chars"), resolve(OUT, "blog", "chars"), { recursive: true });
if (existsSync(resolve(SRC, "img"))) cpSync(resolve(SRC, "img"), resolve(OUT, "blog", "img"), { recursive: true, filter: (f) => !f.endsWith(".gitkeep") });

// トップの初めの HTML (web.html → index.html) の印に新しい記事 3 本と一覧へのリンク (JS を動かさない読み手にも記事の入口を、2026-10-22)
const top = resolve(OUT, "index.html");
if (existsSync(top)) {
  const html = readFileSync(top, "utf8");
  const pick = index.ja.slice(0, 3);
  const block = pick.length ? `<h2 style="font-size:17px;color:#f0cf86;margin:24px 0 6px">新しい記事</h2><ul>${pick.map((x) => `<li><a href="${x.href}" style="color:#f0c878">${esc(x.title)}</a> <span style="color:#8f856f;font-size:12px">${x.date}</span></li>`).join("")}</ul><p><a href="/blog/" style="color:#f0c878">ブログの記事をすべて見る</a> · <a href="/en/blog/" style="color:#f0c878">Blog (English)</a></p>` : "";
  if (html.includes("<!--blog-latest-->")) writeFileSync(top, html.replace("<!--blog-latest-->", block));
}

// サイトマップ (出力先にあれば足す。下書きは入れない)
const sm = resolve(OUT, "sitemap.xml");
if (existsSync(sm)) {
  const xml = readFileSync(sm, "utf8");
  const add = urls.filter((u) => !xml.includes(`<loc>${SITE}${u}</loc>`)).map((u) => `  <url><loc>${SITE}${u}</loc>${/^\d{4}-\d{2}-\d{2}$/.test(lastmod.get(u) ?? "") ? `<lastmod>${lastmod.get(u)}</lastmod>` : ""}</url>`).join("\n");
  if (add) writeFileSync(sm, xml.replace("</urlset>", `${add}\n</urlset>`));
}
console.log(`ブログ → ${OUT}/blog (サイトマップ +${urls.length})`);
