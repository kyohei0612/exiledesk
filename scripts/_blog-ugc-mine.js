/**
 * u-mine.js — 自分の記事に「編集」を出す (docs/spec/post.md P-25)。build-blog-pages.mjs が /blog/u-mine.js に写す (スイッチ blogPost)。
 * 一覧 (/blog/) のカードと読むページ (/blog/u/<id>/、server/web/blog-u.js) の [data-ugc-edit] (id は data-id か href の id=) の hidden を、自分の記事の時だけ外す。
 * 自分の物かは、この端末のデイリーの名前とコード (localStorage exiledesk.daily.v4 の nick) で live の POST /post/mine を 1 回呼び、返った id と合わせる。
 * 名前の無い端末は呼ばない。答えは 5 分だけ sessionStorage に置く (一覧と記事を行き来しても口を何度も呼ばない、Y-73)。ボタンは目印だけで、直せるかはサーバーが見る (P-30)
 */
(function () {
  var me = document.currentScript;
  var api = (me && me.getAttribute("data-api")) || "";
  var CACHE = "exiledesk.post.mine.v1";
  var nick = null;
  try {
    var d = JSON.parse(localStorage.getItem("exiledesk.daily.v4") || "null");
    if (d && d.nick && typeof d.nick.id === "string" && typeof d.nick.code === "string") nick = d.nick;
  } catch (e) { /* 名前が読めなければ出さない */ }
  var ask = null;
  function mine() {
    if (!nick || !api) return Promise.resolve([]);
    if (ask) return ask;
    try {
      var c = JSON.parse(sessionStorage.getItem(CACHE) || "null");
      if (c && c.nick === nick.id && Date.now() - c.at < 300000 && Array.isArray(c.ids)) return (ask = Promise.resolve(c.ids));
    } catch (e) { /* 控えが無いだけ */ }
    ask = fetch(api + "/post/mine", { method: "POST", credentials: "omit", headers: { "content-type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ nick: nick.id, code: nick.code }) })
      .then(function (r) { return r.ok ? r.json() : { posts: [] }; })
      .then(function (j) {
        var ids = ((j && j.posts) || []).map(function (p) { return p && String(p.id); }).filter(Boolean);
        try { sessionStorage.setItem(CACHE, JSON.stringify({ nick: nick.id, at: Date.now(), ids: ids })); } catch (e) { /* 置けなくてもよい */ }
        return ids;
      })
      .catch(function () { return []; });
    return ask;
  }
  /** 今ある [data-ugc-edit] のうち自分の記事の物を出す (一覧はカードを描いた後にもう一度呼ぶ) */
  /** 札の記事の id: data-id、無ければ href の id= (読むページ server/web/blog-u.js は href だけ) */
  function idOf(a) {
    var m = /[?&]id=([A-Za-z0-9]+)/.exec(a.getAttribute("href") || "");
    return a.getAttribute("data-id") || (m ? m[1] : "");
  }
  function reveal() {
    var els = document.querySelectorAll("[data-ugc-edit]");
    if (!els.length) return;
    mine().then(function (ids) {
      els.forEach(function (a) { var id = idOf(a); if (id && ids.indexOf(id) >= 0) a.hidden = false; });
    });
  }
  window.exiledeskUgcMine = { reveal: reveal };
  reveal();
})();
