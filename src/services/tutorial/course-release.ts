// どのコースを出すか (StageCourses.vue の一覧と、URL の ?course= で開く時の両方。2026-10-18 使い方・コツのページ)
import type { TopicCourse } from "./topic-courses";

/** 本番に出すコース (合格したコースだけ。2026-10-17 基本のオーブだけ OK、エッセンスはまだ)。手元の dev (1440) は全部のコース (T-07、オーナー 11-22 spec-fix-decisions.md の 7) */
export const RELEASED = new Set(["orbs", "essence", "desecrate", "omens", "catalyst", "emotion", "adv-fracture", "adv-essence-desecrate", "adv-two-essences", "adv-jewel-five", "adv-quality-chaos", "guide-absent-spell5"]); // クラフト手順はオーナー 10-25「全部一緒に出して OK」で本番へ
const DEV_BUILD = import.meta.env.DEV; // 開発版の作り (手元の preview:prod -- --dev。ネットの開発版 web-dev は 10-24 に消えた) も本番と同じ表示 (2026-10-17 オーナー「表示は本番用でおk」)。手元の dev だけ全部
/** 開発版の作り (手元の preview:prod -- --dev、VITE_DEV_PREVIEW) でだけ出す、オーナーに見てもらい中のコース (合格したら RELEASED へ移す) */
export const REVIEW = new Set<string>([]); // adv-fracture は 12-09 オーナーの OK で RELEASED へ (「チュートリアルに関してはおけ」)
const DEV_PREVIEW = import.meta.env.VITE_DEV_PREVIEW === "1";
export const courseShown = (c: TopicCourse): boolean => DEV_BUILD || RELEASED.has(c.id) || (DEV_PREVIEW && REVIEW.has(c.id));
