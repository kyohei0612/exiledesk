/**
 * tree-place-wide.ts — 木の横幅を詰める並べ方 (案 6、S-142j、スイッチ treeWideFit)。
 * 11-13 オーナー「このツリーの空きぐらいスッカスカやん」「どっちかっていうと横の幅かな」「わざわざ下に合わせなくても」「えだは最低1縦ライン枠分空ける」
 * 「段は左端固定が良いな理想」「案３が近いかな」「左端設定結構好きなんだけど理想形を左に置く形」「一旦その案で行ってみるか」。
 *  - 箱は上の段から 1 段ずつ置き、上の段は下の段を理由に動かさない (下に手を足しても上の箱は動かない)
 *  - 子は親の真下から右へ (S-142h のまま)。子が 2 つ以上の箱の右だけ 1 列 (箱 1 つ + 72 × 2) 空ける (その列に下の子が入る)
 *  - 子が別の親の箱の真下に来る・同じ段の前の箱とぶつかる時は、下の子の方を右へずらす
 *  - ↩ で戻るだけの箱が 2 つ以上ある組は段の中で縦に積む (tree-row-tops の stackEnds、置くのは tree-place)
 *  - 兄弟の順は 完成への枝を左端、ほかは結果の順 (S-142d、成功が左)。未設定を寄せない・続く枝を先にしない (S-142e の 2 つは使わない)
 */
import { BOX_W, type TreeDoc } from "./tree-model";
import type { RowLayout } from "./tree-row-tops";
import { flag, type Flag } from "../../../web/release-flags";

type Row = [number, number];

/** 箱の x (始まりの箱は今の x)。kidsOf は並べ順の決まった描く子 (縦に積んだ 2 つ目からは除いた物) */
export function wideX(d: TreeDoc, L: RowLayout, kidsOf: (id: string) => string[], chipW: ((id: string) => number | undefined) | undefined, gaps: { leaf: number; deep: number; reserve?: boolean }, stackHead: (id: string) => boolean = () => false, linkDown: ReadonlySet<string> = new Set(), lane: ReadonlySet<string> | null = null, linkTo: ReadonlyMap<string, string[]> | null = null): Map<string, number> {
  const x = new Map<string, number>([["start", d.boxes.start!.x]]);
  const seen = new Set<string>(["start"]), kids = new Map<string, string[]>(), up = new Map<string, string>();
  const walk = (id: string): void => { const ks = kidsOf(id).filter((k) => !seen.has(k)); for (const k of ks) { seen.add(k); up.set(k, id); } kids.set(id, ks); ks.forEach(walk); };
  walk("start");
  /** 箱と、下に子があればその手の札の横の幅 (箱の左の端から) */
  const ext = (id: string): Row => { const w = kids.get(id)!.length ? chipW?.(id) ?? 0 : 0; return [Math.min(0, BOX_W / 2 - w / 2), Math.max(BOX_W, BOX_W / 2 + w / 2)]; };
  const byRow: string[][] = [];
  for (const id of seen) { const r = L.rows.get(id); if (r != null) (byRow[r] ??= []).push(id); }
  /** 下に子がある、または縦に積んだ列の頭 (列の左の脇を下の箱への線が通る) */
  // 同じ枠へ直に線の親は線が下の段まで下りる (hitsSide)。↩ の畳みだけの親は描く子が無い = 線が下りない
  const deep = (id: string): boolean => kids.get(id)!.length > 0 || stackHead(id) || linkDown.has(id);
  /** 兄弟の間: 子が 2 つ以上の兄弟の右は 1 列分空ける / どちらかが deep 72 / どちらも箱 1 つ 24 */
  // (S-142j ③、スイッチ hitsSide) 1 列の取り置きはしない = 孫は下の段で右へずらすだけ (下の段は上の段に縦で重なって良い。11-14 オーナー「縦で重なる分は良しとしてるはずだが」)
  const sibGap = (a: string, b: string): number => (gaps.reserve !== false && kids.get(a)!.length >= 2 ? gaps.deep * 2 + BOX_W : deep(a) || deep(b) ? gaps.deep : gaps.leaf);
  // (S-142p、スイッチ laneBuild、開発版だけ・案) 理想手のレーン = スタートから描く親も理想手だけでたどれる箱。
  // 先にレーンだけを今の並べで置き、その後に残り (外れ・未設定など) を段ごとにその段のレーンの一番右の右から置く (未設定の置き場 ア)
  const inLane = new Set<string>();
  if (lane) { const lw = (id: string): void => { inLane.add(id); for (const k of kids.get(id)!) if (lane.has(k)) lw(k); }; lw("start"); }
  const placeRow = (r: number, take: (id: string) => boolean, floor: number): void => {
    const above = (byRow[r - 1] ?? []).filter((id) => x.has(id));
    const ps = [...new Set((byRow[r] ?? []).filter(take).map((id) => up.get(id)!))].filter((p) => x.has(p)).sort((a, z) => x.get(a)! - x.get(z)!);
    let edge = -Infinity, prev: string | null = null;
    // 本物の箱を親の真下から左詰め (11-14 オーナー「上の段より左側にいかない事ね親の話で」= 子は親の箱より左にしない)
    for (const p of ps) {
      const ks = kids.get(p)!.filter((c) => L.rows.get(c) === r && take(c));
      ks.forEach((k, i) => {
        const e = ext(k), sib = i ? ks[i - 1]! : null;
        // 置ける一番左: 親の真下 (1 つ目) / 前の兄弟の右 / 同じ段の前の箱の右
        let kx = sib ? x.get(sib)! + BOX_W + sibGap(sib, k) : Math.max(x.get(p)!, floor);
        if (prev) kx = Math.max(kx, edge + (deep(prev) || deep(k) ? gaps.deep : gaps.leaf) - e[0]);
        // 別の親の箱の真下なら、その箱の右へずらす (上は動かさない)。
        // (スイッチ kidsUnderOwn、開発版だけ) 別の親の真下でもずらさない = ぶつかるのは同じ段の前の箱とだけ (11-14 オーナー「何その親の下は置かないみたいなルール撤廃でしょ」)
        for (let moved = !flag("kidsUnderOwn"); moved; ) {
          moved = false;
          for (const a of above) {
            if (a === p) continue;
            const ax = x.get(a)!;
            if (kx < ax + BOX_W + gaps.leaf && kx + BOX_W + gaps.leaf > ax) { kx = ax + BOX_W + gaps.leaf; moved = true; }
          }
        }
        // (S-142p) 上の段のほかの親の手の札から下りる縦の線が、この箱に被るなら右へ 1 レーンずつずらす (上は動かさない)。
        // 11-21 オーナー「縦のラインは下が被れば右側に1レーンずらすはどうかね」
        for (let moved = !!lane; moved; ) {
          moved = false;
          for (const a of above) {
            // 見える縦の線 = 下に描く子がある親・縦に積んだ列の頭だけ (同じ枠への緑の線は linkChipHover で札に乗せた時だけ描くので数えない)。
            // その線の行き先がこの箱なら被りではない (理想手だけの絵で、まん中・右のレーンの手がそのまま下の箱へ行く所)
            if (a === p || !(kids.get(a)!.length > 0 || stackHead(a) || (!flag("linkChipHover") && linkDown.has(a))) || linkTo?.get(a)?.includes(k)) continue;
            // (S-142p ⑦、スイッチ laneStemThru、開発版だけ・案) 子が全部この段の親の線は、この段の上の横の帯で曲がって箱を通らない (組む途中の 9 段目の空き、オーナーの絵 2)。
            // この段より下の段へ通り抜ける線 (畳みで段を跨ぐ子) だけを被りに数える
            if (flag("laneStemThru" as Flag) && kids.get(a)!.length > 0 && !stackHead(a) && !(!flag("linkChipHover") && linkDown.has(a)) &&!kids.get(a)!.some((c) => (L.rows.get(c) ?? r) > r)) continue;
            const cx = x.get(a)! + BOX_W / 2;
            if (cx > kx - gaps.leaf && cx < kx + BOX_W + gaps.leaf) { kx += BOX_W + gaps.deep; moved = true; }
          }
        }
        x.set(k, kx);
        edge = kx + e[1]; prev = k;
      });
    }
  };
  if (!lane) { for (let r = 1; r < byRow.length; r++) placeRow(r, () => true, -Infinity); return x; }
  // (S-142v、スイッチ laneStraight、開発版だけ・案) レーンは枝ごとの幅 (下の段まで) で兄弟の枝を右へ置き、どの理想手も 1 つ目の子が親の真下に続く
  if (flag("laneStraight" as Flag)) straightLane(x, kids, inLane, L.rows, ext, gaps.deep);
  else for (let r = 1; r < byRow.length; r++) placeRow(r, (id) => inLane.has(id), -Infinity);
  // (S-142p ⑨ 案、スイッチ junkOneCol、開発版だけ) 外れ・未設定の起点は木全体の理想手の一番右の縦の列のすぐ右 (どの段でも同じ列から)。
  // 11-21 オーナー「縦レーン左から4列目ってはなしじゃないのそもそもこれ　未設定だからって理由で」「未設定は理想手の1レーン右側の縦にくるはず」
  const oneCol = flag("junkOneCol" as Flag);
  let laneRight = -Infinity;
  if (oneCol) for (const id of inLane) if (x.has(id)) laneRight = Math.max(laneRight, x.get(id)! + ext(id)[1]);
  const beside = !oneCol && flag("junkBesideLane" as Flag);
  if (beside) besideLane(x, byRow, up, inLane, ext, gaps.deep);
  // 残りは段ごとに、その段のレーンの一番右の箱の右から左詰め (11-21 オーナー「段ごとに詰めておｋ未設定に関しては。どうせ最終チェックおしたら並ばせるし」)
  for (let r = 1; r < byRow.length; r++) {
    let right = oneCol ? laneRight : -Infinity;
    for (const id of byRow[r] ?? []) if (inLane.has(id) && x.has(id)) right = Math.max(right, x.get(id)! + ext(id)[1]);
    // (案 (ア)) 隣に置いた箱は動かさない。レーンを辿れない箱だけ今どおり右へ
    if (beside) for (const id of byRow[r] ?? []) if (x.has(id)) right = Math.max(right, x.get(id)! + ext(id)[1]);
    placeRow(r, (id) => !inLane.has(id) && !(beside && x.has(id)), right + gaps.deep);
  }
  return x;
}

/**
 * (S-142v、スイッチ laneStraight、開発版だけ・案) 理想手のレーンをまっすぐに。11-21 オーナー「下の段に被ったら横にずれる上ごとルールなら理想手は基本的にまっすぐなはずだが」。
 * 段ごとに詰める並べ (placeRow) は上の段が下の段の広がりを知らないので、分かれ目の左の枝の 2 本目が下の段で右の枝の真下に入り、右の枝の続きが押されて曲がる (r3 の 11 段目)。
 * かわりに枝 (レーンの箱とその下のレーンの箱) ごとに段ごとの左右の端を持ち、1 つ目の子は親の真下、2 つ目からは前の兄弟の枝のどの段とも被らない一番左に置く (= 被った側を上ごと右へ)
 */
function straightLane(x: Map<string, number>, kids: ReadonlyMap<string, string[]>, inLane: ReadonlySet<string>, rows: ReadonlyMap<string, number>, ext: (id: string) => Row, gap: number): void {
  /** 枝の段ごとの [左, 右] (枝の頭の x を 0 とする) と、枝の中の箱の x (同じく 0 から) */
  type Br = { edge: Map<number, Row>; xs: Map<string, number> };
  const merge = (to: Br, b: Br, o: number): void => {
    for (const [r, [l, h]] of b.edge) { const e = to.edge.get(r); to.edge.set(r, e ? [Math.min(e[0], l + o), Math.max(e[1], h + o)] : [l + o, h + o]); }
    for (const [id, v] of b.xs) to.xs.set(id, v + o);
  };
  const branch = (id: string): Br => {
    const me: Br = { edge: new Map(), xs: new Map([[id, 0]]) };
    const r = rows.get(id);
    if (r != null) me.edge.set(r, ext(id));
    const ks = kids.get(id)!.filter((k) => inLane.has(k));
    let acc: Br | null = null, last = 0;
    ks.forEach((k, i) => {
      const b = branch(k);
      let o = 0;
      if (i > 0) {
        o = last + BOX_W + gap;
        for (const [rr, [l]] of b.edge) { const e = acc!.edge.get(rr); if (e) o = Math.max(o, e[1] + gap - l); }
      }
      if (!acc) acc = { edge: new Map(), xs: new Map() };
      merge(acc, b, o); last = o;
    });
    if (acc) merge(me, acc, 0);
    return me;
  };
  const s = x.get("start")!;
  for (const [id, v] of branch("start").xs) x.set(id, s + v);
}

/**
 * (S-142p ⑧ 案 (ア)、スイッチ junkBesideLane、開発版だけ) レーンの外の箱 (外れ・未設定とその下) を、レーンの右の端の後ろでなく、
 * 自分のレーン (一番近い上のレーンの箱の列) のすぐ右に段ごとに左から並べる。足りない分だけ右のレーンを全部の段で同じだけ右へ広げる
 * (レーンの箱の列は段を跨いでそろったまま)。外れへの横の線はレーン 1 本分の短さになる
 */
function besideLane(x: Map<string, number>, byRow: string[][], up: ReadonlyMap<string, string>, inLane: ReadonlySet<string>, ext: (id: string) => Row, gap: number): void {
  const laneXs = [...new Set([...inLane].filter((id) => x.has(id)).map((id) => x.get(id)!))].sort((a, z) => a - z);
  const colOf = (lx: number): number => laneXs.indexOf(lx);
  const anchor = (id: string): string | null => { let p = up.get(id); while (p && !inLane.has(p)) p = up.get(p); return p ?? null; };
  /** 列ごとのレーンの箱の右の端 (列の左から、手の札の幅込み) */
  const laneRight = laneXs.map(() => BOX_W);
  for (const id of inLane) if (x.has(id)) { const c = colOf(x.get(id)!); laneRight[c] = Math.max(laneRight[c]!, ext(id)[1]); }
  /** 段・列ごとの外の箱 (木の並びのまま) */
  const groups: Array<Map<number, string[]>> = byRow.map((ids) => {
    const m = new Map<number, string[]>();
    for (const id of ids ?? []) { if (inLane.has(id) || id === "start") continue; const a = anchor(id); if (!a || !x.has(a)) continue; const c = colOf(x.get(a)!); m.set(c, [...(m.get(c) ?? []), id]); }
    return m;
  });
  const widthOf = (ids: string[]): number => ids.reduce((w, id) => { const e = ext(id); return w + (e[1] - e[0]) + gap; }, 0);
  const need = laneXs.map((_, c) => Math.max(0, ...groups.map((m) => (m.get(c)?.length ? laneRight[c]! + gap + widthOf(m.get(c)!) : 0))));
  const shift: number[] = [];
  for (let c = 0, add = 0; c < laneXs.length; c++) { shift[c] = add; const room = c + 1 < laneXs.length ? laneXs[c + 1]! - laneXs[c]! : Infinity; add += Math.max(0, need[c]! - room); }
  for (const id of inLane) if (x.has(id)) x.set(id, x.get(id)! + shift[colOf(x.get(id)!)]!);
  for (const m of groups) for (const [c, ids] of m) {
    let kx = laneXs[c]! + shift[c]! + laneRight[c]! + gap;
    for (const id of ids) { const e = ext(id); x.set(id, kx - e[0]); kx += e[1] - e[0] + gap; }
  }
}

/**
 * 兄弟の順: 完成の箱を下に持つ枝を左端、ほかは渡された順 (結果の順) のまま。
 * 左へ寄せる決まりは S-22g の凍らせた道 (スイッチ pathLeftCol) 1 つ (buildHitsFirst の当たりの道を左端にするのは 11-16 にやめた、整理の決め)
 */
export function wideOrder(d: TreeDoc, front: ReadonlySet<string> | null = null): (kids: string[]) => string[] {
  const memo = new Map<string, boolean>();
  const hasDone = (id: string): boolean => {
    let v = memo.get(id);
    if (v === undefined) { memo.set(id, false); v = d.boxes[id]?.done === "main" || (d.boxes[id]?.outs ?? []).some((o) => !!d.boxes[o] && hasDone(o)); memo.set(id, v); }
    return v;
  };
  const first = hasDone;
  // (S-22g、スイッチ pathLeftCol) 完成・最終チェックの並べ直しで凍らせた道 1 本をどの段でも左端に (道が左の列を縦に下りる)。その次に今までの順
  if (front) return (kids) => { const a = kids.filter((k) => front.has(k)), b = kids.filter((k) => !front.has(k)); return [...a, ...b.filter(first), ...b.filter((k) => !first(k))]; };
  return (kids) => [...kids.filter(first), ...kids.filter((k) => !first(k))];
}
