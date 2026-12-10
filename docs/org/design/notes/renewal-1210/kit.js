// 見本の共通: ?t=a|b で案を切り替え、タブの下線を合わせ、動きの見本を秒で止められるようにする。
(() => {
  const q = new URLSearchParams(location.search);
  document.documentElement.dataset.theme = q.get("t") === "b" ? "b" : "a";
  const f = document.createElement("link");
  f.rel = "stylesheet";
  f.href = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600;700&family=Noto+Sans+JP:wght@400;500;700&family=Shippori+Mincho+B1:wght@600;700&display=swap";
  document.head.appendChild(f);
  window.inkTabs = () => document.querySelectorAll(".tabs").forEach((t) => {
    const on = t.querySelector(".tab.on"), ink = t.querySelector(".tab-ink");
    if (on && ink) { ink.style.left = on.offsetLeft + 10 + "px"; ink.style.width = on.offsetWidth - 20 + "px"; }
  });
  addEventListener("load", () => { inkTabs(); document.fonts.ready.then(inkTabs); });
  // 撮る台本から呼ぶ: すべての動きを止めて t 秒の所へ
  window.__seek = (sec) => {
    for (const a of document.getAnimations()) { a.pause(); a.currentTime = sec * 1000; }
    return document.getAnimations().length;
  };
  // 見る人向け: ?loop=秒 で頭から繰り返す
  const loop = Number(q.get("loop"));
  if (loop > 0) setInterval(() => { for (const a of document.getAnimations()) { a.currentTime = 0; a.play(); } }, loop * 1000);
})();
