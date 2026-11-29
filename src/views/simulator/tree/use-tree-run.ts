/**
 * use-tree-run.ts — ツリーの「100 人回す」の状態 (2026-10-22 オーナー「回すボタンもやろ？」「オーバーレイでいい、修正しやすい」)。
 * 回すのは services/simulator/tree/tree-run.ts の runTreeSteps を 1 人ずつ区切り、2 人ごとに途中の結果を出して画面を返す。
 * 結果は木の上に重ねる層 (TreeRunLayer.vue) だけが読む。組み替えたら消す (位置を動かしただけでは消さない)。
 * 回す前にまず 1 人目が木の上を 1 手ずつ進む (今いる箱が光る)。完成したら残りを回し、途中で止まったらそこで止めて寄る
 * (10-22 オーナー「回す前に 1 人通して木が正しいか確かめる」)
 */
import { devLog } from "../../../web/dev-log";
import { computed, nextTick, ref, shallowRef, watch, type Ref } from "vue";
import { CAP_STEPS, runTreeSteps, withStartCost, type Person, type TreeRunOpts, type TreeRunResult } from "../../../services/simulator/tree/tree-run";
import { flag, type Flag } from "../../../web/release-flags";
import { SplitFall, splitDoneOk, splitFirstOk, splitOk, splitStart, splitSum, type SplitSrc } from "./use-tree-run-split";
import { withTreeTune } from "../../../services/simulator/tree/tree-tune";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { craftStage as s } from "../../../state/craft-stage";
import { routeKeyOf, type CheckRun } from "./use-tree-check";
import { noteCardRun } from "../recipe-card";
import { noteOddRun } from "./tree-odd-log";
import { track } from "../../../utils/track";
import { capDivOf, runPrice } from "../../../services/simulator/tree/run-price";
import { tr } from "../../../i18n/lang";

/** 回す人数 (帯の「100 人回した時」と同じ) */
export const RUN_N = 100;
/** 帯の「10 人回す」の人数 (S-70e ⓪。動きは 100 人回しと同じで人数だけ違う) */
export const FEW_N = 10;
/** 普段の 100 人回しの種 (S-70c): 押すたびに新しい数。開発版だけ URL の seed=<数> で決められる (前後を比べる台本用) */
function freshSeed(): number {
  const fixed = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get("seed")) : 0;
  return fixed > 0 ? fixed : 1 + Math.floor(Math.random() * 0x7fffffff);
}
/**
 * 穴チェックの走行の人数 (10-27 オーナー「テストで回す」: 足りない所があっても断らず回し、どの箱で何人止まったか・どこでループしたかを出す。
 * 「変な作りでも普通にカレンシーを付けた時の動きだから止まる事は無いでしょ、ループはあると思うけど。それで止まる所が分かる」)。1 人目の歩きは見せず、止まった人が出ても止めない
 */
export const TEST_N = 30;
/** 割合・費用の青の札の説明 (S-75b・U-18)。木の上の帯と結果のまとめの見出しで同じ。「・」の縦の箇条書きで出る (11-09 オーナー「区切った方が良いね　・　で縦にホバー時の説明」) */
export const ODDS_NOTE = (n = runN.value): string[] => [
  tr("ゲームは MOD の付きやすさ (重み) を公表していない", "The game does not publish how likely each mod is (its weight)"),
  tr(`割合・費用は、サイトの重みの目安 (MOD 表の札のとおり) で ${n} 人を回して数えた物`, `Odds and costs come from ${n} runs using the site's estimated weights (see the notes on the mod table)`),
  tr("費用はベースの値段 (結果のまとめで入れる) と今の相場から", "Costs use the base price (entered in the summary) and current market prices"),
  tr("割合・費用は目安として見る", "Treat the odds and costs as estimates"),
];
/** 途中の結果を出す間隔 (人) と、その間の最低の間 (ms)。速い木でも 3 秒ほどかけて数字が増えていくのが見える (オーナー「ヌルヌルとカウントアップ」) */
const EVERY = 2;
/** 途中の結果を作り直す間隔 (人)。1 人ごとに全員分を集計すると 100 人回しの 1 割以上を使った (S-71b) */
const PROGRESS_EVERY = 5;
const PACE_MS = 60;
/** 試しの 30 人 (test) は 1 人の途中でもこの間ごとに画面へ返す (11-09 猿: 見本のアミュで 1 人 0.24 秒ずつ 30 回固まった)。100 人回しは今までどおり 1 人ずつ */
const SLICE_MS = 30;
type Person1 = Parameters<NonNullable<TreeRunOpts["onPerson"]>>[0];
/** (S-72d ②、11-27) 1 人目の歩きは 1 画面に 1 箱 (目安の 1 箱の間 ms = 60 枚 / 秒) と、長い道の歩き全体の上限 (ms)。前は 1 箱 2.6ms・全体 5 秒で、描く前に箱が飛んでいた */
const WALK_FRAME_MS = 1000 / 60;
const WALK_TOTAL = 10000;
/** 次の描き直しまで待つ (画面の無い所・裏のタブは 16ms。裏のタブは描き直しが止まるので待たない) */
const nextFrame = (): Promise<void> => new Promise((res) => (typeof requestAnimationFrame === "function" && typeof document !== "undefined" && !document.hidden ? requestAnimationFrame(() => res()) : setTimeout(res, 16)));

/** 回す時の値段 (相場は高貴建て → 神に直す) は services の run-price 1 か所 (デイリーの検算と同じ数え方) */
export { runPrice };
/**
 * 木を外から持たせる画面 (デイリーの挑戦、D-41 ④) が回す時の種・値段・ベースの値段 (S-70c)。null = 普段 (押すたびに新しい種・木の相場・木のベースの値段)。
 * price は相場のまま (高貴建て、priceOfKey と同じ形)。神に直すのは runPrice。入れた画面が出る時に null に戻す
 */
export type TreeRunRig = { seed: number; price: (key: string) => number; startCost?: number; perBox?: boolean | "field" | "align"; /** 完成の箱に着いた人の品を完成に数えてよいか (S-05b、回しの doneOk へそのまま渡す。無ければ全員完成) */ doneOk?: TreeRunOpts["doneOk"]; /** 普段の回し (試走・穴チェック以外) の人数 (S-70c、デイリーは 100 人 = 11-27〜29 のお題だけ 50 人)。無ければ RUN_N */ n?: number };
/** 1 人目が進んでいる所 (今いる箱・何手目 / 全部・着いた時の費用 神・1 箱の間 ms・通った箱)。PC の木とスマホの全体図が同じ物を描く */
export type TreeRunWalk = { box: string; step: number; total: number; cost: number; ms: number; trail: ReadonlySet<string> };
export const treeRunRig = shallowRef<TreeRunRig | null>(null);
/** 普段の回しの人数 (回すボタン・ホバー・まとめの字もこれ)。treeRunRig の n、無ければ RUN_N */
export const runN = computed(() => treeRunRig.value?.n ?? RUN_N);
/**
 * _onHalt = 前の「止まった人が出て止めた時 (その箱へ寄る)」。11-07 から止めずに最後まで回すので呼ばない (S-205 ③)。onWalk = 1 人目が箱に着いた時 (i = 何箱目、0 で全体を表示して、後は外れた時だけ見える所へ)。
 */
export function useTreeRun(doc: Ref<TreeDoc>, treeStartCost: () => number, priceOf: (key: string) => number, _onHalt: (box: string) => void, onWalk: (box: string, i: number) => void) {
  const startCost = (): number => treeRunRig.value?.startCost ?? treeStartCost();
  /** 回した結果 (回した時のベースの値段で)。外へは今のベースの値段で足し直した result を渡す (回し直さない、tree-run の withStartCost、10-25 オーナー) */
  const raw = ref<TreeRunResult | null>(null);
  const result = computed(() => (raw.value ? withStartCost(raw.value, startCost()) : null));
  const running = ref(false);
  /** 中止した時の人数 (S-70e、帯の「中止」。押した時までに終わった人だけでまとめる)。null = 最後まで回した */
  const stopped = ref<number | null>(null);
  /** 今 (か前に) 回した人数 (100 人回し = RUN_N・10 人回し = FEW_N・穴チェック = TEST_N)。帯の「回している n / 全部」・中止の文が読む */
  const planned = ref(RUN_N);
  /** 止まった人が出て途中で止めた時の箱と人数 (10-22 オーナー「止まった瞬間 100 人回すの止めて修正しなよ」) */
  const halted = ref<{ box: string; n: number } | null>(null);
  /** 今の結果が穴チェックの走行か (帯・まとめの文と、費用を出さない) */
  const test = ref(false);
  /** 1 人目が進んでいる所 (今いる箱・何手目 / 全部・着いた時の費用 神・早送り中か) */
  const walk = ref<TreeRunWalk | null>(null);
  /** 1 人目を飛ばす (帯の「飛ばす」) */
  let skip = false;
  /** 中止を押した (S-70e)。回しの本体が 1 人終わるごとに見る */
  let abort = false;
  let token = 0;
  /** 手分けで回している所 (S-71i)。組み替え・回し直しで止める */
  let live: SplitSrc | null = null;
  // 組み替えたら結果を消す (回している途中なら止める)
  // 道の形・種と値段が同じなら何もしない。箱の置き直し (use-row-settle の triggerRef) でも呼ばれ、回し始めに箱の高さが変わると回しを止めていた
  // (11-07 猿「100 人回すが全体表示に引くだけで回らない」。treeRunRig が shallowRef なので値が同じでも呼ばれる)
  watch([() => routeKeyOf(doc.value), treeRunRig], ([key, rig], was) => { if (was && key === was[0] && rig === was[1]) return; token++; live?.stop(); live = null; raw.value = null; running.value = false; halted.value = null; walk.value = null; test.value = false; stopped.value = null; });
  /** 開発版の記録 (S-197x)。test = 最終チェックの 30 人 */
  const logRun = (): void => { const r = result.value; if (r) devLog("tree-run", { test: test.value, n: r.n, finished: r.finished, failed: r.failed, swamped: r.capped, stuck: r.stuck, perItem: Math.round(r.perItem), loopAt: r.loopAt, stuckAt: r.stuckAt, failAt: r.failAt, boxes: Object.keys(doc.value.boxes).length }); };
  /** opt.test = 穴チェックの走行 (TEST_N 人、1 人目の歩きは飛ばす、止まった人が出ても止めない)。opt.few = 10 人回し (S-70e ⓪) */
  async function run(opt: { test?: boolean; few?: boolean; reuse?: CheckRun | null; /** 手分けに任せられずに 1 本で回し直す時 (S-71i) */ one?: boolean } = {}): Promise<void> {
    const data = s.data.value;
    if (!data || running.value) return;
    // 記録の印 (1 押し 1 回、PC・スマホとも。画面を離れる時にまとめて POST /log、10-25 オーナー「回すボタンに記録足して」)
    if (!opt.one) track(opt.test ? "sim:test" : opt.few ? "sim:run-few" : "sim:run");
    const my = ++token;
    // 1 人目を歩かせる。飛ばすのは穴チェックだけ (スマホの 10 人回し = 前の view は 11-23 に消した、S-70e ③)
    running.value = true; raw.value = null; halted.value = null; stopped.value = null; test.value = !!opt.test; skip = !!opt.test; abort = false; planned.value = opt.test ? TEST_N : opt.few ? FEW_N : runN.value;
    const d = doc.value;
    // 精査で回した同じ 30 人を使い回す (S-71b)。走行は 1 人 鏡 2 個分の神で打ち止め (S-71) なので、誰も届いていない時だけ同じ結果になる
    const re = opt.reuse, rig = treeRunRig.value;
    // 種 (S-70c): デイリーは入れた種のまま、穴チェックの走行は 1、普段の 100 人回しは押すたびに新しい種 (開発版は URL の seed= で決められる)
    const seed = rig?.seed ?? (opt.test ? 1 : freshSeed());
    const priceIn = runPrice(rig?.price ?? priceOf);
    const capDiv = capDivOf(priceIn);
    // 種・値段を外から持たせている間は使い回さない (精査は種 1・木の相場で回している)
    // 1 人目の挑戦 (S-72c、スイッチ firstTry) は 100 人回しだけ。精査の 30 人には居ないので使い回さない
    const first = !opt.test;
    if (re && !rig && !first && seed === 1 && re.key === routeKeyOf(d) && re.startCost === startCost() && re.run.persons.every((p) => p.cost < capDiv)) {
      await nextTick();
      if (my === token) { raw.value = re.run; running.value = false; logRun(); }
      return;
    }
    let last: TreeRunResult | null = null;
    // 1 人目が進む間は層の数字を出さない (光る箱だけ)
    let walking = true;
    // 普段の 100 人回し・試走は作業員に手分け (S-71i、スイッチ runWorkers)。運の列は人ごと (perBox "field") なので、作業員に任せられずに 1 本で回し直しても同じ数
    // デイリーの挑戦の回しも、場の鍵・共通の乱数 (align、D-58d) のお題なら手分け (S-71i ⑤、スイッチ dailyWorkers)。完成の物差し doneOk は届いた人に画面の側でかける
    const split = !opt.test && flag("runWorkers") && (!rig || (flag("dailyWorkers") && (rig.perBox === "field" || rig.perBox === "align")));
    const okd = (p: Person): Person => splitDoneOk(p, rig?.doneOk);
    const perBox = split ? (rig?.perBox === "align" ? "align" as const : "field" as const) : rig?.perBox;
    const runOpts = { n: planned.value, seed, perBox, doneOk: rig?.doneOk, price: priceIn, capDiv, startCost: startCost(), firstTry: first };
    /** 1 人目 (届くまで待つ)・1 人目が届いた時の結果 (done = 1 人目で全部終わった)・次の 1 人 */
    let src: { first: () => Promise<Person1 | null>; done: () => TreeRunResult | null; step: () => Promise<IteratorResult<number, TreeRunResult>> } | null = null;
    if (split && !opt.one && splitOk()) {
      try {
        const sp = splitStart({ doc: d, seed, n: runOpts.n, price: priceIn, capDiv, startCost: runOpts.startCost, firstTry: first, perBox: perBox === "align" ? "align" : "field" });
        live = sp;
        const got: Person[] = [];
        const sum = (ps: readonly Person[]): TreeRunResult => splitSum(d, ps, runOpts.startCost, capDiv, CAP_STEPS);
        src = {
          first: async () => { const p = okd(await sp.person(0)); if (my !== token) return null; got.push(p); last = sum(got); return p; },
          done: () => (runOpts.n <= 1 && !first ? sum(got) : null),
          step: async () => {
            // 中止は見せた所まで (1 本の回しと同じ)。作業員は先に回し終えていることがあるが、届いた全員で数えると画面の 40 人が「中止 · 100 人」になった (sim-load7 11-27)
            if (abort) { sp.stop(); return { done: true, value: sum(got) }; }
            if (got.length >= runOpts.n) { const out = sum(got); if (first) out.firstTry = splitFirstOk(await sp.first(), rig?.doneOk); return { done: true, value: out }; }
            const p = okd(await sp.person(got.length)); got.push(p);
            if ((got.length % PROGRESS_EVERY === 0 || p.end === "stuck") && got.length < runOpts.n) { last = sum(got); if (my === token && !walking) raw.value = last; }
            return { done: false, value: got.length };
          },
        };
      } catch (e) { if (!(e instanceof SplitFall)) throw e; src = null; }
    }
    const firstOf: { p: Person1 | null } = { p: null };
    if (!src) {
      const g = runTreeSteps(data, d, { ...runOpts, every: PROGRESS_EVERY, slice: opt.test ? SLICE_MS : 0, abort: () => abort,
        onProgress: (r) => { last = r; if (my === token && !walking) raw.value = r; },
        onPerson: (p, i) => { if (!i) firstOf.p = p; } });
      let f0: IteratorResult<number, TreeRunResult> | null = null;
      src = {
        first: async () => {
          // 細切れの時は 1 回目で 1 人目が終わらないので、終わるまで画面を返しながら進める
          f0 = withTreeTune(d, () => g.next());
          while (!f0.done && !firstOf.p) { await new Promise((res) => setTimeout(res, 0)); if (my !== token) return null; f0 = withTreeTune(d, () => g.next()); }
          return firstOf.p;
        },
        done: () => (f0?.done ? f0.value : null),
        step: () => Promise.resolve(withTreeTune(d, () => g.next())),
      };
    }
    try {
      // 1 人目: 通った箱を順に光らせる (品質だけ上げた後の箱は絵が無いので飛ばす)
      let got1: Person1 | null;
      try { got1 = await src.first(); } catch (e) { if (!(e instanceof SplitFall) || my !== token) throw e; running.value = false; live = null; return run({ ...opt, one: true }); }
      if (my !== token || !got1) return;
      firstOf.p = got1;
      const p1 = firstOf.p!;
      const path = p1.visits.filter((v) => d.boxes[v.box] && d.boxes[v.box]!.out !== "pass");
      // (S-72d ②、11-27) 1 画面 (描き直し 1 回) に 1 箱ずつ進め、通った箱と道を全部描く (オーナー「全部の道見えるギリギリの早さ」)。
      // 長い道だけ歩き全体を WALK_TOTAL に収めるよう、遅れた分を 1 画面で何箱か進める (飛ばした箱も足跡に残す)
      const ms = Math.max(WALK_FRAME_MS, WALK_TOTAL / Math.max(1, path.length));
      // 通った箱 (足跡)。全体表示の小さい倍率で速く進んでも、どこを通ったか残る (10-22 オーナー「機能してる？」、光る枠だけでは見えなかった)
      const trail = new Set<string>();
      const w0 = performance.now();
      // (S-72d2、スイッチ readyGo、開発版だけ) 1 人目の歩きを見せず、全員一斉に数え始める (オーナー 11-28「n人回しと試走やが、1人目無しにしてヨーイドンスタートで」)
      const go = flag("readyGo" as Flag);
      for (let i = 0; i < path.length && !skip && !go; i++) {
        trail.add(path[i]!.box);
        walk.value = { box: path[i]!.box, step: i + 1, total: path.length, cost: path[i]!.cost, ms, trail: new Set(trail) };
        onWalk(path[i]!.box, i);
        await nextFrame();
        if (my !== token) return;
        const at = Math.min(path.length, Math.floor(((performance.now() - w0) / WALK_TOTAL) * path.length));
        for (let k = i + 1; k < at; k++) trail.add(path[k]!.box);
        if (at > i + 1) i = at - 1; // 次は at 番目の箱 (ループの i++ の後)
      }
      walk.value = null; walking = false;
      const end0 = src.done();
      raw.value = end0 ?? last;
      // 止まった人が出ても最後まで回し、止まった人の数を結果に出す (S-205 ③、11-07 オーナー「未設定がないならそのまま数値だしておｋ」。前は 1 人目が止まったら残りを回さなかった)
      if (end0) return;
      let t0 = performance.now();
      for (;;) {
        let r: IteratorResult<number, TreeRunResult>;
        try { r = await src.step(); } catch (e) { if (!(e instanceof SplitFall) || my !== token) throw e; running.value = false; live = null; return run({ ...opt, one: true }); }
        if (my !== token) return;
        // 中止 (S-70e) した結果はカード絵に載せない (100 人に足りない)
        if (r.done) { raw.value = r.value; if (abort) stopped.value = r.value.n; else if (!opt.test && !opt.few) { noteCardRun(d, withStartCost(r.value, startCost())); noteOddRun(d, r.value); } break; }
        // 飛ばした後は数字をゆっくり増やす間を取らず、30ms 計算するごとに画面を返すだけ
        // (前は飛ばしても 2 人ごとに間を取り、見本のアミュで結果まで 19 秒かかった。計算だけなら 100 人で 2 秒ほど、10-23 モンキー 7)
        if (skip) { if (performance.now() - t0 < 30) continue; await new Promise((res) => setTimeout(res, 0)); t0 = performance.now(); continue; }
        const wait = r.value % EVERY ? 0 : Math.max(0, PACE_MS - (performance.now() - t0));
        await new Promise((res) => setTimeout(res, wait));
        if (!(r.value % EVERY)) t0 = performance.now();
      }
    } finally { if (my === token) { running.value = false; walk.value = null; live = null; logRun(); } }
  }
  /** 止まり・打ち止めの箱 (多い順) */
  const stuckBoxes = computed(() => Object.entries(result.value?.stuckAt ?? {}).sort((a, z) => z[1] - a[1]));
  /** 中止 (S-70e): 1 人目の歩きも飛ばし、今回している人は捨てて、それまでに終わった人だけでまとめる */
  const stop = (): void => { if (running.value && !test.value) { abort = true; skip = true; } };
  return { result, running, stopped, planned, halted, walk, test, run, stop, skipWalk: (): void => { skip = true; }, stuckBoxes };
}
