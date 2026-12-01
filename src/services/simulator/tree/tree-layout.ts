/**
 * tree-layout.ts — ツリーの整列 (tidy) と段の札の高さ (bandsOf)。tree-model.ts から分けた (2026-10-24、500 行の決まり。中身は前のまま)
 */
import { aimKey, bothOf, BOX_W, GAP_Y, type TreeBox, type TreeDoc } from "./tree-model";
import { centerMerged, noteLaid, rowTops, settleRows } from "./tree-row-tops";

/** 兄弟の並び = 狙いどおりが左 (S-142d、11-08 オーナー「狙い通りは基本左」): 当たり・打った後 → 外れが消えた (残したい MOD が残った) → 狙いが消えた → 外れ → 塞がった (S-33e) */
export const OUT_ORDER: Record<TreeBox["out"], number> = { start: 0, hit: 0, any: 0, pass: 0, branch: 0, junkGone: 1, lost: 2, junk: 3, blocked: 4 };
/** 兄弟の中の順 (OUT_ORDER)。「エッセンスと同じ MOD (同格以上)」(鍵 hi = tree-outcome の SAME_HI) はエッセンスの当たりと同じ扱いで進むので、狙いどおり (当たり・打った後) のすぐ右隣 (記録の紙の S-33e ⑥、11-08 夜オーナー「打った後の理想形は必ず左ね、そのっ隣に置けって話一緒に進行する奴は」) */
export const outRank = (b: Pick<TreeBox, "out" | "junkKey">): number => (b.out === "blocked" && b.junkKey === "hi" ? 0.5 : OUT_ORDER[b.out] + lvRank(b.junkKey) + hitRank(b));
/**
 * 当たりの箱どうしは、この手で付いた狙いの多い順に左から (S-142d、11-10 オーナー「ほんで完成品はいつも一番左端ルールは？偉大」)。
 * 「2 つとも付いた」の箱 (鍵 a:、S-22d) は付いた組の数、ほかの当たりは 1。数が同じなら今の順のまま
 */
const hitRank = (b: Pick<TreeBox, "out" | "junkKey">): number => (b.out === "hit" ? -0.001 * Math.max(1, bothOf(b.junkKey).length) : 0);
/** 削減の手前の枠 (S-65c、鍵 l:) は同じ種類の中で 低い → 同じ → 高い の順 (外れが消える方が左 = 狙いどおりが左) */
const lvRank = (k: string | undefined): number => { const c = k?.split(";").find((x) => x.startsWith("l:")); return c === "l:lo" ? 0.01 : c === "l:eq" ? 0.02 : c === "l:hi" ? 0.03 : 0; };
/** 整列の兄弟の間 (横の＋が 14px はみ出す分 + 戻りの線の縦の通り道 4 本分、オーナー 10-22「整列で箱の間に通り道の分のすき間」) */
const TIDY_GAP = 64;
/** 親から 2 行以上下の子へ降りる縦の線の、輪郭に入れる幅 (箱の真ん中から左右) */
const STEM = 20;
/**
 * 箱の行 = 始まりからの深さ (結果の箱はいつも親のすぐ下の行。10-27 夜オーナー: 当たりを揃った狙いの数の段へ下げると、王者の当たりなどが親から離れた。
 * 前の「当たりは揃った狙いの数の段」の形は R5 で消した、10-31)
 */
function rowsOf(kids: (id: string) => string[]): Map<string, number> {
  const rows = new Map<string, number>();
  const down = (id: string, r: number): void => { rows.set(id, r); for (const k of kids(id)) down(k, r + 1); };
  down("start", 0);
  return rows;
}
/**
 * 整列 (2026-10-22 オーナー「ごちゃっとなってるのを整列。2 段目を合わせる、矢印が重ならない」):
 * 行 (rowsOf: 始まりからの深さ) ごとに横一列、兄弟は親の下に OUT_ORDER の順。行ごとの輪郭で寄せるので箱は重ならない。
 * 始まりの箱は x = 0 のまま。線は直角の木の線、戻りの矢印は既定では引かない (画面の側、SimTreePage の edges・backLine。10-22 整列の定義)。
 * chipW = 箱の下の手の札の幅 (ツリーの座標、名前を切らない幅。画面で測って渡す)。札も行の輪郭に入れて、同じ高さに並ぶ札どうしも TIDY_GAP 空ける
 * (10-25 オーナー「ここが詰まるな」= ルーンの合金と無限のパーフェクトエッセンスの札が並んで名前が切れた。前は箱だけで寄せていた)
 */
export function tidy(d: TreeDoc, chipW?: (id: string) => number | undefined, heightOf?: (id: string) => number): void {
  const kids = (id: string): string[] => {
    const b = d.boxes[id]!;
    b.outs = b.outs.map((o, i) => ({ o, i })).sort((a, z) => outRank(d.boxes[a.o]!) - outRank(d.boxes[z.o]!) || a.i - z.i).map((x) => x.o);
    // 描かない箱 (ヒネコラのハズレの先頭へまとめた兄弟、tree-merge-open の mergedAway と同じ判定) は場所を取らない
    const dep = (x: string): number => { let n = 0; for (let q = d.boxes[x]; q?.parent; q = d.boxes[q.parent]) n++; return n; };
    return b.outs.filter((o) => { const c = d.boxes[o]!; return !(c.merged && c.autoBack && !c.hand && c.back && d.boxes[c.back] && dep(o) === dep(c.back) && d.boxes[c.back]!.seen); });
  };
  const row = rowsOf(kids);
  /**
   * 部分木の輪郭 (行ごとの左端・右端、部分木の頭の箱の x からの差)。兄弟は左から、同じ行で TIDY_GAP 空く所まで寄せる
   * (部分木の幅ごと足すと、深い枝の横の浅い枝の下が空いたまま木が広がった。10-22 見本で全体表示が 25%)。
   * 親から 2 行以上下の子は、間の行に縦の線の幅 (STEM) も入れる (線が隣の箱を通らない)
   */
  type Contour = Map<number, [number, number]>;
  const put = (c: Contour, r: number, l: number, rr: number): void => { const v = c.get(r); c.set(r, v ? [Math.min(v[0], l), Math.max(v[1], rr)] : [l, rr]); };
  const rel = new Map<string, number>();
  const layout = (id: string): Contour => {
    const ks = kids(id), me = row.get(id)!;
    const acc: Contour = new Map();
    const offs: number[] = [];
    // 兄弟の組の一番深い行まで、子の無い行にも箱の幅の列を取る = 箱の真下に別の親の子 (隣の兄弟の子孫) が入らない
    // (10-27 オーナー「ツリーとして下の枠に被るんだったら、下を基準に、上の狙いが付いた時の枠を横にずらしてあげてくれ」: 当たりの箱の真下に、隣の「狙いが消えた」の子が来ていた)
    const subs = ks.map((k) => { const c = layout(k); for (let r = me + 1; r < row.get(k)!; r++) put(c, r, BOX_W / 2 - STEM, BOX_W / 2 + STEM); return c; });
    const deepest = Math.max(me, ...subs.flatMap((c) => [...c.keys()]));
    // 子の無い行は、すぐ上の行の輪郭をそのまま下へ伸ばす (孫の段で開いた所にも別の枝が入らない)
    // 伸ばすのは、子の無い当たりの箱 (次の手を＋で足す所) と子のある部分木だけ。子の無い外れ・打った後などは伸ばさない
    // (外れの箱が一番下の段まで 1 列ずつ場所を取り、深い部分木の横で兄弟が大きく離れた。10-27 夜オーナー、カマサのティアラ。スイッチ tidyTight)
    subs.forEach((c, i) => {
      const k = d.boxes[ks[i]!]!;
      if (!k.outs.length && k.out !== "hit") return;
      for (let r = row.get(ks[i]!)! + 1; r <= deepest; r++) if (!c.has(r)) { const up = c.get(r - 1) ?? [0, BOX_W]; put(c, r, up[0], up[1]); }
    });
    for (const c of subs) {
      let off = 0;
      if (offs.length) {
        off = -Infinity;
        for (const [r, [l]] of c) { const a = acc.get(r); if (a) off = Math.max(off, a[1] + TIDY_GAP - l); }
        if (off === -Infinity) off = 0;
      }
      offs.push(off);
      for (const [r, [l, rr]] of c) put(acc, r, l + off, rr + off);
    }
    // 親の軸 = 真ん中の子 (偶数は真ん中の 2 つの中点)。子が 1 つなら親・札・子が 1 本の縦の線、3 つなら真ん中の子へまっすぐ (オーナー 10-22「整列でずれるな」。
    // 前は一番左と一番右の子の真ん中で、幅の違う兄弟だと真ん中の子が 163px までずれた)。端までの長さが左右で違えば、短い側の兄弟を組ごと外へ押して左右対称に (外へ押すだけなので重ならない、行はそのまま)
    const n = ks.length, half = Math.floor(n / 2);
    const px = !n ? 0 : n % 2 ? offs[half]! : (offs[half - 1]! + offs[half]!) / 2;
    // 左右の長さを揃える押し出しはしない (片側に深い部分木があると、短い側の兄弟が大きく離れた。10-27 夜オーナー。親の線は真ん中の子へまっすぐのまま)
    ks.forEach((k, i) => rel.set(k, offs[i]! - px));
    const out: Contour = new Map([[me, [0, BOX_W]]]);
    // 手の札 (箱の下の真ん中、行の間 = me + 0.5)
    const w = ks.length ? chipW?.(id) : undefined;
    if (w) put(out, me + 0.5, BOX_W / 2 - w / 2, BOX_W / 2 + w / 2);
    for (const [r, [l, rr]] of acc) put(out, r, l - px, rr - px);
    return out;
  };
  // 行の高さを箱の本当の高さで詰める (tree-row-tops)
  const tops = heightOf ? rowTops(row, heightOf) : null;
  const place = (id: string, x: number): void => {
    const b = d.boxes[id]!;
    b.x = Math.round(x);
    b.y = tops ? tops[row.get(id)!]! : row.get(id)! * GAP_Y;
    for (const k of b.outs) if (rel.has(k)) place(k, x + rel.get(k)!);
  };
  layout("start");
  place("start", 0);
  // 始まりの箱も普通の木の並べ方のまま (子たちの真ん中の真上、線はまっすぐ)。前は整列の最後に木全体の横の真ん中へ置き直していて、
  // 片側へ伸びた木で骨が曲がった (10-26 夜オーナー「整列で骨が曲がってる」)。「スタートは真ん中の一番上」はカメラの寄せ (use-tree-flow の placeOf)
  const st = d.boxes.start!;
  // 始まりの箱は x = 0 に戻す (木ごとずらす)
  const dx = -st.x;
  if (tops) noteLaid(d.boxes.start!.y, tops);
  // 段を揃える・合流を真ん中へ、まで整列の中で済ませる (後から use-row-settle が揃え直すと木が 2 回変わり、重い作り直しが 2 回走った、10-28 夜)
  if (tops && heightOf) { settleRows(d, heightOf); centerMerged(d); }
  for (const b of Object.values(d.boxes)) b.x += dx;
}

/**
 * 段の目印 (10-22 オーナー「段ごとに 1 つ揃った / 2 つ揃った…」): 当たりの箱の揃った狙いの数 n → その段の y (箱の上の辺)。
 * 手で動かして同じ数の当たりの箱の高さが揃っていない段は出さない (整列の後だけ出る)。
 * 整列が親のすぐ下に置く形 (スイッチ tidyUnder) でも同じ: 同じ数の当たりが 1 つの行に揃う時だけ出るので、目印の文と箱の位置は食い違わない。
 * 0 (狙いをまだ選んでいない当たりの箱だけ) は出さない (白に変成を足すと「0 つ揃った」と出て迷わせた、10-23 モンキー 3 回目)
 */
export function bandsOf(d: TreeDoc): { n: number; y: number }[] {
  const ys = new Map<number, Set<number>>();
  for (const b of Object.values(d.boxes)) {
    if (b.out !== "hit") continue;
    const held = new Set<string>();
    for (let x: TreeBox | undefined = b; x; x = x.parent ? d.boxes[x.parent] : undefined) if (x.out === "hit" && x.aim) held.add(aimKey(x.aim));
    ys.set(held.size, (ys.get(held.size) ?? new Set()).add(b.y));
  }
  return [...ys].filter(([n, s]) => n > 0 && s.size === 1).map(([n, s]) => ({ n, y: [...s][0]! })).sort((a, z) => a.n - z.n);
}
