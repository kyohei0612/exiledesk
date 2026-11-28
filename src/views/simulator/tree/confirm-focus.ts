/**
 * confirm-focus.ts — 要確認のカード (S-201 ③、スイッチ checkCard) の言葉と、開いている間に木で照らす輪の箱。
 * オーナー 11-27「要確認のループも正直文章が死ぬほど分かりづらいからパッと見て分かるようにループの原因となってる枠だけ表示して
 * なんでここがループの原因となってるかしっかり分かるように出してあげてくれ」。
 * 言葉は 3 つに分ける: 輪の道 (どこで何を打ち → どの結果に入り → ↩ どこへ戻るか)・抜けられない訳・直し方。
 * 照らしは木の面 (TreeCanvas) が読む: 輪の箱と手の札だけ赤く残し、ほかを薄く、↩ を青い弧で引く (手の札に乗せた時の照らし spotCss と同じ作り)
 */
import { ref } from "vue";
import { tr } from "../../../i18n/lang";
import { backOf, type ConfirmGroup } from "../../../services/simulator/tree/tree-confirm";
import { stepOf } from "../../../services/simulator/tree/tree-goal-stop";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { handLabel, headOf, outName } from "./tree-names";
import { CATALYSING } from "../../../services/simulator/tree/tree-hands";
import { nameOfKey } from "../../../state/for-share/craft-stage-shelf";
import { flag, type Flag } from "../../../web/release-flags";

/** 今カードを開いている要確認の輪の箱 (null = 照らさない)。look = 箱ごとの色と役の札 (スイッチ stopConfirm の道の照らし) */
export const confirmFocus = ref<{ key: string; boxes: readonly string[]; look?: Readonly<Record<string, SpotLook>> } | null>(null);
/** 「組むに戻る」で要確認のカードを閉じる合図 (数が変わったら閉じる。照らしも消えて木全体が明るく戻る、オーナー 11-28) */
export const confirmClose = ref(0);
/** (S-201g ⑥、スイッチ lapTwo) 要確認を開いた時に札の箱を隠す重ね・畳みを開き終わるまでの待ち (TreeCanvas が入れる) */
export const confirmOpening: { p: Promise<void> } = { p: Promise.resolve() };
export const closeConfirm = (): void => { confirmFocus.value = null; confirmClose.value++; };

/** 照らす箱 1 つの色と役の札 (lap = 何周目、stop = ここで止まる) */
export interface SpotLook { tone: "lap1" | "lap2" | "stop" | "back"; role: string }
/** スタートから id までの箱 (上から順、id も入れる) */
const upTo = (doc: TreeDoc, id: string): string[] => { const out: string[] = []; for (let b: TreeDoc["boxes"][string] | undefined = doc.boxes[id]; b; b = b.parent ? doc.boxes[b.parent] : undefined) out.unshift(b.id); return out; };
/**
 * (スイッチ stopConfirm) 要確認 1 つの通る道 (オーナー 11-28「それぞれ要確認でその枠表示して通った道全てライトアップ」)。
 * 1 周目 = スタートから頭の箱まで。止まる ↩ (stopAt) は ↩ の先から止まる手の箱までが 2 周目、止まる手の箱は赤。輪は輪の箱も足す
 */
export function confirmPath(doc: TreeDoc, g: ConfirmGroup): { boxes: string[]; look: Record<string, SpotLook> } {
  const look: Record<string, SpotLook> = {};
  for (const id of upTo(doc, g.head)) look[id] = { tone: "lap1", role: tr("1 周目", "Lap 1") };
  // (S-201g ⑧、スイッチ annulBack) 止まる箱をお尻に、↩ の先まで道を照らし、直す箱 (branch = 品質の無い品が入る ↩ の箱、11-29) を黄色で「ここを直す」。
  // ↩ の先の「ここへ戻る」は出さない (オーナー 11-28「前までそこの道光らしてたけどツリーが続いてたからそこを変えてもまたツリーが伸びて直らんかった」)
  if (g.stopAt && g.branch && flag("annulBack" as Flag)) {
    const lk: Record<string, SpotLook> = {}, stop = g.stopAt, down = upTo(doc, stop);
    // ↩ の先が止まる箱の上の道に無い時 (別の列の同じ中身の箱へ戻り、まとめの線で止まる箱へ着く = d-c89742ab5f の 11 段目のカオス) も ↩ の先を照らす
    for (const to of backOf(doc, g.head)) { const i = down.indexOf(to); for (const id of i >= 0 ? down.slice(i) : [to, stop]) lk[id] = { tone: "lap2", role: "" }; }
    const backW = backOf(doc, g.head).map((to) => tr(`↩ ${stepOf(doc, to)} 段目へ戻る (品質 0)`, `↩ Back to step ${stepOf(doc, to)} (quality 0)`)).join(" ・ ");
    // 直す所 (branch) は ↩ の箱そのもの (11-29)。札は「ここを直す」と ↩ の行き先を 1 枚に
    lk[g.head] = { tone: "lap2", role: backW };
    lk[g.branch] = { tone: "back", role: g.branch === g.head ? `${tr("ここを直す", "Fix here")} ・ ${backW}` : tr("ここの手を替える", "Change this craft") };
    lk[stop] = { tone: "stop", role: tr("品質が無くて止まる", "Stops: no quality") };
    return { boxes: Object.keys(lk), look: lk };
  }
  // (S-201g ⑥、スイッチ lapTwo) 止まる ↩ をまとめたカード: ↩ の箱ごとの 1 周目と、↩ の先 (2 周目の始まり) に「2 周目はここから」
  if (g.stopAt && flag("lapTwo" as Flag)) {
    // 札は 3 種類だけ: 止まる箱・↩ の箱「↩ n 段目へ戻る (品質 0)」・↩ の先「ここへ戻る」。1 周目は照らさない (オーナー 11-28「1週目とかいらんし」)
    const lk: Record<string, SpotLook> = {};
    const backs = g.backs ?? [g.head], stop = g.stopAt;
    const down = upTo(doc, stop), tos = [...new Set(backs.flatMap((h) => backOf(doc, h)))];
    for (const to of tos) { const i = down.indexOf(to); for (const id of i >= 0 ? down.slice(i) : [stop]) lk[id] = { tone: "lap2", role: "" }; }
    const backRole = (h: string): string => backOf(doc, h).map((to) => tr(`↩ ${stepOf(doc, to)} 段目へ戻る (品質 0)`, `↩ Back to step ${stepOf(doc, to)} (quality 0)`)).join(" ・ ");
    for (const to of tos) lk[to] = { tone: "back", role: tr("ここへ戻る", "Comes back here") };
    for (const h of backs) lk[h] = { tone: "back", role: tos.includes(h) ? `${backRole(h)} ・ ${tr("ここへ戻る", "Comes back here")}` : backRole(h) };
    lk[stop] = { tone: "stop", role: tr("品質が無くて止まる", "Stops: no quality") };
    return { boxes: Object.keys(lk), look: lk };
  }
  // (S-201g ⑦、スイッチ lapTwo) 輪の原因を形だけで: 輪の中で結果が全部輪の中へ行く手と、輪を閉じる ↩ (↩ の先が輪の中) に札
  if (!g.stopAt && !g.kind && !g.aimBox && flag("lapTwo" as Flag)) {
    const cause = loopCause(doc, g.boxes);
    if (cause.hands.length || cause.backs.length) {
      for (const id of g.boxes) look[id] = { tone: "lap2", role: tr("輪の中", "In the loop") };
      for (const id of cause.hands) look[id] = { tone: "stop", role: tr("抜けられない手 (結果が全部輪へ戻る)", "No way out (every result loops back)") };
      for (const id of cause.backs) look[id] = { tone: "back", role: tr("↩ 輪を閉じる", "↩ Closes the loop") };
      return { boxes: Object.keys(look), look };
    }
  }
  if (g.stopAt) {
    const to = backOf(doc, g.head)[0], down = upTo(doc, g.stopAt), i = to ? down.indexOf(to) : -1;
    look[g.head] = { tone: "back", role: tr("↩ ここから戻る", "↩ Returns from here") };
    for (const id of i >= 0 ? down.slice(i) : [to, g.stopAt].filter((x): x is string => !!x)) look[id] = { tone: "lap2", role: tr("2 周目", "Lap 2") };
    look[g.stopAt] = { tone: "stop", role: tr("2 周目はここで止まる", "Lap 2 stops here") };
  } else {
    for (const id of g.boxes) look[id] = { tone: "stop", role: g.kind ? tr("ここで止まる", "Stops here") : tr("輪の中", "In the loop") };
  }
  return { boxes: Object.keys(look), look };
}

/**
 * (S-201g ⑦) 輪の原因を形だけで出す (人を回さない)。hands = 輪の中の手で、結果の箱が全部輪の中 (外へ出る結果が 1 つも無い)。
 * backs = 輪の中の ↩ の箱で、↩ の先が輪の中 (輪を閉じる ↩)。11-28 オーナー「仕様上ループの原因って自動で割り出せないかな」→ ア
 */
export function loopCause(doc: TreeDoc, boxes: readonly string[]): { hands: string[]; backs: string[] } {
  const inG = new Set(boxes);
  const hands = boxes.filter((id) => { const b = doc.boxes[id]; return !!b?.hand && b.outs.length > 0 && b.outs.every((o) => inG.has(o)); });
  const backs = boxes.filter((id) => backOf(doc, id).some((t) => inG.has(t)));
  return { hands, backs };
}
/**
 * (スイッチ lapTwo) 照らしの箱と札を描いた箱へ寄せる: 描かない箱 (左の枠へ重ねて描く同じ流れの箱など) は描く箱 (up) へ。
 * 寄せた先にもう札があれば、1 周目の札だけ上書きする (↩ 先の 11 段目のカオスが重ねた先の枠に「2 周目はここから」を出す)
 */
export function drawnLook(boxes: readonly string[], look: Readonly<Record<string, SpotLook>> | undefined, drawn: (id: string) => boolean, up: (id: string) => string): { boxes: string[]; look?: Record<string, SpotLook> } {
  const to = (id: string): string => (drawn(id) ? id : up(id));
  const out = [...new Set(boxes.map(to))];
  if (!look) return { boxes: out };
  const l: Record<string, SpotLook> = {};
  for (const [id, v] of Object.entries(look)) { if (drawn(id)) l[id] = v; }
  const rank: Record<SpotLook["tone"], number> = { lap1: 0, lap2: 1, back: 2, stop: 3 };
  for (const [id, v] of Object.entries(look)) {
    if (drawn(id)) continue;
    const t = up(id), e = l[t];
    if (!e || e.tone === "lap1") { l[t] = v; continue; }
    if (v.tone === "lap1" || !v.role || e.role.split(" ・ ").includes(v.role)) continue;
    // 寄せた先にもう 2 周目・止まり・↩ の札があれば役をつなぐ (輪の手の箱の札の下に描かない ↩ の箱の「↩ 輪を閉じる」も出す)
    l[t] = { tone: rank[v.tone] > rank[e.tone] ? v.tone : e.tone, role: e.tone === "lap2" ? v.role : `${e.role} ・ ${v.role}` };
  }
  return { boxes: out, look: l };
}

export interface ConfirmWords {
  /** 頭の箱の段と手 (カードの左の大きな数字・主役) */
  step: number; hand: string;
  /** 輪の道 (1 行ずつ。打つ → 入る結果 → ↩ 戻る先) */
  path: string[];
  /** 抜けられない訳 */
  why: string;
  /** 直し方 (黄色の行) */
  fix: string;
  /** 見出しの手の後ろ (既定「から先が完成に進まない」。止まる ↩ は「で止まる人がいる」) */
  tail: string;
}

/** 箱の題 (木の札と同じ字)。スタートは「スタート」 */
const titleOf = (doc: TreeDoc, id: string, aimShort: (a: NonNullable<TreeDoc["boxes"][string]["aim"]>) => string): string => {
  const b = doc.boxes[id];
  if (!b) return id;
  if (id === "start") return tr("スタート", "Start");
  return headOf(b, aimShort) || outName(b.out);
};

/**
 * 頭の箱が木に描かれていない時 (重ねた兄弟の後ろの箱など) は、輪の中か ↩ の戻り先で同じ手を持ち描かれている箱を頭にする
 * (狙い無しのカオスの外れが左側 (P) ↔ 右側 (S) の外れの箱を行き来する時、カードが見えない右側の箱を指していた)
 */
export function shownGroup(doc: TreeDoc, g: ConfirmGroup, drawn: (id: string) => boolean): ConfirmGroup {
  if (drawn(g.head)) return g;
  const cur = doc.boxes[g.head]?.hand?.currency;
  const pool = [...new Set([...g.boxes, ...g.boxes.flatMap((id) => [...(doc.boxes[id]?.outs ?? []), id]).flatMap((id) => backOf(doc, id))])];
  const alt = pool.find((id) => drawn(id) && !!cur && doc.boxes[id]?.hand?.currency === cur);
  if (!alt) return g;
  return { ...g, head: alt, boxes: [alt, ...g.boxes.filter((id) => id !== alt)], ...(g.aimBox ? { aimBox: alt } : {}) };
}

/** 寄る箱 (照らす箱)。止まる ↩ (stopAt) の ↩ の箱が重ねた後ろで描かれていなければ、止まる手の箱へ */
// (S-201g ⑧、スイッチ annulBack) 止まる ↩ は「ここを直す」の箱 (品質の無い品が入る ↩ の箱) へ寄る (止まる箱へ寄ると、深い段の直す箱が画面の外 = d-c89742ab5f の 2 枚目)
export const goOf = (g: ConfirmGroup, drawn: (id: string) => boolean): string => (g.stopAt && g.branch && flag("annulBack" as Flag) ? g.branch : g.stopAt && !drawn(g.head) ? g.stopAt : g.head);

/** 要確認 1 つの言葉。drawn = 木に描かれている箱か (描かれていない戻り先は「重ねた後ろの箱」と書き添える) */
export function confirmWords(doc: TreeDoc, g: ConfirmGroup, aimShort: (a: NonNullable<TreeDoc["boxes"][string]["aim"]>) => string, drawn: (id: string) => boolean = () => true): ConfirmWords {
  const w = confirmWordsOf(doc, g, aimShort, drawn);
  return { ...w, tail: w.tail || tr(" から先が完成に進まない", ": nothing after it reaches done") };
}
function confirmWordsOf(doc: TreeDoc, g: ConfirmGroup, aimShort: (a: NonNullable<TreeDoc["boxes"][string]["aim"]>) => string, drawn: (id: string) => boolean): Omit<ConfirmWords, "tail"> & { tail?: string } {
  const box = (id: string) => doc.boxes[id];
  const head = box(g.head), step = stepOf(doc, g.head);
  const hand = head?.hand ? handLabel(head.hand) : tr("箱", "box");
  const at = (id: string): string => tr(`${stepOf(doc, id)} 段目「${titleOf(doc, id, aimShort)}」`, `step ${stepOf(doc, id)} "${titleOf(doc, id, aimShort)}"`)
    + (drawn(id) ? "" : tr(" (重ねた後ろの箱)", " (the box stacked behind)"));
  // 止まる ↩ (S-60f、11-28 オーナー「止まる枝があるなら要確認」): 品質を使い切った品が ↩ で戻り、下の触媒のお告げで止まる。見出しは止まる手
  if (g.stopAt) {
    const stop = box(g.stopAt), to = backOf(doc, g.head)[0], cat = nameOfKey(CATALYSING, null);
    const stopHand = stop?.hand ? handLabel(stop.hand) : tr("箱", "box");
    // (スイッチ lapTwo) まとめたカード: ↩ の箱は「ほか n か所」、↩ の先は 2 周目の始まり
    if (flag("lapTwo" as Flag)) {
      const more = (g.backs?.length ?? 1) - 1, tos = [...new Set((g.backs ?? [g.head]).flatMap((h) => backOf(doc, h)))];
      const toW = tos[0] ? at(tos[0]) + (tos.length > 1 ? tr(` ほか ${tos.length - 1} 箱`, ` and ${tos.length - 1} more`) : "") : "";
      return {
        step: stepOf(doc, g.stopAt), hand: stopHand, tail: tr(" で止まる人がいる (↩ で戻った人)", ": runs that came back (↩) stop here"),
        path: [
          tr(`① 前の${cat}で品質を使った品が ${at(g.head)}${more ? ` ほか ${more} か所` : ""} に入る`, `① An item whose quality was used by the earlier ${cat} lands in ${at(g.head)}${more ? ` and ${more} more` : ""}`),
          toW ? tr(`② ↩ ${toW} へ戻る (品質は 0 のまま)`, `② ↩ Back to ${toW} (quality still 0)`) : tr("② ↩ で戻る (品質は 0 のまま)", "② ↩ Back (quality still 0)"),
          tr(`③ ${at(g.stopAt)} の ${stopHand} が品質が無くて打てず、そこで止まる`, `③ ${stopHand} at ${at(g.stopAt)} needs quality, so the run stops there`),
        ],
        why: tr(`初めて来た人は品質があるので通れるが、↩ で戻った人は品質が無く、${cat}が打てない`, `Runs arriving the first time have quality and pass, but runs that come back (↩) have none, so ${cat} can't be used`),
        fix: "",
      };
    }
    return {
      step: stepOf(doc, g.stopAt), hand: stopHand, tail: tr(" で止まる人がいる (↩ で戻った 2 周目)", ": runs that came back (↩) stop here"),
      path: [
        tr(`① 前の${cat}で品質を使った品が ${at(g.head)} に入る`, `① An item whose quality was used by the earlier ${cat} lands in ${at(g.head)}`),
        to ? tr(`② ↩ ${at(to)} へ戻る (品質は 0 のまま)`, `② ↩ Back to ${at(to)} (quality still 0)`) : tr("② ↩ で戻る (品質は 0 のまま)", "② ↩ Back (quality still 0)"),
        tr(`③ ${at(g.stopAt)} の ${stopHand} が品質が無くて打てず、そこで止まる`, `③ ${stopHand} at ${at(g.stopAt)} needs quality, so the run stops there`),
      ],
      why: tr(`1 周目は品質があるので通れるが、↩ で戻った 2 周目の人は品質が無く、${cat}が打てない`, `The first lap has quality and passes, but runs that come back (↩) have none, so ${cat} can't be used`),
      fix: "", // 直し方は出さない (オーナー 11-28「2週目って事は大多数最後の消去の所の戻り方間違ってるから手前にカタリスト置くアドバイスは違う。理由だけでおｋ」)
    };
  }
  // (スイッチ stopConfirm) 最終チェックで分かる止まり 1 つ (戻り先の手が打てない・ルーンの刺し忘れ・中身の違う形が着く)。文は知らせの文 (理由と直し方を分ける)
  if (g.kind) {
    const [why, fix] = g.why.split(/。(?=直し方|Fix)/);
    const tail = g.kind === "frameMix" ? tr(" に中身の違う形の人が着く", ": runs of different shapes arrive here")
      : g.kind === "runeMiss" ? tr(" で止まる人がいる (ルーンの刺し忘れ)", ": runs stop here (a missing rune)")
      : tr(" で止まる人がいる (↩ の先の手が打てない)", ": runs stop here (the craft after ↩ can't be used)");
    return {
      step, hand: head?.hand ? hand : titleOf(doc, g.head, aimShort), tail,
      path: [tr(`① スタートから ${at(g.head)} まで来る`, `① Runs reach ${at(g.head)} from the start`), tr(`② ${why ?? g.why}`, `② ${why ?? g.why}`)],
      why: why ?? g.why, fix: fix ?? "",
    };
  }
  // ↩ の行き先 (輪の中の箱から出る物。狙い無しのカオスは打った後の結果の箱から)
  const backs = (ids: readonly string[]): Array<{ from: string; to: string }> => ids.flatMap((id) => backOf(doc, id).map((to) => ({ from: id, to })));
  if (g.aimBox) {
    const outs = box(g.aimBox)?.outs ?? [];
    const b = backs(outs)[0];
    const into = outs[0] ? titleOf(doc, outs[0], aimShort) : tr("打った後", "after use");
    return {
      step, hand,
      path: [
        tr(`① ${at(g.aimBox)} の品に ${hand} を打つ`, `① Use ${hand} on ${at(g.aimBox)}`),
        tr(`② 何が付いても「${into}」の 1 箱に入る (当たりの箱が無い)`, `② Whatever rolls, it lands in the one "${into}" box (no hit box)`),
        b ? (b.to === g.aimBox ? tr(`③ ↩ ① の同じ箱へ戻り、また ${hand} を打つ`, `③ ↩ Back to the same box in ①, use ${hand} again`) : tr(`③ ↩ ${at(b.to)} へ戻る`, `③ ↩ Back to ${at(b.to)}`)) : tr("③ その先に完成の箱が無い", "③ No done box after that"),
      ],
      why: tr(`狙う MOD に ☑ が無いので、何回打っても当たりにならず、この輪から出られない`, `No target mod is ticked, so no roll ever counts as a hit and runs never leave this loop`),
      fix: tr(`直し方: 手を開いて狙う MOD に ☑ を付ける (当たりの箱ができ、完成へ進める)`, `Fix: open the craft and tick a target mod (a hit box appears and runs can reach done)`),
    };
  }
  const bs = backs(g.boxes);
  const hands = g.boxes.filter((id) => box(id)?.hand);
  if (bs.length) {
    const top = bs.slice().sort((a, z) => stepOf(doc, a.to) - stepOf(doc, z.to))[0]!;
    const walk = hands.map((id) => tr(`${stepOf(doc, id)} 段目 ${handLabel(box(id)!.hand!)}`, `step ${stepOf(doc, id)} ${handLabel(box(id)!.hand!)}`));
    return {
      step, hand,
      path: [
        tr(`① ${walk.join(" → ")} を打つ`, `① Use ${walk.join(" → ")}`),
        tr(`② 外れると ${at(top.from)} に入る`, `② A miss lands in ${at(top.from)}`),
        tr(`③ ↩ ${at(top.to)} へ戻り、また同じ手を打つ`, `③ ↩ Back to ${at(top.to)} and the same craft again`),
      ],
      why: hands.length > 1
        ? tr(`この ${hands.length} つの手の結果に完成へ進む箱が無く、戻っては同じ手を打つだけで輪から出られない`, `None of these ${hands.length} crafts has a result that leads to done, so runs keep returning and never leave the loop`)
        : tr(`この手の結果に完成へ進む箱が無く、戻っては同じ手を打つだけで輪から出られない`, `No result of this craft leads to done, so runs keep returning and never leave the loop`),
      fix: tr(`直し方: 輪の中の結果のどれかを完成にするか、完成へ進む手を置く`, `Fix: mark one of the results in the loop done, or add a craft that leads to done`),
    };
  }
  const ends = g.boxes.filter((id) => !box(id)?.hand && !box(id)?.split && !backOf(doc, id).length);
  return {
    step, hand,
    path: [
      tr(`① ${at(g.head)} から ${hand} を打つ`, `① Use ${hand} from ${at(g.head)}`),
      tr(`② 行き先は ${ends.slice(0, 2).map(at).join("・") || tr("失敗の箱", "a fail box")} で終わる`, `② Paths end at ${ends.slice(0, 2).map(at).join(", ") || "a fail box"}`),
    ],
    why: tr(`この先の箱は失敗か決めていない箱で終わり、完成の箱へ着く道が無い`, `Every path from here ends in a fail or undecided box; none reaches done`),
    fix: tr(`直し方: 終わりの箱を完成にするか、完成へ進む手を置く`, `Fix: mark an end box done, or add a craft that leads to done`),
  };
}
