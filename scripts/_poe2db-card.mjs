// poe2db の品の頁・一覧の頁を読む共通 (poe2db-crawl-diff.mjs・poe2db-crawl-match.mjs。2026-12-09)
import { modsView } from "./_poe2db-common.mjs";

const ENT = { "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&#039;": "'", "&#39;": "'", "&quot;": '"', "&copy;": "©" };
/** html の切れ端 → 行の配列 (改行は <br>・</div>) */
export function textLines(html) {
  const s = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<(br|\/div|\/tr|\/li|\/p|\/h\d)[^>]*>/g, "\n").replace(/<[^>]+>/g, "")
    .replace(/&[#a-z0-9]+;/gi, (e) => ENT[e] ?? e);
  return s.split("\n").map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean);
}
/** start の位置の <div> の閉じまで (入れ子を数える) */
function divBlock(html, start) {
  const re = /<\/?div\b[^>]*>/g;
  re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(html))) {
    depth += m[0][1] === "/" ? -1 : 1;
    if (depth === 0) return html.slice(start, re.lastIndex);
  }
  return html.slice(start);
}
/** 品の札 (newItemPopup) を全部。{ cls, name, lines } */
export function popups(html) {
  const out = [];
  // class の前にほかの属性が付いても拾う (2026-12-31 から `<div realm="poe2" class="newItemPopup …">`)。
  // id の付いた札 (id="craftPopup") は前から拾っていないので今までどおり外す
  const re = /<div((?:\s+(?!id=|class=)[\w:-]+(?:="[^"]*")?)*)\s+class="newItemPopup([^"]*)"/g;
  const flavour = /<div\b[^>]*?\sclass="FlavourText/;
  let m;
  while ((m = re.exec(html))) {
    const block = divBlock(html, m.index);
    // 札の味の文 (FlavourText) は行に入れない (効き目の比べに混ざる)
    let body = block, fm;
    while ((fm = flavour.exec(body))) body = body.slice(0, fm.index) + body.slice(fm.index + divBlock(body, fm.index).length);
    const lines = textLines(body);
    out.push({ cls: m[2].trim().split(/\s+/).filter((c) => /Popup$/.test(c)).join(" "), name: lines[0] ?? "", lines: lines.slice(1) });
    re.lastIndex = m.index + block.length;
  }
  return out;
}
const plain = (s) => String(s ?? "").replace(/<br\s*\/?>/g, " / ").replace(/<[^>]+>/g, "").replace(/&#039;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
/** ModsView の行 → 鍵 (置き場 | プレ/サフィ | 系統 | レベル | 名前 | 文) と重み */
export function modRows(html) {
  let v = null;
  try { v = modsView(html); } catch { v = null; }
  const rows = new Map();
  if (v) for (const [g, arr] of Object.entries(v)) if (Array.isArray(arr)) for (const m of arr) rows.set([g, m.ModGenerationTypeID, (m.ModFamilyList ?? []).join("+"), m.Level, plain(m.Name), plain(m.str)].join(" | "), String(m.DropChance));
  return { hasView: !!v, rows };
}
/** 品の頁を読む: 名前・札の行 (最初の札)・ほかの札の数・ModsView の行 */
export function readItemPage(html) {
  const ps = popups(html);
  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1]?.replace(/ - PoE2DB.*$/, "").trim() ?? "";
  const first = ps[0] ?? { cls: "", name: title, lines: [] };
  const { hasView, rows } = modRows(html);
  const league = /class="league_bar_icon"[^>]*title="([^"]*)"/.exec(html)?.[1] ?? "";
  return { title, name: first.name, cls: first.cls, lines: first.lines, popups: ps.length, hasView, mods: rows, league };
}
/** 一覧の頁の品の札 (相対の行き先 → 札の文字) */
export function listEntries(html, itemClass) {
  const out = new Map();
  for (const m of html.matchAll(/<a\s([^>]*)>([\s\S]*?)<\/a>/g)) {
    const cls = /class="([^"]*)"/.exec(m[1])?.[1] ?? "";
    const href = /href="([^"]*)"/.exec(m[1])?.[1] ?? "";
    if (!itemClass.test(cls) || !href || /^(\/|https?:|#|\?)/.test(href)) continue;
    const t = textLines(m[2]).join(" ");
    if (!out.has(href) || (t && !out.get(href))) out.set(href, t);
  }
  return out;
}
/** 名前 → 鍵 (currency-hover-*.json の鍵と同じ: 英数字の小文字だけ) */
export const keyOfName = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
/** 説明文の比べ用: [鍵|見せる文] → 見せる文、空白をつめる */
export const normText = (s) => String(s ?? "").replace(/\[([^\]|]*)\|([^\]]*)\]/g, "$2").replace(/\[([^\]]*)\]/g, "$1").replace(/\s+/g, " ").trim();
