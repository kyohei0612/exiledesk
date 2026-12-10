/**
 * card-motion.ts — 夜の鍛冶場の動きの合図 (U-49e、12-10 デザイン部長。写しの renewal.ts から、history は包まない)。
 * 見た目は styles/motion.css。印 <html data-look="forge"> の画面だけ動かす (印が外れている間は何もしない)。
 * ① 画面の移り = enterPage() を look-mark.ts がページの見張りから呼ぶ ② 打った手ごたえ (.fx-hit と押した所の輪)
 * ③ MOD の行の出入り (.fx-new / 消えた行の写し .fx-gone) ⑥ 読み込みの上の線。
 * 見張りは 1 フレームに 1 回・カードの行の字を比べるだけ (スパムシミュは画面に出さないので掛からない)。
 */

const on = (): boolean => document.documentElement.getAttribute("data-look") === "forge";
const quiet = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 付け直して動きを頭から (同じ class を続けて付けても動くように) */
function restart(el: Element, cls: string, ms: number): void {
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}

/** ⑥ 読み込みの上の細い線 */
export function progressLine(): void {
  if (!on() || quiet()) return;
  const b = document.createElement("div");
  b.className = "fx-prog";
  document.body.appendChild(b);
  setTimeout(() => b.remove(), 1000);
}

/** ① 画面の移り: main の中の面を出し直す */
export function enterPage(): void {
  if (!on()) return;
  const m = document.querySelector("main");
  if (m) restart(m, "fx-enter", 800);
  progressLine();
}

let started = false;
/** ②③ カードの見張りを始める (1 回だけ) */
export function startCardMotion(): void {
  if (started) return;
  started = true;
  let down = { x: 0, y: 0, t: -Infinity };
  addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);

  const memo = new WeakMap<Element, string[]>();
  const textOf = (r: Element): string => (r.textContent ?? "").replace(/\s+/g, " ").trim();
  let pending = false;
  const check = (): void => {
    pending = false;
    const live = on();
    // ④ 木の箱が 60 を超える時は箱と線の動きを切る (U-49e、重い)
    document.documentElement.toggleAttribute("data-tree-many", document.querySelectorAll("[data-tree-box]").length > 60);
    for (const card of document.querySelectorAll("[data-stage-card]")) {
      const rows = [...card.querySelectorAll("[data-card-mod]")];
      const now = rows.map(textOf), old = memo.get(card);
      memo.set(card, now);
      if (!old || !live) continue;
      const added = rows.filter((_r, i) => !old.includes(now[i]!));
      const removed = old.filter((t) => !now.includes(t));
      if (!added.length && !removed.length) continue;
      for (const r of added) restart(r, "fx-new", 1000);
      const last = rows[rows.length - 1]?.getBoundingClientRect();
      if (last && !quiet()) {
        removed.slice(0, 3).forEach((t, i) => {
          const g = document.createElement("div");
          g.className = "fx-gone";
          const s = document.createElement("span");
          s.textContent = t;
          g.appendChild(s);
          Object.assign(g.style, { left: `${last.left}px`, top: `${last.bottom + 2 + i * 22}px`, width: `${last.width}px` });
          document.body.appendChild(g);
          setTimeout(() => g.remove(), 650);
        });
      }
      restart(card, "fx-hit", 700);
      if (performance.now() - down.t < 700 && !quiet()) {
        const ring = document.createElement("div");
        ring.className = "fx-ring";
        ring.style.left = `${down.x}px`;
        ring.style.top = `${down.y}px`;
        document.body.appendChild(ring);
        setTimeout(() => ring.remove(), 600);
      }
    }
  };
  const obs = new MutationObserver(() => { if (!pending) { pending = true; requestAnimationFrame(check); } });
  const hook = (): void => { check(); obs.observe(document.body, { childList: true, subtree: true, characterData: true }); };
  // 開いた直後の描き出しを「付いた」と数えないよう、少し待ってから覚え始める
  setTimeout(hook, 800);
}
