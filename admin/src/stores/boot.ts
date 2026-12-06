/**
 * 開く時の動きの時計 (boot.css・Dec.vue・CountUp.vue が見る)。毎回同じ約 1.5 秒 (オーナー 12-06「毎回でいい」)。
 * ?t=<ms> (作り物の時の写し用) = その時刻で止める。prefers-reduced-motion の時は時計を回さず 0.25 秒のふわっとだけ (boot.css)。
 */
import { reactive } from "vue";

export const BOOT_MS = 1500;

export const boot = reactive({
  /** .console に boot の印を付けている間 */
  on: true,
  /** 開いてからの ms (Dec と CountUp が読む)。済んだら Infinity */
  t: 0,
  reduced: typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
  frozen: null as number | null,
});

const q = new URLSearchParams(location.search);
const tParam = q.has("t") ? Number(q.get("t")) : null;

export function startBoot() {
  if (boot.reduced) {
    boot.t = Infinity;
    setTimeout(() => { boot.on = false; }, 300);
    return;
  }
  if (tParam !== null && Number.isFinite(tParam)) {
    boot.frozen = tParam;
    boot.t = tParam;
    // 後から出た部品の動きも同じ時刻に止める (中身が届くのを待って 2 回)
    const freeze = () => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = tParam; });
    requestAnimationFrame(freeze);
    setTimeout(freeze, 500);
    setTimeout(freeze, 1200);
    if (tParam >= BOOT_MS) { boot.t = Infinity; boot.on = false; }
    return;
  }
  const t0 = performance.now();
  const tick = () => {
    const t = performance.now() - t0;
    boot.t = t;
    if (t < BOOT_MS + 150) requestAnimationFrame(tick);
    else { boot.t = Infinity; boot.on = false; }
  };
  requestAnimationFrame(tick);
}

/** 0〜1 に収めて、終わりをゆっくり */
export const easeOut = (p: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
