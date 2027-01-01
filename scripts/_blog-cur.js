/*
 * cur.js — 記事の本文のカレンシー名に名前と動きの札を付ける (記事編集長、2026-12-06、post.md P-26)。
 * scripts/build-blog-pages.mjs が /blog/cur.js に写す。運営の記事 (<article>) と人の記事 (<article class="ugc">、/blog/u-mine.js が読み込む) の両方。
 * 中身 /blog/cur-<言語>.json は scripts/_blog-cur-data.mjs (ジンのデータ currency-hover-{ja,en}.json の名前と説明だけ)。
 * 名前は点線の下線と前に小さな絵 (自分のサイトの /base-art/ の絵、オーナー 12-06 夜「アイコンも付けてくれ分かりづらい」。読めない絵は外す)。マウスを乗せる・押す (スマホ)・Tab で札、外を押す・Esc で閉じる。本文は JS 無しでもそのまま読める。
 */
(function () {
  var art = document.querySelector("article");
  if (!art) return;
  var en = /^en/i.test(document.documentElement.lang || "");
  var SKIP = "a,h1,code,pre,button,script,style,svg,textarea,.meta,.share,.cta,.adbn,.author,.credit,.ugc-note,.ugc-write,.cur";
  fetch("/blog/cur-" + (en ? "en" : "ja") + ".json").then(function (r) { return r.ok ? r.json() : null; }).then(function (rows) {
    if (!rows || !rows.length) return;
    var byName = {}, names = [];
    rows.forEach(function (r, i) { r[0].forEach(function (n) { if (!(n in byName)) { byName[n] = i; names.push(n); } }); });
    names.sort(function (a, b) { return b.length - a.length; });
    var q = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
    // 英語は語の切れ目と複数形 (Orbs・Essences) も拾う。日本語は字の並びそのまま
    var re = new RegExp(en ? "\\b(" + names.map(q).join("|") + ")(s?)\\b" : "(" + names.map(q).join("|") + ")()", "g");
    var walk = document.createTreeWalker(art, NodeFilter.SHOW_TEXT, {
      acceptNode: function (t) { return t.parentElement && !t.parentElement.closest(SKIP) && t.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; },
    });
    var texts = [];
    for (var t = walk.nextNode(); t; t = walk.nextNode()) texts.push(t);
    // 読めなかった絵は外す (壊れた絵の「?」を出さない)。名前の字はそのまま
    var drop = function () { var s = this.getAttribute("src"); rows.forEach(function (r) { if (r[3] === s) r[3] = ""; }); this.remove(); };
    var found = 0;
    texts.forEach(function (t) {
      var s = t.nodeValue, m, last = 0, frag = null;
      re.lastIndex = 0;
      while ((m = re.exec(s))) {
        frag = frag || document.createDocumentFragment();
        if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        var w = document.createElement("span");
        w.className = "cur";
        w.tabIndex = 0;
        w.setAttribute("role", "button");
        w.setAttribute("aria-haspopup", "dialog");
        w.setAttribute("data-cur", String(byName[m[1]]));
        var ic = rows[byName[m[1]]][3];
        if (ic) { var im = document.createElement("img"); im.className = "curi"; im.src = ic; im.alt = ""; im.loading = "lazy"; im.decoding = "async"; im.onerror = drop; w.appendChild(im); }
        w.appendChild(document.createTextNode(m[0]));
        frag.appendChild(w);
        last = m.index + m[0].length;
        found++;
      }
      if (!frag) return;
      if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
      t.parentNode.replaceChild(frag, t);
    });
    if (!found) return;
    var css = document.createElement("style");
    css.textContent = ".cur{border-bottom:1px dotted currentColor;cursor:help}.cur:hover,.cur:focus-visible,.cur[aria-expanded=true]{color:#8a5a00;outline:none}"
      + ".curcard{position:absolute;z-index:50;width:min(360px,calc(100vw - 16px));box-sizing:border-box;padding:10px 12px 12px;border:1px solid #6b5a3a;border-radius:8px;background:#141210;color:#e8e2d4;font-size:13px;line-height:1.6;box-shadow:0 6px 24px rgba(0,0,0,.35);text-align:left}"
      + ".curcard b{display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:6px;padding-bottom:6px;border-bottom:1px solid #3a3226;color:#d9c08a;font-size:15px;text-align:center}.curcard b img{width:36px;height:36px;object-fit:contain;flex:none}"
      // 記事の CSS の img{display:block;width:100%} (図・カード用) に負けないよう、字の中に並べる指定は強く
      + "article .cur img.curi{display:inline-block!important;width:1.15em!important;height:1.15em!important;max-width:none!important;aspect-ratio:auto!important;margin:0 .1em 0 0!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;object-fit:contain;vertical-align:-.22em}"
      + ".curcard b img{display:block!important;margin:0!important;border:0!important;background:none!important;border-radius:0!important}"
      + ".curcard p{margin:0 0 4px}.curcard i{display:block;margin-top:8px;color:#a59b85;font-style:normal;font-size:12px}.curcard ul{margin:2px 0 0;padding-left:1.2em}.curcard li{margin:0}";
    document.head.appendChild(css);
    var card = null, owner = null, pinned = false;
    var el = function (tag, text) { var e = document.createElement(tag); e.textContent = text; return e; };
    function close() {
      if (card) card.remove();
      if (owner) owner.removeAttribute("aria-expanded");
      card = owner = null;
      pinned = false;
    }
    function open(w) {
      if (owner === w) return;
      close();
      var r = rows[Number(w.getAttribute("data-cur"))];
      if (!r) return;
      card = document.createElement("div");
      card.className = "curcard";
      card.setAttribute("role", "dialog");
      card.setAttribute("aria-label", r[0][0]);
      var head = el("b", r[0][0]);
      if (r[3]) { var hi = document.createElement("img"); hi.onerror = drop; hi.src = r[3]; hi.alt = ""; head.insertBefore(hi, head.firstChild); }
      card.appendChild(head);
      r[1].forEach(function (line) { card.appendChild(el("p", line)); });
      (r[2] || []).forEach(function (g) {
        card.appendChild(el("i", g[0]));
        var ul = document.createElement("ul");
        g[1].forEach(function (line) { ul.appendChild(el("li", line)); });
        card.appendChild(ul);
      });
      document.body.appendChild(card);
      owner = w;
      w.setAttribute("aria-expanded", "true");
      // 名前の下に。画面の下にはみ出す時は上に。横は画面の中に収める
      var b = w.getBoundingClientRect(), cw = card.offsetWidth, ch = card.offsetHeight;
      var x = Math.max(8, Math.min(b.left, innerWidth - cw - 8));
      var y = b.bottom + 6 + ch > innerHeight && b.top - 6 - ch > 0 ? b.top - 6 - ch : b.bottom + 6;
      card.style.left = x + scrollX + "px";
      card.style.top = y + scrollY + "px";
    }
    var hoverable = matchMedia("(hover: hover)").matches;
    art.addEventListener("mouseover", function (e) { var w = e.target.closest && e.target.closest(".cur"); if (w && hoverable && !pinned) open(w); });
    art.addEventListener("mouseout", function (e) {
      var w = e.target.closest && e.target.closest(".cur");
      if (w && hoverable && !pinned && !(e.relatedTarget && w.contains(e.relatedTarget))) close();
    });
    document.addEventListener("click", function (e) {
      var w = e.target.closest && e.target.closest(".cur");
      if (w) { if (owner === w && pinned) { close(); return; } open(w); pinned = true; return; }
      if (card && !card.contains(e.target)) close();
    });
    art.addEventListener("focusin", function (e) { var w = e.target.closest && e.target.closest(".cur"); if (w) open(w); });
    art.addEventListener("focusout", function (e) { if (owner && e.target === owner && !pinned) close(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && card) { var w = owner; close(); if (w) w.focus(); }
      else if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("cur")) { e.preventDefault(); open(e.target); pinned = true; }
    });
    // 幅が変わった時だけ閉じる (スマホの字の欄・アドレスの帯の出し入れでは高さだけ変わる)
    var vw = innerWidth;
    addEventListener("resize", function () { if (innerWidth !== vw) { vw = innerWidth; close(); } });
  });
})();
