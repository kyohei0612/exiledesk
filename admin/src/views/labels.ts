import type { PostStatus } from "../api/types";

/** 記事の状態の言葉 */
export const POST_JA: Record<PostStatus, string> = { pending: "見る待ち", published: "出した", hidden: "隠した", deleted: "消した" };
