// 人が書く記事の読むページ・画像・一覧・サイトマップ (設計図 docs/spec/post.md ⑥-2・P-08・P-31〜P-33・P-50〜P-52、2026-12-05)。
// 中身は live の Worker (/post/*) が D1 に置いた物。ここは記事の D1 (POSTS、exiledesk-posts、P-95) と名前の D1 (LOGS の daily_nicks) を読んで、置いてある html / pub_html を紙面の型に入れるだけ (md は描かない、P-22)。
// 紙面の CSS は build-blog-pages.mjs が書き出す /blog/u.css (運営の記事と同じ)。広告のコードは置かない (P-50・P-103)。
// スイッチ blogPost の server 側 = env.BLOG_POST が "1" の時だけ動く (本番は wrangler.jsonc の vars に "1"、12-05 開けた)。閉じている時は null (静的な置き場の 404 へ)
import { reactBlock, shareBar } from "./blog-u-react.js";

const SITE = "https://exiledesk.com";
const ID = "[A-Za-z0-9]{10}";
const RE_PAGE = new RegExp(`^/blog/u/(${ID})/?$`);
const RE_IMG = new RegExp(`^/blog/u/(${ID})/i/(\\d{1,4})$`);
/** OGP の絵 (P-98、書く画面が投稿の後に送った 1200×630 の PNG) */
const RE_OG = new RegExp(`^/blog/u/(${ID})/og\\.png$`);
/** 出した物の端のキャッシュ (⑥-2、5 分) */
const TTL = 300;
const PER_PAGE = 30;

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** ミリ秒 → 日本時間の YYYY-MM-DD */
const day = (ms) => (ms ? new Date(ms + 9 * 3600e3).toISOString().slice(0, 10) : "");
const excerpt = (html, n = 120) => [...String(html ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim()].slice(0, n).join("");

const L = {
  ja: {
    app: "/", nav: `<a href="/">クラフトステージ</a><a href="/blog/">ブログ</a><a href="/blog/u/">みんなの記事</a>`,
    foot: `<p class="fnav"><a href="/">クラフトステージ</a> · <a href="/blog/">ブログ</a> · <a href="/blog/u/">みんなの記事</a> · <a href="/about">ExileDesk について</a> · <a href="/privacy">プライバシーポリシー</a> · <a href="/contact">お問い合わせ</a></p>ExileDesk は非公式のファンサイトです。Path of Exile 2 とゲーム内の画像・名称の権利は Grinding Gear Games に帰属します。`,
    tag: "読者の投稿", updated: "更新", tags: { beginner: "初心者向け", advanced: "上級者向け", farming: "稼ぎ紹介" }, edit: "編集", pending: "運営の確認待ち (一覧には載っていません)",
    note: "この記事は読者の投稿です。内容は運営が確かめた物ではありません。", write: "記事を投稿する", rules: "投稿の決まり", rulesHref: "/blog/post-rules/",
    listTitle: "みんなの記事 | ExileDesk", listH1: "みんなの記事", listDesc: "ExileDesk の読者が書いた Path of Exile 2 のクラフト・ビルドの記事。", none: "まだ記事はありません。",
    prev: "← 新しい記事", next: "古い記事 →", gone: "この記事は削除されました。", missing: "記事が見つかりません。", back: "みんなの記事へ",
    // いいね・コメント・シェア (P-71〜P-77)。帯の字は build-blog-pages.mjs の L と同じ
    share: "シェア", copyLink: "リンクをコピー", copyDiscord: "Discord 用にコピー", copied: "コピーしました",
    like: "いいね", views: "閲覧", comments: "コメント", cgone: "消されたコメント", cnone: "まだコメントはありません。",
  },
  en: {
    app: "/?lang=en", nav: `<a href="/?lang=en">Craft Stage</a><a href="/en/blog/">Blog</a><a href="/blog/u/?lang=en">Reader posts</a>`,
    foot: `<p class="fnav"><a href="/?lang=en">Craft Stage</a> · <a href="/en/blog/">Blog</a> · <a href="/blog/u/?lang=en">Reader posts</a> · <a href="/en/about">About</a> · <a href="/en/privacy">Privacy</a> · <a href="/en/contact">Contact</a></p>ExileDesk is an unofficial fan site. Path of Exile 2 and its images and names belong to Grinding Gear Games.`,
    tag: "Reader post", updated: "Updated", tags: { beginner: "Beginner", advanced: "Advanced", farming: "Farming" }, edit: "Edit", pending: "Awaiting review (not listed yet)",
    note: "This article was written by a reader. Its content has not been checked by ExileDesk.", write: "Write an article", rules: "Posting rules", rulesHref: "/en/blog/post-rules/",
    listTitle: "Reader posts | ExileDesk", listH1: "Reader posts", listDesc: "Path of Exile 2 crafting and build articles written by ExileDesk readers.", none: "No posts yet.",
    prev: "← Newer", next: "Older →", gone: "This article has been deleted.", missing: "Article not found.", back: "Back to reader posts",
    share: "Share", copyLink: "Copy link", copyDiscord: "Copy for Discord", copied: "Copied",
    like: "Like", views: "Views", comments: "Comments", cgone: "Deleted comment", cnone: "No comments yet.",
  },
};
/** 自分の記事の「編集」(P-25): 書く画面のこの記事。出すのは u-mine.js (端末の名前で /post/mine を 1 回呼び、id が合えば hidden を外す、記事編集長) */
const editHref = (lang, id) => (lang === "en" ? `/?lang=en&amp;page=post&amp;id=${id}` : `/?page=post&amp;id=${id}`);
/** live の Worker (/post/*) の置き場 (u-mine.js が叩く)。env.LIVE_API で替えられる */
const LIVE_API = "https://exiledesk-live.exiledesk.workers.dev";
const writeHref = (lang) => (lang === "en" ? "/?lang=en&amp;page=post&amp;new=1" : "/?page=post&amp;new=1");

function shell(lang, { title, desc, canonical, robots, og, ld, body }) {
  const l = L[lang];
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
${robots ? `<meta name="robots" content="${robots}" />\n` : ""}${canonical ? `<link rel="canonical" href="${SITE}${canonical}" />\n` : ""}${og ? `<meta property="og:type" content="${og.type}" />
<meta property="og:site_name" content="ExileDesk" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${SITE}${canonical}" />
<meta property="og:image" content="${esc(og.image)}" />
${og.w ? `<meta property="og:image:width" content="${og.w}" />\n<meta property="og:image:height" content="${og.h}" />\n` : ""}<meta property="og:locale" content="${lang === "ja" ? "ja_JP" : "en_US"}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:image" content="${esc(og.image)}" />
` : ""}<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="stylesheet" href="/blog/u.css" />
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>\n` : ""}</head>
<body>
<header><div class="in"><a href="${l.app}">ExileDesk</a><nav>${l.nav}</nav></div></header>
<main>
${body}
</main>
<footer><div class="in">${l.foot}</div></footer>
</body>
</html>
`;
}

const html = (request, body, status, extra = {}) =>
  new Response(request.method === "HEAD" ? null : body, { status, headers: { "content-type": "text/html; charset=utf-8", ...extra } });
// P-51 見る待ちの読むページ・404・410 は X-Robots-Tag noindex (と robots の meta)
const NOINDEX = { "x-robots-tag": "noindex", "cache-control": "no-store" };

/** 書いた人の名前と称号 (P-08 = 出す、D-54。デイリーの DailyName と同じ選び方 = 選んだ札、無ければ一番上)。記録の D1 (LOGS) にあり、記事の D1 (POSTS) と JOIN できないので別に読む */
async function authorsOf(env, nickIds) {
  const ids = [...new Set(nickIds)].slice(0, 90), out = new Map();
  if (!ids.length) return out;
  const q = ids.map(() => "?").join(", ");
  const [nicks, awards] = await Promise.all([
    env.LOGS.prepare(`SELECT id, name, title_pick FROM daily_nicks WHERE id IN (${q})`).bind(...ids).all(),
    env.LOGS.prepare(`SELECT nick_id, title_id, ja, en, rank FROM daily_awards WHERE nick_id IN (${q}) ORDER BY rank DESC`).bind(...ids).all(),
  ]);
  for (const n of nicks.results) {
    const mine = awards.results.filter((a) => a.nick_id === n.id);
    const a = mine.find((x) => x.title_id === n.title_pick) ?? mine[0];
    out.set(n.id, { name: n.name, aja: a?.ja ?? null, aen: a?.en ?? null, arank: a?.rank ?? 0 });
  }
  return out;
}
const byline = (w, lang) => `<span class="author">${esc(w?.name ?? "?")}</span>${w?.aja ? `<span class="utitle r${Number(w.arank) || 0}">${esc(lang === "en" ? w.aen || w.aja : w.aja)}</span>` : ""}`;

async function cached(request, ctx, make) {
  const cache = globalThis.caches?.default;
  const key = new Request(request.url, { method: "GET" });
  const hit = cache ? await cache.match(key) : undefined;
  if (hit) return request.method === "HEAD" ? new Response(null, hit) : hit;
  const res = await make();
  if (cache && res.status === 200 && /public/.test(res.headers.get("cache-control") ?? "")) ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

/** 読むページ (P-08・⑥-2) */
async function postPage(request, env, id) {
  const r = await env.POSTS.prepare("SELECT id, nick_id, lang, tag, title, html, pub_title, pub_html, status, created, published_at, pub_updated, updated, pub_md FROM blog_posts WHERE id = ?").bind(id).first();
  const lang = r?.lang === "en" ? "en" : "ja";
  const l = L[lang];
  if (!r || ["draft", "no", "hidden"].includes(r.status)) {
    return html(request, shell(lang, { title: `${l.missing} | ExileDesk`, desc: "", robots: "noindex, nofollow", body: `<p>${l.missing}</p><p><a href="/blog/u/${lang === "en" ? "?lang=en" : ""}">${l.back}</a></p>` }), 404, NOINDEX);
  }
  if (r.status === "deleted") {
    return html(request, shell(lang, { title: `${l.gone} | ExileDesk`, desc: "", robots: "noindex, nofollow", body: `<p>${l.gone}</p><p><a href="/blog/u/${lang === "en" ? "?lang=en" : ""}">${l.back}</a></p>` }), 410, NOINDEX);
  }
  const pub = r.status === "published";
  const w = (await authorsOf(env, [r.nick_id])).get(r.nick_id);
  const title = pub ? r.pub_title : r.title;
  const body = pub ? r.pub_html : r.html;
  const first = pub ? r.published_at : r.created;
  const last = pub ? r.pub_updated : r.updated;
  const cover = /!\[[^\]]*\]\(i\/(\d+)\)/.exec(pub ? r.pub_md ?? "" : "");
  const path = `/blog/u/${r.id}/`;
  // P-98 OGP の絵 = 投稿の時に送った自動のサムネの PNG (出した記事だけ)。無ければ今の形 (最初の画像 → サイトの既定の絵、P-52)。列が無い (0007 の前) 時も今の形
  let ogAt = null;
  if (pub) { try { ogAt = (await env.POSTS.prepare("SELECT og_at FROM blog_posts WHERE id = ? AND og_png IS NOT NULL").bind(r.id).first())?.og_at ?? null; } catch { ogAt = null; } }
  const og = ogAt ? { type: "article", image: `${SITE}${path}og.png?v=${ogAt}`, w: 1200, h: 630 } : { type: "article", image: cover ? `${SITE}${path}i/${cover[1]}` : `${SITE}/web/og.png?v=3` };
  const desc = excerpt(body);
  const ld = pub ? {
    "@context": "https://schema.org", "@type": "Article", headline: title, description: desc, inLanguage: lang,
    author: { "@type": "Person", name: w?.name ?? "?" }, datePublished: day(first), dateModified: day(last || first), mainEntityOfPage: `${SITE}${path}`,
    ...(cover ? { image: [`${SITE}${path}i/${cover[1]}`] } : {}),
  } : null;
  // いいね・コメント・シェア (P-70〜P-78): 出した記事だけ、POST_REACT=1 の時だけ。表が無い (0003 の前) 時は付けずに今までのページ
  const api = env.LIVE_API || LIVE_API;
  let react = "", views = "";
  if (pub && env.POST_REACT === "1") {
    try { ({ html: react, views } = await reactBlock(env, r, l, lang, { title, url: `${SITE}${path}`, api, authorsOf, byline })); } catch { react = ""; views = ""; }
  }
  const page = shell(lang, {
    title: `${title} | ExileDesk`, desc, canonical: path, robots: pub ? "" : "noindex, nofollow",
    og, ld,
    body: `<article class="ugc">
${pub ? "" : `<p class="ugc-pending">${l.pending}</p>\n`}<h1>${esc(title)}</h1>
<p class="meta">${byline(w, lang)}<time datetime="${day(first)}">${day(first)}</time>${last && day(last) !== day(first) ? `<span>${l.updated} <time datetime="${day(last)}">${day(last)}</time></span>` : ""}<span class="tag ugc">${l.tag}</span>${l.tags[r.tag] ? `<span class="tag ugc-tag t-${r.tag}">${l.tags[r.tag]}</span>` : ""}${views}<a data-ugc-edit data-id="${r.id}" hidden href="${editHref(lang, r.id)}">${l.edit}</a></p>
${react ? `${shareBar(l, title, `${SITE}${path}`)}\n` : ""}${body}
<p class="ugc-note">${l.note}</p>
${react ? `${react}\n` : ""}<p class="ugc-write"><a class="postbtn" href="${writeHref(lang)}">${l.write}</a> · <a href="${l.rulesHref}">${l.rules}</a></p>
</article>
<script defer src="/blog/u-mine.js" data-api="${esc(api)}"></script>${react ? `
<script defer src="/blog/blog.js" data-slug="u:${r.id}" data-lang="${lang}" data-api="${esc(api)}" data-v="web-worker" data-copied="${esc(l.copied)}"></script>
<script defer src="/blog/u-react.js" data-api="${esc(api)}"></script>` : ""}`,
  });
  return html(request, page, 200, pub ? { "cache-control": `public, max-age=${TTL}` } : NOINDEX);
}

/** 画像 (P-32)。消した・隠した記事と無い番号は 404 (書きかけ・見る待ちは書く画面で出すので読める) */
async function postImage(request, env, id, n) {
  const r = await env.POSTS.prepare("SELECT i.mime, i.data FROM blog_post_images i JOIN blog_posts p ON p.id = i.post_id WHERE i.post_id = ? AND i.n = ? AND p.status NOT IN ('deleted', 'hidden')").bind(id, Number(n)).first();
  if (!r) return new Response("not found", { status: 404, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });
  const data = Array.isArray(r.data) ? new Uint8Array(r.data) : r.data;
  return new Response(request.method === "HEAD" ? null : data, { headers: { "content-type": r.mime, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
}

/** OGP の絵 (P-98)。出した記事の PNG だけ (無い・出していない記事は 404)。URL に ?v=<置いた時刻> を付けて呼ぶので、置き直すと別の URL になる */
async function postOg(request, env, id) {
  let r = null;
  try { r = await env.POSTS.prepare("SELECT og_png FROM blog_posts WHERE id = ? AND status = 'published' AND og_png IS NOT NULL").bind(id).first(); } catch { r = null; }
  if (!r) return new Response("not found", { status: 404, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });
  const data = Array.isArray(r.og_png) ? new Uint8Array(r.og_png) : r.og_png;
  return new Response(request.method === "HEAD" ? null : data, { headers: { "content-type": "image/png", "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff", "x-robots-tag": "noindex" } });
}

/** 人の記事の一覧のページ (P-33)。出した物だけ (P-100)、新しい順に 30 本ずつ */
async function listPage(request, env, url) {
  const lang = url.searchParams.get("lang") === "en" ? "en" : "ja";
  const only = url.searchParams.get("lang") === "en" || url.searchParams.get("lang") === "ja" ? url.searchParams.get("lang") : null;
  const l = L[lang];
  const p = Math.min(1000, Math.max(1, Math.floor(Number(url.searchParams.get("p") ?? 1)) || 1));
  const { results } = await env.POSTS.prepare(`SELECT id, nick_id, lang, pub_title, pub_html, published_at FROM blog_posts
     WHERE status = 'published' ${only ? "AND lang = ?" : ""} ORDER BY published_at DESC LIMIT ? OFFSET ?`).bind(...(only ? [only] : []), PER_PAGE + 1, (p - 1) * PER_PAGE).all();
  const rows = results.slice(0, PER_PAGE);
  const who = await authorsOf(env, rows.map((r) => r.nick_id));
  const q = (k) => `/blog/u/?${[only ? `lang=${only}` : "", k > 1 ? `p=${k}` : ""].filter(Boolean).join("&amp;")}`.replace(/\?$/, "");
  const items = rows.map((r) => `<li><a href="/blog/u/${r.id}/">${esc(r.pub_title)}</a> <span class="tag">${r.lang === "en" ? "EN" : "JA"}</span><p class="meta">${byline(who.get(r.nick_id), lang)}<time datetime="${day(r.published_at)}">${day(r.published_at)}</time></p><p>${esc(excerpt(r.pub_html))}</p></li>`).join("\n");
  const nav = [p > 1 ? `<a href="${q(p - 1)}">${l.prev}</a>` : "", results.length > PER_PAGE ? `<a href="${q(p + 1)}">${l.next}</a>` : ""].filter(Boolean).join(" · ");
  const canonical = q(p).replace(/&amp;/g, "&");
  const page = shell(lang, {
    title: p > 1 ? `${l.listTitle} (${p})` : l.listTitle, desc: l.listDesc, canonical, robots: "",
    og: { type: "website", image: `${SITE}/web/og.png?v=3` },
    body: `<div class="bhead"><h1>${l.listH1}</h1><a class="postbtn" href="${writeHref(lang)}">${l.write}</a></div>
${rows.length ? `<ul class="posts">\n${items}\n</ul>` : `<p>${l.none}</p>`}
${nav ? `<p class="pager">${nav}</p>` : ""}`,
  });
  return html(request, page, 200, { "cache-control": `public, max-age=${TTL}` });
}

/** 出した記事のサイトマップ (P-52、lastmod = pub_updated) */
async function sitemap(request, env) {
  const { results } = await env.POSTS.prepare("SELECT id, pub_updated, published_at FROM blog_posts WHERE status = 'published' ORDER BY published_at DESC LIMIT 5000").all();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${SITE}/blog/u/</loc></url>
${results.map((r) => `<url><loc>${SITE}/blog/u/${r.id}/</loc><lastmod>${day(r.pub_updated || r.published_at)}</lastmod></url>`).join("\n")}
</urlset>
`;
  return new Response(request.method === "HEAD" ? null : xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": `public, max-age=${TTL}` } });
}

/** /blog/u・/blog/u/* の道。スイッチが閉じている・道でない時は null */
export async function blogU(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (path !== "/blog/u" && !path.startsWith("/blog/u/")) return null;
  if (env.BLOG_POST !== "1" || !env.LOGS || !env.POSTS) return null;
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("method not allowed", { status: 405, headers: { allow: "GET, HEAD" } });
  if (path === "/blog/u") return Response.redirect(`${url.origin}/blog/u/${url.search}`, 301);
  if (path === "/blog/u/") return cached(request, ctx, () => listPage(request, env, url));
  if (path === "/blog/u/sitemap.xml") return cached(request, ctx, () => sitemap(request, env));
  const img = path.match(RE_IMG);
  if (img) return postImage(request, env, img[1], img[2]);
  const ogm = path.match(RE_OG);
  if (ogm) return postOg(request, env, ogm[1]);
  const m = path.match(RE_PAGE);
  if (m && !path.endsWith("/")) return Response.redirect(`${url.origin}${path}/`, 301);
  if (m) return cached(request, ctx, () => postPage(request, env, m[1]));
  return html(request, shell("ja", { title: "404 | ExileDesk", desc: "", robots: "noindex, nofollow", body: `<p>${L.ja.missing}</p>` }), 404, NOINDEX);
}
