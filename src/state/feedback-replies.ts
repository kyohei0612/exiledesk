/**
 * feedback-replies.ts — 要望・バグへの返事 (2026-10-11 オーナー「直しましたの返信、次回起動時に教えたい」)
 *
 * 送った時にその要望の id と本文の頭を、送った人のブラウザにだけ覚える (rememberSent)。
 * 開いた時 (と 45 分おいて戻った時) に、まだ返事を見ていない id だけをサーバーに聞き (GET /feedback/replies)、
 * 返事があれば「更新しました」の窓の一番上に出す (ChangelogDialog)。スイッチ replyPopup の時は次に押した時のポップアップ (web/ReplyAsk.vue、U-36)。1 回見たら出さない。
 * 聞きに行くのは送ったことのある人だけなので、来た人全員の問い合わせは増えない。
 * クラフト箱の投稿 (D-20d) も同じ道: 投稿の id を box の印付きで覚え、返事 (KV fbr:<箱の id>) を同じ窓に出す。お礼の一文だけ箱の物に変える (boxThanks)
 */
import { ref } from "vue";
import { WEB_API_BASE } from "../web/config";

/** 返事のポップアップ (U-36、スイッチ replyPopup)。入っている時は更新の窓へ出さず popupReplies に入れ、次に押した時にポップアップ (web/ReplyAsk.vue) */
export const REPLY_POPUP = typeof window !== "undefined";

const SENT_KEY = "exiledesk.feedback.sent";
const SEEN_KEY = "exiledesk.feedback.replySeen";
/** box = クラフト箱の投稿 (D-20d、text は品の名前と MOD の数) */
interface Sent { id: string; at: string; text: string; box?: true }
interface ShownReply { id: string; asked: string; reply: string; en?: string; version?: string; askImage?: boolean; box?: true }
/** 返事の窓のお礼の決まった一文 (要望は 10-11 オーナー「お礼も言ってな」、箱の投稿は D-20d)。[日本語, 英語] */
export const replyThanks = (r: { box?: true }): readonly [string, string] => (r.box ? ["クラフト箱への投稿ありがとうございます！", "Thank you for your craft box submission!"] : ["ご報告ありがとうございます！", "Thank you for your feedback!"]);
/** 出す返事 (まだ見ていない物) */
export const feedbackReplies = ref<ShownReply[]>([]);
/** ポップアップで出す返事 (REPLY_POPUP の時だけ。閉じたら見た事に) */
export const popupReplies = ref<ShownReply[]>([]);
/** 「返事を書く」の相手 (要望のページを返事の形で開く。送ると元の要望 id を replyTo に付ける、U-36) */
export const replyTo = ref<ShownReply | null>(null);
/** 返事で「画像を下さい」と頼まれた要望の id (押すと画像を送る窓が開く。WebApp の FeedbackDialog、2026-10-14) */
export const imageAskFor = ref<string | null>(null);

const read = <T,>(k: string, d: T): T => { try { return (JSON.parse(localStorage.getItem(k) ?? "null") as T) ?? d; } catch { return d; } };
const write = (k: string, v: unknown): void => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 覚えられなくても送れる */ } };

/** 要望を送れた時 (box = クラフト箱に投稿できた時) に呼ぶ (新しい 20 件まで) */
export function rememberSent(id: string, text: string, box = false): void {
  if (!id) return;
  const list = read<Sent[]>(SENT_KEY, []).filter((x) => x.id !== id);
  write(SENT_KEY, [{ id, at: new Date().toISOString(), text: text.slice(0, 60), ...(box ? { box: true as const } : {}) }, ...list].slice(0, 20));
}

/** この仕組みより前の箱の投稿を足す (デイリーを開いた時、D-20d)。まだ覚えていない id だけ、投稿の時刻の順に混ぜて新しい 20 件まで */
export function rememberBoxes(items: readonly { id: string; at: number; text: string }[]): void {
  const list = read<Sent[]>(SENT_KEY, []);
  const have = new Set(list.map((x) => x.id));
  const add = items.filter((x) => x.id && !have.has(x.id)).map((x): Sent => ({ id: x.id, at: new Date(x.at).toISOString(), text: x.text.slice(0, 60), box: true }));
  if (!add.length) return;
  write(SENT_KEY, [...list, ...add].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20));
}

/** まだ返事を見ていない id の返事を聞く。あれば feedbackReplies に入れて true */
export async function checkReplies(): Promise<boolean> {
  const sent = read<Sent[]>(SENT_KEY, []);
  const seen = new Set(read<string[]>(SEEN_KEY, []));
  const ask = sent.filter((x) => !seen.has(x.id)).slice(0, 10);
  if (!ask.length) return false;
  try {
    const r = await fetch(`${WEB_API_BASE}/feedback/replies?ids=${ask.map((x) => encodeURIComponent(x.id)).join(",")}`, { credentials: "omit" });
    if (!r.ok) return false;
    const j = (await r.json()) as { replies?: Record<string, { text: string; en?: string; version?: string; askImage?: boolean }> };
    const got = ask.flatMap((x) => { const v = j.replies?.[x.id]; return v ? [{ id: x.id, asked: x.text, reply: v.text, ...(v.en ? { en: v.en } : {}), ...(v.version ? { version: v.version } : {}), ...(v.askImage ? { askImage: true } : {}), ...(x.box ? { box: true as const } : {}) }] : []; });
    const list = REPLY_POPUP ? popupReplies : feedbackReplies;
    const have = new Set(list.value.map((x) => x.id));
    list.value = [...list.value, ...got.filter((x) => !have.has(x.id))];
    // ポップアップの時は更新の窓を開かせない (false)
    return got.length > 0 && !REPLY_POPUP;
  } catch { return false; }
}

/** 合図で聞いた id (この画面の間は同じ id で 2 度聞かない) */
const pushedAsked = new Set<string>();
/**
 * 返事の合図 (U-36): 別サイト signal.exiledesk.com/reply.txt の id の頭 (8 字) に、この端末で送ってまだ返事を見ていない要望が入っていたら 1 回だけ聞く。
 * 入っていなければ Worker に聞かない (Y-100 の例外は「合図が自分の id を含んだ時の 1 回」)
 */
export function checkPushed(heads: readonly string[]): void {
  const seen = new Set(read<string[]>(SEEN_KEY, []));
  const hit = read<Sent[]>(SENT_KEY, []).filter((x) => !seen.has(x.id) && !pushedAsked.has(x.id) && heads.includes(x.id.slice(0, 8)));
  if (!hit.length) return;
  for (const x of hit) pushedAsked.add(x.id);
  void checkReplies();
}

/** 窓を閉じた時に呼ぶ: 出した返事は見た事にする (ポップアップの返事も) */
export function markRepliesSeen(): void {
  const all = [...feedbackReplies.value, ...popupReplies.value];
  if (!all.length) return;
  const seen = new Set(read<string[]>(SEEN_KEY, []));
  for (const r of all) seen.add(r.id);
  write(SEEN_KEY, [...seen].slice(-50));
  feedbackReplies.value = [];
  popupReplies.value = [];
}
