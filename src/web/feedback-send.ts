/**
 * 要望・バグを送る (POST /feedback) 共有の関数 (U-05g、11-25)。
 * 要望の窓 (FeedbackDialog.vue) とシミュの止まりのカードの「不具合を送る」(S-72h、窓を開かずその場で送る) が同じ物を呼ぶ。
 * 画面の状態 (context) は窓と同じ物を自動で集め、渡した context の欄を上に重ねる (同じ名前は渡した方)。
 */
import { rememberSent } from "../state/feedback-replies";
import { craftStage } from "../state/craft-stage";
import { WEB_API_BASE } from "./config";
import { diagNow, track, trailNow } from "./track";
import { feedbackSummaryJa } from "./feedback-summary";
import { treeDraftNow } from "./feedback-tree";
import { emuScene, sceneNow } from "./feedback-scene";
import { marketStore } from "../state/market-store";
import { allMods } from "../services/craft-stage/stage-core";
import { craftedKindOf, tierRankOf } from "../services/craft-stage/tier-rank";
import type { StageMod } from "../services/craft-stage/types";
import pkg from "../../package.json";

export interface FeedbackSendInput {
  /** 既定 "request"。シミュの止まりは "bug" + context.from "treeStop" (サーバーの別の数え、Y-43b) */
  kind?: "request" | "bug";
  text: string;
  /** 画面の状態に重ねる欄 */
  context?: Record<string, unknown>;
  images?: Array<{ mime: string; b64: string }>;
  /** 返事を書く (U-36) の元の要望の id */
  replyTo?: string | null;
  /** bot よけの欄 (人は空) */
  website?: string;
}
export type FeedbackSendResult =
  | { ok: true; id: string | null }
  /** 429 (数の制限)。retryAfter = あと何秒 */
  | { ok: false; retryAfter: number; error: string }
  | { ok: false; retryAfter?: undefined; error: string };

/**
 * 今の画面の状態 (本文が「使いづらい」「バグっぽい」だけでも、受けた側がすぐ再現・解析できる分を自動で付ける。2026-10-07 オーナー):
 * 版・URL・手で打つ / シミュレーション・ベース・直前の流れ・手で打った手順 (同じ seed で再生できる plan)・今のアイテム・
 * 直近の JS エラーと console・相場の状態。名前やログインの情報は入らない
 */
const KIND_JA = { essence: "エッセンス", alloy: "合金" } as const;
function modLine(m: StageMod): string {
  const data = craftStage.data.value;
  const kind = data ? craftedKindOf(data, m) : null;
  const tier = m.tierIndex == null || !data ? "" : kind ? " T0" : ` T${tierRankOf(data, m.modId, m.tierIndex)}`;
  return `${m.modId}${tier}${kind ? ` (${KIND_JA[kind]})` : ""}${m.fractured ? " (固定)" : ""}${m.desecrated ? " (冒涜)" : ""}`;
}
/** 置いた順の記録 (シミュの木の S-104c) を詰めた物。記録の無い端末・作れない時は null */
async function actLogNow(): Promise<unknown> {
  try { const m = await import("../views/simulator/tree/act-log"); return await m.actLogCode(40_000); } catch { return null; }
}
export function webUid(): string | null {
  try { return localStorage.getItem("exiledesk.web.uid") ?? null; } catch { return null; }
}
export async function feedbackContextNow(): Promise<Record<string, unknown>> {
  const s = craftStage;
  const it = s.item.value;
  const hand = s.log.value.length ? { plan: s.plan(), steps: s.log.value.length } : null;
  const d = diagNow();
  const sc = await sceneNow().catch(() => null);
  const emu = !sc || emuScene(sc.scene.page);
  return {
    version: pkg.version,
    url: location.href,
    // 端末の乱数の番号 (使い方の記録と同じ。名前とは結び付かない)。同じ人の要望だと知らせで分かるように (2026-10-12 オーナー)
    uid: webUid(),
    // デイリーの名前の id と名前 (端末の控え、views/daily/daily-api.ts の KEY)。困った人の今日の挑戦を `pnpm daily:reset-one <id>` で消せるように。引き継ぎコードは入れない (U-05d・D-37h4、11-10 オーナー「IDで追跡でいいんじゃね」)
    daily: (() => { try { const n = (JSON.parse(localStorage.getItem("exiledesk.daily.v4") ?? "null") as { nick?: { id?: string; name?: string } } | null)?.nick; return n?.id && n.name ? { nickId: n.id, name: n.name } : null; } catch { return null; } })(),
    // 受けた側が読む日本語のまとめ (何を作っていて、どこまで打ったか。Discord の本文に出る)
    summaryJa: sc ? sc.summaryJa : (() => { try { return feedbackSummaryJa(); } catch { return []; } })(),
    // 送った画面 (emu / sim / daily … とデイリーのお題・挑戦の状態・木の大きさ。U-05e)。サーバーは本文の 1 行に出す
    ...(sc ? { scene: sc.scene } : {}),
    mode: s.mode.value,
    // エミュの欄はエミュ (とスパムシミュ) から送った時だけ (シミュ・デイリーから金の指輪が来ないように、U-05e)
    ...(emu ? { base: s.base.value, itemLevel: s.itemLevel.value } : {}),
    // T は段の名前 (T1 = 一番上)。tierIndex (0 = 一番下) のまま書くと逆になる (要望 ff4eb935、11-02)。
    // エッセンス・合金で付いた MOD はアイテムのカードと同じ T0 と「(エッセンス)」「(合金)」(エンジンの craftedKindOf)
    item: emu && it ? { rarity: it.rarity, sockets: it.sockets ?? 0, mods: allMods(it).map((m) => modLine(m)) } : null,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    lang: navigator.language,
    market: { league: marketStore.league.value?.Value ?? null, fetchedAt: marketStore.fetchedAt.value, error: marketStore.error.value },
    // 直前の流れ (何を押して、どこまで進んだか、何秒前か)。詰まった瞬間に送られることが多いので、これで再現の手がかりにする
    trail: trailNow(),
    errors: d.errors,
    console: d.console,
    hand: emu ? hand : null,
    // シミュの作りかけの木 (保存していなくても・別のページからでも。web/feedback-tree.ts、11-08 オーナー「1おけ」)。開くのは web.html?page=sim-tree#recipe=<code>
    treeDraft: treeDraftNow(),
    // 置いた順の記録 (詰めた code = JSON → deflate-raw → base64url、S-104c・U-05e)。どのページから送っても端末に残っている物を
    actLog: await actLogNow(),
  };
}

/** 送る。投げない (通信の失敗も { ok: false, error } で返す)。成功したら id を覚え (返事が届く、state/feedback-replies.ts)、feedback:sent を打つ */
export async function sendFeedback(input: FeedbackSendInput): Promise<FeedbackSendResult> {
  const text = input.text.trim();
  try {
    const context = { ...(await feedbackContextNow()), ...(input.context ?? {}) };
    const r = await fetch(`${WEB_API_BASE}/feedback`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: input.kind ?? "request", text, contact: "", website: input.website ?? "", context, ...(input.images?.length ? { images: input.images } : {}), ...(input.replyTo ? { replyTo: input.replyTo } : {}) }),
    });
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; id?: string; retryAfter?: number };
    if (r.status === 429) {
      const sec = Number(j.retryAfter ?? r.headers.get("retry-after") ?? 60);
      return { ok: false, retryAfter: Math.max(1, Math.ceil(Number.isFinite(sec) ? sec : 60)), error: j.error ?? "429" };
    }
    if (!r.ok || !j.ok) return { ok: false, error: j.error ?? `${r.status}` };
    if (j.id) rememberSent(j.id, text);
    track("feedback:sent");
    return { ok: true, id: j.id ?? null };
  } catch (e) {
    return { ok: false, error: String((e as Error)?.message ?? e) };
  }
}
