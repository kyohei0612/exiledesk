/** 作り物の中身 (画面だけで見た目を作る用。本番の値ではない) */
import type { BoxEntry, DailyCompare, DailyFile, Feedback, LogEntry, PlanRow, PostFull, Topic } from "../api/types";

const now = Date.now();
const ago = (min: number) => new Date(now - min * 60e3).toISOString();

export function fakeFeedback(): Feedback[] {
  return [
    { id: "a1b2c3d4", at: ago(12), kind: "bug", title: "金の指輪で強制ポップの後に MOD が 6 個になる", text: "強制ポップのお告げを掛けてから打つと、MOD が 6 個付いた状態になりました。ゲームだと 6 個になる事はありますか？\n画面の状態を添付します。", version: "v0.1.878", lang: "ja", base: "金の指輪", summary: "エミュ · 金の指輪 (ilvl 82) · 手 14 · お告げ 1", images: ["img-1", "img-2"], reply: null, hold: false },
    { id: "b7e81f20", at: ago(110), kind: "request", title: "シミュの 100 人の結果を並べて比べたい", text: "別々の木の 100 人回しの結果を 1 枚で見比べたいです。今はタブを行き来しています。", version: "v0.1.878", lang: "ja", base: "", summary: "シミュ · 木 2 本", images: [], reply: null, hold: false },
    { id: "c90de1aa", at: ago(160), kind: "bug", title: "The essence tree stops at step 9", text: "When I add an essence on step 9 the tree does not continue. It just shows the same node again.", version: "v0.1.877", lang: "en", base: "Sapphire Ring", summary: "Sim · 9 steps · essence", images: ["img-3"], reply: null, hold: false },
    { id: "d43ac9b0", at: ago(205), kind: "bug", title: "デイリーの順位に自分の名前が出ない", text: "提出したのに順位の表に名前が無く、もう一度出すと「出し済み」と出ます。", version: "v0.1.878", lang: "ja", base: "", summary: "デイリー · 12-06 のお題", images: [], reply: null, hold: true },
    { id: "e5f0a1b2", at: ago(860), kind: "request", title: "スマホで棚が少し見切れます", text: "縦持ちで棚の右端のオーブが半分隠れます。", version: "v0.1.876", lang: "ja", base: "", summary: "エミュ · 幅 390", images: [], reply: null, hold: false },
    { id: "fake00a1", at: ago(2900), kind: "bug", title: "お告げの説明が英語のまま", text: "日本語の画面でお告げの説明が英語で出ます。", version: "v0.1.875", lang: "ja", base: "", summary: "エミュ · お告げの棚", images: [], reply: { text: "v0.1.875 で直しました。ありがとうございます！", en: "Fixed in v0.1.875. Thank you!", version: "v0.1.875", at: ago(2800) }, hold: false , open: true },
    { id: "fake00b2", at: ago(4300), kind: "bug", title: "クラフト箱に送れない", text: "送るボタンを押しても何も起きません。", version: "v0.1.873", lang: "ja", base: "", summary: "デイリー · 箱", images: [], reply: { text: "v0.1.873 で直しました。", version: "v0.1.873", at: ago(4200), pop: false }, hold: false },
  ];
}

export function fakeBox(): BoxEntry[] {
  const it = (base: string, baseJa: string, ilvl: number, aims: string) => ({ base, baseJa, ilvl, aims: aims.split(" · ").map((ja, i) => ({ modId: `fake/${i}`, tier: i === 0 ? 1 : undefined, ja })) });
  return [
    { id: "fakebox7b", created: ago(40), status: "wait", why: "", note: "強制ポップで 6 MOD を狙います", item: it("Gold Ring", "金の指輪", 82, "移動速度 · 元素耐性 3 つ"), nick: "見本A", reply: null },
    { id: "fakebox7c", created: ago(300), status: "wait", why: "", note: "", item: it("Soaring Spear", "飛翔のスピア", 82, "物理ダメージ増加 T1 · 攻撃速度"), nick: "見本D", reply: null },
    { id: "fakebox7d", created: ago(1500), status: "ok", why: "", note: "エッセンスの木で", item: it("Sapphire Ring", "サファイアの指輪", 81, "冷気耐性 · 最大マナ"), nick: "見本B", reply: null },
    { id: "fakebox7e", created: ago(3000), status: "no", why: "狙いの MOD がこのベースに付かない", note: "", item: it("Leather Belt", "革のベルト", 80, "攻撃速度"), nick: "見本C", reply: null },
    { id: "fakebox7f", created: ago(9000), status: "used", why: "", note: "", item: it("Stellar Amulet", "星のアミュレット", 82, "全能力値 · スキルレベル"), nick: "見本A", topicDay: topicDays().today, reply: { text: "お題に使わせていただきました！", at: ago(8000) } },
    { id: "fakebox80", created: ago(1300), status: "used", why: "", note: "次のお題に", item: it("Emerald Ring", "エメラルドリング", 82, "雷耐性 · 最大ライフ"), nick: "見本B", topicDay: topicDays().next, reply: null },
    { id: "fakebox81", created: ago(2000), status: "ok", why: "", note: "", item: it("Ruby Ring", "ルビーリング", 82, "冷気耐性"), nick: "見本C", reply: null },
    { id: "fakebox82", created: ago(5000), status: "no", why: "運営が落としました", note: "", item: it("Iron Ring", "アイアンリング", 50, "筋力"), nick: null, reply: null },
    { id: "fakebox83", created: ago(12000), status: "used", why: "", note: "", item: it("Amethyst Ring", "アメジストリング", 82, "混沌耐性"), nick: "見本D", topicDay: "2026-11-30", reply: null },
  ];
}

/** 今日のお題の日と次のお題の日 (日 D のお題は D の 16:00 JST に出る。作り物はいつも次のお題がある形 = scripts/admin/fake.mjs と同じ) */
export function topicDays(t = now) {
  const j = new Date(t + 9 * 3600e3);
  const dayOf = (n: number) => new Date(Date.UTC(j.getUTCFullYear(), j.getUTCMonth(), j.getUTCDate() + n)).toISOString().slice(0, 10);
  return j.getUTCHours() < 16 ? { today: dayOf(-1), next: dayOf(0) } : { today: dayOf(0), next: dayOf(1) };
}
const startsAt = (day: string) => new Date(Date.parse(`${day}T16:00:00+09:00`)).toISOString();
const aimsOf = (s: string) => s.split(" · ").map((ja, i) => ({ modId: `fake/t${i}`, tier: 1, ja }));

export function fakeTopics(): { today: Topic; next: Topic } {
  const d = topicDays();
  return {
    today: { id: `d${d.today}`, day: d.today, boxId: "fakebox7f", base: "Stellar Amulet", baseJa: "星のアミュレット", ilvl: 82, itemClass: "Amulet", aims: aimsOf("全能力値 · スキルレベル"), tries: 37, nick: "見本A", note: "", startsAt: startsAt(d.today) },
    next: { id: `d${d.next}`, day: d.next, boxId: "fakebox80", base: "Emerald Ring", baseJa: "エメラルドリング", ilvl: 82, itemClass: "Ring", aims: [
      ...aimsOf("+(31-35)% の雷耐性 · 最大ライフ +(60-69) · 最大マナ +(55-64)").map((a, i) => ({ ...a, tier: i + 1 })),
      { modId: "fake/t3", tier: 2, ja: "攻撃速度 (8-10)% 増加", noFrac: 1, tiers: [1, 2, 3] }, { modId: "fake/t4", ja: "+(31-35)% の火耐性" }, { modId: "fake/t5", tier: 1, ja: "移動速度 (20-25)% 増加", tiers: [1] },
    ], quality: { tag: "caster", value: 20 }, tries: 0, nick: "見本B", note: "次のお題に", startsAt: startsAt(d.next) },
  };
}

/** 週の予定 8 日分 (前の日から)。お題になった日は次のお題の日まで */
export function fakePlan(): PlanRow[] {
  const d = topicDays();
  const j = new Date(now + 9 * 3600e3);
  const BASES = [["Sapphire Ring", "サファイアリング"], ["Gold Ring", "ゴールドリング"], ["Leather Belt", "レザーベルト"], ["Stellar Amulet", "星のアミュレット"], ["Ruby Ring", "ルビーリング"], ["Topaz Ring", "トパーズリング"], ["Lapis Amulet", "ラピスアミュレット"], ["Heavy Belt", "ヘビーベルト"]];
  return BASES.map(([base, baseJa], i) => {
    const day = new Date(Date.UTC(j.getUTCFullYear(), j.getUTCMonth(), j.getUTCDate() - 1 + i)).toISOString().slice(0, 10);
    const topic = day <= d.next;
    return {
      day, week: "2026-W49", slot: (i % 3) + 1, itemClass: base.includes("Ring") ? "Ring" : base.includes("Belt") ? "Belt" : "Amulet", base, baseJa, ilvl: 82,
      aims: [{ modId: `fake/p${i}a`, tier: 2, ja: "最大ライフ +(60-69)" }, { modId: `fake/p${i}b`, tier: 3, ja: "+(31-35)% の火耐性", ...(i === 4 ? { noFrac: 1 } : {}) }, ...(i % 2 ? [{ modId: `fake/p${i}c`, tier: 1, ja: "移動速度 (20-25)% 増加" }] : [])],
      quality: i === 5 ? { tag: "attack", value: 20 } : null, pinned: i === 6, checked: 1, topic, editable: !topic,
    };
  });
}

const page = (title: string, body: string) =>
  `<!doctype html><html><head><meta charset="utf-8"><style>body{font:15px/1.7 sans-serif;background:#13100C;color:#E6D8B5;padding:20px}h1{font-size:20px}</style></head><body><h1>${title}</h1>${body}</body></html>`;

export function fakePosts(): PostFull[] {
  return [
    { id: "p-91a", title: "金の指輪で 3 耐性を安く作る", lang: "ja", status: "pending", re_pending: 0, why: null, published_at: null, nick: "見本A", images: 2, md: "# 金の指輪…", html: page("金の指輪で 3 耐性を安く作る", "<p>まず高貴で 2 つ付けてから…</p><p>(作り物の本文)</p>"), pub_html: null },
    { id: "p-92b", title: "Essence tree tips", lang: "en", status: "pending", re_pending: 1, why: null, published_at: ago(5000), nick: "見本B", images: 0, md: "# Essence…", html: page("Essence tree tips", "<p>Start with a greater essence…</p>"), pub_html: page("Essence tree tips", "<p>(前に出した版)</p>") },
    { id: "p-80c", title: "デイリーの 1 位の手順", lang: "ja", status: "published", re_pending: 0, why: null, published_at: ago(9000), nick: "見本D", images: 1, md: "# 1 位…", html: page("デイリーの 1 位の手順", "<p>…</p>"), pub_html: page("デイリーの 1 位の手順", "<p>…</p>") },
    { id: "p-70d", title: "宣伝のリンクだけの記事", lang: "ja", status: "hidden", re_pending: 0, why: "宣伝だけ", published_at: null, nick: "見本の宣伝", images: 0, md: "", html: page("宣伝", "<p>…</p>"), pub_html: null },
  ];
}

export function fakeLog(): LogEntry[] {
  return [
    { id: "lg1", at: ago(30), state: "ok", by: "admin", kind: "reply", what: "要望 fake00a1 に返事を置いた", target: "KV fbr:fake00a1", before: null, after: { text: "v0.1.875 で直しました。", en: "Fixed in v0.1.875." } },
    { id: "lg5", at: ago(60), state: "ok", by: "admin", kind: "topic", what: "次のお題の細かい設定 (段・聖別・品質)", target: "daily_topics:dfake-next", before: { aims: [{ modId: "fakeMod", tier: 1 }] }, after: { aims: [{ modId: "fakeMod", tier: 2 }] } },
    { id: "lg6", at: ago(75), state: "fail", by: "admin", kind: "topic", what: "次のお題の細かい設定 (段・聖別・品質)", target: "daily_topics:dfake-next", before: { aims: [{ modId: "fakeMod", tier: 1 }] }, after: { aims: [{ modId: "fakeMod", tier: 3 }] }, note: "お題を変えられなかった: 直す口 (--tune): 控えから戻して止める — fakeMod に T3 が無い (見本の籠手、アイテムレベル 82)" },
    { id: "lg2", at: ago(90), state: "ok", by: "admin", kind: "box", what: "箱 fakebox7e を落とした", target: "D1 daily_box fakebox7e", before: { status: "wait", why: "" }, after: { status: "no", why: "狙いの MOD がこのベースに付かない" }, bookmark: "000001a2-0000" },
    { id: "lg3", at: ago(1600), state: "fail", by: "script", kind: "reply", what: "要望 fake00b2 に返事を置いた", target: "KV fbr:fake00b2", before: null, after: { text: "v0.1.873 で直しました。" }, note: "signal の出しで止まった (wrangler 1)" },
    { id: "lg4", at: ago(1700), state: "ok", by: "admin", kind: "post", what: "記事 p-70d を隠した", target: "D1 blog_posts p-70d", before: { status: "pending" }, after: { status: "hidden", why: "宣伝だけ" } },
  ];
}

export function fakeDailyFiles(): DailyFile[] {
  return [
    { name: "swap-sample-20261204005142.json", kind: "swap", at: "2026-12-04T00:51:42+09:00", what: "デイリー 12-03 見本Dさんの行の差し替え" },
    { name: "redo-2026-12-02-144054.json", kind: "redo", at: "2026-12-02T14:40:54+09:00", what: "12-02 のお題のやり直し" },
    { name: "fixele-1795934657463-remote-d2026-11-29.json", kind: "fixele", at: "2026-11-29T10:00:00+09:00" },
    { name: "recount-frac-20261116191805.json", kind: "recount", at: "2026-11-16T19:18:05+09:00" },
  ];
}

export function fakeDailyCompare(name: string): DailyCompare {
  return {
    name, what: "デイリー 12-03 見本Dさんの行の差し替え (作り物)",
    summary: [{ key: "cost", before: "512.0", after: "433.9" }, { key: "rate", before: "100", after: "100" }, { key: "recipe の長さ", before: "98,120", after: "116,743" }],
    before: { cost: 512, rate: 100 }, after: { cost: 433.9, rate: 100 },
  };
}
