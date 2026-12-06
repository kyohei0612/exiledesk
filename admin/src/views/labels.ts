import type { Aim, PostStatus } from "../api/types";

/** 記事の状態の言葉 */
export const POST_JA: Record<PostStatus, string> = { pending: "見る待ち", published: "出した", hidden: "隠した", deleted: "消した" };

/** 狙いの 1 行の名前 (日本語 → 英語 → id の順に、ある物) */
export const aimName = (a: Aim) => `${a.ja || a.en || a.modId}${a.tier ? ` (T${a.tier})` : ""}`;
/** 狙いを 1 行に */
export const aimText = (aims: Aim[] | unknown) => (Array.isArray(aims) ? (aims as Aim[]).map(aimName).join(" · ") || "なし" : String(aims ?? ""));
