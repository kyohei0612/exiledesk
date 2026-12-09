/**
 * post-thumb.ts — 人の記事の自動のサムネ (docs/spec/post.md P-27、スイッチ postThumb)。
 * 記事の題から 1200×630 の比の SVG の文字列を作る。おまかせは暗い型 5 つ × 色 4 つを記事の id から決める (同じ記事はいつも同じ絵)。書いた人は 66 通り (暗い・明るい・白・無地) から選べる。
 * import を持たない (build-blog-pages.mjs が同じファイルを JS にして /blog/u-thumb.js に書き出し、ブログの一覧 u-list.js も同じ絵を描く)。
 * 題の字は全部逃がす。字の幅は目安 (全角 1・W・M 1.12・英大文字 0.82・数字 0.64・英小文字 0.58・細い字 0.34・空白 0.27 字) で折り返し、4 段の大きさから 3 行に収まる物を選ぶ。
 */

export type ThumbLang = "ja" | "en";
/** small = 札が 120px より小さい所 (クラフト台の右の列 88px): 題は 2 行まで・大きい字・下のタグと印は出さない */
export interface ThumbInput { id: string; title: string; tag?: string | null; lang?: ThumbLang; small?: boolean; pick?: string | null }

const W = 1200;
const H = 630;
/** 飾りのある型 (おまかせはこの 5 つから) */
export const THUMB_LAYOUTS = ["frame", "band", "ring", "pillar", "embers"] as const;
/** 型の名前: 飾りの 5 つと無地 (飾り・陰りの無い単色の地) */
export type ThumbLayout = (typeof THUMB_LAYOUTS)[number] | "plain";
/** 色: a = 飾りの色・b = 強い飾り (暗い地は字の色も)・d0 / d1 = 地の 2 色・t = 明るい地の字の色。tone = 選ぶ窓の組 */
export interface ThumbPalette { name: string; tone: "dark" | "light" | "white"; a: string; b: string; d0: string; d1: string; t?: string }
/** 暗い地の 4 色 (おまかせはこの 4 つから) */
export const THUMB_PALETTES: ThumbPalette[] = [
  { name: "gold", tone: "dark", a: "#c8a45a", b: "#f6e3ae", d0: "#0d0a06", d1: "#2b2011" },
  { name: "ember", tone: "dark", a: "#d9733f", b: "#ffd9b5", d0: "#0e0705", d1: "#33150c" },
  { name: "frost", tone: "dark", a: "#6aa8d6", b: "#dcefff", d0: "#05090e", d1: "#10243a" },
  { name: "amethyst", tone: "dark", a: "#a47ad8", b: "#ecdcff", d0: "#09060e", d1: "#261638" },
];
/** 明るい地 (水色・桃・若草・山吹) と白系 (白・生成り・薄灰)。字は濃い色 t (P-27、オーナー 12-09) */
const MORE_PALETTES: ThumbPalette[] = [
  { name: "sky", tone: "light", a: "#4a9fd4", b: "#1f6d9e", d0: "#eef8fe", d1: "#bfe2f6", t: "#0f2c40" },
  { name: "sakura", tone: "light", a: "#e07a98", b: "#b4436a", d0: "#fff2f6", d1: "#f9cbd9", t: "#45142a" },
  { name: "leaf", tone: "light", a: "#79b33f", b: "#467a1c", d0: "#f5fbec", d1: "#d3ebb0", t: "#1d3410" },
  { name: "yamabuki", tone: "light", a: "#e0a21b", b: "#9c6a05", d0: "#fffaea", d1: "#fbdc86", t: "#3b2904" },
  { name: "white", tone: "white", a: "#a7adb6", b: "#6b727c", d0: "#ffffff", d1: "#f1f3f6", t: "#1b1e23" },
  { name: "kinari", tone: "white", a: "#b9a27a", b: "#7d6540", d0: "#fcf9f1", d1: "#efe6d1", t: "#2c2417" },
  { name: "mist", tone: "white", a: "#8d949d", b: "#5a6069", d0: "#f4f5f7", d1: "#dde0e5", t: "#20242a" },
];
const ALL_PALETTES: ThumbPalette[] = [...THUMB_PALETTES, ...MORE_PALETTES];
const TAGS: Record<string, [string, string]> = { beginner: ["初心者向け", "Beginner"], advanced: ["上級者向け", "Advanced"], farming: ["稼ぎ紹介", "Farming"] };
const SIZES = [92, 78, 66, 56];
const MAX_LINES = 3;
const SMALL_SIZES = [150, 128, 112];
const SMALL_LINES = 2;

/** FNV-1a (記事の id → 32 bit) */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
/** 書いた人が選べる物の組 (P-27): 暗い 20・明るい 20・白 15 (飾りの 5 型 × 色)・無地 11 (無地 × 全部の色) */
/** 1 色ずつ 5 つの型 (選ぶ窓は 1 行 = 1 色) */
const combos = (tone: ThumbPalette["tone"]): string[] => ALL_PALETTES.filter((c) => c.tone === tone).flatMap((c) => THUMB_LAYOUTS.map((l) => `${l}-${c.name}`));
export const THUMB_GROUPS: Array<{ key: "dark" | "light" | "white" | "plain"; items: string[] }> = [
  { key: "dark", items: combos("dark") },
  { key: "light", items: combos("light") },
  { key: "white", items: combos("white") },
  { key: "plain", items: ALL_PALETTES.map((c) => `plain-${c.name}`) },
];
/** 書いた人が選べる名前 "<型>-<色>" の全部 (66 通り、記事の列 thumb。server/live も isThumbChoice をここから読む) */
export const THUMB_CHOICES: string[] = THUMB_GROUPS.flatMap((g) => g.items);
export const isThumbChoice = (v: unknown): v is string => typeof v === "string" && THUMB_CHOICES.includes(v);
/** 型と色。pick (書いた人が選んだ物) があればそれ、無ければ id から決める (おまかせ = 暗い 20 通り、同じ id はいつも同じ) */
export function thumbKind(id: string, pick?: string | null): { layout: ThumbLayout; palette: ThumbPalette } {
  if (isThumbChoice(pick)) {
    const [l, c] = pick.split("-");
    return { layout: l as ThumbLayout, palette: ALL_PALETTES.find((x) => x.name === c)! };
  }
  const h = hash(String(id || "x"));
  return { layout: THUMB_LAYOUTS[h % THUMB_LAYOUTS.length], palette: THUMB_PALETTES[(h >>> 8) % THUMB_PALETTES.length] };
}

/** 色 "#rrggbb" の明るさ (0〜1、目の感じ方の重み) */
function lum(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}
const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
/** 1 字の幅 (字の大きさ 1 に対して) */
function cw(ch: string): number {
  const c = ch.codePointAt(0) ?? 0;
  if (c === 0x20) return 0.27;
  if (c < 0x80) return /[WM@]/.test(ch) ? 1.12 : /[A-Z%&mw]/.test(ch) ? 0.82 : /[0-9#]/.test(ch) ? 0.64 : /[iljft.,:;'!|()-]/.test(ch) ? 0.34 : 0.58;
  if (c >= 0xff61 && c <= 0xff9f) return 0.5; // 半角カナ
  return 1;
}
const widthOf = (s: string): number => [...s].reduce((n, ch) => n + cw(ch), 0);
/** 行の頭に来てはいけない字 (閉じ括弧・句読点・小さい仮名・長音) */
const NO_HEAD = /^[、。，．・：；？！）」』】〕〉》ぁぃぅぇぉっゃゅょァィゥェォッャュョー…,.)!?:;]/;

/** 折り返し: 空白で区切れる語は語ごと、日本語は字ごと (行頭の禁則だけ見る) */
function wrap(text: string, max: number): string[] {
  const tokens: string[] = [];
  for (const m of text.match(/[\x21-\x7e]+|\s+|[^\x00-\x7f]/gu) ?? []) tokens.push(/^\s+$/.test(m) ? " " : m);
  const lines: string[] = [];
  let cur = "";
  for (const t of tokens) {
    if (t === " " && !cur) continue;
    const next = cur + t;
    if (widthOf(next) <= max || (!cur && widthOf(t) <= max)) { cur = next; continue; }
    if (cur && NO_HEAD.test(t) && widthOf(next) <= max * 1.08) { cur = next; continue; } // 句読点はぶら下げる
    if (cur) lines.push(cur.trimEnd());
    cur = "";
    // 1 語が 1 行より長い時は字で切る
    let rest = t === " " ? "" : t;
    while (widthOf(rest) > max) {
      let cut = "";
      for (const ch of rest) { if (widthOf(cut + ch) > max) break; cut += ch; }
      if (!cut) cut = [...rest][0];
      lines.push(cut);
      rest = rest.slice(cut.length);
    }
    cur = rest;
  }
  if (cur.trim()) lines.push(cur.trimEnd());
  return lines.length ? lines : [""];
}

/** 字の大きさと行: 大きい方から 3 行に収まる物。収まらなければ一番小さい大きさで 3 行目を「…」で切る */
export function fitTitle(title: string, areaW: number, small = false): { size: number; lines: string[] } {
  const t = title.replace(/\s+/g, " ").trim();
  const sizes = small ? SMALL_SIZES : SIZES, n = small ? SMALL_LINES : MAX_LINES;
  for (const size of sizes) {
    const lines = wrap(t, areaW / size);
    if (lines.length <= n) return { size, lines };
  }
  const size = sizes[sizes.length - 1];
  const max = areaW / size;
  const lines = wrap(t, max).slice(0, n);
  let last = lines[n - 1];
  while (last && widthOf(last + "…") > max) last = [...last].slice(0, -1).join("");
  lines[n - 1] = last.trimEnd() + "…";
  return { size, lines };
}

/** 小さな決まった乱数 (火の粉と飾りの置き場、id ごとに同じ) */
function rng(seed: number): () => number {
  let s = seed || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; };
}

let uid = 0;
/** 記事の自動のサムネの SVG (幅・高さは入れ物いっぱい、比は 1200:630) */
export function thumbSvg(p: ThumbInput): string {
  const lang: ThumbLang = p.lang === "en" ? "en" : "ja";
  const { layout, palette: c } = thumbKind(p.id, p.pick);
  const k = `pt${hash(p.id).toString(36)}${(uid++).toString(36)}`;
  const r = rng(hash(p.id + "~"));
  const title = String(p.title || "").trim() || (lang === "en" ? "Untitled" : "無題");
  // 型ごとの字の場所: 左の端 x・幅・寄せ・真ん中の高さ
  const box = {
    frame: { x: W / 2, w: 900, anchor: "middle", cy: 285 },
    band: { x: 92, w: 1000, anchor: "start", cy: 270 },
    ring: { x: 84, w: 720, anchor: "start", cy: 285 },
    pillar: { x: 104, w: 1000, anchor: "start", cy: 250 },
    embers: { x: W / 2, w: 980, anchor: "middle", cy: 270 },
    plain: { x: W / 2, w: 1000, anchor: "middle", cy: 285 },
  }[layout];
  // 字の色は地の明るさで自動 (明るい地 = 濃い字 t と白い縁、暗い地 = 明るい字 b と黒い縁)
  const lightBg = lum(c.d0) > 0.5;
  const ink = lightBg ? (c.t ?? "#1b1e23") : c.b;
  const halo = lightBg ? `stroke="${c.d0}" stroke-opacity=".7"` : `stroke="#000" stroke-opacity=".55"`;
  const small = !!p.small;
  if (small) { box.w = layout === "ring" ? 760 : 960; box.cy = 315; if (box.anchor === "start") box.x = layout === "pillar" ? 96 : 80; }
  const { size, lines } = fitTitle(title, box.w, small);
  const lh = size * 1.28;
  const top = box.cy - (lines.length * lh) / 2 + size * 0.88;
  const font = lang === "en" ? "'Cinzel','Trajan Pro',Georgia,'Noto Serif JP',serif" : "'Noto Sans JP','Hiragino Kaku Gothic ProN','Yu Gothic UI','Meiryo',sans-serif";
  const text = lines.map((ln, i) => `<text x="${box.x}" y="${(top + i * lh).toFixed(1)}" text-anchor="${box.anchor}" font-size="${size}">${esc(ln)}</text>`).join("");

  const deco: string[] = [];
  if (layout === "frame") {
    deco.push(`<rect x="34" y="34" width="${W - 68}" height="${H - 68}" fill="none" stroke="${c.a}" stroke-width="3" opacity=".85"/>`);
    deco.push(`<rect x="50" y="50" width="${W - 100}" height="${H - 100}" fill="none" stroke="${c.a}" stroke-width="1.2" opacity=".5"/>`);
    for (const [x, y] of [[34, 34], [W - 34, 34], [34, H - 34], [W - 34, H - 34]]) deco.push(`<path d="M${x} ${y - 16}L${x + 16} ${y}L${x} ${y + 16}L${x - 16} ${y}Z" fill="${c.a}"/>`);
    if (lines.length <= 2 && !small) deco.push(`<path d="M${W / 2 - 150} 118H${W / 2 - 14}M${W / 2 + 14} 118H${W / 2 + 150}" stroke="${c.a}" stroke-width="2" opacity=".7"/><path d="M${W / 2} 110L${W / 2 + 8} 118L${W / 2} 126L${W / 2 - 8} 118Z" fill="${c.b}"/>`);
  } else if (layout === "band") {
    deco.push(`<path d="M${W * 0.52} 0H${W * 0.78}L${W * 0.48} ${H}H${W * 0.22}Z" fill="url(#${k}a)" opacity=".22"/>`);
    deco.push(`<path d="M${W * 0.8} 0H${W * 0.83}L${W * 0.53} ${H}H${W * 0.5}Z" fill="${c.a}" opacity=".35"/>`);
    deco.push(`<path d="M${W * 0.88} 0H${W * 0.885}L${W * 0.585} ${H}H${W * 0.58}Z" fill="${c.b}" opacity=".3"/>`);
    deco.push(`<path d="M92 ${box.cy + (lines.length * lh) / 2 + 14}h220" stroke="${c.a}" stroke-width="4"/>`);
  } else if (layout === "ring") {
    const cx = 990, cy = 315;
    deco.push(`<circle cx="${cx}" cy="${cy}" r="270" fill="url(#${k}g)" opacity=".5"/>`);
    deco.push(`<circle cx="${cx}" cy="${cy}" r="250" fill="none" stroke="${c.a}" stroke-width="2" opacity=".55"/><circle cx="${cx}" cy="${cy}" r="196" fill="none" stroke="${c.a}" stroke-width="1" opacity=".4"/><circle cx="${cx}" cy="${cy}" r="120" fill="none" stroke="${c.b}" stroke-width="1.5" opacity=".35"/>`);
    for (let i = 0; i < 60; i++) {
      const t = (i / 60) * Math.PI * 2, long = i % 5 === 0, r0 = long ? 212 : 222;
      deco.push(`<path d="M${(cx + Math.cos(t) * r0).toFixed(1)} ${(cy + Math.sin(t) * r0).toFixed(1)}L${(cx + Math.cos(t) * 240).toFixed(1)} ${(cy + Math.sin(t) * 240).toFixed(1)}" stroke="${c.a}" stroke-width="${long ? 3 : 1.4}" opacity=".6"/>`);
    }
    const star = [0, 1, 2, 3, 4].map((i) => { const t = -Math.PI / 2 + (i * 4 * Math.PI) / 5; return `${(cx + Math.cos(t) * 150).toFixed(1)} ${(cy + Math.sin(t) * 150).toFixed(1)}`; });
    deco.push(`<path d="M${star.join("L")}Z" fill="none" stroke="${c.b}" stroke-width="1.5" opacity=".28"/>`);
  } else if (layout === "pillar") {
    deco.push(`<rect x="0" y="0" width="26" height="${H}" fill="url(#${k}v)"/><rect x="40" y="0" width="3" height="${H}" fill="${c.a}" opacity=".5"/>`);
    deco.push(`<path d="M104 ${box.cy + (lines.length * lh) / 2 + 18}H${W - 90}" stroke="${c.a}" stroke-width="1.5" opacity=".55"/>`);
    deco.push(`<path d="M${W - 90} ${box.cy + (lines.length * lh) / 2 + 10}l8 8-8 8-8-8z" fill="${c.b}"/>`);
    deco.push(`<path d="M${W} 0L${W - 260} 0L${W} 260Z" fill="${c.a}" opacity=".08"/>`);
  } else if (layout === "embers") {
    deco.push(`<ellipse cx="${W / 2}" cy="${H + 60}" rx="760" ry="300" fill="url(#${k}g)" opacity=".85"/>`);
    for (let i = 0; i < 46; i++) {
      const x = r() * W, y = H * (0.25 + r() * 0.75), rad = 1.5 + r() * 4.5;
      deco.push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rad.toFixed(1)}" fill="${r() < 0.7 ? c.a : c.b}" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`);
    }
  }

  // 下の帯: タグの札 (左) と ExileDesk の印 (右)
  const tag = p.tag && TAGS[p.tag] ? TAGS[p.tag][lang === "en" ? 1 : 0] : "";
  const footY = layout === "frame" ? H - 96 : H - 78;
  const footX = layout === "frame" ? 96 : layout === "pillar" ? 104 : 84;
  const tagW = tag ? widthOf(tag) * 34 + 52 : 0;
  const foot = small ? "" : [
    tag ? `<rect x="${footX}" y="${footY - 34}" width="${tagW.toFixed(0)}" height="52" rx="26" fill="${c.d0}" fill-opacity=".6" stroke="${c.a}" stroke-width="2"/><text x="${(footX + tagW / 2).toFixed(0)}" y="${footY + 3}" text-anchor="middle" font-size="31" font-weight="700" fill="${ink}" font-family="${font}">#${esc(tag)}</text>` : "",
    `<text x="${W - footX}" y="${footY + 2}" text-anchor="end" font-size="30" letter-spacing="6" fill="${lightBg ? c.b : c.a}" font-family="'Cinzel','Trajan Pro',Georgia,serif" font-weight="700">EXILEDESK</text>`,
  ].join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" data-thumb="${layout}-${c.name}">`
    + `<defs><linearGradient id="${k}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.d1}"/><stop offset="1" stop-color="${c.d0}"/></linearGradient>`
    + `<radialGradient id="${k}g"><stop offset="0" stop-color="${c.a}" stop-opacity=".55"/><stop offset="1" stop-color="${c.a}" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${k}n" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".65"/></radialGradient>`
    + `<linearGradient id="${k}a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.a}" stop-opacity="0"/><stop offset=".5" stop-color="${c.a}"/><stop offset="1" stop-color="${c.a}" stop-opacity="0"/></linearGradient>`
    + `<linearGradient id="${k}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.b}"/><stop offset=".5" stop-color="${c.a}"/><stop offset="1" stop-color="${c.d1}"/></linearGradient></defs>`
    + (layout === "plain"
      ? `<rect width="${W}" height="${H}" fill="${c.tone === "white" ? c.d0 : c.d1}"/>`
      : `<rect width="${W}" height="${H}" fill="url(#${k}b)"/>${deco.join("")}<rect width="${W}" height="${H}" fill="url(#${k}n)"${lightBg ? ` opacity=".18"` : ""}/>`)
    + `<g font-family="${font}" font-weight="800" fill="${ink}" ${halo} stroke-width="${(size * (lightBg ? 0.05 : 0.07)).toFixed(1)}" paint-order="stroke" stroke-linejoin="round">${text}</g>${foot}</svg>`;
}
