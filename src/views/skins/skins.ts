/**
 * skins.ts — PoE2 で使える PoE1 のスキンの一覧のデータ (?page=skins、SkinsPage.vue。2026-10-25 オーナー「スキン PoE2 で使える PoE1 スキン一覧みたいな奴、DB 調べって話と責任持てませんって話で」)。
 * 元は src/data/mtx-poe1-in-poe2.json (scripts/build-mtx-web.mjs、poe2db の Microtransactions の一覧の英日で裏を取った物、PoE2 で出た物は除く)。
 * 絞り込みは種類 (30 近く) をまとめた groups.json の 9 個 (一式を含む。オーナー「8 種類くらい」→ 10-25 夜「9 個」)。
 * 一式 (同じ名前の頭・同じシリーズの部品) は 1 枚のカードにまとめ、「一式」と「すべて」に出す。部品は各ジャンルに今までどおり (オーナー 10-25「一式は一式で、他のジャンルはあるか」)。
 * 大きいのでページを開いた時に読む (動的 import)。絵は public/mtx-art/<a>.webp (静的な置き場から返るので 1 日の枠に数えない、サーバー管理人 10-25)
 */
import G from "./groups.json";

export interface SkinGroup { id: string; slug: string; ja: string; en: string }
/** 絞り込みのまとめ (一式が先頭、並びはこのまま、その他は最後) */
export const SKIN_GROUPS: SkinGroup[] = [G.set, ...G.groups, G.other];
const GROUP_OF = new Map<number, SkinGroup>(G.groups.flatMap((g) => g.k.map((k) => [k, g] as const)));
/** 種類が 1 つだけのまとめ (行の種類にもまとめの名前を出す。例 ソーシャルフレーム → ポートレートフレーム) */
const SINGLE = new Set<SkinGroup>(G.groups.filter((g) => g.k.length === 1));
export const groupOf = (k: number): SkinGroup => GROUP_OF.get(k) ?? G.other;

/** 出どころ (build-mtx-web.mjs の c / pk / bx / rr / ch / vp / gv / lim / fr。2026-10-25 オーナー「札と絞り込み付けて」)。取れない物は null。shop の cost が null = 値段無し (まとめ売り) */
export type SkinOrigin = { kind: "shop"; cost: number | null } | { kind: "pack"; name: string } | { kind: "box"; name: string } | { kind: "race" } | { kind: "challenge"; name: string } | { kind: "vault"; name: string } | { kind: "gift"; name: string } | { kind: "limited"; name: string } | { kind: "free" };

export interface Skin {
  /** データの中の番号 (一覧の行の key。同じ名前・同じ絵の行があるので名前からは作らない) */
  id: number;
  en: string;
  ja: string;
  /** 種類 (日本語はクライアントの種類の名前、英語は poe2db の種類の英語名。英語名の無い種類と、種類が 1 つだけのまとめはまとめの名前) */
  kind: { ja: string; en: string };
  group: SkinGroup;
  /** poe2db のページ (日本語・英語)。一覧は poe2db に載っている物だけ (10-25 オーナー「DB に無ければ表示無くていい」) */
  url: { ja: string; en: string };
  /** 絵 (無ければ null) */
  art: string | null;
  /** 入っている一式 (無ければ null) */
  set: SkinSet | null;
  /** 発売の順の目安 (大きいほど新しい、build-mtx-web.mjs の o)。日付が分からない物は null (最後に並べる) */
  order: number | null;
  /** ExileDesk に登録した回 (大きいほど新しい、build-mtx-web.mjs の r) */
  added: number;
  origin: SkinOrigin | null;
}
/** 一式のカード (絵と飛び先は代表の部品 = 鎧 → 背面 → 初めの物。poe2db に一式のページは無い) */
export interface SkinSet {
  /** データの中の番号 (行の key。同じ名前の一式がある) */
  id: number;
  en: string;
  ja: string;
  main: Skin;
  parts: Skin[];
  /** 中の一番新しい物の順 (無ければ null) */
  order: number | null;
  /** 中の一番新しく登録した物の回 */
  added: number;
  /** 部品が全部同じ出どころならそれ (全部ショップ = ショップ・値段無し、全部同じパック / 箱 = それ)。混ざれば null */
  origin: SkinOrigin | null;
}
export interface SkinData { items: Skin[]; sets: SkinSet[] }
/** 一覧のカード 1 枚 (部品 1 つ、または一式。SkinCard.vue) */
export interface SkinCardData { key: string; name: string; sub: string; kind: string; art: string | null; url: string; parts: number; order: number | null; added: number; set: SkinSet | null; origin: SkinOrigin | null }

/** データの 1 件の印から出どころ (強い順に 1 つ) */
function originOf(x: { c?: number; sh?: number; pk?: string; bx?: string; rr?: number; ch?: string; vp?: number; gv?: string; lim?: string; fr?: number }): SkinOrigin | null {
  if (x.c != null) return { kind: "shop", cost: x.c };
  if (x.sh) return { kind: "shop", cost: null };
  if (x.pk) return { kind: "pack", name: x.pk };
  if (x.bx) return { kind: "box", name: x.bx };
  if (x.rr) return { kind: "race" };
  if (x.ch) return { kind: "challenge", name: x.ch };
  if (x.vp) return { kind: "vault", name: String(x.vp) };
  if (x.gv) return { kind: "gift", name: x.gv };
  if (x.lim) return { kind: "limited", name: x.lim };
  if (x.fr) return { kind: "free" };
  return null;
}

let cache: Promise<SkinData> | null = null;
export function loadSkins(): Promise<SkinData> {
  cache ??= import("../../data/mtx-poe1-in-poe2.json").then((m) => {
    const d = (m.default ?? m) as unknown as {
      url: { ja: string; en: string };
      kinds: Record<string, { ja: string | null; en: string | null }>;
      sets: Array<{ en: string; ja: string; main: number }>;
      items: Array<{ en: string; ja: string; k: number; slug: string; a?: number; s?: number; o?: number; r: number; c?: number; sh?: number; pk?: string; bx?: string; rr?: number; ch?: string; vp?: number; gv?: string; lim?: string; fr?: number }>;
    };
    const items = d.items.map((x, id): Skin => {
      const group = groupOf(x.k);
      const k = d.kinds[x.k];
      return {
        id,
        en: x.en,
        ja: x.ja,
        kind: SINGLE.has(group) ? { ja: group.ja, en: group.en } : { ja: k?.ja ?? group.ja, en: k?.en ?? group.en },
        group,
        url: { ja: d.url.ja + x.slug, en: d.url.en + x.slug },
        art: x.a != null ? `/mtx-art/${x.a}.webp` : null,
        set: null,
        order: x.o ?? null,
        added: x.r,
        origin: originOf(x),
      };
    });
    const sets = d.sets.map((s, id): SkinSet => ({ id, en: s.en, ja: s.ja, main: items[s.main]!, parts: [], order: null, added: 0, origin: null }));
    d.items.forEach((x, i) => {
      if (x.s == null) return;
      const t = sets[x.s]!;
      items[i]!.set = t;
      t.parts.push(items[i]!);
      t.added = Math.max(t.added, x.r);
      if (x.o != null && (t.order == null || x.o > t.order)) t.order = x.o;
    });
    for (const t of sets) {
      const o = t.parts.map((p) => p.origin);
      const named = (x: SkinOrigin | null): string => (x && "name" in x ? `${x.kind}:${x.name}` : "");
      if (o.every((x) => x?.kind === "shop")) t.origin = { kind: "shop", cost: null };
      else if (o.every((x) => x?.kind === "free") || (named(o[0]!) && o.every((x) => named(x) === named(o[0]!)))) t.origin = o[0]!;
    }
    return { items, sets };
  });
  return cache;
}
