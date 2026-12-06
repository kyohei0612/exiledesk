// 人の記事の読むページのいいねの数・コメントの並び・シェアの帯 (設計図 docs/spec/post.md H P-70〜P-78、2026-12-06)。blog-u.js の postPage が出した記事だけに呼ぶ。
// env.POST_REACT が "1" の時だけ (P-78)。0003 の表 (likes・comments の列、blog_post_comments) を読むので、表を当てる前は開けない。
// 書く欄・いいねのボタンの動き・返信・消すは画面の JS (/blog/u-react.js、デザイン部長)。ここは JS 無しでも読める HTML だけ (コメントは rel="ugc nofollow")。
// 口の形は共有ノートの progress/react-api.md。コメントの見せる行の選び方は live の post/react.ts の visibleRows と同じ
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** ミリ秒 → 日本時間の YYYY-MM-DD HH:MM と datetime */
const stamp = (ms) => {
  const s = new Date(ms + 9 * 3600e3).toISOString();
  return { text: `${s.slice(0, 10)} ${s.slice(11, 16)}`, iso: `${s.slice(0, 16)}+09:00` };
};

/** シェアの帯 (P-77)。字と形は build-blog-pages.mjs の shareBar と同じ (コピーのボタンは /blog/blog.js が hidden を外す) */
export function shareBar(l, title, url) {
  const q = encodeURIComponent;
  return `<p class="share"><span>${l.share}</span><a data-share="x" href="https://x.com/intent/post?text=${q(title)}&amp;url=${q(url)}" target="_blank" rel="noopener">X</a><a data-share="reddit" href="https://www.reddit.com/submit?url=${q(url)}&amp;title=${q(title)}" target="_blank" rel="noopener">Reddit</a><button type="button" data-share="copy" data-copy="${esc(url)}" hidden>${l.copyLink}</button><button type="button" data-share="discord" data-copy="${esc(`${title}\n${url}`)}" hidden>${l.copyDiscord}</button></p>`;
}

/** コメントの本文 → HTML (P-73): 全部逃がす・改行は br・http / https の URL 1 つだけリンク (画面の JS も同じ描き方) */
export function commentHtml(body) {
  let linked = false;
  return String(body ?? "").split(/(https?:\/\/[^\s<>"']+)/i).map((part, i) => {
    if (i % 2 === 1 && !linked) {
      linked = true;
      return `<a href="${esc(part)}" rel="ugc nofollow noopener" target="_blank">${esc(part)}</a>`;
    }
    return esc(part).replace(/\n/g, "<br>");
  }).join("");
}

/** 見せる行 (live の post/react.ts の visibleRows と同じ): 隠した物とその返信は出さない・消した物は見えている返信がある親だけ */
export function visibleRows(rows) {
  const hid = new Set(rows.filter((r) => r.state === "hidden").map((r) => r.id));
  const liveKids = new Set(rows.filter((r) => r.state === "ok" && r.parent && !hid.has(r.parent)).map((r) => r.parent));
  return rows.filter((r) => (r.state === "ok" && !(r.parent && hid.has(r.parent))) || (r.state === "deleted" && !r.parent && liveKids.has(r.id)));
}

/**
 * 読むページの本文の下に置く物 (いいね・帯・コメント) = html と、題の下の札の行に置く閲覧数 (P-79) = views。
 * authorsOf = blog-u.js の名前と称号の読み (記録の D1)、byline = 名前と称号の HTML
 */
export async function reactBlock(env, r, l, lang, { title, url, api, authorsOf, byline }) {
  const [counts, list] = await Promise.all([
    env.POSTS.prepare("SELECT likes, comments, views FROM blog_posts WHERE id = ?").bind(r.id).first(),
    env.POSTS.prepare("SELECT id, parent, nick_id, body, state, at FROM blog_post_comments WHERE post_id = ? ORDER BY at, id LIMIT 600").bind(r.id).all(),
  ]);
  const rows = visibleRows(list.results ?? []);
  const who = await authorsOf(env, rows.filter((c) => c.state === "ok").map((c) => c.nick_id));
  const kids = new Map();
  for (const c of rows) if (c.parent) kids.set(c.parent, [...(kids.get(c.parent) ?? []), c]);
  const li = (c, top) => {
    const sub = top && kids.get(c.id)?.length ? `\n<ol class="cmts replies">\n${kids.get(c.id).map((k) => li(k, false)).join("\n")}\n</ol>` : "";
    if (c.state !== "ok") return `<li class="cmt gone" id="c-${c.id}" data-cid="${c.id}"><p class="cgone">${l.cgone}</p>${sub}</li>`;
    const w = who.get(c.nick_id), t = stamp(c.at);
    return `<li class="cmt" id="c-${c.id}" data-cid="${c.id}" data-author="${esc(w?.name ?? "?")}"><p class="cmeta">${byline(w, lang)}<time datetime="${t.iso}">${t.text}</time></p><div class="cbody">${commentHtml(c.body)}</div>${sub}</li>`;
  };
  const tops = rows.filter((c) => !c.parent);
  const likes = Number(counts?.likes) || 0, n = Number(counts?.comments) || 0, seen = Number(counts?.views) || 0;
  const views = `<span class="ugc-views" data-views="${seen}">${l.views} ${seen}</span>`;
  const html = `<div class="ugc-react" data-react data-id="${r.id}" data-api="${esc(api)}" data-lang="${lang}">
<button type="button" class="ugc-like" data-like hidden>${l.like}</button><span class="ugc-likes" data-likes="${likes}">${l.like} ${likes}</span>
${shareBar(l, title, url)}
</div>
<section id="comments" class="ugc-comments" data-comments="${n}">
<h2>${l.comments} (${n})</h2>
${tops.length ? `<ol class="cmts">\n${tops.map((c) => li(c, true)).join("\n")}\n</ol>` : `<p class="cnone">${l.cnone}</p>`}
<div data-comment-form></div>
</section>`;
  return { html, views };
}
