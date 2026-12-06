/**
 * announce.ts — 全体アナウンス (system.md Y-118・shared-ui.md U-37c、オーナー 12-06「サーバーみんなに強制ポップだす奴も管理画面で欲しい」)。
 * 合図 = 別サイト signal.exiledesk.com/announce.json (返事の合図 reply.txt・止めるスイッチ maint.txt と同じ server/signal、Worker を通らない = Y-100 の取り物 0)。
 *   中身 { id: 英数 8 字, ja, en, at } (下げている時は {})。書くのは管理画面だけ (scripts/admin/announce.mjs)。
 * 読む時: 人が押した時の合図の読み (force-update.ts の readSignal、前の読みから 1 分以上) に乗る。押していない間・裏のタブは読まない。
 * 出す: まだ見ていない id ならポップアップ (AnnounceAsk.vue、addPressAsker = 強制更新が先・同時に 2 つは出さない)。閉じたら見た事にして同じ id は 2 度と出さない。
 *   見ていないうちに下げられた ({}・404) ら出さない。読めない (つながらない) 時は前の読みのまま。
 * 開発版 (DEV_BUILD) は合図を読まず、URL の ?announce で見本を出す (写しを撮る用。?announce=long = 長い文の見本)。
 * 書いた人: 下書きはサーバー管理人、入れたのはデザイン部長 (12-06、ブラック 264)。
 */
import { shallowRef } from "vue";
import { DEV_BUILD } from "./release-flags";

export interface Announce { id: string; ja: string; en: string }
const ID_RE = /^[0-9a-z]{8}$/;
const SEEN_KEY = "exiledesk-announce-seen";

/** announce.json の文 → お知らせか null (下げている・形が違う = 出さない側に倒す。scripts/admin/announce.mjs の parseAnn と同じ読み) */
export function parseAnnounce(text: string): Announce | null {
  try {
    const j = JSON.parse(String(text ?? "").trim() || "{}") as Partial<Announce> | null;
    if (!j || typeof j !== "object" || !ID_RE.test(String(j.id ?? "")) || typeof j.ja !== "string" || typeof j.en !== "string" || !j.ja.trim() || !j.en.trim()) return null;
    return { id: j.id!, ja: j.ja, en: j.en };
  } catch { return null; }
}

function seenIds(): string[] {
  try { const a = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]"); return Array.isArray(a) ? a.filter((x) => typeof x === "string") : []; } catch { return []; }
}

const SAMPLE: Record<string, Announce> = {
  "": { id: "devsampl", ja: "18:00 から 30 分ほどメンテナンスをします。\nデイリーはその間止まります。", en: "We will have about 30 minutes of maintenance from 18:00 JST.\nThe Daily challenge will be paused during that time." },
  long: {
    id: "devlongs",
    ja: "いつも ExileDesk を使っていただきありがとうございます。\n\n本日 18:00 から 19:00 頃まで、サーバーの入れ替えのためメンテナンスをします。その間、デイリー (クラフトチャレンジ) の送りと、シミュレーターの木の短い URL が使えません。エミュの画面とスパムシミュはそのまま使えます。\n\n詳しくは https://exiledesk.com/ の更新内容をご覧ください。",
    en: "Thank you for always using ExileDesk.\n\nToday from 18:00 to around 19:00 JST, we will have maintenance to move servers. During that time, Daily (Craft Challenge) submissions and short URLs for simulator trees will not be available. The emulator and the spam simulator will keep working.\n\nFor details, see the update notes at https://exiledesk.com/.",
  },
};
function fromUrl(): Announce | null {
  if (typeof location === "undefined") return null;
  const q = new URLSearchParams(location.search);
  return q.has("announce") ? SAMPLE[q.get("announce") ?? ""] ?? SAMPLE[""]! : null;
}

/** まだ見ていないお知らせ (出す物)。null = 無い */
export const announcePending = shallowRef<Announce | null>(DEV_BUILD ? fromUrl() : null);

/** 合図の読み (force-update.ts) から: 読めた文 (404・空は "") を渡す。読めなかった時は呼ばない */
export function takeAnnounce(text: string): void {
  if (DEV_BUILD) return;
  const a = parseAnnounce(text);
  announcePending.value = a && !seenIds().includes(a.id) ? a : null;
}

/** 閉じた = 見た事にして同じ id は 2 度と出さない (新しい方から 20 個だけ覚える) */
export function markAnnounceSeen(): void {
  const a = announcePending.value;
  announcePending.value = null;
  if (!a || DEV_BUILD) return;
  try { localStorage.setItem(SEEN_KEY, JSON.stringify([a.id, ...seenIds().filter((x) => x !== a.id)].slice(0, 20))); } catch { /* 覚えられなくても閉じる */ }
}
