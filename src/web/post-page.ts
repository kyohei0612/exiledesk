/**
 * post-page.ts — 人が書く記事のページ ?page=post (post.md P-02、スイッチ blogPost。12-05 デザイン部長)。
 *   ?page=post = 自分の記事の一覧 (P-07)・?page=post&id=<id> = その記事を書く・?page=post&new=1 = 新規。
 * 入口と履歴は page.ts (ここは形と題だけ。page.ts が 500 行に近いので分けた)。中身は views/post/PostPage.vue (開いた時だけ読む)
 */
import { ref, watch } from "vue";
import { tr } from "../i18n/lang";
import { flag } from "./release-flags";
import { basePage, dailyPage, recipesPage, routesOpen, treePage } from "../state/web-page";
import { craftStage as s } from "../state/craft-stage";

export type PostView = { id?: string; isNew?: boolean };
/** 出ている記事のページ (null = 出ていない) */
export const postPage = ref<PostView | null>(null);

/** ページ → URL の query */
export function postQuery(v: PostView): string {
  const q = new URLSearchParams({ page: "post" });
  if (v.id) q.set("id", v.id);
  else if (v.isNew) q.set("new", "1");
  return q.toString();
}
/** URL の query → ページ (記事のページでない・スイッチが切れている時は null) */
export function postOf(p: string): PostView | null {
  const q = new URLSearchParams(p);
  if (q.get("page") !== "post" || !flag("blogPost")) return null;
  const id = q.get("id");
  return id && /^[A-Za-z0-9_-]{1,32}$/.test(id) ? { id } : q.get("new") === "1" ? { isNew: true } : {};
}
/** タブの題 (記事のページでなければ null) */
export function postTitle(p: string): string | null {
  const v = postOf(p);
  if (!v) return null;
  return v.id || v.isNew ? tr("記事を書く — ExileDesk", "Write a post — ExileDesk") : tr("自分の記事 — ExileDesk", "My posts — ExileDesk");
}

/** 別のページ (ツリー・デイリー・レシピ・スパムシミュ・ベース選び・使い方) を開いたら記事のページは閉じる (open○○ の側を 1 つずつ直さない) */
watch(() => !!(treePage.value || dailyPage.value || recipesPage.value || routesOpen.value || basePage.value || s.mode.value === "tutorial"), (on) => { if (on) postPage.value = null; });
